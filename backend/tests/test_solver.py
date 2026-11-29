"""Tests for the exact AND/OR Welfare Dependency Graph solver and 5-to-2 benchmark."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.eligibility import evaluate_all_schemes
from app.solver import build_resolution_plan, detect_prerequisite_cycle


def test_mandatory_five_to_two_benchmark():
    """
    Scheme A: income + residence; Scheme B: income + ID; Scheme C: income + (residence OR alt).
    Citizen holds ID alone -> 5 missing requests consolidate into 2 acquisition actions.
    """
    summaries, reqs = evaluate_all_schemes("benchmark_abc", {}, ["identity_proof"])
    plan = build_resolution_plan("benchmark_abc", 1, summaries, reqs, ["identity_proof"])

    assert plan.missing_request_count == 5
    assert plan.distinct_action_count == 2
    assert plan.duplicate_requests_eliminated == 3
    assert plan.optimality_verified is True
    assert plan.solver_timed_out is False

    doc_ids = {a.document_id for a in plan.ordered_actions}
    assert doc_ids == {"income_certificate", "residence_proof"}


def test_alternative_selection_and_recalculation():
    """If residence_proof becomes unobtainable, solver selects ration_card_alt for C and flags A."""
    summaries, reqs = evaluate_all_schemes(
        "benchmark_abc",
        {},
        ["identity_proof"],
        unobtainable_documents=["residence_proof"],
    )
    plan = build_resolution_plan(
        "benchmark_abc",
        2,
        summaries,
        reqs,
        ["identity_proof"],
        unobtainable_documents=["residence_proof"],
    )
    doc_ids = {a.document_id for a in plan.ordered_actions}
    assert doc_ids == {"income_certificate", "ration_card_alt"}
    assert any("Scheme A" in b for b in plan.unresolved_blockers)

    # Now citizen acquires income_certificate -> only residence_proof remains in normal mode
    summaries2, reqs2 = evaluate_all_schemes(
        "benchmark_abc", {}, ["identity_proof", "income_certificate"]
    )
    plan2 = build_resolution_plan(
        "benchmark_abc", 3, summaries2, reqs2, ["identity_proof", "income_certificate"]
    )
    assert plan2.missing_request_count == 2
    assert plan2.distinct_action_count == 1
    assert plan2.ordered_actions[0].document_id == "residence_proof"


def test_cycle_detection_and_timeout_reporting():
    cyclic_docs = {
        "doc_x": {"id": "doc_x", "label": "Doc X", "prerequisites": ["doc_y"], "cost": 1.0},
        "doc_y": {"id": "doc_y", "label": "Doc Y", "prerequisites": ["doc_x"], "cost": 1.0},
    }
    cycle = detect_prerequisite_cycle(cyclic_docs)
    assert cycle is not None
    assert "doc_x" in cycle and "doc_y" in cycle

    summaries, reqs = evaluate_all_schemes("benchmark_abc", {}, ["identity_proof"])
    plan_cyc = build_resolution_plan(
        "benchmark_abc", 1, summaries, reqs, ["identity_proof"], docs_map_override=cyclic_docs
    )
    assert plan_cyc.readiness_blocked is True
    assert any("Cyclic" in b for b in plan_cyc.unresolved_blockers)

    # Zero-ms timeout test: solver reports timeout without falsely claiming optimality
    plan_to = build_resolution_plan(
        "benchmark_abc", 1, summaries, reqs, ["identity_proof"], timeout_ms=0
    )
    assert plan_to.solver_timed_out is True
    assert plan_to.optimality_verified is False

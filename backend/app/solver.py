"""Exact bounded AND/OR Welfare Dependency Graph solver and optimality verifier."""

from __future__ import annotations

import itertools
import time
from typing import Any

from .catalog import get_documents_map, get_schemes_for_mode
from .config import settings
from .contracts import (
    Action,
    ActionType,
    GraphEdge,
    GraphNode,
    Requirement,
    RequirementStatus,
    ResolutionPlan,
    SchemeEvaluationSummary,
)


def detect_prerequisite_cycle(
    docs_map: dict[str, dict[str, Any]],
) -> list[str] | None:
    """Detect directed cycles in document prerequisite edges using 3-color DFS."""
    state: dict[str, int] = {}  # 0=unvisited, 1=visiting, 2=done
    parent_stack: list[str] = []

    def dfs(node: str) -> list[str] | None:
        state[node] = 1
        parent_stack.append(node)
        for prereq in docs_map.get(node, {}).get("prerequisites", []):
            if prereq not in docs_map:
                continue
            p_state = state.get(prereq, 0)
            if p_state == 1:
                idx = parent_stack.index(prereq)
                return parent_stack[idx:] + [prereq]
            if p_state == 0:
                cyc = dfs(prereq)
                if cyc:
                    return cyc
        parent_stack.pop()
        state[node] = 2
        return None

    for doc_id in sorted(docs_map.keys()):
        if state.get(doc_id, 0) == 0:
            cyc = dfs(doc_id)
            if cyc:
                return cyc
    return None


def _closure_with_prereqs(
    chosen_docs: set[str],
    docs_map: dict[str, dict[str, Any]],
    already_held: set[str],
    unobtainable: set[str],
) -> tuple[bool, set[str]]:
    """Expand chosen documents with all required missing prerequisites."""
    expanded = set(chosen_docs)
    queue = list(chosen_docs)
    while queue:
        cur = queue.pop()
        if cur in unobtainable:
            return False, set()
        for pre in docs_map.get(cur, {}).get("prerequisites", []):
            if pre in unobtainable:
                return False, set()
            if pre not in already_held and pre not in expanded:
                expanded.add(pre)
                queue.append(pre)
    return True, expanded


def _topological_order(
    selected_docs: set[str],
    docs_map: dict[str, dict[str, Any]],
    already_held: set[str],
) -> list[str]:
    """Deterministic prerequisite ordering with lexicographical tie-breaking."""
    remaining = set(selected_docs)
    ordered: list[str] = []
    satisfied = set(already_held)

    while remaining:
        ready = sorted(
            d
            for d in remaining
            if all(p in satisfied for p in docs_map.get(d, {}).get("prerequisites", []))
        )
        if not ready:
            # Should not happen unless cyclic; append sorted fallback
            ordered.extend(sorted(remaining))
            break
        pick = ready[0]
        ordered.append(pick)
        satisfied.add(pick)
        remaining.remove(pick)
    return ordered


def _solve_hitting_set_exact(
    clauses: list[tuple[str, str, list[str]]],
    docs_map: dict[str, dict[str, Any]],
    already_held: set[str],
    unobtainable: set[str],
    timeout_ms: int,
    verify_exhaustive: bool = True,
) -> tuple[list[str], float, bool, bool]:
    """
    Exact bounded solver finding minimum-cost document set covering all satisfiable OR-clauses.
    clauses: list of (scheme_id, clause_id, any_of_docs)
    Returns: (ordered_doc_ids, total_cost, optimality_verified, timed_out)
    """
    t0 = time.perf_counter()
    deadline = t0 + (timeout_ms / 1000.0)

    # Filter each clause to obtainable options
    satisfiable_clauses: list[list[str]] = []
    for _, _, any_of in clauses:
        opts = [
            d
            for d in any_of
            if d not in unobtainable
            and _closure_with_prereqs({d}, docs_map, already_held, unobtainable)[0]
        ]
        if opts:
            satisfiable_clauses.append(sorted(set(opts)))

    if not satisfiable_clauses:
        return [], 0.0, True, False

    # Deduplicate identical clauses while keeping deterministic order
    unique_clauses: list[list[str]] = []
    seen_tuples: set[tuple[str, ...]] = set()
    for opts in satisfiable_clauses:
        tup = tuple(opts)
        if tup not in seen_tuples:
            seen_tuples.add(tup)
            unique_clauses.append(opts)

    # Sort smallest option-lists first (most constrained first)
    unique_clauses.sort(key=lambda opts: (len(opts), tuple(opts)))

    candidate_docs = sorted({d for opts in unique_clauses for d in opts})
    # Include prerequisite closure candidates
    all_cands = set(candidate_docs)
    for d in list(candidate_docs):
        ok, exp = _closure_with_prereqs({d}, docs_map, already_held, unobtainable)
        if ok:
            all_cands |= exp
    candidate_pool = sorted(all_cands)

    best_set: set[str] | None = None
    best_cost = float("inf")
    timed_out = False

    def set_cost(doc_set: set[str]) -> float:
        return sum(float(docs_map.get(d, {}).get("cost", 1.0)) for d in doc_set)

    # Branch-and-bound search over clause choices
    def branch(idx: int, current_docs: set[str]) -> None:
        nonlocal best_set, best_cost, timed_out
        if timed_out:
            return
        if time.perf_counter() > deadline:
            timed_out = True
            return

        cur_cost = set_cost(current_docs)
        if cur_cost >= best_cost:
            if cur_cost > best_cost or (
                best_set is not None and tuple(sorted(current_docs)) >= tuple(sorted(best_set))
            ):
                return

        if idx == len(unique_clauses):
            if cur_cost < best_cost or (
                cur_cost == best_cost
                and (best_set is None or tuple(sorted(current_docs)) < tuple(sorted(best_set)))
            ):
                best_cost = cur_cost
                best_set = set(current_docs)
            return

        opts = unique_clauses[idx]
        # Already covered by current_docs?
        if any(o in current_docs for o in opts):
            branch(idx + 1, current_docs)
            return

        # Try covering this clause with each valid option (deterministic tie-break)
        for opt in opts:
            ok, expanded = _closure_with_prereqs(
                current_docs | {opt}, docs_map, already_held, unobtainable
            )
            if ok:
                branch(idx + 1, expanded)

    branch(0, set())

    optimality_verified = not timed_out

    # Independent exhaustive enumeration check on small bounded fixtures (|pool| <= 12)
    if verify_exhaustive and not timed_out and len(candidate_pool) <= 12:
        ex_best_set: set[str] | None = None
        ex_best_cost = float("inf")
        for r in range(1, len(candidate_pool) + 1):
            if r > best_cost and all(float(docs_map.get(d, {}).get("cost", 1.0)) >= 1.0 for d in candidate_pool):
                break
            for combo in itertools.combinations(candidate_pool, r):
                if time.perf_counter() > deadline:
                    timed_out = True
                    optimality_verified = False
                    break
                cand = set(combo)
                # Must be closed under prerequisites
                ok, exp = _closure_with_prereqs(cand, docs_map, already_held, unobtainable)
                if not ok or exp != cand:
                    continue
                if all(any(o in cand for o in cl) for cl in unique_clauses):
                    c = set_cost(cand)
                    if c < ex_best_cost or (
                        c == ex_best_cost
                        and (ex_best_set is None or tuple(sorted(cand)) < tuple(sorted(ex_best_set)))
                    ):
                        ex_best_cost = c
                        ex_best_set = cand
            if timed_out:
                break
        if not timed_out and ex_best_set is not None:
            best_set = ex_best_set
            best_cost = ex_best_cost
            optimality_verified = True

    if best_set is None:
        return [], 0.0, False, timed_out

    ordered = _topological_order(best_set, docs_map, already_held)
    return ordered, best_cost, optimality_verified, timed_out


def build_resolution_plan(
    mode: str,
    state_version: int,
    summaries: list[SchemeEvaluationSummary],
    requirements: list[Requirement],
    available_documents: list[str],
    unobtainable_documents: list[str] | None = None,
    docs_map_override: dict[str, dict[str, Any]] | None = None,
    timeout_ms: int | None = None,
    verify_exhaustive: bool = True,
) -> ResolutionPlan:
    """Solve minimum-step consolidated actions across evaluated schemes and emit dependency graph."""
    t0 = time.perf_counter()
    docs_map = docs_map_override if docs_map_override is not None else get_documents_map()
    schemes = get_schemes_for_mode(mode)
    avail_set = set(available_documents)
    unobt_set = set(unobtainable_documents or [])
    effective_timeout = timeout_ms if timeout_ms is not None else settings.solver_timeout_ms

    # 1. Detect prerequisite cycles first
    cycle = detect_prerequisite_cycle(docs_map)
    if cycle:
        elapsed = (time.perf_counter() - t0) * 1000.0
        return ResolutionPlan(
            ordered_actions=[],
            unresolved_blockers=[f"Cyclic prerequisite dependency detected: {' -> '.join(cycle)}"],
            objective_value=0.0,
            missing_request_count=0,
            distinct_action_count=0,
            state_version=state_version,
            optimality_verified=False,
            solver_timed_out=False,
            solver_time_ms=round(elapsed, 3),
            readiness_percent=0,
            readiness_blocked=True,
        )

    unresolved_blockers: list[str] = []
    missing_doc_clauses: list[tuple[str, str, list[str]]] = []
    scheme_lookup = {s["id"]: s for s in schemes}
    clause_lookup: dict[tuple[str, str], dict[str, Any]] = {}
    for s in schemes:
        for cl in s.get("document_clauses", []):
            clause_lookup[(s["id"], cl["id"])] = cl

    non_doc_correction_actions: list[Action] = []
    seen_correction_keys: set[str] = set()

    for req in requirements:
        if req.status == RequirementStatus.SATISFIED:
            continue
        if req.status == RequirementStatus.UNSATISFIED:
            unresolved_blockers.append(f"{req.scheme_name}: {req.blocker or req.label}")
            continue
        if req.status == RequirementStatus.UNCERTAIN:
            unresolved_blockers.append(f"{req.scheme_name}: {req.blocker or req.label} (Requires clarification)")
            continue

        # MISSING status
        cl = clause_lookup.get((req.scheme_id, req.id))
        if cl is not None:
            missing_doc_clauses.append((req.scheme_id, req.id, cl["any_of"]))
        else:
            # Non-document missing / correctable requirement (e.g. patta survey consistency or missing citizen fact)
            if req.is_correctable_gap and "patta" in req.id:
                corr_key = "correct_patta_survey"
                if corr_key not in seen_correction_keys:
                    seen_correction_keys.add(corr_key)
                    affected = sorted(
                        {r.scheme_name for r in requirements if "survey" in r.id and r.status != RequirementStatus.SATISFIED}
                    )
                    non_doc_correction_actions.append(
                        Action(
                            id=corr_key,
                            label="Reconcile Patta/Chitta Survey Number with VAO / Tamil Nilam",
                            label_ta="பட்டா/சிட்டா சர்வே எண் முரண்பாட்டை VAO மூலம் சரிசெய்க",
                            label_tanglish="VAO / Tamil Nilam moolam Patta Survey Number sரிசெய் (Fix Survey Mismatch)",
                            label_te="VAO / తహసీల్దార్ ద్వారా పట్టా సర్వే నంబర్ సరిచేయండి",
                            label_hi="VAO / तहसीलदार से पट्टा सर्वे नंबर सुधार कराएं",
                            action_type=ActionType.CORRECT_RECORD,
                            document_id="patta_chitta_corrected",
                            prerequisites=["identity_proof"] if "identity_proof" not in avail_set else [],
                            affected_schemes=affected,
                            satisfies_request_count=len(affected),
                            cost=1.0,
                            justification=(
                                "Resolves survey-number mismatch blocking agricultural subsidy verification across multiple schemes."
                            ),
                            office_channel="VAO & Taluk Surveyor / Tamil Nilam Portal",
                        )
                    )
            else:
                unresolved_blockers.append(f"{req.scheme_name}: {req.blocker or req.label}")

    # 2. Exact bounded solver over missing document OR-clauses
    ordered_docs, total_cost, opt_verified, timed_out = _solve_hitting_set_exact(
        missing_doc_clauses,
        docs_map,
        avail_set,
        unobt_set,
        timeout_ms=effective_timeout,
        verify_exhaustive=True,
    )

    if timed_out:
        unresolved_blockers.append("Solver timeout reached before proving global optimality.")

    # Map each selected doc to the clauses/schemes it satisfies
    actions: list[Action] = []
    # Avoid duplicating patta_chitta_corrected if already covered as record correction
    emitted_doc_ids: set[str] = set()

    for doc_id in ordered_docs:
        doc_info = docs_map.get(doc_id, {})
        covered_clauses = [
            (sid, cid)
            for sid, cid, opts in missing_doc_clauses
            if doc_id in opts
        ]
        affected_schemes = sorted(
            {scheme_lookup[sid]["name"] for sid, _ in covered_clauses if sid in scheme_lookup}
        )
        prereqs = [p for p in doc_info.get("prerequisites", []) if p not in avail_set]
        if doc_id == "patta_chitta_corrected" and "correct_patta_survey" in seen_correction_keys:
            # Merge document acquisition into the survey correction step cleanly
            for act in non_doc_correction_actions:
                if act.id == "correct_patta_survey":
                    act.affected_schemes = sorted(set(act.affected_schemes) | set(affected_schemes))
                    act.satisfies_request_count = max(act.satisfies_request_count, len(covered_clauses))
            emitted_doc_ids.add(doc_id)
            continue

        emitted_doc_ids.add(doc_id)
        actions.append(
            Action(
                id=f"acquire_{doc_id}",
                label=f"Obtain {doc_info.get('label', doc_id)}",
                label_ta=f"{doc_info.get('label_ta', doc_id)} பெறுக",
                label_tanglish=f"{doc_info.get('label_tanglish', doc_info.get('label', doc_id))} vaangunga",
                label_te=f"{doc_info.get('label_te', doc_info.get('label', doc_id))} పొందండి",
                label_hi=f"{doc_info.get('label_hi', doc_info.get('label', doc_id))} प्राप्त करें",
                action_type=ActionType.ACQUIRE_DOCUMENT,
                document_id=doc_id,
                prerequisites=[f"acquire_{p}" for p in prereqs],
                affected_schemes=affected_schemes,
                satisfies_request_count=max(1, len(covered_clauses)),
                cost=float(doc_info.get("cost", 1.0)),
                justification=(
                    f"Single acquisition satisfies {len(covered_clauses)} requirement(s) across "
                    f"{len(affected_schemes)} scheme(s) where permitted by rule."
                ),
                office_channel=doc_info.get("channel", "Authorized e-Sevai / CSC Centre"),
            )
        )

    # Order record-correction actions after any prerequisite doc acquisition
    all_actions = actions + non_doc_correction_actions
    distinct_count = len(all_actions)
    missing_request_count = len(missing_doc_clauses) + len(
        [r for r in requirements if r.status == RequirementStatus.MISSING and (r.scheme_id, r.id) not in clause_lookup and r.is_correctable_gap]
    )
    duplicates_eliminated = max(0, missing_request_count - distinct_count)

    # Checklist Progress tracks document & survey-correction completeness only
    checklist_reqs = [
        r
        for r in requirements
        if (r.scheme_id, r.id) in clause_lookup or "patta" in r.id or "survey" in r.id
    ]
    eval_reqs = checklist_reqs if checklist_reqs else requirements
    total_reqs = len(eval_reqs)
    satisfied_reqs = sum(1 for r in eval_reqs if r.status == RequirementStatus.SATISFIED)
    readiness_percent = int(round((satisfied_reqs / total_reqs) * 100)) if total_reqs > 0 else 0
    readiness_blocked = any(r.status != RequirementStatus.SATISFIED and r.is_mandatory for r in eval_reqs) or timed_out

    # 3. Build interactive SVG graph nodes & edges
    nodes, edges = _build_graph_geometry(
        schemes, requirements, ordered_docs, avail_set, unobt_set, docs_map
    )

    evidence_refs = sorted({r.source_url for r in requirements})
    elapsed_ms = (time.perf_counter() - t0) * 1000.0

    return ResolutionPlan(
        ordered_actions=all_actions,
        unresolved_blockers=unresolved_blockers,
        objective_value=round(total_cost + len(non_doc_correction_actions), 2),
        missing_request_count=missing_request_count,
        distinct_action_count=distinct_count,
        duplicate_requests_eliminated=duplicates_eliminated,
        evidence_references=evidence_refs,
        state_version=state_version,
        optimality_verified=opt_verified,
        solver_timed_out=timed_out,
        solver_time_ms=round(elapsed_ms, 3),
        readiness_percent=readiness_percent,
        readiness_blocked=readiness_blocked,
        graph_nodes=nodes,
        graph_edges=edges,
    )


def _build_graph_geometry(
    schemes: list[dict[str, Any]],
    requirements: list[Requirement],
    chosen_docs: list[str],
    avail_set: set[str],
    unobt_set: set[str],
    docs_map: dict[str, dict[str, Any]],
) -> tuple[list[GraphNode], list[GraphEdge]]:
    nodes: list[GraphNode] = []
    edges: list[GraphEdge] = []
    chosen_set = set(chosen_docs)

    # Column 1 (x=60): Schemes
    req_by_scheme: dict[str, list[Requirement]] = {}
    for r in requirements:
        req_by_scheme.setdefault(r.scheme_id, []).append(r)

    for idx, s in enumerate(schemes):
        s_reqs = req_by_scheme.get(s["id"], [])
        all_sat = bool(s_reqs) and all(r.status == RequirementStatus.SATISFIED for r in s_reqs)
        has_unsat = any(r.status == RequirementStatus.UNSATISFIED for r in s_reqs)
        status = "SATISFIED" if all_sat else ("UNSATISFIED" if has_unsat else "MISSING")
        nodes.append(
            GraphNode(
                id=f"scheme:{s['id']}",
                kind="scheme",
                label=s["name"].split("(")[0].strip(),
                status=status,
                x=60,
                y=60 + idx * 140,
                meta={"scheme_id": s["id"], "rule_version": s["rule_version"]},
            )
        )

    # Column 2 (x=340): Unique Documents referenced
    referenced_docs: list[str] = []
    for s in schemes:
        for cl in s.get("document_clauses", []):
            for d in cl["any_of"]:
                if d not in referenced_docs:
                    referenced_docs.append(d)

    for idx, d in enumerate(referenced_docs):
        doc_info = docs_map.get(d, {})
        if d in avail_set:
            d_status = "AVAILABLE"
        elif d in unobt_set:
            d_status = "BLOCKED"
        elif d in chosen_set:
            d_status = "SELECTED_ACTION"
        else:
            d_status = "ALTERNATIVE_SKIPPED"

        nodes.append(
            GraphNode(
                id=f"doc:{d}",
                kind="document",
                label=doc_info.get("label", d).split("(")[0].strip(),
                status=d_status,
                x=390,
                y=50 + idx * 95,
                meta={"document_id": d},
            )
        )

    # Edges: Scheme -> Document (AND vs OR)
    for s in schemes:
        for cl in s.get("document_clauses", []):
            any_of = cl["any_of"]
            rel = "REQUIRES_OR" if len(any_of) > 1 else "REQUIRES_AND"
            for d in any_of:
                sat = d in avail_set
                active = sat or d in chosen_set
                edges.append(
                    GraphEdge(
                        id=f"edge:{s['id']}:{cl['id']}:{d}",
                        source=f"scheme:{s['id']}",
                        target=f"doc:{d}",
                        relation=rel,
                        active=active,
                        satisfied=sat,
                    )
                )

    # Column 3 (x=690): Consolidated Action Nodes
    for idx, d in enumerate(chosen_docs):
        doc_info = docs_map.get(d, {})
        nodes.append(
            GraphNode(
                id=f"act:{d}",
                kind="action",
                label=f"Obtain {doc_info.get('label', d).split('(')[0].strip()}",
                status="RECOMMENDED",
                x=700,
                y=75 + idx * 120,
                meta={"document_id": d},
            )
        )
        edges.append(
            GraphEdge(
                id=f"edge:doc:{d}:act:{d}",
                source=f"doc:{d}",
                target=f"act:{d}",
                relation="SATISFIED_BY",
                active=True,
                satisfied=False,
            )
        )

    return nodes, edges

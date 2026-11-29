"""Deterministic 4-state eligibility and document gap evaluator."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from .catalog import get_documents_map, get_schemes_for_mode
from .contracts import (
    CitizenFact,
    FactStatus,
    Requirement,
    RequirementStatus,
    SchemeEvaluationSummary,
)


def _compare(value: Any, operator: str, threshold: Any) -> bool:
    if operator == "<=":
        return float(value) <= float(threshold)
    if operator == ">=":
        return float(value) >= float(threshold)
    if operator == ">":
        return float(value) > float(threshold)
    if operator == "<":
        return float(value) < float(threshold)
    if operator == "==":
        return value == threshold
    raise ValueError(f"Unsupported rule operator: {operator}")


def _is_stale_rule(review_date_str: str, max_age_days: int = 180) -> bool:
    try:
        reviewed = datetime.fromisoformat(review_date_str).replace(tzinfo=timezone.utc)
        age = (datetime.now(timezone.utc) - reviewed).days
        return age > max_age_days
    except Exception:
        return True


def evaluate_all_schemes(
    mode: str,
    facts: dict[str, CitizenFact],
    available_documents: list[str],
    unobtainable_documents: list[str] | None = None,
) -> tuple[list[SchemeEvaluationSummary], list[Requirement]]:
    """
    Evaluate every rule and document clause deterministically.
    Missing, conflicting, stale, or unconfirmed facts never yield SATISFIED.
    """
    schemes = get_schemes_for_mode(mode)
    docs_map = get_documents_map()
    avail_set = set(available_documents)
    unobt_set = set(unobtainable_documents or [])

    summaries: list[SchemeEvaluationSummary] = []
    all_requirements: list[Requirement] = []

    for scheme in schemes:
        scheme_reqs: list[Requirement] = []
        rule_stale = _is_stale_rule(scheme.get("review_date", ""))

        # 1. Substantive & consistency eligibility rules
        for rule in scheme.get("eligibility_rules", []):
            fact_key = rule["fact_key"]
            fact = facts.get(fact_key)

            if rule_stale:
                req = Requirement(
                    id=rule["id"],
                    scheme_id=scheme["id"],
                    scheme_name=scheme["name"],
                    label=rule["label"],
                    rule_reference=rule["rule_reference"],
                    source_url=scheme["source_url"],
                    rule_version=scheme["rule_version"],
                    status=RequirementStatus.UNCERTAIN,
                    evidence=f"Rule review timestamp ({scheme.get('review_date')}) is stale.",
                    blocker="Verify latest official scheme notification before relying on rule.",
                    is_mandatory=True,
                    is_correctable_gap=False,
                )
            elif fact is None or fact.value is None:
                friendly_map = {
                    "annual_income_inr": "your family's yearly income",
                    "land_holding_acres": "your cultivable land size (acres)",
                    "patta_survey_consistent": "Patta/Chitta survey verification",
                    "has_woman_head_applicant": "household head eligibility",
                }
                req = Requirement(
                    id=rule["id"],
                    scheme_id=scheme["id"],
                    scheme_name=scheme["name"],
                    label=rule["label"],
                    rule_reference=rule["rule_reference"],
                    source_url=scheme["source_url"],
                    rule_version=scheme["rule_version"],
                    status=RequirementStatus.MISSING,
                    evidence="No citizen input recorded yet.",
                    blocker=f"Please tell us {friendly_map.get(fact_key, fact_key.replace('_', ' '))}.",
                    is_mandatory=True,
                    is_correctable_gap=not rule.get("substantive", True),
                )
            elif fact.confirmation_status in (
                FactStatus.PENDING_CLARIFICATION,
                FactStatus.UNCERTAIN,
                FactStatus.CONFLICTED,
            ):
                reason = fact.conflict_note or f"Fact requires clarification ({fact.confirmation_status.value})."
                req = Requirement(
                    id=rule["id"],
                    scheme_id=scheme["id"],
                    scheme_name=scheme["name"],
                    label=rule["label"],
                    rule_reference=rule["rule_reference"],
                    source_url=scheme["source_url"],
                    rule_version=scheme["rule_version"],
                    status=RequirementStatus.UNCERTAIN,
                    evidence=f"Recorded: {fact.value} {fact.unit or ''} ({fact.confirmation_status.value}).",
                    blocker=reason,
                    is_mandatory=True,
                    is_correctable_gap=not rule.get("substantive", True),
                )
            else:
                try:
                    passed = _compare(fact.value, rule["operator"], rule["threshold"])
                except (TypeError, ValueError):
                    passed = False

                if passed:
                    req = Requirement(
                        id=rule["id"],
                        scheme_id=scheme["id"],
                        scheme_name=scheme["name"],
                        label=rule["label"],
                        rule_reference=rule["rule_reference"],
                        source_url=scheme["source_url"],
                        rule_version=scheme["rule_version"],
                        status=RequirementStatus.SATISFIED,
                        evidence=f"Verified {fact.label}: {fact.value} {fact.unit or ''}".strip(),
                        blocker=None,
                        is_mandatory=True,
                        is_correctable_gap=False,
                    )
                else:
                    substantive = bool(rule.get("substantive", True))
                    req = Requirement(
                        id=rule["id"],
                        scheme_id=scheme["id"],
                        scheme_name=scheme["name"],
                        label=rule["label"],
                        rule_reference=rule["rule_reference"],
                        source_url=scheme["source_url"],
                        rule_version=scheme["rule_version"],
                        status=RequirementStatus.UNSATISFIED if substantive else RequirementStatus.MISSING,
                        evidence=f"Recorded {fact.label}: {fact.value} fails rule ({rule['operator']} {rule['threshold']}).",
                        blocker=(
                            "Substantive eligibility criterion not met."
                            if substantive
                            else "Correctable record mismatch — update land/ID record via VAO or e-Sevai."
                        ),
                        is_mandatory=True,
                        is_correctable_gap=not substantive,
                    )

            scheme_reqs.append(req)
            all_requirements.append(req)

        # 2. Document OR-clauses (AND across clauses, OR within each clause's any_of)
        for clause in scheme.get("document_clauses", []):
            any_of: list[str] = clause["any_of"]
            matched_doc = next((d for d in any_of if d in avail_set), None)
            if matched_doc:
                doc_label = docs_map.get(matched_doc, {}).get("label", matched_doc)
                req = Requirement(
                    id=clause["id"],
                    scheme_id=scheme["id"],
                    scheme_name=scheme["name"],
                    label=clause["label"],
                    doc_type=matched_doc,
                    rule_reference=clause["rule_reference"],
                    source_url=scheme["source_url"],
                    rule_version=scheme["rule_version"],
                    status=RequirementStatus.SATISFIED,
                    evidence=f"Available document satisfies clause: {doc_label}.",
                    blocker=None,
                    is_mandatory=True,
                    is_correctable_gap=False,
                )
            else:
                obtainable_options = [d for d in any_of if d not in unobt_set]
                primary_doc = obtainable_options[0] if obtainable_options else any_of[0]
                if not obtainable_options:
                    req = Requirement(
                        id=clause["id"],
                        scheme_id=scheme["id"],
                        scheme_name=scheme["name"],
                        label=clause["label"],
                        doc_type=primary_doc,
                        rule_reference=clause["rule_reference"],
                        source_url=scheme["source_url"],
                        rule_version=scheme["rule_version"],
                        status=RequirementStatus.UNSATISFIED,
                        evidence=f"None of accepted options ({', '.join(any_of)}) are obtainable.",
                        blocker="Required document marked unobtainable — scheme path blocked.",
                        is_mandatory=True,
                        is_correctable_gap=False,
                    )
                else:
                    options_readable = " OR ".join(
                        docs_map.get(d, {}).get("label", d) for d in any_of
                    )
                    req = Requirement(
                        id=clause["id"],
                        scheme_id=scheme["id"],
                        scheme_name=scheme["name"],
                        label=clause["label"],
                        doc_type=primary_doc,
                        rule_reference=clause["rule_reference"],
                        source_url=scheme["source_url"],
                        rule_version=scheme["rule_version"],
                        status=RequirementStatus.MISSING,
                        evidence=f"Requires: {options_readable}.",
                        blocker=f"Missing {clause['label']}.",
                        is_mandatory=True,
                        is_correctable_gap=True,
                    )

            scheme_reqs.append(req)
            all_requirements.append(req)

        sat = sum(1 for r in scheme_reqs if r.status == RequirementStatus.SATISFIED)
        mis = sum(1 for r in scheme_reqs if r.status == RequirementStatus.MISSING)
        unsat = sum(1 for r in scheme_reqs if r.status == RequirementStatus.UNSATISFIED)
        unc = sum(1 for r in scheme_reqs if r.status == RequirementStatus.UNCERTAIN)

        if unsat > 0:
            overall = RequirementStatus.UNSATISFIED
        elif unc > 0:
            overall = RequirementStatus.UNCERTAIN
        elif mis > 0:
            overall = RequirementStatus.MISSING
        else:
            overall = RequirementStatus.SATISFIED

        summaries.append(
            SchemeEvaluationSummary(
                scheme_id=scheme["id"],
                scheme_name=scheme["name"],
                scheme_name_ta=scheme.get("name_ta", scheme["name"]),
                scheme_name_tanglish=scheme.get("name_tanglish", scheme["name"]),
                scheme_name_te=scheme.get("name_te", scheme["name"]),
                scheme_name_hi=scheme.get("name_hi", scheme["name"]),
                source_url=scheme["source_url"],
                rule_version=scheme["rule_version"],
                review_date=scheme.get("review_date", ""),
                is_synthetic_benchmark=bool(scheme.get("is_synthetic_benchmark", False)),
                overall_status=overall,
                satisfied_count=sat,
                missing_count=mis,
                unsatisfied_count=unsat,
                uncertain_count=unc,
                requirements=scheme_reqs,
            )
        )

    return summaries, all_requirements

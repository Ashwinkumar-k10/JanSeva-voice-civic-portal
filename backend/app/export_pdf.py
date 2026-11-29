"""Generate a printable A4 Citizen Action & Appeal Slip PDF using ReportLab."""

from __future__ import annotations

import io
from datetime import datetime, timezone

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from .contracts import WorkflowSession


def _safe_latin(text: str) -> str:
    """Sanitize characters unsupported by standard Helvetica fonts cleanly."""
    return text.encode("latin-1", errors="replace").decode("latin-1")


def build_citizen_slip_pdf(session: WorkflowSession) -> bytes:
    """Render a structured civic checklist and rejection appeal slip PDF."""
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"JanSeva Citizen Action Slip - {session.citizen_masked_id}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "JS_Title",
        parent=styles["Heading1"],
        fontSize=16,
        leading=20,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=4,
    )
    subtitle_style = ParagraphStyle(
        "JS_Sub",
        parent=styles["Normal"],
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#4B5563"),
        spaceAfter=10,
    )
    h2_style = ParagraphStyle(
        "JS_H2",
        parent=styles["Heading2"],
        fontSize=11,
        leading=15,
        textColor=colors.HexColor("#0041CA"),
        spaceBefore=10,
        spaceAfter=4,
    )
    body_style = ParagraphStyle(
        "JS_Body",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#111827"),
    )

    plan = session.resolution_plan
    story: list = []

    story.append(Paragraph("JanSeva - Citizen Welfare & Action Slip", title_style))
    gen_ts = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    story.append(
        Paragraph(
            _safe_latin(
                f"Citizen Ref: {session.citizen_masked_id} | Packet v{session.state_version} | "
                f"Readiness: {plan.readiness_percent}% | Generated: {gen_ts}"
            ),
            subtitle_style,
        )
    )

    # 1. Verified Citizen Profile
    story.append(Paragraph("1. Confirmed Details & Available Documents", h2_style))
    facts_rows = [["Field", "Recorded Value", "Status"]]
    for f in session.facts.values():
        val = f"{f.value} {f.unit or ''}".strip()
        facts_rows.append([_safe_latin(f.label), _safe_latin(val), _safe_latin(f.confirmation_status.value)])
    if len(facts_rows) == 1:
        facts_rows.append(["Profile", "Pending citizen input", "OPEN"])

    facts_tbl = Table(facts_rows, colWidths=[65 * mm, 65 * mm, 45 * mm])
    facts_tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0F172A")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(facts_tbl)

    # 2. Rejection Notice Diagnosis & Draft Request (if present)
    if session.rejection_diagnosis:
        diag = session.rejection_diagnosis
        story.append(Paragraph("2. Rejection Notice Diagnosis", h2_style))
        story.append(
            Paragraph(
                _safe_latin(f"Reason Code: {diag.detected_reason_code} — {diag.plain_explanation_en}"),
                body_style,
            )
        )
        if diag.appeal_draft_en:
            story.append(Spacer(1, 4))
            story.append(
                Paragraph(
                    _safe_latin(f"Draft VAO / e-Sevai Request: {diag.appeal_draft_en}"),
                    body_style,
                )
            )

    # 3. Minimum Consolidated Action Steps
    story.append(
        Paragraph(
            f"3. Minimum Action Steps ({plan.distinct_action_count} Steps Instead of {plan.missing_request_count} Duplicate Requests)",
            h2_style,
        )
    )
    if not plan.ordered_actions:
        story.append(Paragraph("All required documents are ready to present.", body_style))
    else:
        act_rows = [["Step", "Action Required", "Office / Portal", "Unlocks Schemes"]]
        for idx, act in enumerate(plan.ordered_actions, start=1):
            act_rows.append(
                [
                    str(idx),
                    _safe_latin(act.label),
                    _safe_latin(act.office_channel),
                    _safe_latin(", ".join(act.affected_schemes)),
                ]
            )
        act_tbl = Table(act_rows, colWidths=[14 * mm, 64 * mm, 48 * mm, 49 * mm])
        act_tbl.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0041CA")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#EFF4FF")]),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("PADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        story.append(act_tbl)

    # 4. Scheme Summary & Official Sources
    story.append(Paragraph("4. Eligible Welfare Schemes & Official Links", h2_style))
    sch_rows = [["Scheme", "Status", "Official Reference URL"]]
    for s in session.scheme_summaries:
        sch_rows.append(
            [_safe_latin(s.scheme_name), _safe_latin(s.overall_status.value), _safe_latin(s.source_url)]
        )
    sch_tbl = Table(sch_rows, colWidths=[68 * mm, 34 * mm, 73 * mm])
    sch_tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#047857")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(sch_tbl)

    story.append(Spacer(1, 10))
    story.append(
        Paragraph(
            _safe_latin(
                "Note: This slip reflects document & rule completeness checked against official scheme guidelines. "
                "Final benefit approval and disbursement are decided strictly by authorized government officers. "
                f"Citizen Helpdesk: 1800-425-0108 | {plan.readiness_disclaimer}"
            ),
            subtitle_style,
        )
    )

    doc.build(story)
    return buf.getvalue()

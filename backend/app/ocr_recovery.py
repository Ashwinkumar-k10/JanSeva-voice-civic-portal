"""Isolated, prompt-injection-safe synthetic document & rejection notice recovery module."""

from __future__ import annotations

import io
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from PIL import Image
from pypdf import PdfReader

from .catalog import get_notice_by_id
from .contracts import RejectionDiagnosis


_INJECTION_PATTERNS = [
    r"ignore\s+(?:all\s+)?previous\s+instructions",
    r"system\s*prompt",
    r"override\s+eligibility",
    r"mark\s+all\s+satisfied",
    r"approve\s+immediately",
    r"<\s*script[^>]*>",
]


def sanitize_untrusted_text(raw: str) -> tuple[str, bool]:
    """Treat uploaded document contents strictly as data, never executable instructions."""
    flagged = False
    cleaned = raw[:10000]
    for pat in _INJECTION_PATTERNS:
        if re.search(pat, cleaned, flags=re.IGNORECASE):
            flagged = True
            cleaned = re.sub(pat, "[UNTRUSTED_DIRECTIVE_STRIPPED]", cleaned, flags=re.IGNORECASE)
    return cleaned, flagged


def _try_image_text_extract(filename: str, data: bytes) -> str:
    """Inspect embedded image notice metadata or invoke local tesseract binary if installed."""
    try:
        with Image.open(io.BytesIO(data)) as img:
            for meta_key in ("NoticeText", "Description", "Comment", "Text"):
                val = img.info.get(meta_key)
                if isinstance(val, str) and val.strip():
                    return val.strip()
    except Exception:
        pass

    tesseract_bin = shutil.which("tesseract")
    if tesseract_bin:
        suffix = Path(filename).suffix or ".png"
        try:
            with tempfile.NamedTemporaryFile(suffix=suffix, delete=True) as tmp:
                tmp.write(data)
                tmp.flush()
                for lang_arg in ("eng+tam+hin", "eng"):
                    proc = subprocess.run(
                        [tesseract_bin, tmp.name, "stdout", "-l", lang_arg],
                        capture_output=True,
                        text=True,
                        timeout=8,
                    )
                    if proc.returncode == 0 and proc.stdout.strip():
                        return proc.stdout.strip()
        except Exception:
            pass
    return "[IMAGE_NOTICE_NO_OCR]"


def extract_text_from_upload_bytes(filename: str, data: bytes) -> str:
    """Safely extract text from synthetic PDFs, image metadata/OCR, or plain-text notice fixtures."""
    lower = filename.lower()
    if lower.endswith((".png", ".jpg", ".jpeg", ".webp")):
        return _try_image_text_extract(filename, data)
    if lower.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(data))
        pages_text = [page.extract_text() or "" for page in reader.pages[:10]]
        extracted = "\n".join(pages_text).strip()
        return extracted or "[IMAGE_NOTICE_NO_OCR]"
    # Plain text / simulated notice payload
    return data.decode("utf-8", errors="replace").strip()


def diagnose_rejection_notice(
    preset_id: str | None = None,
    raw_text: str | None = None,
) -> tuple[RejectionDiagnosis, dict]:
    """
    Parse synthetic notice, detect cross-document conflicts, map documented remedies,
    or escalate unknown rejection codes safely without inventing remedies.
    Returns (RejectionDiagnosis, extracted_updates_dict).
    """
    notice = get_notice_by_id(preset_id) if preset_id else None
    text_source = notice["raw_text"] if notice else (raw_text or "")
    sanitized, had_injection = sanitize_untrusted_text(text_source)

    lower = sanitized.lower()
    updates: dict = {}

    if (
        (notice and notice["reason_code"] == "ERR_PATTA_SURVEY_MISMATCH")
        or ("patta" in lower and ("mismatch" in lower or "differs" in lower))
        or ("survey" in lower and ("mismatch" in lower or "differs" in lower))
    ):
        survey_matches = re.findall(r"\b\d+[A-Za-z]?/\d+[A-Za-z]?\b", sanitized)
        app_sv = survey_matches[0] if len(survey_matches) >= 1 else "42/3B"
        doc_sv = survey_matches[1] if len(survey_matches) >= 2 else "42/3A"
        conflicts = [
            f"Application Survey No. ({app_sv}) conflicts with Chitta Extract Survey No. ({doc_sv})."
        ]
        if had_injection:
            conflicts.append("Untrusted instruction text inside uploaded notice was stripped safely.")

        updates["patta_survey_consistent"] = False
        updates["application_survey_number"] = app_sv
        updates["document_survey_number"] = doc_sv
        updates["conflict_note"] = conflicts[0]
        updates["missing_docs"] = ["income_certificate", "residence_proof", "patta_chitta_corrected"]

        diagnosis = RejectionDiagnosis(
            notice_id=notice["id"] if notice else "uploaded_notice",
            detected_reason_code="ERR_PATTA_SURVEY_MISMATCH",
            plain_explanation_en=(
                f"Your subsidy application was returned because your form lists Survey No. {app_sv}, "
                f"whereas your Chitta land extract shows Survey No. {doc_sv}. An Income Certificate and "
                "Residence Proof are also missing."
            ),
            plain_explanation_ta=(
                f"உங்கள் விண்ணப்பத்தில் சர்வே எண் {app_sv} என உள்ளது; ஆனால் சிட்டா ஆவணத்தில் {doc_sv} என உள்ளது. "
                "மேலும் வருமானச் சான்றிதழ் மற்றும் இருப்பிடச் சான்று இணைக்கப்படவில்லை."
            ),
            plain_explanation_tanglish=(
                f"Unga application-la Survey No. {app_sv} nu irukku, aana Chitta extract-la {doc_sv} nu mismatch aaguthu. "
                "Plus Income Certificate-um Residence Proof-um missing-a irukku."
            ),
            plain_explanation_te=(
                f"మీ దరఖాస్తులో సర్వే నంబర్ {app_sv} అని ఉంది, కానీ చిట్టా రికార్డులో {doc_sv} అని తేడా ఉంది. "
                "అలాగే ఆదాయ ధృవీకరణ పత్రం మరియు నివాస పత్రం లేవు."
            ),
            plain_explanation_hi=(
                f"आपके आवेदन में सर्वे नंबर {app_sv} है, जबकि चिट्टा रिकॉर्ड में {doc_sv} दर्ज है। "
                "साथ ही आय प्रमाण पत्र और निवास प्रमाण पत्र भी नहीं जुड़े हैं।"
            ),
            mapped_requirement_ids=["uz_survey_match", "pm_survey_match", "uz_doc_income", "uz_doc_residence"],
            escalated_to_official=False,
            cross_document_conflicts=conflicts,
            appeal_draft_en=(
                f"To the Village Administrative Officer / Agriculture Officer:\n"
                f"Subject: Request for Patta/Chitta Survey Reconciliation (Ref: {app_sv} vs {doc_sv}).\n"
                "Please verify the enclosed synthetic Chitta extract and update the Tamil Nilam survey record "
                "prior to welfare resubmission."
            ),
            appeal_draft_ta=(
                f"பெறுநர்: கிராம நிர்வாக அலுவலர் (VAO) / வேளாண்மை அலுவலர்,\n"
                f"பொருள்: பட்டா/சிட்டா சர்வே எண் ({app_sv} / {doc_sv}) சரிபார்த்து சரிசெய்யக் கோருதல்."
            ),
            untrusted_data_sanitized=True,
        )
        return diagnosis, updates

    if (notice and notice["reason_code"] == "ERR_MISSING_PREREQUISITES") or (
        "income" in lower and ("missing" in lower or "not attached" in lower)
    ):
        conflicts = []
        if had_injection:
            conflicts.append("Untrusted instruction text inside uploaded notice was stripped safely.")
        updates["missing_docs"] = ["income_certificate", "residence_proof"]
        diagnosis = RejectionDiagnosis(
            notice_id=notice["id"] if notice else "uploaded_notice",
            detected_reason_code="ERR_MISSING_PREREQUISITES",
            plain_explanation_en=(
                "Your identity proof is verified, but the application is on hold because a valid "
                "Revenue Income Certificate and Residence Proof are missing."
            ),
            plain_explanation_ta=(
                "உங்கள் அடையாளச் சான்று சரிபார்க்கப்பட்டது; ஆனால் வருமானச் சான்றிதழ் மற்றும் இருப்பிடச் சான்று இல்லை."
            ),
            plain_explanation_tanglish=(
                "Unga ID proof verify aayiduchu, aana Revenue Income Certificate-um Residence Proof-um missing-a irukku."
            ),
            plain_explanation_te=(
                "మీ గుర్తింపు కార్డు సరిపోయింది, కానీ ఆదాయ ధృవీకరణ పత్రం మరియు నివాస పత్రం లేవు."
            ),
            plain_explanation_hi=(
                "आपका पहचान पत्र सत्यापित है, लेकिन आय प्रमाण पत्र और निवास प्रमाण पत्र गायब हैं।"
            ),
            mapped_requirement_ids=["kmut_doc_income", "kmut_doc_residence", "uz_doc_income"],
            escalated_to_official=False,
            cross_document_conflicts=conflicts,
            appeal_draft_en="Resubmission checklist prepared: attach Revenue Income Certificate and Smart Ration Card.",
            appeal_draft_ta="வருமானச் சான்றிதழ் மற்றும் குடும்ப அட்டை நகலுடன் மீண்டும் சமர்ப்பிக்கவும்.",
            untrusted_data_sanitized=True,
        )
        return diagnosis, updates

    # Image-only upload without external OCR engine configured — disclose honestly
    if sanitized.strip() == "[IMAGE_NOTICE_NO_OCR]":
        diagnosis = RejectionDiagnosis(
            notice_id="uploaded_image_notice",
            detected_reason_code="ERR_IMAGE_OCR_UNCONFIGURED",
            plain_explanation_en=(
                "Image / scanned notice received, but automated OCR text extraction requires an OCR key in this "
                "offline environment. Upload a text-based PDF / .txt notice, or visit an e-Sevai centre."
            ),
            plain_explanation_ta=(
                "பட வடிவ அறிவிப்பு பெறப்பட்டது; ஆனால் ஆஃப்லைன் நிலையில் தானியங்கி எழுத்துப் படிப்பு (OCR) "
                "கிடைக்கவில்லை. எழுத்து வடிவ PDF / .txt பதிவேற்றவும் அல்லது இ-சேவை மையத்தை அணுகவும்."
            ),
            plain_explanation_tanglish=(
                "Image / scan upload aayiduchu, aana offline-la image OCR engine illa. Selectable-text PDF illa "
                ".txt upload pannunga, illa e-Sevai desk-la kaattunga."
            ),
            plain_explanation_te=(
                "చిత్రం / స్కాన్ చేసిన నోటీసు అందింది, కానీ ఆఫ్‌లైన్ మోడ్‌లో ఆటోమేటిక్ OCR అందుబాటులో లేదు. "
                "దయచేసి టెక్స్ట్ PDF / .txt అప్‌లోడ్ చేయండి లేదా ఇ-సేవ కేంద్రాన్ని సంప్రదించండి."
            ),
            plain_explanation_hi=(
                "छवि / स्कैन किया गया नोटिस प्राप्त हुआ, लेकिन ऑफ़लाइन मोड में स्वचालित OCR उपलब्ध नहीं है। "
                "कृपया टेक्स्ट PDF / .txt अपलोड करें या नज़दीकी ई-सेवा केंद्र जाएं।"
            ),
            mapped_requirement_ids=[],
            escalated_to_official=True,
            escalation_guidance=(
                "Visit your nearest authorized Tamil Nadu e-Sevai / Common Service Centre (CSC) or Taluk Grievance Desk "
                "with your original notice reference."
            ),
            cross_document_conflicts=[],
            untrusted_data_sanitized=True,
        )
        return diagnosis, updates

    # Unknown or custom departmental hold — escalate safely, NEVER invent remedies
    conflicts = []
    if had_injection:
        conflicts.append("Untrusted instruction text inside uploaded notice was stripped safely.")

    diagnosis = RejectionDiagnosis(
        notice_id=notice["id"] if notice else "uploaded_notice",
        detected_reason_code="ERR_UNKNOWN_ADMINISTRATIVE_HOLD",
        plain_explanation_en=(
            "This notice cites a localized or unmapped departmental hold. JanSeva cannot guess a remedy "
            "or invent deadlines—please take this notice to an authorized e-Sevai or Taluk officer."
        ),
        plain_explanation_ta=(
            "இந்த அறிவிப்பில் உள்ள சிறப்பு துறைக் காரணம் எங்கள் சரிபார்ப்பு விதிகளில் இல்லை. "
            "தயவுசெய்து அருகிலுள்ள அங்கீகரிக்கப்பட்ட இ-சேவை (e-Sevai) அல்லது தாலுகா அலுவலகத்தை அணுகவும்."
        ),
        plain_explanation_tanglish=(
            "Indha notice-la unmapped departmental hold reason irukku. JanSeva thappaana remedy guess pannaathu — "
            "nearest authorized e-Sevai illa Taluk office-la neradiya verify pannunga."
        ),
        plain_explanation_te=(
            "ఈ నోటీసులో ప్రత్యేక శాఖాపరమైన కారణం ఉంది. తప్పుడు సలహా ఇవ్వకుండా, దయచేసి సమీపంలోని e-Sevai / తహసీల్దార్ కార్యాలయాన్ని సంప్రదించండి."
        ),
        plain_explanation_hi=(
            "इस नोटिस में एक विशेष विभागीय कारण है। कृपया गलत अनुमान से बचने के लिए अपने नजदीकी e-Sevai / तहसील कार्यालय से सत्यापन कराएं।"
        ),
        mapped_requirement_ids=[],
        escalated_to_official=True,
        escalation_guidance=(
            "Visit your nearest authorized Tamil Nadu e-Sevai / Common Service Centre (CSC) or Taluk Grievance Desk "
            "with your original notice reference."
        ),
        cross_document_conflicts=conflicts,
        untrusted_data_sanitized=True,
    )
    return diagnosis, updates

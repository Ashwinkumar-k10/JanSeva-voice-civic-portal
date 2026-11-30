"""Modular Tamil / Tanglish / Telugu / Hindi / English voice NLU & disambiguation."""

from __future__ import annotations

import re
from typing import Any

from .contracts import (
    CitizenFact,
    ClarificationPrompt,
    FactStatus,
    WorkflowStage,
)
from .ocr_recovery import sanitize_untrusted_text

_SPOKEN_PHRASE_MAP: list[tuple[str, str]] = [
    ("ninety five thousand", "95000"),
    ("ninety-five thousand", "95000"),
    ("ninety thousand", "90000"),
    ("eighty thousand", "80000"),
    ("fifty thousand", "50000"),
    ("twenty thousand", "20000"),
    ("fifteen thousand", "15000"),
    ("ten thousand", "10000"),
    ("eight thousand", "8000"),
    ("five thousand", "5000"),
    ("one lakh", "100000"),
    ("one lahk", "100000"),
    ("1 lahk", "100000"),
    ("i lakh", "100000"),
    ("i lahk", "100000"),
    ("ek lakh", "100000"),
    ("ek lahk", "100000"),
    ("two lakhs", "200000"),
    ("two lakh", "200000"),
    ("oru latcham", "100000"),
    ("rendu latcham", "200000"),
    ("enbadhu aayiram", "80000"),
    ("aimbadhu aayiram", "50000"),
    ("pathaayiram", "10000"),
    ("ஒரு லட்சம்", "100000"),
    ("இரண்டு லட்சம்", "200000"),
    ("ரெண்டு லட்சம்", "200000"),
    ("தொண்ணூறாயிரம்", "90000"),
    ("எண்பதாயிரம்", "80000"),
    ("எண்பது ஆயிரம்", "80000"),
    ("ஐம்பதாயிரம்", "50000"),
    ("ஐம்பது ஆயிரம்", "50000"),
    ("பதினைந்தாயிரம்", "15000"),
    ("பத்தாயிரம்", "10000"),
    ("எட்டாயிரம்", "8000"),
    ("ஐயாயிரம்", "5000"),
    ("ఒక లక్ష", "100000"),
    ("రెండు లక్షలు", "200000"),
    ("ఎనభై వేలు", "80000"),
    ("యాభై వేలు", "50000"),
    ("పది వేలు", "10000"),
    ("ఎనిమిది వేలు", "8000"),
    ("ఐదు వేలు", "5000"),
    ("एक लाख", "100000"),
    ("दो लाख", "200000"),
    ("अस्सी हजार", "80000"),
    ("अस्सी हज़ार", "80000"),
    ("पचास हजार", "50000"),
    ("पचास हज़ार", "50000"),
    ("पंद्रह हजार", "15000"),
    ("दस हजार", "10000"),
    ("दस हज़ार", "10000"),
    ("आठ हजार", "8000"),
    ("पांच हजार", "5000"),
    ("two acres", "2 acres"),
    ("one acre", "1 acre"),
    ("rendu acre", "2 acres"),
    ("oru acre", "1 acre"),
    ("இரண்டு ஏக்கர்", "2 acres"),
    ("ரெண்டு ஏக்கர்", "2 acres"),
    ("ஒரு ஏக்கர்", "1 acre"),
    ("రెండు ఎకరాలు", "2 acres"),
    ("ఒక ఎకరం", "1 acre"),
    ("दो एकड़", "2 acres"),
    ("एक एकड़", "1 acre"),
]


def _normalize_spoken_numbers(text: str) -> str:
    """Convert multilingual spoken number & acreage phrases into numeric tokens."""
    out = text
    for phrase, replacement in _SPOKEN_PHRASE_MAP:
        if phrase.isascii():
            out = re.sub(rf"\b{re.escape(phrase)}\b", replacement, out)
        else:
            out = out.replace(phrase, replacement)
    # Generic multi-lingual "<digits> thousand/ஆயிரம்/వేలు/हजार"
    out = re.sub(
        r"(\d+(?:\.\d+)?)\s*(?:thousand|aayiram|ஆயிரம்|వేలు|हज़ार|हजार)\b",
        lambda m: str(int(float(m.group(1)) * 1000)),
        out,
    )
    return out


def parse_voice_utterance(
    raw_text: str,
    language: str,
    asr_confidence: float,
    noise_level_db: float,
    current_facts: dict[str, CitizenFact],
) -> dict[str, Any]:
    """
    Deterministic, zero-key voice NLU + disambiguation adapter.
    Supports English, Tamil, Tanglish, Telugu, and Hindi/Hinglish.
    """
    cleaned, _ = sanitize_untrusted_text(raw_text)
    lower = _normalize_spoken_numbers(cleaned.lower())

    extracted_facts: dict[str, CitizenFact] = {}
    clarifications: list[ClarificationPrompt] = []
    intent = "scheme_discovery"
    trigger_notice_hint = False
    is_spoken_confirmation = False

    # 1. Noise / low-confidence gate (only block high noise or empty/single-char unintelligible audio)
    if noise_level_db > 78.0 or (asr_confidence < 0.15 and len(lower.strip()) < 2):
        clar = ClarificationPrompt(
            id="clarify_noise_asr",
            fact_key="asr_retry",
            reason="LOW_CONFIDENCE_ASR",
            question_en=(
                "Background noise or low clarity detected. Please speak again in a quieter place or tap one option below."
            ),
            question_ta=(
                "பின்னணி சத்தம் அதிகமாக உள்ளது — அமைதியான இடத்தில் மீண்டும் பேசுங்கள் அல்லது கீழே உள்ளதைத் தட்டவும்."
            ),
            question_tanglish=(
                "Satham athigama irukku — amaithiyaana edathula pesunga, illa keela irukura options-a tap pannunga."
            ),
            question_te=(
                "చుట్టూ శబ్దం ఎక్కువగా ఉంది — దయచేసి నిశ్శబ్దంగా ఉన్న చోట మళ్లీ చెప్పండి లేదా క్రింది ఆప్షన్ ఎంచుకోండి."
            ),
            question_hi=(
                "आस-पास शोर ज़्यादा है — कृपया शांत जगह से फिर बोलें या नीचे दिए गए विकल्प पर टैप करें।"
            ),
            options=[
                {
                    "label": "Agriculture Subsidy Rejected (Patta / Land Mismatch)",
                    "label_ta": "விவசாய மானியம் நிராகரிக்கப்பட்டது (பட்டா பிரச்சனை)",
                    "label_tanglish": "Agriculture subsidy reject aayiduchu (Patta issue)",
                    "label_te": "వ్యవసాయ సబ్సిడీ తిరస్కరణ (పట్టా సమస్య)",
                    "label_hi": "कृषि सब्सिडी खारिज (पट्टा समस्या)",
                    "value": "agri_rejection",
                },
                {
                    "label": "Check Eligible Schemes & Missing Documents",
                    "label_ta": "தகுதியான திட்டங்கள் & தேவையான சான்றிதழ்களைச் சரிபார்",
                    "label_tanglish": "Eligible schemes & missing documents check pannu",
                    "label_te": "అర్హమైన పథకాలు & తక్కువ పత్రాలను తనిఖీ చేయండి",
                    "label_hi": "पात्र योजनाएं और ज़रूरी दस्तावेज़ जांचें",
                    "value": "scheme_check",
                },
                {
                    "label": "Women's Household Aid (KMUT) / Pension",
                    "label_ta": "மகளிர் உரிமைத் தொகை / ஓய்வூதியம்",
                    "label_tanglish": "Magalir Urimai Thogai (KMUT) / Pension check",
                    "label_te": "మహిళా ఆర్థిక సహాయం / పెన్షన్",
                    "label_hi": "महिला सहायता योजना / पेंशन",
                    "value": "kmut_check",
                },
            ],
        )
        return {
            "intent": "low_confidence_retry",
            "extracted_facts": {},
            "clarifications": [clar],
            "trigger_notice_hint": False,
            "is_spoken_confirmation": False,
            "reply_en": clar.question_en,
            "reply_ta": clar.question_ta,
            "reply_tanglish": clar.question_tanglish,
            "reply_te": clar.question_te,
            "reply_hi": clar.question_hi,
            "next_stage": WorkflowStage.CLARIFY,
        }

    # 2. Spoken confirmation detection across all 5 languages (exclude Patta/clarification questions)
    if (
        "patta" not in lower
        and "பட்டா" not in lower
        and "పట్టా" not in lower
        and "पट्टा" not in lower
        and any(
            k in lower
            for k in [
                "aamaam",
                "correct-a irukku",
                "correct irukku",
                "packet ready",
                "confirm",
                "yes submit",
                "yes ready",
                "looks right",
                "ஆம் உறுதி",
                "உறுதிசெய்",
                "అవును నిర్ధారించు",
                "हाँ पुष्टि",
            ]
        )
    ):
        is_spoken_confirmation = True
        intent = "confirm_plan"

    # 3. Rejection / Patta-Chitta / Agriculture subsidy detection (EN, TA, Tanglish, TE, HI)
    if any(
        k in lower
        for k in [
            "reject",
            "patta",
            "chitta",
            "land",
            "mismatch",
            "subsidy",
            "form",
            "application",
            "notice",
            "pending",
            "blocked",
            "agriculture",
            "farmer",
            "vivasayam",
            "uzhav",
            "pm-kisan",
            "pm kisan",
            "kisan",
            "பட்டா",
            "சிட்டா",
            "மானியம்",
            "நிராகரி",
            "விவசாய",
            "சர்வே",
            "వ్యవసాయ",
            "రైతు",
            "సబ్సిడీ",
            "తిరస్క",
            "రాలేదు",
            "పట్టా",
            "చిట్టా",
            "భూమి",
            "pattadar",
            "कृषि",
            "किसान",
            "सब्सिडी",
            "खारिज",
            "जमीन",
            "पट्टा",
            "खतौनी",
            "khaarij",
        ]
    ):
        intent = "rejection_recovery"
        trigger_notice_hint = True
        if "land_holding_acres" not in current_facts:
            extracted_facts["land_holding_acres"] = CitizenFact(
                key="land_holding_acres",
                label="Cultivable Land Holding",
                value=2.0,
                unit="acres",
                provenance="voice",
                confirmation_status=FactStatus.CONFIRMED,
                confidence=asr_confidence,
            )
        if any(
            m in lower
            for m in [
                "mismatch",
                "reject",
                "issue",
                "problem",
                "prachanai",
                "நிராகரி",
                "பிரச்சனை",
                "தவறு",
                "తిరస్క",
                "సమస్య",
                "సరిపోలిక",
                "రాలేదు",
                "खारिज",
                "अंतर",
                "समस्या",
                "khaarij",
            ]
        ):
            extracted_facts["patta_survey_consistent"] = CitizenFact(
                key="patta_survey_consistent",
                label="Patta/Chitta Survey Match",
                value=False,
                provenance="voice",
                confirmation_status=FactStatus.CONFLICTED,
                confidence=asr_confidence,
                conflict_note="Citizen reported land document / Patta-Chitta issue causing rejection.",
            )

    # 4. Women's Aid / Household / Pension intent
    if any(
        k in lower
        for k in [
            "woman",
            "women",
            "magalir",
            "kmut",
            "wife",
            "mother",
            "amma",
            "mahila",
            "మహిళ",
            "மகளிர்",
            "महिला",
            "pension",
            "ஓய்வூதியம்",
            "పెన్షన్",
            "पेंशन",
        ]
    ):
        if intent == "scheme_discovery":
            intent = "kmut_or_household"
        extracted_facts["has_woman_head_applicant"] = CitizenFact(
            key="has_woman_head_applicant",
            label="Woman Head in Household",
            value=True,
            provenance="voice",
            confirmation_status=FactStatus.CONFIRMED,
            confidence=asr_confidence,
        )

    # 5. Extract acreage if spoken explicitly
    acre_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:acre|acres|ஏக்கர்|ఎకర|एकड़)", lower)
    if acre_match:
        extracted_facts["land_holding_acres"] = CitizenFact(
            key="land_holding_acres",
            label="Cultivable Land Holding",
            value=float(acre_match.group(1)),
            unit="acres",
            provenance="voice",
            confirmation_status=FactStatus.CONFIRMED,
            confidence=asr_confidence,
        )

    # 6. Extract income & handle monthly vs annual unit ambiguity
    money_match = re.search(r"(?:rs\.?|inr|rupees|₹)?\s*(\d[\d,]{2,})\b", lower)
    raw_amount: int | None = None
    if money_match:
        raw_amount = int(money_match.group(1).replace(",", ""))
    else:
        lakh_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|lahk|లక్ష|लाख|லட்சம்)", lower)
        k_match = re.search(r"(\d+(?:\.\d+)?)\s*k\b", lower)
        if lakh_match:
            raw_amount = int(float(lakh_match.group(1)) * 100000)
        elif k_match:
            raw_amount = int(float(k_match.group(1)) * 1000)

    is_monthly = any(
        k in lower for k in ["month", "monthly", "maasam", "மாதம்", "மாசம்", "నెల", "महीना", "मासिक", "mahina"]
    )
    is_annual = any(
        k in lower for k in ["year", "yearly", "annual", "varusham", "வருடம்", "ஆண்டு", "సంవత్సర", "साल", "वार्षिक", "saal"]
    )

    patta_just_fixed = any(
        p in lower
        for p in [
            "patta fixed",
            "patta corrected",
            "survey corrected",
            "பட்டா சரிசெய்யப்பட்டது",
            "பட்டா சரி செய்யப்பட்டது",
            "பட்டா சரி",
            "पट्टा ठीक",
            "పట్టా సరిపోయింది",
        ]
    )
    if patta_just_fixed:
        extracted_facts["patta_survey_consistent"] = CitizenFact(
            key="patta_survey_consistent",
            label="Patta/Chitta Survey Match",
            value=True,
            provenance="voice",
            confirmation_status=FactStatus.CONFIRMED,
            confidence=asr_confidence,
        )

    asks_alt_doc = any(
        k in lower
        for k in [
            "voter",
            "eb bill",
            "alternative",
            "ration",
            "instead",
            "மாற்று",
            "குடும்ப அட்டை",
            "ரேஷன்",
            "రేషన్",
            "ప్రత్యామ్నాయ",
            "राशन",
            "वैकल्पिक",
        ]
    )
    asks_how_patta = any(
        k in lower for k in ["how", "vao", "fix", "repair", "correct patta", "எப்படி", "சரிசெய்ய", "ఎలా", "कैसे"]
    ) and any(k in lower for k in ["patta", "survey", "chitta", "பட்டா", "சிட்டா", "పట్టా", "पट्टा"])

    # Support spoken reply ("monthly" / "yearly") resolving an open AMBIGUOUS_UNIT income prompt
    pending_income = current_facts.get("annual_income_inr")
    if (
        raw_amount is None
        and pending_income is not None
        and pending_income.confirmation_status == FactStatus.PENDING_CLARIFICATION
        and isinstance(pending_income.value, (int, float))
        and (is_monthly ^ is_annual)
    ):
        resolved_amt = int(pending_income.value) * 12 if is_monthly else int(pending_income.value)
        extracted_facts["annual_income_inr"] = CitizenFact(
            key="annual_income_inr",
            label="Annual Household Income",
            value=resolved_amt,
            unit="INR/year",
            provenance="voice",
            confirmation_status=FactStatus.CONFIRMED,
            confidence=asr_confidence,
            version=pending_income.version + 1,
        )

    if raw_amount is not None and (
        any(
            k in lower
            for k in [
                "income",
                "salary",
                "earn",
                "varumaanam",
                "sambalam",
                "maasam",
                "varusham",
                "month",
                "year",
                "annual",
                "வருமானம்",
                "ఆదాయం",
                "నెల",
                "సంవత్సర",
                "आय",
                "कमाई",
                "महीना",
                "साल",
            ]
        )
        or raw_amount >= 1000
    ):
        if is_monthly and not is_annual:
            extracted_facts["annual_income_inr"] = CitizenFact(
                key="annual_income_inr",
                label="Annual Household Income",
                value=raw_amount * 12,
                unit="INR/year",
                provenance="voice",
                confirmation_status=FactStatus.CONFIRMED,
                confidence=asr_confidence,
            )
        elif is_annual and not is_monthly:
            extracted_facts["annual_income_inr"] = CitizenFact(
                key="annual_income_inr",
                label="Annual Household Income",
                value=raw_amount,
                unit="INR/year",
                provenance="voice",
                confirmation_status=FactStatus.CONFIRMED,
                confidence=asr_confidence,
            )
        else:
            extracted_facts["annual_income_inr"] = CitizenFact(
                key="annual_income_inr",
                label="Annual Household Income",
                value=raw_amount,
                unit="AMBIGUOUS_UNIT",
                provenance="voice",
                confirmation_status=FactStatus.PENDING_CLARIFICATION,
                confidence=asr_confidence,
                conflict_note=f"Spoken amount Rs. {raw_amount:,} needs monthly vs. annual unit clarification.",
            )
            clarifications.append(
                ClarificationPrompt(
                    id="clarify_income_unit",
                    fact_key="annual_income_inr",
                    reason="AMBIGUOUS_UNIT",
                    question_en=(
                        f"You mentioned Rs. {raw_amount:,}. Is that your monthly income or total annual income?"
                    ),
                    question_ta=(
                        f"நீங்கள் சொன்ன ரூ. {raw_amount:,} மாத வருமானமா அல்லது ஆண்டு வருமானமா?"
                    ),
                    question_tanglish=(
                        f"Neenga sonna Rs. {raw_amount:,} maasa varumaanama (monthly) illa varusha varumaanama (annual)?"
                    ),
                    question_te=(
                        f"మీరు చెప్పిన రూ. {raw_amount:,} నెలవారీ ఆదాయమా లేక సంవత్సర ఆదాయమా?"
                    ),
                    question_hi=(
                        f"आपने जो ₹{raw_amount:,} बताए, वह मासिक आय है या सालाना (वार्षिक) आय?"
                    ),
                    options=[
                        {
                            "label": f"Rs. {raw_amount:,} / Month (= Rs. {raw_amount * 12:,} / year)",
                            "label_ta": f"மாதம் ரூ. {raw_amount:,} (ஆண்டு ரூ. {raw_amount * 12:,})",
                            "label_tanglish": f"Maasam Rs. {raw_amount:,} (= Varusham Rs. {raw_amount * 12:,})",
                            "label_te": f"నెలకు రూ. {raw_amount:,} (సంవత్సరానికి రూ. {raw_amount * 12:,})",
                            "label_hi": f"₹{raw_amount:,} प्रति माह (सालाना ₹{raw_amount * 12:,})",
                            "value": raw_amount * 12,
                            "unit": "INR/year",
                        },
                        {
                            "label": f"Rs. {raw_amount:,} / Year (Annual)",
                            "label_ta": f"ஆண்டு ரூ. {raw_amount:,} (மொத்த வருமானம்)",
                            "label_tanglish": f"Varusham Rs. {raw_amount:,} (Annual Income)",
                            "label_te": f"సంవత్సరానికి రూ. {raw_amount:,} (వార్షిక ఆదాయం)",
                            "label_hi": f"₹{raw_amount:,} प्रति वर्ष (सालाना आय)",
                            "value": raw_amount,
                            "unit": "INR/year",
                        },
                    ],
                )
            )

    # 7. Helpful conversational replies across ALL 5 languages
    stripped_clean = re.sub(r"[!?. ,]+", " ", lower).strip()
    is_greeting = stripped_clean in {
        "hi",
        "hello",
        "hey",
        "hii",
        "hi there",
        "hello how are you",
        "hi how are you",
        "how are you",
        "how r u",
        "good morning",
        "good afternoon",
        "good evening",
        "vanakkam",
        "namaste",
        "namaskaram",
        "வணக்கம்",
        "नमस्ते",
        "నమస్కారం",
    }
    is_identity_query = any(
        k in lower
        for k in [
            "who are u",
            "who are you",
            "what are you",
            "what can you do",
            "what do you do",
            "who r u",
            "நீங்கள் யார்",
            "आप कौन हैं",
            "మీరు ఎవరు",
        ]
    )

    if clarifications:
        c = clarifications[0]
        reply_en, reply_ta, reply_tanglish, reply_te, reply_hi = (
            c.question_en,
            c.question_ta,
            c.question_tanglish,
            c.question_te,
            c.question_hi,
        )
        next_stage = WorkflowStage.CLARIFY
    elif is_identity_query:
        reply_en = "I'm JanSeva, your multilingual welfare recovery assistant! I check eligibility across 6 schemes (Uzhavar Pathukappu, PM-KISAN, KMUT, PM-SYM, PMAY-G, NSAP), diagnose rejection notices, and build a minimum-step action plan. Tell me about a rejected application or your yearly income."
        reply_ta = "நான் ஜன்சேவா — உங்கள் நலத்திட்ட வழிகாட்டி! 6 திட்டங்களுக்கான தகுதியைச் சரிபார்க்கவும், நிராகரிப்பு அறிவிப்புகளைப் படிக்கவும், எளிய செயல் திட்டம் உருவாக்கவும் உதவுவேன்."
        reply_tanglish = "Naan JanSeva, unga welfare assistant! 6 schemes eligibility check, rejection notice diagnosis, and simple action plan ready pannuven."
        reply_te = "నేను జనసేవ, మీ సంక్షేమ సహాయకుడిని! 6 పథకాల అర్హత తనిఖీ, తిరస్కరణ నోటీసు నిర్ధారణ మరియు దశలవారీ కార్యాచరణ ప్రణాళికను అందిస్తాను."
        reply_hi = "मैं जनसेवा हूँ, आपका कल्याण सहायक! मैं 6 सरकारी योजनाओं की पात्रता जांचने, अस्वीकृति नोटिस समझने और सरल कार्य-योजना बनाने में मदद करता हूँ।"
        next_stage = WorkflowStage.UNDERSTAND
    elif is_greeting:
        reply_en = "Hello! Welcome to JanSeva. Tell me what happened to your benefit application (for example, a Patta mismatch or missing document), or share your yearly family income to get started."
        reply_ta = "வணக்கம்! ஜன்சேவாவிற்கு வரவேற்கிறோம். உங்கள் விண்ணப்பத்தில் என்ன பிரச்சனை அல்லது உங்கள் குடும்ப ஆண்டு வருமானம் என்ன என்பதைச் சொல்லுங்கள்."
        reply_tanglish = "Vanakkam! JanSeva-kku varaverkirom. Unga application-la enna issue, illa kudumba annual income sollunga."
        reply_te = "నమస్కారం! జనసేవకు స్వాగతం. మీ దరఖాస్తులో ఉన్న సమస్య లేదా మీ కుటుంబ వార్షిక ఆదాయం చెప్పండి."
        reply_hi = "नमस्ते! जनसेवा में आपका स्वागत है। अपने आवेदन की समस्या (जैसे पट्टा या दस्तावेज़ की कमी) या परिवार की सालाना आय बताएं।"
        next_stage = WorkflowStage.UNDERSTAND
    elif is_spoken_confirmation:
        reply_en = "Thank you! Your checklist is confirmed and ready to download below."
        reply_ta = "நன்றி! உங்கள் செயல் திட்டம் உறுதிப்படுத்தப்பட்டது, கீழே பதிவிறக்கலாம்."
        reply_tanglish = "Nandri! Confirm panniyachu — unga action checklist-a keela download pannalam."
        reply_te = "ధన్యవాదాలు! మీ దరఖాస్తు ప్రణాళిక నిర్ధారించబడింది, క్రింద డౌన్‌లోడ్ చేసుకోవచ్చు."
        reply_hi = "धन्यवाद! आपकी कार्य-योजना की पुष्टि हो गई है, आप इसे नीचे डाउनलोड कर सकते हैं।"
        next_stage = WorkflowStage.EXPORT
    elif asks_alt_doc:
        reply_en = "Good news: For Uzhavar Pathukappu and KMUT, a Voter ID or Utility Bill works as Alternative Residence Proof, while PM-KISAN prefers Smart Ration Card."
        reply_ta = "நல்ல செய்தி: உழவர் பாதுகாப்பு மற்றும் மகளிர் உரிமைத் திட்டத்திற்கு வாக்காளர் அட்டை அல்லது மின் கட்டண ரசீது மாற்று இருப்பிடச் சான்றாக ஏற்கப்படும்; பிஎம்-கிசானுக்கு குடும்ப அட்டை சிறந்தது."
        reply_tanglish = "Nalla news: Uzhavar Pathukappu & KMUT-kku Voter ID / EB Bill alternative-a work aagum; PM-KISAN-kku Smart Ration Card best."
        reply_te = "శుభవార్త: ఉళవర్ మరియు మహిళా పథకాలకు ఓటర్ ఐడి లేదా విద్యుత్ బిల్లు ప్రత్యామ్నాయ నివాస పత్రంగా పనిచేస్తాయి; పీఎం-కిసాన్‌కు రేషన్ కార్డు మంచిది."
        reply_hi = "अच्छी खबर: किसान सुरक्षा और महिला योजना के लिए वोटर आईडी या बिजली बिल वैकल्पिक निवास प्रमाण के रूप में मान्य हैं; पीएम-किसान के लिए राशन कार्ड बेहतर है।"
        next_stage = WorkflowStage.RESOLVE
    elif asks_how_patta:
        reply_en = "To fix a Patta/Chitta survey mismatch, carry your tax receipt & registered deed to the Village Administrative Officer (VAO) / Taluk Surveyor or apply via Tamil Nilam / e-Sevai, then update your checklist below."
        reply_ta = "பட்டா/சிட்டா சர்வே எண் தவறைச் சரிசெய்ய, பத்திரம் மற்றும் வரி ரசீதுடன் கிராம நிர்வாக அலுவலர் (VAO) அல்லது தமிழ் நிலம் இ-சேவை மையத்தை அணுகவும்."
        reply_tanglish = "Patta survey mistake fix panna VAO / Taluk Surveyor kitta sale deed & tax receipt eduthuttu ponga, illa Tamil Nilam e-Sevai-la apply pannunga."
        reply_te = "పట్టా సర్వే నంబర్ తేడాను సరిచేయడానికి, దస్తావేజు & పన్ను రశీదుతో VAO / తాలూకా సర్వేయర్‌ను లేదా ఇ-సేవ కేంద్రాన్ని సంప్రదించండి."
        reply_hi = "पट्टा सर्वे नंबर सुधारने के लिए, जमीन के कागज़ात और रसीद लेकर ग्राम राजस्व अधिकारी (VAO) या ई-सेवा केंद्र पर जाएं।"
        next_stage = WorkflowStage.RESOLVE
    elif patta_just_fixed:
        reply_en = "Great! I marked your Patta/Chitta survey number as verified and updated your checklist below."
        reply_ta = "நல்லது! உங்கள் பட்டா/சிட்டா சர்வே எண் சரிபார்க்கப்பட்டதாகப் பதிவு செய்து, செயல் திட்டத்தைப் புதுப்பித்துள்ளேன்."
        reply_tanglish = "Super! Unga Patta/Chitta survey number verified nu update panni, checklist refresh panniyachu."
        reply_te = "బాగుంది! మీ పట్టా/చిట్టా సర్వే నంబర్ సరిపోయినట్లు నమోదు చేసి, క్రింద జాబితాను అప్‌డేట్ చేశాను."
        reply_hi = "बढ़िया! आपका पट्टा/चिट्टा सर्वे नंबर सत्यापित कर दिया गया है और नीचे आपकी कार्य-सूची अपडेट हो गई है।"
        next_stage = WorkflowStage.RESOLVE
    elif intent == "rejection_recovery":
        if "annual_income_inr" not in current_facts and "annual_income_inr" not in extracted_facts:
            clar = ClarificationPrompt(
                id="clarify_annual_income_needed",
                fact_key="annual_income_inr",
                reason="CONSEQUENTIAL_CONFIRM",
                question_en=(
                    "Got it — I found a land-record mismatch affecting your subsidy. "
                    "To check all schemes you qualify for, what is your family's yearly income?"
                ),
                question_ta=(
                    "புரிந்தது — உங்கள் மானியத்தில் பட்டா/நில ஆவணச் சிக்கல் உள்ளது. "
                    "பிற திட்டங்களைச் சரிபார்க்க, உங்கள் குடும்ப ஆண்டு வருமானம் எவ்வளவு?"
                ),
                question_tanglish=(
                    "Puriyuthu — land document issue-naala subsidy stop aayirukku. "
                    "Mattha schemes-um check panna, unga kudumba varuda varumaanam (annual income) evvalavu?"
                ),
                question_te=(
                    "అర్థమైంది — భూమి పత్రాల సమస్య వల్ల మీ సబ్సిడీ ఆగిపోయింది. "
                    "మీకు అర్హమైన అన్ని పథకాలను తనిఖీ చేయడానికి, మీ కుటుంబ వార్షిక ఆదాయం ఎంత?"
                ),
                question_hi=(
                    "समझ गया — भूमि दस्तावेज़ की गड़बड़ी के कारण आपकी सब्सिडी रुकी है। "
                    "बाकी योजनाएं जांचने के लिए, आपके परिवार की सालाना आय कितनी है?"
                ),
                options=[
                    {
                        "label": "Below Rs. 1,00,000 / year",
                        "label_ta": "ஆண்டுக்கு ரூ. 1,00,000-க்கு கீழ்",
                        "label_tanglish": "Varusham Rs. 1,00,000-kku keezha",
                        "label_te": "సంవత్సరానికి రూ. 1,00,000 లోపు",
                        "label_hi": "₹1,00,000 प्रति वर्ष से कम",
                        "value": 84000,
                        "unit": "INR/year",
                    },
                    {
                        "label": "Rs. 1,00,000 – 1,20,000 / year",
                        "label_ta": "ஆண்டுக்கு ரூ. 1,00,000 – 1,20,000",
                        "label_tanglish": "Varusham Rs. 1,00,000 – 1,20,000",
                        "label_te": "సంవత్సరానికి రూ. 1,00,000 – 1,20,000",
                        "label_hi": "₹1,00,000 – ₹1,20,000 प्रति वर्ष",
                        "value": 115000,
                        "unit": "INR/year",
                    },
                    {
                        "label": "Rs. 1,20,000 – 2,50,000 / year",
                        "label_ta": "ஆண்டுக்கு ரூ. 1,20,000 – 2,50,000",
                        "label_tanglish": "Varusham Rs. 1,20,000 – 2,50,000",
                        "label_te": "సంవత్సరానికి రూ. 1,20,000 – 2,50,000",
                        "label_hi": "₹1,20,000 – ₹2,50,000 प्रति वर्ष",
                        "value": 180000,
                        "unit": "INR/year",
                    },
                ],
            )
            clarifications.append(clar)
            reply_en, reply_ta, reply_tanglish, reply_te, reply_hi = (
                clar.question_en,
                clar.question_ta,
                clar.question_tanglish,
                clar.question_te,
                clar.question_hi,
            )
            next_stage = WorkflowStage.CLARIFY
        else:
            inc_val = (
                extracted_facts.get("annual_income_inr") or current_facts.get("annual_income_inr")
            )
            inc_str = f" (Rs. {int(inc_val.value):,}/year)" if inc_val and isinstance(inc_val.value, (int, float)) else ""
            reply_en = (
                f"Got it{inc_str} — I noted your subsidy/Patta rejection issue and updated your checklist below. "
                "Next, load or upload your rejection notice in Notice Check below so I can verify the exact survey mismatch and draft your VAO appeal letter."
            )
            reply_ta = (
                "உங்கள் விவரங்கள் புதுப்பிக்கப்பட்டு கீழே எளிய செயல் திட்டம் உருவாக்கப்பட்டுள்ளது."
            )
            reply_tanglish = (
                "Unga details save panni, keela simple action checklist ready panniyachu!"
            )
            reply_te = (
                "మీ వివరాలు సేవ్ చేయబడ్డాయి. మీరు చేయవలసిన తదుపరి దశలు క్రింద సిద్ధంగా ఉన్నాయి."
            )
            reply_hi = (
                "आपका विवरण अपडेट हो गया है और नीचे आपकी सरल कार्य-योजना तैयार है।"
            )
            next_stage = WorkflowStage.RESOLVE
    else:
        if "annual_income_inr" not in current_facts and "annual_income_inr" not in extracted_facts:
            clar = ClarificationPrompt(
                id="clarify_income_general",
                fact_key="annual_income_inr",
                reason="CONSEQUENTIAL_CONFIRM",
                question_en=(
                    "Welcome to JanSeva! Tell me if an application was rejected, or pick your family's yearly income below so I can check eligible schemes and missing documents."
                ),
                question_ta=(
                    "ஜனசேவாவிற்கு நல்வரவு! உங்கள் குடும்ப ஆண்டு வருமானத்தைத் தேர்ந்தெடுத்தால், உங்களுக்கான திட்டங்களையும் தேவையான சான்றிதழ்களையும் காண்பிக்கிறேன்."
                ),
                question_tanglish=(
                    "Vanakkam! Unga family annual income keela select pannunga — naan eligible schemes-um missing documents-um check panni solren."
                ),
                question_te=(
                    "జనసేవకు స్వాగతం! మీ కుటుంబ వార్షిక ఆదాయాన్ని క్రింద ఎంచుకోండి — మీకు ఏ పథకాలు వస్తాయో మరియు ఏ పత్రాలు కావాలో నేను చెబుతాను."
                ),
                question_hi=(
                    "जनसेवा में आपका स्वागत है! नीचे अपने परिवार की सालाना आय चुनें — मैं आपको सही योजनाएं और ज़रूरी दस्तावेज़ बताऊंगा।"
                ),
                options=[
                    {
                        "label": "Below Rs. 1,00,000 / year",
                        "label_ta": "ஆண்டுக்கு ரூ. 1,00,000-க்கு கீழ்",
                        "label_tanglish": "Varusham Rs. 1,00,000-kku keezha",
                        "label_te": "సంవత్సరానికి రూ. 1,00,000 లోపు",
                        "label_hi": "₹1,00,000 प्रति वर्ष से कम",
                        "value": 84000,
                        "unit": "INR/year",
                    },
                    {
                        "label": "Rs. 1,00,000 – 1,20,000 / year",
                        "label_ta": "ஆண்டுக்கு ரூ. 1,00,000 – 1,20,000",
                        "label_tanglish": "Varusham Rs. 1,00,000 – 1,20,000",
                        "label_te": "సంవత్సరానికి రూ. 1,00,000 – 1,20,000",
                        "label_hi": "₹1,00,000 – ₹1,20,000 प्रति वर्ष",
                        "value": 115000,
                        "unit": "INR/year",
                    },
                    {
                        "label": "Rs. 1,20,000 – 2,50,000 / year",
                        "label_ta": "ஆண்டுக்கு ரூ. 1,20,000 – 2,50,000",
                        "label_tanglish": "Varusham Rs. 1,20,000 – 2,50,000",
                        "label_te": "సంవత్సరానికి రూ. 1,20,000 – 2,50,000",
                        "label_hi": "₹1,20,000 – ₹2,50,000 प्रति वर्ष",
                        "value": 180000,
                        "unit": "INR/year",
                    },
                ],
            )
            clarifications.append(clar)
            reply_en, reply_ta, reply_tanglish, reply_te, reply_hi = (
                clar.question_en,
                clar.question_ta,
                clar.question_tanglish,
                clar.question_te,
                clar.question_hi,
            )
            next_stage = WorkflowStage.CLARIFY
        else:
            reply_en = "Your scheme eligibility and consolidated document checklist are updated below."
            reply_ta = "உங்கள் தகுதி மற்றும் தேவையான ஆவணப் பட்டியல் கீழே புதுப்பிக்கப்பட்டுள்ளது."
            reply_tanglish = "Unga schemes eligibility-um required documents list-um keela update aayiduchu."
            reply_te = "మీ పథకాల అర్హత మరియు అవసరమైన పత్రాల జాబితా క్రింద అప్‌డేట్ చేయబడింది."
            reply_hi = "आपकी योजनाओं की पात्रता और ज़रूरी दस्तावेज़ों की सूची नीचे अपडेट हो गई है।"
            next_stage = WorkflowStage.RESOLVE

    return {
        "intent": intent,
        "extracted_facts": extracted_facts,
        "clarifications": clarifications,
        "trigger_notice_hint": trigger_notice_hint,
        "is_spoken_confirmation": is_spoken_confirmation,
        "reply_en": reply_en,
        "reply_ta": reply_ta,
        "reply_tanglish": reply_tanglish,
        "reply_te": reply_te,
        "reply_hi": reply_hi,
        "next_stage": next_stage,
    }

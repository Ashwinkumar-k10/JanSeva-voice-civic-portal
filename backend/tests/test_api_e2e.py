"""End-to-end API, transactional state invalidation, voice fallback & latency benchmark tests."""

import os
import statistics
import sys
import tempfile
import time
from pathlib import Path

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

# Use isolated temp SQLite DB for tests
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_PATH"] = _tmp_db.name

from app.config import settings

settings.database_path = _tmp_db.name

from app.main import app


def test_full_voice_journey_and_consent_invalidation():
    with TestClient(app) as client:
        # 1. Health check works with zero external secret keys
        health = client.get("/api/health")
        assert health.status_code == 200
        assert "key not set" in health.json()["llm_mode"]
        assert health.json()["enable_real_govt_submission"] is False

        # 2. Create session
        s_resp = client.post("/api/sessions?mode=tamil_nadu&language=tanglish")
        assert s_resp.status_code == 200
        sid = s_resp.json()["session_id"]

        # 3. High noise ASR triggers verbal clarification instead of guessing
        noisy = client.post(
            f"/api/sessions/{sid}/voice",
            json={
                "text": "subsidy venum 15000",
                "language": "tanglish",
                "asr_confidence": 0.40,
                "noise_level_db": 85.0,
            },
        )
        assert noisy.status_code == 200
        assert len(noisy.json()["pending_clarifications"]) == 1
        assert noisy.json()["pending_clarifications"][0]["reason"] == "LOW_CONFIDENCE_ASR"

        # 4. Tanglish rejection utterance + ambiguous income unit
        v1 = client.post(
            f"/api/sessions/{sid}/voice",
            json={
                "text": "Enakku agriculture subsidy venum, last time land document issue nu reject pannitaanga, income 8000",
                "language": "tanglish",
                "asr_confidence": 0.94,
                "noise_level_db": 32.0,
            },
        )
        assert v1.status_code == 200
        data = v1.json()
        assert data["pending_clarifications"][0]["fact_key"] == "annual_income_inr"

        # 5. Clarify monthly vs annual unit atomically
        clarify = client.post(
            f"/api/sessions/{sid}/clarify",
            json={
                "fact_key": "annual_income_inr",
                "value": 96000,
                "unit": "INR/year",
                "expected_state_version": data["state_version"],
            },
        )
        assert clarify.status_code == 200
        assert clarify.json()["pending_clarifications"] == []

        # 6. Upload/select synthetic Patta/Chitta notice
        notice = client.post(
            f"/api/sessions/{sid}/notice",
            json={"preset_id": "patta_survey_mismatch", "grant_consent": True},
        )
        assert notice.status_code == 200
        assert notice.json()["rejection_diagnosis"]["detected_reason_code"] == "ERR_PATTA_SURVEY_MISMATCH"
        assert notice.json()["resolution_plan"]["readiness_blocked"] is True

        # 7. Resolve required documents step by step
        cur = notice.json()
        for doc_id in ["income_certificate", "residence_proof", "patta_chitta_corrected"]:
            upd = client.post(
                f"/api/sessions/{sid}/documents",
                json={
                    "document_id": doc_id,
                    "available": True,
                    "expected_state_version": cur["state_version"],
                },
            )
            assert upd.status_code == 200
            cur = upd.json()

        assert cur["resolution_plan"]["readiness_blocked"] is False
        assert cur["resolution_plan"]["readiness_percent"] == 100

        # 8. Stale version confirmation rejected (409)
        stale_conf = client.post(
            f"/api/sessions/{sid}/confirm",
            json={"confirm": True, "expected_state_version": cur["state_version"] - 1},
        )
        assert stale_conf.status_code == 409

        # 9. Valid version confirmation unlocks export
        ok_conf = client.post(
            f"/api/sessions/{sid}/confirm",
            json={"confirm": True, "expected_state_version": cur["state_version"]},
        )
        assert ok_conf.status_code == 200
        assert ok_conf.json()["confirmed_export_ready"] is True

        exp = client.get(f"/api/sessions/{sid}/export")
        assert exp.status_code == 200
        assert exp.json()["packet_version"] == f"v{cur['state_version']}"

        # 10. Material edit invalidates prior consent & blocks export until re-confirmed
        rev = client.post(
            f"/api/sessions/{sid}/documents",
            json={"document_id": "income_certificate", "available": False},
        )
        assert rev.status_code == 200
        assert rev.json()["confirmed_export_ready"] is False
        blocked_exp = client.get(f"/api/sessions/{sid}/export")
        assert blocked_exp.status_code == 403

        # 11. Deletion control works cleanly
        deleted = client.delete(f"/api/sessions/{sid}")
        assert deleted.status_code == 200
        assert client.get(f"/api/sessions/{sid}").status_code == 404


def test_reasoning_p95_latency_and_benchmark_comparison():
    with TestClient(app) as client:
        latencies_ms = []
        last_payload = None
        for _ in range(25):
            t0 = time.perf_counter()
            resp = client.get("/api/benchmark")
            latencies_ms.append((time.perf_counter() - t0) * 1000.0)
            assert resp.status_code == 200
            last_payload = resp.json()["benchmark"]

        p95 = sorted(latencies_ms)[int(0.95 * len(latencies_ms))]
        assert p95 < 500.0
        assert last_payload["benchmark_abc"]["independent_missing_requests"] == 5
        assert last_payload["benchmark_abc"]["janseva_distinct_actions"] == 2
        assert last_payload["tamil_nadu"]["duplicates_eliminated"] > 0


def test_telugu_and_hindi_multilingual_voice_support():
    with TestClient(app) as client:
        s_resp = client.post("/api/sessions?mode=tamil_nadu&language=te")
        assert s_resp.status_code == 200
        sid = s_resp.json()["session_id"]

        te_turn = client.post(
            f"/api/sessions/{sid}/voice",
            json={
                "text": "నాకు వ్యవసాయ సబ్సిడీ భూమి పట్టా సమస్య వల్ల తిరస్కరించబడింది, సంవత్సర ఆదాయం 95000",
                "language": "te",
                "asr_confidence": 0.93,
                "noise_level_db": 32.0,
            },
        )
        assert te_turn.status_code == 200
        assert te_turn.json()["facts"]["annual_income_inr"]["value"] == 95000
        assert len(te_turn.json()["assistant_reply_te"]) > 10

        hi_turn = client.post(
            f"/api/sessions/{sid}/voice",
            json={
                "text": "मुझे महिला सहायता और किसान योजना चाहिए, सालाना आय 90000",
                "language": "hi",
                "asr_confidence": 0.92,
                "noise_level_db": 30.0,
            },
        )
        assert hi_turn.status_code == 200
        assert hi_turn.json()["facts"]["has_woman_head_applicant"]["value"] is True
        assert len(hi_turn.json()["assistant_reply_hi"]) > 10


def test_tts_endpoint_generates_tamil_audio():
    with TestClient(app) as client:
        resp = client.post(
            "/api/tts",
            json={"text": "வணக்கம்! உங்கள் விவசாய மானியம் தயாராக உள்ளது.", "language": "ta"},
        )
        # Either returns valid audio/mpeg bytes when online or 503 offline fallback signal
        assert resp.status_code in (200, 503)
        if resp.status_code == 200:
            assert resp.headers["content-type"] == "audio/mpeg"
            assert len(resp.content) > 1000
            # Repeat request should hit in-memory LRU cache instantly
            t0 = time.perf_counter()
            cached_resp = client.post(
                "/api/tts",
                json={"text": "வணக்கம்! உங்கள் விவசாய மானியம் தயாராக உள்ளது.", "language": "ta"},
            )
            cached_ms = (time.perf_counter() - t0) * 1000.0
            assert cached_resp.status_code == 200
            assert cached_resp.content == resp.content
            assert cached_ms < 50.0


def test_image_upload_discloses_offline_ocr_limit_honestly():
    with TestClient(app) as client:
        sid = client.post("/api/sessions?mode=tamil_nadu&language=ta").json()["session_id"]
        resp = client.post(
            f"/api/sessions/{sid}/notice/upload",
            files={"file": ("patta-scan.png", b"\x89PNG\r\n\x1a\nfakebytes", "image/png")},
        )
        assert resp.status_code == 200
        diag = resp.json()["rejection_diagnosis"]
        assert diag["detected_reason_code"] == "ERR_IMAGE_OCR_UNCONFIGURED"
        assert diag["escalated_to_official"] is True


def test_spoken_numbers_multiturn_monthly_and_pdf_slip_export():
    with TestClient(app) as client:
        sid = client.post("/api/sessions?mode=tamil_nadu&language=ta").json()["session_id"]

        # 1. Spoken number words + Tamil acreage ("eighty thousand" / "ரெண்டு ஏக்கர்")
        r1 = client.post(
            f"/api/sessions/{sid}/voice",
            json={
                "text": "என் வருமானம் எட்டாயிரம் ரூபாய், ரெண்டு ஏக்கர் நிலம் உள்ளது",
                "language": "ta",
                "asr_confidence": 0.94,
                "noise_level_db": 32.0,
            },
        )
        assert r1.status_code == 200
        f1 = r1.json()["facts"]
        assert f1["land_holding_acres"]["value"] == 2.0
        assert f1["annual_income_inr"]["value"] == 8000
        assert f1["annual_income_inr"]["confirmation_status"] == "PENDING_CLARIFICATION"

        # 2. Multi-turn spoken clarification ("மாதம்") multiplies 8000 * 12 = 96000 cleanly
        r2 = client.post(
            f"/api/sessions/{sid}/voice",
            json={
                "text": "அது மாதம் வருமானம்",
                "language": "ta",
                "asr_confidence": 0.95,
                "noise_level_db": 30.0,
            },
        )
        assert r2.status_code == 200
        assert r2.json()["facts"]["annual_income_inr"]["value"] == 96000
        assert r2.json()["facts"]["annual_income_inr"]["confirmation_status"] == "CONFIRMED"

        # 3. English spoken number word ("one lakh") also normalizes cleanly
        r3 = client.post(
            f"/api/sessions/{sid}/voice",
            json={
                "text": "Actually our annual income is one lakh",
                "language": "en",
                "asr_confidence": 0.95,
                "noise_level_db": 30.0,
            },
        )
        assert r3.status_code == 200
        assert r3.json()["facts"]["annual_income_inr"]["value"] == 100000

        # 4. Complete documents, verify PDF export blocked before confirm (403) then succeeds (%PDF)
        assert client.get(f"/api/sessions/{sid}/export/pdf").status_code == 403
        cur = r3.json()
        for doc_id in ["patta_chitta_corrected", "income_certificate", "residence_proof", "identity_proof"]:
            cur = client.post(
                f"/api/sessions/{sid}/documents",
                json={"document_id": doc_id, "available": True, "expected_state_version": cur["state_version"]},
            ).json()
        conf = client.post(
            f"/api/sessions/{sid}/confirm",
            json={"confirm": True, "expected_state_version": cur["state_version"]},
        )
        assert conf.status_code == 200
        pdf_resp = client.get(f"/api/sessions/{sid}/export/pdf")
        assert pdf_resp.status_code == 200
        assert pdf_resp.headers["content-type"] == "application/pdf"
        assert pdf_resp.content.startswith(b"%PDF")
        assert len(pdf_resp.content) > 1500

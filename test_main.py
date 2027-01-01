"""API and fallback integration tests for Healora."""

from __future__ import annotations

import sys
from pathlib import Path

from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parent.parent
for folder in (ROOT, ROOT / "backend", ROOT / "agent", ROOT / "tools"):
    folder_str = str(folder)
    if folder_str not in sys.path:
        sys.path.insert(0, folder_str)

from backend.main import app  # noqa: E402

client = TestClient(app)


def test_health_endpoint() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert isinstance(body["ddinter_pairs"], int)
    assert isinstance(body["ddinter_drugs"], int)


def test_patient_check_detects_major_clash() -> None:
    payload = {
        "medicine": "ibuprofen",
        "current_medicines": ["warfarin"],
        "allergies": [],
        "pregnant": "no",
        "symptom_duration": "2 days",
        "language": "en",
    }
    response = client.post("/check", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["level"] == "red"
    assert any("warfarin" in reason.lower() for reason in body["reasons"])


def test_pro_endpoints_require_key() -> None:
    res = client.post("/interactions", json={"medicines": ["warfarin", "aspirin"]})
    assert res.status_code == 401

    res_ok = client.post(
        "/pro/compare",
        headers={"X-Pro-Key": "INTERN2026"},
        json={"medicines": ["warfarin", "aspirin"], "language": "ar"},
    )
    assert res_ok.status_code == 200
    body = res_ok.json()
    assert len(body["pairs"]) == 1
    assert body["pairs"][0]["level"] == "red"
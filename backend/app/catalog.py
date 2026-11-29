"""Versioned welfare scheme catalog and synthetic notice fixtures."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from .config import settings


@lru_cache(maxsize=1)
def load_catalog() -> dict[str, Any]:
    path = Path(settings.fixtures_dir) / "schemes_tn.json"
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


@lru_cache(maxsize=1)
def load_synthetic_notices() -> list[dict[str, Any]]:
    path = Path(settings.fixtures_dir) / "synthetic_notices.json"
    with path.open("r", encoding="utf-8") as f:
        data = json.load(f)
    return data.get("notices", [])


def get_schemes_for_mode(mode: str) -> list[dict[str, Any]]:
    catalog = load_catalog()
    if mode == "benchmark_abc":
        return catalog.get("benchmark_abc_schemes", [])
    return catalog.get("tamil_nadu_schemes", [])


def get_documents_map() -> dict[str, dict[str, Any]]:
    return load_catalog().get("documents", {})


def get_notice_by_id(notice_id: str) -> dict[str, Any] | None:
    for notice in load_synthetic_notices():
        if notice.get("id") == notice_id:
            return notice
    return None

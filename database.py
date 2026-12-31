"""DDInter CSV loader and pair checker for Healora."""

from __future__ import annotations

import csv
import logging
from pathlib import Path
from typing import Any

log = logging.getLogger("healora.database")

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent if HERE.name in {"agent", "tools", "backend", "db"} else HERE


def _candidate_csv_paths() -> list[Path]:
    search_dirs = [
        ROOT / "data" / "ddinter",
        ROOT / "data",
        ROOT,
    ]
    paths: list[Path] = []
    for folder in search_dirs:
        if not folder.exists():
            continue
        for file_path in sorted(folder.glob("*.csv")):
            name = file_path.name.lower()
            if "ddinter" in name or "interaction" in name:
                paths.append(file_path)
    return paths


def _normalize(name: str) -> str:
    return " ".join(str(name or "").strip().lower().split())


def load() -> tuple[dict[tuple[str, str], dict[str, Any]], set[str]]:
    """Return (pairs_map, known_drug_names). Empty when no CSV files exist."""
    pairs: dict[tuple[str, str], dict[str, Any]] = {}
    names: set[str] = set()

    for csv_path in _candidate_csv_paths():
        try:
            with csv_path.open("r", encoding="utf-8", errors="replace", newline="") as handle:
                reader = csv.DictReader(handle)
                if not reader.fieldnames:
                    continue
                fields = {f.strip().lower(): f for f in reader.fieldnames}
                col_a = fields.get("drug_a") or fields.get("drug1") or fields.get("drug_1")
                col_b = fields.get("drug_b") or fields.get("drug2") or fields.get("drug_2")
                col_level = fields.get("level") or fields.get("severity")
                if not (col_a and col_b):
                    continue

                for row in reader:
                    a = _normalize(row.get(col_a, ""))
                    b = _normalize(row.get(col_b, ""))
                    if not a or not b:
                        continue
                    names.add(a)
                    names.add(b)
                    key = tuple(sorted((a, b)))
                    level = str(row.get(col_level, "unknown") or "unknown").strip().lower()
                    pairs[key] = {
                        "pair": f"{a} + {b}",
                        "level": level,
                        "source": csv_path.name,
                    }
        except Exception:
            log.exception("Failed reading DDInter CSV: %s", csv_path)

    return pairs, names


def check_pairs(medicines: list[str]) -> list[dict[str, Any]]:
    """Check all unique medicine pairs against loaded DDInter records."""
    pairs, _names = load()
    cleaned = [m.strip() for m in medicines if m and m.strip()]
    results: list[dict[str, Any]] = []

    for i, first in enumerate(cleaned):
        for second in cleaned[i + 1 :]:
            key = tuple(sorted((_normalize(first), _normalize(second))))
            record = pairs.get(key)
            if record:
                results.append(record)
            else:
                results.append({
                    "pair": f"{first} + {second}",
                    "level": "unknown",
                    "source": "ddinter",
                    "note": "No DDInter CSV record found (not proof of safety).",
                })
    return results
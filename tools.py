"""Medicine lookup and interaction helper tools for Healora."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Optional

import database

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent if HERE.name in {"agent", "tools", "backend"} else HERE


def _load_medicines_map() -> dict[str, dict[str, Any]]:
    candidates = [
        ROOT / "data" / "medicines.json",
        ROOT / "medicines.json",
        ROOT / "agent" / "medicines.json",
    ]
    for path in candidates:
        if path.exists():
            raw = json.loads(path.read_text(encoding="utf-8"))
            data = raw.get("medicines", raw) if isinstance(raw, dict) else raw
            if isinstance(data, list):
                return {
                    (entry.get("canonical") or entry["names"][0]): entry
                    for entry in data
                    if isinstance(entry, dict) and (entry.get("canonical") or entry.get("names"))
                }
            if isinstance(data, dict):
                return {k: v for k, v in data.items() if isinstance(v, dict)}
    return {}


def _norm(value: Any) -> str:
    return " ".join(str(value or "").strip().lower().split())


def _iter_names(canonical: str, entry: dict[str, Any]) -> list[str]:
    names = entry.get("names", [])
    if isinstance(names, dict):
        flattened = [
            item
            for group in names.values()
            for item in (group if isinstance(group, list) else [group])
        ]
    else:
        flattened = list(names) if isinstance(names, list) else []
    return list(dict.fromkeys([canonical, *flattened]))


def lookup(name: str) -> Optional[dict[str, Any]]:
    """Resolve a brand/generic/multilingual name to its canonical medicine entry."""
    wanted = _norm(name)
    if not wanted:
        return None

    medicines = _load_medicines_map()
    for canonical, entry in medicines.items():
        aliases = {_norm(n) for n in _iter_names(canonical, entry)}
        if wanted in aliases:
            return {
                "canonical": canonical,
                "food_drink": entry.get("food_drink", []),
                "sources": entry.get("sources", []),
                "clashes": entry.get("clashes", {}),
                "reviewed": entry.get("reviewed", False),
            }
    return None


def lookup_pairs(medicines: list[str]) -> dict[str, Any]:
    """Combine local medicines.json clashes with DDInter CSV pair checks."""
    medicines_map = _load_medicines_map()
    resolved: dict[str, Optional[str]] = {}
    food_drink: dict[str, list[str]] = {}
    sources: list[str] = []

    for med in medicines:
        hit = lookup(med)
        canonical = hit["canonical"] if hit else None
        resolved[med] = canonical
        if hit:
            fd = hit.get("food_drink", [])
            food_drink[med] = fd if isinstance(fd, list) else [str(fd)]
            src = hit.get("sources", [])
            for s in (src if isinstance(src, list) else [src]):
                if s and s not in sources:
                    sources.append(s)

    pairs: list[dict[str, Any]] = []
    for i, first in enumerate(medicines):
        for second in medicines[i + 1 :]:
            a, b = resolved.get(first), resolved.get(second)
            clash = None
            if a and b:
                clash = (
                    medicines_map.get(a, {}).get("clashes", {}).get(b)
                    or medicines_map.get(b, {}).get("clashes", {}).get(a)
                )
            pairs.append({
                "pair": f"{first} + {second}",
                "level": clash.get("level", "unknown") if isinstance(clash, dict) else "unknown",
                "why": clash.get("why", "No record (not proof of safety)") if isinstance(clash, dict) else "No record (not proof of safety)",
            })

    return {
        "medicines": resolved,
        "pairs": pairs,
        "ddinter": database.check_pairs(medicines),
        "food_drink": food_drink,
        "sources": sources,
    }
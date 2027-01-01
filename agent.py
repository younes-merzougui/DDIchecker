
"""Groq-backed (with safe deterministic fallback) agent logic for Healora.""" 
 
from __future__ import annotations 
 
import json 
import os 
import urllib.error 
import urllib.request 
from typing import Any 
 
import tools 
 
GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions" 
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile") 
 
ACTION_TEXT = { 
    "orange": { 
        "en": "Check with a pharmacist or doctor before taking.", 
        "fr": "Demandez à un pharmacien ou à un médecin avant de prendre.", 
        "ar": "استشر صيدليا أو طبيبا قبل الاستعمال.", 
    }, 
    "red": { 
        "en": "Avoid this combination and contact a doctor urgently.", 
        "fr": "Évitez cette association et contactez un médecin en urgence.", 
        "ar": "تجنب هذا الجمع وتواصل مع طبيب بشكل عاجل.", 
    }, 
    "white": { 
        "en": "No known clash in local records; still confirm with a clinician.", 
        "fr": "Aucune interaction connue dans les données locales ; confirmez avec un soignant.", 
        "ar": "لا يوجد تعارض مسجل محليا؛ يُفضّل التأكيد مع مختص.", 
    }, 
} 
 
 
def _groq_chat(system_prompt: str, user_prompt: str) -> str | None: 
    api_key = os.getenv("GROQ_API_KEY", "").strip() 
    if not api_key: 
        return None 
 
    payload = { 
        "model": GROQ_MODEL, 
        "temperature": 0.2, 
        "response_format": {"type": "json_object"}, 
        "messages": [ 
            {"role": "system", "content": system_prompt}, 
            {"role": "user", "content": user_prompt}, 
        ], 
    } 
    req = urllib.request.Request( 
        GROQ_API_URL, 
        data=json.dumps(payload).encode("utf-8"), 
        headers={ 
            "Authorization": f"Bearer {api_key}", 
            "Content-Type": "application/json", 
            "User-Agent": "Healora/1.0", 
        }, 
        method="POST", 
    ) 
    try: 
        with urllib.request.urlopen(req, timeout=20) as resp: 
            body = json.loads(resp.read().decode("utf-8")) 
        return body["choices"][0]["message"]["content"] 
    except (OSError, KeyError, IndexError, json.JSONDecodeError): 
        return None 
 
 
def ask_patient( 
    patient: dict[str, Any], 
    skip_review: bool = False, 
) -> dict[str, Any]: 
    """Evaluate a patient request and return the shape expected by /check.""" 
    lang = patient.get("language", "en") 
    if lang not in ("en", "fr", "ar"): 
        lang = "en" 
    medicine = patient.get("medicine", "") 
    current = patient.get("current_medicines") 
    meds = [m for m in [medicine, *(current or [])] if m] 
 
    context = tools.lookup_pairs(meds) 
    reasons: list[str] = [] 
    level = "orange" 
 
    if patient.get("pregnant") == "yes": 
        reasons.append("Pregnancy reported; requires clinician verification.") 
        level = "red" 
 
    med_info = tools.lookup(medicine) 
    allergies = patient.get("allergies") 
    if allergies: 
        reasons.append(f"Reported allergies: {', '.join(allergies)}.") 
        hits = [tools.lookup(a) for a in allergies] 
        if med_info and any(h and h["canonical"] == med_info["canonical"] for h in hits): 
            level = "red" 
            reasons.append(f"Reported allergy to {medicine}.") 
 
    for pair in [*context.get("pairs", []), *context.get("ddinter", [])]: 
        p_level = str(pair.get("level", "")).lower() 
        if p_level in ("red", "major", "contraindicated"): 
            level = "red" 
            reasons.append(f"{pair['pair']}: {pair.get('why', 'Major interaction')}") 
        elif p_level in ("orange", "moderate"): 
            reasons.append(f"{pair['pair']}: {pair.get('why', 'Moderate interaction')}") 
 
    # white only when nothing is missing or unrecognized 
    complete = ( 
        current is not None
and allergies is not None 
        and all(context["medicines"].get(m) for m in meds) 
    ) 
    if not reasons and complete and med_info and (med_info.get("reviewed") or skip_review): 
        level = "white" 
 
    food_drink = sorted({ 
        item 
        for items in context.get("food_drink", {}).values() 
        for item in items 
    }) 
    fallback = { 
        "level": level, 
        "action": ACTION_TEXT[level][lang], 
        "reasons": reasons, 
        "symptom_duration": patient.get("symptom_duration", ""), 
        "food_drink": food_drink, 
        "explanation": ( 
            "Rule-based fallback used (no GROQ_API_KEY or LLM timeout). " 
            "No record is not proof of safety." 
        ), 
        "medicine": medicine, 
    } 
    llm_raw = _groq_chat( 
        system_prompt=( 
            "You are a cautious clinical drug-check assistant. Return JSON only with keys: " 
            "level (red|orange|white), action, reasons (list[str]), food_drink (list[str]), explanation." 
        ), 
        user_prompt=json.dumps({"patient": patient, "context": context}, ensure_ascii=False), 
    ) 
    if not llm_raw: 
        return fallback 
 
    try: 
        parsed = json.loads(llm_raw) 
        if not isinstance(parsed, dict): 
            return fallback 
        merged = {fallback, parsed} 
        # the AI may explain, but never lower the level the rules decided 
        rank = {"white": 0, "orange": 1, "red": 2} 
        if rank.get(str(merged.get("level")), -1) <= rank[level]: 
            merged["level"] = level 
            merged["action"] = fallback["action"] 
        extra = parsed.get("reasons") 
        merged["reasons"] = list(dict.fromkeys( 
            reasons + ([str(r) for r in extra] if isinstance(extra, list) else []))) 
        return merged 
    except json.JSONDecodeError: 
        return fallback 
def ask_professional( 
    medicines: list[str], 
    language: str = "en", 
) -> dict[str, Any]: 
    """Compare multiple medicines for professionals (/interactions, /pro/compare).""" 
    lang = language if language in ("en", "fr", "ar") else "en" 
    context = tools.lookup_pairs(medicines) 
    not_found = [m for m, canon in context["medicines"].items() if not canon] 
 
    reply = { 
        "medicines": context["medicines"], 
        "not_in_medicines_json": not_found, 
        "pairs": context["pairs"], 
        "ddinter": context["ddinter"], 
        "food_drink": context["food_drink"], 
        "summary": ( 
            f"Checked {len(medicines)} medicines ({lang}). " 
            "Review local clashes and DDInter entries; absence of a record does not prove safety." 
        ), 
        "sources": context["sources"], 
    } 
 
    llm_raw = _groq_chat( 
        system_prompt=( 
            "Summarize drug-drug interactions concisely for a healthcare professional. " 
            "Return JSON with key: summary (str)." 
        ), 
        user_prompt=json.dumps({"language": lang, "context": reply}, ensure_ascii=False), 
    ) 
    if llm_raw: 
        try: 
            parsed = json.loads(llm_raw) 
            if isinstance(parsed, dict) and isinstance(parsed.get("summary"), str) and parsed["summary"].strip(): 
                reply["summary"] = parsed["summary"].strip() 
        except json.JSONDecodeError: 
            pass 
    return reply

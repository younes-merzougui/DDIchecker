
"""Healora (DDIchecker) API. 
 
No safety rules live here: agent / tools / database decide, this file only 
validates input, calls them and shapes the reply. 
 
Run from the project root:  python -m uvicorn backend.main:app --reload 
""" 
import inspect 
import json 
import logging 
import os 
import secrets 
import sys 
from pathlib import Path 
from typing import Any, Optional 
from dotenv import load_dotenv 
from fastapi import FastAPI, Header, HTTPException 
from fastapi.middleware.cors import CORSMiddleware 
from pydantic import AliasChoices, BaseModel, Field, field_validator 
HERE = Path(__file__).resolve().parent 
ROOT = HERE.parent 
sys.path[:0] = [str(ROOT / "agent"), str(ROOT), str(HERE)] 
load_dotenv(ROOT / ".env")  # before the engine reads GROQ_API_KEY 
import database  # noqa: E402 
log = logging.getLogger("healora") 
def optional__import(name): 
    """agent/tools may not be delivered yet (or lack a Groq key).""" 
    try: 
        return __import__(name) 
    except Exception: 
        log.exception("%s.py could not be loaded", name) 
        return None 
agent = optional__import("agent") 
tools = optional__import("tools") 
DEMO_SKIP_REVIEW = os.getenv("DEMO_SKIP_REVIEW", "").strip().lower() == "true" 
LEVELS = ("red", "orange", "white", "emergency") 
app = FastAPI(title="Healora (DDIchecker)") 
app.add_middleware(CORSMiddleware, allow_origins=["*"], 
                   allow_methods=["*"], allow_headers=["*"]) 
 
EMERGENCY_ACTION = { 
    "en": "Get emergency help now.", 
    "fr": "Appelez les urgences maintenant.", 
    "ar": "اطلب المساعدة الطبية الطارئة الآن.", 
} 
CHECK_FIRST = { 
    "en": "Check with a pharmacist or doctor.", 
    "fr": "Demandez à un pharmacien ou à un médecin.", 
    "ar": "استشر صيدليا أو طبيبا.", 
} 
CHECK_FAILED = { 
    "en": "The check could not finish.", 
    "fr": "La vérification n'a pas pu se terminer.", 
    "ar": "تعذر إتمام الفحص.", 
} 
 
 
 
 
NONE_WORDS = {"no", "none", "non", "aucun", "لا"} 
UNKNOWN_WORDS = {"", "unknown", "i don't know", "i don’t know", 
                 "je ne sais pas", "لا أعرف"} 
 
 
def as_list(value: Any) -> Optional[list]: 
    """None means "I don't know"; [] means "none".""" 
    if value is None: 
        return None 
    if isinstance(value, str): 
        if value.strip().lower() in UNKNOWN_WORDS: 
            return None 
        value = value.split(",") 
    if not isinstance(value, list): 
        return value  # let pydantic reject it 
    items = [str(v).strip() for v in value if str(v).strip()] 
    if any(i.lower() in UNKNOWN_WORDS for i in items): 
        return None 
    return [i for i in items if i.lower() not in NONE_WORDS] 
def as_number(value: Any) -> Optional[float]: 
    try: 
        return float(str(value).strip().replace(",", ".")) 
    except ValueError: 
        return None 
class Patient(BaseModel): 
    medicine: str 
    emergency: Optional[list[str]] = None 
    age: Optional[int] = None 
    sex: str = "unknown" 
    weight_kg: Optional[float] = Field( 
        None, validation_alias=AliasChoices("weight_kg", "weight")) 
    pregnant: str = "unknown" 
    conditions: Optional[list[str]] = None 
    past_history: str = "" 
    allergies: Optional[list[str]] = None 
    allergy_reactions: str = "" 
    current_medicines: Optional[list[str]] = None 
    herbs_vitamins: list[str] = Field(default_factory=list) 
    symptoms: str = "" 
    symptom_duration: str = "" 
    symptom_severity: str = "" 
    illness_name: str = "" 
    doctor_confirmed: str = "unknown" 
    dose: str = "" 
    recommended_by: str = "" 
    language: str = "en" 
 
    @field_validator("medicine") 
    @classmethod 
    def medicine_required(cls, value): 
        if not value.strip(): 
            raise ValueError("medicine is required") 
        return value.strip()

    @field_validator("emergency", "conditions", "allergies", 
                     "current_medicines", mode="before") 
    @classmethod 
    def clean_lists(cls, value): 
        return as_list(value) 
 
    @field_validator("herbs_vitamins", mode="before") 
    @classmethod 
    def clean_herbs(cls, value): 
        return as_list(value) or [] 
 
    @field_validator("age", mode="before") 
    @classmethod 
    def clean_age(cls, value): 
        number = as_number(value) 
        return int(number) if number is not None and 0 <= number <= 120 else None 
 
    @field_validator("weight_kg", mode="before") 
    @classmethod 
    def clean_weight(cls, value): 
        number = as_number(value) 
        return number if number is not None and 0 < number <= 400 else None 
 
    @field_validator("sex", mode="before") 
    @classmethod 
    def clean_sex(cls, value): 
        value = str(value or "").strip().lower() 
        return value if value in ("male", "female") else "unknown" 
 
    @field_validator("pregnant", "doctor_confirmed", mode="before") 
    @classmethod 
    def clean_yes_no(cls, value): 
        value = str(value or "").strip().lower() 
        return value if value in ("yes", "no") else "unknown" 
 
    @field_validator("past_history", "allergy_reactions", "symptoms", 
                     "symptom_duration", "symptom_severity", "illness_name", 
                     "dose", "recommended_by", mode="before") 
    @classmethod 
    def clean_text(cls, value): 
        if isinstance(value, list): 
            value = ", ".join(str(v) for v in value) 
        return str(value or "").strip() 
 
    @field_validator("illness_name") 
    @classmethod 
    def no_is_not_a_disease(cls, value): 
        return "" if value.lower() in NONE_WORDS | UNKNOWN_WORDS else value 
 
    @field_validator("language", mode="before") 
    @classmethod 
    def clean_language(cls, value): 
        value = str(value or "").strip().lower() 
        return value if value in ("en", "fr", "ar") else "en" 
 
 
class MedicineQuery(BaseModel): 
    medicine: str 
    language: str = "en" 
 
 
class CompareRequest(BaseModel): 
    medicines: list[str] 
    language: str = "en" 
 
 
 
def call(func, argument, **optional): 
    """Call func(argument), adding only the keywords it really accepts.""" 
    accepted = inspect.signature(func).parameters 
    extra = {k: v for k, v in optional.items() if k in accepted} 
    return func(argument, **extra) 
 
 
def load_medicines() -> dict: 
    """medicines.json as {canonical: entry}.""" 
    for path in (ROOT / "data" / "medicines.json", ROOT / "medicines.json", 
                 ROOT / "agent" / "medicines.json"): 
        if path.exists(): 
            data = json.loads(path.read_text(encoding="utf-8")) 
            data = data.get("medicines", data) if isinstance(data, dict) else data 
            if isinstance(data, list): 
                data = {e.get("canonical") or e["names"][0]: e for e in data} 
            return {k: v for k, v in data.items() if isinstance(v, dict)} 
    log.error("medicines.json not found") 
    return {} 
 
 
def all_names(canonical: str, entry: dict) -> list: 
    names = entry.get("names", []) 
    if isinstance(names, dict):  # grouped by language 
        names = [n for group in names.values() 
                 for n in (group if isinstance(group, list) else [group])] 
    return list(dict.fromkeys([canonical, *names])) 
 
 
def resolve(name: str) -> Optional[str]: 
    lookup = getattr(tools, "lookup", None) 
    if lookup is None:  # search the names in medicines.json 
        wanted = name.strip().lower() 
        for canonical, entry in load_medicines().items(): 
            if wanted in (n.lower() for n in all_names(canonical, entry)): 
                return canonical
        return None 
    found = lookup(name) 
    if isinstance(found, dict): 
        found = (found.get("canonical") or found.get("active_ingredient") 
                 or found.get("ingredient")) 
    if found is not None and not isinstance(found, str): 
        raise TypeError(f"unexpected tools.lookup() result: {type(found)}") 
    return found or None 
def ddinter_loaded() -> bool: 
    try: 
        _pairs, names = database.load()  # empty when the CSV files are missing 
        return bool(names) 
    except Exception: 
        log.exception("DDInter could not be read") 
    
    return False 
 
 
def review_options() -> dict: 
    if not DEMO_SKIP_REVIEW or not hasattr(agent, "ask_patient"): 
        return {} 
    accepted = inspect.signature(agent.ask_patient).parameters 
    for name in ("skip_review","test_mode","test"): 
        if name in accepted: 
            return {name: True} 
    log.warning("DEMO_SKIP_REVIEW ignored: ask_patient() has no such option") 
    return {} 
 
 
def compare_from_data(names): 
    """Without ask_professional(): show what the data files record.""" 
    data = load_medicines() 
    found = {name: resolve(name) for name in names} 
    reply = {"medicines": found, 
             "not_in_medicines_json": [n for n, c in found.items() if not c], 
             "pairs": [], "ddinter": database.check_pairs(names), 
             "food_drink": {}, "sources": [], 
             "summary": "Data only, no AI summary. No record is not proof of safety."} 
    for i, first in enumerate(names): 
        for second in names[i + 1:]: 
            a, b = found[first], found[second] 
            clash = None 
            if a and b: 
                clash = (data[a].get("clashes", {}).get(b) 
                         or data[b].get("clashes", {}).get(a)) 
            reply["pairs"].append({ 
                "pair": f"{first} + {second}", 
                "level": clash["level"] if clash else "unknown", 
                "why": clash["why"] if clash else "No record (not proof of safety)"}) 
    for name, canonical in found.items(): 
        if canonical: 
            reply["food_drink"][name] = data[canonical].get("food_drink", []) 
            sources = data[canonical].get("sources", []) 
            reply["sources"] += [x for x in ([sources] if isinstance(sources, str) 
                                 else sources) if x not in reply["sources"]] 
    return reply 
 
 
 
 
def collect_sources(pairs, medicines) -> list: 
    """Unique sources found inside the pairs and medicines items.""" 
    items = list(pairs or []) 
    if isinstance(medicines, dict): 
        items += medicines.values() 
    found = [] 
    for item in items: 
        if not isinstance(item, dict): 
            continue 
        sources = item.get("sources") or [] 
        found += [sources] if isinstance(sources, str) else sources 
    return list(dict.fromkeys(found)) 
 
 
@app.get("/health") 
def health(): 
    return {"status": "ok", "medicines_count": len(load_medicines()), 
            "ddinter_loaded": ddinter_loaded()} 
 
 
@app.get("/medicines") 
def medicines(): 
    return {"items": [{"canonical": name, "names": all_names(name, entry)} 
                      for name, entry in load_medicines().items()]} 
 
 
@app.post("/find-medicine") 
def find_medicine(query: MedicineQuery): 
    typed = query.medicine.strip() 
    canonical = resolve(typed) if typed else None 
    known = {name.lower() for name in load_medicines()} 
    return {"match": canonical is not None, "medicine": typed, 
            "active_ingredient": canonical, 
            "in_medicines_json": bool(canonical) and canonical.lower() in known, 
            "source": "medicines.json"} 
 
 
@app.post("/check") 
def check(patient: Patient): 
    language = patient.language

    reply = {"level": "orange", "action": CHECK_FIRST[language], "reasons": [], 
             "symptom_duration": patient.symptom_duration, "food_drink": [], 
             "explanation": "", "medicine": patient.medicine} 
    if patient.emergency:  # never reaches Groq 
        reply.update(level="emergency", action=EMERGENCY_ACTION[language], 
                     reasons=patient.emergency) 
        return reply 
 
 
    try: 
        result = call(agent.ask_patient, patient.model_dump(), **review_options()) 
        reply.update({k: v for k, v in result.items() 
                      if k in reply and v is not None}) 
        if reply["level"] not in LEVELS: 
            raise ValueError(f"unknown level: {reply['level']}") 
    except Exception: 
        log.exception("patient check failed") 
        reply.update(level="orange", action=CHECK_FIRST[language], 
                     reasons=[CHECK_FAILED[language]], explanation="") 
    return reply 
 
 
@app.post("/interactions") 
@app.post("/pro/compare") 
def compare(body: CompareRequest, x_pro_key: str = Header("")): 
    expected = os.getenv("PRO_KEY") or "INTERN2026" 
    if not secrets.compare_digest(x_pro_key.encode(), expected.encode()): 
        raise HTTPException(401, "Missing or invalid X-Pro-Key") 
 
    names = [m.strip() for m in body.medicines if m.strip()] 
    if len(names) < 2: 
        raise HTTPException(400, "Give at least two medicines") 
 
    reply = {"medicines": {}, "not_in_medicines_json": [], "pairs": [], 
             "ddinter": [], "food_drink": {}, "summary": "", "sources": []} 
    try: 
        if hasattr(agent, "ask_professional"): 
            result = call(agent.ask_professional, names, language=body.language) 
        else: 
            result = compare_from_data(names) 
        reply.update({k: v for k, v in result.items() if k in reply}) 
        if not reply["sources"]: 
            reply["sources"] = collect_sources(reply["pairs"], reply["medicines"]) 
    except Exception: 
        log.exception("comparison failed") 
        # an error, so an empty list is never read as "no clash" 
        raise HTTPException(503, "The comparison could not finish") 
    return reply

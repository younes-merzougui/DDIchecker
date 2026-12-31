import json
from pathlib import Path
from typing import Literal, Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"],
                   allow_methods=["*"], allow_headers=["*"])

FILE = Path(__file__).parent.parent / "data" / "medicines.json"


class Patient(BaseModel):
    medicine: str
    emergency: Optional[list] = None
    age: Optional[int] = None
    sex: Optional[Literal["male", "female"]] = None
    weight: Optional[float] = None
    pregnant: Optional[Literal["yes", "no"]] = None
    conditions: Optional[list] = None
    past_illnesses: Optional[list] = None
    allergies: Optional[list] = None
    current_medicines: Optional[list] = None
    herbs: Optional[list] = None
    symptoms: Optional[list] = None
    symptoms_start: Optional[str] = None
    severity: Optional[str] = None
    illness_name: Optional[str] = None
    doctor_confirmed: Optional[str] = None
    dose: Optional[str] = None
    recommended_by: Optional[str] = None


def find(name):
    if not FILE.exists():
        return None, {}
    medicines = json.loads(FILE.read_text(encoding="utf-8"))
    name = name.strip().lower()
    for key, info in medicines.items():
        brands = [b.lower() for b in info.get("brands", [])]
        if name == key.lower() or name in brands:
            return key, info
    return None, {}


def answer(level, reasons):
    actions = {
        "red": "Do not take it yet. Call a doctor or pharmacist",
        "orange": "Check with a pharmacist or doctor first",
        "white": "No warning found. This does not promise it is safe",
    }
    return {"level": level, "reasons": reasons,
            "action": actions[level], "explanation": ""}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/find")
def find_medicine(name: str):
    key, info = find(name)
    return {"match": key is not None, "medicine": key}


@app.post("/check")
def check(p: Patient):
    if p.emergency:
        result = answer("red", p.emergency)
        result["action"] = "Get emergency help now"
        return result

    red = []
    orange = []
    key, info = find(p.medicine)

    # missing answers
    questions = ["emergency", "age", "sex", "weight", "conditions",
                 "past_illnesses", "allergies", "current_medicines",
                 "herbs", "symptoms"]
    if p.sex != "male":
        questions.append("pregnant")
    for q in questions:
        value = getattr(p, q)
        if value is None or "I don't know" in str(value):
            orange.append("Missing answer: " + q)

    if p.age is not None and p.age < 18:
        orange.append("Under 18")
    if p.sex != "male" and p.pregnant == "yes":
        orange.append("Pregnant or breastfeeding")
    if p.herbs:
        orange.append("Herbs are not checked")
    if not key:
        orange.append("This medicine is not in our list")
    elif not info.get("fully_checked"):
        orange.append("This medicine is not fully checked")

    if key:
        # allergies
        family = [a.lower() for a in info.get("allergies", []) + [key]]
        for allergy in p.allergies or []:
            if allergy.lower() in family:
                red.append("Allergy: " + allergy)

        # illnesses and pregnancy
        illnesses = (p.conditions or []) + (p.past_illnesses or [])
        if p.sex != "male" and p.pregnant == "yes":
            illnesses = illnesses + ["pregnancy", "breastfeeding"]
        for illness in illnesses:
            rule = info.get("conditions", {}).get(illness.lower())
            if rule and rule["level"] == "red":
                red.append(rule["why"])
            elif rule:
                orange.append(rule["why"])

        # other medicines
        for name in p.current_medicines or []:
            other_key, other_info = find(name)
            other = (other_key or name).lower()
            if other == key.lower():
                red.append("You already take " + key)
                continue
            clash = (info.get("clashes", {}).get(other)
                     or other_info.get("clashes", {}).get(key.lower()))
            if clash and clash["level"] == "red":
                red.append(clash["why"])
            elif clash:
                orange.append(clash["why"])
            if not other_info.get("fully_checked"):
                orange.append(name + " is not fully checked")

    if red:
        return answer("red", red + orange)
    if orange:
        return answer("orange", orange)
    return answer("white", [])

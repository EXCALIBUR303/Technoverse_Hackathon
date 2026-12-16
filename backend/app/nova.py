"""NOVA analyst. Provider abstraction: Gemini (live, needs GEMINI_API_KEY) or Demo (rule-built, clearly labelled).
NOVA only explains facts passed in `facts`; the demo provider never invents evidence."""
from __future__ import annotations

import json
import os
from typing import Protocol

import httpx
from pydantic import BaseModel, ValidationError


class NovaAnswer(BaseModel):
    what_happened: str
    why_it_matters: str
    evidence: list[str]
    what_to_do: list[str]
    what_to_learn: str


class Provider(Protocol):
    name: str
    def answer(self, topic: str, facts: dict, question: str | None) -> NovaAnswer: ...


class DemoProvider:
    name = "demo"

    def answer(self, topic: str, facts: dict, question: str | None) -> NovaAnswer:
        if topic == "incident":
            i = facts["incident"]
            ev = [f"{e['event_id']} · {e['timestamp']} · {e['detail']} (user={e['user']}, ip={e['source_ip']})" for e in i["evidence"]]
            return NovaAnswer(
                what_happened=f"{i['detection_reason']}. Affected system: {i['affected_system']}.",
                why_it_matters=f"Severity is {i['severity']}. Left unaddressed this pattern can lead to account takeover or data exposure on {i['affected_system']}.",
                evidence=ev, what_to_do=[i["recommended_action"], "Document the incident and confirm the status after containment."],
                what_to_learn=i.get("learning_point") or "Correlate events across time and source to separate noise from attacks.")
        if topic == "simulation":
            s = facts["simulation"]
            ch = s["changes"]
            if not ch:
                return NovaAnswer(what_happened=f"No configuration change is proposed for {s['device_name']}.", why_it_matters="The score stays the same.",
                                  evidence=[f"Device score {s['device']['after']['score']}"], what_to_do=["Toggle a setting to see the effect."], what_to_learn="Each setting has a published weight.")
            txt = ", ".join(f"{c['label']}: {c['from']} → {c['to']}" for c in ch)
            d, o = s["device"]["delta"], s["overall"]
            ev = [f"{it['label']}: weight {it['weight']}, penalty {it['penalty']}" for it in s["device"]["after"]["items"] if not it["secure"]] or ["No insecure settings remain on this device."]
            return NovaAnswer(
                what_happened=f"Modelled change on {s['device_name']}: {txt}. Device score {s['device']['before']['score']} → {s['device']['after']['score']} ({d:+}); overall {o['before']} → {o['after']} ({o['delta']:+}).",
                why_it_matters=("Overall network risk level moves from {} to {}.".format(o["risk_before"]["label"], o["risk_after"]["label"]) if o["risk_changed"] else f"Overall network risk level stays {o['risk_after']['label']}."),
                evidence=ev, what_to_do=[it["fix"] for it in s["device"]["after"]["items"] if not it["secure"]][:3] or ["Keep this configuration and monitor for drift."],
                what_to_learn="Scores come from transparent weighted rules (shared/scoring-rules.json); this is a training model, not an audit.")
        if topic == "insight":
            i = facts["insight"]
            return NovaAnswer(what_happened=i["headline"], why_it_matters=i["detail"], evidence=i["evidence"], what_to_do=[i["action"]], what_to_learn=i["learn"])
        if topic == "scan":
            f = facts["scan"]
            top = f["findings"][:5]
            return NovaAnswer(
                what_happened=f"The scanner found {len(f['findings'])} issue(s) across {f['lines_scanned']} lines; scan score {f['score']}/100.",
                why_it_matters="Configuration mistakes like exposed secrets and debug flags are common, easy to exploit entry points.",
                evidence=[f"line {x['line']}: {x['title']} ({x['severity']})" for x in top], what_to_do=[x["fix"] for x in top[:3]],
                what_to_learn="Secrets belong in a secret manager, never in config files under version control.")
        return NovaAnswer(what_happened="No specific context was selected.", why_it_matters="NOVA explains incidents, simulations and scan results.",
                          evidence=[], what_to_do=["Pick an incident, device or simulation to analyse."], what_to_learn="Context lets analysis cite real evidence.")


class GeminiProvider:
    name = "gemini"

    def __init__(self, key: str):
        self.key = key
        self.model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

    def answer(self, topic: str, facts: dict, question: str | None) -> NovaAnswer:
        prompt = ("You are NOVA, a defensive cybersecurity analyst for a TRAINING simulation using synthetic data. "
                  "Use ONLY the facts provided. Never invent evidence, IPs, or events. Reply as JSON with keys: "
                  "what_happened (string), why_it_matters (string), evidence (array of strings quoting the facts), "
                  "what_to_do (array of strings), what_to_learn (string).\n"
                  f"FACTS: {json.dumps(facts, default=str)[:12000]}\nQUESTION: {question or 'Explain this.'}")
        r = httpx.post(f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent",
                       headers={"x-goog-api-key": self.key},
                       json={"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2}},
                       timeout=25)
        r.raise_for_status()
        text = r.json()["candidates"][0]["content"]["parts"][0]["text"]
        return NovaAnswer.model_validate_json(text)


def get_provider() -> Provider:
    key = os.getenv("GEMINI_API_KEY")
    return GeminiProvider(key) if key else DemoProvider()


def ask(topic: str, facts: dict, question: str | None = None) -> dict:
    prov = get_provider()
    fallback = None
    try:
        ans = prov.answer(topic, facts, question)
    except (httpx.HTTPError, ValidationError, KeyError, ValueError) as e:
        fallback = f"{type(e).__name__}"
        prov = DemoProvider()
        ans = prov.answer(topic, facts, question)
    return {**ans.model_dump(), "provider": prov.name, "live": prov.name != "demo", "fallback_reason": fallback,
            "label": "Live AI (Gemini)" if prov.name == "gemini" else "Demo mode — answer built from detection results, no LLM call",
            "disclaimer": "Training simulation with synthetic data. Not a certified security audit."}

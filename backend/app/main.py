from __future__ import annotations

import hashlib
import json
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel
from sqlalchemy import delete, select

from . import attack_paths, drift, incidents, missions, nova, privacy, scoring
from .db import Baseline, DeviceConfig, IncidentState, get_configs, init_db, session
from .detection import anomaly_scores, events_df, run_detections
from .rules import DATA, device_def, rules, topology
from .scanner import scan_text

BRAND = "ConfigShield AI"


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(title=f"{BRAND} API", version="0.1.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"], allow_methods=["*"], allow_headers=["*"])


def _all_configs() -> dict[str, dict]:
    base = {d["id"]: dict(d["default_config"]) for d in topology()["devices"]}
    for k, v in get_configs().items():
        base[k] = {**base.get(k, {}), **v}
    return base


def _device_status(bd: dict, inc_by_sys: dict, isolated: set) -> str:
    if bd["device_id"] in isolated:
        return "isolated"
    sevs = [i["severity"] for i in inc_by_sys.get(bd["device_id"], []) if i["status"] == "open"]
    if "critical" in sevs or bd["risk"]["id"] == "critical":
        return "critical"
    if sevs or bd["risk"]["id"] in ("high", "moderate"):
        return "warning"
    return "healthy"


def devices_view() -> dict:
    cfgs = _all_configs()
    ov = scoring.overall_score(cfgs)
    incs = incidents.list_incidents()
    by_sys: dict[str, list] = {}
    for i in incs:
        by_sys.setdefault(i["affected_system"], []).append(i)
    iso = incidents.isolated_devices()
    devs = []
    for bd in ov["devices"]:
        d = device_def(bd["device_id"])
        devs.append({**bd, "kind": d["kind"], "zone": d["zone"], "position": d["position"], "criticality": d["criticality"],
                     "status": _device_status(bd, by_sys, iso),
                     "open_incidents": [{"id": i["id"], "event_type": i["event_type"], "severity": i["severity"]} for i in by_sys.get(bd["device_id"], []) if i["status"] == "open"],
                     "connected": sorted({b if a == bd["device_id"] else a for a, b in topology()["edges"] if bd["device_id"] in (a, b)})})
    return {"overall": {"score": ov["score"], "risk": ov["risk"]}, "devices": devs, "edges": topology()["edges"]}


@app.get("/api/health")
def health():
    return {"status": "ok", "brand": BRAND, "nova_provider": nova.get_provider().name}


@app.get("/api/devices")
def devices():
    return devices_view()


class SimReq(BaseModel):
    device_id: str
    config: dict[str, bool]


@app.post("/api/simulate")
def simulate(req: SimReq):
    try:
        device_def(req.device_id)
    except KeyError:
        raise HTTPException(404, "unknown device")
    return scoring.simulate(req.device_id, _all_configs()[req.device_id], req.config)


@app.post("/api/simulate/apply")
def simulate_apply(req: SimReq):
    try:
        d = device_def(req.device_id)
    except KeyError:
        raise HTTPException(404, "unknown device")
    new = {**_all_configs()[req.device_id], **{k: v for k, v in req.config.items() if k in d["settings"]}}
    with session() as s:
        s.merge(DeviceConfig(device_id=req.device_id, config=new))
        s.commit()
    return devices_view()


@app.post("/api/simulate/reset")
def simulate_reset():
    with session() as s:
        s.execute(delete(DeviceConfig))
        s.commit()
    return devices_view()


@app.get("/api/rules")
def get_rules():
    r = rules()
    return {"settings": r["settings"], "risk_levels": r["risk_levels"], "disclaimer": r["disclaimer"]}


@app.get("/api/events")
def events(limit: int = 100, event_type: str | None = None):
    df = events_df()
    if event_type:
        df = df[df.event_type == event_type]
    df = df.tail(limit).copy()
    df["timestamp"] = df["timestamp"].dt.strftime("%Y-%m-%d %H:%M:%S")
    return {"synthetic": True, "total": len(events_df()), "events": json.loads(df.to_json(orient="records"))}


@app.get("/api/anomalies")
def anomalies():
    return {"model": "IsolationForest (random_state=42), supplementary signal only", "users": anomaly_scores()}


@app.get("/api/incidents")
def list_incidents():
    return {"synthetic": True, "incidents": incidents.list_incidents()}


@app.get("/api/incidents/{iid}")
def get_incident(iid: str):
    inc = incidents.get_incident(iid)
    if not inc:
        raise HTTPException(404, "incident not found")
    return inc


class ActionReq(BaseModel):
    action: str


@app.post("/api/incidents/{iid}/action")
def incident_action(iid: str, req: ActionReq):
    inc = incidents.apply_action(iid, req.action)
    if not inc:
        raise HTTPException(404, "incident or action not found")
    return {**inc, "simulated": True}


@app.get("/api/incidents/{iid}/report", response_class=PlainTextResponse)
def incident_report(iid: str):
    inc = incidents.get_incident(iid)
    if not inc:
        raise HTTPException(404, "incident not found")
    return incidents.report_markdown(inc)


@app.post("/api/incidents/reset")
def incidents_reset():
    with session() as s:
        s.execute(delete(IncidentState))
        s.commit()
    return {"ok": True}


class ScanReq(BaseModel):
    text: str
    filename: str | None = None


@app.get("/api/scan/sample")
def scan_sample():
    return {"filename": "sample.env", "text": (DATA / "sample.env").read_text()}


@app.post("/api/scan")
def scan(req: ScanReq):
    if len(req.text) > 200_000:
        raise HTTPException(413, "input too large")
    return scan_text(req.text)


@app.get("/api/attack-paths")
def attack_paths_ep(include_sample_scan: bool = True):
    tags = scan_text((DATA / "sample.env").read_text())["tags"] if include_sample_scan else []
    return {"paths": attack_paths.compute_paths(_all_configs(), tags), "scan_tags_used": tags}


@app.get("/api/drift")
def drift_state():
    snap = drift.snapshot(_all_configs())
    with session() as s:
        base = s.scalars(select(Baseline).order_by(Baseline.id.desc())).first()
    cur = drift.digest(snap)
    if not base:
        return {"baseline": None, "current_digest": cur, "drifted": False, "changes": []}
    ch = drift.diff(base.snapshot, snap)
    return {"baseline": {"digest": base.digest, "at": base.at.isoformat()}, "current_digest": cur, "drifted": base.digest != cur, "changes": ch}


@app.post("/api/drift/baseline")
def drift_set_baseline():
    snap = drift.snapshot(_all_configs())
    with session() as s:
        s.add(Baseline(digest=drift.digest(snap), snapshot=snap))
        s.commit()
    return drift_state()


@app.get("/api/privacy")
def privacy_ep():
    return {"synthetic": True, "apps": privacy.analyze()}


@app.get("/api/insight")
def insight():
    """NOVA AI Insight card payload computed from live application state."""
    cfgs = _all_configs()
    ov = scoring.overall_score(cfgs)
    best = None
    for b in ov["devices"]:
        for it in b["items"]:
            if not it["secure"]:
                sim = scoring.simulate(b["device_id"], cfgs[b["device_id"]], {it["key"]: not it["value"]})
                if best is None or sim["overall"]["delta"] > best["sim"]["overall"]["delta"]:
                    best = {"device": b, "item": it, "sim": sim}
    if not best:
        facts = {"headline": "All modelled settings are in their secure state.", "detail": "No insecure configuration was found in the simulation.",
                 "evidence": [f"Overall score {ov['score']}"], "action": "Review drift against your baseline.", "learn": "Security is a continuous process."}
        return {**facts, "overall": ov["score"], "target": None, "nova": nova.ask("insight", {"insight": facts})}
    it, dev, sim = best["item"], best["device"], best["sim"]
    facts = {"headline": f"Your {dev['name'].lower()} has {it['label']} set to an insecure value ({'ON' if it['value'] else 'OFF'}).",
             "detail": it["why"] + f" Fixing it raises the modelled overall score by {sim['overall']['delta']:+} points.",
             "evidence": [f"{dev['name']}: {it['label']} weight {it['weight']}", f"Overall score now {ov['score']} → {sim['overall']['after']} if fixed"],
             "action": it["fix"], "learn": "Prioritise the change with the biggest weighted improvement."}
    return {**facts, "overall": ov["score"], "risk": ov["risk"],
            "target": {"device_id": dev["device_id"], "setting": it["key"], "proposed_value": not it["value"]},
            "projected_delta": sim["overall"]["delta"], "nova": nova.ask("insight", {"insight": facts}),
            "cta": {"label": "Run What-If Simulation", "href": f"/simulator?device={dev['device_id']}&setting={it['key']}"}}


class NovaReq(BaseModel):
    topic: str
    incident_id: str | None = None
    device_id: str | None = None
    config: dict[str, bool] | None = None
    scan_text: str | None = None
    question: str | None = None


@app.post("/api/nova")
def nova_ep(req: NovaReq):
    if req.topic == "incident":
        inc = incidents.get_incident(req.incident_id or "")
        if not inc:
            raise HTTPException(404, "incident not found")
        return nova.ask("incident", {"incident": inc}, req.question)
    if req.topic == "simulation":
        if not req.device_id:
            raise HTTPException(422, "device_id required")
        sim = scoring.simulate(req.device_id, _all_configs()[req.device_id], req.config or {})
        return nova.ask("simulation", {"simulation": sim}, req.question)
    if req.topic == "scan":
        return nova.ask("scan", {"scan": scan_text(req.scan_text or (DATA / "sample.env").read_text())}, req.question)
    if req.topic == "insight":
        i = insight()
        return i["nova"]
    return nova.ask("general", {}, req.question)


@app.get("/api/missions")
def missions_list():
    return {"missions": [{**missions.public(m), "progress": missions.progress(m["id"])} for m in missions.all_missions()]}


@app.get("/api/missions/{mid}")
def mission_get(mid: str):
    m = missions.get_mission(mid)
    if not m:
        raise HTTPException(404, "mission not found")
    return {**missions.public(m), "progress": missions.progress(mid)}


class AnswerReq(BaseModel):
    step_id: str
    choice: str


@app.post("/api/missions/{mid}/answer")
def mission_answer(mid: str, req: AnswerReq):
    m = missions.get_mission(mid)
    if not m or not any(s["id"] == req.step_id for s in m["steps"]):
        raise HTTPException(404, "mission or step not found")
    return {**missions.answer(mid, req.step_id, req.choice), "progress": missions.progress(mid)}


@app.get("/api/missions/{mid}/result")
def mission_result(mid: str):
    if not missions.get_mission(mid):
        raise HTTPException(404, "mission not found")
    r = missions.result(mid)
    wrong = [d for d in r["decisions"] if not d["correct"]]
    r["nova_feedback"] = ("Strong result — you made every call correctly." if not wrong else
                          f"Review {len(wrong)} decision(s): " + " ".join(d["explanation"] for d in wrong[:2]))
    order = [m["id"] for m in missions.all_missions()]
    nxt = next((m for m in order if missions.progress(m)["status"] != "completed" and m != mid), None)
    r["next_mission"] = nxt
    return r


@app.post("/api/missions/{mid}/reset")
def mission_reset(mid: str):
    missions.reset(mid)
    return missions.progress(mid)


@app.get("/api/learning")
def learning():
    ms = missions.all_missions()
    prog = {m["id"]: missions.progress(m["id"]) for m in ms}
    cats = [{"category": m["category"], "mission_id": m["id"], "title": m["title"], "score": prog[m["id"]]["score"] if prog[m["id"]]["status"] == "completed" else 0,
             "status": prog[m["id"]]["status"]} for m in ms]
    done = [p for p in prog.values() if p["status"] == "completed"]
    ach = []
    if done:
        ach.append({"id": "first", "title": "First mission completed"})
    if any(p["score"] == 100 for p in done):
        ach.append({"id": "perfect", "title": "Perfect score on a mission"})
    if len(done) == len(ms):
        ach.append({"id": "all", "title": "All missions completed"})
    nxt = next((m for m in ms if prog[m["id"]]["status"] != "completed"), None)
    handled = [i for i in incidents.list_incidents() if i["status"] != "open"]
    return {"overall_progress": round(100 * len(done) / len(ms)), "completed": len(done), "total": len(ms), "categories": cats, "achievements": ach,
            "investigations": [{"id": i["id"], "type": i["event_type"], "status": i["status"]} for i in handled],
            "next_mission": nxt and {"id": nxt["id"], "title": nxt["title"]}}


@app.get("/api/overview")
def overview():
    dv = devices_view()
    incs = incidents.list_incidents()
    lr = learning()
    return {"overall": dv["overall"], "device_count": len(dv["devices"]), "status_counts": {s: sum(1 for d in dv["devices"] if d["status"] == s) for s in ("healthy", "warning", "critical", "isolated")},
            "recent_events": [i for i in incs][:5], "open_incidents": sum(1 for i in incs if i["status"] == "open"),
            "attack_paths": len(attack_paths_ep()["paths"]), "learning": lr, "synthetic": True}


@app.get("/api/passport")
def passport():
    dv = devices_view()
    scan = scan_text((DATA / "sample.env").read_text())
    d = drift_state()
    pr = privacy.analyze()
    paths = attack_paths_ep()["paths"]
    score = round(0.5 * dv["overall"]["score"] + 0.3 * scan["score"] + 0.2 * (100 - 25 * sum(1 for a in pr if a["risk_level"] == "high")), 1)
    grade = "A" if score >= 85 else "B" if score >= 70 else "C" if score >= 55 else "D"
    fp = hashlib.sha256(json.dumps({"s": score, "d": d["current_digest"]}).encode()).hexdigest()[:16]
    return {"grade": grade, "score": score, "fingerprint": fp, "synthetic": True,
            "checks": [
                {"label": "Configuration score", "value": dv["overall"]["score"], "ok": dv["overall"]["score"] >= 70},
                {"label": "Config scan score (sample.env)", "value": scan["score"], "ok": scan["score"] >= 70},
                {"label": "Open attack paths", "value": len(paths), "ok": len(paths) == 0},
                {"label": "Configuration drift", "value": "none" if not d["drifted"] else f"{len(d['changes'])} change(s)", "ok": not d["drifted"]},
                {"label": "High-risk app permissions", "value": sum(1 for a in pr if a["risk_level"] == "high"), "ok": not any(a["risk_level"] == "high" for a in pr)}],
            "disclaimer": rules()["disclaimer"]}


@app.get("/api/reports/summary", response_class=PlainTextResponse)
def report_summary():
    dv = devices_view()
    scan = scan_text((DATA / "sample.env").read_text())
    paths = attack_paths_ep()["paths"]
    lines = [f"# {BRAND} security summary", "", "*Educational simulation, synthetic data. Not a certified audit.*", "",
             f"**Overall score:** {dv['overall']['score']} ({dv['overall']['risk']['label']})", "", "## Devices"]
    lines += [f"- {d['name']}: {d['score']} ({d['status']})" for d in dv["devices"]]
    lines += ["", "## Attack paths"] + ([f"- [{p['severity']}] {p['title']} — fix first: {p['fix_first_label']}" for p in paths] or ["- None"])
    lines += ["", "## Scanner findings (sample.env)"] + [f"- line {f['line']}: {f['title']} ({f['severity']})" for f in scan["findings"]]
    lines += ["", "## Incidents"] + [f"- [{i['severity']}] {i['event_type']} on {i['affected_system']} — {i['status']}" for i in incidents.list_incidents()]
    return "\n".join(lines) + "\n"

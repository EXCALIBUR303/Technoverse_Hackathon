from __future__ import annotations

from sqlalchemy import select

from .db import IncidentState, session
from .detection import run_detections

ACTIONS = {
    "mark_reviewed": ("reviewed", "Marked as reviewed by analyst (simulated)."),
    "account_protection": ("contained", "Temporary account protection applied: sessions revoked, password reset forced (SIMULATED)."),
    "isolate_device": ("contained", "Affected device isolated from the network (SIMULATED)."),
}


def _states() -> dict[str, IncidentState]:
    with session() as s:
        return {r.incident_id: r for r in s.scalars(select(IncidentState))}


def list_incidents() -> list[dict]:
    st = _states()
    out = []
    for d in run_detections():
        s = st.get(d["id"])
        out.append({**d, "status": s.status if s else "open", "actions": list(s.actions) if s else []})
    return out


def get_incident(iid: str) -> dict | None:
    return next((i for i in list_incidents() if i["id"] == iid), None)


def apply_action(iid: str, action: str) -> dict | None:
    inc = get_incident(iid)
    if not inc or action not in ACTIONS:
        return None
    status, msg = ACTIONS[action]
    with session() as s:
        row = s.get(IncidentState, iid) or IncidentState(incident_id=iid, status="open", actions=[])
        row.status = status
        row.actions = [*row.actions, {"action": action, "note": msg}]
        s.merge(row)
        s.commit()
    return get_incident(iid)


def isolated_devices() -> set[str]:
    return {i["affected_system"] for i in list_incidents() if any(a["action"] == "isolate_device" for a in i["actions"])}


def report_markdown(inc: dict) -> str:
    ev = "\n".join(f"- `{e['event_id']}` {e['timestamp']} {e['event_type']} user={e['user']} ip={e['source_ip']} — {e['detail']}" for e in inc["evidence"])
    acts = "\n".join(f"- {a['note']}" for a in inc["actions"]) or "- None yet"
    return (f"# Incident report: {inc['event_type']}\n\n*Simulated training data — not a real incident.*\n\n"
            f"- **ID:** {inc['id']}\n- **Severity:** {inc['severity']}\n- **Status:** {inc['status']}\n"
            f"- **Affected system:** {inc['affected_system']}\n- **First seen:** {inc['timestamp']}\n\n"
            f"## Detection reason\n{inc['detection_reason']}\n\n## Evidence\n{ev}\n\n"
            f"## Recommended action\n{inc['recommended_action']}\n\n## Actions taken (simulated)\n{acts}\n")

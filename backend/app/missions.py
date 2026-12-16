from __future__ import annotations

import json

from sqlalchemy import delete, select

from .db import MissionAnswer, session
from .rules import DATA


def all_missions() -> list[dict]:
    return json.loads((DATA / "missions.json").read_text())


def get_mission(mid: str) -> dict | None:
    return next((m for m in all_missions() if m["id"] == mid), None)


def public(m: dict) -> dict:
    steps = [{k: v for k, v in s.items() if k not in ("answer", "explanation")} for s in m["steps"]]
    return {**{k: v for k, v in m.items() if k != "steps"}, "steps": steps, "step_count": len(steps)}


def answer(mid: str, step_id: str, choice: str) -> dict:
    m = get_mission(mid)
    step = next(s for s in m["steps"] if s["id"] == step_id)
    ok = choice == step["answer"]
    with session() as s:
        s.execute(delete(MissionAnswer).where(MissionAnswer.mission_id == mid, MissionAnswer.step_id == step_id))
        s.add(MissionAnswer(mission_id=mid, step_id=step_id, choice=choice, correct=ok))
        s.commit()
    return {"correct": ok, "correct_choice": step["answer"], "explanation": step["explanation"]}


def progress(mid: str) -> dict:
    m = get_mission(mid)
    with session() as s:
        rows = {r.step_id: r for r in s.scalars(select(MissionAnswer).where(MissionAnswer.mission_id == mid))}
    total = len(m["steps"])
    correct = sum(1 for r in rows.values() if r.correct)
    status = "completed" if len(rows) == total else "in_progress" if rows else "not_started"
    return {"mission_id": mid, "status": status, "answered": len(rows), "total": total, "correct": correct,
            "score": round(100 * correct / total) if total else 0}


def result(mid: str) -> dict:
    m = get_mission(mid)
    p = progress(mid)
    with session() as s:
        rows = {r.step_id: r for r in s.scalars(select(MissionAnswer).where(MissionAnswer.mission_id == mid))}
    decisions = []
    for st in m["steps"]:
        r = rows.get(st["id"])
        decisions.append({"step_id": st["id"], "prompt": st["prompt"], "choice": r.choice if r else None,
                          "correct": bool(r and r.correct), "correct_choice": st["answer"], "explanation": st["explanation"]})
    return {**p, "title": m["title"], "decisions": decisions, "objectives": m["objectives"]}


def reset(mid: str) -> None:
    with session() as s:
        s.execute(delete(MissionAnswer).where(MissionAnswer.mission_id == mid))
        s.commit()

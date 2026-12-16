"""SQLAlchemy persistence (SQLite by default; set DATABASE_URL for PostgreSQL)."""
from __future__ import annotations

import os
from datetime import datetime

from sqlalchemy import JSON, DateTime, Integer, String, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column

DEFAULT_DB = "sqlite:////tmp/configshield.db" if os.getenv("VERCEL") else "sqlite:///./configshield.db"
URL = os.getenv("DATABASE_URL", DEFAULT_DB)
engine = create_engine(URL, connect_args={"check_same_thread": False} if URL.startswith("sqlite") else {})
_initialized = False


class Base(DeclarativeBase):
    pass


class DeviceConfig(Base):
    __tablename__ = "device_config"
    device_id: Mapped[str] = mapped_column(String, primary_key=True)
    config: Mapped[dict] = mapped_column(JSON)


class IncidentState(Base):
    __tablename__ = "incident_state"
    incident_id: Mapped[str] = mapped_column(String, primary_key=True)
    status: Mapped[str] = mapped_column(String, default="open")
    actions: Mapped[list] = mapped_column(JSON, default=list)


class MissionAnswer(Base):
    __tablename__ = "mission_answer"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    mission_id: Mapped[str] = mapped_column(String, index=True)
    step_id: Mapped[str] = mapped_column(String)
    choice: Mapped[str] = mapped_column(String)
    correct: Mapped[bool] = mapped_column(default=False)
    at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class Baseline(Base):
    __tablename__ = "baseline"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    digest: Mapped[str] = mapped_column(String)
    snapshot: Mapped[dict] = mapped_column(JSON)
    at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


def init_db() -> None:
    global _initialized
    Base.metadata.create_all(engine)
    _initialized = True


def session() -> Session:
    if not _initialized:
        init_db()
    return Session(engine)


def get_configs() -> dict[str, dict]:
    with session() as s:
        return {r.device_id: dict(r.config) for r in s.scalars(select(DeviceConfig))}

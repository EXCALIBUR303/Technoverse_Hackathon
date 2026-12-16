from fastapi.testclient import TestClient

from app import scoring
from app.attack_paths import compute_paths
from app.detection import run_detections
from app.events import generate_events
from app.main import app
from app.rules import topology
from app.scanner import scan_text


def defaults():
    return {d["id"]: dict(d["default_config"]) for d in topology()["devices"]}


def test_debug_true_to_false_improves_score():
    r = scoring.simulate("app-gateway", defaults()["app-gateway"], {"debug": False})
    assert r["device"]["delta"] > 0 and r["overall"]["delta"] > 0
    assert r["changes"] == [{"key": "debug", "label": "DEBUG mode", "from": True, "to": False}]


def test_deterministic():
    a = scoring.simulate("app-gateway", defaults()["app-gateway"], {"debug": False})
    b = scoring.simulate("app-gateway", defaults()["app-gateway"], {"debug": False})
    assert a == b


def test_weights_exact():
    # app-gateway applicable weights: 18+18+12+16+14 = 78; debug share = 18/78 -> 23.08 points
    r = scoring.simulate("app-gateway", defaults()["app-gateway"], {"debug": False})
    assert round(r["device"]["delta"], 1) == round(100 * 18 / 78, 1)


def test_insecure_change_lowers_score():
    r = scoring.simulate("identity-gateway", defaults()["identity-gateway"], {"mfa": True, "rate_limiting": True})
    assert r["device"]["delta"] > 0
    worse = scoring.simulate("web-server", defaults()["web-server"], {"debug": True})
    assert worse["device"]["delta"] < 0


def test_scanner_masks_secrets():
    res = scan_text("DB_PASSWORD=supersecret123\nDEBUG=true\nKEY=AKIAABCDEFGHIJKLMNOP\n")
    rules = {f["rule"] for f in res["findings"]}
    assert {"hardcoded-secret", "debug-enabled", "aws-key"} <= rules
    assert "supersecret123" not in str(res)
    assert any(f["fingerprint"] for f in res["findings"])


def test_scanner_clean():
    assert scan_text("APP_NAME=ok\nDEBUG=false\n")["findings"] == []


def test_attack_paths_default_state():
    ids = {p["id"] for p in compute_paths(defaults(), [])}
    assert {"AP-01", "AP-02", "AP-03"} <= ids  # mfa off + admin exposed + debug on + no rate limit


def test_attack_path_disappears_when_fixed():
    cfg = defaults()
    cfg["identity-gateway"].update(mfa=True, rate_limiting=True)
    ids = {p["id"] for p in compute_paths(cfg, [])}
    assert not ({"AP-01", "AP-02"} & ids)
    assert "AP-05" in {p["id"] for p in compute_paths(cfg, ["finding:hardcoded-secret", "finding:db-public"])}


def test_detections_expected_rules():
    rules = {d["rule"] for d in run_detections()}
    assert {"brute_force", "password_spray", "off_hours_admin_change", "port_scan", "unexpected_access", "debug_enabled"} <= rules
    for d in run_detections():
        assert d["evidence"] and d["detection_reason"] and d["recommended_action"] and d["event_ids"]


def test_api_flow():
    c = TestClient(app)
    with c:
        assert c.get("/api/health").json()["nova_provider"] == "demo"
        r = c.post("/api/simulate", json={"device_id": "app-gateway", "config": {"debug": False}}).json()
        assert r["overall"]["delta"] > 0
        before = c.get("/api/devices").json()["overall"]["score"]
        after = c.post("/api/simulate/apply", json={"device_id": "app-gateway", "config": {"debug": False}}).json()["overall"]["score"]
        assert after > before
        assert c.post("/api/simulate/reset").json()["overall"]["score"] == before
        ins = c.get("/api/insight").json()
        assert ins["nova"]["label"].startswith("Demo mode") and ins["cta"]["href"].startswith("/simulator")
        inc = c.get("/api/incidents").json()["incidents"][0]
        done = c.post(f"/api/incidents/{inc['id']}/action", json={"action": "isolate_device"}).json()
        assert done["status"] == "contained" and done["simulated"]
        n = c.post("/api/nova", json={"topic": "incident", "incident_id": inc["id"]}).json()
        assert n["live"] is False and n["evidence"]
        m = c.get("/api/missions/phishing-street").json()
        assert "answer" not in m["steps"][0]
        a = c.post("/api/missions/phishing-street/answer", json={"step_id": "s1", "choice": "phish"}).json()
        assert a["correct"] is True
        assert c.get("/api/drift").status_code == 200
        c.post("/api/drift/baseline")
        c.post("/api/simulate/apply", json={"device_id": "web-server", "config": {"debug": True}})
        d = c.get("/api/drift").json()
        assert d["drifted"] and d["changes"][0]["regression"] is True
        assert c.get("/api/passport").json()["grade"] in "ABCD"


def test_unexpected_access_evidence_includes_the_preceding_local_login():
    df = generate_events()
    det = next(d for d in run_detections(df) if d["rule"] == "unexpected_access")
    ev = df[df.event_id.isin(det["event_ids"])].sort_values("timestamp")
    first = ev.iloc[0]
    assert (first.country, first.event_type) == ("IN", "auth_success")
    assert ev.iloc[1].country != "IN"

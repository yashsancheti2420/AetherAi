from __future__ import annotations

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ["DATABASE_URL"] = "sqlite:///./test_aether.db"

from fastapi.testclient import TestClient

from app.database.database import Base, SessionLocal, engine
from app.database.models import Concept
from app.database.seed import seed_database
from app.intelligence.digital_twin import run_monte_carlo_simulation
from app.intelligence.mastery_engine import bkt_update, classify_status
from app.knowledge.knowledge_graph import would_create_cycle
from app.main import app


def setup_module():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()


def teardown_module():
    engine.dispose()
    test_db = Path("test_aether.db")
    if test_db.exists():
        test_db.unlink()


def _login(client: TestClient, email: str, password: str) -> str:
    r = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


def test_health_and_seed_auth():
    with TestClient(app) as client:
        assert client.get("/api/v1/health").status_code == 200
        tok = _login(client, "student123@gmail.com", "Studdent123!")
        me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {tok}"})
        assert me.status_code == 200
        assert me.json()["role"] == "student"


def test_rbac_blocks_student_from_teacher_portal():
    with TestClient(app) as client:
        st_tok = _login(client, "student123@gmail.com", "Studdent123!")
        r = client.get("/api/v1/teacher/dashboard", headers={"Authorization": f"Bearer {st_tok}"})
        assert r.status_code == 403


def test_self_report_never_auto_masters():
    with TestClient(app) as client:
        st_tok = _login(client, "student123@gmail.com", "Studdent123!")
        headers = {"Authorization": f"Bearer {st_tok}"}
        graph = client.get("/api/v1/student/knowledge-graph", headers=headers).json()
        diff_node = next(n for n in graph["nodes"] if n["slug"] == "differentiation")
        assert diff_node["status"] != "mastered"

        res = client.post(
            f"/api/v1/student/concepts/{diff_node['id']}/signal",
            json={"signal": "understand"},
            headers=headers,
        )
        assert res.status_code == 200
        data = res.json()
        assert data["self_reported_understood"] is True
        assert data["status"] != "mastered"
        assert data["mastery_pct"] == diff_node["mastery_pct"]


def test_teacher_privacy_excludes_private_goals():
    with TestClient(app) as client:
        t_tok = _login(client, "teacher123@gmail.com", "Teacher123!")
        headers = {"Authorization": f"Bearer {t_tok}"}
        classes = client.get("/api/v1/teacher/classrooms", headers=headers).json()
        ds_class = next(c for c in classes if "Data Structures" in c["name"])
        detail = client.get(f"/api/v1/teacher/classrooms/{ds_class['id']}", headers=headers).json()
        st = next(s for s in detail["students"] if s["email"] == "student123@gmail.com")
        view = client.get(
            f"/api/v1/teacher/classrooms/{ds_class['id']}/students/{st['id']}",
            headers=headers,
        ).json()
        assert "privacy_notice" in view
        assert "tutor_messages" not in view
        assert "private_learning_paths" not in view


def test_bkt_and_cycle_check_and_digital_twin():
    p0 = 0.30
    p_up = bkt_update(p0, correct=True)
    p_dn = bkt_update(p0, correct=False)
    assert p_up > p0
    assert p_dn < p_up
    assert classify_status(0.85, 3) == "mastered"
    assert classify_status(0.85, 1) == "in_progress"

    db = SessionLocal()
    try:
        gd = db.query(Concept).filter(Concept.slug == "gradient-descent").first()
        diff = db.query(Concept).filter(Concept.slug == "differentiation").first()
        assert gd and diff
        assert would_create_cycle(db, gd.id, diff.id) is True
    finally:
        db.close()

    sim = run_monte_carlo_simulation(
        [{"name": "Differentiation", "mastery": 0.35, "difficulty": 0.6, "subject": "Math"}],
        daily_hours=2.0,
        horizon_days=30,
        trials=60,
    )
    assert sim["summary"]["projected_mastery_pct"] > sim["summary"]["current_mastery_pct"]
    assert "estimate" in sim["disclaimer"].lower()


def test_suspended_user_cannot_login():
    with TestClient(app) as client:
        admin_tok = _login(client, "admin123@gmail.com", "Admin123!")
        admin_headers = {"Authorization": f"Bearer {admin_tok}"}
        overview = client.get("/api/v1/admin/overview", headers=admin_headers).json()
        assert len(overview["users"]) == 3
        st = next(u for u in overview["users"] if u["email"] == "student123@gmail.com")

        assert client.patch(f"/api/v1/admin/users/{st['id']}/status", json={"status": "suspended"}, headers=admin_headers).status_code == 200
        blocked = client.post("/api/v1/auth/login", json={"email": "student123@gmail.com", "password": "Studdent123!"})
        assert blocked.status_code == 403
        assert "suspended" in blocked.json()["detail"].lower()

        assert client.patch(f"/api/v1/admin/users/{st['id']}/status", json={"status": "active"}, headers=admin_headers).status_code == 200
        assert client.post("/api/v1/auth/login", json={"email": "student123@gmail.com", "password": "Studdent123!"}).status_code == 200

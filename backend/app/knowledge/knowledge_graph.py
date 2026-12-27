from __future__ import annotations

import networkx as nx
from sqlalchemy.orm import Session

from app.database.models import Concept, KnowledgeEdge, LearnerMastery


def build_nx_graph(db: Session, subject: str | None = None) -> nx.DiGraph:
    g = nx.DiGraph()
    q = db.query(Concept)
    if subject and subject.lower() != "all":
        q = q.filter(Concept.subject == subject)
    concepts = q.all()
    concept_ids = {c.id for c in concepts}
    for c in concepts:
        g.add_node(c.id, name=c.name, subject=c.subject, difficulty=c.difficulty)

    edges = db.query(KnowledgeEdge).all()
    for e in edges:
        if e.from_concept_id in concept_ids and e.to_concept_id in concept_ids:
            g.add_edge(e.from_concept_id, e.to_concept_id, edge_type=e.edge_type, confidence=e.confidence)
    return g


def would_create_cycle(db: Session, from_id: str, to_id: str) -> bool:
    if from_id == to_id:
        return True
    g = build_nx_graph(db)
    g.add_edge(from_id, to_id)
    return not nx.is_directed_acyclic_graph(g)


def get_prerequisites(db: Session, concept_id: str) -> list[Concept]:
    edges = (
        db.query(KnowledgeEdge)
        .filter(KnowledgeEdge.to_concept_id == concept_id, KnowledgeEdge.edge_type == "prerequisite")
        .all()
    )
    if not edges:
        return []
    ids = [e.from_concept_id for e in edges]
    return db.query(Concept).filter(Concept.id.in_(ids)).all()


def get_weak_prerequisites_for_student(db: Session, student_id: str, concept_id: str, threshold: float = 0.55) -> list[dict]:
    prereqs = get_prerequisites(db, concept_id)
    weak = []
    for p in prereqs:
        m = (
            db.query(LearnerMastery)
            .filter(LearnerMastery.student_id == student_id, LearnerMastery.concept_id == p.id)
            .first()
        )
        pm = m.p_mastery if m else 0.15
        if pm < threshold:
            weak.append({"id": p.id, "name": p.name, "subject": p.subject, "mastery_pct": round(pm * 100, 1)})
    return weak


def topological_order_ids(db: Session, concept_ids: list[str]) -> list[str]:
    g = build_nx_graph(db)
    sub = g.subgraph(concept_ids).copy()
    try:
        return list(nx.topological_sort(sub))
    except nx.NetworkXUnfeasible:
        return concept_ids

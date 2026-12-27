from __future__ import annotations

import io
import math
import re
from collections import Counter
from typing import Any

from pypdf import PdfReader
from docx import Document as DocxDocument


STOPWORDS = {
    "the", "and", "for", "that", "this", "with", "from", "are", "was", "were", "have", "has",
    "into", "your", "about", "what", "when", "where", "which", "will", "would", "can", "could",
    "should", "there", "their", "them", "then", "than", "also", "been", "being", "more", "some",
    "such", "only", "very", "just", "over", "each", "used", "using", "between", "within",
}


def tokenize(text: str) -> list[str]:
    return [w for w in re.findall(r"[a-zA-Z]{3,}", text.lower()) if w not in STOPWORDS]


def extract_text_from_bytes(filename: str, data: bytes) -> list[tuple[int, str]]:
    """Extract (page_number, text) segments from PDF, DOCX, TXT, or Markdown."""
    lower = filename.lower()
    if lower.endswith(".pdf"):
        try:
            reader = PdfReader(io.BytesIO(data))
            pages = []
            for idx, page in enumerate(reader.pages, start=1):
                txt = (page.extract_text() or "").strip()
                if txt:
                    pages.append((idx, txt))
            if pages:
                return pages
        except Exception:
            pass
    if lower.endswith(".docx"):
        try:
            doc = DocxDocument(io.BytesIO(data))
            text = "\n".join(p.text for p in doc.paragraphs if p.text.strip())
            if text:
                return [(1, text)]
        except Exception:
            pass
    decoded = data.decode("utf-8", errors="ignore").strip()
    return [(1, decoded or f"Uploaded document: {filename}")]


def chunk_pages(pages: list[tuple[int, str]], chunk_size: int = 700) -> list[dict[str, Any]]:
    chunks: list[dict[str, Any]] = []
    idx = 0
    for page_num, text in pages:
        words = text.split()
        for start in range(0, max(1, len(words)), chunk_size):
            piece = " ".join(words[start : start + chunk_size]).strip()
            if not piece:
                continue
            tf = dict(Counter(tokenize(piece)).most_common(40))
            chunks.append({"chunk_index": idx, "page_number": page_num, "text": piece, "tokens_json": tf})
            idx += 1
    return chunks


def extract_topics_from_text(text: str, title: str = "") -> list[dict[str, Any]]:
    """Structured syllabus/topic extraction from raw text."""
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    chapters: list[dict[str, Any]] = []
    current_chapter: dict[str, Any] | None = None

    for line in lines:
        if re.match(r"^(chapter|unit|module|week|section)\s+\d+", line, re.I) or line.startswith("# "):
            if current_chapter and current_chapter["topics"]:
                chapters.append(current_chapter)
            current_chapter = {"chapter": line.lstrip("# ").strip()[:80], "topics": []}
        elif re.match(r"^(\d+\.\d+|\*|-|•)\s+", line) or line.startswith("## "):
            topic_name = re.sub(r"^(\d+\.\d+|\*|-|•|##)\s*", "", line).strip()[:70]
            if topic_name:
                if current_chapter is None:
                    current_chapter = {"chapter": title or "Module 1: Core Foundations", "topics": []}
                current_chapter["topics"].append(
                    {"title": topic_name, "summary": f"Core concepts, intuition, and practice for {topic_name}."}
                )

    if current_chapter and current_chapter["topics"]:
        chapters.append(current_chapter)

    if not chapters:
        # Fallback: extract top key terms into a coherent 3-chapter syllabus
        counts = Counter(tokenize(text))
        top_terms = [w.title() for w, _ in counts.most_common(6)] or ["Foundations", "Core Methods", "Applications"]
        chapters = [
            {
                "chapter": "Module 1: Foundations",
                "topics": [{"title": t, "summary": f"Build intuition and prerequisite fluency in {t}."} for t in top_terms[:2]],
            },
            {
                "chapter": "Module 2: Core Principles",
                "topics": [{"title": t, "summary": f"Apply {t} to structured problems."} for t in top_terms[2:4]]
                or [{"title": "Problem Solving", "summary": "Step-by-step reasoning and evaluation."}],
            },
            {
                "chapter": "Module 3: Applied Mastery",
                "topics": [{"title": t, "summary": f"Synthesize {t} across realistic scenarios."} for t in top_terms[4:6]]
                or [{"title": "Capstone Practice", "summary": "End-to-end applied synthesis."}],
            },
        ]
    return chapters


def cosine_tf_score(query_tokens: list[str], chunk_tf: dict[str, int]) -> float:
    if not query_tokens or not chunk_tf:
        return 0.0
    qc = Counter(query_tokens)
    dot = sum(qc[t] * chunk_tf.get(t, 0) for t in qc)
    q_norm = math.sqrt(sum(v * v for v in qc.values()))
    c_norm = math.sqrt(sum(v * v for v in chunk_tf.values()))
    return dot / (q_norm * c_norm) if q_norm and c_norm else 0.0

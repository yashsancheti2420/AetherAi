from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import threading

from app.api import auth, common, students, teachers
from app.config import settings
from app.database.database import SessionLocal, init_db
from app.database.seed import seed_database

_db_init_lock = threading.Lock()
_db_ready = False


def _ensure_db_ready() -> None:
    global _db_ready
    if _db_ready:
        return
    with _db_init_lock:
        if _db_ready:
            return
        init_db()
        db = SessionLocal()
        try:
            seed_database(db)
        except Exception:
            db.rollback()
        finally:
            db.close()
        _db_ready = True


@asynccontextmanager
async def lifespan(_app: FastAPI):
    _ensure_db_ready()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    description="Autonomous Educational Operating System — Learn Anything. Master Everything. Forget Nothing.",
    lifespan=lifespan,
)


@app.middleware("http")
async def ensure_db_middleware(request, call_next):
    _ensure_db_ready()
    return await call_next(request)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(common.router, prefix=settings.api_prefix)
app.include_router(auth.router, prefix=settings.api_prefix)
app.include_router(students.router, prefix=settings.api_prefix)
app.include_router(teachers.router, prefix=settings.api_prefix)


@app.get("/")
def root():
    return {
        "name": "AETHER AI API",
        "tagline": "Learn Anything. Master Everything. Forget Nothing.",
        "docs": "/docs",
        "health": f"{settings.api_prefix}/health",
    }

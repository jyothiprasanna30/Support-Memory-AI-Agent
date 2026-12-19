"""SQLAlchemy engine and session management for Neon PostgreSQL."""

from typing import Generator

from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import NullPool

from app.config import get_settings


class Base(DeclarativeBase):
    pass


_engine = None
_SessionLocal = None


def get_engine():
    global _engine
    if _engine is not None:
        return _engine

    settings = get_settings()
    db_url = settings.normalized_database_url
    if not db_url:
        raise RuntimeError(
            "DATABASE_URL is not configured. Set your Neon PostgreSQL connection string in .env."
        )

    connect_args = {}
    kwargs = {
        "pool_pre_ping": True,
        "future": True,
    }
    if db_url.startswith("sqlite"):
        connect_args["check_same_thread"] = False
        kwargs["poolclass"] = NullPool
    else:
        # Neon PostgreSQL serverless-friendly pooling settings
        kwargs["pool_size"] = 5
        kwargs["max_overflow"] = 10
        kwargs["pool_recycle"] = 300
        if "sslmode=" not in db_url and "neon.tech" in db_url:
            connect_args["sslmode"] = "require"

    kwargs["connect_args"] = connect_args
    _engine = create_engine(db_url, **kwargs)
    return _engine


def reset_engine() -> None:
    """Reset cached SQLAlchemy engine/session factory (used by tests)."""
    global _engine, _SessionLocal
    if _engine is not None:
        _engine.dispose()
    _engine = None
    _SessionLocal = None


def get_session_factory():
    global _SessionLocal
    if _SessionLocal is None:
        _SessionLocal = sessionmaker(
            autocommit=False,
            autoflush=False,
            bind=get_engine(),
            future=True,
        )
    return _SessionLocal


def get_db() -> Generator[Session, None, None]:
    factory = get_session_factory()
    db = factory()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """Create all tables defined on Base metadata if they do not exist."""
    from app.models import entities  # noqa: F401

    engine = get_engine()
    Base.metadata.create_all(bind=engine)


def check_db_health() -> dict:
    """Verify live database connectivity."""
    try:
        settings = get_settings()
        if not settings.normalized_database_url:
            return {"status": "unconfigured", "detail": "DATABASE_URL is empty"}
        engine = get_engine()
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {
            "status": "connected",
            "dialect": engine.dialect.name,
            "is_neon": "neon.tech" in settings.database_url,
        }
    except Exception as exc:
        return {"status": "error", "detail": str(exc)}

"""FastAPI entrypoint for SupportMemory AI."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.config import get_settings
from app.database.session import get_session_factory, init_db
from app.services.seed_service import seed_database

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    if settings.normalized_database_url:
        try:
            init_db()
            db = get_session_factory()()
            try:
                seed_database(db, sync_hindsight=False)
            finally:
                db.close()
            logger.info("Database schema initialized and baseline categories/demo agent checked.")
        except Exception as exc:
            logger.warning("Database initialization skipped/failed at startup: %s", exc)
    else:
        logger.warning("DATABASE_URL is not set yet. Set Neon PostgreSQL URL in .env.")
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="SupportMemory AI API",
        description="Persistent-memory AI customer support backend powered by Hindsight, Groq, and Neon PostgreSQL.",
        version="1.0.0",
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(router)
    return app


app = create_app()

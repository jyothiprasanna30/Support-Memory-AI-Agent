"""CLI runner to initialize Neon PostgreSQL tables and load synthetic demo data."""

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app.database.session import get_session_factory, init_db  # noqa: E402
from app.services.seed_service import seed_database  # noqa: E402


def main():
    parser = argparse.ArgumentParser(description="Initialize SupportMemory AI database and seed synthetic data.")
    parser.add_argument(
        "--sync-hindsight",
        action="store_true",
        help="Also retain curated synthetic memories into live Hindsight (requires HINDSIGHT_API_KEY).",
    )
    args = parser.parse_args()

    init_db()
    db = get_session_factory()()
    try:
        result = seed_database(db, sync_hindsight=args.sync_hindsight)
        print("Database initialization & seed complete:")
        for k, v in result.items():
            print(f"  {k}: {v}")
    finally:
        db.close()


if __name__ == "__main__":
    main()

import time

from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from .config import settings

_connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}
engine = create_engine(settings.database_url, pool_pre_ping=True, connect_args=_connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def wait_for_database(attempts: int = 30, delay: float = 2.0) -> None:
    """PostgreSQL in Docker can take a few seconds to accept connections."""
    for i in range(attempts):
        try:
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            return
        except Exception:  # noqa: BLE001 - any connection error means "not yet"
            if i == attempts - 1:
                raise
            time.sleep(delay)


def init_db() -> None:
    from . import models  # noqa: F401 - registers tables

    wait_for_database()
    Base.metadata.create_all(bind=engine)

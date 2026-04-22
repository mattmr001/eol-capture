# ABOUTME: Pytest fixtures for server tests — isolated in-memory SQLite per test.
# ABOUTME: Each test gets a fresh DB via monkeypatching DATABASE_PATH.

import os
import tempfile
import pytest
import database


@pytest.fixture(autouse=True)
async def isolated_db(monkeypatch):
    """Each test gets its own SQLite file, torn down after."""
    tmpfile = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    tmpfile.close()
    monkeypatch.setenv("DATABASE_PATH", tmpfile.name)
    monkeypatch.setattr(database, "DATABASE_PATH", tmpfile.name)

    # Reset module-level connection
    if database._db is not None:
        await database._db.close()
        monkeypatch.setattr(database, "_db", None)

    await database.init_db()
    yield
    if database._db is not None:
        await database._db.close()
        monkeypatch.setattr(database, "_db", None)
    os.unlink(tmpfile.name)

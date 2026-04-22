# ABOUTME: SQLite database setup with WAL mode, schema creation, and query functions.
# ABOUTME: Single connection instance shared across the application lifecycle.

import json
import os
import uuid
from datetime import date

import aiosqlite

DATABASE_PATH = os.getenv("DATABASE_PATH", "./codesign.db")

_db: aiosqlite.Connection | None = None


async def get_db() -> aiosqlite.Connection:
    global _db
    if _db is None:
        _db = await aiosqlite.connect(DATABASE_PATH)
        _db.row_factory = aiosqlite.Row
        await _db.execute("PRAGMA journal_mode=WAL")
        await _db.execute("PRAGMA foreign_keys=ON")
    return _db


async def init_db():
    db = await get_db()
    await db.executescript(SCHEMA)
    await db.commit()
    await _seed_protocols()


async def _seed_protocols():
    """Insert Go Wish and Sticky Notes protocols if not already present."""
    from protocols.go_wish import PROTOCOL_CONFIG as go_wish
    from protocols.sticky_notes import PROTOCOL_CONFIG as sticky_notes

    db = await get_db()
    for config in [go_wish, sticky_notes]:
        cursor = await db.execute(
            "SELECT id FROM protocols WHERE name = ?", (config["name"],)
        )
        if await cursor.fetchone():
            continue
        await create_protocol(config["name"], config["type"], config["config"])


SCHEMA = """
CREATE TABLE IF NOT EXISTS studies (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS protocols (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    config JSON NOT NULL
);

CREATE TABLE IF NOT EXISTS participants (
    id TEXT PRIMARY KEY,
    study_id TEXT NOT NULL REFERENCES studies(id),
    code TEXT NOT NULL,
    demographics JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(study_id, code)
);

CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    study_id TEXT NOT NULL REFERENCES studies(id),
    protocol_id TEXT NOT NULL REFERENCES protocols(id),
    date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS captures (
    id TEXT PRIMARY KEY,
    original_capture_id TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    session_id TEXT NOT NULL REFERENCES sessions(id),
    participant_id TEXT NOT NULL REFERENCES participants(id),
    protocol_id TEXT NOT NULL REFERENCES protocols(id),
    image_path TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued',
    model_used TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_captures_original
    ON captures(original_capture_id, version);

CREATE TABLE IF NOT EXISTS results (
    id TEXT PRIMARY KEY,
    capture_id TEXT NOT NULL REFERENCES captures(id),
    original_extraction JSON NOT NULL,
    corrected_extraction JSON,
    flags JSON,
    reviewed_at TIMESTAMP,
    UNIQUE(capture_id)
);

CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    event_type TEXT NOT NULL,
    entity_id TEXT,
    entity_type TEXT,
    payload JSON NOT NULL
);
"""


def _id() -> str:
    return str(uuid.uuid4())


# ── Studies ──────────────────────────────────────────────────

async def create_study(name: str) -> dict:
    db = await get_db()
    study_id = _id()
    await db.execute(
        "INSERT INTO studies (id, name) VALUES (?, ?)",
        (study_id, name),
    )
    await db.commit()
    await append_event("study_created", study_id, "study", {"name": name})
    return {"id": study_id, "name": name}


async def get_study(study_id: str) -> dict | None:
    db = await get_db()
    cursor = await db.execute("SELECT * FROM studies WHERE id = ?", (study_id,))
    row = await cursor.fetchone()
    return dict(row) if row else None


async def list_studies() -> list[dict]:
    db = await get_db()
    cursor = await db.execute("SELECT * FROM studies ORDER BY created_at DESC")
    return [dict(row) for row in await cursor.fetchall()]


# ── Protocols ────────────────────────────────────────────────

async def create_protocol(name: str, type: str, config: dict) -> dict:
    db = await get_db()
    protocol_id = _id()
    await db.execute(
        "INSERT INTO protocols (id, name, type, config) VALUES (?, ?, ?, ?)",
        (protocol_id, name, type, json.dumps(config)),
    )
    await db.commit()
    return {"id": protocol_id, "name": name, "type": type, "config": config}


async def get_protocol(protocol_id: str) -> dict | None:
    db = await get_db()
    cursor = await db.execute("SELECT * FROM protocols WHERE id = ?", (protocol_id,))
    row = await cursor.fetchone()
    if not row:
        return None
    result = dict(row)
    result["config"] = json.loads(result["config"])
    return result


async def list_protocols() -> list[dict]:
    db = await get_db()
    cursor = await db.execute("SELECT * FROM protocols ORDER BY name")
    rows = [dict(row) for row in await cursor.fetchall()]
    for row in rows:
        row["config"] = json.loads(row["config"])
    return rows


# ── Participants ─────────────────────────────────────────────

async def add_participant(study_id: str, code: str, demographics: dict | None = None) -> dict:
    db = await get_db()
    participant_id = _id()
    await db.execute(
        "INSERT INTO participants (id, study_id, code, demographics) VALUES (?, ?, ?, ?)",
        (participant_id, study_id, code, json.dumps(demographics) if demographics else None),
    )
    await db.commit()
    await append_event("participant_added", participant_id, "participant", {
        "study_id": study_id, "code": code,
    })
    return {"id": participant_id, "study_id": study_id, "code": code, "demographics": demographics}


async def list_participants(study_id: str) -> list[dict]:
    db = await get_db()
    cursor = await db.execute(
        "SELECT * FROM participants WHERE study_id = ? ORDER BY code",
        (study_id,),
    )
    rows = [dict(row) for row in await cursor.fetchall()]
    for row in rows:
        if row["demographics"]:
            row["demographics"] = json.loads(row["demographics"])
    return rows


# ── Sessions ─────────────────────────────────────────────────

async def create_session(study_id: str, protocol_id: str, session_date: str, notes: str | None = None) -> dict:
    db = await get_db()
    session_id = _id()
    await db.execute(
        "INSERT INTO sessions (id, study_id, protocol_id, date, notes) VALUES (?, ?, ?, ?, ?)",
        (session_id, study_id, protocol_id, session_date, notes),
    )
    await db.commit()
    await append_event("session_created", session_id, "session", {
        "study_id": study_id, "protocol_id": protocol_id, "date": session_date,
    })
    return {"id": session_id, "study_id": study_id, "protocol_id": protocol_id, "date": session_date, "notes": notes}


async def get_session(session_id: str) -> dict | None:
    db = await get_db()
    cursor = await db.execute("SELECT * FROM sessions WHERE id = ?", (session_id,))
    row = await cursor.fetchone()
    return dict(row) if row else None


async def list_sessions(study_id: str) -> list[dict]:
    db = await get_db()
    cursor = await db.execute(
        """SELECT s.*, p.name as protocol_name,
           (SELECT COUNT(*) FROM captures c WHERE c.session_id = s.id) as capture_count
           FROM sessions s
           JOIN protocols p ON s.protocol_id = p.id
           WHERE s.study_id = ?
           ORDER BY s.date DESC""",
        (study_id,),
    )
    return [dict(row) for row in await cursor.fetchall()]


# ── Captures ─────────────────────────────────────────────────

async def create_capture(
    session_id: str,
    participant_id: str,
    protocol_id: str,
    image_path: str,
) -> dict:
    db = await get_db()
    capture_id = _id()
    await db.execute(
        """INSERT INTO captures
           (id, original_capture_id, version, session_id, participant_id, protocol_id, image_path, status)
           VALUES (?, ?, 1, ?, ?, ?, ?, 'queued')""",
        (capture_id, capture_id, session_id, participant_id, protocol_id, image_path),
    )
    await db.commit()
    await append_event("capture_taken", capture_id, "capture", {
        "session_id": session_id,
        "participant_id": participant_id,
        "protocol_id": protocol_id,
    })
    return {
        "id": capture_id,
        "original_capture_id": capture_id,
        "version": 1,
        "session_id": session_id,
        "participant_id": participant_id,
        "protocol_id": protocol_id,
        "image_path": image_path,
        "status": "queued",
    }


async def list_captures(session_id: str) -> list[dict]:
    db = await get_db()
    cursor = await db.execute(
        """SELECT c.*, p.code as participant_code, pr.name as protocol_name
           FROM captures c
           INNER JOIN (
             SELECT original_capture_id, MAX(version) AS max_v
             FROM captures
             WHERE session_id = ?
             GROUP BY original_capture_id
           ) latest
             ON c.original_capture_id = latest.original_capture_id
            AND c.version = latest.max_v
           JOIN participants p ON c.participant_id = p.id
           JOIN protocols pr ON c.protocol_id = pr.id
           ORDER BY c.created_at DESC""",
        (session_id,),
    )
    return [dict(row) for row in await cursor.fetchall()]


async def get_capture(capture_id: str) -> dict | None:
    """Get the current version of a capture series by its original_capture_id."""
    db = await get_db()
    cursor = await db.execute(
        """SELECT c.*, p.code as participant_code, pr.name as protocol_name
           FROM captures c
           JOIN participants p ON c.participant_id = p.id
           JOIN protocols pr ON c.protocol_id = pr.id
           WHERE c.original_capture_id = ?
           ORDER BY c.version DESC
           LIMIT 1""",
        (capture_id,),
    )
    row = await cursor.fetchone()
    return dict(row) if row else None


async def get_current_capture(original_capture_id: str) -> dict | None:
    """Return the highest-version row for a given capture series."""
    db = await get_db()
    cursor = await db.execute(
        """SELECT * FROM captures
           WHERE original_capture_id = ?
           ORDER BY version DESC
           LIMIT 1""",
        (original_capture_id,),
    )
    row = await cursor.fetchone()
    return dict(row) if row else None


async def retake_capture(original_capture_id: str, new_image_path: str) -> dict:
    """Insert a new version row for an existing capture series."""
    current = await get_current_capture(original_capture_id)
    if not current:
        raise ValueError(f"No capture series found for id {original_capture_id}")

    db = await get_db()
    new_id = _id()
    new_version = current["version"] + 1

    await db.execute(
        """INSERT INTO captures
           (id, original_capture_id, version, session_id, participant_id,
            protocol_id, image_path, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'queued')""",
        (new_id, original_capture_id, new_version, current["session_id"],
         current["participant_id"], current["protocol_id"], new_image_path),
    )
    await db.commit()

    await append_event("capture_retaken", original_capture_id, "capture", {
        "from_version": current["version"],
        "to_version": new_version,
        "old_image_path": current["image_path"],
        "new_image_path": new_image_path,
    })

    return {
        "id": new_id,
        "original_capture_id": original_capture_id,
        "version": new_version,
        "session_id": current["session_id"],
        "participant_id": current["participant_id"],
        "protocol_id": current["protocol_id"],
        "image_path": new_image_path,
        "status": "queued",
    }


async def reassign_participant(original_capture_id: str, new_participant_id: str) -> dict:
    """Cross-version UPDATE: retag all versions of a capture series to a new participant."""
    current = await get_current_capture(original_capture_id)
    if not current:
        raise ValueError(f"No capture series found for id {original_capture_id}")

    old_participant_id = current["participant_id"]

    db = await get_db()
    await db.execute(
        """UPDATE captures
           SET participant_id = ?, updated_at = CURRENT_TIMESTAMP
           WHERE original_capture_id = ?""",
        (new_participant_id, original_capture_id),
    )
    await db.commit()

    await append_event("participant_reassigned", original_capture_id, "capture", {
        "old_participant_id": old_participant_id,
        "new_participant_id": new_participant_id,
    })

    return await get_current_capture(original_capture_id)


async def update_capture_status(capture_id: str, status: str, model_used: str | None = None) -> None:
    db = await get_db()
    if model_used:
        await db.execute(
            "UPDATE captures SET status = ?, model_used = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (status, model_used, capture_id),
        )
    else:
        await db.execute(
            "UPDATE captures SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (status, capture_id),
        )
    await db.commit()


async def fetch_next_queued() -> dict | None:
    db = await get_db()
    cursor = await db.execute(
        "SELECT * FROM captures WHERE status = 'queued' ORDER BY created_at ASC LIMIT 1"
    )
    row = await cursor.fetchone()
    return dict(row) if row else None


async def reset_stuck_jobs(timeout_minutes: int = 5) -> int:
    db = await get_db()
    cursor = await db.execute(
        """UPDATE captures SET status = 'queued'
           WHERE status = 'processing'
           AND updated_at < datetime('now', ? || ' minutes')""",
        (f"-{timeout_minutes}",),
    )
    await db.commit()
    return cursor.rowcount


# ── Results ──────────────────────────────────────────────────

async def save_result(
    capture_id: str,
    original_extraction: dict,
    flags: list | None = None,
) -> dict:
    db = await get_db()
    result_id = _id()
    await db.execute(
        """INSERT INTO results (id, capture_id, original_extraction, flags)
           VALUES (?, ?, ?, ?)""",
        (result_id, capture_id, json.dumps(original_extraction), json.dumps(flags) if flags else None),
    )
    await db.commit()
    return {"id": result_id, "capture_id": capture_id}


async def _current_version_id(capture_id: str) -> str | None:
    """Resolve an original_capture_id (or a version id) to the current version's id."""
    current = await get_current_capture(capture_id)
    return current["id"] if current else None


async def get_result(capture_id: str) -> dict | None:
    """Return results for the current version of a capture series."""
    version_id = await _current_version_id(capture_id)
    if not version_id:
        return None
    db = await get_db()
    cursor = await db.execute("SELECT * FROM results WHERE capture_id = ?", (version_id,))
    row = await cursor.fetchone()
    if not row:
        return None
    result = dict(row)
    result["original_extraction"] = json.loads(result["original_extraction"])
    if result["corrected_extraction"]:
        result["corrected_extraction"] = json.loads(result["corrected_extraction"])
    if result["flags"]:
        result["flags"] = json.loads(result["flags"])
    return result


async def update_result(capture_id: str, corrected_extraction: dict) -> None:
    version_id = await _current_version_id(capture_id)
    if not version_id:
        return
    db = await get_db()
    await db.execute(
        "UPDATE results SET corrected_extraction = ? WHERE capture_id = ?",
        (json.dumps(corrected_extraction), version_id),
    )
    await db.commit()


async def approve_result(capture_id: str) -> None:
    version_id = await _current_version_id(capture_id)
    if not version_id:
        return
    db = await get_db()
    await db.execute(
        "UPDATE results SET reviewed_at = CURRENT_TIMESTAMP WHERE capture_id = ?",
        (version_id,),
    )
    await update_capture_status(version_id, "reviewed")
    await append_event("capture_approved", capture_id, "capture", {})


# ── Events ───────────────────────────────────────────────────

async def append_event(
    event_type: str,
    entity_id: str,
    entity_type: str,
    payload: dict,
) -> None:
    db = await get_db()
    await db.execute(
        "INSERT INTO events (event_type, entity_id, entity_type, payload) VALUES (?, ?, ?, ?)",
        (event_type, entity_id, entity_type, json.dumps(payload)),
    )
    await db.commit()


async def list_events(entity_id: str | None = None) -> list[dict]:
    db = await get_db()
    if entity_id:
        cursor = await db.execute(
            "SELECT * FROM events WHERE entity_id = ? ORDER BY timestamp DESC",
            (entity_id,),
        )
    else:
        cursor = await db.execute("SELECT * FROM events ORDER BY timestamp DESC LIMIT 100")
    rows = [dict(row) for row in await cursor.fetchall()]
    for row in rows:
        row["payload"] = json.loads(row["payload"])
    return rows

# ABOUTME: Tests for versioned captures — create, retake, list, reassign.
# ABOUTME: Each test runs with an isolated SQLite DB via conftest fixture.

import pytest
import database


async def _seed_minimal():
    """Create study + participant + session + return IDs."""
    study = await database.create_study("Test Study")
    pt = await database.add_participant(study["id"], "P001")
    protocols = await database.list_protocols()
    proto = protocols[0]
    session = await database.create_session(study["id"], proto["id"], "2026-04-20")
    return {"study": study, "participant": pt, "protocol": proto, "session": session}


async def test_create_capture_sets_v1_and_self_reference():
    ctx = await _seed_minimal()
    cap = await database.create_capture(
        ctx["session"]["id"], ctx["participant"]["id"], ctx["protocol"]["id"], "/tmp/fake.jpg"
    )
    assert cap["version"] == 1
    assert cap["original_capture_id"] == cap["id"]


async def test_get_current_capture_returns_highest_version():
    ctx = await _seed_minimal()
    cap = await database.create_capture(
        ctx["session"]["id"], ctx["participant"]["id"], ctx["protocol"]["id"], "/tmp/v1.jpg"
    )
    # Manually insert a v2 to test helper (retake function comes later)
    db = await database.get_db()
    import uuid
    v2_id = str(uuid.uuid4())
    await db.execute(
        """INSERT INTO captures
           (id, original_capture_id, version, session_id, participant_id, protocol_id, image_path, status)
           VALUES (?, ?, 2, ?, ?, ?, ?, 'queued')""",
        (v2_id, cap["id"], ctx["session"]["id"], ctx["participant"]["id"], ctx["protocol"]["id"], "/tmp/v2.jpg"),
    )
    await db.commit()

    current = await database.get_current_capture(cap["id"])
    assert current["version"] == 2
    assert current["image_path"] == "/tmp/v2.jpg"
    assert current["original_capture_id"] == cap["id"]


async def test_list_captures_returns_current_version_only():
    ctx = await _seed_minimal()
    cap = await database.create_capture(
        ctx["session"]["id"], ctx["participant"]["id"], ctx["protocol"]["id"], "/tmp/v1.jpg"
    )
    # Insert a v2
    db = await database.get_db()
    import uuid
    v2_id = str(uuid.uuid4())
    await db.execute(
        """INSERT INTO captures
           (id, original_capture_id, version, session_id, participant_id, protocol_id, image_path, status)
           VALUES (?, ?, 2, ?, ?, ?, ?, 'queued')""",
        (v2_id, cap["id"], ctx["session"]["id"], ctx["participant"]["id"], ctx["protocol"]["id"], "/tmp/v2.jpg"),
    )
    await db.commit()

    captures = await database.list_captures(ctx["session"]["id"])
    assert len(captures) == 1
    assert captures[0]["version"] == 2
    assert captures[0]["image_path"] == "/tmp/v2.jpg"


async def test_retake_capture_creates_v2():
    ctx = await _seed_minimal()
    v1 = await database.create_capture(
        ctx["session"]["id"], ctx["participant"]["id"], ctx["protocol"]["id"], "/tmp/v1.jpg"
    )
    v2 = await database.retake_capture(v1["id"], "/tmp/v2.jpg")

    assert v2["version"] == 2
    assert v2["original_capture_id"] == v1["id"]
    assert v2["id"] != v1["id"]
    assert v2["image_path"] == "/tmp/v2.jpg"
    assert v2["status"] == "queued"
    assert v2["participant_id"] == v1["participant_id"]
    assert v2["session_id"] == v1["session_id"]

    # Current version is v2
    current = await database.get_current_capture(v1["id"])
    assert current["version"] == 2


async def test_retake_capture_logs_event():
    ctx = await _seed_minimal()
    v1 = await database.create_capture(
        ctx["session"]["id"], ctx["participant"]["id"], ctx["protocol"]["id"], "/tmp/v1.jpg"
    )
    await database.retake_capture(v1["id"], "/tmp/v2.jpg")

    events = await database.list_events(v1["id"])
    retake = next((e for e in events if e["event_type"] == "capture_retaken"), None)
    assert retake is not None
    assert retake["payload"]["from_version"] == 1
    assert retake["payload"]["to_version"] == 2
    assert retake["payload"]["old_image_path"] == "/tmp/v1.jpg"
    assert retake["payload"]["new_image_path"] == "/tmp/v2.jpg"


async def test_reassign_participant_updates_all_versions():
    ctx = await _seed_minimal()
    p2 = await database.add_participant(ctx["study"]["id"], "P002")

    v1 = await database.create_capture(
        ctx["session"]["id"], ctx["participant"]["id"], ctx["protocol"]["id"], "/tmp/v1.jpg"
    )
    await database.retake_capture(v1["id"], "/tmp/v2.jpg")

    # Reassign whole series
    await database.reassign_participant(v1["id"], p2["id"])

    # Both versions should now show P002
    db = await database.get_db()
    cursor = await db.execute(
        "SELECT version, participant_id FROM captures WHERE original_capture_id = ? ORDER BY version",
        (v1["id"],),
    )
    rows = await cursor.fetchall()
    assert len(rows) == 2
    assert all(r["participant_id"] == p2["id"] for r in rows)


async def test_reassign_participant_logs_event():
    ctx = await _seed_minimal()
    p2 = await database.add_participant(ctx["study"]["id"], "P002")
    v1 = await database.create_capture(
        ctx["session"]["id"], ctx["participant"]["id"], ctx["protocol"]["id"], "/tmp/v1.jpg"
    )
    await database.reassign_participant(v1["id"], p2["id"])

    events = await database.list_events(v1["id"])
    reassign = next((e for e in events if e["event_type"] == "participant_reassigned"), None)
    assert reassign is not None
    assert reassign["payload"]["old_participant_id"] == ctx["participant"]["id"]
    assert reassign["payload"]["new_participant_id"] == p2["id"]


async def test_get_capture_includes_participant_code():
    ctx = await _seed_minimal()
    cap = await database.create_capture(
        ctx["session"]["id"], ctx["participant"]["id"], ctx["protocol"]["id"], "/tmp/v1.jpg"
    )
    fetched = await database.get_capture(cap["id"])
    assert fetched["participant_code"] == "P001"
    assert fetched["protocol_name"] is not None

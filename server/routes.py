# ABOUTME: REST API routes for the co-design capture server.
# ABOUTME: Studies, participants, sessions, protocols, captures, review, events.

import os
import uuid

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel

import database

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "./uploads")

router = APIRouter()


# ── Request Models ───────────────────────────────────────────

class CreateStudy(BaseModel):
    name: str


class AddParticipant(BaseModel):
    code: str
    demographics: dict | None = None


class CreateSession(BaseModel):
    protocol_id: str
    date: str
    notes: str | None = None


class UpdateResult(BaseModel):
    corrected_extraction: dict


class ReassignParticipant(BaseModel):
    participant_id: str


# ── Studies ──────────────────────────────────────────────────

@router.post("/studies")
async def create_study(body: CreateStudy):
    return await database.create_study(body.name)


@router.get("/studies")
async def list_studies():
    return await database.list_studies()


@router.get("/studies/{study_id}")
async def get_study(study_id: str):
    study = await database.get_study(study_id)
    if not study:
        raise HTTPException(404, "Study not found")
    return study


# ── Participants ─────────────────────────────────────────────

@router.post("/studies/{study_id}/participants")
async def add_participant(study_id: str, body: AddParticipant):
    study = await database.get_study(study_id)
    if not study:
        raise HTTPException(404, "Study not found")
    return await database.add_participant(study_id, body.code, body.demographics)


@router.get("/studies/{study_id}/participants")
async def list_participants(study_id: str):
    return await database.list_participants(study_id)


# ── Sessions ─────────────────────────────────────────────────

@router.post("/studies/{study_id}/sessions")
async def create_session(study_id: str, body: CreateSession):
    study = await database.get_study(study_id)
    if not study:
        raise HTTPException(404, "Study not found")
    return await database.create_session(study_id, body.protocol_id, body.date, body.notes)


@router.get("/studies/{study_id}/sessions")
async def list_sessions(study_id: str):
    return await database.list_sessions(study_id)


# ── Protocols ────────────────────────────────────────────────

@router.get("/protocols")
async def list_protocols():
    return await database.list_protocols()


@router.get("/protocols/{protocol_id}")
async def get_protocol(protocol_id: str):
    protocol = await database.get_protocol(protocol_id)
    if not protocol:
        raise HTTPException(404, "Protocol not found")
    return protocol


# ── Captures ─────────────────────────────────────────────────

@router.post("/captures")
async def create_capture(
    session_id: str = Form(...),
    participant_id: str = Form(...),
    image: UploadFile = File(...),
):
    session = await database.get_session(session_id)
    if not session:
        raise HTTPException(404, "Session not found")

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    ext = os.path.splitext(image.filename or "image.jpg")[1] or ".jpg"
    filename = f"{uuid.uuid4()}{ext}"
    image_path = os.path.join(UPLOAD_DIR, filename)

    content = await image.read()
    with open(image_path, "wb") as f:
        f.write(content)

    return await database.create_capture(session_id, participant_id, session["protocol_id"], image_path)


@router.get("/captures")
async def list_captures(session_id: str):
    return await database.list_captures(session_id)


@router.get("/captures/{capture_id}")
async def get_capture(capture_id: str):
    capture = await database.get_capture(capture_id)
    if not capture:
        raise HTTPException(404, "Capture not found")

    result = await database.get_result(capture_id)
    return {**capture, "result": result}


@router.get("/captures/{capture_id}/image")
async def get_capture_image(capture_id: str):
    capture = await database.get_capture(capture_id)
    if not capture:
        raise HTTPException(404, "Capture not found")

    image_path = capture["image_path"]
    if not os.path.exists(image_path):
        raise HTTPException(404, "Image file not found")

    return FileResponse(image_path, media_type="image/jpeg")


@router.patch("/captures/{capture_id}/participant")
async def reassign_participant(capture_id: str, body: ReassignParticipant):
    existing = await database.get_capture(capture_id)
    if not existing:
        raise HTTPException(404, "Capture not found")
    await database.reassign_participant(capture_id, body.participant_id)
    return await database.get_capture(capture_id)


@router.put("/captures/{capture_id}/image")
async def retake_capture_route(
    capture_id: str,
    image: UploadFile = File(...),
):
    existing = await database.get_capture(capture_id)
    if not existing:
        raise HTTPException(404, "Capture not found")

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    ext = os.path.splitext(image.filename or "image.jpg")[1] or ".jpg"
    filename = f"{uuid.uuid4()}{ext}"
    new_image_path = os.path.join(UPLOAD_DIR, filename)

    content = await image.read()
    with open(new_image_path, "wb") as f:
        f.write(content)

    await database.retake_capture(capture_id, new_image_path)
    return await database.get_capture(capture_id)


# ── Review ───────────────────────────────────────────────────

@router.put("/captures/{capture_id}/result")
async def update_result(capture_id: str, body: UpdateResult):
    result = await database.get_result(capture_id)
    if not result:
        raise HTTPException(404, "Result not found")

    await database.update_result(capture_id, body.corrected_extraction)
    await database.append_event("result_corrected", capture_id, "capture", {
        "corrected_extraction": body.corrected_extraction,
    })
    return {"status": "updated"}


@router.post("/captures/{capture_id}/approve")
async def approve_capture(capture_id: str):
    result = await database.get_result(capture_id)
    if not result:
        raise HTTPException(404, "Result not found")

    await database.approve_result(capture_id)
    return {"status": "approved"}


# ── Events ───────────────────────────────────────────────────

@router.get("/events")
async def list_events(entity_id: str | None = None):
    return await database.list_events(entity_id)


# ── Dev ──────────────────────────────────────────────────────

@router.post("/dev/reset")
async def reset_database():
    """Drop all tables, recreate schema, and re-seed. Development only."""
    db = await database.get_db()
    for table in ["events", "results", "captures", "sessions", "participants", "studies", "protocols"]:
        await db.execute(f"DROP TABLE IF EXISTS {table}")
    await db.commit()
    await database.init_db()
    return {"status": "reset"}


@router.post("/dev/seed")
async def seed_test_data():
    """Create a complete test dataset for e2e testing. Development only."""
    # Reset first
    db = await database.get_db()
    for table in ["events", "results", "captures", "sessions", "participants", "studies"]:
        await db.execute(f"DELETE FROM {table}")
    await db.commit()
    await database._seed_protocols()

    # Create study, participant, session
    study = await database.create_study("EOL Care Test")
    participant = await database.add_participant(study["id"], "P001", {"age": 72})

    # Get Go Wish protocol
    from datetime import date
    protocols = await database.list_protocols()
    go_wish = next((p for p in protocols if p["name"] == "Go Wish"), protocols[0])

    session = await database.create_session(study["id"], go_wish["id"], date.today().isoformat())

    # Create a capture with a dummy image
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    dummy_path = os.path.join(UPLOAD_DIR, "test-capture.jpg")
    if not os.path.exists(dummy_path):
        with open(dummy_path, "wb") as f:
            f.write(b"\xff\xd8\xff\xe0" + b"\x00" * 100)  # Minimal JPEG header

    capture = await database.create_capture(
        session["id"], participant["id"], go_wish["id"], dummy_path
    )

    # Create extraction result with some flagged items
    extraction = {
        "items": [
            {"text": "To be free from pain", "reference_text": "To be free from pain", "confidence": 0.95, "flagged": False, "category": "Physical", "rank": 1},
            {"text": "To have my family with me", "reference_text": "To have my family with me", "confidence": 0.92, "flagged": False, "category": "Social", "rank": 2},
            {"text": "To be at peece", "reference_text": "To be at peace", "confidence": 0.65, "flagged": True, "category": "Spiritual", "rank": 3},
            {"text": "To not be a burden", "reference_text": "Not to be a burden to my family", "confidence": 0.78, "flagged": False, "category": "Social", "rank": 4},
            {"text": "To be able to say goodby", "reference_text": "To be able to say goodbye to important people in my life", "confidence": 0.55, "flagged": True, "category": "Social", "rank": 5},
        ],
        "flags": ["low_confidence"],
        "total_extracted": 5,
        "total_matched": 5,
        "total_flagged": 2,
    }
    await database.save_result(capture["id"], extraction, extraction["flags"])
    await database.update_capture_status(capture["id"], "ready_for_review")

    return {
        "status": "seeded",
        "study_id": study["id"],
        "session_id": session["id"],
        "capture_id": capture["id"],
    }


@router.post("/dev/demo")
async def seed_demo_data():
    """Create a realistic demo dataset with multiple participants and captures."""
    # Reset first
    db = await database.get_db()
    for table in ["events", "results", "captures", "sessions", "participants", "studies"]:
        await db.execute(f"DELETE FROM {table}")
    await db.commit()
    await database._seed_protocols()

    from datetime import date, timedelta

    study = await database.create_study("EOL Care — Waterloo April 2026")

    # Participants with demographics
    p1 = await database.add_participant(study["id"], "P001", {
        "age": 72, "genderIdentity": "Woman", "populationGroup": "White",
        "indigenousIdentity": "Not Indigenous", "education": "High school diploma",
        "selfAssessedHealth": "Fair",
    })
    p2 = await database.add_participant(study["id"], "P002", {
        "age": 68, "genderIdentity": "Man", "populationGroup": "South Asian",
        "indigenousIdentity": "Not Indigenous", "education": "Graduate degree",
        "selfAssessedHealth": "Good",
    })
    p3 = await database.add_participant(study["id"], "P003", {
        "age": 81, "genderIdentity": "Woman", "populationGroup": "Black",
        "indigenousIdentity": "Not Indigenous", "education": "College/CÉGEP",
        "selfAssessedHealth": "Very Good",
    })

    protocols = await database.list_protocols()
    go_wish = next((p for p in protocols if p["name"] == "Go Wish"), protocols[0])
    sticky = next((p for p in protocols if p["name"] == "Sticky Note Columns"), protocols[-1])

    # Two sessions — one per protocol
    today = date.today()
    s1 = await database.create_session(study["id"], go_wish["id"], today.isoformat(), "Morning session")
    s2 = await database.create_session(study["id"], sticky["id"], (today + timedelta(days=1)).isoformat(), "Afternoon session")

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    dummy_path = os.path.join(UPLOAD_DIR, "demo-capture.jpg")
    if not os.path.exists(dummy_path):
        with open(dummy_path, "wb") as f:
            f.write(b"\xff\xd8\xff\xe0" + b"\x00" * 100)

    # ── Capture 1: P001, session 1 — approved ──
    c1 = await database.create_capture(s1["id"], p1["id"], go_wish["id"], dummy_path)
    await database.save_result(c1["id"], {
        "items": [
            {"text": "To be free from pain", "reference_text": "To be free from pain", "confidence": 0.97, "flagged": False, "category": "Physical", "rank": 1},
            {"text": "To have my family with me", "reference_text": "To have my family with me", "confidence": 0.95, "flagged": False, "category": "Social", "rank": 2},
            {"text": "To maintain my dignity", "reference_text": "To maintain my dignity", "confidence": 0.94, "flagged": False, "category": "Personal", "rank": 3},
            {"text": "To be at peace with God", "reference_text": "To be at peace with God", "confidence": 0.91, "flagged": False, "category": "Spiritual", "rank": 4},
            {"text": "To die at home", "reference_text": "To die at home", "confidence": 0.93, "flagged": False, "category": "Personal", "rank": 5},
            {"text": "Not dying alone", "reference_text": "Not dying alone", "confidence": 0.90, "flagged": False, "category": "Social", "rank": 6},
            {"text": "To keep my sense of humor", "reference_text": "To keep my sense of humor", "confidence": 0.88, "flagged": False, "category": "Personal", "rank": 7},
            {"text": "To say goodbye to important people", "reference_text": "To say goodbye to important people in my life", "confidence": 0.82, "flagged": False, "category": "Social", "rank": 8},
        ],
        "flags": [],
        "total_extracted": 8, "total_matched": 8, "total_flagged": 0,
    })
    await database.update_capture_status(c1["id"], "reviewed")
    await database.approve_result(c1["id"])

    # ── Capture 2: P002, session 1 — ready for review with flagged items ──
    c2 = await database.create_capture(s1["id"], p2["id"], go_wish["id"], dummy_path)
    await database.save_result(c2["id"], {
        "items": [
            {"text": "To trust my doctor", "reference_text": "To trust my doctor", "confidence": 0.96, "flagged": False, "category": "Medical", "rank": 1},
            {"text": "To have a doctor who knows me", "reference_text": "To have a doctor who knows me as a whole person", "confidence": 0.85, "flagged": False, "category": "Medical", "rank": 2},
            {"text": "To be mentaly aware", "reference_text": "To be mentally aware", "confidence": 0.62, "flagged": True, "category": "Personal", "rank": 3},
            {"text": "To have my finacial affairs in order", "reference_text": "To have my financial affairs in order", "confidence": 0.58, "flagged": True, "category": "Practical", "rank": 4},
            {"text": "To have someone who will listen", "reference_text": "To have someone who will listen to me", "confidence": 0.80, "flagged": False, "category": "Social", "rank": 5},
            {"text": "To be free from anxiety", "reference_text": "To be free from anxiety", "confidence": 0.92, "flagged": False, "category": "Emotional", "rank": 6},
        ],
        "flags": ["low_confidence"],
        "total_extracted": 6, "total_matched": 6, "total_flagged": 2,
    })
    await database.update_capture_status(c2["id"], "ready_for_review")

    # ── Capture 3: P003, session 1 — ready for review, clean ──
    c3 = await database.create_capture(s1["id"], p3["id"], go_wish["id"], dummy_path)
    await database.save_result(c3["id"], {
        "items": [
            {"text": "To have my family with me", "reference_text": "To have my family with me", "confidence": 0.98, "flagged": False, "category": "Social", "rank": 1},
            {"text": "To be kept clean", "reference_text": "To be kept clean", "confidence": 0.96, "flagged": False, "category": "Personal", "rank": 2},
            {"text": "To have a nurse I feel comfortable with", "reference_text": "To have a nurse I feel comfortable with", "confidence": 0.94, "flagged": False, "category": "Medical", "rank": 3},
            {"text": "To have human touch", "reference_text": "To have human touch", "confidence": 0.91, "flagged": False, "category": "Social", "rank": 4},
            {"text": "To feel that my life is complete", "reference_text": "To feel that my life is complete", "confidence": 0.89, "flagged": False, "category": "Spiritual", "rank": 5},
        ],
        "flags": [],
        "total_extracted": 5, "total_matched": 5, "total_flagged": 0,
    })
    await database.update_capture_status(c3["id"], "ready_for_review")

    return {
        "status": "demo_seeded",
        "study_id": study["id"],
        "participants": 3,
        "sessions": 2,
        "captures": {"approved": 1, "ready_for_review": 2},
    }

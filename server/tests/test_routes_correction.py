# ABOUTME: Integration tests for reassign and retake routes via httpx AsyncClient.
# ABOUTME: Uses ASGITransport so aiosqlite stays in the test's event loop.

import pytest
from httpx import ASGITransport, AsyncClient
from main import app
import database


@pytest.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as ac:
        yield ac


async def _seed():
    """Direct DB seeding — returns participants + a v1 capture."""
    study = await database.create_study("Test Study")
    p1 = await database.add_participant(study["id"], "P001")
    p2 = await database.add_participant(study["id"], "P002")
    protocols = await database.list_protocols()
    proto = protocols[0]
    session = await database.create_session(study["id"], proto["id"], "2026-04-20")
    cap = await database.create_capture(
        session["id"], p1["id"], proto["id"], "/tmp/fake.jpg"
    )
    return {"p1": p1, "p2": p2, "capture": cap}


async def test_patch_participant_reassigns(client):
    ctx = await _seed()
    resp = await client.patch(
        f"/captures/{ctx['capture']['id']}/participant",
        json={"participant_id": ctx["p2"]["id"]},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["participant_id"] == ctx["p2"]["id"]
    assert body["participant_code"] == "P002"


async def test_patch_participant_404_for_missing(client):
    resp = await client.patch(
        "/captures/nonexistent-id/participant",
        json={"participant_id": "whatever"},
    )
    assert resp.status_code == 404


async def test_put_image_creates_new_version(client, tmp_path):
    ctx = await _seed()

    # Create a tiny JPEG file to upload
    img = tmp_path / "retake.jpg"
    img.write_bytes(b"\xff\xd8\xff\xe0" + b"\x00" * 100)

    with open(img, "rb") as f:
        resp = await client.put(
            f"/captures/{ctx['capture']['id']}/image",
            files={"image": ("retake.jpg", f, "image/jpeg")},
        )

    assert resp.status_code == 200
    body = resp.json()
    assert body["version"] == 2
    assert body["original_capture_id"] == ctx["capture"]["id"]
    assert body["status"] == "queued"


async def test_put_image_404_for_missing(client, tmp_path):
    img = tmp_path / "retake.jpg"
    img.write_bytes(b"\xff\xd8\xff\xe0" + b"\x00" * 100)

    with open(img, "rb") as f:
        resp = await client.put(
            "/captures/nonexistent-id/image",
            files={"image": ("retake.jpg", f, "image/jpeg")},
        )

    assert resp.status_code == 404

# ABOUTME: Background job worker that processes queued captures.
# ABOUTME: Picks up jobs, runs inference via Ollama, saves results to SQLite.

import asyncio
import logging

import database
import inference
from protocols.go_wish import process_extraction as process_go_wish
from protocols.sticky_notes import process_extraction as process_sticky_notes

logger = logging.getLogger(__name__)

POLL_INTERVAL = 2.0
STUCK_TIMEOUT_MINUTES = 5


async def process_capture(capture: dict) -> None:
    """Process a single capture: run inference, apply protocol logic, save result."""
    capture_id = capture["id"]
    protocol_id = capture["protocol_id"]

    await database.update_capture_status(capture_id, "processing")

    protocol = await database.get_protocol(protocol_id)
    if not protocol:
        logger.error("Protocol %s not found for capture %s", protocol_id, capture_id)
        await database.update_capture_status(capture_id, "queued")
        return

    protocol_type = protocol["type"]

    if protocol_type == "card_matching":
        prompt = inference.GO_WISH_PROMPT
    elif protocol_type == "open_extraction":
        prompt = inference.STICKY_NOTE_PROMPT
    else:
        logger.error("Unknown protocol type %s", protocol_type)
        await database.update_capture_status(capture_id, "queued")
        return

    model = inference.OLLAMA_MODEL
    raw_extraction = await inference.analyze_image(capture["image_path"], prompt, model)

    if protocol_type == "card_matching":
        processed = process_go_wish(raw_extraction)
    else:
        processed = process_sticky_notes(raw_extraction, protocol.get("config"))

    await database.save_result(
        capture_id=capture_id,
        original_extraction=processed,
        flags=processed.get("flags"),
    )
    await database.update_capture_status(capture_id, "ready_for_review", model_used=model)
    await database.append_event("extraction_completed", capture_id, "capture", {
        "model": model,
        "total_extracted": processed.get("total_extracted", 0),
        "total_matched": processed.get("total_matched", 0),
        "total_flagged": processed.get("total_flagged", 0),
    })

    logger.info("Capture %s processed: %s", capture_id[:8], processed.get("total_extracted", 0))


async def run_worker() -> None:
    """Main worker loop — polls for queued captures and processes them."""
    logger.info("Worker started")

    reset_count = await database.reset_stuck_jobs(STUCK_TIMEOUT_MINUTES)
    if reset_count > 0:
        logger.info("Reset %d stuck jobs on startup", reset_count)

    while True:
        try:
            capture = await database.fetch_next_queued()
            if not capture:
                await asyncio.sleep(POLL_INTERVAL)
                continue

            logger.info("Processing capture %s", capture["id"][:8])
            await process_capture(capture)

        except ConnectionError as e:
            logger.warning("Ollama unreachable: %s. Retrying in %ds.", e, POLL_INTERVAL * 5)
            await asyncio.sleep(POLL_INTERVAL * 5)

        except Exception:
            logger.exception("Worker error")
            await asyncio.sleep(POLL_INTERVAL)

# ABOUTME: Sticky note column protocol — open text extraction with confidence scoring.
# ABOUTME: Groups extracted items by column, flags low-confidence items for review.

CONFIDENCE_THRESHOLD = 0.8


def process_extraction(raw_extraction: dict, protocol_config: dict | None = None) -> dict:
    """Process VLM extraction output for sticky note columns.

    Takes parsed JSON from VLM and groups items by column,
    flagging anything below the confidence threshold.

    Args:
        raw_extraction: {"items": [{"text": str, "confidence": float}]}
        protocol_config: Protocol config with column definitions.

    Returns:
        Structured result with items, flags, and summary.
    """
    items = raw_extraction.get("items", [])
    threshold = CONFIDENCE_THRESHOLD

    processed_items = []
    flags = []

    for i, item in enumerate(items):
        text = item.get("text", "")
        confidence = item.get("confidence", 0.0)
        column = item.get("column", "")

        processed = {
            "text": text,
            "confidence": confidence,
            "column": column,
            "flagged": confidence < threshold,
            "rank": i + 1,
        }
        processed_items.append(processed)

        if confidence < threshold:
            flags.append(text)

    return {
        "items": processed_items,
        "flags": flags,
        "total_extracted": len(items),
        "total_flagged": len(flags),
    }


PROTOCOL_CONFIG = {
    "name": "Sticky Note Columns",
    "type": "open_extraction",
    "config": {
        "columns": ["Column 1", "Column 2", "Column 3", "Column 4"],
        "extensible_columns": True,
        "capture_strategy": "per_column",
        "confidence_threshold": CONFIDENCE_THRESHOLD,
    },
}

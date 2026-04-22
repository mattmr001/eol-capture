# ABOUTME: Go Wish protocol — 36 EOL care cards, card matching, and demographics schema.
# ABOUTME: Matches VLM-extracted text against reference set with deduplication.

import re


REFERENCE_CARDS = [
    "To be free from pain",
    "To be at peace with God",
    "To pray",
    "To be mentally aware",
    "Not being a burden to my family",
    "To keep my sense of humor",
    "Not being short of breath",
    "To trust my doctor",
    "To maintain my dignity",
    "To have my family with me",
    "Not being connected to machines",
    "To be treated the way I want",
    "To be kept clean",
    "To be able to help others",
    "To have a nurse I feel comfortable with",
    "To be free from anxiety",
    "To say goodbye to important people in my life",
    "To have a doctor who knows me as a whole person",
    "To have human touch",
    "To prevent arguments by making sure my family knows what I want",
    "To have my funeral arrangements made",
    "Wild Card",
    "To feel that my life is complete",
    "To have an advocate who knows my values and priorities",
    "To know how my body will change",
    "To have someone who will listen to me",
    "To be able to talk about what death means",
    "To have my financial affairs in order",
    "To have my family prepared for my death",
    "To remember personal accomplishments",
    "To meet with clergy or a chaplain",
    "To die at home",
    "Not dying alone",
    "To be able to talk about what scares me",
    "To take care of unfinished business with family and friends",
    "To have close friends near",
]

SORT_CATEGORIES = [
    {"id": "very-important", "label": "Very Important to Me", "spatial_position": "top"},
    {"id": "somewhat-important", "label": "Somewhat Important to Me", "spatial_position": "bottom"},
]

PARTICIPANT_SCHEMA = [
    {"name": "age", "label": "Age", "type": "number", "required": True},
    {
        "name": "genderIdentity", "label": "Gender Identity", "type": "select",
        "options": ["Man", "Woman", "Non-binary", "Two-Spirit", "Prefer not to say", "Self-describe"],
        "required": True,
    },
    {
        "name": "populationGroup", "label": "Population Group", "type": "select",
        "options": [
            "White", "South Asian", "Chinese", "Black", "Filipino", "Latin American",
            "Arab", "Southeast Asian", "West Asian", "Korean", "Japanese", "Other",
            "Prefer not to say",
        ],
        "required": True,
    },
    {
        "name": "indigenousIdentity", "label": "Indigenous Identity", "type": "select",
        "options": ["First Nations", "Métis", "Inuit", "Not Indigenous", "Prefer not to say"],
        "required": True,
    },
    {
        "name": "education", "label": "Education", "type": "select",
        "options": [
            "Less than high school", "High school diploma", "College/CÉGEP",
            "Trades certificate", "Bachelor's degree", "Graduate degree",
        ],
        "required": True,
    },
    {
        "name": "householdIncome", "label": "Household Income", "type": "select",
        "options": ["Under $25,000", "$25,000–$49,999", "$50,000–$74,999", "$75,000–$99,999", "$100,000+"],
        "required": True,
    },
    {
        "name": "selfAssessedHealth", "label": "Self-Assessed Health", "type": "select",
        "options": ["Excellent", "Very Good", "Good", "Fair", "Poor"],
        "required": True,
    },
]


def _normalize(text: str) -> str:
    return re.sub(r"\s+", " ", text.lower().strip())


def _row_to_category(row: str) -> str:
    normalized = row.lower().strip()
    for cat in SORT_CATEGORIES:
        if normalized.startswith(cat["spatial_position"]):
            return cat["id"]
    return ""


def match_cards(
    extracted: list[dict],
    reference_cards: list[str] | None = None,
) -> dict:
    """Match extracted card text against the reference set.

    Args:
        extracted: List of {"text": str, "row": str} from VLM output.
        reference_cards: Override reference set (defaults to REFERENCE_CARDS).

    Returns:
        {"matched": [...], "unmatched": [...]}
    """
    refs = reference_cards or REFERENCE_CARDS
    matched = []
    unmatched = []
    used_refs: set[str] = set()

    def available_refs():
        return [r for r in refs if r not in used_refs]

    for rank, card in enumerate(extracted, start=1):
        text = card.get("text", "")
        row = card.get("row", "")
        normalized_extracted = _normalize(text)

        # Exact match
        ref_match = next(
            (r for r in available_refs() if _normalize(r) == normalized_extracted),
            None,
        )

        # Containment match (handles OCR artifacts like quotes, periods)
        if not ref_match:
            ref_match = next(
                (r for r in available_refs()
                 if normalized_extracted in _normalize(r)
                 or _normalize(r) in normalized_extracted),
                None,
            )

        if ref_match:
            used_refs.add(ref_match)
            matched.append({
                "reference_text": ref_match,
                "extracted_text": text,
                "category": _row_to_category(row),
                "rank": rank,
            })
        else:
            unmatched.append({
                "text": text,
                "detected_row": row,
            })

    return {"matched": matched, "unmatched": unmatched}


def process_extraction(raw_extraction: dict) -> dict:
    """Process VLM extraction output for Go Wish cards.

    Takes the parsed JSON from the VLM and runs card matching.
    Returns structured result with matched/unmatched and flags.
    """
    cards = raw_extraction.get("cards", [])
    result = match_cards(cards)

    flags = [item["text"] for item in result["unmatched"]]

    return {
        "items": result["matched"],
        "unmatched": result["unmatched"],
        "flags": flags,
        "total_extracted": len(cards),
        "total_matched": len(result["matched"]),
    }


PROTOCOL_CONFIG = {
    "name": "Go Wish",
    "type": "card_matching",
    "config": {
        "reference_cards": REFERENCE_CARDS,
        "sort_categories": SORT_CATEGORIES,
        "participant_schema": PARTICIPANT_SCHEMA,
        "pile_structure": ["very-important", "somewhat-important", "not-important"],
        "capture_strategy": "per_pile",
    },
}

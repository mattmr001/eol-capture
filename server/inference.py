# ABOUTME: Ollama inference client — sends images to the local Ollama server.
# ABOUTME: Handles base64 encoding, prompt construction, JSON extraction from VLM output.

import base64
import json
import os
import re

import httpx

OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen3.5:9b")
REQUEST_TIMEOUT = 300.0


async def analyze_image(image_path: str, prompt: str, model: str | None = None) -> dict:
    """Send an image to Ollama for analysis and return parsed JSON response."""
    used_model = model or OLLAMA_MODEL
    image_b64 = _encode_image(image_path)

    async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
        try:
            response = await client.post(
                f"{OLLAMA_HOST}/api/generate",
                json={
                    "model": used_model,
                    "prompt": prompt,
                    "images": [image_b64],
                    "stream": False,
                },
            )
        except httpx.ConnectError:
            raise ConnectionError(f"Cannot reach Ollama server at {OLLAMA_HOST}")

        if response.status_code == 404:
            raise ValueError(
                f'Model "{used_model}" not found. Run `ollama pull {used_model}` on the Mac.'
            )
        response.raise_for_status()

    data = response.json()
    raw_output = data.get("response", "")
    return extract_json(raw_output)


async def list_models() -> list[str]:
    """Fetch available models from Ollama."""
    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            response = await client.get(f"{OLLAMA_HOST}/api/tags")
            if response.status_code != 200:
                return []
            data = response.json()
            return [m["name"] for m in data.get("models", [])]
        except httpx.ConnectError:
            return []


async def check_health() -> bool:
    """Check if Ollama server is reachable."""
    async with httpx.AsyncClient(timeout=5.0) as client:
        try:
            response = await client.get(f"{OLLAMA_HOST}/api/tags")
            return response.status_code == 200
        except httpx.ConnectError:
            return False


def _encode_image(image_path: str) -> str:
    """Read an image file and return base64-encoded string."""
    with open(image_path, "rb") as f:
        return base64.b64encode(f.read()).decode("utf-8")


def extract_json(raw: str) -> dict:
    """Extract a JSON object from VLM output that may include conversational text.

    Handles markdown code fences, preamble text, trailing commas,
    and duplicate array keys (VLMs sometimes produce these).
    """
    brace_start = raw.find("{")
    brace_end = raw.rfind("}")

    if brace_start == -1 or brace_end == -1 or brace_end <= brace_start:
        raise ValueError(f"No JSON object found in VLM output: {raw[:200]}")

    json_str = raw[brace_start : brace_end + 1]
    json_str = _strip_trailing_commas(json_str)
    json_str = _merge_duplicate_array_keys(json_str)

    return json.loads(json_str)


def _strip_trailing_commas(json_str: str) -> str:
    return re.sub(r",\s*([}\]])", r"\1", json_str)


def _merge_duplicate_array_keys(json_str: str) -> str:
    """VLMs sometimes produce duplicate JSON keys. Merge duplicate array values."""
    key_pattern = re.compile(r'"([^"]+)"\s*:\s*\[')
    keys = key_pattern.findall(json_str)

    if len(keys) == len(set(keys)):
        return json_str

    result: dict[str, list] = {}
    for match in key_pattern.finditer(json_str):
        key = match.group(1)
        bracket_start = json_str.index("[", match.start())
        bracket_end = _find_matching_bracket(json_str, bracket_start)
        if bracket_end == -1:
            continue

        array_str = json_str[bracket_start : bracket_end + 1]
        try:
            parsed = json.loads(array_str)
            if key not in result:
                result[key] = []
            result[key].extend(parsed)
        except json.JSONDecodeError:
            pass

    return json.dumps(result)


def _find_matching_bracket(s: str, open_pos: int) -> int:
    depth = 0
    in_string = False
    escape = False

    for i in range(open_pos, len(s)):
        ch = s[i]

        if escape:
            escape = False
            continue
        if ch == "\\" and in_string:
            escape = True
            continue
        if ch == '"':
            in_string = not in_string
            continue
        if in_string:
            continue

        if ch == "[":
            depth += 1
        elif ch == "]":
            depth -= 1
            if depth == 0:
                return i
    return -1


# ── Prompt Templates ─────────────────────────────────────────

GO_WISH_PROMPT = (
    'Extract all Go Wish cards visible in this image. '
    'Return JSON: {"cards": [{"text": "card text", "row": "top"}, '
    '{"text": "card text", "row": "bottom"}]}. '
    'List every card you can read.'
)

STICKY_NOTE_PROMPT = (
    'Extract all handwritten text from the sticky notes visible in this image. '
    'Return JSON: {"items": [{"text": "note text", "confidence": 0.95}]}. '
    'Include a confidence score (0-1) for each item based on how clearly you can read it. '
    'List every sticky note you can read.'
)

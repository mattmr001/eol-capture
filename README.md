# eol-capture

A privacy-preserving visual capture instrument for co-design research with older adults at end of life. Photograph physical artefacts (Go Wish cards, sticky-note arrangements), extract structured data with a local vision-language model, review and approve with the researcher in the loop.

This repository is the implementation artefact for *A closer fit: finding the form of a co-design instrument for end-of-life care* (Independent Study 1, OCAD University, 2026).

## Architecture

A hybrid iPhone-plus-laptop system that keeps data within the researcher's local network:

- **Phone (iOS, React Native / Expo):** thin client for capture and review. Communicates with the laptop over a private hotspot.
- **Laptop (macOS, Python / FastAPI):** receives captures, stores them in a local SQLite database, enqueues inference jobs, runs a local vision-language model via Ollama.
- **No cloud services.** Photographs of participant data never leave the local network. The architecture was designed to hold within Ontario's Personal Health Information Protection Act.

## Prerequisites

- macOS
- Python 3.12
- Node 20+
- Expo Go on an iOS device or the iOS Simulator
- [Ollama](https://ollama.ai) with a vision-language model installed (for example `ollama pull qwen2.5vl:latest`)
- [Maestro](https://maestro.mobile.dev) for e2e flows and demo recordings (optional)

## Setup

```bash
make install
```

Installs server dependencies into a Python venv and app dependencies into `node_modules/`.

## Running

Three terminals:

```bash
# terminal 1: FastAPI server on :8000
make server

# terminal 2: Expo / Metro on :8081
make app

# terminal 3: seed dev data
make seed
```

Or `make demo` for a richer mixed-state dataset.

## Demo mode

The iOS Simulator has no real camera, so demo mode injects a bundled test image in place of the viewfinder. The capture button uploads that image to the server; the worker processes it with the local vision-language model exactly as it would a real capture.

```bash
make app-demo       # starts Expo with EXPO_PUBLIC_DEMO_MODE=true
```

To walk through the capture and review UX as automated flows (useful for screencasts):

```bash
make test-flow FLOW=demo-capture
make test-flow FLOW=demo-review
```

## Tests

```bash
make test-server    # pytest server tests
make test-e2e       # full Maestro e2e suite
```

## Protocol extensibility

The system accepts multiple co-design activities as pluggable protocol modules in `server/protocols/`. Each protocol provides a `PROTOCOL_CONFIG` dictionary, a `process_extraction` function, and a `capture_strategy`.

- `go_wish.py` — closed-set card matching against the 36 Go Wish reference cards, per-pile capture.
- `sticky_notes.py` — open-text extraction with confidence thresholding, per-column capture (scaffolded; UI awaits future work).

## License

MIT. See [LICENSE](./LICENSE).

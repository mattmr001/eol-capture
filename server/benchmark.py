# ABOUTME: Benchmark script — evaluates VLM models against test images with ground truth.
# ABOUTME: Reports accuracy, speed, and JSON reliability per model per image.

import asyncio
import json
import sys
import time

from inference import analyze_image, GO_WISH_PROMPT, list_models

TEST_IMAGES_DIR = "../../archive/_code.nosync/test-images"
GROUND_TRUTH_PATH = f"{TEST_IMAGES_DIR}/ground-truth.json"

IMAGES = [
    {"file": "01-controlled.jpg", "key": "01-controlled", "label": "Printed purple cards"},
    {"file": "02-angled.jpg", "key": "02-angled", "label": "Handwritten sticky notes"},
]


def normalize(text: str) -> str:
    return text.lower().strip().replace("'", "'").replace("\u2019", "'")


def score_extraction(extracted_cards: list[dict], ground_truth: dict) -> dict:
    gt_cards = []
    for pile in ground_truth["piles"]:
        for card in pile["cards"]:
            gt_cards.append({"text": card, "row": pile["label"]})

    matched = 0
    row_correct = 0
    details = []
    used_indices: set[int] = set()

    for gt in gt_cards:
        gt_norm = normalize(gt["text"])
        best_match = None
        best_idx = -1
        for idx, ext in enumerate(extracted_cards):
            if idx in used_indices:
                continue
            ext_norm = normalize(ext.get("text", ""))
            # Exact or containment match
            if gt_norm == ext_norm or gt_norm in ext_norm or ext_norm in gt_norm:
                best_match = ext
                best_idx = idx
                break
            # Word overlap (require 70% to avoid false positives)
            gt_words = set(gt_norm.split())
            ext_words = set(ext_norm.split())
            overlap = len(gt_words & ext_words) / max(len(gt_words), 1)
            if overlap >= 0.7:
                best_match = ext
                best_idx = idx
                break

        if best_match:
            used_indices.add(best_idx)
            matched += 1
            row_match = _rows_match(gt.get("row", ""), best_match.get("row", ""))
            if row_match:
                row_correct += 1
            details.append({
                "ground_truth": gt["text"],
                "extracted": best_match.get("text", ""),
                "text_match": True,
                "row_match": row_match,
            })
        else:
            details.append({
                "ground_truth": gt["text"],
                "extracted": None,
                "text_match": False,
                "row_match": False,
            })

    total = len(gt_cards)
    return {
        "text_accuracy": f"{matched}/{total} ({matched/total*100:.0f}%)" if total else "N/A",
        "row_accuracy": f"{row_correct}/{matched} ({row_correct/matched*100:.0f}%)" if matched else "N/A",
        "matched": matched,
        "total": total,
        "details": details,
    }


def _rows_match(gt_row: str, ext_row: str) -> bool:
    gt_lower = gt_row.lower().replace("-", "").replace("_", "")
    ext_lower = ext_row.lower().replace("-", "").replace("_", "")
    return gt_lower == ext_lower or (
        ("top" in gt_lower and "top" in ext_lower) or
        ("bottom" in gt_lower and "bottom" in ext_lower)
    )


async def benchmark_model(model: str, images: list[dict], ground_truth: dict) -> dict:
    print(f"\n{'='*60}")
    print(f"Model: {model}")
    print(f"{'='*60}")

    results = {}
    for img in images:
        image_path = f"{TEST_IMAGES_DIR}/{img['file']}"
        gt = ground_truth.get(img["key"])
        if not gt:
            print(f"  {img['label']}: No ground truth, skipping")
            continue

        print(f"\n  {img['label']} ({img['file']})...")
        start = time.time()
        try:
            result = await analyze_image(image_path, GO_WISH_PROMPT, model=model)
            elapsed = time.time() - start
            cards = result.get("cards", [])
            score = score_extraction(cards, gt)

            print(f"    Time: {elapsed:.1f}s")
            print(f"    Cards found: {len(cards)}")
            print(f"    Text accuracy: {score['text_accuracy']}")
            print(f"    Row accuracy: {score['row_accuracy']}")

            misses = [d for d in score["details"] if not d["text_match"]]
            if misses:
                print(f"    Missed:")
                for m in misses:
                    print(f"      - {m['ground_truth']}")

            results[img["key"]] = {
                "label": img["label"],
                "time_seconds": round(elapsed, 1),
                "cards_found": len(cards),
                "score": {k: v for k, v in score.items() if k != "details"},
                "raw_cards": cards,
                "details": score["details"],
                "status": "ok",
            }
        except Exception as e:
            elapsed = time.time() - start
            print(f"    ERROR ({elapsed:.1f}s): {e}")
            results[img["key"]] = {
                "label": img["label"],
                "time_seconds": round(elapsed, 1),
                "status": "error",
                "error": str(e),
            }

    return results


async def main():
    models_to_test = sys.argv[1:] if len(sys.argv) > 1 else None

    with open(GROUND_TRUTH_PATH) as f:
        ground_truth = json.load(f)

    if not models_to_test:
        available = await list_models()
        # Filter to vision models (qwen3.5, gemma3, llava, minicpm)
        vision_keywords = ["qwen3.5", "gemma3", "llava", "minicpm", "moondream"]
        models_to_test = [m for m in available if any(k in m for k in vision_keywords)]
        if not models_to_test:
            models_to_test = available
        print(f"Testing models: {', '.join(models_to_test)}")

    all_results = {}
    for model in models_to_test:
        all_results[model] = await benchmark_model(model, IMAGES, ground_truth)

    # Summary table
    print(f"\n\n{'='*60}")
    print("SUMMARY")
    print(f"{'='*60}")
    print(f"{'Model':<20} {'Printed':<15} {'Handwritten':<15} {'Avg Time':<10}")
    print("-" * 60)
    for model, results in all_results.items():
        printed = results.get("01-controlled", {})
        handwritten = results.get("02-angled", {})

        p_text = printed.get("score", {}).get("text_accuracy", "ERR") if printed.get("status") == "ok" else "ERR"
        h_text = handwritten.get("score", {}).get("text_accuracy", "ERR") if handwritten.get("status") == "ok" else "ERR"
        times = [r["time_seconds"] for r in results.values() if r.get("time_seconds")]
        avg_time = f"{sum(times)/len(times):.1f}s" if times else "N/A"

        print(f"{model:<20} {p_text:<15} {h_text:<15} {avg_time:<10}")

    # Save results
    output_path = "../docs/model-spike-results.json"
    with open(output_path, "w") as f:
        json.dump(all_results, f, indent=2)
    print(f"\nDetailed results saved to {output_path}")


if __name__ == "__main__":
    asyncio.run(main())

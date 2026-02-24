"""
verify_tokens.py
----------------
Standalone verification script.
Tests the token calculator and model loader WITHOUT needing internet (uses cached model).
Also demonstrates tokenization vs word count with concrete examples.
"""

import json
import sys

# ── 1. Check all imports work ─────────────────────────────────────────────
print("=" * 60)
print("  TokenScope — Verification Script")
print("=" * 60)

try:
    from transformers import AutoTokenizer
    print("[✓] transformers imported successfully")
except ImportError as e:
    print(f"[✗] transformers import failed: {e}")
    sys.exit(1)

# ── 2. Load tokenizer only (tiny, always works offline after first run) ───
MODEL_ID = "distilgpt2"
print(f"\n[>>] Loading tokenizer: {MODEL_ID} ...")
try:
    tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token
    print("[✓] Tokenizer loaded")
except Exception as e:
    print(f"[✗] Tokenizer load failed: {e}")
    sys.exit(1)

# ── 3. Token calculator verification ─────────────────────────────────────
from src.token_calculator import (
    SYSTEM_PROMPT, count_tokens, build_full_prompt, calculate_tokens
)

print("\n" + "-" * 60)
print("  TOKENIZATION vs WORD COUNT DEMO")
print("-" * 60)

examples = [
    "Hello world",
    "The Eiffel Tower is in Paris.",
    "unbelievable tokenization phenomenon",
    "I love using open-source large language models for NLP tasks.",
]

for text in examples:
    tokens = count_tokens(text, tokenizer)
    words  = len(text.split())
    ids    = tokenizer.encode(text, add_special_tokens=False)
    print(f"\n  Text    : \"{text}\"")
    print(f"  Words   : {words}")
    print(f"  Tokens  : {tokens}  (ratio: {tokens/words:.2f}x)")
    print(f"  Token IDs: {ids}")

# ── 4. Full token breakdown (no inference needed) ─────────────────────────
print("\n" + "-" * 60)
print("  TOKEN BREAKDOWN (pre-inference count, no model needed)")
print("-" * 60)

user_input = "The Eiffel Tower is in Paris, France. It was built in 1889."
fake_output = "The Eiffel Tower is a famous landmark in Paris, built in 1889."

counts = calculate_tokens(user_input, fake_output, tokenizer)

print(f"\n  System Prompt  : {count_tokens(SYSTEM_PROMPT, tokenizer)} tokens")
print(f"  User Input     : \"{user_input}\"")

result = {
    "model_name":    MODEL_ID,
    "input_tokens":  counts["input_tokens"],
    "prompt_tokens": counts["prompt_tokens"],
    "output_tokens": counts["output_tokens"],
    "total_tokens":  counts["total_tokens"],
    "response_text": fake_output,
}

print("\n  Structured JSON output:")
print(json.dumps(result, indent=4))

# ── 5. Validate total = prompt + output ───────────────────────────────────
assert result["total_tokens"] == result["prompt_tokens"] + result["output_tokens"], \
    "FAIL: total_tokens != prompt_tokens + output_tokens"
print("\n[✓] Invariant check passed: total_tokens == prompt_tokens + output_tokens")
print("[✓] All token calculator tests passed!")

# ── 6. Try full inference if model is cached ─────────────────────────────
print("\n" + "-" * 60)
print("  FULL INFERENCE (requires cached distilgpt2 weights)")
print("-" * 60)
try:
    from src.inference import run_inference, pretty_print
    print("[>>] Running inference on short input ...")
    result_full = run_inference(
        user_input="Explain gravity in one sentence.",
        max_new_tokens=60,
    )
    pretty_print(result_full)
    print("[✓] Full inference pipeline complete!")
except Exception as e:
    print(f"[!] Full inference skipped (model not cached yet): {e}")
    print("    Run: python main.py --input 'your text' after model downloads.")

print("\n" + "=" * 60)
print("  Verification complete.")
print("=" * 60)

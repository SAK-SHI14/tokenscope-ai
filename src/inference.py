"""
inference.py  (v2 — multi-model, timing-aware)
-----------------------------------------------
Full inference pipeline: prompt injection → tokenize → generate → decode → metrics.

Key design:
  - Accepts any model_id from the registry
  - Uses time.perf_counter() for high-resolution timing (only around generate())
  - Returns the full structured JSON matching the API spec
"""

import time
import torch

from src.model_loader import load_model
from src.models_registry import get_model_meta
from src.token_calculator import build_full_prompt, calculate_tokens

# Fixed seed for reproducibility
RANDOM_SEED = 42


def run_inference(model_id: str, user_input: str, max_new_tokens: int = 200) -> dict:
    """
    Execute the complete token analysis pipeline for one model + input.

    Parameters
    ----------
    model_id : str
        Registry key, e.g. 'distilgpt2', 'gpt2', 'facebook/opt-125m'
    user_input : str
        Raw user text (system prompt injected automatically)
    max_new_tokens : int
        Cap on generated tokens

    Returns
    -------
    dict  — matches API spec:
        model_name, prompt_tokens, input_tokens, output_tokens,
        total_tokens, generation_time_sec, tokens_per_second, response_text
    """
    meta = get_model_meta(model_id)
    tokenizer, model = load_model(model_id)

    # ── Step 1: Build full prompt (system + user) ────────────────────────
    full_prompt = build_full_prompt(user_input)

    # ── Step 2: Tokenize ─────────────────────────────────────────────────
    torch.manual_seed(RANDOM_SEED)
    inputs = tokenizer(
        full_prompt,
        return_tensors="pt",
        padding=True,
        truncation=True,
        max_length=512,
    )
    prompt_length = inputs["input_ids"].shape[1]

    # ── Step 3: Generate — ONLY this block is timed ──────────────────────
    with torch.no_grad():
        t_start = time.perf_counter()
        output_ids = model.generate(
            input_ids=inputs["input_ids"],
            attention_mask=inputs["attention_mask"],
            max_new_tokens=max_new_tokens,
            do_sample=False,                  # greedy = deterministic
            pad_token_id=tokenizer.eos_token_id,
            eos_token_id=tokenizer.eos_token_id,
        )
        t_end = time.perf_counter()

    generation_time_sec = t_end - t_start

    # ── Step 4: Decode only newly generated tokens ────────────────────────
    generated_ids  = output_ids[0, prompt_length:]
    generated_text = tokenizer.decode(generated_ids, skip_special_tokens=True).strip()

    # ── Step 5: Full token + performance accounting ───────────────────────
    metrics = calculate_tokens(
        user_input=user_input,
        generated_text=generated_text,
        tokenizer=tokenizer,
        generation_time_sec=generation_time_sec,
    )

    return {
        "model_name":           meta["display_name"],
        "model_id":             model_id,
        "prompt_tokens":        metrics["prompt_tokens"],
        "input_tokens":         metrics["input_tokens"],
        "output_tokens":        metrics["output_tokens"],
        "total_tokens":         metrics["total_tokens"],
        "generation_time_sec":  metrics["generation_time_sec"],
        "tokens_per_second":    metrics["tokens_per_second"],
        "response_text":        generated_text,
    }

"""
token_calculator.py  (v2 — timing-aware)
-----------------------------------------
BPE token counting + performance metrics engine.

Token Accounting Model
-----------------------
  input_tokens   = tokens in user text alone
  prompt_tokens  = tokens in (system_prompt + user_input)  ← what the model reads
  output_tokens  = tokens in generated reply
  total_tokens   = prompt_tokens + output_tokens            ← the "billable" unit

Performance Metrics
-------------------
  generation_time_sec  = wall time of model.generate() in seconds
  tokens_per_second    = output_tokens / generation_time_sec
"""

from transformers import PreTrainedTokenizer

# ---------------------------------------------------------------------------
# Fixed System Prompt — constant across all models, all requests
# ---------------------------------------------------------------------------
SYSTEM_PROMPT = (
    "You are a helpful AI assistant. "
    "Given the following text, provide a clear and concise summary "
    "highlighting the key points.\n\n"
)


# ---------------------------------------------------------------------------
# Core helpers
# ---------------------------------------------------------------------------

def count_tokens(text: str, tokenizer: PreTrainedTokenizer) -> int:
    """Return number of BPE tokens in `text` using `tokenizer`."""
    return len(tokenizer.encode(text, add_special_tokens=False))


def build_full_prompt(user_input: str) -> str:
    """Combine fixed system prompt + user input into a complete prompt string."""
    return SYSTEM_PROMPT + "Text: " + user_input.strip() + "\n\nSummary:"


def tokens_per_second(output_tokens: int, generation_time_sec: float) -> float:
    """
    Compute throughput: tokens generated per second.

    Guarded against division-by-zero for sub-millisecond inference.
    This is the key production metric — higher = faster model.
    """
    if generation_time_sec <= 0:
        return 0.0
    return round(output_tokens / generation_time_sec, 2)


def calculate_tokens(
    user_input: str,
    generated_text: str,
    tokenizer: PreTrainedTokenizer,
    generation_time_sec: float = 0.0,
) -> dict:
    """
    Full token + performance breakdown for one inference call.

    Returns
    -------
    dict with keys:
        input_tokens, prompt_tokens, output_tokens, total_tokens,
        generation_time_sec, tokens_per_second
    """
    full_prompt = build_full_prompt(user_input)

    input_tok  = count_tokens(user_input, tokenizer)
    prompt_tok = count_tokens(full_prompt, tokenizer)
    output_tok = count_tokens(generated_text, tokenizer)
    total_tok  = prompt_tok + output_tok
    tps        = tokens_per_second(output_tok, generation_time_sec)

    return {
        "input_tokens":         input_tok,
        "prompt_tokens":        prompt_tok,
        "output_tokens":        output_tok,
        "total_tokens":         total_tok,
        "generation_time_sec":  round(generation_time_sec, 4),
        "tokens_per_second":    tps,
    }

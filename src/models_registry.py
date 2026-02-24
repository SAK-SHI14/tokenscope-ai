"""
models_registry.py
------------------
Central registry of all supported SLMs.
Add or swap models here without touching inference logic.
"""

# Each entry defines everything the rest of the system needs to know about a model.
MODELS: dict[str, dict] = {
    "distilgpt2": {
        "model_id":       "distilgpt2",
        "display_name":   "DistilGPT-2",
        "hf_id":          "distilgpt2",
        "params_millions": 82,
        "tokenizer_name": "distilgpt2",
        "characteristic": "Lightweight",
        "description":    "Distilled version of GPT-2. Fastest inference, lowest memory. GPT-2 BPE tokenizer.",
        "device":         "cpu",
        "max_new_tokens":  200,
    },
    "gpt2": {
        "model_id":       "gpt2",
        "display_name":   "GPT-2",
        "hf_id":          "gpt2",
        "params_millions": 117,
        "tokenizer_name": "gpt2",
        "characteristic": "Balanced",
        "description":    "Original GPT-2 base. Balanced speed/quality. Same BPE tokenizer family as OpenAI.",
        "device":         "cpu",
        "max_new_tokens":  200,
    },
    "facebook/opt-125m": {
        "model_id":       "facebook/opt-125m",
        "display_name":   "OPT-125M",
        "hf_id":          "facebook/opt-125m",
        "params_millions": 125,
        "tokenizer_name": "facebook/opt-125m",
        "characteristic": "Decoder-Only Alt",
        "description":    "Meta's OPT-125M. Different decoder architecture to GPT-2. Slightly heavier, distinct tokenizer.",
        "device":         "cpu",
        "max_new_tokens":  200,
    },
}


def get_model_meta(model_id: str) -> dict:
    """Return metadata dict for a model ID, raising KeyError if unknown."""
    if model_id not in MODELS:
        raise KeyError(f"Unknown model_id '{model_id}'. Available: {list(MODELS.keys())}")
    return MODELS[model_id]


def list_models() -> list[dict]:
    """Return all model metadata as a list (safe copy, no internal keys)."""
    return list(MODELS.values())

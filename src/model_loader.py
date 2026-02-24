"""
model_loader.py  (v2 — multi-model)
------------------------------------
Lazy-loads and caches tokenizer + model for any registered SLM.
Each model is loaded once per process and reused across all requests.
"""

import torch
from transformers import AutoTokenizer, AutoModelForCausalLM

# ---------------------------------------------------------------------------
# Per-model cache:  { model_id: (tokenizer, model) }
# ---------------------------------------------------------------------------
_cache: dict[str, tuple] = {}


def load_model(model_id: str) -> tuple:
    """
    Return cached (tokenizer, model) for `model_id`.
    Downloads from Hugging Face on first call, then serves from memory.

    Parameters
    ----------
    model_id : str
        Must match a key in models_registry.MODELS (e.g. 'distilgpt2').

    Returns
    -------
    tokenizer : PreTrainedTokenizer
    model     : PreTrainedModel  (eval mode, no dropout)
    """
    if model_id not in _cache:
        print(f"[ModelLoader] Loading '{model_id}' for the first time ...")

        tokenizer = AutoTokenizer.from_pretrained(model_id)

        # GPT-2 family has no pad token — set to eos so batched gen works
        if tokenizer.pad_token is None:
            tokenizer.pad_token = tokenizer.eos_token

        model = AutoModelForCausalLM.from_pretrained(
            model_id,
            low_cpu_mem_usage=True,
        )
        model.eval()

        device_label = "GPU" if torch.cuda.is_available() else "CPU"
        print(f"[ModelLoader] '{model_id}' ready on {device_label}.")
        _cache[model_id] = (tokenizer, model)

    return _cache[model_id]


def is_loaded(model_id: str) -> bool:
    """Check if a model is already in memory cache."""
    return model_id in _cache

# TokenScope 🔍
### Production-Grade SLM Token Usage Analyzer

A mini version of OpenAI's token accounting — built entirely on open-source tools.
Tracks **input tokens, prompt tokens, output tokens, and total tokens** using [DistilGPT-2](https://huggingface.co/distilgpt2) from Hugging Face.

---

## 🤖 Model Card

| Property | Value |
|---|---|
| **Model** | `distilgpt2` |
| **Parameters** | ~82 million |
| **Tokenizer** | GPT-2 BPE (Byte-Pair Encoding) |
| **Task** | Causal Language Modeling / Summarization |
| **Why chosen** | Same BPE tokenizer family as OpenAI GPT-3/4. CPU-friendly, zero cost, fully local. |

---

## 📂 Project Structure

```
TokenScope/
├── main.py               ← CLI interface
├── api.py                ← FastAPI REST endpoint (bonus)
├── requirements.txt      ← Dependencies
└── src/
    ├── __init__.py
    ├── model_loader.py   ← Loads & caches tokenizer + model
    ├── token_calculator.py ← BPE token counting engine
    └── inference.py      ← Full pipeline → structured JSON
```

---

## ⚙️ Setup

### 1. Create a virtual environment (recommended)
```powershell
python -m venv venv
venv\Scripts\activate
```

### 2. Install dependencies
```powershell
pip install -r requirements.txt
```

> **Note:** On first run, `distilgpt2` (~350 MB) is downloaded automatically from Hugging Face and cached locally.

---

## 🚀 Usage

### CLI
```powershell
# Basic usage
python main.py --input "The Eiffel Tower is in Paris, France. It was built in 1889."

# Custom max tokens
python main.py --input "Explain how neural networks learn." --max-tokens 100

# Raw JSON only (great for piping to other tools)
python main.py --input "Explain gravity." --json-only
```

### FastAPI Server
```powershell
# Start the server
uvicorn api:app --reload

# In another terminal — example request
curl -X POST http://127.0.0.1:8000/analyze \
     -H "Content-Type: application/json" \
     -d '{"user_input": "Explain the water cycle.", "max_tokens": 150}'

# Interactive docs
open http://127.0.0.1:8000/docs
```

---

## 📊 Output Format

```json
{
  "model_name":    "distilgpt2",
  "input_tokens":  15,
  "prompt_tokens": 48,
  "output_tokens": 52,
  "total_tokens":  100,
  "response_text": "The Eiffel Tower is a landmark in Paris..."
}
```

---

## 🧠 Explanation Layer

### How Tokenization Works

Modern LLMs don't read text word-by-word. They use **Byte-Pair Encoding (BPE)** — a subword algorithm that breaks text into frequently occurring character sequences.

```
Text:  "unbelievable tokenization"

Words:   ["unbelievable", "tokenization"]     ← 2 words
Tokens:  ["un", "bel", "iev", "able", " token", "ization"]  ← 6 tokens
```

The tokenizer converts each token to an integer ID, which is what the model actually processes:
```
"Hello" → [15496]
"world" → [995]
```

### Why Token Count ≠ Word Count

| Text | Words | Tokens | Ratio |
|---|---|---|---|
| `"Hello world"` | 2 | 2 | 1.0× |
| `"unbelievable"` | 1 | 4 | 4.0× |
| `"I love tokenization!"` | 4 | 6 | 1.5× |
| A typical English paragraph | 100 | ~130 | ~1.3× |

Key rules of thumb:
- **1 token ≈ 4 characters** in English
- **100 tokens ≈ 75 words**
- Rare words, technical terms, and non-English text split into MORE tokens
- Common words often map to a SINGLE token

### Why This Matters for Real-World Cost Monitoring

Every major LLM API (OpenAI, Anthropic, Google) **charges per token**, not per word or per request:

```
Input cost  = prompt_tokens  × price_per_input_token
Output cost = output_tokens  × price_per_output_token
Total cost  = Input cost + Output cost
```

**Example (OpenAI GPT-4o pricing ~$0.005/1K output tokens):**
```
A 100-word system prompt  →  ~130 prompt tokens
A 50-word user message    →  ~65  input tokens
A 200-word reply          →  ~260 output tokens
─────────────────────────────────────────────────
Total per call            : ~455 tokens
At $0.005/1K output       : ~$0.0023 per call
At 10,000 calls/day       : ~$23/day just from output
```

**TokenScope** makes this billing model visible and reproducible — crucial for:
- 🏗️ **Architects** — estimating costs before deploying LLM features
- 💰 **Product teams** — setting token budgets per user/session
- 🔍 **Engineers** — debugging why costs spiked (was it a longer system prompt? more output?)
- 📈 **Data scientists** — comparing token efficiency across models

---

## ✅ Fixed System Prompt

The hardcoded system prompt used for all requests:

```
You are a helpful AI assistant. Given the following text, provide a clear
and concise summary highlighting the key points.

Text: {user_input}

Summary:
```

This simulates a **summarization** use case — realistic, reusable, and constant.

---

## 🔁 Reproducibility

All runs with the same input produce **identical** token counts and output text because:
- Greedy decoding (`do_sample=False`) — no randomness
- Fixed random seed (`RANDOM_SEED = 42`)
- Shared tokenizer instance across CLI and API

---

## 📦 Dependencies

| Package | Purpose |
|---|---|
| `transformers` | Hugging Face tokenizer + model loading |
| `torch` | Neural network inference backend |
| `accelerate` | Optimized model loading |
| `fastapi` | REST API framework |
| `uvicorn` | ASGI server for FastAPI |
| `pydantic` | Request/response schema validation |

---

## 🚀 Deployment

### Cloud Deployment (Native - Recommended)
TokenScope is configured for native cloud runtimes (e.g. Render) using separate services for Frontend and Backend.

1.  **Backend (Python)**:
    - Host: Render Web Service
    - Build Command: `pip install -r requirements.txt`
    - Start Command: `uvicorn api:app --host 0.0.0.0 --port 8000`
    - Env Var: `ALLOWED_ORIGINS` (your frontend URL)

2.  **Frontend (React)**:
    - Host: Render Static Site
    - Build Command: `cd frontend && npm install && npm run build`
    - Publish Directory: `frontend/dist`
    - Env Var: `VITE_API_BASE_URL` (your backend URL + `/api`)

A `render.yaml` blueprint is provided in the repository to automate this setup.

### Local Production Mode
The application can serve the frontend via the FastAPI backend for local production testing:

### 1. Build Frontend
First, compile the React assets:
```powershell
cd frontend
npm install
npm run build
cd ..
```

### 2. Run Backend
Start the server in production mode. It will automatically detect the `frontend/dist` directory and serve the UI.
```powershell
uvicorn api:app --host 0.0.0.0 --port 8000
```

Open `http://localhost:8000` to access the application.

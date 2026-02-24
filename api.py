"""
api.py  (v2 — production FastAPI server)
-----------------------------------------
Three endpoints:
  GET  /models    → list all registered SLMs with metadata
  POST /analyze   → single-model inference + token + perf metrics
  POST /compare   → run all 3 models on same input (parallel where possible)

CORS is open for the React dev server (localhost:5173).
"""

import asyncio
import json
import os
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from src.models_registry import list_models, get_model_meta, MODELS
from src.model_loader import load_model
from src.inference import run_inference

# ---------------------------------------------------------------------------
# Thread pool for CPU-bound inference (keeps FastAPI event loop unblocked)
# ---------------------------------------------------------------------------
_executor = ThreadPoolExecutor(max_workers=2)


# ---------------------------------------------------------------------------
# Lifespan: pre-warm the default model at startup for faster first response
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    print("[API] Pre-warming 'distilgpt2' tokenizer ...")
    load_model("distilgpt2")
    print("[API] Server ready.")
    yield
    _executor.shutdown(wait=False)
    print("[API] Shutting down.")


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(
    title="TokenScope API",
    description=(
        "Production-grade SLM Token Usage Analyzer — "
        "multi-model token accounting with performance metrics."
    ),
    version="2.0.0",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# Middlewares
# ---------------------------------------------------------------------------
# In production, set ALLOWED_ORIGINS to your frontend URL (e.g. https://tokenscope.onrender.com)
allowed_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------
class AnalyzeRequest(BaseModel):
    model_id:   str = Field(..., example="distilgpt2")
    user_input: str = Field(..., min_length=1, max_length=1000)
    max_tokens: int = Field(default=150, ge=10, le=400)


class CompareRequest(BaseModel):
    user_input: str = Field(..., min_length=1, max_length=1000)
    max_tokens: int = Field(default=100, ge=10, le=300)


class InferenceResult(BaseModel):
    model_name:          str
    model_id:            str
    prompt_tokens:       int
    input_tokens:        int
    output_tokens:       int
    total_tokens:        int
    generation_time_sec: float
    tokens_per_second:   float
    response_text:       str


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok", "version": "2.0.0"}


# ---------------------------------------------------------------------------
# API Router
# ---------------------------------------------------------------------------
api_router = APIRouter(prefix="/api")


@api_router.get("/models", tags=["Models"])
def get_models():
    """Return metadata for all registered SLMs."""
    return {"models": list_models()}


@api_router.post("/analyze", response_model=InferenceResult, tags=["Inference"])
async def analyze(req: AnalyzeRequest):
    """
    Run single-model inference and return token + performance metrics.
    Offloads CPU-bound generation to a thread pool to keep the event loop alive.
    """
    try:
        get_model_meta(req.model_id)   # validate early
    except KeyError as e:
        raise HTTPException(status_code=400, detail=str(e))

    loop = asyncio.get_event_loop()
    try:
        result = await loop.run_in_executor(
            _executor,
            lambda: run_inference(req.model_id, req.user_input, req.max_tokens),
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Inference failed: {exc}")

    return result


@api_router.post("/compare", tags=["Inference"])
async def compare(req: CompareRequest):
    """
    Run the same input through ALL registered models sequentially.
    Returns a list of InferenceResult objects + a summary highlighting
    the fastest model and the most token-efficient model.
    """
    loop   = asyncio.get_event_loop()
    results = []

    for model_id in MODELS:
        try:
            result = await loop.run_in_executor(
                _executor,
                lambda mid=model_id: run_inference(mid, req.user_input, req.max_tokens),
            )
            results.append(result)
        except Exception as exc:
            results.append({"model_id": model_id, "error": str(exc)})

    # ── Summary annotations ──────────────────────────────────────────────
    valid = [r for r in results if "error" not in r]

    fastest_id  = None
    efficient_id = None

    if valid:
        fastest_id   = min(valid, key=lambda r: r["generation_time_sec"])["model_id"]
        efficient_id = min(valid, key=lambda r: r["total_tokens"])["model_id"]

    return {
        "results":             results,
        "fastest_model":       fastest_id,
        "most_efficient_model": efficient_id,
    }


@api_router.post("/compare/stream", tags=["Inference"])
async def compare_stream(req: CompareRequest):
    """
    SSE streaming version of /compare.
    Yields one JSON line per model the moment it finishes inference.
    This eliminates client-side timeouts — data keeps flowing the whole time.

    Frontend should use EventSource or fetch with ReadableStream.

    Yields
    ------
    data: {"type": "result", ...inference_result}  — per model
    data: {"type": "summary", "fastest_model": ..., "most_efficient_model": ...}  — final
    """
    loop = asyncio.get_event_loop()

    async def generate():
        results = []
        for model_id in MODELS:
            # Yield a "ping" so the connection stays alive while model loads
            yield f"data: {json.dumps({'type': 'progress', 'model_id': model_id, 'status': 'running'})}\n\n"

            try:
                result = await loop.run_in_executor(
                    _executor,
                    lambda mid=model_id: run_inference(mid, req.user_input, req.max_tokens),
                )
                results.append(result)
                yield f"data: {json.dumps({'type': 'result', **result})}\n\n"
            except Exception as exc:
                error_r = {"model_id": model_id, "error": str(exc)}
                results.append(error_r)
                yield f"data: {json.dumps({'type': 'result', **error_r})}\n\n"

        # Final summary event
        valid = [r for r in results if "error" not in r]
        fastest_id   = min(valid, key=lambda r: r["generation_time_sec"])["model_id"] if valid else None
        efficient_id = min(valid, key=lambda r: r["total_tokens"])["model_id"] if valid else None
        yield f"data: {json.dumps({'type': 'summary', 'fastest_model': fastest_id, 'most_efficient_model': efficient_id})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control":               "no-cache",
            "X-Accel-Buffering":           "no",      # disable nginx buffering
            "Access-Control-Allow-Origin": "http://localhost:5173",
        },
    )


app.include_router(api_router)


# ---------------------------------------------------------------------------
# Static File Serving (Production)
# ---------------------------------------------------------------------------
# Mount the built frontend directory.
# In production, the 'frontend/dist' folder should exist after 'npm run build'.
frontend_dist = os.path.join(os.getcwd(), "frontend", "dist")

if os.path.exists(frontend_dist):
    app.mount("/assets", StaticFiles(directory=os.path.join(frontend_dist, "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        # 1. Fallback for root path
        if not full_path or full_path == "/":
            return FileResponse(os.path.join(frontend_dist, "index.html"))

        # 2. Check if the requested path is an actual file in dist
        file_path = os.path.join(frontend_dist, full_path)
        if os.path.isfile(file_path):
            return FileResponse(file_path)

        # 3. If it looks like an API call but wasn't caught by the router, return 404
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API route not found")

        # 4. Otherwise, handle as SPA routing (return index.html)
        return FileResponse(os.path.join(frontend_dist, "index.html"))
else:
    print(f"[Warning] Frontend dist directory not found at {frontend_dist}. "
          "Static files will not be served.")


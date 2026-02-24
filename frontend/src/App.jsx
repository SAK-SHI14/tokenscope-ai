import { useState, useEffect } from 'react'
import { fetchModels, analyzeText, streamCompare } from './api/client'
import ModelSelector from './components/ModelSelector'
import InputPanel from './components/InputPanel'
import MetricsPanel from './components/MetricsPanel'
import ComparisonTable from './components/ComparisonTable'

// ── Header ────────────────────────────────────────────────────────────────
function Header() {
    return (
        <header className="flex items-center justify-between px-6 py-4 border-b border-border">
            <div className="flex items-center gap-3">
                <div className="relative">
                    <div className="w-8 h-8 rounded-lg bg-accent/20 flex items-center justify-center text-accent font-bold text-lg">
                        T
                    </div>
                    <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-success rounded-full border-2 border-bg" />
                </div>
                <div>
                    <h1 className="text-lg font-bold text-gradient-blue tracking-tight">TokenScope</h1>
                    <p className="text-[10px] text-txmuted tracking-widest uppercase">SLM Token Analytics</p>
                </div>
            </div>
            <div className="flex items-center gap-4">
                <div className="hidden sm:flex items-center gap-1.5 text-xs text-txmuted">
                    <div className="w-1.5 h-1.5 bg-success rounded-full animate-pulse" />
                    Live API
                </div>
                <a
                    href="http://localhost:8000/docs"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs px-3 py-1.5 rounded-lg border border-border text-txmuted hover:text-accent hover:border-accent/40 transition-all"
                >
                    API Docs →
                </a>
            </div>
        </header>
    )
}

// ── Explanation Panel ─────────────────────────────────────────────────────
function ExplanationPanel() {
    const [open, setOpen] = useState(false)
    return (
        <div className="glass-card">
            <button
                onClick={() => setOpen(o => !o)}
                className="flex items-center justify-between w-full text-left group"
            >
                <div className="flex items-center gap-2">
                    <span className="text-warning">🧠</span>
                    <span className="text-sm font-semibold text-txprimary">How Token Accounting Works</span>
                </div>
                <span className={`text-txmuted transition-transform ${open ? 'rotate-180' : ''}`}>▾</span>
            </button>
            {open && (
                <div className="mt-4 grid sm:grid-cols-3 gap-4 animate-fade-in">
                    <div className="rounded-xl bg-bg p-4 border border-border flex flex-col gap-2">
                        <p className="text-accent text-xs font-bold uppercase tracking-wider">Why tokens ≠ words</p>
                        <p className="text-xs text-txmuted leading-relaxed">
                            Models use Byte-Pair Encoding (BPE). "unbelievable" → 4 tokens. Rare words & non-English text fragment more. ~1 token ≈ 4 chars in English.
                        </p>
                    </div>
                    <div className="rounded-xl bg-bg p-4 border border-border flex flex-col gap-2">
                        <p className="text-purple text-xs font-bold uppercase tracking-wider">Why tokens/sec matters</p>
                        <p className="text-xs text-txmuted leading-relaxed">
                            In production, latency = output_tokens / tokens_per_second. A model generating 5 tok/s vs 20 tok/s is 4× slower at the same output length — critical for real-time apps.
                        </p>
                    </div>
                    <div className="rounded-xl bg-bg p-4 border border-border flex flex-col gap-2">
                        <p className="text-success text-xs font-bold uppercase tracking-wider">Cost monitoring</p>
                        <p className="text-xs text-txmuted leading-relaxed">
                            APIs charge per token: cost = (prompt_tokens × input_price) + (output_tokens × output_price). A longer system prompt directly increases every call's cost.
                        </p>
                    </div>
                </div>
            )}
        </div>
    )
}

// ── Alert ────────────────────────────────────────────────────────────────
function Alert({ message, onClose }) {
    if (!message) return null
    return (
        <div className="glass-card border-danger/40 bg-danger/5 flex items-start gap-3 animate-slide-up">
            <span className="text-danger mt-0.5">⚠</span>
            <div className="flex-1">
                <p className="text-sm text-danger font-semibold">Error</p>
                <p className="text-xs text-txmuted mt-0.5">{message}</p>
            </div>
            <button onClick={onClose} className="text-txmuted hover:text-txprimary transition-colors">✕</button>
        </div>
    )
}

// ── App Root ─────────────────────────────────────────────────────────────
export default function App() {
    const [models, setModels] = useState([])
    const [selectedId, setSelectedId] = useState('distilgpt2')
    const [loading, setLoading] = useState(false)
    const [analysisResult, setAnalysisResult] = useState(null)
    const [compareResult, setCompareResult] = useState(null)
    const [streamStatus, setStreamStatus] = useState({}) // { model_id: 'running'|'done'|'error' }
    const [error, setError] = useState(null)
    const [activeTab, setActiveTab] = useState('analyze') // 'analyze' | 'compare'

    // Load model list on mount
    useEffect(() => {
        fetchModels()
            .then(setModels)
            .catch(() => setError('Could not connect to TokenScope API. Is the backend running on port 8000?'))
    }, [])

    const handleAnalyze = async (input) => {
        setError(null)
        setLoading(true)
        setActiveTab('analyze')
        try {
            const result = await analyzeText(selectedId, input)
            setAnalysisResult(result)
        } catch (e) {
            setError(e?.response?.data?.detail || e.message || 'Inference failed.')
        } finally {
            setLoading(false)
        }
    }

    const handleCompare = async (input) => {
        setError(null)
        setLoading(true)
        setActiveTab('compare')
        setCompareResult({ results: [], fastest_model: null, most_efficient_model: null })
        setStreamStatus({})

        try {
            await streamCompare(input, 100, (event) => {
                if (event.type === 'progress') {
                    // Mark this model as currently running
                    setStreamStatus(s => ({ ...s, [event.model_id]: 'running' }))
                } else if (event.type === 'result') {
                    // Append the finished result and mark done
                    const modelId = event.model_id || event.model_id
                    setStreamStatus(s => ({ ...s, [event.model_id || modelId]: event.error ? 'error' : 'done' }))
                    setCompareResult(prev => ({
                        ...prev,
                        results: [...(prev?.results || []), event],
                    }))
                } else if (event.type === 'summary') {
                    // Attach winner annotations
                    setCompareResult(prev => ({
                        ...prev,
                        fastest_model: event.fastest_model,
                        most_efficient_model: event.most_efficient_model,
                    }))
                }
            })
        } catch (e) {
            setError(e.message || 'Streaming comparison failed.')
        } finally {
            setLoading(false)
            setStreamStatus({})
        }
    }

    return (
        <div className="min-h-screen bg-bg flex flex-col">
            <Header />

            <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 flex flex-col gap-6">

                {/* Top row: model selector + input */}
                <div className="grid lg:grid-cols-2 gap-6">
                    {models.length > 0 ? (
                        <ModelSelector
                            models={models}
                            selectedId={selectedId}
                            onChange={setSelectedId}
                            loading={loading}
                        />
                    ) : (
                        <div className="glass-card flex items-center justify-center h-40">
                            <div className="flex flex-col items-center gap-2 text-txmuted">
                                <div className="w-6 h-6 border-2 border-txmuted/30 border-t-accent rounded-full animate-spin" />
                                <p className="text-xs">Connecting to API…</p>
                            </div>
                        </div>
                    )}
                    <InputPanel
                        onAnalyze={handleAnalyze}
                        onCompare={handleCompare}
                        loading={loading}
                    />
                </div>

                {/* Error */}
                <Alert message={error} onClose={() => setError(null)} />

                {/* Loading overlay hint */}
                {loading && (
                    <div className="glass-card flex items-start gap-4 border-accent/20 animate-fade-in">
                        <div className="relative w-10 h-10 flex-shrink-0 mt-0.5">
                            <div className="absolute inset-0 rounded-full border-2 border-accent/20 animate-ping" />
                            <div className="absolute inset-1 rounded-full border-2 border-accent/60 border-t-transparent animate-spin" />
                        </div>
                        <div className="flex-1">
                            <p className="text-sm font-semibold text-accent mb-1">Running inference…</p>
                            {activeTab === 'compare' && Object.keys(streamStatus).length > 0 ? (
                                <div className="flex flex-col gap-1">
                                    {Object.entries(streamStatus).map(([mid, status]) => (
                                        <div key={mid} className="flex items-center gap-2 text-xs">
                                            {status === 'running' && <span className="inline-block w-3 h-3 border border-accent border-t-transparent rounded-full animate-spin" />}
                                            {status === 'done' && <span className="text-success">✓</span>}
                                            {status === 'error' && <span className="text-danger">✗</span>}
                                            <span className={`font-mono ${status === 'running' ? 'text-accent' :
                                                    status === 'done' ? 'text-success' : 'text-danger'
                                                }`}>{mid.replace('facebook/', '')}</span>
                                            <span className="text-txmuted">{status === 'running' ? 'generating…' : status}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-xs text-txmuted">
                                    {activeTab === 'compare'
                                        ? 'Starting comparison — results stream in as each model finishes.'
                                        : 'Generating on CPU — typically 20–90 seconds.'}
                                </p>
                            )}
                        </div>
                    </div>
                )}

                {/* Tab switcher */}
                {(analysisResult || compareResult) && !loading && (
                    <div className="flex gap-1 bg-card border border-border rounded-xl p-1 w-fit">
                        {[['analyze', '⚡ Single Model'], ['compare', '🔁 Comparison']].map(([id, label]) => (
                            <button
                                key={id}
                                onClick={() => setActiveTab(id)}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all
                  ${activeTab === id
                                        ? 'bg-accent text-bg shadow'
                                        : 'text-txmuted hover:text-txprimary'}`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                )}

                {/* Results */}
                {!loading && activeTab === 'analyze' && analysisResult && (
                    <MetricsPanel result={analysisResult} />
                )}
                {/* Comparison table shows incrementally DURING streaming */}
                {activeTab === 'compare' && compareResult && compareResult.results.length > 0 && (
                    <ComparisonTable data={compareResult} />
                )}

                {/* Explanation */}
                <ExplanationPanel />

            </main>

            <footer className="border-t border-border px-6 py-4 text-center">
                <p className="text-xs text-txmuted">
                    TokenScope v2 · DistilGPT-2 · GPT-2 · OPT-125M · Built with FastAPI + React + Tailwind
                </p>
            </footer>
        </div>
    )
}

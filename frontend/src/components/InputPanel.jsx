import { useState } from 'react'

const SYSTEM_PROMPT = `You are a helpful AI assistant. Given the following text, provide a clear and concise summary highlighting the key points.`

export default function InputPanel({ onAnalyze, onCompare, loading }) {
    const [input, setInput] = useState('')

    const canSubmit = input.trim().length > 0 && !loading

    return (
        <div className="glass-card flex flex-col gap-4">
            <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-purple animate-pulse-slow" />
                <h2 className="text-sm font-semibold text-txmuted uppercase tracking-widest">
                    Input Panel
                </h2>
            </div>

            {/* Fixed system prompt (read-only indicator) */}
            <div className="rounded-xl border border-border bg-bg p-3 flex flex-col gap-1">
                <div className="flex items-center gap-2 mb-1">
                    <span className="badge-yellow text-[10px]">FIXED SYSTEM PROMPT</span>
                    <span className="text-[10px] text-txmuted">injected before every request</span>
                </div>
                <p className="font-mono text-xs text-txmuted leading-relaxed">{SYSTEM_PROMPT}</p>
            </div>

            {/* User input */}
            <div className="flex flex-col gap-2">
                <label className="text-xs text-txmuted font-medium">Your text to analyze</label>
                <textarea
                    className="input-base resize-none"
                    rows={5}
                    placeholder="e.g.  The Eiffel Tower is located in Paris, France..."
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    disabled={loading}
                />
                <div className="text-xs text-txmuted text-right">
                    {input.length} chars · ~{Math.ceil(input.split(/\s+/).filter(Boolean).length * 1.3)} est. tokens
                </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-3 pt-1">
                <button
                    className="btn-primary flex-1 flex items-center justify-center gap-2"
                    onClick={() => onAnalyze(input)}
                    disabled={!canSubmit}
                >
                    {loading ? (
                        <>
                            <span className="inline-block w-4 h-4 border-2 border-bg/40 border-t-bg rounded-full animate-spin" />
                            Analyzing…
                        </>
                    ) : (
                        <>⚡ Analyze</>
                    )}
                </button>
                <button
                    className="btn-secondary flex-1"
                    onClick={() => onCompare(input)}
                    disabled={!canSubmit}
                >
                    🔁 Compare All
                </button>
            </div>
        </div>
    )
}

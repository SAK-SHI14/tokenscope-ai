import { useEffect, useRef, useState } from 'react'

// Animates a number from 0 to `value` over `duration` ms
function useCountUp(value, duration = 800) {
    const [display, setDisplay] = useState(0)
    const rafRef = useRef()
    const startRef = useRef()
    const fromRef = useRef(0)

    useEffect(() => {
        if (value === null || value === undefined) return
        const from = fromRef.current
        const to = Number(value)

        cancelAnimationFrame(rafRef.current)
        startRef.current = null

        rafRef.current = requestAnimationFrame(function tick(ts) {
            if (!startRef.current) startRef.current = ts
            const progress = Math.min((ts - startRef.current) / duration, 1)
            const eased = 1 - Math.pow(1 - progress, 3) // cubic ease-out
            setDisplay(Math.round(from + (to - from) * eased))
            if (progress < 1) rafRef.current = requestAnimationFrame(tick)
            else fromRef.current = to
        })
        return () => cancelAnimationFrame(rafRef.current)
    }, [value, duration])

    return display
}

const METRIC_CONFIG = {
    prompt_tokens: { label: 'Prompt Tokens', color: 'text-accent', desc: 'System prompt + input' },
    input_tokens: { label: 'Input Tokens', color: 'text-purple', desc: 'User text only' },
    output_tokens: { label: 'Output Tokens', color: 'text-success', desc: "Model's reply" },
    total_tokens: { label: 'Total Tokens', color: 'text-warning', desc: 'Prompt + output (billable)' },
    generation_time_sec: { label: 'Gen Time (s)', color: 'text-danger', desc: 'Inference wall time', format: v => v.toFixed(3) },
    tokens_per_second: { label: 'Tokens / sec', color: 'text-success', desc: 'Throughput metric', format: v => v.toFixed(1) },
}

function SingleMetric({ metricKey, value }) {
    const cfg = METRIC_CONFIG[metricKey]
    const isFloat = metricKey === 'generation_time_sec' || metricKey === 'tokens_per_second'
    const displayed = useCountUp(isFloat ? Math.round(value * 10) : value)
    const formatted = cfg.format ? cfg.format(value) : displayed

    return (
        <div className="metric-card animate-slide-up group">
            <p className="text-xs text-txmuted font-medium uppercase tracking-wider">{cfg.label}</p>
            <p className={`text-3xl font-bold font-mono ${cfg.color} transition-all duration-300 group-hover:scale-105`}>
                {formatted}
            </p>
            <p className="text-xs text-txmuted mt-1">{cfg.desc}</p>
        </div>
    )
}

export default function MetricsPanel({ result }) {
    if (!result) return null

    const keys = ['prompt_tokens', 'input_tokens', 'output_tokens', 'total_tokens', 'generation_time_sec', 'tokens_per_second']

    return (
        <div className="flex flex-col gap-4 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-success" />
                    <h2 className="text-sm font-semibold text-txmuted uppercase tracking-widest">
                        Token Metrics — <span className="text-accent">{result.model_name}</span>
                    </h2>
                </div>
                <span className="text-xs text-txmuted font-mono">
                    {result.generation_time_sec.toFixed(3)}s
                </span>
            </div>

            {/* 6-metric grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {keys.map(k => (
                    <SingleMetric key={k} metricKey={k} value={result[k]} />
                ))}
            </div>

            {/* Response text */}
            <div className="glass-card flex flex-col gap-2">
                <p className="text-xs text-txmuted font-semibold uppercase tracking-wider">Model Response</p>
                <p className="text-sm text-txprimary font-mono leading-relaxed whitespace-pre-wrap">
                    {result.response_text || <span className="text-txmuted italic">(empty response)</span>}
                </p>
            </div>
        </div>
    )
}

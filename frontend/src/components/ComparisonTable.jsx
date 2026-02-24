export default function ComparisonTable({ data }) {
    if (!data || !data.results || data.results.length === 0) return null

    const { results, fastest_model, most_efficient_model } = data
    const valid = results.filter(r => !r.error)

    const maxTPS = Math.max(...valid.map(r => r.tokens_per_second))
    const minTime = Math.min(...valid.map(r => r.generation_time_sec))
    const minTotal = Math.min(...valid.map(r => r.total_tokens))

    return (
        <div className="glass-card flex flex-col gap-4 animate-fade-in">
            <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-purple animate-pulse-slow" />
                    <h2 className="text-sm font-semibold text-txmuted uppercase tracking-widest">
                        Model Comparison
                    </h2>
                </div>
                <div className="flex gap-2 flex-wrap">
                    {fastest_model && (
                        <span className="badge-green text-xs">
                            ⚡ Fastest: {fastest_model.replace('facebook/', '')}
                        </span>
                    )}
                    {most_efficient_model && (
                        <span className="badge-blue text-xs">
                            💰 Efficient: {most_efficient_model.replace('facebook/', '')}
                        </span>
                    )}
                </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-border bg-bg/60">
                            {['Model', 'Prompt', 'Input', 'Output', 'Total', 'Time (s)', 'Tok/s'].map(h => (
                                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-txmuted uppercase tracking-wider">
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {results.map((r, i) => {
                            if (r.error) return (
                                <tr key={i} className="border-b border-border/50">
                                    <td className="px-4 py-3 font-mono text-xs text-txmuted">{r.model_id}</td>
                                    <td colSpan={6} className="px-4 py-3 text-danger text-xs italic">{r.error}</td>
                                </tr>
                            )

                            const isFastest = r.model_id === fastest_model
                            const isEfficient = r.model_id === most_efficient_model
                            const isBest = isFastest || isEfficient

                            return (
                                <tr
                                    key={r.model_id}
                                    className={`border-b border-border/50 transition-colors hover:bg-card/80
                    ${isBest ? 'bg-accent/5' : ''}`}
                                >
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <span className="font-semibold text-txprimary">{r.model_name}</span>
                                            <div className="flex gap-1">
                                                {isFastest && <span className="badge-green" title="Fastest">⚡</span>}
                                                {isEfficient && <span className="badge-blue" title="Most token efficient">💰</span>}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 font-mono text-txmuted">{r.prompt_tokens}</td>
                                    <td className="px-4 py-3 font-mono text-txmuted">{r.input_tokens}</td>
                                    <td className="px-4 py-3 font-mono text-txmuted">{r.output_tokens}</td>
                                    <td className={`px-4 py-3 font-mono font-semibold ${r.total_tokens === minTotal ? 'text-success' : 'text-txprimary'}`}>
                                        {r.total_tokens}
                                    </td>
                                    <td className={`px-4 py-3 font-mono ${r.generation_time_sec === minTime ? 'text-success font-semibold' : 'text-txprimary'}`}>
                                        {r.generation_time_sec.toFixed(3)}
                                    </td>
                                    <td className={`px-4 py-3 font-mono ${r.tokens_per_second === maxTPS ? 'text-accent font-bold' : 'text-txprimary'}`}>
                                        {r.tokens_per_second.toFixed(1)}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>

            {/* Legend */}
            <div className="flex gap-4 text-xs text-txmuted pt-1 flex-wrap">
                <span><span className="text-success font-semibold">Green</span> = best value in column</span>
                <span><span className="text-accent font-semibold">Blue</span> = highest tokens/sec</span>
                <span>⚡ Fastest inference · 💰 Most token-efficient</span>
            </div>
        </div>
    )
}

const CHARACTERISTIC_COLORS = {
    'Lightweight': 'badge-green',
    'Balanced': 'badge-blue',
    'Decoder-Only Alt': 'badge-purple',
}

export default function ModelSelector({ models, selectedId, onChange, loading }) {
    const selected = models.find(m => m.model_id === selectedId)

    return (
        <div className="glass-card flex flex-col gap-4">
            <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-accent animate-pulse-slow" />
                <h2 className="text-sm font-semibold text-txmuted uppercase tracking-widest">
                    Model Selection
                </h2>
            </div>

            <select
                className="select-base"
                value={selectedId}
                onChange={e => onChange(e.target.value)}
                disabled={loading}
            >
                {models.map(m => (
                    <option key={m.model_id} value={m.model_id}>
                        {m.display_name}  ({m.params_millions}M params)
                    </option>
                ))}
            </select>

            {selected && (
                <div className="animate-fade-in flex flex-col gap-3 pt-1">
                    {/* Metadata row */}
                    <div className="flex flex-wrap gap-2">
                        <span className={CHARACTERISTIC_COLORS[selected.characteristic] || 'badge-blue'}>
                            {selected.characteristic}
                        </span>
                        <span className="badge-purple">{selected.params_millions}M params</span>
                        <span className="badge bg-border/60 text-txmuted border border-border">
                            {selected.device.toUpperCase()}
                        </span>
                    </div>

                    {/* Tokenizer */}
                    <div className="flex items-center gap-2 text-xs text-txmuted">
                        <span className="font-mono bg-bg px-2 py-0.5 rounded border border-border text-accent">
                            {selected.tokenizer_name}
                        </span>
                        <span>tokenizer</span>
                    </div>

                    {/* Description */}
                    <p className="text-xs text-txmuted leading-relaxed">
                        {selected.description}
                    </p>
                </div>
            )}
        </div>
    )
}

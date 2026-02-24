import axios from 'axios'

// Standard axios client
const client = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
    timeout: 120000,
    headers: { 'Content-Type': 'application/json' },
})

export const fetchModels = () =>
    client.get('/models').then(r => r.data.models)

export const analyzeText = (model_id, user_input, max_tokens = 150) =>
    client.post('/analyze', { model_id, user_input, max_tokens }).then(r => r.data)

/**
 * SSE-based comparison — calls onEvent(parsed) for every SSE message.
 * Events have shape:
 *   { type: 'progress', model_id, status }   — model started
 *   { type: 'result', ...inferenceResult }   — one model finished
 *   { type: 'summary', fastest_model, most_efficient_model } — all done
 *
 * No axios timeout applies because we use raw fetch + ReadableStream.
 */
export async function streamCompare(user_input, max_tokens = 100, onEvent) {
    const apiBase = import.meta.env.VITE_API_BASE_URL || '/api'
    const response = await fetch(`${apiBase}/compare/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_input, max_tokens }),
    })

    if (!response.ok) {
        const err = await response.json().catch(() => ({ detail: response.statusText }))
        throw new Error(err.detail || 'Compare stream failed')
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() // keep incomplete last line

        for (const line of lines) {
            const trimmed = line.trim()
            if (!trimmed.startsWith('data:')) continue
            const payload = trimmed.slice(5).trim()
            if (payload === '[DONE]') return
            try { onEvent(JSON.parse(payload)) } catch { /* skip malformed */ }
        }
    }
}

export default client

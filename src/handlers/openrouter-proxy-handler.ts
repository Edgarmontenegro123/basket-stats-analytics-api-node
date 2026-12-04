import {Request, Response as ExpressResponse} from 'express'

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || ''
const API_URL = 'https://openrouter.ai/api/v1/chat/completions'

const MODELS = (process.env.OPENROUTER_MODELS || 'openrouter/free,google/gemma-4-31b-it:free')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean)

const TIMEOUT_MS = 10000

const fetchWithTimeout = async(url: string, options: RequestInit, timeoutMs: number): Promise<Response> => {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

    try {
        const response = await fetch(url, {
            ...options,
            signal: controller.signal
        })
        clearTimeout(timeoutId)
        return response
    } catch (error) {
        clearTimeout(timeoutId)
        throw error
    }
}

const executeModelCall = async(model: string, messages: any[], tools: any[], tool_choice: string, req: Request): Promise<Response> => {
    const payload: Record<string, any> = {
        model,
        messages
    }

    if (Array.isArray(tools) && tools.length > 0) {
        payload.tools = tools
        payload.tool_choice = tool_choice || 'auto'
    }

    return fetchWithTimeout(API_URL, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': req.headers['referer'] || 'https://basket-stats.local',
            'X-Title': 'Basket Stats AI'
        },
        body: JSON.stringify(payload)
    }, TIMEOUT_MS)
}

export const handleOpenRouterProxy = async(req: Request, res: ExpressResponse): Promise<void> => {
    if (!OPENROUTER_API_KEY) {
        res.status(500).json({error: 'OpenRouter API Key is not configured on the server'})
        return
    }

    const {messages, tools, tool_choice} = req.body

    if (!messages) {
        res.status(400).json({error: 'Messages are required'})
        return
    }

    let lastStatus = 500
    let lastError = 'No AI models configured'

    for (const model of MODELS) {
        try {
            const response = await executeModelCall(model, messages, tools, tool_choice, req)

            if (response.ok) {
                const data = await response.json()
                console.log(`[Observability] Request resolved by model (${model}).`)
                res.status(200).json(data)
                return
            }

            const errorData = await response.text()
            lastStatus = response.status
            lastError = `Status ${response.status}: ${errorData}`
            console.warn(`[Observability] Model (${model}) failed: ${lastError}`)
        } catch (error: any) {
            lastStatus = 504
            lastError = error.message
            console.warn(`[Observability] Model (${model}) network or timeout error: ${lastError}`)
        }
    }

    console.error(`[Observability] All configured models failed. Last error: ${lastError}`)
    res.status(lastStatus).json({error: 'All AI models failed to respond'})
}
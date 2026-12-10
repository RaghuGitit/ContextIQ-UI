import type { Message } from '../types/chat'
import { createApiClient, GatewayError } from './apiClient'
import { tokenProvider } from './storage'

const client = createApiClient(tokenProvider)

export function buildChatRequest(model: string, prompt: string, history: Message[]) {
  return {
    model,
    messages: [
      ...(prompt.trim() ? [{ role: 'system', content: prompt }] : []),
      ...history.map(({ role, content }) => ({ role, content })),
    ],
    stream: false,
  }
}

export function extractReply(response: unknown): string {
  const choices = (response as { choices?: unknown } | null)?.choices
  const content: unknown = Array.isArray(choices) ? choices[0]?.message?.content : undefined
  if (typeof content !== 'string' || !content.trim()) {
    throw new GatewayError(
      'The gateway returned an empty or malformed assistant response. Try again.',
    )
  }
  return content
}

export async function requestReply(
  baseUrl: string,
  model: string,
  prompt: string,
  history: Message[],
  signal: AbortSignal,
) {
  return extractReply(
    await client.post(
      baseUrl,
      '/v1/chat/completions',
      buildChatRequest(model, prompt, history),
      signal,
    ),
  )
}

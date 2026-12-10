import type { Preferences } from '../types/chat'

// Replace this source with an authorized model-list service when the gateway supports it.
const configuredModels = (import.meta.env.VITE_MODELS || 'smart-router').split(',')
export const models = [
  ...new Set<string>(configuredModels.map((name: string) => name.trim()).filter(Boolean)),
]
if (!models.length) models.push('smart-router')

export function normalizeBaseUrl(input: string): string {
  const url = new URL(input.trim())
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error('Enter an HTTP or HTTPS base URL without credentials, a query, or a fragment.')
  }
  return url.href.replace(/\/+$/, '')
}

export const defaults: Preferences = {
  baseUrl: import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:4100',
  defaultModel: models.includes(import.meta.env.VITE_DEFAULT_MODEL)
    ? import.meta.env.VITE_DEFAULT_MODEL
    : models[0],
  systemPrompt: 'You are a helpful assistant.',
  persist: false,
}

import { defaults, models, normalizeBaseUrl } from '../config/appConfig'
import type { Conversation, Message, Preferences } from '../types/chat'

const preferencesKey = 'contextiq.preferences.v1'
const historyKey = 'contextiq.conversations.v1'
const tokenKey = 'contextiq.token'

function read(kind: 'localStorage' | 'sessionStorage', key: string): string | null {
  try {
    return window[kind].getItem(key)
  } catch {
    return null
  }
}

function parse(value: string | null): unknown {
  try {
    return JSON.parse(value || 'null')
  } catch {
    return null
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export const tokenProvider = {
  getToken: () => read('sessionStorage', tokenKey) || '',
  setToken(token: string) {
    if (token.trim()) sessionStorage.setItem(tokenKey, token.trim())
    else sessionStorage.removeItem(tokenKey)
  },
}

export function loadPreferences(): Preferences {
  const value = parse(read('localStorage', preferencesKey))
  if (!isRecord(value)) return { ...defaults }
  let baseUrl = defaults.baseUrl
  try {
    if (typeof value.baseUrl === 'string') baseUrl = normalizeBaseUrl(value.baseUrl)
  } catch {
    /* Use the development endpoint. */
  }
  return {
    baseUrl,
    systemPrompt:
      typeof value.systemPrompt === 'string' ? value.systemPrompt : defaults.systemPrompt,
    defaultModel:
      typeof value.defaultModel === 'string' && models.includes(value.defaultModel)
        ? value.defaultModel
        : defaults.defaultModel,
    persist: value.persist === true,
  }
}

export function savePreferences(preferences: Preferences) {
  localStorage.setItem(preferencesKey, JSON.stringify(preferences))
}

function isMessage(value: unknown): value is Message {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.content === 'string' &&
    (value.role === 'user' || value.role === 'assistant') &&
    typeof value.createdAt === 'string' &&
    Number.isFinite(Date.parse(value.createdAt)) &&
    (value.model === undefined || typeof value.model === 'string')
  )
}

export function loadHistory(persist: boolean): Conversation[] {
  const value = parse(read(persist ? 'localStorage' : 'sessionStorage', historyKey))
  if (!Array.isArray(value)) return []
  return value.filter(
    (item): item is Conversation =>
      isRecord(item) &&
      typeof item.id === 'string' &&
      typeof item.title === 'string' &&
      Array.isArray(item.messages) &&
      item.messages.every(isMessage),
  )
}

export function saveHistory(conversations: Conversation[], persist: boolean) {
  const target = persist ? localStorage : sessionStorage
  const previous = persist ? sessionStorage : localStorage
  previous.removeItem(historyKey)
  if (conversations.length) target.setItem(historyKey, JSON.stringify(conversations))
  else target.removeItem(historyKey)
}

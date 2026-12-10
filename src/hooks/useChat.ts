import { useEffect, useRef, useState } from 'react'
import { GatewayError } from '../services/apiClient'
import { requestReply } from '../services/chatService'
import { loadHistory, saveHistory } from '../services/storage'
import type { Connection, Conversation, Message, Preferences } from '../types/chat'

function message(role: Message['role'], content: string, model?: string): Message {
  return { id: crypto.randomUUID(), role, content, model, createdAt: new Date().toISOString() }
}

export function useChat(preferences: Preferences) {
  const [conversations, setConversations] = useState(() => loadHistory(preferences.persist))
  const [selected, setSelected] = useState<string | null>(null)
  const [model, setModel] = useState(preferences.defaultModel)
  const [pending, setPending] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [storageError, setStorageError] = useState('')
  const [connection, setConnection] = useState<Connection>('untested')
  const request = useRef<{ id: string; controller: AbortController } | null>(null)
  const active = conversations.find((c) => c.id === selected)

  useEffect(() => {
    try {
      saveHistory(conversations, preferences.persist)
      setStorageError('')
    } catch {
      setStorageError(
        'Browser storage is unavailable or full. Recent changes are only in this tab until you reload.',
      )
    }
  }, [conversations, preferences.persist])
  useEffect(() => () => request.current?.controller.abort(), [])

  function cancelRequest() {
    request.current?.controller.abort()
    request.current = null
    setPending(null)
    setConnection('untested')
  }

  function newChat() {
    setSelected(null)
    setModel(preferences.defaultModel)
  }

  function remove(id: string) {
    if (request.current?.id === id) cancelRequest()
    setConversations((list) => list.filter((c) => c.id !== id))
    setErrors((previous) => {
      const next = { ...previous }
      delete next[id]
      return next
    })
    if (selected === id) newChat()
  }

  function clear() {
    cancelRequest()
    setConversations([])
    setErrors({})
    newChat()
  }

  async function send(text: string, retry = false) {
    if (request.current || (!retry && !text.trim())) return
    if (retry && (!active || active.messages.at(-1)?.role !== 'user')) return
    const content = text.trim()
    const compactTitle = content.replace(/\s+/g, ' ')
    const conversation: Conversation = active || {
      id: crypto.randomUUID(),
      title: compactTitle.length > 55 ? compactTitle.slice(0, 54) + '…' : compactTitle,
      messages: [],
    }
    const history = retry
      ? conversation.messages
      : [...conversation.messages, message('user', content)]
    const id = conversation.id
    const controller = new AbortController()
    request.current = { id, controller }
    setSelected(id)
    setPending(id)
    setConnection('checking')
    setErrors((previous) => ({ ...previous, [id]: '' }))
    setConversations((list) => [
      { ...conversation, messages: history },
      ...list.filter((c) => c.id !== id),
    ])
    try {
      const reply = await requestReply(
        preferences.baseUrl,
        model,
        preferences.systemPrompt,
        history,
        controller.signal,
      )
      if (controller.signal.aborted) return
      const answer = message('assistant', reply, model)
      setConversations((list) =>
        list.map((c) => (c.id === id ? { ...c, messages: [...c.messages, answer] } : c)),
      )
      setConnection('connected')
    } catch (error) {
      if (controller.signal.aborted) return
      const failure =
        error instanceof GatewayError ? error : new GatewayError('The request failed. Try again.')
      setErrors((previous) => ({ ...previous, [id]: failure.message }))
      setConnection(failure.connection)
    } finally {
      if (request.current?.controller === controller) {
        request.current = null
        setPending(null)
      }
    }
  }

  const unanswered = active && pending !== active.id && active.messages.at(-1)?.role === 'user'
  const error =
    errors[selected || ''] ||
    (unanswered ? 'This message has no reply yet. Retry to send it again.' : undefined)
  return {
    conversations,
    selected,
    select: setSelected,
    active,
    model,
    setModel,
    pending,
    error,
    storageError,
    connection,
    cancelRequest,
    newChat,
    remove,
    clear,
    send,
  }
}

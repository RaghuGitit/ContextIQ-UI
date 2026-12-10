export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  model?: string
}

export interface Conversation {
  id: string
  title: string
  messages: Message[]
}

export interface Preferences {
  baseUrl: string
  defaultModel: string
  systemPrompt: string
  persist: boolean
}

export type Connection = 'untested' | 'checking' | 'connected' | 'offline' | 'denied' | 'error'

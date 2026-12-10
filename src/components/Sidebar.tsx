import { MessageSquare, Plus, Settings2, SquareTerminal, Trash2, X } from 'lucide-react'
import type { Conversation } from '../types/chat'
import { BrandMark } from './Brand'

interface Props {
  conversations: Conversation[]
  activeId: string | null
  baseUrl: string
  onClose(): void
  onNew(): void
  onSelect(id: string): void
  onDelete(id: string): void
  onSettings(): void
}

export function Sidebar(p: Props) {
  let gateway = p.baseUrl
  try {
    gateway = new URL(p.baseUrl).host
  } catch {
    gateway = 'Check settings'
  }
  return (
    <aside className="sidebar" aria-label="Chat sidebar">
      <div className="brand">
        <BrandMark />
        <span>
          Context<span className="brand-suffix">IQ</span>
        </span>
        <button className="icon-button mobile-close" onClick={p.onClose} aria-label="Close sidebar">
          <X size={18} />
        </button>
      </div>
      <button className="new-chat" onClick={p.onNew}>
        <Plus size={18} />
        New chat<kbd>{navigator.platform.toLowerCase().includes('mac') ? '⌘' : 'Ctrl'} K</kbd>
      </button>
      <nav aria-label="Recent conversations" className="recent">
        <h2>Recent conversations</h2>
        {!p.conversations.length && (
          <div className="no-chats">
            <MessageSquare size={15} />
            No conversations yet
          </div>
        )}
        {p.conversations.map((c) => (
          <div key={c.id} className={`recent-row ${c.id === p.activeId ? 'current' : ''}`}>
            <button
              className="recent-link"
              aria-current={c.id === p.activeId ? 'page' : undefined}
              onClick={() => p.onSelect(c.id)}
              title={c.title}
            >
              <MessageSquare size={15} />
              <span>{c.title}</span>
            </button>
            <button
              className="delete-chat icon-button"
              aria-label={`Delete ${c.title}`}
              onClick={() => p.onDelete(c.id)}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </nav>
      <button className="sidebar-settings" onClick={p.onSettings}>
        <Settings2 size={17} />
        Settings
      </button>
      <div className="gateway-info">
        <span className="gateway-icon">
          <SquareTerminal size={19} />
        </span>
        <div>
          <strong>Context Cache Gateway</strong>
          <small title={p.baseUrl}>{gateway}</small>
        </div>
      </div>
    </aside>
  )
}

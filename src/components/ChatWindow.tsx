import { lazy, Suspense, useLayoutEffect, useRef } from 'react'
import { CircleAlert, RotateCcw } from 'lucide-react'
import type { Conversation } from '../types/chat'
import { BrandMark } from './Brand'
import { Welcome } from './Welcome'

const MessageBubble = lazy(() => import('./MessageBubble'))

interface Props {
  conversation?: Conversation
  loading: boolean
  busy: boolean
  error?: string
  onPrompt(text: string): void
  onRetry(): void
  onSettings(): void
}

export function ChatWindow(p: Props) {
  const scroll = useRef<HTMLDivElement>(null)
  const thread = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const toLatest = () => {
      if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight
    }
    toLatest()
    // Markdown and highlighted code may finish laying out after the reply arrives.
    if (!thread.current || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(toLatest)
    observer.observe(thread.current)
    return () => observer.disconnect()
  }, [p.conversation, p.error, p.loading])
  return (
    <div ref={scroll} className={`chat-scroll ${p.conversation ? '' : 'welcome-scroll'}`}>
      {p.conversation ? (
        <div className="thread" ref={thread}>
          <Suspense fallback={<span className="quiet">Loading conversation…</span>}>
            {p.conversation.messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
          </Suspense>
          {p.loading && (
            <div className="thinking" role="status">
              <BrandMark small />
              Thinking
              <span className="thinking-dots">
                <i />
                <i />
                <i />
              </span>
            </div>
          )}
          {p.error && (
            <div className="error-card" role="alert">
              <CircleAlert size={17} />
              <div>
                <strong>Message failed</strong>
                <p>{p.error}</p>
                <div className="error-actions">
                  <button disabled={p.busy} onClick={p.onRetry}>
                    <RotateCcw size={13} />
                    Retry
                  </button>
                  <button onClick={p.onSettings}>Settings</button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <Welcome onPrompt={p.onPrompt} />
      )}
    </div>
  )
}

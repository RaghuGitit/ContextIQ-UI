import { useLayoutEffect } from 'react'
import type { RefObject } from 'react'
import { ArrowUp, Box, CornerDownLeft, LoaderCircle, LockKeyhole } from 'lucide-react'

interface Props {
  input: RefObject<HTMLTextAreaElement | null>
  value: string
  model: string
  pending: boolean
  persist: boolean
  onChange(text: string): void
  onSend(): void
}

export function MessageInput(p: Props) {
  useLayoutEffect(() => {
    const input = p.input.current
    if (input) {
      input.style.height = 'auto'
      input.style.height = Math.min(Math.max(input.scrollHeight, 42), 150) + 'px'
    }
  }, [p.value, p.input])
  return (
    <div className="composer-wrap">
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault()
          if (p.value.trim() && !p.pending) p.onSend()
        }}
      >
        <textarea
          ref={p.input}
          aria-label="Message"
          placeholder="Message ContextIQ…"
          rows={1}
          value={p.value}
          onChange={(e) => p.onChange(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key !== 'Enter' ||
              e.shiftKey ||
              e.nativeEvent.isComposing ||
              e.nativeEvent.keyCode === 229
            )
              return
            e.preventDefault()
            if (p.value.trim() && !p.pending) p.onSend()
          }}
        />
        <div className="composer-actions">
          <span className="composer-model">
            <Box size={13} />
            {p.model}
          </span>
          <button
            className="send"
            title="Send message"
            aria-label="Send message"
            disabled={!p.value.trim() || p.pending}
          >
            {p.pending ? <LoaderCircle size={18} className="spin" /> : <ArrowUp size={19} />}
          </button>
        </div>
      </form>
      <div className="composer-foot">
        <span>
          <LockKeyhole size={12} />
          {p.persist ? 'Saved on this device' : 'Session-only history'}
        </span>
        <span className="keyboard-hint">
          <CornerDownLeft size={11} /> to send <i>·</i> Shift + Enter for a new line
        </span>
      </div>
    </div>
  )
}

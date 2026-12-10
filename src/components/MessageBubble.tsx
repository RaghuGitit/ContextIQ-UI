import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import type { Message } from '../types/chat'
import { BrandMark } from './Brand'

export default function MessageBubble({ message }: { message: Message }) {
  const [copied, setCopied] = useState<'idle' | 'done' | 'failed'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const assistant = message.role === 'assistant'
  async function copy() {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied('done')
    } catch {
      setCopied('failed')
    }
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied('idle'), 2200)
  }
  return (
    <article className={`message ${assistant ? 'assistant' : 'user'}`}>
      <div className="message-meta">
        {assistant && <BrandMark small />}
        <strong>{assistant ? 'ContextIQ' : 'You'}</strong>
        <time dateTime={message.createdAt}>
          {new Date(message.createdAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </time>
      </div>
      {assistant ? (
        <>
          <div className="markdown">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeHighlight]}
              components={{
                img: ({ alt }) => <span>{alt || 'Image'}</span>,
                a: ({ children, href }) => (
                  <a href={href} target="_blank" rel="noreferrer">
                    {children}
                  </a>
                ),
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
          <button className="copy-response" onClick={copy} aria-label="Copy response">
            {copied === 'done' ? <Check size={13} /> : <Copy size={13} />}
            <span aria-live="polite">
              {copied === 'done' ? 'Copied' : copied === 'failed' ? 'Copy unavailable' : 'Copy'}
            </span>
          </button>
        </>
      ) : (
        <div className="user-bubble">{message.content}</div>
      )}
    </article>
  )
}

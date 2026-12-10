import { useCallback, useEffect, useRef, useState } from 'react'
import { PanelLeft, Settings } from 'lucide-react'
import { ChatWindow } from './components/ChatWindow'
import { Dialog } from './components/Dialog'
import { MessageInput } from './components/MessageInput'
import { ModelSelector } from './components/ModelSelector'
import { SettingsPanel } from './components/SettingsPanel'
import { Sidebar } from './components/Sidebar'
import { useChat } from './hooks/useChat'
import { loadPreferences, savePreferences, tokenProvider } from './services/storage'
import type { Connection, Preferences } from './types/chat'

const connectionLabels: Record<Connection, string> = {
  untested: 'Not tested',
  checking: 'Connecting',
  connected: 'Connected',
  denied: 'Access denied',
  offline: 'Offline',
  error: 'Gateway error',
}
const narrowQuery = '(max-width: 760px)'

export default function App() {
  const [preferences, setPreferences] = useState(loadPreferences)
  const chat = useChat(preferences)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [narrow, setNarrow] = useState(() => matchMedia(narrowQuery).matches)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [drawer, setDrawer] = useState(false)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const input = useRef<HTMLTextAreaElement>(null)
  const draftKey = chat.selected || 'new'
  const draft = drafts[draftKey] || ''
  const setDraft = (value: string) => setDrafts((prev) => ({ ...prev, [draftKey]: value }))
  const focusInput = useCallback(() => {
    requestAnimationFrame(() => input.current?.focus())
  }, [])

  function startChat() {
    chat.newChat()
    setDrafts((prev) => ({ ...prev, new: '' }))
    setDrawer(false)
    focusInput()
  }
  useEffect(() => {
    const media = matchMedia(narrowQuery)
    const change = () => {
      setNarrow(media.matches)
      setDrawer(false)
    }
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !settingsOpen && !deleteId) {
        e.preventDefault()
        startChat()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  })
  function openSettings() {
    setDrawer(false)
    setSettingsOpen(true)
  }
  function save(next: Preferences, token: string) {
    const changedConnection =
      preferences.baseUrl !== next.baseUrl || tokenProvider.getToken() !== token
    tokenProvider.setToken(token)
    savePreferences(next)
    if (changedConnection) chat.cancelRequest()
    if (chat.model === preferences.defaultModel) chat.setModel(next.defaultModel)
    setPreferences(next)
    setSettingsOpen(false)
  }
  const sidebar = (
    <Sidebar
      conversations={chat.conversations}
      activeId={chat.selected}
      baseUrl={preferences.baseUrl}
      onClose={() => setDrawer(false)}
      onNew={startChat}
      onSelect={(id) => {
        chat.select(id)
        setDrawer(false)
      }}
      onDelete={(id) => {
        setDeleteId(id)
        setDrawer(false)
      }}
      onSettings={openSettings}
    />
  )
  return (
    <div className="workspace">
      {!narrow && sidebarOpen && sidebar}
      {narrow && drawer && (
        <Dialog className="drawer" label="Conversation navigation" onClose={() => setDrawer(false)}>
          {sidebar}
        </Dialog>
      )}
      <main className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-button"
              aria-label="Toggle sidebar"
              aria-expanded={narrow ? drawer : sidebarOpen}
              onClick={() => (narrow ? setDrawer(!drawer) : setSidebarOpen(!sidebarOpen))}
            >
              <PanelLeft size={17} />
            </button>
            <span className="head-divider" />
            <span className="product-name">ContextIQ</span>
            <span className="slash">/</span>
            <span className="page-name">{chat.active ? 'Chat' : 'Workspace'}</span>
          </div>
          <div className="toolbar-actions">
            <ModelSelector
              value={chat.model}
              defaultModel={preferences.defaultModel}
              onChange={chat.setModel}
            />
            <span
              className={`connection ${chat.connection}`}
              role="status"
              title={`Gateway: ${connectionLabels[chat.connection]}. Checked when you send a message.`}
            >
              <i />
              <span>{connectionLabels[chat.connection]}</span>
            </span>
            <button className="icon-button" aria-label="Open settings" onClick={openSettings}>
              <Settings size={17} />
            </button>
          </div>
        </header>
        {chat.storageError && (
          <p className="storage-error" role="alert">
            {chat.storageError}
          </p>
        )}
        <ChatWindow
          conversation={chat.active}
          loading={Boolean(chat.pending && chat.pending === chat.selected)}
          busy={!!chat.pending}
          error={chat.error}
          onRetry={() => void chat.send('', true)}
          onSettings={openSettings}
          onPrompt={(text) => {
            setDraft(text)
            focusInput()
          }}
        />
        <MessageInput
          input={input}
          value={draft}
          pending={!!chat.pending}
          persist={preferences.persist}
          model={chat.model}
          onChange={setDraft}
          onSend={() => {
            void chat.send(draft)
            setDraft('')
            focusInput()
          }}
        />
      </main>
      {settingsOpen && (
        <SettingsPanel
          preferences={preferences}
          count={chat.conversations.length}
          onClose={() => setSettingsOpen(false)}
          onSave={save}
          onClear={() => {
            chat.clear()
            setDrafts({})
          }}
        />
      )}
      {deleteId && (
        <Dialog
          label="Delete conversation"
          className="delete-dialog"
          onClose={() => setDeleteId(null)}
        >
          <h2>Delete conversation?</h2>
          <p>
            “{chat.conversations.find((c) => c.id === deleteId)?.title}” will be removed from this
            browser.
          </p>
          <div className="dialog-footer">
            <button className="secondary" onClick={() => setDeleteId(null)}>
              Cancel
            </button>
            <button
              className="danger-button"
              onClick={() => {
                chat.remove(deleteId)
                setDrafts((previous) => {
                  const next = { ...previous }
                  delete next[deleteId]
                  return next
                })
                setDeleteId(null)
              }}
            >
              Delete conversation
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}

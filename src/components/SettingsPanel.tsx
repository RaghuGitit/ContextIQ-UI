import { useState } from 'react'
import { Database, Trash2, X } from 'lucide-react'
import { models, normalizeBaseUrl } from '../config/appConfig'
import { tokenProvider } from '../services/storage'
import type { Preferences } from '../types/chat'
import { Dialog } from './Dialog'

interface Props {
  preferences: Preferences
  count: number
  onClose(): void
  onSave(preferences: Preferences, token: string): void
  onClear(): void
}

export function SettingsPanel(p: Props) {
  const [draft, setDraft] = useState(p.preferences)
  const [token, setToken] = useState(tokenProvider.getToken)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(false)
  function save() {
    let baseUrl: string
    try {
      baseUrl = normalizeBaseUrl(draft.baseUrl)
    } catch {
      setError('Enter an HTTP or HTTPS gateway URL without credentials, a query, or a fragment.')
      return
    }
    try {
      p.onSave({ ...draft, baseUrl }, token.trim())
    } catch {
      setError('Settings could not be saved. Check that browser storage is available.')
    }
  }
  return (
    <Dialog label="Workspace settings" onClose={p.onClose} className="settings-dialog">
      <div className="dialog-header">
        <h2>Workspace settings</h2>
        <button className="icon-button" aria-label="Close settings" onClick={p.onClose}>
          <X size={19} />
        </button>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <div className="settings-body">
          <label>
            Gateway API base URL
            <input
              required
              type="url"
              spellCheck={false}
              value={draft.baseUrl}
              onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
            />
          </label>
          <div className="token-setting">
            <label>
              API token
              <input
                aria-describedby="token-help"
                type="password"
                autoComplete="off"
                spellCheck={false}
                placeholder="Optional bearer token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
            </label>
            <small id="token-help">
              Stored for this browser tab. Leave blank for an open gateway.
            </small>
          </div>
          <label>
            Default model
            <select
              value={draft.defaultModel}
              onChange={(e) => setDraft({ ...draft, defaultModel: e.target.value })}
            >
              {models.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            System prompt
            <textarea
              rows={3}
              value={draft.systemPrompt}
              onChange={(e) => setDraft({ ...draft, systemPrompt: e.target.value })}
            />
          </label>
          <div className="history-settings">
            <label className="switch-row">
              <Database size={17} />
              <span>
                Keep conversations on this device
                <small>Restore chats in future browser sessions.</small>
              </span>
              <input
                type="checkbox"
                checked={draft.persist}
                onChange={(e) => setDraft({ ...draft, persist: e.target.checked })}
              />
              <i className="switch" aria-hidden="true" />
            </label>
            {confirming ? (
              <div className="confirm-clear">
                <span>Delete all {p.count} conversations?</span>
                <button className="text-button" type="button" onClick={() => setConfirming(false)}>
                  Cancel
                </button>
                <button
                  className="danger-text"
                  type="button"
                  onClick={() => {
                    p.onClear()
                    setConfirming(false)
                  }}
                >
                  Delete all
                </button>
              </div>
            ) : (
              <button
                className="clear-history"
                type="button"
                disabled={!p.count}
                onClick={() => setConfirming(true)}
              >
                <Trash2 size={14} />
                Clear local conversations
              </button>
            )}
          </div>
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
        </div>
        <div className="dialog-footer">
          <button type="button" className="secondary" onClick={p.onClose}>
            Cancel
          </button>
          <button className="primary">Save settings</button>
        </div>
      </form>
    </Dialog>
  )
}

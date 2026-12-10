import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { defaults, models } from '../src/config/appConfig'
import { loadHistory, loadPreferences, tokenProvider } from '../src/services/storage'

const completion = (content: string) =>
  Response.json({ choices: [{ message: { role: 'assistant', content } }] })
const editor = () => screen.getByRole('textbox', { name: 'Message' }) as HTMLTextAreaElement
const recents = () => within(screen.getByRole('navigation', { name: 'Recent conversations' }))
function send(content: string) {
  fireEvent.change(editor(), { target: { value: content } })
  fireEvent.keyDown(editor(), { key: 'Enter' })
}
function settings() {
  fireEvent.click(screen.getByRole('button', { name: 'Open settings' }))
}

describe('chat workspace', () => {
  it('prefills a suggestion, sends a selected model, renders Markdown, and preserves follow-up history', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(completion('A **cache** stores data.'))
      .mockResolvedValueOnce(completion('Second response'))
    vi.stubGlobal('fetch', fetcher)
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Explain a concept/ }))
    expect(editor().value).toContain('context caching')
    expect(models.length).toBeGreaterThan(1)
    fireEvent.change(screen.getByLabelText('Chat model'), { target: { value: models.at(-1) } })
    send('First question')
    const bold = await screen.findByText('cache', { selector: 'strong' })
    expect(bold).toBeVisible()
    expect(editor()).toHaveValue('')
    expect(screen.getByText('Connected')).toBeVisible()
    send('Follow-up')
    expect(await screen.findByText('Second response')).toBeVisible()
    expect(JSON.parse(fetcher.mock.calls[1][1].body)).toEqual({
      stream: false,
      model: models.at(-1),
      messages: [
        { role: 'system', content: defaults.systemPrompt },
        { role: 'user', content: 'First question' },
        { role: 'assistant', content: 'A **cache** stores data.' },
        { role: 'user', content: 'Follow-up' },
      ],
    })
  })

  it('retains multiline input on Shift+Enter and submits with the send button', async () => {
    const user = userEvent.setup()
    const fetcher = vi.fn().mockResolvedValue(completion('Received'))
    vi.stubGlobal('fetch', fetcher)
    render(<App />)
    await user.type(editor(), 'line one{Shift>}{Enter}{/Shift}line two')
    expect(editor()).toHaveValue('line one\nline two')
    expect(fetcher).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Send message' }))
    expect(await screen.findByText('Received')).toBeVisible()
  })

  it('creates, switches and deletes separate conversations', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(completion('First reply'))
      .mockResolvedValueOnce(completion('Second reply'))
    vi.stubGlobal('fetch', fetcher)
    render(<App />)
    send('First topic')
    await screen.findByText('First reply')
    fireEvent.click(screen.getByRole('button', { name: /New chat/ }))
    expect(screen.getByRole('heading', { name: /How can I help/ })).toBeVisible()
    send('Second topic')
    await screen.findByText('Second reply')
    expect(JSON.parse(fetcher.mock.calls[1][1].body).messages).toHaveLength(2)
    fireEvent.click(recents().getByRole('button', { name: 'First topic' }))
    expect(screen.getByText('First reply')).toBeVisible()
    expect(screen.queryByText('Second reply')).toBeNull()
    fireEvent.click(recents().getByRole('button', { name: 'Delete First topic' }))
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete conversation' }),
    )
    expect(recents().queryByRole('button', { name: 'First topic' })).toBeNull()
    expect(recents().getByRole('button', { name: 'Second topic' })).toBeVisible()
  })

  it('routes a pending reply to its original conversation and prevents concurrent sends', async () => {
    let respond!: (value: Response) => void
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            respond = resolve
          }),
      ),
    )
    render(<App />)
    send('Pending topic')
    await waitFor(() => expect(respond).toBeTypeOf('function'))
    expect(screen.getByText('Thinking')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: /New chat/ }))
    fireEvent.change(editor(), { target: { value: 'Another topic' } })
    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled()
    await act(async () => respond(completion('Original response')))
    expect(screen.queryByText('Original response')).toBeNull()
    fireEvent.click(recents().getByRole('button', { name: 'Pending topic' }))
    expect(await screen.findByText('Original response')).toBeVisible()
  })

  it('shows missing-token guidance, saves the token only in sessionStorage and retries without duplicating the user turn', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response('private detail', { status: 401 }))
      .mockResolvedValueOnce(completion('Retry succeeded'))
    vi.stubGlobal('fetch', fetcher)
    render(<App />)
    send('Try gateway')
    expect(await screen.findByRole('alert')).toHaveTextContent('requires an API token')
    expect(screen.queryByText(/private detail/)).toBeNull()
    settings()
    fireEvent.change(screen.getByLabelText('API token'), { target: { value: 'unit-test-only' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }))
    expect(tokenProvider.getToken()).toBe('unit-test-only')
    expect(Object.values(localStorage).join(' ')).not.toContain('unit-test-only')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Retry succeeded')).toBeVisible()
    expect(fetcher.mock.calls[1][1].headers.Authorization).toBe('Bearer unit-test-only')
    expect(fetcher.mock.calls[1][1].body).toBe(fetcher.mock.calls[0][1].body)
  })

  it('saves preferences, migrates history across storage modes, restores it, and clears chats', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(completion('Stored reply')))
    const app = render(<App />)
    send('Storage topic')
    await screen.findByText('Stored reply')
    expect(loadHistory(false)).toHaveLength(1)
    expect(loadHistory(true)).toHaveLength(0)
    settings()
    fireEvent.change(screen.getByLabelText('Gateway API base URL'), {
      target: { value: 'https://gateway.example.test/' },
    })
    fireEvent.change(screen.getByLabelText('System prompt'), {
      target: { value: 'Answer briefly.' },
    })
    fireEvent.change(screen.getByLabelText('Default model'), { target: { value: models.at(-1) } })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }))
    expect(loadPreferences()).toEqual({
      baseUrl: 'https://gateway.example.test',
      defaultModel: models.at(-1),
      systemPrompt: 'Answer briefly.',
      persist: true,
    })
    expect(loadHistory(false)).toHaveLength(0)
    expect(loadHistory(true)).toHaveLength(1)
    app.unmount()
    render(<App />)
    fireEvent.click(recents().getByRole('button', { name: 'Storage topic' }))
    expect(await screen.findByText('Stored reply')).toBeVisible()
    settings()
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }))
    expect(loadHistory(true)).toHaveLength(0)
    expect(loadHistory(false)).toHaveLength(1)
    settings()
    fireEvent.click(screen.getByRole('button', { name: 'Clear local conversations' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete all' }))
    expect(loadHistory(false)).toHaveLength(0)
    expect(loadHistory(true)).toHaveLength(0)
  })
})

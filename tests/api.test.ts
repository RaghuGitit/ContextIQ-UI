import { describe, expect, it, vi } from 'vitest'
import { createApiClient } from '../src/services/apiClient'
import { buildChatRequest, extractReply } from '../src/services/chatService'
import type { Message } from '../src/types/chat'

const base = 'http://localhost:4100'
const route = '/v1/chat/completions'
const client = (token = '') => createApiClient({ getToken: async () => token })
const history: Message[] = (['user', 'assistant', 'user'] as const).map((role, i) => ({
  id: String(i),
  role,
  content: 'turn ' + i,
  createdAt: '2025-01-01T01:02:03Z',
}))

describe('chat completion contract', () => {
  it('constructs the ordered history with the system prompt and the selected model', () => {
    expect(buildChatRequest('selected', 'Use short answers', history)).toEqual({
      model: 'selected',
      stream: false,
      messages: [
        { role: 'system', content: 'Use short answers' },
        { role: 'user', content: 'turn 0' },
        { role: 'assistant', content: 'turn 1' },
        { role: 'user', content: 'turn 2' },
      ],
    })
    expect(buildChatRequest('selected', '', []).messages).toEqual([])
  })
  it('extracts the first assistant content, preserving formatting', () => {
    expect(extractReply({ choices: [{ message: { content: '  hello\nworld' } }, {}] })).toBe(
      '  hello\nworld',
    )
  })
  it.each([
    null,
    {},
    { choices: [] },
    { choices: [null] },
    { choices: [{ message: {} }] },
    { choices: [{ message: { content: '  ' } }] },
  ])('rejects a missing or empty reply', (data) => {
    expect(() => extractReply(data)).toThrow(/empty or malformed/)
  })
  it.each(['', 'test-only-placeholder'])(
    'sends the optional authorization header correctly',
    async (token) => {
      const fetcher = vi.fn().mockResolvedValue(Response.json({ ok: true }))
      vi.stubGlobal('fetch', fetcher)
      await client(token).post(base + '/', route, { stream: false })
      const [url, init] = fetcher.mock.calls[0]
      expect(url).toBe(base + route)
      expect(init).toMatchObject({ method: 'POST', body: '{"stream":false}', credentials: 'omit' })
      expect(init.headers).toEqual(
        token
          ? { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }
          : { 'Content-Type': 'application/json' },
      )
    },
  )
})

describe('safe gateway errors', () => {
  it.each([
    [401, '', /requires an API token/],
    [401, 'invalid-test-token', /rejected your API token/],
    [403, '', /Permission denied/],
    [429, '', /rate limit/],
    [404, '', /model or endpoint/],
    [400, '', /model or endpoint/],
    [500, '', /upstream provider/],
    [502, '', /upstream provider/],
    [504, '', /timed out/],
  ] as const)(
    'handles HTTP %i with correct configuration guidance',
    async (status, token, expected) => {
      vi.stubGlobal(
        'fetch',
        vi
          .fn()
          .mockResolvedValue(
            Response.json(
              { error: { code: 'model_not_found', message: 'confidential upstream detail' } },
              { status },
            ),
          ),
      )
      const result = client(token).post(base, route, {})
      await expect(result).rejects.toThrow(expected)
      await expect(result).rejects.not.toThrow(/confidential|invalid-test-token/)
    },
  )
  it('handles malformed JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>private details</html>')))
    await expect(client().post(base, route, {})).rejects.toThrow(/invalid JSON/)
  })
  it('handles unreachable gateways without exposing the underlying exception', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new TypeError('sensitive network information')),
    )
    await expect(client().post(base, route, {})).rejects.toThrow(/Cannot reach the gateway/)
  })
  it('aborts a timed out request', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      (_: string, init: RequestInit) =>
        new Promise((_, reject) => {
          init.signal!.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          )
        }),
    )
    const result = createApiClient({ getToken: () => '' }, 10).post(base, route, {})
    const check = expect(result).rejects.toThrow(/timed out/)
    await vi.advanceTimersByTimeAsync(12)
    await check
  })
})

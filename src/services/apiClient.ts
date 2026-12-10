import { normalizeBaseUrl } from '../config/appConfig'
import type { Connection } from '../types/chat'

export class GatewayError extends Error {
  constructor(
    message: string,
    readonly connection: Connection = 'error',
  ) {
    super(message)
  }
}

export interface AccessTokenProvider {
  getToken(): string | Promise<string>
}

function httpError(status: number, hasToken: boolean, body: unknown): GatewayError {
  if (status === 401)
    return new GatewayError(
      hasToken
        ? 'The gateway rejected your API token. Update it in Settings and try again.'
        : 'This gateway requires an API token. Add one in Settings and try again.',
      'denied',
    )
  if (status === 403)
    return new GatewayError(
      'Permission denied. Check that your token has access to this model.',
      'denied',
    )
  if (status === 429)
    return new GatewayError('The gateway rate limit was reached. Wait a moment and try again.')
  if (status === 408 || status === 504)
    return new GatewayError('The request timed out. Try again in a moment.')
  const detail = (body as { error?: { code?: unknown; message?: unknown } } | null)?.error
  if (
    status === 404 ||
    ([400, 422].includes(status) &&
      /model(?:_| )?(?:not found|not_found|unavailable)|invalid.model|unknown model/i.test(
        [detail?.code, detail?.message].filter((v) => typeof v === 'string').join(' '),
      ))
  ) {
    return new GatewayError(
      'The selected model or endpoint is unavailable. Check the model and gateway URL.',
    )
  }
  if (status >= 500)
    return new GatewayError(
      'The gateway or its upstream provider could not complete the request. Try again shortly.',
    )
  return new GatewayError(
    `The gateway rejected the request (HTTP ${status}). Check your settings and try again.`,
  )
}

export function createApiClient(provider: AccessTokenProvider, timeoutMs = 60_000) {
  return {
    async post(
      baseUrl: string,
      path: string,
      payload: unknown,
      signal?: AbortSignal,
    ): Promise<unknown> {
      let endpoint: string
      try {
        endpoint = normalizeBaseUrl(baseUrl) + path
      } catch {
        throw new GatewayError('The gateway URL is invalid. Check the URL in Settings.')
      }
      const token = await provider.getToken()
      const controller = new AbortController()
      const cancel = () => controller.abort()
      if (signal?.aborted) cancel()
      signal?.addEventListener('abort', cancel, { once: true })
      const timer = setTimeout(cancel, timeoutMs)
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' }
        if (token) headers.Authorization = `Bearer ${token}`
        const response = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
          signal: controller.signal,
          credentials: 'omit',
          redirect: 'error',
          cache: 'no-store',
        })
        let body: unknown
        try {
          body = await response.json()
        } catch {
          if (controller.signal.aborted) throw new Error('Aborted')
          if (response.ok)
            throw new GatewayError(
              'The gateway returned invalid JSON. Check the gateway URL and try again.',
            )
        }
        if (!response.ok) throw httpError(response.status, Boolean(token), body)
        return body
      } catch (error) {
        if (error instanceof GatewayError) throw error
        if (signal?.aborted) throw new GatewayError('The request was cancelled.')
        if (controller.signal.aborted)
          throw new GatewayError('The request timed out. Try again in a moment.')
        throw new GatewayError(
          'Cannot reach the gateway. Check the URL, network connection, and gateway CORS settings.',
          'offline',
        )
      } finally {
        clearTimeout(timer)
        signal?.removeEventListener('abort', cancel)
      }
    },
  }
}

# ContextIQ

A standalone React and TypeScript chat workspace for the Context Cache Gateway. The browser sends each conversation directly to the gateway's OpenAI-compatible `POST /v1/chat/completions` endpoint.

## Start the frontend

Use Node.js 22.12 or later with npm. Run these commands in the project directory.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`. The development gateway defaults to `http://localhost:4100`.

## Configure the gateway and models

Copy `.env.example` to `.env.local` to set the build-time defaults. In PowerShell, use `Copy-Item .env.example .env.local`.

```dotenv
VITE_API_BASE_URL=http://localhost:4100
VITE_MODELS=smart-router
VITE_DEFAULT_MODEL=smart-router
```

The default alias is `smart-router`, as documented by the local Context Cache Gateway project. Add additional authorized aliases to the comma-separated list. The default must appear in the list, otherwise the first alias is used. Restart Vite after editing the file, or rebuild a production deployment. Model selection uses this local list and requires no model-discovery endpoint.

Open **Settings** to override the gateway base URL, default model, and system prompt for this browser. Supply the gateway root or deployment prefix. The client appends `/v1/chat/completions`. Enter a gateway bearer token in the **API token** field if required. Keep credentials out of `VITE_*` variables, which are embedded in the public build.

The toolbar shows the current model and marks the default inside the selector. Starting a new chat selects the default. The connection indicator reflects the last chat request, starting at **Not tested**. Requests time out after 60 seconds.

## Use the workspace

- Start with a blank message or select a suggestion to edit it before sending. Enter sends, Shift + Enter inserts a line break, and Ctrl/Cmd + K opens a new chat.
- The first message supplies the conversation title. Switch chats in the sidebar and use the trash icon to delete one. A pending response belongs to the chat that originated it.
- Assistant replies support Markdown, tables, fenced code with syntax highlighting, and copying the original response. A failed request offers a retry using the existing conversation history.
- Chat history survives reloads in the same tab through `sessionStorage`. Enable **Keep conversations on this device** to move the history to `localStorage`. Disabling it moves history back to this tab. **Clear local conversations** removes its stored chats.
- Non-sensitive preferences use `localStorage`. The optional API token uses only `sessionStorage`. Leaving the field blank omits the Authorization header.

## Matching cURL request

This PowerShell example reads an optional token from the shell environment. Replace the model alias to match your gateway.

```powershell
$body = @{
  model = 'smart-router'
  messages = @(
    @{ role = 'system'; content = 'You are a helpful assistant.' }
    @{ role = 'user'; content = 'Hello' }
  )
  stream = $false
} | ConvertTo-Json -Depth 4

$headers = @('-H', 'Content-Type: application/json')
if ($env:API_TOKEN) { $headers += @('-H', "Authorization: Bearer $env:API_TOKEN") }
$body | curl.exe -X POST 'http://localhost:4100/v1/chat/completions' @headers --data-binary '@-'
```

For follow-up messages, the frontend sends all previous user and assistant turns in order after the system prompt. It reads the reply from `choices[0].message.content`.

## Required gateway CORS configuration

Configure CORS on the gateway or its reverse proxy for `/v1/chat/completions`.

- Allow the exact development origin, normally `http://localhost:5173`. Include the actual origin shown by Vite if a different port or hostname is used.
- Accept `OPTIONS` preflight requests before bearer-token validation. Return a successful preflight response such as HTTP 204.
- Return `Access-Control-Allow-Methods: POST, OPTIONS` and `Access-Control-Allow-Headers: Authorization, Content-Type`.
- Return `Access-Control-Allow-Origin` for the allowed frontend origin on preflight, POST, and error responses. Use `Vary: Origin` when selecting among allowed origins.
- For production, allowlist the deployed HTTPS frontend origin and use an HTTPS gateway. Credentialed deployments require an explicit origin. This client omits cookies.

A cURL completion can succeed while a browser request fails a CORS preflight. Use this PowerShell command to check the development preflight.

```powershell
curl.exe -i -X OPTIONS 'http://localhost:4100/v1/chat/completions' -H 'Origin: http://localhost:5173' -H 'Access-Control-Request-Method: POST' -H 'Access-Control-Request-Headers: authorization,content-type'
```

## Tests and production build

```sh
npm test
npm run build
npm run preview
```

The tests exercise browser workflows and the HTTP contract with simulated gateway responses. The build type-checks the project and writes static assets to `dist/`. Serve that directory from a static web host. Preview normally uses `http://localhost:4173`, which needs its own gateway CORS entry for local integration testing.

## Project structure

```text
src/
  App.tsx                 Workspace, selection, dialogs, and draft messages
  main.tsx                Application entry point and bundled fonts
  components/             Navigation, chat, composer, model selector, and settings
  config/appConfig.ts     Gateway defaults and model options
  hooks/useChat.ts        Conversation state and pending request lifecycle
  services/
    apiClient.ts          Fetch, token provider interface, timeouts, and HTTP errors
    chatService.ts        Chat payload construction and response extraction
    storage.ts            Preferences, token provider, and browser history
  styles/app.css          Responsive layout and component styles
  types/chat.ts           Messages, conversations, preferences, and connection state
tests/
  api.test.ts             Request and response contract, timeouts, and errors
  workspace.test.tsx      Chat navigation, submitting messages, retries, and storage
  setup.ts                Browser test setup
.env.example
index.html
package.json
package-lock.json
tsconfig.json
vite.config.ts
```

To integrate Keycloak later, provide a new `AccessTokenProvider` to `createApiClient` in `chatService.ts`. The provider can return an asynchronously refreshed token. Chat components depend on the conversation hook and the normalized message type.

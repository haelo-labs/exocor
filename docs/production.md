# Production setup

Use the client and server from the same SDK build. The provider options below apply to [the unreleased changes on main](../CHANGELOG.md#unreleased).

## Mount the resolver

Set the [provider and key](../README.md#choose-a-resolver) in your server environment. Mount the handler as `POST /api/exocor/resolve` in a runtime with Web `Request`, `Response`, `fetch` and readable streams. Authenticate requests and apply rate and request size limits before calling the handler.

```ts
import { createExocorResolverEndpoint } from 'exocor/server';

export const POST = createExocorResolverEndpoint();
```

The SDK uses this same-origin path by default in production. For another route, pass its URL to the client.

```tsx
<SpatialProvider backendUrl="/internal/exocor/resolve">
  <App />
</SpatialProvider>
```

Browser requests include same-origin credentials. Cross-origin requests omit credentials, so a separate origin needs its own access controls. Keep the local development relay on loopback.

## Configure a provider

Both `createExocorResolverEndpoint` and `createExocorDevRelayHandler` accept `provider`, `model`, `apiKey` and `debug`. This endpoint uses the server’s `OPENAI_API_KEY` and sets the model explicitly.

```ts
import { createExocorResolverEndpoint } from 'exocor/server';

export const POST = createExocorResolverEndpoint({
  provider: 'openai',
  model: 'gpt-6-luna'
});
```

- Explicit options take precedence over the environment. Without a provider setting, the default is Anthropic.
- Pair an explicit `apiKey` with its `provider`. For compatibility, `{ apiKey }` alone selects Anthropic even if `EXOCOR_PROVIDER` names a different provider.
- The server ignores `EXOCOR_MODEL` if `EXOCOR_PROVIDER` names a different provider from the one selected in code. The browser cannot override these settings.
- A missing key or unknown provider fails configuration. Exocor uses the same provider for planning, arguments, retries and follow-ups.

Choose a model supporting text input, text output and streaming on the selected API. The adapters use [Anthropic Messages](https://platform.claude.com/docs/en/build-with-claude/streaming), [OpenAI Responses](https://developers.openai.com/api/docs/guides/streaming-responses) and [Gemini Interactions](https://aistudio.google.com/docs/streaming). OpenAI and Gemini requests set `store: false`. Review each provider’s data handling terms for your deployment.

## Preserve streaming

Forward the request’s abort signal and return the handler’s response directly. Disable response buffering on this route if a reverse proxy delays delivery. The browser sends JSON POST requests with an `operation` field.

| Operation | Response |
| --- | --- |
| `initial_stream` | Newline-delimited JSON (`application/x-ndjson`) with `step` events and a final `result` or `error` |
| `resolve` | JSON with a plan or a null plan |
| `preferred_tool_intent` | JSON with ready arguments, a clarification or a fallback |
| `preferred_tool_retry`, `failed_step`, `new_elements`, `follow_up` | JSON with the next steps and their source |

The server helper implements this protocol. A step may execute before the stream completes. Avoid automatically retrying interrupted commands that may have already changed state. Make writes idempotent and enforce authorization in the host app.

## Upgrade from 0.2.1

Existing installations with only `ANTHROPIC_API_KEY` continue using Anthropic. The default changes from `claude-haiku-4-5-20251001` to `claude-haiku-5-5`. To keep the previous model while evaluating the update, set `EXOCOR_MODEL=claude-haiku-4-5-20251001` if your account still supports it.

Review exhaustive switches on `IntentSource`. Model-generated plans can now report `openai` or `gemini` in addition to `claude`. The `deterministic` and `manual` values are unchanged. The server entry point exports `DEFAULT_RESOLVER_MODELS` and the `ExocorResolverProvider` type.

Run the [provider checks](./local-development.md#verify-live-model-access) and exercise representative commands in a test app before routing production traffic to a new model. Review the [security guide](./security.md) before enabling writes.

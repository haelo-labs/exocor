# Production Setup

Keep the [selected provider’s API key](../README.md#choose-a-resolver) on the server and expose a resolver route that the browser can call safely.

## Provider and Model

Set `EXOCOR_PROVIDER` to `anthropic`, `openai` or `gemini` and configure the corresponding API key. Existing installations with only `ANTHROPIC_API_KEY` continue using Claude and pick up the newer Haiku default. Set `EXOCOR_MODEL` to pin a specific model version your account supports.

Both server helpers also accept `provider`, `model`, `apiKey` and `debug` options. For example, this endpoint uses the server’s `OPENAI_API_KEY` and pins the model in code.

```ts
import { createExocorResolverEndpoint } from 'exocor/server';

export const POST = createExocorResolverEndpoint({
  provider: 'openai',
  model: 'gpt-6-luna'
});
```

Explicit options take precedence. Always pair an explicit `apiKey` with its `provider`. For compatibility, `{ apiKey }` alone continues to select Anthropic even if the environment names a different provider. A model override configured in the environment for a different provider is ignored.

Choose a model supporting text input, text output and streaming on the selected API. The adapters use [Anthropic Messages](https://platform.claude.com/docs/en/build-with-claude/streaming), [OpenAI Responses](https://developers.openai.com/api/docs/guides/streaming-responses) and [Gemini Interactions](https://aistudio.google.com/docs/streaming). OpenAI and Gemini requests set `store: false`. Evaluate your own commands, especially multi-step writes, before changing a production model.

Model-generated plans report `source` as `claude`, `openai` or `gemini`. Existing deterministic and manual sources are unchanged.

## Default Route
Mount a same-origin route such as `/api/exocor/resolve`:

```ts
import { createExocorResolverEndpoint } from 'exocor/server';

const handleExocorResolver = createExocorResolverEndpoint();

export async function POST(request: Request) {
  return handleExocorResolver(request);
}
```

With the default route in place, the normal wrapper stays the same:

```tsx
import { SpatialProvider } from 'exocor';

<SpatialProvider>
  <App />
</SpatialProvider>
```

If your app registers provider-level tools and those handlers depend on app state, keep your own providers above `SpatialProvider` and wrap the routed UI inside it:

```tsx
import { SpatialProvider } from 'exocor';
import { RouterProvider } from 'react-router';
import { router } from './router';
import { AppProviders } from './providers';
import { useWorkspaceTools } from './useWorkspaceTools';

function AppShell() {
  const tools = useWorkspaceTools();

  return (
    <SpatialProvider tools={tools}>
      <RouterProvider router={router} />
    </SpatialProvider>
  );
}

export default function Root() {
  return (
    <AppProviders>
      <AppShell />
    </AppProviders>
  );
}
```

## Custom Route
If your backend route lives elsewhere, pass `backendUrl`:

```tsx
<SpatialProvider backendUrl="/internal/exocor/resolve">
  <App />
</SpatialProvider>
```

## Resolver Operations
Exocor sends JSON `POST` requests with one of these operations:

- `initial_stream`
- `resolve`
- `preferred_tool_intent`
- `preferred_tool_retry`
- `failed_step`
- `new_elements`
- `follow_up`

`initial_stream` responds with NDJSON lines:

```json
{"type":"step","step":{}}
{"type":"result","result":{}}
{"type":"error","message":"..."}
```

The helper exported by `exocor/server` already implements this contract, including the preferred-tool argument resolution and retry operations.

# Exocor

Exocor is a React SDK that lets people control a web app with text, voice, gaze and hand gestures. A user can say “Show open tickets”, point at a machine and ask “Create a ticket for this”, or type a command. Exocor uses the current page, a map of the app and any actions you register to work out what to do.

<p>
  <img src="./docs/images/command-light.png" width="48%" alt="Light command panel showing the completed steps for a voice command">
  <img src="./docs/images/command-dark.png" width="48%" alt="Dark command panel asking which compressor the user meant">
</p>

[Getting started](./docs/getting-started.md) · [Local development](./docs/local-development.md) · [Production](./docs/production.md) · [Capabilities](./docs/capabilities.md) · [Security](./docs/security.md)

**Version note** — This guide covers `main`. The [published 0.2.1 release](https://github.com/haelo-labs/exocor/tree/v0.2.1) uses Anthropic. The new UI, OpenAI and Gemini support, and trust controls are [unreleased](./CHANGELOG.md#unreleased).

## Preview the UI

Run these commands in the SDK checkout and open the URL Vite prints.

```sh
npm ci
npm run dev
```

Switch between 21 states in light and dark mode. Expand a command to see its steps, reply to a clarification or stop a simulated run. The preview uses the SDK components and bundled Geist font. It needs no API key, camera or microphone.

For a hands-on test, run `npm run webcam` or follow **Open webcam playground** in the preview. Select **Start camera** and follow six [guided checks](./docs/local-development.md#test-with-a-webcam) for gaze, pinch clicks, drag and drop, zoom, swipes, typing and voice. The checks work without an AI key.

For examples in host apps, see [Haelo Ops](https://github.com/haelo-labs/haelo-ops-demo) and the [3D Viewer](https://github.com/haelo-labs/3d-viewer-demo).

## Add Exocor to a React app

Use React and React DOM 18 or later. Run `npm install exocor` for the published version. To try the changes on `main`, [install a local build](./docs/local-development.md#install-a-local-build).

Start with typed commands. Mount `SpatialProvider` inside any app providers your actions depend on.

```tsx
import { SpatialProvider } from 'exocor';
import { Workspace } from './Workspace';

export default function App() {
  return (
    <SpatialProvider modalities={[]}>
      <Workspace />
    </SpatialProvider>
  );
}
```

Use `modalities={['voice']}` to offer speech, or omit `modalities` to offer voice, gaze and gestures. Gaze and gestures start enabled on first use and require camera access. Voice starts off. Users can change these preferences in the panel. The SDK loads its own styles.

## Choose a resolver

The resolver runs on your server or in the local development relay. Choose **one** provider and set its key there. Keep credentials out of browser code.

| `EXOCOR_PROVIDER` | Server key | Default model | Plan source |
| --- | --- | --- | --- |
| `anthropic` (default) | `ANTHROPIC_API_KEY` | [`claude-haiku-5-5`](https://platform.claude.com/docs/en/models/haiku-5-5/overview) | `claude` |
| `openai` | `OPENAI_API_KEY` | [`gpt-6-luna`](https://developers.openai.com/api/docs/models/gpt-6-luna) | `openai` |
| `gemini` | `GEMINI_API_KEY` | [`gemini-3.5-flash-lite`](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) | `gemini` |

Set `EXOCOR_MODEL` to override the selected provider’s model. Planning, clarification, retries and follow-ups use that provider throughout. Exocor never switches providers automatically.

For local development, add the provider and key to the **host app’s** `.env.local`. For example, with the local build installed, use the following settings for OpenAI.

```dotenv
EXOCOR_PROVIDER=openai
OPENAI_API_KEY=replace-with-your-server-key
```

Run `npx exocor dev` from the host app root. Start the app in another terminal. Exocor automatically checks for a local relay at `127.0.0.1:8787`. Open the panel and try a read-only command such as “Open tickets” on a page with a Tickets link.

## Deploy the resolver

Mount a POST handler at `/api/exocor/resolve` behind your app’s authentication and rate limits. The helper accepts a Web `Request` and returns a `Response`.

```ts
import { createExocorResolverEndpoint } from 'exocor/server';

export const POST = createExocorResolverEndpoint();
```

Use the `backendUrl` prop for a different route. See [production setup](./docs/production.md) for streaming, provider overrides and upgrade notes.

## Control what Exocor can do

- [Register app actions](./docs/getting-started.md#register-app-actions) with `tools` to call existing handlers. A matching tool can run directly. Exocor can also navigate using the app map and interact with live controls.
- [Configure `trustPolicy`](./docs/security.md#trust-controls) to exclude areas from scanning, filter the context sent to the resolver or disable particular features.
- Enforce authorization in your app. Steps can execute as they arrive. **Stop** cancels remaining work and leaves completed actions in place.

## License

Exocor is [MIT licensed](./LICENSE). The bundled Geist font uses the [SIL Open Font License](./LICENSE-Geist.txt).

[exocor.dev](https://exocor.dev) · [Changelog](./CHANGELOG.md) · [Report an issue](https://github.com/haelo-labs/exocor/issues)

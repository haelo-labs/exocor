# Security Model

## Browser Keys Are Not Supported
Exocor keeps provider credentials and model selection on the server. Browser requests cannot override the configured provider, key or model.

That means:
- no `apiKey` prop
- no provider key with a public prefix such as `VITE_` or `NEXT_PUBLIC_`
- no `window` global key injection
- no localStorage-based key flow

## Local Development
For localhost testing, Exocor provides `npx exocor dev`.

- The relay reads the selected provider’s `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` or `GEMINI_API_KEY` from the host app environment.
- The browser talks to the relay.
- The real model key stays out of the frontend bundle.

## Production
In production, the host app should expose a secure backend route, typically `/api/exocor/resolve`, using `createExocorResolverEndpoint`.

The selected provider receives command text and the shaped application context. Exocor keeps retry and follow-up requests with that provider. A missing key or unknown provider fails the configuration check even when another provider’s key is available.

## Context Budgeting
- Exocor now keeps resolver requests compact by default. Route, tool, runtime, app-map, and live DOM context are compacted internally before each model call.
- Token budgeting is internal to Exocor rather than a public SDK setting. The SDK preserves the same core context classes while sending a denser representation.

## Trust Controls
- `trustPolicy.neverScan` excludes matching subtrees from live DOM scanning and app-map discovery.
- `trustPolicy.neverSend` strips matching subtrees from resolver payloads and debug reports while still allowing local execution paths to use them.
- `trustPolicy.redact` masks selected labels, values, placeholders, names, and related fields before requests are sent.
- `trustPolicy.features.remoteResolver` can disable remote planning entirely.
- `trustPolicy.features.appMapDiscovery`, `liveDomScanning`, `reactHints`, `routerHints`, and `tools` let developers disable specific discovery or inference paths without removing the rest of Exocor.

## Isolation
- Exocor UI is rendered in a shadow root to prevent host CSS leakage.
- SDK-owned elements are excluded from DOM scanning and app-map discovery.
- Persisted chat history is scoped per host app so different localhost apps do not share history.

## Debug Logging
- With `debug` enabled, Exocor logs a lightweight resolver context report with estimated token usage, included sections, and anything dropped or redacted.
- Raw resolver context is not logged by default.

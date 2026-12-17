# Security and privacy

## Credentials and access

Keep the selected [provider key](../README.md#choose-a-resolver) in your server environment or a server-side secret manager. For the local relay, use the host app’s untracked `.env.local`. Avoid public environment prefixes such as `VITE_` or `NEXT_PUBLIC_`. Never put keys in client props, browser storage or window globals.

The browser cannot choose the model, key or provider for the built-in endpoint. The host app must authenticate the resolver route, limit requests and enforce access to application data. The local development relay accepts loopback origins and is intended for local use only.

## What leaves the app

The selected provider receives command text and context that can include the current route, available controls, form fields, tool descriptions and app map. Retries and follow-ups go to the same provider. Exocor compacts context to limit request size. Sensitive information may still be present.

Browser speech recognition has its own processing and permission model. Review the browser’s speech service and camera behavior before enabling these inputs for sensitive workflows.

## Trust controls

Configure `trustPolicy` on `SpatialProvider`. For example, exclude a private section, keep local-only controls available in the browser, and mask the email field in resolver context.

```tsx
<SpatialProvider
  trustPolicy={{
    neverScan: ['[data-exocor-private]'],
    neverSend: ['[data-local-only]'],
    redact: [
      { selector: 'input[name="email"]', fields: ['value', 'placeholder'] }
    ],
    features: { reactHints: false }
  }}
>
  <App />
</SpatialProvider>
```

- `neverScan` excludes matching subtrees from live DOM scans and app-map discovery.
- `neverSend` filters matching elements from the resolver context while keeping them available locally.
- `redact` replaces selected fields with `[redacted]` or a custom `replace` string. Supported fields are `label`, `text`, `value`, `placeholder`, `ariaLabel` and `name`.
- `features` can disable `remoteResolver`, `appMapDiscovery`, `liveDomScanning`, `reactHints`, `routerHints` or `tools`. Each defaults to enabled.

Selector rules apply to the corresponding UI context. They cannot remove secrets typed into commands, copied into URLs or embedded in tool descriptions. Inspect outgoing requests with synthetic data before deploying. When remote planning is unsuitable, set `features.remoteResolver` to `false`.

## Actions and cancellation

Treat model output and tool arguments as untrusted input. Validate arguments and enforce authorization for every action. A tool’s `safety` value gives the planner context. Your app remains responsible for confirming sensitive changes, including those available through ordinary UI controls.

A streamed command can start executing before the full plan arrives. **Stop** cancels remaining work. An action already in progress may still finish. Use idempotent handlers for writes and check the result before retrying.

## Storage and diagnostics

The SDK renders in a shadow root and excludes its own UI from scanning. It stores command history and input preferences in browser local storage scoped to the app. People sharing a browser profile may see prior commands. **Clear** removes panel history, leaving completed host actions and any external records intact.

Client debugging can report estimated token usage, included sections and redactions. Server and relay debugging may log commands and application context. Keep diagnostics off in production and avoid sharing logs that contain user data.

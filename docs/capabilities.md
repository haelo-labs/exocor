# Capabilities

## Inputs

| Input | How it works |
| --- | --- |
| Text | Type a command or answer a clarification in the panel. |
| Voice | The browser Web Speech API transcribes commands and spoken replies. A transcript shows what the SDK heard. Browser support varies. |
| Gaze | MediaPipe uses face and nose position to drive a cursor and identify nearby interactive elements. |
| Gesture | MediaPipe hand tracking recognizes pinches for clicking and dragging. With gaze enabled, the cursor selects the target. Hold a pinch for 150 ms to drag, move your hand in the desired direction and release to drop. |

Use [`modalities`](./getting-started.md#offer-additional-inputs) to choose which inputs are available. The [UI preview](../README.md#preview-the-ui) simulates these states without requesting device access.

## Planning and execution

Exocor discovers routes, controls, forms and reusable surfaces. It combines this app map with live page context and [registered tools](./getting-started.md#register-app-actions).

- An exact, unique match for a tool without parameters can run directly.
- For a strong tool match, Exocor can resolve and validate arguments, navigate to the tool’s route and invoke its handler locally.
- If the request is ambiguous, Exocor can ask for clarification. Other commands can use the app map and live DOM, refresh stale information and plan follow-up steps when new elements appear.
- [The configured resolver](../README.md#choose-a-resolver) can stream steps before the full plan is ready. Stop cancels remaining work. An already completed action stays in effect.

## SDK interface

The launcher opens the command panel. Expand a command to see its steps. Use **Clear** to remove history and pending clarification prompts. Toasts show progress while the panel is closed.

The panel, overlays and launcher use a shadow root and bundled Geist typography. The SDK samples the host page’s background to select light or dark mode. Host styles and fonts can stay unchanged. Browser and operating system font rendering can still vary.

## React hooks

Import these hooks from `exocor` and use them inside `SpatialProvider`.

| Hook | What it exposes |
| --- | --- |
| `useIntent()` | `execute(command)`, the last intent, progress and resolution state |
| `useDOMMap()` | Discovered elements and routes |
| `useVoice()` | Transcript, listening state and confidence |
| `useGaze()` | Current target, cursor coordinates and calibration state |
| `useGesture()` | Current gesture, hand and confidence |

See [security and privacy](./security.md) for what the SDK stores locally, which context can reach the resolver and how to limit it.

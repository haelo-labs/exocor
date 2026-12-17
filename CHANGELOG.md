# Changelog

## 0.3.0

Released December 17, 2026. Changes since [0.2.1](https://github.com/haelo-labs/exocor/releases/tag/v0.2.1).

### SDK interface

- Fixed horizontal pinch dragging with a front-facing camera. Moving your hand right moves the grabbed item right, and moving left moves it left. The grab point, vertical motion, swipe directions and zoom behavior are unchanged.
- Updated light and dark command panels, launcher, status messages, clarification prompts, transcript, discovery overlay and gaze feedback.
- Bundled Geist and the SDK icons. Typography uses explicit weights and spacing with font synthesis and optical sizing disabled.
- Added a [local preview](./README.md#preview-the-ui) with 21 states in both themes and simulated command execution.
- Added a [webcam playground](./docs/local-development.md#test-with-a-webcam) with six guided checks and an optional AI relay test.

### Command resolution

- Added OpenAI and Gemini alongside Anthropic for streaming, clarification, tool arguments, recovery and follow-ups. See [provider configuration](./README.md#choose-a-resolver).
- Added `EXOCOR_PROVIDER` and `EXOCOR_MODEL` plus server-side `provider` and `model` options. Exported `DEFAULT_RESOLVER_MODELS` and `ExocorResolverProvider` from `exocor/server`.
- Added [trust controls](./docs/security.md#trust-controls) for scanning, redaction and remote planning. Resolver requests now use compact, budgeted context.
- Improved cancellation and handling of incomplete streams. Interrupted plans discard pending steps and avoid repeating emitted actions through a fallback.

### Compatibility

- Anthropic remains the default. Its default model changed from `claude-haiku-4-5-20251001` to `claude-haiku-5-5`. An explicit `apiKey` alone still selects Anthropic.
- `IntentSource` now includes `openai` and `gemini`. Review exhaustive switches and [upgrade guidance](./docs/production.md#upgrade-from-021).
- Fixed CommonJS client loading, strict TypeScript imports and server rendering without a browser window. The optional `exocor/style.css` import remains available.
- Fixed runtime cleanup when the provider unmounts and added checks for built package exports and live provider access.
- Kept gaze and pinch tracking active when a host updates its trust policy. Stopping during startup now releases delayed camera streams and prevents a cancelled session from restarting.

## 0.2.1

See the [release notes](https://github.com/haelo-labs/exocor/releases/tag/v0.2.1) and [documentation for that version](https://github.com/haelo-labs/exocor/tree/v0.2.1).

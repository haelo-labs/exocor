# Local Development

Exocor ships with a local relay that keeps your provider key in the server process.

## Setup
1. Pick a [resolver provider](../README.md#choose-a-resolver) and add its configuration to `.env.local` in the host app root. For example, to use Gemini, set these values.

```bash
EXOCOR_PROVIDER=gemini
GEMINI_API_KEY=...
```

2. Start the relay in one terminal.

```bash
npx exocor dev
```

3. Run your host app in another terminal.

```bash
npm run dev
```

## How It Works
- Exocor probes `http://127.0.0.1:8787/health` when the host app is running on `localhost` or `127.0.0.1`.
- If the relay is healthy, Exocor sends resolver requests to `http://127.0.0.1:8787/api/exocor/resolve`.
- The relay uses the process environment first, then `.env.local`, then `.env`. Restart the relay after changing the provider, API key or optional `EXOCOR_MODEL`.
- At startup the relay prints the selected provider and model. The health check verifies that a provider and key are configured. It makes no billable request and cannot verify account access to a model.
- `npx exocor dev` serves the built server output from the installed package, not live TypeScript source.

## Important Notes
- Run `npx exocor dev` from the host app root so it can read that app's `.env.local` or `.env`.
- You do not need a Vite proxy for normal localhost usage.
- If you are testing an unpublished local SDK, rebuild it before starting or restarting the relay:

```bash
npm run build
```

- If port `8787` is already occupied, stop the old relay before starting a fresh one.
- After any local SDK change that affects resolver behavior, rebuild the SDK and restart the relay so the new `dist` output is actually running.

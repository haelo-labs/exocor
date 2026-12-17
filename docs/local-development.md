# Local development

The SDK checkout and a host application run different commands.

| Working directory | Command | Purpose |
| --- | --- | --- |
| Exocor checkout | `npm ci` then `npm run dev` | Open the interactive UI preview with simulated commands |
| Host app | `npx exocor dev` | Run the local relay using the installed SDK and a real provider |
| Host app | Your app’s normal start command | Run the app that renders `SpatialProvider` |

## Install a local build

For features on `main` that have yet to reach npm, build a tarball from the SDK checkout.

```sh
npm ci
npm run build
npm pack
```

In the host app, run `npm install /absolute/path/to/exocor-<version>.tgz` with the actual path and filename printed by `npm pack`. The tarball can share a version number with a published build. Rebuild, repack and reinstall after SDK changes, then restart both processes. Keep local file references out of shared dependency manifests.

## Start the relay

1. Choose a [resolver](../README.md#choose-a-resolver). Set its server variables in the host app’s `.env.local`. For Gemini, use the following values with your own key.

   ```dotenv
   EXOCOR_PROVIDER=gemini
   GEMINI_API_KEY=replace-with-your-server-key
   ```

2. From the host app root, start `npx exocor dev`. It binds to `127.0.0.1:8787` and prints the configured provider and model. Shell variables take precedence over `.env.local`, followed by `.env`.
3. Run the host app in a second terminal. Try a read-only command that matches a visible link or tab.

The CLI loads the installed server build. It reads configuration at startup. Restart it after changing providers, keys or `EXOCOR_MODEL`.

## Troubleshoot a connection

Run `curl http://127.0.0.1:8787/health`. A configured Gemini relay returns the following response.

```json
{"ok":true,"data":{"status":"ready","provider":"gemini"}}
```

This check verifies configuration only. It makes no model request. A 503 indicates a missing key or invalid provider. If port 8787 is occupied, check which process owns it before restarting the relay.

On `localhost`, `127.0.0.1` and `[::1]`, the SDK probes the relay on the first resolver request. It uses the relay if healthy and otherwise selects the same-origin `/api/exocor/resolve` route. This choice is cached. Reload the page after starting the relay. An explicit `backendUrl` bypasses detection.

## Check the SDK before release

From a clean checkout, run the following offline checks after `npm ci`.

```sh
npm run lint
npm test
npm run build
npm run check:package
npm pack --dry-run
```

The tests use simulated provider responses. The package check exercises the built client and server in ES modules and CommonJS, React server rendering, relay configuration, the CSS entry point and strict TypeScript imports.

### Verify live model access

After building, export the matching server key in your shell. Each command below **makes a billable request** to the named provider using a synthetic page. Run each separately. Leave `EXOCOR_MODEL` unset to test the defaults. These scripts read the process environment directly.

```sh
npm run check:provider -- anthropic
npm run check:provider -- openai
npm run check:provider -- gemini
```

The check expects a streamed navigation step to `/tickets` and a final plan from the selected provider. It executes no actions. Before shipping, also try a clarification and **Stop** in a test host app. Confirm that completed actions occur only once.

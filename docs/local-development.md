# Local development

The SDK checkout and a host application run different commands.

| Working directory | Command | Purpose |
| --- | --- | --- |
| Exocor checkout | `npm ci` then `npm run dev` | Open the interactive UI preview with simulated commands |
| Exocor checkout | `npm run webcam` | Open the webcam playground with the current SDK source |
| Host app | `npx exocor dev` | Run the local relay using the installed SDK and a real provider |
| Host app | Your app’s normal start command | Run the app that renders `SpatialProvider` |

## Test with a webcam

Run `npm ci` once in the SDK checkout, then `npm run webcam`. If Vite is already running, open `/webcam.html` on its local URL. Use a desktop browser with Web Speech support such as Chrome for the voice check. Keep your face and hands in frame in even lighting.

Select **Start camera**, allow video access and face the center of the screen for 40 detected frames. The crosshair button in the video recenters the cursor. The SDK downloads MediaPipe models and WebAssembly at startup and processes camera frames locally. The preview shows the raw camera image. Dragging follows your physical hand direction as you face the screen.

Choose any check in the sidebar. The first four count SDK gestures only. Use your mouse or keyboard for the playground controls.

| Check | Expected result |
| --- | --- |
| Gaze & pinch | Move your head slightly to aim. Pinch and release in under 150 ms. The target turns green. |
| Drag & drop | Aim at the ticket and hold a pinch until the drag ring appears. Move your hand to your right, back left, then right again. The ticket follows your hand and stays in the box when you release. This also tests tracking during a trust policy update. |
| Two-hand zoom | Pinch with both hands, spread them apart to reach at least 110%, then bring them back to 100% or lower. |
| Swipes | Use one open hand. Swipe left, right and diagonally up-right from the middle of the video. Pause a second between gestures. Back, Forward and Escape light up. The playground intercepts the SDK’s history calls to keep you on the page. |
| Typed command | Open Exocor at the bottom right and submit “Turn green”. The sample turns green. |
| Voice command | Select **Enable voice**, open Exocor and turn on **Voice**. Allow microphone access and say “Turn blue”. The sample turns blue. Your browser may send audio to its speech service. |

Use **Reset** to repeat the checks. **Stop session** releases the camera and microphone. If you stop while a permission dialog is open, dismiss the browser prompt. Any late camera stream is released. If tracking is paused, check that Gaze and Gesture are on in the SDK panel. If access was denied, update site permissions and restart the session.

### Optional AI check

The six checks use local actions. To try a real model, configure one [provider](../README.md#choose-a-resolver) in the SDK checkout’s untracked `.env.local`. In a separate terminal run `npm run build` and `node bin/exocor.js dev`. Return to **Typed command**, select **Connect relay**, check the provider name and reopen the Exocor panel. Try “Set the sample label to Launch”. The sample should display **Launch**. This request sends the command and page context to your provider and may incur charges. Disconnect or leave the typed check to disable the relay in the playground. Stop the CLI with Ctrl+C.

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

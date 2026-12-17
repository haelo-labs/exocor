import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import * as client from 'exocor';
import * as server from 'exocor/server';

// Use package self-references to exercise both branches of the published exports.
const require = createRequire(import.meta.url);
for (const sdk of [client, require('exocor')]) {
  for (const name of ['SpatialProvider', 'useDOMMap', 'useIntent', 'useGaze', 'useGesture', 'useVoice']) {
    assert.equal(typeof sdk[name], 'function', `Missing SDK export ${name}`);
  }
  for (const props of [{}, { modalities: [] }]) {
    const app = createElement(sdk.SpatialProvider, props, createElement('main', null, 'Tickets'));
    assert.match(renderToString(app), /<main>Tickets<\/main>/);
  }
}

for (const sdk of [server, require('exocor/server')]) {
  assert.equal(typeof sdk.createExocorResolverEndpoint, 'function');
  for (const provider of ['anthropic', 'openai', 'gemini']) {
    assert.ok(sdk.DEFAULT_RESOLVER_MODELS[provider]);
    const handler = sdk.createExocorDevRelayHandler({ provider, apiKey: 'health-check-only' });
    const response = await handler(new Request('http://127.0.0.1:8787/health'));
    assert.deepEqual(await response.json(), { ok: true, data: { status: 'ready', provider } });
  }
}
require.resolve('exocor/style.css');
console.log('ES modules, CommonJS, server rendering and relay configuration passed.');

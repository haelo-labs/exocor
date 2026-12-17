// Manual, billable check. Only the synthetic prompt below goes to the provider.
function fail(message) {
  console.error(message);
  process.exit(1);
}

const provider = process.argv[2];
if (process.argv.length !== 3 || !['anthropic', 'openai', 'gemini'].includes(provider)) {
  fail('Usage: node scripts/check-provider.mjs <anthropic|openai|gemini>');
}
const key = provider.toUpperCase() + '_API_KEY';
if (!process.env[key]?.trim()) fail('Set ' + key + ' in the server environment before running this check.');

const { createExocorResolverEndpoint } = await import('exocor/server').catch(() =>
  fail('Cannot load exocor/server. Run npm run build first.')
);
const input = {
  command: 'Navigate to /tickets',
  inputMethod: 'text',
  gazeTarget: null,
  gesture: 'none',
  map: {
    currentRoute: '/', currentUrl: 'https://example.invalid/', pageTitle: 'Home', routes: ['/tickets'],
    elements: [], headings: [], dialogs: [], formState: [], buttonsState: [], tableRows: [], listItems: []
  },
  appMap: { routes: [{ path: '/tickets', title: 'Tickets' }] }
};

const signal = AbortSignal.timeout(30_000);
try {
  const resolve = createExocorResolverEndpoint({ provider });
  const response = await resolve(new Request('https://example.invalid/api/exocor/resolve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ operation: 'initial_stream', input }),
    signal
  }));
  if (!response.ok || !response.headers.get('content-type')?.includes('application/x-ndjson')) {
    fail('Expected a resolver stream. Check the build and provider configuration.');
  }
  const events = (await response.text()).trim().split('\n').map(line => JSON.parse(line));
  const [first, last] = events;
  const plan = last?.result?.plan;
  const source = provider === 'anthropic' ? 'claude' : provider;
  const navigates = step => step?.action === 'navigate' && step.target === '/tickets';
  if (!plan) fail('No plan returned. Check provider access, model availability and quota.');
  if (events.length !== 2 || first.type !== 'step' || !navigates(first.step) ||
      last.type !== 'result' || last.result.type !== 'dom_steps' || plan.source !== source ||
      plan.steps?.length !== 1 || !navigates(plan.steps[0])) {
    fail('Expected a single streamed navigation to /tickets and a matching plan from ' + provider + '.');
  }
  console.log(provider + ' returned the expected streamed plan. No actions were executed.');
} catch {
  fail(signal.aborted ? 'Provider check timed out.' : 'Provider request failed or the stream was unreadable.');
}

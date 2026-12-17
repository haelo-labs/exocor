import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyMap } from '../components/spatial-provider/runtimeState';
import { createExocorDevRelayHandler, createExocorResolverEndpoint } from '../server';

const createMessage = vi.hoisted(() => vi.fn());
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = { create: createMessage };
  }
}));

const fetchModel = vi.fn<typeof fetch>();
const input = { command: 'go to tickets', inputMethod: 'text', map: emptyMap, gazeTarget: null, gesture: 'none' };
const step = { action: 'navigate', target: '/tickets', reason: 'Open café tickets' };
const plan = JSON.stringify([step]);
const health = () => new Request('http://127.0.0.1:8787/health');
const request = (operation: string, extra = {}) => new Request('http://localhost/api/exocor/resolve', {
  method: 'POST',
  body: JSON.stringify({ operation, input, ...extra })
});

beforeEach(() => {
  vi.stubGlobal('fetch', fetchModel);
  for (const name of ['EXOCOR_PROVIDER', 'EXOCOR_MODEL', 'OPENAI_API_KEY', 'ANTHROPIC_API_KEY', 'GEMINI_API_KEY']) {
    vi.stubEnv(name, undefined);
  }
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('resolver configuration', () => {
  it('updates the default Anthropic model, keeps legacy keys bound to Claude and omits temperature', async () => {
    vi.stubEnv('EXOCOR_PROVIDER', 'openai');
    vi.stubEnv('EXOCOR_MODEL', 'some-openai-model');
    createMessage.mockResolvedValue({
      content: [{ type: 'thinking', thinking: 'ignored' }, { type: 'text', text: plan }]
    });
    const handle = createExocorResolverEndpoint({ apiKey: 'existing-key' });
    const response = await handle(request('resolve'));
    expect(await response.json()).toMatchObject({ data: { plan: { source: 'claude', steps: [step] } } });
    expect(createMessage.mock.calls[0][0]).toMatchObject({
      model: 'claude-haiku-5-5',
      output_config: { effort: 'low' }
    });
    expect(createMessage.mock.calls[0][0]).not.toHaveProperty('temperature');
    expect(fetchModel).not.toHaveBeenCalled();
  });

  it('requires the selected provider key on the server and relay even with other keys set', async () => {
    vi.stubEnv('EXOCOR_PROVIDER', 'gemini');
    vi.stubEnv('ANTHROPIC_API_KEY', 'wrong-key');
    vi.stubEnv('OPENAI_API_KEY', 'other-key');
    const relay = createExocorDevRelayHandler();
    const status = await relay(health());
    expect(status.status).toBe(503);
    expect(await status.text()).toContain('GEMINI_API_KEY');
    const response = await relay(request('resolve'));
    expect(response.status).toBe(500);
    expect(await response.text()).toContain('GEMINI_API_KEY');
    expect(fetchModel).not.toHaveBeenCalled();
    expect(createMessage).not.toHaveBeenCalled();
  });

  it.each(['refusal', 'max_tokens', 'model_context_window_exceeded'])(
    'rejects Claude responses stopped by %s even with plausible plan text',
    async (stop_reason) => {
      const handle = createExocorResolverEndpoint({ apiKey: 'key' });
      createMessage.mockResolvedValueOnce({ stop_reason, content: [{ type: 'text', text: plan }] });
      expect(await (await handle(request('resolve'))).json()).toEqual({ ok: true, data: { plan: null } });
      createMessage.mockResolvedValueOnce([
        { type: 'content_block_delta', delta: { type: 'text_delta', text: plan } },
        { type: 'message_delta', delta: { stop_reason } },
        { type: 'message_stop' }
      ]);
      const stream = await (await handle(request('initial_stream'))).text();
      expect(JSON.parse(stream.trim().split('\n').at(-1)!)).toEqual({ type: 'result', result: null });
    }
  );

  it('fails closed on unrecognized provider configuration', async () => {
    vi.stubEnv('EXOCOR_PROVIDER', 'unknown');
    vi.stubEnv('ANTHROPIC_API_KEY', 'wrong-key');
    expect((await createExocorDevRelayHandler()(health())).status).toBe(503);
    expect((await createExocorResolverEndpoint()(request('resolve'))).status).toBe(500);
    expect(fetchModel).not.toHaveBeenCalled();
    expect(createMessage).not.toHaveBeenCalled();
  });
});

const providerCases = [
  {
    provider: 'openai',
    model: 'gpt-6-luna',
    keyName: 'OPENAI_API_KEY',
    auth: { Authorization: 'Bearer server-key' },
    url: 'https://api.openai.com/v1/responses',
    response: (text: string) => ({
      status: 'completed',
      output: [
        { type: 'reasoning', content: [{ type: 'output_text', text: 'ignored' }] },
        { type: 'message', content: [{ type: 'output_text', text }] }
      ]
    }),
    events: [
      { type: 'response.reasoning_text.delta', delta: '[{"action":"click","target":"wrong"}]' },
      { type: 'response.output_text.delta', delta: plan.slice(0, 9) },
      { type: 'response.output_text.delta', delta: plan.slice(9) }
    ],
    done: { type: 'response.completed' },
    error: { type: 'response.failed' }
  },
  {
    provider: 'gemini',
    model: 'gemini-3.5-flash-lite',
    keyName: 'GEMINI_API_KEY',
    auth: { 'x-goog-api-key': 'server-key' },
    url: 'https://generativelanguage.googleapis.com/v1beta/interactions',
    response: (text: string) => ({
      status: 'completed',
      steps: [
        { type: 'thought', summary: [{ type: 'text', text: 'ignored' }] },
        { type: 'model_output', content: [{ type: 'text', text }] }
      ]
    }),
    events: [
      { event_type: 'step.start', index: 0, step: { type: 'thought' } },
      { event_type: 'step.delta', index: 0, delta: { type: 'text', text: '[{"action":"click","target":"wrong"}]' } },
      { event_type: 'step.start', index: 1, step: { type: 'model_output' } },
      { event_type: 'step.delta', index: 1, delta: { type: 'text', text: plan.slice(0, 9) } },
      { event_type: 'step.delta', index: 1, delta: { type: 'text', text: plan.slice(9) } }
    ],
    done: { event_type: 'interaction.completed' },
    error: { event_type: 'error' }
  }
] as const;

describe.each(providerCases)('$provider resolver', ({ provider, model, keyName, auth, url, response, events, done, error }) => {
  beforeEach(() => {
    vi.stubEnv('EXOCOR_PROVIDER', provider);
    vi.stubEnv(keyName, 'server-key');
  });

  it('selects server configuration, ignoring all browser-supplied overrides', async () => {
    fetchModel.mockResolvedValueOnce(Response.json(response(plan)));
    const relay = createExocorDevRelayHandler();
    expect(await (await relay(health())).json()).toEqual({ ok: true, data: { status: 'ready', provider } });
    const result = await relay(request('resolve', { provider: 'anthropic', model: 'client-model', apiKey: 'bad' }));
    expect(await result.json()).toMatchObject({ data: { plan: { source: provider, steps: [step] } } });
    const [endpoint, init] = fetchModel.mock.calls[0];
    expect(endpoint).toBe(url);
    expect(init?.headers).toMatchObject(auth);
    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({ model, stream: false, store: false, input: expect.stringContaining(input.command) });
    expect(body.instructions ?? body.system_instruction).toBeTruthy();
    expect(String(init?.body)).not.toContain('server-key');
    expect(String(init?.body)).not.toContain('client-model');
    expect(createMessage).not.toHaveBeenCalled();
  });

  it('honors server model overrides for clarification and recovery', async () => {
    vi.stubEnv('EXOCOR_MODEL', 'environment-model');
    fetchModel.mockResolvedValueOnce(Response.json(response('{"needsClarification":true,"question":"Which ticket?"}')));
    const clarification = await createExocorResolverEndpoint()(
      request('initial_stream', { input: { ...input, command: 'close it' } })
    );
    expect(JSON.parse(await clarification.text())).toMatchObject({
      type: 'result',
      result: { type: 'text_response', text: 'Which ticket?' }
    });
    expect(JSON.parse(String(fetchModel.mock.calls[0][1]?.body)).model).toBe('environment-model');
    const handle = createExocorResolverEndpoint({ provider, model: 'explicit-model' });
    fetchModel.mockResolvedValueOnce(Response.json(response(plan)));
    const retry = await handle(request('failed_step', { failedStep: step, failureReason: 'target not found' }));
    expect(await retry.json()).toMatchObject({ data: { source: provider, steps: [step] } });
    expect(JSON.parse(String(fetchModel.mock.calls[1][1]?.body)).model).toBe('explicit-model');
  });

  it('uses the same model for preferred tools and dynamic steps', async () => {
    const handle = createExocorResolverEndpoint();
    const tool = { id: 'openTicket', parameters: [], routes: [], isGlobal: true };
    const toolInput = { ...input, toolCapabilityMap: { tools: [tool] } };
    const ready = { status: 'ready', args: {} };
    fetchModel.mockResolvedValueOnce(Response.json(response(JSON.stringify(ready))));
    const preferred = await handle(request('preferred_tool_intent', { input: toolInput, preferredToolId: tool.id }));
    expect(await preferred.json()).toMatchObject({ data: { result: ready } });
    const operations = [
      request('preferred_tool_retry', {
        input: toolInput,
        preferredToolId: tool.id,
        preferredReason: 'open ticket',
        rejectedPlan: { steps: [step] }
      }),
      request('new_elements', { newElements: [{ id: 'e1', label: 'Tickets' }], completedSteps: [] }),
      request('follow_up', { instruction: 'Continue', completedSteps: [] })
    ];
    for (const operation of operations) {
      fetchModel.mockResolvedValueOnce(Response.json(response(plan)));
      const result = await handle(operation);
      expect(await result.json()).toMatchObject({ data: { steps: [step], source: provider } });
    }
    expect(fetchModel).toHaveBeenCalledTimes(4);
    for (const [endpoint, init] of fetchModel.mock.calls) {
      expect(endpoint).toBe(url);
      expect(JSON.parse(String(init?.body)).model).toBe(model);
    }
  });

  it('cancels the upstream request if the browser stops reading', async () => {
    const aborted = vi.fn();
    fetchModel.mockImplementationOnce((_url, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        aborted();
        reject(new DOMException('Cancelled', 'AbortError'));
      });
    }));
    const result = await createExocorResolverEndpoint()(request('initial_stream'));
    await result.body!.cancel();
    expect(aborted).toHaveBeenCalledOnce();
  });

  it('emits steps before completion, filtering thoughts across fragmented UTF-8 SSE events', async () => {
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const frame = (value: object) => 'event: message\r\ndata: ' + JSON.stringify(value) + '\r\n\r\n';
    const bytes = encoder.encode(': keepalive\r\n\r\n' + events.map(frame).join(''));
    const split = bytes.indexOf(0xc3) + 1;
    expect(split).toBeGreaterThan(0);
    let send!: ReadableStreamDefaultController<Uint8Array>;
    fetchModel.mockResolvedValueOnce(new Response(new ReadableStream({ start(controller) { send = controller; } })));
    const result = await createExocorResolverEndpoint()(request('initial_stream'));
    const reader = result.body!.getReader();
    send.enqueue(bytes.slice(0, split));
    send.enqueue(bytes.slice(split));
    const first = JSON.parse(decoder.decode((await reader.read()).value));
    expect(first).toMatchObject({ type: 'step', step });
    send.enqueue(encoder.encode(frame(done) + 'data: [DONE]\n\n'));
    send.close();
    expect(JSON.parse(decoder.decode((await reader.read()).value))).toMatchObject({
      type: 'result', result: { type: 'dom_steps', plan: { source: provider, steps: [step] } }
    });
    expect((await reader.read()).done).toBe(true);
    expect(JSON.parse(String(fetchModel.mock.calls[0][1]?.body))).toMatchObject({ model, stream: true });
  });

  it('contains provider failures without revealing upstream errors or switching providers', async () => {
    const handle = createExocorResolverEndpoint();
    fetchModel.mockResolvedValueOnce(new Response('secret upstream error', { status: 401 }));
    expect(await (await handle(request('resolve'))).json()).toEqual({ ok: true, data: { plan: null } });
    fetchModel.mockResolvedValueOnce(new Response('data: ' + JSON.stringify(error) + '\n\n'));
    expect(JSON.parse(await (await handle(request('initial_stream'))).text())).toEqual({ type: 'result', result: null });
    expect(fetchModel).toHaveBeenCalledTimes(2);
    expect(createMessage).not.toHaveBeenCalled();
  });

  it('rejects a partial stream after a valid step', async () => {
    const incomplete = provider === 'openai'
      ? { type: 'response.incomplete' }
      : { event_type: 'interaction.completed', interaction: { status: 'failed' } };
    const frames = [...events, incomplete].map((event) => 'data: ' + JSON.stringify(event) + '\n\n');
    fetchModel.mockResolvedValueOnce(new Response(frames.join('')));
    const response = await createExocorResolverEndpoint()(request('initial_stream'));
    const lines = (await response.text()).trim().split('\n').map((line) => JSON.parse(line));
    expect(lines).toMatchObject([{ type: 'step', step }, { type: 'result', result: null }]);
  });
});

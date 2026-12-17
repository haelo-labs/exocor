// Provider SSE frames can span network reads, including inside a UTF-8 character.
// Ignore comments and control fields and join multiple data lines per event.
export async function* readServerEvents<T>(response: Response): AsyncGenerator<T> {
  if (!response.body) throw new Error('Missing model response body.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      const events = buffer.split(/\r?\n\r?\n/);
      buffer = done ? '' : events.pop() || '';
      for (const event of events) {
        const data = event.split(/\r?\n/)
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trimStart())
          .join('\n');
        if (!data) continue;
        if (data === '[DONE]') return;
        yield JSON.parse(data);
      }
      if (done) return;
    }
  } finally {
    await reader.cancel();
    reader.releaseLock();
  }
}

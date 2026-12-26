import { describe, expect, it, vi } from 'vitest';
import { RemoteLLMProvider, ScriptedProvider, chatProvider } from '../../src/dialogue/providers';

const request = {
  resident: { id: 'raju', name: 'Uncle Raju', title: 'Kopi stall hawker', bio: 'Pours kopi.' },
  chatter: ['Kopi ready!', 'Today very busy sia.'],
  history: [],
  message: 'Hello',
};

describe('chat providers', () => {
  it('hides free text unless an endpoint is configured', () => {
    expect(chatProvider(undefined).freeText).toBe(false);
    expect(chatProvider('').freeText).toBe(false);
    expect(chatProvider('https://example.test/chat').freeText).toBe(true);
  });

  it('answers from the script with one of the resident’s own lines', async () => {
    expect(request.chatter).toContain(await new ScriptedProvider().reply(request));
  });

  it('posts the profile and conversation, and returns the reply', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ reply: 'Can lah.' })));
    const got = await new RemoteLLMProvider('https://example.test/chat', fetcher).reply(request);
    expect(got).toBe('Can lah.');
    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe('https://example.test/chat');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual({
      resident: request.resident,
      history: [],
      message: 'Hello',
    });
    expect(Object.keys(init.headers as object)).toEqual(['content-type']);
  });

  it('falls back to the script when the endpoint fails', async () => {
    const down = vi.fn().mockRejectedValue(new Error('offline'));
    const bad = vi.fn().mockResolvedValue(new Response('oops', { status: 500 }));
    for (const fetcher of [down, bad]) {
      const got = await new RemoteLLMProvider('https://example.test/chat', fetcher).reply(request);
      expect(request.chatter).toContain(got);
    }
  });
});

import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

if (!process.env.TELEGRAM_TOKEN) process.env.TELEGRAM_TOKEN = 'test-token';
if (!process.env.YOUTUBE_API_KEY) process.env.YOUTUBE_API_KEY = 'test-api-key';

const { getChannelById, searchChannels } = await import('./client.js');
const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function jsonResponse(data) {
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

test('searchChannels returns channel details and builds channel-specific API requests', async () => {
  const query = `canal test ${Date.now()} ${Math.random()}`;
  const requests = [];

  globalThis.fetch = async (input) => {
    const url = new URL(input);
    requests.push(url);

    if (url.pathname.endsWith('/search')) {
      return jsonResponse({ items: [{ id: { channelId: 'UC123' } }] });
    }

    return jsonResponse({
      items: [{
        id: 'UC123',
        snippet: {
          title: 'Canal de prueba',
          description: 'Descripción del canal',
          thumbnails: { high: { url: 'https://example.com/logo.jpg' } },
        },
      }],
    });
  };

  const channels = await searchChannels(query);

  assert.deepEqual(channels, [{
    id: 'UC123',
    title: 'Canal de prueba',
    description: 'Descripción del canal',
    thumbnail: 'https://example.com/logo.jpg',
    url: 'https://www.youtube.com/channel/UC123',
  }]);
  assert.equal(requests.length, 2);
  assert.equal(requests[0].searchParams.get('q'), query);
  assert.equal(requests[0].searchParams.get('type'), 'channel');
  assert.equal(requests[1].searchParams.get('id'), 'UC123');
  assert.deepEqual(await getChannelById('UC123'), channels[0]);
  assert.equal(requests.length, 2);
});

test('searchChannels skips the details request when there are no matches', async () => {
  const requests = [];
  const query = `no hay resultados ${Date.now()} ${Math.random()}`;

  globalThis.fetch = async (input) => {
    requests.push(new URL(input));
    return jsonResponse({ items: [] });
  };

  assert.deepEqual(await searchChannels(query), []);
  assert.equal(requests.length, 1);
});

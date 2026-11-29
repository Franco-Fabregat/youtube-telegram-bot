import assert from 'node:assert/strict';
import { test } from 'node:test';

if (!process.env.TELEGRAM_TOKEN) process.env.TELEGRAM_TOKEN = 'test-token';
if (!process.env.YOUTUBE_API_KEY) process.env.YOUTUBE_API_KEY = 'test-api-key';

const { registerInlineChannelSearch } = await import('./channelSearch.js');

function jsonResponse(data) {
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

test('inline channel search returns channel requests for plain and command-prefixed queries', async () => {
  let handler;
  registerInlineChannelSearch({
    on: (updateType, callback) => {
      assert.equal(updateType, 'inline_query');
      handler = callback;
    },
  });

  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (input) => {
    const url = new URL(input);
    requests.push(url);

    if (url.pathname.endsWith('/search')) {
      return jsonResponse({ items: [{ id: { channelId: 'UC-inline' } }] });
    }

    return jsonResponse({
      items: [{
        id: 'UC-inline',
        snippet: {
          title: 'Somos los Pichy Boys',
          description: 'Canal de entretenimiento',
          thumbnails: { high: { url: 'https://example.com/channel.jpg' } },
        },
      }],
    });
  };

  const answers = [];
  try {
    await handler({
      inlineQuery: { query: 's' },
      me: { username: 'testbot' },
      answerInlineQuery: async (...args) => answers.push(args),
    });
    await handler({
      inlineQuery: { query: 'buscar_canal s' },
      me: { username: 'testbot' },
      answerInlineQuery: async (...args) => answers.push(args),
    });
  } finally {
    globalThis.fetch = originalFetch;
  }

  assert.equal(requests[0].searchParams.get('q'), 's');
  assert.equal(answers[0][0][0].type, 'article');
  assert.equal(answers[0][0][0].thumbnail_url, 'https://example.com/channel.jpg');
  assert.equal(answers[0][0][0].input_message_content.message_text, '/ver_canal@testbot UC-inline');
  assert.equal(answers[0][1].cache_time, 300);
  assert.equal(answers[1][0][0].input_message_content.message_text, '/ver_canal@testbot UC-inline');
  assert.equal(requests.length, 2);
});

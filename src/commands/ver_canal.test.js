import assert from 'node:assert/strict';
import { test } from 'node:test';
import verCanal from './ver_canal.js';

test('/ver_canal responds with the selected channel card', async () => {
  const channelId = `UC${'a'.repeat(22)}`;
  const channel = {
    id: channelId,
    title: 'Canal elegido',
    description: 'Descripción',
    thumbnail: 'https://example.com/logo.jpg',
    url: `https://www.youtube.com/channel/${channelId}`,
  };
  const calls = [];
  const ctx = {
    replyWithChatAction: async (action) => calls.push(['action', action]),
    replyWithPhoto: async (...args) => calls.push(['photo', ...args]),
  };

  await verCanal.run(ctx, channelId, {
    youtube: { getChannelById: async (id) => id === channelId ? channel : null },
    format: { formatChannelCard: () => '<b>Canal elegido</b>' },
    texts: {},
  });

  assert.deepEqual(calls[0], ['action', 'typing']);
  assert.equal(calls[1][0], 'photo');
  assert.equal(calls[1][1], channel.thumbnail);
  assert.equal(calls[1][2].caption, '<b>Canal elegido</b>');
  assert.equal(calls[1][2].reply_markup.inline_keyboard[0][0].url, channel.url);
});

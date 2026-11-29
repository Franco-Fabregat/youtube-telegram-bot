import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatChannelCard, inlineChannelSearchKeyboard } from './messages.js';

test('formatChannelCard escapes HTML and respects Telegram caption limits', () => {
  const card = formatChannelCard({
    title: 'A & B <Canal>',
    description: '<dato> & '.repeat(200),
  });

  assert.ok(card.length <= 1024);
  assert.match(card, /A &amp; B &lt;Canal&gt;/);
  assert.match(card, /&lt;dato&gt; &amp;/);
  assert.ok(card.endsWith('…'));
});

test('inline search button inserts the channel query into the current chat', () => {
  assert.equal(
    inlineChannelSearchKeyboard.inline_keyboard[0][0].switch_inline_query_current_chat,
    'buscar_canal ',
  );
});

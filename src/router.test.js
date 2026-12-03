import assert from 'node:assert/strict';
import { test } from 'node:test';

if (!process.env.TELEGRAM_TOKEN) process.env.TELEGRAM_TOKEN = 'test-token';
if (!process.env.YOUTUBE_API_KEY) process.env.YOUTUBE_API_KEY = 'test-api-key';

const { clearBotMessages, menuCommands, registerCommands } = await import('./router.js');

test('menu exposes explicit search commands and rejects text without a command', async () => {
  const commandHandlers = new Map();
  let textHandler;
  const bot = {
    command(name, handler) {
      commandHandlers.set(name, handler);
    },
    on(filter, handler) {
      assert.equal(filter, 'message:text');
      textHandler = handler;
    },
  };

  registerCommands(bot);

  assert.deepEqual(
    menuCommands().map(({ command }) => command),
    ['buscar_video', 'buscar_canal', 'ayuda', 'reset'],
  );
  assert.ok(commandHandlers.has('buscar_video'));
  assert.ok(commandHandlers.has('buscar_canal'));
  assert.ok(commandHandlers.has('ayuda'));

  const replies = [];
  await textHandler({
    message: { text: 'Wheeler 👍🏽' },
    reply: async (...args) => replies.push(args),
  });

  assert.equal(replies.length, 1);
  assert.match(replies[0][0], /❌/);
});

test('/reset deletes tracked bot replies and leaves user messages untouched', async () => {
  let textHandler;
  const bot = {
    command() {},
    on(filter, handler) {
      assert.equal(filter, 'message:text');
      textHandler = handler;
    },
  };
  registerCommands(bot);

  const deleted = [];
  let nextMessageId = 1;
  const ctx = {
    chat: { id: 987654321 },
    message: { text: 'texto sin comando' },
    api: {
      deleteMessage: async (chatId, messageId) => deleted.push({ chatId, messageId }),
    },
    reply: async () => ({ message_id: nextMessageId++ }),
  };

  await textHandler(ctx);
  const result = await clearBotMessages(ctx);

  assert.deepEqual(result, { deleted: 1, failed: 0, expired: 0 });
  assert.deepEqual(deleted, [{ chatId: 987654321, messageId: 1 }]);
});

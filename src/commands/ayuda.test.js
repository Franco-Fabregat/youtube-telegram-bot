import assert from 'node:assert/strict';
import { test } from 'node:test';
import ayuda from './ayuda.js';

test('/ayuda lists registered command names and escaped descriptions', async () => {
  const replies = [];
  const ctx = {
    reply: async (...args) => replies.push(args),
  };
  const tools = {
    commands: [
      { name: 'buscar_video', description: 'Buscar videos' },
      { name: 'nuevo', description: 'Ver <novedades>' },
      { name: 'interno', description: 'No mostrar', showInHelp: false },
    ],
    format: {
      escapeHtml: (text) => String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;'),
    },
  };

  await ayuda.run(ctx, '', tools);

  assert.match(replies[0][0], /<code>\/buscar_video<\/code> — Buscar videos/);
  assert.match(replies[0][0], /<code>\/nuevo<\/code> — Ver &lt;novedades&gt;/);
  assert.doesNotMatch(replies[0][0], /interno/);
  assert.equal(replies[0][1].parse_mode, 'HTML');
});

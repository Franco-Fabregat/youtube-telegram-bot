// Conecta la lista de comandos con grammY. No hace falta tocarlo para agregar comandos.

import { config } from './config.js';
import * as youtube from './youtube/client.js';
import * as format from './formatters/messages.js';
import { YouTubeError } from './youtube/client.js';
import { commands, defaultCommand } from './commands/index.js';

const tools = { youtube, format, texts: format.texts, commands };
const lastQuotaUse = new Map();
const sentMessagesByChat = new Map();
const messageDeleteWindowMs = 48 * 60 * 60 * 1000;

function trackSentMessage(chatId, message) {
  if (!chatId || !message?.message_id) return;

  let messages = sentMessagesByChat.get(chatId);
  if (!messages) {
    messages = new Map();
    sentMessagesByChat.set(chatId, messages);
  }
  messages.set(message.message_id, Date.now());
}

function trackReplies(ctx) {
  const tracked = Object.create(ctx);

  for (const method of ['reply', 'replyWithPhoto']) {
    tracked[method] = async (...args) => {
      const message = await ctx[method](...args);
      trackSentMessage(ctx.chat?.id, message);
      return message;
    };
  }

  return tracked;
}

export async function clearBotMessages(ctx) {
  const chatId = ctx.chat.id;
  const messages = sentMessagesByChat.get(chatId);
  if (!messages) return { deleted: 0, failed: 0, expired: 0 };

  let deleted = 0;
  let failed = 0;
  let expired = 0;

  for (const [messageId, sentAt] of messages) {
    if (Date.now() - sentAt >= messageDeleteWindowMs) {
      messages.delete(messageId);
      expired++;
      continue;
    }

    try {
      await ctx.api.deleteMessage(chatId, messageId);
      messages.delete(messageId);
      deleted++;
    } catch (error) {
      failed++;
      console.error(`[reset] No se pudo borrar el mensaje ${messageId} del chat ${chatId}:`, error);
    }
  }

  if (messages.size === 0) sentMessagesByChat.delete(chatId);
  return { deleted, failed, expired };
}

function validate(list) {
  const seen = new Set();
  for (const cmd of list) {
    if (!/^[a-z0-9_]{1,32}$/.test(cmd.name || '')) {
      throw new Error(`Comando con nombre inválido: "${cmd.name}" (usá minúsculas, números o _)`);
    }
    if (seen.has(cmd.name)) throw new Error(`Comando duplicado: /${cmd.name}`);
    if (typeof cmd.run !== 'function') throw new Error(`/${cmd.name} no tiene función run`);
    seen.add(cmd.name);
  }
}

async function execute(cmd, ctx, rawArgs) {
  const trackedCtx = trackReplies(ctx);
  const args = (rawArgs || '').trim();

  if (args.length > config.maxQueryLength) {
    return trackedCtx.reply(format.texts.tooLong(config.maxQueryLength));
  }

  // Espera entre usos para los comandos que gastan cuota de YouTube
  if (cmd.usesQuota && args) {
    const userId = ctx.from?.id;
    const now = Date.now();
    if (now - (lastQuotaUse.get(userId) || 0) < config.userCooldownMs) {
      return trackedCtx.reply(format.texts.cooldown);
    }
    lastQuotaUse.set(userId, now);
  }

  try {
    await cmd.run(trackedCtx, args, { ...tools, clearBotMessages });
  } catch (err) {
    console.error(`[/${cmd.name}]`, args, err);
    if (err instanceof YouTubeError && ['quotaExceeded', 'dailyLimitExceeded'].includes(err.reason)) {
      return trackedCtx.reply(format.texts.quotaExceeded);
    }
    return trackedCtx.reply(format.texts.genericError);
  }
}

export function registerCommands(bot) {
  validate(commands);

  for (const cmd of commands) {
    bot.command(cmd.name, (ctx) => execute(cmd, ctx, ctx.match));
  }

  const fallback = commands.find((c) => c.name === defaultCommand);
  if (defaultCommand && !fallback) {
    throw new Error(`defaultCommand "${defaultCommand}" no está en la lista de comandos`);
  }

  bot.on('message:text', (ctx) => {
    const trackedCtx = trackReplies(ctx);
    if (ctx.message.text.startsWith('/')) {
      return trackedCtx.reply(format.texts.unknownCommand);
    }
    if (fallback) return execute(fallback, trackedCtx, ctx.message.text);
    return trackedCtx.reply(format.texts.invalidCommand, { parse_mode: 'HTML' });
  });

  // Callback queries para botones de canal (Videos, Recientes)
  bot.on('callback_query:data', async (ctx) => {
    const data = ctx.callbackQuery.data;
    console.log('[callback_query] data:', data);
    const [action, channelId] = data.split(':');

    if ((action === 'videos' || action === 'recientes') && channelId) {
      await ctx.answerCallbackQuery({ text: action === 'videos' ? 'Cargando videos...' : 'Cargando recientes...' });

      try {
        console.log('[callback_query] searching channel:', channelId, 'action:', action);
        const isVideos = action === 'videos';
        const videos = await youtube.searchChannelVideos(channelId, {
          maxResults: isVideos ? 20 : 5,
          order: isVideos ? 'relevance' : 'date',
        });
        console.log('[callback_query] found videos:', videos.length);

        if (!videos.length) {
          try {
            await ctx.editMessageText('😕 No hay videos en este canal.', { parse_mode: 'HTML' });
          } catch {
            await ctx.reply('😕 No hay videos en este canal.', { parse_mode: 'HTML' });
          }
          return;
        }

        const formatVideos = videos.map((v, i) => format.formatVideo(v, i)).join('\n\n');
        const text = `${isVideos ? '🎬 Videos' : '📋 Últimos 5'} del canal:\n\n${formatVideos}`;

        const webAppUrl = process.env.WEBAPP_URL;
        const keyboard = {
          inline_keyboard: videos.map((v) => [{
            text: `▶️ ${v.title.slice(0, 50)}`,
            web_app: { url: `${webAppUrl}/player.html?v=${v.id}` }
          }]),
        };

        const options = {
          parse_mode: 'HTML',
          ...(webAppUrl && { reply_markup: keyboard }),
        };

        let edited = false;
        if (ctx.callbackQuery.message.photo?.length > 0) {
          try {
            await ctx.editMessageCaption(text, options);
            edited = true;
          } catch (e) {
            console.log('[callback_query] editMessageCaption failed:', e.message);
          }
        } else {
          try {
            await ctx.editMessageText(text, options);
            edited = true;
          } catch (e) {
            console.log('[callback_query] editMessageText failed:', e.message);
          }
        }

        if (!edited) {
          await ctx.reply(text, options);
        }
      } catch (err) {
        console.error('[callback_query]', err);
        await ctx.answerCallbackQuery({ text: '⚠️ Error al cargar videos', show_alert: true });
      }
    }
  });

  return commands;
}

// Lista para el menú de Telegram (lo que aparece al escribir "/")
export function menuCommands() {
  return commands
    .filter((c) => c.showInMenu !== false)
    .map((c) => ({ command: c.name, description: c.description || c.name }));
}

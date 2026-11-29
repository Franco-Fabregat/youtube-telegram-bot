import { config } from '../config.js';
import * as format from '../formatters/messages.js';
import * as youtube from '../youtube/client.js';
import { YouTubeError } from '../youtube/client.js';

export function registerInlineChannelSearch(bot) {
  bot.on('inline_query', async (ctx) => {
    const inlineQuery = ctx.inlineQuery.query.trim();
    const match = /^\/?buscar_canal(?:\s+([\s\S]*))?$/i.exec(inlineQuery);
    const query = (match ? match[1] : inlineQuery)?.trim();

    if (!query) {
      return ctx.answerInlineQuery([], { cache_time: 1, is_personal: true });
    }

    if (query.length > config.maxQueryLength) {
      const message = format.texts.tooLong(config.maxQueryLength);
      return ctx.answerInlineQuery([{
        type: 'article',
        id: 'query-too-long',
        title: message,
        input_message_content: { message_text: message },
      }], { cache_time: 1, is_personal: true });
    }

    try {
      const channels = await youtube.searchChannels(query);
      const results = channels.map((channel) => (
        format.formatChannelInlineResult(channel, ctx.me.username)
      ));
      return ctx.answerInlineQuery(results, { cache_time: 300, is_personal: false });
    } catch (error) {
      console.error(`[inline /buscar_canal] ${query}`, error);
      const message = error instanceof YouTubeError &&
        ['quotaExceeded', 'dailyLimitExceeded'].includes(error.reason)
        ? format.texts.quotaExceeded
        : format.texts.genericError;

      return ctx.answerInlineQuery([{
        type: 'article',
        id: 'youtube-search-error',
        title: message,
        description: 'Seleccioná para enviar este aviso al chat.',
        input_message_content: { message_text: message },
      }], { cache_time: 0, is_personal: true });
    }
  });
}

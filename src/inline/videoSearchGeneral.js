import { config } from '../config.js';
import * as format from '../formatters/messages.js';
import * as youtube from '../youtube/client.js';
import { YouTubeError } from '../youtube/client.js';

// Regex: /buscar: query
const VIDEO_SEARCH_QUERY = /^\/buscar:\s*(.+)$/i;

export function registerInlineVideoSearchGeneral(bot) {
  bot.on('inline_query', async (ctx) => {
    const query = ctx.inlineQuery.query.trim();
    
    // Solo manejar queries que empiecen con "/buscar:"
    const match = query.match(VIDEO_SEARCH_QUERY);
    if (!match) return;

    // Excluir formato de búsqueda en canal: /buscar - canal = UCxxx: query
    if (query.match(/^\/buscar\s*-\s*canal\s*=/i)) {
      return; // Lo maneja videoSearch.js
    }

    const searchQuery = match[1].trim();

    if (!searchQuery) {
      return ctx.answerInlineQuery([], { cache_time: 1, is_personal: true });
    }

    if (searchQuery.length > config.maxQueryLength) {
      const message = format.texts.tooLong(config.maxQueryLength);
      return ctx.answerInlineQuery([{
        type: 'article',
        id: 'query-too-long',
        title: message,
        input_message_content: { message_text: message },
      }], { cache_time: 1, is_personal: true });
    }

    try {
      const videos = await youtube.searchVideos(searchQuery);

      if (!videos.length) {
        return ctx.answerInlineQuery([{
          type: 'article',
          id: 'no-videos',
          title: `😕 No encontré videos para "${searchQuery}"`,
          input_message_content: { message_text: `😕 No encontré videos para "${searchQuery}"` },
        }], { cache_time: 10, is_personal: true });
      }

      const results = videos.slice(0, 20).map((video) => ({
        type: 'article',
        id: video.id,
        title: video.title,
        description: `${video.channel} · ${format.formatViews(video.views) || 'Sin vistas'} · ${format.formatDate(video.publishedAt)}`,
        thumb_url: `https://img.youtube.com/vi/${video.id}/hqdefault.jpg`,
        input_message_content: {
          message_text: `/ver_video@${ctx.me.username} ${video.id}`,
        },
      }));

      return ctx.answerInlineQuery(results, { cache_time: 0, is_personal: true });
    } catch (error) {
      console.error(`[inline videoSearchGeneral] ${query}`, error);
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
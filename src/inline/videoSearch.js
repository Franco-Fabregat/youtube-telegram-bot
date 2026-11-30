import { config } from '../config.js';
import * as format from '../formatters/messages.js';
import * as youtube from '../youtube/client.js';
import { YouTubeError } from '../youtube/client.js';

// Regex más permisiva: acepta "buscar canal:UCxxxxxx" con o sin query adicional
const CHANNEL_VIDEO_QUERY = /^buscar\s+canal:([A-Za-z0-9_-]{24})\b\s*(.*)$/i;

export function registerInlineVideoSearch(bot) {
  bot.on('inline_query', async (ctx) => {
    const query = ctx.inlineQuery.query.trim();
    console.log('[inline videoSearch] query:', query);
    const match = query.match(CHANNEL_VIDEO_QUERY);

    if (!match) {
      console.log('[inline videoSearch] no match');
      return;
    }

    const [, channelId, searchQuery] = match;

    if (searchQuery && searchQuery.length > config.maxQueryLength) {
      const message = format.texts.tooLong(config.maxQueryLength);
      return ctx.answerInlineQuery([{
        type: 'article',
        id: 'query-too-long',
        title: message,
        input_message_content: { message_text: message },
      }], { cache_time: 1, is_personal: true });
    }

    try {
      const videos = await youtube.searchChannelVideos(channelId, {
        maxResults: 50,
        order: 'relevance',
      });

      if (!videos.length) {
        return ctx.answerInlineQuery([{
          type: 'article',
          id: 'no-videos',
          title: '😕 No hay videos en este canal',
          input_message_content: { message_text: '😕 No hay videos en este canal' },
        }], { cache_time: 10, is_personal: true });
      }

      // Filtrar por query si existe
      let filtered = videos;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        filtered = videos.filter(v => v.title.toLowerCase().includes(q));
      }

      const results = filtered.slice(0, 20).map((video) => ({
        type: 'article',
        id: video.id,
        title: video.title,
        description: `${video.channel} · ${format.formatViews(video.views) || 'Sin vistas'} · ${format.formatDate(video.publishedAt)}`,
        thumb_url: `https://img.youtube.com/vi/${video.id}/hqdefault.jpg`,
        input_message_content: {
          message_text: `/ver_video@${ctx.me.username} ${video.id}`,
        },
      }));

      // cache_time: 0 en dev, 10 en prod para que los filtros se sientan instantáneos
      const isDev = process.env.NODE_ENV !== 'production';
      return ctx.answerInlineQuery(results, { cache_time: isDev ? 0 : 10, is_personal: true });
    } catch (error) {
      console.error(`[inline videoSearch] ${query}`, error);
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
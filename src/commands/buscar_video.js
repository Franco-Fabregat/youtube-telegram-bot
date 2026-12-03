// Comando: /buscar_video - Buscar videos en YouTube
// Soporta: texto libre, URL de YouTube, "canal:UCxxxxxx query"

export default {
  name: "buscar_video",
  description: "Buscar videos en YouTube (texto, URL o canal:UCxxx query)",
  usesQuota: true,

  async run(ctx, args, { youtube, format, texts }) {
    if (!args) return ctx.reply(texts.emptyVideoQuery, { parse_mode: "HTML", reply_markup: format.inlineVideoSearchKeyboard });

    await ctx.replyWithChatAction("typing");

    // 1. Detectar URL de YouTube (youtu.be/ID o youtube.com/watch?v=ID)
    const urlMatch = args.match(/(?:youtu\.be\/|youtube\.com\/watch\?v=)([A-Za-z0-9_-]{11})/);
    let videos;

    if (urlMatch) {
      // Es una URL directa → buscar ese video específico
      const videoId = urlMatch[1];
      try {
        const details = await youtube.callApi('videos', {
          part: 'snippet,contentDetails,statistics',
          id: videoId,
        });
        const video = details?.items?.[0];
        if (video) {
          videos = [{
            id: video.id,
            title: video.snippet.title,
            channel: video.snippet.channelTitle,
            publishedAt: video.snippet.publishedAt,
            duration: video.contentDetails?.duration,
            liveStatus: video.snippet.liveBroadcastContent,
            views: video.statistics?.viewCount ? Number(video.statistics.viewCount) : null,
            url: `https://www.youtube.com/watch?v=${video.id}`,
          }];
        } else {
          videos = [];
        }
      } catch {
        videos = [];
      }
    } else {
      // 2. Detectar búsqueda dentro de canal: "canal:UCxxxxxx query"
      const canalMatch = args.match(/^canal:([A-Za-z0-9_-]{24})\s*(.*)$/);

      if (canalMatch) {
        const [, channelId, query] = canalMatch;
        videos = await youtube.searchChannelVideos(channelId, {
          maxResults: 20,
          order: 'relevance',
        });
        if (query) {
          const q = query.toLowerCase();
          videos = videos.filter(v => v.title.toLowerCase().includes(q));
        }
      } else {
        // 3. Búsqueda normal por texto (solo videos)
        videos = await youtube.searchVideos(args);
      }
    }

    if (!videos.length) {
      return ctx.reply(texts.noVideoResults(args), { parse_mode: "HTML", reply_markup: format.inlineVideoSearchKeyboard });
    }

    const webAppUrl = process.env.WEBAPP_URL;

    for (let i = 0; i < videos.length; i++) {
      const video = videos[i];
      const isFirst = i === 0;

      const options = {
        parse_mode: "HTML",
        ...(isFirst && { link_preview_options: { url: video.url, prefer_large_media: true } }),
        ...(webAppUrl && {
          reply_markup: {
            inline_keyboard: [[
              { text: "▶️ Ver video", web_app: { url: `${webAppUrl}/player.html?v=${video.id}` } }
            ]],
          },
        }),
      };

      await ctx.reply(format.formatVideo(video, i), options);
    }
  },
};
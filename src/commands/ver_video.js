const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

export default {
  name: 'ver_video',
  description: 'Ver video de YouTube (interno para inline)',
  showInMenu: false,
  showInHelp: false,
  usesQuota: false,

  async run(ctx, args, { youtube, format, texts }) {
    if (!VIDEO_ID_PATTERN.test(args)) {
      return ctx.reply('❌ ID de video inválido');
    }

    await ctx.replyWithChatAction('typing');

    try {
      const details = await youtube.callApi?.('videos', {
        part: 'snippet,contentDetails,statistics',
        id: args,
      });

      // Si no hay callApi expuesta, buscar via searchVideos
      const video = details?.items?.[0];
      if (!video) {
        return ctx.reply('😕 Video no encontrado');
      }

      const videoData = {
        id: video.id,
        title: video.snippet.title,
        channel: video.snippet.channelTitle,
        publishedAt: video.snippet.publishedAt,
        duration: video.contentDetails?.duration,
        liveStatus: video.snippet.liveBroadcastContent,
        views: video.statistics?.viewCount ? Number(video.statistics.viewCount) : null,
        url: `https://www.youtube.com/watch?v=${video.id}`,
      };

      const webAppUrl = process.env.WEBAPP_URL;
      const keyboard = webAppUrl ? {
        inline_keyboard: [[
          { text: '▶️ Ver video', web_app: { url: `${webAppUrl}/player.html?v=${videoData.id}` } }
        ]],
      } : null;

      await ctx.reply(format.formatVideo(videoData, 0), {
        parse_mode: 'HTML',
        link_preview_options: { url: videoData.url, prefer_large_media: true },
        ...(keyboard && { reply_markup: keyboard }),
      });
    } catch (err) {
      console.error('[ver_video]', err);
      await ctx.reply(format.texts.genericError);
    }
  },
};
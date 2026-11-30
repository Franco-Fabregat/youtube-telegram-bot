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

      const video = details?.items?.[0];
      if (!video) {
        return ctx.reply('😕 Video no encontrado');
      }

      const channelId = video.snippet.channelId;
      const channelUrl = `https://www.youtube.com/channel/${channelId}`;
      const videoUrl = `https://www.youtube.com/watch?v=${video.id}`;

      const videoData = {
        id: video.id,
        title: video.snippet.title,
        channel: video.snippet.channelTitle,
        publishedAt: video.snippet.publishedAt,
        duration: video.contentDetails?.duration,
        liveStatus: video.snippet.liveBroadcastContent,
        views: video.statistics?.viewCount ? Number(video.statistics.viewCount) : null,
        url: videoUrl,
      };

      // Formatear tarjeta del video
      const caption = format.formatVideo(videoData, 0);

      // Botones: Ver video (YouTube), Compartir, Ir al canal
      const keyboard = {
        inline_keyboard: [
          [
            { text: '▶️ Ver video', url: videoUrl },
            { text: '🔗 Compartir', switch_inline_query: videoData.title }
          ],
          [
            { text: 'Ir al canal', url: channelUrl }
          ]
        ]
      };

      if (video.snippet.thumbnails?.high?.url) {
        await ctx.replyWithPhoto(video.snippet.thumbnails.high.url, {
          caption,
          parse_mode: 'HTML',
          reply_markup: keyboard,
        });
      } else {
        await ctx.reply(caption, {
          parse_mode: 'HTML',
          reply_markup: keyboard,
        });
      }
    } catch (err) {
      console.error('[ver_video]', err);
      await ctx.reply(format.texts.genericError);
    }
  },
};
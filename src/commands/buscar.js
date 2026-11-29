// Ejemplo completo de un comando que usa la API de YouTube.
// Podés cambiarle el nombre, borrarlo o usarlo de modelo para los tuyos.

export default {
  name: "buscar",
  description: "Buscar videos en YouTube",
  usesQuota: true,

  async run(ctx, args, { youtube, format, texts }) {
    if (!args) return ctx.reply(texts.emptyQuery, { parse_mode: "HTML", reply_markup: format.inlineSearchKeyboard });

    await ctx.replyWithChatAction("typing");
    const videos = await youtube.searchVideos(args);

    if (!videos.length) {
      return ctx.reply(texts.noResults(args), { parse_mode: "HTML", reply_markup: format.inlineSearchKeyboard });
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
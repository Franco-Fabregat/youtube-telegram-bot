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
    const firstVideo = videos[0];

    // Primer video: con botón Web App + link preview
    await ctx.reply(format.formatVideo(firstVideo, 0), {
      parse_mode: "HTML",
      link_preview_options: { url: firstVideo.url, prefer_large_media: true },
      ...(webAppUrl && {
        reply_markup: {
          inline_keyboard: [[
            { text: "▶️ Ver en Telegram", web_app: { url: `${webAppUrl}/player.html?v=${firstVideo.id}` } }
          ]],
        },
      }),
    });

    // Resto de videos: solo texto
    if (videos.length > 1) {
      const rest = videos.slice(1).map((v, i) => format.formatVideo(v, i + 1)).join("\n\n");
      await ctx.reply(rest, { parse_mode: "HTML" });
    }
  },
};

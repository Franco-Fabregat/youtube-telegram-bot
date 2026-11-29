const CHANNEL_ID_PATTERN = /^UC[\w-]{22}$/;

export default {
  name: 'ver_canal',
  description: 'Mostrar el canal seleccionado en la búsqueda',
  showInMenu: false,
  showInHelp: false,
  usesQuota: true,

  async run(ctx, args, { youtube, format, texts }) {
    if (!CHANNEL_ID_PATTERN.test(args)) {
      return ctx.reply(texts.invalidChannelId);
    }

    await ctx.replyWithChatAction('typing');
    const channel = await youtube.getChannelById(args);
    if (!channel) return ctx.reply(texts.channelNotFound);

    const options = {
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            { text: '🎬 Ver videos', switch_inline_query_current_chat: `buscar canal:${channel.id}` },
            { text: '📋 Recientes', switch_inline_query_current_chat: `buscar canal:${channel.id} recientes` }
          ],
          [
            { text: '🔗 Compartir', switch_inline_query: channel.title },
            { text: 'Ir al canal', url: channel.url }
          ]
        ]
      },
    };
    const caption = format.formatChannelCard(channel);

    if (channel.thumbnail) {
      await ctx.replyWithPhoto(channel.thumbnail, { caption, ...options });
    } else {
      await ctx.reply(caption, options);
    }
  },
};

export default {
  name: 'buscar_canal',
  description: 'Buscar canales de YouTube; permite búsqueda progresiva en modo inline',
  usesQuota: true,

  async run(ctx, args, { youtube, format, texts }) {
    if (!args) {
      return ctx.reply(texts.emptyChannelQuery, {
        parse_mode: 'HTML',
        reply_markup: format.inlineChannelSearchKeyboard,
      });
    }

    await ctx.replyWithChatAction('typing');
    const channels = await youtube.searchChannels(args);

    if (!channels.length) {
      return ctx.reply(texts.noChannelResults(args), {
        parse_mode: 'HTML',
        reply_markup: format.inlineChannelSearchKeyboard,
      });
    }

    for (const channel of channels) {
      const caption = format.formatChannelCard(channel);

      if (channel.thumbnail) {
        await ctx.replyWithPhoto(channel.thumbnail, { caption, parse_mode: 'HTML' });
      } else {
        await ctx.reply(caption, { parse_mode: 'HTML' });
      }
    }
  },
};

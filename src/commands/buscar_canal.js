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
      const keyboard = {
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
      };

      if (channel.thumbnail) {
        await ctx.replyWithPhoto(channel.thumbnail, { caption, parse_mode: 'HTML', reply_markup: keyboard });
      } else {
        await ctx.reply(caption, { parse_mode: 'HTML', reply_markup: keyboard });
      }
    }
  },
};

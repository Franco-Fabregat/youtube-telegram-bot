export default {
  name: 'start',
  description: 'Iniciar el bot',
  showInMenu: false, // /start no hace falta en el menú

  async run(ctx, args, { texts, format }) {
    await ctx.reply(texts.start, {
      parse_mode: 'HTML',
      reply_markup: format.inlineSearchKeyboard,
    });
  },
};

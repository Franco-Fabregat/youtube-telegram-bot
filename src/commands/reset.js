export default {
  name: 'reset',
  description: 'Borrar los mensajes enviados por el bot',

  async run(ctx, args, { clearBotMessages }) {
    const { failed, expired } = await clearBotMessages(ctx);
    if (failed === 0 && expired === 0) return;

    const details = [];
    if (failed) details.push(`${failed} mensaje(s) no se pudieron borrar.`);
    if (expired) details.push(`${expired} mensaje(s) superaban el límite de 48 horas.`);

    await ctx.reply(`⚠️ El reset fue parcial. ${details.join(' ')}`);
  },
};

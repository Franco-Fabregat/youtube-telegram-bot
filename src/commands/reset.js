export default {
  name: 'reset',
  description: 'Borrar los mensajes enviados por el bot',

  async run(ctx, args, { clearBotMessages }) {
    const { deleted, failed, expired } = await clearBotMessages(ctx);

    if (deleted === 0 && failed === 0 && expired === 0) {
      return ctx.reply('🧹 No hay mensajes del bot para borrar en este chat.');
    }

    const details = [];
    if (deleted) details.push(`${deleted} mensaje(s) borrado(s).`);
    if (failed) details.push(`${failed} mensaje(s) no se pudieron borrar.`);
    if (expired) details.push(`${expired} mensaje(s) superaban el límite de 48 horas.`);

    await ctx.reply(`✅ Reset completado. ${details.join(' ')}`);
  },
};
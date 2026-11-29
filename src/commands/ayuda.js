export default {
  name: 'ayuda',
  description: 'Ver todos los comandos',

  async run(ctx, args, { commands, format }) {
    const commandList = commands
      .filter((command) => command.showInHelp !== false)
      .map((command) => (
        `<code>/${command.name}</code> — ${format.escapeHtml(command.description || 'Sin descripción')}`
      ))
      .join('\n');

    await ctx.reply(
      `📚 <b>Comandos disponibles</b>\n\n${commandList}` +
      '\n\nPara buscar canales mientras escribís: ' +
      '<code>@NombreDelBot nombre</code> (modo inline habilitado en @BotFather).',
      {
        parse_mode: 'HTML',
        reply_markup: format.inlineChannelSearchKeyboard,
      },
    );
  },
};

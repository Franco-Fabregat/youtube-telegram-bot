// ─────────────────────────────────────────────────────────────
// PLANTILLA PARA UN COMANDO NUEVO
// 1. Copiá este archivo con el nombre de tu comando (ej: tendencias.js)
// 2. Completá name, description y run
// 3. Agregalo a la lista en src/commands/index.js
// ─────────────────────────────────────────────────────────────

export default {
  // Lo que el usuario escribe después de la barra: /mi_comando
  // (solo minúsculas, números y guion bajo, como pide Telegram)
  name: 'mi_comando',

  // Texto que aparece en el menú de comandos de Telegram
  description: 'Qué hace este comando',

  // Si es true, el usuario espera unos segundos entre usos.
  // Ponelo en true en los comandos que llaman a la API de YouTube (cuidan la cuota).
  usesQuota: false,

  /**
   * Se ejecuta cuando alguien manda el comando.
   * @param ctx   contexto de grammY: ctx.reply(...), ctx.from, ctx.chat, etc.
   * @param args  texto que vino después del comando ("/mi_comando hola" → "hola")
   * @param tools herramientas compartidas: { youtube, format, texts, commands, clearBotMessages }
   */
  async run(ctx, args, tools) {
    await ctx.reply(`Recibí: ${tools.format.escapeHtml(args) || '(nada)'}`, { parse_mode: 'HTML' });
  },
};

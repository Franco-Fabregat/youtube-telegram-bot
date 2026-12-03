import { Bot } from 'grammy';
import { config } from './config.js';
import { registerCommands, menuCommands } from './router.js';
import { registerInlineChannelSearch } from './inline/channelSearch.js';
import { registerInlineVideoSearch } from './inline/videoSearch.js';
import { registerInlineVideoSearchGeneral } from './inline/videoSearchGeneral.js';

const bot = new Bot(config.telegramToken);

const commands = registerCommands(bot);
registerInlineChannelSearch(bot);
registerInlineVideoSearch(bot);
registerInlineVideoSearchGeneral(bot);

// Errores no capturados dentro de los handlers
bot.catch((err) => {
  console.error(`Error procesando update ${err.ctx?.update?.update_id}:`, err.error);
});

// Menú de comandos de Telegram. Si ya lo configuraste a mano en @BotFather,
// poné SYNC_COMMAND_MENU=false en el .env para que el programa no lo pise.
if (config.syncCommandMenu) {
  await bot.api.setMyCommands(menuCommands());
}

// Long polling: ideal para desarrollo local (no requiere URL pública)
bot.start({
  onStart: (info) => {
    console.log(`✅ Bot @${info.username} escuchando (long polling)`);
    console.log(`   Comandos: ${commands.map((c) => '/' + c.name).join(', ')}`);
  },
});

// Cierre limpio con Ctrl+C
const stop = () => bot.stop();
process.once('SIGINT', stop);
process.once('SIGTERM', stop);

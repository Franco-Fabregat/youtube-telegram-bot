import 'dotenv/config';

const required = ['TELEGRAM_TOKEN', 'YOUTUBE_API_KEY'];
const missing = required.filter((name) => !process.env[name]);

if (missing.length) {
  console.error(`Faltan variables de entorno: ${missing.join(', ')}. Revisá tu archivo .env`);
  process.exit(1);
}

export const config = {
  telegramToken: process.env.TELEGRAM_TOKEN,
  youtubeApiKey: process.env.YOUTUBE_API_KEY,
  maxResults: Math.min(Number(process.env.MAX_RESULTS) || 5, 10),
  regionCode: process.env.REGION_CODE || 'UY',
  language: process.env.LANGUAGE || 'es',
  cacheTtlMs: 10 * 60 * 1000, // 10 minutos
  userCooldownMs: 3000,       // tiempo mínimo entre búsquedas por usuario
  maxQueryLength: 200,
  syncCommandMenu: process.env.SYNC_COMMAND_MENU !== 'false',
};

// ─────────────────────────────────────────────────────────────
// LISTA DE COMANDOS DEL BOT
// Para agregar uno: creá el archivo (copiando _plantilla.js),
// importalo acá y sumalo al array.
// ─────────────────────────────────────────────────────────────

import start from './start.js';
import buscarVideo from './buscar_video.js';
import buscarCanal from './buscar_canal.js';
import ayuda from './ayuda.js';
import reset from './reset.js';
import verCanal from './ver_canal.js';
import verVideo from './ver_video.js';

export const commands = [
  start,
  buscarVideo,
  buscarCanal,
  ayuda,
  reset,
  verCanal,
  verVideo,
];

export const defaultCommand = null;
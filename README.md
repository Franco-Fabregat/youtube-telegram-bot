# youtube-telegram-bot

Base del gateway entre la YouTube Data API v3 y un bot de Telegram. Vos definís los comandos; la base se encarga de conectar con Telegram, llamar a YouTube, cuidar la cuota y manejar errores.

## 1. Lo que tenés que conseguir

| Variable en `.env` | Dónde se saca |
|---|---|
| `TELEGRAM_TOKEN` | @BotFather → `/newbot` (o `/token` si el bot ya existe). Es el **token** completo (`123456:ABC...`), no solo el ID del bot. |
| `YOUTUBE_API_KEY` | Google Cloud Console → proyecto → habilitar *YouTube Data API v3* → Credenciales → Crear credenciales → Clave de API. |

## 2. Arrancar en local

```bash
npm install
npm run dev                # frontend Vite en http://localhost:5173
```

Para arrancar el bot en otra terminal, configurá `TELEGRAM_TOKEN` y `YOUTUBE_API_KEY` en `.env` y ejecutá:

```bash
npm run bot:dev            # reinicia el bot al guardar
```

Para generar y previsualizar la compilación del frontend:

```bash
npm run build
npm run preview
```

## 3. Agregar tus comandos

Todo pasa en `src/commands/`:

1. Copiá `_plantilla.js` como `tu_comando.js`.
2. Completá `name`, `description` y la función `run(ctx, args, tools)`.
3. Importalo en `src/commands/index.js` y agregalo al array `commands`.

Para buscar canales desde Telegram, usá `/buscar_canal Somos los Pichy Boys`.
Cada resultado es una tarjeta con el logo, la descripción y el botón **Ir al canal**,
que abre el canal en YouTube. El comando funciona con cualquier nombre de canal.
Al tocar un comando del menú, el comportamiento depende de la aplicación de Telegram;
el bot no puede controlar si se envía o se inserta en el campo de texto.
Los botones **Buscar canal** que aparecen en `/start`, `/ayuda` y en la respuesta
de `/buscar_canal` sí insertan `@NombreDelBot buscar_canal` en el campo actual sin
enviarlo; después podés completar la consulta.

Usá `/ayuda` para ver la lista de comandos y sus descripciones. La lista se genera
desde los comandos registrados, así que al agregar uno alcanza con definir su
`description` en el archivo del comando e incluirlo en `src/commands/index.js`.

### Búsqueda progresiva de canales

Para obtener resultados mientras escribís, habilitá el modo inline con `/setinline`
en @BotFather y configurá un texto de sugerencia, por ejemplo `buscar_canal nombre`.
Después, en cualquier chat escribí `@NombreDelBot s` o
`@NombreDelBot buscar_canal s`; al agregar letras (`so`, `som`...), Telegram
actualizará las sugerencias. Al elegir un canal, Telegram envía una petición interna
`/ver_canal@NombreDelBot <id>` y el bot responde con la tarjeta, el logo, la
descripción y el botón **Ir al canal**; la sugerencia no es la respuesta final.
El comando `/buscar_canal` normal sigue procesándose después de enviarlo. Cada prefijo nuevo puede
consumir unas 101 unidades de cuota; las consultas repetidas se guardan en caché
durante 10 minutos.

`/reset` borra los mensajes enviados por el bot desde el último inicio del proceso
(hasta el límite de 48 horas de Telegram); no borra mensajes del usuario ni mensajes
anteriores al último inicio.

Dentro de `run` tenés:
- `ctx`: el contexto de grammY (`ctx.reply(...)`, `ctx.from`, `ctx.chat`…)
- `args`: lo que el usuario escribió después del comando
- `tools.youtube`: el cliente de la API (hoy tiene `searchVideos(texto)`)
- `tools.format`: helpers para armar mensajes (`escapeHtml`, `formatDuration`, `formatSearchResults`…)
- `tools.texts`: los mensajes fijos del bot
- `tools.commands`: lista usada por `/ayuda` para mostrar las descripciones registradas

No hace falta envolver `run` en try/catch: si algo falla, la base responde con un mensaje de error (o avisa si se agotó la cuota) y lo registra en consola. Si el comando llama a YouTube, poné `usesQuota: true` para que se aplique la espera entre usos.

`/buscar`, `/buscar_canal`, `/ayuda`, `/reset` y `/start` vienen como ejemplo: modificalos o borralos.
Las búsquedas requieren un comando al inicio del mensaje; el texto sin comando se rechaza.

### Menú de comandos

Al arrancar, el programa publica en Telegram el menú con los comandos de la lista. Si preferís manejarlo a mano en @BotFather (`/setcommands`), poné `SYNC_COMMAND_MENU=false` en el `.env` para que no lo pise.

## Estructura

```
src/
├── index.js               arranque (long polling)
├── config.js              variables de entorno y límites
├── router.js              conecta los comandos con Telegram (no hace falta tocarlo)
├── inline/
│   └── channelSearch.js   búsqueda progresiva en modo inline
├── commands/              ← tus comandos
│   ├── index.js           lista de comandos activos
│   ├── _plantilla.js      modelo para copiar
│   ├── start.js
│   ├── buscar.js
│   ├── buscar_canal.js
│   ├── ayuda.js
│   ├── reset.js
│   └── ver_canal.js        comando interno para responder a selecciones inline
├── youtube/client.js      llamadas a la API, errores, caché
├── formatters/messages.js datos de YouTube → mensajes HTML de Telegram
└── cache/memory.js        caché en memoria con expiración
```

## Cuota de la API

Cuota por defecto: 10.000 unidades/día. Buscar videos o canales cuesta ~101 unidades por búsqueda, unas **99 búsquedas por día**. Las búsquedas repetidas salen de caché por 10 minutos y cada usuario espera 3 s entre usos de comandos con `usesQuota: true`.

Costos de referencia si agregás funciones a `youtube/client.js`: `search` 100, `videos` / `channels` / `playlists` / `playlistItems` / `commentThreads` 1 cada una.

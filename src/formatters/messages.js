// Convierte los datos de YouTube en mensajes de Telegram (parse_mode: HTML)

export function escapeHtml(text = "") {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// "PT1H2M3S" -> "1:02:03", "PT4M5S" -> "4:05"
export function formatDuration(iso) {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso || "");
  if (!m) return null;
  const [, d = 0, h = 0, min = 0, s = 0] = m.map((x) => Number(x) || 0);
  const hours = Number(d) * 24 + Number(h);
  if (!hours && !min && !s) return null; // P0D: directos o estrenos
  const pad = (n) => String(n).padStart(2, "0");
  return hours ? `${hours}:${pad(min)}:${pad(s)}` : `${min}:${pad(s)}`;
}

export function formatViews(n) {
  if (n == null) return null;
  return new Intl.NumberFormat("es", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString("es-UY", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatVideo(video, index) {
  const meta = [];
  if (video.liveStatus === "live") meta.push("🔴 En vivo");
  else if (video.liveStatus === "upcoming") meta.push("⏳ Próximamente");
  else {
    const duration = formatDuration(video.duration);
    if (duration) meta.push(`⏱ ${duration}`);
  }
  const views = formatViews(video.views);
  if (views) meta.push(`👁 ${views}`);
  meta.push(`📅 ${formatDate(video.publishedAt)}`);

  return [
    `<b>${index + 1}. <a href="${video.url}">${escapeHtml(video.title)}</a></b>`,
    `📺 ${escapeHtml(video.channel)}`,
    meta.join("  ·  "),
  ].join("\n");
}

export function formatSearchResults(query, videos) {
  const header = `🔎 Resultados para <b>${escapeHtml(query)}</b>:`;
  return [header, ...videos.map(formatVideo)].join("\n\n");
}

function truncateEscaped(text, maxLength) {
  const escapedCharacters = Array.from(String(text), escapeHtml);
  const escapedText = escapedCharacters.join("");
  if (escapedText.length <= maxLength) return escapedText;

  const budget = Math.max(0, maxLength - 1);
  let result = "";
  for (const character of escapedCharacters) {
    if (result.length + character.length > budget) break;
    result += character;
  }
  return maxLength > 0 ? `${result}…` : "";
}

export function formatChannelCard(channel) {
  const title = escapeHtml(channel.title || "Canal de YouTube");
  const description =
    channel.description?.trim() || "Este canal no tiene descripción.";
  const header = `<b>${title}</b>\n\n`;
  return (
    header + truncateEscaped(description, Math.max(0, 1024 - header.length))
  );
}

function truncateText(text, maxLength) {
  const characters = Array.from(String(text));
  if (characters.length <= maxLength) return characters.join("");
  return `${characters.slice(0, maxLength - 1).join("")}…`;
}

export function formatChannelInlineResult(channel, botUsername) {
  const title = channel.title || "Canal de YouTube";
  const description =
    channel.description?.trim() || "Este canal no tiene descripción.";
  const target = botUsername ? `@${botUsername}` : "";

  return {
    type: "article",
    id: channel.id,
    title,
    description: truncateText(description, 200),
    ...(channel.thumbnail ? { thumbnail_url: channel.thumbnail } : {}),
    input_message_content: {
      message_text: `/ver_canal${target} ${channel.id}`,
    },
  };
}

export const inlineSearchKeyboard = {
  inline_keyboard: [
    [
      {
        text: "🔎 Buscar canal",
        switch_inline_query_current_chat: "/buscar_canal: ",
      },
      {
        text: " 📹Buscar Video",
        switch_inline_query_current_chat: "/buscar: ",
      },
    ],
  ],
};

export const inlineVideoSearchKeyboard = {
  inline_keyboard: [
    [
      {
        text: " 📹Buscar Video",
        switch_inline_query_current_chat: "/buscar: ",
      },
    ],
  ],
};

export const inlineChannelSearchKeyboard = {
  inline_keyboard: [
    [
      {
        text: "🔎 Buscar canal",
        switch_inline_query_current_chat: "/buscar_canal: ",
      },
    ],
  ],
};

export const texts = {
  start:
    "👋 ¡Hola! Soy tu buscador de YouTube.\n\n" +
    "Buscá videos o canales con estos comandos:\n" +
    "<code>/buscar_video</code>\n" +
    "<code>/buscar_canal</code>\n\n" +
    "Usá <code>/ayuda</code> para ver todos los comandos.\n" +
    "Agregaremos más funciones pronto!\n",

  emptyQuery:
    "✏️ Decime qué buscar. Ejemplo: \n<code>/buscar_video tutorial node.js</code>",
  emptyVideoQuery:
    "✏️ Decime qué video buscar. Ejemplo: \n<code>/buscar_video tutorial node.js</code>\n<code>/buscar_video canal:UCxxx query</code>\n<code>/buscar_video https://youtu.be/VIDEO_ID</code>",
  tooLong: (max) => `✂️ La búsqueda es muy larga (máximo ${max} caracteres).`,
  noResults: (q) => `😕 No encontré videos para <b>${escapeHtml(q)}</b>.`,
  noVideoResults: (q) => `😕 No encontré videos para <b>${escapeHtml(q)}</b>.`,
  emptyChannelQuery:
    "✏️ Decime qué canal buscar. Ejemplo: \n<code>/buscar_canal Somos los Pichy Boys</code>",
  noChannelResults: (q) =>
    `😕 No encontré canales para <b>${escapeHtml(q)}</b>.`,
  invalidChannelId:
    "❌ No pude identificar el canal seleccionado. Volvé a buscarlo.",
  channelNotFound: "😕 No encontré el canal seleccionado en YouTube.",
  invalidCommand:
    "❌ Mensaje inválido. Iniciá con <code>/buscar_video</code> para videos o " +
    "<code>/buscar_canal</code> para canales.",
  unknownCommand: "🤔 No conozco ese comando. Escribí / para ver la lista.",
  cooldown: "⏳ Esperá un momento antes de hacer otra búsqueda.",
  quotaExceeded:
    "🚫 Se agotó la cuota diaria de YouTube. Probá de nuevo mañana.",
  genericError:
    "⚠️ Hubo un problema al buscar en YouTube. Probá de nuevo en un rato.",
};

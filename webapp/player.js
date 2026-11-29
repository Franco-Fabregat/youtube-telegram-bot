// YouTube IFrame Player para Telegram Web App
// Recibe video_id por URL: ?v=VIDEO_ID

let player;
let currentVideoId = null;

function getVideoIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('v');
}

function onYouTubeIframeAPIReady() {
  const videoId = getVideoIdFromUrl();
  if (!videoId) {
    showError('No se especificó video. Usa ?v=VIDEO_ID');
    return;
  }
  currentVideoId = videoId;
  loadPlayer(videoId);
}

function loadPlayer(videoId) {
  document.getElementById('loading').style.display = 'flex';
  document.getElementById('error').style.display = 'none';
  document.getElementById('info').style.display = 'none';

  player = new YT.Player('player', {
    height: '100%',
    width: '100%',
    videoId,
    playerVars: {
      autoplay: 1,
      playsinline: 1,
      modestbranding: 1,
      rel: 0,
      enablejsapi: 1,
      origin: window.location.origin,
    },
    events: {
      onReady: onPlayerReady,
      onStateChange: onPlayerStateChange,
      onError: onPlayerError,
    },
  });
}

function onPlayerReady(event) {
  document.getElementById('loading').style.display = 'none';
  document.getElementById('info').style.display = 'block';
  // Intentar obtener info del video
  fetchVideoInfo(currentVideoId);
}

function onPlayerStateChange(event) {
  // Opcional: manejar estados (play, pause, ended, etc.)
}

function onPlayerError(event) {
  document.getElementById('loading').style.display = 'none';
  const errors = {
    2: 'Parámetro de video inválido',
    5: 'Error del reproductor HTML5',
    100: 'Video no encontrado',
    101: 'Video no permite reproducción embebida',
    150: 'Video no permite reproducción embebida',
  };
  showError(errors[event.data] || `Error del reproductor (${event.data})`);
}

function showError(message) {
  document.getElementById('loading').style.display = 'none';
  document.getElementById('player').style.display = 'none';
  const el = document.getElementById('error');
  el.textContent = message;
  el.style.display = 'block';
}

async function fetchVideoInfo(videoId) {
  try {
    // Usar oEmbed de YouTube (sin API key, público)
    const res = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
    if (res.ok) {
      const data = await res.json();
      document.getElementById('videoTitle').textContent = data.title;
      document.getElementById('videoChannel').textContent = data.author_name;
    }
  } catch {
    // Silencioso: solo muestra título/canal si funciona
  }
}

// Exponer para debugging en consola del navegador
window.ytPlayer = {
  play: () => player?.playVideo(),
  pause: () => player?.pauseVideo(),
  getState: () => player?.getPlayerState(),
  getDuration: () => player?.getDuration(),
  getCurrentTime: () => player?.getCurrentTime(),
};
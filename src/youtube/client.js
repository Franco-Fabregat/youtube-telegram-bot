import { config } from '../config.js';
import { getCached, setCached } from '../cache/memory.js';

const API_BASE = 'https://www.googleapis.com/youtube/v3';

export class YouTubeError extends Error {
  constructor(message, { status, reason } = {}) {
    super(message);
    this.name = 'YouTubeError';
    this.status = status;
    this.reason = reason;
  }
}

export async function callApi(endpoint, params) {
  const url = new URL(`${API_BASE}/${endpoint}`);
  url.search = new URLSearchParams({ ...params, key: config.youtubeApiKey });

  let res;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  } catch (err) {
    throw new YouTubeError(`No se pudo conectar con YouTube: ${err.message}`);
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const reason = data?.error?.errors?.[0]?.reason;
    throw new YouTubeError(data?.error?.message || `HTTP ${res.status}`, {
      status: res.status,
      reason,
    });
  }
  return data;
}

/**
 * Busca videos y devuelve una lista normalizada con info básica.
 * Costo de cuota: search.list (100) + videos.list (1).
 */
export async function searchVideos(query) {
  const cacheKey = `search:${query.toLowerCase()}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const search = await callApi('search', {
    part: 'snippet',
    q: query,
    type: 'video',
    maxResults: config.maxResults,
    regionCode: config.regionCode,
    relevanceLanguage: config.language,
    safeSearch: 'moderate',
  });

  const ids = (search.items || []).map((item) => item.id.videoId).filter(Boolean);
  if (!ids.length) {
    setCached(cacheKey, [], config.cacheTtlMs);
    return [];
  }

  // search.list no trae duración ni vistas: se piden en una segunda llamada barata
  const details = await callApi('videos', {
    part: 'snippet,contentDetails,statistics',
    id: ids.join(','),
  });

  const byId = new Map((details.items || []).map((v) => [v.id, v]));

  const videos = ids
    .map((id) => byId.get(id))
    .filter(Boolean)
    .map((v) => ({
      id: v.id,
      title: v.snippet.title,
      channel: v.snippet.channelTitle,
      publishedAt: v.snippet.publishedAt,
      duration: v.contentDetails?.duration,
      liveStatus: v.snippet.liveBroadcastContent, // 'none' | 'live' | 'upcoming'
      views: v.statistics?.viewCount ? Number(v.statistics.viewCount) : null,
      url: `https://www.youtube.com/watch?v=${v.id}`,
    }));

  setCached(cacheKey, videos, config.cacheTtlMs);
  return videos;
}

function normalizeChannel(channel) {
  const snippet = channel.snippet || {};
  const thumbnails = snippet.thumbnails || {};

  return {
    id: channel.id,
    title: snippet.title || 'Canal de YouTube',
    description: snippet.description || '',
    thumbnail: thumbnails.high?.url || thumbnails.medium?.url || thumbnails.default?.url || null,
    url: `https://www.youtube.com/channel/${channel.id}`,
  };
}

/**
 * Busca canales y devuelve sus datos para mostrarlos en Telegram.
 * Costo de cuota: search.list (100) + channels.list (1).
 */
export async function searchChannels(query) {
  const cacheKey = `channel-search:${query.trim().toLowerCase()}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const search = await callApi('search', {
    part: 'snippet',
    q: query,
    type: 'channel',
    maxResults: config.maxResults,
    regionCode: config.regionCode,
    relevanceLanguage: config.language,
    safeSearch: 'moderate',
  });

  const ids = (search.items || []).map((item) => item.id?.channelId).filter(Boolean);
  if (!ids.length) {
    setCached(cacheKey, [], config.cacheTtlMs);
    return [];
  }

  const details = await callApi('channels', {
    part: 'snippet',
    id: ids.join(','),
  });
  const byId = new Map((details.items || []).map((channel) => [channel.id, channel]));

  const channels = ids
    .map((id) => byId.get(id))
    .filter(Boolean)
    .map(normalizeChannel);

  setCached(cacheKey, channels, config.cacheTtlMs);
  for (const channel of channels) {
    setCached(`channel:${channel.id}`, channel, config.cacheTtlMs);
  }
  return channels;
}

export async function getChannelById(channelId) {
  const cacheKey = `channel:${channelId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const details = await callApi('channels', {
    part: 'snippet',
    id: channelId,
  });
  const channel = (details.items || []).find((item) => item.id === channelId);
  if (!channel) return null;

  const normalized = normalizeChannel(channel);
  setCached(cacheKey, normalized, config.cacheTtlMs);
  return normalized;
}

/**
 * Busca videos de un canal específico (para botones "Videos" y "Recientes").
 * Costo: search.list (100) + videos.list (1).
 */
export async function searchChannelVideos(channelId, options = {}) {
  const { maxResults = 10, order = 'relevance' } = options;
  const cacheKey = `channel-videos:${channelId}:${order}:${maxResults}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const search = await callApi('search', {
    part: 'snippet',
    channelId,
    type: 'video',
    maxResults,
    order, // 'date' | 'relevance' | 'viewCount' | 'rating' | 'title'
    safeSearch: 'moderate',
  });

  const ids = (search.items || []).map((item) => item.id.videoId).filter(Boolean);
  if (!ids.length) {
    setCached(cacheKey, [], config.cacheTtlMs);
    return [];
  }

  const details = await callApi('videos', {
    part: 'snippet,contentDetails,statistics',
    id: ids.join(','),
  });

  const byId = new Map((details.items || []).map((v) => [v.id, v]));

  const videos = ids
    .map((id) => byId.get(id))
    .filter(Boolean)
    .map((v) => ({
      id: v.id,
      title: v.snippet.title,
      channel: v.snippet.channelTitle,
      publishedAt: v.snippet.publishedAt,
      duration: v.contentDetails?.duration,
      liveStatus: v.snippet.liveBroadcastContent,
      views: v.statistics?.viewCount ? Number(v.statistics.viewCount) : null,
      url: `https://www.youtube.com/watch?v=${v.id}`,
    }));

  setCached(cacheKey, videos, config.cacheTtlMs);
  return videos;
}

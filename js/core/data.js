/**
 * Loads sample data from JSON and merges user-uploaded videos from localStorage.
 * Results are cached so pages don't refetch.
 */
import { getItem } from './store.js';
import { thumbFor, fallbackChannel } from './thumbs.js';

let cache = null;

async function fetchJson(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Failed to load ${path}: ${res.status}`);
  return res.json();
}

export async function loadData() {
  if (cache) return cache;
  let videos = [];
  let channels = [];
  try {
    const [v, c] = await Promise.all([fetchJson('data/videos.json'), fetchJson('data/channels.json')]);
    videos = Array.isArray(v?.videos) ? v.videos : [];
    channels = Array.isArray(c?.channels) ? c.channels : [];
  } catch (err) {
    console.error('[data] could not load JSON', err);
  }

  const uploaded = Array.isArray(getItem('uploaded')) ? getItem('uploaded') : [];
  const allVideos = [...uploaded.filter(v => v && v.id), ...videos].map(v => ({
    ...v,
    thumbnail: v.thumbnail || thumbFor(v)
  }));

  cache = { videos: allVideos, channels };
  return cache;
}

export function invalidateData() { cache = null; }

export function getVideo(data, id) {
  return data.videos.find(v => v.id === id) || null;
}

export function getChannel(data, id) {
  return data.channels.find(c => c.id === id) || fallbackChannel(id);
}

export function uploadedIds() {
  const list = getItem('uploaded');
  return Array.isArray(list) ? list.map(v => v.id) : [];
}
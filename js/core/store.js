/**
 * Safe localStorage wrapper. Never throws; falls back to defaults on corrupt data.
 */
const PREFIX = 'streamtube:';

const DEFAULTS = {
  likes: [],
  subscriptions: [],
  history: [],
  watchLater: [],
  playlists: [],
  comments: {},
  uploaded: [],
  theme: 'system',
  sidebarOpen: true
};

export function getItem(key) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw === null) return structuredClone(DEFAULTS[key]);
    const parsed = JSON.parse(raw);
    return parsed === null || parsed === undefined ? structuredClone(DEFAULTS[key]) : parsed;
  } catch (err) {
    console.warn('[store] corrupt value for', key, err);
    return structuredClone(DEFAULTS[key]);
  }
}

export function setItem(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn('[store] write failed for', key, err);
    return false;
  }
}

export function removeItem(key) {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch (err) {
    console.warn('[store] remove failed', err);
  }
}
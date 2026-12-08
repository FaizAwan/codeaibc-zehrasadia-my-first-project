/**
 * Thumbnails: YouTube videos use their real i.ytimg.com thumbnail.
 * Uploaded videos fall back to a generated SVG placeholder.
 */
import { channelColor } from './format.js';

const PALETTES = [
  ['#ff7a59', '#ff3d6e'], ['#6c5ce7', '#a29bfe'], ['#00b894', '#55efc4'],
  ['#0984e3', '#74b9ff'], ['#fdcb6e', '#e17055'], ['#e84393', '#fd79a8'],
  ['#2d3436', '#636e72'], ['#00cec9', '#0984e3']
];

function hash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

export function thumbFor(video) {
  if (video.youtube && video.id) return `https://i.ytimg.com/vi/${encodeURIComponent(video.id)}/hqdefault.jpg`;
  const seed = hash(video.id || video.title || 'x');
  const [a, b] = PALETTES[seed % PALETTES.length];
  const label = (video.category || 'Video').replace(/[<&>"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
  <rect width="640" height="360" fill="url(#g)"/>
  <text x="32" y="330" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="700" fill="#ffffff" fill-opacity="0.9">${label}</text>
</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export function fallbackChannel(id) {
  return { id, name: 'YouTube', handle: '@youtube', subscribers: 0, color: channelColor(id), about: '' };
}
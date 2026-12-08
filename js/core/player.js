/** Player: YouTube videos embed via iframe; uploaded videos use HTML5 <video> with shortcuts. */
import { icon } from './icons.js';
import { formatDuration } from './format.js';

export function mountPlayer(container, src, poster = '', title = 'Video', youtubeId = '') {
  if (youtubeId) {
    container.innerHTML = `
      <div class="player-wrap player-wrap--yt">
        <iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?rel=0"
          title="${title.replace(/"/g, '')}" loading="lazy" allowfullscreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          style="width:100%;height:100%;border:0"></iframe>
      </div>
      <p class="player-shortcuts">Video provided by YouTube. Use the player controls inside the video.</p>`;
    return null;
  }

  container.innerHTML = `
    <div class="player-wrap" tabindex="-1">
      <video id="sv" src="${src}" poster="${poster}" preload="metadata" playsinline aria-label="${title.replace(/"/g, '')}">
        <p>Your browser cannot play this video.</p>
      </video>
      <div class="player-controls" role="group" aria-label="Video controls">
        <button type="button" id="p-play" aria-label="Play">${icon('play')}</button>
        <button type="button" id="p-back" aria-label="Rewind 10 seconds">${icon('rewind')}</button>
        <button type="button" id="p-fwd" aria-label="Forward 10 seconds">${icon('forward')}</button>
        <span id="p-time" class="muted" style="color:#fff;font-size:.8rem;font-variant-numeric:tabular-nums">0:00 / 0:00</span>
        <input id="p-seek" type="range" min="0" max="100" value="0" step="0.1" aria-label="Seek">
        <button type="button" id="p-mute" aria-label="Mute">${icon('volume')}</button>
        <button type="button" id="p-full" aria-label="Fullscreen">${icon('fullscreen')}</button>
      </div>
    </div>
    <p class="player-shortcuts">Shortcuts: <kbd>K</kbd>/<kbd>Space</kbd> play · <kbd>J</kbd>/<kbd>L</kbd> −/+10s · <kbd>M</kbd> mute · <kbd>F</kbd> fullscreen</p>`;

  const wrap = container.querySelector('.player-wrap');
  const v = container.querySelector('#sv');
  const playBtn = container.querySelector('#p-play');
  const seek = container.querySelector('#p-seek');
  const time = container.querySelector('#p-time');
  const muteBtn = container.querySelector('#p-mute');

  const togglePlay = () => { v.paused ? v.play().catch(() => {}) : v.pause(); };
  const toggleMute = () => { v.muted = !v.muted; };
  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else wrap.requestFullscreen?.().catch(() => {});
  };

  playBtn.addEventListener('click', togglePlay);
  container.querySelector('#p-back').addEventListener('click', () => { v.currentTime = Math.max(0, v.currentTime - 10); });
  container.querySelector('#p-fwd').addEventListener('click', () => { v.currentTime = Math.min(v.duration || 0, v.currentTime + 10); });
  muteBtn.addEventListener('click', toggleMute);
  container.querySelector('#p-full').addEventListener('click', toggleFull);
  v.addEventListener('click', togglePlay);

  v.addEventListener('play', () => { wrap.classList.remove('is-paused'); playBtn.innerHTML = icon('pause'); playBtn.setAttribute('aria-label', 'Pause'); });
  v.addEventListener('pause', () => { wrap.classList.add('is-paused'); playBtn.innerHTML = icon('play'); playBtn.setAttribute('aria-label', 'Play'); });
  v.addEventListener('volumechange', () => {
    muteBtn.innerHTML = icon(v.muted ? 'mute' : 'volume');
    muteBtn.setAttribute('aria-label', v.muted ? 'Unmute' : 'Mute');
  });
  v.addEventListener('timeupdate', () => {
    const d = v.duration || 0;
    if (d) seek.value = String((v.currentTime / d) * 100);
    time.textContent = `${formatDuration(v.currentTime)} / ${formatDuration(d)}`;
  });
  seek.addEventListener('input', () => {
    if (v.duration) v.currentTime = (Number(seek.value) / 100) * v.duration;
  });

  const onKey = (e) => {
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (['input', 'textarea', 'select'].includes(tag) && document.activeElement !== v) return;
    if (!wrap.isConnected) { document.removeEventListener('keydown', onKey); return; }
    const k = e.key.toLowerCase();
    if (k === 'k' || k === ' ') { e.preventDefault(); togglePlay(); }
    else if (k === 'j') { v.currentTime = Math.max(0, v.currentTime - 10); }
    else if (k === 'l') { v.currentTime = Math.min(v.duration || 0, v.currentTime + 10); }
    else if (k === 'm') { toggleMute(); }
    else if (k === 'f') { toggleFull(); }
  };
  document.addEventListener('keydown', onKey);
  return v;
}
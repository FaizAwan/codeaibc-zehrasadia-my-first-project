/** Save-to-playlist menu: Watch later + user playlists, with new playlist creation. */
import { getItem, setItem } from '../core/store.js';
import { escapeHtml } from '../core/format.js';
import { toast } from '../core/ui.js';

export function initPlaylistMenu(videoId) {
  const btn = document.getElementById('save-btn');
  const menu = document.getElementById('playlist-menu');
  if (!btn || !menu) return;

  const playlists = () => {
    const p = getItem('playlists');
    return Array.isArray(p) ? p : [];
  };

  function render() {
    const lists = playlists();
    const inWL = getItem('watchLater').includes(videoId);
    menu.innerHTML = `
      <label class="pl-row"><input type="checkbox" data-pl="__wl" ${inWL ? 'checked' : ''}> Watch later</label>
      ${lists.map(p => `<label class="pl-row"><input type="checkbox" data-pl="${escapeHtml(p.id)}" ${p.videos.includes(videoId) ? 'checked' : ''}> ${escapeHtml(p.name)}</label>`).join('')}
      <form class="pl-new" id="pl-new">
        <input type="text" maxlength="40" placeholder="New playlist name" aria-label="New playlist name">
        <button class="btn btn--primary btn--sm" type="submit">Create</button>
      </form>`;
    menu.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.addEventListener('change', () => {
      const key = cb.dataset.pl;
      if (key === '__wl') {
        const wl = getItem('watchLater');
        const i = wl.indexOf(videoId);
        if (cb.checked && i < 0) wl.push(videoId);
        if (!cb.checked && i >= 0) wl.splice(i, 1);
        setItem('watchLater', wl);
        toast(cb.checked ? 'Saved to Watch later' : 'Removed from Watch later', 'success');
      } else {
        const all = playlists();
        const p = all.find(x => x.id === key);
        if (p) {
          if (cb.checked && !p.videos.includes(videoId)) p.videos.push(videoId);
          if (!cb.checked) p.videos = p.videos.filter(v => v !== videoId);
          setItem('playlists', all);
          toast(cb.checked ? `Saved to ${p.name}` : `Removed from ${p.name}`, 'success');
        }
      }
    }));
    menu.querySelector('#pl-new').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = e.target.querySelector('input');
      const name = input.value.trim().slice(0, 40);
      if (!name) { toast('Enter a playlist name', 'error'); return; }
      const all = playlists();
      all.push({ id: 'pl' + Date.now().toString(36), name, videos: [videoId] });
      setItem('playlists', all);
      toast(`Created "${name}"`, 'success');
      render();
    });
  }

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = menu.hidden;
    if (open) render();
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target) && e.target !== btn) { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
  });
}
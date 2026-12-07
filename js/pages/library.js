import { renderShell, renderSearchBar, emptyState, toast } from '../core/ui.js';
import { loadData, getVideo } from '../core/data.js';
import { resultItem } from '../core/card.js';
import { getItem, setItem } from '../core/store.js';
import { escapeHtml } from '../core/format.js';

const TITLES = { history: 'Watch history', watchLater: 'Watch later', likes: 'Liked videos' };
const KEYS = { history: 'history', watchLater: 'watchLater', likes: 'likes' };

async function init() {
  renderShell();
  renderSearchBar();
  const params = new URLSearchParams(location.search);
  let tab = TITLES[params.get('tab')] ? params.get('tab') : 'history';
  const list = document.getElementById('library-list');
  const title = document.getElementById('library-title');
  const clearAll = document.getElementById('clear-all');
  const tabs = document.getElementById('library-tabs');
  let data;
  try { data = await loadData(); } catch (e) { list.innerHTML = emptyState('Could not load', 'Please refresh the page.', 'alert'); return; }

  function getIds() {
    const raw = getItem(KEYS[tab]);
    if (tab === 'history') return raw.map(h => h.id);
    return Array.isArray(raw) ? raw : [];
  }

  function render() {
    title.textContent = TITLES[tab];
    document.title = `${TITLES[tab]} – StreamTube`;
    tabs.querySelectorAll('[role="tab"]').forEach(t => t.setAttribute('aria-selected', String(t.dataset.tab === tab)));
    const ids = getIds();
    const videos = ids.map(id => getVideo(data, id)).filter(Boolean);
    if (!videos.length) {
      list.innerHTML = emptyState('Nothing here yet', tab === 'history' ? 'Videos you watch appear here.' : tab === 'watchLater' ? 'Save videos to watch them later.' : 'Like videos to find them here.', 'library');
      return;
    }
    list.innerHTML = videos.map(v => `<div style="position:relative">${resultItem(v, data)}<div style="position:absolute;right:12px;top:12px"><button class="icon-btn" type="button" data-rm="${escapeHtml(v.id)}" aria-label="Remove ${escapeHtml(v.title)}">${'✕'}</button></div></div>`).join('');
    list.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.rm;
      if (tab === 'history') setItem('history', getItem('history').filter(h => h.id !== id));
      else setItem(KEYS[tab], getItem(KEYS[tab]).filter(x => x !== id));
      toast('Removed', 'success');
      render();
    }));
  }

  tabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[role="tab"]');
    if (!btn) return;
    tab = btn.dataset.tab;
    history.replaceState(null, '', '?tab=' + tab);
    render();
  });

  clearAll.addEventListener('click', () => {
    if (!getIds().length) { toast('Nothing to clear', ''); return; }
    if (!confirm('Clear all items in this list?')) return;
    if (tab === 'history') setItem('history', []); else setItem(KEYS[tab], []);
    toast('Cleared', 'success');
    render();
  });

  render();
}

init();
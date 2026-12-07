/** Shared UI: shell (topbar/sidebar/bottom nav), toasts, skeletons, theme, shortcuts. */
import { icon } from './icons.js';
import { escapeHtml, avatarHtml } from './format.js';
import { getItem, setItem } from './store.js';
import { loadData } from './data.js';

const NAV = [
  { href: 'index.html', label: 'Home', icon: 'home', key: 'index' },
  { href: 'index.html?cat=trending', label: 'Trending', icon: 'trending', key: 'trending' },
  { href: 'upload.html', label: 'Upload', icon: 'upload', key: 'upload' },
  { href: 'index.html?cat=subs', label: 'Subscriptions', icon: 'subs', key: 'subs' },
  { href: 'library.html', label: 'Library', icon: 'library', key: 'library' }
];

const LIBRARY_LINKS = [
  { href: 'library.html?tab=history', label: 'History', icon: 'history' },
  { href: 'library.html?tab=watchLater', label: 'Watch later', icon: 'clock' },
  { href: 'library.html?tab=likes', label: 'Liked videos', icon: 'thumbUp' }
];

function currentKey() {
  const page = location.pathname.split('/').pop() || 'index.html';
  const params = new URLSearchParams(location.search);
  if (page === 'index.html' || page === '') {
    if (params.get('cat') === 'trending') return 'trending';
    if (params.get('cat') === 'subs') return 'subs';
    return 'index';
  }
  return page.replace('.html', '');
}

export function renderShell() {
  const key = currentKey();
  const top = document.getElementById('topbar');
  if (top) {
    top.innerHTML = `
      <button class="icon-btn" id="menu-btn" type="button" aria-label="Toggle sidebar" aria-expanded="true" aria-controls="sidebar">${icon('menu')}</button>
      <a class="brand" href="index.html" aria-label="StreamTube home">
        <img src="assets/logo.svg" width="32" height="32" alt="" aria-hidden="true">
        <span class="brand__text">StreamTube</span>
      </a>
      <div class="topbar__spacer"></div>
      <div class="search" id="search-root" role="search"></div>
      <div class="topbar__actions">
        <button class="icon-btn search-toggle" id="search-open" type="button" aria-label="Open search">${icon('search')}</button>
        <a class="icon-btn hide-mobile" href="upload.html" aria-label="Upload a video" title="Upload">${icon('upload')}</a>
        <button class="icon-btn hide-mobile" id="theme-btn" type="button" aria-label="Toggle theme">${icon('moon')}</button>
        <button class="icon-btn hide-mobile" type="button" aria-label="Notifications" id="notif-btn">${icon('bell')}</button>
        <a class="icon-btn" href="library.html" aria-label="Your library" title="Your library">${icon('user')}</a>
      </div>`;
  }
  const side = document.getElementById('sidebar');
  if (side) {
    side.innerHTML = `
      <div class="sidebar__section">
        ${NAV.map(n => `<a class="nav-link" href="${n.href}" ${isActive(n.key, key) ? 'aria-current="page"' : ''}>${icon(n.icon)}<span class="nav-link__label">${n.label}</span></a>`).join('')}
      </div>
      <div class="sidebar__section">
        <p class="sidebar__heading">You</p>
        ${LIBRARY_LINKS.map(l => `<a class="nav-link" href="${l.href}">${icon(l.icon)}<span class="nav-link__label">${l.label}</span></a>`).join('')}
      </div>
      <div class="sidebar__section" id="sub-list"><p class="sidebar__heading">Subscriptions</p></div>`;
  }
  const bottom = document.getElementById('bottom-nav');
  if (bottom) {
    const items = [NAV[0], NAV[1], NAV[2], NAV[3], NAV[4]];
    bottom.innerHTML = `<div class="bottom-nav__inner">${items.map(n => `<a href="${n.href}" ${isActive(n.key, key) ? 'aria-current="page"' : ''}>${icon(n.icon)}<span>${n.label}</span></a>`).join('')}</div>`;
  }
  wireShell();
  renderSubList();
  applyTheme(getItem('theme'));
}

function isActive(navKey, current) {
  return navKey === current;
}

function wireShell() {
  const layout = document.querySelector('.layout');
  const side = document.getElementById('sidebar');
  const menuBtn = document.getElementById('menu-btn');
  const mq = window.matchMedia('(max-width: 767px)');
  const tablet = window.matchMedia('(min-width: 768px) and (max-width: 1023px)');

  const setOpen = (open) => {
    menuBtn?.setAttribute('aria-expanded', String(open));
    if (!layout) return;
    if (mq.matches) {
      side.classList.toggle('is-open', open);
      document.querySelector('.scrim')?.remove();
      if (open) {
        const s = document.createElement('div');
        s.className = 'scrim';
        s.addEventListener('click', () => setOpen(false));
        document.body.appendChild(s);
      }
    } else {
      layout.classList.toggle('is-mini', !open);
      setItem('sidebarOpen', open);
    }
  };

  let initial = getItem('sidebarOpen');
  if (tablet.matches) initial = false;
  if (mq.matches) initial = false;
  setOpen(initial);
  menuBtn?.addEventListener('click', () => {
    const open = mq.matches ? !side.classList.contains('is-open') : layout.classList.contains('is-mini');
    setOpen(open);
  });
  mq.addEventListener?.('change', () => setOpen(false));

  document.getElementById('search-open')?.addEventListener('click', () => {
    document.getElementById('search-root')?.classList.add('search--mobile-open');
    document.querySelector('#search-root input')?.focus();
  });

  document.getElementById('theme-btn')?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    setItem('theme', next);
    applyTheme(next);
    toast(`Switched to ${next} theme`, 'success');
  });

  document.getElementById('notif-btn')?.addEventListener('click', () => toast('No new notifications', 'success'));
}

export function applyTheme(theme) {
  const t = theme === 'dark' || theme === 'light' ? theme : 'system';
  document.documentElement.dataset.theme = t === 'system'
    ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : t;
  const btn = document.getElementById('theme-btn');
  if (btn) {
    btn.innerHTML = icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon');
    btn.setAttribute('aria-label', 'Switch to ' + (document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark') + ' theme');
  }
}

export async function renderSubList() {
  const holder = document.getElementById('sub-list');
  if (!holder) return;
  const data = await loadData();
  const subs = getItem('subscriptions');
  const list = data.channels.filter(c => subs.includes(c.id));
  holder.innerHTML = `<p class="sidebar__heading">Subscriptions</p>` + (list.length
    ? list.map(c => `<a class="sub-item" href="channel.html?id=${encodeURIComponent(c.id)}">${avatarHtml(c)}<span class="sub-name">${escapeHtml(c.name)}</span></a>`).join('')
    : `<p class="sub-name muted" style="padding:0 12px;font-size:.85rem">Subscribe to channels to see them here.</p>`);
}

export function renderSearchBar(initial = '') {
  const root = document.getElementById('search-root');
  if (!root) return;
  root.innerHTML = `
    <form class="search__form" action="search.html" method="get" role="search">
      <label class="sr-only" for="search-input">Search videos</label>
      <input class="search__input" id="search-input" name="q" type="search" autocomplete="off" placeholder="Search StreamTube" value="${escapeHtml(initial)}" aria-controls="suggest" aria-autocomplete="list" aria-expanded="false">
      <button class="search__clear" type="button" aria-label="Clear search" hidden>${icon('x')}</button>
      <button class="search__submit" type="submit" aria-label="Search">${icon('search')}</button>
    </form>
    <ul class="search__suggest" id="suggest" role="listbox" hidden></ul>`;
  const input = root.querySelector('input');
  const clear = root.querySelector('.search__clear');
  const list = root.querySelector('#suggest');
  let timer, active = -1, items = [];

  const sync = () => { clear.hidden = !input.value; };
  sync();

  input.addEventListener('input', () => {
    sync();
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const q = input.value.trim().toLowerCase();
      if (!q) { list.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
      const data = await loadData();
      items = data.videos.filter(v => v.title.toLowerCase().includes(q)).slice(0, 6);
      active = -1;
      list.innerHTML = items.map((v, i) => `<li role="option" aria-selected="false"><button type="button" data-i="${i}">${icon('search')}<span>${escapeHtml(v.title)}</span></button></li>`).join('')
        || '<li class="muted" style="padding:8px 12px">No suggestions</li>';
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }, 200);
  });

  input.addEventListener('keydown', (e) => {
    if (list.hidden || !items.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(active + 1, items.length - 1); mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(active - 1, 0); mark(); }
    else if (e.key === 'Escape') { list.hidden = true; input.setAttribute('aria-expanded', 'false'); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); location.href = `watch.html?v=${encodeURIComponent(items[active].id)}`; }
  });

  const mark = () => {
    list.querySelectorAll('li[role="option"]').forEach((li, i) => li.setAttribute('aria-selected', String(i === active)));
  };

  list.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-i]');
    if (!btn) return;
    const v = items[Number(btn.dataset.i)];
    location.href = `watch.html?v=${encodeURIComponent(v.id)}`;
  });

  clear.addEventListener('click', () => { input.value = ''; sync(); list.hidden = true; input.focus(); });
  document.addEventListener('click', (e) => { if (!root.contains(e.target)) list.hidden = true; });

  root.querySelector('form').addEventListener('submit', (e) => {
    if (!input.value.trim()) { e.preventDefault(); toast('Type something to search', 'error'); }
  });

  document.addEventListener('keydown', (e) => {
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (e.key === '/' && !['input', 'textarea', 'select'].includes(tag)) {
      e.preventDefault();
      input.focus();
      root.classList.add('search--mobile-open');
    }
  });
}

export function toast(message, type = '') {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const el = document.createElement('div');
  el.className = 'toast' + (type ? ' toast--' + type : '');
  el.textContent = message;
  region.appendChild(el);
  setTimeout(() => {
    el.classList.add('is-out');
    setTimeout(() => el.remove(), 260);
  }, 2600);
}

export function skeletonCards(n = 8) {
  return Array.from({ length: n }).map(() => `
    <div class="skeleton-card" aria-hidden="true">
      <div class="skeleton sk-thumb"></div>
      <div class="sk-row"><div class="skeleton sk-avatar"></div>
        <div class="sk-lines"><div class="skeleton sk-line sk-line--wide"></div><div class="skeleton sk-line sk-line--short"></div></div>
      </div>
    </div>`).join('');
}

export function emptyState(title, text, iconName = 'film') {
  return `<div class="state">${icon(iconName)}<h2>${escapeHtml(title)}</h2><p>${escapeHtml(text)}</p></div>`;
}

export function errorState(text) {
  return emptyState('Something went wrong', text, 'alert');
}
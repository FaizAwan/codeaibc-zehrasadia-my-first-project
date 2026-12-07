import { renderShell, renderSearchBar, skeletonCards, emptyState, errorState, toast, renderSubList } from '../core/ui.js';
import { loadData, getChannel } from '../core/data.js';
import { videoCard } from '../core/card.js';
import { escapeHtml, formatViews, avatarHtml } from '../core/format.js';
import { getItem, setItem } from '../core/store.js';

async function init() {
  renderShell();
  renderSearchBar();
  const root = document.getElementById('channel-root');
  const id = new URLSearchParams(location.search).get('id');
  root.innerHTML = skeletonCards(4);

  let data;
  try { data = await loadData(); } catch (e) { root.innerHTML = errorState('Could not load channel.'); return; }
  const exists = data.channels.some(c => c.id === id);
  if (!exists) {
    root.innerHTML = emptyState('Channel not found', 'This channel does not exist.', 'user') + '<p style="text-align:center"><a class="btn btn--ghost" href="index.html">Back to home</a></p>';
    return;
  }
  const ch = getChannel(data, id);
  const videos = data.videos.filter(v => v.channelId === id);
  document.title = `${ch.name} – StreamTube`;
  document.querySelector('meta[name="description"]')?.setAttribute('content', `${ch.name} on StreamTube: ${ch.about}`.slice(0, 155));
  document.querySelector('link[rel="canonical"]')?.setAttribute('href', `https://example.com/channel.html?id=${encodeURIComponent(id)}`);

  let subbed = getItem('subscriptions').includes(id);
  let tab = 'videos';

  function render() {
    const subs = ch.subscribers + (subbed ? 1 : 0);
    const body = tab === 'videos'
      ? (videos.length ? `<div class="video-grid">${videos.map(v => videoCard(v, data)).join('')}</div>` : emptyState('No videos yet', 'This channel has not uploaded anything.', 'film'))
      : tab === 'playlists'
        ? (() => {
            const lists = getItem('playlists').filter(p => p.videos.some(v => videos.some(vv => vv.id === v)));
            return lists.length ? `<ul class="result-list">${lists.map(p => `<li class="card" style="padding:16px"><strong>${escapeHtml(p.name)}</strong><p class="muted">${p.videos.length} videos</p></li>`).join('')}</ul>` : emptyState('No playlists', 'Playlists from this channel will show here.', 'playlist');
          })()
        : `<div class="card" style="padding:20px"><h2 style="font-size:1.1rem;margin-bottom:8px">About ${escapeHtml(ch.name)}</h2><p class="muted" style="white-space:pre-line">${escapeHtml(ch.about)}</p><p style="margin-top:12px"><strong>${formatViews(subs)}</strong> subscribers · ${videos.length} videos</p></div>`;

    root.innerHTML = `
      <div class="banner skeleton" style="background:linear-gradient(120deg, ${ch.color}, ${ch.color}aa)" aria-hidden="true"></div>
      <div class="channel-head">
        ${avatarHtml(ch)}
        <div class="channel-head__text">
          <h1 class="channel-head__name">${escapeHtml(ch.name)}</h1>
          <p class="channel-head__meta">${escapeHtml(ch.handle)} · ${formatViews(subs)} subscribers · ${videos.length} videos</p>
        </div>
        <button class="btn subscribe-btn ${subbed ? 'is-subscribed' : 'btn--primary'}" id="ch-sub" type="button" aria-pressed="${subbed}">${subbed ? 'Subscribed' : 'Subscribe'}</button>
      </div>
      <nav class="tabs" role="tablist" aria-label="Channel sections" style="margin-top:24px">
        ${['videos', 'playlists', 'about'].map(t => `<button role="tab" data-tab="${t}" aria-selected="${t === tab}" type="button" style="text-transform:capitalize">${t}</button>`).join('')}
      </nav>
      <section>${body}</section>`;

    root.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; render(); }));
    root.querySelector('#ch-sub').addEventListener('click', () => {
      const list = getItem('subscriptions');
      const i = list.indexOf(id);
      if (i >= 0) list.splice(i, 1); else list.push(id);
      setItem('subscriptions', list);
      subbed = i < 0;
      toast(subbed ? `Subscribed to ${ch.name}` : `Unsubscribed from ${ch.name}`, 'success');
      renderSubList();
      render();
    });
  }
  render();
}

init();
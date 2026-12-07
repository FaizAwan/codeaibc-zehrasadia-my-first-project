import { renderShell, renderSearchBar, emptyState, errorState, toast } from '../core/ui.js';
import { loadData, getVideo, getChannel } from '../core/data.js';
import { escapeHtml, formatDuration, formatViews, timeAgo, avatarHtml } from '../core/format.js';
import { icon } from '../core/icons.js';
import { getItem, setItem } from '../core/store.js';
import { mountPlayer } from '../core/player.js';
import { initComments } from './watch-comments.js';
import { initPlaylistMenu } from './watch-playlist.js';

const MAX_HISTORY = 200;

function setMeta(video, ch) {
  const url = `https://example.com/watch.html?v=${encodeURIComponent(video.id)}`;
  document.title = `${video.title} – StreamTube`;
  document.querySelector('meta[name="description"]')?.setAttribute('content', video.description.slice(0, 155));
  document.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', video.title);
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', video.description.slice(0, 200));
  document.querySelector('meta[property="og:url"]')?.setAttribute('content', url);
  document.querySelector('meta[property="og:image"]')?.setAttribute('content', video.thumbnail);
  document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', video.title);
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: video.title,
    description: video.description,
    thumbnailUrl: [video.thumbnail],
    uploadDate: video.uploadDate,
    duration: `PT${Math.floor(video.duration / 60)}M${video.duration % 60}S`,
    contentUrl: video.src,
    embedUrl: url,
    interactionStatistic: { '@type': 'InteractionCounter', interactionType: 'https://schema.org/WatchAction', userInteractionCount: video.views },
    author: { '@type': 'Person', name: ch.name }
  };
  document.getElementById('video-jsonld').textContent = JSON.stringify(ld);
}

function addHistory(id) {
  const list = getItem('history').filter(h => h.id !== id);
  list.unshift({ id, at: new Date().toISOString() });
  setItem('history', list.slice(0, MAX_HISTORY));
}

function toggleList(key, id) {
  const list = getItem(key);
  const i = list.indexOf(id);
  if (i >= 0) list.splice(i, 1); else list.push(id);
  setItem(key, list);
  return i < 0;
}

async function init() {
  renderShell();
  renderSearchBar();
  const primary = document.getElementById('watch-primary');
  const secondary = document.getElementById('watch-secondary');
  primary.innerHTML = '<div class="skeleton" style="aspect-ratio:16/9;border-radius:18px"></div>';

  const params = new URLSearchParams(location.search);
  const id = params.get('v');
  let data;
  try { data = await loadData(); } catch (e) {
    primary.innerHTML = errorState('Could not load the video.');
    return;
  }
  const video = getVideo(data, id);
  if (!video) {
    primary.innerHTML = emptyState('Video not found', 'This video may have been removed.', 'film') + '<p style="text-align:center"><a class="btn btn--ghost" href="index.html">Back to home</a></p>';
    secondary.innerHTML = '';
    return;
  }

  const ch = getChannel(data, video.channelId);
  setMeta(video, ch);
  addHistory(video.id);

  const liked = getItem('likes').includes(video.id);
  const subbed = getItem('subscriptions').includes(ch.id);

  primary.innerHTML = `
    <div id="player" aria-label="Video player"></div>
    <h1 class="watch-title">${escapeHtml(video.title)}</h1>
    <div class="watch-channel-row">
      <div class="channel-info">
        <a href="channel.html?id=${encodeURIComponent(ch.id)}">${avatarHtml(ch)}</a>
        <div>
          <a class="channel-info__name" href="channel.html?id=${encodeURIComponent(ch.id)}">${escapeHtml(ch.name)}</a>
          <span class="channel-info__subs" id="sub-count">${formatViews(ch.subscribers + (subbed ? 1 : 0))} subscribers</span>
        </div>
        <button class="btn subscribe-btn ${subbed ? 'is-subscribed' : 'btn--primary'}" id="sub-btn" type="button" aria-pressed="${subbed}" style="margin-left:8px">${subbed ? 'Subscribed' : 'Subscribe'}</button>
      </div>
      <div class="action-row">
        <button class="btn btn--subtle btn--sm ${liked ? 'btn--active' : ''}" id="like-btn" type="button" aria-pressed="${liked}">${icon('thumbUp')}<span id="like-count">${formatViews(video.views > 0 ? (liked ? 1 : 0) + Math.round(video.views / 100) : 0)}</span></button>
        <button class="btn btn--subtle btn--sm" id="dislike-btn" type="button" aria-pressed="false" aria-label="Dislike">${icon('thumbDown')}</button>
        <button class="btn btn--subtle btn--sm" id="share-btn" type="button">${icon('share')}<span>Share</span></button>
        <div style="position:relative">
          <button class="btn btn--subtle btn--sm" id="save-btn" type="button" aria-haspopup="true" aria-expanded="false">${icon('playlist')}<span>Save</span></button>
          <div class="playlist-menu" id="playlist-menu" role="menu" hidden></div>
        </div>
      </div>
    </div>
    <div class="desc-box" id="desc">
      <p class="desc-box__meta">${formatViews(video.views)} views · ${new Date(video.uploadDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })} · ${escapeHtml(video.category)}</p>
      <p class="desc-box__text">${escapeHtml(video.description)}</p>
      <button class="desc-toggle link-btn" type="button" aria-expanded="false">Show more</button>
    </div>
    <section class="comments" aria-labelledby="comments-h"></section>`;

  mountPlayer(document.getElementById('player'), video.src, video.thumbnail, video.title);

  const likeBtn = document.getElementById('like-btn');
  const dislikeBtn = document.getElementById('dislike-btn');
  likeBtn.addEventListener('click', () => {
    const on = toggleList('likes', video.id);
    likeBtn.classList.toggle('btn--active', on);
    likeBtn.setAttribute('aria-pressed', String(on));
    const countEl = document.getElementById('like-count');
    countEl.textContent = formatViews(Math.round(video.views / 100) + (on ? 1 : 0));
    if (on) { dislikeBtn.setAttribute('aria-pressed', 'false'); dislikeBtn.classList.remove('btn--active'); }
    toast(on ? 'Added to liked videos' : 'Removed from liked videos', 'success');
  });
  dislikeBtn.addEventListener('click', () => {
    const on = dislikeBtn.getAttribute('aria-pressed') !== 'true';
    dislikeBtn.setAttribute('aria-pressed', String(on));
    dislikeBtn.classList.toggle('btn--active', on);
    if (on && likeBtn.getAttribute('aria-pressed') === 'true') toggleList('likes', video.id) && 0;
    if (on) { likeBtn.setAttribute('aria-pressed', 'false'); likeBtn.classList.remove('btn--active'); }
  });

  const subBtn = document.getElementById('sub-btn');
  subBtn.addEventListener('click', () => {
    const on = toggleList('subscriptions', ch.id);
    subBtn.textContent = on ? 'Subscribed' : 'Subscribe';
    subBtn.classList.toggle('is-subscribed', on);
    subBtn.classList.toggle('btn--primary', !on);
    subBtn.setAttribute('aria-pressed', String(on));
    document.getElementById('sub-count').textContent = `${formatViews(ch.subscribers + (on ? 1 : 0))} subscribers`;
    toast(on ? `Subscribed to ${ch.name}` : `Unsubscribed from ${ch.name}`, 'success');
    import('../core/ui.js').then(m => m.renderSubList());
  });

  document.getElementById('share-btn').addEventListener('click', async () => {
    const url = location.href;
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copied to clipboard', 'success');
    } catch {
      toast('Copy failed – link: ' + url, 'error');
    }
  });

  const desc = document.getElementById('desc');
  const descBtn = desc.querySelector('.desc-toggle');
  descBtn.addEventListener('click', () => {
    const open = desc.classList.toggle('is-open');
    descBtn.textContent = open ? 'Show less' : 'Show more';
    descBtn.setAttribute('aria-expanded', String(open));
  });

  initPlaylistMenu(video.id);
  initComments(document.querySelector('.comments'), video.id);

  secondary.innerHTML = `<h2 class="page-title" style="font-size:1.05rem;margin-bottom:12px">Up next</h2>
    <div class="up-next-list">${data.videos.filter(v => v.id !== video.id).slice(0, 14).map(v => {
      const c = getChannel(data, v.channelId);
      return `<a class="up-next-item" href="watch.html?v=${encodeURIComponent(v.id)}">
        <div class="thumb-wrap"><img src="${v.thumbnail}" width="640" height="360" alt="" loading="lazy"><span class="duration-badge">${formatDuration(v.duration)}</span></div>
        <div><p class="up-next-item__title">${escapeHtml(v.title)}</p><p class="up-next-item__meta">${escapeHtml(c.name)}<br>${formatViews(v.views)} views · ${timeAgo(v.uploadDate)}</p></div>
      </a>`;
    }).join('')}</div>`;
}

init();
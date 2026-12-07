/** Reusable video card and result item renderers. */
import { escapeHtml, formatDuration, formatViews, timeAgo, avatarHtml } from './format.js';
import { getChannel } from './data.js';

export function videoCard(video, data) {
  const ch = getChannel(data, video.channelId);
  return `
    <article class="card card--video">
      <a class="thumb-wrap" href="watch.html?v=${encodeURIComponent(video.id)}" aria-label="Watch ${escapeHtml(video.title)}">
        <img src="${video.thumbnail}" width="640" height="360" alt="" loading="lazy" decoding="async">
        <span class="duration-badge">${formatDuration(video.duration)}</span>
      </a>
      <div class="card__body">
        <a href="channel.html?id=${encodeURIComponent(ch.id)}" aria-label="${escapeHtml(ch.name)} channel">${avatarHtml(ch, 'card__avatar')}</a>
        <div class="card__meta">
          <h3 class="card__title"><a href="watch.html?v=${encodeURIComponent(video.id)}">${escapeHtml(video.title)}</a></h3>
          <div class="card__sub">
            <a href="channel.html?id=${encodeURIComponent(ch.id)}">${escapeHtml(ch.name)}</a>
            <div class="card__sub-line"><span>${formatViews(video.views)} views</span><span aria-hidden="true">•</span><span>${timeAgo(video.uploadDate)}</span></div>
          </div>
        </div>
      </div>
    </article>`;
}

export function resultItem(video, data) {
  const ch = getChannel(data, video.channelId);
  return `
    <article class="result-item">
      <a class="result-item__thumb" href="watch.html?v=${encodeURIComponent(video.id)}" aria-label="Watch ${escapeHtml(video.title)}">
        <img src="${video.thumbnail}" width="640" height="360" alt="" loading="lazy" decoding="async">
        <span class="duration-badge">${formatDuration(video.duration)}</span>
      </a>
      <div class="result-item__body">
        <h3 class="result-item__title"><a href="watch.html?v=${encodeURIComponent(video.id)}">${escapeHtml(video.title)}</a></h3>
        <div class="card__sub">${formatViews(video.views)} views · ${timeAgo(video.uploadDate)}</div>
        <div class="card__sub"><a href="channel.html?id=${encodeURIComponent(ch.id)}">${escapeHtml(ch.name)}</a></div>
        <p class="result-item__desc">${escapeHtml(video.description)}</p>
      </div>
      <div class="result-item__actions"></div>
    </article>`;
}
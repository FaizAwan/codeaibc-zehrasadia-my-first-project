import { renderShell, renderSearchBar, skeletonCards, emptyState, errorState, toast } from '../core/ui.js';
import { loadData } from '../core/data.js';
import { videoCard } from '../core/card.js';
import { getItem } from '../core/store.js';

const CATEGORIES = ['All', 'Music', 'Gaming', 'News', 'Coding', 'Sports', 'Education'];

async function init() {
  renderShell();
  renderSearchBar();
  const params = new URLSearchParams(location.search);
  const grid = document.getElementById('video-grid');
  const title = document.querySelector('.page-title');
  const chips = document.getElementById('chips');

  let category = 'All';
  const cat = params.get('cat');
  if (cat === 'trending') { title.textContent = 'Trending'; }
  else if (cat === 'subs') { title.textContent = 'Subscriptions'; }
  else { title.textContent = 'Discover videos'; }

  chips.innerHTML = CATEGORIES.map(c => `<button class="chip" type="button" aria-pressed="${c === category}">${c}</button>`).join('');
  chips.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    category = btn.textContent;
    chips.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    render();
  });

  grid.innerHTML = skeletonCards(8);
  let data;
  try {
    data = await loadData();
  } catch (err) {
    grid.innerHTML = errorState('Could not load videos. Please refresh.');
    return;
  }

  function render() {
    let list = [...data.videos];
    if (cat === 'trending') list.sort((a, b) => b.views - a.views);
    if (cat === 'subs') {
      const subs = getItem('subscriptions');
      list = list.filter(v => subs.includes(v.channelId));
    }
    if (category !== 'All') list = list.filter(v => v.category === category);
    if (!list.length) {
      grid.innerHTML = cat === 'subs'
        ? emptyState('No subscriptions yet', 'Subscribe to a channel to see its uploads here.', 'subs')
        : emptyState('No videos found', 'Try another category.', 'film');
      return;
    }
    grid.innerHTML = list.map(v => videoCard(v, data)).join('');
  }

  render();
  const subs = getItem('subscriptions');
  if (cat === 'subs' && !subs.length) toast('Subscribe to channels to fill this feed', '');
}

init();
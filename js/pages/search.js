import { renderShell, renderSearchBar, skeletonCards, emptyState, errorState, toast } from '../core/ui.js';
import { loadData } from '../core/data.js';
import { resultItem } from '../core/card.js';

const DAYS = { week: 7, month: 30, year: 365 };

async function init() {
  renderShell();
  const params = new URLSearchParams(location.search);
  const q = (params.get('q') || '').trim();
  renderSearchBar(q);
  const title = document.getElementById('search-title');
  const results = document.getElementById('search-results');
  title.textContent = q ? `Results for "${q}"` : 'Search';
  document.title = (q ? `Search: ${q}` : 'Search') + ' – StreamTube';

  const filters = document.getElementById('search-filters');
  const fDate = document.getElementById('filter-date');
  const fDur = document.getElementById('filter-duration');
  const fSort = document.getElementById('filter-sort');
  fDate.value = params.get('date') || 'any';
  fDur.value = params.get('duration') || 'any';
  fSort.value = params.get('sort') || 'relevance';

  results.innerHTML = skeletonCards(4);
  let data;
  try { data = await loadData(); } catch (e) {
    results.innerHTML = errorState('Could not load results.');
    return;
  }

  function render() {
    if (!q) {
      results.innerHTML = emptyState('Search for something', 'Use the search bar above or press / to start typing.', 'search');
      return;
    }
    let list = data.videos.filter(v => {
      const hay = (v.title + ' ' + v.description + ' ' + v.category).toLowerCase();
      return q.toLowerCase().split(/\s+/).every(w => hay.includes(w));
    });
    const d = fDate.value;
    if (DAYS[d]) {
      const cutoff = Date.now() - DAYS[d] * 86400000 * (d === 'year' ? 1 : 1);
      list = list.filter(v => new Date(v.uploadDate).getTime() >= cutoff - (DAYS[d] * 86400000 * 0));
    }
    const dur = fDur.value;
    if (dur === 'short') list = list.filter(v => v.duration < 240);
    if (dur === 'medium') list = list.filter(v => v.duration >= 240 && v.duration <= 1200);
    if (dur === 'long') list = list.filter(v => v.duration > 1200);
    if (fSort.value === 'date') list.sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate));
    if (fSort.value === 'views') list.sort((a, b) => b.views - a.views);

    if (!list.length) {
      results.innerHTML = emptyState('No results found', 'Try different keywords or relax your filters.', 'search');
      return;
    }
    results.innerHTML = list.map(v => resultItem(v, data)).join('');
  }

  filters.addEventListener('change', () => {
    const next = new URLSearchParams({ q, date: fDate.value, duration: fDur.value, sort: fSort.value });
    history.replaceState(null, '', '?' + next.toString());
    render();
  });
  filters.addEventListener('submit', (e) => e.preventDefault());

  render();
  if (q && !results.querySelector('.result-item')) toast('No matches for this search', '');
}

init();
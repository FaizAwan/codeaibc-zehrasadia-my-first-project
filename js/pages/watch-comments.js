/** Comments: add (max 500 chars, non-empty), sort, delete own. Escaped output. */
import { escapeHtml, timeAgo } from '../core/format.js';
import { getItem, setItem } from '../core/store.js';
import { toast } from '../core/ui.js';

const MAX = 500;
const ME = 'You';

export function initComments(root, videoId) {
  let sort = 'top';

  const readAll = () => {
    const all = getItem('comments');
    return all && typeof all === 'object' && !Array.isArray(all) ? all : {};
  };

  function render() {
    const list = Array.isArray(readAll()[videoId]) ? readAll()[videoId] : [];
    const sorted = [...list].sort((a, b) => sort === 'top'
      ? (b.likes || 0) - (a.likes || 0) || new Date(b.at) - new Date(a.at)
      : new Date(b.at) - new Date(a.at));

    root.innerHTML = `
      <div class="comments__head">
        <h2 id="comments-h" class="page-title" style="font-size:1.15rem;margin:0">${list.length} Comments</h2>
        <label class="sr-only" for="sort">Sort comments</label>
        <select id="sort" style="height:36px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text);padding:0 10px">
          <option value="top" ${sort === 'top' ? 'selected' : ''}>Top comments</option>
          <option value="new" ${sort === 'new' ? 'selected' : ''}>Newest first</option>
        </select>
      </div>
      <form class="comment-form" id="c-form" novalidate>
        <div class="avatar" style="background:#6c5ce7" aria-hidden="true">Y</div>
        <div>
          <label class="sr-only" for="c-text">Add a comment</label>
          <textarea id="c-text" maxlength="${MAX + 50}" placeholder="Add a comment…" aria-describedby="c-err"></textarea>
          <p class="error" id="c-err" hidden style="color:var(--danger);font-size:.85rem"></p>
          <div class="comment-form__foot">
            <span class="counter" id="c-count" aria-live="polite">0 / ${MAX}</span>
            <div style="display:flex;gap:8px">
              <button class="btn btn--ghost btn--sm" type="reset">Cancel</button>
              <button class="btn btn--primary btn--sm" type="submit" id="c-submit" disabled>Comment</button>
            </div>
          </div>
        </div>
      </form>
      <ul class="comment-list" aria-label="Comments">
        ${sorted.length ? sorted.map(c => `
          <li class="comment">
            <div class="avatar" style="background:${c.color || '#888'}" aria-hidden="true">${escapeHtml((c.author || '?').charAt(0).toUpperCase())}</div>
            <div>
              <div class="comment__head"><span class="comment__author">${escapeHtml(c.author)}</span><span class="muted">${timeAgo(c.at)}</span></div>
              <p class="comment__text">${escapeHtml(c.text)}</p>
              <div class="comment__actions">
                ${c.author === ME ? `<button class="link-btn link-btn--danger" type="button" data-del="${escapeHtml(c.id)}">Delete</button>` : ''}
              </div>
            </div>
          </li>`).join('') : '<li class="muted">No comments yet. Be the first to comment.</li>'}
      </ul>`;
    wire();
  }

  function wire() {
    const form = root.querySelector('#c-form');
    const text = root.querySelector('#c-text');
    const count = root.querySelector('#c-count');
    const submit = root.querySelector('#c-submit');
    const err = root.querySelector('#c-err');

    const validate = () => {
      const len = text.value.trim().length;
      count.textContent = `${text.value.length} / ${MAX}`;
      count.classList.toggle('is-over', text.value.length > MAX);
      submit.disabled = len === 0 || text.value.length > MAX;
    };
    text.addEventListener('input', () => { err.hidden = true; validate(); });
    validate();

    form.addEventListener('reset', () => setTimeout(validate, 0));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const value = text.value.trim();
      if (!value) { err.textContent = 'Comment cannot be empty.'; err.hidden = false; return; }
      if (value.length > MAX) { err.textContent = `Comment must be ${MAX} characters or fewer.`; err.hidden = false; return; }
      const all = readAll();
      const list = Array.isArray(all[videoId]) ? all[videoId] : [];
      list.push({ id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), author: ME, color: '#6c5ce7', text: value, at: new Date().toISOString(), likes: 0 });
      all[videoId] = list;
      setItem('comments', all);
      toast('Comment posted', 'success');
      render();
    });

    root.querySelector('#sort').addEventListener('change', (e) => { sort = e.target.value; render(); });
    root.querySelectorAll('[data-del]').forEach(btn => btn.addEventListener('click', () => {
      const all = readAll();
      all[videoId] = (all[videoId] || []).filter(c => c.id !== btn.dataset.del);
      setItem('comments', all);
      toast('Comment deleted', 'success');
      render();
    }));
  }

  render();
}
import { renderShell, renderSearchBar, toast } from '../core/ui.js';
import { getItem, setItem } from '../core/store.js';
import { escapeHtml } from '../core/format.js';
import { invalidateData } from '../core/data.js';

const MAX_VIDEO_MB = 200;

async function init() {
  renderShell();
  renderSearchBar();

  const form = document.getElementById('upload-form');
  const title = document.getElementById('up-title');
  const titleErr = document.getElementById('up-title-err');
  const video = document.getElementById('up-video');
  const videoErr = document.getElementById('up-video-err');
  const thumb = document.getElementById('up-thumb');
  const bar = document.getElementById('progress-bar');
  const progress = document.getElementById('progress');
  const btn = document.getElementById('upload-btn');

  const setErr = (el, msg) => {
    el.textContent = msg;
    el.hidden = !msg;
    const input = el.previousElementSibling?.matches('input') ? el.previousElementSibling : el.parentElement.querySelector('input');
    if (input) input.setAttribute('aria-invalid', String(!!msg));
  };

  video.addEventListener('change', () => {
    const f = video.files?.[0];
    if (f && f.size > MAX_VIDEO_MB * 1024 * 1024) setErr(videoErr, `File must be under ${MAX_VIDEO_MB} MB.`);
    else setErr(videoErr, '');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let ok = true;
    if (!title.value.trim()) { setErr(titleErr, 'Please add a title.'); ok = false; }
    else setErr(titleErr, '');
    const f = video.files?.[0];
    if (!f) { setErr(videoErr, 'Please choose a video file.'); ok = false; }
    else if (f.size > MAX_VIDEO_MB * 1024 * 1024) { setErr(videoErr, `File must be under ${MAX_VIDEO_MB} MB.`); ok = false; }
    if (!ok) { toast('Please fix the highlighted fields', 'error'); return; }

    btn.classList.add('btn--loading');
    btn.disabled = true;
    progress.setAttribute('aria-valuenow', '0');
    try {
      for (let p = 0; p <= 100; p += 10) {
        bar.style.width = p + '%';
        progress.setAttribute('aria-valuenow', String(p));
        await new Promise(r => setTimeout(r, 120));
      }
      let thumbUrl = '';
      const tf = thumb.files?.[0];
      if (tf && tf.type.startsWith('image/')) thumbUrl = await readAsDataUrl(tf);

      const item = {
        id: 'u' + Date.now().toString(36),
        title: title.value.trim().slice(0, 100),
        description: document.getElementById('up-desc').value.trim().slice(0, 2000),
        channelId: 'ch-aurora',
        category: document.getElementById('up-cat').value,
        duration: 0,
        views: 0,
        uploadDate: new Date().toISOString().slice(0, 10),
        thumbnail: thumbUrl,
        src: URL.createObjectURL(f)
      };
      const list = getItem('uploaded');
      list.unshift(item);
      setItem('uploaded', list.slice(0, 50));
      invalidateData();
      toast('Upload complete – video added to your library', 'success');
      form.reset();
      bar.style.width = '0%';
      setTimeout(() => { location.href = `watch.html?v=${encodeURIComponent(item.id)}`; }, 700);
    } catch (err) {
      console.error(err);
      toast('Upload failed. Please try again.', 'error');
    } finally {
      btn.classList.remove('btn--loading');
      btn.disabled = false;
    }
  });
}

function readAsDataUrl(file) {
  return new Promise((resolve) => {
    if (file.size > 2 * 1024 * 1024) return resolve('');
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => resolve('');
    r.readAsDataURL(file);
  });
}

init();
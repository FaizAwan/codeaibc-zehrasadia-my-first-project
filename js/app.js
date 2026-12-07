// Entry point kept for compatibility. Each page loads its own module from js/pages/.
// Shared logic lives in js/core/*.js.
import { applyTheme } from './core/ui.js';
import { getItem } from './core/store.js';

applyTheme(getItem('theme'));
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => applyTheme(getItem('theme')));
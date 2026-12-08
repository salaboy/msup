/* data/11-combos.js — saved combinations, provocations, and mechanism tags.
 *
 * Everything the Combine and Provoke tabs save lives in that browser's
 * localStorage until you export it. The export button downloads a replacement
 * for this file: drop it here, commit, and the contents ship with the site and
 * render as read-only.
 *
 *   combos  { id, kind: 'combo' | 'provocation', terms: ['term-id', …],
 *             deck, note, saved: 'YYYY-MM-DD' }
 *   tags    { 'term-id': 'm1' }   which of the three mechanisms a term shows
 */

window.SWNS.combos = [];
window.SWNS.tags = {};

// Is there a newer version? On a web server version.json is the live one. In the Claude preview a page only sees the files it was
// opened with, so the answer comes from the preview's own database (document app/latest, written at every release).
const parts = v => String(v).split('.').map(Number);
export const newer = (a, b) => { const x = parts(a), y = parts(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const valid = x => (x && /^\d+\.\d+\.\d+$/.test(x.version) ? { version: x.version, news: String(x.news || '').replace(/\s+/g, ' ').trim() } : null);
/** Whole sentences up to a length, or whole words when the first one is longer. Never cut in the middle of a word. */
export function brief(text, most = 140) {
  if (text.length <= most) return text; let out = ''; for (const x of text.match(/[^.!?]+[.!?]+/g) || []) { if ((out + x).trim().length > most) break; out += x; }
  return out.trim() || text.slice(0, most).replace(/\s+\S*$/, '').replace(/[,;:]$/, '') + '\u2026';
}
const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, null))]);

async function fromFile() { try { const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); return r.ok ? valid(await r.json()) : null; } catch { return null; } }
async function fromPreview() {
  try { const db = await window.claude.use('db'), x = db && await db.doc('app/latest').get(); return x?.exists && !x.metadata?.fromCache ? valid(x.data()) : null; } catch { return null; }
}
/** { state: 'new' | 'same' | 'unknown', version, news }. 'same' only when a source that can know about newer versions has answered. */
export async function check(current, wait = 10000) {
  const preview = !!window.claude?.use, [file, live] = await Promise.all([within(fromFile(), wait), preview ? within(fromPreview(), wait) : null]);
  const best = [file, live].filter(Boolean).sort((a, b) => (newer(a.version, b.version) ? -1 : 1))[0];
  if (best && newer(best.version, current)) return { state: 'new', ...best };
  return { state: (preview ? live : file) ? 'same' : 'unknown' };
}

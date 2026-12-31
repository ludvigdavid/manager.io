// Where the company is kept. The rule is that nothing played is ever thrown away: a company that is replaced, or can't be opened, is put aside and can be opened again.
import { SAVE_VERSION, upgrade, cleanPlan } from './engine.js';

const GAME = 'manager-game', OLD = 'manager-earlier', MOST = 5;
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
const parse = t => { try { return JSON.parse(t); } catch { return null; } };
let seen = null, failed = false; // seen: what this page last read or wrote, to notice when another tab has played on

/** Opens a stored company. state: ok, none, newer (saved by a later version than this one) or broken. */
export function open(text) {
  if (!text) return { state: 'none' }; const g = parse(text); if (!g?.history) return { state: 'broken' };
  if (g.v > SAVE_VERSION) return { state: 'newer', name: g.name, month: g.month };
  try { const s = upgrade(g); if (s) { cleanPlan(s); if (!Number.isFinite(s.b.cash)) throw Error('cash'); } return s ? { state: 'ok', s } : { state: 'broken' }; } catch (e) { console.error(e); return { state: 'broken' }; }
}
export function load() { seen = get(GAME); return open(seen); }
/** Saves the company. A company from a later version is never written over; launch() puts it aside first. */
export function save(s) {
  const was = get(GAME); if (was && was !== seen && parse(was)?.v > SAVE_VERSION) return false;
  const text = JSON.stringify(s); let ok = put(GAME, text);
  while (!ok && earlier().length) { put(OLD, JSON.stringify(earlier().slice(0, -1))); ok = put(GAME, text); } // no room: the oldest one goes first
  failed = !ok; if (ok) seen = text; return ok;
}
export const lost = () => failed;
/** True when another tab has saved since this page last did. */
export const moved = () => { const now = get(GAME); return !!now && now !== seen; };

/** Companies put aside, the latest first: { at, name, month, text }. */
export const earlier = () => { const l = parse(get(OLD)); return Array.isArray(l) ? l : []; };
/** Puts the stored company, or the one given, aside. One that was never played isn't worth keeping. */
export function aside(text = get(GAME)) {
  if (!text) return; const g = parse(text); if (g && !g.history?.length) return;
  const same = x => x.text === text || g && x.seed === g.seed && x.name === g.name && x.month <= g.month, old = earlier(), l = [{ at: Math.max(Date.now(), ...old.map(x => x.at + 1)), name: g?.name || 'A company', seed: g?.seed, month: g?.month ?? 0, text }, ...old.filter(x => !same(x))].slice(0, MOST);
  while (l.length && !put(OLD, JSON.stringify(l))) l.pop();
}
/** Opens one of them and puts the current one aside in its place. */
export function bring(at) { const x = earlier().find(y => y.at === at), got = x && open(x.text); if (got?.state !== 'ok') return got; aside(); put(OLD, JSON.stringify(earlier().filter(y => y.at !== at))); seen = get(GAME); return got; }
/** The version on the server may be newer than the files the browser has kept. Fetches them again before the page reloads. */
export async function refresh() {
  const files = [...new Set([location.href.split('#')[0], ...performance.getEntriesByType('resource').map(x => x.name)])].filter(x => x.startsWith(location.origin) && /\/$|\.(js|css|html)$/.test(x.split('?')[0]));
  await Promise.race([Promise.allSettled(files.map(f => fetch(f, { cache: 'reload' }))), new Promise(r => setTimeout(r, 8000))]); location.reload();
}

/* The Claude preview: a page there can lose what the browser keeps, so the company is also kept in the preview's own database, for its owner only. */
let doc = null, timer = 0, last = '';
/** Calls found({ at, text }) with the company in the database, if there is one. Nothing is written there before it has been read. */
export async function cloud(found) {
  try {
    const db = await window.claude?.use?.('db'); if (!db) return; const d = db.doc('saves/current'), x = await d.get();
    if (x.metadata?.fromCache && !x.exists) return; const v = x.exists ? x.data() : null; doc = d; if (typeof v?.text === 'string') { last = v.text; found({ at: v.at, text: v.text }); }
  } catch { /* not in the preview, or somebody else's */ }
}
export function send(s, wait = 2500) {
  if (!doc) return; clearTimeout(timer); timer = setTimeout(async () => { const text = JSON.stringify(s); if (text === last) return; try { await doc.set({ at: Date.now(), name: s.name, month: s.month, text }); last = text; } catch { /* tried again at the next change */ } }, wait);
}

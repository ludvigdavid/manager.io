// Where the company is kept. The rule is that nothing played is ever thrown away: a company that is replaced, or can't be opened, is put aside and can be opened again.
import { SAVE_VERSION, upgrade, cleanPlan } from './engine.js';

const GAME = 'manager-game', OLD = 'manager-earlier', MOST = 5;
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
const parse = t => { try { return JSON.parse(t); } catch { return null; } };
let seen = null, failed = false; // seen: what this page last read or wrote, to notice when another tab has played on

const tag = s => { s.id ||= 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }; // the same for as long as the company lives
/** Opens a stored company. state: ok, none, newer (saved by a later version than this one) or broken. */
export const idOf = g => g?.id || 'c' + ((g?.seed || 0) >>> 0); // older saves have no id until they are saved again
export function open(text) {
  if (!text) return { state: 'none' }; const g = parse(text); if (!g?.history) return { state: 'broken' };
  if (g.v > SAVE_VERSION) return { state: 'newer', name: g.name, month: g.month };
  try { const s = upgrade(g); if (s) { cleanPlan(s); if (!Number.isFinite(s.b.cash)) throw Error('cash'); } return s ? { state: 'ok', s } : { state: 'broken' }; } catch (e) { console.error(e); return { state: 'broken' }; }
}
export function load() { seen = get(GAME); return open(seen); }
/** Saves the company. A company from a later version is never written over; launch() puts it aside first. */
export function save(s) {
  tag(s);
  const was = get(GAME); if (was && was !== seen && parse(was)?.v > SAVE_VERSION) return false;
  const text = JSON.stringify(s); let ok = put(GAME, text);
  while (!ok && earlier().length && put(OLD, JSON.stringify(earlier().slice(0, -1)))) ok = put(GAME, text); // no room: the oldest one goes first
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
  const same = x => x.text === text || g && x.id === idOf(g) && x.month <= g.month, old = earlier(), l = [{ at: Math.max(Date.now(), ...old.map(x => x.at + 1)), name: g?.name || 'A company', id: g ? idOf(g) : undefined, month: g?.month ?? 0, text }, ...old.filter(x => !same(x))].slice(0, MOST);
  while (l.length && !put(OLD, JSON.stringify(l))) l.pop();
}
/** Opens one of them and puts the current one aside in its place. */
export function bring(at) { const x = earlier().find(y => y.at === at), got = x && open(x.text); if (got?.state !== 'ok') return got; aside(); put(OLD, JSON.stringify(earlier().filter(y => y.at !== at))); seen = get(GAME); return got; }
/** The version on the server may be newer than the files the browser has kept. Fetches them again before the page reloads. */
export async function refresh() {
  const files = [...new Set([location.href.split('#')[0], ...performance.getEntriesByType('resource').map(x => x.name)])].filter(x => x.startsWith(location.origin) && /\/$|\.(js|css|html)$/.test(x.split('?')[0]));
  await Promise.race([Promise.allSettled(files.map(f => fetch(f, { cache: 'reload' }))), new Promise(r => setTimeout(r, 8000))]); location.reload();
}

/* The Claude preview: a page there can lose what the browser keeps, so every company is also kept in the preview's own database, one document each, for its owner
   only. Nothing is written before the database has been read, and a company that has come further there is copied before an older one takes its place. */
const code = async t => { if (!globalThis.CompressionStream) return { text: t }; const b = new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let x = ''; for (let i = 0; i < b.length; i += 8192) x += String.fromCharCode(...b.subarray(i, i + 8192)); return { z: btoa(x) }; }; // a document holds 256 KB at most, a long game more
const decode = async v => (typeof v?.text === 'string' ? v.text : v?.z ? new Response(new Blob([Uint8Array.from(atob(v.z), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : null);
let base = null, timer = 0, busy = null, next = null, tell = () => {}; const kept = new Map(); // document: { doc, id, at, name, month, text }
/** state: none (not in the preview), wait, on, fail (the last company could not be saved) or no (nothing can be saved here). at and month: what was saved last. */
export const cloud = { state: 'none', at: 0, month: 0 };
/** Connects to the database and reads what is there. change() is called whenever the state does. */
export async function connect(change) {
  tell = change; if (!globalThis.window?.claude?.use) return; cloud.state = 'wait'; tell();
  try {
    const db = await window.claude.use('db'); if (!db) throw Error('no database'); const all = db.collection('saves'); let x = await all.get();
    for (let i = 0; i < 3 && x.metadata?.fromCache; i++) { await new Promise(r => setTimeout(r, 1500 * (i + 1))); x = await all.get(); }
    if (x.metadata?.fromCache) throw Error('no answer');
    for (const d of x.docs) { try { const v = d.data(), text = await decode(v), g = text && parse(text); if (g?.history) kept.set(d.id, { doc: d.id, id: idOf(g), at: v.at || 0, name: g.name, month: g.month, text }); } catch { /* the others can still be read */ } }
    base = db; cloud.state = 'on';
    for (const e of earlier()) if (e.id && !(kept.get(e.id)?.month >= e.month)) await write(e.text, e.at); // those put aside in this browser are kept there too
  } catch { if (!base) cloud.state = 'no'; }
  tell();
}
async function write(text, at = Date.now()) {
  const g = parse(text), id = idOf(g), was = kept.get(id); if (was?.text === text) return;
  if (was && was.month > g.month) { const c = `${id}-${was.month}`; await base.doc('saves/' + c).set({ at: was.at, name: was.name, month: was.month, ...await code(was.text) }); kept.set(c, { ...was, doc: c }); }
  await base.doc('saves/' + id).set({ at, name: g.name, month: g.month, ...await code(text) }); kept.set(id, { doc: id, id, at, name: g.name, month: g.month, text });
}
// One write at a time, always of the latest
async function run() {
  if (busy) return; busy = true;
  while (next) { const t = next; next = null; try { await write(t); Object.assign(cloud, { state: 'on', at: Date.now(), month: parse(t).month }); } catch { cloud.state = 'fail'; if (!next) { clearTimeout(timer); timer = setTimeout(() => { next ||= t; run(); }, 15000); tell(); break; } } tell(); }
  busy = false;
}
/** Saves the company there: at once when a month has closed or the page is put away, otherwise when the player has stopped for a moment. */
export function send(s, now) {
  if (!base) return; tag(s); next = JSON.stringify(s); clearTimeout(timer); const was = kept.get(idOf(s)); if (now || !was || was.month !== s.month) run(); else timer = setTimeout(run, 1500);
}
/** The companies kept in the preview, the latest first. */
export const online = () => [...kept.values()].sort((a, b) => b.at - a.at);
/** Everything put aside, here and in the preview, without the company that is open. */
export function others(s) {
  const l = earlier().map(x => ({ ...x, key: String(x.at) })), has = x => l.some(y => y.id === x.id && y.month >= x.month) || s?.begun && idOf(s) === x.id && s.month >= x.month;
  return [...l, ...online().filter(x => x.month && !has(x)).map(x => ({ ...x, key: x.doc, online: true }))].sort((a, b) => b.at - a.at);
}
/** Opens one of others(), and puts the company that is open aside. */
export function fetchBack(key) { const x = kept.get(key); if (!x) return bring(+key); const got = open(x.text); if (got.state === 'ok') { aside(); seen = get(GAME); } return got; }

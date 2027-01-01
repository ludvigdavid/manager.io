// What you know about the competitors. Anyone can see the price in the shops and read the yearly reports (annual.js), and has to make up their own mind. Everything else has to be found out, comes as a range, and grows old.
// Level 1 public, 2 estimates (what kind of company it is, material, shops, sales, ads, orders they take), 3 insight (how customers see them, costs, finances), 4 early warning (what they plan). Pure functions.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as M from './rivals.js';
import * as Mk from './markets.js';
import * as Pay from './pay.js';
import { help } from './coach.js';

const R = C.research, r = Math.round, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), kr = n => E.fmt(n) + '\u00a0kr';
export const LEVELS = [
  { name: 'Public', note: 'The price in the shops and the yearly report' }, { name: 'Estimates', note: 'Material, shops, sales, ads and what they take from you' },
  { name: 'Insight', note: 'How customers see them, what a pair costs them, and their finances' }, { name: 'Early warning', note: 'What they seem to be planning' },
];
// The level each figure takes, and how wide the range is there: a share of the figure, or points for what is counted in points
const KEYS = {
  sold: { at: 2, of: v => now(v)?.sold }, rev: { at: 2, of: v => now(v)?.rev }, ads: { at: 2, of: v => v.ads * 25000, least: 25000 },
  brand: { at: 3, of: v => v.brand, points: 14 }, sat: { at: 3, of: v => v.sat, points: 14 }, unit: { at: 3, of: v => made(v) },
  margin: { at: 3, of: v => (v.hist.length ? M.share(v.hist.slice(-12)) : undefined), points: 8 }, solidity: { at: 3, of: v => M.solidity(v), points: 18 }, cash: { at: 3, of: v => v.b.cash, least: 200000 },
};
const torn = (s, v, k) => made(v) * (1 + slip(chance(s, v.id, 'torn')) * 0.05) * k;
const now = v => v.hist[v.hist.length - 1], made = v => r((M.matter(v).material + E.labour()) * (v.p || 1));
/** Always the same for the same company, figure and quarter, so a range doesn't move when you look again. 0 to 1. */
export const slip = u => Math.sign(u * 2 - 1) * Math.pow(Math.abs(u * 2 - 1), 0.75);
export function chance(s, id, key, every = 3) { let h = 2166136261; for (const c of `${s.id || s.name}|${id}|${key}|${Math.floor(s.month / every)}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

/* ---------- How much is known ---------- */
const mem = (s, id) => s.know?.[id] || {};
/** 0 to 100. The advisor in Learning follows the trade for you, enough for estimates. */
export const points = (s, id) => Math.max(mem(s, id).p || 0, (own => (own > 50 ? 95 : own >= 20 ? R.levels[2] : 0))(s.shares?.[id]?.own || 0), help(s) === 'learn' ? R.levels[1] + 10 : 0);
/** Whoever sits on the board knows more, and whoever decides knows nearly everything (see points). */
export const level = (s, id) => { const p = points(s, id); return R.levels.filter(x => p >= x).length; };
/** Those a monitoring budget is divided between: every competitor in the countries you sell in. */
export const followed = s => [s.rivals, ...(s.markets || []).map(mk => mk.rivals)].flatMap(m => m.list).filter(v => !v.closed);
export const budget = s => s.plan.watch || 0;
/** Where the knowledge ends up if the budget stays. More money helps less and less, and a marketing manager gets more out of it. */
export const reached = (s, kr = budget(s), n = followed(s).length) => clamp(Math.sqrt(kr / Pay.prices(s) / Math.max(1, n)) * R.reach * (s.rd ? C.rd.better : 1) * (E.has(s, 'marketing') ? 1.3 : 1) / (1 - R.keep), 0, 100);

/* ---------- What is known ---------- */
/** One figure as you know it: {lo, hi, mid, off, m}, or null when it isn't known. m is set when it comes from a study and says from which month. */
export function est(s, v, key) {
  const K = KEYS[key], true_ = K.of(v), list = [], p = points(s, v.id), need = R.levels[K.at - 1], width = w => (K.points ? K.points * w / R.wide : Math.max(Math.abs(true_) * w, (K.least || 0) * w));
  if (true_ === undefined || !Number.isFinite(true_)) return null;
  if (p >= need) list.push({ val: true_, w: R.sharp + (R.wide - R.sharp) * (100 - p) / (100 - need) });
  const d = mem(s, v.id), old = { brand: d.asked, sat: d.asked, unit: d.torn, sold: d.told, rev: d.told }[key];
  if (old?.[key] !== undefined && (key !== 'unit' || !since(v, old.m))) list.push({ val: old[key], w: R.sharp + R.ages * (s.month - old.m), m: old.m });
  const best = list.sort((a, b) => a.w - b.w)[0]; if (!best || best.w > R.wide * 1.3) return null;
  const half = K.points ? K.points * best.w / R.wide : Math.max(Math.abs(best.val) * best.w, (K.least || 0) * best.w), mid = best.val + slip(chance(s, v.id, key)) * half * (help(s) === 'real' ? 1.25 : 1.15), step = Math.pow(10, Math.floor(Math.log10(Math.max(1, half * 2)))) / (half * 2 < 30 && !K.points ? 2 : 1), to = x => r(x / Math.max(1, step)) * Math.max(1, step);
  const floor = ['cash', 'margin', 'solidity'].includes(key) ? -Infinity : 0, top = ['brand', 'sat', 'solidity'].includes(key) ? 100 : Infinity;
  let lo = clamp(to(mid - half), floor, top), hi = clamp(to(mid + half), floor, top); if (lo === hi) { if (hi + step <= top) hi += step; else lo -= step; } // never one exact figure
  return { lo, hi, mid: clamp(mid, floor, top), ...(best.m === undefined ? {} : { m: best.m }) };
}
/** The best guess, or null. For sums and theory that need one figure. */
export const mid = (s, v, key) => est(s, v, key)?.mid ?? null;
/** How far off an estimate of something about them is, as a factor. Small when it is known well, but never quite exact. */
export const off = (s, v, key) => { const p = points(s, v.id); return 1 + slip(chance(s, v.id, key)) * (p >= R.levels[3] ? 0.05 : p >= R.levels[2] ? 0.1 : 0.3); };
/** A range for anything else that nobody knows exactly, such as the size of the market. The truth can be anywhere in it, or just outside, and it stays the same when you look again. */
export function about(s, key, n, half = 0.2, least = 1, top = Infinity) {
  const w = Math.max(Math.abs(n) * half, least), step = Math.pow(10, Math.floor(Math.log10(w * 2))) / (w * 2 / Math.pow(10, Math.floor(Math.log10(w * 2))) < 4 ? 2 : 1), mid = n + slip(chance(s, 'about', key)) * w * 1.15, to = x => Math.min(top, r(x / step) * step), lo = to(mid - w), hi = to(mid + w);
  return hi > lo ? { lo, hi } : { lo: lo - step, hi };
}
/** A new model since the month means that the shoe that was taken apart is no longer sold. */
const since = (v, m) => v.moves.some(x => x.m > m && /^Released/.test(x.text));

/** The material of their shoe, or null when nobody has looked. */
export const quality = (s, v) => (level(s, v.id) > 1 || mem(s, v.id).torn && !since(v, mem(s, v.id).torn.m) ? v.quality : null);
/** Those who are known to sell a copy of the player's shoe. */
export const copies = s => s.rivals.list.filter(v => v.copy && !v.closed && level(s, v.id) > 1);
/** Is enough known about what everyone sells to say how large the market is, and the player's share of it? */
export const market = s => s.rivals.list.every(v => v.closed || est(s, v, 'rev'));

/* ---------- What they do ---------- */
const HIDDEN = [[/^(Spends more on|Cut back on)/, 2], [/^(Borrowed|Bought another|Sold a production|Paid )/, 3], [/^Started work/, 4]];
const seen = (s, id, x) => { const h = HIDDEN.find(y => y[0].test(x.text)); return /^(Closed down|Is back|Entered|Left the market)/.test(x.text) || level(s, id) >= (h ? h[1] : 2); };
export const moves = (s, v) => v.moves.filter(x => seen(s, v.id, x));
export const movesIn = (s, month) => M.movesIn(s, month).filter(x => seen(s, x.id, x));
/** What they seem to be planning. It is hearsay: some of it never happens. */
export function warnings(s, v) {
  if (v.closed || level(s, v.id) < 4) return []; const x = M.about(v), out = [], add = (icon, text, id) => out.push({ icon, text, id }), price = M.shelf(v), l = v.wants, avg = l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
  if (v.model) add('pen', `They have ordered new material. A new model may be out in ${v.model > 1 ? `about ${v.model} months` : 'a month'}`, 'model');
  else if (chance(s, v.id, 'rumour') < R.rumour) add('pen', 'Suppliers talk about a new model from them', 'model');
  const soon = [0, 1].some(i => (s.month + i) % x.every === x.at && s.month + i >= v.hold); if (soon) {
    const others = [...s.rivals.list.filter(b => b !== v && !b.closed).map(b => [M.shelf(b), b.quality]), [E.shelfPrice(s), s.plan.quality]], low = Math.min(...others.map(b => b[0])), near = others.filter(b => b[1] === v.quality), margin = M.share(v.hist.slice(-3)), up = 'They talk about raising the price', down = 'They discuss a lower price with their shops';
    if (x.way === 'cheapest') { if (v.red > 3) add('tag', up, 'up'); else if (low * 0.97 < v.price || margin > 6) add('tag', down, 'down'); } else if (x.way === 'proud') { if (v.red > 4) add('tag', down, 'down'); else if (margin > 4) add('tag', up, 'up'); }
    else if (x.way === 'trend') { const to = v.fresh > 0.99 ? 1190 : v.fresh > 0.9 ? 1090 : 980, p = to * (v.p || 1) * (x.dear || 1); if (Math.abs(p - price) > 40) add('tag', p < price ? down : up, p < price ? 'down' : 'up'); } else if (near.length) { const d = near.reduce((a, b) => a + b[0], 0) / near.length - v.price; if (Math.abs(d) > 60) add('tag', d < 0 ? down : up, d < 0 ? 'down' : 'up'); }
  }
  if (!v.sale && !x.never && avg && v.units > avg * x.saleAt * 0.93) add('percent', 'Their stock is piling up. A sale may be near', 'sale');
  if (v.b.cash < 150000) add('coins', 'They pay their suppliers late', 'poor');
  return out;
}

/* ---------- Finding out ---------- */
const study = s => (s.plan.study ||= {});
export const COSTS = { tear: (s, v) => M.shelf(v) + Pay.cost(s, R.tear.cost), ask: s => Pay.cost(s, R.ask.cost), report: s => Pay.cost(s, R.report.cost), demand: (s, kind) => (kind === 'quick' && help(s) === 'learn' ? 0 : Pay.cost(s, C.demand.kinds[kind].cost)) };
/** id is a competitor for tear, and a country ('se' at home) for ask and report. */
export const chosen = (s, kind, id) => !!s.plan.study?.[kind]?.includes(id);
export function toggle(s, kind, id) { const l = study(s)[kind] ||= []; if (l.includes(id)) l.splice(l.indexOf(id), 1); else l.push(id); }
const listOf = (s, land) => (land === 'se' ? s.rivals : Mk.get(s, land)?.rivals)?.list.filter(v => !v.closed) || [];
const everyone = s => [s.rivals, ...(s.markets || []).map(mk => mk.rivals)].flatMap(m => m.list);
/** What the studies chosen for this month cost, without the monthly budget. */
export function ordered(s) {
  const p = s.plan.study; if (!p) return 0; const all = everyone(s);
  return (p.tear || []).reduce((a, id) => { const v = all.find(x => x.id === id && !x.closed); return a + (v ? COSTS.tear(s, v) : 0); }, 0) + (p.demand || []).reduce((a, n) => a + n, 0) + ['ask', 'report'].reduce((a, k) => a + (p[k] || []).filter(l => listOf(s, l).length).length * COSTS[k](s), 0);
}
/** The month's work: what was known fades, the budget and the studies add to it. Runs after the competitors have played the month. */
export function month(s) {
  const know = s.know ||= {}, notes = [], p = s.plan.study || {}, add = (id, n) => { const k = know[id] ||= {}; k.p = clamp((k.p || 0) + n, 0, 100); return k; };
  for (const k of Object.values(know)) k.p = r((k.p || 0) * R.keep * 10) / 10;
  const l = followed(s), gain = reached(s) * (1 - R.keep); if (gain) for (const v of l) add(v.id, gain);
  const all = everyone(s); for (const id of p.tear || []) { const v = all.find(x => x.id === id && !x.closed); if (!v) continue; add(id, R.tear.gain).torn = { m: s.month, unit: made(v), quality: v.quality }; notes.push(`You took a ${C.unit} from ${M.about(v).name} apart. It costs them between ${E.fmt(r(torn(s, v, 0.94) / 10) * 10)} and ${kr(r(torn(s, v, 1.06) / 10) * 10)} to make`); }
  for (const land of p.ask || []) { const q = listOf(s, land); for (const v of q) add(v.id, R.ask.gain).asked = { m: s.month, brand: v.brand, sat: v.sat }; if (q.length) notes.push('The customer survey is ready, under Strategy and Market'); }
  for (const land of p.report || []) { const q = listOf(s, land); for (const v of q) { const h = v.hist.slice(0, -R.report.old).slice(-3); if (!h.length) continue; add(v.id, R.report.gain).told = { m: h.at(-1).m, sold: r(h.reduce((a, x) => a + x.sold, 0) / h.length), rev: r(h.reduce((a, x) => a + x.rev, 0) / h.length) }; } if (q.length) notes.push('The industry report has come, under Strategy and Market'); }
  delete s.plan.study; return notes;
}
/** A report has nothing to tell before the competitors have been followed for some months. */
export const reportable = (s, land) => listOf(s, land).some(v => v.hist.length > R.report.old);
/** What customers weigh when they choose this company, strongest first. Needs insight or a survey. */
export function why(s, v) {
  const b = mid(s, v, 'brand'), t = mid(s, v, 'sat'); if (b === null || t === null) return null; const q = M.matter(v), worth = q.ref * (v.p || 1) * (M.about(v).dear || 1) * (0.86 + b / 360);
  const l = [['The price', (worth - M.shelf(v)) / worth * 100, 'The price puts people off'], ['The name', (b - 50) * 0.8, 'Few think much of the name'], ['Good experiences', (t - 60) * 0.8, 'Many have been disappointed'], ['The latest model', (v.fresh - 0.92) * 120, 'The shoe looks old']];
  return { good: l.filter(x => x[1] > 3).sort((a, c) => c[1] - a[1]).map(x => x[0]), bad: l.filter(x => x[1] < -3).sort((a, c) => a[1] - c[1]).map(x => x[2]) };
}
/** What people in charge would have known already, for companies from before market research. */
export const start = s => { s.know = Object.fromEntries(everyone(s).map(v => [v.id, { p: R.start }])); };

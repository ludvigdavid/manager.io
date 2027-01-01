// The emergency meeting: what made the result break from its usual level, what each manager says about it, and what they suggest together.
// The causes come from the accounts and add up to the whole difference. Each suggestion is worked out by playing the year ahead with and without it, one on top of the other, so that they add up too.
// What is found is kept as it was said, so the meeting reads the same afterwards. Pure functions, except call(), yes(), no() and lead().
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Y from './economy.js';
import * as P from './people.js';
import * as Mk from './markets.js';
import * as St from './staff.js';
import * as Ord from './orders.js';
import * as Ch from './change.js';
import * as Run from './running.js';
import { copy } from './copy.js';

const r = Math.round, X = C.crisis, sum = (l, f) => l.reduce((a, x) => a + f(x), 0), mean = (l, f) => l.length ? sum(l, f) / l.length : 0, mid = l => { const a = [...l].sort((x, y) => x - y); return a[a.length >> 1] ?? 0; };
const rev = h => h.pl.revenue, pre = h => h.pl.pretax, once = h => (h.pl.design || 0) + (h.pl.odd || 0) + (h.pl.losses || 0);
/** The months that broke from the usual, the latest in a row, and the ones before them to compare with. */
export function window(s) {
  const l = s.history, usual = mid(l.slice(-18).map(pre)), size = mean(l.slice(-12), rev); let n = 0; while (n < 6 && n < l.length - 3 && pre(l.at(-1 - n)) < 0 && pre(l.at(-1 - n)) < usual - size * X.off) n++;
  const broke = n > 0, k = broke ? n : Math.min(3, Math.floor(l.length / 3)), all = l.slice(-k - 12, -k), ok = all.filter(h => pre(h) >= usual - size * X.off && (usual < 0 || pre(h) > 0)); return { broke, bad: l.slice(-k), good: (broke && ok.length > 2 ? ok : all).slice(-6) };
}
/** Is it a real emergency? At least two months of loss in a company that used to earn money, when neither the season, a new model nor a plan they already knew about explains it. */
export function alarm(s) {
  if (s.over || s.history.length < 12 || !caller(s)) return false; const { broke, bad } = window(s), n = bad.length; if (!broke || n < X.months) return false;
  const year = s.history.slice(-n - 12, -n), size = mean(year, rev), last = bad.map(h => s.history.find(x => x.m === h.m - 12)).filter(Boolean); if (mean(year, pre) < size * 0.02) return false;
  if (last.length === n && sum(bad, pre) > sum(last, pre) - size * X.off * n) return false;
  if (sum(bad, h => pre(h) - once(h)) > mean(year, h => pre(h) - once(h)) * n * 0.5) return false;
  const f = s.shift, age = Ch.age(s); if (age && f.path && sum(s.history.filter(h => h.m >= f.m), pre) > sum(f.path.slice(0, age), v => v) - size * X.off * age) return false;
  const c = s.crisis; if (c) { const since = s.history.filter(h => h.m >= c.m); if (!since.some((h, i) => i > 1 && pre(h) > 0 && pre(since[i - 1]) > 0 && pre(since[i - 2]) > 0)) return false; }
  return true;
}
export const caller = s => ['cfo', 'ceo'].find(id => E.has(s, id)) || null;
/** Who can be there, and why it can't be held when it can't. */
export const there = s => C.managers.map(x => x.id).filter(id => E.has(s, id));
export const ready = s => s.history.length < 6 ? 'There have to be six closed months to compare' : !there(s).length ? 'You have no managers to meet' : null;

/* ---------- What changed ---------- */
const OWNER = { shoe: ['sales', 'marketing'], price: ['sales', 'marketing'], fewer: ['sales', 'marketing'], cost: ['production'], missed: ['production'], idle: ['production'], model: ['sales', 'marketing'], ads: ['marketing', 'sales'], people: ['sales', 'cfo'], rooms: ['production', 'cfo'], once: ['cfo'], interest: ['cfo'], season: ['cfo'], climate: ['cfo'] };
const KEY = { shoe: ['quality'], price: ['price', 'promo'], idle: ['workers'], missed: ['workers', 'lines'], model: ['model'], ads: ['ads'], people: ['reps', 'service'], rooms: ['lines', 'place'] };
const COUNT = ['workers', 'reps', 'lines', 'ads'];
const logs = s => [...Object.entries(s.people?.list || {}).map(([id, p]) => [id, p]), ...(s.gone || []).map(g => [g.id, g])];
/** Who decided it and when, from the managers' records, or else from what changed between two months. */
function decided(s, id, from, worse) {
  // More people, ads or lines explain a higher cost, and fewer of them explain orders that couldn't be delivered
  const keys = KEY[id]; if (!keys) return null; const up = worse === (id !== 'missed'), way = (k, a, b) => !COUNT.includes(k) || typeof a !== 'number' || (up ? b > a * 1.1 : b < a * 0.9); let best = null, last = s.history.at(-1).m;
  for (const [who, p] of logs(s)) for (const x of p.log || []) if (keys.includes(x.key) && x.m >= from - 4 && x.m <= last && !(id === 'model' && !x.to) && way(x.key, x.from, x.to)) if (!best || Math.abs(x.m - from) < Math.abs(best.m - from)) best = { m: x.m, by: who, name: p.n && typeof p.n === 'string' ? p.n : p.name, key: x.key, from: x.from, to: x.to };
  if (best) return best; const f = { shoe: 'quality', price: 'price', idle: 'workers', people: 'reps', rooms: 'lines' }[id]; if (!f) return null;
  const l = s.history; for (let i = l.length - 1; i > 0 && l[i].m >= from - 4; i--) if (l[i][f] !== undefined && l[i - 1][f] !== undefined && l[i][f] !== l[i - 1][f] && way(f, l[i - 1][f], l[i][f])) {
    const m = l[i].m, mail = id === 'shoe' && (s.mail || []).find(x => x.said?.shoe && x.m === m); return { m, by: 'you', key: f, from: l[i - 1][f], to: l[i][f], ...(mail ? { asked: mail.f.as } : {}) };
  }
  return null;
}
/** The difference between the two periods in profit a month, split into causes. They add up to all of it. */
export function causes(s, w = window(s)) {
  const { good, bad } = w, d = k => mean(bad, h => [].concat(k).reduce((a, x) => a + (h.pl[x] || 0), 0)) - mean(good, h => [].concat(k).reduce((a, x) => a + (h.pl[x] || 0), 0)), all = mean(bad, pre) - mean(good, pre);
  const at = (l, f) => mean(l, h => f(Mk.all(h))), u0 = at(good, x => x.sold), u1 = at(bad, x => x.sold), w0 = at(good, x => x.want), w1 = at(bad, x => x.want), part = l => mean(l, h => h.pl.revenue) / Math.max(1, mean(l, h => Mk.all(h).sold)), cost = l => mean(l, h => (h.pl.material || 0) + (h.pl.goodsAbroad || 0) + (h.pl.making || 0) + (h.pl.shipping || 0) + (h.pl.export || 0)) / Math.max(1, mean(l, h => Mk.all(h).sold));
  const m0 = part(good) + cost(good), shops = l => mean(l, h => (h.sold ? (h.sold - h.online) / h.sold : 0)), sea = l => mean(l, h => Y.seasonOf(h.m, shops(l))), air = l => mean(l, h => h.climate || 1), v = {};
  // Pairs: the season and the economy by themselves, what couldn't be delivered, and the customers' own choice
  const gone = s0 => s0 * m0, k1 = sea(bad) / sea(good), k2 = air(bad) / air(good), miss = (w0 - u0) - (w1 - u1), pairs = (u1 - u0) * m0;
  v.season = gone(w0 * (k1 - 1)); v.climate = gone(w0 * k1 * (k2 - 1)); v.missed = gone(miss); v.fewer = pairs - v.season - v.climate - v.missed; v.price = (part(bad) - part(good)) * u1; v.cost = (cost(bad) - cost(good)) * u1;
  const q = good.at(-1)?.quality, i = s.history.findIndex((h, j, l) => j && h.m >= good[0].m && h.quality && l[j - 1].quality && h.quality !== l[j - 1].quality), shoe = i > 0 && bad.at(-1).quality !== (s.history[i - 1].quality || q), p0 = mean(good, h => h.price), moved = Math.abs(mean(bad, h => h.price) / p0 - 1) > 0.03 || bad.some(h => h.promo !== good.at(-1).promo);
  if (shoe) { v.shoe = v.fewer + v.price + v.cost; v.fewer = v.price = v.cost = 0; } else if (moved) { v.price += v.fewer; v.fewer = 0; } else { v.fewer += v.price; v.price = 0; }
  v.idle = d('idle'); v.ads = d(['marketing', 'adsAbroad']); v.people = d(['salesStaff', 'service', 'admin', 'bonus', 'officeAbroad']); v.rooms = d(['lineRent', 'rent', 'depreciation']); v.model = d('design'); v.once = d(['losses', 'other', 'disposal', 'impairment', 'shares']); v.interest = d('interest');
  const from = bad[0].m, big = Math.max(Math.abs(all) * X.small, 1000), list = Object.entries(v).filter(x => Math.abs(x[1]) >= big).sort((a, b) => (all < 0 ? a[1] - b[1] : b[1] - a[1])).slice(0, X.most).map(([id, x]) => { const y = decided(s, id, shoe && id === 'shoe' ? s.history[i].m : from, x < 0); return { id, v: r(x), ...(y ? { by: y } : {}), ...ends(s, id), who: (OWNER[id] || []).find(o => E.has(s, o)) || caller(s) || there(s)[0] || null }; });
  const before = r(mean(good, pre)), now = r(mean(bad, pre)), left = now - before - sum(list, x => x.v); if (Math.abs(left) > 0) list.push({ id: 'rest', v: left, small: 1 });
  return { before, now, from, n: bad.length, good: good.length, list, shoe: shoe ? { from: s.history[i - 1].quality, to: bad.at(-1).quality, m: s.history[i].m } : null, facts: { u0: r(u0), u1: r(u1), p0: r(p0), p1: r(mean(bad, h => h.price)), miss: r(w1 - u1), workers: bad.at(-1).workers, was: good.at(-1)?.workers } };
}
/** Does it pass by itself? end: the last month of it, or true when nobody can say when. */
function ends(s, id) {
  if (id === 'model') return { end: s.model ? s.month + s.model - 1 : s.history.at(-1).m }; if (id === 'once') return { end: s.history.at(-1).m }; if (id === 'season' || id === 'climate') return { turns: 1 };
  if (id === 'idle') { const l = St.team(s, 'workers').filter(x => x.out !== undefined); if (l.length) return { end: Math.max(...l.map(x => x.out)), on: l.length }; } return {};
}

/* ---------- What to do ---------- */
/** The staff the coming orders take, when they can be there: what was ordered lately, moved to the season then. */
function hands(t) {
  const l = t.history.slice(-3), now = E.expected(t) + Mk.expected(t, t.month), then = [0, 1, 2, 3].map(i => i + St.wait(t, 'workers')), base = Y.season(t.month), need = Math.max(...[mean(then, i => now * Y.season(t.month + i) / base), l.length && now > t.workers * E.output(t) ? now : 0]); return Ch.crew(t, need * 1.05);
}
/** The coming year with nothing left to chance. staff: the people in production follow the orders, and otherwise stay as they are today. part: how many of the customers there are. */
export function ahead(s, staff, sets = [], part = 1, n = X.ahead) {
  let t = Ch.slim(s); t.offer = t.news = null; t.accepted = false; if (part !== 1) t.scale = (t.scale || 1) * part; for (const [k, v] of sets) Ord.KEYS[k]?.put(t, v); E.cleanPlan(t); const out = []; let low = t.b.cash;
  for (let i = 0; i < n && !t.over; i++) { if (i) { t.plan.model = false; t.accepted = false; t.offer = null; } if (staff && !E.buys(t)) t.plan.workers = hands(t); if (t.plan.follow || staff) t.plan.make = E.followed(t); E.cleanPlan(t); t = E.step(t, { noise: false, rivals: true }); const h = t.history.at(-1); out.push(h.pl.pretax); low = Math.min(low, h.b.cash); }
  const over = !!t.over; while (out.length < n) out.push(Math.min(0, out.at(-1) ?? 0)); const sure = sum(out, v => v); return { l: out, sum: sure, all: sure - (over ? 1e9 : 0), low: r(low), over };
}
const PRICES = [0.9, 1.05, 1.1, 1.2];
/** Everything the managers can think of, each with the one who would suggest it. */
function ideas(s) {
  const out = [], step = C.price.step, add = (id, who, sets, more = {}) => out.push({ id, who: who.find(x => E.has(s, x)) || caller(s) || there(s)[0], sets, ...more }), ads = Ord.KEYS.ads.get(s), away = Mk.open(s).filter(m => m.id !== s.plan.exit);
  if (s.plan.promo !== 'none') add('promo', ['marketing', 'sales'], [['promo', 'none']]);
  for (const k of PRICES) { const p = Math.max(C.price.min, Math.min(E.topPrice(s), r(s.plan.price * k / step) * step)); if (p === s.plan.price) continue; const far = away.map(m => { const [lo, hi, st] = Mk.priceRange(s, m.id); return ['price_' + m.id, Math.max(lo, Math.min(hi, r(m.price * k / st) * st))]; }); add(k > 1 ? 'up' : 'down', ['sales', 'marketing'], [['price', p], ...far], { set: 'price' }); if (far.length && k > 1) add('up', ['sales', 'marketing'], [['price', p]], { set: 'price' }); }
  if (s.plan.model && !s.model) add('wait', ['cfo', 'sales'], [['model', false]]);
  if (ads > 0) { add('less', ['cfo'], [['ads', r(ads / 2000) * 1000]], { set: 'ads' }); add('more', ['marketing'], [['ads', r(ads * 1.5 / 1000) * 1000]], { set: 'ads' }); }
  const adsFar = away.filter(m => m.ads > 0); if (adsFar.length) add('lessfar', ['cfo'], adsFar.map(m => ['ads_' + m.id, r(m.ads / 2000) * 1000]));
  if (s.plan.reps >= 3) add('fewerreps', ['cfo'], [['reps', r(s.plan.reps * 0.67)]], { set: 'reps' });
  for (const m of away) add('exit', ['cfo', 'ceo'], [['exit_' + m.id, true]], { land: m.id, set: 'exit' });
  if (!E.buys(s)) { const need = Math.ceil(Math.max(...s.history.slice(-12).map(h => Mk.all(h).want)) * 1.1 / C.line.capacity), have = Ord.KEYS.lines.get(s); if (need < have * 0.85) add('lines', ['production', 'cfo'], [['lines', Math.max(1, need)]]); }
  const f = s.shift, n = Ch.age(s); if (f && n !== null && n < 18 && Ch.by(s)) { const x = Ch.plan(s, f.from); if (x) add('back', ['cfo', 'sales'], Ch.steps(s, x).filter(y => !['make', 'workers', 'follow'].includes(y.key)).map(y => [y.key, y.to]), { to: f.from }); }
  return out;
}
/** What they suggest together: the best first, and each of the next only when it still adds something on top of the ones before. Also the ones somebody wanted that would cost more than they give. */
export function plan(s) {
  let nothing = ahead(s, false); const size = mean(s.history.slice(-12), rev) * X.ahead, least = size * X.worth, rows = []; let now = nothing, staff = false, sets = [];
  if (!E.buys(s)) { const t = ahead(s, true), to = hands(Ch.slim(s)); if (t.all - now.all > least && (to !== s.plan.workers || !s.plan.follow)) { rows.push({ id: 'staff', who: E.has(s, 'production') ? 'production' : caller(s), sets: [['workers', to], ['follow', true]], gain: r((t.sum - now.sum) / X.ahead), first: first(t, now) }); now = t; staff = true; } else if (t.all > now.all) staff = true, now = nothing = t; }
  let left = ideas(s), tried = null; const used = new Set();
  for (let round = 0; round < X.actions && left.length; round++) {
    const l = left.map(x => ({ ...x, run: ahead(s, staff, [...sets, ...x.sets]) })).map(x => ({ ...x, adds: x.run.all - now.all, short: x.run.sum - now.sum })).sort((a, b) => b.adds - a.adds); tried ??= l; const best = l[0]; if (!best || best.adds < least) break;
    rows.push({ id: best.id, who: best.who, sets: best.sets, ...(best.land ? { land: best.land } : {}), ...(best.to ? { to: best.to } : {}), gain: r((best.run.sum - now.sum) / X.ahead), first: first(best.run, now) }); now = best.run; sets = [...sets, ...best.sets]; if (best.set && best.set !== 'exit') used.add(best.set);
    left = l.slice(1).filter(x => x.adds > least * 0.5 && !(x.set && used.has(x.set)) && !(best.id === 'back' && x.set === 'price'));
  }
  const taken = new Set(rows.map(x => x.id)), not = Object.values(Object.fromEntries((tried || []).filter(x => x.adds < -least * 0.5 && x.short < 0 && (x.id !== 'more' || E.has(s, 'marketing')) && ['down', 'more', 'less', 'up', 'back', 'fewerreps', 'exit'].includes(x.id) && !taken.has(x.id)).reverse().map(x => [x.id, x]))).sort((a, b) => b.adds - a.adds).filter(x => x.id !== 'up' || !taken.has('down')).filter((x, i, l) => l.findIndex(y => y.who === x.who) === i).slice(0, X.against).map(x => ({ id: x.id, who: x.who, sets: x.sets, ...(x.land ? { land: x.land } : {}), ...(x.to ? { to: x.to } : {}), v: r(x.short / X.ahead) }));
  const low = rows.length ? ahead(s, staff, sets, 1 - X.fewer) : now, need = -now.low, lend = E.has(s, 'cfo') ? Math.max(0, P.lends(s, E.loanLimit(s)) - s.b.loan - s.plan.loan) : 0; if (need > 0 && lend > 0) rows.push({ id: 'loan', who: 'cfo', sets: [['loan', s.b.loan + s.plan.loan + Math.min(lend, Math.ceil(need * 1.2 / 100000) * 100000)]], gain: 0, first: 0 });
  // As the plan takes them: an ad budget is rounded when it is divided, and so on
  { const t = Ch.slim(s); for (const x of rows) { for (const [k, v] of x.sets) { Ord.KEYS[k].put(t, v); E.cleanPlan(t); } x.sets = x.sets.map(([k]) => [k, Ord.KEYS[k].get(t)]); } }
  for (const x of rows) x.from = x.sets.map(([k]) => Ord.KEYS[k].get(s) ?? null);
  return { rows, not, stay: nothing.l.map(r), path: now.l.map(r), low: low.l.map(r), cash: nothing.low, over: nothing.over, staff };
}
/** What it costs before it gives something back, against the plan without it. */
function first(a, b) { let t = 0, low = 0; a.l.forEach((v, i) => { t += v - b.l[i]; low = Math.min(low, t); }); return r(-low); }

/* ---------- The meeting ---------- */
/** Calls it and keeps what was found. auto: the managers called it. */
export function call(s, auto = false) {
  if (ready(s)) return null; if (s.crisis?.m === s.month) return s.crisis; const w = window(s), c = causes(s, w);
  if (s.crisis) { (s.crises ??= []).push({ m: s.crisis.m, now: s.crisis.now, before: s.crisis.before, rows: s.crisis.rows.map(x => ({ id: x.id, yes: x.yes })) }); s.crises = s.crises.slice(-5); }
  const x = s.crisis = { m: s.month, ...(auto ? { auto: 1 } : {}), who: auto ? caller(s) : 'you', broke: w.broke, ...c, months: s.history.slice(-12).map(h => [h.m, pre(h)]), ...plan(s), there: there(s) };
  x.list = x.list.map(y => ({ ...y, t: causeName(s, x, y), sub: causeText(s, x, y) })); x.rows.forEach(y => { y.t = rowName(s, y); y.sub = rowText(s, y); }); x.say = said(s, x); x.no = against(s, x); delete x.not; return x;
}
/** Once a month, before the managers begin: do they have to call it? Somebody with free rein does their part at once. */
export function check(s) { if (!alarm(s)) return null; const c = call(s, true); if (c) lead(s); return c; }
/** Where a suggestion stands: open, done, or changed since. */
export const stands = (s, x) => { const is = (k, v) => Ord.KEYS[k].get(s) === v; return x.no ? 'no' : x.sets.every(([k, v]) => is(k, v)) ? 'done' : x.yes ? 'changed' : 'open'; };
export function yes(s, i, who = null) {
  const x = s.crisis?.m === s.month && s.crisis.rows[i]; if (!x || stands(s, x) === 'done') return; delete x.no; x.undo = Ord.accept(s, { list: x.sets.map(([key, to]) => ({ key, to })), cost: 0 }); x.yes = 1; if (who) x.by = who; else delete x.by;
  const p = P.get(s, x.who); if (p?.log) for (const y of x.undo.list) if (x.sets.some(z => z[0] === y.key)) p.log.unshift({ m: s.month, key: y.key, from: y.from, to: y.to, why: 'We agreed on it in the emergency meeting.', ...(who ? { auto: true, by: who } : {}) });
}
export function no(s, i) {
  const x = s.crisis?.m === s.month && s.crisis.rows[i]; if (!x) return; if (x.undo) { Ord.untrack(s, x.undo); const p = P.get(s, x.who); if (p?.log) p.log = p.log.filter(y => !(y.m === s.month && y.why === 'We agreed on it in the emergency meeting.' && x.sets.some(z => z[0] === y.key))); } else Ord.refuse(s, x.who, { list: x.sets.map(([key]) => ({ key })) }); const was = x.yes; delete x.undo; delete x.yes; delete x.by; if (!was) x.no = 1;
}
export const all = s => s.crisis.rows.forEach((x, i) => { if (stands(s, x) === 'open') yes(s, i); });
/** Those with free rein do what they suggested. Another shoe and leaving a country are the owner's, unless the CEO runs the company. */
function lead(s) { const run = Run.on(s); s.crisis.rows.forEach((x, i) => { const big = x.id === 'back' || x.id === 'exit' && !(run && s.people.run.abroad); if (run ? !big || x.id === 'back' : P.free(s, x.who) && !big) yes(s, i, run ? 'ceo' : x.who); }); }
/** What was agreed on is left alone for some months, so that nobody pulls in another direction. */
export const holds = (s, key) => { const c = s.crisis; return !!c && s.month - c.m < (key === 'workers' ? 1 : X.hold) && key !== 'follow' && key !== 'loan' && c.rows.some(x => x.yes && (key === 'model' || key === 'quality' || x.sets.some(y => y[0] === key))); };
/** How it has gone since, against what they counted on and against doing nothing. Null before the first month has closed. */
export function since(s) {
  const c = s.crisis; if (!c || s.month <= c.m) return null; const l = s.history.filter(h => h.m >= c.m).slice(0, X.ahead).map(pre), n = l.length, some = c.rows.filter(x => x.yes).length, part = c.rows.reduce((a, x) => a + (x.yes ? x.gain : 0), 0) / Math.max(1, c.rows.reduce((a, x) => a + x.gain, 0)), want = c.path.map((v, i) => r(c.stay[i] + (v - c.stay[i]) * part));
  return { n, l, real: r(sum(l, v => v)), want, plan: sum(want.slice(0, n), v => v), stay: sum(c.stay.slice(0, n), v => v), some, of: c.rows.length };
}
/** The months when somebody reports how it went. */
export const report = s => s.crisis && X.looks.includes(s.month - s.crisis.m) && s.crisis.rows.some(x => x.yes) ? since(s) : null;

/* ---------- In words ---------- */
const kr = n => E.fmt(n) + '\u00a0kr', big = v => Math.abs(v) >= 1e6 ? `${v < 0 ? '\u2212' : ''}${(Math.abs(v) / 1e6).toFixed(1)}M\u00a0kr` : kr(Math.abs(v) >= 1e5 ? r(v / 1e4) * 1e4 : r(v / 1000) * 1000), low = t => (/^C[A-Z]O/.test(t) ? t : t[0].toLowerCase() + t.slice(1)), shoe = q => C.qualities.find(x => x.id === q)?.name.toLowerCase(), job = (s, id) => low(C.managers.find(x => x.id === id)?.name || 'manager'), where = id => Mk.info(id).in;
export const causeName = (s, c, x) => ({
  shoe: () => `The change to a ${shoe(c.shoe.to)} shoe`, price: () => c.facts.p1 === c.facts.p0 ? 'The promotion' : c.facts.p1 > c.facts.p0 ? 'The higher price' : 'The lower price', fewer: () => (x.v < 0 ? 'Fewer want the shoes' : 'More want the shoes'), cost: () => `A pair costs ${x.v < 0 ? 'more' : 'less'}`, missed: () => (x.v < 0 ? 'Orders we couldn\u2019t deliver' : 'Fewer orders missed'),
  season: () => 'The time of year', climate: () => 'The economy', idle: () => (x.v < 0 ? 'Hours without work' : 'Fewer hours without work'), people: () => 'Wages outside production', ads: () => 'Advertising', rooms: () => 'Lines and premises', model: () => 'The new model', once: () => 'One-off costs', interest: () => 'Interest', rest: () => 'Everything else',
})[x.id]();
/** When it began, who decided it, and if it ends by itself. */
export function causeText(s, c, x) {
  const y = x.by, when = y && E.dated(y.m), t = [];
  if (y) t.push(y.by === 'you' ? `Your decision in ${when}${y.asked ? `, suggested by the ${low(y.asked)}` : ''}` : `Decided by ${/^land_/.test(y.by) ? 'the country manager' : `the ${job(s, y.by)}`} in ${when}`);
  if (x.end !== undefined) t.push(x.end < c.m ? 'It has ended' : `It ends by itself after ${E.dated(x.end)}`); else if (x.turns) t.push('It turns by itself'); else if (x.v < 0 && x.id !== 'rest') t.push('It stays until something is done');
  return t.join('. ');
}
export function rowName(s, x) {
  const at = k => { const i = x.sets.findIndex(y => y[0] === k); return i < 0 ? null : [x.from?.[i], x.sets[i][1]]; }, p = at('price'), all = x.sets.length > 1 ? ', and abroad' : '';
  return ({ staff: () => `Production staff ${at('workers')[0]} \u2192 ${at('workers')[1]}`, up: () => `Price up to ${kr(p[1])}${all}`, down: () => `Price down to ${kr(p[1])}${all}`, promo: () => 'End the promotion', wait: () => 'Let the new model wait', less: () => 'Half the ads at home', more: () => 'Half as much again on ads', lessfar: () => 'Half the ads abroad', fewerreps: () => `Sales team ${at('reps')[0] ?? s.plan.reps} \u2192 ${at('reps')[1]}`, exit: () => `Leave ${where(x.land)}`, lines: () => `Production lines ${at('lines')[0]} \u2192 ${at('lines')[1]}`, back: () => `Back to the ${shoe(x.to)} shoe`, loan: () => `Borrow up to ${kr(at('loan')[1])}` })[x.id]();
}
/** What it gives, what it costs first and what can go wrong. */
export function rowText(s, x) {
  const at = x.sets[0][1], was = x.from?.[0];
  const risk = { staff: at > was ? 'They have to be paid in quiet months too.' : 'Those who leave are paid until their notice ends.', up: 'Some customers will go.', down: 'We may not sell enough more.', promo: 'Those who waited for it may buy less.', wait: 'The shoe gets older in the meantime.', less: 'Fewer get to know us.', lessfar: 'Fewer get to know us there.', more: 'It takes time before people buy.', fewerreps: 'We win fewer new shops.', exit: 'It costs a lot to come back.', lines: 'We can\u2019t grow as fast later.', back: 'People have to believe in it again.', loan: 'The interest has to be paid.' }[x.id];
  return `${x.id === 'loan' ? 'So the account lasts also if fewer buy.' : `About ${big(x.gain)} more a month.`}${x.first > 50000 ? ` Costs ${big(x.first)} first.` : ''} ${risk}`;
}
/** What everyone says, from their own area. Worked out when the meeting is held and kept with it. */
function said(s, c) {
  return c.there.map(id => {
    const mine = c.list.filter(x => x.who === id && !x.small && x.v < 0), x = mine[0], good = c.list.find(y => y.who === id && y.v > 0 && !y.small), row = c.rows.find(y => y.who === id), y = x?.by, t = [];
    if (id === 'ceo' && !x) { const z = c.list.find(v => v.v < 0 && !v.small); if (z) t.push(`What matters most is ${low(causeName(s, c, z))}, and that is where we begin.`); }
    if (x) t.push(`${causeName(s, c, x)}: ${big(-x.v)} less a month than before.`, y?.by === id ? `I decided it in ${E.dated(y.m)}, so that is on me.` : y?.by === 'you' ? (y.asked && low(y.asked) === job(s, id) ? `I suggested it, and my sums were too good.` : `You decided it in ${E.dated(y.m)}.`) : y ? `The ${job(s, y.by)} decided it in ${E.dated(y.m)}.` : x.turns ? 'Nobody here decided that.' : 'It came little by little, and I should have said so earlier.'); else if (good && id !== 'ceo') t.push(`${causeName(s, c, good)}: that gives ${big(good.v)} more a month than before.`); else if (!t.length) t.push('My own part goes about as before.');
    const own = y?.by === id || !x ? null : c.list.find(v => v.by?.by === id && v.v < 0 && v !== x && !v.small); if (own) t.push(`${causeName(s, c, own)} was my decision.`);
    if (row) t.push(`I suggest this: ${low(rowName(s, row))}.`); return { id, t: t.join(' ') };
  });
}
/** What somebody wanted, and why it isn't in the plan. */
const against = (s, c) => c.not.map(x => ({ id: x.who, t: `${rowName(s, x)}. ${({ down: 'More would buy.', more: 'More would know us.', less: 'It would save money at once.', fewerreps: 'It would save wages.', up: 'Each pair would give more.', exit: 'We would have less to look after.', back: 'We know that it worked.' })[x.id] || ''}`, no: `By our sums it would cost ${big(-x.v)} a month more than it gives.` }));
export function headline(c) { const d = c.now - c.before; return Math.abs(d) < 5000 ? 'The result is as before' : `${big(Math.abs(d))} ${d < 0 ? 'less' : 'more'} a month`; }
/** The email that calls everyone in, and later the ones that say how it went. */
export function letter(s) {
  const c = s.crisis; if (!c || s.over) return null; const link = [['Open the meeting', 'crisis', '']], from = E.has(s, c.who) ? c.who : caller(s) || there(s)[0]; if (!from) return null;
  if (c.m === s.month && c.auto) { const x = c.list.find(y => y.v < 0 && !y.small); return { id: 'crisis', f: from, s: 'I have called an emergency meeting', b: [`We have lost ${kr(-sum(c.months.slice(-c.n), y => y[1]))} in ${c.n} months, after earning about ${big(c.before)} a month.`, x ? `The largest reason: ${low(causeName(s, c, x))}.` : '', c.rows.some(y => y.yes) ? 'We have already begun with what we agreed on.' : 'We have a plan that needs your yes.'].filter(Boolean), l: link, crit: 1, ...(c.rows.some(y => !y.yes) ? { ask: 1 } : {}) }; }
  const f = report(s); if (!f) return null; const d = f.real - f.plan;
  return { id: 'crisis', f: from, s: `${f.n} months after the emergency meeting`, b: [`We ${f.real < 0 ? 'lost' : 'earned'} ${kr(Math.abs(f.real))}. We counted on about ${big(f.plan)}, and about ${big(f.stay)} if nothing had been done.`, Math.abs(d) < Math.max(Math.abs(f.plan), Math.abs(c.before) * f.n) * 0.15 ? 'That is about as planned.' : d > 0 ? 'It went better than we thought.' : f.real > f.stay ? 'It helped, but less than we thought.' : 'It didn\u2019t help. We should meet again.'], l: link, crit: 1 };
}

// The demand report: how many pairs people would order at different prices, also before the company has sold anything.
// The figures come from the game's own demand, played on a copy of the company that never runs out of pairs, and are told as a range. Pure functions, except order().
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as K from './customers.js';
import * as Ads from './ads.js';
import * as Pay from './pay.js';
import * as Pc from './prices.js';
import { chance as luck, slip, COSTS } from './research.js';
import { help } from './coach.js';
import { copy } from './copy.js';
import * as Cl from './climate.js';
import * as Y from './economy.js';
import * as Pn from './planning.js';
import { single, part as shopPart } from './stores.js';

// The same people answer the same way for half a year, so a second report of the same kind doesn't give the first one away
const chance = (s, kind, key) => luck(s, kind, key, 6), R = C.demand, r = Math.round, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), MANY = 20000;
export const KINDS = Object.keys(R.kinds), PERIODS = [['first', 'Next 3 months'], ['known', 'If well known']], WHO = [...Object.entries(C.crowd.groups).map(([k, x]) => [k, x.name, x.note]), ['shops', 'Shops', 'Order for their own customers, at the price to shops']];
export const cost = (s, kind) => COSTS.demand(s, kind);
/* ---------- A report every month ----------
   The same people are asked again, so it costs less, and what has changed since last time is surer than the level. That is what the managers use: how far off it was before tells them how to read it. */
export const monthly = (s, kind) => r(cost(s, kind) * R.again / 100) * 100;
export const standing = s => s.plan.panel || null;
/** Starts or stops it. The first one comes at once, and a manager who sets the pairs plans by it. */
export function subscribe(s, kind) { s.plan.panel = kind || null; if (!kind) return; pulse(s); if (s.plan.follow) s.plan.make = E.followed(s); }
/** What this month's report says about the month, as a range. */
export const thisMonth = s => { const x = pulses(s).at(-1); return x?.m === s.month ? { x, range: range(x.now * Y.seasonOf(s.month, x.shops), R.kinds[x.kind].wide) } : null; };
const pulses = s => s.pulse || [];
/** Asks at the start of a month, before the managers plan it: the orders in an ordinary month with the plan as it is, as far as a study of this kind can tell. Paid when the month closes. */
export function pulse(s) {
  const kind = standing(s), h = s.history.at(-1); if (!kind || !h || s.over || pulses(s).at(-1)?.m === s.month) return null;
  const X = R.kinds[kind], d = E.demand(s), web = d.online, all = web + d.wholesale, part = all ? d.wholesale / all : 0, miss = help(s) === 'real' ? R.real : R.miss;
  const f = (1 + (luck(s, kind, 'pulse', 1) * 2 - 1) * X.wide * R.blur) / (1 + X.wide * slip(luck(s, kind, 'pulselevel', 1e6)) * miss * 0.6), x = { m: s.month, kind, price: s.plan.price, quality: s.plan.quality, now: r(all * f / Y.seasonOf(s.month, part)), shops: r(part * 1000) / 1000, f: Pn.shifts(s).all };
  s.pulse = [...pulses(s), x].slice(-R.kept); ((s.plan.study ||= {}).demand ||= []).push(monthly(s, kind)); return x;
}
/** What the report of this month tells the managers: orders in an ordinary month, read by how the last ones turned out. Null without one. k: how many orders there were for each that was said. */
export function told(s) {
  const l = pulses(s), x = l.at(-1); if (!x || x.m !== s.month || x.quality !== s.plan.quality) return null;
  const was = l.slice(0, -1).filter(y => y.kind === x.kind).map(y => { const h = s.history.find(z => z.m === y.m); return h && h.price === y.price && h.quality === y.quality && y.now > 0 ? Math.max(0, h.want - single(h)) / Y.seasonOf(h.m, shopPart(h)) / y.now : null; }).filter(Boolean).slice(-3).sort((a, b) => a - b);
  const last = s.history.at(-1), own = last && last.quality === x.quality ? Math.max(0, last.want - single(last)) / Y.seasonOf(last.m, shopPart(last)) * x.f : 0;
  const k = !was.length ? null : was.length === 2 ? (was[0] + was[1]) / 2 : was[Math.floor(was.length / 2)], w = !own ? 1 : k === null ? 0.5 : R.kinds[x.kind].trust; // last month's own orders count too, the more the less exact the study is
  return { now: x.now * (k ?? 1) * w + own * (1 - w), k, n: was.length, shops: x.shops, x };
}
/** How the orders have moved since the last report with the season left out, in parts of the last. */
export const moved = s => { const l = pulses(s), x = l.at(-1), y = l.at(-2); return x?.m === s.month && y?.m === s.month - 1 && y.kind === x.kind && y.quality === x.quality && y.now > 0 ? x.now / y.now - 1 : null; };
/** The last reports against what was ordered: [month, said, ordered], newest first. */
export const kept = (s, n = 6) => pulses(s).filter(x => x.m < s.month).slice(-n).reverse().map(x => { const h = s.history.find(z => z.m === x.m); return h && { m: x.m, said: range(x.now * Y.seasonOf(x.m, x.shops), R.kinds[x.kind].wide), want: r(Math.max(0, h.want - single(h))) }; }).filter(Boolean);
/** The full report of this month, for the page. Takes a while to work out, so it is made beside the page or when it is opened. */
export const due = s => { const x = pulses(s).at(-1); return x?.m === s.month && !reports(s).some(y => y.m === s.month) ? x.kind : null; };
export function file(s, x) { if (!x || x.m !== s.month || reports(s).some(y => y.m === x.m)) return; s.demand = [...reports(s), { ...x, each: 1 }].slice(-R.kept); }
export const reports = s => s.demand || [];
export const latest = s => reports(s).at(-1);
/** One of each kind a month: asking the same people again gives the same answer. */
export const done = (s, kind) => reports(s).some(x => x.m === s.month && x.kind === kind);

/** The prices asked about, from cheap to dear for that shoe, and the player's own. */
export function prices(s, quality) {
  const ref = C.qualities.find(q => q.id === quality).ref * Pay.prices(s) * (s.dear || 1), l = R.steps.map(x => clamp(r(ref * x / 50) * 50, C.price.min, E.topPrice(s))), own = s.plan.price;
  if (quality !== s.plan.quality) return l; const i = l.findIndex(p => Math.abs(p / own - 1) < 0.05); if (i < 0) l.push(own); else l[i] = own; return l.sort((a, b) => a - b);
}
/** Three months with this price and shoe, with today's ads and sales team, no luck and enough pairs in stock. A real month also closes the year, and that needs all of the history. seen: looks at the other companies too, which only move in a real month. known: as if many already knew the brand and thought what the shoe deserves. */
function play(s, price, quality, known = false, seen = null, months = 3) {
  let t = copy({ ...s, climate: s.climate && { ...s.climate, blind: true }, history: seen ? s.history : s.history.slice(-12), reviews: [], budgets: {} }), out = []; Object.assign(t.plan, { price, quality, promo: 'none', follow: false, adsBy: false, make: 0, loan: 0, payout: 0, lines: 0, model: false, buy: null, enter: null, exit: null }); delete t.plan.study;
  if (t.lab) { t.lab.run = []; t.lab.auto = false; delete t.plan.lab; } // no projects, which could ask for a report of their own
  t.offer = t.news = null; t.accepted = false; t.grace = 0;
  for (let i = 0; i < months; i++) {
    const add = (k, n) => { t.b[k] += n; t.b.capital += n; }; add('inventory', (MANY - t.units) * E.materialCost(t)); t.units = MANY; add('cash', 1e8 - t.b.cash); t.under = 0; t.over = false;
    if (known) { t.awareness = Math.max(R.known, s.awareness); t.brand = Math.max(s.brand, C.qualities.find(q => q.id === quality).target); }
    const d = E.demand(t), draw = Pc.drawn(price, quality), mix = Pc.crowd(t).mix, part = known ? (s.seasons || C.season)[t.month % 12] : 1; t = E.step(t, { noise: !!seen, rivals: !!seen || months > 3 }); const h = t.history.at(-1); seen?.(t, h); const again = d.online ? d.again / d.online : 0, online = h.want - h.wholesale;
    out.push(Object.fromEntries([['shops', h.wholesale], ...Object.keys(draw).map(k => [k, online * ((1 - again) * draw[k] + again * mix[k])])].map(([k, v]) => [k, v / part])));
  }
  return mean(out);
}
const mean = l => Object.fromEntries(Object.keys(l[0]).map(k => [k, l.reduce((a, x) => a + x[k], 0) / l.length])), total = x => Object.values(x).reduce((a, b) => a + b, 0);
/** Rounded so that the figure looks as uncertain as it is. */
export function range(n, half) { const w = n * half, step = w * 2 < 12 ? 1 : w * 2 < 40 ? 5 : w * 2 < 150 ? 10 : 50, lo = Math.max(0, Math.floor((n - w) / step) * step); return [lo, Math.max(lo + (n >= 0.5 ? 1 : 0), Math.ceil((n + w) / step) * step)]; }

/** What customers buy from everybody together, in pairs a month: all kinds of shoes, and each kind. first is the next three months, known an ordinary month. The player's own part is in it. */
export function whole(s) {
  const out = { first: {}, known: {} }, add = (k, n, part) => { out.first[k] = (out.first[k] || 0) + n / 3; out.known[k] = (out.known[k] || 0) + n / part / 3; };
  play(s, s.plan.price, s.plan.quality, false, (t, h) => { const part = (s.seasons || C.season)[h.m % 12], one = (q, n) => { add('all', n, part); add(q, n, part); }; one(s.plan.quality, h.want); for (const v of t.rivals.list) if (!v.closed && v.hist.at(-1)?.m === h.m) one(v.quality, v.hist.at(-1).want); });
  return out;
}
const broad = (n, w) => { const d = n * w * 2, k = 10 ** Math.floor(Math.log10(Math.max(10, d))), step = d / k < 4 ? k / 2 : k, lo = Math.floor((n - d / 2) / step) * step; return [Math.max(0, lo), Math.max(lo + step, Math.ceil((n + d / 2) / step) * step)]; };
function market(s, kind) {
  const w = R.kinds[kind].wide * R.market, miss = help(s) === 'real' ? R.real : R.miss, x = whole(s), f = k => 1 / (1 + w * slip(chance(s, kind, 'market' + k)) * miss);
  return Object.fromEntries(Object.entries(x).map(([view, m]) => [view, Object.fromEntries(Object.entries(m).map(([k, n]) => [k, broad(n * f(k), w)]))]));
}
/** Your part of the market in percent, as a range: the pairs people would order from you against the middle of what they buy in all. */
export const part = (all, own) => { const n = (all[0] + all[1]) / 2, l = own.map(q => q / n * 100), f = l[1] < 10 ? 1 : 0, k = 10 ** f; return [Math.floor(l[0] * k) / k, Math.max(Math.floor(l[0] * k) + 1, Math.min(100 * k, Math.ceil(l[1] * k))) / k]; };

/** What a report of this kind says today. */
export function make(s, kind, own = false) {
  Cl.use(s);
  const year = {}, X = R.kinds[kind], q3 = X.all && !own ? C.qualities.map(q => q.id) : [s.plan.quality], miss = help(s) === 'real' ? R.real : R.miss, by = {};
  const season = (s.seasons || C.season).map((x, i) => x * (1 + (chance(s, kind, 'm' + i) * 2 - 1) * X.wide * 0.25)), top = season.reduce((a, b) => a + b, 0) / 12;
  for (const q of q3) {
    // Where the truth lies in the range: -1 at the bottom, 1 at the top, and past that it is outside. Anywhere is about as likely, so the middle is no safe guess
    const off = slip(chance(s, kind, 'level' + q)) * miss, tilt = (chance(s, kind, 'tilt' + q) * 2 - 1) * 0.3;
    by[q] = prices(s, q).map((price, i, l) => { const f = 1 / (1 + X.wide * clamp(off + tilt * (i / (l.length - 1) * 2 - 1), -1.4, 1.4)), tell = (m, w) => ({ ...Object.fromEntries(Object.entries(m).map(([k, v]) => [k, range(v * f, w)])), all: range(total(m) * f, w) });
      return { price, first: tell(play(s, price, q), X.wide), known: tell(play(s, price, q, true), X.wide * R.later) }; });
    // A whole year at more prices, for the profit chart: the others have had time to answer, and customers to get used to the price or leave. Not rounded, since it is only calculated with
    const l = by[q].map(x => x.price), a = l[0], b = l.at(-1), own = q === s.plan.quality ? [0.8, 0.88, 0.94, 1, 1.06, 1.12, 1.2].map(k => r(s.plan.price * k / 10) * 10).filter(p => p > a && p < b) : [];
    year[q] = [...new Set([...l, ...own])].sort((x, y) => x - y).filter((p, i, z) => !i || p - z[i - 1] >= 20 || p === s.plan.price).map(price => { const f = 1 / (1 + X.wide * clamp(off + tilt * ((price - a) / (b - a) * 2 - 1), -1.4, 1.4)), y = play(s, price, q, false, null, 12); return { price, all: r(total(y) * f * 10) / 10, shops: r(y.shops * f * 10) / 10 }; });
  }
  const out = { m: s.month, kind, price: s.plan.price, quality: s.plan.quality, ads: Ads.total(s.plan.ads), reps: s.plan.reps, by, year, wide: X.wide, market: market(s, kind), season: season.map(x => r(x / top * 20) * 5) };
  if (X.model && s.history.length) { const up = C.model.usual / s.fresh - 1, w = C.model.spread + X.wide, at = up + (chance(s, kind, 'model') * 2 - 1) * X.wide; out.model = [r((at - w) * 20) * 5, r((at + w) * 20) * 5]; }
  return out;
}
/** Ordered and read at once. The bill is paid when the month closes, like the other studies. */
export function order(s, kind) {
  if (done(s, kind)) return; const n = cost(s, kind), x = make(s, kind);
  s.demand = [...reports(s), x].slice(-R.kept); ((s.plan.study ||= {}).demand ||= []).push(n); return x;
}
/** The real demand at any price, for tests only: what no report ever says. */
export const exact = s => price => { const x = play(s, price, s.plan.quality), shops = x.shops; return { shops, web: total(x) - shops }; };

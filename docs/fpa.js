// FP&A, financial planning and analysis: the budget against the result, and twelve months ahead as a range. Pure functions, except note() that keeps what was said.
// The forecast itself is made in ahead.js. outlook() is the simple sum next to it, only used for what a change of plan would mean. It
// looks ahead with what the company itself can know: closed months, the usual season, what has already been decided and how far off it was before. Never with the real demand in engine.js.
import * as E from './engine.js';
import * as B from './budget.js';
import * as Ads from './ads.js';
import * as Mk from './markets.js';
import * as Sh from './stores.js';
import * as Up from './upcoming.js';
import * as Y from './economy.js';
import { COMPANY as C } from './company.js';
import { fixedCosts } from './insights.js';
import { help } from './coach.js';

const r = Math.round, sum = (l, f) => l.reduce((a, x) => a + f(x), 0), mean = (l, f) => l.length ? sum(l, f) / l.length : 0, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), F = C.fpa;
export const AHEAD = 12;
/** Enough closed months to say anything. */
export const ready = s => s.history.length >= F.least;
export const KINDS = { rev: 'Revenue', net: 'Net profit', cash: 'Cash' };

const flat = h => (h.want - Sh.single(h)) / Y.seasonOf(h.m, Sh.part(h));
/** How much the orders have grown a month when the season is taken away: half a year against the half before. */
function pace(s) { const a = s.history.slice(-6), b = s.history.slice(-12, -6); if (b.length < 6) return 0; const x = mean(a, flat), y = mean(b, flat); return y > 10 ? clamp(Math.pow(x / y, 1 / 6) - 1, -0.05, 0.05) : 0; }
/** A pair in the latest months, moved to the price and the shoe that are planned now. */
function pair(s) {
  const l = s.history.slice(-3).filter(h => h.sold), h = l[l.length - 1]; if (!h) return null; const n = sum(l, x => Mk.all(x).sold - (x.bulk || 0)) || 1, t = k => sum(l, x => x.pl[k] || 0) / n;
  const was = mean(l, x => x.price), goods = -(t('material') + t('goodsAbroad')), cost = mean(l, x => x.unit?.cost || 0), now = E.materialCost(s), other = l.some(x => x.quality !== s.plan.quality) || s.plan.supplier !== undefined && Math.abs(now / (cost || now) - 1) > 0.08;
  return { each: (t('online') + t('wholesale') + t('abroad')) * (was ? s.plan.price / was : 1), goods: goods * (other && cost ? now / cost : 1), send: -(t('shipping') + t('export')) };
}
/** How far off the orders have been, learned from the company's own months: what was said against what happened. */
function miss(s) {
  const own = (s.analyst?.out || []).filter(o => o.rev).flatMap(o => o.rev.slice(0, 3).map((v, i) => { const h = s.history[o.m + i]; return h && v ? Math.abs(h.pl.revenue / (v * 1000) - 1) : null; })).filter(x => x !== null);
  return clamp((F.off * 6 + sum(own, x => Math.min(x, 0.6))) / (6 + own.length), 0.05, 0.3);
}
const goodsOf = (rev, p) => p.each > 0 ? rev * (p.goods + p.send) / p.each : 0;
/** Twelve months ahead if nothing more is decided: revenue, net profit and cash, each as [low, middle, high]. how.orders: 0.8 is a fifth fewer orders than expected. */
export function outlook(s, how = {}, n = AHEAD) {
  const p = pair(s); if (!p || !ready(s)) return []; const l = s.history.slice(-6), h = s.history[s.history.length - 1], off = miss(s) * F.wide * (help(s) === 'real' ? F.hard : 1), g = pace(s), fill = clamp(1 - sum(l, x => Mk.all(x).missed) / Math.max(1, sum(l, x => Mk.all(x).want)), 0.85, 1);
  const extras = -mean(l, x => (x.pl.bonus || 0) + (x.pl.disposal || 0) + (x.pl.shares || 0)), owed = Math.max(0, h.b.receivables) / Math.max(1, h.pl.revenue), bills = h.b.payables / Math.max(1, -(h.pl.material + (h.pl.goodsAbroad || 0)));
  const out = []; let cash = s.b.cash + (s.plan.loan || 0) - Math.max(0, s.plan.lines || 0) * E.lineCost(s) - (s.plan.place !== s.place ? C.move[s.plan.place] || 0 : 0), grow = 1, step = g, was = { rev: h.pl.revenue, goods: -(h.pl.material + (h.pl.goodsAbroad || 0)) }, wide = 0, owes = s.b.taxDebt;
  for (let i = 0; i < n; i++) {
    const c = Up.company(s, i), m = s.month + i, w = off * Math.sqrt(1 + i * F.grow), want = E.expected(s, m) * grow * (how.orders || 1), most = (E.filler(c) || E.buys(c) ? E.storage(c) * (E.buys(c) && E.supplier(c).lead ? 0.5 : 1) : E.makes(c)) + (i ? 0 : s.units), sell = q => Math.min(q * fill, most);
    const fixed = Up.sum(fixedCosts(c)) + extras, wear = sum(c.lineAssets, x => Math.min(x.left, x.monthly)), left = p.each - p.goods - p.send;
    const at = q => { const pre = sell(q) * left - fixed; return { rev: sell(q) * p.each, net: pre > 0 ? pre * (1 - E.TAX) : pre }; }, mid = at(want), lo = at(want * (1 - w)), hi = at(want * (1 + w)), slack = fixed * F.slack * Math.sqrt(1 + i * F.grow) + Math.max(0, mid.rev - goodsOf(mid.rev, p)) * w * F.supply * 0.5, goods = sell(want) * p.goods, tax = (mid.net > 0 ? mid.net / (1 - E.TAX) * E.TAX : 0);
    const nlo = Math.min(lo.net, mid.net) - slack, nhi = Math.max(hi.net, mid.net) + slack;
    if (m % 12 === 0) { cash -= owes; owes = 0; } owes += tax; // the tax for a year is paid in January
    cash += mid.net + tax + wear - (mid.rev - was.rev) * Math.min(1, owed) + (goods - was.goods) * Math.min(1, bills); wide += (nhi - nlo) / 2; was = { rev: mid.rev, goods };
    const spread = wide * F.cash + Math.max(mid.rev, h.pl.revenue) * F.late;
    const edge = w * F.supply; // the pairs there are can also be wrong: staff, stock and what the CEO decides
    out.push({ m, rev: [Math.min(lo.rev, mid.rev * (1 - edge)), mid.rev, Math.max(hi.rev, mid.rev * (1 + edge))], net: [nlo, mid.net, nhi], cash: [cash - spread, cash, cash + spread] });
    grow *= 1 + step; step *= F.fade;
  }
  return out;
}
/** How much further off than expected the forecasts have been, from those whose twelve months have passed. 1 to begin with. */
export function aim(s) {
  const l = (s.analyst?.out || []).filter(o => o.y && o.m + AHEAD <= s.month).map(o => { const h = s.history.filter(x => x.m >= o.m && x.m < o.m + AHEAD), [bad, , mid, , good] = o.y.net, half = (good - bad) / 2 / F.wide8 / (o.k || 1); return h.length === AHEAD && half > 0 ? { m: o.m, e: Math.min(3, Math.abs(sum(h, x => x.pl.net) / 1000 - mid) / half) } : null; }).filter(Boolean);
  const n = l.length / 3; return { k: clamp(Math.sqrt((4 + sum(l, x => x.e * x.e) / 3) / (4 + n)), 0.7, 2), n: l.length }; // forecasts a month apart are nearly the same one, so three count as one
}
const TIMES = ['rev', 'net', 'cash'];
/** The forecast for this month, or null when it isn't ready. l: each month as [low, middle, high]. y: the year as [bad, low, middle, high, good]. x: other decisions, see what(). */
export function ahead(s, x = null) {
  const f = s.analyst?.sim; if (!f || f.m !== s.month) return null; const same = !x && JSON.stringify(f.plan) === JSON.stringify(s.plan), was = same ? [] : outlook({ ...s, plan: f.plan }), now = same ? [] : x ? what(s, x) : outlook(s), k = aim(s).k, more = 1 + 1 / f.n, size = f.size * 1000;
  const shift = (i, q) => (was[i] && now[i] ? now[i][q][1] - was[i][q][1] : 0), off = (sd, floor) => k * Math.sqrt((sd * 1000) ** 2 * more + floor * floor);
  const l = Array.from({ length: AHEAD }, (_, i) => ({ m: f.m + i, ...Object.fromEntries(TIMES.map(q => { const [mid, sd] = f.l[q][i], v = mid * 1000 + shift(i, q), e = off(sd, F.floor * size * (q === 'cash' ? Math.sqrt((i + 1) / AHEAD) : 1 / Math.sqrt(AHEAD))); return [q, [v - e * F.likely, v, v + e * F.likely]]; })) }));
  const y = Object.fromEntries(TIMES.map(q => { const v = f.y[q][0] * 1000 + (q === 'cash' ? shift(AHEAD - 1, q) : l.reduce((a, z, i) => a + shift(i, q), 0)), e = off(f.y[q][1], F.floor * size); return [q, [v - e * F.wide8, v - e * F.likely, v, v + e * F.likely, v + e * F.wide8]]; }));
  return { l, y, k, f, low: l.reduce((a, z) => { const v = z.cash[1] - (z.cash[1] - z.cash[0]) / F.likely * F.wide8; return v < a.v ? { v, m: z.m } : a; }, { v: Infinity, m: 0 }) };
}
/** What was forecast for a whole year and what it became, newest first. */
export const past = (s, q) => (s.analyst?.out || []).filter(o => o.y && o.m + AHEAD <= s.month).map(o => { const h = s.history.filter(x => x.m >= o.m && x.m < o.m + AHEAD); return { m: o.m, y: o.y[q].map(v => v * 1000), v: q === 'cash' ? h[h.length - 1]?.b.cash : sum(h, x => (q === 'net' ? x.pl.net : x.pl.revenue)) }; }).reverse();
/** The whole period as a range. For cash, the last month. */
export const whole = (l, k) => { const t = i => sum(l, x => x[k][i]); if (k === 'cash') return l[l.length - 1].cash; const mid = t(1), part = F.sum; return [mid - (mid - t(0)) * part, mid, mid + (t(2) - mid) * part]; };
/** The lowest the account may reach, and when. */
export const lowest = l => l.reduce((a, x) => x.cash[0] < a.v ? { v: x.cash[0], m: x.m } : a, { v: Infinity, m: 0 });
/** Rounded so that it never looks more certain than it is. */
export const loose = ([a, , b]) => { const size = Math.max(Math.abs(a), Math.abs(b), Math.abs(b - a)), step = 10 ** Math.max(3, Math.floor(Math.log10(size || 1)) - 1); return [Math.floor(a / step) * step, Math.ceil(b / step) * step]; };
/** When the forecast is ready: keeps what was said, in thousands, so that it can be looked back at. */
export function note(s) {
  const a = ahead(s); if (!a) return; const k = v => r(v / 1000), w = F.wide8 / F.likely;
  s.analyst.out = [...(s.analyst.out || []).filter(o => o.m < s.month && (o.m >= s.month - AHEAD || o.y && o.m >= s.month - 48)).map(o => (o.m >= s.month - AHEAD ? o : { m: o.m, y: o.y, k: o.k })), { m: s.month, k: r(a.k * 100) / 100, rev: a.l.map(x => k(x.rev[1])), ...Object.fromEntries(TIMES.flatMap(q => [[q + 'L', a.l.map(x => k(x[q][1] - (x[q][1] - x[q][0]) * w))], [q + 'H', a.l.map(x => k(x[q][1] + (x[q][2] - x[q][1]) * w))]])), y: Object.fromEntries(TIMES.map(q => [q, a.y[q].map(k)])) }];
}
/** How an earlier outlook held: the closed months since then with the range that was given. The one from half a year ago when there is one. */
export function held(s, kind = 'rev') {
  const l = (s.analyst?.out || []).filter(o => o.rev && o.m < s.month), o = l.filter(x => x.m <= s.month - 6).pop() || l[0]; if (!o) return null;
  const of = h => (kind === 'cash' ? h.b.cash : kind === 'net' ? h.pl.net : h.pl.revenue), rows = s.history.slice(o.m).slice(0, AHEAD).map((h, i) => ({ m: h.m, v: of(h), lo: o[kind + 'L'][i] * 1000, hi: o[kind + 'H'][i] * 1000 })).map(x => ({ ...x, in: x.v >= x.lo - 1000 && x.v <= x.hi + 1000 }));
  return { m: o.m, rows, hit: rows.filter(x => x.in).length, over: rows.filter(x => x.v > x.hi + 1000).length, under: rows.filter(x => x.v < x.lo - 1000).length };
}

/** What the sales per pair were when the budget was set: a year of closed months before it, or the estimate the company started with. */
function planned(s, b) { const l = s.history.slice(Math.max(0, b.from - 12), b.from), n = sum(l, h => Mk.all(h).sold); if (n > 30) return sum(l, h => h.pl.revenue) / n; const e = s.estimate; return e && e.online + e.shops ? (e.online * e.price + e.shops * e.price * C.wholesaleShare) / (e.online + e.shops) || null : null; }
/** What made the result differ from the budget, before tax: pairs, price, cost of a pair and the other lines. The parts add up. Null without a sales budget. */
export function gap(s, from, to) {
  const f = B.follow(s, from, to); if (!f || !(f.budget.sales > 0)) return null; const { actual: a, budget: b } = f, each = planned(s, f.b), pairs = sum(s.history.slice(f.from, to + 1), h => Mk.all(h).sold), direct = x => x.material + x.delivery, share = -direct(b) / b.sales, parts = [];
  if (each && pairs) { const now = a.sales / pairs, n = b.sales / each; parts.push({ id: 'volume', t: pairs >= n ? 'More pairs' : 'Fewer pairs', v: (pairs * each - b.sales) * (1 - share), was: n, now: pairs, unit: 'pairs' }, { id: 'price', t: now >= each ? 'More paid for a pair' : 'Less paid for a pair', v: a.sales - pairs * each, was: each, now, unit: 'kr' }, { id: 'cost', t: -direct(a) / pairs > share * each ? 'Dearer shoes and delivery' : 'Cheaper shoes and delivery', v: direct(a) + share * each * pairs, was: share * each, now: -direct(a) / pairs, unit: 'kr' }); }
  else parts.push({ id: 'volume', t: a.sales >= b.sales ? 'Higher sales' : 'Lower sales', v: (a.sales - b.sales) * (1 - share), was: b.sales, now: a.sales, unit: 'kr' }, { id: 'cost', t: 'Shoes and delivery', v: direct(a) + share * a.sales, was: share * a.sales, now: -direct(a), unit: 'kr' });
  for (const k of ['staff', 'lines', 'ads', 'team', 'office', 'other', 'wear', 'interest']) { const v = (a[k] || 0) - (b[k] || 0); if (v) parts.push({ id: k, t: B.LINES[k].name, v, was: -b[k], now: -a[k], unit: 'kr' }); }
  const d = a.l3 - b.l3, big = Math.max(Math.abs(d) * 0.08, Math.abs(b.sales) * 0.005), show = parts.filter(x => Math.abs(x.v) >= big).sort((x, y) => Math.abs(y.v) - Math.abs(x.v)).slice(0, 4), rest = d - sum(show, x => x.v);
  return { from: f.from, to, budget: b.l3, result: a.l3, d, parts, show, rest };
}

/** The same twelve months with another price, other ads, one more line or another number of orders. Nothing is changed in the game. */
export function what(s, x) {
  const plan = { ...s.plan, price: x.price ?? s.plan.price }; if (x.ads !== undefined) plan.ads = scaled(s, x.ads); if (x.lines) plan.lines = (s.plan.lines || 0) + x.lines;
  if (x.lines) plan.workers = s.plan.workers + x.lines * C.line.seats;
  return outlook({ ...s, plan }, { orders: x.orders });
}
export const scaled = (s, total) => { const now = Ads.total(s.plan.ads); return now > 0 ? Object.fromEntries(Object.entries(s.plan.ads).map(([k, v]) => [k, r(v * total / now)])) : { social: total }; };

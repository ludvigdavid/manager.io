// One more: what the next pair, person, line or krona of ads brings in and what it costs. Marginal revenue against marginal cost, which is what decides how far to go.
// Demand is never known exactly. It comes from a demand report or from the player's own price changes, always as a range, so where the two meet is an area. Costs come from the books. Pure functions.
import { single } from './stores.js';
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as S from './strategy.js';
import * as I from './insights.js';
import * as Pay from './pay.js';
import * as Price from './pricing.js';
import * as Adv from './advice.js';
import * as Dm from './demand.js';

const r = Math.round, sum = (l, f) => l.reduce((a, x) => a + f(x), 0), AGE = 12;
// SPARE: people who wait for work, since nobody hires half a person. NEAR: a difference in profit this small, against the sales, says nothing
const SPARE = 0.5, NEAR = 0.02;
const goods = s => (E.drop(s) === 'all' ? E.dropPrice(s) : E.materialCost(s)), ship = s => (E.drop(s) === 'all' ? E.dropSend(s) : S.choice(s, 'delivery').cost);

/** The same over a year, drawn from price to price, since demand isn't one smooth line: a price below what people pay today is answered by the others, and one far above it drives regulars away. */
function far(x, l) {
  const w = x.wide, lo = l[0].price, hi = l.at(-1).price, ln = l.map(y => Math.log(Math.max(0.2, y.all))), off = Math.log((1 + w) / (1 - w)) / 2 / (hi - lo);
  const at = p => { let i = l.findIndex(y => y.price >= p); i = i < 0 ? l.length - 1 : Math.max(1, i); const a = l[i - 1].price; return Math.exp(ln[i - 1] + (ln[i] - ln[i - 1]) * (p - a) / (l[i].price - a)); };
  const slope = p => { const a = Math.max(lo, p * 0.93), b = Math.min(hi, p * 1.07), k = Math.max(0.0002, Math.log(at(a) / at(b)) / (b - a)); return [Math.max(k * 0.6, k - off), k + off]; }, all = sum(l, y => y.all);
  return { from: 'report', x, lo, hi, q: p => [at(p) * (1 - w), at(p) * (1 + w)], slope, off, fall: slope((lo + hi) / 2), shops: Math.min(1, sum(l, y => y.shops) / Math.max(1, all)) };
}
/** What is known about demand: pairs a month at a price, as a range, and how fast it falls. Null when there is nothing to go on.
    q(price) gives [lowest, highest]. fall is the share of the orders lost for each krona on the price, at least and at most. shops is their share of the pairs. */
export function market(s, view = 'first') {
  const x = Dm.reports(s).filter(y => y.by[s.plan.quality] && s.month - y.m < AGE).at(-1), l = x?.by[s.plan.quality];
  if (l) {
    const n = l.length, line = f => { const mx = sum(l, y => y.price) / n, my = sum(l, y => Math.log(Math.max(0.5, f(y)))) / n, b = -sum(l, y => (y.price - mx) * (Math.log(Math.max(0.5, f(y))) - my)) / sum(l, y => (y.price - mx) ** 2); return { b, at: p => Math.exp(my - b * (p - mx)) }; };
    if (view === 'year' && x.year?.[s.plan.quality]) return far(x, x.year[s.plan.quality]);
    const of = y => y.first, lo = line(y => of(y).all[0]), hi = line(y => of(y).all[1]), wide = Math.log(hi.at(l[0].price) / lo.at(l[0].price)) / 2 / (l[n - 1].price - l[0].price), b = (lo.b + hi.b) / 2, all = sum(l, y => of(y).all[0] + of(y).all[1]);
    return { from: 'report', x, lo: l[0].price, hi: l[n - 1].price, q: p => [lo.at(p), hi.at(p)], fall: [Math.max(b * 0.6, b - wide), b + wide], shops: Math.min(1, sum(l, y => of(y).shops[0] + of(y).shops[1]) / Math.max(1, all)) };
  }
  const h = s.history.slice(-3).filter(y => y.quality === s.plan.quality && y.price === s.history.at(-1).price), el = h.length && Price.elasticity(s); if (!el?.clear) return null;
  const p0 = h[0].price, b = el.e / p0, want = sum(h, y => y.want - single(y)) / h.length, w = 0.15; if (want < 5) return null;
  return { from: 'own', n: el.n, lo: p0 * 0.75, hi: p0 * 1.3, q: p => [want * (1 - w) * Math.exp(-b * (p > p0 ? 1.3 : 0.7) * (p - p0)), want * (1 + w) * Math.exp(-b * (p > p0 ? 0.7 : 1.3) * (p - p0))], fall: [b * 0.7, b * 1.3], shops: sum(h, y => y.wholesale) / Math.max(1, sum(h, y => y.sold)) };
}
/** Of a list price, what a pair brings in on average, since shops pay less. */
const part = m => 1 - m.shops * (1 - C.wholesaleShare);
/** What one more pair adds to the sales when the price has to come down a little for everyone: less than the price. */
export const revenue = (m, price) => (m.slope?.(price) || m.fall).map(b => part(m) * (price - 1 / b));
export const net = (m, price) => part(m) * price;

/** What one more pair costs, in steps by how many are made or bought a month. Each step says why. to is where it ends. */
export function steps(s, m = null, now = false) {
  const v = goods(s) + ship(s) * (1 - (m?.shops || 0)), out = [], add = (to, mc, why) => { const from = out.at(-1)?.to || 0; if (to > from) out.push({ from, to, mc: r(mc), why }); };
  if (E.drop(s) === 'all') { add(Infinity, v, 'The supplier sends each pair, so there is no limit'); return out; }
  if (!E.buys(s)) {
    const wage = Pay.worker(s) / E.output(s), wear = (C.line.rent + C.line.cost / C.line.life) / C.line.capacity;
    if (now) add(Math.min(s.workers * E.output(s), s.lines * C.line.capacity), v, 'Staff are already paid'); add(s.lines * C.line.capacity, v + wage, now ? 'Takes more people' : 'Goods, delivery and the staff it takes over a year'); add(Infinity, v + wage + wear, 'Takes more people and another line'); return out;
  }
  const l = E.places(s).filter(x => x.id !== 'factory'), at = l.findIndex(x => x.id === s.place), half = E.supplier(s).lead ? 0.5 : 1; add(E.flow(s), v, 'Goods and delivery');
  for (let i = at + 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; add(b.room * half, v + (b.rent + b.admin - a.rent - a.admin) / ((b.room - a.room) * half), `Takes a ${b.name.toLowerCase()}`); }
  add(Infinity, v + E.places(s).find(x => x.id === 'factory').rent / 1000, 'Takes your own production'); return out;
}
export const cost = (l, q) => l.find(x => q < x.to) || l.at(-1);

/** What the company has left a month at a price when so many order, on average over a year. All costs are in it, with the people and premises so many pairs take: over a year they can follow the volume. fixed is today's. */
const left = (s, m, price, q, fixed, l = steps(s, m)) => q * (net(m, price) - l[0].mc) - fixed + (E.buys(s) ? 0 : (s.workers - SPARE) * Pay.worker(s)) - beyond(l, q);

/** The area where the most is left, which is where marginal revenue meets marginal cost: prices and pairs, each as [lowest, highest]. */
export function meet(s, m = market(s, 'year')) {
  if (!m) return null; const l = steps(s, m), mid = (m.lo + m.hi) / 2;
  // The level can be anywhere in the range, and the demand can fall a little slower or faster than it looks
  const off = m.off ?? (m.fall[1] - m.fall[0]) / 2, find = (b, j) => { let best = -Infinity, at = m.lo; for (let p = m.lo; p <= m.hi; p += 10) { const v = left(s, m, p, m.q(p)[j] * Math.exp(-b * (p - mid)), 0, l); if (v > best) { best = v; at = p; } } return at; };
  const p = [0, 1].flatMap(j => [-off, 0, off].map(b => find(b, j)));
  // Prices that leave nearly as much belong there too: such a small difference is less than what the report can be wrong by
  const near = []; for (let x = m.lo; x <= m.hi; x += 10) { const q = m.q(x), n = Math.sqrt(q[0] * q[1]); near.push([x, left(s, m, x, n, 0, l), n * x]); } const top = near.reduce((a, b) => (b[1] > a[1] ? b : a)); for (const x of near) if (x[1] > top[1] - NEAR * top[2]) p.push(x[0]);
  const lo = r(Math.min(...p) / 50) * 50, hi = Math.max(lo + 50, r(Math.max(...p) / 50) * 50);
  return { price: [lo, hi], pairs: [round2(m.q(hi)[0], Math.floor), Math.max(1, round2(m.q(lo)[1], Math.ceil))], edge: hi >= m.hi - 25 ? 'high' : lo <= m.lo + 25 ? 'low' : '' };
}
/** Two figures that count, since an estimate has no more. */
export const round2 = (n, f = Math.round) => { const a = Math.abs(n), k = a < 20 ? 1 : 10 ** (Math.floor(Math.log10(a)) - 1); return f(n / k) * k || 0; };

/** What it takes beyond what there is room for today, to have so many pairs a month: larger premises, more people or another line. */
export const beyond = (l, q) => r(sum(l.slice(1), x => Math.max(0, Math.min(q, x.to) - x.from) * (x.mc - l[0].mc)));
/** A month with this price and so many pairs bought or made: what would be sold, and what is left when everything is paid. Ranges, or null without anything to go on. fixed comes from the caller. */
export function month(s, price, pairs, fixed, m = market(s)) {
  if (!m || price < m.lo * 0.98 || price > m.hi * 1.02) return null; const l = m.q(price), sold = l.map(q => Math.min(q, pairs)), v = goods(s) + ship(s) * (1 - m.shops), each = net(m, price) - v, more = beyond(steps(s, m, true), pairs);
  const profit = sold.map(q => q * each - fixed - more).sort((a, b) => a - b); return { want: [round2(l[0], Math.floor), round2(l[1], Math.ceil)], sold: sold.map(q => round2(q)), profit: profit.map(x => round2(x)), over: [Math.max(0, pairs - l[1]), Math.max(0, pairs - l[0])].map(q => round2(q)), lack: l.map(q => round2(Math.max(0, q - pairs))) };
}
/** One more pair than this, at this price. With orders waiting it brings in the whole price. Otherwise the price has to come down a little for everyone. */
export function one(s, price, pairs, m = market(s)) {
  const at = cost(steps(s, m, true), pairs); if (!m || price < m.lo * 0.98 || price > m.hi * 1.02) return { cost: at.mc, why: at.why };
  const [lo, hi] = m.q(price), mr = revenue(m, price).map(x => Math.max(0, x)), full = net(m, price), wait = pairs < lo ? 'all' : pairs < hi ? 'some' : 'none', gain = (wait === 'all' ? [full, full] : wait === 'some' ? [mr[0], full] : mr).map(x => round2(x));
  return { cost: at.mc, why: at.why, wait, gain, left: gain.map(x => round2(x - at.mc)), say: gain[0] > at.mc ? 'more' : gain[1] < at.mc ? 'less' : 'near' };
}

/** The next step in each part of the company, with what it brings in and costs a month. gain is a range. Only what can be counted from closed months or the report. */
export function next(s, m = market(s)) {
  const out = {}, h = s.history.slice(-3), l = h.at(-1), price = s.plan.price * (m ? part(m) : 1), v = goods(s) + ship(s) * (1 - (m?.shops || 0)), missed = h.length ? sum(h, x => x.missed) / h.length : 0;
  // More capacity: first the orders that are turned away, then pairs that take a lower price
  const room = n => { const short = Math.min(n, missed), rest = n - short, mr = m ? revenue(m, s.plan.price).map(x => Math.max(0, x - v)) : [0, 0]; return { n, short, gain: [short * 0.8 * (price - v) + rest * mr[0] * 0.8, short * (price - v) + rest * mr[1]].map(x => round2(Math.max(0, x))) }; };
  if (!E.buys(s) && l && (missed >= 1 || m)) {
    const wage = Pay.worker(s), seat = s.lines * C.line.seats > s.workers && s.workers * E.output(s) < s.lines * C.line.capacity;
    out.worker = { ...room(seat ? Math.min(E.output(s), s.lines * C.line.capacity - s.workers * E.output(s)) : 0), cost: wage, full: !seat };
    const crew = Math.min(C.line.seats, Math.ceil(C.line.capacity / E.output(s))); out.line = { ...room(Math.min(C.line.capacity, crew * E.output(s))), cost: r(C.line.rent + C.line.cost / C.line.life + crew * wage), crew };
  }
  if (s.place !== 'home' && l) {
    const led = E.has(s, 'sales'), more = E.retailerRoom(s.reps + 1, led) - E.retailerRoom(s.reps, led), shops = sum(h, x => x.shops || 0), each = shops ? sum(h, x => x.wholesale) / shops : 0, left = s.plan.price * C.wholesaleShare - goods(s);
    if (each) out.rep = { n: more, each, gain: [0.7, 1.1].map(k => round2(Math.max(0, more * each * left * k))), cost: r(Pay.rep(s)) };
  }
  const ad = l && Adv.adBudget({ ...s, managers: { ...s.managers, marketing: true } }); if (ad?.last !== undefined) out.ad = { gain: [ad.last * 0.75, ad.last * 1.25].map(x => r(Math.max(0, x) * 10) / 10), cost: 1, spent: ad.was };
  if (E.buys(s) && E.drop(s) !== 'all') { const now = E.supplier(s), dear = C.suppliers.map(x => ({ x, cost: E.pairPrice({ ...s, plan: { ...s.plan, supplier: x.id } }, C.qualities.find(q => q.id === s.plan.quality)) })).filter(y => y.cost > E.materialCost(s) && y.x.id !== now.id)[0]; if (dear) out.dear = { name: dear.x.name, gain: [r(price), r(price)], cost: r(dear.cost + ship(s)), was: r(v) }; }
  return out;
}
export const fixed = s => r(I.fixedCosts(s).reduce((a, x) => a + x[1], 0));
/** What the company has left a month at a price, on average over the next year, as a range. For the chart. */
export const band = (s, price, fixed, m = market(s, 'year'), l = steps(s, m)) => m.q(price).map(q => left(s, m, price, q, fixed, l)).sort((a, b) => a - b);
/** The pairs to count on at a price: the middle of the range, since one order has to be one number. And the price that gives so many. */
export const pairsAt = (m, price) => { const [a, b] = m.q(price); return Math.max(1, r((a + b) / 2)); };
/** The price where the lowest (0) or the highest (1) figure is so many pairs. Past the ends it goes on as it fell there. */
export const priceOf = (m, n, j) => { const at = m.q(m.lo)[j], end = m.q(m.hi)[j], [k0] = [m.lo, m.hi].map(p => { const [a, b] = m.slope?.(p) || m.fall; return (a + b) / 2; }), k1 = Math.log(at / end) / (m.hi - m.lo), q = Math.max(0.2, n); if (q >= at) return m.lo - Math.log(q / at) / k0; if (q <= end) return m.hi + Math.log(end / q) / k1; let a = m.lo, b = m.hi; for (let i = 0; i < 24; i++) { const p = (a + b) / 2; if (m.q(p)[j] > q) a = p; else b = p; } return (a + b) / 2; };
export const priceAt = (m, pairs) => { let a = m.lo, b = m.hi; for (let i = 0; i < 30; i++) { const p = (a + b) / 2, [x, y] = m.q(p); if ((x + y) / 2 > pairs) a = p; else b = p; } return (a + b) / 2; };

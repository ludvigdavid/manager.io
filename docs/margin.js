// One more: what the next pair, person, line or krona of ads brings in and what it costs. Marginal revenue against marginal cost, which is what decides how far to go.
// Demand is never known exactly. It comes from a demand report or from the player's own price changes, always as a range, so where the two meet is an area. Costs come from the books. Pure functions.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as S from './strategy.js';
import * as I from './insights.js';
import * as Pay from './pay.js';
import * as Price from './pricing.js';
import * as Adv from './advice.js';
import * as Dm from './demand.js';

const r = Math.round, sum = (l, f) => l.reduce((a, x) => a + f(x), 0), AGE = 12;
const goods = s => (E.drop(s) === 'all' ? E.dropPrice(s) : E.materialCost(s)), ship = s => (E.drop(s) === 'all' ? E.dropSend(s) : S.choice(s, 'delivery').cost);

/** What is known about demand: pairs a month at a price, as a range, and how fast it falls. Null when there is nothing to go on.
    q(price) gives [lowest, highest]. fall is the share of the orders lost for each krona on the price, at least and at most. shops is their share of the pairs. */
export function market(s) {
  const x = Dm.reports(s).filter(y => y.by[s.plan.quality] && s.month - y.m < AGE).at(-1), l = x?.by[s.plan.quality];
  if (l) {
    const n = l.length, line = f => { const mx = sum(l, y => y.price) / n, my = sum(l, y => Math.log(Math.max(0.5, f(y)))) / n, b = -sum(l, y => (y.price - mx) * (Math.log(Math.max(0.5, f(y))) - my)) / sum(l, y => (y.price - mx) ** 2); return { b, at: p => Math.exp(my - b * (p - mx)) }; };
    const lo = line(y => y.first.all[0]), hi = line(y => y.first.all[1]), wide = Math.log(hi.at(l[0].price) / lo.at(l[0].price)) / 2 / (l[n - 1].price - l[0].price), b = (lo.b + hi.b) / 2, all = sum(l, y => y.first.all[0] + y.first.all[1]);
    return { from: 'report', x, lo: l[0].price, hi: l[n - 1].price, q: p => [lo.at(p), hi.at(p)], fall: [Math.max(b * 0.6, b - wide), b + wide], shops: Math.min(1, sum(l, y => y.first.shops[0] + y.first.shops[1]) / Math.max(1, all)) };
  }
  const h = s.history.slice(-3).filter(y => y.quality === s.plan.quality && y.price === s.history.at(-1).price), el = h.length && Price.elasticity(s); if (!el?.clear) return null;
  const p0 = h[0].price, b = el.e / p0, want = sum(h, y => y.want - (y.bulk || 0)) / h.length, w = 0.15; if (want < 5) return null;
  return { from: 'own', n: el.n, lo: p0 * 0.75, hi: p0 * 1.3, q: p => [want * (1 - w) * Math.exp(-b * (p > p0 ? 1.3 : 0.7) * (p - p0)), want * (1 + w) * Math.exp(-b * (p > p0 ? 0.7 : 1.3) * (p - p0))], fall: [b * 0.7, b * 1.3], shops: sum(h, y => y.wholesale) / Math.max(1, sum(h, y => y.sold)) };
}
/** Of a list price, what a pair brings in on average, since shops pay less. */
const part = m => 1 - m.shops * (1 - C.wholesaleShare);
/** What one more pair adds to the sales when the price has to come down a little for everyone: less than the price. */
export const revenue = (m, price) => m.fall.map(b => part(m) * (price - 1 / b));
export const net = (m, price) => part(m) * price;

/** What one more pair costs, in steps by how many are made or bought a month. Each step says why. to is where it ends. */
export function steps(s, m = null) {
  const v = goods(s) + ship(s) * (1 - (m?.shops || 0)), out = [], add = (to, mc, why) => { const from = out.at(-1)?.to || 0; if (to > from) out.push({ from, to, mc: r(mc), why }); };
  if (E.drop(s) === 'all') { add(Infinity, v, 'The supplier sends each pair, so there is no limit'); return out; }
  if (!E.buys(s)) {
    const wage = Pay.worker(s) / E.output(s), wear = (C.line.rent + C.line.cost / C.line.life) / C.line.capacity;
    add(Math.min(s.workers * E.output(s), s.lines * C.line.capacity), v, 'Staff are already paid'); add(s.lines * C.line.capacity, v + wage, 'Takes more people'); add(Infinity, v + wage + wear, 'Takes more people and another line'); return out;
  }
  const l = E.places(s).filter(x => x.id !== 'factory'), at = l.findIndex(x => x.id === s.place), half = E.supplier(s).lead ? 0.5 : 1; add(E.flow(s), v, 'Goods and delivery');
  for (let i = at + 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; add(b.room * half, v + (b.rent + b.admin - a.rent - a.admin) / ((b.room - a.room) * half), `Takes a ${b.name.toLowerCase()}`); }
  add(Infinity, v + E.places(s).find(x => x.id === 'factory').rent / 1000, 'Takes your own production'); return out;
}
export const cost = (l, q) => l.find(x => q < x.to) || l.at(-1);

/** The area where marginal revenue meets marginal cost: prices and pairs, each as [lowest, highest]. */
export function meet(s, m = market(s)) {
  if (!m) return null; const l = steps(s, m), clip = p => Math.min(m.hi, Math.max(m.lo, p));
  const find = (b, j) => { let best = null; for (let p = m.lo; p <= m.hi; p += 5) { const q = m.q(p)[j], mr = part(m) * (p - 1 / b), mc = cost(l, q).mc; if (mr >= mc) { best = p; break; } } return best ?? m.hi; };
  const p = [find(m.fall[1], 0), find(m.fall[0], 1), find(m.fall[1], 1), find(m.fall[0], 0)].map(clip), lo = r(Math.min(...p) / 50) * 50, hi = Math.max(lo + 50, r(Math.max(...p) / 50) * 50);
  return { price: [lo, hi], pairs: [round2(m.q(hi)[0], Math.floor), Math.max(1, round2(m.q(lo)[1], Math.ceil))], edge: hi >= m.hi - 25 ? 'high' : lo <= m.lo + 25 ? 'low' : '' };
}
/** Two figures that count, since an estimate has no more. */
export const round2 = (n, f = Math.round) => { const a = Math.abs(n), k = a < 20 ? 1 : 10 ** (Math.floor(Math.log10(a)) - 1); return f(n / k) * k || 0; };

/** What it takes beyond what there is room for today, to have so many pairs a month: larger premises, more people or another line. */
export const beyond = (l, q) => r(sum(l.slice(1), x => Math.max(0, Math.min(q, x.to) - x.from) * (x.mc - l[0].mc)));
/** A month with this price and so many pairs bought or made: what would be sold, and what is left when everything is paid. Ranges, or null without anything to go on. fixed comes from the caller. */
export function month(s, price, pairs, fixed, m = market(s)) {
  if (!m || price < m.lo * 0.98 || price > m.hi * 1.02) return null; const l = m.q(price), sold = l.map(q => Math.min(q, pairs)), v = goods(s) + ship(s) * (1 - m.shops), each = net(m, price) - v, more = beyond(steps(s, m), pairs);
  const profit = sold.map(q => q * each - fixed - more).sort((a, b) => a - b); return { want: [round2(l[0], Math.floor), round2(l[1], Math.ceil)], sold: sold.map(q => round2(q)), profit: profit.map(x => round2(x)), over: [Math.max(0, pairs - l[1]), Math.max(0, pairs - l[0])].map(q => round2(q)), lack: l.map(q => round2(Math.max(0, q - pairs))) };
}
/** One more pair than this, at this price. With orders waiting it brings in the whole price. Otherwise the price has to come down a little for everyone. */
export function one(s, price, pairs, m = market(s)) {
  const at = cost(steps(s, m), pairs); if (!m || price < m.lo * 0.98 || price > m.hi * 1.02) return { cost: at.mc, why: at.why };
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
/** The profit of an ordinary month at a price, as a range, if everybody who orders gets a pair. What that takes in larger premises or more people is counted in. For the chart. */
export const band = (s, price, fixed, m = market(s), l = steps(s, m)) => { const v = goods(s) + ship(s) * (1 - m.shops), each = net(m, price) - v; return m.q(price).map(q => q * each - fixed - beyond(l, q)).sort((a, b) => a - b); };
/** The pairs to count on at a price: the middle of the range, since one order has to be one number. And the price that gives so many. */
export const pairsAt = (m, price) => { const [a, b] = m.q(price); return Math.max(1, r((a + b) / 2)); };
export const priceAt = (m, pairs) => { let a = m.lo, b = m.hi; for (let i = 0; i < 30; i++) { const p = (a + b) / 2, [x, y] = m.q(p); if ((x + y) / 2 > pairs) a = p; else b = p; } return (a + b) / 2; };

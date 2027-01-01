// What a pair cost in goods, work, freight, customs and delivery in each closed month, and why that moved. All of it comes from the books, and the causes add up to the whole change.
import { COMPANY as C } from './company.js';
import * as Mk from './markets.js';

const sum = (l, f) => l.reduce((a, x) => a + f(x), 0), r = Math.round;
/** A month in parts: each, what a pair itself cost, and the groups it was sold to with what came on top there. */
export function month(h) {
  const p = k => -(h.pl[k] || 0), groups = [{ id: 'web', n: h.online || 0, on: p('shipping') }, { id: 'shops', n: (h.sold || 0) - (h.online || 0), on: 0 }, ...(h.abroad || []).map(a => ({ id: a.id, n: a.sold, on: (a.sent || 0) + (a.duty || 0) + (a.back || 0) + (a.agent || 0) }))].filter(x => x.n > 0), n = sum(groups, x => x.n); if (!n) return null;
  const goods = p('material') + p('making') + p('goodsAbroad'), total = goods + sum(groups, x => x.on); return { m: h.m, n, each: goods / n, avc: total / n, total, groups: groups.map(x => ({ id: x.id, n: x.n, part: x.n / n, on: x.on / x.n, cost: goods / n + x.on / x.n })) };
}
export const name = id => id === 'web' ? `Online in ${C.country}` : id === 'shops' ? `Shops in ${C.country}` : Mk.info(id)?.name || id;
/** Why the cost of a pair changed since the month before: [what, kronor, why]. Null without two months with sales. */
export function moved(s, i = s.history.length - 1) {
  const h = s.history[i], g = s.history[i - 1], a = h && month(h), b = g && month(g); if (!a || !b) return null; let mix = 0, rate = 0; const ids = [...new Set([...a.groups, ...b.groups].map(x => x.id))], at = (x, id) => x.groups.find(y => y.id === id);
  const shift = ids.map(id => { const x = at(a, id), y = at(b, id), on1 = (x || y).on, on0 = (y || x).on, d = (x?.part || 0) - (y?.part || 0); mix += d * on0; rate += (x?.part || 0) * (on1 - on0); return { id, d }; }).sort((x, y) => Math.abs(y.d) - Math.abs(x.d))[0];
  const each = a.each - b.each, u = h.unit, v = g.unit, why = !u || !v || u.q !== v.q ? h.quality !== g.quality ? 'Another shoe' : 'Other goods' : (l => l.length && Math.abs(l[0][1]) > 0.004 ? l[0][0] : 'The shoes in stock were made at another cost')([[u.offer > v.offer ? (v.offer < 1 ? 'The cheap material is used up' : 'Shortage of material') : (v.offer > 1 ? 'The shortage is over' : 'An offer on material'), Math.log(u.offer / v.offer)], ['Yearly price rise', Math.log(u.prices / v.prices)], ['The market price of material', Math.log(u.market / v.market)], ['The volume discount', Math.log(u.bulk / v.bulk)]].sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])));
  const pc = d => `${r(Math.abs(d) * 100)} points ${d > 0 ? 'more' : 'less'} of the pairs`;
  return { now: a, was: b, d: a.avc - b.avc, rows: [['Where they were sold', mix, Math.abs(shift.d) >= 0.01 ? `${name(shift.id)}: ${pc(shift.d)}` : 'About the same as the month before'], ['Material and work', each, why], ['Freight and customs', rate, 'What it costs to send a pair, with returns']] };
}
/** The customers of the last half year, which the break-even is counted on: one month says more about the season than about the company. */
export function usual(s, n = C.change.calm) {
  const l = s.history.slice(-n); if (!l.length) return null; const avg = f => sum(l, f) / l.length, out = { on: avg(h => h.online || 0), off: avg(h => h.wholesale || 0), abroad: {} };
  for (const mk of Mk.open(s)) { const y = l.map(h => h.abroad?.find(x => x.id === mk.id)).filter(x => x?.sold); if (y.length) out.abroad[mk.id] = sum(y, x => x.sold) / y.length; } return out;
}

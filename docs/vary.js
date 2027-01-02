// What a pair cost in goods, work, freight, customs and delivery in each closed month, and why that moved. All of it comes from the books, and the causes add up to the whole change.
import { COMPANY as C } from './company.js';
import * as Mk from './markets.js';
import * as E from './engine.js';

const sum = (l, f) => l.reduce((a, x) => a + f(x), 0), r = Math.round;
/** A month in parts: each, what a pair itself cost, and the groups it was sold to with what came on top there. */
export function month(h) {
  const p = k => -(h.pl[k] || 0), groups = [{ id: 'web', n: h.online || 0, on: p('shipping') }, { id: 'shops', n: (h.sold || 0) - (h.online || 0), on: 0 }, ...(h.abroad || []).map(a => ({ id: a.id, n: a.sold, on: (a.sent || 0) + (a.duty || 0) + (a.back || 0) + (a.agent || 0) }))].filter(x => x.n > 0), n = sum(groups, x => x.n); if (!n) return null;
  const goods = p('material') + p('making') + p('goodsAbroad'), total = goods + sum(groups, x => x.on); return { m: h.m, n, each: goods / n, avc: total / n, total, groups: groups.map(x => ({ id: x.id, n: x.n, part: x.n / n, on: x.on / x.n, cost: goods / n + x.on / x.n })) };
}
/** What it took not to lose money in a closed month, with every cost of that month counted: one pair more than `need` is a profit, one less a loss. once: what was paid once, [what, kronor]. */
export function even(h) {
  const v = month(h), rev = h.pl.revenue, all = r(rev - h.pl.pretax), vary = r(v?.total || 0), fixed = all - vary, n = v?.n || 0, left = n ? (rev - vary) / n : 0, need = left > 0 ? Math.max(0, Math.ceil(fixed / left)) : null;
  const once = [...Object.values(h.what || {}).flat().map(([t, k]) => [t, -k]), ...(h.pl.odd < 0 ? [['Equipment sold below its value', -h.pl.odd]] : [])].filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), extra = sum(once, x => x[1]);
  return { m: h.m, n, rev, all, vary, fixed, left, need, cover: need === null ? null : r(need * rev / n), once, extra, calm: left > 0 ? Math.max(0, Math.ceil((fixed - extra) / left)) : null };
}
// What each part is called, and the line in the income statement it comes from
const VARY = { goods: ['Material and goods', 'material'], work: ['Work in the pairs sold', 'making'], ship: ['Delivery at home', 'shipping'], sent: ['Freight abroad', 'export'], duty: ['Customs', 'export'], back: ['Returns abroad', 'export'], agent: ['Sellers abroad', 'export'] };
const FIXED = { idle: 'Idle production staff', lineRent: 'Rent for the lines', marketing: 'Ads and marketing', adsAbroad: 'Ads abroad', salesStaff: 'Sales team', service: 'Customer service', rent: 'Premises', admin: 'Managers and office', officeAbroad: 'Offices abroad', bonus: 'Bonuses', design: 'New models and R&D', losses: 'Customer losses', other: 'Other', depreciation: 'Wear on equipment', odd: 'Sold equipment and shares', interest: 'Interest' };
/** Every part of a month's costs: {id: kronor}. Fixed and variable together are all of it. */
export function parts(h) {
  const p = k => -(h.pl[k] || 0), far = k => sum(h.abroad || [], a => a[k] || 0), vary = { goods: p('material') + p('goodsAbroad'), work: p('making'), ship: p('shipping'), sent: far('sent'), duty: far('duty'), back: far('back'), agent: far('agent') }, fixed = Object.fromEntries(Object.keys(FIXED).map(k => [k, p(k)]));
  const all = r(h.pl.revenue - h.pl.pretax), v = month(h) ? sum(Object.values(vary), x => x) : 0; if (!v) for (const k in vary) { fixed.other += vary[k]; vary[k] = 0; } fixed.other += all - v - sum(Object.values(fixed), x => x); return { fixed, vary };
}
/** One kind of cost in a month against the month before: [id, name, line, now, was, why], the largest change first. */
export function compare(s, kind, i = s.history.length - 1) {
  const h = s.history[i], g = s.history[i - 1], a = parts(h)[kind], b = g && parts(g)[kind], f = E.fmt, once = (x, k) => (x?.what?.[k] || []).slice().sort((y, z) => Math.abs(z[1]) - Math.abs(y[1]))[0], m = g && E.monthName(g.m), n = Mk.all(h).sold, n0 = g ? Mk.all(g).sold : 0;
  const why = k => { const d = g ? a[k] - b[k] : 0, now = once(h, k), was = once(g, k), raise = (h.notes || []).concat(g?.notes || []).some(x => /^Salaries rise/.test(x)); if (!d && !now) return '';
    if (k === 'idle') return d ? `${f(h.made - (h.bought || 0))} pairs made, ${f(g.made - (g.bought || 0))} in ${m}` : ''; if (now && (d > 0 || !g)) return now[0]; if (was && d < 0) return `${m} had: ${was[0]}`; if (['salesStaff', 'admin', 'officeAbroad', 'service'].includes(k) && d > 0 && raise) return 'Salaries went up'; return ''; };
  const pairs = (k, l) => { const each = (x, q) => q ? x / q : 0, home = x => Mk.all(x).sold - sum(x.abroad || [], y => y.sold), q = ['sent', 'duty', 'back', 'agent'].includes(k) ? Mk.all(h).sold - home(h) : k === 'ship' ? h.online || 0 : n; return q && a[k] ? `${f(r(each(a[k], q)))} kr a pair, ${f(q)} pairs${k === 'ship' ? ' online' : l ? '' : ' abroad'}` : ''; };
  const rows = Object.keys(a).filter(k => r(a[k]) || g && r(b[k])).map(k => ({ id: k, name: kind === 'vary' ? VARY[k][0] : FIXED[k], line: kind === 'vary' ? VARY[k][1] : k, now: r(a[k]), was: g ? r(b[k]) : null, why: kind === 'vary' ? pairs(k, !['sent', 'duty', 'back', 'agent'].includes(k)) : why(k) })).sort((x, y) => Math.abs(y.now - (y.was ?? 0)) - Math.abs(x.now - (x.was ?? 0)));
  const now = sum(rows, x => x.now), was = g ? sum(rows, x => x.was) : null, x = kind === 'vary' && g && n && n0 ? { more: r((n - n0) * was / n0), each: r(now - was - r((n - n0) * was / n0)), n, n0, per: [now / n, was / n0] } : null; return { m: h.m, before: g?.m, now, was, rows, split: x };
}
/** What was said before a month closed, h.said, against what it took: each thing that made the difference, [what, kronor, why], where a plus made the result better. Null when it was about right. */
export function missed(h) {
  const q = h.said, e = even(h); if (!q || !e.n || q.need === null || e.need !== null && Math.abs(e.need - q.need) < 0.08 * q.need && (e.n >= q.need) === (e.n >= e.need)) return null;
  const old = h.aged?.lost > 0 ? r(h.aged.lost) : 0, once = e.once.filter(x => x[0] !== 'New model'), rest = r(q.fixed - e.fixed + sum(once, x => x[1])), pair = r((e.left - q.left) * e.n) + old, big = Math.max(5e3, 0.005 * e.rev);
  const rows = [...once.map(([t, k]) => [t, -k, 'Paid once']), ...(old ? [['The last pairs of the old model', -old, 'Sold below what they cost']] : []), ['Left from each pair', pair, `${E.fmt(r(e.left + old / e.n))} kr instead of ${E.fmt(r(q.left))}`], ['Other fixed costs', rest, rest > 0 ? 'Lower than counted' : 'Higher than counted']];
  return { said: q.need, took: e.need, rows: rows.filter(x => Math.abs(x[1]) >= big).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])) };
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
/** A closed month in the same terms as the summary on Home, so that the two can be held against each other. spend: everything the month cost whatever was sold, and the pairs that were ordered or made, also those still in stock.
    It starts from the costs in the income statement (books), takes away delivery, which is counted in what a pair brings in, and adds what went into the stock. pair: what was left of the price when a pair had been sent. */
export function closed(h) {
  const a = Mk.all(h), p = h.pl, all = h.direct && h.direct >= h.sold, books = r(p.revenue - p.pretax + (p.odd || 0)), sent = -(p.shipping || 0) - (p.export || 0), goods = all ? -(p.material || 0) : 0, stock = h.b && h.open ? h.b.inventory - h.open.inventory - (h.taken?.inventory || 0) : 0;
  return { m: h.m, odd: p.odd || 0, orders: r(a.want), sold: r(a.sold), sales: p.revenue, books, sent, goods, stock, spend: books - sent - goods + stock, got: p.revenue - sent - goods, pair: a.sold ? (p.revenue - sent - goods) / a.sold : null };
}
/** The closes before this one, the latest first, and an ordinary month among them. */
export function before(s, n = 12) {
  const list = s.history.slice(-n).reverse().map(closed), k = list.length, avg = f => r(sum(list, f) / k), pairs = sum(list, x => x.sold);
  return k ? { list, mean: { orders: avg(x => x.orders), sold: avg(x => x.sold), sales: avg(x => x.sales), books: avg(x => x.books), pair: pairs ? sum(list, x => x.got) / pairs : null } } : null;
}

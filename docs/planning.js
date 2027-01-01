// How the manager who sets the pairs thinks ahead: what this month's plans change compared with last month, from what earlier months have shown. And why the stock ran out anyway. Pure functions.
import { single } from './stores.js';
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Ads from './ads.js';
import * as Price from './pricing.js';
import * as Pc from './prices.js';
import * as Y from './economy.js';
import { all } from './markets.js';

const r = Math.round, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const TRADE = 2.3; // how much orders usually move with the price in the trade, until the player's own changes say something else
const PER = 0.002, SEEN = 1.5; // orders for each krona of ads before there is anything to go by, and how much being seen adds to the clicks
const shops = h => h.sold ? h.wholesale / h.sold : 0;
/** Another material: fewer or more buy that kind of shoe, and it takes some months before people believe in it. A share of last month's orders, with a new price counted in when both change at once. */
function belief(s, h) {
  const q = C.qualities.find(x => x.id === s.plan.quality), c = Pc.crowd(s), swap = !!h.quality && h.quality !== q.id; if (!swap && Math.abs(q.ref - c.ref) < 2) return 0;
  const count = x => { const d = E.demand(x); return d.online + d.wholesale; }, before = swap ? { ...s, plan: { ...s.plan, quality: h.quality, price: h.price } } : { ...s, crowd: { ...c, ref: q.ref - (q.ref - c.ref) / (1 - (q.ref > c.ref ? C.crowd.believe : C.crowd.notice)) } };
  return count(s) / Math.max(1, count(before)) - 1;
}
/** What the plans change: each part as a share of last month's orders, 0.1 is 10% more. Offers are counted elsewhere. */
export function shifts(s) {
  const h = s.history[s.history.length - 1]; if (!h) return { ads: 0, price: 0, promo: 0, trend: 0, shoe: 0, all: 1 };
  const base = Math.max(1, h.want - single(h)), web = Math.max(0, base - h.wholesale) / base, now = Ads.total(s.plan.ads), was = Ads.sum([h]).spend, seen = s.history.slice(-12).filter(x => Ads.sum([x]).spend > 0).slice(-4);
  // Ads: what a krona has given in orders, a little less for each new one
  const t = Ads.sum(seen), ref = seen.length ? t.spend / seen.length : 40000, each = t.clickSpend > 0 ? seen.reduce((a, x) => a + (x.adsWant || 0), 0) / t.clickSpend : PER, worth = v => each * SEEN * ref * Math.pow(v / ref, 0.75), ads = Math.abs(now - was) < 1000 ? 0 : (worth(now) - worth(was)) / base;
  // Price and promotion: how much orders have moved before when the price did
  const e = Math.max(0.5, Price.elasticity(s)?.e ?? TRADE), move = (a, b) => a > 0 && b > 0 && a !== b ? Math.pow(b / a, -e) - 1 : 0, old = h.online ? (h.again || 0) / h.online : 0, cut = id => { const x = C.promos.find(y => y.id === (id || 'none')); return 1 - x.cut * (x.back ? old : 1); };
  const shoe = belief(s, h), price = shoe && h.quality !== s.plan.quality ? 0 : move(h.price, s.plan.price), promo = move(cut(h.promo), cut(s.plan.promo)) * web;
  // Growth that has gone on for half a year goes on a little more
  const flat = l => l.reduce((a, x) => a + (x.want - single(x)) / Y.seasonOf(x.m, shops(x)), 0) / l.length, a = s.history.slice(-3), b = s.history.slice(-6, -3), trend = b.length === 3 && flat(b) > 10 ? clamp((flat(a) / flat(b) - 1) / 3, 0, 0.05) : 0;
  return { ads, price, promo, trend, shoe, all: clamp((1 + shoe) * (1 + ads) * (1 + price) * (1 + promo) * (1 + trend), 0.4, 2.5) };
}
/** The order as the manager works it out: expected orders, safety stock, what is in stock and what stops it. kept is the safety stock that is left when the limit has taken its part, in percent. */
export function order(s) {
  const late = E.buys(s) && E.supplier(s).lead ? 1 : 0, part = E.fromStock(s), want = E.expected(s, s.month + late) * part, extra = E.extra(s), need = r(want * (1 + extra / 100)), top = (late ? Math.max(0, r(s.units - E.expected(s) * part)) : s.units) + E.capacity(s), short = Math.max(0, need - top), buys = E.buys(s);
  const limit = !short ? null : buys || E.space(s) <= E.makes(s) ? 'storage' : s.lines * C.line.capacity <= s.workers * E.output(s) ? 'lines' : 'staff';
  return { want, extra, need, top, short, limit, kept: short && want ? r((top / want - 1) * 100) : extra };
}
/** Kept with the closed month: what the manager counted on, so that it can be told afterwards. */
export const note = s => { const h = s.history[s.history.length - 1]; if (!h || !s.plan.follow || (E.buys(s) && E.supplier(s).lead) || !E.has(s, 'production')) return null; const o = order(s); return { want: r(o.want), extra: o.extra, limit: o.limit, top: o.top }; };
/** Why the stock ran out in a closed month although there was a safety stock. Null when nobody but the player set the number. */
export function why(h) {
  const c = h.count, got = all(h); if (!c || got.missed <= 0) return null;
  if (c.limit) return { id: c.limit, text: `The safety stock didn\u2019t fit. ${E.fmt(r(c.want * (1 + c.extra / 100)))} pairs were needed with ${c.extra}% extra, and ${{ storage: 'there was only storage for', staff: 'the staff could only bring it to', lines: 'the lines could only bring it to' }[c.limit]} ${E.fmt(c.top)}.` };
  if (h.bulk && got.want - h.bulk <= c.want * (1 + c.extra / 100)) return { id: 'bulk', text: `The large order took ${E.fmt(h.bulk)} pairs that the safety stock was meant for.` };
  const over = c.want ? r((got.want - (h.bulk || 0)) / c.want * 100 - 100) : 0;
  return { id: 'more', text: `Orders came in ${over}% above the ${E.fmt(c.want)} that were expected, and the safety stock covers ${c.extra}%.${c.extra ? '' : ' With no safety stock, every month above the expected one runs out.'}` };
}

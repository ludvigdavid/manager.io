// What customers are used to paying, and how they take it when the price changes. A new price applies at once, and the customers answer.
// Those who come back belong to three groups, in a mix that follows what the company has sold. Each month they get a little more used to the price there is. Pure functions, except month().
import { COMPANY as C } from './company.js';
import * as K from './customers.js';
import * as Pay from './pay.js';
import { copy } from './copy.js';

const X = C.crowd, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), IDS = Object.keys(X.groups), kind = id => C.qualities.find(q => q.id === id), sum = f => IDS.reduce((a, k) => a + f(k), 0);
export const GROUPS = X.groups;
const real = s => Pay.prices(s) * (s.dear || 1), smooth = x => 1 / (1 + Math.exp(-x));
const cutOf = s => C.promos.find(x => x.id === s.plan.promo), promo = s => 1 - (cutOf(s)?.cut || 0), open = s => (cutOf(s)?.back ? 1 : promo(s));

/** Who a shoe at this price draws. Cheap shoes bring people who look at the price, dear ones people who look at the shoe. */
export function drawn(price, quality) {
  const at = price / X.middle, w = { low: smooth((0.92 - at) * 7) * 1.1, mid: 0.5, high: smooth((at - 1.2) * 6) * { basic: 0.3, standard: 0.8, premium: 1.2 }[quality] }, all = w.low + w.mid + w.high;
  return Object.fromEntries(IDS.map(k => [k, w[k] / all]));
}
/** The groups, the price they are used to (in the money of the first year, so a rise with everybody else's goes unnoticed) and the shoe they think you make. */
export function crowd(s) {
  if (s.crowd) return s.crowd; const q = s.held?.quality || s.plan.quality, p = s.held?.price || s.plan.price;
  return { mix: drawn(p / real(s), q), used: p / real(s), ref: kind(q).ref, target: kind(q).target, times: [] };
}
/** The usual price in today's money. */
export const usual = s => Math.round(crowd(s).used * real(s));
/** What people think the shoe is worth before they know the name. A better material takes some months to be believed, and a worse one is noticed sooner. */
export const ref = s => crowd(s).ref;
/** The price against the usual one: 0.1 is 10% above. */
export const jump = (s, price = s.plan.price) => (s.history.length ? price / real(s) / crowd(s).used - 1 : 0);
/** The price went up together with the model that is sold now. */
const launched = s => !!s.life && crowd(s).launch === s.life.m;
/** What a new model is worth on top of an ordinary one, when it is launched at a higher price. */
export const newer = s => (launched(s) && s.life.age < X.newer ? 1 + Math.min(X.rise[1], X.rise[0] * (crowd(s).rise || 0)) : 1);
/** Is there a reason that people accept: a new model, or a better shoe than they are used to? */
export const reason = s => (s.life && s.life.age <= (launched(s) ? X.newer : 2) ? X.model : 0) + clamp(kind(s.plan.quality).ref / crowd(s).ref - 1, 0, X.better);
const over = (s, k, j = jump(s)) => Math.max(0, j - GROUPS[k].bears - reason(s));
const known = s => clamp(K.size(s.customers) / X.many, 0, 1);

/** Orders from those who come back, against an ordinary month. dear: the price against what the shoe is worth. */
export const loyal = (s, dear) => { const m = crowd(s).mix; return sum(k => m[k] * GROUPS[k].stays * Math.exp(-GROUPS[k].care * dear - GROUPS[k].hurt * over(s, k))); };
/** A price below the usual one is a bargain until people have got used to it. Those who know you best notice. */
export const bargain = s => { const j = jump(s); return j < 0 ? Math.exp(X.bargain * Math.min(0.4, -j) * (0.4 + 0.6 * known(s))) : 1; };
/** A price that goes up and down: customers and shops wait for the next one. Steps the same way don't count, since nothing is won by waiting for those. */
const turns = s => crowd(s).times.filter(m => s.month - m < X.memory).length;
export const trust = s => Math.max(0.6, 1 - X.fickle * turns(s));
/** Points off satisfaction and reputation while people think that the price has gone up too much, or down too far for a fine brand. */
export function mood(s) {
  const m = crowd(s).mix, j = jump(s), angry = sum(k => m[k] * over(s, k) * GROUPS[k].hurt) * known(s), cheap = Math.max(0, -j - X.shine) * (0.3 + m.high) * clamp((s.brand - 40) / 30, 0, 1), often = turns(s);
  return { sat: -Math.min(X.most.sat, angry * X.sat) - often * 1.5, brand: -Math.min(X.most.brand, angry * X.brand + cheap * X.cheapens + often * 0.3) };
}
/** The month's end: some leave for good, new ones change the mix, and everybody gets a little more used to the price. gone is how many left because of it. fresh: new customers this month. */
export function month(s, fresh, price, clearing = false) {
  const c = copy(crowd(s)), j = jump(s), n = Math.max(1, K.size(s.customers) - fresh), stay = Object.fromEntries(IDS.map(k => [k, Math.exp(-GROUPS[k].quits * over(s, k, j))])), kept = sum(k => c.mix[k] * stay[k]), old = { ...c.mix }, gone = {};
  for (const k of IDS) gone[k] = n * old[k] * (1 - stay[k]);
  const to = drawn(price / real(s) * open(s), s.plan.quality), all = n * kept + fresh; for (const k of IDS) c.mix[k] = Math.round((n * old[k] * stay[k] + fresh * to[k]) / all * 1e4) / 1e4;
  const now = price / real(s), cut = now * promo(s), slow = now > c.used ? X.up : X.down; c.used += (now - c.used) * slow; if (cut < c.used && cut < now) c.used += (cut - c.used) * X.promo * (clearing ? X.calm : 1); // people learn to wait for the sale
  const q = kind(s.plan.quality); c.ref += (q.ref - c.ref) * (q.ref > c.ref ? X.believe : X.notice); if (Math.abs(q.ref - c.ref) < 2) c.ref = q.ref; c.used = Math.round(c.used * 100) / 100;
  c.times = c.times.filter(m => s.month - m < X.memory); s.crowd = c;
  const lost = Math.round(IDS.reduce((a, k) => a + gone[k], 0)), share = kept; for (const part of ['ready']) s.customers[part] = Math.round(s.customers[part] * share * 100) / 100; s.customers.rest = s.customers.rest.map((x, i, l) => (i === l.length - 1 ? x : Math.round(x * share * 100) / 100));
  return { lost, gone: Object.fromEntries(IDS.map(k => [k, Math.round(gone[k])])), jump: j };
}
/** Kept with the company when a new price or material starts to apply. from and to are the prices; way is the direction of the last change that was felt. */
export function changed(s, from = 0, to = from) {
  const c = s.crowd = copy(crowd(s)), way = Math.abs(to / from - 1) >= X.felt ? Math.sign(to - from) : 0;
  // Dearer while the model is new and then down once is what people expect
  if (way > 0 && s.life && s.life.age <= 2) { c.launch = s.life.m; c.rise = Math.round((to / from - 1) * 1e4) / 1e4; c.down = false; c.way = 1; c.last = s.month; return; }
  if (way < 0 && launched(s) && !c.down && s.life.age <= X.launch) { c.down = true; c.way = -1; c.last = s.month; return; }
  if (way) { if (c.way === -way && s.month - c.last < X.memory) c.times.push(s.month); c.way = way; c.last = s.month; }
}

// Who buys from whom. Everybody who wants shoes chooses between all companies, the player's included, and the same rules hold for each of them.
// A company's pull is how many would buy from it if the others were as they were at the start. The buyers are shared after pull, group by group, so what one wins the others lose,
// apart from those who buy nothing or something else. Pure functions, no page code.
import { COMPANY as C } from './company.js';

const X = C.choice, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const IDS = Object.keys(X.price);
export const total = o => IDS.reduce((a, k) => a + o[k], 0);
export const each = f => Object.fromEntries(IDS.map(k => [k, f(k)]));
export const nobody = () => each(() => 0);
export const add = (...l) => each(k => l.reduce((a, o) => a + o[k], 0));
export const times = (o, n) => each(k => o[k] * (typeof n === 'number' ? n : n[k]));
const EVEN = C.prefs;
/** What people in a country care about, compared with home. */
export const prefs = id => (id && C.markets.find(x => x.id === id)?.prefs) || EVEN;

/** How the three groups take a price. dear is the price against what the shoe is worth to an ordinary buyer: 0.1 is 10% above. 1 in all at a fair price at home. */
export const price = (quality, dear, p = EVEN, strict = 1) => each(k => X.mix[quality][k] * p.mix[k] * Math.exp(-X.price[k] * p.price * strict * clamp(dear, -0.6, 3)));
/** What a good or a bad name does. Counts more in some countries than in others. */
export const name = (brand, p = EVEN) => { const f = 0.45 + brand / 95, usual = 1.05; return usual * Math.pow(f / usual, p.name); };
/** The groups don't look at the name equally much: what each adds to or takes from name(). Those who compare prices hardly ask who made the shoe. */
export const named = (brand, p = EVEN) => { const f = name(brand, { name: 1 }) / 1.05; return each(k => Math.pow(f, p.name * (X.name[k] - 1))); };
/** What delivery, answers and earlier customers say. 1 when people are as pleased as they usually are. */
export const service = (sat, p = EVEN) => clamp(1 + (sat - 60) / 200 * p.service, 0.4, 1.6);

/** The groups don't care equally much. What each adds to or takes from service(), and the average for those who buy a kind of shoe. */
export const cares = (sat, p = EVEN) => each(k => service(60 + (sat - 60) * X.care[k], p) / service(sat, p));
export const felt = (mix, sat) => 60 + (sat - 60) * total(each(k => mix[k] * X.care[k])) / total(each(k => mix[k]));
/** How a kind of shoe grows from new to common. Each country and each kind has its own curve, which nobody tells the player. 1 when the game starts. */
export function interest(m, id, quality, month) {
  const [up, at] = ((id && C.markets.find(x => x.id === id)?.grows) || X.grows)[quality], s = t => 1 / (1 + Math.exp(-(t - at) / 11)), from = s(0);
  return 1 + up * (s(month - (m?.from || 0)) - from) / (1 - from);
}

/** How the buyers are shared. pulls: one for each company, usual: what they add up to in an ordinary market. all[k] is the part of its own pull that everybody gets in the group. */
export function split(pulls, usual, size = 1) {
  const rest = times(usual, X.out), sum = add(rest, ...pulls);
  return { all: each(k => size * (rest[k] + usual[k]) / Math.max(1e-9, sum[k])), sum, rest };
}

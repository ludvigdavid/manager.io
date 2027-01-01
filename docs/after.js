// What became of a change in the price, the ads or the supplier. The managers compare the months after it with the months before, in kronor that the pairs left, and take back what didn't work, also when it was their own idea.
// Only closed months are used. A good season or a bad year is taken out by how much all shoes sold for in the same months. Pure functions, except note().
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Ads from './ads.js';
import * as Mk from './markets.js';
import * as Coach from './coach.js';

const r = Math.round, X = () => C.after, mean = (l, f) => l.reduce((a, x) => a + f(x), 0) / Math.max(1, l.length), kr = n => E.fmt(n) + '\u00a0kr', NAMES = { price: 'price', ads: 'ad budget', supplier: 'supplier' };
const WHO = { price: ['sales', 'marketing', 'cfo'], ads: ['marketing', 'sales', 'cfo'], supplier: ['production', 'cfo'] }, source = h => (q => C.suppliers.some(x => x.id === q) ? q : null)(h?.unit?.q.split('-')[0]);
/** What a month left after everything that follows the pairs and the ads. */
const pairs = h => (p => p.gross + p.shipping)(Mk.home(h.pl)), left = h => pairs(h) + h.pl.marketing;
/** The same in months of ordinary size: against how much all shoes sold for in the months before the change. */
const tide = (h, size) => (h.market?.all && size ? Math.min(2, Math.max(0.5, size / h.market.all)) : 1), even = (h, size) => pairs(h) * tide(h, size) + h.pl.marketing;
export const who = (s, k) => WHO[k].find(id => E.has(s, id)) || null;
const LARGE = { price: (a, b) => Math.abs(b / a - 1) >= X().price, ads: (a, b) => Math.abs(b - a) >= Math.max(X().ads[0], a * X().ads[1]), supplier: (a, b) => a && b && a !== b };
/** Written down when a month closes with something else than the month before. Called before the month is played. */
export function note(s) {
  const h = s.history.at(-1); if (!h) return; const old = s.history.slice(-3).filter(x => x.quality === h.quality), at = (s.tried || []).filter(x => s.month - x.m < 24);
  if (old.length < 2 || h.quality !== s.plan.quality) { if (s.tried) s.tried = at.filter(() => h.quality === s.plan.quality); return; }
  const now = { price: s.plan.price, ads: Ads.total(s.plan.ads), supplier: E.buys(s) ? s.plan.supplier : null }, was = { price: h.price, ads: h.ads ? Ads.sum([h]).spend : -h.pl.marketing, supplier: source(h) }, by = k => [s.auto, s.orders].some(o => o?.m === s.month && o.done?.some(x => x.key === k && !x.with)) ? who(s, k) : 'you';
  for (const k of ['price', 'ads', 'supplier']) if (LARGE[k](was[k], now[k])) at.push({ k, m: s.month, from: was[k], to: now[k], by: by(k), size: r(mean(old, x => x.market?.all || 0)), was: r(mean(old, left)) });
  if (at.length || s.tried) s.tried = at.slice(-12);
}
/** How one change has gone so far. state: worked, failed, same, or unclear when something else changed too. */
export function result(s, x) {
  const l = s.history.filter(h => h.m >= x.m + (x.k === 'supplier' ? 1 : 0)).slice(0, X().looks.at(-1)).slice(-3), now = r(mean(l, h => even(h, x.size))), id = who(s, x.k), slip = id ? (Coach.guess(s, id) - 1) * Math.abs(x.was) * 0.3 : 0, gain = r(now + slip - x.was), k = gain / Math.max(20000, Math.abs(x.was));
  const with_ = (s.tried || []).filter(y => y !== x && y.k !== x.k && y.m >= x.m - 2 && y.m <= s.history.at(-1).m).map(y => y.k);
  return { ...x, n: s.month - x.m, now, gain, pairs: [r(mean(s.history.filter(h => h.m < x.m).slice(-3), h => h.want)), r(mean(l, h => h.want * tide(h, x.size)))], with: [...new Set(with_)], state: k > X().good ? 'worked' : k < -X().bad ? (with_.length ? 'unclear' : 'failed') : 'same' };
}
/** Still as it was set then, so that it can be judged and taken back. */
const holds = (s, x) => !s.tried.some(y => y.k === x.k && y.m > x.m) && !LARGE[x.k](x.to, { price: s.plan.price, ads: Ads.total(s.plan.ads), supplier: s.plan.supplier }[x.k]);
/** What there is to follow up this month: the first look at everything, the second only at what still doesn't work. */
export function looks(s) {
  if (!s.tried || s.over) return []; const [a, b] = X().looks;
  return s.tried.filter(x => [a, b].includes(s.month - x.m) && who(s, x.k) && holds(s, x)).map(x => result(s, x)).filter(x => x.n === a || ['failed', 'unclear'].includes(x.state));
}
/** What should be taken back now. */
export const back = (s, k) => looks(s).find(x => x.k === k && x.state === 'failed') || null;
/** Has this been tried lately without working? Then nobody suggests it again for a year. */
export const failed = (s, k, to, now) => (s.tried || []).some(x => x.k === k && x.bad && s.month - x.m < X().again && (k === 'supplier' ? x.to === to : Math.sign(to - now) === Math.sign(x.to - x.from) && (x.to > x.from ? to >= (x.from + x.to) / 2 : to <= (x.from + x.to) / 2)));
/** Remembers the ones that failed, once a month has closed. */
export function learn(s) { for (const x of looks(s)) if (x.state === 'failed') { const y = s.tried.find(z => z.m === x.m && z.k === x.k); if (y) y.bad = 1; } }

const value = (k, v) => (k === 'supplier' ? 'the ' + C.suppliers.find(x => x.id === v)?.name.replace(/^(Trading|Factory)/, w => w.toLowerCase()) : kr(v)), what = x => (x.k === 'supplier' ? 'new supplier' : `${x.to > x.from ? 'higher' : 'lower'} ${NAMES[x.k]}`);
/** What the manager says about it. */
export function words(s, x, done = false) {
  const own = x.by !== 'you', k = kr(r(Math.abs(x.gain) / 1000) * 1000), t = what(x), since = `Since ${E.monthName(x.m)} we have had ${x.k === 'supplier' ? value('supplier', x.to) : `${x.k === 'price' ? 'a price of' : 'an ad budget of'} ${value(x.k, x.to)}`} instead of ${value(x.k, x.from)}.`, orders = x.k === 'supplier' ? '' : ` Orders went from ${E.fmt(x.pairs[0])} to ${E.fmt(x.pairs[1])} a month with the season taken out.`, other = x.with.length ? ` We changed the ${x.with.map(y => NAMES[y]).join(' and the ')} too, so I can\u2019t be sure what did it.` : '';
  const T = { worked: `The ${t} works`, failed: `The ${t} isn\u2019t working`, same: `The ${t} made little difference`, unclear: 'It has gone worse since we changed things' };
  const B = { worked: `The pairs leave about ${k} more a month.${other}`, same: `The pairs leave about as much as before.${other} I would leave it.`, unclear: `The pairs leave about ${k} less a month.${other} I would change one thing at a time.`, failed: `The pairs leave about ${k} less a month. ${own ? 'It was my idea, and I was wrong. ' : ''}${done ? `I have gone back to ${value(x.k, x.from)}.` : `I would go back to ${value(x.k, x.from)}.`}` };
  return { title: T[x.state], text: `${since}${orders} ${B[x.state]}` };
}
export const LINK = { price: ['edit', 'price'], ads: ['edit', 'channels'], supplier: ['edit', 'source'] };

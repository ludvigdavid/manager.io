// How the company has grown: each closed month against the same month a year before, and twelve months against the twelve before, so that the season doesn't fool anyone. Pure functions.
import * as E from './engine.js';
import * as Dl from './delta.js';
import { all } from './markets.js';

const sum = (l, f) => l.reduce((a, x) => a + f(x), 0), equity = b => b.capital + b.retained;
/** of: one month. total: several together. unit: how a change is told. */
export const SHOW = {
  revenue: { name: 'Revenue', of: h => h.pl.revenue, total: l => sum(l, h => h.pl.revenue), unit: 'kr' },
  profit: { name: 'Net profit', of: h => h.pl.net, total: l => sum(l, h => h.pl.net), unit: 'kr' },
  margin: { name: 'Net margin', of: h => (h.pl.revenue ? h.pl.net / h.pl.revenue * 100 : 0), total: l => (x => (x ? sum(l, h => h.pl.net) / x * 100 : 0))(sum(l, h => h.pl.revenue)), unit: 'points' },
  roe: { name: 'Return on equity', of: h => (equity(h.open) > 0 ? h.pl.net / equity(h.open) * 100 : 0), total: l => (x => (x > 0 ? sum(l, h => h.pl.net) / x * 100 : 0))(sum(l, h => equity(h.open)) / Math.max(1, l.length)), unit: 'points' },
};
/** One month and the time before it. year: false while there is no month a year before, and then it is compared with the month before. long: the change over more months, and what it compares. */
export function at(list, i, key) {
  const X = SHOW[key], now = X.of(list[i]), year = i >= 12, was = list[year ? i - 12 : i - 1], part = (a, b) => X.total(list.slice(a, b)), n = Math.min(12, i + 1), total = part(i + 1 - n, i + 1);
  const long = i >= 23 ? { n: 12, d: Dl.change(total, part(i - 23, i - 11), { unit: X.unit }) } : i >= 14 ? { n: 3, d: Dl.change(part(i - 2, i + 1), part(i - 14, i - 11), { unit: X.unit }) } : null;
  return { now, year, was, d: was ? Dl.change(now, X.of(was), { unit: X.unit }) : null, n, total, long };
}
/** What the prices, or the whole market, did over the same twelve months. In percent, or null. */
export function beside(list, i, market) {
  if (i < 23) return null; const a = list.slice(i - 11, i + 1), b = list.slice(i - 23, i - 11), whole = l => sum(l, h => h.market?.all || 0), dear = l => sum(l, h => h.unit?.prices || 0);
  const x = [a, b].map(l => l.every(h => (market ? h.market?.all : h.unit?.prices)) ? (market ? whole(l) : dear(l)) : 0); return x[1] && x[0] ? (x[0] / x[1] - 1) * 100 : null;
}
/** Sales over three months against the same three a year before: has it turned since the quarter before that? Null when it hasn't. */
export function turn(s) {
  const l = s.history, n = l.length; if (n < 18) return null; const q = k => l.slice(n - 3 - k, n - k), rev = x => sum(x, h => h.pl.revenue), g = k => (rev(q(k + 12)) ? rev(q(k)) / rev(q(k + 12)) - 1 : null), now = g(0), was = g(3); if (now === null || was === null) return null;
  const dir = now < -0.03 && was > 0.02 ? 'down' : now > 0.03 && was < -0.02 ? 'up' : now < was - 0.12 && was > 0.15 && now < was / 2 ? 'slow' : null; if (!dir) return null;
  const a = q(0), b = q(12), sold = x => sum(x, h => all(h).sold), each = x => rev(x) / Math.max(1, sold(x)), more = sold(a) / Math.max(1, sold(b)) - 1, dear = each(a) / each(b) - 1;
  return { dir, now: now * 100, was: was * 100, sold: more * 100, each: dear * 100, rev: rev(a), old: rev(b), missed: sum(a, h => all(h).missed) / Math.max(1, sum(a, h => all(h).want)) };
}
const pc = v => Math.abs(v) < 9.95 ? Math.abs(v).toFixed(1).replace(/\.0$/, '') + '%' : Math.round(Math.abs(v)) + '%';
/** The same in words, for a manager. */
export function words(x) {
  const T = { down: 'Our sales have started to fall', up: 'Our sales are growing again', slow: 'Our growth is slowing down' }, way = v => `${pc(v)} ${v < 0 ? 'lower' : 'higher'}`, main = Math.abs(x.sold) >= Math.abs(x.each);
  return { title: T[x.dir], text: `Over three months we sold for ${E.fmt(x.rev)}\u00a0kr, ${pc(x.now)} ${x.now < 0 ? 'less' : 'more'} than in the same months last year. Three months ago it was ${pc(x.was)} ${x.was < 0 ? 'less' : 'more'}. ${main ? `Most of it is the number of pairs, which is ${way(x.sold)}.` : `Most of it is what we get for a pair, which is ${way(x.each)}.`}${x.dir !== 'up' && x.missed > 0.08 ? ` We also turned away ${pc(x.missed * 100)} of the orders.` : ''}` };
}

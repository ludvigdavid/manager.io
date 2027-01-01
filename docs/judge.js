// Was it a good decision? The same months are worked out twice, once as it was decided and once as if it hadn't been, and the difference in profit is what the decision was worth.
// Comparing the month before with the month after says more about the season than about the decision. What comes out here is kept with the decision, and told when enough time has gone.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as P from './people.js';
import * as Mk from './markets.js';
import * as Ord from './orders.js';
import { slim, crew } from './change.js';

const r = Math.round, sum = (l, f) => l.reduce((a, x) => a + f(x), 0);
/** What can't be told in kronor: protection against what may happen, money moved between accounts, and who follows whom. */
const GOES = y => (/^It belongs to the (new shoe|change back)/.test(y.why || '') && y.key !== 'quality' ? 'quality' : /^Somebody has to run the new lines/.test(y.why || '') ? 'lines' : null), SILENT = /^(heir_|temps_|insure|buffer|dividend|payout|loan|watch|follow|make|enter|exit_|drop)/, LONG = /^(model|quality|lines|place|camp_|hire_)/, STAFF = /^(workers|fill|place|supplier)$/;
/** How many months it is worked out for, and how many have to go before anyone says anything. */
export const span = k => (k === 'workers' ? 6 : LONG.test(k) ? 24 : 12), ripe = k => (k === 'workers' ? 4 : LONG.test(k) ? 12 : 6);
/** The months to come with nothing left to chance. After the first month production follows the orders whoever decides on it, so that no old number of pairs hides what the decision did. staff: the people in production follow the orders, when that isn't what the decision is about. */
function play(s, n, staff) {
  const out = []; let t = s;
  for (let i = 0; i < n && !t.over; i++) {
    if (i) { t.plan.model = false; t.accepted = false; t.offer = null; if (staff && !E.buys(t)) { const l = t.history.slice(-3); t.plan.workers = crew(t, sum(l, h => h.want) / l.length * 1.05); } t.plan.make = E.followed(t); }
    E.cleanPlan(t); t = E.step(t, { noise: false, rivals: true }); out.push(t.history.at(-1).pl.pretax);
  }
  while (out.length < n) out.push(Math.min(0, out.at(-1) ?? 0)); return out;
}
/** What should be worked out for the month that is about to close: one job for each decision on somebody's record. Call it after settle(). */
export function jobs(s) {
  if (s.over || !s.history.length) return []; const seen = {}, all = [s.auto, s.orders, s.brief].filter(o => o?.m === s.month), done = all.flatMap(o => o.done || (o.list || []).flatMap(b => b.items)), keep = all.find(o => o.keep)?.keep;
  for (const p of [...Object.values(s.people?.list || {}), ...(s.markets || []).map(m => m.boss)]) for (const x of p?.log || []) if (x.m === s.month && x.v === undefined && !SILENT.test(x.key) && Ord.KEYS[x.key]) seen[x.key] = x;
  const of = y => y && [y.with, GOES(y)].find(k => k && seen[k]), kids = k => done.filter(y => of(y) === k), part = k => of(done.find(y => y.key === k));
  return Object.values(seen).map(x => (part(x.key) ? { key: x.key, m: x.m, part: part(x.key) } : { key: x.key, m: x.m, from: x.from, kids: kids(x.key).map(y => [y.key, y.from]), ads: keep?.ads }));
}
/** One job. Returns the difference in kronor a month. base keeps the months as decided, so that they are worked out once. */
export function work(s, j, base = {}) {
  const n = span(j.key), staff = !STAFF.test(j.key), id = `${n}${staff}`, as = base[id] ||= play(slim(s), n, staff), t = slim(s);
  for (const [k, v] of [[j.key, j.from], ...j.kids]) { Ord.KEYS[k].put(t, v); if (k === 'ads' && j.ads) t.plan.ads = structuredClone(j.ads); }
  const not = play(t, n, staff); return r(sum(as, v => v) / n - sum(not, v => v) / n);
}
/** Writes the answer on the record of everyone who was part of it. */
export function keep(s, j, v) {
  const size = Math.max(1, sum(s.history.slice(-3), h => h.pl.revenue) / Math.min(3, s.history.length)); for (const p of [...Object.values(s.people?.list || {}), ...(s.markets || []).map(m => m.boss), ...(s.gone || [])]) for (const x of p?.log || []) if (x.m === j.m && x.key === j.key) { if (j.part) x.part = j.part; else { x.v = v; x.k = r(v / size * 1000) / 1000; } }
}
/** Everything at once, for those who don't have a screen to keep moving. before: the company as it was when the month closed. */
export function all(before, s) { const base = {}; for (const j of jobs(before)) keep(s, j, j.part ? 0 : work(before, j, base)); }

/** How a decision turned out. state: good, bad, same, early, or null when it isn't known. */
export function outcome(s, x) {
  if (x.part) return { state: null, part: x.part }; if (x.v === undefined) return null; const left = x.m + ripe(x.key) - s.month; if (left > 0) return { state: 'early', left };
  return { state: Math.abs(x.k) < 0.01 ? 'same' : x.v > 0 ? 'good' : 'bad', v: x.v, n: span(x.key) };
}
/** All of somebody's decisions together. */
export function tally(s, log) {
  const l = (log || []).map(x => ({ x, o: outcome(s, x) })).filter(y => y.o), of = k => l.filter(y => y.o.state === k), good = of('good'), bad = of('bad');
  return { good: good.length, bad: bad.length, known: good.length + bad.length, same: of('same').length, early: of('early').length, best: good.sort((a, b) => b.o.v - a.o.v)[0]?.x || null, worst: bad.sort((a, b) => a.o.v - b.o.v)[0]?.x || null };
}
/** Those who are never judged. */
export const silent = key => SILENT.test(key);

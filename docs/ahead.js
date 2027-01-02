// The forecast FP&A makes: the next twelve months are worked out many times over, each time with other luck, and with the managers deciding as they usually do. What most of them agree on is the forecast.
// It is made once, when a month begins, from the plan as it was then. What the player tries afterwards is added by fpa.js from what the company itself has seen, so this can't be used to find the best price.
import * as E from './engine.js';
import * as Ord from './orders.js';
import { COMPANY as C } from './company.js';
import { copy } from './copy.js';
import * as Cl from './climate.js';

const r = Math.round, sum = (l, f) => l.reduce((a, x) => a + f(x), 0), F = C.fpa, AHEAD = 12, KINDS = { rev: h => h.pl.revenue, net: h => h.pl.net, cash: h => h.b.cash };
const dice = n => { let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Other luck everywhere. Nobody knows when the economy will turn, so that is drawn again too. */
function shuffle(o, k) { if (!o || typeof o !== 'object') return; for (const q in o) { if (q === 'seed' && typeof o[q] === 'number') o[q] = (o[q] + Math.imul(k, 0x9E3779B1)) | 0; else shuffle(o[q], k); } if (o.phase && 'left' in o) o.left = 1 + Math.floor(dice(Math.imul(k, 7919) + o.left) * 12); }
const LONG = 26, slim = h => { const { market, ...x } = h; return x; };
/** A copy to work with. What is old and only for reading is left out, as it takes time to copy. */
const light = s => copy({ ...s, history: s.history.map((h, i, l) => (i < l.length - LONG ? { m: h.m, pl: h.pl, b: h.b, cf: h.cf, sold: h.sold, want: h.want } : slim(h))), mail: [], gone: [], analyst: null, reviews: (s.reviews || []).slice(-2) });
const sized = s => ({ ads: sum(Object.values(s.plan.ads || {}), v => +v || 0), price: s.plan.price, workers: s.plan.workers, reps: s.plan.reps });

/** Starts on a forecast. Call work() until it says that it is done, then finish(). */
export const begin = (s, runs = F.runs) => ({ m: s.month, from: light(s), now: sized(s), runs, done: [], t: null });
/** One month of one of the twelve-month futures. True when all of them are done. */
export function work(j) {
  if (j.done.length >= j.runs) return true;
  Cl.use(j.from); if (!j.t) { j.t = Cl.blind(copy(j.from)); shuffle(j.t, j.done.length + 1 + j.m * 31); j.n = 0; }
  Ord.rein(j.t); j.t = E.step(j.t); j.n++;
  if (j.n >= AHEAD || j.t.over) { const l = j.t.history.filter(h => h.m >= j.m); j.done.push({ l: Array.from({ length: AHEAD }, (_, i) => Object.fromEntries(Object.entries(KINDS).map(([k, f]) => [k, l[i] ? f(l[i]) : 0]))), part: split(l), end: sized(j.t), over: !!j.t.over }); j.t = null; }
  return j.done.length >= j.runs;
}
/** What the profit was made of, in the parts that make one year differ from another. */
function split(l) {
  const p = k => sum(l, h => h.pl[k] || 0), one = p('losses') + p('disposal') + p('odd') + p('impairment') + p('shares');
  const sales = p('revenue') + p('material') + p('making') + p('shipping') + p('goodsAbroad') + p('export') + p('idle'), people = p('salesStaff') + p('service') + p('admin') + p('bonus') + p('design'), ads = p('marketing') + p('adsAbroad');
  return { sales, people, ads, one, rest: p('pretax') - sales - people - ads - one };
}
const stat = l => { const m = sum(l, v => v) / l.length; return [m, Math.sqrt(sum(l, v => (v - m) ** 2) / Math.max(1, l.length - 1))]; }, k3 = v => r(v / 1000);
/** Writes the forecast down, in thousands. */
export function finish(s, j) {
  if (!s.analyst || s.month !== j.m || !j.done.length) return; const d = j.done, year = k => d.map(x => (k === 'cash' ? x.l[AHEAD - 1].cash : sum(x.l, y => y[k]))), nets = year('net'), [mid, wide] = stat(nets);
  const by = Object.keys(d[0].part).map(k => [k, wide > 0 ? cov(d.map(x => x.part[k]), nets) / (cov(nets, nets) || 1) : 0]), all = sum(by, x => Math.max(0, x[1])) || 1, order = d.map((x, i) => i).sort((a, b) => nets[a] - nets[b]), third = Math.max(2, Math.floor(d.length / 4)), mean = l => Object.fromEntries(Object.keys(j.now).map(k => [k, r(sum(l, i => d[i].end[k] || 0) / l.length)]));
  const f = { m: j.m, plan: copy(j.from.plan), n: d.length, size: k3(sum(s.history.slice(-12), h => h.pl.revenue) * 12 / Math.min(12, s.history.length)), y: Object.fromEntries(Object.keys(KINDS).map(k => [k, stat(year(k)).map(k3)])), l: Object.fromEntries(Object.keys(KINDS).map(k => [k, Array.from({ length: AHEAD }, (_, i) => stat(d.map(x => x.l[i][k])).map(k3))])), by: by.map(([k, v]) => [k, r(Math.max(0, v) / all * 100)]).sort((a, b) => b[1] - a[1]), now: j.now, bad: mean(order.slice(0, third)), good: mean(order.slice(-third)), over: d.filter(x => x.over).length };
  s.analyst.sim = f; return f;
}
const cov = (a, b) => { const x = sum(a, v => v) / a.length, y = sum(b, v => v) / b.length; return a.reduce((z, v, i) => z + (v - x) * (b[i] - y), 0) / a.length; };
/** Everything at once, for those who don't have a screen to keep moving. */
export function all(s, runs) { const j = begin(s, runs); while (!work(j)); return finish(s, j); }

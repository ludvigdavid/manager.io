// Large marketing decisions that are made once and work for a long time: a TV and streaming campaign, a sponsorship and a shoe made together with somebody known. They can go very well or badly.
// s.camps holds what is running: start is the first month it is seen, n how many months it lasts. Pure functions, except begin() and month().
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Ads from './ads.js';
import * as Adv from './advice.js';
import * as Pay from './pay.js';

const r = Math.round, sum = (l, f) => l.reduce((a, x) => a + f(x), 0), kr = n => E.fmt(n) + '\u00a0kr';
export const LIST = C.campaigns, of = id => LIST.find(x => x.id === id);
export const list = s => s.camps || [];
/** A campaign that is on, or being prepared. */
export const now = (s, id) => list(s).find(x => x.id === id && s.month < x.start + x.n) || null;
export const cost = (s, id) => { const n = of(id).cost, step = n < 1e5 ? 1000 : 10000; return r(Pay.cost(s, n) / step) * step; }, total = (s, id) => cost(s, id) * (of(id).monthly ? of(id).n : 1);
/** What is paid every month for agreements that run. */
export const fees = s => sum(list(s), x => (of(x.id).monthly && s.month >= x.start && s.month < x.start + x.n ? x.fee : 0));
const year = s => { const l = s.history.slice(-12); return l.length ? sum(l, h => h.pl.revenue) / l.length * 12 : 0; };
/** Why it can't be started now, or null. */
export function stop(s, id) {
  const x = of(id), y = list(s).filter(z => z.id === id).at(-1), sales = Pay.cost(s, x.sales);
  if (now(s, id)) return 'Running already';
  if (y && s.month < y.start + y.n + x.rest) return `Too soon after the last one. Possible again in ${E.dated(y.start + y.n + x.rest)}`;
  if (year(s) < sales) return `Needs sales of ${kr(r(sales / 1e6) * 1e6)} a year, or too little is left to pay for it`;
  if (s.brand < (x.needs || 0)) return `Needs a reputation of ${x.needs}. Yours is ${r(s.brand)}, and nobody known puts their name on that yet`;
  return null;
}
/** What the campaigns add this month: 'aware' people who know the brand, 'brand' reputation. */
export const lift = (s, k) => (s.abroad ? 0 : sum(list(s), x => { const c = of(x.id), i = s.month - x.start; return i < 0 || i >= x.n ? 0 : c[k] * Math.pow(c.fade, i) * (x.luck ?? 1) + (x.now === s.month ? x[k] || 0 : 0); }));
/** What the marketing manager thinks a campaign gives back before it is forgotten, in kronor. It is judged on the last three months, like the ads. */
export function worth(s, id) {
  const t = Ads.tally(s), c = of(id); if (!t) return 0; const h = s.history.slice(-3), you = sum(h, x => x.market?.you || 0) / h.length / 100;
  const luck = c.luck ? sum(c.luck, ([to, v], i) => (to - (c.luck[i - 1]?.[0] || 0)) * v) : 1, big = k => (c.events ? c.events[1] * { aware: 18, brand: 2.5 }[k] - c.events[0] * (k === 'brand' ? c.hurt : 0) : 0);
  let gain = 0, more = 0; for (let i = 0; i < c.n; i++) { const a = (c.aware * Math.pow(c.fade, i) + big('aware')) * luck; more = more * 0.85 + a; gain += a * t.point / (1 + more / 90) + (c.brand * Math.pow(c.fade, i) * luck + big('brand')) * t.name; }
  return gain * (1 - 0.4 * you) * (c.luck ? 0.55 : 0.8); // what it reaches is partly those the ads reach as well
}
/** The one large campaign the marketing manager would start now, or null. */
export function idea(s) {
  if (!E.has(s, 'marketing') || s.history.length < 6 || s.abroad || Object.keys(s.plan.camps || {}).length) return null; const h = s.history.at(-1); if (h.missed > (h.sold + h.missed) * 0.1) return null;
  const spare = Adv.afford(s) - Adv.booked(s);
  return LIST.filter(x => !stop(s, x.id)).map(x => { const cost = total(s, x.id), gain = worth(s, x.id); return { id: x.id, c: x, cost, gain, rate: gain / cost, now: x.monthly ? fee3(s, x.id) : cost }; }).filter(x => x.rate > 1.3 && x.now < spare * 0.5).sort((a, b) => b.rate - a.rate)[0] || null;
}
export const why = (s, x) => `It costs ${kr(x.c.monthly ? cost(s, x.id) : x.cost)}${x.c.monthly ? ` a month for ${x.c.n} months` : ''}. By what the ads have given us I think it brings in ${kr(r(x.gain * 0.6 / 5e4) * 5e4)} to ${kr(r(x.gain * 1.4 / 5e4) * 5e4)} before it is forgotten${x.c.events ? '. We also take the blame for what the athlete does' : x.c.luck ? ', but about one in four gets no attention at all' : ''}.`;
const fee3 = (s, id) => cost(s, id) * 3;
export const planned = s => sum(Object.keys(s.plan.camps || {}), id => (of(id).monthly ? 0 : cost(s, id)));
export function clean(s) { const p = s.plan.camps; if (!p) return; for (const id of Object.keys(p)) if (!of(id) || stop(s, id)) delete p[id]; if (!Object.keys(p).length) delete s.plan.camps; }
/** Starts what has been decided, when the month closes. */
export function begin(s, { spend, rnd }) {
  const notes = [];
  for (const id of Object.keys(s.plan.camps || {})) {
    const c = of(id), fee = cost(s, id), x = { id, m: s.month, start: s.month + c.wait, n: c.n, fee }; if (!c.monthly) { spend('marketing', 'marketing', fee, c.name); notes.push(`${c.name}: paid ${E.fmt(fee)} kr. People see it from ${E.dated(x.start)}`); } else notes.push(`${c.name}: signed for ${c.n} months from ${E.dated(x.start)}`);
    if (c.luck) x.luck = c.luck.find(y => (x.u ??= rnd(s)) < y[0])[1]; delete x.u; s.camps = [...list(s), x].slice(-12);
  }
  delete s.plan.camps; return notes;
}
/** What happens with those that run, as a month begins. Returns news, or null. */
export function month(s, rnd) {
  let news = null;
  for (const x of list(s)) {
    const c = of(x.id), i = s.month - x.start; if (i < 0 || i >= x.n) continue;
    if (c.luck && i === 0) news = x.luck < 0.5 ? { title: 'The joint shoe got little attention', text: 'Few queued for it, and the trade press called it an ordinary shoe with two names on it. The money is spent, but no harm is done.' } : x.luck > 1.2 ? { title: 'The joint shoe sold out in an hour', text: 'People who had never heard of you stood in line, and the pictures are everywhere. Interest in the whole collection has gone up.' } : { title: 'The joint shoe is out', text: 'It was well received, and more people are talking about the brand.' };
    if (c.luck && i === 0) s.fresh = Math.min(1.15, s.fresh + c.fresh * x.luck);
    if (c.events) { const u = rnd(s), [bad, good] = c.events; if (u < bad) { x.n = i + 1; x.now = s.month; x.brand = -c.hurt; x.aware = 5; news = { title: 'The one you sponsor is in the papers, for the wrong reason', text: `The agreement ends at once, and you don\u2019t pay any more. But your name was on the shirt, and that costs reputation.`, bad: 1 }; } else if (u < bad + good) { x.now = s.month; x.brand = 2.5; x.aware = 18; news = { title: 'The one you sponsor won', text: 'The pictures were everywhere, with your shoes in them.' }; } }
  }
  return news;
}

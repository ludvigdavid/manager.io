// A company that has already run for a while, for those who don't want to begin in the first January. It is played month by month with the same rules as
// for everyone, by managers with free rein, so every report, customer and competitor has a real history. Nothing is added or made up.
import * as Rs from './research.js';
import * as E from './engine.js';
import * as Ord from './orders.js';
import * as Mk from './markets.js';
import * as Adv from './advice.js';
export const STAGES = [
  { id: 0, name: 'Now', note: 'The company opens in January 2027. Every decision is yours from the start.' },
  { id: 12, name: '1 year in', note: 'Others have run it for a year. It has customers, a year of reports and perhaps its first managers.' },
  { id: 24, name: '2 years in', note: 'Two years of reports, and usually a larger company with more people.' },
  { id: 36, name: '3 years in', note: 'The largest start, with three years of reports.' },
];
const HIRE = [['production', 200000], ['marketing', 350000], ['sales', 550000], ['cfo', 800000]], LIMIT = { production: 2500000, marketing: 250000, sales: 300000, cfo: 1000000 };
/** What somebody sensible would do this month. */
function plan(s, few) {
  const p = s.plan, h = s.history, l = h.slice(-3), rev = l.length ? l.reduce((a, x) => a + x.pl.revenue, 0) / l.length : 0, cash = Adv.afford(s), last = h[h.length - 1], gain = l.length ? l.reduce((a, x) => a + x.pl.pretax, 0) / l.length : 0;
  if (h.length > 2 && gain < 0) p.price = Math.min(E.topPrice(s), Math.round(h[0].price * (p.quality === 'basic' ? 1.08 : 1.2) / 10) * 10, Math.round(p.price * 1.08 / 10) * 10); // nobody goes on at a price that loses money, but those who buy cheap shoes go elsewhere at once
  if (!h.length) { p.make = s.place === 'home' ? 60 : 300; if (s.place === 'home') p.ads = { ...p.ads, social: 5000 }; }
  else if (!E.has(s, 'production')) p.make = Math.max(20, Math.round((E.expected(s, s.month) * 1.25 - s.units) / 10) * 10);
  if (s.lines && !E.has(s, 'production') && gain < 0 && h.length > 2) p.workers = Math.max(1, Math.min(s.workers, Math.ceil(E.expected(s, s.month) / (E.capacity(s) / s.workers)))); // fewer hands when there is less to do
  if (!E.has(s, 'sales') && s.fresh < 0.85 && !s.model && cash > E.modelCost(s) * 1.2) p.model = true; // people are tired of the old one
  if (s.place !== 'home' && !E.has(s, 'marketing') && h.length > 2 && s.month % 3 === 0 && cash > 250000 && last.missed < last.want * 0.05) p.ads = { ...p.ads, social: Math.min(60000, (p.ads.social || 0) + 10000) }; // more has to know about it before the line is full
  if (s.place === 'home') { if (last && Mk.all(last).want > 75 && cash > 90000) p.place = 'store'; else if (last && s.month % 2 && cash > 60000) p.ads = { ...p.ads, social: Math.min(25000, (p.ads.social || 0) + 4000) }; }
  else for (const [id, need] of few && cash < 1500000 ? [] : HIRE) if (!E.has(s, id) && !p.managers[id] && rev > need && gain > E.role(s, id).wage * 0.7 && cash > E.role(s, id).wage * 3) { p.managers[id] = true; break; }
  s.people.rein = Object.fromEntries(Object.entries(LIMIT).filter(([id]) => E.has(s, id)));
  E.cleanPlan(s); Ord.rein(s); Ord.settle(s); if (p.follow) p.make = E.followed(s); E.cleanPlan(s);
}
const run = (options, months, seed, few) => { let s = E.newGame({ ...options, seed }); for (let i = 0; i < months && !s.over; i++) { plan(s, few); s = E.step(s); } return s; };
/** The company as the player takes it over. One that went bankrupt every time (at a price far too low, for example) comes back with over set.
    It is the first of a few tries that did reasonably. Not the best one: it is an ordinary company, with things to put right. */
export function further(options, months, seed = E.newGame(options).seed) {
  if (!months) return E.newGame(options);
  let best = null; const own = x => E.equity(x) + (x.over ? -1e9 : 0) + Math.min(0, x.b.cash) * 10;
  for (let k = 0; k < 12; k++) { const s = run(options, months, (seed + k * 7919) | 0, k > 5); if (!best || own(s) > own(best)) best = s; if (!s.over && s.history.slice(-6).reduce((a, h) => a + h.pl.pretax, 0) > 0 && s.b.cash > 50000) { best = s; break; } }
  const s = best; Rs.start(s); s.people.rein = {}; delete s.people.part; s.auto = null; s.further = months; E.cleanPlan(s); return s; // from here on, you decide
}

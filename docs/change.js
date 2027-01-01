// A large change is one decision: another shoe, with the price, the pairs and the staff that go with it. The managers work it out before they recommend it, and follow it up afterwards.
// The figures come from playing the company a year ahead twice, as it is and with the change, without luck. They are told as a range, and in the real world the managers misjudge. Pure functions, except apply() and note().
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Pay from './pay.js';
import * as P from './people.js';
import * as Coach from './coach.js';
import * as Sh from './stores.js';
import { range } from './demand.js';
import { copy } from './copy.js';

const r = Math.round, X = C.change, ten = v => r(v / 10) * 10, sum = (l, f) => l.reduce((a, x) => a + f(x), 0);
/** Who works it out: the sales manager when there is one, since it is about what people buy. */
export const by = s => ['sales', 'ceo', 'marketing', 'production', 'cfo'].find(id => E.has(s, id)) || null;
/** The staff the orders take, within the places there are. */
export const crew = (t, orders) => Math.max(1, Math.min((t.lines + Math.min(0, t.plan.lines)) * C.line.seats, Math.ceil(Math.min(orders, t.lines * C.line.capacity) / E.output(t))));
/** The company without what takes time to copy and doesn't matter for what comes. */
export const slim = s => copy({ ...s, history: s.history.slice(-14).map(({ market, ...h }) => h), reviews: [], mail: [], demand: [], budgets: {}, rivals: { ...s.rivals, list: s.rivals.list.map(v => ({ ...v, hist: v.hist.slice(-2), moves: [] })) }, markets: (s.markets || []).map(m => (m.rivals ? { ...m, rivals: { ...m.rivals, list: m.rivals.list.map(v => ({ ...v, hist: v.hist.slice(-2), moves: [] })) } } : m)), stores: s.stores ? { ...s.stores, mail: [] } : s.stores });
/** The company a year ahead with a shoe and a price: the pairs follow the orders and the staff follow the pairs. */
function play(s, quality, price, months = X.months) {
  const t0 = slim(s), out = []; let t = t0, low = Infinity;
  Object.assign(t.plan, { quality, price, promo: 'none', model: false, buy: null, enter: null, exit: null, payout: 0 }); delete t.plan.study; t.offer = t.news = null; t.accepted = false;
  for (let i = 0; i < months && !t.over; i++) {
    t.plan.follow = false; const d = E.demand(t), want = d.online + d.wholesale + Sh.promised(t, t.month);
    if (!E.buys(t)) { const n = out.length ? sum(out.slice(-3), x => x.want) / Math.min(3, out.length) : want; t.plan.workers = crew(t, Math.max(want, n) * 1.05); }
    E.cleanPlan(t); t.plan.make = E.whole(t, Math.max(0, Math.min(E.capacity(t), r(want * (1 + E.extra(t) / 100)) - t.units))); E.cleanPlan(t);
    t = E.step(t, { noise: false }); const h = t.history.at(-1); low = Math.min(low, h.b.cash); out.push({ want: h.want, sold: h.sold, pre: h.pl.pretax, rev: h.pl.revenue, workers: t.workers });
  }
  return { l: out, low, over: t.over, end: t };
}
const kept = new Map(), once = (s, key, f) => { const k = JSON.stringify([s.id || s.seed, s.month, s.lines, s.workers, s.retailers, s.brand, s.b.cash, s.units, s.plan.quality, s.plan.price, s.plan.ads, s.plan.supplier, s.plan.reps, s.strategy, s.managers, key]); if (kept.size > 60) kept.clear(); if (!kept.has(k)) kept.set(k, f()); return kept.get(k); };

/** The whole plan for another shoe. price: the player's own, or none for the one that earns most. Null when nobody is there to work it out. */
export function plan(s, quality, price = null) {
  const who = by(s); if (!who || s.history.length < 3 || s.over || !C.qualities.some(q => q.id === quality)) return null;
  return once(s, ['plan', quality, price], () => {
    const was = s.held && s.history.at(-1).quality ? s.history.at(-1) : { quality: s.plan.quality, price: s.plan.price }, base = once(s, ['base', was.quality, was.price], () => play(s, was.quality, was.price)), q = C.qualities.find(x => x.id === quality), step = C.price.step;
    const prices = price ? [price] : [...new Set([...X.prices.map(k => r(q.ref * Pay.prices(s) * (s.dear || 1) * k / step) * step)])].map(p => Math.max(C.price.min, Math.min(E.topPrice(s), p)));
    const all = prices.map(p => ({ p, ...play(s, quality, p) })), worth = x => sum(x.l, y => y.pre) + sum(x.l.slice(-6), y => y.pre) * 2 - (x.over ? 1e9 : 0), best = all.sort((a, b) => worth(b) - worth(a))[0];
    const k = Coach.guess(s, who), mean = (l, f) => sum(l, f) / Math.max(1, l.length), first = mean(best.l.slice(0, 3), x => x.want) * k, later = mean(best.l.slice(6, 12), x => x.want) * k, now = mean(base.l.slice(0, 3), x => x.want);
    let run = 0, back = null, worst = 0; best.l.forEach((x, i) => { run += x.pre * (x.pre > 0 ? k : 1) - (base.l[i]?.pre ?? 0); worst = Math.min(worst, run); if (back === null && run >= 0 && i > 0) back = i + 1; else if (run < 0) back = null; });
    const gain = mean(best.l.slice(-6), x => x.pre) * k - mean(base.l.slice(-6), x => x.pre), rev = mean(base.l, x => x.rev), v = { ...s, plan: { ...s.plan, quality, price: best.p } }, staff = E.buys(s) ? null : crew(v, mean(best.l.slice(0, 4), x => x.want) * k * 1.05), need = E.buys(s) ? null : Math.max(1, Math.ceil(Math.max(...best.l.map(x => x.want)) * k / C.line.capacity));
    const unit = E.materialCost(v), deals = Sh.deals(s).map(d => ({ id: d.id, name: Sh.info(d.id).name, price: d.price, units: d.units, left: d.price - unit }));
    const yes = !best.over && gain > rev * (q.ref < C.qualities.find(z => z.id === was.quality).ref ? X.cheaper : X.gain) && back !== null && back <= X.back && best.low > -E.overdraft(s) * 0.8;
    return { who, worth: worth(best), quality, from: was.quality, price: best.p, was: was.price, orders: { now, first: range(first, X.half), later: range(later, X.half) }, want: first, staff, workers: s.workers, lines: s.lines, need, unit, units: s.units, deals, cost: Math.max(0, -worst), back, gain, yes, over: best.over, low: best.low };
  });
}
/** Would another price for the shoe there is do as much? Then the shoe can stay. */
const better = (s, x) => { const stay = plan(s, s.plan.quality); return !stay || x.worth > stay.worth + Math.abs(stay.worth) * X.edge; };
/** The change the managers would recommend today, or null: only one that pays with everything counted. */
export function advice(s) {
  if (!by(s) || s.history.length < X.wait || s.shift && s.month - s.shift.m < X.rest || s.model || s.plan.model) return null;
  // Once a month: it is about the shoe, so a new price or ad budget in between doesn't start it over
  const h = s.history.at(-1), key = JSON.stringify(['advice', s.id || s.seed, s.month, s.plan.quality, s.lines, s.managers, h.b.cash, h.pl.net]);
  if (!kept.has(key)) kept.set(key, C.qualities.filter(q => q.id !== s.plan.quality).map(q => plan(s, q.id)).filter(x => x?.yes).sort((a, b) => b.gain - a.gain).filter(x => better(s, x))[0] || null);
  return kept.get(key);
}
/** What the plan sets, one by one: the shoe, the price, the staff and the pairs. who: the manager whose area it is. */
export function steps(s, x) {
  const l = [{ who: 'sales', key: 'quality', to: x.quality }, { who: 'sales', key: 'price', to: x.price }]; if (x.staff !== null) l.push({ who: 'production', key: 'workers', to: x.staff });
  if (E.has(s, 'production')) l.push({ who: 'production', key: 'follow', to: true }); else l.push({ who: 'production', key: 'make', to: pairs(s, x) }); return l;
}
/** The pairs for the first month: the new orders less what is in stock. */
const pairs = (s, x) => { const t = copy(s); Object.assign(t.plan, { quality: x.quality, price: x.price }); return E.whole(t, Math.max(0, Math.min(E.capacity(t), ten(x.want * (1 + E.extra(s) / 100)) - s.units))); };
const free = (s, who) => { const f = s.people?.rein || {}; return E.has(s, 'ceo') && f.ceo !== undefined || E.has(s, who) && f[who] !== undefined; };
/** Carries it out. only: just the areas where somebody has free rein. Gives back what was done. */
export function apply(s, x, only = false) {
  const done = []; for (const y of steps(s, x)) { if (only && (y.key === 'quality' || !free(s, y.who))) continue; const from = y.key === 'follow' ? !!s.plan.follow : s.plan[y.key]; if (from === y.to) continue; s.plan[y.key] = y.to; done.push({ ...y, from }); }
  E.cleanPlan(s); if (s.plan.follow) s.plan.make = E.followed(s); return done;
}
/** Kept when a month closes with another shoe than the one before, with what the managers counted on, so that they can compare. Called before the month is played. */
export function note(s) {
  const h = s.history.at(-1); if (!h?.quality || h.quality === s.plan.quality || !by(s)) return; const x = plan(s, s.plan.quality, s.plan.price); if (!x) return;
  s.shift = { m: s.month, from: h.quality, to: s.plan.quality, price: s.plan.price, first: x.orders.first, later: x.orders.later, before: r(sum(s.history.slice(-3), y => y.pl.pretax) / Math.min(3, s.history.length)) };
}
/** A change made before the managers kept a plan for it (until 0.67): read from the months that have closed. */
function missed(s) { const i = s.history.findLastIndex((h, j, l) => j && h.quality && l[j - 1].quality && h.quality !== l[j - 1].quality); if (i < 3) return null; const l = s.history.slice(Math.max(0, i - 3), i); return { m: s.history[i].m, from: l.at(-1).quality, to: s.history[i].quality, before: r(sum(l, h => h.pl.pretax) / l.length) }; }
/** How it went, some months later: against the plan, and what to do now. Null when there is nothing to say this month. */
export function follow(s) {
  const f = s.shift || missed(s); if (!f || !by(s) || f.to !== s.plan.quality) return null; const n = s.month - f.m; if (f.first ? !X.looks.includes(n) : n < 1 || n > 9) return null;
  const l = s.history.filter(h => h.m >= f.m).slice(-3), want = sum(l, h => h.want) / l.length, [lo, hi] = !f.first ? [0, Infinity] : n <= 3 ? f.first : f.later, pre = r(sum(l, h => h.pl.pretax) / l.length), state = want < lo * 0.95 ? 'under' : want > hi * 1.05 ? 'over' : 'as';
  const next = plan(s, s.plan.quality), old = state === 'under' || pre < f.before ? plan(s, f.from) : null, undo = n >= 6 && old?.yes ? old : null, better = next && Math.abs(next.price / s.plan.price - 1) > 0.04 && next.gain > 0 ? next : null;
  return { who: by(s), m: f.m, plain: !f.first, n, want: r(want), lo, hi, pre, before: f.before, state, price: better, undo, shoe: s.plan.quality, from: f.from };
}

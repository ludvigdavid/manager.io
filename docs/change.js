// A large change is one decision: another shoe, with the price, the pairs and the staff that go with it. The managers work it out before they recommend it, and follow it up afterwards.
// The figures come from playing the company a year ahead twice, as it is and with the change, without luck. They are told as a range, and in the real world the managers misjudge. Pure functions, except apply() and note().
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Pay from './pay.js';
import * as P from './people.js';
import * as Coach from './coach.js';
import * as Sh from './stores.js';
import * as Mk from './markets.js';
import * as Ld from './lands.js';
import * as St from './staff.js';
import * as Cri from './crisis.js';
import { range } from './demand.js';
import { copy } from './copy.js';

const r = Math.round, X = C.change, ten = v => r(v / 10) * 10, sum = (l, f) => l.reduce((a, x) => a + f(x), 0);
/** Who works it out: the sales manager when there is one, since it is about what people buy. */
export const by = s => ['sales', 'ceo', 'marketing', 'production', 'cfo'].find(id => E.has(s, id)) || null;
/** The staff the orders take, within the places there are. */
export const crew = (t, orders) => Math.max(1, Math.min((t.lines + Math.min(0, t.plan.lines)) * C.line.seats, Math.ceil(Math.min(orders, t.lines * C.line.capacity) / E.output(t))));
/** The company without what takes time to copy and doesn't matter for what comes. */
export const slim = s => copy({ ...s, history: s.history.slice(-14).map(({ market, ...h }) => h), reviews: [], mail: [], demand: [], budgets: {}, rivals: { ...s.rivals, list: s.rivals.list.map(v => ({ ...v, hist: v.hist.slice(-2), moves: [] })) }, markets: (s.markets || []).map(m => (m.rivals ? { ...m, rivals: { ...m.rivals, list: m.rivals.list.map(v => ({ ...v, hist: v.hist.slice(-2), moves: [] })) } } : m)), stores: s.stores ? { ...s.stores, mail: [] } : s.stores });
/** Another shoe costs something else abroad too. The price there follows the one at home, from what it was in the last month, and never goes under what the policy allows. */
function abroad(s, quality, price) {
  const h = s.history.at(-1), k = h?.quality && h.quality !== quality ? price / h.price : 0; if (!k) return [];
  return Mk.open(s).filter(mk => mk.id !== s.plan.exit).map(mk => { const [lo, hi, step] = Mk.priceRange(s, mk.id), was = h.abroad?.find(x => x.id === mk.id)?.price ?? mk.price, low = Ld.floor({ ...s, plan: { ...s.plan, price } }, mk.id); return [mk.id, was, Math.max(lo, low, Math.min(hi, r(was * k / step) * step))]; }).filter(x => x[1] !== x[2]);
}
/** The company a year ahead with a shoe and a price: the pairs follow the orders and the staff follow the pairs. path: the orders it met when it was played before, so that nobody who is needed again gets notice. */
export function play(s, quality, price, months = X.months, path = null, part = 1) {
  const t0 = slim(s), out = []; let t = t0, low = Infinity, staff = null; if (part !== 1) t.scale = (t.scale || 1) * part;
  Object.assign(t.plan, { quality, price, promo: 'none', model: false, buy: null, enter: null, exit: null, payout: 0 }); delete t.plan.study; t.offer = t.news = null; t.accepted = false; for (const [id, , to] of abroad(s, quality, price)) Mk.get(t, id).price = to;
  for (let i = 0; i < months && !t.over; i++) {
    t.plan.follow = false; const d = E.demand(t), home = d.online + d.wholesale + Sh.promised(t, t.month), want = home + Mk.expected(t, t.month) * (out.length ? 1 : far(s, quality));
    if (!E.buys(t)) { const n = out.length ? sum(out.slice(-3), x => x.all) / Math.min(3, out.length) : want, w = path && St.wait(t, 'workers'), then = path && path.slice(i + w, i + w + 4); t.plan.workers = crew(t, then?.length ? Math.max(sum(then, v => v) / then.length, want > t.workers * E.output(t) ? want : 0) * 1.05 : Math.max(want, n) * 1.05); staff ??= t.plan.workers; }
    E.cleanPlan(t); t.plan.make = E.whole(t, Math.max(0, Math.min(E.capacity(t), r(want * (1 + E.extra(t) / 100)) - t.units))); E.cleanPlan(t);
    t = E.step(t, { noise: false }); const h = t.history.at(-1); low = Math.min(low, h.b.cash); out.push({ want: h.want, all: Mk.all(h).want, sold: h.sold, pre: h.pl.pretax, rev: h.pl.revenue, goods: h.pl.material + h.pl.goodsAbroad, idle: h.pl.idle, workers: t.workers });
  }
  return { l: out, low, over: t.over, end: t, staff };
}
// Customers abroad see the new shoe at once as well. How many more or fewer want it, as at home
const far = (s, quality) => { const h = s.history.at(-1); if (!h?.quality || h.quality === quality) return 1; const a = E.demand({ ...s, plan: { ...s.plan, quality: h.quality, price: h.price } }), b = E.demand({ ...s, plan: { ...s.plan, quality } }); return Math.min(1.5, Math.max(0.3, (b.online + b.wholesale) / Math.max(1, a.online + a.wholesale))); };
/** Played once more with the orders known, so that nobody who is needed again after the notice has to go. The better of the two. */
const wiser = (s, quality, price, x) => { if (E.buys(s)) return x; const y = play(s, quality, price, X.months, x.l.map(z => z.all)), w = z => sum(z.l, v => v.pre); return w(y) > w(x) ? y : x; };
const kept = new Map(), once = (s, key, f) => { const k = JSON.stringify([s.id || s.seed, s.month, s.lines, s.workers, s.retailers, s.brand, s.b.cash, s.units, s.plan.quality, s.plan.price, s.plan.ads, s.plan.supplier, s.plan.reps, s.strategy, s.managers, key]); if (kept.size > 60) kept.clear(); if (!kept.has(k)) kept.set(k, f()); return kept.get(k); };

/** The whole plan for another shoe. price: the player's own, or none for the one that earns most. Null when nobody is there to work it out. */
export function plan(s, quality, price = null) {
  const who = by(s); if (!who || s.history.length < 3 || s.over || !C.qualities.some(q => q.id === quality)) return null;
  return once(s, ['plan', quality, price], () => {
    const was = s.held && s.history.at(-1).quality ? s.history.at(-1) : { quality: s.plan.quality, price: s.plan.price }, base = once(s, ['base', was.quality, was.price], () => wiser(s, was.quality, was.price, play(s, was.quality, was.price))), q = C.qualities.find(x => x.id === quality), step = C.price.step;
    const prices = price ? [price] : [...new Set([...X.prices.map(k => r(q.ref * Pay.prices(s) * (s.dear || 1) * k / step) * step)])].map(p => Math.max(C.price.min, Math.min(E.topPrice(s), p)));
    const all = prices.map(p => ({ p, ...play(s, quality, p) })), worth = x => sum(x.l, y => y.pre) + sum(x.l.slice(-6), y => y.pre) * 2 - (x.over ? 1e9 : 0), best = (x => ({ ...x, ...wiser(s, quality, x.p, x) }))(all.sort((a, b) => worth(b) - worth(a))[0]);
    // The same with fewer customers than they count on. A change that can't stand that is not worth the risk
    const bad = play(s, quality, best.p, X.months, best.l.map(x => x.all), 1 - X.half), total = x => sum(x.l, y => y.pre) + (x.over ? -1e9 : 0), poor = { v: r(total(bad)), low: r(Math.min(...bad.l.map(x => x.pre))), over: bad.over || bad.low < -E.overdraft(s) * 0.8 };
    const k = Coach.guess(s, who), mean = (l, f) => sum(l, f) / Math.max(1, l.length), first = mean(best.l.slice(0, 3), x => x.want) * k, later = mean(best.l.slice(6, 12), x => x.want) * k, now = mean(base.l.slice(0, 3), x => x.want);
    let run = 0, back = null, worst = 0; best.l.forEach((x, i) => { run += x.pre * (x.pre > 0 ? k : 1) - (base.l[i]?.pre ?? 0); worst = Math.min(worst, run); if (back === null && run >= 0 && i > 0) back = i + 1; else if (run < 0) back = null; });
    const gain = mean(best.l.slice(-6), x => x.pre) * k - mean(base.l.slice(-6), x => x.pre), rev = mean(base.l, x => x.rev), v = { ...s, plan: { ...s.plan, quality, price: best.p } }, staff = E.buys(s) ? null : Math.max(1, Math.min((s.lines + Math.min(0, s.plan.lines)) * C.line.seats, r(best.staff * (1 + (k - 1) / 2)))), need = E.buys(s) ? null : Math.max(1, Math.ceil(Math.max(...best.l.map(x => x.all)) * k / C.line.capacity));
    // What the months will look like, and which one is the worst
    const path = best.l.map(x => r(x.pre * (x.pre > 0 ? k : 1))), stay = base.l.map(x => r(x.pre)), deep = path.indexOf(Math.min(...path.slice(0, 9))), turns = path.findIndex((v, i) => v > (stay[i] ?? 0) && (path[i + 1] ?? v) >= (stay[i + 1] ?? 0) && (path[i + 2] ?? v) >= (stay[i + 2] ?? 0)), start = best.l[0].all * k / Math.max(1, E.expected({ ...s, plan: { ...s.plan, turn: null } }));
    const lands = abroad(s, quality, best.p);
    const unit = E.materialCost(v), deals = Sh.deals(s).map(d => ({ id: d.id, name: Sh.info(d.id).name, price: d.price, units: d.units, left: d.price - unit }));
    const yes = !best.over && gain > rev * (q.ref < C.qualities.find(z => z.id === was.quality).ref ? X.cheaper : X.gain) && back !== null && back <= X.back && best.low > -E.overdraft(s) * 0.8 && !poor.over && poor.v > total(base);
    // Where the money goes during the first half year, against staying as it is
    const half = f => r(sum(best.l.slice(0, 6), f) - sum(base.l.slice(0, 6), f)), why = { rev: half(x => x.rev), goods: half(x => x.goods), idle: half(x => x.idle), all: half(x => x.pre) }; why.rest = why.all - why.rev - why.goods - why.idle;
    return { who, worth: worth(best), quality, from: was.quality, price: best.p, was: was.price, orders: { now, first: range(first, X.half), later: range(later, X.half) }, want: first, staff, workers: s.workers, lines: s.lines, need, unit, units: s.units, deals, cost: Math.max(0, -worst), path, stay, poor, why, total: r(sum(path, v => v) - sum(stay, v => v)), deep: { i: deep, v: path[deep] }, turns: turns < 0 ? null : turns, start, lands, back, gain, yes, over: best.over, low: best.low };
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
  const l = [{ who: 'sales', key: 'quality', to: x.quality }, { who: 'sales', key: 'price', to: x.price }]; if (s.plan.promo !== 'none') l.push({ who: 'sales', key: 'promo', to: 'none' }); if (s.plan.model) l.push({ who: 'sales', key: 'model', to: false }); if (x.staff !== null) l.push({ who: 'production', key: 'workers', to: x.staff });
  for (const [id, , to] of x.lands || []) l.push({ who: 'sales', key: 'price_' + id, to });
  if (E.has(s, 'production')) l.push({ who: 'production', key: 'follow', to: true }); else l.push({ who: 'production', key: 'make', to: pairs(s, x) }); return l;
}
/** The pairs for the first month: the new orders less what is in stock. */
const pairs = (s, x) => { const t = copy(s); Object.assign(t.plan, { quality: x.quality, price: x.price }); return E.whole(t, Math.max(0, Math.min(E.capacity(t), ten(x.want * (1 + E.extra(s) / 100)) - s.units))); };
const free = (s, who) => { const f = s.people?.rein || {}; return E.has(s, 'ceo') && f.ceo !== undefined || E.has(s, who) && f[who] !== undefined; };
/** Carries it out. only: just the areas where somebody has free rein. Gives back what was done. */
export function apply(s, x, only = false) {
  const done = []; for (const y of steps(s, x)) { if (only && (y.key === 'quality' || !free(s, y.who))) continue; const mk = y.key.startsWith('price_') && Mk.get(s, y.key.slice(6)), from = mk ? mk.price : y.key === 'follow' ? !!s.plan.follow : s.plan[y.key]; if (from === y.to) continue; if (mk) mk.price = y.to; else s.plan[y.key] = y.to; done.push({ ...y, from }); }
  if (x.start) s.plan.turn = { q: x.quality, k: x.start, path: x.path, stay: x.stay, poor: x.poor.low, back: x.back, who: x.who, m: s.month };
  E.cleanPlan(s); if (s.plan.follow) s.plan.make = E.followed(s); return done;
}
/** Kept when a month closes with another shoe than the one before, with what the managers counted on, so that they can compare. Called before the month is played. */
export function note(s) {
  const h = s.history.at(-1); if (!h?.quality || h.quality === s.plan.quality || !by(s)) return; const x = plan(s, s.plan.quality, s.plan.price); if (!x) return;
  const t = s.plan.turn?.q === s.plan.quality ? s.plan.turn : x; s.shift = { path: t.path, stay: t.stay, poor: t.poor?.low ?? t.poor, back: t.back, who: t.who, m: s.month, from: h.quality, to: s.plan.quality, price: s.plan.price, first: x.orders.first, later: x.orders.later, before: r(sum(s.history.slice(-3), y => y.pl.pretax) / Math.min(3, s.history.length)) };
}
/** A change made before the managers kept a plan for it (until 0.67): read from the months that have closed. */
function missed(s) { const i = s.history.findLastIndex((h, j, l) => j && h.quality && l[j - 1].quality && h.quality !== l[j - 1].quality); if (i < 3) return null; const l = s.history.slice(Math.max(0, i - 3), i); return { m: s.history[i].m, from: l.at(-1).quality, to: s.history[i].quality, before: r(sum(l, h => h.pl.pretax) / l.length) }; }
/** While a change is young nobody pulls in another direction: the price stays until there is something to judge it by, the staff follow the plan, and there is no other new shoe or new model on top of it. */
export const age = s => (s.shift && s.shift.to === s.plan.quality && s.history.at(-1)?.quality === s.plan.quality ? s.month - s.shift.m : null);
export const holds = (s, key) => { if (Cri.holds(s, key)) return true; const n = age(s); return n !== null && (key === 'price' || key === 'promo' ? n < 4 : key === 'model' || key === 'quality' || key.startsWith('hire_') ? n < X.calm : false); };
const last = {}; // worked out once a month
/** The staff the plan takes from here on, or null when there is no young change or they are about right. */
export function hands(s) {
  const n = age(s); if (n === null || n >= X.calm || E.buys(s)) return null; const key = [s.id || s.seed, s.month, s.lines, s.plan.price, s.history.at(-1).pl.net].join(), to = last.key === key ? last.to : ((last.key = key), last.to = (() => { const a = play(s, s.plan.quality, s.plan.price); return wiser(s, s.plan.quality, s.plan.price, a).staff; })()), most = (s.lines + Math.min(0, s.plan.lines)) * C.line.seats;
  return { to: Math.abs(to - s.plan.workers) > Math.max(1, s.plan.workers * 0.1) ? Math.min(most, to) : s.plan.workers };
}
/** What is left to do of a change that was made some months ago, or null. */
export function rest(s) {
  const n = age(s); if (n === null || n >= X.calm || !by(s)) return null; const h = hands(s), x = { quality: s.plan.quality, price: s.plan.price, staff: h ? h.to : null, lands: [], want: E.expected(s) };
  const list = steps(s, x).filter(y => (y.key === 'follow' ? !s.plan.follow : y.key !== 'make' && s.plan[y.key] !== y.to)); return list.length ? { who: by(s), x, list } : null;
}
/** How it went, some months later: against the plan, and what to do now. Null when there is nothing to say this month. */
export function follow(s) {
  const f = s.shift || missed(s); if (!f || !by(s) || f.to !== s.plan.quality) return null; const n = s.month - f.m; const off = f.path && n < 6 && s.history.at(-1).pl.pretax < Math.min(f.path[n - 1] ?? 0, f.poor ?? 0) - s.history.at(-1).pl.revenue * 0.03; if (f.first ? !X.looks.includes(n) && !(n > 0 && off) : n < 1 || n > 9) return null;
  const l = s.history.filter(h => h.m >= f.m).slice(-3), want = sum(l, h => h.want) / l.length, [lo, hi] = !f.first ? [0, Infinity] : n <= 3 ? f.first : f.later, pre = r(sum(l, h => h.pl.pretax) / l.length), state = want < lo * 0.95 ? 'under' : want > hi * 1.05 ? 'over' : 'as';
  const next = plan(s, s.plan.quality), old = state === 'under' || pre < f.before ? plan(s, f.from) : null, undo = n >= 6 && old?.yes ? old : null, better = next && !holds(s, 'price') && Math.abs(next.price / s.plan.price - 1) > 0.04 && next.gain > 0 ? next : null;
  return { who: by(s), m: f.m, plain: !f.first, n, want: r(want), lo, hi, pre, before: f.before, state, price: better, undo, shoe: s.plan.quality, from: f.from };
}

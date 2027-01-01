// When the owner loses patience: each employed manager carries out what they suggested in the meeting, within their own area, and reports back at the next one.
// They act on closed months like everyone else, so they can be wrong. Works on the state it is given; no page code.
import * as Cam from './campaigns.js';
import * as P from './people.js';
import * as S from './strategy.js';
import * as Pay from './pay.js';
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Mk from './markets.js';
import * as Pn from './planning.js';
import * as Ads from './ads.js';
import * as Adv from './advice.js';
import * as Cap from './capital.js';
import * as I from './insights.js';
import * as M from './rivals.js';
import * as W from './watch.js';
import * as Ceo from './ceo.js';
import * as Price from './pricing.js';
import * as Ch from './change.js';
import * as After from './after.js';
import * as Meet from './meeting.js';
import * as St from './staff.js';
import * as Life from './model.js';
import * as Run from './running.js';
import * as Ld from './lands.js';
import * as Cr from './credit.js';
import { copy } from './copy.js';

const r = Math.round, kr = n => E.fmt(n) + '\u00a0kr', of = (k, id) => C[k].find(x => x.id === id);
const next = (k, id, by = 1) => C[k][C[k].findIndex(x => x.id === id) + by];
const plan = (k, name, show, more = {}) => ({ name, get: s => s.plan[k], put: (s, v) => { s.plan[k] = v; }, show, edit: k, ...more });
const way = (k, name) => ({ name, get: s => s.strategy[k], put: (s, v) => { s.strategy[k] = v; }, show: v => of(k, v).short, edit: k });
const temps = (k, name) => ({ name, get: s => St.temps(s, k), put: (s, v) => { (s.plan.temps ??= {})[k] = v; }, show: String, edit: k, later: true });
/** Every decision a manager may take over, how to read it, set it and write it. later: it starts the month after. */
export const KEYS = {
  workers: plan('workers', 'Production staff', String, { later: true, put: (s, v) => St.resize(s, 'workers', v) }), reps: plan('reps', 'Sales team', String, { later: true, put: (s, v) => St.resize(s, 'reps', v) }),
  temps_workers: temps('workers', 'Production staff on contract'), temps_reps: temps('reps', 'Sales team on contract'), temps_service: temps('service', 'Customer service on contract'),
  lines: { name: 'Production lines', get: s => s.lines + s.plan.lines, put: (s, v) => { s.plan.lines = v - s.lines; }, show: String, edit: 'lines', later: true },
  follow: { name: 'Number of pairs', get: s => !!s.plan.follow, put: (s, v) => { s.plan.follow = v; if (v) s.plan.make = E.followed(s); }, show: v => v ? 'Set by the manager' : 'Set by you', edit: 'make' },
  buffer: { name: 'Safety stock', get: s => s.strategy.buffer, put: (s, v) => { s.strategy.buffer = v; }, show: v => v + '%', edit: 'buffer' },
  fill: plan('fill', 'Pairs you can\u2019t make', v => v ? `From a ${of('suppliers', v).name.toLowerCase()}` : 'Not bought'),
  watch: plan('watch', 'Following competitors', v => v ? `${kr(v)} a month` : 'No', { edit: 'rivalwatch' }),
  price: plan('price', 'Price', kr), promo: plan('promo', 'Promotion', v => ({ none: 'None', members: '\u221210%', sale: '\u221225%' })[v]), model: plan('model', 'New model', v => v ? 'Starting' : 'None', { later: true }),
  insure: { name: 'Credit insurance', get: s => !!s.strategy.insure, put: (s, v) => { s.strategy.insure = v; }, show: v => (v ? 'Insured' : 'None'), edit: 'insure' },
  terms: way('terms', 'Payment terms for shops'), service: way('service', 'Customer service'), delivery: way('delivery', 'Delivery time'),
  supplier: plan('supplier', 'Supplier', v => (of('suppliers', v) || C.suppliers[0]).name, { edit: 'source' }),
  drop: plan('drop', 'How orders are sent', v => (of('drops', v || 'none')).name),
  place: plan('place', 'Premises', v => of('places', v).name, { later: true }),
  dividend: { name: 'Dividend to you', get: s => s.strategy.dividend, put: (s, v) => { s.strategy.dividend = v; }, show: v => v ? v + '%' : 'None', edit: 'dividend' },
  loan: { name: 'Bank loan', get: s => s.b.loan + s.plan.loan, put: (s, v) => { s.plan.loan = v - s.b.loan; }, show: kr, edit: 'loan' },
  ads: { name: 'Ad spend', get: s => Ads.total(s.plan.ads), put: (s, v) => Ads.budget(s, v), show: kr, edit: 'channels' },
};
for (const x of C.campaigns) KEYS['camp_' + x.id] = { name: x.name, get: s => !!s.plan.camps?.[x.id], put: (s, v) => { if (v) (s.plan.camps ??= {})[x.id] = true; else if (s.plan.camps) { delete s.plan.camps[x.id]; if (!Object.keys(s.plan.camps).length) delete s.plan.camps; } }, show: v => (v ? 'Decided' : 'No'), edit: 'camps' };
KEYS.quality = plan('quality', 'The shoe', v => of('qualities', v).name);
KEYS.make = plan('make', 'Pairs', v => E.fmt(v));
KEYS.enter = plan('enter', 'New country', v => (v ? Mk.info(v).name : 'None'), { edit: 'no', go: 'markets', later: true });
KEYS.payout = plan('payout', 'Extra dividend to you', kr, { edit: 'dividend' });
KEYS.offer = { name: 'The offer', get: s => !!s.accepted, put: (s, v) => { if (!s.offer) return; const o = s.offer; if (v && !s.accepted) o.was = s.plan.make; s.accepted = v; if (!s.plan.follow) { if (v && o.min) s.plan.make = Math.max(s.plan.make, o.min); else if (!v && s.plan.make === o.set) s.plan.make = o.was; } o.set = s.plan.make; }, show: v => (v ? 'Yes' : 'No'), edit: '', go: 'advice' };
for (const x of C.managers) KEYS['hire_' + x.id] = { name: x.name, get: s => !!s.plan.managers[x.id], put: (s, v) => { s.plan.managers[x.id] = v; }, show: v => (v ? 'Employed' : 'Not employed'), edit: x.id, go: 'boss', later: true };
for (const x of C.markets) {
  const at = s => Mk.get(s, x.id);
  KEYS['ads_' + x.id] = { name: `Ads in ${x.in}`, get: s => at(s)?.ads, put: (s, v) => { if (at(s)) at(s).ads = v; }, show: v => v === undefined ? '\u2013' : kr(v), edit: x.id, go: 'country' };
  KEYS['price_' + x.id] = { name: `Price in ${x.in}`, get: s => at(s)?.price, put: (s, v) => { if (at(s)) at(s).price = v; }, show: v => v === undefined ? '\u2013' : Mk.money(x.id, v), edit: x.id, go: 'country' };
  KEYS['exit_' + x.id] = { name: x.name, get: s => s.plan.exit === x.id, put: (s, v) => { s.plan.exit = v ? x.id : null; }, show: v => v ? 'Leaving' : 'Open', edit: x.id, go: 'country', later: true };
  KEYS['agent_' + x.id] = { name: `Shops in ${x.in}`, get: s => !!at(s)?.agent, put: (s, v) => { if (at(s)) at(s).agent = v; }, show: v => (v ? 'Through an agent' : 'None'), edit: x.id, go: 'country' };
}
for (const x of C.managers) KEYS['heir_' + x.id] = { name: `Who follows the ${/^C/.test(x.name) ? x.name : x.name.toLowerCase()}`, get: s => P.heir(s, x.id)?.name ?? null, put: (s, v) => P.succeed(s, x.id, v && (P.candidates(s, x.id).find(y => y.name === v) || null)), show: v => v || 'Nobody yet', edit: x.id, go: 'boss', later: true };
const WHY = { value: 'Customers find the shoes cheap for a name like ours.', under: 'The price didn\u2019t even cover goods and delivery.', short: 'More people want the shoes than we can serve.', up: 'To find out how sensitive customers are to the price.', down: 'To find out how sensitive customers are to the price.', inelastic: 'We gain more on the price than we lose in orders.', margin: 'The last pairs cost more than they brought in.', volume: 'More pairs at a lower price add more than they cost.' };
const bills = s => I.fixedCosts(s).reduce((a, x) => a + (x[0] === 'Wear on equipment' ? 0 : x[1]), 0);

/** Lets every manager act, or one of them. Returns what was done; s.orders keeps it for the next meeting. only: the ones who have heard it, when it wasn’t everybody. */
export function mad(s, who = null) {
  const o = s.orders, now = o?.m === s.month && !o.undone;
  if (!s.history.length || (now && !o.only) || (now && who && o.only.includes(who)) || (o?.m === s.month && o.undone && !who)) return o || null;
  const all = C.managers.map(x => x.id).filter(id => id !== 'ceo' && E.has(s, id)), ids = who ? [who] : now ? all.filter(id => !o.only.includes(id)) : null;
  const x = ids ? lead(s, ids, {}) : lead(s, null), only = now ? [...o.only, ...ids] : ids; s.mad = (s.mad || 0) + 1;
  if (!now && o && o.m < s.month && o.told === s.month) s.reported = o;
  s.orders = now ? { ...o, by: [...x.by, ...o.by].filter((w, i, l) => l.findIndex(y => y.id === w.id) === i), done: [...o.done, ...x.done], held: [...o.held, ...x.held], notes: [...o.notes, ...x.notes], ...(x.ceo ? { ceo: x.ceo } : {}), n: s.mad } : { ...x, n: s.mad };
  if (only && only.length < all.length) s.orders.only = only; else delete s.orders.only;
  return s.orders;
}
/** What one manager would do if they were allowed to, for a meeting with them alone. Changes nothing. */
export const wants = (s, who) => act(copy(s), [who], {});
/** A new month begins: those with free rein do their job, and somebody answers the offer. */
export function rein(s) { const x = begin(s); answer(s); return x; }
/** Free rein: the managers who have it carry out their own suggestions as a new month begins, within the limit. Once a month. */
function begin(s) {
  const free = s.people?.rein || {}; Ld.act(s); if (s.auto?.m === s.month || !s.history.length || s.over) return null;
  // The CEO has the others under them, and one limit for everything
  if (E.has(s, 'ceo') && s.plan.managers.ceo && free.ceo !== undefined) {
    const all = Run.on(s); s.auto = lead(s, C.managers.map(x => x.id).filter(id => id !== 'ceo' && E.has(s, id) && s.plan.managers[id]), all ? { limit: Infinity, focus: Infinity, keep: s.people.run.keep } : { limit: free.ceo, focus: Ceo.FOCUS });
    if (Run.handles(s)) beyond(s, s.auto); return s.auto;
  }
  const ids = C.managers.map(x => x.id).filter(id => id !== 'ceo' && E.has(s, id) && s.plan.managers[id] && free[id] !== undefined);
  if (Run.calm(s)) { if (ids.length) { s.auto = act(s, ids); beyond(s, s.auto); return s.auto; } const x = act(copy(s), []); s.auto = { ...x, by: [CEO(s)], done: [], held: [], notes: [], ceo: { used: 0, limit: null, yes: 0, no: 0 } }; beyond(s, s.auto); return s.auto; }
  if (!ids.length) return null;
  return s.auto = act(s, ids);
}
// Who an offer belongs to, and who takes it when nobody has that job
const TAKES = { bulk: ['sales', 'production'], fair: ['sales', 'marketing'], surplus: ['production'], prepay: ['production', 'cfo'], machine: ['production', 'cfo'], factoring: ['cfo'] };
const worth = o => o.cost || o.fee || (o.price || 0) * (o.units || 0) + (o.extra || 0);
/** The one who answers the offer that is open now, or null when it is the owner's: nobody can take it, the owner wants to answer, or it is very large and they have no free rein. */
export function taker(s) {
  if (!s.offer || s.over || !s.history.length) return null; const here = id => E.has(s, id) && !!s.plan.managers[id], runs = Run.handles(s), month = mean12(s), o = s.offer, size = worth(o);
  if (runs && here('ceo') && size > month * C.offers.ceo) return 'ceo';
  const who = [...(TAKES[o.id] || []), 'ceo'].find(here); if (!who) return null; if (runs) return who;
  return s.people.asks?.[who] || size > month * C.offers.owner && !P.free(s, who) ? null : who;
}
const mean12 = s => { const l = s.history.slice(-12); return l.reduce((a, h) => a + h.pl.revenue, 0) / l.length; };
/** They answer once, by themselves. How sure their sums are depends on how good they are, so now and then it turns out wrong. What the owner changes after that stands. */
export function answer(s) {
  if (!s.offer || s.offered === s.month) return; const who = taker(s); if (!who) return; s.offered = s.month; if (s.accepted) return; const x = Adv.sums(s, who); if (!x) return;
  const o = s.offer, slip = Adv.luck(s, who) * C.offers.miss * Math.max(0.3, 1.4 - P.skill(s, who)) * Math.max(Math.abs(x.gain), worth(o) * 0.3), think = x.gain + slip + P.style(s, who) * worth(o) * 0.02, last = o.id === 'factoring', yes = x.yes ? last || think > 0 : !last && x.cash > 0 && x.gain <= 0 && think > 0; // without the money, or the room, nobody is in doubt
  const why = yes === x.yes ? x.why : yes ? 'By my sums it was close, but I think it pays.' : 'By my sums it was close, and I didn\u2019t think it was worth it.';
  if (yes) { KEYS.offer.put(s, true); E.cleanPlan(s); if (s.plan.follow) s.plan.make = E.followed(s); E.cleanPlan(s); }
  s.took = { m: s.month, who, yes: !!s.accepted, why }; if (s.accepted && s.auto?.m === s.month) s.auto.done.push(taken(s));
}
const taken = s => ({ who: s.took.who, key: 'offer', from: false, to: true, why: s.took.why, cost: 0 });
/** What the CEO decides outside the managers' areas. */
function beyond(s, o) {
  const rest = P.get(s, 'ceo')?.rest || {};
  Run.decide(s, (who, key, to, why) => { const k = KEYS[key], from = k.get(s); if (from === to || rest[key] > s.month || to === false && Ch.holds(s, key)) return; const had = o.done.findIndex(x => x.key === key); k.put(s, to); E.cleanPlan(s); const now = k.get(s); if (now === from) return; if (had >= 0) o.done[had] = { ...o.done[had], to: now, why }; else o.done.push({ who, key, from, to: now, why, cost: 0 }); }, t => o.notes.push(['ceo', t]));
  if (s.plan.follow) s.plan.make = E.followed(s); E.cleanPlan(s);
}
/** The owner says yes to what a manager wasn't allowed to do, with what belongs to it. What is missing in the account is borrowed if there is a CFO to see to it. */
export function yes(s, i) {
  const x = s.auto?.m === s.month && s.auto.held[i]; if (!x?.ask) return;
  for (const [key, to] of [[x.key, x.to], ...(x.more || [])]) { const k = KEYS[key], from = k.get(s); k.put(s, to); E.cleanPlan(s); const now = k.get(s); if (now !== from) s.auto.done.push({ who: x.who, key, from, to: now, why: key === x.key ? x.for : 'It belongs to the same decision.', cost: key === x.key ? x.cost || 0 : 0, yes: 1 }); }
  const lack = (x.cost || 0) + Adv.booked(s) * 0 - Adv.afford(s) - s.plan.loan, from = s.b.loan + s.plan.loan;
  if (x.cost && lack > 0 && E.has(s, 'cfo')) { s.plan.loan += Math.ceil(lack / 10000) * 10000; E.cleanPlan(s); const to = s.b.loan + s.plan.loan; if (to !== from) s.auto.done.push({ who: 'cfo', key: 'loan', from, to, why: 'To pay for what you said yes to.', cost: 0, yes: 1 }); }
  s.auto.held.splice(i, 1); if (s.plan.follow) s.plan.make = E.followed(s);
}
/** The owner lets a manager decide for more, enough for what they just asked for and a bit beyond. Returns the new limit. */
export const wider = x => { const n = x.need * 1.25, k = n >= 1e7 ? 1e6 : n >= 1e6 ? 1e5 : 1e4; return Math.ceil(n / k) * k; };
// A number of people goes back without touching how many of them are on contract
const restore = (s, x) => { const c = s.plan.temps?.[x.key]; KEYS[x.key].put(s, x.from); if (c) s.plan.temps[x.key] = c; };
/** One decision goes back to what it was, and the manager leaves it alone for three months. */
export function back(s, i) {
  const x = s.auto?.m === s.month && s.auto.done[i]; if (!x) return;
  for (const y of s.auto.done) if (y.with === x.key && y.who === x.who) y.back = true;
  const t = s.auto.done.find(y => y.with === x.key && y.key.startsWith('temps_'));
  if (KEYS[x.key].get(s) === x.to) { if (x.key === 'ads') { s.plan.ads = s.auto.keep.ads; s.plan.adTotal = s.auto.keep.total; } else restore(s, x); if (x.key === 'follow') s.plan.make = s.auto.keep.make; if (t) KEYS[t.key].put(s, t.from); }
  const p = P.get(s, x.who); if (p) p.rest[x.key] = s.month + 3; x.back = true; E.cleanPlan(s); if (s.plan.follow) s.plan.make = E.followed(s);
}
const CEO = s => ({ id: 'ceo', name: E.role(s, 'ceo').name, icon: E.role(s, 'ceo').icon });
/** With a CEO: the managers suggest, the CEO decides, and only what they said yes to is done. Without one, everyone does their own. */
function lead(s, ids, rule) {
  if (!E.has(s, 'ceo') || !s.plan.managers.ceo) return act(s, ids);
  const all = act(copy(s), ids, rule || null), x = Ceo.judge(s, all.done, rule), no = {};
  for (const g of x.list) if (g.no) for (const i of g.items) no[all.done[i].key] = g.no;
  const o = act(s, ids, rule || null, no); return { ...o, by: [CEO(s), ...o.by], ceo: { used: x.used, limit: rule?.limit ?? null, yes: x.list.filter(g => !g.no).length, no: x.list.filter(g => g.no).length } };
}
/** The CEO's summary for the meeting: the decisions that matter most, with a yes or a no to each, and whose side they take. Worked out once a month and kept, so it stays the same while the player decides. */
export function brief(s) {
  if (!E.has(s, 'ceo') || !s.history.length) return null;
  if (s.brief?.m === s.month) return s.brief;
  const all = act(copy(s), null), x = Ceo.judge(s, all.done), one = g => ({ id: g.id, who: g.who, title: Ceo.name(s, g), no: g.no || null, why: [all.done[g.items[0]].why, g.no ? '' : Ceo.because(g)].filter(Boolean).join(' '), items: g.items.map(i => ({ ...all.done[i] })), cost: g.cost });
  const list = x.list.map(one);
  const splits = Meet.differ(s).map(d => ({ ...d, ...Ceo.choose(s, d, x.list) }));
  return s.brief = { m: s.month, list, splits, keep: all.keep };
}
/** The player follows the CEO on one decision, or takes it back. */
export function follow(s, i) {
  const b = s.brief?.m === s.month && s.brief.list[i]; if (!b) return;
  if (b.done) { for (const x of b.items.slice().reverse()) if (KEYS[x.key].get(s) === x.to) { if (x.key === 'ads') { s.plan.ads = copy(s.brief.keep.ads); s.plan.adTotal = s.brief.keep.total; } else restore(s, x); if (x.key === 'follow') s.plan.make = s.brief.keep.make; } if (b.lent) { s.plan.loan -= b.lent; b.lent = 0; } b.done = false; }
  else {
    for (const x of b.items) { KEYS[x.key].put(s, x.to); E.cleanPlan(s); }
    const lack = s.brief.list.reduce((n, y) => n + (y.done || y === b ? y.cost : 0), 0) - Adv.afford(s) - s.plan.loan, was = s.plan.loan; if (b.cost && lack > 0 && E.has(s, 'cfo')) { s.plan.loan += Math.ceil(lack / 10000) * 10000; E.cleanPlan(s); b.lent = s.plan.loan - was; }
    b.done = true;
  }
  E.cleanPlan(s); if (s.plan.follow) s.plan.make = E.followed(s);
}
/** Where a decision in the summary stands: open, done, or changed by the player afterwards. */
export const stands = (s, b) => b.items.every(x => KEYS[x.key].get(s) === x.to) ? 'done' : b.items.every(x => KEYS[x.key].get(s) === x.from) ? 'open' : 'changed';
/** What the managers in only do, or all of them. Changes the plan and returns what was done, stopped and said. under: the limits belong to the CEO. no: what the CEO has said no to. */
function act(s, only, under = null, no = {}) {
  const list = Meet.agenda(s, 1, true).filter(x => !only || only.includes(x.id)), h = s.history[s.history.length - 1], done = [], held = [], notes = [], has = id => E.has(s, id) && (!only || only.includes(id)), boss = E.has(s, 'cfo'), bold = P.style(s, 'sales');
  const keep = { ads: copy(s.plan.ads), total: s.plan.adTotal, make: s.plan.make };
  const said = (who, ...ids) => list.some(x => x.id === who && (x.bad.some(b => ids.includes(b.id)) || x.heard.some(v => ids.some(k => v.id === `${who}-${k}` || v.id.startsWith(`${who}-${k}-`)))));
  // What is left when this month's bills are paid, with what the bank still lends. The CFO wants a month of fixed costs on top
  const due = () => E.due(s), booked = Adv.booked(s), free = () => Adv.afford(s) - booked + s.plan.loan + Math.max(0, P.lends(s, E.loanLimit(s)) - s.b.loan - s.plan.loan) - spent;
  let spent = 0; const lock = {}; // what a plan that is being carried out decides
  const stop = (who, key, to, why, reason, cost, more, ask, need = cost) => held.push({ need, who, key, to, why: reason, for: why, cost, more, name: Ceo.name(s, Ceo.bundle([{ who, key, from: KEYS[key].get(s), to, cost }]).map(g => ({ ...g, dir: typeof to === 'number' ? to > KEYS[key].get(s) ? 'Up' : 'Down' : '' }))[0]), ...(ask ? { ask: 1 } : {}) });
  const set = (who, key, to, why, cost = 0, more = []) => {
    const k = KEYS[key], from = k.get(s); if (to === undefined || to === from || lock[key] || Ch.holds(s, key) || done.some(x => x.key === key)) return;
    if (no[key]) { const limit = under?.limit && cost > under.limit; stop(who, key, to, why, limit ? `It costs ${kr(cost)}, and you allow ${kr(under.limit)} a month.` : `The CEO said no. ${no[key]}`, cost, more, limit); if (!limit) held.at(-1).ceo = true; return; }
    if (only && under) { if (P.get(s, who)?.rest?.[key] > s.month) return; }
    else if (only) {
      const max = P.limit(s, who); if (P.get(s, who)?.rest?.[key] > s.month) return;
      if (key === 'ads') { to = Math.min(to, max); if (to === from) return; }
      else if (key.startsWith('ads_')) { const n = Ads.total(s.plan.ads) + Mk.open(s).reduce((a, x) => a + x.ads, 0) - from + to; if (to > from && n > max) { stop(who, key, to, why, `All ads together would cost ${kr(n)} a month, and you allow ${kr(max)}.`, cost, more, true, n); return; } }
      else if (cost > max) { stop(who, key, to, why, `It costs ${kr(cost)}, and you allow ${kr(max)}.`, cost, more, true); return; }
    }
    if (cost > 0 && boss && who !== 'cfo' && free() < cost) { stop(who, key, to, why, `The CFO said no. It costs ${kr(cost)}${['workers', 'reps', 'service', 'ads'].includes(key) ? ' over three months' : ['lines', 'place'].includes(key) ? ' with the first three months' : ''}, and the account can\u2019t carry that.`, cost, more, only && !under); return; }
    const t = KEYS['temps_' + key], temp = t?.get(s); k.put(s, to); E.cleanPlan(s); const now = k.get(s); if (now === from) return;
    spent += Math.max(0, cost); done.push({ who, key, from, to: now, why, cost: Math.max(0, cost) });
    if (t && t.get(s) !== temp) done.push({ who, key: 'temps_' + key, with: key, from: temp, to: t.get(s), why: 'Those on contract can leave at once.', cost: 0 });
  };
  // How many are employed and how many are on contract is one decision
  const crew = (x, why, more, cost) => { if (lock.workers) return; const was = s.plan.workers, had = St.temps(s, 'workers'); set('production', 'workers', x.all, why, cost, [['temps_workers', x.temp]]); if (s.plan.workers !== x.all || St.temps(s, 'workers') === x.temp || no.workers) return; if (was !== x.all) { const i = done.findIndex(y => y.key === 'temps_workers'); if (i >= 0) done.splice(i, 1); } KEYS.temps_workers.put(s, x.temp); E.cleanPlan(s); done.push({ who: 'production', key: 'temps_workers', with: 'workers', from: had, to: x.temp, why: more, cost: 0 }); };
  const wage = n => n * 3;

  const room = (who, g) => {
    if (g?.kind === 'grow') {
      const x = g.next, less = g.whole && g.whole.add > x.add * 1.02 ? ` It would take ${g.whole.name} for all of them, but ${limit < Infinity && Adv.growth(s)?.next.add > x.add ? `you allow ${kr(limit)}` : 'we can\u2019t pay for that yet'}.` : '';
      set(who, x.key, x.to, g.own ? 'With this many orders it is cheaper to make the shoes ourselves.' : g.missed ? `We turned away ${E.fmt(g.missed)} pairs a month, and the extra pairs more than pay for it.${less}` : `Making the pairs we buy now would more than pay for it.${less}`, x.once + wage(x.month), g.own ? [['lines', x.lines], ['workers', x.staff], ['fill', s.plan.fill || s.plan.supplier || 'agent']] : x.staff && x.key === 'lines' ? [['workers', x.staff]] : []);
      if (g.own && done.some(y => y.key === 'place')) { set(who, 'lines', x.lines, 'As many as the orders need.'); set(who, 'workers', x.staff, 'Somebody has to run them.'); }
      if (x.staff && !g.own && done.some(y => y.key === 'lines')) set(who, 'workers', x.staff, 'Somebody has to run the new lines.');
    } else if (g && ['season', 'costly', 'top'].includes(g.kind)) notes.push([who, g.kind === 'season' ? 'We are at the limit, but only for the season. I leave the premises as they are.' : `${g.title}. I leave it as it is.`]);
  };

  if (has('cfo')) {
    const need = bills(s) * Math.max(0, -0.4 * P.style(s, 'cfo')) - Adv.afford(s), room = P.lends(s, E.loanLimit(s)) - s.b.loan, a = Cap.advice(s);
    if (said('cfo', 'over', 'due', 'cash', 'overdraft')) {
      if (s.strategy.dividend && !only) set('cfo', 'dividend', 0, 'The company needs the money more than you do right now.');
      if (need > 0 && room >= 10000) set('cfo', 'loan', s.b.loan + Math.min(room, Math.ceil(need / 10000) * 10000), `With the usual sales the account wouldn\u2019t cover the bills. A loan costs ${(E.rate(s) * 100).toFixed(1)}%, the overdraft ${E.OVERDRAFT_RATE * 100}%.`);
      else if (need <= 0) notes.push(['cfo', 'It is tight, but the usual sales cover the bills. A loan would only cost interest.']);
      else notes.push(['cfo', 'The bank won\u2019t lend more, so I can\u2019t bring in any money.']);
    } else if (a && a.act === 'repay' && a.move) set('cfo', 'loan', s.b.loan + a.move, 'The money does more good as a smaller loan than in the account.');
    else if (a?.act === 'borrow') notes.push(['cfo', 'We could borrow more, but only when there is something to use the money for.']);
    if (said('cfo', 'line') && !s.plan.lines) { const was = s.plan.workers; set('cfo', 'lines', s.lines - 1, 'We don\u2019t need them all, and a buyer pays for the oldest one.'); if (s.plan.workers < was) done.push({ who: 'cfo', key: 'workers', with: 'lines', from: was, to: s.plan.workers, why: 'There are no places for them without the line.', cost: 0 }); }
    { const x = said('cfo', 'insure') && Cr.advice(s); if (x) set('cfo', 'insure', true, `One large shop that closes could cost us ${kr(r(x.risk / 1000) * 1000)}.`, wage(x.cost)); }
    if (said('cfo', 'spare')) notes.push(['cfo', 'We have spare cash. How much of it you take out is not for me to decide.']);
    if (!only) for (const mk of Mk.open(s)) { const x = mk.boss ? Ld.over(s, mk) && { left: -Ld.over(s, mk).lost } : Mk.losing(s, mk); if (x && !s.plan.exit) set('cfo', 'exit_' + mk.id, true, `${Mk.info(mk.id).name} has cost ${kr(-x.left)} more than it gave in ${mk.boss ? Ld.policy(s).loss : 'six'} months, and it isn\u2019t getting better.`, Mk.closing(s, mk.id)); }
    if (said('cfo', 'managers')) notes.push(['cfo', 'I suggested fewer managers. For some reason nobody seconded it.']);
  }
  // Room for the orders. Without somebody in production the CEO sees to it, and anyone else can only say so
  const doer = has('production') ? 'production' : !E.has(s, 'production') && E.has(s, 'ceo') && s.plan.managers.ceo && (!only || under) ? 'ceo' : null, limit = !only ? Infinity : under ? under.limit ?? Infinity : P.limit(s, doer) ?? Infinity, g = Adv.growth(s, limit);
  { const x = Ch.hands(s); if (x) { if (has('production')) { set('production', 'workers', x.to, 'That is what the plan for the new shoe takes, with every country counted.', wage(Math.max(0, x.to - s.plan.workers) * Pay.worker(s))); set('production', 'follow', true, 'The pairs follow the orders for the new shoe.'); } if (has('sales') && s.plan.promo !== 'none' && Ch.age(s) < 3) done.push({ who: 'sales', key: 'promo', from: s.plan.promo, to: 'none', why: 'The plan for the new shoe counts on the full price.', cost: 0 }), s.plan.promo = 'none'; lock.workers = lock.lines = lock.promo = 1; } }
  if (doer) room(doer, g);
  else if (g && g.who !== 'production' && list.some(x => x.id === g.who) && g.kind !== 'near') notes.push([g.who, `${g.title}. Production isn\u2019t my area, so that one is yours, or for somebody you hire.`]);
  // What didn't work is taken back first, so that nothing else is decided on top of it
  for (const [who, key] of [['sales', 'price'], ['marketing', 'ads'], ['production', 'supplier']]) { const x = has(who) && After.back(s, key); if (x) set(who, key, x.from, `It left less than before${x.by === 'you' ? '' : ', and it was my idea'}.`); }
  if (has('production')) {
    const out = said('production', 'missed', 'out'), peak = said('production', 'peak'), idle = said('production', 'idle'), pile = said('production', 'stock', 'pile', 'full'), now = E.expected(s, s.month + 1), most = E.flow({ ...s, lines: s.lines + s.plan.lines, workers: s.plan.workers });
    const calm = E.buys(s) ? 0 : Math.min(St.temps(s, 'workers'), s.plan.workers - Math.ceil(Math.min(Math.max(now, s.plan.follow ? E.followed(s) : 0), (s.lines + s.plan.lines) * C.line.capacity) * 1.05 / E.output(s))); // people on contract who have nothing to do next month
    { const c = said('production', 'cover') && Adv.cover(s); if (c) set('production', 'fill', c.to, `More is ordered than we can make, and a bought pair leaves ${kr(Math.max(c.g.web, c.g.shops))}.`); }
    const dr = said('production', 'direct', 'shelf') && Adv.direct(s); if (dr) set('production', 'drop', dr.to, dr.back ? 'We have shelves, so we should use them.' : 'Better a late pair than none.');
    const src = said('production', 'source') && Adv.source(s); if (src) { if (src.can) set('production', 'supplier', src.x.id, src.x.lead ? `It saves about ${kr(r(src.gain / 1000) * 1000)} a month.` : 'We get more pairs into the same storage.', src.pay); else notes.push(['production', `The ${src.x.name.toLowerCase()} is cheaper, but the account can\u2019t carry paying up front yet.`]); }
    if ((out || peak || pile || g?.kind === 'few') && !s.plan.follow) set('production', 'follow', true, 'I set the pairs from the orders and the season from now on.');
    if (g && g.kind !== 'near' && g.kind !== 'few' && !(g.kind === 'season' && !E.buys(s) && s.plan.workers < E.crew(s))) { /* the room is seen to above */ }
    else if ((out || peak) && now > most) {
      if (E.buys(s)) notes.push(['production', `The storage holds ${E.fmt(most)} pairs, and next month may need more.`]);
      else {
        const one = E.output(s), had = s.lines + s.plan.lines, full = lines => Math.ceil(Math.min(now, lines * C.line.capacity) / one), n = full(had);
        const x = Adv.crewWorth(s, n), to = x.all, on = St.temps(s, 'workers'), more = to - s.plan.workers, short = x.temp > on;
        if (more > 0 || more === 0 && x.temp < on) crew(x, short ? x.temp - on < more ? 'Some are needed for a long time, and the rest only while it is this busy.' : 'It is only this busy for a while, so they come on contract.' : `The orders of the coming four months pay for ${more > 1 ? 'them' : 'one more'}, with three months of notice counted in.`, short ? 'They cost more, but leave as soon as it calms down.' : 'The work lasts, and employees cost less.', short ? 1.5 * more * Pay.worker(s) : wage(Math.max(0, more) * Pay.worker(s)));
        else if (n > s.plan.workers) notes.push(['production', `We could use more people next month, but the extra pairs don\u2019t pay for anybody, not even on contract. ${E.filler(s) ? 'It is cheaper to buy the pairs we can\u2019t make.' : 'I make pairs early instead, as far as it goes.'}`]);
      }
    } else if (calm > 0) { set('production', 'workers', s.plan.workers - calm, 'The busy time is over, and they are on contract.'); }
    else if (St.temps(s, 'workers') && !out && !idle && (x => x.all === s.plan.workers && x.temp < St.temps(s, 'workers'))(Adv.crewWorth(s, s.plan.workers))) crew(Adv.crewWorth(s, s.plan.workers), '', 'The work lasts, and employees cost less.', 0);
    else if (out && s.strategy.buffer < 30 && (Pn.why(h)?.id ?? 'more') === 'more') set('production', 'buffer', Math.min(30, s.strategy.buffer + { cautious: 5, balanced: 10, bold: 15 }[P.kindOf(s, 'production')]), 'So we don\u2019t run out again.', r(now * 0.1) * E.materialCost(s));
    else if (idle && !out && !peak) { set('production', 'workers', Math.min(s.plan.workers, Adv.crewNeed(s)), 'We are paid for hours we don\u2019t use.'); const x = done.find(y => y.key === 'workers' && y.to < y.from); if (x) x.why += Adv.leaving(s); }
    else if (s.month % 12 === 1 && !out && Pay.pull(s, 'production') >= 0.5 && s.strategy.buffer > 0) set('production', 'buffer', Math.max(0, s.strategy.buffer - r(C.bonus.pull.buffer * Pay.pull(s, 'production'))), 'Less money tied up on the shelves, which my bonus is counted on.');
    else if (pile && s.strategy.buffer > 0) set('production', 'buffer', Math.max(0, s.strategy.buffer - { cautious: 15, balanced: 10, bold: 5 }[P.kindOf(s, 'production')]), 'We have more than enough on the shelves.');
  }
  if (has('sales')) {
    if (said('sales', 'room') || said('sales', 'lost') && s.retailers > E.shopRoom(s)) { const n = Math.max(s.plan.reps, Adv.team(s).n); if (n > s.plan.reps) set('sales', 'reps', n, `So somebody visits the ${r(s.retailers)} shops we have.`, wage((n - s.plan.reps) * Pay.rep(s))); }
    else if (said('sales', 'team') && s.plan.reps > 1) set('sales', 'reps', s.plan.reps - 1, 'The last one of us costs more than the shops they look after bring in.');
    if (said('sales', 'late')) { if (s.strategy.terms === '60') set('sales', 'terms', '30', 'We lose less if a shop closes.'); else notes.push(['sales', 'I worry about the shops, but without credit they would buy a lot less. I keep the terms.']); }
    const near = s.rivals.list.filter(v => !v.closed && v.quality === s.plan.quality), avg = near.length ? near.reduce((a, v) => a + M.shelf(v), 0) / near.length : 0, step = v => r(v / C.price.step) * C.price.step, view = Price.advice(s), own = Price.wants(s, view), rest = own || view?.el?.clear || view?.by === 'usual', dear = !rest && said('sales', 'price', 'dear'), cheap = !rest && said('sales', 'cheap');
    const after = Ch.follow(s); if (after?.price && after.who === 'sales' && !after.undo) set('sales', 'price', after.price.price, `${E.fmt(after.want)} pairs a month are ordered since the shoe changed.`);
    if (own) {
      set('sales', 'price', own.to, WHY[own.by]);
    } else if (dear || cheap) {
      set('sales', 'price', step(dear ? Math.max(s.plan.price * 0.85, Math.min(s.plan.price * (0.93 - 0.04 * bold), avg ? avg * 1.08 : Infinity)) : Math.min(s.plan.price * (1.12 + 0.07 * bold), avg * 0.95)), dear ? 'We are too dear for the reputation we have.' : 'We are cheaper than the others and still sell out.');
    }
    for (const mk of Mk.open(s)) if (!mk.boss) { const p = Mk.priceView(s, mk); if (p) set('sales', 'price_' + mk.id, p.to, p.why); }
    if (said('sales', 'model', 'old') && !s.model && Life.ripe(s)) set('sales', 'model', true, `Ready in ${C.model.months} months.`, E.modelCost(s));
    if (said('sales', 'sat')) {
      if (s.strategy.service === 'self' && s.plan.place !== 'home' && S.options(s, 'service').find(x => x.id === 'desk').cost > h.pl.revenue * 0.02) notes.push(['sales', 'Somebody should answer the customers, but a customer service costs too much for the sales we have.']);
      else if (s.strategy.service === 'self' && s.plan.place !== 'home') set('sales', 'service', 'desk', 'Somebody has to answer the customers.', wage(S.options(s, 'service').find(x => x.id === 'desk').cost));
      else { const d = next('delivery', s.strategy.delivery); if (d) set('sales', 'delivery', d.id, 'Customers don\u2019t like to wait.', wage(h.online * (d.cost - of('delivery', s.strategy.delivery).cost))); }
    }
  }
  if (has('marketing')) {
    { const x = W.voice(s); if (x?.answer === 'model' && !s.model && !said('sales', 'model', 'old')) set(has('sales') ? 'sales' : 'marketing', 'model', true, `${x.title}. Ready in ${C.model.months} months.`, E.modelCost(s)); else if (x?.answer === 'service') set('marketing', 'service', 'desk', `${x.title}, and it answers its customers.`, wage(S.options(s, 'service').find(y => y.id === 'desk').cost)); }
    if (said('marketing', 'dark') && !s.plan.watch) set('marketing', 'watch', C.research.watch[1], 'To see who takes our customers.', wage(C.research.watch[1]));
    const b = Adv.adBudget(s), was = Ads.total(s.plan.ads);
    if (b && b.act !== 'none' && b.to !== was) set('marketing', 'ads', b.to, b.to > was ? 'The ads pay for themselves, so there is more to win.' : 'The last kronor gave too little back.', b.to > was ? wage(b.to - was) : 0);
    { const x = Cam.idea(s); if (x) set('marketing', 'camp_' + x.id, true, Cam.why(s, x), x.now); }
    for (const mk of Mk.open(s)) if (!mk.boss) { const a = Mk.adView(s, mk); if (a && s.plan.exit !== mk.id) set('marketing', 'ads_' + mk.id, a.to, a.why, a.to > a.from ? wage(a.to - a.from) : 0); }
    if (said('marketing', 'promo') && s.plan.promo !== 'none') set('marketing', 'promo', 'none', 'The promotion gave away more than it brought in.');
  }
  // What the account can't carry by itself is borrowed, now that there is a use for the money
  if (has('cfo') && spent > 0) {
    const lack = spent + booked - Adv.afford(s) - s.plan.loan, l = done.find(x => x.key === 'loan'), to = Math.min(P.lends(s, E.loanLimit(s)), s.b.loan + s.plan.loan + Math.ceil(lack / 10000) * 10000);
    if (lack > 0 && !l) { set('cfo', 'loan', to, 'To pay for what the others want to do. It should earn more than the interest.'); const f = done.find(x => x.key === 'loan'); if (f) f.fund = true; }
    else if (lack > 0 && l.to > l.from) { KEYS.loan.put(s, to); l.to = to; }
  }
  if (done.some(x => x.key === 'loan' && x.to > x.from)) { const i = notes.findIndex(x => x[1].startsWith('It is tight')); if (i >= 0) notes.splice(i, 1); }
  const seller = has('marketing') ? 'marketing' : has('sales') ? 'sales' : null;
  if (seller && (said('production', 'stock', 'pile') || said('production', 'stock', 'clear')) && s.plan.promo === 'none') set(seller, 'promo', 'members', s.model && s.model <= 2 ? 'It moves the old model before the new one comes.' : 'It moves some of the shoes that stand on the shelves.');
  else if (seller && s.plan.promo !== 'none' && s.life && s.life.age <= 1 && s.units < E.expected(s) * 0.5) set(seller, 'promo', 'none', 'The old model is gone, and the new one needs no help.');
  if (s.plan.follow) s.plan.make = E.followed(s);
  E.cleanPlan(s);
  return { m: s.month, by: list.map(x => ({ id: x.id, name: x.name, icon: x.icon })), done, held, notes, keep };
}

/* ---------- An answer to one request, straight from the email ---------- */
const WITH = { lines: ['workers', 'fill'], place: ['lines', 'workers', 'fill'], make: ['follow', 'workers', 'fill'], delivery: ['service'] }, PAGE = { grow: ['lines', 'place', 'workers', 'fill'], pricing: ['price'], capital: ['loan'] }, HELP = { promo: ['marketing', 'sales'], price: ['sales'], pricing: ['sales'] };
/** What a manager's message asks for, as changes that can be said yes to. link: where the message points. null when there is nothing to decide. */
export function request(s, who, [go, id]) {
  const fits = key => { const k = KEYS[key]; return go === 'country' ? k.go === 'country' && k.edit === id : go === 'edit' ? !k.go && (k.edit === id || (WITH[id] || []).includes(key)) : go === 'detail' && (PAGE[id] || []).includes(key); };
  if (!['country', 'edit', 'detail'].includes(go) || !E.has(s, who)) return null; const t = copy(s), w = act(t, [who, ...(HELP[id] || [])], {}), list = w.done.filter(x => fits(x.key)).map(x => ({ key: x.key, to: x.to, cost: x.cost })), no = [];
  for (const x of w.held) if (fits(x.key) && !list.some(y => y.key === x.key)) { list.push({ key: x.key, to: x.to, cost: x.cost || 0 }, ...(x.more || []).map(([key, to]) => ({ key, to, cost: 0 }))); no.push(x.why); }
  const real = list.filter((x, i) => KEYS[x.key].get(s) !== x.to && list.findIndex(y => y.key === x.key) === i); return real.length ? { list: real.map(x => ({ ...x, from: KEYS[x.key].get(s) })), cost: real.reduce((a, x) => a + x.cost, 0), no: no[0] || null } : null;
}
/** Does something and gives back what it changed, so that it can be undone. What is missing in the account is borrowed when there is a CFO to see to it. */
export function track(s, f, cost = 0) {
  const snap = () => Object.fromEntries(Object.entries(KEYS).map(([k, x]) => [k, x.get(s) ?? null])), was = snap(), keep = { ads: copy(s.plan.ads), total: s.plan.adTotal ?? null, make: s.plan.make }; f();
  const lack = cost - Adv.afford(s) - s.plan.loan; if (cost > 0 && lack > 0 && E.has(s, 'cfo')) s.plan.loan += Math.ceil(lack / 10000) * 10000;
  E.cleanPlan(s); if (s.plan.follow) s.plan.make = E.followed(s); E.cleanPlan(s); const now = snap(); return { list: Object.keys(KEYS).filter(k => now[k] !== was[k]).map(k => ({ key: k, from: was[k], to: now[k] })), keep };
}
export const accept = (s, x) => track(s, () => { for (const y of x.list) { KEYS[y.key].put(s, y.to); E.cleanPlan(s); } }, x.cost);
/** Takes an answer back. What has been changed since then stays. */
export function untrack(s, { list, keep }) {
  for (const x of list) { const k = KEYS[x.key]; if ((k.get(s) ?? null) !== x.to || x.key === 'make') continue; if (x.key === 'ads') { s.plan.ads = copy(keep.ads); if (keep.total === null) delete s.plan.adTotal; else s.plan.adTotal = keep.total; } else k.put(s, x.from ?? undefined); }
  E.cleanPlan(s); if (s.plan.follow) s.plan.make = E.followed(s); else if (list.some(x => x.key === 'make' && x.to === s.plan.make)) s.plan.make = keep.make; E.cleanPlan(s);
}
/** A no: the manager leaves it alone for three months. */
export const refuse = (s, who, x) => { const p = P.get(s, who); if (p) for (const y of x?.list || []) (p.rest ??= {})[y.key] = s.month + 3; };

/** Takes everything back that still is as the managers left it. */
export function undo(s, who = null) {
  const o = s.orders; if (o?.m !== s.month) return; const some = who && o.only?.some(id => id !== who), mine = x => !some || x.who === who;
  for (const x of o.done.filter(mine).reverse()) { if (KEYS[x.key].get(s) !== x.to) continue; if (x.key === 'ads') { s.plan.ads = o.keep.ads; s.plan.adTotal = o.keep.total; } else restore(s, x); if (x.key === 'follow') s.plan.make = o.keep.make; }
  if (some) { o.only = o.only.filter(id => id !== who); o.by = o.by.filter(w => w.id !== who); for (const k of ['done', 'held']) o[k] = o[k].filter(x => x.who !== who); o.notes = o.notes.filter(x => x[0] !== who); } else { o.undone = true; o.done = []; }
  E.cleanPlan(s); if (s.plan.follow) s.plan.make = E.followed(s);
}
/** Just before the month closes: what the player changed after the managers did. */
export function settle(s) {
  if (s.orders?.m === s.month && !s.orders.undone) for (const w of s.orders.by) if (!s.orders.only || s.orders.only.includes(w.id)) P.scold(s, w.id); // taking it all back is an apology
  if (s.orders?.m === s.month) for (const x of s.orders.done) { const v = KEYS[x.key].get(s); if (v !== x.to) x.now = v; }
  // What each one decided and the player let stand goes on their own record
  const told = s.brief?.m === s.month ? { m: s.month, ceo: true, done: s.brief.list.filter(b => b.done).flatMap(b => b.items) } : null;
  const took = s.took?.m === s.month && s.took.yes ? { m: s.month, ceo: s.auto?.m === s.month && s.auto.ceo && s.took.who !== 'ceo', done: [taken(s)] } : null;
  for (const o of [s.auto, s.orders, told, took]) if (o?.m === s.month) for (const x of o.done) for (const who of o.ceo ? ['ceo', x.who] : [x.who]) { const p = P.get(s, who); if (p && !x.back && KEYS[x.key].get(s) === x.to && !p.log.some(y => y.m === s.month && y.key === x.key)) (p.made = (p.made ?? p.log.length) + 1, p.log = [{ m: s.month, key: x.key, from: x.from, to: x.to, why: x.why, auto: o === s.auto, by: x.who }, ...p.log].slice(0, who === 'ceo' ? 80 : 24)); }
}

const share = h => (a => a.want ? a.sold / a.want * 100 : null)(Mk.all(h)), pct = v => r(v) + '%';
/** The figure each kind of change should have moved. up: more is better. */
const PROOF = {
  production: x => x.some(y => y.key === 'workers' && y.to < y.from) ? { name: 'Idle time', of: h => -h.pl.idle, show: kr, up: false } : { name: 'Orders delivered', of: share, show: pct, up: true },
  sales: x => x.some(y => y.key === 'price') ? { name: 'Left after goods and delivery', of: h => h.pl.online + h.pl.wholesale + h.pl.material + h.pl.shipping, show: kr, up: true } : x.some(y => ['service', 'delivery'].includes(y.key)) ? { name: 'Customer satisfaction', of: h => r(h.sat), show: String, up: true } : x.some(y => y.key === 'terms') ? { name: 'Owed by shops', of: h => h.b.receivables, show: kr, up: false } : { name: 'Pairs ordered by customers', of: h => h.want, show: E.fmt, up: true },
  marketing: x => x.some(y => y.key === 'ads') ? { name: 'Sales for each krona of ads', of: h => h.ads ? Ads.sum([h]).roas : null, show: v => v.toFixed(1) + '\u00a0kr', up: true } : { name: 'Pairs sold online', of: h => h.online, show: E.fmt, up: true },
  ceo: () => ({ name: 'Orders delivered', of: share, show: pct, up: true }),
  cfo: () => ({ name: 'In the bank', of: h => h.b.cash, show: kr, up: true }),
};
/** What the managers report about the last time you got mad, or null. One meeting month long. */
export function report(s) {
  const o = [s.orders, s.reported].find(x => x && x.m < s.month && !x.undone && (x.told === undefined || x.told === s.month)); if (!o) return null;
  const was = s.history.find(h => h.m === o.m - 1), now = s.history.find(h => h.m === o.m); if (!was || !now) return null;
  const by = o.by.map(w => {
    const list = o.done.filter(x => x.who === w.id), kept = list.filter(x => x.now === undefined), quick = kept.filter(x => !KEYS[x.key].later && !(x.key === 'loan' && x.to < x.from)), out = { ...w, list, notes: o.held.filter(x => x.who === w.id) };
    if (!kept.length) return out;
    if (!quick.length) return { ...out, wait: true };
    const p = PROOF[w.id](quick), a = p.of(was), b = p.of(now); if (a === null || b === null) return out;
    const same = p.show(a) === p.show(b), better = b > a === p.up; return { ...out, proof: { name: p.name, from: p.show(a), to: p.show(b), better: same ? null : better } };
  }).filter(x => x.list.length || x.notes.length);
  return { order: o, by, month: o.m, ebt: [was.pl.pretax, now.pl.pretax] };
}
export const told = s => { const x = report(s); if (x) x.order.told = s.month; };

// The CEO runs the company: everything the owner hasn't kept, within rules that are set once. Offers, the budget, hiring, stores and the shoe are decided here, and the rest in orders.js.
// Also what the CEO sends the owner: everything that is new, or only what is critical. Works on closed months like everyone else.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as P from './people.js';
import * as Adv from './advice.js';
import * as Cash from './cash.js';
import * as Ch from './change.js';
import * as Hire from './hiring.js';
import * as Mk from './markets.js';
import * as Ld from './lands.js';
import * as Prop from './proposal.js';
import * as Sh from './stores.js';
import * as B from './budget.js';
import * as Dl from './delta.js';

const r = Math.round, kr = n => E.fmt(n) + '\u00a0kr', sum = (l, f) => l.reduce((a, x) => a + f(x), 0);
/** keep: months of fixed costs that always stay in the account. loan: how much of what the bank lends may be used. abroad and payout: what the owner has handed over on top. */
export const RULES = () => ({ keep: 3, loan: 0.5, abroad: false, payout: false });
export const on = P.runs;
export function start(s, rules = {}) { s.people.run = { ...RULES(), ...s.people.run, ...rules }; if (s.people.rein.ceo === undefined) s.people.rein.ceo = 1000000; }
export function stop(s) { delete s.people.run; }
/** Only what is critical reaches the owner. Then the CEO also answers offers and looks after the budget, or nobody would. */
export const calm = s => !!s.people?.calm && E.has(s, 'ceo') && !!s.plan.managers.ceo;
export const handles = s => on(s) || calm(s);

/** A manager the company is better off without, or null. Only after a year of losses that don't come from a new shoe or a new model, one at a time, and when the saving is clearly more than the notice costs. */
export function lean(s) {
  const year = s.history.slice(-12), run = l => sum(l, h => h.pl.pretax - (h.pl.odd || 0) - (h.pl.design || 0)), young = Ch.age(s); if (year.length < 12 || run(year) >= 0 || run(year.slice(-6)) >= 0 || young !== null && young < 12 || (s.gone || []).some(g => g.why === 'ceo' && g.m > s.month - 6)) return null;
  const l = year.slice(-3), missed = sum(l, h => Mk.all(h).missed) / Math.max(1, sum(l, h => Mk.all(h).want)), rev = sum(year, h => h.pl.revenue) / 12;
  return ['marketing', 'sales', 'cfo'].filter(id => E.has(s, id) && s.plan.managers[id] && (s.people.list[id]?.start ?? 0) <= s.month - 12 && (id === 'cfo' ? E.role(s, id).wage > rev * 0.015 : missed < 0.05)).map(id => { const wage = E.role(s, id).wage, adds = Hire.gives(s, id)?.sum ?? 0, n = P.notice(s, id); return { id, wage, adds, n, gain: (wage - adds) * 18 - wage * n }; })
    .filter(x => x.adds < x.wage * 0.5 && x.gain > x.wage * 3 && s.b.cash > x.wage * x.n).sort((a, b) => b.gain - a.gain).map(x => ({ ...x, why: `We have lost money for a year. The job adds about ${kr(r(x.adds / 1000) * 1000)} a month and costs ${kr(x.wage)}, so it pays for the notice within a year and a half.` }))[0] || null;
}

/** What the managers' own areas don't cover. set: the way a decision is carried out and kept, from orders.js. */
export function decide(s, set, log) {
  const all = on(s);
  if (Prop.due(s)) { Prop.answer(s, 'yes'); log('I approved the CFO\u2019s budget.'); }
  if (!all) return;
  if (E.has(s, 'sales') && !s.stores?.by) Sh.hand(s);
  // A job that became empty by itself is filled again
  for (const g of s.gone || []) if (g.m === s.month && ['retired', 'pay'].includes(g.why) && C.managers.some(x => x.id === g.id) && g.id !== 'ceo' && !E.has(s, g.id) && !s.plan.managers[g.id]) { s.people.picks[g.id] = P.pick(s, g.id); set('ceo', 'hire_' + g.id, true, `${P.farewell(g)}, and ${s.people.picks[g.id].name} starts next month.`); if (!s.plan.managers[g.id]) delete s.people.picks[g.id]; }
  const ask = Hire.asks(s); if (ask?.can && !ask.soft) set('ceo', 'hire_' + ask.id, true, `By the CFO\u2019s sums it adds about ${kr(r(ask.sum / 1000) * 1000)} a month, against ${kr(ask.wage)} in wages.`.replace('By the CFO\u2019s sums it', 'It'));
  // Managers who were let go by a rule that only looked at six months of losses (until 0.85) are asked back once
  if (!s.people.fair) { s.people.fair = 1; for (const g of s.gone || []) if (g.why === 'ceo' && g.m > s.month - 24 && C.managers.some(x => x.id === g.id) && !E.has(s, g.id) && !s.plan.managers[g.id]) { s.people.picks[g.id] = P.pick(s, g.id); set('ceo', 'hire_' + g.id, true, `I let ${g.n} go because we lost money, but the job wasn\u2019t what we lost it on. ${s.people.picks[g.id].name} takes it over.`); if (!s.plan.managers[g.id]) delete s.people.picks[g.id]; } }
  { const x = lean(s); if (x) set('ceo', 'hire_' + x.id, false, x.why); }
  // Whoever retires gets a successor in time. The CEO's own is for the owner to choose
  for (const { id } of C.managers) if (id !== 'ceo' && E.has(s, id) && s.plan.managers[id] && P.retires(s, id) && !P.heir(s, id)) { const x = P.pick(s, id); set('ceo', 'heir_' + id, x.name, `${P.get(s, id).name} retires after ${E.dated(P.get(s, id).till - 1)}, and they work side by side for the last months.`); }
  const shoe = s.month % 3 === 1 && !s.model && Ch.advice(s); if (shoe && Adv.afford(s) > shoe.cost) for (const x of Ch.steps(s, shoe)) set('ceo', x.key, x.to, x.key === 'quality' ? `I count on about ${kr(r(shoe.gain / 1000) * 1000)} more a month once people believe in it.` : 'It belongs to the new shoe.');
  const c = Ch.follow(s); if (c?.undo) { const back = Ch.plan(s, c.from); if (back) for (const x of Ch.steps(s, back)) set('ceo', x.key, x.to, x.key === 'quality' ? 'The new shoe didn\u2019t work, so we go back.' : 'It belongs to the change back.'); }
  for (const mk of Ld.empty(s)) if (!mk.out) { const x = Ld.pick(s, mk.id); Ld.hire(s, mk.id, x); log(`${x.name} starts next month as country manager in ${Mk.info(mk.id).in}.`); }
  if (s.people.run.abroad && !s.plan.exit) for (const mk of Mk.open(s)) { const o = Ld.over(s, mk); if (o && !s.plan.exit) set('ceo', 'exit_' + mk.id, true, `It has lost ${kr(r(o.lost / 1000) * 1000)} in ${o.months} months, which is as long as the policy allows.`); }
  const spare = Cash.advice(s); if (!spare) return; const rule = s.people.run;
  if (rule.abroad && !s.plan.enter) { const x = Mk.outlook(s, spare.spare); if (x) set('ceo', 'enter', x.id, `We have ${r(x.part)}% of the sales at home, so it is harder to grow here.`); }
  if (rule.payout && s.month % 3 === 0 && spare.much && spare.out > 0) set('ceo', 'payout', spare.out, 'More than the bills and our plans need.');
}

/** A loss large enough to hurt, told at most twice a year. */
export function trouble(s) {
  const l = s.history.slice(-3); if (l.length < 3) return null; const lost = -sum(l, h => h.pl.pretax - (h.pl.odd || 0)), own = E.equity(s), cash = s.b.cash, fixed = Cash.bills(s);
  if (lost <= 0 || lost < Math.max(own, 0) * 0.08 && cash > fixed * 1.5) return null;
  return { id: 'loss', title: `We have lost ${kr(r(lost / 1000) * 1000)} in three months`, text: [`There is ${kr(cash)} in the account, and the fixed costs are ${kr(r(fixed / 1000) * 1000)} a month.`, on(s) ? 'I am cutting what doesn\u2019t pay. If you want another course, this is the time to say so.' : 'This needs a decision from you.'] };
}
/** The year that closed, once a year: how it went, and what waits for the owner without any hurry. waits: titles from the managers. */
export function year(s, waits = []) {
  if (s.month % 12 || s.history.length < 12) return null; const l = s.history.slice(-12), b = s.history.slice(-24, -12), rev = sum(l, h => h.pl.revenue), net = sum(l, h => h.pl.net), d = b.length === 12 ? Dl.change(rev, sum(b, h => h.pl.revenue)) : null, x = s.reviews?.at(-1);
  return { title: `${E.fy(E.yearOf(s.month) - 1)} in short`, text: [`We sold for ${kr(rev)}${d ? `, ${d.text.replace(/^[+\u2212]/, '')} ${d.dir < 0 ? 'less' : 'more'} than the year before` : ''}, and ${net < 0 ? `lost ${kr(-net)}` : `earned ${kr(net)}`}.`, x ? `${x.met} of your ${x.of} targets were met.` : '', waits.length ? `No hurry, but yours to decide: ${waits.map(t => t[0].toLowerCase() + t.slice(1)).join('; ')}.` : ''].filter(Boolean) };
}

// The CFO on money that isn't needed: how much it is, and what it could do instead. From closed months and today's costs. Pure functions.
import * as De from './deals.js';
import * as P from './people.js';
import * as Pay from './pay.js';
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Life from './model.js';
import * as Mk from './markets.js';
import * as Adv from './advice.js';
import * as Ads from './ads.js';
import * as Cap from './capital.js';
import * as S from './strategy.js';
import * as I from './insights.js';
import * as Y from './economy.js';

const r = Math.round, kr = n => E.fmt(n) + '\u00a0kr', down = v => Math.max(0, Math.floor(v / 10000) * 10000), mean = (l, f) => l.reduce((a, x) => a + f(x), 0) / l.length;
export const bills = s => I.fixedCosts(s).reduce((a, x) => a + (x[0] === 'Wear on equipment' ? 0 : x[1]), 0);

/** What has to stay in the account: what falls due, a few months of fixed costs, and more when the coming months are usually quiet or times look worse. */
export function buffer(s) {
  const mood = Y.read(s).id, quiet = [0, 1, 2].filter(i => Y.season(s.month + i) < 0.9).length > 1, months = { cautious: 5, balanced: 3, bold: 2 }[P.kindOf(s, 'cfo')] + (mood === 'falling' || mood === 'weak' ? 1 : 0) + (quiet ? 1 : 0), fixed = bills(s), due = s.b.payables + (s.taxDue || s.b.taxDebt || 0) + (s.b.bonusDebt || 0);
  const chosen = E.linesCost(s, s.plan.lines) + (s.plan.place !== s.place ? C.move[s.plan.place] || 0 : 0) + (s.plan.model ? E.modelCost(s) : 0) + (s.plan.payout || 0) + Math.max(0, -s.plan.loan) + De.planned(s) + (s.plan.enter ? Mk.entry(s, s.plan.enter) : 0);
  return { months, fixed, due, chosen, keep: due + chosen + months * fixed, why: [mood === 'falling' || mood === 'weak' ? 'times look worse' : '', quiet ? 'the coming months are usually quiet' : ''].filter(Boolean).join(' and ') };
}
/** Uses for it, the best first. back: what a krona gives a year. need: what the owner's own money should earn. Null without a CFO. */
export function advice(s) {
  if (!E.has(s, 'cfo') || !s.history.length) return null;
  const k = buffer(s), spare = down(s.b.cash - k.keep), cap = E.equity(s) > 0 ? Cap.at(s, s.b.loan) : null, need = cap ? cap.owner : 0.2, h = s.history.slice(-3), last = h[h.length - 1], uses = [];
  const add = (id, cost, back, title, text, link, soft = false) => { if (cost > 0) uses.push({ id, cost: r(cost), back, title, text, link, soft, state: soft ? 'soft' : back === null ? 'open' : back >= need ? 'good' : 'low' }); };
  const u = Adv.normal(s), g = Adv.growth(s), full = Mk.all(last).missed > Mk.all(last).want * 0.05;
  if (g?.kind === 'grow') { const cost = g.next.once + 3 * g.next.month; add('grow', cost, g.gain * 12 / cost, g.title, `${g.why}`, ['detail', 'grow']); }
  const b = Adv.adBudget(s), ads = Ads.total(s.plan.ads); if (b?.act === 'raise' && b.to > ads) add('ads', (b.to - ads) * 3, (b.last - 1) * 4, b.title, `The last krona of ads gives about ${b.last.toFixed(2)} kr back. The more you spend, the less the next krona gives, so go one step at a time.`, ['detail', 'adtips']);
  if (Life.due(s) && !full) { const cost = E.modelCost(s), month = u.want * Math.max(0, u.left) * Life.gain(s); add('model', cost, month * 12 / cost - 1, 'Start on a new model', `${Life.flopped(s) ? 'The last one didn\u2019t catch on' : `Interest in the one we have is ${r(s.fresh * 100)}, where 100 is ordinary, and it falls every month`}. A new one costs ${kr(cost)}, and more interest would leave about ${kr(r(month / 1000) * 1000)} a month. The next model can also do worse than the last.`, ['edit', 'model']); }
  const hire = (id, gain, text) => { if (E.has(s, id) || s.plan.managers[id] || s.plan.place === 'home') return; const x = E.role(s, id), net = gain - x.wage; if (net > 0) add(id, x.wage * 3, net * 4 / x.wage, `Hire a ${x.name.toLowerCase()}`, `${text} That is worth about ${kr(r(gain / 1000) * 1000)} a month, against ${kr(x.wage)} in wages.`, ['boss', id]); };
  const m = E.role(s, 'production'); hire('production', u.want * E.materialCost(s) * (m.saving || m.waste || 0) + (m.output ? s.workers * m.output / C.worker.output * Pay.worker(s) * (full ? 1 : 0) : 0), m.saving ? 'They get a lower price from the supplier.' : 'They waste less material and get more made.');
  hire('sales', mean(h, x => x.wholesale) * (C.managers.find(x => x.id === 'sales').lift - 1) * Math.max(0, s.plan.price * C.wholesaleShare - E.materialCost(s)), 'Each shop orders more.');
  hire('marketing', ads * (C.managers.find(x => x.id === 'marketing').power - 1) * (full ? 0 : 1), 'The ads reach further for the same money.');
  if (s.b.loan + s.plan.loan > 0) { const rate = cap ? cap.after : E.rate(s); add('loan', Math.min(Math.max(spare, 0), s.b.loan + s.plan.loan), rate, 'Pay off the loan', `It saves ${(E.rate(s) * 100).toFixed(1)}% a year in interest${rate < E.rate(s) - 0.0001 ? `, ${(rate * 100).toFixed(1)}% after tax` : ''}. That is safe, but ${rate < need ? 'less than your own money should earn' : 'worth it only while the loan is this dear'}.`, ['edit', 'loan']); }
  if (last.sat < s.want.satisfaction) add('sat', s.strategy.service === 'self' && s.plan.place !== 'home' ? S.options(s, 'service')[1].cost * 3 : 0, null, 'Better customer service', `Satisfaction is ${r(last.sat)}, and your target is ${s.want.satisfaction}. Happier customers come back more often, but I can\u2019t put a figure on it.`, ['edit', 'service'], true);
  { const o = Mk.outlook(s, spare); if (o) add('abroad', o.need, null, o.title, o.why, ['markets', o.id], true); }
  { const o = De.idea(s, spare); if (o) add('company', o.a.price + o.a.joining, o.a.gain * 12 / (o.a.price + o.a.joining), o.title, o.why, ['deal', o.id]); }
  uses.sort((x, y) => (y.back ?? 0) - (x.back ?? 0));
  let left = Math.max(0, spare); for (const x of uses) if (x.state === 'good' || x.soft) { x.fits = x.cost <= left; if (x.fits && !x.soft) left -= x.cost; }
  const out = down(Math.min(left, S.free(s) - (s.plan.payout || 0))), list = s.history.slice(-12), net = list.reduce((a, x) => a + x.pl.net, 0) * 12 / list.length, own = E.equity(s);
  return { ...k, cash: s.b.cash, spare, uses, need, out, left, free: S.free(s), roe: own > 0 ? net / own * 100 : null, lean: own - Math.max(0, spare) > own * 0.1 ? net / (own - Math.max(0, spare)) * 100 : null, much: spare > Math.max(200000, 2 * k.fixed) };
}

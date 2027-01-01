// Strategy: what the owner aims for, and the lasting choices that take the company there. Pure functions.
import * as Pay from './pay.js';
import { serving, serviceCost, need } from './staff.js';
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as M from './rivals.js';
import * as Mk from './markets.js';
import { fixedCosts } from './insights.js';

// Targets in %, except satisfaction which is points out of 100. 0 means no target.
export const TARGETS = {
  easy: { solidity: 30, satisfaction: 60, delivered: 90 },
  normal: { solidity: 35, satisfaction: 65, delivered: 93 },
  hard: { solidity: 40, satisfaction: 70, delivered: 95 },
};
export const START = { delivery: 'standard', service: 'self', terms: '30', buffer: 10, dividend: 0, raise: 0, bonus: 0, bonusAll: false, insure: false };
/** The options with what they cost today. People in customer service are paid like the others. */
export const options = (s, k) => k === 'service' ? C[k].map(x => { const people = need(s, x); return { ...x, people, cost: serviceCost(s, people) }; }) : k === 'delivery' && Pay.prices(s) !== 1 ? C[k].map(x => ({ ...x, cost: Pay.cost(s, x.cost) })) : C[k];
export const choice = (s, k) => options(s, k).find(x => x.id === s.strategy[k]);

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** Where satisfaction is heading, and what adds to it or takes from it. */
/** What customers feel about the delivery time, with those who waited for the supplier counted in. */
export const speed = s => Math.round(choice(s, 'delivery').sat * (1 - (s.wait || 0)) + C.drop.sat * (s.wait || 0));
export function satisfactionParts(s, fair, missedShare) {
  return [
    ['Starting point', 42],
    ['Delivery time', speed(s)],
    ['Customer service', serving(s).sat],
    ['Quality of the shoes', Math.round((E.quality(s).target - 38) / 42 * 14)],
    ['Price compared with what feels fair', Math.round(fair * 0.6)],
    ...(Math.abs(Pay.effort(s) - 1) >= 0.01 && s.workers + s.reps + Object.values(s.managers || {}).filter(Boolean).length ? [['How your staff feel about their pay', Math.round((Pay.effort(s) - 1) * 100)]] : []),
    ...(M.matched(s) ? [['What competitors offer now too', -Math.min(16, M.matched(s) * 4)]] : []),
    ['Orders not delivered', -Math.round(missedShare * 70)],
  ];
}
export const satisfactionPull = (s, fair, missedShare) => clamp(satisfactionParts(s, fair, missedShare).reduce((a, x) => a + x[1], 0), 0, 100);

/** Dividend that can be paid next January: a share of last year's profit. The law stops at the profits that are left in the company, and the account at zero. */
export const dividend = (s, profit = s.lastYear, law = false) => Math.max(0, Math.floor(Math.min(Math.max(0, profit) * s.strategy.dividend / 100, s.b.retained, s.b.cash, law ? Infinity : bankLets(s))));
/** What a company with a loan can pay out before solidity goes under the bank's line. No loan, no say. */
export const bankLets = s => { const b = s.b, more = s.plan.loan || 0, t = C.bank.solid / 100; if (b.loan + more <= 0) return Infinity; const all = Math.max(0, b.cash) + b.receivables + b.inventory + b.equipment + (b.goodwill || 0) + (b.shares || 0) + more; return Math.max(0, Math.floor((b.capital + b.retained - t * all) / (1 - t))); };
/** What can be paid out at any time: profits kept from earlier years. This year's profit has to wait for January. */
export const free = s => { const from = s.month - s.month % 12, net = s.history.slice(from).reduce((a, h) => a + h.pl.net, 0); return Math.max(0, Math.min(s.b.retained, s.b.retained - net, bankLets(s))); };
export const delivered = list => { const want = list.reduce((a, h) => a + Mk.all(h).want, 0); return want ? list.reduce((a, h) => a + Mk.all(h).sold, 0) / want * 100 : 100; };

/** The strategic targets measured over the months from..to. Solidity and satisfaction are read at the end. */
export function strategic(s, from, to) {
  const list = s.history.slice(from, to + 1), h = list[list.length - 1];
  return [
    { id: 'solidity', name: 'Solidity', value: E.solidity(h.b), want: s.want.solidity },
    { id: 'satisfaction', name: 'Customer satisfaction', value: Math.round(h.sat), want: s.want.satisfaction, points: true },
    { id: 'delivered', name: 'Orders delivered', value: delivered(list), want: s.want.delivered },
  ];
}

/** Risk and return from the last three closed months. Each part scores 0 (safe) to 2 (risky). A new company has no safety margin yet. */
export function risk(s) {
  const list = s.history.slice(-3), sum = k => list.reduce((a, h) => a + (h.pl[k] || 0), 0) / list.length;
  const sales = sum('revenue'), left = sales + sum('material') + sum('shipping') + sum('goodsAbroad') + sum('export'), fixed = left - sum('pretax') + sum('odd');
  const bills = Math.max(1, list.length ? fixed + sum('depreciation') : fixedCosts(s).reduce((a, x) => a + (x[0] === 'Wear on equipment' ? 0 : x[1]), 0));
  const solid = E.solidity(s.b), months = Math.max(0, s.b.cash) / bills, safety = !list.length ? null : left > 0 ? (sum('pretax') - sum('odd')) / left * 100 : -100;
  const score = (v, bad, ok) => v === null ? null : v < bad ? 2 : v < ok ? 1 : 0, parts = { solid: score(solid, 25, 45), months: score(months, 1, 2.5), safety: score(safety, 0, 10) };
  const total = parts.solid + parts.months + (parts.safety ?? 1), year = s.history.slice(-12), eq = E.equity(s);
  // Debt against earnings, over the same twelve months. EBITDA is counted up to a full year
  const of = k => year.reduce((a, h) => a + h.pl[k], 0), ebitda = year.length ? of('ebitda') * 12 / year.length : 0, debt = s.b.loan - s.b.cash, paid = -(year.length ? of('interest') : 0);
  return { debt, ebitda, leverage: ebitda > 0 ? debt / ebitda : null, cover: paid > 0 ? of('ebit') / paid : null, level: total > 3 ? 'High' : total > 1 ? 'Medium' : 'Low', parts, solid, months, safety, breakEven: list.length && left > 0 ? fixed / (left / sales) : null, bills, roe: year.length && eq > 0 ? year.reduce((a, h) => a + h.pl.net, 0) / eq * 100 * 12 / year.length : null };
}

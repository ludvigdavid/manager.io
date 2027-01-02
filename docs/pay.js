// Salaries over the years. Each January the trade agrees on a raise, and so does the player. The prices of goods, rent and shoes follow, a little slower.
// own: the company's salaries, trade: what others pay, prices: everything else. All are 1 when a company starts. Pure functions.
import { COMPANY as C } from './company.js';

const r = Math.round, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ten = v => r(v / 100) * 100;
export const start = (at = 1) => ({ own: 1, trade: 1, prices: 1, at, last: null });
export const own = s => s?.pay?.own ?? 1, trade = s => s?.pay?.trade ?? 1, prices = s => s?.pay?.prices ?? 1;
/** A monthly wage with the raises so far, in whole hundreds. */
export const wage = (s, base) => own(s) === 1 ? base : ten(base * own(s));
export const worker = s => wage(s, C.worker.wage), rep = s => wage(s, C.rep.wage);
/** How much more a person gets done than when the company started: the methods get better every year. */
export const skill = s => s?.pay?.skill ?? 1;
/** What a wage here is made of: the salary before tax, and the employer's fees, pension and holiday on top. today: the salary in the money of the year the company started. */
export const made = (s, cost) => { const salary = ten(cost / C.worker.fees); return { salary, fees: cost - salary, today: ten(salary / prices(s)) }; };
/** What somebody on contract costs, from the wage of an employee. */
export const temp = one => ten(one * C.hire.temp);
/** A cost that follows the general prices. */
export const cost = (s, base) => prices(s) === 1 || !base ? base : base < 1000 ? r(base * prices(s)) : ten(base * prices(s));
/** What the trade raises salaries by this January, in percent: around 3, more in good times. */
export const agreed = s => clamp(r((C.inflation + (s.eco?.level || 0) * 1.5) * 10) / 10, C.inflation - 1.5, C.inflation + 1.5);
/** What the company raises them by: the trade's figure and the player's own choice on top. Never a cut. */
export const raise = s => Math.max(0, r((agreed(s) + s.strategy.raise) * 10) / 10);
/** What a bonus does to the work, as a share: more the larger it is and the closer it seems, nothing when nobody believes in it. id: a manager, or 'staff'. */
export function drive(s, id) {
  const b = s?.bonus; if (!b?.rule.cap || (id === 'staff' && !b.rule.all)) return 0; const x = (b.now || []).find(y => y.id === id);
  return b.rule.cap / 100 * C.bonus[id === 'staff' ? 'staff' : 'managers'] * (x ? x.score : 0.6);
}
/** How much a bonus bends what a manager suggests towards what it measures: 0 without one, 1 at 30%. */
export const pull = (s, id) => (s?.bonus?.rule.cap && !s.coach?.[id] ? Math.min(1, s.bonus.rule.cap / 30) : 0);
/** How the pay compares with what others pay, in percent. */
export const gap = s => (own(s) / trade(s) - 1) * 100;
/** How much people get done: a little more when they are well paid, less when they aren't. */
export const effort = s => clamp(1 + gap(s) * (gap(s) < 0 ? 0.02 : 0.008), 0.45, 1.06) * (1 + drive(s, 'staff'));
/** The chance in a month that someone leaves for a better paid job. */
export const quits = s => clamp((-gap(s) - 2) * C.quits, 0, 0.6);
/** The review itself, when January closes. */
export function review(s) {
  const t = agreed(s), mine = raise(s), up = r(t * 0.67 * 10) / 10;
  // Real raises are paid for by getting more done. Without it the work in a pair would grow dearer than everything else for as long as the company lives
  const to = s.pay.trade * (1 + t / 100) / (s.pay.prices * (1 + up / 100)), had = s.pay.skill ?? 1, skill = r(Math.max(had, Math.min(to, had * (1 + C.worker.learn))) * 10000) / 10000;
  s.pay = { ...s.pay, skill, own: s.pay.own * (1 + mine / 100), trade: s.pay.trade * (1 + t / 100), prices: s.pay.prices * (1 + up / 100), last: { m: s.month, own: mine, trade: t, prices: up } };
  return s.pay.last;
}

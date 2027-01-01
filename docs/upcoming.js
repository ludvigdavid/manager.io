// The fixed costs from now on, with what has already been decided: people who start or work their notice, lines bought or sold, a move, managers, a loan, a new model. Pure functions.
// Only decisions count. Raises, new prices and what may happen later are not in it.
import * as Lab from './lab.js';
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as St from './staff.js';
import * as P from './people.js';
import { fixedCosts } from './insights.js';
import { ordered } from './research.js';
import * as Cam from './campaigns.js';
import * as Mk from './markets.js';
import * as Ld from './lands.js';

export const SETTLED = 4; // months until everything decided today has taken effect. Staff have three months of notice
/** The company i months from now if nothing more is decided. For costs only. */
export function company(s, i) {
  const p = s.plan, months = s.model || (p.model ? C.model.months : 0), model = i < months ? months - i : 0; if (i <= 0) return s;
  const sold = p.lines < 0 ? E.sale(s).list : [], staff = Object.fromEntries(St.TEAMS.map(k => [k, St.outlook(s, k).list.filter(x => x.out === undefined || x.out >= s.month + i)]));
  return { ...s, month: s.month + i, place: p.place, lines: s.lines + p.lines, managers: { ...p.managers }, analyst: p.analyst ? s.analyst || {} : null, mna: p.mna ? s.mna || {} : null, rd: p.rd ? s.rd || {} : null, staff, workers: staff.workers.length, reps: staff.reps.length, model, b: { ...s.b, loan: s.b.loan + p.loan },
    markets: (s.markets || []).filter(x => x.id !== p.exit), plan: { ...p, model: false, loan: 0, lines: 0, exit: null },
    lineAssets: [...s.lineAssets.filter((_, j) => !sold.includes(j)), ...Array.from({ length: Math.max(0, p.lines) }, () => ({ left: C.line.cost, monthly: Math.round(C.line.cost / C.line.life) }))] };
}
/** The fixed costs of the month that is about to be closed, with what is paid once for decisions already made: a move, notice pay for managers who leave, campaigns, and countries you start in or leave. */
export function month(s) {
  const p = s.plan, gone = C.managers.reduce((a, x) => a + (P.leaves(s, x.id) ? E.role(s, x.id).wage * P.notice(s, x.id) : 0), 0) + (s.analyst && !p.analyst ? E.analystCost(s) * P.notice(s, 'analyst') : 0) + (s.mna && !p.mna ? E.mnaCost(s) * P.notice(s, 'mna') : 0) + (s.rd && !p.rd ? Lab.wage(s) * P.notice(s, 'rd') : 0) + ordered(s) + Cam.planned(s) + (p.enter ? Mk.entry(s, p.enter) : 0) + (p.exit ? Mk.closing(s, p.exit) : 0) + Ld.parting(s).reduce((a, x) => a + x.paid, 0);
  return Math.round(sum(fixedCosts(s)) + (p.place !== s.place ? C.move[p.place] || 0 : 0) + gone);
}
export const sum = l => l.reduce((a, x) => a + x[1], 0);
/** The fixed costs a month when all of it has taken effect. */
export const settled = s => sum(fixedCosts(company(s, SETTLED)));
/** Each cost: name, what it will be, what it is this month and the first month with the new amount (null when it stays the same). */
export function lines(s) {
  const l = Array.from({ length: SETTLED + 1 }, (_, i) => Object.fromEntries(fixedCosts(company(s, i)))), names = [...new Set(l.flatMap(x => Object.keys(x)))], end = l[SETTLED], near = (a, b) => Math.abs(a - b) <= Math.max(5, b * 0.002);
  return names.map(n => { const v = l.map(x => x[n] || 0), same = near(v[0], v[SETTLED]); return { name: n, v: end[n] || 0, now: v[0], from: same ? null : s.month + v.findIndex((_, i) => v.slice(i).every(x => near(x, v[SETTLED]))) }; });
}

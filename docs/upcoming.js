// The fixed costs from now on, with what has already been decided: people who start or work their notice, lines bought or sold, a move, managers, a loan, a new model. Pure functions.
// Only decisions count. Raises, new prices and what may happen later are not in it.
import * as Lab from './lab.js';
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as St from './staff.js';
import * as P from './people.js';
import { fixedCosts } from './insights.js';
import { ordered, budget } from './research.js';
import * as Ads from './ads.js';
import * as Dm from './demand.js';
import * as De from './deals.js';
import * as Cr from './credit.js';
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
    lineAssets: [...s.lineAssets.filter((_, j) => !sold.includes(j)), ...Array.from({ length: Math.max(0, p.lines) }, () => ({ left: E.lineCost(s), monthly: Math.round(E.lineWear(s)) }))] };
}
const near0 = x => Math.round(x.v) !== 0;
/** Every fixed cost that is booked when this month is closed, one row for each, in the order of the page. acc: the line in the income statement. once: paid this month only. deal: from an offer that has been accepted.
    Nobody has to guess: each row is worked out the same way as in the books. What can't be known before is in later(). */
export function bill(s) {
  const p = s.plan, out = [], add = (group, acc, name, v, sub = '', more = {}) => out.push({ group, acc, name, v: Math.round(v), sub, ...more }), each = (n, one) => `${n} at ${E.fmt(Math.round(one))}\u00a0kr`, one = (group, acc, name, v, sub = '', more = {}) => add(group, acc, name, v, sub, { once: true, ...more }), o = s.accepted && s.offer || {};
  // People
  for (const x of C.managers) if (s.managers?.[x.id] && !s.coach?.[x.id]) add('people', 'admin', E.role(s, x.id).name || x.name, E.role(s, x.id).wage);
  for (const [id, x] of P.beside(s)) add('people', 'admin', `New ${low(E.role(s, id).name || id)}, learning the job`, E.wageOf(s, id, x));
  add('people', 'admin', 'FP&A', E.analystCost(s)); add('people', 'admin', 'M&A manager', E.mnaCost(s)); add('people', 'admin', 'Head of R&D', Lab.wage(s)); add('people', 'admin', 'Researchers', Lab.crew(s), Lab.team(s) ? each(Lab.team(s), Lab.researcher(s)) : '');
  for (const mk of Mk.open(s)) add('people', 'officeAbroad', `Country manager, ${Mk.info(mk.id).name}`, Ld.wage(s, mk.id));
  const crew = St.wages(s, 'workers'), reps = St.wages(s, 'reps'), care = St.serving(s);
  add('people', 'work', 'Production staff', crew, s.workers ? each(s.workers, crew / s.workers) : ''); add('people', 'salesStaff', 'Sales team', reps, s.reps ? each(s.reps, reps / s.reps) : ''); add('people', 'service', 'Customer service', care.cost, care.people ? each(care.people, care.cost / care.people) : ''); add('people', 'admin', 'Your own pay', E.ownerCost(s));
  // Ads
  const paid = E.card(s); for (const c of Ads.running(paid)) add('ads', 'marketing', c.name, c.spend, paid === p.ads ? '' : 'The account doesn\u2019t hold for more'); for (const x of Cam.list(s)) if (Cam.of(x.id).monthly && s.month >= x.start && s.month < x.start + x.n) add('ads', 'marketing', Cam.of(x.id).name, x.fee, `${x.start + x.n - s.month} months left`);
  for (const mk of Mk.open(s)) add('ads', 'adsAbroad', `Ads in ${Mk.info(mk.id).in}`, mk.ads);
  // What runs until somebody stops it
  const report = (p.study?.demand || []).length && Dm.standing(s) ? Math.min(ordered(s), Dm.monthly(s, Dm.standing(s))) : 0;
  add('runs', 'admin', 'Demand report every month', report, report ? C.demand.kinds[Dm.standing(s)].name : ''); add('runs', 'admin', 'Following the competitors', budget(s)); for (const x of Lab.running(s)) if (x.end > s.month) add('runs', 'design', `R&D: ${Lab.name(x.key)}`, x.fee, `${x.end - s.month} months left`);
  if (s.rd) for (const k of Lab.planned(s).slice(0, Math.max(0, Lab.slots(s) - Lab.running(s).length))) add('runs', 'design', `R&D: ${Lab.name(k)}`, Lab.cost(s, k) / Lab.parse(k).c.n, `${Lab.parse(k).c.n} months`);
  if (s.model || p.model) add('runs', 'design', 'New model', E.modelCost(s) / C.model.months, `${s.model || C.model.months} months left`);
  // Premises and equipment
  const place = E.placeOf(s), old = E.repairs(s); add('rooms', 'rent', 'Premises', place.rent, place.name); add('rooms', 'lineRent', 'Rent for the lines', s.lines * E.lineRent(s), s.lines ? each(s.lines, E.lineRent(s)) : ''); add('rooms', 'lineRent', 'Repairs of old lines', old);
  add('rooms', 'admin', 'Bookkeeping', place.admin); add('rooms', 'admin', 'Office for the staff', E.officeCost(s) - place.admin, 'Grows with the number of people'); for (const mk of Mk.open(s)) add('rooms', 'officeAbroad', `Office in ${Mk.info(mk.id).in}`, Mk.office(s, mk.id));
  add('rooms', 'depreciation', 'Wear on equipment', s.lineAssets.reduce((a, x) => a + Math.min(x.left, x.monthly), 0), 'A cost, but no money leaves the account');
  if (o.id === 'machine') add('rooms', 'depreciation', 'Wear on the machine you said yes to', o.cost / C.line.life, '', { deal: true });
  add('bank', 'interest', 'Interest on the loan', s.b.loan * E.rate(s) / 12, s.b.loan ? `${E.dec(E.rate(s) * 100)}% a year` : '');
  // Paid once, for what has been decided
  one('once', 'admin', 'Studies you have ordered', ordered(s) - report); for (const id of Object.keys(p.camps || {})) if (!Cam.of(id).monthly) one('once', 'marketing', Cam.of(id).name, Cam.cost(s, id));
  if (p.place !== s.place) one('once', 'other', 'Moving to other premises', C.move[p.place] || 0); if (p.lines > 0) one('once', 'other', 'Another factory building', (E.halls(s.lines + p.lines) - E.halls(s.lines)) * E.hallOnce(s));
  for (const x of C.managers) if (P.leaves(s, x.id)) one('once', 'other', `Notice pay, ${low(E.role(s, x.id).name || x.name)}`, E.role(s, x.id).wage * P.notice(s, x.id));
  for (const [id, n, w] of [['analyst', 'FP&A', E.analystCost(s)], ['mna', 'M&A manager', E.mnaCost(s)], ['rd', 'head of R&D', Lab.wage(s)]]) if (s[id] && !p[id]) one('once', 'other', `Notice pay, ${n}`, w * P.notice(s, id));
  if (p.enter) one('once', 'officeAbroad', `Starting in ${Mk.info(p.enter).in}`, Mk.entry(s, p.enter)); if (p.exit) one('once', 'officeAbroad', `Leaving ${Mk.info(p.exit).in}`, Mk.closing(s, p.exit)); for (const x of Ld.parting(s)) one('once', 'officeAbroad', `Notice pay, ${x.n}`, x.paid);
  if (p.buy) { const v = De.find(s, p.buy); if (v) one('once', 'other', 'Joining the companies', De.joining(v), '', { buy: true }); }
  if (o.id === 'bulk') one('once', 'shipping', 'Boxes and labels for the large order', o.extra || 0, '', { deal: true }); if (o.id === 'fair') one('once', 'marketing', 'The trade fair', o.cost, '', { deal: true }); if (o.id === 'factoring') one('once', 'other', 'Selling the invoices', o.fee, '', { deal: true });
  const lack = o.id === 'prepay' ? Math.max(0, (o.min || 0) - E.capacity(E.bought(s))) : 0; if (lack) one('once', 'other', 'Pairs there is no room for', lack * E.materialCost(E.bought(s)), `${E.fmt(lack)} pairs of the smallest order`, { deal: true });
  return out.filter(near0);
}
const low = t => (/^[A-Z][A-Z&]/.test(t) ? t : t[0].toLowerCase() + t.slice(1));
export const GROUPS = { people: 'People', ads: 'Ads and marketing', runs: 'Runs until you stop it', rooms: 'Premises and equipment', bank: 'The bank', once: 'Paid once this month' };
/** What can't be known until the month is closed. */
export function later(s) {
  const l = []; if (s.bonus?.rule?.cap) l.push(['Bonuses', 'Depends on how the targets go']); if (s.model === 1) l.push(['The old model', 'What is left of it goes to an outlet at a loss']); if (Cr.insured(s)) l.push(['Credit insurance', 'A part of what shops buy on credit']);
  if (E.saving(s)) l.push(['Interest from the bank', `About ${E.fmt(E.saving(s))}\u00a0kr to you, on what is left in the account`]); else l.push(['Interest on the overdraft', s.b.cash < 0 ? 'On what the account is below zero when the month is closed' : 'Only if the account goes below zero']); l.push(['What nobody can plan', 'A shop that closes or gets too few pairs, or somebody who leaves']); return l;
}
/** What the pairs ordered or made this month cost. It follows the number of pairs and nothing else. rows: [name, pairs, price for one]. now: pairs and cost of those that can be sold this month. */
export function pairs(s) {
  const o = s.accepted && s.offer || {}, at = E.bought(s), n = Math.min(Math.max(s.plan.make, o.id === 'prepay' ? o.min || 0 : 0), E.capacity(at)), [own, more] = E.filler(s) ? E.split(s, n) : [n, 0], rows = [], here = [];
  if (own && !(E.buys(s) && E.supplier(s).lead)) here.push(0); if (more && !E.filler(s).lead) here.push(own ? 1 : 0); if (o.id === 'surplus') here.push((own ? 1 : 0) + (more ? 1 : 0));
  if (own) rows.push([E.buys(s) ? E.supplier(s).name : 'Material for what you make', own, E.materialCost(at)]); if (more) rows.push([E.filler(s).name, more, E.fillPrice(at)]); if (o.id === 'surplus') rows.push(['The lot you said yes to', o.units, o.price]);
  return { n: rows.reduce((a, x) => a + x[1], 0), rows, v: Math.round(rows.reduce((a, x) => a + x[1] * x[2], 0)), now: here.reduce((a, i) => [a[0] + rows[i][1], a[1] + rows[i][1] * rows[i][2]], [0, 0]) };
}
/** The fixed costs of the month that is about to be closed, with what is paid once for decisions already made. Without what comes from an accepted offer and a purchase. */
export const month = s => bill(s).reduce((a, x) => a + (x.deal || x.buy ? 0 : x.v), 0);
export const sum = l => l.reduce((a, x) => a + x[1], 0);
/** The fixed costs a month when all of it has taken effect. */
export const settled = s => sum(fixedCosts(company(s, SETTLED)));
/** Each cost: name, what it will be, what it is this month and the first month with the new amount (null when it stays the same). */
export function lines(s) {
  const l = Array.from({ length: SETTLED + 1 }, (_, i) => Object.fromEntries(fixedCosts(company(s, i)))), names = [...new Set(l.flatMap(x => Object.keys(x)))], end = l[SETTLED], near = (a, b) => Math.abs(a - b) <= Math.max(5, b * 0.002);
  return names.map(n => { const v = l.map(x => x[n] || 0), same = near(v[0], v[SETTLED]); return { name: n, v: end[n] || 0, now: v[0], from: same ? null : s.month + v.findIndex((_, i) => v.slice(i).every(x => near(x, v[SETTLED]))) }; });
}

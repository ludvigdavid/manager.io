// The yearly bonus. Each manager is judged on their own area, from the closed months of the year, against the budget and the owner's requirements.
// It is a cost month by month as the year goes, and is paid in January. Pure functions, except settle() which works on the state it is given.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Mk from './markets.js';
import * as B from './budget.js';
import * as Ads from './ads.js';
import * as St from './staff.js';
import * as Pay from './pay.js';

const r = Math.round, clamp = v => Math.min(1, Math.max(0, v)), pct = v => E.dec(v) + '%', sum = (l, f) => l.reduce((a, x) => a + f(x), 0);
export const start = () => ({ rule: { cap: 0, all: false }, base: {}, now: [], booked: 0, due: 0, last: null });
/** What each one is judged on, in words, before the year begins. */
export const RULES = {
  ceo: 'The EBT margin and the sales against the budget, and the solidity against your target.',
  cfo: 'The EBT margin against the budget, and the solidity against your target.',
  production: 'Orders delivered, and how little money is tied up in stock.',
  sales: 'Sales against the budget, and the gross margin you require, so that discounts alone don\u2019t pay.',
  marketing: 'What the ads left for each krona, after shoes and delivery.',
  staff: 'The EBT margin against the budget, the same for everyone.',
};
// from gives nothing, to gives all of it
const point = (name, v, from, to, show, want) => ({ name, value: show(v), want, score: clamp((v - from) / (to - from)) });
function parts(s, id, list) {
  const a = B.add(list.map(h => B.actual(h.pl))), from = list[0].m, to = list[list.length - 1].m, f = B.follow(s, from, to), plan = f && f.from === from && f.budget.sales > 0 ? f.budget : null, out = [];
  const margin = B.margin(a.l3 - sum(list, h => h.pl.bonus || 0), a.sales), goal = plan ? B.margin(plan.l3, plan.sales) : s.want.l3, ebt = () => a.sales && out.push(point('EBT margin', margin, goal - 5, goal + 1, pct, `${plan ? 'Budget' : 'Required'} ${pct(goal)}`));
  if (id === 'staff') ebt();
  if (id === 'cfo' || id === 'ceo') { ebt(); if (s.want.solidity) out.push(point('Solidity', E.solidity(list[list.length - 1].b), s.want.solidity - 12, s.want.solidity, pct, `Target ${pct(s.want.solidity)}`)); }
  if (id === 'production') {
    const want = sum(list, h => Mk.all(h).want), sold = sum(list, h => Mk.all(h).sold); if (want) out.push(point('Orders delivered', sold / want * 100, 86, 98, pct, 'Full bonus at 98%'));
    if (sold) out.push(point('Stock, in months of sales', sum(list, h => h.units) / sold, 1, 0.3, v => v.toFixed(1), 'Full bonus at 0.3'));
  }
  if (id === 'sales' || id === 'ceo') {
    const before = B.yearBefore(s, from, to), aim = plan ? plan.sales : before ? before * (1 + s.want.growth / 100) : 0;
    if (aim) out.push(point('Sales', a.sales / aim * 100, 88, 105, v => pct(v), plan ? 'Of the budget. Full bonus at 105%' : 'Of last year\u2019s sales with the growth you require. Full bonus at 105%'));
    if (a.sales && id === 'sales') out.push(point('Gross margin', B.margin(a.l1, a.sales), s.want.l1 - 6, s.want.l1 + 1, pct, `Required ${pct(s.want.l1)}`));
  }
  if (id === 'marketing') {
    const t = Ads.sum(list), left = a.sales ? (a.l1 + a.delivery) / a.sales : 0; if (t.spend > 0) out.push(point('Left for each krona of ads', t.sales * left / t.spend, 0.3, 1.1, v => v.toFixed(2) + '\u00a0kr', 'Full bonus at 1.10 kr'));
  }
  return out;
}
/** Everyone with a bonus this year and what it stands at, as it was booked when the last month closed. */
export const standing = s => s.bonus.now || [];
function judge(s, list) {
  const { rule, base } = s.bonus; if (!rule.cap || !list.length) return [];
  return Object.keys(base).filter(id => id !== 'staff' ? true : rule.all).map(id => {
    const x = parts(s, id, list), score = x.length ? sum(x, y => y.score) / x.length : 0, most = r(base[id] * rule.cap / 100);
    return { id, name: id === 'staff' ? 'The staff together' : E.role(s, id).name, parts: x, score, most, amount: r(most * score) };
  });
}
/** Called once a month before tax. now is the month being closed. Returns the change in what is owed. */
export function settle(s, now) {
  const b = s.bonus;
  if (s.month % 12 === 0 || !b.rule.cap) { b.rule = { cap: s.strategy.bonus, all: !!s.strategy.bonusAll }; }
  for (const id of Object.keys(b.base)) if (id !== 'staff' && !E.has(s, id)) delete b.base[id]; // whoever leaves during the year loses it
  if (!b.rule.cap) { b.base = {}; b.now = []; return 0; }
  for (const x of C.managers) if (E.has(s, x.id) && !s.people?.list[x.id]?.c) b.base[x.id] = (b.base[x.id] || 0) + E.role(s, x.id).wage;
  const staff = (s.workers - St.hired(s, 'workers')) * Pay.worker(s) + (s.reps - St.hired(s, 'reps')) * Pay.rep(s); if (b.rule.all && staff) b.base.staff = (b.base.staff || 0) + staff;
  const rows = judge(s, [...s.history.slice(s.month - s.month % 12), now]), total = sum(rows, x => x.amount), d = total - b.booked; b.booked = total; b.now = rows;
  if (s.month % 12 === 11) { b.last = { year: E.yearOf(s.month), cap: b.rule.cap, rows, total }; b.due = total; b.booked = 0; b.base = {}; b.now = []; }
  return d;
}

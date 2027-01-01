// Budget and the owner's requirements. Pure functions, no page code.
// The result is read in three levels, then tax:
//   1 Sales                     sales minus material                      = gross profit
//   2 Production and delivery   staff, lines, deliveries                  = profit after production
//   3 Overhead and financing    marketing, salaries, office               = EBITDA
//                               depreciation                              = EBIT
//                               interest                                  = EBT, profit before tax
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Mk from './markets.js';
import { strategic, choice } from './strategy.js';
import { fixedCosts } from './insights.js';
import { copy } from './copy.js';

// How each budget line is planned: the year's sales, a share of sales, or an amount per month.
export const LINES = {
  sales: { name: 'Sales', by: 'year', of: ['online', 'wholesale', 'abroad'] },
  material: { name: 'Material and goods', by: 'share', of: ['material', 'goodsAbroad'] },
  staff: { name: 'Production staff', by: 'month', of: ['making', 'idle'] },
  delivery: { name: 'Deliveries and returns', by: 'share', of: ['shipping', 'export'] },
  lines: { name: 'Production lines', by: 'month', of: ['lineRent'] },
  ads: { name: 'Marketing', by: 'month', of: ['marketing', 'adsAbroad'] },
  team: { name: 'Sales team and service', by: 'month', of: ['salesStaff', 'service'] },
  office: { name: 'Office and premises', by: 'month', of: ['admin', 'bonus', 'rent', 'officeAbroad'] },
  other: { name: 'Design and other', by: 'month', of: ['design', 'losses', 'other'] },
  wear: { name: 'Depreciation and disposals', by: 'month', of: ['depreciation', 'disposal', 'impairment', 'shares'] },
  interest: { name: 'Interest', by: 'month', of: ['interest'] },
};
export const LEVELS = [
  { id: 'l1', name: 'Sales', result: 'Gross profit', margin: 'Gross margin', lines: ['sales', 'material'], before: 'sales' },
  { id: 'l2', name: 'Production and delivery', result: 'Profit after production', margin: 'Margin after production', lines: ['staff', 'delivery', 'lines'], before: 'l1' },
  { id: 'l3', name: 'Overhead and financing', result: 'EBT (profit before tax)', margin: 'EBT margin', lines: ['ads', 'team', 'office', 'other', 'wear', 'interest'], sums: { other: 'ebitda', wear: 'ebit' }, before: 'l2' },
];
// What the owner requires at the start: margins in % of sales, growth in % from the year before.
export const SUMS = { ebitda: 'EBITDA', ebit: 'EBIT (operating profit)' }; // subtotals inside level 3
export const OWNERS = {
  easy: { l1: 70, l2: 40, l3: 4, growth: 5 },
  normal: { l1: 72, l2: 44, l3: 6, growth: 8 },
  hard: { l1: 73, l2: 45, l3: 8, growth: 10 },
};
const KEYS = Object.keys(LINES), r = Math.round;
export const margin = (part, sales) => (sales ? part / sales * 100 : 0);
export const last = b => b.year * 12 - 1;
const taxOn = (profit, loss) => r(Math.max(0, profit - loss) * E.TAX);

function results(x) {
  let sum = 0;
  for (const L of LEVELS) { for (const k of L.lines) { sum += x[k]; if (L.sums?.[k]) x[L.sums[k]] = sum; } x[L.id] = sum; }
  x.net = sum + x.tax;
  return x;
}
/** One month's or several months' income statement in budget lines. */
export function actual(pl) {
  const x = Object.fromEntries(KEYS.map(k => [k, LINES[k].of.reduce((a, acc) => a + (pl[acc] || 0), 0)]));
  x.tax = pl.tax;
  return results(x);
}
export const add = list => list.reduce((a, x) => { for (const k in x) a[k] = (a[k] || 0) + x[k]; return a; }, {});

/** The budget month by month. Sales follow the season, and rounding never loses a krona over the year. */
export function months(b) {
  const list = []; for (let m = b.from; m <= last(b); m++) list.push(m);
  const weight = list.reduce((a, m) => a + C.season[m % 12], 0);
  let seen = 0, placed = 0, profit = b.ytd;
  return list.map(m => {
    seen += C.season[m % 12];
    const upTo = r(b.plan.sales * seen / weight), x = { sales: upTo - placed }; placed = upTo;
    for (const k of KEYS) if (LINES[k].by === 'share') x[k] = -r(x.sales * b.plan[k] / 100); else if (LINES[k].by === 'month') x[k] = -b.plan[k];
    x.tax = 0; results(x);
    x.tax = taxOn(profit, b.loss) - taxOn(profit + x.l3, b.loss); profit += x.l3; x.net = x.l3 + x.tax;
    return { m, ...x };
  });
}
/** With the months before, when the budget was replaced during the year: they keep the one they had. */
export const whole = b => [...(b.past ? whole(b.past).filter(x => x.m < b.from) : []), ...months(b)];
const first = b => b.past ? Math.min(b.from, first(b.past)) : b.from;
export const total = b => { const t = add(months(b)); delete t.m; return t; };

/** Plays the rest of the year with today's plan, without chance. Only used to set the first requirements of a new company, never shown. */
export function project(s) {
  let t = copy(s); t.history = []; t.offer = null; t.accepted = false; t.reviews = []; t.budgets = {};
  const out = [], n = 12 - s.month % 12;
  for (let i = 0; i < n; i++) {
    const d = E.demand(t); t.plan.make = Math.max(0, Math.round((d.online + d.wholesale) * (1 + t.strategy.buffer / 100)) - t.units);
    t.over = false; t = E.step(t, { noise: false }); out.push(actual(t.history[t.history.length - 1].pl));
  }
  return out;
}
/** A budget to start from, with facts only: last year's result when there is one, otherwise the fixed costs as they are today and what
    material and delivery cost of an online sale. Then the sales are 0 until the player has made an estimate. */
export function newBudget(s, start = s.month) {
  const year = E.yearOf(s.month), old = s.budgets[year], from = old ? old.from : start, plan = {};
  const past = from % 12 === 0 && s.history.length >= from && from >= 12 ? add(s.history.slice(from - 12, from).map(h => actual(h.pl))) : null;
  const now = Object.fromEntries(fixedCosts(s)), get = (...k) => k.reduce((a, x) => a + (now[x] || 0), 0), price = E.shelfPrice(s);
  const today = { staff: get('Production staff'), lines: get('Production lines, rent'), wear: get('Wear on equipment'), ads: get('Marketing'), team: get('Sales team', 'Customer service'), office: get('Office and bookkeeping', 'Managers', 'FP&A', 'Premises'), other: 0, interest: get('Interest'), material: E.materialCost(s) / price * 100, delivery: choice(s, 'delivery').cost / price * 100 };
  const e = year === 1 && s.estimate; // the calculation the company was started with
  if (e) {
    const rev = e.online * s.plan.price + e.shops * r(s.plan.price * C.wholesaleShare), pct = v => r(v / rev * 10000) / 100;
    Object.assign(plan, today, { sales: old?.plan.sales || rev * 12, material: pct((e.online + e.shops) * E.materialCost(s)), delivery: pct(e.online * choice(s, 'delivery').cost) });
  } else for (const k of KEYS) {
    const by = LINES[k].by;
    plan[k] = by === 'year' ? (past ? r(past.sales / 10000) * 10000 : old?.plan.sales || 0) : by === 'share' ? r((past ? margin(-past[k], past.sales) : today[k]) * 2) / 2 : Math.max(0, r((past ? -past[k] / 12 : today[k]) / 1000)) * 1000;
  }
  s.budgets[year] = { year, from, ytd: old ? old.ytd : s.ytd, loss: old ? old.loss : s.loss, plan, auto: true, ...(old?.past ? { past: old.past } : {}) };
  return s.budgets[year];
}
/** The pairs the player counted on in a month: the estimate for an average month, moved by the season. Null after the first year. */
export const expected = (s, m) => (s.estimate && m < 12 ? r((s.estimate.online + s.estimate.shops) * C.season[m] * 12 / C.season.reduce((a, x) => a + x, 0)) : null);
/** Sales in the same months a year earlier, or null in the first year. */
export function yearBefore(s, from, to) {
  if (from < 12) return null;
  const h = s.history.slice(from - 12, to - 11);
  return h.length === to - from + 1 ? h.reduce((a, x) => a + x.pl.revenue, 0) : null;
}
const near = x => r(x * 10) / 10;
/** met, close (within two points) or missed. Compared as shown, with one decimal. */
export function judge(value, want) { const gap = near(near(value) - want); return { gap, state: gap >= 0 ? 'met' : gap >= -2 ? 'close' : 'missed' }; }

/** Result against budget for the months from..to that both cover. */
export function follow(s, from, to) {
  const b = s.budgets[E.yearOf(to)];
  if (!b) return null;
  const start = Math.max(from, first(b)); if (start > to) return null;
  return { b, from: start, to, actual: add(s.history.slice(start, to + 1).map(h => actual(h.pl))), budget: add(whole(b).filter(x => x.m >= start && x.m <= to)) };
}
function check(s, from, to, x) {
  const rows = LEVELS.map(L => ({ id: L.id, name: L.margin, value: margin(x[L.id], x.sales), want: s.want[L.id] }));
  const before = yearBefore(s, from, to);
  if (before) rows.push({ id: 'growth', name: 'Sales growth', value: margin(x.sales - before, before), want: s.want.growth });
  rows.push(...strategic(s, from, to));
  rows.forEach(y => Object.assign(y, judge(y.value, y.want)));
  return { rows, met: rows.filter(y => y.state === 'met').length, of: rows.length };
}
/** The owner's verdict on a whole year. */
export function review(s, m) {
  const from = m - m % 12, x = add(s.history.slice(from, m + 1).map(h => actual(h.pl)));
  return { year: E.yearOf(m), sales: x.sales, net: x.net, ...check(s, from, m, x) };
}
/** How the year stands so far. Null before the first closed month of the year. */
export function standing(s, m = s.month % 12 ? s.month - 1 : -1) {
  if (m < 0) return null;
  const from = m - m % 12;
  return check(s, from, m, add(s.history.slice(from, m + 1).map(h => actual(h.pl))));
}
/** How much cost a level has left before its margin falls below the requirement. Negative means too much cost. */
export const room = (x, id, want) => r(x[id] - x.sales * want / 100);

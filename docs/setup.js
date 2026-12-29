// Setting up the company: the vision and the starting choices. Pure functions, no page code.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as B from './budget.js';
import * as S from './strategy.js';
import * as M from './rivals.js';

const sales = (s, year) => s.history.slice((year - 1) * 12, year * 12).reduce((a, h) => a + h.pl.revenue, 0);
const upTo = (v, goal) => Math.max(0, Math.min(1, v / goal));

/* A vision says what the company should be after three years. Each has two aims that can be followed all the way,
   changes the owner's targets from the start, and suggests the choices that suit it. now() gives [value as text, share reached 0–1]. */
export const VISIONS = [
  { id: 'loved', icon: 'chat', name: 'Strong brand', note: 'Invest in quality and loyal customers. A high gross margin pays you back later.', risk: 'Medium', gain: 'Higher margins later', cash: 'Tight at first', suits: { position: 'premium', sales: 'online', money: 'mix' }, want: { satisfaction: 10, delivered: 2, l3: -1 },
    aims: [{ name: 'Customer satisfaction of 85', now: s => [`${Math.round(s.sat)} now`, upTo(Math.round(s.sat), 85)] }, { name: 'Reputation of 85', now: s => [`${Math.round(s.brand)} now`, upTo(Math.round(s.brand), 85)] }] },
  { id: 'big', icon: 'store', name: 'Market leader', note: 'Take market share fast, with borrowed money. Profit has to wait.', risk: 'High', gain: 'Company value', cash: 'Negative in growth', suits: { position: 'value', sales: 'both', money: 'bank' }, want: { growth: 10, solidity: -10, l3: -2 },
    aims: [{ name: 'Sell 60% more in year 3 than in year 1', now: s => { const a = sales(s, 1), b = sales(s, 3); return s.month <= 24 ? ['Counts from year 3', 0] : [`${Math.round(b / a * 100)}% of year 1 so far, 160% needed`, upTo(b, a * 1.6)]; } }, { name: 'Largest market share', now: s => { const p = M.position(s); return p ? [p.lead >= 1 ? 'Largest over the last 6 months' : `${Math.round(p.lead * 100)}% of the largest competitor\u2019s sales`, upTo(p.lead, 1)] : ['Counts after the first month', 0]; } }] },
  { id: 'solid', icon: 'shield', name: 'Solid and profitable', note: 'High margins, high solidity and no debt. Growth takes longer.', risk: 'Low', gain: 'Steady net profit', cash: 'Positive early', suits: { position: 'premium', sales: 'online', money: 'own' }, want: { solidity: 10, l3: 2, growth: -3 },
    aims: [{ name: 'A year with a 15% margin before tax', now: s => { const st = B.standing(s), v = [...s.reviews.map(x => x.rows.find(y => y.id === 'l3').value), ...(st && s.month % 12 > 5 ? [st.rows.find(y => y.id === 'l3').value] : [])]; const full = s.reviews.map(x => x.rows.find(y => y.id === 'l3').value); const best = full.length ? Math.max(...full) : null, top = v.length ? Math.max(...v) : 0; return [best === null ? 'Counts after a full year' : `Best year ${best.toFixed(1).replace('-', '\u2212')}%`, best !== null && best >= 15 ? 1 : Math.min(0.99, upTo(top, 15))]; } }, { name: 'No bank loan', now: s => [s.b.loan ? `${E.fmt(s.b.loan)} kr left` : 'No loan', s.b.loan ? Math.min(0.99, 1 - upTo(s.b.loan, 800000)) : 1] }] },
  { id: 'income', icon: 'coins', name: 'Steady dividends', note: 'A strong cash flow that pays you every year. The road to a cash cow.', risk: 'Medium', gain: 'Yearly dividend', cash: 'Has to stay positive', suits: { position: 'value', sales: 'online', money: 'mix' }, want: { l3: 1, growth: -4 }, strategy: { dividend: 50 },
    aims: [{ name: 'Dividends of 500 000 kr in total', now: s => [`${E.fmt(s.paidOut)} kr so far`, upTo(s.paidOut, 500000)] }, { name: 'Never use the overdraft', now: s => { const n = s.history.filter(h => h.b.cash < 0).length; return [n ? `Used in ${n} ${n > 1 ? 'months' : 'month'}` : 'Not used', n ? 0 : 1]; } }] },
];
export const vision = s => VISIONS.find(v => v.id === s.vision);
/** The aims of the vision with how far the company has come. */
export const progress = s => (vision(s)?.aims || []).map(a => { const [text, part] = a.now(s); return { name: a.name, text, part, met: part >= 1 }; });

export const DEFAULT = { position: 'value', sales: 'both', money: 'mix' };
export const pickOf = (setup, k) => C.setup[k].find(x => x.id === (setup?.[k] || DEFAULT[k]));

/** Changes a fresh company according to the choices. Called by newGame before the first budget is made. */
export function apply(s, setup = {}) {
  const pos = pickOf(setup, 'position'), way = pickOf(setup, 'sales'), money = pickOf(setup, 'money'), v = VISIONS.find(x => x.id === setup.vision), workers = pos.workers + (way.extraWorkers || 0);
  s.vision = v?.id || null; s.setup = { position: pos.id, sales: way.id, money: money.id };
  Object.assign(s.plan, { quality: pos.quality, price: pos.price, channels: [...way.channels], workers, reps: way.reps });
  Object.assign(s, { workers, reps: way.reps, retailers: way.retailers, awareness: way.awareness, brand: pos.brand, units: pos.units });
  s.strategy = { ...S.START, delivery: pos.delivery, terms: way.terms, ...(v?.strategy || {}) };
  s.stockLabour = s.units * E.labour();
  const b = s.b; b.loan = money.loan; b.cash += money.cash; b.inventory = s.units * E.unitCost(s);
  b.capital = b.cash + b.inventory + b.equipment - b.loan;
  const d = E.demand(s), need = Math.round(((d.online + d.wholesale) * (1 + s.strategy.buffer / 100) - s.units) / 10) * 10;
  s.plan.make = Math.max(0, Math.min(E.capacity(s), need));
}
/** Required margins start a little under what the starting plan gives on the first two levels. The rest comes from the difficulty and the vision. */
export function requirements(s) {
  const t = B.total(s.budgets[1]), slack = { easy: 5, normal: 2, hard: 1 }[s.level], add = vision(s)?.want || {};
  s.want.l1 = Math.round(B.margin(t.l1, t.sales) - slack); s.want.l2 = Math.round(B.margin(t.l2, t.sales) - slack);
  for (const k in add) s.want[k] = Math.max(1, Math.min(99, s.want[k] + add[k]));
}
/** The first year with the starting plan and no chance: margin before tax, and the month cash runs out if nothing changes. */
export function firstYear(s) {
  let t = structuredClone(s), sales = 0, pretax = 0, short = null;
  for (let i = 0; i < 12; i++) {
    const d = E.demand(t); t.plan.make = Math.max(0, Math.round((d.online + d.wholesale) * (1 + t.strategy.buffer / 100)) - t.units);
    t.over = false; t = E.step(t, { noise: false }); const h = t.history[t.history.length - 1];
    sales += h.pl.revenue; pretax += h.pl.pretax; if (short === null && h.b.cash < 0) short = i;
  }
  return { sales, margin: B.margin(pretax, sales), short };
}

// Setting up the company: the vision and the starting choices. Pure functions, no page code.
import { COMPANY as C } from './company.js';
import * as Ads from './ads.js';
import * as E from './engine.js';
import * as B from './budget.js';
import * as S from './strategy.js';
import * as M from './rivals.js';
import { fixedCosts } from './insights.js';
import * as Cl from './climate.js';

const sales = (s, year) => s.history.slice((year - 1) * 12, year * 12).reduce((a, h) => a + h.pl.revenue, 0);
const upTo = (v, goal) => Math.max(0, Math.min(1, v / goal));

/* A vision says what the company should be after three years. Each has two aims that can be followed all the way,
   changes the owner's targets from the start, and suggests the choices that suit it. now() gives [value as text, share reached 0–1]. */
export const VISIONS = [
  { id: 'loved', icon: 'chat', name: 'Strong brand', note: 'Invest in quality and loyal customers. A high gross margin pays you back later.', risk: 'Medium', gain: 'Higher margins later', cash: 'Tight at first', suits: { position: 'premium', sales: 'online', money: 'mix' }, want: { satisfaction: 10, delivered: 2, l3: -1 },
    aims: [{ name: 'Customer satisfaction of 85', now: s => [`${Math.round(s.sat)} now`, upTo(Math.round(s.sat), 85)] }, { name: 'Reputation of 85', now: s => [`${Math.round(s.brand)} now`, upTo(Math.round(s.brand), 85)] }] },
  { id: 'big', icon: 'store', name: 'Market leader', note: 'Take market share fast, with borrowed money. Profit has to wait.', risk: 'High', gain: 'Company value', cash: 'Negative in growth', suits: { position: 'value', sales: 'both', money: 'bank' }, want: { growth: 10, solidity: -10, l3: -2 },
    aims: [{ name: `Sell 60% more in FY${C.firstYear + 2} than in FY${C.firstYear}`, now: s => { const a = sales(s, 1), b = sales(s, 3); return s.month <= 24 ? [`Counts from ${E.fy(3)}`, 0] : [`${Math.round(b / a * 100)}% of year 1 so far, 160% needed`, upTo(b, a * 1.6)]; } }, { name: 'Largest market share', now: s => { const p = M.position(s); return p ? [p.lead >= 1 ? 'Largest over the last 6 months' : `${Math.round(p.lead * 100)}% of the largest competitor\u2019s sales`, upTo(p.lead, 1)] : ['Counts after the first month', 0]; } }] },
  { id: 'solid', icon: 'shield', name: 'Solid and profitable', note: 'High margins, high solidity and no debt. Growth takes longer.', risk: 'Low', gain: 'Steady net profit', cash: 'Positive early', suits: { position: 'premium', sales: 'online', money: 'own' }, want: { solidity: 10, l3: 2, growth: -3 },
    aims: [{ name: 'A year with a 15% margin before tax', now: s => { const st = B.standing(s), v = [...s.reviews.map(x => x.rows.find(y => y.id === 'l3').value), ...(st && s.month % 12 > 5 ? [st.rows.find(y => y.id === 'l3').value] : [])]; const full = s.reviews.map(x => x.rows.find(y => y.id === 'l3').value); const best = full.length ? Math.max(...full) : null, top = v.length ? Math.max(...v) : 0; return [best === null ? 'Counts after a full year' : `Best year ${E.dec(best)}%`, best !== null && best >= 15 ? 1 : Math.min(0.99, upTo(top, 15))]; } }, { name: 'No bank loan', now: s => [s.b.loan ? `${E.fmt(s.b.loan)} kr left` : 'No loan', s.b.loan ? Math.min(0.99, 1 - upTo(s.b.loan, 800000)) : 1] }] },
  { id: 'income', icon: 'coins', name: 'Steady dividends', note: 'A strong cash flow that pays you every year. The road to a cash cow.', risk: 'Medium', gain: 'Yearly dividend', cash: 'Has to stay positive', suits: { position: 'value', sales: 'online', money: 'mix' }, want: { l3: 1, growth: -4 }, strategy: { dividend: 50 },
    aims: [{ name: 'Dividends of 500 000 kr in total', now: s => [`${E.fmt(s.paidOut)} kr so far`, upTo(s.paidOut, 500000)] }, { name: 'Never use the overdraft', now: s => { const n = s.history.filter(h => h.b.cash < 0).length; return [n ? `Used in ${n} ${n > 1 ? 'months' : 'month'}` : 'Not used', n ? 0 : 1]; } }] },
];
export const vision = s => VISIONS.find(v => v.id === s.vision);
/** The aims of the vision with how far the company has come. */
export const progress = s => (vision(s)?.aims || []).map(a => { const [text, part] = a.now(s); return { name: a.name, text, part, met: part >= 1 }; });

export const DEFAULT = { place: 'factory', position: 'value', sales: 'both', money: 'mix' };
export const pickOf = (setup, k) => C.setup[k].find(x => x.id === (setup?.[k] || DEFAULT[k]));

/** Changes a fresh company according to the choices. Called by newGame before the first budget is made. */
export function apply(s, setup = {}) {
  const pos = pickOf(setup, 'position'), way = pickOf(setup, 'sales'), money = pickOf(setup, 'money'), v = VISIONS.find(x => x.id === setup.vision), workers = pos.workers + (way.extraWorkers || 0);
  if (setup.place === 'home') return fromHome(s, setup, pos, v);
  s.vision = v?.id || null; s.setup = { position: pos.id, sales: way.id, money: money.id };
  const go = setup.start, shops = way.id !== 'online'; // go: the player's own first budget
  Object.assign(s.plan, { quality: pos.quality, price: pos.price, ads: Ads.fromList(way.channels), workers, reps: way.reps });
  Object.assign(s, { workers, reps: way.reps, retailers: way.retailers, awareness: way.awareness, brand: 0 });
  s.strategy = { ...S.START, delivery: pos.delivery, terms: way.terms, ...(v?.strategy || {}) };
  const b = s.b; b.loan = money.loan; b.cash += money.cash;
  b.capital = b.cash + b.equipment - b.loan;
  if (!go) return;
  s.setup.start = structuredClone(go);
  s.workers = s.plan.workers = go.workers ?? workers; if (shops) s.reps = s.plan.reps = go.reps ?? way.reps;
  for (; s.lines < (go.lines || 1); s.lines++) { b.cash -= C.line.cost; b.equipment += C.line.cost; s.lineAssets.push({ left: C.line.cost, monthly: Math.round(C.line.cost / C.line.life) }); } // bought before the start
  if (go.channels) s.plan.ads = Ads.fromList(go.channels); if (go.service) s.strategy.service = go.service;
  const x = calc(s, go.online || 0, shops ? go.shops || 0 : 0);
  s.plan.price = go.price ?? (x.lowest ? Math.max(C.price.min, Math.min(C.price.max, Math.ceil(x.lowest / C.price.step) * C.price.step)) : pos.price);
  if (x.pairs) s.estimate = { online: x.online, shops: x.shops, price: s.plan.price, lowest: x.lowest, fixed: x.fixed };
}
/** The owner alone at home: no staff, equipment or loan, sales online only, and finished pairs from a supplier. */
function fromHome(s, setup, pos, v) {
  s.vision = v?.id || null; s.setup = { place: 'home', position: pos.id, sales: 'online', money: 'own', ...(setup.start && { start: structuredClone(setup.start) }) };
  s.place = 'home'; Object.assign(s.plan, { place: 'home', quality: pos.quality, price: setup.start?.price ?? pos.price, ads: { own: 1 }, workers: 0, reps: 0 });
  Object.assign(s, { workers: 0, reps: 0, retailers: 0, lines: 0, lineAssets: [], awareness: C.home.awareness, brand: 0 });
  s.strategy = { ...S.START, delivery: pos.delivery, ...(v?.strategy || {}), service: 'self' };
  Object.assign(s.b, { cash: C.home.cash[s.level], equipment: 0, loan: 0 }); s.b.capital = s.b.cash;
}
/** Cost-based pricing on the player's own estimate, for an average month. Shops pay a share of the price, so a pair sold to them carries less.
    lowest is the price that covers every cost at that volume. Nothing here says if the volume is realistic. */
export function calc(s, online, shops) {
  const pairs = online + shops, fixed = fixedCosts(s).reduce((a, x) => a + x[1], 0), material = E.materialCost(s), ship = S.choice(s, 'delivery').cost, full = online + shops * C.wholesaleShare;
  const cover = fixed + pairs * material + online * ship;
  return { online, shops, pairs, fixed, material, ship, full, cover, lowest: pairs ? Math.ceil(cover / full) : null };
}
/** What one average month gives at a price, and how many pairs it takes to cover the costs with the same mix. */
/** The price a pair needs. kind margin: v percent of sales is left as profit before tax. kind unit: each pair contributes v kronor on average after its variable costs.
    Null when no price is enough. Shops pay their share of the price, so it is spread over both kinds of sale. */
export function priceFor(x, kind, v) { if (!x.pairs) return null; const variable = x.cover - x.fixed, need = kind === 'unit' ? variable + v * x.pairs : v < 100 ? x.cover / (1 - v / 100) : null; return need === null ? null : Math.ceil(need / x.full - 1e-9); }
export function at(x, price) {
  const revenue = x.online * price + x.shops * Math.round(price * C.wholesaleShare), left = x.pairs ? (revenue - x.pairs * x.material - x.online * x.ship) / x.pairs : 0;
  return { revenue, left, profit: Math.round(left * x.pairs - x.fixed), even: left > 0 ? Math.ceil(x.fixed / left - 1e-9) : null };
}
const norms = new Map(); Cl.changed(() => norms.clear());
/** What the strategy itself asks for, whatever price the player has set. */
function norm(s) {
  if (!s.setup.start) { const t = B.add(B.project(s)); return [B.margin(t.l1, t.sales), B.margin(t.l2, t.sales)]; }
  const { start, ...setup } = s.setup, key = s.level + Object.values(setup);
  if (!norms.has(key)) norms.set(key, norm(E.newGame({ seed: 1, level: s.level, setup, climate: s.climate })));
  return norms.get(key);
}
/** Required margins start a little under what the starting plan gives on the first two levels. The rest comes from the difficulty and the vision. */
export function requirements(s) {
  const [l1, l2] = norm(s), slack = { easy: 5, normal: 2, hard: 1 }[s.level], add = vision(s)?.want || {};
  s.want.l1 = Math.round(l1 - slack); s.want.l2 = Math.round(l2 - slack);
  for (const k in add) s.want[k] = Math.max(1, Math.min(99, s.want[k] + add[k]));
}

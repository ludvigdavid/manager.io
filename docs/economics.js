// Economic figures measured in closed months: supply and demand, price elasticity, costs, returns. Nothing here looks ahead. Pure functions.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';

const sum = (list, f) => list.reduce((a, x) => a + f(x), 0), mean = (list, f) => sum(list, f) / list.length;
/** One month in the market for your shoes, in pairs. Supply is everything that could be sold: what was in stock and what came in. */
export function balance(h) {
  const supply = h.units + h.sold, demand = h.sold + h.missed;
  return { m: h.m, demand, supply, missed: h.missed, left: h.units, state: h.missed > demand * 0.02 ? 'short' : h.units > demand && h.units > 20 ? 'over' : 'even' };
}

const year = C.season.reduce((a, x) => a + x, 0) / 12;
/** Orders as they would be in an average month with a new model, so that months can be compared. One-off large orders are left out. */
const orders = h => (h.sold + h.missed - (h.bulk || 0)) / (C.season[h.m % 12] / year) / (h.fresh || 1) / (h.climate || 1);
const spent = h => -h.pl.marketing;
/** Months in a row with the same price and quality. Months with a promotion are left out, since they have another price. */
export function prices(s) {
  const runs = [];
  for (const h of s.history) {
    const r = runs[runs.length - 1];
    if (r && r.price === h.price && r.quality === h.quality) r.months.push(h); else runs.push({ price: h.price, quality: h.quality, months: [h] });
  }
  return runs.map(r => ({ ...r, months: r.months.filter(h => !h.promo || h.promo === 'none') })).filter(r => r.months.length);
}
/** Price elasticity of demand for each price change: the change in orders in percent for each percent the price changed, three months before against three months after.
    Both changes are counted from the middle, so a rise and an equal cut give the same answer. */
export function elasticities(s) {
  const runs = prices(s), out = [];
  for (let i = 1; i < runs.length; i++) {
    const a = runs[i - 1], b = runs[i]; if (a.quality !== b.quality) continue;
    const x = a.months.slice(-3), y = b.months.slice(0, 3), q0 = mean(x, orders), q1 = mean(y, orders), dp = (b.price - a.price) / ((a.price + b.price) / 2);
    if (Math.abs(dp) < 0.02 || Math.min(q0, q1) < 15) continue;
    const dq = (q1 - q0) / ((q0 + q1) / 2), e = -dq / dp;
    out.push({ m: b.months[0].m, from: a.price, to: b.price, before: q0, after: q1, e, months: y.length, ads: [mean(x, spent), mean(y, spent)], state: e <= 0 ? 'unclear' : e > 1.1 ? 'elastic' : e < 0.9 ? 'inelastic' : 'unit' });
  }
  return out;
}

/** Costs from the last three closed months. Variable costs follow each pair: shoes and delivery. The rest is there whatever is sold. */
export function costs(s) {
  const part = list => {
    const sold = sum(list, h => h.sold), rev = sum(list, h => h.pl.revenue), variable = -sum(list, h => h.pl.material + h.pl.shipping), ebit = sum(list, h => h.pl.ebit - h.pl.disposal), left = rev - variable, n = list.length || 1;
    return { sold, rev, variable, ebit, left, fixed: left - ebit, margin: rev ? left / rev * 100 : null, unit: sold ? left / sold : null, unitVariable: sold ? variable / sold : null, unitFixed: sold ? (left - ebit) / sold : null, average: sold ? (rev - ebit) / sold : null, perMonth: (left - ebit) / n };
  };
  const now = part(s.history.slice(-3)), sales = s.history.slice(-12).filter(h => h.sold).sort((a, b) => a.sold - b.sold), few = sales[0], many = sales[sales.length - 1];
  const scale = few && many.sold >= few.sold * 1.2 ? [few, many].map(h => ({ m: h.m, sold: h.sold, unitFixed: part([h]).unitFixed })) : null;
  // How many percent the operating profit moves when sales move one percent
  return { ...now, lever: now.ebit > 0 ? now.left / now.ebit : null, scale: scale && scale[1].unitFixed < scale[0].unitFixed ? scale : null };
}

/** Returns over the last twelve closed months, counted up to a full year. */
export function returns(s) {
  const list = s.history.slice(-12), eq = E.equity(s), b = s.b, assets = Math.max(0, b.cash) + b.receivables + b.inventory + b.equipment, capital = eq + b.loan + Math.max(0, -b.cash);
  const work = b.receivables + b.inventory - b.payables;
  if (!list.length) return { roe: null, roce: null, work, turn: null };
  const of = k => sum(list, h => h.pl[k]) * 12 / list.length, rev = of('revenue'), net = of('net'), stock = mean(list, h => (h.open.inventory + h.b.inventory) / 2);
  return { months: list.length, net, equity: eq, roe: eq > 0 ? net / eq * 100 : null, roce: capital > 0 ? of('ebit') / capital * 100 : null, ebit: of('ebit'), capital, work, stock, turn: stock > 0 ? -(of('material') + of('making')) / stock : null,
    // Return on equity = margin x how many times the assets are turned over x how much of them is financed by others
    parts: eq > 0 && rev ? { margin: net / rev * 100, turnover: rev / assets, lever: assets / eq } : null };
}

/** Diminishing returns: for each channel, the month you spent least and the month you spent most. Null when the extra clicks were not dearer. */
export function diminishing(s) {
  return C.channels.filter(c => c.ctr).map(c => {
    const list = s.history.slice(-12).flatMap(h => (h.ads || []).filter(x => x.id === c.id && x.spend && x.clicks)).sort((a, b) => a.spend - b.spend), a = list[0], b = list[list.length - 1];
    if (!a || b.spend < a.spend * 1.2 || b.clicks <= a.clicks) return null;
    const extra = (b.spend - a.spend) / (b.clicks - a.clicks); return extra > a.spend / a.clicks * 1.02 ? { id: c.id, name: c.name, low: a, high: b, first: a.spend / a.clicks, extra } : null;
  }).filter(Boolean);
}

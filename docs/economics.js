// Economic figures measured in closed months: supply and demand, price elasticity, costs, returns. Nothing here looks ahead. Pure functions.
import { single } from './stores.js';
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Mk from './markets.js';

const sum = (list, f) => list.reduce((a, x) => a + f(x), 0), mean = (list, f) => sum(list, f) / list.length;
/** One month in the market for your shoes, in pairs. Supply is everything that could be sold: what was in stock and what came in. */
export function balance(h) {
  const { sold, missed } = Mk.all(h), supply = h.units + sold, demand = sold + missed;
  return { m: h.m, demand, supply, missed, left: h.units, state: missed > demand * 0.02 ? 'short' : h.units > demand && h.units > 20 ? 'over' : 'even' };
}

const year = C.season.reduce((a, x) => a + x, 0) / 12;
/** Orders as they would be in an average month with a new model, so that months can be compared. One-off large orders are left out. */
const orders = h => (h.sold + h.missed - single(h)) / (C.season[h.m % 12] / year) / (h.fresh || 1) / (h.climate || 1);
const spent = h => -h.pl.marketing;
/** How many more could have ordered in month h than in month a, whatever the price: those who know the brand, regulars, clicks on ads and shops, each with its share of a's orders, and the reputation. */
function reach(h, a) {
  const by = (k, share) => share * (a[k] > 0 && h[k] !== undefined ? h[k] / a[k] : 1), all = Math.max(1, a.online + a.wholesale), back = a.again || 0, click = Math.min(a.online - back, (a.ads || []).reduce((n, x) => n + (x.orders || 0), 0)), ads = [h, a].map(y => (y.ads || []).reduce((n, x) => n + (x.clicks || 0), 0));
  const part = by('aware', (a.online - back - click) / all) + by('base', back / all) + by('shops', a.wholesale / all) + click / all * (ads[1] ? ads[0] / ads[1] : 1);
  return Math.max(0.1, part) * (43 + (h.stand ?? h.brand)) / (43 + (a.stand ?? a.brand));
}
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
    const x = a.months.slice(-3), y = b.months.slice(0, 3), base = x[x.length - 1], q0 = mean(x, h => orders(h) / reach(h, base)), q1 = mean(y, h => orders(h) / reach(h, base)), dp = (b.price - a.price) / ((a.price + b.price) / 2);
    if (Math.abs(dp) < 0.02 || Math.min(q0, q1) < 15) continue;
    const dq = (q1 - q0) / ((q0 + q1) / 2), e = -dq / dp;
    out.push({ m: b.months[0].m, from: a.price, to: b.price, before: q0, after: q1, e, months: y.length, ads: [mean(x, spent), mean(y, spent)], state: e <= 0 ? 'unclear' : e > 1.1 ? 'elastic' : e < 0.9 ? 'inelastic' : 'unit' });
  }
  return out;
}

/** Costs from the last three closed months. Variable costs follow each pair: shoes and delivery. The rest is there whatever is sold. */
/** all: every country counted, as in the reports. Otherwise only the home market, for advice about it. */
export function costs(s, all = false) {
  const part = months => {
    const list = months.map(h => (all ? { sold: Mk.all(h).sold, pl: h.pl } : { sold: h.sold, pl: Mk.home(h.pl) }));
    const sold = sum(list, h => h.sold), rev = sum(list, h => h.pl.revenue), variable = -sum(list, h => h.pl.material + h.pl.shipping + (all ? (h.pl.goodsAbroad || 0) + (h.pl.export || 0) : 0)), ebit = sum(list, h => h.pl.ebit - h.pl.odd), left = rev - variable, n = list.length || 1;
    return { sold, rev, variable, ebit, left, fixed: left - ebit, margin: rev ? left / rev * 100 : null, unit: sold ? left / sold : null, unitVariable: sold ? variable / sold : null, unitFixed: sold ? (left - ebit) / sold : null, average: sold ? (rev - ebit) / sold : null, perMonth: (left - ebit) / n };
  };
  const now = part(s.history.slice(-3)), sales = s.history.slice(-12).filter(h => h.sold).sort((a, b) => a.sold - b.sold), few = sales[0], many = sales[sales.length - 1];
  const scale = few && many.sold >= few.sold * 1.2 ? [few, many].map(h => ({ m: h.m, sold: all ? Mk.all(h).sold : h.sold, unitFixed: part([h]).unitFixed })) : null;
  // How many percent the operating profit moves when sales move one percent
  return { ...now, lever: now.ebit > 0 ? now.left / now.ebit : null, scale: scale && scale[1].unitFixed < scale[0].unitFixed ? scale : null };
}

/** Returns over the last twelve closed months, counted up to a full year. */
export function returns(s) {
  const list = s.history.slice(-12), eq = E.equity(s), b = s.b, assets = Math.max(0, b.cash) + b.receivables + b.inventory + b.equipment + b.goodwill + (b.shares || 0), capital = eq + b.loan + Math.max(0, -b.cash);
  const work = b.receivables + b.inventory - b.payables;
  if (!list.length) return { roe: null, roce: null, work, turn: null };
  const of = k => sum(list, h => h.pl[k]) * 12 / list.length, rev = of('revenue'), net = of('net'), stock = mean(list, h => (h.open.inventory + h.b.inventory) / 2);
  return { months: list.length, net, equity: eq, roe: eq > 0 ? net / eq * 100 : null, roce: capital > 0 ? of('ebit') / capital * 100 : null, ebit: of('ebit'), capital, work, stock, turn: stock > 0 ? -(of('material') + of('making')) / stock : null,
    // Return on equity = margin x how many times the assets are turned over x how much of them is financed by others
    parts: eq > 0 && assets > 0 && rev ? { margin: net / rev * 100, turnover: rev / assets, lever: assets / eq } : null };
}

/** The DuPont formula: return on equity as margin x asset turnover x equity multiplier, with return on assets on the way. The same net profit, months and closing balances as returns(), so the factors multiply to exactly that figure. */
export function dupont(s) {
  const of = v => { const x = returns(v).parts; return x && { ...x, roa: x.margin * x.turnover, roe: x.margin * x.turnover * x.lever }; }, now = of(s), n = s.history.length;
  if (!now) return null;
  // Against a year ago when both have a full year behind them, otherwise against three months ago once there is half a year to look at
  const back = n >= 24 ? 12 : n >= 9 ? 3 : 0, then = back ? of({ ...s, b: s.history[n - 1 - back].b, history: s.history.slice(0, n - back) }) : null;
  if (!then) return { now, then: null, back };
  // What each factor did to the return, averaged over every order they can change in, so the three add up to the whole change
  const K = ['margin', 'turnover', 'lever'], val = on => K.reduce((a, k) => a * (on.includes(k) ? now : then)[k], 1), by = {};
  for (const k of K) { const [a, b] = K.filter(x => x !== k); by[k] = (val([k]) - val([])) / 3 + (val([k, a]) - val([a])) / 6 + (val([k, b]) - val([b])) / 6 + (val(K) - val([a, b])) / 3; }
  return { now, then, back, by, change: now.roe - then.roe, most: K.slice().sort((a, b) => Math.abs(by[b]) - Math.abs(by[a]))[0] };
}

/** Diminishing returns: for each channel, the month you spent least and the month you spent most. Null when the extra clicks were not dearer. */
export function diminishing(s) {
  return C.channels.filter(c => c.ctr).map(c => {
    const list = s.history.slice(-12).flatMap(h => (h.ads || []).filter(x => x.id === c.id && x.spend && x.clicks)).sort((a, b) => a.spend - b.spend), a = list[0], b = list[list.length - 1];
    if (!a || b.spend < a.spend * 1.2 || b.clicks <= a.clicks) return null;
    const extra = (b.spend - a.spend) / (b.clicks - a.clicks); return extra > a.spend / a.clicks * 1.02 ? { id: c.id, name: c.name, low: a, high: b, first: a.spend / a.clicks, extra } : null;
  }).filter(Boolean);
}

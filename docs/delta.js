import { all } from './markets.js';
// How a figure changed. A percentage where it means something, otherwise the difference itself. Pure functions.
const PCT = { minimumFractionDigits: 0 };
const nf = n => Math.abs(Math.round(n)).toLocaleString('sv-SE', PCT).replace(/\s/g, '\u00a0');
/** Large amounts in few characters, where there is little room. */
const brief = d => (v => (v >= 1e9 ? `${(v / 1e9).toFixed(1)}B` : v >= 1e6 ? `${(v / 1e6).toFixed(v >= 1e8 ? 0 : 1)}M` : `${Math.round(v / 1000)}k`))(Math.abs(d));
/** unit: 'kr', 'pairs' or 'points' for figures that already are percentages. good: 1 when more is better, -1 when less is, 0 when neither.
    Null when there is nothing to compare with. */
export function change(now, was, { unit = 'kr', good = 1, short = false } = {}) {
  if (now === null || was === null || now === undefined || was === undefined || !isFinite(now) || !isFinite(was)) return null;
  const d = now - was, sign = d > 0 ? '+' : '\u2212', tail = unit === 'points' ? '\u00a0pts' : unit === 'kr' && !short ? '\u00a0kr' : '', share = was ? d / Math.abs(was) * 100 : 0;
  const diff = unit === 'points' || was <= 0 || now < 0 || Math.abs(share) >= 1000; // from nothing, from or to a loss: a percentage would mislead
  const size = unit === 'points' ? Math.abs(d).toFixed(1) : diff ? (short && Math.abs(d) >= 1e5 ? brief(d) : nf(d)) : Math.abs(share) < 9.95 ? Math.abs(share).toFixed(1) : nf(share), none = !+size.replace(/[\sMBk]/g, '');
  const dir = none ? 0 : Math.sign(d);
  return { dir, pct: !diff, text: none ? (diff ? '0' + tail : '0%') : sign + size + (diff ? tail : '%'), state: !dir || !good ? '' : dir === good ? 'up' : 'down' };
}
/** The closed month before h, and the same month a year earlier. */
export const before = (list, h) => ({ month: list.find(x => x.m === h.m - 1) || null, year: list.find(x => x.m === h.m - 12) || null });
/** The figures shown when a month is closed. */
export const FIGURES = [
  { id: 'revenue', name: 'Revenue', of: h => h.pl.revenue },
  { id: 'costs', name: 'Costs', of: h => h.pl.revenue - h.pl.pretax, good: -1 },
  { id: 'ebitda', name: 'EBITDA', of: h => h.pl.ebitda },
  { id: 'net', name: 'Net profit', of: h => h.pl.net },
  { id: 'margin', name: 'EBT margin', of: h => h.pl.revenue ? h.pl.pretax / h.pl.revenue * 100 : null, unit: 'points' },
  { id: 'want', name: 'Pairs ordered', of: h => all(h).want, unit: 'pairs' },
  { id: 'sold', name: 'Pairs sold', of: h => all(h).sold, unit: 'pairs' },
  { id: 'cash', name: 'Cash', of: h => h.b.cash },
];

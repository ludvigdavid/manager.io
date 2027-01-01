// Companies whose books were lost in 0.70.0 to 0.72.0, when shares were bought in a competitor that owed more than it owned. What the shares and the earlier profits stood at became nothing, or counted again from zero.
// Cash, stock, loans and debts were always right, so what is missing is what makes both sides of the balance sheet add up. Nothing is changed in a company with sound books.
import * as E from './engine.js';
import * as Sa from './shares.js';

const r = Math.round, HAVE = ['cash', 'receivables', 'inventory', 'equipment', 'goodwill', 'shares'], OWE = ['payables', 'taxDebt', 'bonusDebt', 'loan', 'capital'], add = (b, l) => l.reduce((a, k) => a + (b[k] || 0), 0), none = x => !Number.isFinite(x), even = b => { b.retained = add(b, HAVE) - add(b, OWE); };
/** A bonus counted on figures that were lost goes by the parts that are known. */
const bonus = rows => { for (const x of rows || []) { if (!none(x.score) && !none(x.amount)) continue; x.parts = x.parts.filter(p => !none(p.score)); x.score = x.parts.length ? x.parts.reduce((a, p) => a + p.score, 0) / x.parts.length : 0; x.amount = r(x.most * x.score); } };
const total = rows => rows.reduce((a, x) => a + (x.amount || 0), 0);

/** Until 0.72.5 the CFO counted customers of a bought company in every shop order too, so the letters named sums that were far too high. */
export const letters = s => { for (const x of s.mail || []) if (/By my sums it is worth about/.test(x.b?.[0])) { x.s = x.s.replace('would be worth', 'could be worth'); x.b = ['My first sums here were far too high, and so the price looked like a gift. Open the company to see what it costs and what I think now.']; } };
/** True when something had to be mended. */
export function repair(s) {
  const from = s.history.findIndex(h => none(h.b.retained) || none(h.b.shares) || none(h.pl.shares)); if (from < 0 && !none(s.b.retained) && !none(s.b.shares)) return false;
  for (const [id, x] of Object.entries(s.shares)) { const v = s.rivals.list.find(y => y.id === id); if (none(x.book)) x.book = v ? r(Sa.market(v) * x.own / 100) : 0; if (none(x.paid)) x.paid = x.book; if (x.year) x.year = x.year.map(n => (none(n) ? 0 : n)); }
  const held = Object.values(s.shares).reduce((a, x) => a + x.book, 0), gone = held - (s.b.shares || 0); s.b.shares = held; even(s.b);
  for (let i = Math.max(0, from); i < s.history.length; i++) {
    const h = s.history[i], was = s.history[i - 1]; h.b.shares = Math.max(0, (h.b.shares || 0) + gone); if (i === s.history.length - 1) h.b.shares = held; even(h.b);
    if (was) for (const k of ['shares', 'retained']) h.open[k] = was.b[k];
    h.pl.shares = 0; E.totals(h.pl); h.pl.shares = h.b.retained - h.open.retained - h.cf.dividend - h.pl.net; E.totals(h.pl);
    if (none(h.value)) h.value = i === s.history.length - 1 ? E.valuation(s) : was?.value ?? h.b.capital + h.b.retained;
    for (const x of h.group || []) if (none(x.book)) x.book = 0;
  }
  const year = s.history.slice(s.history.length - s.month % 12), taxed = l => l.reduce((a, h) => a + h.pl.pretax - (h.pl.impairment || 0) - h.pl.shares, 0);
  if (none(s.loss)) s.loss = Math.max(0, r(-taxed(s.history.slice(0, s.history.length - s.month % 12).slice(-12))));
  if (none(s.ytd) || from >= s.history.length - s.month % 12) s.ytd = s.month % 12 ? taxed(year) : 0; for (const k of ['taxYtd', 'taxDue']) if (none(s[k])) s[k] = 0;
  for (const b of Object.values(s.budgets)) { if (none(b.loss)) b.loss = s.loss; if (none(b.ytd)) b.ytd = 0; }
  const b = s.bonus; bonus(b.now); bonus(b.last?.rows); if (none(b.booked)) b.booked = b.now.length ? s.b.bonusDebt : 0; if (none(b.due)) b.due = s.b.bonusDebt; if (b.last && none(b.last.total)) b.last.total = total(b.last.rows);
  for (const x of s.reviews) for (const y of x.rows) if (none(y.value)) { const h = s.history.find(z => z.m === x.year * 12 - 1) || s.history.at(-1); y.value = y.id === 'solidity' ? (h.b.capital + h.b.retained) / Math.max(1, add(h.b, HAVE)) * 100 : y.want; y.gap = r((y.value - y.want) * 10) / 10; y.state = y.gap >= 0 ? 'met' : y.gap >= -2 ? 'close' : 'missed'; }
  for (const x of s.reviews) x.met = x.rows.filter(y => y.state === 'met').length;
  for (const k of ['loan', 'payout']) if (none(s.plan[k])) s.plan[k] = 0;
  return true;
}

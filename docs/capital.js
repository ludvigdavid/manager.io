// What the company's money costs: debt, equity and the two together. The CFO's advice is built on today's rates and closed months, and guesses nothing about sales.
import { buffer } from './cash.js';
import { kindOf } from './people.js';
import * as E from './engine.js';
import * as S from './strategy.js';
import { read } from './economy.js';
import { pull } from './pay.js';

/** base: what safe money gives. market: extra for owning companies at all. small: extra because a small company is harder to sell. beta: how much the business itself swings.
    strain: what a heavy debt adds, because a bad year could take the company from the owner. */
export const OWNER = { base: 0.025, market: 0.065, small: 0.04, strain: 0.2, from: 0.3, beta: { steady: 0.9, normal: 1.1, unsure: 1.4, shaky: 1.7 } };

/** Business risk, from how far sales can fall before the company makes a loss. */
export function business(s) {
  const v = S.risk(s).safety;
  return v === null ? { id: 'unsure', why: 'No month is closed yet' } : v < 0 ? { id: 'shaky', why: 'The company has made a loss over the last three months' } : v < 10 ? { id: 'unsure', why: 'Sales only have to fall a little before you make a loss' } : v < 25 ? { id: 'normal', why: 'There is some room before you make a loss' } : { id: 'steady', why: 'Sales can fall a lot before you make a loss' };
}
const year = (s, k) => { const h = s.history.slice(-12); return h.length ? h.reduce((a, x) => a + x.pl[k], 0) * 12 / h.length : 0; };
/** Interest lowers the tax only when there is a profit to pay tax on. */
export const saves = s => year(s, 'pretax') > 0 && s.loss < year(s, 'pretax');

/** The costs if the bank loan were this large and everything else as today. Costs are yearly, as shares. */
export function at(s, loan) {
  const own = E.equity(s), over = Math.max(0, -s.b.cash), debt = loan + over, tax = saves(s) ? E.TAX : 0, b = { ...s.b, loan, cash: s.b.cash + loan - s.b.loan };
  const bank = E.rate({ ...s, b }), rate = debt ? (loan * bank + over * E.OVERDRAFT_RATE) / debt : bank, share = debt / (debt + own), beta = OWNER.beta[business(s).id];
  const owner = OWNER.base + beta * (1 + (1 - tax) * debt / own) * OWNER.market + OWNER.small + OWNER.strain * Math.max(0, share - OWNER.from) ** 2 / (1 - share), after = rate * (1 - tax);
  return { loan, debt, share, bank, rate, after, owner, total: share * after + (1 - share) * owner, solidity: E.solidity(b), interest: debt * rate };
}
/** The mixes that are about as cheap as the cheapest, and what to do to get there. Null when there is no equity to weigh against. */
export function advice(s) {
  const own = E.equity(s); if (own <= 0) return null;
  const now = at(s, s.b.loan), ebit = year(s, 'ebit'), bank = E.loanCaps(s).bank, curve = [];
  for (let p = 0; p <= 70; p++) curve.push({ p, ...at(s, own * p / (100 - p)) });
  // The interest must be earned three times over, and the bank has its own limit
  const bears = x => x.interest * 3 <= Math.max(0, ebit), fits = curve.filter(x => !x.p || bears(x) && x.loan <= bank), best = fits.reduce((a, x) => x.total < a.total ? x : a);
  const near = fits.filter(x => x.total <= best.total + 0.001), low = near[0], high = near[near.length - 1], free = curve.reduce((a, x) => x.total < a.total ? x : a);
  const p = now.share * 100, to = p < low.p - 0.5 ? (kindOf(s, 'cfo') === 'bold' ? high : low) : p > high.p + 0.5 ? high : null, round = v => Math.round(v / 10000) * 10000;
  const want = to ? round(to.loan) - s.b.loan : 0, bills = S.risk(s).bills, spare = Math.max(0, Math.floor((s.b.cash - buffer(s).keep) / 10000) * 10000);
  const careful = kindOf(s, 'cfo') === 'cautious' || kindOf(s, 'cfo') !== 'bold' && pull(s, 'cfo') >= 0.5; // a bonus on solidity makes a loan look worse than it is
  const move = want < 0 ? -Math.min(-want, spare, s.b.loan) : want;
  return { now, low, high, best, to, curve, want, move, stop: free.p > high.p + 1 ? (bears(curve[Math.min(70, high.p + 1)]) ? 'bank' : 'cover') : null, idle: Math.max(0, s.b.cash - 3 * bills), act: !to || !want ? 'keep' : want < 0 ? (move ? 'repay' : 'short') : business(s).id === 'shaky' ? 'wait' : careful && s.b.loan ? 'keep' : ['falling', 'weak'].includes(read(s).id) ? 'cycle' : s.b.cash > 3 * bills + want ? 'idle' : 'borrow', next: to ? at(s, s.b.loan + move) : now, bills, ebit, saves: saves(s) };
}
/** Every way to borrow that exists in the game, by yearly rate, the cheapest first. */
export function sources(s) {
  const own = E.equity(s), now = own > 0 ? at(s, s.b.loan) : null, tax = saves(s) ? E.TAX : 0, owed = s.due.reduce((a, x) => a + x.amount, 0), fee = s.offer?.id === 'factoring' ? s.offer.fee / s.offer.amount : E.FACTORING, wait = owed ? s.due.reduce((a, x) => a + x.in * x.amount, 0) / owed : 1;
  const offer = s.offer?.id === 'prepay' ? s.offer.cut : 0, paidNow = s.materials.prepay || (E.buys(s) && !E.supplier(s).credit);
  const list = [
    { id: 'supplier', rate: offer ? offer / (1 - offer) * 12 : 0, offer, off: paidNow },
    { id: 'loan', rate: E.rate(s) }, { id: 'overdraft', rate: E.OVERDRAFT_RATE }, { id: 'invoices', rate: fee / (1 - fee) * 12 / Math.max(1, wait), wait, fee },
  ].map(x => ({ ...x, after: x.rate * (1 - tax) }));
  return list.map(x => ({ ...x, verdict: !now ? null : x.after > now.owner ? 'over' : x.after > now.total ? 'above' : 'below' })).sort((a, b) => a.rate - b.rate);
}

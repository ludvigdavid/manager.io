// Shops that pay later owe the company money, and some of them close before they have paid. How much one of them leaves behind, and the insurance against it. Pure functions.
import { COMPANY as C } from './company.js';
import * as Pay from './pay.js';
import * as Y from './economy.js';
import * as E from './engine.js';

const X = C.credit, r = Math.round, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const insured = s => !!s.strategy.insure;
/** The part of all unpaid invoices that one shop stands for: a large customer, or an ordinary one. With many shops each is a small part. */
export const part = (s, large) => clamp((large ? X.large : 1) / Math.max(1, s.retailers), large ? X.least : 0, X.most);
/** What the insurance costs of the sales on credit. Few shops and bad times make it dearer. */
export const rate = s => Math.min(X.top, (X.base + X.few / Math.max(1, s.retailers)) * clamp(Y.failing(s) / 0.02, 0.8, 1.6));
export const premium = (s, sales) => (insured(s) && sales > 0 ? Math.max(r(Pay.cost(s, X.fee)), r(sales * rate(s))) : 0);
/** Sales on credit in an ordinary month, from the last closed ones. */
export const sales = s => { const l = s.history.slice(-3); return l.length && E.onCredit(s) ? l.reduce((a, h) => a + h.pl.wholesale, 0) / l.length : 0; };
/** What the insurance would cost a month. */
export const price = s => premium({ ...s, strategy: { ...s.strategy, insure: true } }, sales(s));
/** What a shop that closes leaves unpaid. cover: what the insurance pays, if there was one when it happened. */
export function gone(s, large, luck) { const loss = r(s.b.receivables * Math.min(X.most, part(s, large) * luck)); return { loss, ...(insured(s) ? { cover: r(loss * X.cover) } : {}) }; }
export const coverText = x => x.cover ? ` The insurance pays ${E.fmt(x.cover)} kr of it in three months.` : '';
/** What the CFO thinks of it: worth having when one large shop could take half a month's profit and a tenth of the account. Null without a reason to say anything. */
export function advice(s) {
  if (insured(s) || !E.onCredit(s) || s.place === 'home' || s.history.length < 3 || s.b.receivables < X.small) return null;
  const l = s.history.slice(-6), profit = l.reduce((a, h) => a + h.pl.pretax - (h.pl.odd || 0), 0) / l.length, risk = s.b.receivables * Math.min(X.most, part(s, true) * 1.5), cost = price(s);
  if (risk < Math.max(cost * 5, profit * 0.5, s.b.cash * 0.1)) return null;
  return { risk, cost, owed: s.b.receivables, months: s.b.receivables / Math.max(1, sales(s)) };
}
/** Until 0.76 unpaid invoices were booked among the other costs. The mail from the estate still tells how much it was. */
export function named(s) {
  s.strategy.insure ??= false;
  for (const h of s.history) if (h.pl.losses === undefined) {
    const b = (s.mail || []).find(x => x.id === `${h.m}-news`)?.b?.[0] || '', x = b.match(/paid for ([\d\s\u00a0]+)\skr/) || b.match(/^([\d\s\u00a0]+)\skr of invoices/), n = Math.min(h.unpaid ?? (x ? +x[1].replace(/\D/g, '') : 0), Math.max(0, -h.pl.other));
    h.pl.losses = n ? -n : 0; h.pl.other += n; if (n) h.what = { losses: [[BROKE, -n]] }; delete h.unpaid;
  }
}
export const BROKE = 'Invoices a shop that closed never paid', PAID = 'Paid by the insurance', FEE = 'Credit insurance';

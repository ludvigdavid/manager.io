// The customer base: people who bought in your own online shop and may come back. Pure functions.
// Customers of the shops belong to the shops, so they are not counted here.
import { COMPANY as C } from './company.js';
const { rest, leave } = C.customers, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), tidy = x => Math.round(x * 100) / 100;

/** ready: may buy again now. rest: bought in the last months, oldest first, and don't need new shoes yet. */
export const none = () => ({ ready: 0, rest: Array(rest).fill(0) });
export const size = c => Math.round(c.ready + c.rest.reduce((a, x) => a + x, 0));
/** Orders from returning customers in an ordinary month, before season and price. */
export const returning = c => c.ready * C.customers.back;
/** Share of the waiting customers who go elsewhere in a month. The happier they are, the fewer. */
export const leaving = sat => clamp(leave.at60 - (sat - 60) * leave.point, leave.least, leave.most);

/** One month: fresh and again got their shoes, refused wanted to come back but the shelf was empty. */
export function pass(c, { fresh, again, refused, sat }) {
  const left = Math.max(0, c.ready - again - refused), gone = left * leaving(sat), angry = refused * leave.refused;
  return { base: { ready: tidy(left - gone + refused - angry + c.rest[0]), rest: [...c.rest.slice(1), fresh + again] }, lost: gone + angry };
}
/** For a company from before customers were counted: the base its online sales and satisfaction would have built. */
export function fromHistory(history) {
  let c = none();
  for (const h of history) { const again = Math.min(h.online / 2, returning(c)); c = pass(c, { fresh: h.online - again, again, refused: 0, sat: h.sat }).base; }
  c.rest = c.rest.map(tidy); return c;
}

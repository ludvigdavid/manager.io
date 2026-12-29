// Strategy: what the owner aims for, and the lasting choices that take the company there. Pure functions.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';

// Targets in %, except satisfaction which is points out of 100. 0 means no target.
export const TARGETS = {
  easy: { solidity: 30, satisfaction: 60, delivered: 90 },
  normal: { solidity: 35, satisfaction: 65, delivered: 93 },
  hard: { solidity: 40, satisfaction: 70, delivered: 95 },
};
export const START = { delivery: 'standard', service: 'self', terms: '30', buffer: 10, dividend: 0 };
export const choice = (s, k) => C[k].find(x => x.id === s.strategy[k]);

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** Where satisfaction is heading, and what adds to it or takes from it. */
export function satisfactionParts(s, fair, missedShare) {
  return [
    ['Starting point', 42],
    ['Delivery time', choice(s, 'delivery').sat],
    ['Customer service', choice(s, 'service').sat],
    ['Quality of the shoes', Math.round((E.quality(s).target - 38) / 42 * 14)],
    ['Price compared with what feels fair', Math.round(fair * 0.6)],
    ['Orders not delivered', -Math.round(missedShare * 70)],
  ];
}
export const satisfactionPull = (s, fair, missedShare) => clamp(satisfactionParts(s, fair, missedShare).reduce((a, x) => a + x[1], 0), 0, 100);

/** Dividend that can be paid next January: a share of last year's profit, held back by cash and by the solidity target. */
export function dividend(s, profit = s.lastYear) {
  const wish = Math.max(0, profit) * s.strategy.dividend / 100, t = s.want.solidity / 100;
  const assets = s.b.cash + s.b.receivables + s.b.inventory + s.b.equipment;
  const room = t < 1 ? (E.equity(s) - t * assets) / (1 - t) : 0;
  return Math.max(0, Math.floor(Math.min(wish, room, s.b.cash)));
}
export const delivered = list => { const want = list.reduce((a, h) => a + h.want, 0); return want ? list.reduce((a, h) => a + h.sold, 0) / want * 100 : 100; };

/** The strategic targets measured over the months from..to. Solidity and satisfaction are read at the end. */
export function strategic(s, from, to) {
  const list = s.history.slice(from, to + 1), h = list[list.length - 1];
  return [
    { id: 'solidity', name: 'Solidity', value: E.solidity(h.b), want: s.want.solidity },
    { id: 'satisfaction', name: 'Customer satisfaction', value: Math.round(h.sat), want: s.want.satisfaction, points: true },
    { id: 'delivered', name: 'Orders delivered', value: delivered(list), want: s.want.delivered },
  ];
}

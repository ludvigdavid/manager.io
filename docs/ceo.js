// The CEO: weighs what the other managers want against what the owner requires, picks the most important and decides when they disagree.
// The CEO sees the same closed months as everyone else and has no figures of their own, so the choice can be wrong, more often so when the style doesn't suit the times. Pure functions.
import * as P from './people.js';
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Mk from './markets.js';
import * as B from './budget.js';
import * as S from './strategy.js';
import * as I from './insights.js';
import * as Adv from './advice.js';
import * as Ads from './ads.js';

const r = Math.round, kr = n => E.fmt(n) + '\u00a0kr', pct = v => E.dec(v) + '%', of = (k, id) => C[k].find(x => x.id === id);
const bills = s => Math.max(1, I.fixedCosts(s).reduce((a, x) => a + (x[0] === 'Wear on equipment' ? 0 : x[1]), 0));
/** How many months of fixed costs each kind wants left in the account, and how many things they manage to drive in a month. */
const KEEP = { cautious: 1, balanced: 0, bold: 0 };
export const FOCUS = 3;

/** How far the last three months are from what the owner requires. Only targets that are missed, the furthest first, each measured in how much it matters. */
export function behind(s) {
  const l = s.history.slice(-3), h = l[l.length - 1]; if (!h) return [];
  const x = B.add(l.map(y => B.actual(y.pl))), from = l[0].m, before = l.length === 3 ? B.yearBefore(s, from, h.m) : null, out = [], sold = l.reduce((a, y) => a + y.sold, 0), want = l.reduce((a, y) => a + y.want, 0);
  const add = (id, name, value, goal, scale, show = pct) => { if (goal && value < goal - 0.5) out.push({ id, name, value: show(value), want: show(goal), size: (goal - value) / scale }); };
  if (x.sales) { add('l3', 'the EBT margin', B.margin(x.l3, x.sales), s.want.l3, 6); add('l1', 'the gross margin', B.margin(x.l1, x.sales), s.want.l1, 6); }
  if (before) add('growth', 'sales growth', (x.sales / before - 1) * 100, s.want.growth, 12);
  add('solidity', 'solidity', E.solidity(s.b), s.want.solidity, 12); add('satisfaction', 'customer satisfaction', r(h.sat), s.want.satisfaction, 12, v => String(r(v))); if (want) add('delivered', 'delivered orders', sold / want * 100, s.want.delivered, 8);
  return out.sort((a, b) => b.size - a.size);
}

const BASE = { exit: 70, loan: 100, dividend: 95, grow: 72, workers: 60, price: 62, follow: 58, model: 54, ads: 48, camp: 42, reps: 45, buffer: 40, lines: 40, fill: 57, supplier: 52, drop: 50, watch: 30, delivery: 35, service: 35, promo: 34, terms: 25, insure: 46 };
// Which targets a change helps, up and down
const HELPS = { exit: ['l3', 'solidity'], grow: ['growth', 'delivered'], priceUp: ['l3', 'l1'], priceDown: ['growth'], camp: ['growth'], adsUp: ['growth'], adsDown: ['l3'], workersUp: ['growth', 'delivered'], workersDown: ['l3'], repsUp: ['growth'], repsDown: ['l3'], model: ['growth', 'l3'], bufferUp: ['delivered'], bufferDown: ['l3', 'solidity'], follow: ['delivered'], fill: ['delivered', 'growth'], service: ['satisfaction'], delivery: ['satisfaction'], loanDown: ['solidity'], linesDown: ['l3', 'solidity'], promo: ['solidity'], dividend: ['solidity'] };

/** The changes that belong together: a larger place, its lines and the people for them are one decision. A loan that only pays for the others is none. */
export function bundle(done) {
  const out = [], grows = done.find(x => x.key === 'place') || done.find(x => x.key === 'lines' && x.to > x.from);
  for (const [i, x] of done.entries()) {
    if (x.fund) continue;
    const id = grows && ['production', 'ceo'].includes(x.who) && ['place', 'lines', 'workers'].includes(x.key) ? 'grow' : x.with || x.key, had = out.find(y => y.id === id);
    if (had) { had.items.push(i); had.cost += x.cost || 0; } else out.push({ id, who: x.who, items: [i], x, cost: Math.max(0, x.cost || 0) });
  }
  return out;
}
/** What the CEO says yes and no to, the most important first. limit is what everything together may cost with free rein. */
export function judge(s, done, { limit = Infinity, focus = Infinity, keep = null } = {}) {
  const kind = P.kindOf(s, 'ceo'), miss = behind(s), gap = id => miss.find(x => x.id === id), fixed = bills(s), tight = E.solidity(s.b) < s.want.solidity * { cautious: 1, balanced: 0.6, bold: 0 }[kind], loan = !tight ? Math.max(0, P.lends(s, E.loanLimit(s)) - s.b.loan - s.plan.loan) : 0, low = s.history[s.history.length - 1];
  const list = bundle(done).map(g => {
    const { x } = g, dir = typeof x.to === 'number' && typeof x.from === 'number' ? (x.to > x.from ? 'Up' : 'Down') : '', base = g.id.split('_')[0], helps = HELPS[base + dir] || HELPS[base] || [], aim = miss.find(y => helps.includes(y.id));
    return { ...g, dir, aim, score: BASE[base] + (aim ? 12 + 14 * Math.min(1, aim.size) : 0) };
  }).sort((a, b) => b.score - a.score);
  let left = Adv.afford(s) + s.plan.loan, used = 0, n = 0;
  for (const g of list) {
    const no = why => { g.no = why; }, after = left - g.cost + loan;
    if (g.id === 'loan' || g.id === 'dividend') { /* the bills come first */ }
    else if (n >= focus) no(`One thing at a time. I put ${['no', 'one', 'two', 'three', 'four'][focus] || focus} other things first this month.`);
    else if (g.cost > 0 && used + g.cost > limit) no(`It costs ${kr(g.cost)}${used ? `, and ${kr(used)} of the ${kr(limit)} you allow is taken` : `, and you allow ${kr(limit)}`}.`);
    else if (g.cost > 0 && after < (keep ?? KEEP[kind]) * fixed) no(`It costs ${kr(g.cost)}, and ${keep ? `you want ${keep} months of fixed costs left in the account` : KEEP[kind] ? 'I want a month of fixed costs left in the account' : 'the account can\u2019t carry that'}${loan ? '' : E.solidity(s.b) < s.want.solidity ? ' without a new loan, since the solidity is under your target' : ''}.`);
    else if (g.id === 'ads' && g.dir === 'Up' && low.missed > low.want * 0.05 && !list.some(y => ['grow', 'workers'].includes(y.id) && !y.no && y.dir !== 'Down')) no('We already turn customers away. More ads would only add to them.');
    else if (g.id === 'price' && g.dir === 'Down' && gap('l1') && !gap('growth') && kind !== 'bold') no(`You require a gross margin of ${gap('l1').want}, and we are at ${gap('l1').value}. A lower price takes us further away.`);
    if (g.no) continue;
    n++; used += g.cost; left -= g.cost;
  }
  return { list, used, miss, kind };
}

const show = (k, v) => ({ price: kr, ads: kr, loan: kr })[k]?.(v) ?? v;
/** What a decision is called. */
export function name(s, g) {
  const { from, to, key } = g.x, up = g.dir === 'Up', n = Math.abs(to - from), [kind, id] = g.id.split('_'), land = id && C.markets.find(x => x.id === id);
  if (kind === 'camp') return { tv: 'Run a campaign on TV', sponsor: 'Sponsor an athlete for a year', collab: 'Make a shoe together with a designer' }[id];
  if (land) return kind === 'exit' ? `Leave ${land.in}` : `${up ? 'Raise' : 'Lower'} the ${kind === 'ads' ? 'ads' : 'price'} in ${land.in} to ${kind === 'ads' ? kr(to) : Mk.money(id, to)}`;
  return {
    grow: () => key === 'place' ? to === 'factory' ? 'Start making the shoes ourselves' : `Move to a ${of('places', to).name.toLowerCase()}` : `Buy ${n > 1 ? `${n} production lines` : 'another production line'}`,
    lines: () => 'Sell a production line', workers: () => up ? `Hire ${n > 1 ? `${n} people` : 'one person'} in production` : `${n > 1 ? `${n} people` : 'One person'} fewer in production`,
    price: () => `${up ? 'Raise' : 'Lower'} the price to ${show(key, to)}`, ads: () => to ? `${up ? 'Raise' : 'Lower'} the ad budget to ${show(key, to)}` : 'Stop the ads', loan: () => up ? `Borrow ${kr(n)}` : `Pay back ${kr(n)} of the loan`,
    dividend: () => 'No dividend for now', follow: () => `Let the ${E.role(s, 'production').name.toLowerCase()} set the number of pairs`, model: () => 'Start on a new model', fill: () => 'Buy what we can\u2019t make', watch: () => 'Follow the competitors', supplier: () => `Buy from ${of('suppliers', to).name.toLowerCase()}`, drop: () => to === 'none' ? 'Send orders from our own stock' : 'Let the supplier send orders', reps: () => up ? 'Hire one more in the sales team' : 'One person fewer in the sales team',
    buffer: () => `${up ? 'A larger' : 'A smaller'} safety stock, ${to}%`, delivery: () => `Faster delivery: ${of('delivery', to).name.toLowerCase()}`, service: () => 'Start a customer service', promo: () => to === 'none' ? 'End the promotion' : 'Run a promotion', terms: () => 'Shorter payment terms for shops', insure: () => 'Insure what the shops owe us',
  }[g.id]();
}
/** Why the CEO puts it on the table: the target it helps, as the owner set it. */
export const because = g => g.aim ? `You require ${g.aim.want} in ${g.aim.name.replace(/^the /, '')}, and we are at ${g.aim.value}.` : '';

// The change each disagreement is about
const ABOUT = { ads: ['ads'], peak: ['ads'], grow: ['grow', 'workers', 'buffer'], reps: ['reps'], model: ['model'], price: ['price'], promo: ['promo'], terms: [] };
/** Where two managers want different things: whose side the CEO takes, and why. side is 0 or 1, as in the meeting. */
export function choose(s, split, list) {
  const kind = P.kindOf(s, 'ceo'), g = list.find(x => ABOUT[split.id]?.includes(x.id)), months = Math.max(0, Adv.afford(s)) / bills(s), miss = behind(s), grow = miss.find(x => x.id === 'growth'), safe = miss.find(x => x.id === 'solidity');
  const side = g ? (g.no ? 1 : 0) : months >= KEEP[kind] && !(safe && kind !== 'bold') ? 0 : 1;
  const money = `With the usual sales the account covers ${E.dec(months)} months of fixed costs after this month\u2019s bills`;
  return { side, why: g?.no ? g.no : side ? safe ? `The solidity is ${safe.value}, and you require ${safe.want}. That comes first.` : `${money}. I want more than that before we spend.` : g && because(g) ? because(g) : grow ? `You require growth of ${grow.want}, and we are at ${grow.value}.` : `${money}. That is enough for me.` };
}

/** How it went, in two sentences: the result against what the owner requires, and what held it back most. n is the number of closed months. */
export function headline(s, n = 1) {
  const l = s.history.slice(-n), x = B.add(l.map(h => B.actual(h.pl))), m = x.sales ? B.margin(x.l3, x.sales) : null, bad = I.findings(s, n)[0], good = I.works(s, n)[0], when = n > 1 ? `the last ${n} months` : E.monthName(l[0].m), ok = m !== null && m >= s.want.l3;
  return { title: x.l3 < 0 ? `We lost ${kr(-x.l3)} in ${when}` : m === null ? `Nothing was sold in ${when}` : ok ? `A good ${n > 1 ? 'period' : 'month'}: ${kr(x.l3)} before tax` : `${kr(x.l3)} before tax, less than you want`,
    text: `${m === null ? '' : `That is ${pct(m)} of sales, and you require ${s.want.l3}%. `}${bad ? `What costs us most: ${bad.title[0].toLowerCase()}${bad.title.slice(1)}.` : good ? `What went best: ${good[0][0].toLowerCase()}${good[0].slice(1)}.` : 'Nothing stands out.'}`, ok, finding: bad?.id || null };
}

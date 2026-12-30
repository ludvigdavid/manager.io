// When the owner loses patience: each employed manager carries out what they suggested in the meeting, within their own area, and reports back at the next one.
// They act on closed months like everyone else, so they can be wrong. Works on the state it is given; no page code.
import * as S from './strategy.js';
import * as Pay from './pay.js';
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Ads from './ads.js';
import * as Adv from './advice.js';
import * as Cap from './capital.js';
import * as I from './insights.js';
import * as M from './rivals.js';
import * as Meet from './meeting.js';

const r = Math.round, kr = n => E.fmt(n) + '\u00a0kr', of = (k, id) => C[k].find(x => x.id === id);
const next = (k, id, by = 1) => C[k][C[k].findIndex(x => x.id === id) + by];
const plan = (k, name, show, more = {}) => ({ name, get: s => s.plan[k], put: (s, v) => { s.plan[k] = v; }, show, edit: k, ...more });
const way = (k, name) => ({ name, get: s => s.strategy[k], put: (s, v) => { s.strategy[k] = v; }, show: v => of(k, v).short, edit: k });
/** Every decision a manager may take over, how to read it, set it and write it. later: it starts the month after. */
export const KEYS = {
  workers: plan('workers', 'Production staff', String, { later: true }), reps: plan('reps', 'Sales team', String, { later: true }),
  lines: { name: 'Production lines', get: s => s.lines + s.plan.lines, put: (s, v) => { s.plan.lines = v - s.lines; }, show: String, edit: 'lines', later: true },
  follow: { name: 'Number of pairs', get: s => !!s.plan.follow, put: (s, v) => { s.plan.follow = v; if (v) s.plan.make = E.followed(s); }, show: v => v ? 'Set by the manager' : 'Set by you', edit: 'make' },
  buffer: { name: 'Safety stock', get: s => s.strategy.buffer, put: (s, v) => { s.strategy.buffer = v; }, show: v => v + '%', edit: 'buffer' },
  price: plan('price', 'Price', kr), promo: plan('promo', 'Promotion', v => ({ none: 'None', members: '\u221210%', sale: '\u221225%' })[v]), model: plan('model', 'New model', v => v ? 'Starting' : 'None', { later: true }),
  terms: way('terms', 'Payment terms for shops'), service: way('service', 'Customer service'), delivery: way('delivery', 'Delivery time'),
  place: plan('place', 'Premises', v => of('places', v).name, { later: true }),
  dividend: { name: 'Dividend to you', get: s => s.strategy.dividend, put: (s, v) => { s.strategy.dividend = v; }, show: v => v ? v + '%' : 'None', edit: 'dividend' },
  loan: { name: 'Bank loan', get: s => s.b.loan + s.plan.loan, put: (s, v) => { s.plan.loan = v - s.b.loan; }, show: kr, edit: 'loan' },
  ads: { name: 'Ad spend', get: s => Ads.total(s.plan.ads), put: (s, v) => Ads.budget(s, v), show: kr, edit: 'channels' },
};
const bills = s => I.fixedCosts(s).reduce((a, x) => a + (x[0] === 'Wear on equipment' ? 0 : x[1]), 0);

/** Lets every manager act. Returns what was done; s.orders keeps it for the next meeting. */
export function mad(s) {
  if (s.orders?.m === s.month || !s.history.length) return s.orders || null;
  const list = Meet.agenda(s, 1), h = s.history[s.history.length - 1], done = [], held = [], notes = [], has = id => E.has(s, id), boss = has('cfo');
  const keep = { ads: structuredClone(s.plan.ads), total: s.plan.adTotal, make: s.plan.make };
  const said = (who, ...ids) => list.some(x => x.id === who && (x.bad.some(b => ids.includes(b.id)) || x.heard.some(v => ids.some(k => v.id === `${who}-${k}` || v.id.startsWith(`${who}-${k}-`)))));
  // What is left when this month's bills are paid, with what the bank still lends. The CFO wants a month of fixed costs on top
  const due = () => E.due(s), free = () => s.b.cash + s.plan.loan + Math.max(0, E.loanLimit(s) - s.b.loan - s.plan.loan) - due() - bills(s) - spent;
  let spent = 0;
  const set = (who, key, to, why, cost = 0) => {
    const k = KEYS[key], from = k.get(s); if (to === undefined || to === from || done.some(x => x.key === key)) return;
    if (cost > 0 && boss && who !== 'cfo' && free() < cost) { held.push({ who, key, to, why: `The CFO said no. It costs ${kr(cost)}${['workers', 'reps', 'service', 'ads'].includes(key) ? ' over three months' : ['lines', 'place'].includes(key) ? ' with the first three months' : ''}, and the account can\u2019t carry that.` }); return; }
    k.put(s, to); E.cleanPlan(s); const now = k.get(s); if (now === from) return;
    spent += Math.max(0, cost); done.push({ who, key, from, to: now, why });
  };
  const wage = n => n * 3;

  if (boss) {
    const need = due() + bills(s) - s.b.cash, room = E.loanLimit(s) - s.b.loan, a = Cap.advice(s);
    if (said('cfo', 'over', 'due', 'cash', 'overdraft')) {
      if (s.strategy.dividend) set('cfo', 'dividend', 0, 'The company needs the money more than you do right now.');
      if (need > 0 && room >= 10000) set('cfo', 'loan', s.b.loan + Math.min(room, Math.ceil(need / 10000) * 10000), `To cover the bills and one month of fixed costs. A loan costs ${(E.rate(s) * 100).toFixed(1)}%, the overdraft ${E.OVERDRAFT_RATE * 100}%.`);
      else if (need > 0) notes.push(['cfo', 'The bank won\u2019t lend more, so I can\u2019t bring in any money.']);
    } else if (a && ['repay', 'borrow'].includes(a.act) && a.move) set('cfo', 'loan', s.b.loan + a.move, a.move < 0 ? 'The money does more good as a smaller loan than in the account.' : 'A little more debt makes the money cheaper in total.');
    if (said('cfo', 'line') && !s.plan.lines) set('cfo', 'lines', s.lines - 1, 'We don\u2019t need them all, and a buyer pays for the oldest one.');
    if (said('cfo', 'spare')) notes.push(['cfo', 'We have spare cash. How much of it you take out is not for me to decide.']);
    if (said('cfo', 'managers')) notes.push(['cfo', 'I suggested fewer managers. For some reason nobody seconded it.']);
  }
  if (has('production')) {
    const out = said('production', 'missed', 'out'), peak = said('production', 'peak'), idle = said('production', 'idle'), pile = said('production', 'stock', 'pile', 'full'), now = E.expected(s, s.month + 1), most = E.buys(s) ? E.storage(s) : E.makes(s);
    if ((out || peak || pile) && !s.plan.follow) set('production', 'follow', true, 'I set the pairs from the orders and the season from now on.');
    const g = Adv.growth(s);
    if (g?.kind === 'grow') {
      set('production', g.next.key, g.next.to, 'We turned customers away, and the extra pairs more than pay for it.', g.next.once + wage(g.next.month));
      if (g.next.staff && done.some(x => x.key === 'lines')) set('production', 'workers', g.next.staff, 'Somebody has to run the new line.');
    } else if (g && ['season', 'costly', 'top'].includes(g.kind)) notes.push(['production', g.kind === 'season' ? 'We are at the limit, but only for the season. I leave the premises as they are.' : `${g.title}. I leave it as it is.`]);
    else if ((out || peak) && now > most) {
      if (E.buys(s)) notes.push(['production', `The storage holds ${E.fmt(most)} pairs, and next month may need more.`]);
      else {
        const one = E.output(s), full = lines => Math.ceil(Math.min(now, lines * C.line.capacity) / one), n = full(s.lines);
        if (n > s.workers) set('production', 'workers', n, 'So the lines we have can be used fully.', wage((n - s.workers) * Pay.worker(s)));
        else if (s.lines + s.plan.lines < Adv.MOST_LINES && now > s.lines * C.line.capacity * 1.1) { set('production', 'lines', s.lines + 1, 'The lines we have are full.', C.line.cost + C.line.rent); if (done.some(x => x.key === 'lines')) set('production', 'workers', full(s.lines + 1), 'Somebody has to run the new line.', wage((full(s.lines + 1) - s.workers) * Pay.worker(s))); }
      }
    } else if (out && s.strategy.buffer < 50) set('production', 'buffer', Math.min(50, s.strategy.buffer + 10), 'So we don\u2019t run out again.', r(now * 0.1) * E.materialCost(s));
    else if (idle && !out && !peak) set('production', 'workers', Math.max(1, Math.min(s.workers, Math.ceil(E.expected(s) * 1.1 / E.output(s)))), 'We are paid for hours we don\u2019t use.');
    else if (pile && s.strategy.buffer > 0) set('production', 'buffer', Math.max(0, s.strategy.buffer - 10), 'We have more than enough on the shelves.');
  }
  if (has('sales')) {
    if (said('sales', 'room') || said('sales', 'lost') && s.retailers > E.retailerRoom(s.reps, true)) set('sales', 'reps', s.plan.reps + 1, 'So somebody visits the shops we have.', wage(Pay.rep(s)));
    else if (said('sales', 'team') && s.plan.reps > 1) set('sales', 'reps', s.plan.reps - 1, 'The team costs more than the shops bring in.');
    if (said('sales', 'late')) set('sales', 'terms', next('terms', s.strategy.terms, -1)?.id, 'We lose less if a shop closes.');
    const near = s.rivals.list.filter(v => !v.closed && v.quality === s.plan.quality), avg = near.length ? near.reduce((a, v) => a + M.shelf(v), 0) / near.length : 0, step = v => r(v / C.price.step) * C.price.step, dear = said('sales', 'price', 'dear'), cheap = said('sales', 'cheap');
    if (dear || cheap) {
      if (E.locked(s)) notes.push(['sales', `I would change the price, but the price list holds until ${E.monthName(s.held.until)}.`]);
      else set('sales', 'price', step(dear ? Math.max(s.plan.price * 0.85, Math.min(s.plan.price * 0.93, avg ? avg * 1.08 : Infinity)) : Math.min(s.plan.price * 1.12, avg * 0.95)), dear ? 'We are too dear for the reputation we have.' : 'We are cheaper than the others and still sell out.');
    }
    if (said('sales', 'model', 'old') && !s.model) set('sales', 'model', true, `Ready in ${C.model.months} months.`, E.modelCost(s));
    if (said('sales', 'sat')) {
      if (s.strategy.service === 'self' && s.plan.place !== 'home') set('sales', 'service', 'desk', 'Somebody has to answer the customers.', wage(S.options(s, 'service').find(x => x.id === 'desk').cost));
      else { const d = next('delivery', s.strategy.delivery); if (d) set('sales', 'delivery', d.id, 'Customers don\u2019t like to wait.', wage(h.online * (d.cost - of('delivery', s.strategy.delivery).cost))); }
    }
  }
  if (has('marketing')) {
    const b = Adv.adBudget(s), was = Ads.total(s.plan.ads);
    if (b && b.act !== 'none' && b.to !== was) set('marketing', 'ads', b.to, b.to > was ? 'The ads pay for themselves, so there is more to win.' : 'The last kronor gave too little back.', b.to > was ? wage(b.to - was) : 0);
    if (said('marketing', 'promo') && s.plan.promo !== 'none') set('marketing', 'promo', 'none', 'The promotion gave away more than it brought in.');
  }
  const seller = has('marketing') ? 'marketing' : has('sales') ? 'sales' : null;
  if (seller && said('production', 'stock', 'pile') && s.plan.promo === 'none') set(seller, 'promo', 'members', 'It moves some of the shoes that stand on the shelves.');
  if (s.plan.follow) s.plan.make = E.followed(s);
  E.cleanPlan(s); s.mad = (s.mad || 0) + 1;
  if (s.orders && s.orders.told === s.month) s.reported = s.orders;
  return s.orders = { m: s.month, n: s.mad, by: list.map(x => ({ id: x.id, name: x.name, icon: x.icon })), done, held, notes, keep };
}

/** Takes everything back that still is as the managers left it. */
export function undo(s) {
  const o = s.orders; if (o?.m !== s.month) return;
  for (const x of o.done.slice().reverse()) { if (KEYS[x.key].get(s) !== x.to) continue; if (x.key === 'ads') { s.plan.ads = o.keep.ads; s.plan.adTotal = o.keep.total; } else KEYS[x.key].put(s, x.from); if (x.key === 'follow') s.plan.make = o.keep.make; }
  o.undone = true; o.done = []; E.cleanPlan(s); if (s.plan.follow) s.plan.make = E.followed(s);
}
/** Just before the month closes: what the player changed after the managers did. */
export function settle(s) { if (s.orders?.m === s.month) for (const x of s.orders.done) { const v = KEYS[x.key].get(s); if (v !== x.to) x.now = v; } }

const share = h => h.want ? h.sold / h.want * 100 : null, pct = v => r(v) + '%';
/** The figure each kind of change should have moved. up: more is better. */
const PROOF = {
  production: x => x.some(y => y.key === 'workers' && y.to < y.from) ? { name: 'Idle time', of: h => -h.pl.idle, show: kr, up: false } : { name: 'Orders delivered', of: share, show: pct, up: true },
  sales: x => x.some(y => ['service', 'delivery'].includes(y.key)) ? { name: 'Customer satisfaction', of: h => r(h.sat), show: String, up: true } : x.some(y => y.key === 'terms') ? { name: 'Owed by shops', of: h => h.b.receivables, show: kr, up: false } : { name: 'Pairs ordered by customers', of: h => h.want, show: E.fmt, up: true },
  marketing: x => x.some(y => y.key === 'ads') ? { name: 'Sales for each krona of ads', of: h => h.ads ? Ads.sum([h]).roas : null, show: v => v.toFixed(1) + '\u00a0kr', up: true } : { name: 'Pairs sold online', of: h => h.online, show: E.fmt, up: true },
  cfo: () => ({ name: 'In the bank', of: h => h.b.cash, show: kr, up: true }),
};
/** What the managers report about the last time you got mad, or null. One meeting month long. */
export function report(s) {
  const o = [s.orders, s.reported].find(x => x && x.m < s.month && !x.undone && (x.told === undefined || x.told === s.month)); if (!o) return null;
  const was = s.history.find(h => h.m === o.m - 1), now = s.history.find(h => h.m === o.m); if (!was || !now) return null;
  const by = o.by.map(w => {
    const list = o.done.filter(x => x.who === w.id), kept = list.filter(x => x.now === undefined), quick = kept.filter(x => !KEYS[x.key].later && !(x.key === 'loan' && x.to < x.from)), out = { ...w, list, notes: o.held.filter(x => x.who === w.id) };
    if (!kept.length) return out;
    if (!quick.length) return { ...out, wait: true };
    const p = PROOF[w.id](quick), a = p.of(was), b = p.of(now); if (a === null || b === null) return out;
    const same = p.show(a) === p.show(b), better = b > a === p.up; return { ...out, proof: { name: p.name, from: p.show(a), to: p.show(b), better: same ? null : better } };
  }).filter(x => x.list.length || x.notes.length);
  return { order: o, by, month: o.m, ebt: [was.pl.pretax, now.pl.pretax] };
}
export const told = s => { const x = report(s); if (x) x.order.told = s.month; };

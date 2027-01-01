// When would another manager earn their wage? Who asks for it, what it would give and whether there is money for it. From closed months and today's costs. Pure functions.
import * as P from './people.js';
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Mk from './markets.js';
import * as Adv from './advice.js';
import * as Ads from './ads.js';
import * as Pay from './pay.js';
import { help, guess } from './coach.js';
import { fixedCosts } from './insights.js';

const r = Math.round, kr = n => E.fmt(n) + '\u00a0kr', mean = (l, f) => l.reduce((a, x) => a + f(x), 0) / l.length, round = n => r(n / 1000) * 1000;
const info = id => C.managers.find(x => x.id === id), bills = s => fixedCosts(s).reduce((a, x) => a + (x[0] === 'Wear on equipment' ? 0 : x[1]), 0);
/** What the manager adds in an ordinary month, in parts that can be counted. For one who is employed: what they add now. */
export function gives(s, id) {
  const l = s.history.slice(-3), u = Adv.normal(s); if (!u || s.place === 'home') return null;
  const left = Math.max(0, u.left), m = E.role(s, id), full = mean(l, h => Mk.all(h).missed) > u.want * 0.05, parts = [], add = (name, n) => { if (n > 0) parts.push([name, r(n)]); };
  if (id === 'production') {
    add(m.saving ? 'A lower price from the supplier' : 'Less wasted material', Math.min(u.want, E.flow(s)) * E.materialCost(s) * (m.saving || m.waste || 0));
    if (m.output && full) add('More made by the same staff', s.workers * m.output / C.worker.output * Pay.worker(s));
    if (!E.has(s, id) && E.drop(s) !== 'all') add('Orders missed although there was room for more pairs', mean(l, h => Math.min(Mk.all(h).missed, Math.max(0, (h.can ?? h.made) - h.made))) * left * 0.6);
  }
  if (id === 'sales') {
    const each = Math.max(0, s.plan.price * C.wholesaleShare - E.materialCost(s)), n = mean(l, h => h.wholesale - (h.bulk ? 0 : 0)), tight = s.reps && s.retailers > E.retailerRoom(s.reps, false) * 0.9;
    if (!full) { add('Each shop orders more', n * (info(id).lift - 1) * each); if (tight || E.has(s, id)) add('Room for more shops', n * (info(id).room - 1) * each * 0.8); }
  }
  if (id === 'marketing' && !full) { const t = Ads.sum(l.filter(h => h.ads)), ads = Ads.total(s.plan.ads); add('The ads reach further', Math.min(ads, t.orders / l.length * left) * (info(id).power - 1)); }
  if (id === 'cfo') add('Cheaper loans', s.b.loan * info(id).rate / 12);
  if (id === 'ceo') for (const x of C.managers) if (x.id !== 'ceo' && E.has(s, x.id)) { const g = gives(s, x.id); if (g) add(`More from the ${E.role(s, x.id).name === 'CFO' ? 'CFO' : E.role(s, x.id).name.toLowerCase()}`, g.sum * info(id).lead); }
  return { parts, sum: parts.reduce((a, x) => a + x[1], 0) };
}
/** Who would ask for it: the nearest one employed, or the advisor when there is one. */
const asker = (s, id) => ASKS[id].find(x => E.has(s, x)) || (help(s) === 'learn' ? 'advisor' : null);
/** One manager who isn't employed: what they would add, their wage and what is left of it. can: there is money for the first months. */
export function worth(s, id) {
  if (E.has(s, id) || s.plan.managers[id] || s.plan.place === 'home') return null;
  const g = gives(s, id); if (!g) return null; const wage = E.role(s, id).wage, sum = r(g.sum * guess(s, asker(s, id) || id)), net = sum - wage;
  return { id, ...g, sum, wage, net, left: Adv.afford(s, Adv.booked(s), wage), can: Adv.afford(s, Adv.booked(s), wage) > bills(s) };
}
const ASKS = { sales: ['marketing', 'production', 'cfo'], marketing: ['sales', 'production', 'cfo'], production: ['sales', 'marketing', 'cfo'], ceo: ['cfo', 'sales', 'marketing', 'production'], cfo: ['sales', 'marketing', 'production'] };
const WHY = {
  sales: { marketing: 'The shops take too much of my time.', production: 'The shops call me about everything, and I have pairs to order.', cfo: 'Nobody looks after the shops full time.' },
  marketing: { sales: 'I look after the shops and guess at the ads.', production: 'Nobody checks what the ads give.', cfo: 'We spend a lot on ads, and nobody steers them.' },
  production: { sales: 'I sell shoes that I can\u2019t be sure are there.', marketing: 'My ads bring orders, but nobody makes sure there are enough shoes.', cfo: 'Nobody watches the stock full time.' },
  ceo: { cfo: 'We pull in different directions, and everything ends up on your desk.', sales: 'We pull in different directions.', marketing: 'We pull in different directions.', production: 'We pull in different directions.' },
  cfo: { sales: 'I sell, but I can\u2019t tell you what we earn on it.', marketing: 'I know what the ads cost, but not what we can afford.', production: 'I know what we buy, but not what we can afford.' },
};
const ALONE = { sales: 'Nobody looks after the shops full time.', marketing: 'Nobody checks what the ads give.', production: 'Nobody watches the stock full time.', ceo: 'The managers pull in different directions, and everything ends up on your desk.', cfo: 'Nobody watches the money full time.' };
/** What somebody employed asks for now, or null. At most one at a time, and only when it pays by a good margin. A CFO can't be counted in kronor, so it takes a company that hardly notices the wage. */
export function asks(s) {
  if (s.over || s.history.length < 4 || s.place === 'home' || C.managers.some(x => s.plan.managers[x.id] && !E.has(s, x.id))) return null;
  const l = s.history.slice(-3), sales = mean(l, h => h.pl.revenue), profit = mean(s.history.slice(-6), h => h.pl.pretax - (h.pl.odd || 0)), all = C.managers.map(x => worth(s, x.id)).filter(Boolean);
  const good = all.filter(x => x.net > x.wage * 0.25 && (x.id !== 'ceo' || C.managers.filter(m => E.has(s, m.id)).length > 1)).sort((a, b) => b.net - a.net), soft = all.find(x => x.id === 'cfo' && x.wage < sales * 0.015 && x.wage < profit * 0.15);
  const x = good.find(y => y.can) || good[0] || soft, gone = x && s.gone?.find(g => g.id === x.id); if (!x || gone && gone.m > s.month - 6) return null; // an empty job has had its own message
  const who = asker(s, x.id); if (!who) return null;
  const name = E.role(s, x.id).name, a = name === 'CFO' || name === 'CEO' ? name : name.toLowerCase(), money = !E.has(s, 'cfo') ? '' : x.can ? ` ${who === 'cfo' ? 'We' : 'The CFO says we'} can afford it.` : ` ${who === 'cfo' ? 'But I would wait. ' : 'The CFO wants to wait. '}The account would hold ${kr(x.left)} after three months\u2019 wages.`;
  return { ...x, who, soft: x === soft, title: gone ? `No ${a} since ${E.dated(gone.m)}` : P.had(s, x.id) ? `We have no ${a} any more` : x === soft ? 'We are large enough for a CFO' : `We need a ${a}`, text: `${gone ? `${P.farewell(gone)}, and nobody has the job. ` : ''}${WHY[x.id][who] || ALONE[x.id]} ${x === soft ? `The wage is ${kr(x.wage)} a month, about ${E.dec(x.wage / sales * 100)}% of what we sell for. What better control of the money is worth can\u2019t be counted beforehand.` : `By my sums one would add about ${kr(round(x.sum))} a month, against ${kr(x.wage)} in wages.`}${money}` };
}
/** Before the first manager: what went lost in the last months that somebody could have looked after. Facts, and no advice. */
export function alone(s) {
  if (help(s) === 'real' || s.place === 'home' || s.history.length < 3 || C.managers.some(x => E.has(s, x.id) || s.plan.managers[x.id])) return null;
  const list = ['production', 'sales', 'marketing'].map(id => [id, gives(s, id)]).filter(x => x[1]?.sum > 0), parts = list.flatMap(([id, g]) => g.parts.map(p => [...p, id])).sort((a, b) => b[1] - a[1]), sum = parts.reduce((a, x) => a + x[1], 0);
  return sum > 15000 ? { parts, sum } : null;
}
/** What the CFO, or the advisor, says when somebody looks at hiring one. Null when there is nobody to ask. */
export function view(s, id) {
  const who = E.has(s, 'cfo') ? 'cfo' : help(s) === 'learn' ? 'advisor' : null, x = who && s.history.length >= 3 ? worth(s, id) : null; if (!x || id === 'cfo') return null;
  return { who, text: `By my sums one would add about ${kr(round(Math.max(0, x.sum)))} a month, against ${kr(x.wage)} in wages. ${x.net <= 0 ? 'That doesn\u2019t cover the wage, so I would wait.' : !x.can ? `But the account would hold ${kr(x.left)} after three months\u2019 wages, so I would wait.` : x.net > x.wage * 0.25 ? 'We can afford it, and I think it pays.' : 'It is about even, so there is no hurry.'}` };
}

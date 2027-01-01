// A report on what the theories say about the company right now: the two or three that matter most, what its own months show, what follows from it, how sure it is, and one conclusion for all of them.
// A theory is only used when the company has the figures for it. Those that don't fit a company like this are named with the reason. Pure functions.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Eco from './economics.js';
import * as Price from './pricing.js';
import * as Adv from './advice.js';
import * as Ads from './ads.js';
import * as Life from './model.js';
import * as M from './rivals.js';
import * as Rs from './research.js';
import * as S from './strategy.js';
import * as Y from './economy.js';

const r = Math.round, sum = (l, f) => l.reduce((a, x) => a + f(x), 0), kr = n => E.fmt(r(n)) + '\u00a0kr', k1 = n => kr(r(n / 1000) * 1000), d1 = v => E.dec(v), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const SURE = ['A guess', 'Fairly sure', 'Sure'];
/** Each one: w how much it matters now (0 to 1), shows what the months say, then what follows, sure 0 to 2, way what it points to, go where to act. */
const ALL = {
  evenl(s, x) {
    const k = S.risk(s); if (k.safety === null || k.safety === undefined) return null; const v = k.safety;
    return { w: v < 0 ? 1 : clamp(0.75 - v / 50, 0.1, 0.9), sure: 2, way: v < 15 ? 'cost' : null, go: v < 15 ? ['edit', 'price'] : null, shows: v < 0 ? 'We sell for less than it takes to cover the fixed costs.' : `Sales can fall ${r(v)}% before we make a loss.`, then: v < 15 ? 'Each new fixed cost makes a bad month worse. Keep them down until more is left on every pair.' : v > 35 ? 'We can carry more fixed costs, if they bring in orders.' : 'We can take one weak quarter, but not several.' };
  },
  elastic(s) {
    const a = Price.advice(s), el = a?.el; if (!el?.clear) return null; const up = a.gap > 0.06, down = a.gap < -0.06;
    return { w: clamp(0.3 + Math.abs(a.gap) * 2.5, 0.2, 0.95), sure: el.n > 1 && !el.ads ? 2 : 1, way: up || down ? 'price' : null, go: ['detail', 'pricing'], shows: `When the price rises 1%, orders fall about ${d1(el.e)}%, by ${el.n > 1 ? `${el.n} price changes` : 'one price change'}.`, then: up ? `That is little, so a higher price would leave more. I would go towards ${kr(r(a.best / 10) * 10)}, in steps.` : down ? 'That is a lot, so a slightly lower price would leave more in total.' : 'The price is about where it should be.' };
  },
  margin(s) {
    const b = Adv.adBudget({ ...s, managers: { ...s.managers, marketing: true } }); if (b?.last === undefined) return null; const v = b.last;
    return { w: clamp(0.25 + Math.abs(Math.log(Math.max(0.1, v))) * 0.45, 0.2, 0.95), sure: 1, way: v < 0.85 || v > 1.3 ? 'ads' : null, go: ['edit', 'channels'], shows: `The last krona of ads gives back about ${v.toFixed(2)} kr.`, then: v < 0.85 ? 'It costs more than it gives. Spend less, or move it to a channel that isn\u2019t used up.' : v > 1.3 ? 'There is room for more before it stops paying.' : 'The budget is close to where the next krona stops paying.' };
  },
  dupont(s) {
    const d = Eco.dupont(s); if (!d?.then || Math.abs(d.now.roe) > 150) return null; const W = { margin: 'the margin', turnover: 'how fast the assets are turned over', lever: 'how much is borrowed' }, fell = d.change < 0;
    return { w: clamp(0.2 + Math.abs(d.change) / 40, 0.2, 0.9), sure: d.back === 12 ? 2 : 1, way: !fell ? null : { margin: 'cost', turnover: 'assets', lever: 'debt' }[d.most], go: ['dupont', ''], shows: `The return on equity went from ${r(d.then.roe)}% to ${r(d.now.roe)}%, mostly because of ${W[d.most]}.`, then: d.most === 'turnover' && fell ? 'The company owns more for every krona it sells for. Cash that does nothing is the first thing to look at.' : d.most === 'margin' && fell ? 'Less is left of each krona sold. Look at the price and the cost of a pair before anything else.' : d.most === 'lever' ? 'It comes from how we are financed and not from the business itself, so don\u2019t read too much into it.' : 'Keep doing what raised it, and check it again in half a year.' };
  },
  capital(s) {
    const q = Eco.returns(s), rate = E.rate(s) * 100; if (q.roce === null || q.months < 6) return null; const good = q.roce > rate + 2, solid = E.solidity(s.b);
    return { w: good && solid > 70 ? 0.35 : !good && s.b.loan > 0 ? 0.75 : 0.2, sure: 1, way: !good && s.b.loan > 0 ? 'debt' : null, go: ['detail', 'capital'], shows: `The business returns ${r(q.roce)}% on its capital, and a loan costs ${d1(rate)}%.`, then: good ? solid > 70 ? `With ${r(solid)}% solidity there is room to borrow, but only for something that gives more than the interest.` : 'Borrowed money works for us, and we have used that already.' : s.b.loan > 0 ? 'The loan costs more than it earns. Pay it back before it is used for anything new.' : 'It is right not to borrow now.' };
  },
  life(s) {
    if (s.history.length < 9) return null; const due = Life.due(s), flop = Life.flopped(s);
    return { w: due ? 0.8 : flop ? 0.85 : s.fresh < 0.9 ? 0.5 : 0.15, sure: 2, way: due || flop ? 'model' : null, go: due ? ['edit', 'model'] : null, shows: `Interest in the model is ${r(s.fresh * 100)}, where 100 is ordinary.`, then: s.model ? 'The next one is on its way, so don\u2019t build up stock of this one.' : flop ? 'It never caught on. Ads can\u2019t fix that, only the next model can.' : due ? `It is past its best. A new one takes ${C.model.months} months, so start before the orders have fallen.` : 'It has time left, and another one now would give little.' };
  },
  onelaw(s) {
    const same = s.rivals.list.filter(v => !v.closed && Rs.quality(s, v) === s.plan.quality); if (!same.length) return null; const avg = sum(same, M.shelf) / same.length, off = E.shelfPrice(s) / avg - 1;
    return { w: clamp(Math.abs(off) * 2, 0.15, 0.7), sure: 1, way: off > 0.15 && s.brand < 60 ? 'name' : off < -0.12 ? 'price' : null, go: off < -0.12 ? ['detail', 'pricing'] : ['watch', ''], shows: `We ask ${r(Math.abs(off) * 100)}% ${off > 0 ? 'more' : 'less'} than others for the same kind of shoe.`, then: off > 0.15 ? s.brand >= 60 ? `The name carries it, with a reputation of ${r(s.brand)}. Protect that first.` : `A reputation of ${r(s.brand)} doesn\u2019t carry it for long. Build the name, or the price will be pulled towards theirs.` : off < -0.12 ? 'People could pay more before they compare. A higher price would hardly be noticed.' : 'Close to the others, so it is the name and the service that decide.' };
  },
  clv(s) {
    const y = s.history.slice(-12).filter(h => h.again !== undefined && h.lost !== undefined), t = s.history.slice(-3); if (y.length < 6) return null; const again = sum(y, h => h.again), lost = sum(y, h => h.lost), part = sum(y, h => h.online) / Math.max(1, sum(y, h => h.sold)), back = again + lost > 0 ? again / (again + lost) : 0; if (part < 0.15) return null;
    const u = Adv.normal(s), left = Math.max(0, u?.left || 0), value = left / (1 - Math.min(0.9, back)), fresh = sum(t, h => h.online - h.again), cac = fresh > 0 ? -sum(t, h => h.pl.marketing) * part / fresh : null; if (!cac || !value) return null; const k = value / cac;
    return { w: clamp(part * (k < 1 ? 1 : k < 3 ? 0.7 : 0.35), 0.1, 0.9), sure: 1, way: k < 3 ? 'keep' : null, go: ['detail', 'customers'], shows: `A customer leaves about ${kr(value)} over time, and a new one costs about ${kr(cac)} in ads.`, then: k < 1 ? 'We pay people to buy our shoes. Getting those we have to come back is cheaper than winning new ones.' : k < 3 ? 'It pays, but not by much. Better service and email to past customers would raise it.' : 'New customers are worth what they cost.' };
  },
  scale(s) {
    const v = E.joint(s), q = E.quality(s), now = E.bulkCut(s, q, v), then = E.bulkCut(s, q, v * 1.5 + 200), save = (then - now) * E.materialCost(s); if (v < 100) return null;
    return { w: clamp(save / Math.max(1, E.materialCost(s)) * 9, 0.1, 0.6), sure: 2, way: save / E.materialCost(s) > 0.03 ? 'grow' : null, go: null, shows: `We buy about ${E.fmt(r(v / 10) * 10)} pairs a month and get ${d1(now * 100)}% off.`, then: save / E.materialCost(s) > 0.03 ? `With half as many again, each pair would cost ${kr(save)} less, so growth pays twice.` : 'Most of what size can give, we have already. Growing for a lower cost isn\u2019t worth it.' };
  },
  cycle(s) {
    if (!s.eco?.hist || s.history.length < 9) return null; const y = Y.read(s); return { w: ['falling', 'weak'].includes(y.id) ? 0.7 : ['rising'].includes(y.id) ? 0.45 : 0.1, sure: 0, way: ['falling', 'weak'].includes(y.id) ? 'safe' : null, go: ['economy', ''], shows: `Household confidence is ${r(y.mood)}, where 100 is ordinary.`, then: ['falling', 'weak'].includes(y.id) ? 'People put off buying shoes. Keep more in the account, and wait with what can wait.' : y.id === 'rising' ? 'Those who have stock and are well known when it turns win the most.' : 'The times neither help nor hurt us.' };
  },
};
/** Theories that are often asked about, and why they don't say much here. */
const NOT = [
  ['marginal', 'Marginal cost and revenue', 'It gives the best price if the competitors stand still. Ours answer, so it points a little too low or too high.'],
  ['forces', 'Porter\u2019s five forces', 'It describes the whole trade and not one company in it. It can\u2019t tell us what to do next.'],
  ['war', 'Price wars', 'The theory says that everybody follows a cut. Here only some do, so it overstates the danger.'],
];
const END = {
  price: 'set the price right first', ads: 'move or change the ad money first', cost: 'get more left on every pair before adding new costs', assets: 'put the idle money to work or pay it out', debt: 'pay back the loan before anything new', model: 'start on the next model now', name: 'build the name before asking for more', keep: 'work on customers who come back before buying new ones', grow: 'grow, since each new pair makes the others cheaper', safe: 'keep a buffer and wait with large decisions',
};
/** names: id to name, from the theory pages, so that the two never differ. */
export function report(s) {
  const l = Object.entries(ALL).map(([id, f]) => { const x = f(s); return x && { id, ...x, w: x.w * (0.8 + x.sure * 0.1) }; }).filter(Boolean).sort((a, b) => b.w - a.w), act = l.filter(x => x.way), parts = [...act.slice(0, 3)]; for (const x of l) if (parts.length < 2 && !parts.includes(x)) parts.push(x);
  const top = parts[0], others = parts.filter(x => x !== top && x.way && x.way !== top.way), clash = (a, b) => [a, b].sort().join(), fight = others.find(x => ['grow,safe', 'ads,safe', 'cost,grow', 'model,safe', 'debt,safe'].includes(clash(x.way, top.way)));
  if (!top) return { title: 'Too early for theories', end: 'There are too few months to go by. Ask again in half a year.', parts: [], not: NOT[r(s.month) % NOT.length], sure: '' };
  const end = !top.way ? 'The company is close to where the theories say it should be. The best thing now is to leave it alone.' : `${top.then} ${fight ? `One of them points the other way (${END[fight.way]}), and it weighs less right now.` : others.length ? `After that, ${END[others[0].way]}.` : 'The others don\u2019t speak against it.'}`;
  return { title: !top.way ? 'The theories have little to complain about' : `The theories say: ${END[top.way]}`, end, sure: SURE[top.sure], parts: parts.map(({ w, sure, way, ...x }) => ({ ...x, shows: x.shows.replace(/(^| )-(?=\d)/g, '$1\u2212'), sure: SURE[sure] })), not: NOT[r(s.month) % NOT.length] };
}

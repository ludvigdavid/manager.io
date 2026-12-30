// The budget the CFO proposes, and the player approves or turns down. Built from closed months, the usual season, today's costs and decisions already made.
// It is one person's judgement, not a run of the model: it doesn't know the economy, the competitors or what the player does next. Pure functions, except answer().
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as B from './budget.js';
import * as Eco from './economics.js';
import * as Y from './economy.js';
import * as Ads from './ads.js';
import * as I from './insights.js';

const r = Math.round, kr = n => E.fmt(n) + '\u00a0kr', pairs = n => `${E.fmt(n)} pairs`, pct = v => v.toFixed(1).replace('-', '\u2212') + '%', mean = (l, f) => l.length ? l.reduce((a, x) => a + f(x), 0) / l.length : 0, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Why the player says no. Each one gives a new proposal. */
export const REASONS = [
  { id: 'more', name: 'The sales are too low', note: 'The CFO counts on more, if there is room for it' }, { id: 'less', name: 'The sales are too high', note: 'The CFO counts on 10% less' },
  { id: 'costs', name: 'The costs are too high', note: 'The CFO looks for something to cut' }, { id: 'margin', name: 'The margin is too low', note: 'The CFO counts on a higher price' },
];
const FLOW = 0.15, MOST = 4;

/** Why there is something to propose now: the first one, a new year, or a budget that no longer fits. Null when there isn't. */
export function due(s) {
  if (!E.has(s, 'cfo') || s.over || !s.history.length) return null;
  const a = s.agreed, y = E.yearOf(s.month); if (!a) return { why: 'first' };
  if (E.yearOf(a.m) !== y) return { why: 'year' };
  if (s.month - a.m < 3 || s.month % 12 > 10) return null;
  const f = B.follow(s, s.month - 3, s.month - 1); if (!f || f.from !== s.month - 3 || !f.budget.sales) return null;
  const gap = f.actual.sales / f.budget.sales - 1, off = (f.actual.l3 - f.budget.l3) / f.budget.sales;
  return Math.abs(gap) > FLOW ? { why: 'turn', text: `Sales have been ${pct(Math.abs(gap) * 100)} ${gap > 0 ? 'above' : 'below'} the budget for three months` } : Math.abs(off) > 0.08 ? { why: 'turn', text: `The profit has been ${kr(Math.abs(f.actual.l3 - f.budget.l3))} ${off > 0 ? 'better' : 'worse'} than the budget over three months` } : null;
}

/** The proposal for the rest of the year, after the objections in notes. */
export function propose(s, notes = []) {
  const all = s.history.slice(-3), h = all[all.length - 1]; if (!h) return null;
  const p = s.plan, year = E.yearOf(s.month), old = s.budgets[year], from = s.month, end = year * 12 - 1, n = end - from + 1, at = Array.from({ length: n }, (_, i) => from + i);
  const t = { ...s, workers: p.workers, reps: p.reps, lines: s.lines + p.lines, place: p.place, managers: p.managers, b: { ...s.b, loan: s.b.loan + p.loan } }, lines = [], asks = [], changes = [];
  const put = (k, text) => lines.push({ k, text });

  // Sales: orders in an ordinary month, half of the growth, the season, and no more than can be made or stored
  const shops = mean(all, x => x.sold ? x.wholesale / x.sold : 0), level = l => mean(l, x => (x.want - (x.bulk || 0)) / Y.seasonOf(x.m, x.sold ? x.wholesale / x.sold : 0)), now = level(all), before = s.history.slice(-6, -3), grown = before.length === 3 && level(before) > 0 ? clamp(now / level(before), 0.8, 1.3) : 1;
  const most = E.buys(t) ? E.storage(t) : E.makes(t), count = v => at.reduce((a, m) => a + Math.min(most, v * Y.seasonOf(m, shops)), 0);
  let base = now * (1 + (grown - 1) / 2), price = p.price, adCut = 1, sway = 1;
  for (const k of notes) {
    if (k === 'more') { const was = count(base * sway); sway *= 1.1; const up = count(base * sway) / Math.max(1, was) - 1; asks.push(up < 0.02 ? `You asked for higher sales, but we can\u2019t ${E.buys(t) ? 'store' : 'make'} more than ${E.fmt(most)} pairs a month. More sales take ${E.buys(t) ? 'larger premises' : 'more people or another line'}, or a higher price.` : `You asked for higher sales. I count on ${r(up * 100)}% more, but nothing in the closed months says so.${up < 0.09 ? ' There is no room for more than that.' : ''}`); }
    if (k === 'less') { sway *= 0.9; asks.push('You asked for lower sales. I count on 10% less, so the costs have to be carried by fewer pairs.'); }
    if (k === 'costs' || k === 'margin' && E.locked(s)) { adCut *= 0.8; asks.push(k === 'margin' ? `You asked for a higher margin. The price list holds until ${E.monthName(s.held.until)}, so I took 20% off the ads instead.` : 'You asked for lower costs. The ads are what we can change without letting anybody go, so I took 20% off them. Fewer ads usually mean fewer orders, and I count on 3% fewer.'); sway *= 0.97; }
    else if (k === 'margin') { const e = Eco.elasticities(s).filter(x => x.state !== 'unclear').pop()?.e, to = r(price * 1.05 / C.price.step) * C.price.step; sway *= 1 - 0.05 * (e || 1.5); price = to; asks.push(`You asked for a higher margin. I count on a price of ${kr(to)}, and ${r(5 * (e || 1.5))}% fewer orders because of it${e ? ', from how customers reacted to your last price change' : '. That share is my guess, because you haven\u2019t changed the price enough to know'}.`); }
  }
  base *= sway;
  const sold = at.map(m => Math.min(most, base * Y.seasonOf(m, shops))), units = sold.reduce((a, x) => a + x, 0), cut = C.promos.find(x => x.id === p.promo)?.cut || 0;
  const share = p.reps || s.retailers >= 1 ? shops : 0, each = (1 - share) * price * (1 - cut) + share * price * C.wholesaleShare, full = at.filter((m, i) => base * Y.seasonOf(m, shops) > most * 1.02).length;
  const plan = { sales: Math.max(10000, r(units * each / 10000) * 10000) }, round = v => Math.max(0, r(v / 1000) * 1000), half = v => r(v * 2) / 2;
  put('sales', `${pairs(r(units / n))} a month at ${kr(r(each))} on average. ${before.length === 3 && Math.abs(grown - 1) > 0.03 ? `Orders ${grown > 1 ? 'grew' : 'fell'} about ${r(Math.abs(grown - 1) * 100)}% over three months, and I count on half of that.` : 'The same orders as in the last months, moved by the season.'}${full ? ` In ${full} ${full > 1 ? 'months' : 'month'} there are more orders than the ${E.fmt(most)} pairs we can ${E.buys(t) ? 'store' : 'make'}, so I count on ${E.fmt(most)}.` : ''}`);
  const cost = E.materialCost(s); plan.material = half(cost / each * 100); put('material', `${kr(cost)} for a pair, as today.`);
  const was = all.reduce((a, x) => a + x.online, 0), way = C.delivery.find(x => x.id === s.strategy.delivery), paid = was && h.pl.shipping ? -all.reduce((a, x) => a + x.pl.shipping, 0) / was : way.cost, send = Math.max(way.cost, Math.min(paid, way.cost * 1.3));
  plan.delivery = half(send * (1 - share) / each * 100); put('delivery', `${kr(r(send))} for each pair sold online, with ${way.short} delivery.`);

  const today = Object.fromEntries(I.fixedCosts(t)), get = (...k) => k.reduce((a, x) => a + (today[x] || 0), 0), ads = Ads.total(p.ads) * adCut, staff = m => `${m} ${m === 1 ? 'person' : 'people'}`;
  plan.staff = round(get('Production staff')); if (plan.staff) put('staff', `${staff(p.workers)}, as you have decided.`);
  plan.lines = round(get('Production lines, rent')); if (plan.lines) put('lines', `Space for ${t.lines} ${t.lines > 1 ? 'lines' : 'line'}.`);
  plan.ads = round(ads); put('ads', adCut < 1 ? `Down from ${kr(Ads.total(p.ads))} today.` : plan.ads ? 'The same as today, every month.' : 'No ads, as today.');
  plan.team = round(get('Sales team', 'Customer service')); if (plan.team) put('team', `${p.reps ? `${staff(p.reps)} in sales` : 'No sales team'}${get('Customer service') ? ' and customer service' : ''}.`);
  plan.office = round(get('Office and bookkeeping', 'Managers', 'Premises')); put('office', `Premises and office${get('Managers') ? `, and ${kr(get('Managers'))} for managers. That includes me` : ''}.`);
  const model = s.model ? r(E.modelCost(s) / C.model.months) * Math.min(n, s.model) : p.model ? E.modelCost(s) * Math.min(1, n / C.model.months) : 0, move = p.place !== s.place ? C.move[p.place] || 0 : 0;
  plan.other = round((model + move) / n); if (plan.other) put('other', `${model ? 'The rest of the new model' : ''}${model && move ? ' and ' : ''}${move ? 'the move' : ''}, spread over ${n} ${n > 1 ? 'months' : 'month'}.`);
  plan.wear = round(p.lines < 0 ? s.lineAssets.filter((_, i) => !E.sale(s).list.includes(i)).reduce((a, x) => a + Math.min(x.left, x.monthly), 0) : get('Wear on equipment') + p.lines * C.line.cost / C.line.life); if (plan.wear) put('wear', 'The production lines you own or have ordered.');
  plan.interest = round(t.b.loan * E.rate(s) / 12 + Math.max(0, -s.b.cash) * E.OVERDRAFT_RATE / 12); if (plan.interest) put('interest', `${kr(t.b.loan)} at ${(E.rate(s) * 100).toFixed(1)}%${s.b.cash < 0 ? ', and the overdraft' : ''}.`);

  // Nothing closed since the budget began means that it is replaced. Otherwise the closed months keep the budget they had
  const b = { year, from, ytd: old && old.from === from ? old.ytd : s.ytd, loss: old && old.from === from ? old.loss : s.loss, plan, auto: false, by: 'cfo' }, past = old && (old.from === from ? old.past : old); if (past) b.past = past;
  const x = B.total(b), prior = B.yearBefore(s, from, end), wants = B.LEVELS.map(L => ({ id: L.id, name: L.margin, value: B.margin(x[L.id], x.sales), want: s.want[L.id] })); if (prior) wants.push({ id: 'growth', name: 'Sales growth', value: B.margin(x.sales - prior, prior), want: s.want.growth });
  wants.forEach(w => Object.assign(w, B.judge(w.value, w.want)));

  // What it would take, when the owner's requirements aren't met
  const need = [], gap = -B.room(x, 'l3', s.want.l3), left = 1 - (plan.material + plan.delivery) / 100 - s.want.l3 / 100, l1 = wants[0], miss = id => wants.find(w => w.id === id && w.state !== 'met');
  if (miss('l3') && gap > 0) need.push(`An EBT margin of ${s.want.l3}% takes ${kr(r(gap / n / 1000) * 1000)} a month less in costs${left > 0.05 ? `, or about ${pairs(Math.ceil(gap / left / each / n))} more a month at the same price and costs` : ''}.`);
  if (miss('l1')) need.push(`A gross margin of ${s.want.l1}% takes a price of about ${kr(Math.ceil(price * (cost / (1 - l1.want / 100)) / each / 10) * 10)} with the same shoes.`);
  if (miss('l2') && !miss('l1')) need.push(`A margin after production of ${s.want.l2}% takes ${kr(r(-B.room(x, 'l2', s.want.l2) / n / 1000) * 1000)} a month less for production and delivery.`);
  if (miss('growth')) need.push(`Growth of ${s.want.growth}% takes sales of ${kr(r(prior * (1 + s.want.growth / 100) / 1000) * 1000)}.`);
  if (price !== p.price) changes.push({ k: 'price', text: `The price has to go from ${kr(p.price)} to ${kr(price)}` });
  if (adCut < 1 && plan.ads !== Ads.total(p.ads)) changes.push({ k: 'channels', text: `The ads have to go from ${kr(Ads.total(p.ads))} to ${kr(plan.ads)} a month` });
  return { b, lines, asks, changes, wants, need, months: n, total: x, base: all.length, more: notes.length < MOST };
}

/** The player's answer. yes: it becomes the budget. own: the player changes it themselves from here. no: the budget they have stays. */
export function answer(s, how, notes = []) {
  if (how !== 'no') { const x = propose(s, notes); if (!x) return; s.budgets[x.b.year] = { ...x.b, by: how === 'own' ? 'you' : 'cfo' }; }
  s.agreed = { m: s.month, how };
}
/** What the CFO says about it on Home and in the meeting. */
export function invite(s) {
  const d = due(s); if (!d) return null; const y = E.yearOf(s.month);
  return d.why === 'first' ? { ...d, title: 'I have a budget for you to approve', text: `It covers the rest of year ${y}, from the months we have closed and the costs we have.` }
    : d.why === 'year' ? { ...d, title: `The budget for year ${y} needs your approval`, text: 'Until you decide, last year\u2019s result is the budget.' } : { ...d, title: 'The budget no longer fits', text: `${d.text}. I have a new one for the rest of the year.` };
}

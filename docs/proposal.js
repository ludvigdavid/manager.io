// The budget the CFO proposes, and the player approves or turns down. Built from closed months, the usual season, today's costs and decisions already made.
// It is one person's judgement, not a run of the model: it doesn't know the economy, the competitors or what the player does next. Pure functions, except answer().
import { single, steady } from './stores.js';
import * as P from './people.js';
import { choice } from './strategy.js';
import * as Pay from './pay.js';
import * as St from './staff.js';
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Mk from './markets.js';
import * as De from './deals.js';
import * as B from './budget.js';
import * as Eco from './economics.js';
import * as Y from './economy.js';
import * as Ads from './ads.js';
import * as I from './insights.js';

const r = Math.round, kr = n => E.fmt(n) + '\u00a0kr', pairs = n => `${E.fmt(n)} pairs`, pct = v => E.dec(v) + '%', mean = (l, f) => l.length ? l.reduce((a, x) => a + f(x), 0) / l.length : 0, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Why the player says no. Each one gives a new proposal. */
export const REASONS = [
  { id: 'grow', name: 'I want it to grow', note: 'The CFO adds the people, equipment or price that your growth requirement takes, with the costs' },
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

/** Every larger step from here, the smallest first: people for the lines there are, more lines with people, or a larger warehouse. */
function rooms(s, t) {
  const fixed = x => I.fixedCosts(x).reduce((a, y) => a + y[1], 0), now = fixed(t), out = [];
  if (E.buys(t)) { if (t.place === 'store') { const x = { ...t, place: 'depot' }; out.push({ set: { place: 'depot' }, name: 'a larger warehouse', most: E.flow(x), month: r(fixed(x) - now), once: C.move.depot, full: true }); } return out; }
  const one = E.output(s), had = E.makes(t);
  for (let l = t.lines; l <= Math.max(t.lines, Math.min(E.MOST_LINES, s.lines + 10)); l++) for (let w = t.workers; w <= Math.max(t.workers, l * C.line.seats); w++) {
    const x = { ...t, lines: l, workers: w }, most = Math.min(l * C.line.capacity, w * one), n = w - t.workers, m = l - t.lines; if (!n && !m) continue; const before = out.length ? out[out.length - 1].most : had; if (most <= before) { if (w * one >= l * C.line.capacity) break; continue; }
    const people = n ? `${n > 1 ? `${n} more people` : 'one more person'} in production` : '', more = m ? `${m === 1 ? 'one more production line' : `${m} more production lines`}` : '';
    out.push({ set: { ...(m ? { lines: l } : {}), ...(n ? { workers: w } : {}) }, name: [more, people].filter(Boolean).join(' and '), most, month: r(fixed(x) - now + m * C.line.cost / C.line.life), once: E.linesCost(t, m), full: w * one >= l * C.line.capacity });
    if (w * one >= l * C.line.capacity) break;
  }
  return out;
}

/** The proposal for the rest of the year, after the objections in notes. */
export function propose(s, notes = []) {
  const all = s.history.slice(-3), h = all[all.length - 1]; if (!h) return null;
  const p = s.plan, year = E.yearOf(s.month), old = s.budgets[year], from = s.month, end = year * 12 - 1, n = end - from + 1, at = Array.from({ length: n }, (_, i) => from + i);
  const t = { ...s, workers: p.workers, reps: p.reps, lines: s.lines + p.lines, place: p.place, managers: p.managers, analyst: p.analyst ? s.analyst || {} : null, mna: p.mna ? s.mna || {} : null, rd: p.rd ? s.rd || {} : null, staff: null, b: { ...s.b, loan: s.b.loan + p.loan } }, lines = [], asks = [], changes = [];
  const put = (k, text) => lines.push({ k, text });

  // Sales: orders in an ordinary month, half of the growth, the season, and no more than can be made or stored
  const shops = mean(all, x => x.sold ? x.wholesale / x.sold : 0), level = l => mean(l, x => (x.want - single(x)) / Y.seasonOf(x.m, x.sold ? x.wholesale / x.sold : 0)), now = level(all) + steady(s), before = s.history.slice(-6, -3), grown = before.length === 3 && level(before) > 0 ? clamp(now / level(before), 0.8, 1.3) : 1;
  const most = E.flow(t); let later = most; // later: the room from next month, when the plan is to grow
  const room = i => i ? later : most, count = v => at.reduce((a, m, i) => a + Math.min(room(i), v * Y.seasonOf(m, shops)), 0);
  const trust = 0.5 + 0.35 * P.style(s, 'cfo'); let base = now * (1 + (grown - 1) * trust), price = p.price, adCut = 1, sway = 1;
  for (const k of notes) {
    if (k === 'more') { const was = count(base * sway); sway *= 1.1; const up = count(base * sway) / Math.max(1, was) - 1; asks.push(up < 0.02 ? `You asked for higher sales, but we can\u2019t ${E.buys(t) ? 'store' : 'make'} more than ${E.fmt(most)} pairs a month. More sales take ${E.buys(t) ? 'larger premises' : 'more people or another line'}, or a higher price.` : `You asked for higher sales. I count on ${r(up * 100)}% more, but nothing in the closed months says so.${up < 0.09 ? ' There is no room for more than that.' : ''}`); }
    if (k === 'less') { sway *= 0.9; asks.push('You asked for lower sales. I count on 10% less, so the costs have to be carried by fewer pairs.'); }
    if (k === 'costs') { adCut *= 0.8; asks.push('You asked for lower costs. The ads are what we can change without letting anybody go, so I took 20% off them. Fewer ads usually mean fewer orders, and I count on 3% fewer.'); sway *= 0.97; }
    else if (k === 'margin') { const e = Eco.elasticities(s).filter(x => x.state !== 'unclear').pop()?.e, to = r(price * 1.05 / C.price.step) * C.price.step; sway *= 1 - 0.05 * (e || 1.5); price = to; asks.push(`You asked for a higher margin. I count on a price of ${kr(to)}, and ${r(5 * (e || 1.5))}% fewer orders because of it${e ? ', from how customers reacted to your last price change' : '. That share is my guess, because you haven\u2019t changed the price enough to know'}.`); }
  }
  base *= sway;
  const share = p.reps || s.retailers >= 1 ? shops : 0, deal = C.promos.find(x => x.id === p.promo), cut = (deal?.cut || 0) * (deal?.back ? (x => (x?.online ? (x.again || 0) / x.online : 0))(s.history.at(-1)) : 1), worth = v => (1 - share) * v * (1 - cut) + share * v * C.wholesaleShare;
  // What the growth requirement takes, and the steps that give more room, the smallest first
  const prior0 = B.yearBefore(s, from, end), goal = prior0 ? prior0 * (1 + s.want.growth / 100) : count(base) * worth(price) * (1 + s.want.growth / 100), take = (cap, v) => { const was = later; later = cap; const x = count(base * (1 - Math.max(0, v / price - 1) * (Eco.elasticities(s).filter(y => y.state !== 'unclear').pop()?.e || 1.5))) * worth(v); later = was; return x; };
  const steps = rooms(s, t), short = goal - count(base) * worth(price), stuck = at.some((m, i) => base * Y.seasonOf(m, shops) > most * 1.02);
  let grow = null;
  if (notes.includes('grow')) {
    if (short <= 0) asks.push('You asked for growth. The proposal already grows as much as you require.');
    else {
      if (stuck && steps.length) { const x = steps.find(y => take(y.most, price) >= goal) || steps.reduce((a, y) => take(y.most, price) > take(a.most, price) * 1.005 ? y : a); grow = x; later = x.most; Object.assign(t, x.set); }
      const old = price; if (count(base) * worth(price) < goal) { let to = price; while (to < old * 1.1 && take(later, to) < goal) to += C.price.step; if (take(later, to) > take(later, old) * 1.01) { const e = Eco.elasticities(s).filter(y => y.state !== 'unclear').pop()?.e || 1.5; base *= 1 - (to / old - 1) * e; price = to; } }
      const now = count(base) * worth(price), g = grow && grow.name;
      asks.push(`You asked for growth. ${g || price !== old ? `It takes ${[g, price !== old ? `a price of ${kr(price)}` : ''].filter(Boolean).join(' and ')}.` : 'There is room for more pairs already, so it is orders we lack. More ads, a new model or more shops could bring them, but the closed months can\u2019t tell me how many.'}${now < goal * 0.995 && (g || price !== old) ? ` That still leaves about ${kr(r((goal - now) / 10000) * 10000)} to your requirement. The rest has to come from more orders.` : ''}`);
    }
  }
  const sold = at.map((m, i) => Math.min(room(i), base * Y.seasonOf(m, shops))), units = sold.reduce((a, x) => a + x, 0), each = worth(price), full = at.filter((m, i) => base * Y.seasonOf(m, shops) > room(i) * 1.02).length;
  const plan = { sales: Math.max(10000, r(units * each / 10000) * 10000) }, round = v => Math.max(0, r(v / 1000) * 1000), half = v => r(v * 2) / 2;
  put('sales', `${pairs(r(units / n))} a month at ${kr(r(each))} on average. ${before.length === 3 && Math.abs(grown - 1) > 0.03 ? `Orders ${grown > 1 ? 'grew' : 'fell'} about ${r(Math.abs(grown - 1) * 100)}% over three months, and I count on ${Math.abs(trust - 0.5) < 0.06 ? 'half' : `${r(trust * 100)}%`} of that.` : 'The same orders as in the last months, moved by the season.'}${full ? ` In ${full} ${full > 1 ? 'months' : 'month'} there are more orders than the ${E.fmt(later)} pairs we can ${E.buys(t) ? 'store' : 'make'}, so I count on ${E.fmt(later)}.` : ''}`);
  const cost = E.materialCost(s); plan.material = half(cost / each * 100); put('material', `${kr(cost)} for a pair, as today.`);
  const was = all.reduce((a, x) => a + x.online, 0), way = choice(s, 'delivery'), paid = was && h.pl.shipping ? -all.reduce((a, x) => a + x.pl.shipping, 0) / was : way.cost, send = Math.max(way.cost, Math.min(paid, way.cost * 1.3));
  plan.delivery = half(send * (1 - share) / each * 100); put('delivery', `${kr(r(send))} for each pair sold online, with ${way.short} delivery.`);

  const today = Object.fromEntries(I.fixedCosts(t)), get = (...k) => k.reduce((a, x) => a + (today[x] || 0), 0), ads = Ads.total(p.ads) * adCut, staff = m => `${m} ${m === 1 ? 'person' : 'people'}`;
  // The pay review in January counts from February, and a full bonus isn't likely for everyone
  const ahead = from % 12 === 0 && from > 0, up = ahead ? Pay.raise(s) : 0, more = 1 + up / 100 * (n - 1) / n, rises = up ? ` Salaries go up by ${pct(up)} from February.` : '', pot = (get('Managers') + (s.strategy.bonusAll ? get('Production staff', 'Sales team') : 0)) * more * s.strategy.bonus / 100;
  const last = ks => St.tail(s, n, ks) / n, bye = ks => { const v = St.tail(s, n, ks); return v ? ` ${kr(r(v / 1000) * 1000)} of it is for people on notice.` : ''; }; // those who have been let go are paid until they leave
  plan.staff = round(get('Production staff') * more + last(['workers'])); if (plan.staff) put('staff', `${staff(t.workers)}, ${grow?.set.workers ? `up from ${p.workers}` : 'as you have decided'}.${bye(['workers'])}${rises}`);
  plan.lines = round(get('Production lines, rent')); if (plan.lines) put('lines', `Space for ${t.lines} ${t.lines > 1 ? 'lines' : 'line'}${grow?.set.lines ? `, up from ${s.lines + p.lines}` : ''}.`);
  plan.ads = round(ads); put('ads', adCut < 1 ? `Down from ${kr(Ads.total(p.ads))} today.` : plan.ads ? 'The same as today, every month.' : 'No ads, as today.');
  plan.team = round(get('Sales team', 'Customer service') * more + last(['reps', 'service'])); if (plan.team) put('team', `${p.reps ? `${staff(p.reps)} in sales` : 'No sales team'}${get('Customer service') ? ' and customer service' : ''}.${bye(['reps', 'service'])}${rises}`);
  plan.office = round(get('Office and bookkeeping', 'Premises', 'R&D', 'FP&A', 'M&A manager', 'Your own pay') + get('Managers') * more + pot * 0.6); put('office', `Premises and office${get('Managers') ? `, and ${kr(get('Managers'))} for managers. That includes me` : ''}.${get('Managers') ? rises : ''}${pot ? ` I count on 60% of the highest bonuses, ${kr(r(pot * 0.6 * n / 1000) * 1000)}.` : ''}`);
  const model = s.model ? r(E.modelCost(s) / C.model.months) * Math.min(n, s.model) : p.model ? E.modelCost(s) * Math.min(1, n / C.model.months) : 0, move = t.place !== s.place ? C.move[t.place] || 0 : 0;
  const join = p.buy ? De.joining(De.find(s, p.buy)) : 0, what = [model && 'the rest of the new model', move && 'the move', join && 'joining the company you are buying'].filter(Boolean).join(' and ');
  plan.other = round((model + move + join) / n); if (plan.other) put('other', `${what[0].toUpperCase()}${what.slice(1)}, spread over ${n} ${n > 1 ? 'months' : 'month'}.`);
  plan.wear = round(p.lines < 0 ? s.lineAssets.filter((_, i) => !E.sale(s).list.includes(i)).reduce((a, x) => a + Math.min(x.left, x.monthly), 0) : get('Wear on equipment') + (t.lines - s.lines) * C.line.cost / C.line.life); if (plan.wear) put('wear', 'The production lines you own or have ordered.');
  plan.interest = round(t.b.loan * E.rate(s) / 12 + Math.max(0, -s.b.cash) * E.OVERDRAFT_RATE / 12); if (plan.interest) put('interest', `${kr(t.b.loan)} at ${(E.rate(s) * 100).toFixed(1)}%${s.b.cash < 0 ? ', and the overdraft' : ''}.`);

  // The countries abroad go on as they are: the average of the last months, with today's ads
  const far = all.filter(x => x.abroad), av = k => far.length ? far.reduce((a, x) => a + (x.pl[k] || 0), 0) / far.length : 0;
  if (far.length) { const was = plan.sales, more = Math.max(0, r(av('abroad') * n / 10000) * 10000), mix = (part, k) => half((was * part / 100 - av(k) * n) / (was + more) * 100); plan.sales += more; plan.material = mix(plan.material, 'goodsAbroad'); plan.delivery = mix(plan.delivery, 'export'); if (more) lines.find(x => x.k === 'sales').text += ` The other countries sell for ${kr(r(av('abroad') / 1000) * 1000)} a month, and I count on the same.`; }
  if (Mk.list(s).length) { const l = Mk.list(s); plan.ads += round(l.reduce((a, x) => a + x.ads, 0)); plan.office += round(l.reduce((a, x) => a + Mk.running(s, x.id), 0)); }

  // Nothing closed since the budget began means that it is replaced. Otherwise the closed months keep the budget they had
  const b = { year, from, ytd: old && old.from === from ? old.ytd : s.ytd, loss: old && old.from === from ? old.loss : s.loss, plan, auto: false, by: 'cfo' }, past = old && (old.from === from ? old.past : old); if (past) b.past = past;
  const x = B.total(b), prior = B.yearBefore(s, from, end), wants = B.LEVELS.map(L => ({ id: L.id, name: L.margin, value: B.margin(x[L.id], x.sales), want: s.want[L.id] })); if (prior) wants.push({ id: 'growth', name: 'Sales growth', value: B.margin(x.sales - prior, prior), want: s.want.growth });
  wants.forEach(w => Object.assign(w, B.judge(w.value, w.want)));

  // What it would take, when the owner's requirements aren't met
  const need = [], gap = -B.room(x, 'l3', s.want.l3), left = 1 - (plan.material + plan.delivery) / 100 - s.want.l3 / 100, l1 = wants[0], miss = id => wants.find(w => w.id === id && w.state !== 'met');
  if (miss('l3') && gap > 0) need.push(`An EBT margin of ${s.want.l3}% takes ${kr(r(gap / n / 1000) * 1000)} a month less in costs${left > 0.05 ? `, or about ${pairs(Math.ceil(gap / left / each / n))} more a month at the same price and costs` : ''}.`);
  if (miss('l1')) need.push(`A gross margin of ${s.want.l1}% takes a price of about ${kr(Math.ceil(price * (cost / (1 - l1.want / 100)) / each / 10) * 10)} with the same shoes.`);
  if (miss('l2') && !miss('l1')) need.push(`A margin after production of ${s.want.l2}% takes ${kr(r(-B.room(x, 'l2', s.want.l2) / n / 1000) * 1000)} a month less for production and delivery.`);
  if (miss('growth')) {
    need.push(`Growth of ${s.want.growth}% takes sales of ${kr(r(goal / 1000) * 1000)}.`);
    if (!grow && stuck) {
      const all = later * n * each; need.push(`${E.buys(t) ? 'The storage' : 'Production'} is what stops it. ${pairs(later)} every month at ${kr(r(each))} gives ${kr(r(all / 1000) * 1000)}${all < goal ? ', and that isn\u2019t enough either' : ''}.`);
      const good = steps.filter((x, i) => x.full || i === 0).filter((x, i, l) => !i || take(x.most, price) > take(l[i - 1].most, price) * 1.02).slice(0, 3); for (const x of good) need.push(`${x.name[0].toUpperCase() + x.name.slice(1)} gives room for ${pairs(x.most)} and costs ${kr(x.month)} more a month${x.once ? `, and ${kr(x.once)} at once` : ''}. With the orders we have, sales would be about ${kr(r(take(x.most, price) / 10000) * 10000)}.`);
      const up = Math.ceil(price * goal / x.sales / C.price.step) * C.price.step; if (up < price * 1.25) need.push(`Without more room it takes a price of about ${kr(up)}${', if the customers accept it'}.`);
    } else if (!grow) need.push(`There is room for more, so it takes about ${pairs(Math.ceil((goal - x.sales) / each / n))} more in orders a month. Ads, a new model or more shops can bring them.`);
  }
  if (grow) for (const k in grow.set) changes.push({ k, text: k === 'place' ? `Move to ${E.placeOf(t).name.toLowerCase()}` : `${k === 'lines' ? 'Production lines' : 'Production staff'} from ${k === 'lines' ? s.lines + p.lines : p.workers} to ${grow.set[k]}` });
  if (price !== p.price) changes.push({ k: 'price', text: `The price has to go from ${kr(p.price)} to ${kr(price)}` });
  if (adCut < 1 && plan.ads !== Ads.total(p.ads)) changes.push({ k: 'channels', text: `The ads have to go from ${kr(Ads.total(p.ads))} to ${kr(plan.ads)} a month` });
  return { b, lines, asks, changes, wants, need, canGrow: !!miss('growth') && !notes.includes('grow'), months: n, total: x, base: all.length, more: notes.length < MOST };
}

/** The player's answer. yes: it becomes the budget. own: the player changes it themselves from here. no: the budget they have stays. */
export function answer(s, how, notes = []) {
  if (how !== 'no') { const x = propose(s, notes); if (!x) return; s.budgets[x.b.year] = { ...x.b, by: how === 'own' ? 'you' : 'cfo' }; }
  s.agreed = { m: s.month, how };
}
/** What the CFO says about it on Home and in the meeting. */
export function invite(s) {
  const d = due(s); if (!d) return null; const y = E.yearOf(s.month);
  return d.why === 'first' ? { ...d, title: 'I have a budget for you to approve', text: `It covers the rest of ${E.fy(y)}, from the months we have closed and the costs we have.` }
    : d.why === 'year' ? { ...d, title: `The budget for ${E.fy(y)} needs your approval`, text: 'Until you decide, last year\u2019s result is the budget.' } : { ...d, title: 'The budget no longer fits', text: `${d.text}. I have a new one for the rest of the year.` };
}

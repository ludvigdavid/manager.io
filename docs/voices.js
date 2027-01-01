// What the managers bring up on their own: only things that matter now, each under its part of the company. Pure functions.
// They see closed months, today's figures, the usual season and the public indicators. No manager, no voice.
import * as Cam from './campaigns.js';
import * as P from './people.js';
import * as Pay from './pay.js';
import * as St from './staff.js';
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Eco from './economics.js';
import * as Ads from './ads.js';
import * as Y from './economy.js';
import * as Rs from './research.js';
import * as M from './rivals.js';
import * as I from './insights.js';
import * as B from './budget.js';
import * as Adv from './advice.js';
import * as Price from './pricing.js';
import * as Prop from './proposal.js';
import * as Cash from './cash.js';
import * as Cr from './credit.js';
import { why as ranOut } from './planning.js';
import * as Mk from './markets.js';
import * as Ld from './lands.js';
import * as De from './deals.js';
import * as Gr from './growth.js';
import * as Run from './running.js';
import * as W from './watch.js';
import * as Coach from './coach.js';
import * as Ch from './change.js';
import * as After from './after.js';
import * as Hire from './hiring.js';
import * as Life from './model.js';

const r = Math.round, kr = n => E.fmt(n) + '\u00a0kr', pairs = n => `${E.fmt(n)} pairs`, name = m => E.monthName(m);

const nameOf = q => C.qualities.find(x => x.id === q).name.toLowerCase(), band = ([a, b]) => `${E.fmt(a)}\u2013${E.fmt(b)}`;
const SAY = {
  production(s, add) {
    const h = s.history[s.history.length - 1], now = E.expected(s), next = E.expected(s, s.month + 1), most = E.flow(s), full = most < now && E.drop(s) !== 'all', g = Adv.growth(s);
    const got = Mk.all(h); if (got.missed > got.want * 0.08 && got.missed > 10 && !g) add('stock', 'out', got.missed / got.want, `We ran out of shoes in ${name(h.m)}`, `${pairs(got.missed)} were ordered but not there. ${full ? `${E.buys(s) ? 'The storage holds' : 'We can make'} ${E.fmt(most)} a month, and I count on about ${E.fmt(r(now / 10) * 10)} orders.` : (ranOut(h)?.text || 'A larger safety stock would help.')}`, full ? E.buys(s) ? ['edit', 'place'] : h.workers * h.output < s.lines * C.line.capacity ? ['edit', 'workers'] : ['edit', 'lines'] : ['edit', 'buffer']);
    if (s.units > now * 2 && s.units > 60) add('stock', 'pile', s.units / Math.max(1, now) / 3, 'Too much is standing on the shelves', `${pairs(s.units)} are in stock, and I count on about ${E.fmt(r(now / 10) * 10)} orders this month. A promotion would bring some of the money back.`, ['edit', 'promo']);
    else if (s.model && s.model <= 2 && s.units > now * 0.5 && s.units > 40) add('stock', 'clear', s.units / Math.max(1, now) / 2, 'The old model has to go before the new one comes', `${pairs(s.units)} are in stock. Those left when ${s.model > 1 ? 'next month' : 'this month'} closes go to an outlet for ${r(C.outlet.price * 100)}% of what they cost. An offer now, and fewer new pairs, would save some of it.`, ['edit', 'promo']);
    else if (s.units > E.storage(s) * 0.85) add('stock', 'full', s.units / E.storage(s), 'The storage is nearly full', `${E.fmt(s.units)} of ${E.fmt(E.storage(s))} places are taken, so there is little room for new pairs.`, E.buys(s) ? ['edit', 'place'] : ['edit', 'promo']);
    const cv = Adv.cover(s); if (cv) add('production', 'cover', 0.35 + Math.min(0.5, cv.n / Math.max(1, now)), 'A supplier could cover what we can\u2019t make', `I count on about ${pairs(r(cv.n / 10) * 10 || cv.n)} more than we manage. A bought pair costs ${kr(cv.g.cost)} and leaves ${kr(cv.g.web)} online${cv.g.sells ? ` and ${kr(cv.g.shops)} in the shops` : ''}. We only buy those that leave something.`, ['edit', 'fill']);
    const wages = h.workers * Pay.worker(s); if (wages && -h.pl.idle > wages * 0.25 && now < E.makes(s) * 0.75 && s.plan.workers >= St.staying(s, 'workers')) { // those already on notice need no reminder
      const keep = Adv.crewNeed(s) >= Math.min(s.workers, s.plan.workers), gone = s.workers - St.staying(s, 'workers');
      if (!gone || !keep) add('production', 'idle', -h.pl.idle / wages, 'We are paid for hours we don\u2019t use', `${kr(-h.pl.idle)} went to idle time in ${name(h.m)}. We can make ${E.fmt(E.makes(s))} pairs a month, and I count on about ${E.fmt(r(now / 10) * 10)} orders. ${keep ? 'But it gets busier soon after anyone let go now would have left, so I would keep them.' : St.temps(s, 'workers') ? 'Those on contract can leave at once.' : `Whoever gets notice now stays ${St.wait(s, 'workers') > 1 ? `${St.wait(s, 'workers')} months` : 'one month'} more.`}`, ['edit', keep ? 'make' : 'workers']);
    }
    const dear = s.materials.factor * Y.goods(s); if (dear > 1.08) add('production', 'cost', dear - 1, `${E.buys(s) ? 'The supplier charges' : 'Material costs'} ${r((dear - 1) * 100)}% more than usual`, `A pair costs ${kr(E.materialCost(s))} now. ${s.materials.months ? `It lasts ${s.materials.months > 1 ? `about ${s.materials.months} more months` : 'one more month'}. ` : ''}Either the price goes up or each pair contributes less.`, ['edit', 'price']);
    const dr = Adv.direct(s); if (dr) add('production', dr.back ? 'shelf' : 'direct', 0.3 + Math.min(0.5, dr.gain / 200000), dr.back ? 'We pay for storage we don\u2019t use' : 'The supplier could send what we run out of', dr.back
      ? `A pair sent straight from the supplier leaves ${kr(dr.each)}, and one from our own shelves ${kr(dr.stock)}. More customers would buy too if they didn\u2019t have to wait. That is about ${kr(r(dr.gain / 1000) * 1000)} more a month.`
      : `About ${pairs(dr.n)} more a month could be sold if the supplier sent them straight to those who are willing to wait. Each would leave ${kr(dr.each)}, about ${kr(r(dr.gain / 1000) * 1000)} in all. The long wait makes some of those customers unhappy.`, ['edit', 'drop']);
    const src = Adv.source(s); if (src) add('production', 'source', 0.3 + Math.min(0.5, src.gain / Math.max(1, src.want * src.was.cost) * 3), src.x.lead ? `A ${src.x.name.toLowerCase()} would be cheaper` : 'We would do better with another supplier', src.x.lead
      ? `A pair costs ${kr(src.was.cost)} from the ${src.from.name.toLowerCase()} and ${kr(src.cost)} straight from a factory abroad. With about ${pairs(src.want)} a month that saves about ${kr(r(src.gain / 1000) * 1000)}${src.lost ? ', with the orders we would have no room for taken off' : ''}. The pairs come a month later and are paid when we order, so it takes ${kr(src.pay)} up front, and it is wise to have a month\u2019s orders on the shelves before we change.${src.can ? '' : ' The account can\u2019t carry that yet.'}`
      : `The ${src.from.name.toLowerCase()} is cheaper, but pairs on their way take up room, so we can only sell about ${E.fmt(src.was.most)} a month. About ${E.fmt(src.want)} are ordered. ${src.x.name} would leave about ${kr(r(src.gain / 1000) * 1000)} more a month.`, ['edit', 'source']);
    if (next > now * 1.08 && next > most * 1.05 && E.drop(s) === 'none' && !['grow', 'costly', 'season'].includes(g?.kind)) add('production', 'peak-' + (s.month + 1) % 12, next / most, `${name(s.month + 1)} is usually busier than we can handle`, `I count on about ${E.fmt(r(next / 10) * 10)} orders then, and ${E.buys(s) ? 'there is storage for' : 'we can make'} ${E.fmt(most)}. ${s.plan.follow ? 'I build stock early, as far as it goes.' : 'Some pairs have to be ready before that.'}`, E.buys(s) ? ['edit', 'place'] : ['edit', 'make']);
  },
  sales(s, add) {
    { const o = Mk.outlook(s, Cash.advice(s)?.spare ?? Adv.afford(s)); if (o) add(Mk.list(s).length ? 'abroad' : 'sales', 'outlook', 0.45, o.title, o.why, ['markets', o.id]); }
    for (const mk of Mk.open(s)) if (!mk.boss) { const p = Mk.priceView(s, mk); if (p) add('abroad', `far-${mk.id}-${p.act}`, 0.4, p.title, p.why, ['country', mk.id]); }
    const h = s.history[s.history.length - 1], old = s.history[s.history.length - 4], room = E.shopRoom(s), need = E.repsFor(s), y = Y.read(s), crew = Adv.team(s);
    if (old?.shops >= 5 && s.retailers < old.shops * 0.85) add('sales', 'lost', 1 - s.retailers / old.shops, `We have lost ${r(old.shops - s.retailers)} shops in three months`, `${r(s.retailers)} sell our shoes now. ${s.retailers > room ? 'The team is too small to look after them.' : h.missed > h.want * 0.05 ? 'They leave when we can\u2019t deliver.' : 'Fewer of them do well right now.'}`, s.retailers > room ? ['edit', 'reps'] : ['edit', 'make']);
    else if (s.retailers > room * 1.08 && s.retailers >= 3 && crew.n > s.plan.reps) add('sales', 'room', s.retailers / Math.max(1, room), 'The team can\u2019t look after all the shops', `We have ${r(s.retailers)} shops and time for about ${room}. Without a visit they stop ordering.${crew.n > s.plan.reps ? ` With ${crew.n} of us instead of ${s.plan.reps} we would sell enough more to pay for it.` : ''}`, ['edit', 'reps']);
    else if (crew.n > s.plan.reps && s.plan.reps === s.reps && s.retailers > room * 0.9 && crew.gain > Pay.rep(s) * 0.5 && h.missed < h.want * 0.05) add('sales', 'room', 0.35, 'One more in the sales team would pay', `We have ${r(s.retailers)} shops, and the team has no time for more. There are still good shops without our shoes, and one more of us would leave about ${kr(r(crew.gain * 0.7 / 10000) * 10000)} a month when they have come in.`, ['edit', 'reps']);
    else if (crew.n < s.plan.reps && s.plan.reps === s.reps && s.plan.reps > 2) add('sales', 'team', 0.3, 'We are one too many in the sales team', `The shops are close to each other now and share the same customers. The last one of us costs about ${kr(r(crew.gain / 1000) * 1000)} a month more than they bring in.`, ['edit', 'reps']);
    if (!Cr.insured(s) && s.b.receivables > 50000 && (y.id === 'weak' || y.id === 'falling' && s.eco.hist[s.eco.hist.length - 1].fails > 12) && s.strategy.terms !== 'now') add('sales', 'late', y.id === 'weak' ? 0.6 : 0.3, 'I worry about the shops\u2019 ability to pay', `Shops owe us ${kr(s.b.receivables)}, and ${s.eco.hist[s.eco.hist.length - 1].fails} of 1,000 shops in the country closed last month. Shorter payment terms mean fewer orders but less to lose.`, ['edit', 'terms']);
    const near = s.rivals.list.filter(v => !v.closed && v.quality === s.plan.quality), avg = near.length ? near.reduce((a, v) => a + M.shelf(v), 0) / near.length : 0, off = avg ? E.shelfPrice(s) / avg - 1 : 0;
    const pr = Price.advice(s), set = Price.wants(s, pr), known = pr?.el?.clear || pr?.by === 'usual'; // the manager's own sums come before a look at the competitors
    if (set && (set.act !== 'try' || s.history.length >= 6)) { const w = Price.words(s, set); add('sales', `price-${set.act}`, set.by === 'under' ? 1 : set.by === 'short' ? 0.5 : set.act === 'try' ? 0.25 : 0.3 + Math.min(0.4, Math.abs(set.gap)), w.title, w.why, ['detail', 'pricing']); }
    else if (!known && off > 0.2 && h.fair < 0 && Price.cheaper(s, pr)) add('sales', 'dear', off, `We are ${r(off * 100)}% dearer than the others`, `Similar shoes cost ${kr(avg)} on average, and ours ${kr(E.shelfPrice(s))}. Our reputation doesn\u2019t carry that difference.`, ['edit', 'price']);
    else if (!known && off < -0.2 && h.missed > h.want * 0.05) add('sales', 'cheap', -off, `We are ${r(-off * 100)}% cheaper than the others`, `Similar shoes cost ${kr(avg)} on average, and ours ${kr(E.shelfPrice(s))}, and we still can\u2019t deliver all the orders. Demand is higher than supply.`, ['edit', 'price']);
    if (Life.due(s)) { const u = Adv.normal(s), left = u.want * Math.max(0, u.left) * Life.gain(s) * 12, cost = E.modelCost(s); // it has to earn its cost within a year
      if (left > cost * 1.3) add('product', 'old', 0.15 + Math.max(0, 1 - s.fresh), Life.flopped(s) ? 'The last model didn\u2019t catch on' : 'It is time for a new model', `${Life.flopped(s) ? `Interest stopped at ${r(s.fresh * 100)}, where 100 is ordinary. I would try again.` : `Interest is ${r(s.fresh * 100)}, where 100 is ordinary, and falls every month.`} A new one takes ${C.model.months} months and then some more before people know about it.`, ['edit', 'model']); }
    if (s.sat < s.want.satisfaction - 10) add('sales', 'sat', (s.want.satisfaction - s.sat) / 40, 'Too many customers are unhappy', `Satisfaction is ${r(s.sat)}, and your target is ${s.want.satisfaction}. ${s.strategy.service === 'self' ? 'Nobody answers their questions.' : 'They leave without saying so.'}`, s.strategy.service === 'self' ? ['edit', 'service'] : ['edit', 'delivery']);
  },
  marketing(s, add) {
    { const h = s.eco.hist, now = h.at(-1)?.fine, was = h.at(-13)?.fine; if (now !== undefined && was !== undefined && Math.abs(now - was) >= 6) add('marketing', `fashion-${E.yearOf(s.month)}`, 0.35, now > was ? 'More people want better shoes' : 'More people want cheaper shoes', `Interest in premium shoes was ${was} a year ago and is ${now} now, where 100 is usual. It moves slowly, over years.`, ['economy', '']); }
    { const x = W.voice(s); if (x) add('marketing', x.id, x.level, x.title, x.text, x.link || ['watch', x.answer || '']); }
    { const l = s.rivals.list.filter(v => !v.closed && (v.copy || v.quality === s.plan.quality)).flatMap(v => Rs.warnings(s, v).filter(y => ['model', 'down', 'sale'].includes(y.id)).map(y => ({ v, y }))), x = l.find(z => z.y.id === 'model') || l[0]; if (x) add('marketing', `plan-${x.v.id}-${x.y.id}`, 0.45, `${M.about(x.v).name} is planning something`, `${x.y.text}. ${x.y.id === 'model' ? s.model || s.plan.model ? 'Ours is on its way too, so I would keep to the plan.' : s.fresh < 0.9 ? 'Our shoe will look old next to it, so I would start on a new model now.' : 'Ours is still fresh, so I would wait and see how theirs is received.' : 'I would keep our price until we see what they do. Their shops often hear of it before it happens, and sometimes nothing comes of it.'}`, ['rival', x.v.id]); }
    for (const mk of Mk.open(s)) if (!mk.boss) { const a = Mk.adView(s, mk); if (a) add('abroad', `far-${mk.id}-${a.act}`, a.act === 'lower' ? 0.45 : 0.35, a.title, a.why, ['country', mk.id]); }
    const b = Adv.adBudget(s), view = ['detail', 'adtips']; if (b && b.to !== Ads.total(s.plan.ads) && Math.abs(b.to - b.was) >= 5000) add('marketing', 'budget-' + b.act, { stop: 1, empty: 0.7 }[b.act] || 0.4, b.title, b.why, view);
    { const x = Cam.idea(s); if (x) add('marketing', `camp-${x.id}`, 0.42, x.id === 'collab' ? 'We should make a shoe together with somebody' : x.id === 'tv' ? 'We are large enough for TV' : 'I would like to sponsor an athlete', Cam.why(s, x), ['edit', 'camps']); }
    for (const x of Ads.advice(s, kr, name)) if (['cpc', 'dear', 'promo', 'known'].includes(x.id)) add('marketing', x.id, 0.3, x.t, x.sub, x.id === 'promo' ? ['edit', 'promo'] : view);
  },
  cfo(s, add) {
    for (const mk of Mk.open(s)) { const o = mk.boss && Ld.over(s, mk); if (o) add('abroad', `far-${mk.id}-over`, 0.7, `${Mk.info(mk.id).name} has lost money for ${o.months} months`, `It took ${kr(o.lost)} more than it brought in, and the company policy allows ${o.months} months. Leaving costs ${kr(Mk.closing(s, mk.id))}. ${mk.boss.name} would rather stay.`, ['country', mk.id]); const x = !mk.boss && Mk.losing(s, mk); if (x) add('abroad', `far-${mk.id}-loss`, 0.6, `${Mk.info(mk.id).name} costs more than it gives`, `It took ${kr(-x.left)} more than it brought in over the last six months, and it isn\u2019t getting better. Leaving costs ${kr(Mk.closing(s, mk.id))}.`, ['country', mk.id]); }
    const ask = Prop.invite(s); if (ask) add('money', `budget-${ask.why}-${E.yearOf(s.month)}`, 0.7, ask.title, ask.text, ['proposal', '']);
    const h = s.history[s.history.length - 1], bills = I.fixedCosts(s).reduce((a, x) => a + (x[0] === 'Wear on equipment' ? 0 : x[1]), 0), due = E.due(s), top = E.overdraft(s), y = Y.read(s), limit = E.loanLimit(s);
    if (s.b.cash < -top * 0.4) add('money', 'over', -s.b.cash / top, 'We are close to the end of the overdraft', `The account is ${kr(-s.b.cash)} below zero, and the bank stops at ${kr(top)}. Then the company is bankrupt.`, ['edit', 'loan']);
    else if (due > 0 && s.b.cash < due) add('money', 'due', Math.min(2, due / Math.max(1, s.b.cash + due)), 'The bills are larger than the account', `${kr(due)} is paid this month${s.taxDue ? `, and ${kr(s.taxDue)} of it is tax` : ''}, and there is ${kr(s.b.cash)} in the bank. The sales have to come in first.`, ['edit', 'loan']);
    else if (s.b.cash < bills * 1.2) add('money', 'cash', 1 - s.b.cash / (bills * 2), 'We are short of cash', `${kr(s.b.cash)} covers ${(Math.max(0, s.b.cash) / bills).toFixed(1)} months of fixed costs. One bad month is enough to put us below zero.`, ['edit', 'loan']);
    if (s.taxDue > s.b.cash * 0.25 && s.b.cash > due) add('money', 'tax', 0.4, `Last year\u2019s tax is paid this month`, `It is ${kr(s.taxDue)}, so leave that much in the account.`, ['risk', '']);
    if (s.b.loan > 0 && s.b.loan >= limit * 0.95 && s.b.cash < bills * 1.5) add('money', 'limit', 0.5, 'The bank won\u2019t lend much more', `We owe ${kr(s.b.loan)} and the limit is ${kr(limit)}. If we need money, it has to come from somewhere else.`, ['detail', 'capital']);
    const lag = Pay.prices(s) / (s.pay?.at || 1) - 1; if (lag > 0.035 && (!E.has(s, 'sales') || ['few', 'unclear', undefined].includes(Price.advice(s)?.act))) add('sales', 'lag', Math.min(1, lag * 8), 'Our price stands still while costs rise', `Costs and prices in the trade have gone up ${(lag * 100).toFixed(1)}% since we last changed ours. Each pair leaves less than it did.`, ['edit', 'price']);
    const ins = Cr.advice(s); if (ins) add('money', 'insure', 0.55, 'We should insure what the shops owe us', `They owe us ${kr(ins.owed)}${ins.months > 1.5 ? `, which is ${ins.months.toFixed(1)} months of sales to them` : ''}. If one of the large ones closes, we could lose about ${kr(r(ins.risk / 1000) * 1000)}. An insurance costs about ${kr(r(ins.cost / 100) * 100)} a month and pays ${r(C.credit.cover * 100)}% of it. Over many years it costs more than it pays out, but one bad month won\u2019t hurt us.`, ['edit', 'insure']);
    const spare = Cash.advice(s); if (spare?.much) add('money', 'spare', Math.min(1, 0.3 + spare.spare / Math.max(1, s.b.cash) * 0.3), 'We have more cash than we need', `${kr(spare.keep)} is enough for the bills and ${spare.months} months of fixed costs, so about ${kr(spare.spare)} does nothing.${spare.roe !== null && spare.roe > 0 && spare.lean > spare.roe + 1 ? ` It lowers the return on equity from about ${r(spare.lean)}% to ${r(spare.roe)}%.` : ''} I have a list of what it could do instead.`, ['detail', 'cash']);
    const buy = De.idea(s); if (buy && s.b.cash > bills) add('money', `buy-${buy.id}`, 0.45, buy.title, buy.why, ['deal', buy.id]);
    const eq = Adv.lines(s); if (eq?.idle) add('money', 'line', 0.4, 'We own more production lines than we need', eq.text, ['detail', 'assets']);
    else if (eq && !s.plan.lines && eq.make - eq.buy > 25000 && s.lines === 1 && s.history.slice(-3).every(x => x.pl.pretax < 0)) add('money', 'makebuy', 0.35, 'Buying the shoes would be cheaper than making them', eq.text, ['detail', 'assets']);
    if (eq?.old) add('money', `written-${eq.old}`, 0.25, `${eq.old > 1 ? `${eq.old} production lines are` : 'A production line is'} fully depreciated`, `The book value is zero, but it still works. The profit looks ${kr(C.line.cost / C.line.life)} better a month for each, and nothing is set aside for a new one.`, ['detail', 'assets']);
    if (y.id === 'falling' || y.id === 'weak') { if (s.b.cash < bills * 4) add('money', 'cycle', y.id === 'weak' ? 0.5 : 0.35, y.id === 'weak' ? 'Times are bad, and our buffer is small' : 'I think harder times may be coming', `Household confidence is ${r(y.mood)}, where 100 is ordinary${y.change < -2 ? `, and it has fallen ${r(-y.change)} points` : ''}. I would like to have four months of fixed costs in the bank, and we have ${(Math.max(0, s.b.cash) / bills).toFixed(1)}. I may be wrong about the turn.`, ['economy', '']); }
    else if (y.id === 'rising') add('money', 'turn', 0.3, 'It looks like things are turning up', `Household confidence has risen ${r(y.change)} points to ${r(y.mood)}. Loans are still cheap, but one good quarter is no proof.`, ['economy', '']);
    const l = s.history.slice(-3), x = B.add(l.map(q => B.actual(q.pl))), m = x.sales ? B.margin(x.l3, x.sales) : null, first = I.findings(s, 1)[0];
    if (m !== null && m < s.want.l3 - 5 && l.length === 3) add('money', 'margin', Math.min(1.5, (s.want.l3 - m) / 20), 'The margin is under what you require', `The EBT margin was ${E.dec(m)}% over three months, and you require ${s.want.l3}%.${first ? ' I would like a meeting about it.' : ''}`, ['meeting', '1']);
    else if (first && first.weight > Math.max(40000, h.pl.revenue * 0.08) && s.met !== s.month) add('money', 'meet-' + first.id, 0.4, 'I would like a meeting', `It is about this: ${first.title[0].toLowerCase()}${first.title.slice(1)}.`, ['meeting', '1']);
  },
};
/** Everything the employed managers could say now, the most important first in each area. */
export function voices(real, help = true, all = false) {
  if (!real.history.length || real.over) return []; const s = help ? Coach.coached(real) : real;
  const out = [], AREA = { cfo: 'money', production: 'production', sales: 'sales', marketing: 'marketing', ceo: 'management' };
  for (const x of C.managers) { const t = E.has(s, x.id) && P.get(s, x.id)?.turned; if (t && s.month - t.m <= 1) out.push({ who: x.id, area: AREA[x.id], id: `${x.id}-style-${t.m}`, level: 0.32, title: `${P.get(s, x.id).name} has become more ${t.to === 'balanced' ? (t.from === 'bold' ? 'careful' : 'daring') : t.to}`, text: `${t.why}. ${P.STYLES[t.to][x.id]}`, link: ['boss', x.id] }); }
  for (const x of C.managers) if (E.has(s, x.id)) SAY[x.id]?.(s, (area, id, level, title, text, link) => out.push({ who: x.id, area, id: `${x.id}-${id}`, level: r(level * 100) / 100, title, text, link }));
  // Room for the orders is said by whoever knows most about it, and a large shortage is brought up again every other month
  const g = Adv.growth(s); if (g) out.push({ who: g.who, area: 'production', id: `${g.who}-grow-${g.kind}`, level: r(g.level * 100) / 100, title: g.title, text: `${g.brief || g.why}${Adv.reined(s, g)}`, link: ['detail', 'grow'], ...(g.large ? { rest: 1 } : {}) });
  for (const c of [(s.month % 3 === 1 ? Ch.advice(s) : null)]) if (c) out.push({ who: c.who, area: 'product', id: `${c.who}-shoe-${c.quality}`, level: 0.6, title: `I would change to a ${nameOf(c.quality)} shoe`, text: `At ${kr(c.price)} I count on ${band(c.orders.later)} pairs a month once people believe in it, and about ${kr(r(c.gain / 1000) * 1000)} more a month than today. The worst month on the way would give about ${kr(r(c.deep.v / 10000) * 10000)}, or ${kr(r(c.poor.low / 10000) * 10000)} if fewer buy than I think. ${c.cost > 5000 ? `All months added up it costs about ${kr(r(c.cost / 10000) * 10000)} first, and it has paid for itself after ${c.back} months. ` : ''}Notice pay, idle lines and every country are counted, and a yes sets all of it.`, link: ['shoe', c.quality] });
  { const c = Ch.follow(s); if (c) out.push({ who: c.who, area: 'product', id: `${c.who}-shift-${c.m}-${c.plain ? 0 : c.n}`, level: c.undo || c.price || c.state === 'under' ? 0.75 : 0.45, title: `The ${nameOf(c.shoe)} shoe after ${c.n} ${c.n > 1 ? 'months' : 'month'}`, text: `${E.fmt(c.want)} pairs a month were ordered${c.plain ? '' : `, and I counted on ${band([c.lo, c.hi])}`}. The result before tax was ${kr(c.pre)} a month, against ${kr(c.before)} before the change. ${c.undo ? `It isn\u2019t working, and I would go back to ${nameOf(c.from)}.` : c.price ? s.plan.price === c.price.price || s.auto?.m === s.month && s.auto.done.some(x => x.key === 'price') ? `So I have changed the price to ${kr(s.plan.price)}.` : `I would ${c.price.price > s.plan.price ? 'raise' : 'lower'} the price to ${kr(c.price.price)} now.` : c.state === 'under' ? 'I would keep the price and make fewer pairs until the orders come.' : 'I would keep going as planned.'}`, link: c.undo ? ['shoe', c.from] : c.price ? ['shoe', c.shoe] : ['edit', 'price'] }); }
  { const c = Ch.rest(s), w = c?.list.find(y => y.key === 'workers'); if (c && (w || c.list.some(y => y.key === 'promo'))) out.push({ who: c.who, area: 'product', id: `${c.who}-rest-${s.shift.m}`, level: 0.9, title: `The change to ${nameOf(s.shift.to)} is only half done`, text: `${w ? `The plan for the staff was wrong. ${w.to > s.plan.workers ? `We need about ${w.to} people in production to make the orders in every country, and only ${s.plan.workers} stay. Those on notice can be asked to stay.` : `The orders take about ${w.to} people in production, and we have ${s.plan.workers}.`} ` : ''}${c.list.some(y => y.key === 'promo') ? 'The promotion still runs, and the plan counted on the full price. ' : ''}One yes sets what is left.`, link: ['shoe', s.shift.to] }); }
  for (const x of After.looks(s)) { const id = After.who(s, x.k); if (P.free(s, id) && (x.state === 'same' || x.state === 'unclear' && x.by !== 'you')) continue; const done = s.auto?.m === s.month && s.auto.done.some(y => y.key === x.k && y.to === x.from), w = After.words(s, x, done); out.push({ who: id, area: AREA[id], id: `${id}-after-${x.k}-${x.m}-${x.n}`, level: { failed: 0.65, unclear: 0.5, worked: 0.35, same: 0.25 }[x.state], title: w.title, text: w.text, link: After.LINK[x.k] }); }
  { const x = Gr.turn(s), id = ['sales', 'cfo'].find(y => E.has(s, y)); if (x && id) { const w = Gr.words(x); out.push({ who: id, area: AREA[id], id: `${id}-course-${x.dir}`, level: { down: 0.62, slow: 0.4, up: 0.35 }[x.dir], title: w.title, text: w.text, link: ['toreports', 'growth'], rest: 6 }); } }
  for (const x of C.managers) { const n = E.has(s, x.id) && s.plan.managers[x.id] && !s.people.picks[x.id] && !P.heir(s, x.id) ? P.retires(s, x.id) : null, p = P.get(s, x.id); if (n) out.push({ who: x.id, area: AREA[x.id], id: `${x.id}-retire-${p.till}-${n <= C.age.last ? 'last' : 'first'}`, level: n <= C.age.last ? 0.9 : 0.6, rest: 99, title: n <= C.age.last ? `I leave after ${name(p.till - 1)}, and nobody takes over yet` : `I retire after ${E.dated(p.till - 1)}`, text: `I am ${P.age(s, p)}, so it is time. ${n <= C.age.last ? 'If nobody is chosen, the job is empty when I go.' : `Choose who takes over, and they can work beside me for the last ${C.age.side} months. Then nothing is lost when I go.`}`, link: ['boss', x.id] }); }
  const ask = Hire.asks(real); if (ask) out.push({ who: ask.who, area: 'management', id: `${ask.who}-hire-${ask.id}`, level: ask.can ? 0.5 : 0.35, title: ask.title, text: ask.text, link: ['boss', ask.id] });
  // What only the advisor says points at something that can be opened without the manager, and what belongs to an employed CFO is left out
  const list = !s.coach ? out : out.map(v => (s.coach[v.who] ? { ...v, who: 'advisor', link: OPENS[v.link[1]] || v.link } : v)).filter(v => v.who !== 'advisor' || !['meeting', 'proposal'].includes(v.link[0]) && v.link[1] !== 'cash');
  return (all ? list : [...list.flatMap(v => trusted(s, v)), ...stuck(s)]).sort((a, b) => b.level - a.level);
}
/* ---------- Free rein: whoever may decide does it, and only brings up what is the owner's to decide or what stops them ---------- */
const YOURS = /^\w+-(outlook|shoe-|buy-|spare|makebuy|hire-|over|limit|budget-(first|year|turn)|far-\w+-loss)/, WAITS = /^(production-(grow-(season|costly|top)|idle|peak-\d+)|sales-late)/;
/** What needs somebody in another area who doesn't decide by themselves. */
const OTHERS = [[/^production-(pile|clear|full)/, ['marketing', 'sales']], [/^(production-cost|cfo-lag)/, ['sales']], [/^(cfo|sales|marketing)-grow-/, ['production', 'ceo']]];
/** What reaches the owner when the CEO runs the company: money that is about to run out, what the owner has kept, and how it went. */
const KEPT = /-(over|outlook|buy-|spare|course)/;
function trusted(s, v) {
  if (Run.handles(s) && /^\w+-(budget-(first|year|turn))/.test(v.id)) return [];
  if (/-retire-/.test(v.id)) return P.runs(s) && v.who !== 'ceo' ? [] : [v];
  if (!P.free(s, v.who)) return [v];
  if (P.runs(s)) return KEPT.test(v.id) && !(s.people.run.abroad && /-outlook/.test(v.id)) && !(s.people.run.payout && /-spare/.test(v.id)) ? [{ ...v, once: /-over/.test(v.id) ? 0 : 1 }] : [];
  if (YOURS.test(v.id) || /-(shift|after)-/.test(v.id)) return [{ ...v, rest: Math.max(12, v.rest || 0) }];
  if (/-course-/.test(v.id)) return [{ ...v, once: 1 }];
  const o = OTHERS.find(x => x[0].test(v.id)); if (o && !o[1].some(id => P.free(s, id))) return [v];
  return WAITS.test(v.id) && !(s.auto?.m === s.month && s.auto.done.some(x => x.who === v.who)) ? [{ ...v, level: Math.min(v.level, 0.3), once: 1 }] : [];
}
/** What the limit, the account or the bank stops, with a yes that settles it. */
const stuck = s => (s.auto?.m !== s.month || P.runs(s) ? [] : s.auto.held.filter(x => x.ask)).map(x => ({ who: x.who, area: { cfo: 'money', ceo: 'management' }[x.who] || x.who, id: `${x.who}-ask-${x.key}`, level: 0.9, title: `I need your yes: ${x.name[0].toLowerCase()}${x.name.slice(1)}`, text: [x.for, x.why].filter(Boolean).join(' '), link: ['auto', ''], rest: 2 }));
const OPENS = { adtips: ['edit', 'channels'], capital: ['edit', 'loan'], assets: ['edit', 'lines'] };
/** What is new: not said before, or clearly worse than when it was. heard keeps what you have read, and stays silent for a year and a half after that: an answer that isn't given is also an answer. */
const QUIET = 18;
const fresh = (s, x) => { const h = s.heard?.[x.id]; return !h || !x.once && x.level > h.level * 1.5 + 0.05 || s.month - h.m > (x.once ? 36 : Math.max(QUIET, x.rest || 0)); };
export const news = (s, area, list = voices(s)) => list.filter(x => (!area || x.area === area) && fresh(s, x));
/** What an open bar shows: the new things, and those you read this month. At most two. */
export const shown = (s, area, list = voices(s)) => list.filter(x => x.area === area && (fresh(s, x) || s.heard[x.id].m === s.month)).slice(0, 2);
export function hear(s, area, list) { for (const x of shown(s, area, list)) s.heard[x.id] = { level: x.level, m: s.month }; }
/** Everything said in a meeting is heard, wherever on Home it belongs. */
export function heardAll(s, list) { for (const x of list) if (fresh(s, x)) s.heard[x.id] = { level: x.level, m: s.month }; }

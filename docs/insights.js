// What isn't working, and why. Reads only months that are closed: nothing here looks ahead or tells the player what to choose.
// Each finding has the business logic in words, the figures behind it, and the decisions it hangs on. Pure functions, no page code.
import * as Lab from './lab.js';
import * as Cam from './campaigns.js';
import { split } from './stores.js';
import * as S from './strategy.js';
import * as Pay from './pay.js';
import * as St from './staff.js';
import { COMPANY as C } from './company.js';
import * as Ads from './ads.js';
import * as Dm from './demand.js';
import * as E from './engine.js';
import * as Life from './model.js';
import * as B from './budget.js';
import * as Rs from './research.js';
import * as M from './rivals.js';
import { why as ranOut } from './planning.js';
import * as Mk from './markets.js';

const r = Math.round, kr = n => E.fmt(n) + '\u00a0kr', pct = v => E.dec(v) + '%', pairs = n => `${E.fmt(n)} pairs`;

/** What must be paid this month whatever is made or sold, with today's staff, lines and campaigns. */
export function fixedCosts(s) {
  const ads = Ads.total(s.plan.ads) + Cam.fees(s), service = St.serving(s).cost;
  return [
    ['Production staff', St.wages(s, 'workers')], ['Production lines, rent', s.lines * E.lineRent(s) + E.repairs(s)], ['Sales team', St.wages(s, 'reps')], ['Customer service', service], ['Marketing', ads],
    ['Managers', E.managerCost(s)], ['FP&A', E.analystCost(s)], ['M&A manager', E.mnaCost(s)], ['Your own pay', E.ownerCost(s)], ['Office and bookkeeping', E.officeCost(s)], ['Premises', E.placeOf(s).rent], ['R&D', Lab.monthly(s)], ['Demand report every month', Dm.standing(s) ? Dm.monthly(s, Dm.standing(s)) : 0], ['New model', s.model || s.plan.model ? r(E.modelCost(s) / C.model.months) : 0],
    ['Offices and ads abroad', Mk.fixed(s)], ['Interest', r(s.b.loan * E.rate(s) / 12)], ['Wear on equipment', s.lineAssets.reduce((a, x) => a + Math.min(x.left, x.monthly), 0)],
  ].filter(x => x[1]);
}

/** Findings for one or several closed months, the ones that cost most first. */
export function findings(s, n = 1) {
  const list = s.history.slice(-n); if (!list.length) return [];
  const h = list[list.length - 1], at = s.history.length - list.length, prev = s.history[at - 1], out = [], many = list.length > 1, each = many ? ' a month' : '';
  const sum = k => list.reduce((a, x) => a + Mk.home(x.pl)[k], 0), whole = list.reduce((a, x) => a + x.pl.pretax - (x.pl.odd || 0), 0), tot = k => list.reduce((a, x) => a + x[k], 0), per = v => r(v / list.length);
  const add = (id, weight, title, text, figures, links) => out.push({ id, weight, title, text, figures, links });
  const rev = sum('revenue'), sold = tot('sold'), direct = -sum('material') - sum('shipping'), pre = sum('pretax') - sum('odd'), fixed = rev - direct - pre, left = sold ? (rev - direct) / sold : 0, wanted = tot('want'), missed = tot('missed');

  if (h.b.cash < 0) add('overdraft', 1e9, 'You are living on the overdraft', `The account is ${kr(-h.b.cash)} below zero. It costs ${E.OVERDRAFT_RATE * 100}% a year, and at ${kr(E.overdraft(s))} the bank says stop. A company fails when it can't pay, even if it makes a profit.`, [['Cash', kr(h.b.cash)], ['Owed by shops', kr(h.b.receivables)], ['Tied up in stock', kr(h.b.inventory)], ['Bills to pay', kr(h.b.payables)]], ['loan', 'terms', 'make']);

  if (s.under) add('under', 9e8, 'The company owes more than it owns', `Equity is ${kr(E.equity(s))}, and it has been negative for ${s.under > 1 ? `${s.under} months` : 'a month'}. After ${C.bank.under} months in a row the bank says stop, even if there is money in the account.`, [['Equity', kr(E.equity(s))], ['Loan', kr(s.b.loan)]], ['price', 'channels']);

  if (pre < 0 && whole < 0 && sold && left <= 0) add('pair', -pre * 2, 'You lose money on every pair', `A pair brought in ${kr(rev / sold)} on average, but the variable costs, material and delivery, were ${kr(direct / sold)}. The contribution is negative, so selling more makes the loss bigger.`, [['Sales per pair', kr(rev / sold)], ['Variable costs per pair', kr(direct / sold)], ['Contribution per pair', kr(left)]], ['price', 'quality', 'delivery', 'promo']);
  else if (pre < 0 && whole < 0) add('breakeven', -pre * 1.5, sold ? 'Sales don\u2019t cover the fixed costs' : 'You had no shoes to sell', sold ? `Each pair contributed ${kr(left)} after its variable costs, material and delivery. The fixed costs were ${kr(per(fixed))}${each}, so it took ${pairs(Math.ceil(fixed / left / list.length))}${each} to break even. You sold ${E.fmt(per(sold))}. More pairs, a higher contribution per pair or lower fixed costs closes the gap.` : `The fixed costs of ${kr(per(fixed))}${each} are there also when nothing is sold. ${pairs(wanted)} were ordered, but the shelves were empty.`, [['Contribution per pair', kr(left)], ['Fixed costs' + each, kr(per(fixed))], ['Break-even', sold ? pairs(Math.ceil(fixed / left / list.length)) : '\u2013'], ['Sold' + each, pairs(per(sold))]], ['price', 'channels', 'workers', 'reps']);

  const wages = tot('workers') * Pay.worker(s), idle = -sum('idle');
  if (wages && list.every(h => (h.place || 'factory') === 'factory') && idle > wages * 0.2) add('idle', idle, 'You pay for work that isn\u2019t done', `The production staff could make ${pairs(per(list.reduce((a, x) => a + x.workers * (x.output || C.worker.output), 0)))}${each}, and made ${E.fmt(per(tot('made')))}. Wages are the same either way, so ${kr(idle)} went to idle time.`, [['Room with this staff' + each, pairs(per(list.reduce((a, x) => a + x.workers * (x.output || C.worker.output), 0)))], ['Made' + each, pairs(per(tot('made')))], ['Idle time', kr(idle)]], ['make', 'workers']);

  if (missed > wanted * 0.05 && missed > 15) {
    const count = ranOut(h);
    const staff = h.workers * (h.output || C.worker.output), room = h.lines * C.line.capacity, cap = Math.min(staff, room);
    const why = count ? count.text : h.place && h.place !== 'factory' ? `${s.plan.follow && E.has(s, 'production') ? 'Your purchasing manager' : 'You'} ordered ${E.fmt(h.made)} from the supplier in ${E.monthName(h.m)}, and there was room for ${E.fmt(h.can ?? E.placeOf(h).room)}.` : h.can < cap * 0.95 ? `The storage was the limit in ${E.monthName(h.m)}: there was room for ${pairs(h.can)} more.` : h.made < cap * 0.95 ? `In ${E.monthName(h.m)} ${s.plan.follow && E.has(s, 'production') ? 'your production manager had' : 'you made'} ${E.fmt(h.made)}${s.plan.follow && E.has(s, 'production') ? ' made' : ''}, with staff and lines for ${E.fmt(cap)}.` : staff < room ? `The staff was the limit in ${E.monthName(h.m)}: ${h.workers} people make ${pairs(staff)}, while the lines have room for ${E.fmt(room)}.` : `The lines were the limit in ${E.monthName(h.m)}: ${pairs(room)} at most.`;
    add('missed', Math.max(0, missed * left) + 5000, 'Demand was higher than supply', `${pairs(wanted)} were ordered and ${E.fmt(sold)} delivered. ${left > 0 ? `Each pair contributes ${kr(left)}, so the opportunity cost of the empty shelves was about ${kr(r(missed * left / 1000) * 1000)}. ` : ''}${why}${list.every(x => x.missed > x.want * 0.15) && h.fair > 2 ? ' The price was also low compared with what customers were ready to pay.' : ''}`, [['Ordered', pairs(wanted)], ['Delivered', pairs(sold)], ['Excess demand', pairs(missed)], ...(l => l.every(x => x.known) && l.some(x => x.web.want) && l.some(x => x.shops.want) ? [['Of that online', pairs(l.reduce((a, x) => a + x.web.missed, 0))], ['Of that from shops', pairs(l.reduce((a, x) => a + x.shops.missed, 0))]] : [])(list.map(split)), ['Contribution per pair', kr(left)], ...(left > 0 ? [['Lost contribution', kr(missed * left)]] : [])], ['make', 'workers', 'lines', 'price']);
  }
  const usual = list.reduce((a, x) => a + Mk.all(x).want, 0) / list.length;
  if (h.units > usual && h.units > 150) add('stock', h.b.inventory * 0.3, 'Supply is higher than demand', `${pairs(h.units)} were left in stock, as much as ${usual ? `${(h.units / usual).toFixed(1)} months of orders` : 'you could sell in months'}. ${kr(h.b.inventory)} has been spent on shoes that nobody has paid for yet, and that money can\u2019t work anywhere else.`, [['In stock', pairs(h.units)], ['Orders' + each, pairs(per(wanted))], ['Value of the stock', kr(h.b.inventory)]], ['make', 'promo', 'channels']);

  if (h.fair <= -4) { const near = s.rivals.list.filter(v => !v.closed && Rs.quality(s, v) === h.quality).map(v => [M.about(v).name, kr(M.shelf(v))]); add('price', rev * 0.12, 'The price is high for what you offer', `A customer weighs the price against material and reputation. ${kr(h.price)} is more than most expect for a ${C.qualities.find(q => q.id === h.quality).name.toLowerCase()} shoe from a brand with a reputation of ${h.brand}. At that price demand is lower, and so is satisfaction.`, [['Your price', kr(h.price)], ['Your reputation', h.brand], ...near], ['price', 'quality', 'promo']); }

  const ads = -sum('marketing'), ad0 = Ads.sum(list);
  if (ads > rev * 0.14 && rev) add('ads', ads * 0.4, 'Marketing takes a large part of sales', `Of every 100 kr you sold for, ${r(ads / rev * 100)} kr went to marketing. ${prev ? `${h.aware} of 100 people know the brand, compared with ${prev.aware} before. ` : ''}Marketing pays when the extra pairs contribute more than the ads cost, and each extra krona reaches fewer new people than the one before (diminishing returns).`, [['Marketing', kr(ads)], ['Share of sales', pct(ads / rev * 100)], ...(ad0.clicks ? [['Sales from the ads', kr(ad0.sales)], ['Sales for each krona of ads', ad0.roas.toFixed(1) + ' kr']] : []), ...(left > 0 ? [['Pairs needed to pay for it', pairs(Math.ceil(ads / left))]] : []), ['Know the brand', `${h.aware} of 100`]], ['channels']);

  const team = -sum('salesStaff'), shopPairs = sold - tot('online'), shops = sum('wholesale') + (sold ? sum('material') * shopPairs / sold : 0);
  if (sold && team > shops) add('team', team - shops, 'The sales team costs more than the shops bring in', `After material, sales to shops left ${kr(shops)}. The team that looks after them cost ${kr(team)}. ${missed > wanted * 0.05 ? 'Online customers are served first, so the shops went without when the stock ran out. ' : ''}New shops take time to win, but each salesperson has to be paid by the shops they serve.`, [['Sales to shops', kr(sum('wholesale'))], ['Left after material', kr(shops)], ['Sales team', kr(team)]], ['reps', 'price', 'terms']);

  if (!many && prev && h.promo && h.promo !== 'none' && prev.promo === 'none' && h.online) {
    const unit = x => -(x.pl.material / Math.max(1, x.sold)) - x.pl.shipping / Math.max(1, x.online), now = h.pl.online - h.online * unit(h), season = C.season[h.m % 12] / C.season[prev.m % 12], then = (prev.pl.online - prev.online * unit(prev)) * season, gave = h.online * h.price - h.pl.online;
    if (now < then) add('promo', then - now + gave * 0.2, 'The promotion didn\u2019t pay for itself', `The discount gave away ${kr(gave)}. You sold ${pairs(h.online)} online, compared with ${E.fmt(prev.online)} the month before, and what was left after material and delivery was ${kr(now)}. The month before, adjusted for the season, it was ${kr(then)}.`, [['Given away', kr(gave)], ['Left online with the promotion', kr(now)], ['Left the month before, in season', kr(then)]], ['promo', 'price']);
  }
  const hit = list.filter(x => x.market?.factor), f = hit.length ? hit.reduce((a, x) => a + x.market.factor, 0) / hit.length : 1;
  { const n = r(list.reduce((a, x) => a + (x.left?.lost || 0), 0)); if (n >= 10) { const low = list.reduce((a, x) => a + (x.left?.gone.low || 0), 0); add('rise', n * 60, 'The higher price drove customers away', `About ${E.fmt(n)} people who used to come back have left since the price went up${low > n / 2 ? ', most of them those who compare prices' : ''}. They were used to paying less. A smaller step, or a rise together with a new model, keeps more of them. New customers who accept the price come more slowly.`, [['Customers who left', E.fmt(n)], ['Price-conscious among them', E.fmt(low)]], ['price', 'model', 'quality']); } }
  if (f < 0.955 && s.rivals.list.some(v => Rs.level(s, v.id) > 1)) { const who = M.pushed(hit).sort((a, b) => a.effect - b.effect).filter(x => x.effect < -0.3 && Rs.level(s, x.id) > 1).slice(0, 3); add('rivals', rev * (1 - f) * 0.6, 'Competitors took customers from you', `They took about ${r((1 - f) * 100)}% of the orders you would have had in a normal market${who[0] ? `, ${who[0].name} most of all` : ''}. ${Rs.copies(s).length ? 'Some of them sell a copy of your shoe. ' : ''}Customers compare price, quality, reputation and how new the model is.`, who.map(x => [x.name, pct(x.effect)]), ['price', 'quality', 'channels', 'model']); }

  for (const mk of Mk.open(s)) {
    const x = Mk.info(mk.id), l = Mk.past(s, mk.id).slice(-n), left = l.reduce((a, y) => a + y.left, 0), of = k => l.reduce((a, y) => a + y[k], 0); if (!l.length || left >= 0 || Mk.past(s, mk.id).length < 4) continue;
    const goods = of('goods') + of('sent') + of('duty') + of('back') + of('agent'), per2 = of('sold') ? (of('rev') - goods) / of('sold') : 0;
    add('far-' + mk.id, -left * 1.2, `${x.name} doesn\u2019t carry its own costs`, `${pairs(of('sold'))} sold there left ${kr(of('rev') - goods)} after goods, freight, customs and returns. The office and the ads cost ${kr(of('office') + of('adCost'))}. ${per2 <= 0 ? 'Every pair is sold at a loss, so more sales don\u2019t help.' : `It takes ${pairs(Math.ceil((of('office') + of('adCost')) / per2 / l.length))} a month to cover that. A new brand needs time to become known, and ${l[l.length - 1].aware} of 100 people there know yours.`}`, [['Sales', kr(of('rev'))], ['Goods', kr(-of('goods'))], ['Freight, customs, returns', kr(-(of('sent') + of('duty') + of('back')))], ...(of('agent') ? [['The agent', kr(-of('agent'))]] : []), ['Ads', kr(-of('adCost'))], ['Office', kr(-of('office'))], ['Left', kr(left)]], ['market_' + mk.id]);
  }
  const climate = list.reduce((a, x) => a + (x.climate || 1), 0) / list.length;
  if (climate < 0.94) add('climate', rev * (1 - climate) * 0.7, 'Households hold on to their money', `Times are harder than usual. People buy fewer shoes and compare prices more, which cost you about ${r((1 - climate) * 100)}% of the orders online. It hits premium shoes most and basic ones least, and nobody knows how long it lasts.`, [...(s.eco?.hist || []).slice(-3).map(x => [`Household confidence, ${E.monthName(x.m + 120)}`, x.mood]), ['Orders' + each, pairs(per(wanted))]], ['make', 'price', 'quality', 'loan']);
  if (h.aged && h.aged.lost > rev * 0.01) add('aged', h.aged.lost, 'Old shoes went to an outlet', `${E.fmt(h.aged.n)} pairs ${h.aged.end ? 'of the old model were left when the new one arrived' : 'had stood for longer than two months of sales'}, and sold for ${kr(h.aged.lost)} less than they cost. ${h.aged.end ? 'An offer in the last months of a model, or fewer pairs then, loses less.' : 'Fewer pairs ordered, or an offer, loses less.'}`, [['Pairs to the outlet', E.fmt(h.aged.n)], ['Loss', kr(h.aged.lost)]], ['make', 'promo']);
  if (Life.flopped(s) && !s.model && s.fresh < 1) add('model', rev * (1.05 - h.fresh) * 0.5, 'The new model didn\u2019t catch on', `Interest in it stopped at about ${r(h.fresh * 100)}, where 100 is ordinary. It happens to everyone who launches shoes, and the interest won\u2019t come later.`, [['Interest in the model', pct(h.fresh * 100)], ['Orders' + each, pairs(per(wanted))]], ['model', 'price']);
  else if (h.fresh < 0.9 && !s.model && Life.ripe(s)) add('model', rev * (1 - h.fresh) * 0.4, 'The model is getting old', `Interest in it is about ${r((1 - h.fresh) * 100)}% below an ordinary model. With the same price and marketing you get fewer orders each month.`, [['Interest in the model', pct(h.fresh * 100)], ['Orders' + each, pairs(per(wanted))]], ['model', 'price']);

  if (h.sat < s.want.satisfaction - 2 && h.parts) {
    const best = { 'Delivery time': 24, 'Customer service': 22, 'Quality of the shoes': 14, 'Price compared with what feels fair': 5, 'Orders not delivered': 0 }, p = h.parts.filter(x => x[0] in best).sort((a, b) => (a[1] - best[a[0]]) - (b[1] - best[b[0]]));
    add('sat', 14000 + (s.want.satisfaction - h.sat) * 400, 'Customers are less satisfied than you want', `Satisfaction is ${r(h.sat)} and your target is ${s.want.satisfaction}. ${p[0][0]} held it back most. Unhappy customers don\u2019t come back, so each new order has to be bought with marketing.`, h.parts.map(x => [x[0], (x[1] > 0 ? '+' : '') + E.fmt(x[1])]), ['delivery', 'service', 'quality', 'price']);
  }
  const known = list.filter(x => x.base !== undefined), won = known.reduce((a, x) => a + x.online - x.again, 0), again = known.reduce((a, x) => a + x.again, 0), lost = known.reduce((a, x) => a + x.lost, 0);
  if (lost > won && lost > 20) add('leaving', (lost - won) * Math.max(0, left) * 0.3 + 8000, 'You lose more customers than you win', `${E.fmt(lost)} customers left and ${E.fmt(won)} new ones came. Those who leave no longer buy, so later months get fewer orders unless marketing replaces them.`, [['New customers', E.fmt(won)], ['Returning customers', E.fmt(again)], ['Lost customers', E.fmt(lost)], ['Customer base', E.fmt(h.base)], ['Satisfaction', r(h.sat)]], ['delivery', 'service', 'quality', 'make']);
  const each1 = won ? -known.reduce((a, x) => a + x.pl.marketing, 0) / won : 0;
  const seen = list.filter(x => x.ads), ad = Ads.sum(seen), adLeft = ad.orders * left - ad.clickSpend;
  if (left > 0 && ad.clicks > 300 && ad.rate < 0.8 && seen.reduce((a, x) => a + x.adsWant, 0) < ad.orders * 1.2) add('clicks', Math.max(6000, -adLeft * 0.5), 'Many click, but few buy', `The ads gave ${E.fmt(ad.clicks)} clicks and ${E.fmt(ad.orders)} orders. That is ${pct(ad.rate)}. The ads do their job, and something in the shop stops people: the price, the reputation or how satisfied others are.`, [['Cost per click', kr(ad.cpc)], ['Clicks that became orders', pct(ad.rate)], ['Price', kr(h.price)], ['Reputation', h.brand], ['Satisfaction', r(h.sat)]], ['price', 'quality', 'delivery', 'channels']);
  if (left > 0 && each1 > left && !out.some(x => x.id === 'ads')) add('cac', Math.min(ads, 60000) * 0.3, 'A new customer costs more than a pair contributes', `Marketing cost ${kr(each1)} for each new customer, and a pair contributed ${kr(left)}. It only pays if they come back.`, [['Customer acquisition cost', kr(each1)], ['Contribution per pair', kr(left)], ['Returning customers', E.fmt(again)]], ['channels', 'delivery', 'service', 'price']);
  const lead = E.managerCost(s);
  { const n = -list.reduce((a, x) => a + (x.pl.impairment || 0), 0), d = [...(s.deals || [])].sort((a, b) => b.price - a.price)[0]; if (n && d) add('impairment', n, 'A purchase was worth less than you paid', `Goodwill was written down by ${kr(n)}. It is tested against what the business earns, and that wasn\u2019t enough to carry it. No money left the account now, because it was paid when you bought ${M.about(d).name}.`, [['Paid for ' + M.about(d).name, kr(d.price)], ['Goodwill then', kr(d.goodwill)], ['Goodwill left', kr(s.b.goodwill)]], ['price', 'workers', 'reps']); }
  if (lead && rev && lead * list.length > rev * 0.12) add('managers', lead * list.length * 0.25, 'Managers cost a lot for a company this size', `The managers you have now cost ${kr(lead)} a month, against sales of ${kr(per(rev))}${each}. A manager pays off when the gain is spread over many pairs, shops or loans.`, [['Managers a month', kr(lead)], ['Sales' + each, kr(per(rev))], ['Share of sales', pct(lead * list.length / rev * 100)]], ['managers', 'workers', 'reps']);
  const interest = -sum('interest'), before = pre + interest;
  if (interest > 5000 * list.length && interest > before * 0.25) add('interest', interest, 'The bank takes a large part of the profit', before > 0 ? `Before interest you earned ${kr(before)}, and ${kr(interest)} of it went to the bank. Borrowed money only helps if it earns more than it costs.` : `The business didn\u2019t earn anything before interest, and the loans cost another ${kr(interest)}. Borrowed money only helps if it earns more than it costs.`, [['Profit before interest', kr(before)], ['Interest', kr(interest)], ['Loan', kr(h.b.loan)]], ['loan', 'dividend']);

  const net = sum('net'), cash = h.b.cash - list[0].open.cash;
  if (net > 0 && cash < 0) { const why = E.bridge(many ? E.sum(list) : h).slice(1).filter(x => x[1] < 0).sort((a, b) => a[1] - b[1]); add('cash', Math.min(-cash, 60000) * 0.6, 'A profit, but less money in the bank', `You earned ${kr(net)}, yet cash fell by ${kr(-cash)}. Profit is counted when you sell, cash when somebody pays. The largest reason: ${why[0][0].toLowerCase()}.`, why.slice(0, 4).map(x => [x[0], kr(x[1])]), ['terms', 'make', 'loan']); }

  const e = s.estimate, on = e && list.every(x => x.m < 12) ? list.reduce((a, x) => a + B.expected(s, x.m), 0) : 0;
  if (on && wanted < on * 0.85) {
    const last = h.price === e.price, got = wanted ? r(fixed / wanted) : 0;
    add('estimate', Math.max(9000, (on - wanted) * Math.max(0, left) * 0.7), 'Fewer orders than you counted on', `You counted on ${pairs(on)} and ${E.fmt(wanted)} were ordered. ${wanted ? `The fixed costs are the same, so each ordered pair had to carry ${kr(got)} of them instead of ${kr(r(fixed / on))}. ` : ''}${last ? `Your price of ${kr(e.price)} was worked out for the higher number.` : ''}`, [['You counted on', pairs(on)], ['Ordered', pairs(wanted)], ['Fixed costs', kr(fixed)], ['Price', kr(h.price)]], ['price', 'channels', 'budget']);
  }
  const g = B.follow(s, h.m - h.m % 12, h.m);
  if (!out.some(x => x.id === 'estimate') && g && g.budget.sales && g.to - g.from > 1) { const gap = B.margin(g.actual.sales - g.budget.sales, g.budget.sales); if (gap < -8) add('budget', 16000, 'Sales are below your own budget', `So far this year you have sold for ${kr(g.actual.sales)}. Your budget said ${kr(g.budget.sales)}, so you are ${pct(-gap)} behind. The costs you planned were based on that higher figure.`, [['Sales', kr(g.actual.sales)], ['Budget', kr(g.budget.sales)], ['Profit before tax', kr(g.actual.l3)], ['Budget', kr(g.budget.l3)]], ['budget', 'price', 'channels']); }
  return out.sort((a, b) => b.weight - a.weight);
}

/** What does work, from the same months. */
export function works(s, n = 1) {
  const list = s.history.slice(-n); if (!list.length) return [];
  const x = B.add(list.map(h => B.actual(h.pl))), h = list[list.length - 1], out = [], got = id => B.margin(x[id], x.sales), prev = s.history[s.history.length - list.length - 1];
  if (x.sales && got('l3') >= s.want.l3) out.push(['Profitable enough', `The EBT margin was ${pct(got('l3'))}. You require ${s.want.l3}%.`, 'l3']);
  else if (x.sales && got('l1') >= s.want.l1) out.push(['A good margin on each pair', `The gross margin was ${pct(got('l1'))}. You require ${s.want.l1}%, so price and material fit together.`, 'l1']);
  const sized = Rs.market(s), m = sized && h.market, p = sized && prev?.market, share = y => (y.pl.revenue - (y.pl.abroad || 0)) / y.market.all * 100;
  if (m?.all && p?.all && share(h) > share(prev) + 0.5) out.push(['You are taking market share', `${pct(share(h))} of the sales in the market, up from ${pct(share(prev))}.`, 'share']);
  const want = list.reduce((a, y) => a + y.want, 0), missed = list.reduce((a, y) => a + y.missed, 0);
  if (want && missed <= want * 0.02) out.push(['Customers got their shoes', `${pct((want - missed) / want * 100)} of the orders were delivered.`, 'delivered']);
  const on = list.every(y => y.m < 12) ? list.reduce((a, y) => a + (B.expected(s, y.m) || 0), 0) : 0;
  if (on && want >= on * 0.95) out.push([want > on * 1.15 ? 'More orders than you counted on' : 'Your sales estimate held', `You counted on ${pairs(on)} and ${E.fmt(want)} were ordered.`, 'held']);
  const known = list.filter(y => y.base !== undefined), on2 = known.reduce((a, y) => a + y.online, 0), again = known.reduce((a, y) => a + y.again, 0);
  if (on2 && again >= on2 * 0.25) out.push(['Customers come back', `${pct(again / on2 * 100)} of the pairs sold online went to returning customers, who buy without marketing.`, 'back']);
  if (h.sat >= s.want.satisfaction) out.push(['Satisfied customers', `Satisfaction is ${r(h.sat)}, and your target is ${s.want.satisfaction}.`, 'sat']);
  return out;
}

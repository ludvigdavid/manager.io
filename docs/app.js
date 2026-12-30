import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import { esc, ic, ck, seg, chart, short, num, roll, setNum, formats } from './parts.js';
import * as R from './reports.js';
import * as B from './budget.js';
import * as S from './strategy.js';
import * as Setup from './setup.js';
import * as M from './rivals.js';
import * as I from './insights.js';
import * as U from './update.js';
import * as Clock from './clock.js';

export const VERSION = '0.15.1';
const $ = id => document.getElementById(id), fmt = E.fmt, NB = '\u00a0';
const kr = n => fmt(n) + NB + 'kr', signed = n => (n > 0 ? '+' : '') + fmt(n);

const unit = f => v => `${f(v)}<small>kr</small>`;
formats({ n: fmt, kr, signed, pct: v => v.toFixed(1).replace('-', '\u2212') + '%', short: v => short(v) + ' kr', big: unit(fmt), bigSigned: unit(v => signed(Math.round(v))) });
const share = (a, b) => (b ? a / b * 100 : 0);

// Saved on this device. Everything still works if storage is blocked.
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };
const set = { theme: 'auto', ...store.get('manager-settings') };
let s, tab = 'home', busy = false, sheet = null;
const ui = { hero: 'cash', report: 'bs', span: 'month', at: null, budget: 'follow', undo: null, page: 'aims', rank: 'share' };
const save = () => store.set('manager-game', s);

const last = () => s.history[s.history.length - 1];
const mlabel = m => E.monthName(m).slice(0, 3);
const slot = (id, html) => { const e = $(id); if (e) e.innerHTML = html; };

/* ---------- Views ---------- */
const TABS = [['home', 'Home', 'home'], ['plan', 'Plan', 'plan'], ['budget', 'Budget', 'target'], ['money', 'Reports', 'doc'], ['strategy', 'Strategy', 'flag']];
const row = (o) => `<${o.a ? 'button' : 'div'} class="row ${o.c || ''}" ${o.a ? `data-a="${o.a}" data-id="${o.id || ''}"` : ''}>${o.icon ? `<span class="tile">${ic(o.icon)}</span>` : ''}<span class="t">${o.t}${o.sub ? `<small>${o.sub}</small>` : ''}</span>${o.v !== undefined ? `<span class="v">${o.v}</span>` : ''}${o.a ? ic('go', 'go') : ''}</${o.a ? 'button' : 'div'}>`;

const HERO = {
  cash: { name: 'Cash', now: () => (now || Clock.live(s)).cash, of: h => h.b.cash, type: 'line' },
  profit: { name: 'Profit', now: () => last()?.pl.net ?? 0, of: h => h.pl.net, type: 'bar' },
  value: { name: 'Company value', now: () => last()?.value ?? E.valuation(s), of: h => h.value, type: 'line' },
};
function heroText(i) {
  ui.peek = !(i === null || i === undefined);
  const H = HERO[ui.hero], h = i === null || i === undefined ? null : s.history.slice(-12)[i];
  const v = h ? H.of(h) : H.now(), l = last();
  setNum($('hero-n'), 'hero', v, 'big', { now: !!h || (ui.hero === 'cash' && s.clock.run && speed()[0] === 'fast') }); $('hero-n')?.classList.toggle('neg', v < 0);
  slot('hero-t', h ? `${E.monthName(h.m)}, year ${E.yearOf(h.m)}` : ui.hero === 'cash' && Clock.begun(s) ? `${signed(now.cash - s.b.cash)} kr since 1 ${E.monthName(s.month)}` : !l ? 'Opening balance' : ui.hero === 'cash' ? `${signed(l.b.cash - l.open.cash)} kr in ${E.monthName(l.m)}` : ui.hero === 'profit' ? `Net profit in ${E.monthName(l.m)}` : 'Estimate based on profit, reputation and net cash');
}
const drawHero = () => { const H = HERO[ui.hero], d = s.history.slice(-12).map(h => ({ x: mlabel(h.m), y: H.of(h) })); if (d.length > 1) chart($('hero-c'), { type: H.type, data: d, label: H.name, onPick: heroText }); else heroText(); };

/* What the closed months show. The reasoning is in insights.js, and nothing here looks ahead. */
const findingRows = (n, max, months = 1) => I.findings(s, months).slice(0, max).map(x => `<button class="row" data-a="finding" data-id="${x.id}" data-v="${months}"><span class="t"><b class="fb">${x.title}</b><small>${x.text}</small></span>${ic('go', 'go')}</button>`).join('');
function insightView() {
  if (!last()) return `<h3>${Clock.begun(s) ? 'Your first month' : 'Before you start'}</h3><section class="pan list">${row({ a: 'edit', id: 'make', t: 'Make your first shoes', sub: s.plan.make ? `${fmt(s.plan.make)} pairs in ${E.monthName(s.month)}` : 'The shelves are empty. Decide how many pairs to make' })}${row({ a: 'numbers', t: 'Your numbers', sub: 'Costs, capacity and season. What you need to work out how much to make and sell' })}${s.estimate ? row({ a: 'tab', id: 'budget', t: 'Your first budget', sub: `${fmt(B.expected(s, 0))} pairs in January, ${fmt(s.estimate.online + s.estimate.shops)} in an average month` }) : row({ a: 'even', t: 'Break-even', sub: 'How many pairs a month it takes to cover your costs' })}</section>`;
  const m = E.monthName(last().m), held = s.met === s.month;
  return `<h3>After ${m}</h3><section class="pan list icons">${E.has(s, 'cfo') ? row({ a: 'meeting', id: 1, icon: 'people', t: held ? `The ${m} meeting` : 'Call the monthly meeting', sub: held ? 'Go through it again' : `Your CFO has gone through ${m}` }) : ''}${row({ a: 'result', icon: 'target', t: `The result for ${m}`, sub: 'Profit, sales and cash' })}${row({ a: 'toreports', icon: 'doc', t: `The reports for ${m}`, sub: 'Income statement, balance sheet and cash flow' })}${E.has(s, 'cfo') || s.over ? '' : row({ a: 'edit', id: 'managers', icon: 'person', t: s.plan.managers.cfo ? 'Your CFO starts next month' : 'You have no CFO', sub: s.plan.managers.cfo ? 'Then you can call a meeting after each month' : 'You read the reports and draw the conclusions yourself' })}</section>`;
}
/* The monthly meeting with the CFO: a short agenda. n is how many closed months it covers. */
function meetingSheet(n = 1) {
  n = Math.min(+n || 1, s.history.length); s.met = s.month; save();
  const h = s.history.slice(-n), a = h[0].m, z = last().m, x = B.add(h.map(y => B.actual(y.pl))), f = B.follow(s, a, z), plan = f && f.from === a && f.budget.sales ? f.budget : null, cash = last().b.cash - h[0].open.cash;
  const good = I.works(s, n), bad = I.findings(s, n), decide = [...new Set(bad.slice(0, 3).flatMap(y => y.links.slice(0, 2)))].slice(0, 4);
  const li = (t, v, b) => `<div class="row"><span class="t">${t}${b === undefined ? '' : `<small>Budget ${b}</small>`}</span><span class="a">${v}</span></div>`;
  const spans = [[1, E.monthName(z)], [3, '3 months'], [12, '12 months']].filter(y => y[0] <= s.history.length).map(y => [String(y[0]), y[1]]);
  open(`${title(n === 1 ? `${E.monthName(z)} meeting` : `${E.monthName(a)} to ${E.monthName(z)}`)}${spans.length > 1 ? seg('mspan', spans, String(n), 'Period') : ''}
    <h3>1. The result</h3><section class="pan list">${li('Sales', kr(x.sales), plan ? kr(plan.sales) : undefined)}${li('Profit before tax', kr(x.l3), plan ? kr(plan.l3) : undefined)}${li('Margin before tax', x.sales ? pctf(B.margin(x.l3, x.sales)) : '\u2013', plan ? pctf(B.margin(plan.l3, plan.sales)) : undefined)}${li('Change in cash', signed(cash) + NB + 'kr')}</section>
    <h3>2. What is working</h3><section class="pan list"${good.length ? ' style="--in:54px"' : ''}>${good.map(y => `<div class="row">${ck('on')}<span class="t">${y[0]}<small>${y[1]}</small></span></div>`).join('') || '<div class="row"><span class="t">Nothing to point to<small>No margin, delivery or sales figure reached what you asked for</small></span></div>'}</section>
    <h3>3. What isn\u2019t working</h3><section class="pan list">${findingRows(s, 5, n) || '<div class="row"><span class="t">Nothing stands out<small>No large losses, lost orders or idle money</small></span></div>'}</section>
    ${decide.length ? `<h3>4. Yours to decide</h3>${links(decide)}` : ''}
    <button class="pri" data-a="shut">End the meeting</button>`);
  sheet.meet = n;
}
function findingSheet(id, months) {
  const x = I.findings(s, +months).find(y => y.id === id), meet = sheet?.meet; if (!x) return;
  open(`${title(x.title)}<section class="pan"><p>${x.text}</p></section>
    ${x.figures.length ? `<h3>The figures</h3><section class="pan list">${x.figures.map(f => `<div class="row"><span class="t">${f[0]}</span><span class="a">${f[1]}</span></div>`).join('')}</section>` : ''}
    <h3>Decisions behind it</h3>${links(x.links)}${meet ? `<button class="sec" data-a="meeting" data-id="${meet}">Back to the meeting</button>` : ''}`);
}
const news = () => {
  const out = [], at = M.position(s), was = s.month > 6 && M.position(s, s.month - 1);
  if (s.month && s.month % 12 === 0 && budgetNow()?.auto) out.push([`Budget for year ${E.yearOf(s.month)}`, 'It starts from last year\u2019s result. Change it to what you believe in.', 'tab', 'budget']);
  if (s.month && s.held.until === s.month) out.push(['You can set a new price', `The season is over. A new price holds for ${C.price.months} months.`, 'edit', 'price']);
  if (at && was && at.id !== was.id) out.push([`You are now a ${BCG[at.id].name.toLowerCase()}`, BCG[at.id].say, 'gomarket', '']);
  return out.length ? `<h3>Worth knowing</h3><section class="pan list">${out.map(x => row({ t: x[0], sub: x[1], a: x[2], id: x[3] })).join('')}</section>` : '';
};
/* Everything needed to do the sums by hand: per pair, per month, capacity, season and what has happened so far. */
function numbersSheet() {
  const line = (t, v, sub) => `<div class="row"><span class="t">${t}${sub ? `<small>${sub}</small>` : ''}</span><span class="a">${v}</span></div>`, costs = I.fixedCosts(s), h = s.history.slice(-12).reverse();
  open(`${title('Your numbers')}
    <h3>Per pair</h3><section class="pan list">${line('Price online', kr(E.shelfPrice(s)), s.plan.promo === 'none' ? '' : 'With the promotion')}${line('Price to shops', kr(Math.round(s.plan.price * C.wholesaleShare)))}${line('Material', kr(E.materialCost(s)))}${line('Delivery', kr(S.choice(s, 'delivery').cost), 'Only pairs sold online')}</section>
    <h3>Fixed costs a month</h3><section class="pan list">${costs.map(x => line(x[0], kr(x[1]))).join('')}<div class="row sum"><span class="t">Together</span><span class="a">${kr(costs.reduce((a, x) => a + x[1], 0))}</span></div></section>
    <h3>Capacity</h3><section class="pan list">${line('Staff can make', fmt(s.workers * E.output(s)), `${s.workers} people, ${E.output(s)} pairs each`)}${line('Lines have room for', fmt(s.lines * C.line.capacity))}${line('In stock', fmt(s.units))}${line('Shops that sell your shoes', Math.round(s.retailers))}</section>
    <h3>The season for ${C.product}</h3><section class="pan"><p class="mut sm" id="sn-t"></p><div class="chart" id="sn-c"></div></section>${say('100 is an average month in the trade. It is how the year usually looks, whatever you do.')}
    ${h.length ? `<h3>So far</h3><div class="cols bcols"><span></span><span>Ordered</span><span>Sold</span></div><section class="pan list">${h.map(x => `<div class="row"><span class="t">${E.monthName(x.m)}<small>${kr(x.price)}${x.promo && x.promo !== 'none' ? ', promotion' : ''}</small></span><span class="a">${fmt(x.want)}</span><span class="bd">${fmt(x.sold)}</span></div>`).join('')}</section>` : ''}
    ${s.estimate && s.month <= 12 ? `<h3>Your first budget</h3><section class="pan list">${row({ a: 'estimate', t: 'Your estimate', sub: 'The calculation behind your price, and how it went', v: `${fmt(s.estimate.online + s.estimate.shops)} pairs` })}</section>` : ''}
    <h3>Useful sums</h3><section class="pan"><p>What a pair leaves = price \u2212 material \u2212 delivery</p><p style="margin-top:8px">Break-even in pairs = fixed costs \u00f7 what a pair leaves</p></section><section class="pan list">${row({ a: 'even', t: 'Work out the break-even' })}</section>`);
  const top = C.season.reduce((a, x) => a + x, 0) / 12;
  chart($('sn-c'), { type: 'bar', data: C.season.map((y, i) => ({ x: mlabel(i), y: y / top * 100 })), label: 'Season', axis: v => Math.round(v), onPick: i => { const k = i ?? s.month % 12; slot('sn-t', `${E.monthName(k)}: ${Math.round(C.season[k] / top * 100)}`); } });
}

const V = {
  home() {
    const l = last(), o = E.offerInfo(s), cap = E.capacity(s);
    const tile = (id, icon, name, big, sub, m) => `<button data-a="detail" data-id="${id}"><span>${ic(icon)}${name}</span><strong>${big}</strong><small>${sub}</small>${m === undefined ? '' : `<div class="meter"><i style="width:${Math.min(100, m)}%"></i></div>`}</button>`;
    const on = Clock.begun(s);
    return `<h1 id="h1-d">${on ? dayText() : E.monthName(s.month)}</h1>
    ${s.news ? `<section class="pan"><h2>${s.news.title}</h2><p class="mut" style="margin-top:4px">${s.news.text}</p></section>` : ''}
    ${o ? `<section class="pan"><h2>${o.title}</h2><p class="mut" style="margin:4px 0 6px">${o.body}</p>
      <button class="row" style="padding-inline:0" role="checkbox" aria-checked="${s.accepted}" data-a="offer">${ck()}<span class="t">${o.yes}<small>Decide before ${E.monthName(s.month)} is over</small></span></button></section>` : ''}
    <section class="pan hero">${seg('hero', [['cash', 'Cash'], ['profit', 'Profit'], ['value', 'Value']], ui.hero, 'Figure')}
      <p class="big" id="hero-n"></p><p class="mut sm" id="hero-t"></p><div class="chart" id="hero-c"></div></section>
    <div class="tiles">
      ${tile('sold', 'bag', 'Pairs sold', on ? lv('sold', now.sold) : l ? num('sold', l.sold) : '\u2013', on ? `${lv('orders', now.orders)} ordered this month` : l ? `${fmt(l.online)} online, ${fmt(l.sold - l.online)} to shops` : 'After the first month')}
      ${tile('units', 'box', 'In stock', lv('units', now.units), on ? 'Today' : `Worth ${num('stock-kr', s.b.inventory, 'kr')}`)}
      ${tile('use', 'factory', 'Production', on ? lv('made', now.made) : num('cap', cap), on ? `made of at most ${fmt(cap)}` : 'pairs a month, at most', on ? now.made / Math.max(1, cap) * 100 : l ? l.use * 100 : 0).replace('<i style', '<i id="lv-m" style')}
      ${tile('brand', 'star', 'Reputation', num('brand', Math.round(s.brand)), 'out of 100', s.brand)}
    </div>
    <section class="pan list icons">${row({ a: 'gomarket', icon: 'store', t: 'Competitors', sub: homeMarket(), v: l?.market ? num('h-share', shareNow(), 'pct') : '' })}</section>
    ${insightView()}${news()}`;
  },
  plan() {
    const p = s.plan, q = E.quality(s), ch = C.channels.filter(c => p.channels.includes(c.id));
    const nxt = (a, b, w) => a === b ? fmt(a) : `${a} \u2192 ${b}`;
    const g = (h, rows) => `<h3>${h}</h3><section class="pan list icons">${rows.map(x => row({ a: 'edit', ...x })).join('')}</section>`;
    return `<h1>Plan</h1><section class="pan">${strip([['Cash', lv('cash', now.cash)], ['Fixed costs', num('pl-fix', I.fixedCosts(s).reduce((a, x) => a + x[1], 0))], ['In stock', lv('units', now.units)]])}</section>
    <section class="pan list icons">${row({ a: 'numbers', icon: 'bars', t: 'Your numbers', sub: 'Costs, capacity, season and orders so far' })}</section>
    ${g('Product', [
      { id: 'price', icon: 'tag', t: 'Price', sub: changedNow('price') ? `From ${first()}` : E.locked(s) ? `Fixed until ${until()}` : `Shops pay ${fmt(p.price * C.wholesaleShare)} kr`, v: num('p-price', p.price, 'kr') },
      { id: 'quality', icon: 'layers', t: 'Material', sub: changedNow('quality') ? `From ${first()}` : `${fmt(E.materialCost(s))} kr for each pair`, v: q.name },
      { id: 'model', icon: 'pen', t: 'New model', sub: s.model ? `Ready in ${s.model} ${s.model > 1 ? 'months' : 'month'}` : s.fresh > 0.97 ? 'The current model is new' : `Interest is at ${Math.round(s.fresh * 100)}% of a new model`, v: s.model ? 'In progress' : p.model ? 'Starting' : 'None' }])}
    ${g('Production', [
      { id: 'make', icon: 'box', t: 'Pairs to make', sub: p.follow ? 'Follows the orders each month' : 'Each month, until you change it', v: num('p-make', p.make) },
      { id: 'workers', icon: 'people', t: 'Production staff', sub: `Each makes ${E.output(s)} pairs a month`, v: nxt(s.workers, p.workers) },
      { id: 'lines', icon: 'factory', t: 'Production lines', sub: `Each has room for ${C.line.capacity} pairs a month`, v: nxt(s.lines, s.lines + p.lines) }])}
    ${g('Sales', [
      { id: 'channels', icon: 'horn', t: 'Marketing', sub: `${changedNow('channels') ? `From ${first()}: ` : ''}${ch.length ? ch.map(c => c.name).join(', ') : 'Nothing running'}`, v: num('p-ads', ch.reduce((a, c) => a + c.cost, 0), 'kr') },
      { id: 'promo', icon: 'percent', t: 'Promotion', sub: changedNow('promo') ? `From ${first()}` : 'On online prices', v: ['None', '\u221210%', '\u221225%'][C.promos.findIndex(x => x.id === p.promo)] },
      { id: 'reps', icon: 'store', t: 'Sales team', sub: `${Math.round(s.retailers)} retailers sell your shoes`, v: nxt(s.reps, p.reps) }])}
    ${g('Management', [{ id: 'managers', icon: 'people', t: 'Managers', sub: led(s.managers) || 'You run everything yourself', v: nxt(count(s.managers), count(p.managers)) }])}
    ${g('Money', [{ id: 'loan', icon: 'bank', t: 'Bank loan', sub: `Limit ${kr(E.loanLimit(s))}`, v: p.loan ? `${short(s.b.loan)} \u2192 ${short(s.b.loan + p.loan)}` : num('p-loan', s.b.loan, 'kr') }])}`;
  },
  money() { return reportView(); },
  budget() { return budgetView(); },
  strategy() { return `<h1>Strategy</h1>${seg('org', [['aims', 'Targets'], ['market', 'Market'], ['org', 'Organisation']], ui.page, 'View')}${ui.page === 'org' ? orgView() : ui.page === 'market' ? marketView() : aimsView()}`; },
};
function period(point) {
  const n = s.history.length, at = ui.at ?? n - 1, m = s.history[at].m, year = ui.span === 'year';
  return `<section class="pan" style="padding:6px"><div class="top"><button class="round" data-a="at" data-id="-1" aria-label="Previous month" ${at ? '' : 'disabled'}>${ic('back')}</button>
      <div style="text-align:center"><b>${point ? 'End of ' : year && m % 12 ? 'January to ' : ''}${E.monthName(m)}</b><p class="mut sm">Year ${E.yearOf(m)}</p></div>
      <button class="round" data-a="at" data-id="1" aria-label="Next month" ${at < n - 1 ? '' : 'disabled'}>${ic('go')}</button></div></section>
      ${point ? '' : seg('span', [['month', 'Month'], ['year', 'Year to date']], ui.span, 'Period')}`;
}
/* ---------- Reports: one sheet for each, laid out like a page in an annual report ---------- */
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const REPORT = { bs: ['Balance sheet', R.balanceRows, R.balanceNames], pl: ['Income statement', R.PLRows, R.PLNames], cf: ['Cash flow statement', R.cashRows, R.cashNames] };
const upTo = at => s.history.slice(at - s.history[at].m % 12, at + 1);
/** What the sheet shows: the figures, and the column beside them. */
function reportData() {
  const k = ui.report, n = s.history.length, none = Object.fromEntries([...E.PL, 'revenue', 'gross', 'contribution', 'ebit', 'pretax', 'net'].map(x => [x, 0]));
  if (!n) return { h: { b: s.b, open: s.b, pl: none, cf: Object.fromEntries(E.CF.map(x => [x, 0])) }, when: k === 'bs' ? 'Opening balance, 1 January' : 'Not closed yet', head: k === 'bs' ? '1 Jan' : E.monthName(0), empty: k !== 'bs' };
  const at = ui.at ?? n - 1, m = s.history[at].m, y = E.yearOf(m), name = E.monthName(m), year = ui.span === 'year';
  if (k === 'bs') { const first = s.history[at - m % 12]; return { h: R.withYear(s.history[at], s.history), old: first && { b: first.open, open: first.open, pl: none, cf: {} }, when: `${DAYS[m % 12]} ${name}, year ${y}`, head: `${DAYS[m % 12]} ${mlabel(m)}`, oldHead: '1 Jan', at }; }
  const h = year ? E.sum(upTo(at)) : s.history[at], before = year ? at - 12 : at - 1;
  return { h, old: k === 'cf' && before >= 0 ? (year ? E.sum(upTo(before)) : s.history[before]) : null, when: `${year && m % 12 ? 'January to ' : ''}${name}, year ${y}`, head: year ? `Year ${y}` : name, oldHead: year ? `Year ${y - 1}` : E.monthName(before), at };
}
function reportView() {
  const [name, groups, names] = REPORT[ui.report], d = reportData(), n = s.history.length, pl = ui.report === 'pl', two = pl || !!d.old;
  const val = (id, v) => (v ? num(id, v) : '\u2013');
  const table = (list, titles, tag = '') => list.map((g, i) => {
    const rows = g.filter(k => d.empty || R.PLSums.has(k) || R.always.has(k) || R.valueOf(d.h, k) || (d.old && R.valueOf(d.old, k)));
    return `<div class="rg">${titles?.[i] ? `<h3>${titles[i]}</h3>` : ''}${rows.map(k => { const v = R.valueOf(d.h, k), sum = R.PLSums.has(k); return `<button class="rl${sum ? ' sum' : ''}${R.grand.has(k) ? ' grand' : ''}" data-a="line" data-id="${k}"><span>${R.nameOf(k)}</span><b class="${v < 0 && sum ? 'neg' : ''}">${val('r-' + tag + k, v)}</b>${two ? `<i>${pl ? (d.h.pl.revenue ? num('pc-' + k, share(v, d.h.pl.revenue), 'pct') : '\u2013') : val('o-' + tag + k, R.valueOf(d.old, k))}</i>` : ''}</button>`; }).join('')}</div>`; }).join('');
  return `<h1>Reports</h1><div class="segs">${seg('report', [['bs', 'Balance sheet'], ['pl', 'Income statement'], ['cf', 'Cash flow']], ui.report, 'Report')}</div>
    ${n && ui.report !== 'bs' ? seg('span', [['month', 'Month'], ['year', 'Year to date']], ui.span, 'Period') : ''}
    <section class="rep${two ? ' cmp2' : ''}"><div class="rh"><p>${esc(s.name)}</p><h2>${name}</h2><div class="rw"><span>${d.when}</span>${n > 1 ? `<button class="round" data-a="at" data-id="-1" aria-label="Previous month" ${d.at ? '' : 'disabled'}>${ic('back')}</button><button class="round" data-a="at" data-id="1" aria-label="Next month" ${d.at < n - 1 ? '' : 'disabled'}>${ic('go')}</button>` : ''}</div></div>
      <div class="rc"><span>Amounts in kr</span><b>${d.head}</b>${two ? `<i>${pl ? '% of sales' : d.oldHead}</i>` : ''}</div>
      ${table(groups, names)}${ui.report === 'cf' ? `<div class="rn"><h2>Note: operating activities by payment</h2></div>${table(R.paidRows, null, 'n-')}` : ''}
      <p class="rf">${d.empty ? `The figures are filled in when ${E.monthName(s.month)} is over.` : ui.report === 'bs' ? 'Total assets equal total equity and liabilities.' : ui.report === 'cf' ? 'Cash at the end is the same figure as in the balance sheet.' : 'Net profit is carried to equity in the balance sheet.'} Tap a line for an explanation.</p></section>`;
}
const bridgeList = h => `<section class="pan list">${R.bridge(h).filter((x, i) => !i || x[1]).map(x => `<div class="row"><span class="t">${x[0]}</span><span class="a">${num('b-' + x[0], x[1], 'signed')}</span></div>`).join('')}<div class="row sum"><span class="t">Change in cash</span><span class="a">${num('b-sum', h.b.cash - h.open.cash, 'signed')}</span></div></section>`;

/* ---------- Budget ---------- */
const pctf = v => v.toFixed(1).replace('-', '\u2212') + '%';
const budgetNow = () => s.budgets[E.yearOf(s.month)];
const chip = y => `<span class="chip ${y.state}">${y.state === 'met' ? 'Met' : `${Math.abs(y.gap).toFixed(y.points ? 0 : 1)} below`}</span>`;
// A level's margin as a bar. The line marks what the owners require.
function marginBar(key, L, x, extra = '', of = s) {
  const v = B.margin(x[L.id], x.sales), want = of.want[L.id], y = B.judge(v, want), top = Math.max(want * 1.4, v, 10);
  return `<div class="mg"><div><span>${L.margin}</span>${chip(y)}<b>${num(key + 'm-' + L.id, v, 'pct')}</b></div><div class="bar2"><i class="${y.state}" style="width:${Math.max(0, v) / top * 100}%"></i><u style="left:${Math.min(99.4, want / top * 100)}%"></u></div><p>You require ${want}%${extra}</p></div>`;
}
function budgetView() {
  const y = E.yearOf(s.month), fresh = !s.history.length, mode = fresh ? 'set' : ui.budget;
  const top = `<h1>Budget</h1>${fresh ? '' : seg('mode', [['follow', 'Follow-up'], ['set', `Year ${y} budget`]], mode, 'View')}`;
  return top + (mode === 'set' ? setView() : followView());
}
function growthCard(now, before, label) {
  if (!before) return '';
  const v = B.margin(now - before, before), g = B.judge(v, s.want.growth);
  return `<section class="pan mg"><div><span>${label}</span>${chip(g)}<b>${num('growth', v, 'pct')}</b></div><p>You require ${s.want.growth}%. Same months last year: ${kr(before)}</p></section>`;
}
function followView() {
  const at = ui.at ?? s.history.length - 1, from = ui.span === 'year' ? at - at % 12 : at, f = B.follow(s, from, at);
  const nav = period();
  if (!f) return `${nav}<section class="pan"><h2>No budget for this ${ui.span === 'year' ? 'period' : 'month'}</h2><p class="mut" style="margin-top:4px">The budget was added later in the game.</p></section>`;
  const { actual: a, budget: b } = f;
  const line = (k, name, sum) => `<div class="row ${sum ? 'sum' : ''}"><span class="t">${name}</span><span class="a ${sum && a[k] < 0 ? 'neg' : ''}">${num('f-' + k, a[k])}</span><span class="bd">${num('fb-' + k, b[k])}</span></div>`;
  return `${nav}${f.from > from ? `<p class="mut sm" style="padding-inline:16px">Counted from ${E.monthName(f.from)}, when the budget starts.</p>` : ''}
    ${growthCard(a.sales, B.yearBefore(s, f.from, at), 'Sales growth')}
    <div class="cols bcols"><span></span><span>Result</span><span>Budget</span></div>
    ${B.LEVELS.map((L, i) => `<h3>${i + 1}. ${L.name}</h3><section class="pan list">${L.lines.filter(k => a[k] || b[k]).map(k => line(k, B.LINES[k].name)).join('')}${line(L.id, L.result, true)}
      <button class="lvl" data-a="level" data-id="${L.id}">${marginBar('f', L, a, b.sales ? `, budget ${pctf(B.margin(b[L.id], b.sales))}` : ', no sales budget yet')}${ic('go', 'go')}</button></section>`).join('')}
    <h3>Tax and result</h3><section class="pan list">${line('tax', 'Tax')}${line('net', 'Net profit', true)}<div class="lvl"><div class="mg"><div><span>Net margin</span><b>${num('fm-net', B.margin(a.net, a.sales), 'pct')}</b></div><p>${b.sales ? `Budget ${pctf(B.margin(b.net, b.sales))}` : 'No sales budget yet'}</p></div></div></section>`;
}
function setView() {
  const g = budgetNow(); if (!g) return '';
  const t = B.total(g), n = B.last(g) - g.from + 1, before = B.yearBefore(s, g.from, B.last(g));
  const sub = k => k === 'sales' ? `Spread over ${n === 12 ? 'the year' : `${n} months`} by season` : B.LINES[k].by === 'share' ? `${pctf(g.plan[k])} of sales` : `${kr(g.plan[k])} a month`;
  return `${n < 12 ? `<p class="mut sm" style="padding-inline:16px">Covers ${E.monthName(g.from)} to December.</p>` : ''}
    ${t.sales ? '' : `<section class="pan"><h2>${s.history.length ? 'Set your sales budget' : 'The sales can wait'}</h2><p class="mut" style="margin-top:4px">${s.history.length ? 'You have real orders to go by now. Work it out in pairs under Break-even, or tap Sales and choose an amount.' : 'Your costs are filled in. Sell for a month or two first if you like, then come back when you know what the orders look like.'}</p></section>`}
    <section class="pan list">${row({ a: 'even', t: 'Break-even', sub: 'How many pairs a month it takes to cover your costs' })}</section>
    <h3>What you require as owner</h3><section class="pan list">${[...B.LEVELS.map(L => [L.id, L.margin]), ['growth', 'Sales growth a year']].map(([k, name]) => `<button class="row" data-a="want" data-id="${k}"><span class="t">${name}${k === 'growth' && !before ? '<small>Counts from year 2</small>' : ''}</span><span class="v">${s.want[k]}%</span>${ic('go', 'go')}</button>`).join('')}</section>
    ${growthCard(t.sales, before, 'Budgeted sales growth')}
    ${B.LEVELS.map((L, i) => { const gap = B.room(t, L.id, s.want[L.id]);
    return `<h3>${i + 1}. ${L.name}</h3><section class="pan list">${L.lines.map(k => `<button class="row" data-a="line2" data-id="${k}"><span class="t">${B.LINES[k].name}<small>${sub(k)}</small></span><span class="v">${num('s-' + k, t[k])}</span>${ic('go', 'go')}</button>`).join('')}
      <div class="row sum"><span class="t">${L.result}</span><span class="a ${t[L.id] < 0 ? 'neg' : ''}">${num('s-' + L.id, t[L.id])}</span></div>${t.sales ? `<div class="lvl">${marginBar('s', L, t, `. ${roomText(gap)}`)}</div>` : ''}</section>`; }).join('')}
    <h3>Tax and result</h3><section class="pan list"><div class="row"><span class="t">Tax<small>20.6% of the profit</small></span><span class="a">${num('s-tax', t.tax)}</span></div><div class="row sum"><span class="t">Net profit</span><span class="a ${t.net < 0 ? 'neg' : ''}">${num('s-net', t.net)}</span></div><div class="lvl"><div class="mg"><div><span>Net margin</span><b>${num('sm-net', B.margin(t.net, t.sales), 'pct')}</b></div></div></div></section>
    ${ui.undo ? '<button class="sec" data-a="undo">Undo, use my earlier budget</button>' : `<button class="sec" data-a="refill">${before ? 'Start again from last year\u2019s result' : 'Fill in today\u2019s fixed costs'}</button>`}
    <p class="mut sm" style="padding-inline:16px">The sales are your own estimate. Costs per month are what you pay today, or what you paid last year.</p>`;
}
const roomText = gap => gap >= 0 ? `${kr(gap)} to spare` : `${kr(-gap)} too much cost`;
function budgetEdit(k, want) {
  const L = want ? B.LEVELS.find(x => x.id === k) : B.LEVELS.find(x => x.lines.includes(k)), g = budgetNow(), by = want ? 'share' : B.LINES[k].by;
  const v = want ? s.want[k] : g.plan[k];
  const [max, stepBy] = want ? [100, 1] : by === 'year' ? [Math.max(12e6, Math.ceil(v * 2 / 1e6) * 1e6), 50000] : by === 'share' ? [k === 'material' ? 60 : 30, 0.5] : [Math.max(100000, Math.ceil(v * 2.5 / 50000) * 50000), 1000];
  const name = want ? (L ? L.margin : 'Sales growth') : B.LINES[k].name;
  open(`${title(name)}<section class="pan"><p class="val" id="val"></p><input type="range" id="b-${k}" data-b="${k}" aria-label="${name}" min="0" max="${max}" step="${stepBy}" value="${v}"><div class="ends"><span>0</span><span>${by === 'share' ? max + '%' : kr(max)}</span></div></section>${say('')}
    ${L ? '<section class="pan" id="b-mg"></section>' : ''}${!want && SPEND[k] ? `<h3>Change what you actually spend</h3>${links(SPEND[k])}` : ''}<button class="pri" data-a="shut">Done</button>`);
  sheet.budget = k; sheet.want = want; paintBudget();
}
const WANTS = {
  l1: () => { const price = E.materialCost(s) / (1 - s.want.l1 / 100); return `Sales minus material, as a share of sales. Material costs ${kr(E.materialCost(s))} a pair now, so you need to get at least ${kr(Math.ceil(price))} a pair on average. Online you get ${kr(E.shelfPrice(s))} and shops pay ${kr(s.plan.price * C.wholesaleShare)}.`; },
  l2: () => 'What is left after production staff, deliveries and production lines. Staff without work and empty lines pull it down.',
  l3: () => `What is left after marketing, salaries, office and interest. After tax this is ${pctf(s.want.l3 * (1 - E.TAX))} net.`,
  growth: () => 'How much more you should sell than in the same months the year before. It counts from year 2.',
};
// A budget line is only a plan. These are the decisions that move the real cost.
const SPEND = { material: ['quality', 'price'], staff: ['workers'], delivery: ['delivery'], lines: ['lines'], ads: ['channels'], team: ['reps', 'service'], office: ['managers'], interest: ['loan'] };
const HINT = {
  sales: g => { const p = g.plan.sales, n = B.last(g) - g.from + 1, a = p ? ` ${kr(p)} is ${kr(Math.round(p / n / 1000) * 1000)} a month on average, the same as ${fmt(p / n / E.shelfPrice(s))} pairs at your online price or ${fmt(p / n / (s.plan.price * C.wholesaleShare))} at the price to shops.` : ''; const b = B.yearBefore(s, g.from, B.last(g)), o = b && b * (1 + s.want.growth / 100); return b ? `Same months last year: ${kr(b)}. Your requirement is at least ${kr(o)}.${a}` : `Your own estimate of sales online and to shops together. Busy months get a larger part than quiet ones.${a}`; },
  material: () => { const u = E.materialCost(s); return `At your price now, material is ${pctf(u / E.shelfPrice(s) * 100)} of an online sale and ${pctf(u / (s.plan.price * C.wholesaleShare) * 100)} of a sale to shops.`; },
  staff: () => `You have ${s.workers} production staff, ${kr(s.workers * C.worker.wage)} a month.`,
  delivery: () => `${kr(S.choice(s, 'delivery').cost)} for every pair sold online with your delivery time, nothing for shops.`,
  lines: () => `Space and wear. ${kr(C.line.rent + C.line.cost / C.line.life)} a month for a new line, and you have ${s.lines}.`,
  ads: () => `Your plan now costs ${kr(C.channels.filter(c => s.plan.channels.includes(c.id)).reduce((a, c) => a + c.cost, 0))} a month.`,
  team: () => `Sales team and customer service cost ${kr(s.reps * C.rep.wage + S.choice(s, 'service').cost)} a month now.`,
  office: () => `${kr(E.officeCost(s) + C.overhead.rent + E.managerCost(s.managers))} a month now, managers included. The office grows with ${kr(C.overhead.perHead)} for each person over ${C.overhead.freeHeads}.`,
  other: () => `A new model costs ${kr(C.model.cost)} in total. Notice pay and fees also end up here.`,
  interest: () => `${(E.rate(s) * 100).toFixed(1)}% a year on the loan, about ${kr(s.b.loan * E.rate(s) / 12)} a month now.`,
};
function paintBudget() {
  const k = sheet?.budget; if (!k) return;
  const g = budgetNow(), t = B.total(g), L = sheet.want ? B.LEVELS.find(x => x.id === k) : B.LEVELS.find(x => x.lines.includes(k));
  const by = sheet.want ? 'share' : B.LINES[k].by, v = sheet.want ? s.want[k] : g.plan[k], input = $('b-' + k);
  slot('val', by === 'share' ? `${+v.toFixed(1)}<small>%</small>` : `${fmt(v)}<small>kr${by === 'month' ? ' a month' : ''}</small>`);
  slot('say', sheet.want ? WANTS[k]() : HINT[k](g));
  input.style.setProperty('--p', v / input.max * 100 + '%'); input.setAttribute('aria-valuetext', $('val').textContent);
  if (L && !t.sales) slot('b-mg', '<p class="mut sm">The margin appears when you have estimated the sales.</p>');
  if (L && t.sales) slot('b-mg', marginBar('s', L, t, `. ${roomText(B.room(t, L.id, s.want[L.id]))}`).replace('<span>', '<span>Budget: ').replace('Budget: ' + L.margin[0], 'Budget: ' + L.margin[0].toLowerCase()));
  if (L && t.sales) document.querySelectorAll('#b-mg [data-n]').forEach(e => setNum(e, e.dataset.n, +e.dataset.to, 'pct', { now: true }));
}
function levelSheet(id) {
  const L = B.LEVELS.find(x => x.id === id), h = s.history.slice(-12), of = x => { const a = B.actual(x.pl); return B.margin(a[id], a.sales); };
  const at = ui.at ?? s.history.length - 1, f = B.follow(s, ui.span === 'year' ? at - at % 12 : at, at), a = f.actual, b = f.budget;
  const worst = L.lines.map(k => { const now = B.margin(a[k], a.sales), plan = B.margin(b[k], b.sales); return { k, now, plan, d: k === 'sales' ? 0 : now - plan }; }).filter(x => x.k !== 'sales' && (x.now || x.plan));
  open(`${title(L.margin)}<section class="pan"><p class="val" id="tr-n" style="text-align:left"></p><p class="mut sm" id="tr-t"></p><div class="chart" id="tr-c"></div></section>
    ${say(`${roomText(B.room(a, id, s.want[id]))} against the requirement of ${s.want[id]}% ${ui.span === 'year' ? 'so far this year' : 'this month'}.`)}
    <h3>Cost as a share of sales</h3><div class="cols bcols"><span></span><span>Result</span><span>Budget</span></div><section class="pan list">${worst.map(x => `<div class="row"><span class="t">${B.LINES[x.k].name}</span><span class="a">${pctf(-x.now || 0)}</span><span class="bd">${pctf(-x.plan || 0)}</span></div>`).join('')}</section>`);
  const pick = i => { const x = h[i ?? h.length - 1]; slot('tr-n', pctf(of(x))); slot('tr-t', `${E.monthName(x.m)}, year ${E.yearOf(x.m)}`); };
  if (h.length > 1) chart($('tr-c'), { type: 'bar', data: h.map(x => ({ x: mlabel(x.m), y: of(x) })), label: L.margin, onPick: pick, axis: v => Math.round(v) + '%' }); else pick();
}

/* ---------- Strategy ---------- */
const showT = (y, v) => y.points ? `${Math.round(v)} of 100` : y.id === 'growth' || y.id.startsWith('l') || y.id === 'solidity' || y.id === 'delivered' ? (Number.isInteger(v) ? v + '%' : pctf(v)) : v;
const limitText = () => `The bank lends up to ${kr(E.loanCaps(s).bank)}, based on your equity and profits.`;
const solidityText = () => `Everything you owe counts as debt: loans ${kr(s.b.loan)}, supplier bills ${kr(s.b.payables)} and tax ${kr(s.b.taxDebt)}. ${limitText()}`;
const AIMS = {
  solidity: { name: 'Solidity', icon: 'shield', max: 100, note: 'Your own money as a share of everything the company owns. High solidity means low interest and a company that survives bad months. Low solidity means you grow with borrowed money.' },
  satisfaction: { name: 'Customer satisfaction', icon: 'chat', max: 100, points: true, note: 'Happy customers buy again and tell others, so it raises online demand and, slowly, your reputation.' },
  delivered: { name: 'Orders delivered', icon: 'truck', max: 100, note: 'Share of orders you could deliver from stock. The rest are lost sales, and they make customers less satisfied.' },
};
// The three strategic targets right now. Delivered orders are counted from January.
function aimsNow() {
  const m = s.month - 1, year = m < 0 ? null : s.history.slice(s.month % 12 === 0 ? m : m - m % 12);
  const v = { solidity: E.solidity(s.b), satisfaction: Math.round(s.sat), delivered: year ? S.delivered(year) : null };
  return Object.keys(AIMS).map(id => ({ id, ...AIMS[id], value: v[id], want: s.want[id], ...(v[id] === null ? {} : B.judge(v[id], s.want[id])) }));
}
const aimBar = (y, key = 'aim') => `<div class="mg"><div><span>${y.name}</span>${y.value === null ? '' : chip(y)}<b>${y.value === null ? '\u2013' : y.points ? num(key + y.id, Math.round(y.value)) : num(key + y.id, y.value, 'pct')}</b></div><div class="bar2"><i style="width:${Math.max(0, Math.min(100, y.value || 0))}%"></i><u style="left:${Math.min(99.4, y.want)}%"></u></div><p>Your target is ${showT(y, y.want)}</p></div>`;
function aimsView() {
  const st = B.standing(s), money = st?.rows.filter(x => !(x.id in AIMS)), c = k => S.choice(s, k), d = s.strategy;
  return `${visionCard()}<h3>Targets</h3><section class="pan list aims">${aimsNow().map(y => `<button class="lvl" data-a="target" data-id="${y.id}">${aimBar(y)}${ic('go', 'go')}</button>`).join('')}
    ${row({ a: 'gobudget', t: 'Margins and growth', sub: money ? `${money.filter(x => x.state === 'met').length} of ${money.length} met so far this year. Set in Budget` : 'Set in Budget' })}</section>
    <h3>Risk and return</h3><section class="pan list icons">${riskRows()}</section>
    <h3>Choices that take you there</h3><section class="pan list icons">
    ${[{ id: 'delivery', icon: 'truck', t: 'Delivery time', sub: `${kr(c('delivery').cost)} for each online pair`, v: c('delivery').short },
      { id: 'service', icon: 'chat', t: 'Customer service', sub: c('service').cost ? `${kr(c('service').cost)} a month` : 'No cost', v: c('service').short },
      { id: 'terms', icon: 'clock', t: 'Payment terms for shops', sub: 'How long shops may wait to pay', v: c('terms').short },
      { id: 'dividend', icon: 'coins', t: 'Dividend to you', sub: 'Share of the profit, paid in January', v: d.dividend ? d.dividend + '%' : 'None' }].map(x => row({ a: 'edit', ...x })).join('')}</section>
    <p class="mut sm" style="padding-inline:16px">You can change these at any time. Choices apply from the first of next month, and the yearly review measures how you did.</p>`;
}
const lasts = x => x.months < 0.05 ? 'None' : `${x.months.toFixed(1)} months`;
const riskRows = () => { const x = S.risk(s); return row({ a: 'risk', icon: 'gauge', t: 'Financial risk', sub: { Low: 'The company can take a few bad months', Medium: 'A few bad months would be felt', High: 'Little room for a bad month' }[x.level], v: x.level }) + row({ a: 'risk', icon: 'percent', t: 'Return on equity', sub: 'Net profit on your own money, 12 months', v: x.roe === null ? '\u2013' : num('roe', x.roe, 'pct') }); };
function riskSheet() {
  const x = S.risk(s), part = (k, t, note, v) => `<div class="row"><span class="t">${t}<small>${note}</small></span><span class="a">${v}${x.parts[k] === null ? '' : `<small class="lv l${x.parts[k]}">${['Low', 'Medium', 'High'][x.parts[k]]} risk</small>`}</span></div>`;
  open(`${title('Risk and return')}<section class="pan"><p class="mut sm">Financial risk</p><p class="val" style="text-align:left">${x.level}</p></section>
    <section class="pan list">${part('solid', 'Solidity', 'Own money as a share of all assets', pctf(x.solid))}${part('months', 'Cash without sales', `Your fixed costs are about ${kr(Math.round(x.bills / 1000) * 1000)} a month`, lasts(x))}${part('safety', 'Safety margin', x.safety === null ? 'Needs a closed month' : x.breakEven === null ? 'Each pair sells below its cost' : `Break-even is at sales of ${kr(Math.round(x.breakEven / 1000) * 1000)} a month`, x.safety === null ? '\u2013' : pctf(x.safety))}</section>
    ${say(`The safety margin is how much sales can fall before you make a loss. Costs and sales are from the last three closed months.`)}
    <h3>Return</h3><section class="pan list"><div class="row"><span class="t">Return on equity<small>Net profit on your own money${s.history.length && s.history.length < 12 ? ', counted up to a full year' : ', last 12 months'}</small></span><span class="a">${x.roe === null ? '\u2013' : pctf(x.roe)}</span></div></section>
    ${say('Loans can raise the return on equity, because you earn on other people\u2019s money, but they also raise the risk. High return with low risk is rare and hard to keep.')}
    <h3>What changes it</h3>${links(['loan', 'dividend', 'channels', 'workers', 'lines'])}`);
}
const linkRows = list => `<section class="pan list icons">${list.map(x => row(x)).join('')}</section>`;
// Marketing: any mix of channels, or none at all
const NOADS = { id: 'none', name: 'No marketing', note: 'Costs nothing, but fewer people know the brand over time', cost: 0 };
const runs = (list, id) => (id === 'none' ? !list.length : list.includes(id));
const toggleAds = (list, id) => (id === 'none' ? [] : list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
const markAds = (el, list) => [...el.parentNode.children].forEach(x => x.setAttribute('aria-checked', runs(list, x.dataset.v)));
const LINK = {
  managers: () => ({ a: 'edit', id: 'managers', icon: 'people', t: 'Managers', v: count(s.plan.managers) || 'None' }),
  price: () => ({ a: 'edit', id: 'price', icon: 'tag', t: 'Price', v: kr(s.plan.price) }), workers: () => ({ a: 'edit', id: 'workers', icon: 'people', t: 'Production staff', v: s.plan.workers }), lines: () => ({ a: 'edit', id: 'lines', icon: 'factory', t: 'Production lines', v: s.lines + s.plan.lines }),
  make: () => ({ a: 'edit', id: 'make', icon: 'box', t: 'Pairs to make', v: fmt(s.plan.make) }), reps: () => ({ a: 'edit', id: 'reps', icon: 'store', t: 'Sales team', v: s.plan.reps }),
  terms: () => ({ a: 'edit', id: 'terms', icon: 'clock', t: 'Payment terms for shops', v: S.choice(s, 'terms').short }), channels: () => ({ a: 'edit', id: 'channels', icon: 'horn', t: 'Marketing', v: s.plan.channels.length ? s.plan.channels.length + (s.plan.channels.length === 1 ? ' channel' : ' channels') : 'None' }), promo: () => ({ a: 'edit', id: 'promo', icon: 'percent', t: 'Promotion', v: ['None', '\u221210%', '\u221225%'][C.promos.findIndex(x => x.id === s.plan.promo)] }),
  service: () => ({ a: 'edit', id: 'service', icon: 'chat', t: 'Customer service', v: S.choice(s, 'service').short }), delivery: () => ({ a: 'edit', id: 'delivery', icon: 'truck', t: 'Delivery time', v: S.choice(s, 'delivery').short }), quality: () => ({ a: 'edit', id: 'quality', icon: 'layers', t: 'Material', v: E.quality(s).name }),
  loan: () => ({ a: 'edit', id: 'loan', icon: 'bank', t: 'Bank loan', v: kr(s.b.loan + s.plan.loan) }), dividend: () => ({ a: 'edit', id: 'dividend', icon: 'coins', t: 'Dividend to you', v: s.strategy.dividend ? s.strategy.dividend + '%' : 'None' }), budget: () => ({ a: 'gobudget', id: '', icon: 'target', t: 'Budget and margins', v: '' }),
};
const links = keys => linkRows(keys.map(k => LINK[k]()));
const aimRows = () => Setup.progress(s).map(a => `<div class="row">${ck(a.met ? 'on' : '')}<span class="t">${a.name}<small>${a.text}</small>${a.met ? '' : `<span class="meter" style="display:block"><i style="width:${a.part * 100}%"></i></span>`}</span></div>`).join('');
function visionCard() {
  const v = Setup.vision(s);
  if (!v) return `<h3>Vision</h3><section class="pan list icons">${row({ a: 'myvision', icon: 'flag', t: 'Choose a vision', sub: 'What should the company be after three years?' })}</section>`;
  return `<h3>Vision for the first three years</h3><section class="pan list icons">${row({ a: 'myvision', icon: v.icon, t: `<b>${v.name}</b>`, sub: s.month < E.RUN_MONTHS ? `Month ${s.month + 1} of ${E.RUN_MONTHS}` : 'Three years done' })}${aimRows()}</section>`;
}
function visionSheet() {
  open(`${title('Your vision')}<div class="opts" role="radiogroup" aria-label="Vision">${Setup.VISIONS.map(x => `<button class="opt" role="radio" aria-checked="${s.vision === x.id}" data-a="setvision" data-v="${x.id}"><span class="tile">${ic(x.icon)}</span><span class="t"><b>${x.name}</b><small>${x.note}</small><em class="rk">${x.risk} risk</em></span>${ck()}</button>`).join('')}</div>
    <section class="pan list" style="--in:54px" id="v-aims">${aimRows()}</section>${say('Changing the vision changes what you are measured on after three years. Your targets and choices stay as they are.')}<button class="pri" data-a="shut">Done</button>`);
}
function targetSheet(id) {
  const y = AIMS[id], h = s.history.slice(-12), of = { solidity: x => E.solidity(x.b), satisfaction: x => x.sat, delivered: x => S.delivered([x]) }[id];
  const line = (t, v) => `<div class="row"><span class="t">${t}</span><span class="a">${v}</span></div>`;
  const body = id === 'solidity' ? `<h3>What it means now</h3><section class="pan list">${line('Equity', kr(E.equity(s)))}${line('Total assets', kr(s.b.cash + s.b.receivables + s.b.inventory + s.b.equipment))}${line('Interest the bank asks for', pctf(E.rate(s) * 100))}</section>${say(solidityText())}<h3>What moves it</h3>${links(['loan', 'dividend', 'budget'])}`
    : id === 'satisfaction' ? `${last()?.parts ? `<h3>What customers in ${E.monthName(last().m)} thought</h3><section class="pan list">${last().parts.map(x => line(x[0], signed(x[1]))).join('')}<div class="row sum"><span class="t">That month\u2019s customers</span><span class="a">${Math.max(0, Math.min(100, last().parts.reduce((a, x) => a + x[1], 0)))}</span></div></section><p class="mut sm" style="padding-inline:16px">Your satisfaction is the opinion of all customers, so one month only changes it a little.</p>` : ''}<h3>What moves it</h3>${links(['delivery', 'service', 'quality', 'price'])}`
      : `<h3>What moves it</h3>${links(['make', 'workers', 'lines'])}`;
  open(`${title(y.name)}<section class="pan"><p class="mut sm">Your target</p><p class="val" id="val"></p><input type="range" id="t-${id}" data-tg="${id}" aria-label="Target" min="0" max="${y.max}" step="1" value="${s.want[id]}"><div class="ends"><span>None</span><span>${y.max}${y.points ? '' : '%'}</span></div></section>
    <section class="pan" id="t-bar"></section><p class="mut sm" style="padding-inline:16px">${y.note}</p>
    ${h.length > 1 ? `<section class="pan"><p class="mut sm" id="tr-t"></p><div class="chart" id="tr-c"></div></section>` : ''}${body}<button class="pri" data-a="shut">Done</button>`);
  sheet.target = id; paintTarget();
  if (h.length > 1) chart($('tr-c'), { type: 'line', data: h.map(x => ({ x: mlabel(x.m), y: of(x) })), label: y.name, axis: v => Math.round(v) + (y.points ? '' : '%'), onPick: i => { const x = h[i ?? h.length - 1]; slot('tr-t', `${E.monthName(x.m)}: ${y.points ? Math.round(of(x)) : pctf(of(x))}`); } });
}
function paintTarget() {
  const id = sheet?.target; if (!id) return; const r = $('t-' + id), y = aimsNow().find(x => x.id === id), v = s.want[id];
  slot('val', v ? `${v}<small>${y.points ? 'of 100' : '%'}</small>` : 'None'); r.style.setProperty('--p', v / r.max * 100 + '%'); r.setAttribute('aria-valuetext', $('val').textContent);
  slot('t-bar', aimBar(y)); if (id === 'solidity') slot('say', solidityText());
}

/* ---------- Organisation ---------- */
const people = n => `${n} ${n === 1 ? 'person' : 'people'}`;
const count = m => C.managers.filter(x => m[x.id]).length, led = m => C.managers.filter(x => m[x.id]).map(x => x.name).join(', ');
const DEPTS = {
  management: { name: 'Management', icon: 'bank', people: () => count(s.managers), next: () => count(s.plan.managers), none: 'No managers', parts: () => C.managers.filter(x => s.managers[x.id]).map(x => [x.name, x.wage]), does: 'The managers you have hired. Without them you run every part of the company yourself.', aims: ['l3', 'solidity'], links: ['managers', 'budget', 'loan'] },
  production: { name: 'Production', icon: 'factory', people: () => s.workers, next: () => s.plan.workers, parts: () => [['Wages', s.workers * C.worker.wage], ['Space for production lines', s.lines * C.line.rent]], does: 'Makes the shoes and keeps the stock.', aims: ['l2', 'delivered'], links: ['workers', 'lines', 'make', 'managers'] },
  sales: { name: 'Sales', icon: 'store', people: () => s.reps, next: () => s.plan.reps, parts: () => [['Wages', s.reps * C.rep.wage]], does: 'Looks after the shops that sell your shoes, and the prices.', aims: ['l1', 'growth'], links: ['reps', 'price', 'terms'] },
  marketing: { name: 'Marketing', icon: 'horn', people: () => 0, none: 'Agencies', parts: () => C.channels.filter(c => s.plan.channels.includes(c.id)).map(c => [c.name, c.cost]), does: 'Buys campaigns from agencies, so there is nobody on the payroll.', aims: [], links: ['channels', 'promo'] },
  service: { name: 'Customer service', icon: 'chat', people: () => S.choice(s, 'service').people, none: 'No staff yet', parts: () => [['Wages', S.choice(s, 'service').cost]], does: 'Answers customers and follows up deliveries and returns.', aims: ['satisfaction'], links: ['service', 'delivery'] },
};
const costOf = d => d.parts().reduce((a, x) => a + x[1], 0);
const head = d => { const n = d.people(), x = d.next?.(); return (n || !d.none ? people(n) : d.none) + (x !== undefined && x !== n ? `, ${x} next month` : ''); };
const node = (id, c = '') => { const d = DEPTS[id]; return `<button class="node ${c}" data-a="dept" data-id="${id}"><span class="tile">${ic(d.icon)}</span><b>${d.name}</b><small>${head(d)}</small><small>${costOf(d) ? `${fmt(costOf(d))} kr a month` : 'No cost'}</small></button>`; };
function orgView() {
  const all = Object.values(DEPTS), shared = [['Office and bookkeeping', E.officeCost(s)], ['Rent for the premises', C.overhead.rent]], n = all.reduce((a, d) => a + d.people(), 0);
  return `<div class="org"><button class="node own" data-a="owner"><span class="tile">${ic('person')}</span><b>${esc(s.owner || 'You')}</b><small>Owner of ${esc(s.name)}</small></button>
    ${node('management', 'mid')}<div class="team">${['production', 'sales', 'marketing', 'service'].map(k => node(k)).join('')}</div></div>
    <h3>Shared costs a month</h3><section class="pan list">${shared.map(x => `<div class="row"><span class="t">${x[0]}</span><span class="a">${kr(x[1])}</span></div>`).join('')}</section>
    <p class="mut sm" style="text-align:center">${people(n)} on the payroll. ${kr([...all.map(costOf), ...shared.map(x => x[1])].reduce((a, x) => a + x, 0))} a month in total, shared costs included.</p>`;
}
const respons = ids => { const rows = [...(B.standing(s)?.rows.filter(x => !(x.id in AIMS)) || []), ...aimsNow().filter(x => x.value !== null)].filter(x => ids.includes(x.id)); return rows.length ? `<h3>Responsible for</h3><section class="pan list">${rows.map(y => `<div class="row"><span class="t">${y.name}<small>Target ${showT(y, y.want)}</small></span>${chip(y)}<span class="a">${showT(y, y.value)}</span></div>`).join('')}</section>` : ''; };
function deptSheet(id) {
  const d = DEPTS[id];
  open(`${title(d.name)}<section class="pan list"><div class="row"><span class="t">Staff</span><span class="a">${head(d)}</span></div><div class="row"><span class="t">Reports to</span><span class="a">${E.has(s, id) ? E.manager(id).name : esc(s.owner || 'You')}</span></div></section>${costOf(d) ? `<h3>Cost a month</h3><section class="pan list">${d.parts().filter(x => x[1]).map(x => `<div class="row"><span class="t">${x[0]}</span><span class="a">${kr(x[1])}</span></div>`).join('')}<div class="row sum"><span class="t">Together</span><span class="a">${kr(costOf(d))}</span></div></section>` : ''}${say(d.does)}${respons(d.aims)}<h3>Decisions</h3>${links(d.links)}`);
}
function ownerSheet() {
  const v = HERO.value.now(), st = B.standing(s);
  open(`${title(esc(s.owner || 'You'))}<section class="pan list"><label class="row"><span>Your name</span><input type="text" id="owner" maxlength="28" value="${esc(s.owner)}" placeholder="Owner" autocomplete="off"></label><div class="row"><span class="t">Ownership</span><span class="a">100%</span></div><div class="row"><span class="t">Company value</span><span class="a">${kr(v)}</span></div><div class="row"><span class="t">Dividends received</span><span class="a">${kr(s.paidOut)}</span></div>${st ? `<div class="row"><span class="t">Targets met this year</span><span class="a">${st.met} of ${st.of}</span></div>` : ''}</section>
    ${say('As the owner you decide the targets, the required margins and how much profit to take out. Until you hire managers, you also run it from day to day.')}<h3>Decisions</h3>${links(['budget', 'dividend'])}`);
}

/* ---------- Drawing ---------- */
function draw(enter) {
  const v = $('view'); now = Clock.live(s); ui.peek = false;
  $('where').textContent = `${s.name} \u00b7 Year ${E.yearOf(s.month)}`;
  v.innerHTML = V[tab](); roll(v); v.classList.toggle('in', !!enter);
  $('tabs').querySelectorAll('button').forEach((b, i) => { const on = b.dataset.id === tab; if (on) { b.setAttribute('aria-current', 'page'); $('tabs').style.setProperty('--i', i); } else b.removeAttribute('aria-current'); });
  clockBar();
  if (tab === 'home') drawHero(); else if (tab === 'strategy') drawShare();
}

/* ---------- Market and competitors ---------- */
const shareNow = () => { const m = last()?.market; return m?.all ? last().pl.revenue / m.all * 100 : 0; };
const nth = n => n + (['', 'st', 'nd', 'rd'][n] || 'th');
const rivalsOn = () => s.rivals.list.filter(v => !v.closed);
const effect = f => { const n = Math.round((f - 1) * 100); return n < 0 ? `About ${-n}% fewer orders than in a normal market` : n > 0 ? `About ${n}% more orders than in a normal market` : 'No effect to speak of'; };
const homeMarket = () => { const m = last()?.market; if (!m) return `${rivalsOn().length} companies sell to the same customers`; return `You are ${nth(m.rank)} of ${rivalsOn().length + 1} in sales`; };
const nearPrices = () => { const l = rivalsOn().filter(v => v.quality === s.plan.quality).map(v => `${M.about(v).name} asks ${kr(M.shelf(v))}`); return l.length ? ` For a similar shoe, ${l.join(' and ')}.` : ''; };
const RANK = { share: ['Share', x => x.share, 'pct'], price: ['Price', x => x.price, 'kr'], brand: ['Reputation', x => x.brand, 'n'], margin: ['Margin', x => x.margin, 'pct'] };
function marketView() {
  const played = !!last()?.market, k = played ? ui.rank : ['share', 'margin'].includes(ui.rank) ? 'price' : ui.rank, [, of, f] = RANK[k], h = M.shares(s), m = last()?.market;
  const list = M.table(s).sort((a, b) => a.closed - b.closed || (of(b) ?? -999) - (of(a) ?? -999)), top = Math.max(1, ...list.map(x => of(x) || 0)), before = h[Math.max(0, h.length - 4)], diff = h.length > 1 ? h[h.length - 1].y - before.y : 0;
  const moves = M.movesIn(s, s.month - 1), pr = m?.factor;
  return `${played ? `<section class="pan hero"><p class="mut sm">Your share of sales</p><p class="big" style="margin-top:2px">${num('m-share', shareNow(), 'pct')}</p>
      <p class="mut sm" id="ms-t">${nth(m.rank)} of ${rivalsOn().length + 1}${h.length > 1 ? `, ${Math.abs(diff) < 0.05 ? 'unchanged' : `${diff > 0 ? 'up' : 'down'} ${Math.abs(diff).toFixed(1)} points`} since ${E.monthName(before.m)}` : ''}</p><div class="chart" id="ms-c"></div></section>`
    : `<section class="pan"><h2>You are not alone</h2><p class="mut" style="margin-top:4px">These companies sell to the same customers. Your share of the market is shown here after ${E.monthName(s.month)}.</p></section>`}
    ${pr ? `<section class="pan list icons">${row({ a: 'pressure', icon: 'gauge', t: `Effect on your orders in ${E.monthName(s.month - 1)}`, sub: effect(pr), v: `${pr > 1.004 ? '+' : ''}${Math.round((pr - 1) * 100)}%`.replace('-', '\u2212') })}</section>` : ''}
    ${matrix()}
    <h3>Competitors</h3>${seg('rank', Object.entries(RANK).filter(([id]) => played || !['share', 'margin'].includes(id)).map(([id, x]) => [id, x[0]]), k, 'Compare by')}
    <section class="pan list comp">${list.map(x => { const v = of(x), body = `<span class="t"><b>${x.you ? esc(x.name) : x.name}</b>${x.closed ? '<small>Closed</small>' : `<span class="meter"><i style="width:${Math.max(0, v || 0) / top * 100}%"></i></span>`}</span><span class="a ${v < 0 ? 'neg' : ''}">${x.closed || v === null ? '\u2013' : num(`c-${k}-${x.id}`, v, f)}</span>`; return x.you ? `<div class="row me">${body}<span class="gap"></span></div>` : `<button class="row" data-a="rival" data-id="${x.id}">${body}${ic('go', 'go')}</button>`; }).join('')}</section>
    ${k === 'margin' ? '<p class="mut sm" style="padding-inline:16px">Margin before tax over the last 12 months.</p>' : k === 'price' ? '<p class="mut sm" style="padding-inline:16px">Online price, with any sale taken off.</p>' : ''}
    ${played ? `<h3>What they did in ${E.monthName(s.month - 1)}</h3><section class="pan list icons">${moves.length ? moves.map(x => row({ a: 'rival', id: x.id, icon: x.icon, t: x.text, sub: x.name })).join('') : '<div class="row"><span class="t mut">Nothing you could see from the outside</span></div>'}</section>` : ''}`;
}
const BCG = {
  star: { name: 'Star', icon: 'star', say: 'Largest in a growing market. It earns well, but growth takes most of the cash.', do: 'Keep investing so you are still the largest when the market slows down. Then it can become a cash cow.' },
  question: { name: 'Question mark', icon: 'gauge', say: 'Small in a growing market. It needs cash, and nobody knows yet if it pays off.', do: 'Choose: invest to become the largest, or find a small, profitable corner such as premium. In between is expensive.' },
  cow: { name: 'Cash cow', icon: 'coins', say: 'Largest in a market that has stopped growing. It should bring in more cash than it needs.', do: 'Protect the share and margin, avoid new production lines, and use the cash for dividends, loans or the next model.' },
  dog: { name: 'Dog', icon: 'box', say: 'Small in a market that has stopped growing. Growth has to be taken from someone else.', do: 'Cut costs and earn on a narrow group of customers, or take share from a weak competitor.' },
};
const cells = now => `<div class="bcg" role="img" aria-label="Your position: ${BCG[now].name}"><span class="y">Market grows</span>${['star', 'question', 'cow', 'dog'].map(k => `<div class="${k === now ? 'on' : ''}"><b>${BCG[k].name}</b>${k === now ? '<small>You are here</small>' : ''}</div>`).join('')}<span class="y low">Slow market</span><span class="x">Largest</span><span class="x">Smaller</span></div>`;
const matrix = () => { const p = M.position(s); return p ? `<h3>Position in the market</h3><button class="pan posi" data-a="position">${cells(p.id)}<p class="mut sm">${BCG[p.id].say}</p></button>` : ''; };
function positionSheet() {
  const p = M.position(s), x = BCG[p.id], line = (t, sub, v) => `<div class="row"><span class="t">${t}<small>${sub}</small></span><span class="a">${v}</span></div>`;
  open(`${title(x.name)}<section class="pan">${cells(p.id)}</section><section class="pan"><p>${x.say}</p><p class="mut" style="margin-top:8px">${x.do}</p></section>
    <h3>Measured over ${p.months < 6 ? `${p.months} ${p.months > 1 ? 'months' : 'month'}` : 'the last 6 months'}</h3><section class="pan list">${line('Relative market share', `Your sales against ${p.rival}, the largest competitor`, p.lead.toFixed(1) + '\u00d7')}${line('Market growth', p.growth === null ? 'Needs the same months a year earlier. Until then it counts as growing' : `Against the same months last year. ${M.GROWING}% or more counts as growing`, p.growth === null ? '\u2013' : pctf(p.growth))}${line('Cash from operations', `${pctf(p.cashShare)} of sales, before investments and loans`, kr(Math.round(p.cash / 1000) * 1000))}</section>
    ${p.id === 'cow' && p.cash <= 0 ? say('A cash cow should bring in cash, but yours does not right now. Look at stock, unpaid invoices and costs.') : ''}
    <h3>The four positions</h3><section class="pan list">${Object.values(BCG).map(b => `<div class="row"><span class="t">${b.name}<small>${b.say}</small></span></div>`).join('')}</section>${say('This is the growth-share matrix from Boston Consulting Group, usually called the BCG matrix. Companies often use it for their products.')}`);
}
const drawShare = () => { const el = $('ms-c'), h = M.shares(s); if (!el || h.length < 2) return; const text = $('ms-t').textContent; chart(el, { type: 'line', data: h.map(x => ({ x: mlabel(x.m), y: x.y })), label: 'Your share of sales', axis: v => v.toFixed(1) + '%', onPick: i => { slot('ms-t', i === null ? text : `${pctf(h[i].y)} in ${E.monthName(h[i].m)}, ${nth(h[i].rank)} in sales`); } }); };
function pressureSheet() {
  const p = last().market;
  open(`${title(`Effect on your orders in ${E.monthName(last().m)}`)}<section class="pan list comp">${p.parts.map(x => { const v = s.rivals.list.find(y => y.id === x.id), n = Math.round(x.effect * 10) / 10; return `<div class="row"><span class="t"><b>${M.about(x).name}</b>${v.closed ? '<small>Closed, so its customers buy elsewhere</small>' : `<small>${n < -0.4 ? 'Stronger than usual' : n > 0.4 ? 'Weaker than usual' : 'About as usual'}${v.sale ? ', has a sale' : ''}</small>`}</span><span class="a">${signed1(n)}</span></div>`; }).join('')}<div class="row sum"><span class="t">Together</span><span class="a">${signed1((p.factor - 1) * 100)}</span></div></section>
    ${say('Compared with a normal market. A competitor pulls more customers when its reputation, marketing or number of shops grows, when it cuts the price or when it has a new model. Those with the same kind of shoe as you matter most. It works both ways: when you do well, they sell less.')}`);
}
const signed1 = v => (v >= 0.05 ? '+' : '') + (Math.abs(v) < 0.05 ? '0.0%' : pctf(v));
function rivalSheet(id) {
  const v = s.rivals.list.find(x => x.id === id), x = M.about(v), h = v.hist[v.hist.length - 1], l = last(), T = M.table(s), them = T.find(y => y.id === id), me = T.find(y => y.you), e = l?.market?.parts?.find(y => y.id === id).effect;
  const line = (t, a, b) => `<div class="row"><span class="t">${t}</span><span class="a">${a}</span><span class="bd">${b}</span></div>`;
  const live = h && l?.market && !v.closed;
  open(`${title(x.name)}<section class="pan"><p class="idea">${x.idea}</p><p class="mut" style="margin-top:4px">${x.plan}</p></section>
    ${v.closed ? '<section class="pan"><h2>Closed</h2><p class="mut" style="margin-top:4px">The money ran out. Someone may buy the name and start again.</p></section>' : `<div class="cols bcols"><span></span><span>Them</span><span>You</span></div><section class="pan list">
      ${line('Price online', kr(M.shelf(v)) , kr(E.shelfPrice(s)))}${line('Material', M.matter(v).name, E.quality(s).name)}${line('Reputation', Math.round(v.brand), Math.round(s.brand))}${line('Customer satisfaction', Math.round(v.sat), Math.round(s.sat))}${line('Shops', Math.round(v.shops), Math.round(s.retailers))}
      ${live ? `${line('Pairs sold', fmt(h.sold), fmt(l.sold))}${line('Sales', short(h.rev) + NB + 'kr', short(l.pl.revenue) + NB + 'kr')}${line('Margin, 12 months', pctf(them.margin), pctf(me.margin))}` : ''}${line('Solidity', pctf(M.solidity(v)), pctf(E.solidity(s.b)))}</section>
    <h3>Good to know</h3><section class="pan"><p>${x.habit}</p><p class="mut sm" style="margin-top:6px">${e === undefined ? 'You see how it affects your orders when a month is closed.' : Math.abs(e) < 0.5 ? `It had about its usual effect on your orders in ${E.monthName(l.m)}.` : e < 0 ? `In ${E.monthName(l.m)} it took about ${Math.max(1, Math.round(-e))}% more of your orders than usual.` : `In ${E.monthName(l.m)} it was weaker than usual, which gave you about ${Math.max(1, Math.round(e))}% more orders.`}</p></section>`}
    ${v.moves.length ? `<h3>What they have done</h3><section class="pan list icons">${v.moves.slice(0, 6).map(y => row({ icon: y.icon, t: y.text, sub: `${E.monthName(y.m)}, year ${E.yearOf(y.m)}` })).join('')}</section>` : ''}
    ${v.closed ? '' : `<h3>Your answer</h3>${links(['price', 'quality', 'channels', 'delivery'])}`}`);
}

/* ---------- Sheet ---------- */
const dlg = $('sheet');
const title = (t, x = true) => `<div class="top"><h2 id="sheet-title" tabindex="-1">${t}</h2>${x ? `<button class="round" data-a="shut" aria-label="Close">${ic('x')}</button>` : ''}</div>`;
function open(html, after = sheet?.after) { sheet = { after }; dlg.style.setProperty('--dy', '0px'); $('sheet-body').innerHTML = html; roll($('sheet-body')); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; $('sheet-title')?.focus({ preventScroll: true }); }
const shut = () => dlg.open && dlg.close();
dlg.addEventListener('close', () => { const f = sheet?.after; sheet = null; w = null; dlg.classList.remove('wiz'); draw(); if (!$('welcome').hidden) welcome(); beat = Date.now(); if (s.clock) stamp(); f?.(); });
dlg.addEventListener('click', e => { if (e.target === dlg) shut(); });
{ let y0 = null; const g = $('grab');
  g.onpointerdown = e => { y0 = e.clientY; g.setPointerCapture(e.pointerId); dlg.classList.add('drag'); };
  g.onpointermove = e => { if (y0 !== null) dlg.style.setProperty('--dy', Math.max(0, e.clientY - y0) + 'px'); };
  g.onpointerup = g.onpointercancel = e => { if (y0 === null) return; const d = e.clientY - y0; y0 = null; dlg.classList.remove('drag'); if (d > 90) shut(); else dlg.style.setProperty('--dy', '0px'); }; }

const range = (key, min, max, step, val, a, b) => `<div><input type="range" id="r-${key}" data-k="${key}" aria-label="${key}" min="${min}" max="${max}" step="${step}" value="${val}"><div class="ends"><span>${a}</span><span>${b}</span></div></div>`;
const stepper = (key, val, name) => `<section class="pan step"><button class="round" data-a="nudge" data-id="${key}" data-v="-1" aria-label="Fewer">${ic('minus')}</button><p class="val" id="val" aria-live="polite">${val}</p><button class="round" data-a="nudge" data-id="${key}" data-v="1" aria-label="More">${ic('plus')}</button></section>`;
const picks = (key, list, on, right, multi) => `<section class="pan list" style="--in:54px" role="${multi ? 'group' : 'radiogroup'}">${list.map(x => `<button class="row" role="${multi ? 'checkbox' : 'radio'}" aria-checked="${on(x)}" data-a="pick" data-id="${key}" data-v="${x.id}">${ck()}<span class="t">${x.name}<small>${x.note}</small></span><span class="v">${right(x)}</span></button>`).join('')}</section>`;
const say = t => `<p class="mut sm" style="padding-inline:16px" id="say">${t}</p>`;
// Shown instead of the choice while the price list is fixed
const until = () => E.monthName(s.held.until);
const heldCard = v => `<section class="pan"><p class="val">${v}</p><p class="mut sm" style="text-align:center;margin-top:4px">Fixed until ${until()}</p></section><h3>What you can do now</h3>${linkRows([LINK.promo(), { a: 'edit', id: 'model', icon: 'pen', t: 'New model', v: s.model ? 'In progress' : 'Opens the price' }])}`;
const EDIT = {
  price: () => [ 'Price', `${E.locked(s) ? heldCard(`${fmt(s.plan.price)}<small>kr</small>`) : `<section class="pan"><p class="val" id="val"></p>${range('price', C.price.min, C.price.max, C.price.step, s.plan.price, C.price.min + ' kr', fmt(C.price.max) + ' kr')}</section>`}${say('')}`],
  make: () => ['Pairs to make', `<section class="pan"><p class="val" id="val"></p>${range('make', 0, E.capacity(s), 10, s.plan.make, '0', fmt(E.capacity(s)) + ' at most')}<div class="two"><button class="sec" data-a="numbers">Your numbers</button><button class="sec" data-a="makemax">Full capacity</button></div></section>${say('')}<section class="pan list" style="--in:54px"><button class="row" role="checkbox" id="mk-f" aria-checked="${!!s.plan.follow}" data-a="follow">${ck()}<span class="t">Follow the orders<small>From ${Clock.begun(s) ? first() : `1 ${E.monthName(s.month)}`}, each month makes as many pairs as were ordered the month before plus ${s.strategy.buffer}%, less what is in stock</small></span></button></section>`],
  quality: () => ['Material', E.locked(s) ? heldCard(E.quality(s).name) + say('The price and the material belong together, so they are changed at the same time.') : picks('quality', C.qualities, x => x.id === s.plan.quality, x => fmt(x.material * s.materials.factor) + ' kr') + say('Material is the largest cost in each pair. A new material or price holds for six months. Changing affects the pairs you make from now on.')],
  model: () => ['New model', `<section class="pan list" style="--in:54px"><button class="row" role="checkbox" aria-checked="${s.plan.model || !!s.model}" data-a="model" ${s.model ? 'disabled' : ''}>${ck()}<span class="t">${s.model ? 'Work is under way' : 'Design a new model'}<small>${C.model.months} months, ${kr(C.model.cost / C.model.months)} a month</small></span></button></section>${say('Every model loses a little of its appeal each month. When a new one is ready, demand goes back up.')}`],
  workers: () => ['Production staff', stepper('workers', s.plan.workers) + say('')],
  lines: () => ['Production lines', stepper('lines', s.lines + s.plan.lines) + say('')],
  reps: () => ['Sales team', stepper('reps', s.plan.reps) + say('')],
  channels: () => ['Marketing', picks('channels', [NOADS, ...C.channels], x => runs(s.plan.channels, x.id), x => kr(x.cost), true) + say('') ],
  managers: () => ['Managers', picks('managers', C.managers, x => s.plan.managers[x.id], x => kr(x.wage), true) + say('') ],
  promo: () => ['Promotion', picks('promo', C.promos, x => x.id === s.plan.promo, x => x.cut ? fmt(s.plan.price * (1 - x.cut)) + ' kr' : kr(s.plan.price)) + say('Applies to online sales. Shops keep paying their usual price.')],
  loan: () => ['Bank loan', `<section class="pan"><p class="val" id="val"></p>${range('loan', 0, Math.max(s.b.loan, E.loanLimit(s)), 10000, s.b.loan + s.plan.loan, '0', fmt(Math.max(s.b.loan, E.loanLimit(s))) + ' kr')}</section>${say('')}`],
};
const stRange = (k, max, step) => `<section class="pan"><p class="val" id="val"></p><input type="range" id="r-${k}" data-st="${k}" aria-label="${k}" min="0" max="${max}" step="${step}" value="${s.strategy[k]}"><div class="ends"><span>None</span><span>${max}%</span></div></section>${say('')}`;
Object.assign(EDIT, {
  delivery: () => ['Delivery time', picks('delivery', C.delivery, x => x.id === s.strategy.delivery, x => x.cost + ' kr') + say('')],
  service: () => ['Customer service', picks('service', C.service, x => x.id === s.strategy.service, x => x.cost ? kr(x.cost) : 'Free') + say('')],
  terms: () => ['Payment terms for shops', picks('terms', C.terms, x => x.id === s.strategy.terms, x => x.lift === 1 ? '' : `${x.lift > 1 ? '+' : '\u2212'}${Math.round(Math.abs(x.lift - 1) * 100)}%`) + say('')],
  dividend: () => ['Dividend to you', stRange('dividend', 100, 5)],
});
const heading = () => `Customer satisfaction is ${Math.round(s.sat)} now. Your target is ${s.want.satisfaction}.`;
const facts = {
  delivery: () => [0, `The cost is for each pair sold online. ${heading()}`],
  service: () => [0, `The cost is for each month. ${heading()}`],
  terms: () => [0, `The figure is how much more or less shops order. Shops owe you ${kr(s.b.receivables)} right now. Longer terms tie up more cash in unpaid invoices.`],
  dividend: () => { const y = E.yearOf(s.month), first = s.month % 12 === 0 && s.month > 0, net = first ? s.lastYear : s.history.slice(s.month - s.month % 12).reduce((a, h) => a + h.pl.net, 0); return [s.strategy.dividend ? `${s.strategy.dividend}<small>%</small>` : 'None', `A share of the year\u2019s net profit, paid the January after. The profit in year ${first ? y - 1 : `${y} so far`} is ${kr(net)}. Profits kept in the company are ${kr(s.b.retained)}, and the law doesn\u2019t let you take out more than that. A dividend is not a cost, but it lowers cash and equity.`]; },
  price: () => [`${fmt(s.plan.price)}<small>kr</small>`, `Shops pay ${fmt(s.plan.price * C.wholesaleShare)} kr. The material in a pair costs ${fmt(E.materialCost(s))} kr.${last() ? ` In ${E.monthName(last().m)} ${fmt(last().want)} pairs were ordered at ${kr(last().price)}.` : ''}${nearPrices()} ${E.locked(s) ? 'Shops order from your price list, so it stays the same for the season.' : `Shops order from your price list, so a new price or material holds for ${C.price.months} months.`}`],
  make: () => [`${fmt(s.plan.make)}<small>pairs</small>`, `${Clock.begun(s) ? `You have made ${fmt(now.made)} pairs in ${E.monthName(s.month)} so far. ${Math.round(s.clock.now.make) === s.plan.make ? '' : `This month it will be ${fmt(s.clock.now.make)}, and ${fmt(s.plan.make)} from ${first()}. `}` : ''}You have ${fmt(now.units)} pairs in stock.${last() ? ` In ${E.monthName(last().m)} ${fmt(last().want)} pairs were ordered and ${fmt(last().sold)} sold.` : ''} The material costs ${kr(s.plan.make * E.materialCost(s))} a month, ${s.materials.prepay ? 'paid at once' : 'paid the month after'}. Wages are the same whatever you make.`],
  workers: () => [s.plan.workers, `Each costs ${kr(C.worker.wage)} a month and makes up to ${E.output(s)} pairs. It takes ${Math.ceil(s.lines * C.line.capacity / E.output(s))} to use your lines fully. Changes start next month, and letting someone go costs one month\u2019s wage.`],
  lines: () => [s.lines + s.plan.lines, `A line costs ${kr(C.line.cost)}, paid now, plus ${kr(C.line.rent)} rent a month. It is ready next month and needs staff to run. ${s.plan.lines ? `You are buying ${s.plan.lines}.` : ''}`],
  reps: () => [s.plan.reps, `Each costs ${kr(C.rep.wage)} a month. ${s.plan.reps ? `A team of ${s.plan.reps} can look after about ${E.retailerRoom(s.plan.reps, E.has(s, 'sales'))} retailers.` : 'Without a team the retailers leave.'} You have ${Math.round(s.retailers)} now. Shops sell volume, but at a lower margin and with payment ${['on delivery', 'after 30 days', 'after 60 days'][S.choice(s, 'terms').months]}.`],
  managers: () => [0, `The cost is for each month, and changes start next month. ${kr(E.managerCost(s.plan.managers))} a month with these choices. Letting someone go costs one month\u2019s wage.`],
  channels: () => [0, `${last() ? `In ${E.monthName(last().m)} ${last().aware} of 100 people in your market knew the brand.` : `${Math.round(s.awareness)} of 100 people in your market know the brand.`} It fades when you stop.`],
  loan: () => { const v = s.b.loan + s.plan.loan; return [`${fmt(v)}<small>kr</small>`, `${s.plan.loan > 0 ? `You borrow ${kr(s.plan.loan)} more. ` : s.plan.loan < 0 ? `You pay back ${kr(-s.plan.loan)}. ` : ''}Interest is ${(E.rate(s) * 100).toFixed(1)}% a year, about ${kr(v * E.rate(s) / 12)} a month. ${limitText()} An overdraft costs ${E.OVERDRAFT_RATE * 100}%.`]; },
};
function edit(key) { const [t, body] = EDIT[key](); open(`${title(t)}${waits(key) && !(['price', 'quality'].includes(key) && E.locked(s)) ? `<p class="mut">What you choose starts ${first()}.</p>` : ''}${body}<button class="pri" data-a="shut">Done</button>`); sheet.key = key; paintEdit(); }
function paintEdit() {
  const f = facts[sheet?.key]; if (f) { const [v, t] = f(); slot('val', v); slot('say', t); }
  const r = dlg.querySelector('input[type=range]'); if (r) { r.style.setProperty('--p', (r.value - r.min) / Math.max(1, r.max - r.min) * 100 + '%'); r.setAttribute('aria-valuetext', $('val').textContent); }
}
const changed = () => { E.cleanPlan(s); if (sheet?.key === 'make') { Clock.retarget(s); $('mk-f')?.setAttribute('aria-checked', !!s.plan.follow); } save(); paintEdit(); };

const trend = (name, of, note, type = 'bar', more) => {
  const h = s.history.slice(-12);
  open(`${title(name)}${h.length ? `<section class="pan"><p class="val" id="tr-n" style="text-align:left"></p><p class="mut sm" id="tr-t"></p><div class="chart" id="tr-c"></div></section>` : ''}${note ? say(note) : ''}${more ? `<h3>Decisions</h3>${links(more)}` : ''}`);
  const at = i => { const x = h[i ?? h.length - 1]; slot('tr-n', fmt(of(x))); slot('tr-t', `${E.monthName(x.m)}, year ${E.yearOf(x.m)}`); };
  if (h.length > 1) chart($('tr-c'), { type, data: h.map(x => ({ x: mlabel(x.m), y: of(x) })), label: name, onPick: at }); else if (h.length) at();
};
const DETAIL = {
  sold: () => trend('Pairs sold', h => h.sold, 'Online customers are served first, then shops. If stock runs out, sales are lost.'),
  units: () => trend('Pairs in stock', h => h.units, 'Stock ties up cash, but empty shelves lose sales and reputation.'),
  use: () => trend('Pairs made', h => h.made, `You can make ${fmt(E.capacity(s))} pairs a month, set by whichever is lower: ${s.lines} ${s.lines > 1 ? 'lines' : 'line'} (${fmt(s.lines * C.line.capacity)}) or ${s.workers} staff (${fmt(s.workers * E.output(s))}).`, 'bar', ['workers', 'lines', 'make']),
  brand: () => trend('Reputation', h => h.brand, 'Rises with good material, fair prices and community events. Falls with sales and missed deliveries. It lets you charge more.', 'line'),
};

/* ---------- The clock ---------- */
// Time passes only while the app is open and nothing is being decided. Sheets and the welcome screen hold it still.
const speed = () => Clock.SPEEDS.find(x => x[0] === set.speed) || Clock.SPEEDS[1], first = () => `1 ${E.monthName(s.month + 1)}`;
const lv = (key, v, f) => num('lv-' + key, v, f);
let now = null, beat = 0, wasAway = null, saved = 0;
const dayText = () => `${now.day} ${E.monthName(s.month)}`;
function clockBar() {
  const c = s.clock, bar = $('clock'), idle = !Clock.begun(s) && !c.run, kind = s.over ? 'over' : idle ? 'idle' : 'on';
  if (bar.dataset.kind !== kind + s.month || kind !== 'on') bar.innerHTML = kind === 'over' ? '<button class="pri" data-a="end">See how it ended</button>' : idle ? `<button class="pri" data-a="play">${ic('play')}Start ${E.monthName(s.month)}</button>`
    : `<div class="cb"><button class="round" data-a="play" id="cb-p"></button><button class="cd" data-a="clock"><b id="cb-d"></b><span class="cl"><i id="cb-l"></i></span></button><button class="cs" data-a="speed" id="cb-s"></button></div>`;
  bar.dataset.kind = kind + s.month; if (kind !== 'on') return;
  const p = $('cb-p'), want = c.run ? 'pause' : 'play'; if (p.dataset.on !== want) { p.dataset.on = want; p.innerHTML = ic(want); p.setAttribute('aria-label', c.run ? 'Pause the clock' : 'Start the clock'); }
  slot('cb-d', dayText()); $('cb-l').style.width = c.part * 100 + '%'; slot('cb-s', c.run ? speed()[1] : 'Paused'); $('cb-s').setAttribute('aria-label', `Speed: ${speed()[1]}. Tap to change`);
}
/** Puts today's figures where they are shown, without drawing the page again. */
function paintLive(calmly = true) {
  const was = now?.day; now = Clock.live(s); clockBar(); if (was === now.day && calmly) return;
  const put = (k, v, f = 'n') => document.querySelectorAll(`[data-n="lv-${k}"]`).forEach(e => setNum(e, 'lv-' + k, v, f, { now: calmly }));
  put('sold', now.sold); put('units', now.units); put('made', now.made); put('orders', now.orders); put('cash', now.cash);
  slot('h1-d', dayText()); if (tab === 'home' && ui.hero === 'cash' && !ui.peek) heroText();
  const m = $('lv-m'); if (m) m.style.width = Math.min(100, now.made / Math.max(1, E.capacity(s)) * 100) + '%';
}
const holding = () => dlg.open || !$('welcome').hidden || busy;
function stamp() { if (!s.begun) return; s.clock.at = Date.now(); saved = s.clock.at; store.set('manager-game', s); }
/** Moves time on. gone is true for time with the app closed or out of sight. */
function pass(parts, gone) {
  const from = { month: s.month, cash: now?.cash ?? s.b.cash }, x = Clock.advance(s, parts, gone); s = x.s;
  if (x.closed) { ui.at = null; now = null; }
  return { ...from, closed: x.closed, stop: s.clock.run ? null : s.clock.stop, moved: true };
}
function tick() {
  if (!s || document.hidden) return; const t = Date.now(), gap = t - (beat || t); beat = t;
  if (!s.clock.run || holding()) return;
  if (gap > 8000) return back(gap);
  const x = pass(gap / speed()[2]);
  if (x.closed || x.stop) { stamp(); draw(); ended(x); } else { paintLive(); if (t - saved > 5000) stamp(); }
}
/** The app comes back after gap ms. */
function back(gap) {
  beat = Date.now(); if (!s.clock.run || w || !(gap > 0)) return;
  const x = pass(gap / Clock.AWAY, true); stamp(); if (x.closed || x.stop) wasAway = wasAway ? { ...wasAway, closed: wasAway.closed + x.closed, stop: x.stop } : x;
  if ($('welcome').hidden) { if (dlg.open && wasAway) { sheet.after = null; shut(); } if (!dlg.open) { draw(); awaySheet(); } }
}
document.addEventListener('visibilitychange', () => { if (!s) return; if (document.hidden) { if (s.clock.run && !holding()) tick(); stamp(); } else if (s.clock.run) back(Date.now() - s.clock.at); else beat = Date.now(); });
addEventListener('pagehide', () => { if (s && !document.hidden) stamp(); }); // out of sight it is saved already, and another tab may have played on
addEventListener('storage', e => { if (e.key !== 'manager-game' || !e.newValue || !document.hidden) return; const x = E.upgrade(JSON.parse(e.newValue)); if (x) { s = x; now = null; shut(); draw(); } });
/** A month ended while the player was watching. */
function ended(x) {
  if (x.stop === 'over') return ending();
  if (x.stop === 'year') return yearReview();
  if (x.stop === 'cash') return cashSheet();
  if (x.closed) { const h = last(); toast(`${E.monthName(h.m)} closed`, `Net profit ${signed(h.pl.net)}${NB}kr`, 'result'); }
}
let toastOff;
function toast(t, sub, a) { const e = $('toast'); e.innerHTML = `<button data-a="${a}">${ck('on draw')}<span class="t"><b>${t}</b><small>${sub}</small></span>${ic('go', 'go')}</button>`; e.hidden = false; e.classList.remove('out'); clearTimeout(toastOff); toastOff = setTimeout(() => { e.classList.add('out'); toastOff = setTimeout(() => { e.hidden = true; }, 350); }, 6000); }
const hideToast = () => { $('toast').hidden = true; };
const lowText = () => `The overdraft limit is ${kr(E.LEVELS[s.level].overdraft)}. If the account is below that when a month ends, the bank stops the company.`;
function cashSheet() {
  open(`${title('The account is below zero')}<section class="pan"><p class="mut sm">Cash</p><p class="val neg" style="text-align:left">${fmt(s.b.cash)}<small>kr</small></p></section>${say(`${lowText()} The clock stands still until you start it.`)}
    ${findingRows(3, 3) ? `<h3>What isn\u2019t working</h3><section class="pan list">${findingRows(3, 3)}</section>` : ''}<h3>Decisions</h3>${links(['loan', 'make', 'price', 'workers'])}<button class="pri" data-a="shut">Done</button>`);
}
function awaySheet() {
  const x = wasAway; wasAway = null; if (!x) return; const h = x.closed ? s.history.slice(-x.closed) : [];
  if (s.over) return ending();
  const why = { year: 'The clock stopped at new year, so you can go through the year.', cash: `The clock stopped when the account went below zero. ${lowText()}`, bank: `The clock stopped before the end of ${E.monthName(s.month)}. The way it is going, the account passes the overdraft limit of ${kr(E.LEVELS[s.level].overdraft)} that month and the bank stops the company.` }[x.stop] || `It is ${dayTextNow()} now.`;
  const li = (t, v, sub, c = '') => `<div class="row"><span class="t">${t}${sub ? `<small>${sub}</small>` : ''}</span><span class="a ${c}">${v}</span></div>`, sum = f => h.reduce((a, y) => a + f(y), 0), missed = sum(y => y.missed);
  open(`${title('While you were away')}<p class="mut">${h.length ? `${h.length} ${h.length > 1 ? 'months' : 'month'} passed. ` : ''}${why}</p>
    ${h.length ? `<section class="pan list">${li('Net profit', signed(sum(y => y.pl.net)) + NB + 'kr')}${li('Pairs sold', fmt(sum(y => y.sold)), missed ? `${fmt(missed)} more were wanted` : 'Everyone got their shoes')}${li('Change in cash', signed(Clock.live(s).cash - x.cash) + NB + 'kr')}${li('Cash now', kr(Clock.live(s).cash))}</section>
    <h3>Month by month</h3><div class="cols bcols"><span></span><span>Net profit</span><span>Sold</span></div><section class="pan list">${h.slice().reverse().map(y => `<div class="row"><span class="t">${E.monthName(y.m)}</span><span class="a ${y.pl.net < 0 ? 'neg' : ''}">${fmt(y.pl.net)}</span><span class="bd">${fmt(y.sold)}</span></div>`).join('')}</section>` : ''}
    ${['cash', 'bank'].includes(x.stop) ? `<h3>Decisions</h3>${links(['loan', 'make', 'price', 'workers'])}` : ''}
    <button class="pri" data-a="shut">${x.stop === 'year' ? 'Go through the year' : 'Continue'}</button>`, x.stop === 'year' ? () => yearReview() : undefined);
}
const dayTextNow = () => `${Clock.day(s)} ${E.monthName(s.month)}`;
function clockSheet() {
  open(`${title('The clock')}${seg('speed', Clock.SPEEDS.map(x => [x[0], x[1]]), speed()[0], 'Speed')}<p class="mut sm wnote" id="ck-t">${speedText()}</p>
    <section class="pan"><p>Time stands still while you have a page like this open. With the app closed a month takes about an hour, and you get a summary when you come back.</p><p style="margin-top:8px">The clock stops by itself at new year, and when the account goes below zero.</p></section>
    ${s.over ? '' : `<button class="sec" data-a="skip">Go to ${first()}</button>`}<button class="pri" data-a="shut">Done</button>`);
}
const speedText = () => ({ slow: 'A month takes about two minutes.', normal: 'A month takes about a minute.', fast: 'A month takes about 20 seconds.' })[speed()[0]];
// Decisions that wait for the next month once a month has begun
const waits = k => Clock.begun(s) && ['price', 'quality', 'promo', 'channels', 'delivery', 'service', 'terms'].includes(k);
const changedNow = k => Clock.begun(s) && JSON.stringify(s.plan[k]) !== JSON.stringify(s.clock.now[k]);

/* ---------- What a month gave ---------- */
function result() {
  const h = last(); if (!h) return; const dc = h.b.cash - h.open.cash; hideToast();
  const why = R.bridge(h).slice(1).filter(x => Math.sign(x[1]) === Math.sign(dc - h.pl.net)).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
  const line = (t, v, sub) => `<div class="row"><span class="t">${t}${sub ? `<small>${sub}</small>` : ''}</span><span class="a">${v}</span></div>`;
  open(`${title(E.monthName(h.m) + ' result')}
   <section class="pan"><p class="mut sm">Net profit</p><p class="val ${h.pl.net < 0 ? 'neg' : ''}" style="text-align:left" id="count"></p></section>
   <section class="pan list">${line('Pairs sold', fmt(h.sold), h.missed > 0 ? `${fmt(h.missed)} more were wanted` : 'Everyone got their shoes')}${B.expected(s, h.m) === null ? '' : `<button class="row" data-a="estimate"><span class="t">Your estimate<small>${fmt(h.want)} were ordered</small></span><span class="a">${fmt(B.expected(s, h.m))}</span>${ic('go', 'go')}</button>`}${line('Revenue', kr(h.pl.revenue))}${line('Change in cash', signed(dc) + NB + 'kr', why && Math.abs(dc - h.pl.net) > 5000 ? R.because(why) : '')}${line('Cash now', kr(h.b.cash))}</section>
   ${verdict(h)}
   ${h.notes.length ? say(h.notes.join('. ') + '.') : ''}
   <button class="pri" data-a="next">Done</button>${E.has(s, 'cfo') && !s.over ? '<button class="sec" data-a="meeting" data-id="1">Call the monthly meeting</button>' : ''}`);
  setNum($('count'), 'result', h.pl.net, 'bigSigned', { from: 0 });
}
/* The calculation the company was started with, against what happened. */
function estimateSheet() {
  const e = s.estimate, h = s.history.filter(x => x.m < 12), n = e.online + e.shops, back = dlg.querySelector('[data-a=next]');
  const li = (t, v) => `<div class="row"><span class="t">${t}</span><span class="a">${v}</span></div>`, wanted = h.reduce((a, x) => a + x.want, 0), hoped = h.reduce((a, x) => a + B.expected(s, x.m), 0);
  open(`${title('Your estimate', !back)}<section class="pan list">${li('Pairs in an average month', fmt(n))}${li('Fixed costs a month', kr(e.fixed))}${li('Break-even price', kr(e.lowest))}${li('The price you set', kr(e.price))}</section>
    ${h.length ? `<h3>How it went</h3><div class="cols bcols"><span></span><span>Ordered</span><span>Estimate</span></div><section class="pan list">${h.slice().reverse().map(x => `<div class="row"><span class="t">${E.monthName(x.m)}<small>${kr(x.price)}${x.missed ? `, ${fmt(x.sold)} delivered` : ''}</small></span><span class="a">${fmt(x.want)}</span><span class="bd">${fmt(B.expected(s, x.m))}</span></div>`).join('')}<div class="row sum"><span class="t">Together</span><span class="a">${fmt(wanted)}</span><span class="bd">${fmt(hoped)}</span></div></section>` : ''}
    ${say('Busy months get more of the estimate than quiet ones, by the usual season.')}<button class="pri" data-a="${back ? 'back' : 'shut'}">${back ? 'Back' : 'Done'}</button>`);
}
const verdict = h => { const x = B.standing(s, h.m); return x ? `<section class="pan list" style="--in:54px"><div class="row">${ck(x.met === x.of ? 'on draw' : '')}<span class="t">Your targets<small>${x.met} of ${x.of} met so far this year</small></span></div></section>` : ''; };
function yearReview() {
  const x = s.reviews[s.reviews.length - 1]; if (!x) return;
  const final = s.month === E.RUN_MONTHS;
  open(`${title(`Year ${x.year} review`, false)}
   <section class="pan"><p class="mut sm">Net profit for the year</p><p class="val ${x.net < 0 ? 'neg' : ''}" style="text-align:left" id="count"></p></section>
   <section class="pan list" style="--in:54px">${x.rows.map(y => `<div class="row">${ck(y.state === 'met' ? 'on draw' : '')}<span class="t">${y.name}<small>Target ${showT(y, y.want)}</small></span><span class="a">${chip(y)} ${showT(y, y.value)}</span></div>`).join('')}</section>
   ${say(`${x.met === x.of ? 'You met every target you set as owner.' : `${x.met} of ${x.of} targets were met.`} The budget for year ${x.year + 1} starts from this year\u2019s result. Change it to what you believe in.`)}
   <button class="pri" data-a="shut">${final ? 'Continue' : `Go to the year ${x.year + 1} budget`}</button>${E.has(s, 'cfo') ? '<button class="sec" data-a="meeting" data-id="12">Go through the year with your CFO</button>' : ''}`, () => { if (final) ending(); else { ui.budget = 'set'; tab = 'budget'; draw(true); scrollTo(0, 0); } });
  setNum($('count'), 'review', x.net, 'bigSigned', { from: 0 });
}
function ending() {
  const v = last().value, start = s.history[0].open.capital;
  open(`${title(s.over ? 'The bank has said stop' : 'Three years done')}
   <section class="pan"><p class="mut sm">${s.over ? 'Cash when it ended' : 'Company value'}</p><p class="val ${s.over ? 'neg' : ''}" style="text-align:left">${fmt(s.over ? s.b.cash : v)}<small>kr</small></p></section>
   ${say(s.over ? `The overdraft limit was ${kr(E.LEVELS[s.level].overdraft)}. ${last().pl.net > 0 ? 'The last month was profitable. The company ran out of cash, not of profit.' : 'The cash flow report shows where the money went.'}` : `You put in ${kr(start)}${s.paidOut ? ' ' : '. '}${s.paidOut ? `and took ${kr(s.paidOut)} in dividends. ` : ''}In year 3 you met ${s.reviews[s.reviews.length - 1].met} of ${s.reviews[s.reviews.length - 1].of} targets. ${last().market ? `Your share of the market is ${pctf(shareNow())}, ${nth(last().market.rank)} in sales. ` : ''}You can carry on with the same company or start a new one.`)}
   ${s.over ? `<h3>What went wrong</h3><section class="pan list">${findingRows(s, 4, 6)}</section>` : ''}
   ${s.vision && !s.over ? `<h3>${Setup.progress(s).every(a => a.met) ? 'You reached your vision' : 'Your vision'}: ${Setup.vision(s).name.toLowerCase()}</h3><section class="pan list" style="--in:54px">${aimRows().replaceAll('class="ck on"', 'class="ck on draw"')}</section>` : ''}
   ${s.over ? '' : '<button class="pri" data-a="shut">Carry on</button>'}<button class="${s.over ? 'pri' : 'sec'}" data-a="again">Restart this company</button><button class="sec" data-a="restart">Start a new company</button>${s.over ? '<button class="sec" data-a="shut">Look at the reports</button>' : ''}`);
}

/* ---------- Settings and start ---------- */
function settings() {
  open(`${title('Settings')}
   <section class="pan list"><label class="row"><span>Company name</span><input type="text" id="name" maxlength="28" value="${esc(s.name)}" autocomplete="off"></label><label class="row"><span>Your name</span><input type="text" id="owner" maxlength="28" value="${esc(s.owner)}" placeholder="Owner" autocomplete="off"></label></section>
   <h3>Appearance</h3>${seg('theme', [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']], set.theme, 'Appearance')}
   <h3>Game</h3><section class="pan list"><div class="row"><span class="t">Difficulty</span><span class="v">${E.LEVELS[s.level].name}</span></div><div class="row"><span class="t">Three-year run</span><span class="v">${s.month < E.RUN_MONTHS ? `Month ${s.month + 1} of ${E.RUN_MONTHS}` : 'Done'}</span></div></section>
   <section class="pan list icons">${s.history.length ? row({ a: 'again', icon: 'again', t: 'Restart this company', sub: 'Same choices, from January in year 1' }) : ''}${row({ a: 'restart', icon: 'plus', t: 'Start a new company', sub: 'Go through the setup again' })}${row({ a: 'hello', icon: 'home', t: 'Welcome screen' })}</section>
   <h3>App</h3><section class="pan list icons" id="upd" aria-live="polite"></section>
   <p class="mut sm" style="text-align:center">Manager ${VERSION}. Saved on this device.</p>`);
  paintUpdate();
}
/* Updates. ui.upd is the last answer; manager-update remembers which version a reload was meant to give. */
function paintUpdate() {
  if (!$('upd')) return; const u = ui.upd || {}, r = (icon, t, sub, a) => row({ a, icon, t, sub });
  let tried = null; try { tried = sessionStorage.getItem('manager-update'); if (tried && !U.newer(tried, VERSION)) { sessionStorage.removeItem('manager-update'); tried = null; } } catch { /* private mode */ }
  const stuck = tried && (u.state !== 'new' || u.version === tried);
  slot('upd', u.state === 'busy' ? r('again', 'Looking for a newer version', `You have ${VERSION}`)
    : stuck ? r('again', `Version ${esc(tried)} is out, but ${VERSION} opened again`, 'Close the page completely and open it from the link. Your company is saved', 'check')
    : u.state === 'new' ? r('again', `Update to version ${esc(u.version)}`, `${u.news ? esc(u.news) + ' ' : ''}Your company is kept`, 'update')
    : u.state === 'same' ? r('check', 'You have the latest version', `Version ${VERSION}. Tap to look again`, 'check')
    : u.state === 'unknown' ? r('again', 'Could not look for a newer version', `You have ${VERSION}. Check your connection and tap to try again`, 'check')
    : r('again', 'Check for update', `You have version ${VERSION}`, 'check'));
}
async function lookForUpdate() { if (ui.upd?.state === 'busy') return; try { sessionStorage.removeItem('manager-update'); } catch { /* private mode */ } ui.upd = { state: 'busy' }; paintUpdate(); const [x] = await Promise.all([U.check(VERSION), new Promise(r => setTimeout(r, 500))]); ui.upd = x; paintUpdate(); }
function update() { save(); try { sessionStorage.setItem('manager-update', ui.upd.version); } catch { /* private mode */ } location.reload(); }
/* ---------- Welcome and restart ---------- */
const NEWS = [['doc', 'Three linked reports', 'Every choice shows up in the income statement, balance sheet and cash flow.'], ['target', 'Your own targets', 'Choose a vision, set a budget and decide what margins you require.'], ['store', 'Four competitors', 'They have their own strategies, and their own mistakes.']];
function welcome(show) {
  const e = $('welcome'), on = s.begun, m = last()?.market;
  e.innerHTML = `<div class="wl"><div class="brand"><span class="mark">${ic('bars')}</span><h1 id="wl-t" tabindex="-1">${on ? 'Welcome back' : 'Manager'}</h1><p class="mut">${on ? esc(s.owner ? `Good to see you, ${s.owner}.` : 'Your company is where you left it.') : 'Run your own company, day by day.'}</p></div>
    ${on ? `<section class="pan"><h2>${esc(s.name)}</h2><p class="mut sm" style="margin:2px 0 14px">${s.over ? 'Ended in' : ''} ${E.monthName(s.over ? s.month - 1 : s.month)}, year ${E.yearOf(s.over ? s.month - 1 : s.month)}${Setup.vision(s) ? ` \u00b7 ${Setup.vision(s).name}` : ''}</p>${strip([['Cash', num('wl-cash', s.b.cash, 'short')], ['Company value', num('wl-val', last()?.value ?? E.valuation(s), 'short')], m ? ['Market share', num('wl-share', shareNow(), 'pct')] : ['Solidity', num('wl-sol', E.solidity(s.b), 'pct')]])}</section>`
    : `<div class="feat">${NEWS.map(x => `<div><span class="tile">${ic(x[0])}</span><p><b>${x[1]}</b><span class="mut">${x[2]}</span></p></div>`).join('')}</div>`}
    <div class="go">${on ? `<button class="pri" data-a="enter">${s.over ? 'See how it ended' : 'Continue'}</button>${s.history.length ? '<button class="sec" data-a="again">Restart this company</button>' : ''}<button class="sec" data-a="restart">Start a new company</button>` : '<button class="pri" data-a="restart">Create your company</button>'}<p class="mut sm">Saved on this device</p></div></div>`;
  if (show) { e.hidden = false; e.classList.remove('out'); e.scrollTop = 0; for (const x of document.querySelectorAll('header,main,#dock')) x.inert = true; $('wl-t').focus({ preventScroll: true }); }
}
function enter() {
  const e = $('welcome'); if (e.hidden) return; for (const x of document.querySelectorAll('header,main,#dock')) x.inert = false;
  e.classList.add('out'); setTimeout(() => { if (e.classList.contains('out')) { e.hidden = true; e.innerHTML = ''; } }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 420);
}
function launch(game) { s = game; s.begun = true; wasAway = null; hideToast(); Object.assign(ui, { at: null, undo: null, budget: 'follow', page: 'aims', rank: 'share', seen: {} }); tab = 'home'; save(); enter(); shut(); draw(true); scrollTo(0, 0); }
function againSheet() {
  const n = s.history.length, k = s.setup, name = x => Setup.pickOf(k, x).name;
  open(`${title('Restart this company?')}<section class="pan"><p>${esc(s.name)} goes back to January, year 1. The ${n > 1 ? `${n} months` : 'month'} you have played, your budget and your targets are replaced and can\u2019t be brought back.</p></section>
    <h3>You start with the same choices</h3><section class="pan list">${[...(Setup.vision(s) ? [['Vision', Setup.vision(s).name]] : []), ...(k ? [['Strategy', name('position')], ['Sales', name('sales')], ['Financing', name('money')], ...(s.estimate ? [['First budget', `${fmt(s.estimate.online + s.estimate.shops)} pairs at ${kr(s.estimate.price)}`]] : [])] : []), ['Difficulty', E.LEVELS[s.level].name]].map(x => `<div class="row"><span class="t">${x[0]}</span><span class="v">${x[1]}</span></div>`).join('')}</section>
    ${say('Offers, news and what the competitors do will be different this time.')}
    <button class="pri" data-a="doagain">Restart</button><button class="sec" data-a="shut">Cancel</button>`);
}
/* Setting up a company, one question at a time. w holds the answers until the company is created. */
let w = null;
const STEPS = [
  { t: 'Your company', sub: () => s.history.length ? `A new company replaces ${esc(s.name)} and its ${s.history.length} ${s.history.length > 1 ? 'months' : 'month'}.` : 'You run a sneaker company while time passes. Four short steps and you are open.' },
  { k: 'vision', t: 'What is your vision?', sub: () => 'This is what you want the company to be after three years. It sets your first targets.', list: () => Setup.VISIONS },
  { k: 'position', t: 'How will you compete?', sub: () => 'This decides the material, what a pair costs to make and what customers expect.', list: () => C.setup.position },
  { t: 'Cost and price', sub: () => 'What a pair costs you to make, and what you ask for it.', view: () => priceStep() },
];
const setupOf = () => ({ vision: w.vision, position: w.position, sales: w.sales, money: w.money, start: w.start });
const draft = () => E.newGame({ seed: 1, level: w.level, name: w.name || C.defaultName, owner: w.owner, setup: setupOf() });
function start() { w = { i: 0, name: s.history.length ? '' : s.name, owner: s.owner || '', level: s.history.length ? s.level : 'normal', vision: null, ...Setup.DEFAULT, own: {}, start: {} }; wizard(); }
const suits = (k, id) => Setup.VISIONS.find(v => v.id === w.vision)?.suits[k] === id;
const option = (st, x) => { const tip = st.k !== 'vision' && suits(st.k, x.id); return `<button class="opt" role="radio" aria-checked="${w[st.k] === x.id}" data-a="wpick" data-id="${st.k}" data-v="${x.id}"><span class="tile">${ic(x.icon)}</span><span class="t"><b>${x.name}</b><small>${x.note}</small>${x.risk ? `<em class="rk">${x.risk} risk</em>` : ''}${tip ? '<em>Suits your vision</em>' : ''}</span>${ck()}</button>`; };
const strip = list => `<div class="est"${list.length === 1 ? ' style="grid-template-columns:1fr"' : list.length === 2 ? ' style="grid-template-columns:auto auto"' : ''}>${list.map(x => `<span>${x[0]}</span>`).join('')}${list.map(x => `<b>${x[1]}</b>`).join('')}</div>`;
// What the choice on this step leads to
function wizFacts() {
  const k = STEPS[w.i].k; if (!k) return '';
  if (k === 'vision') { const v = Setup.VISIONS.find(x => x.id === w.vision); return v ? `<div class="terms">${[['Risk', v.risk], ['Return', v.gain], ['Cash flow', v.cash]].map(x => `<span>${x[0]}</span><b>${x[1]}</b>`).join('')}</div><p class="mut sm" style="margin-top:14px">In three years</p>${v.aims.map(a => `<p class="aim">${ic('flag')}${a.name}</p>`).join('')}` : '<p class="mut sm">Pick one to see what it means in three years.</p>'; }
  const d = draft();
  return strip([['Material', num('w-cost', E.materialCost(d), 'kr')], ['Delivery', num('w-del', S.choice(d, 'delivery').cost, 'kr')], ['Reputation', num('w-rep', d.brand)]]);
}
/* The last step: what a pair costs to make, the price, and the start. No estimates here; the break-even sum is in Budget. */
const wline = (t, v, sub, c = '') => `<div class="row ${c}"><span class="t">${t}${sub ? `<small>${sub}</small>` : ''}</span><span class="a">${v}</span></div>`;
const cnt = (k, v, name) => `<span class="cnt"><button class="round" data-a="wadd" data-id="${k}" data-v="-1" aria-label="Fewer, ${name}">${ic('minus')}</button><b id="c-${k}" aria-live="polite">${v}</b><button class="round" data-a="wadd" data-id="${k}" data-v="1" aria-label="More, ${name}">${ic('plus')}</button></span>`;
const staffTime = d => (E.capacity(d) ? d.workers * C.worker.wage / E.capacity(d) : 0);
const LIMIT = { workers: [0, 16], lines: [1, 4] };
const MORE = [['sales', 'Where you sell', { online: 'Online', both: 'Both', shops: 'Shops' }], ['money', 'How you pay for it', { own: 'Own money', mix: 'Mixed', bank: 'Loan' }]];
function priceStep() {
  const d = draft(), near = M.known(d).filter(v => v.quality === d.plan.quality).map(v => `${v.name} asks ${kr(v.price)}`).join(' and ');
  return `<section class="pan list" id="w-pair" aria-live="polite">${pairCost(d)}</section>
    <h3>Your price</h3><section class="pan"><p class="val" id="w-pv"></p><input type="range" data-w="price" id="w-price" aria-label="Your price" min="${C.price.min}" max="${C.price.max}" step="${C.price.step}" value="${d.plan.price}"><div class="ends"><span>${kr(C.price.min)}</span><span>${kr(C.price.max)}</span></div></section>
    <section class="pan" id="w-res" aria-live="polite"></section>
    ${say(`${near ? `For a similar shoe, ${near}. ` : ''}The price holds for ${C.price.months} months.`)}
    <details class="more"${ui.more ? ' open' : ''}><summary><span class="t">More choices<small id="w-more"></small></span>${ic('go', 'go')}</summary><div class="gridgap">
      <h3>Production</h3><section class="pan list"><div class="row"><span class="t">Production staff<small id="w-staff"></small></span>${cnt('workers', d.workers, 'production staff')}</div><div class="row"><span class="t">Production lines<small id="w-lines"></small></span>${cnt('lines', d.lines, 'production lines')}</div></section>
      ${MORE.map(([k, t, names]) => `<h3>${t}</h3>${seg('w-' + k, C.setup[k].map(x => [x.id, names[x.id]]), w[k], t)}<p class="mut sm wnote" id="w-n-${k}"></p>`).join('')}
      <h3>Difficulty</h3>${seg('level', Object.entries(E.LEVELS).map(([k, L]) => [k, L.name]), w.level, 'Difficulty')}
      <section class="pan" id="w-sum">${wizNumbers(d)}</section></div></details>`;
}
const pairCost = d => { const cap = E.capacity(d); return `${wline('Material', num('w-mat', E.materialCost(d), 'kr'), C.qualities.find(q => q.id === d.plan.quality).note)}${wline('Staff time', cap ? num('w-time', staffTime(d), 'kr') : '\u2013', `${kr(d.workers * C.worker.wage)} a month \u00f7 ${fmt(cap)} pairs`)}${wline('Cost to make a pair', cap ? num('w-made', E.materialCost(d) + staffTime(d), 'kr') : '\u2013', '', 'sum')}`; };
function paintPrice() {
  if (!$('w-pv')) return;
  const d = draft(), p = d.plan.price, i = $('w-price'), cap = E.capacity(d), made = E.materialCost(d) + staffTime(d), ship = S.choice(d, 'delivery').cost, shop = Math.round(p * C.wholesaleShare), pick = k => Setup.pickOf(setupOf(), k);
  i.value = p; slot('w-pv', `${fmt(p)}<small>kr</small>`); i.style.setProperty('--p', (p - i.min) / (i.max - i.min) * 100 + '%'); i.setAttribute('aria-valuetext', kr(p));
  slot('w-pair', pairCost(d));
  slot('w-res', cap ? `${strip([['Left on a pair online', num('w-l-on', p - made - ship, 'kr')], ...(w.sales === 'online' ? [] : [['Left on a pair to shops', num('w-l-sh', shop - made, 'kr')]])])}<p class="mut sm" style="margin-top:10px">Online you pay ${kr(ship)} for delivery.${w.sales === 'online' ? '' : ` Shops pay ${kr(shop)} a pair.`} What is left has to cover rent, wages for others, marketing and interest.</p>` : '<p class="mut">Nobody works in production, so no shoes are made.</p>');
  slot('w-more', `${pick('sales').name}, ${pick('money').name.toLowerCase()}, ${E.LEVELS[w.level].name.toLowerCase()}. You can leave this as it is`);
  slot('w-staff', `${kr(d.workers * C.worker.wage)} a month. Together they can make ${fmt(d.workers * C.worker.output)} pairs`); slot('w-lines', `Room for ${fmt(d.lines * C.line.capacity)} pairs. One more costs ${kr(C.line.cost)} and ${kr(C.line.rent)} a month in rent`);
  slot('c-workers', d.workers); slot('c-lines', d.lines); slot('w-sum', wizNumbers(d));
  for (const [k] of MORE) slot('w-n-' + k, pick(k).note + (suits(k, w[k]) ? ' Suits your vision.' : ''));
  for (const id of ['w-pair', 'w-res', 'w-sum']) roll($(id));
}
const wizNumbers = d => `${strip([['Cash', num('w-cash', d.b.cash)], ['Loan', num('w-loan', d.b.loan)], ['Pairs a month', num('w-can', E.capacity(d))]])}
  <p class="mut sm" style="margin-top:10px">The shelves are empty, so you make the first pairs in January. The bank stops at an overdraft of ${kr(E.LEVELS[w.level].overdraft)}.</p>`;
/* Break-even, in Budget: the player's own count of pairs against today's costs. It starts from what was sold in the last months. */
function evenSheet() {
  const h = s.history.slice(-3), avg = k => h.length ? Math.round(h.reduce((a, x) => a + x[k], 0) / h.length) : 0, q = { online: avg('online') }; if (s.retailers >= 1 || s.reps || avg('wholesale')) q.shops = avg('wholesale');
  const top = Math.max(1500, Math.ceil(Math.max(...Object.values(q)) * 1.5 / 500) * 500);
  open(`${title('Break-even')}<p class="mut">How many pairs a month does it take to cover your costs? ${h.length ? `It starts from what you sold on average ${h.length > 1 ? `in the last ${h.length} months` : `in ${E.monthName(h[0].m)}`}.` : 'You have not sold anything yet, so try some numbers.'}</p>
    ${Object.keys(q).map(k => { const t = k === 'online' ? 'Pairs sold online' : 'Pairs sold to shops'; return `<section class="pan"><div class="top"><span class="t">${t}</span><b id="q-n-${k}"></b></div><input type="range" data-q="${k}" id="q-${k}" aria-label="${t}, pairs a month" min="0" max="${top}" step="1" value="${q[k]}"></section>`; }).join('')}
    <section class="pan" id="q-res" aria-live="polite"></section><section class="pan list" id="q-sum"></section>
    <button class="pri" id="q-use" data-a="usesales">Use as sales in the budget</button>${say('An average month, with the costs and price you have today. It becomes your sales budget only if you say so.')}`);
  sheet.q = q; paintEven();
}
function paintEven() {
  const q = sheet?.q; if (!q) return; const x = Setup.calc(s, q.online, q.shops || 0), y = Setup.at(x, s.plan.price);
  for (const k in q) { const i = $('q-' + k); i.style.setProperty('--p', q[k] / i.max * 100 + '%'); slot('q-n-' + k, fmt(q[k])); }
  slot('q-res', x.pairs ? `${strip([['Profit before tax', num('q-pro', y.profit, 'kr')], ['Break-even', y.even ? num('q-even', y.even) + '<small> pairs</small>' : '\u2013']])}<p class="mut sm" style="margin-top:10px">${y.even ? `At ${kr(s.plan.price)} each pair leaves ${kr(y.left)} on average, and ${fmt(y.even)} of them cover the fixed costs.` : `At ${kr(s.plan.price)} a pair costs more than it brings in, so no number of pairs covers the fixed costs.`}</p>` : '<p class="mut">Move the slider to see what is left after all costs.</p>');
  slot('q-sum', `${wline('Fixed costs', fmt(x.fixed))}${wline('Material', fmt(x.pairs * x.material), `${fmt(x.pairs)} pairs \u00d7 ${kr(x.material)}`)}${x.online ? wline('Delivery', fmt(x.online * x.ship), `${fmt(x.online)} online \u00d7 ${kr(x.ship)}`) : ''}${wline('Costs to cover', fmt(x.cover), '', 'sum')}${x.pairs ? wline('Price that covers them', kr(x.lowest), `Your price is ${kr(s.plan.price)}`) : ''}`);
  roll($('q-res')); $('q-use').disabled = !x.pairs;
}
function wizard(dir = 0) {
  const st = STEPS[w.i], end = w.i === STEPS.length - 1, need = st.k === 'vision' && !w.vision;
  const body = w.i === 0 ? `<label class="fld"><span>Company name</span><input type="text" id="newname" maxlength="28" value="${esc(w.name)}" placeholder="${C.defaultName}" autocomplete="off"></label>
      <label class="fld"><span>Your name</span><input type="text" id="newowner" maxlength="28" value="${esc(w.owner)}" placeholder="Shown at the top of the organisation" autocomplete="off"></label>`
    : st.view ? st.view() : `<div class="opts" role="radiogroup" aria-label="${st.t}">${st.list().map(x => option(st, x)).join('')}</div><section class="pan" id="w-facts" aria-live="polite">${wizFacts()}</section>`;
  const html = `<div class="wbar" role="img" aria-label="Step ${w.i + 1} of ${STEPS.length}">${STEPS.map((_, i) => `<i class="${i <= w.i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="wstep ${dir > 0 ? 'fwd' : dir < 0 ? 'bwd' : ''}"><div class="top"><h2 id="sheet-title" tabindex="-1">${st.t}</h2><button class="round" data-a="shut" aria-label="Cancel">${ic('x')}</button></div><p class="mut">${st.sub()}</p>${body}</div>
    <div class="wfoot">${w.i ? `<button class="round" data-a="wgo" data-id="${w.i - 1}" aria-label="Back">${ic('back')}</button>` : ''}<button class="pri" id="w-next" data-a="${end ? 'begin' : 'wgo'}" data-id="${w.i + 1}" ${need ? 'disabled' : ''}>${end ? 'Open the company' : 'Next'}</button></div>`;
  const old = dlg.querySelectorAll('.wbar .on').length;
  open(html); sheet.wiz = true; dlg.classList.add('wiz');
  paintPrice();
  if (dir) { const b = dlg.querySelectorAll('.wbar i')[Math.max(old, w.i + 1) - 1]; if (dir > 0 && b) b.classList.add('new'); }
}
function theme() { const d = document.documentElement; if (set.theme === 'auto') d.removeAttribute('data-theme'); else d.dataset.theme = set.theme; }

/* ---------- Actions: one listener, one table ---------- */
const A = {
  tab: (id) => { if (busy) return; const same = tab === id; tab = id; draw(!same); scrollTo({ top: 0, behavior: same ? 'smooth' : 'auto' }); },
  check: () => lookForUpdate(), update: () => update(),
  settings, edit, restart: () => start(), shut, next: shut, result: () => result(), end: () => ending(), clock: () => clockSheet(),
  play: () => { hideToast(); if (s.clock.run) Clock.pause(s); else Clock.start(s); beat = Date.now(); stamp(); draw(); },
  speed: () => { if (!s.clock.run) return A.play(); const l = Clock.SPEEDS.map(x => x[0]); set.speed = l[(l.indexOf(speed()[0]) + 1) % l.length]; store.set('manager-settings', set); clockBar(); },
  skip: () => { sheet.after = null; shut(); const run = s.clock.run; if (!run) Clock.start(s); const x = pass(1 - s.clock.part); if (!run && !x.stop) Clock.pause(s); beat = Date.now(); stamp(); draw(); ended(x); },
  follow: () => { s.plan.follow = !s.plan.follow; changed(); },
  detail: id => DETAIL[id](),
  why: () => open(`${title('Why cash and profit differ')}${bridgeList(last())}${say(`${E.monthName(last().m)}, year ${E.yearOf(last().m)}. Profit counts sales and costs when they happen. Cash moves when they are paid.`)}`),
  line: k => { const txt = R.textOf(k); if (!s.history.length) return open(`${title(R.nameOf(k))}${say(txt)}`); trend(R.nameOf(k), h => R.valueOf(R.withYear(h, s.history), k), txt, ui.report === 'bs' || k === 'open' || k === 'close' ? 'line' : 'bar'); },
  at: d => { ui.at = Math.max(0, Math.min(s.history.length - 1, (ui.at ?? s.history.length - 1) + +d)); draw(); },
  target: id => targetSheet(id), dept: id => deptSheet(id), owner: () => ownerSheet(),
  gobudget: () => { ui.budget = 'set'; tab = 'budget'; draw(true); shut(); scrollTo(0, 0); },
  want: k => budgetEdit(k, true), line2: k => budgetEdit(k), level: id => levelSheet(id),
  refill: () => { const y = E.yearOf(s.month); ui.undo = structuredClone(s.budgets[y]); B.newBudget(s); save(); draw(); },
  undo: () => { s.budgets[ui.undo.year] = ui.undo; ui.undo = null; save(); draw(); },
  offer: (_, __, el) => { s.accepted = !s.accepted; el.setAttribute('aria-checked', s.accepted); save(); },
  seg: (id, v, el) => {
    const g = el.parentNode, b = [...g.children]; g.style.setProperty('--i', b.indexOf(el)); b.forEach(x => x.setAttribute('aria-pressed', x === el));
    if (id === 'theme') { set.theme = v; store.set('manager-settings', set); theme(); } else if (id === 'level') { w.level = v; paintPrice(); }
    else if (id === 'w-sales' || id === 'w-money') { w[id.slice(2)] = v; w.own[id.slice(2)] = true; paintPrice(); }
    else if (id === 'speed') { set.speed = v; store.set('manager-settings', set); slot('ck-t', speedText()); }
    else if (id === 'mspan') setTimeout(() => { if (sheet?.meet) meetingSheet(v); }, 240);
    else if (id === 'hero') { ui.hero = v; if (s.history.length > 1) drawHero(); else heroText(); }
    else { ui[{ mode: 'budget', org: 'page' }[id] || id] = v; setTimeout(() => draw(), 240); }
  },
  pick: (key, v, el) => {
    if (key in s.strategy) { s.strategy[key] = v; [...el.parentNode.children].forEach(x => x.setAttribute('aria-checked', x === el)); return changed(); }
    if (key === 'managers') { s.plan.managers[v] = !s.plan.managers[v]; el.setAttribute('aria-checked', s.plan.managers[v]); }
    else if (key === 'channels') { s.plan.channels = toggleAds(s.plan.channels, v); markAds(el, s.plan.channels); }
    else { s.plan[key] = v; [...el.parentNode.children].forEach(x => x.setAttribute('aria-checked', x === el)); }
    changed();
  },
  model: (_, __, el) => { s.plan.model = !s.plan.model; el.setAttribute('aria-checked', s.plan.model); changed(); },
  nudge: (key, v) => { s.plan[key] += +v; changed(); },
  makemax: () => { s.plan.follow = false; s.plan.make = E.capacity(s); changed(); $('r-make').value = s.plan.make; paintEdit(); },
  wadd: (k, v) => { const d = draft(), [lo, hi] = LIMIT[k]; w.start[k] = Math.max(lo, Math.min(hi, d[k] + +v)); paintPrice(); },
  even: () => evenSheet(),
  usesales: () => { const { online, shops = 0 } = sheet.q, g = budgetNow(), avg = C.season.reduce((a, x) => a + x, 0) / 12; let part = 0; for (let m = g.from; m <= B.last(g); m++) part += C.season[m % 12] / avg; g.plan.sales = Math.round(Setup.at(Setup.calc(s, online, shops), s.plan.price).revenue * part / 1000) * 1000; g.auto = false; ui.undo = null; ui.budget = 'set'; tab = 'budget'; save(); shut(); draw(); },
  wgo: i => { const d = +i - w.i; w.i = +i; wizard(d); },
  wpick: (k, v, el) => {
    if (k === 'position' && v !== w[k]) delete w.start.price; w[k] = v; w.own[k] = true; [...el.parentNode.children].forEach(x => x.setAttribute('aria-checked', x === el));
    // The vision suggests the other choices until you have made them yourself
    if (k === 'vision') { const f = Setup.VISIONS.find(x => x.id === v).suits; for (const q in f) if (!w.own[q]) w[q] = f[q]; $('w-next').disabled = false; }
    slot('w-facts', wizFacts()); roll($('w-facts'));
  },
  setvision: (_, v, el) => { s.vision = v; save(); [...el.parentNode.children].forEach(x => x.setAttribute('aria-checked', x === el)); slot('v-aims', aimRows()); },
  meeting: n => meetingSheet(n), toreports: () => { ui.at = null; tab = 'money'; draw(true); scrollTo(0, 0); },
  myvision: () => visionSheet(), rival: id => rivalSheet(id), risk: () => riskSheet(), numbers: () => numbersSheet(), finding: (id, n) => findingSheet(id, n), estimate: () => estimateSheet(), back: () => result(), position: () => positionSheet(), pressure: () => pressureSheet(),
  gomarket: () => { ui.page = 'market'; tab = 'strategy'; draw(true); scrollTo(0, 0); },
  again: () => againSheet(), hello: () => { shut(); welcome(true); }, enter: () => { enter(); beat = Date.now(); if (s.over) ending(); else awaySheet(); },
  doagain: () => launch(E.newGame({ name: s.name, owner: s.owner, level: s.level, setup: { vision: s.vision, ...s.setup } })),
  begin: () => launch(E.newGame({ name: w.name.trim() || C.defaultName, owner: w.owner.trim(), level: w.level, setup: setupOf() })),
};
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (el && !el.disabled) A[el.dataset.a]?.(el.dataset.id, el.dataset.v, el); });
document.addEventListener('input', e => {
  const k = e.target.dataset.k;
  if (k) { const v = +e.target.value; if (k === 'make') s.plan.follow = false; s.plan[k] = k === 'loan' ? v - s.b.loan : v; changed(); }
  const st = e.target.dataset.st, tg = e.target.dataset.tg;
  if (st) { s.strategy[st] = +e.target.value; changed(); }
  if (tg) { s.want[tg] = +e.target.value; save(); paintTarget(); }
  if (e.target.id === 'owner') { s.owner = e.target.value.trim(); save(); }
  const b = e.target.dataset.b;
  if (b) { if (sheet.want) s.want[b] = +e.target.value; else { const g = budgetNow(); g.plan[b] = +e.target.value; g.auto = false; } ui.undo = null; save(); paintBudget(); }
  const wk = w && e.target.dataset.w; if (wk) { w.start[wk] = +e.target.value; paintPrice(); }
  const q = e.target.dataset.q; if (q && sheet?.q) { sheet.q[q] = +e.target.value; paintEven(); }
  if (w && e.target.id === 'newname') w.name = e.target.value;
  if (w && e.target.id === 'newowner') w.owner = e.target.value;
  if (e.target.id === 'name') { s.name = e.target.value.trim() || C.defaultName; save(); }
});
document.addEventListener('toggle', e => { if (e.target.matches?.('.more')) ui.more = e.target.open; }, true);
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; if (!dlg.open) draw(); } });

/* ---------- Boot ---------- */
function boot(kept) {
  s = E.upgrade(kept?.s || store.get('manager-game')) || E.newGame(); if (kept?.tab) tab = kept.tab;
  $('gear').innerHTML = ic('gear');
  $('tabs').innerHTML = TABS.map(t => `<button data-a="tab" data-id="${t[0]}">${ic(t[2])}${t[1]}</button>`).join('');
  const gone = s.clock.run && s.clock.at ? Date.now() - s.clock.at : 0; beat = Date.now();
  if (gone > 8000 && !s.over && !kept?.w) { const x = pass(gone / Clock.AWAY, true); if (x.closed || x.stop) wasAway = x; stamp(); }
  theme(); draw(true); if (!kept || kept.hi || !s.begun) welcome(true); if (kept?.w) { w = kept.w; wizard(); }
  if ($('welcome').hidden) awaySheet(); setInterval(tick, 500);
}
const hot = window.claude?.hot; hot?.snapshot?.(() => (stamp(), { s, tab, w, hi: !$('welcome').hidden }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);

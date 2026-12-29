import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import { esc, ic, ck, seg, chart, short, num, roll, setNum, formats } from './parts.js';
import * as R from './reports.js';
import * as B from './budget.js';
import * as S from './strategy.js';
import * as Setup from './setup.js';
import * as M from './rivals.js';

export const VERSION = '0.8.0';
const $ = id => document.getElementById(id), fmt = E.fmt, NB = '\u00a0';
const kr = n => fmt(n) + NB + 'kr', signed = n => (n > 0 ? '+' : '') + fmt(n);

const unit = f => v => `${f(v)}<small>kr</small>`;
formats({ n: fmt, kr, signed, pct: v => v.toFixed(1).replace('-', '\u2212') + '%', short: v => short(v) + ' kr', big: unit(fmt), bigSigned: unit(v => signed(Math.round(v))) });
const share = (a, b) => (b ? a / b * 100 : 0);

// Saved on this device. Everything still works if storage is blocked.
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };
const set = { theme: 'auto', forecast: true, ...store.get('manager-settings') };
let s, tab = 'home', busy = false, sheet = null;
const ui = { hero: 'cash', report: 'pl', span: 'month', at: null, budget: 'follow', undo: null, page: 'aims', rank: 'share' };
const save = () => store.set('manager-game', s);

const last = () => s.history[s.history.length - 1];
const mlabel = m => E.monthName(m).slice(0, 3);
const slot = (id, html) => { const e = $(id); if (e) e.innerHTML = html; };

/* ---------- Views ---------- */
const TABS = [['home', 'Home', 'home'], ['plan', 'Plan', 'plan'], ['budget', 'Budget', 'target'], ['money', 'Finances', 'doc'], ['strategy', 'Strategy', 'flag']];
const row = (o) => `<${o.a ? 'button' : 'div'} class="row ${o.c || ''}" ${o.a ? `data-a="${o.a}" data-id="${o.id || ''}"` : ''}>${o.icon ? `<span class="tile">${ic(o.icon)}</span>` : ''}<span class="t">${o.t}${o.sub ? `<small>${o.sub}</small>` : ''}</span>${o.v !== undefined ? `<span class="v">${o.v}</span>` : ''}${o.a ? ic('go', 'go') : ''}</${o.a ? 'button' : 'div'}>`;

const HERO = {
  cash: { name: 'Cash', now: () => s.b.cash, of: h => h.b.cash, type: 'line' },
  profit: { name: 'Profit', now: () => last()?.pl.net ?? 0, of: h => h.pl.net, type: 'bar' },
  value: { name: 'Company value', now: () => last()?.value ?? E.valuation(s), of: h => h.value, type: 'line' },
};
function heroText(i) {
  const H = HERO[ui.hero], h = i === null || i === undefined ? null : s.history.slice(-12)[i];
  const v = h ? H.of(h) : H.now(), l = last();
  setNum($('hero-n'), 'hero', v, 'big', { now: !!h }); $('hero-n')?.classList.toggle('neg', v < 0);
  slot('hero-t', h ? `${E.monthName(h.m)}, year ${E.yearOf(h.m)}` : !l ? 'Opening balance' : ui.hero === 'cash' ? `${signed(l.b.cash - l.open.cash)} kr in ${E.monthName(l.m)}` : ui.hero === 'profit' ? `Net profit in ${E.monthName(l.m)}` : 'Estimate based on profit, reputation and net cash');
}
const drawHero = () => { const H = HERO[ui.hero], d = s.history.slice(-12).map(h => ({ x: mlabel(h.m), y: H.of(h) })); if (d.length > 1) chart($('hero-c'), { type: H.type, data: d, label: H.name, onPick: heroText }); else heroText(); };

function insights() {
  const l = last(), out = [], est = E.demand(s), want = est.online + est.wholesale;
  if (!l) return [['Look through your plan', 'Price, production and marketing are already set. Change what you like, then close the month.', 'plan']];
  if (s.b.cash < 0) out.push(['You are using the overdraft', `The bank stops at ${kr(E.LEVELS[s.level].overdraft)}. Borrow, cut costs or sell off stock.`, 'loan']);
  else if (S.risk(s).level === 'High') out.push(['High financial risk', 'Solidity, cash or margin is weak. See what you can change.', 'risk']);
  if (l.pl.net > 0 && l.b.cash < l.open.cash) { const b = R.bridge(l).slice(1).filter(x => x[1] < 0).sort((a, c) => a[1] - c[1])[0]; if (b) out.push(['Profit up, cash down', `${R.because(b)}: ${kr(Math.abs(b[1]))}.`, 'bridge']); }
  if (l.missed > 25) out.push([`${fmt(l.missed)} pairs could not be delivered`, 'Demand was higher than your stock. That also costs some reputation.', 'make']);
  if (want > E.capacity(s) + s.units) out.push(['Demand is above what you can make', s.workers * C.worker.output < s.lines * C.line.capacity ? 'More production staff would help.' : 'Another production line would help.', s.workers * C.worker.output < s.lines * C.line.capacity ? 'workers' : 'lines']);
  if (s.units > want * 1.6 && s.units > 200) out.push(['A lot of stock', `${fmt(s.units)} pairs, or about ${(s.units / Math.max(1, want)).toFixed(1)} months of sales.`, 'make']);
  const pr = M.pressure(s); if (pr.factor < 0.93) { const worst = pr.parts.reduce((a, b) => b.effect < a.effect ? b : a); out.push(['Competitors are taking customers', `${effect(pr.factor)}, mostly because of ${M.about(worst).name}.`, 'market']); }
  const at = M.position(s), was = s.month > 6 && M.position(s, s.month - 1); if (at && was && at.id !== was.id) out.push([`You are now a ${BCG[at.id].name.toLowerCase()}`, BCG[at.id].say, 'market']);
  if (s.month && s.held.until === s.month) out.push(['You can set a new price', `The season is over. A new price holds for ${C.price.months} months.`, 'price']);
  if (s.fresh < 0.86 && !s.model) out.push(['The model is getting old', 'Demand fades a little every month. A new model brings it back.', 'model']);
  const st = B.standing(s), l3 = st?.rows.find(x => x.id === 'l3');
  if (s.month % 12 === 0 && budgetNow()?.auto) out.unshift([`Budget for year ${E.yearOf(s.month)}`, 'It is filled in from your plan. Look it over before you close January.', 'budget']);
  else if (l3 && s.month % 12 > 2 && l3.state === 'missed') out.push(['Margin below what you require', `${pctf(l3.value)} before tax so far this year. You require ${l3.want}%.`, 'budget']);
  if (st && s.month % 12 > 2) for (const x of st.rows) if (x.state === 'missed' && ['solidity', 'satisfaction', 'delivered'].includes(x.id)) out.push([`${x.name} below your target`, `${showT(x, x.value)}, and your target is ${showT(x, x.want)}.`, 'target-' + x.id]);
  return out.slice(0, 3);
}

const V = {
  home() {
    const l = last(), o = E.offerInfo(s), cap = E.capacity(s);
    const tile = (id, icon, name, big, sub, m) => `<button data-a="detail" data-id="${id}"><span>${ic(icon)}${name}</span><strong>${big}</strong><small>${sub}</small>${m === undefined ? '' : `<div class="meter"><i style="width:${Math.min(100, m)}%"></i></div>`}</button>`;
    return `<h1>${E.monthName(s.month)}</h1>
    ${s.news ? `<section class="pan"><h2>${s.news.title}</h2><p class="mut" style="margin-top:4px">${s.news.text}</p></section>` : ''}
    ${o ? `<section class="pan"><h2>${o.title}</h2><p class="mut" style="margin:4px 0 6px">${o.body}</p>
      <button class="row" style="padding-inline:0" role="checkbox" aria-checked="${s.accepted}" data-a="offer">${ck()}<span class="t">${o.yes}<small>Decided when you close the month</small></span></button></section>` : ''}
    <section class="pan hero">${seg('hero', [['cash', 'Cash'], ['profit', 'Profit'], ['value', 'Value']], ui.hero, 'Figure')}
      <p class="big" id="hero-n"></p><p class="mut sm" id="hero-t"></p><div class="chart" id="hero-c"></div></section>
    <div class="tiles">
      ${tile('sold', 'bag', 'Pairs sold', l ? num('sold', l.sold) : '\u2013', l ? `${fmt(l.online)} online, ${fmt(l.sold - l.online)} to shops` : 'After the first month')}
      ${tile('units', 'box', 'In stock', num('units', s.units), `Worth ${num('stock-kr', s.b.inventory, 'kr')}`)}
      ${tile('use', 'factory', 'Production', num('cap', cap), 'pairs a month, at most', l ? l.use * 100 : 0)}
      ${tile('brand', 'star', 'Reputation', num('brand', Math.round(s.brand)), 'out of 100', s.brand)}
    </div>
    <section class="pan list icons">${row({ a: 'gomarket', icon: 'store', t: 'Competitors', sub: homeMarket(), v: l?.market ? num('h-share', shareNow(), 'pct') : '' })}</section>
    ${insights().length ? `<h3>Worth knowing</h3><section class="pan list">${insights().map(x => row({ t: x[0], sub: x[1], a: x[2] === 'risk' ? 'risk' : x[2] === 'market' ? 'gomarket' : x[2] === 'plan' || x[2] === 'budget' ? 'tab' : x[2] === 'bridge' ? 'why' : x[2].startsWith('target-') ? 'target' : 'edit', id: x[2].replace('target-', '') })).join('')}</section>` : ''}`;
  },
  plan() {
    const p = s.plan, q = E.quality(s), ch = C.channels.filter(c => p.channels.includes(c.id));
    const nxt = (a, b, w) => a === b ? fmt(a) : `${a} \u2192 ${b}`;
    const g = (h, rows) => `<h3>${h}</h3><section class="pan list icons">${rows.map(x => row({ a: 'edit', ...x })).join('')}</section>`;
    return `<h1>Plan</h1><section class="pan" ${set.forecast ? '' : 'hidden'}>${est('v')}</section>
    ${g('Product', [
      { id: 'price', icon: 'tag', t: 'Price', sub: E.locked(s) ? `Fixed until ${until()}` : `Shops pay ${fmt(p.price * C.wholesaleShare)} kr`, v: num('p-price', p.price, 'kr') },
      { id: 'quality', icon: 'layers', t: 'Material', sub: `Costs ${fmt(E.unitCost(s))} kr a pair to make`, v: q.name },
      { id: 'model', icon: 'pen', t: 'New model', sub: s.model ? `Ready in ${s.model} ${s.model > 1 ? 'months' : 'month'}` : s.fresh > 0.97 ? 'The current model is new' : `Demand is at ${Math.round(s.fresh * 100)}% of a fresh model`, v: s.model ? 'In progress' : p.model ? 'Starting' : 'None' }])}
    ${g('Production', [
      { id: 'make', icon: 'box', t: 'Pairs to make', sub: `${fmt(s.units)} already in stock`, v: num('p-make', p.make) },
      { id: 'workers', icon: 'people', t: 'Production staff', sub: `Each makes ${C.worker.output} pairs a month`, v: nxt(s.workers, p.workers) },
      { id: 'lines', icon: 'factory', t: 'Production lines', sub: `Each has room for ${C.line.capacity} pairs a month`, v: nxt(s.lines, s.lines + p.lines) }])}
    ${g('Sales', [
      { id: 'channels', icon: 'horn', t: 'Marketing', sub: ch.length ? ch.map(c => c.name).join(', ') : 'Nothing running', v: num('p-ads', ch.reduce((a, c) => a + c.cost, 0), 'kr') },
      { id: 'promo', icon: 'percent', t: 'Promotion', sub: 'Online prices this month', v: ['None', '\u221210%', '\u221225%'][C.promos.findIndex(x => x.id === p.promo)] },
      { id: 'reps', icon: 'store', t: 'Sales team', sub: `${Math.round(s.retailers)} retailers sell your shoes`, v: nxt(s.reps, p.reps) }])}
    ${g('Money', [{ id: 'loan', icon: 'bank', t: 'Bank loan', sub: `Limit ${kr(E.loanLimit(s))}`, v: p.loan ? `${short(s.b.loan)} \u2192 ${short(s.b.loan + p.loan)}` : num('p-loan', s.b.loan, 'kr') }])}`;
  },
  money() {
    if (!s.history.length) return `<h1>Finances</h1><section class="pan"><h2>Your first reports come after January</h2><p class="mut" style="margin-top:4px">Close the month and the income statement, balance sheet and cash flow are filled in here. They are linked, so every choice shows up in all three.</p></section><h3>Opening balance</h3>${sheetRows(R.balanceRows(), openingReport())}`;
    const h = report();
    const nav = `<h1>Finances</h1>${seg('report', [['pl', 'Income'], ['bs', 'Balance'], ['cf', 'Cash flow']], ui.report, 'Report')}
      ${period(ui.report === 'bs')}`;
    if (ui.report === 'pl') return `${nav}<div class="cols"><span></span><span>kr</span><span>%</span></div>${sheetRows(R.PLRows, h, true, R.PLNames)}`;
    if (ui.report === 'bs') return `${nav}${sheetRows(R.balanceRows(), h)}<div class="row" style="justify-content:center;min-height:0">${ck('on')}<span class="mut sm">Assets equal debts and equity</span></div>`;
    return `${nav}${sheetRows(R.cashRows(h), h)}<h3>From profit to cash</h3>${bridgeList(h)}`;
  },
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
function report() { const at = ui.at ?? s.history.length - 1, h = s.history[at]; return ui.span === 'year' && ui.report !== 'bs' ? E.sum(s.history.slice(at - h.m % 12, at + 1)) : h; }
const openingReport = () => ({ b: s.b, pl: {}, cf: {}, open: s.b });
const sheetRows = (groups, h, ofRev, names) => groups.map((g, i) => { const rows = g.filter(k => R.PLSums.has(k) || k === 'open' || k === 'cash' || R.valueOf(h, k)); return rows.length ? `${names ? `<h3>${names[i]}</h3>` : ''}<section class="pan list">${rows.map(k => { const v = R.valueOf(h, k); return `<button class="row ${R.PLSums.has(k) ? 'sum' : ''}" data-a="line" data-id="${k}"><span class="t">${R.nameOf(k)}</span><span class="a ${v < 0 && R.PLSums.has(k) ? 'neg' : ''}">${num('r-' + k, v)}</span>${ofRev ? `<span class="pc">${num('pc-' + k, share(v, h.pl.revenue), 'pct')}</span>` : ''}</button>`; }).join('')}</section>` : ''; }).join('');
const bridgeList = h => `<section class="pan list">${R.bridge(h).filter((x, i) => !i || x[1]).map(x => `<div class="row"><span class="t">${x[0]}</span><span class="a">${num('b-' + x[0], x[1], 'signed')}</span></div>`).join('')}<div class="row sum"><span class="t">Change in cash</span><span class="a">${num('b-sum', h.b.cash - h.open.cash, 'signed')}</span></div></section>`;

/* ---------- Budget ---------- */
const pctf = v => v.toFixed(1).replace('-', '\u2212') + '%';
const budgetNow = () => s.budgets[E.yearOf(s.month)];
const chip = y => `<span class="chip ${y.state}">${y.state === 'met' ? 'Met' : `${Math.abs(y.gap).toFixed(y.points ? 0 : 1)} below`}</span>`;
// A level's margin as a bar. The line marks what the owners require.
function marginBar(key, L, x, extra = '') {
  const v = B.margin(x[L.id], x.sales), want = s.want[L.id], y = B.judge(v, want), top = Math.max(want * 1.4, v, 10);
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
      <button class="lvl" data-a="level" data-id="${L.id}">${marginBar('f', L, a, `, budget ${pctf(B.margin(b[L.id], b.sales))}`)}${ic('go', 'go')}</button></section>`).join('')}
    <h3>Tax and result</h3><section class="pan list">${line('tax', 'Tax')}${line('net', 'Net profit', true)}<div class="lvl"><div class="mg"><div><span>Net margin</span><b>${num('fm-net', B.margin(a.net, a.sales), 'pct')}</b></div><p>Budget ${pctf(B.margin(b.net, b.sales))}</p></div></div></section>`;
}
function setView() {
  const g = budgetNow(); if (!g) return '';
  const t = B.total(g), n = B.last(g) - g.from + 1, before = B.yearBefore(s, g.from, B.last(g));
  const sub = k => k === 'sales' ? `Spread over ${n === 12 ? 'the year' : `${n} months`} by season` : B.LINES[k].by === 'share' ? `${pctf(g.plan[k])} of sales` : `${kr(g.plan[k])} a month`;
  return `${n < 12 ? `<p class="mut sm" style="padding-inline:16px">Covers ${E.monthName(g.from)} to December.</p>` : ''}
    <h3>What you require as owner</h3><section class="pan list">${[...B.LEVELS.map(L => [L.id, L.margin]), ['growth', 'Sales growth a year']].map(([k, name]) => `<button class="row" data-a="want" data-id="${k}"><span class="t">${name}${k === 'growth' && !before ? '<small>Counts from year 2</small>' : ''}</span><span class="v">${s.want[k]}%</span>${ic('go', 'go')}</button>`).join('')}</section>
    ${growthCard(t.sales, before, 'Budgeted sales growth')}
    ${B.LEVELS.map((L, i) => { const gap = B.room(t, L.id, s.want[L.id]);
    return `<h3>${i + 1}. ${L.name}</h3><section class="pan list">${L.lines.map(k => `<button class="row" data-a="line2" data-id="${k}"><span class="t">${B.LINES[k].name}<small>${sub(k)}</small></span><span class="v">${num('s-' + k, t[k])}</span>${ic('go', 'go')}</button>`).join('')}
      <div class="row sum"><span class="t">${L.result}</span><span class="a ${t[L.id] < 0 ? 'neg' : ''}">${num('s-' + L.id, t[L.id])}</span></div><div class="lvl">${marginBar('s', L, t, `. ${roomText(gap)}`)}</div></section>`; }).join('')}
    <h3>Tax and result</h3><section class="pan list"><div class="row"><span class="t">Tax<small>20.6% of the profit</small></span><span class="a">${num('s-tax', t.tax)}</span></div><div class="row sum"><span class="t">Net profit</span><span class="a ${t.net < 0 ? 'neg' : ''}">${num('s-net', t.net)}</span></div><div class="lvl"><div class="mg"><div><span>Net margin</span><b>${num('sm-net', B.margin(t.net, t.sales), 'pct')}</b></div></div></div></section>
    ${ui.undo ? '<button class="sec" data-a="undo">Undo, use my earlier budget</button>' : '<button class="sec" data-a="refill">Fill in from my plan</button>'}
    <p class="mut sm" style="padding-inline:16px">Works out the budget from your current price, staff, marketing and lines, making what is likely to sell each month.</p>`;
}
const roomText = gap => gap >= 0 ? `${kr(gap)} to spare` : `${kr(-gap)} too much cost`;
function budgetEdit(k, want) {
  const L = want ? B.LEVELS.find(x => x.id === k) : B.LEVELS.find(x => x.lines.includes(k)), g = budgetNow(), by = want ? 'share' : B.LINES[k].by;
  const v = want ? s.want[k] : g.plan[k];
  const [max, stepBy] = want ? [100, 1] : by === 'year' ? [Math.max(4e6, Math.ceil(v * 2 / 1e6) * 1e6), 50000] : by === 'share' ? [k === 'material' ? 60 : 30, 0.5] : [Math.max(100000, Math.ceil(v * 2.5 / 50000) * 50000), 1000];
  const name = want ? (L ? L.margin : 'Sales growth') : B.LINES[k].name;
  open(`${title(name)}<section class="pan"><p class="val" id="val"></p><input type="range" id="b-${k}" data-b="${k}" aria-label="${name}" min="0" max="${max}" step="${stepBy}" value="${v}"><div class="ends"><span>0</span><span>${by === 'share' ? max + '%' : kr(max)}</span></div></section>${say('')}
    ${L ? '<section class="pan" id="b-mg"></section>' : ''}<button class="pri" data-a="shut">Done</button>`);
  sheet.budget = k; sheet.want = want; paintBudget();
}
const WANTS = {
  l1: () => { const price = E.materialCost(s) / (1 - s.want.l1 / 100); return `Sales minus material, as a share of sales. Material costs ${kr(E.materialCost(s))} a pair now, so you need to get at least ${kr(Math.ceil(price))} a pair on average. Online you get ${kr(E.shelfPrice(s))} and shops pay ${kr(s.plan.price * C.wholesaleShare)}.`; },
  l2: () => 'What is left after production staff, deliveries and production lines. Staff without work and empty lines pull it down.',
  l3: () => `What is left after marketing, salaries, office and interest. After tax this is ${pctf(s.want.l3 * (1 - E.TAX))} net.`,
  growth: () => 'How much more you should sell than in the same months the year before. It counts from year 2.',
};
const HINT = {
  sales: g => { const b = B.yearBefore(s, g.from, B.last(g)), o = b && b * (1 + s.want.growth / 100); return b ? `Same months last year: ${kr(b)}. Your requirement is at least ${kr(o)}.` : 'Sales online and to shops together. Busy months get a larger part than quiet ones.'; },
  material: () => { const u = E.materialCost(s); return `At your price now, material is ${pctf(u / E.shelfPrice(s) * 100)} of an online sale and ${pctf(u / (s.plan.price * C.wholesaleShare) * 100)} of a sale to shops.`; },
  staff: () => `You have ${s.workers} production staff, ${kr(s.workers * C.worker.wage)} a month.`,
  delivery: () => `${kr(S.choice(s, 'delivery').cost)} for every pair sold online with your delivery time, nothing for shops.`,
  lines: () => `Space and wear. ${kr(C.line.rent + C.line.cost / C.line.life)} a month for a new line, and you have ${s.lines}.`,
  ads: () => `Your plan now costs ${kr(C.channels.filter(c => s.plan.channels.includes(c.id)).reduce((a, c) => a + c.cost, 0))} a month.`,
  team: () => `Sales team and customer service cost ${kr(s.reps * C.rep.wage + S.choice(s, 'service').cost)} a month now.`,
  office: () => `${kr(E.adminCost(s) + C.overhead.rent)} a month now. It grows with ${kr(C.overhead.perHead)} for each person over ${C.overhead.freeHeads}.`,
  other: () => `A new model costs ${kr(C.model.cost)} in total. Notice pay and fees also end up here.`,
  interest: () => `${(E.loanRate(s.b) * 100).toFixed(1)}% a year on the loan, about ${kr(s.b.loan * E.loanRate(s.b) / 12)} a month now.`,
};
function paintBudget() {
  const k = sheet?.budget; if (!k) return;
  const g = budgetNow(), t = B.total(g), L = sheet.want ? B.LEVELS.find(x => x.id === k) : B.LEVELS.find(x => x.lines.includes(k));
  const by = sheet.want ? 'share' : B.LINES[k].by, v = sheet.want ? s.want[k] : g.plan[k], input = $('b-' + k);
  slot('val', by === 'share' ? `${v}<small>%</small>` : `${fmt(v)}<small>kr${by === 'month' ? ' a month' : ''}</small>`);
  slot('say', sheet.want ? WANTS[k]() : HINT[k](g));
  input.style.setProperty('--p', v / input.max * 100 + '%'); input.setAttribute('aria-valuetext', $('val').textContent);
  if (L) slot('b-mg', marginBar('s', L, t, `. ${roomText(B.room(t, L.id, s.want[L.id]))}`).replace('<span>', '<span>Budget: ').replace('Budget: ' + L.margin[0], 'Budget: ' + L.margin[0].toLowerCase()));
  if (L) document.querySelectorAll('#b-mg [data-n]').forEach(e => setNum(e, e.dataset.n, +e.dataset.to, 'pct', { now: true }));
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
// What a loan of this size does to solidity, and a word when it goes under the owner's own target
const loanEffect = v => { const add = v - s.b.loan, a = s.b.cash + s.b.receivables + s.b.inventory + s.b.equipment + add, x = a > 0 ? E.equity(s) / a * 100 : 0; return add ? `Solidity becomes about ${Math.round(x)}%${x < s.want.solidity ? `, below your target of ${s.want.solidity}%` : ''}. ` : ''; };
// The target can be anything. The text says what it leads to instead of stopping it.
function solidityText() {
  const t = s.want.solidity, x = s.b, debts = x.payables + x.taxDebt, all = x.cash + x.receivables + x.inventory + x.equipment, y = Math.max(0, s.lastYear || s.history.slice(-12).reduce((a, h) => a + h.pl.net, 0));
  const best = Math.max(0, Math.round(E.equity(s) / Math.max(1, all - x.loan) * 100));
  return `${t === 0 ? 'No target, so nothing holds back a dividend except cash. ' : t >= 95 ? `Supplier bills (${kr(x.payables)}) and tax you owe (${kr(x.taxDebt)}) count as debt too, so ${debts ? `the most you could reach today is about ${best}%, with the whole loan paid back` : 'you only get here with no debts at all'}. ` : ''}${t && s.strategy.dividend && !S.dividend(s, y) ? `With this target no dividend can be paid${y ? ', and the profit stays in the company' : ''}. ` : ''}${limitText()}`;
}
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
      { id: 'buffer', icon: 'box', t: 'Safety stock', sub: 'Extra pairs on top of expected demand', v: d.buffer + '%' },
      { id: 'terms', icon: 'clock', t: 'Payment terms for shops', sub: 'How long shops may wait to pay', v: c('terms').short },
      { id: 'dividend', icon: 'coins', t: 'Dividend to you', sub: 'Share of the profit, paid in January', v: d.dividend ? d.dividend + '%' : 'None' }].map(x => row({ a: 'edit', ...x })).join('')}</section>
    <p class="mut sm" style="padding-inline:16px">You can change these at any time. They apply from the month you close next, and the yearly review measures how you did.</p>`;
}
const lasts = x => x.months < 0.05 ? 'None' : `${x.months.toFixed(1)} months`;
const riskRows = () => { const x = S.risk(s); return row({ a: 'risk', icon: 'gauge', t: 'Financial risk', sub: { Low: 'The company can take a few bad months', Medium: 'A few bad months would be felt', High: 'Little room for a bad month' }[x.level], v: x.level }) + row({ a: 'risk', icon: 'percent', t: 'Return on equity', sub: 'Net profit on your own money, 12 months', v: x.roe === null ? '\u2013' : num('roe', x.roe, 'pct') }); };
function riskSheet() {
  const x = S.risk(s), part = (k, t, note, v) => `<div class="row"><span class="t">${t}<small>${note}</small></span><span class="a">${v}<small class="lv l${x.parts[k]}">${['Low', 'Medium', 'High'][x.parts[k]]} risk</small></span></div>`;
  open(`${title('Risk and return')}<section class="pan"><p class="mut sm">Financial risk</p><p class="val" style="text-align:left">${x.level}</p></section>
    <section class="pan list">${part('solid', 'Solidity', 'Own money as a share of all assets', pctf(x.solid))}${part('months', 'Cash without sales', `Your fixed costs are about ${kr(Math.round(x.bills / 1000) * 1000)} a month`, lasts(x))}${part('safety', 'Safety margin', x.breakEven === null ? 'Each pair sells below its cost' : `Break-even is at sales of ${kr(Math.round(x.breakEven / 1000) * 1000)} a month`, pctf(x.safety))}</section>
    ${say(`The safety margin is how much sales can fall before you make a loss. ${s.history.length ? 'Costs and sales are from the last three months.' : 'Costs and sales are from your plan for January.'}`)}
    <h3>Return</h3><section class="pan list"><div class="row"><span class="t">Return on equity<small>Net profit on your own money${s.history.length && s.history.length < 12 ? ', counted up to a full year' : ', last 12 months'}</small></span><span class="a">${x.roe === null ? '\u2013' : pctf(x.roe)}</span></div></section>
    ${say('Loans can raise the return on equity, because you earn on other people\u2019s money, but they also raise the risk. High return with low risk is rare and hard to keep.')}
    <h3>What changes it</h3>${links(['loan', 'dividend', 'channels', 'workers', 'lines'])}`);
}
const linkRows = list => `<section class="pan list icons">${list.map(x => row(x)).join('')}</section>`;
const LINK = {
  price: () => ({ a: 'edit', id: 'price', icon: 'tag', t: 'Price', v: kr(s.plan.price) }), workers: () => ({ a: 'edit', id: 'workers', icon: 'people', t: 'Production staff', v: s.plan.workers }), lines: () => ({ a: 'edit', id: 'lines', icon: 'factory', t: 'Production lines', v: s.lines + s.plan.lines }),
  make: () => ({ a: 'edit', id: 'make', icon: 'box', t: 'Pairs to make', v: fmt(s.plan.make) }), buffer: () => ({ a: 'edit', id: 'buffer', icon: 'box', t: 'Safety stock', v: s.strategy.buffer + '%' }), reps: () => ({ a: 'edit', id: 'reps', icon: 'store', t: 'Sales team', v: s.plan.reps }),
  terms: () => ({ a: 'edit', id: 'terms', icon: 'clock', t: 'Payment terms for shops', v: S.choice(s, 'terms').short }), channels: () => ({ a: 'edit', id: 'channels', icon: 'horn', t: 'Marketing', v: s.plan.channels.length + (s.plan.channels.length === 1 ? ' channel' : ' channels') }), promo: () => ({ a: 'edit', id: 'promo', icon: 'percent', t: 'Promotion', v: ['None', '\u221210%', '\u221225%'][C.promos.findIndex(x => x.id === s.plan.promo)] }),
  service: () => ({ a: 'edit', id: 'service', icon: 'chat', t: 'Customer service', v: S.choice(s, 'service').short }), delivery: () => ({ a: 'edit', id: 'delivery', icon: 'truck', t: 'Delivery time', v: S.choice(s, 'delivery').short }), quality: () => ({ a: 'edit', id: 'quality', icon: 'layers', t: 'Material', v: E.quality(s).name }),
  loan: () => ({ a: 'edit', id: 'loan', icon: 'bank', t: 'Bank loan', v: kr(s.b.loan + s.plan.loan) }), dividend: () => ({ a: 'edit', id: 'dividend', icon: 'coins', t: 'Dividend to you', v: s.strategy.dividend ? s.strategy.dividend + '%' : 'None' }), budget: () => ({ a: 'gobudget', id: '', icon: 'target', t: 'Budget and margins', v: '' }),
};
const links = keys => linkRows(keys.map(k => LINK[k]()));
const outlook = () => { const f = E.forecast(s), parts = S.satisfactionParts(s, E.fairness(s), f.missed / Math.max(1, f.want)); return { parts, to: Math.max(0, Math.min(100, parts.reduce((a, x) => a + x[1], 0))) }; };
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
  const body = id === 'solidity' ? `<h3>What it means now</h3><section class="pan list">${line('Equity', kr(E.equity(s)))}${line('Total assets', kr(s.b.cash + s.b.receivables + s.b.inventory + s.b.equipment))}${line('Interest the bank asks for', pctf(E.loanRate(s.b) * 100))}</section>${say(solidityText())}<h3>What moves it</h3>${links(['loan', 'dividend', 'budget'])}`
    : id === 'satisfaction' ? `<h3>Where it is heading</h3><section class="pan list">${outlook().parts.filter(x => x[1]).map(x => line(x[0], signed(x[1]))).join('')}<div class="row sum"><span class="t">Heading for</span><span class="a">${outlook().to}</span></div></section><p class="mut sm" style="padding-inline:16px">It moves a quarter of the way each month.</p><h3>What moves it</h3>${links(['delivery', 'service', 'quality', 'price', 'buffer'])}`
      : `<h3>What moves it</h3>${links(['make', 'buffer', 'workers', 'lines'])}`;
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
const DEPTS = {
  management: { name: 'Management', icon: 'bank', people: () => C.overhead.people, cost: () => E.adminCost(s) + C.overhead.rent, does: 'Managing director and finance. They run the company from day to day, within the budget and targets you set.', aims: ['l3', 'solidity'], links: ['budget', 'loan'] },
  production: { name: 'Production', icon: 'factory', people: () => s.workers, next: () => s.plan.workers, cost: () => s.workers * C.worker.wage + s.lines * C.line.rent, does: 'Makes the shoes and keeps the stock.', aims: ['l2', 'delivered'], links: ['make', 'workers', 'lines', 'buffer'] },
  sales: { name: 'Sales', icon: 'store', people: () => s.reps, next: () => s.plan.reps, cost: () => s.reps * C.rep.wage, does: 'Looks after the shops that sell your shoes, and the prices.', aims: ['l1', 'growth'], links: ['reps', 'price', 'terms'] },
  marketing: { name: 'Marketing', icon: 'horn', people: () => 0, none: 'Agencies', cost: () => C.channels.filter(c => s.plan.channels.includes(c.id)).reduce((a, c) => a + c.cost, 0), does: 'Buys campaigns from agencies, so there is nobody on the payroll.', aims: [], links: ['channels', 'promo'] },
  service: { name: 'Customer service', icon: 'chat', people: () => S.choice(s, 'service').people, none: 'No staff yet', cost: () => S.choice(s, 'service').cost, does: 'Answers customers and follows up deliveries and returns.', aims: ['satisfaction'], links: ['service', 'delivery'] },
};
const head = d => { const n = d.people(), x = d.next?.(); return (n || !d.none ? people(n) : d.none) + (x !== undefined && x !== n ? `, ${x} next month` : ''); };
const node = (id, c = '') => { const d = DEPTS[id]; return `<button class="node ${c}" data-a="dept" data-id="${id}"><span class="tile">${ic(d.icon)}</span><b>${d.name}</b><small>${head(d)}</small><small>${d.cost() ? `${fmt(d.cost())} kr a month` : 'No cost'}</small></button>`; };
function orgView() {
  const all = Object.values(DEPTS), n = all.reduce((a, d) => a + d.people(), 0);
  return `<div class="org"><button class="node own" data-a="owner"><span class="tile">${ic('person')}</span><b>${esc(s.owner || 'You')}</b><small>Owner of ${esc(s.name)}</small></button>
    ${node('management', 'mid')}<div class="team">${['production', 'sales', 'marketing', 'service'].map(k => node(k)).join('')}</div></div>
    <p class="mut sm" style="text-align:center">${people(n)} on the payroll. ${kr(all.reduce((a, d) => a + d.cost(), 0))} a month in total.</p>`;
}
const respons = ids => { const rows = [...(B.standing(s)?.rows.filter(x => !(x.id in AIMS)) || []), ...aimsNow().filter(x => x.value !== null)].filter(x => ids.includes(x.id)); return rows.length ? `<h3>Responsible for</h3><section class="pan list">${rows.map(y => `<div class="row"><span class="t">${y.name}<small>Target ${showT(y, y.want)}</small></span>${chip(y)}<span class="a">${showT(y, y.value)}</span></div>`).join('')}</section>` : ''; };
function deptSheet(id) {
  const d = DEPTS[id];
  open(`${title(d.name)}<section class="pan list"><div class="row"><span class="t">Staff</span><span class="a">${head(d)}</span></div><div class="row"><span class="t">Cost a month</span><span class="a">${kr(d.cost())}</span></div><div class="row"><span class="t">Reports to</span><span class="a">${id === 'management' ? esc(s.owner || 'You') : 'Management'}</span></div></section>${say(d.does)}${respons(d.aims)}<h3>Decisions</h3>${links(d.links)}`);
}
function ownerSheet() {
  const v = HERO.value.now(), st = B.standing(s);
  open(`${title(esc(s.owner || 'You'))}<section class="pan list"><label class="row"><span>Your name</span><input type="text" id="owner" maxlength="28" value="${esc(s.owner)}" placeholder="Owner" autocomplete="off"></label><div class="row"><span class="t">Ownership</span><span class="a">100%</span></div><div class="row"><span class="t">Company value</span><span class="a">${kr(v)}</span></div><div class="row"><span class="t">Dividends received</span><span class="a">${kr(s.paidOut)}</span></div>${st ? `<div class="row"><span class="t">Targets met this year</span><span class="a">${st.met} of ${st.of}</span></div>` : ''}</section>
    ${say('As the owner you decide the targets, the required margins and how much profit to take out. Management runs the company within them.')}<h3>Decisions</h3>${links(['budget', 'dividend'])}`);
}

/* ---------- Forecast: the same model, played without chance ---------- */
const est = id => `<div class="est"><span>Expected sales</span><span>Profit</span><span>Cash at end</span><b id="${id}-s"></b><b id="${id}-p"></b><b id="${id}-c"></b><p class="mut sm" id="${id}-m"></p></div>`;
function paintEst() {
  if (!set.forecast) return;
  if (!$('v-s') && !$('d-s')) return;
  const f = E.forecast(s);
  const x = B.actual(f.pl), mg = B.margin(x.l3, x.sales);
  for (const id of ['v', 'd']) { slot(id + '-m', `Margin before tax <span id="${id}-mg"></span>, you require ${s.want.l3}%`); setNum($(id + '-mg'), 'est-m', mg, 'pct'); setNum($(id + '-s'), 'est-s', f.sold); setNum($(id + '-p'), 'est-p', f.pl.net); setNum($(id + '-c'), 'est-c', f.b.cash); $(id + '-p')?.classList.toggle('neg', f.pl.net < 0); $(id + '-c')?.classList.toggle('neg', f.b.cash < 0); }
}

/* ---------- Drawing ---------- */
function draw(enter) {
  const v = $('view');
  $('where').textContent = `${s.name} \u00b7 Year ${E.yearOf(s.month)}`;
  v.innerHTML = V[tab](); roll(v); v.classList.toggle('in', !!enter);
  $('tabs').querySelectorAll('button').forEach((b, i) => { const on = b.dataset.id === tab; if (on) { b.setAttribute('aria-current', 'page'); $('tabs').style.setProperty('--i', i); } else b.removeAttribute('aria-current'); });
  $('close').hidden = !(tab === 'home' || tab === 'plan');
  if (!busy) $('close').firstChild.textContent = s.over ? 'See how it ended' : `Close ${E.monthName(s.month)}`;
  if (tab === 'home') drawHero(); else if (tab === 'strategy') drawShare();
  paintEst();
}

/* ---------- Market and competitors ---------- */
const shareNow = () => { const m = last()?.market; return m?.all ? last().pl.revenue / m.all * 100 : 0; };
const nth = n => n + (['', 'st', 'nd', 'rd'][n] || 'th');
const rivalsOn = () => s.rivals.list.filter(v => !v.closed);
const effect = f => { const n = Math.round((f - 1) * 100); return n < 0 ? `About ${-n}% fewer orders than in a normal market` : n > 0 ? `About ${n}% more orders than in a normal market` : 'No effect on your orders right now'; };
const homeMarket = () => { const m = last()?.market; if (!m) return `${rivalsOn().length} companies sell to the same customers`; return `You are ${nth(m.rank)} of ${rivalsOn().length + 1} in sales`; };
const nearPrices = () => { const l = rivalsOn().filter(v => v.quality === s.plan.quality).map(v => `${M.about(v).name} asks ${kr(M.shelf(v))}`); return l.length ? ` For a similar shoe, ${l.join(' and ')}.` : ''; };
const RANK = { share: ['Share', x => x.share, 'pct'], price: ['Price', x => x.price, 'kr'], brand: ['Reputation', x => x.brand, 'n'], margin: ['Margin', x => x.margin, 'pct'] };
function marketView() {
  const played = !!last()?.market, k = played ? ui.rank : ['share', 'margin'].includes(ui.rank) ? 'price' : ui.rank, [, of, f] = RANK[k], h = M.shares(s), m = last()?.market;
  const list = M.table(s).sort((a, b) => a.closed - b.closed || (of(b) ?? -999) - (of(a) ?? -999)), top = Math.max(1, ...list.map(x => of(x) || 0)), before = h[Math.max(0, h.length - 4)], diff = h.length > 1 ? h[h.length - 1].y - before.y : 0;
  const moves = M.movesIn(s, s.month - 1), pr = M.pressure(s);
  return `${played ? `<section class="pan hero"><p class="mut sm">Your share of sales</p><p class="big" style="margin-top:2px">${num('m-share', shareNow(), 'pct')}</p>
      <p class="mut sm" id="ms-t">${nth(m.rank)} of ${rivalsOn().length + 1}${h.length > 1 ? `, ${Math.abs(diff) < 0.05 ? 'unchanged' : `${diff > 0 ? 'up' : 'down'} ${Math.abs(diff).toFixed(1)} points`} since ${E.monthName(before.m)}` : ''}</p><div class="chart" id="ms-c"></div></section>`
    : `<section class="pan"><h2>You are not alone</h2><p class="mut" style="margin-top:4px">These companies sell to the same customers. Your share of the market is shown here after ${E.monthName(s.month)}.</p></section>`}
    <section class="pan list icons">${row({ a: 'pressure', icon: 'gauge', t: 'Effect on your orders', sub: effect(pr.factor), v: `${pr.factor > 1.004 ? '+' : ''}${Math.round((pr.factor - 1) * 100)}%`.replace('-', '\u2212') })}</section>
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
  const p = M.pressure(s), max = Math.max(1, ...p.parts.map(x => Math.abs(x.effect)));
  open(`${title('Effect on your orders')}<section class="pan list comp">${p.parts.map(x => { const v = s.rivals.list.find(y => y.id === x.id), n = Math.round(x.effect * 10) / 10; return `<div class="row"><span class="t"><b>${M.about(x).name}</b>${v.closed ? '<small>Closed, so its customers buy elsewhere</small>' : `<small>${n < -0.4 ? 'Stronger than usual' : n > 0.4 ? 'Weaker than usual' : 'About as usual'}${v.sale ? ', has a sale' : ''}</small>`}</span><span class="a">${signed1(n)}</span></div>`; }).join('')}<div class="row sum"><span class="t">Together</span><span class="a">${signed1((p.factor - 1) * 100)}</span></div></section>
    ${say('Compared with a normal market. A competitor pulls more customers when its reputation, marketing or number of shops grows, when it cuts the price or when it has a new model. Those with the same kind of shoe as you matter most. It works both ways: when you do well, they sell less.')}`);
}
const signed1 = v => (v >= 0.05 ? '+' : '') + (Math.abs(v) < 0.05 ? '0.0%' : pctf(v));
function rivalSheet(id) {
  const v = s.rivals.list.find(x => x.id === id), x = M.about(v), h = v.hist[v.hist.length - 1], l = last(), T = M.table(s), them = T.find(y => y.id === id), me = T.find(y => y.you), e = M.pressure(s).parts.find(y => y.id === id).effect;
  const line = (t, a, b) => `<div class="row"><span class="t">${t}</span><span class="a">${a}</span><span class="bd">${b}</span></div>`;
  const live = h && l?.market && !v.closed;
  open(`${title(x.name)}<section class="pan"><p class="idea">${x.idea}</p><p class="mut" style="margin-top:4px">${x.plan}</p></section>
    ${v.closed ? '<section class="pan"><h2>Closed</h2><p class="mut" style="margin-top:4px">The money ran out. Someone may buy the name and start again.</p></section>' : `<div class="cols bcols"><span></span><span>Them</span><span>You</span></div><section class="pan list">
      ${line('Price online', kr(M.shelf(v)) , kr(E.shelfPrice(s)))}${line('Material', M.matter(v).name, E.quality(s).name)}${line('Reputation', Math.round(v.brand), Math.round(s.brand))}${line('Customer satisfaction', Math.round(v.sat), Math.round(s.sat))}${line('Shops', Math.round(v.shops), Math.round(s.retailers))}
      ${live ? `${line('Pairs sold', fmt(h.sold), fmt(l.sold))}${line('Sales', short(h.rev) + NB + 'kr', short(l.pl.revenue) + NB + 'kr')}${line('Margin, 12 months', pctf(them.margin), pctf(me.margin))}` : ''}${line('Solidity', pctf(M.solidity(v)), pctf(E.solidity(s.b)))}</section>
    <h3>Good to know</h3><section class="pan"><p>${x.habit}</p><p class="mut sm" style="margin-top:6px">${Math.abs(e) < 0.5 ? 'It has about its usual effect on your orders right now.' : e < 0 ? `It takes about ${Math.max(1, Math.round(-e))}% more of your orders than usual right now.` : `It is weaker than usual, which gives you about ${Math.max(1, Math.round(e))}% more orders.`}</p></section>`}
    ${v.moves.length ? `<h3>What they have done</h3><section class="pan list icons">${v.moves.slice(0, 6).map(y => row({ icon: y.icon, t: y.text, sub: `${E.monthName(y.m)}, year ${E.yearOf(y.m)}` })).join('')}</section>` : ''}
    ${v.closed ? '' : `<h3>Your answer</h3>${links(['price', 'quality', 'channels', 'delivery'])}`}`);
}

/* ---------- Sheet ---------- */
const dlg = $('sheet');
const title = (t, x = true) => `<div class="top"><h2 id="sheet-title" tabindex="-1">${t}</h2>${x ? `<button class="round" data-a="shut" aria-label="Close">${ic('x')}</button>` : ''}</div>`;
function open(html, after) { sheet = { after }; dlg.style.setProperty('--dy', '0px'); $('sheet-body').innerHTML = html; roll($('sheet-body')); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; $('sheet-title')?.focus({ preventScroll: true }); paintEst(); }
const shut = () => dlg.open && dlg.close();
dlg.addEventListener('close', () => { const f = sheet?.after; sheet = null; w = null; dlg.classList.remove('wiz'); draw(); if (!$('welcome').hidden) welcome(); f?.(); });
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
  make: () => ['Pairs to make', `<section class="pan"><p class="val" id="val"></p>${range('make', 0, E.capacity(s), 10, s.plan.make, '0', fmt(E.capacity(s)) + ' at most')}<div class="two"><button class="sec" data-a="makefor">Match demand</button><button class="sec" data-a="makemax">Full capacity</button></div></section>${say('')}`],
  quality: () => ['Material', E.locked(s) ? heldCard(E.quality(s).name) + say('The price and the material belong together, so they are changed at the same time.') : picks('quality', C.qualities, x => x.id === s.plan.quality, x => fmt(x.material * s.materials.factor) + ' kr') + say('Better material raises your reputation over time and lets you charge more, but fewer people shop at the higher price. A new material or price holds for six months. Changing affects the pairs you make from now on.')],
  model: () => ['New model', `<section class="pan list" style="--in:54px"><button class="row" role="checkbox" aria-checked="${s.plan.model || !!s.model}" data-a="model" ${s.model ? 'disabled' : ''}>${ck()}<span class="t">${s.model ? 'Work is under way' : 'Design a new model'}<small>${C.model.months} months, ${kr(C.model.cost / C.model.months)} a month</small></span></button></section>${say('Every model loses a little of its appeal each month. When a new one is ready, demand goes back up.')}`],
  workers: () => ['Production staff', stepper('workers', s.plan.workers) + say('')],
  lines: () => ['Production lines', stepper('lines', s.lines + s.plan.lines) + say('')],
  reps: () => ['Sales team', stepper('reps', s.plan.reps) + say('')],
  channels: () => ['Marketing', picks('channels', C.channels, x => s.plan.channels.includes(x.id), x => kr(x.cost), true) + say('') ],
  promo: () => ['Promotion', picks('promo', C.promos, x => x.id === s.plan.promo, x => x.cut ? fmt(s.plan.price * (1 - x.cut)) + ' kr' : kr(s.plan.price)) + say('Applies to online sales. Shops keep paying their usual price.')],
  loan: () => ['Bank loan', `<section class="pan"><p class="val" id="val"></p>${range('loan', 0, Math.max(s.b.loan, E.loanLimit(s)), 10000, s.b.loan + s.plan.loan, '0', fmt(Math.max(s.b.loan, E.loanLimit(s))) + ' kr')}</section>${say('')}`],
};
const stRange = (k, max, step) => `<section class="pan"><p class="val" id="val"></p><input type="range" id="r-${k}" data-st="${k}" aria-label="${k}" min="0" max="${max}" step="${step}" value="${s.strategy[k]}"><div class="ends"><span>None</span><span>${max}%</span></div></section>${say('')}`;
Object.assign(EDIT, {
  delivery: () => ['Delivery time', picks('delivery', C.delivery, x => x.id === s.strategy.delivery, x => x.cost + ' kr') + say('')],
  service: () => ['Customer service', picks('service', C.service, x => x.id === s.strategy.service, x => x.cost ? kr(x.cost) : 'Free') + say('')],
  terms: () => ['Payment terms for shops', picks('terms', C.terms, x => x.id === s.strategy.terms, x => x.lift === 1 ? '' : `${x.lift > 1 ? '+' : '\u2212'}${Math.round(Math.abs(x.lift - 1) * 100)}%`) + say('')],
  buffer: () => ['Safety stock', stRange('buffer', 100, 5)],
  dividend: () => ['Dividend to you', stRange('dividend', 100, 5)],
});
const heading = () => `Customer satisfaction is ${Math.round(s.sat)} now and heading for ${outlook().to}. Your target is ${s.want.satisfaction}.`;
const facts = {
  delivery: () => [0, `The cost is for each pair sold online. ${heading()}`],
  service: () => [0, `The cost is for each month. ${heading()}`],
  terms: () => [0, `The figure is how much more or less shops order. Shops owe you ${kr(s.b.receivables)} right now. Longer terms tie up more cash in unpaid invoices.`],
  buffer: () => { const d = E.demand(s), n = Math.round((d.online + d.wholesale) * s.strategy.buffer / 100); return [s.strategy.buffer ? `${s.strategy.buffer}<small>%</small>` : 'None', `About ${fmt(n)} extra pairs at today\u2019s demand, worth ${kr(n * E.unitCost(s))}. It is used when you tap Match demand in Pairs to make, and in the budget. More stock means fewer lost orders but less cash.`]; },
  dividend: () => { const y = E.yearOf(s.month), first = s.month % 12 === 0 && s.month > 0, base = first ? s.lastYear : s.history.slice(s.month - s.month % 12).reduce((a, h) => a + h.pl.net, 0), x = S.dividend(s, base); return [s.strategy.dividend ? `${s.strategy.dividend}<small>%</small>` : 'None', `${first ? `Paid when you close January, from the profit in year ${y - 1}` : `Paid next January. With the profit so far in year ${y}`}: ${kr(x)}. It is held back if cash is short or if solidity would fall below your target of ${s.want.solidity}%. A dividend is not a cost, but it lowers cash and equity.`]; },
  price: () => { const d = E.demand(s), q = E.quality(s); return [`${fmt(s.plan.price)}<small>kr</small>`, `Customers think about ${kr(Math.round(d.worth / 10) * 10)} is fair for this shoe. Shops pay ${fmt(s.plan.price * C.wholesaleShare)} kr, and a pair costs ${fmt(E.unitCost(s))} kr to make.${nearPrices()} ${E.locked(s) ? 'Shops order from your price list, so it stays the same for the season.' : `Shops order from your price list, so a new price or material holds for ${C.price.months} months.`}`]; },
  make: () => { const d = E.demand(s); return [`${fmt(s.plan.make)}<small>pairs</small>`, `You have ${fmt(s.units)} pairs in stock and can expect demand of about ${fmt(d.online + d.wholesale)}. ${s.strategy.buffer ? `Match demand adds your safety stock of ${s.strategy.buffer}%. ` : ''}Material for this month costs ${kr(s.plan.make * E.materialCost(s))}, ${s.materials.prepay ? 'paid now' : 'paid next month'}.`]; },
  workers: () => [s.plan.workers, `Each costs ${kr(C.worker.wage)} a month and makes up to ${C.worker.output} pairs. It takes ${Math.ceil(s.lines * C.line.capacity / C.worker.output)} to use your lines fully. Changes start next month, and letting someone go costs one month\u2019s wage.`],
  lines: () => [s.lines + s.plan.lines, `A line costs ${kr(C.line.cost)}, paid now, plus ${kr(C.line.rent)} rent a month. It is ready next month and needs staff to run. ${s.plan.lines ? `You are buying ${s.plan.lines}.` : ''}`],
  reps: () => [s.plan.reps, `Each costs ${kr(C.rep.wage)} a month. ${s.plan.reps ? `A team of ${s.plan.reps} can look after about ${E.retailerRoom(s.plan.reps)} retailers.` : 'Without a team the retailers leave.'} You have ${Math.round(s.retailers)} now. Shops sell volume, but at a lower margin and with payment ${['on delivery', 'after 30 days', 'after 60 days'][S.choice(s, 'terms').months]}.`],
  channels: () => { const d = E.demand(s); return [0, `About ${Math.round(d.aware)} of 100 people in your market will know the brand this month. It fades when you stop.`]; },
  loan: () => { const v = s.b.loan + s.plan.loan; return [`${fmt(v)}<small>kr</small>`, `${s.plan.loan > 0 ? `You borrow ${kr(s.plan.loan)} more. ` : s.plan.loan < 0 ? `You pay back ${kr(-s.plan.loan)}. ` : ''}${loanEffect(v)}Interest is ${(E.loanRate(s.b) * 100).toFixed(1)}% a year, about ${kr(v * E.loanRate(s.b) / 12)} a month, and falls when solidity rises. ${limitText()} An overdraft costs ${E.OVERDRAFT_RATE * 100}%.`]; },
};
function edit(key) { const [t, body] = EDIT[key](); open(`${title(t)}${body}${set.forecast ? `<section class="pan">${est('d')}</section>` : ''}<button class="pri" data-a="shut">Done</button>`); sheet.key = key; paintEdit(); }
function paintEdit() {
  const f = facts[sheet?.key]; if (f) { const [v, t] = f(); slot('val', v); slot('say', t); }
  const r = dlg.querySelector('input[type=range]'); if (r) { r.style.setProperty('--p', (r.value - r.min) / Math.max(1, r.max - r.min) * 100 + '%'); r.setAttribute('aria-valuetext', $('val').textContent); }
  paintEst();
}
const changed = () => { E.cleanPlan(s); save(); paintEdit(); };

const trend = (name, of, note, type = 'bar') => {
  const h = s.history.slice(-12);
  open(`${title(name)}${h.length ? `<section class="pan"><p class="val" id="tr-n" style="text-align:left"></p><p class="mut sm" id="tr-t"></p><div class="chart" id="tr-c"></div></section>` : ''}${note ? say(note) : ''}`);
  const at = i => { const x = h[i ?? h.length - 1]; slot('tr-n', fmt(of(x))); slot('tr-t', `${E.monthName(x.m)}, year ${E.yearOf(x.m)}`); };
  if (h.length > 1) chart($('tr-c'), { type, data: h.map(x => ({ x: mlabel(x.m), y: of(x) })), label: name, onPick: at }); else if (h.length) at();
};
const DETAIL = {
  sold: () => trend('Pairs sold', h => h.sold, 'Online customers are served first, then shops. If stock runs out, sales are lost.'),
  units: () => trend('Pairs in stock', h => h.units, 'Stock ties up cash, but empty shelves lose sales and reputation.'),
  use: () => trend('Pairs made', h => h.made, `You can make ${fmt(E.capacity(s))} pairs a month, set by whichever is lower: ${s.lines} ${s.lines > 1 ? 'lines' : 'line'} (${fmt(s.lines * C.line.capacity)}) or ${s.workers} staff (${fmt(s.workers * C.worker.output)}).`),
  brand: () => trend('Reputation', h => h.brand, 'Rises with good material, fair prices and community events. Falls with sales and missed deliveries. It lets you charge more.', 'line'),
};

/* ---------- Closing the month ---------- */
async function closeMonth() {
  if (busy) return; if (s.over) return ending();
  busy = true; const b = $('close'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const before = s;
  s = E.step(s); save(); ui.at = null;
  b.firstChild.innerHTML = `<span style="display:flex;gap:8px;align-items:center">${ck()}<span>${E.monthName(before.month)} closed</span></span>`;
  requestAnimationFrame(() => requestAnimationFrame(() => b.querySelector('.ck')?.classList.add('on')));
  await new Promise(r => setTimeout(r, calm ? 100 : 720));
  busy = false; result();
}
function result() {
  const h = last(), dc = h.b.cash - h.open.cash;
  const why = R.bridge(h).slice(1).filter(x => Math.sign(x[1]) === Math.sign(dc - h.pl.net)).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
  const line = (t, v, sub) => `<div class="row"><span class="t">${t}${sub ? `<small>${sub}</small>` : ''}</span><span class="a">${v}</span></div>`;
  open(`${title(E.monthName(h.m) + ' result', false)}
   <section class="pan"><p class="mut sm">Net profit</p><p class="val ${h.pl.net < 0 ? 'neg' : ''}" style="text-align:left" id="count"></p></section>
   <section class="pan list">${line('Pairs sold', fmt(h.sold), h.missed > 0 ? `${fmt(h.missed)} more were wanted` : 'Everyone got their shoes')}${line('Revenue', kr(h.pl.revenue))}${line('Change in cash', signed(dc) + NB + 'kr', why && Math.abs(dc - h.pl.net) > 5000 ? R.because(why) : '')}${line('Cash now', kr(h.b.cash))}</section>
   ${verdict(h)}
   ${h.notes.length ? say(h.notes.join('. ') + '.') : ''}
   <button class="pri" data-a="next">${s.over ? 'Continue' : 'Start ' + E.monthName(s.month)}</button>`, () => { scrollTo(0, 0); if (s.over) ending(); else if (s.month % 12 === 0) yearReview(); });
  setNum($('count'), 'result', h.pl.net, 'bigSigned', { from: 0 });
}
const verdict = h => { const x = B.standing(s, h.m); return x ? `<section class="pan list" style="--in:54px"><div class="row">${ck(x.met === x.of ? 'on draw' : '')}<span class="t">Your targets<small>${x.met} of ${x.of} met so far this year</small></span></div></section>` : ''; };
function yearReview() {
  const x = s.reviews[s.reviews.length - 1]; if (!x) return;
  const final = s.month === E.RUN_MONTHS;
  open(`${title(`Year ${x.year} review`, false)}
   <section class="pan"><p class="mut sm">Net profit for the year</p><p class="val ${x.net < 0 ? 'neg' : ''}" style="text-align:left" id="count"></p></section>
   <section class="pan list" style="--in:54px">${x.rows.map(y => `<div class="row">${ck(y.state === 'met' ? 'on draw' : '')}<span class="t">${y.name}<small>Target ${showT(y, y.want)}</small></span><span class="a">${chip(y)} ${showT(y, y.value)}</span></div>`).join('')}</section>
   ${say(`${x.met === x.of ? 'You met every target you set as owner.' : `${x.met} of ${x.of} targets were met.`} The budget for year ${x.year + 1} is filled in from your current plan. Look it over before you close January.`)}
   <button class="pri" data-a="shut">${final ? 'Continue' : `Go to the year ${x.year + 1} budget`}</button>`, () => { if (final) ending(); else { ui.budget = 'set'; tab = 'budget'; draw(true); scrollTo(0, 0); } });
  setNum($('count'), 'review', x.net, 'bigSigned', { from: 0 });
}
function ending() {
  const v = last().value, start = s.history[0].open.capital;
  open(`${title(s.over ? 'The bank has said stop' : 'Three years done')}
   <section class="pan"><p class="mut sm">${s.over ? 'Cash when it ended' : 'Company value'}</p><p class="val ${s.over ? 'neg' : ''}" style="text-align:left">${fmt(s.over ? s.b.cash : v)}<small>kr</small></p></section>
   ${say(s.over ? `The overdraft limit was ${kr(E.LEVELS[s.level].overdraft)}. ${last().pl.net > 0 ? 'The last month was profitable. The company ran out of cash, not of profit.' : 'Look at the cash flow report to see where the money went.'}` : `You put in ${kr(start)}${s.paidOut ? ' ' : '. '}${s.paidOut ? `and took ${kr(s.paidOut)} in dividends. ` : ''}In year 3 you met ${s.reviews[s.reviews.length - 1].met} of ${s.reviews[s.reviews.length - 1].of} targets. ${last().market ? `Your share of the market is ${pctf(shareNow())}, ${nth(last().market.rank)} in sales. ` : ''}You can carry on with the same company or start a new one.`)}
   ${s.vision && !s.over ? `<h3>${Setup.progress(s).every(a => a.met) ? 'You reached your vision' : 'Your vision'}: ${Setup.vision(s).name.toLowerCase()}</h3><section class="pan list" style="--in:54px">${aimRows().replaceAll('class="ck on"', 'class="ck on draw"')}</section>` : ''}
   ${s.over ? '' : '<button class="pri" data-a="shut">Carry on</button>'}<button class="${s.over ? 'pri' : 'sec'}" data-a="again">Restart this company</button><button class="sec" data-a="restart">Start a new company</button>${s.over ? '<button class="sec" data-a="shut">Look at the reports</button>' : ''}`);
}

/* ---------- Settings and start ---------- */
function settings() {
  open(`${title('Settings')}
   <section class="pan list"><label class="row"><span>Company name</span><input type="text" id="name" maxlength="28" value="${esc(s.name)}" autocomplete="off"></label><label class="row"><span>Your name</span><input type="text" id="owner" maxlength="28" value="${esc(s.owner)}" placeholder="Owner" autocomplete="off"></label></section>
   <h3>Appearance</h3>${seg('theme', [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']], set.theme, 'Appearance')}
   <h3>Help</h3><section class="pan list"><button class="row" role="switch" aria-checked="${set.forecast}" data-a="toggle" data-id="forecast"><span class="t">Show forecasts<small>Expected sales, profit and cash while you plan</small></span><span class="sw"></span></button></section>
   <h3>Game</h3><section class="pan list"><div class="row"><span class="t">Difficulty</span><span class="v">${E.LEVELS[s.level].name}</span></div><div class="row"><span class="t">Three-year run</span><span class="v">${s.month < E.RUN_MONTHS ? `Month ${s.month + 1} of ${E.RUN_MONTHS}` : 'Done'}</span></div></section>
   <section class="pan list icons">${s.history.length ? row({ a: 'again', icon: 'again', t: 'Restart this company', sub: 'Same choices, from January in year 1' }) : ''}${row({ a: 'restart', icon: 'plus', t: 'Start a new company', sub: 'Go through the setup again' })}${row({ a: 'hello', icon: 'home', t: 'Welcome screen' })}</section>
   <p class="mut sm" style="text-align:center">Manager ${VERSION}. Saved on this device.</p>`);
}
/* ---------- Welcome and restart ---------- */
const NEWS = [['doc', 'Three linked reports', 'Every choice shows up in the income statement, balance sheet and cash flow.'], ['target', 'Your own targets', 'Choose a vision, set a budget and decide what margins you require.'], ['store', 'Four competitors', 'They have their own strategies, and their own mistakes.']];
function welcome(show) {
  const e = $('welcome'), on = s.begun, m = last()?.market;
  e.innerHTML = `<div class="wl"><div class="brand"><span class="mark">${ic('bars')}</span><h1 id="wl-t" tabindex="-1">${on ? 'Welcome back' : 'Manager'}</h1><p class="mut">${on ? esc(s.owner ? `Good to see you, ${s.owner}.` : 'Your company is where you left it.') : 'Run your own company, one month at a time.'}</p></div>
    ${on ? `<section class="pan"><h2>${esc(s.name)}</h2><p class="mut sm" style="margin:2px 0 14px">${s.over ? 'Ended in' : ''} ${E.monthName(s.over ? s.month - 1 : s.month)}, year ${E.yearOf(s.over ? s.month - 1 : s.month)}${Setup.vision(s) ? ` \u00b7 ${Setup.vision(s).name}` : ''}</p>${strip([['Cash', num('wl-cash', s.b.cash, 'short')], ['Company value', num('wl-val', last()?.value ?? E.valuation(s), 'short')], m ? ['Market share', num('wl-share', shareNow(), 'pct')] : ['Solidity', num('wl-sol', E.solidity(s.b), 'pct')]])}</section>`
    : `<div class="feat">${NEWS.map(x => `<div><span class="tile">${ic(x[0])}</span><p><b>${x[1]}</b><span class="mut">${x[2]}</span></p></div>`).join('')}</div>`}
    <div class="go">${on ? `<button class="pri" data-a="enter">${s.over ? 'See how it ended' : 'Continue'}</button>${s.history.length ? '<button class="sec" data-a="again">Restart this company</button>' : ''}<button class="sec" data-a="restart">Start a new company</button>` : '<button class="pri" data-a="restart">Create your company</button>'}<p class="mut sm">Saved on this device</p></div></div>`;
  if (show) { e.hidden = false; e.classList.remove('out'); e.scrollTop = 0; for (const x of document.querySelectorAll('header,main,#dock')) x.inert = true; $('wl-t').focus({ preventScroll: true }); }
}
function enter() {
  const e = $('welcome'); if (e.hidden) return; for (const x of document.querySelectorAll('header,main,#dock')) x.inert = false;
  e.classList.add('out'); setTimeout(() => { if (e.classList.contains('out')) { e.hidden = true; e.innerHTML = ''; } }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 420);
}
function launch(game) { s = game; s.begun = true; Object.assign(ui, { at: null, undo: null, budget: 'follow', page: 'aims', rank: 'share', seen: {} }); tab = 'home'; save(); enter(); shut(); draw(true); scrollTo(0, 0); }
function againSheet() {
  const n = s.history.length, k = s.setup, name = x => Setup.pickOf(k, x).name;
  open(`${title('Restart this company?')}<section class="pan"><p>${esc(s.name)} goes back to January, year 1. The ${n > 1 ? `${n} months` : 'month'} you have played, your budget and your targets are replaced and can\u2019t be brought back.</p></section>
    <h3>You start with the same choices</h3><section class="pan list">${[...(Setup.vision(s) ? [['Vision', Setup.vision(s).name]] : []), ...(k ? [['Strategy', name('position')], ['Sales', name('sales')], ['Financing', name('money')]] : []), ['Difficulty', E.LEVELS[s.level].name]].map(x => `<div class="row"><span class="t">${x[0]}</span><span class="v">${x[1]}</span></div>`).join('')}</section>
    ${say('Offers, news and what the competitors do will be different this time.')}
    <button class="pri" data-a="doagain">Restart</button><button class="sec" data-a="shut">Cancel</button>`);
}
/* Setting up a company, one question at a time. w holds the answers until the company is created. */
let w = null;
const STEPS = [
  { t: 'Your company', sub: () => s.history.length ? `A new company replaces ${esc(s.name)} and its ${s.history.length} ${s.history.length > 1 ? 'months' : 'month'}.` : 'You run a sneaker company one month at a time. First, a few choices that shape how it starts.' },
  { k: 'vision', t: 'What is your vision?', sub: () => 'This is what you want the company to be after three years. It sets your first targets.', list: () => Setup.VISIONS },
  { k: 'position', t: 'How will you compete?', sub: () => 'Your strategy decides the first material and price.', list: () => C.setup.position },
  { k: 'sales', t: 'Where will you sell?', sub: () => 'You can add or leave shops later.', list: () => C.setup.sales },
  { k: 'money', t: 'How do you pay for it?', sub: () => 'Borrowed money gives you more to work with, and more to lose.', list: () => C.setup.money },
  { t: 'Ready to start', sub: () => 'Tap a choice to change it.' },
];
const setupOf = () => ({ vision: w.vision, position: w.position, sales: w.sales, money: w.money });
const draft = () => E.newGame({ seed: 1, level: w.level, name: w.name || C.defaultName, owner: w.owner, setup: setupOf() });
function start() { w = { i: 0, name: s.history.length ? '' : s.name, owner: s.owner || '', level: s.history.length ? s.level : 'normal', vision: null, ...Setup.DEFAULT, own: {} }; wizard(); }
const option = (st, x) => { const tip = st.k !== 'vision' && Setup.VISIONS.find(v => v.id === w.vision)?.suits[st.k] === x.id; return `<button class="opt" role="radio" aria-checked="${w[st.k] === x.id}" data-a="wpick" data-id="${st.k}" data-v="${x.id}"><span class="tile">${ic(x.icon)}</span><span class="t"><b>${x.name}</b><small>${x.note}</small>${x.risk ? `<em class="rk">${x.risk} risk</em>` : ''}${tip ? '<em>Suits your vision</em>' : ''}</span>${ck()}</button>`; };
const strip = list => `<div class="est">${list.map(x => `<span>${x[0]}</span>`).join('')}${list.map(x => `<b>${x[1]}</b>`).join('')}</div>`;
// What the choice on this step leads to
function wizFacts() {
  const k = STEPS[w.i].k; if (!k) return '';
  if (k === 'vision') { const v = Setup.VISIONS.find(x => x.id === w.vision); return v ? `<div class="terms">${[['Risk', v.risk], ['Return', v.gain], ['Cash flow', v.cash]].map(x => `<span>${x[0]}</span><b>${x[1]}</b>`).join('')}</div><p class="mut sm" style="margin-top:14px">In three years</p>${v.aims.map(a => `<p class="aim">${ic('flag')}${a.name}</p>`).join('')}` : '<p class="mut sm">Pick one to see what it means in three years.</p>'; }
  const d = draft(), price = d.plan.price, cost = E.unitCost(d);
  if (k === 'position') return strip([['Price', num('w-price', price, 'kr')], ['Cost to make', num('w-cost', cost, 'kr')], ['Orders a month', num('w-dem', demandOf(d))]]);
  if (k === 'sales') { const e = E.demand(d); return strip([['Shops', num('w-shops', d.retailers)], ['Sales team', num('w-team', d.reps * C.rep.wage, 'kr')], ['Online share', num('w-on', e.online * E.shelfPrice(d) / Math.max(1, e.online * E.shelfPrice(d) + e.wholesale * price * C.wholesaleShare) * 100, 'pct')]]); }
  return strip([['Cash', num('w-cash', d.b.cash, 'kr')], ['Loan', num('w-loan', d.b.loan, 'kr')], ['Solidity', num('w-sol', E.solidity(d.b), 'pct')]]) + riskLine(d);
}
const riskLine = d => { const x = S.risk(d); return `<div class="terms" style="margin-top:12px"><span>Financial risk</span><b>${x.level}</b><span>Cash without sales</span><b>${lasts(x)}</b></div>`; };
const demandOf = d => { const e = E.demand(d); return e.online + e.wholesale; };
function wizSummary() {
  const d = draft(), v = Setup.vision(d), y = Setup.firstYear(d), p = k => Setup.pickOf(setupOf(), k);
  const r = (i, icon, t, val) => `<button class="row" data-a="wgo" data-id="${i}"><span class="tile">${ic(icon)}</span><span class="t">${val}<small>${t}</small></span>${ic('go', 'go')}</button>`;
  return `<section class="pan"><p class="idea">${esc(d.name)} makes ${p('position').idea} sneakers, sold ${p('sales').idea}, started with ${p('money').idea}.</p></section>
    <section class="pan list icons">${r(1, v.icon, 'Vision', v.name)}${r(2, p('position').icon, 'Strategy', p('position').name)}${r(3, p('sales').icon, 'Sales', p('sales').name)}${r(4, p('money').icon, 'Financing', p('money').name)}</section>
    <h3>Difficulty</h3>${seg('level', Object.entries(E.LEVELS).map(([k, L]) => [k, L.name]), w.level, 'Difficulty')}
    <section class="pan" id="w-sum">${wizNumbers(d, y)}</section>`;
}
const wizNumbers = (d, y) => `${strip([['Cash', num('w-cash', d.b.cash, 'kr')], ['Sales, year 1', num('w-sales', Math.round(y.sales / 10000) * 10000)], ['Margin', num('w-mg', y.margin, 'pct')]])}
  ${riskLine(d)}<p class="mut sm" style="margin-top:10px">${y.short !== null ? `If you change nothing, the cash runs out in ${E.monthName(y.short)}. This start needs quick decisions. ` : y.margin < 0 ? 'The starting plan runs at a loss, so you will need to change something during the year. ' : ''}You require a ${d.want.l3}% margin before tax, solidity of ${d.want.solidity}% and customer satisfaction of ${d.want.satisfaction}. The bank stops at an overdraft of ${kr(E.LEVELS[w.level].overdraft)}.</p>`;
function wizard(dir = 0) {
  const st = STEPS[w.i], end = w.i === STEPS.length - 1, need = st.k === 'vision' && !w.vision;
  const body = w.i === 0 ? `<label class="fld"><span>Company name</span><input type="text" id="newname" maxlength="28" value="${esc(w.name)}" placeholder="${C.defaultName}" autocomplete="off"></label>
      <label class="fld"><span>Your name</span><input type="text" id="newowner" maxlength="28" value="${esc(w.owner)}" placeholder="Shown at the top of the organisation" autocomplete="off"></label>`
    : end ? wizSummary() : `<div class="opts" role="radiogroup" aria-label="${st.t}">${st.list().map(x => option(st, x)).join('')}</div><section class="pan" id="w-facts" aria-live="polite">${wizFacts()}</section>`;
  const html = `<div class="wbar" role="img" aria-label="Step ${w.i + 1} of ${STEPS.length}">${STEPS.map((_, i) => `<i class="${i <= w.i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="wstep ${dir > 0 ? 'fwd' : dir < 0 ? 'bwd' : ''}"><div class="top"><h2 id="sheet-title" tabindex="-1">${st.t}</h2><button class="round" data-a="shut" aria-label="Cancel">${ic('x')}</button></div><p class="mut">${st.sub()}</p>${body}</div>
    <div class="wfoot">${w.i ? `<button class="round" data-a="wgo" data-id="${w.i - 1}" aria-label="Back">${ic('back')}</button>` : ''}<button class="pri" id="w-next" data-a="${end ? 'begin' : 'wgo'}" data-id="${w.i + 1}" ${need ? 'disabled' : ''}>${end ? 'Start in January' : 'Next'}</button></div>`;
  const old = dlg.querySelectorAll('.wbar .on').length;
  open(html); sheet.wiz = true; dlg.classList.add('wiz');
  if (dir) { const b = dlg.querySelectorAll('.wbar i')[Math.max(old, w.i + 1) - 1]; if (dir > 0 && b) b.classList.add('new'); }
}
function theme() { const d = document.documentElement; if (set.theme === 'auto') d.removeAttribute('data-theme'); else d.dataset.theme = set.theme; }

/* ---------- Actions: one listener, one table ---------- */
const A = {
  tab: (id) => { if (busy) return; const same = tab === id; tab = id; draw(!same); scrollTo({ top: 0, behavior: same ? 'smooth' : 'auto' }); },
  settings, edit, restart: () => start(), shut, next: shut, close: closeMonth,
  detail: id => DETAIL[id](),
  why: () => open(`${title('Why cash and profit differ')}${bridgeList(last())}${say(`${E.monthName(last().m)}, year ${E.yearOf(last().m)}. Profit counts sales and costs when they happen. Cash moves when they are paid.`)}`),
  line: k => { const txt = R.textOf(k); if (!s.history.length) return open(`${title(R.nameOf(k))}${say(txt)}`); trend(R.nameOf(k), h => R.valueOf(h, k), txt, ui.report === 'bs' || k === 'open' || k === 'close' ? 'line' : 'bar'); },
  at: d => { ui.at = Math.max(0, Math.min(s.history.length - 1, (ui.at ?? s.history.length - 1) + +d)); draw(); },
  target: id => targetSheet(id), dept: id => deptSheet(id), owner: () => ownerSheet(),
  gobudget: () => { ui.budget = 'set'; tab = 'budget'; draw(true); shut(); scrollTo(0, 0); },
  want: k => budgetEdit(k, true), line2: k => budgetEdit(k), level: id => levelSheet(id),
  refill: () => { const y = E.yearOf(s.month); ui.undo = structuredClone(s.budgets[y]); B.newBudget(s); save(); draw(); },
  undo: () => { s.budgets[ui.undo.year] = ui.undo; ui.undo = null; save(); draw(); },
  offer: (_, __, el) => { s.accepted = !s.accepted; el.setAttribute('aria-checked', s.accepted); save(); },
  seg: (id, v, el) => {
    const g = el.parentNode, b = [...g.children]; g.style.setProperty('--i', b.indexOf(el)); b.forEach(x => x.setAttribute('aria-pressed', x === el));
    if (id === 'theme') { set.theme = v; store.set('manager-settings', set); theme(); } else if (id === 'level') { w.level = v; const d = draft(); slot('w-sum', wizNumbers(d, Setup.firstYear(d))); roll($('w-sum')); }
    else if (id === 'hero') { ui.hero = v; if (s.history.length > 1) drawHero(); else heroText(); }
    else { ui[{ mode: 'budget', org: 'page' }[id] || id] = v; setTimeout(() => draw(), 240); }
  },
  pick: (key, v, el) => {
    if (key in s.strategy) { s.strategy[key] = v; [...el.parentNode.children].forEach(x => x.setAttribute('aria-checked', x === el)); return changed(); }
    if (key === 'channels') { const c = s.plan.channels; s.plan.channels = c.includes(v) ? c.filter(x => x !== v) : [...c, v]; el.setAttribute('aria-checked', s.plan.channels.includes(v)); }
    else { s.plan[key] = v; [...el.parentNode.children].forEach(x => x.setAttribute('aria-checked', x === el)); }
    changed();
  },
  model: (_, __, el) => { s.plan.model = !s.plan.model; el.setAttribute('aria-checked', s.plan.model); changed(); },
  nudge: (key, v) => { s.plan[key] += +v; changed(); },
  makefor: () => { const d = E.demand(s); s.plan.make = Math.max(0, Math.ceil(((d.online + d.wholesale) * (1 + s.strategy.buffer / 100) - s.units) / 10) * 10); changed(); $('r-make').value = s.plan.make; paintEdit(); },
  makemax: () => { s.plan.make = E.capacity(s); changed(); $('r-make').value = s.plan.make; paintEdit(); },
  toggle: (id, _, el) => { set[id] = !set[id]; el.setAttribute('aria-checked', set[id]); store.set('manager-settings', set); },
  wgo: i => { const d = +i - w.i; w.i = +i; wizard(d); },
  wpick: (k, v, el) => {
    w[k] = v; w.own[k] = true; [...el.parentNode.children].forEach(x => x.setAttribute('aria-checked', x === el));
    // The vision suggests the other choices until you have made them yourself
    if (k === 'vision') { const f = Setup.VISIONS.find(x => x.id === v).suits; for (const q in f) if (!w.own[q]) w[q] = f[q]; $('w-next').disabled = false; }
    slot('w-facts', wizFacts()); roll($('w-facts'));
  },
  setvision: (_, v, el) => { s.vision = v; save(); [...el.parentNode.children].forEach(x => x.setAttribute('aria-checked', x === el)); slot('v-aims', aimRows()); },
  myvision: () => visionSheet(), rival: id => rivalSheet(id), risk: () => riskSheet(), position: () => positionSheet(), pressure: () => pressureSheet(),
  gomarket: () => { ui.page = 'market'; tab = 'strategy'; draw(true); scrollTo(0, 0); },
  again: () => againSheet(), hello: () => { shut(); welcome(true); }, enter: () => { enter(); if (s.over) ending(); },
  doagain: () => launch(E.newGame({ name: s.name, owner: s.owner, level: s.level, setup: { vision: s.vision, ...s.setup } })),
  begin: () => launch(E.newGame({ name: w.name.trim() || C.defaultName, owner: w.owner.trim(), level: w.level, setup: setupOf() })),
};
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (el && !el.disabled) A[el.dataset.a]?.(el.dataset.id, el.dataset.v, el); });
document.addEventListener('input', e => {
  const k = e.target.dataset.k;
  if (k) { const v = +e.target.value; s.plan[k] = k === 'loan' ? v - s.b.loan : v; changed(); }
  const st = e.target.dataset.st, tg = e.target.dataset.tg;
  if (st) { s.strategy[st] = +e.target.value; changed(); }
  if (tg) { s.want[tg] = +e.target.value; save(); paintTarget(); }
  if (e.target.id === 'owner') { s.owner = e.target.value.trim(); save(); }
  const b = e.target.dataset.b;
  if (b) { if (sheet.want) s.want[b] = +e.target.value; else { const g = budgetNow(); g.plan[b] = +e.target.value; g.auto = false; } ui.undo = null; save(); paintBudget(); }
  if (w && e.target.id === 'newname') w.name = e.target.value;
  if (w && e.target.id === 'newowner') w.owner = e.target.value;
  if (e.target.id === 'name') { s.name = e.target.value.trim() || C.defaultName; save(); }
});
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; if (!dlg.open) draw(); } });

/* ---------- Boot ---------- */
function boot(kept) {
  s = E.upgrade(kept?.s || store.get('manager-game')) || E.newGame(); if (kept?.tab) tab = kept.tab;
  $('gear').innerHTML = ic('gear');
  $('tabs').innerHTML = TABS.map(t => `<button data-a="tab" data-id="${t[0]}">${ic(t[2])}${t[1]}</button>`).join('');
  theme(); draw(true); if (!kept || kept.hi || !s.begun) welcome(true); if (kept?.w) { w = kept.w; wizard(); }
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ s, tab, w, hi: !$('welcome').hidden }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);

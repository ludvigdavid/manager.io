import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import { esc, ic, ck, seg, chart, short, num, roll, setNum, formats } from './parts.js';
import * as R from './reports.js';

export const VERSION = '0.2.0';
const $ = id => document.getElementById(id), fmt = E.fmt, NB = '\u00a0';
const kr = n => fmt(n) + NB + 'kr', signed = n => (n > 0 ? '+' : '') + fmt(n);

const unit = f => v => `${f(v)}<small>kr</small>`;
formats({ n: fmt, kr, signed, pct: v => v.toFixed(1).replace('-', '\u2212') + '%', short: v => short(v) + ' kr', big: unit(fmt), bigSigned: unit(v => signed(Math.round(v))) });
const share = (a, b) => (b ? a / b * 100 : 0);

// Saved on this device. Everything still works if storage is blocked.
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };
const set = { theme: 'auto', forecast: true, ...store.get('manager-settings') };
let s, tab = 'home', busy = false, sheet = null;
const ui = { hero: 'cash', report: 'pl', span: 'month', at: null };
const save = () => store.set('manager-game', s);

const last = () => s.history[s.history.length - 1];
const mlabel = m => E.monthName(m).slice(0, 3);
const slot = (id, html) => { const e = $(id); if (e) e.innerHTML = html; };

/* ---------- Views ---------- */
const TABS = [['home', 'Home', 'home'], ['plan', 'Plan', 'plan'], ['money', 'Finances', 'doc'], ['goals', 'Goals', 'flag']];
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
  if (l.pl.net > 0 && l.b.cash < l.open.cash) { const b = R.bridge(l).slice(1).filter(x => x[1] < 0).sort((a, c) => a[1] - c[1])[0]; if (b) out.push(['Profit up, cash down', `${R.because(b)}: ${kr(Math.abs(b[1]))}.`, 'bridge']); }
  if (l.missed > 25) out.push([`${fmt(l.missed)} pairs could not be delivered`, 'Demand was higher than your stock. That also costs some reputation.', 'make']);
  if (want > E.capacity(s) + s.units) out.push(['Demand is above what you can make', s.workers * C.worker.output < s.lines * C.line.capacity ? 'More production staff would help.' : 'Another production line would help.', s.workers * C.worker.output < s.lines * C.line.capacity ? 'workers' : 'lines']);
  if (s.units > want * 1.6 && s.units > 200) out.push(['A lot of stock', `${fmt(s.units)} pairs, or about ${(s.units / Math.max(1, want)).toFixed(1)} months of sales.`, 'make']);
  if (s.fresh < 0.86 && !s.model) out.push(['The model is getting old', 'Demand fades a little every month. A new model brings it back.', 'model']);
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
    ${insights().length ? `<h3>Worth knowing</h3><section class="pan list">${insights().map(x => row({ t: x[0], sub: x[1], a: x[2] === 'plan' ? 'tab' : x[2] === 'bridge' ? 'why' : 'edit', id: x[2] })).join('')}</section>` : ''}`;
  },
  plan() {
    const p = s.plan, q = E.quality(s), ch = C.channels.filter(c => p.channels.includes(c.id));
    const nxt = (a, b, w) => a === b ? fmt(a) : `${a} \u2192 ${b}`;
    const g = (h, rows) => `<h3>${h}</h3><section class="pan list icons">${rows.map(x => row({ a: 'edit', ...x })).join('')}</section>`;
    return `<h1>Plan</h1><section class="pan" ${set.forecast ? '' : 'hidden'}>${est('v')}</section>
    ${g('Product', [
      { id: 'price', icon: 'tag', t: 'Price', sub: `Shops pay ${fmt(p.price * C.wholesaleShare)} kr`, v: num('p-price', p.price, 'kr') },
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
    const h = report(), n = s.history.length, at = ui.at ?? n - 1, year = ui.span === 'year';
    const nav = `<div class="head"><h1>Finances</h1></div>${seg('report', [['pl', 'Income'], ['bs', 'Balance'], ['cf', 'Cash flow']], ui.report, 'Report')}
      <section class="pan" style="padding:6px"><div class="top"><button class="round" data-a="at" data-id="-1" aria-label="Previous month" ${at ? '' : 'disabled'}>${ic('back')}</button>
      <div style="text-align:center"><b>${ui.report === 'bs' ? 'End of ' : year ? 'January to ' : ''}${E.monthName(h.m)}</b><p class="mut sm">Year ${E.yearOf(h.m)}</p></div>
      <button class="round" data-a="at" data-id="1" aria-label="Next month" ${at < n - 1 ? '' : 'disabled'}>${ic('go')}</button></div></section>
      ${ui.report === 'bs' ? '' : seg('span', [['month', 'Month'], ['year', 'Year to date']], ui.span, 'Period')}`;
    if (ui.report === 'pl') return `${nav}<div class="cols"><span></span><span>kr</span><span>%</span></div>${sheetRows(R.PLRows, h, true)}`;
    if (ui.report === 'bs') return `${nav}${sheetRows(R.balanceRows(), h)}<div class="row" style="justify-content:center;min-height:0">${ck('on')}<span class="mut sm">Assets equal debts and equity</span></div>`;
    return `${nav}${sheetRows(R.cashRows(h), h)}<h3>From profit to cash</h3>${bridgeList(h)}`;
  },
  goals() {
    const done = Object.keys(s.goals).length;
    return `<h1>Goals</h1><section class="pan"><div class="top"><span><b>${s.month < E.RUN_MONTHS ? `Month ${s.month + 1} of ${E.RUN_MONTHS}` : 'Three years done'}</b><p class="mut sm">${s.month < E.RUN_MONTHS ? 'After three years the company is valued. You can carry on after that.' : 'You can keep running the company for as long as you like.'}</p></span></div><div class="meter"><i style="width:${Math.min(100, s.month / E.RUN_MONTHS * 100)}%"></i></div></section>
    <h3>${done} of ${E.GOALS.length} reached</h3><section class="pan list" style="--in:54px">${E.GOALS.map(g => { const on = s.goals[g.id], part = Math.max(0, Math.min(1, g.part(s) || 0)); return `<div class="row">${ck(on ? (on === s.month && !ui.seen?.[g.id] ? 'on draw' : 'on') : '')}<span class="t">${g.name}<small>${on ? `Reached in ${E.monthName(on - 1)}, year ${E.yearOf(on - 1)}` : g.note}</small>${on ? '' : `<span class="meter" style="display:block"><i style="width:${part * 100}%"></i></span>`}</span></div>`; }).join('')}</section>`;
  },
};
function report() { const at = ui.at ?? s.history.length - 1, h = s.history[at]; return ui.span === 'year' && ui.report !== 'bs' ? E.sum(s.history.slice(at - h.m % 12, at + 1)) : h; }
const openingReport = () => ({ b: s.b, pl: {}, cf: {}, open: s.b });
const sheetRows = (groups, h, ofRev) => groups.map(g => { const rows = g.filter(k => R.PLSums.has(k) || k === 'open' || k === 'cash' || R.valueOf(h, k)); return rows.length ? `<section class="pan list">${rows.map(k => { const v = R.valueOf(h, k); return `<button class="row ${R.PLSums.has(k) ? 'sum' : ''}" data-a="line" data-id="${k}"><span class="t">${R.nameOf(k)}</span><span class="a ${v < 0 && R.PLSums.has(k) ? 'neg' : ''}">${num('r-' + k, v)}</span>${ofRev ? `<span class="pc">${num('pc-' + k, share(v, h.pl.revenue), 'pct')}</span>` : ''}</button>`; }).join('')}</section>` : ''; }).join('');
const bridgeList = h => `<section class="pan list">${R.bridge(h).filter((x, i) => !i || x[1]).map(x => `<div class="row"><span class="t">${x[0]}</span><span class="a">${num('b-' + x[0], x[1], 'signed')}</span></div>`).join('')}<div class="row sum"><span class="t">Change in cash</span><span class="a">${num('b-sum', h.b.cash - h.open.cash, 'signed')}</span></div></section>`;

/* ---------- Forecast: the same model, played without chance ---------- */
const est = id => `<div class="est"><span>Expected sales</span><span>Profit</span><span>Cash at end</span><b id="${id}-s"></b><b id="${id}-p"></b><b id="${id}-c"></b></div>`;
function paintEst() {
  if (!set.forecast) return;
  if (!$('v-s') && !$('d-s')) return;
  const f = E.forecast(s);
  for (const id of ['v', 'd']) { setNum($(id + '-s'), 'est-s', f.sold); setNum($(id + '-p'), 'est-p', f.pl.net); setNum($(id + '-c'), 'est-c', f.b.cash); $(id + '-p')?.classList.toggle('neg', f.pl.net < 0); $(id + '-c')?.classList.toggle('neg', f.b.cash < 0); }
}

/* ---------- Drawing ---------- */
function draw(enter) {
  const v = $('view');
  $('where').textContent = `${s.name} \u00b7 Year ${E.yearOf(s.month)}`;
  v.innerHTML = V[tab](); roll(v); v.classList.toggle('in', !!enter);
  $('tabs').querySelectorAll('button').forEach((b, i) => { const on = b.dataset.id === tab; if (on) { b.setAttribute('aria-current', 'page'); $('tabs').style.setProperty('--i', i); } else b.removeAttribute('aria-current'); });
  $('close').hidden = !(tab === 'home' || tab === 'plan');
  if (!busy) $('close').firstChild.textContent = s.over ? 'See how it ended' : `Close ${E.monthName(s.month)}`;
  if (tab === 'home') drawHero();
  if (tab === 'goals') ui.seen = { ...ui.seen, ...s.goals };
  paintEst();
}

/* ---------- Sheet ---------- */
const dlg = $('sheet');
const title = (t, x = true) => `<div class="top"><h2 id="sheet-title" tabindex="-1">${t}</h2>${x ? `<button class="round" data-a="shut" aria-label="Close">${ic('x')}</button>` : ''}</div>`;
function open(html, after) { sheet = { after }; dlg.style.setProperty('--dy', '0px'); $('sheet-body').innerHTML = html; roll($('sheet-body')); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; $('sheet-title')?.focus({ preventScroll: true }); paintEst(); }
const shut = () => dlg.open && dlg.close();
dlg.addEventListener('close', () => { const f = sheet?.after; sheet = null; draw(); f?.(); });
dlg.addEventListener('click', e => { if (e.target === dlg) shut(); });
{ let y0 = null; const g = $('grab');
  g.onpointerdown = e => { y0 = e.clientY; g.setPointerCapture(e.pointerId); dlg.classList.add('drag'); };
  g.onpointermove = e => { if (y0 !== null) dlg.style.setProperty('--dy', Math.max(0, e.clientY - y0) + 'px'); };
  g.onpointerup = g.onpointercancel = e => { if (y0 === null) return; const d = e.clientY - y0; y0 = null; dlg.classList.remove('drag'); if (d > 90) shut(); else dlg.style.setProperty('--dy', '0px'); }; }

const range = (key, min, max, step, val, a, b) => `<div><input type="range" id="r-${key}" data-k="${key}" aria-label="${key}" min="${min}" max="${max}" step="${step}" value="${val}"><div class="ends"><span>${a}</span><span>${b}</span></div></div>`;
const stepper = (key, val, name) => `<section class="pan step"><button class="round" data-a="nudge" data-id="${key}" data-v="-1" aria-label="Fewer">${ic('minus')}</button><p class="val" id="val" aria-live="polite">${val}</p><button class="round" data-a="nudge" data-id="${key}" data-v="1" aria-label="More">${ic('plus')}</button></section>`;
const picks = (key, list, on, right, multi) => `<section class="pan list" style="--in:54px" role="${multi ? 'group' : 'radiogroup'}">${list.map(x => `<button class="row" role="${multi ? 'checkbox' : 'radio'}" aria-checked="${on(x)}" data-a="pick" data-id="${key}" data-v="${x.id}">${ck()}<span class="t">${x.name}<small>${x.note}</small></span><span class="v">${right(x)}</span></button>`).join('')}</section>`;
const say = t => `<p class="mut sm" style="padding-inline:16px" id="say">${t}</p>`;
const EDIT = {
  price: () => [ 'Price', `<section class="pan"><p class="val" id="val"></p>${range('price', C.price.min, C.price.max, C.price.step, s.plan.price, C.price.min + ' kr', fmt(C.price.max) + ' kr')}</section>${say('')}`],
  make: () => ['Pairs to make', `<section class="pan"><p class="val" id="val"></p>${range('make', 0, E.capacity(s), 10, s.plan.make, '0', fmt(E.capacity(s)) + ' at most')}<div class="two"><button class="sec" data-a="makefor">Match demand</button><button class="sec" data-a="makemax">Full capacity</button></div></section>${say('')}`],
  quality: () => ['Material', picks('quality', C.qualities, x => x.id === s.plan.quality, x => fmt(x.material * s.materials.factor) + ' kr') + say('Better material raises your reputation over time and lets you charge more, but fewer people shop at the higher price. Changing affects the pairs you make from now on.')],
  model: () => ['New model', `<section class="pan list" style="--in:54px"><button class="row" role="checkbox" aria-checked="${s.plan.model || !!s.model}" data-a="model" ${s.model ? 'disabled' : ''}>${ck()}<span class="t">${s.model ? 'Work is under way' : 'Design a new model'}<small>${C.model.months} months, ${kr(C.model.cost / C.model.months)} a month</small></span></button></section>${say('Every model loses a little of its appeal each month. When a new one is ready, demand goes back up.')}`],
  workers: () => ['Production staff', stepper('workers', s.plan.workers) + say('')],
  lines: () => ['Production lines', stepper('lines', s.lines + s.plan.lines) + say('')],
  reps: () => ['Sales team', stepper('reps', s.plan.reps) + say('')],
  channels: () => ['Marketing', picks('channels', C.channels, x => s.plan.channels.includes(x.id), x => kr(x.cost), true) + say('') ],
  promo: () => ['Promotion', picks('promo', C.promos, x => x.id === s.plan.promo, x => x.cut ? fmt(s.plan.price * (1 - x.cut)) + ' kr' : kr(s.plan.price)) + say('Applies to online sales. Shops keep paying their usual price.')],
  loan: () => ['Bank loan', `<section class="pan"><p class="val" id="val"></p>${range('loan', 0, Math.max(s.b.loan, E.loanLimit(s)), 10000, s.b.loan + s.plan.loan, '0', fmt(Math.max(s.b.loan, E.loanLimit(s))) + ' kr')}</section>${say('')}`],
};
const facts = {
  price: () => { const d = E.demand(s), q = E.quality(s); return [`${fmt(s.plan.price)}<small>kr</small>`, `Customers think about ${kr(Math.round(d.worth / 10) * 10)} is fair for this shoe. Shops pay ${fmt(s.plan.price * C.wholesaleShare)} kr, and a pair costs ${fmt(E.unitCost(s))} kr to make.`]; },
  make: () => { const d = E.demand(s); return [`${fmt(s.plan.make)}<small>pairs</small>`, `You have ${fmt(s.units)} pairs in stock and can expect demand of about ${fmt(d.online + d.wholesale)}. Material for this month costs ${kr(s.plan.make * E.materialCost(s))}, ${s.materials.prepay ? 'paid now' : 'paid next month'}.`]; },
  workers: () => [s.plan.workers, `Each costs ${kr(C.worker.wage)} a month and makes up to ${C.worker.output} pairs. It takes ${Math.ceil(s.lines * C.line.capacity / C.worker.output)} to use your lines fully. Changes start next month, and letting someone go costs one month\u2019s wage.`],
  lines: () => [s.lines + s.plan.lines, `A line costs ${kr(C.line.cost)}, paid now, plus ${kr(C.line.rent)} rent a month. It is ready next month and needs staff to run. ${s.plan.lines ? `You are buying ${s.plan.lines}.` : ''}`],
  reps: () => [s.plan.reps, `Each costs ${kr(C.rep.wage)} a month. ${s.plan.reps ? `A team of ${s.plan.reps} can look after about ${E.retailerRoom(s.plan.reps)} retailers.` : 'Without a team the retailers leave.'} You have ${Math.round(s.retailers)} now. Shops sell volume, but at a lower margin and with payment a month later.`],
  channels: () => { const d = E.demand(s); return [0, `About ${Math.round(d.aware)} of 100 people in your market will know the brand this month. It fades when you stop.`]; },
  loan: () => { const v = s.b.loan + s.plan.loan; return [`${fmt(v)}<small>kr</small>`, `${s.plan.loan > 0 ? `You borrow ${kr(s.plan.loan)} more. ` : s.plan.loan < 0 ? `You pay back ${kr(-s.plan.loan)}. ` : ''}Interest is ${(E.LOAN_RATE * 100).toFixed(1)}% a year, about ${kr(v * E.LOAN_RATE / 12)} a month. The limit follows your equity and profits. An overdraft costs ${E.OVERDRAFT_RATE * 100}%.`]; },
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
  const before = s, had = { ...s.goals };
  s = E.step(s); save(); ui.at = null;
  b.firstChild.innerHTML = `<span style="display:flex;gap:8px;align-items:center">${ck()}<span>${E.monthName(before.month)} closed</span></span>`;
  requestAnimationFrame(() => requestAnimationFrame(() => b.querySelector('.ck')?.classList.add('on')));
  await new Promise(r => setTimeout(r, calm ? 100 : 720));
  busy = false; result(had);
}
function result(had) {
  const h = last(), dc = h.b.cash - h.open.cash, fresh = E.GOALS.filter(g => s.goals[g.id] && !had[g.id]);
  const why = R.bridge(h).slice(1).filter(x => Math.sign(x[1]) === Math.sign(dc - h.pl.net)).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
  const line = (t, v, sub) => `<div class="row"><span class="t">${t}${sub ? `<small>${sub}</small>` : ''}</span><span class="a">${v}</span></div>`;
  open(`${title(E.monthName(h.m) + ' result', false)}
   <section class="pan"><p class="mut sm">Net profit</p><p class="val ${h.pl.net < 0 ? 'neg' : ''}" style="text-align:left" id="count"></p></section>
   <section class="pan list">${line('Pairs sold', fmt(h.sold), h.missed > 0 ? `${fmt(h.missed)} more were wanted` : 'Everyone got their shoes')}${line('Revenue', kr(h.pl.revenue))}${line('Change in cash', signed(dc) + NB + 'kr', why && Math.abs(dc - h.pl.net) > 5000 ? R.because(why) : '')}${line('Cash now', kr(h.b.cash))}</section>
   ${h.notes.length ? say(h.notes.join('. ') + '.') : ''}
   ${fresh.length ? `<section class="pan list" style="--in:54px">${fresh.map(g => `<div class="row">${ck('on draw')}<span class="t"><b>${g.name}</b><small>Goal reached</small></span></div>`).join('')}</section>` : ''}
   <button class="pri" data-a="next">${s.over ? 'Continue' : 'Start ' + E.monthName(s.month)}</button>`, () => { scrollTo(0, 0); if (s.over || (s.finished && s.month === E.RUN_MONTHS)) ending(); });
  setNum($('count'), 'result', h.pl.net, 'bigSigned', { from: 0 });
}
function ending() {
  const v = last().value, start = s.history[0].open.capital;
  open(`${title(s.over ? 'The bank has said stop' : 'Three years done')}
   <section class="pan"><p class="mut sm">${s.over ? 'Cash when it ended' : 'Company value'}</p><p class="val ${s.over ? 'neg' : ''}" style="text-align:left">${fmt(s.over ? s.b.cash : v)}<small>kr</small></p></section>
   ${say(s.over ? `The overdraft limit was ${kr(E.LEVELS[s.level].overdraft)}. ${last().pl.net > 0 ? 'The last month was profitable. The company ran out of cash, not of profit.' : 'Look at the cash flow report to see where the money went.'}` : `The owners put in ${kr(start)}. You reached ${Object.keys(s.goals).length} of ${E.GOALS.length} goals. You can carry on with the same company or start a new one.`)}
   ${s.over ? '' : '<button class="pri" data-a="shut">Carry on</button>'}<button class="${s.over ? 'pri' : 'sec'}" data-a="restart">Start a new company</button>${s.over ? '<button class="sec" data-a="shut">Look at the reports</button>' : ''}`);
}

/* ---------- Settings and start ---------- */
function settings() {
  open(`${title('Settings')}
   <section class="pan list"><label class="row"><span>Company name</span><input type="text" id="name" maxlength="28" value="${esc(s.name)}" autocomplete="off"></label></section>
   <h3>Appearance</h3>${seg('theme', [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']], set.theme, 'Appearance')}
   <h3>Help</h3><section class="pan list"><button class="row" role="switch" aria-checked="${set.forecast}" data-a="toggle" data-id="forecast"><span class="t">Show forecasts<small>Expected sales, profit and cash while you plan</small></span><span class="sw"></span></button></section>
   <h3>Game</h3><section class="pan list"><div class="row"><span class="t">Difficulty</span><span class="v">${E.LEVELS[s.level].name}</span></div>${row({ a: 'restart', t: 'Start a new company', sub: 'Replaces the one you have now' })}</section>
   <p class="mut sm" style="text-align:center">Manager ${VERSION}. Saved on this device.</p>`);
}
let level = 'normal';
function start() {
  const some = s.history.length > 0;
  open(`${title(some ? 'New company' : 'Run a sneaker company')}
   ${say(some ? `This replaces ${esc(s.name)} and its ${s.history.length} ${s.history.length > 1 ? 'months' : 'month'}.` : 'Each month you set price, production, staff and marketing, then close the month and see the result. Watch the cash: a company can be profitable and still run out of money.')}
   <input type="text" id="newname" aria-label="Company name" maxlength="28" value="${some ? '' : C.defaultName}" placeholder="Company name" autocomplete="off">
   ${seg('level', Object.entries(E.LEVELS).map(([k, v]) => [k, v.name]), level, 'Difficulty')}
   <p class="mut sm" style="padding-inline:16px" id="lvl"></p>
   <button class="pri" data-a="begin">Start in January</button>${some ? '<button class="sec" data-a="shut">Cancel</button>' : ''}`);
  paintLevel();
}
const paintLevel = () => { const L = E.LEVELS[level]; slot('lvl', `You start with ${kr(L.cash)} in cash and an overdraft limit of ${kr(L.overdraft)}.`); };
function theme() { const d = document.documentElement; if (set.theme === 'auto') d.removeAttribute('data-theme'); else d.dataset.theme = set.theme; }

/* ---------- Actions: one listener, one table ---------- */
const A = {
  tab: (id) => { if (busy) return; const same = tab === id; tab = id; draw(!same); scrollTo({ top: 0, behavior: same ? 'smooth' : 'auto' }); },
  settings, edit, restart: () => start(), shut, next: shut, close: closeMonth,
  detail: id => DETAIL[id](),
  why: () => open(`${title('Why cash and profit differ')}${bridgeList(last())}${say(`${E.monthName(last().m)}, year ${E.yearOf(last().m)}. Profit counts sales and costs when they happen. Cash moves when they are paid.`)}`),
  line: k => { const txt = R.textOf(k); if (!s.history.length) return open(`${title(R.nameOf(k))}${say(txt)}`); trend(R.nameOf(k), h => R.valueOf(h, k), txt, ui.report === 'bs' || k === 'open' || k === 'close' ? 'line' : 'bar'); },
  at: d => { ui.at = Math.max(0, Math.min(s.history.length - 1, (ui.at ?? s.history.length - 1) + +d)); draw(); },
  offer: (_, __, el) => { s.accepted = !s.accepted; el.setAttribute('aria-checked', s.accepted); save(); },
  seg: (id, v, el) => {
    const g = el.parentNode, b = [...g.children]; g.style.setProperty('--i', b.indexOf(el)); b.forEach(x => x.setAttribute('aria-pressed', x === el));
    if (id === 'theme') { set.theme = v; store.set('manager-settings', set); theme(); } else if (id === 'level') { level = v; paintLevel(); }
    else if (id === 'hero') { ui.hero = v; if (s.history.length > 1) drawHero(); else heroText(); }
    else { ui[id] = v; setTimeout(() => draw(), 240); }
  },
  pick: (key, v, el) => {
    if (key === 'channels') { const c = s.plan.channels; s.plan.channels = c.includes(v) ? c.filter(x => x !== v) : [...c, v]; el.setAttribute('aria-checked', s.plan.channels.includes(v)); }
    else { s.plan[key] = v; [...el.parentNode.children].forEach(x => x.setAttribute('aria-checked', x === el)); }
    changed();
  },
  model: (_, __, el) => { s.plan.model = !s.plan.model; el.setAttribute('aria-checked', s.plan.model); changed(); },
  nudge: (key, v) => { s.plan[key] += +v; changed(); },
  makefor: () => { const d = E.demand(s); s.plan.make = Math.max(0, Math.ceil((d.online + d.wholesale - s.units) / 10) * 10); changed(); $('r-make').value = s.plan.make; paintEdit(); },
  makemax: () => { s.plan.make = E.capacity(s); changed(); $('r-make').value = s.plan.make; paintEdit(); },
  toggle: (id, _, el) => { set[id] = !set[id]; el.setAttribute('aria-checked', set[id]); store.set('manager-settings', set); },
  begin: () => { s = E.newGame({ name: $('newname').value.trim() || C.defaultName, level }); s.begun = true; ui.at = null; ui.seen = {}; tab = 'home'; save(); shut(); scrollTo(0, 0); },
};
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (el && !el.disabled) A[el.dataset.a]?.(el.dataset.id, el.dataset.v, el); });
document.addEventListener('input', e => {
  const k = e.target.dataset.k;
  if (k) { const v = +e.target.value; s.plan[k] = k === 'loan' ? v - s.b.loan : v; changed(); }
  if (e.target.id === 'name') { s.name = e.target.value.trim() || C.defaultName; save(); }
});
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; if (!dlg.open) draw(); } });

/* ---------- Boot ---------- */
function boot(kept) {
  const old = kept?.s || store.get('manager-game');
  s = old?.v === E.SAVE_VERSION ? old : E.newGame(); if (kept?.tab) tab = kept.tab;
  $('gear').innerHTML = ic('gear');
  $('tabs').innerHTML = TABS.map(t => `<button data-a="tab" data-id="${t[0]}">${ic(t[2])}${t[1]}</button>`).join('');
  theme(); draw(true); if (!s.begun) start();
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ s, tab }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);

// Small building blocks shared by the views.
export const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const I = {
  home: '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>',
  plan: '<path d="M4 7h9m5 0h2M4 17h2m5 0h9"/><circle cx="15.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>',
  archive: '<rect x="3.500" y="4.500" width="17" height="4.500" rx="1.500"/><path d="M5 9v8.500a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4.500 7.500 7.500 5.500 7.500-5.500"/>',
  doc: '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>',
  flag: '<circle cx="12" cy="12" r="8.5"/><path d="m8.3 12.3 2.6 2.6 4.9-5.3"/>',
  globe: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.600 2.400 3.700 5.300 3.700 8.500S14.600 18.100 12 20.500C9.400 18.100 8.300 15.200 8.300 12S9.400 5.900 12 3.500z"/>',
  gear: '<path d="M12 2.8l1.3.1.6 2.4 1.7.7 2.1-1.3 1.8 1.8-1.3 2.1.7 1.7 2.4.6v2.4l-2.4.6-.7 1.7 1.3 2.1-1.8 1.8-2.1-1.3-1.7.7-.6 2.4h-2.6l-.6-2.4-1.7-.7-2.1 1.3-1.8-1.8 1.3-2.1-.7-1.7-2.4-.6v-2.4l2.4-.6.7-1.7-1.3-2.1 1.8-1.8 2.1 1.3 1.7-.7.6-2.4z"/><circle cx="12" cy="12.1" r="3"/>',
  tag: '<path d="M4 5.5V11l8.6 8.6a1.5 1.5 0 0 0 2.1 0l4.9-4.9a1.5 1.5 0 0 0 0-2.1L11 4H5.500A1.500 1.500 0 0 0 4 5.500z"/><circle cx="8.300" cy="8.300" r="1"/>',
  layers: '<path d="m12 4 8.500 4.500L12 13 3.500 8.500zM3.500 12.500 12 17l8.500-4.500M3.500 16.300 12 20.800l8.500-4.500"/>',
  pen: '<path d="m4 20 1-4.500L16 4.500a1.800 1.800 0 0 1 2.500 0l1 1a1.800 1.800 0 0 1 0 2.500L8.500 19zM14 6.500 17.500 10"/>',
  factory: '<path d="M3.500 20V9.500l5.500 3.500V9.500l5.500 3.500V4.500h5V20zM8 16.500h0M12 16.500h0M16 16.500h0"/>',
  people: '<circle cx="9" cy="8.500" r="3.200"/><path d="M3.500 19c.3-3.200 2.500-5 5.500-5s5.200 1.800 5.500 5M15.500 5.700a3 3 0 0 1 0 5.600M17 14.300c2 .5 3.300 2.100 3.500 4.700"/>',
  box: '<path d="M4 7.500 12 3.500l8 4v9l-8 4-8-4zM4 7.500l8 4 8-4M12 11.500v9"/>',
  horn: '<path d="M4 10v4h3l9 4.500v-13L7 10zM19 9.500c1 1.500 1 3.500 0 5M8 14.500l1.500 5"/>',
  percent: '<path d="M18 6 6 18"/><circle cx="7.500" cy="7.500" r="2.500"/><circle cx="16.500" cy="16.500" r="2.500"/>',
  store: '<path d="M4.500 10.500V20h15v-9.500M3.500 8 5.500 4h13l2 4c0 1.500-1.200 2.500-2.800 2.500S14.900 9.500 14.900 8c0 1.500-1.300 2.500-2.900 2.500S9.100 9.500 9.100 8c0 1.500-1.200 2.500-2.800 2.500S3.500 9.500 3.500 8zM10 20v-5h4v5"/>',
  bank: '<path d="M4 9.500 12 4l8 5.500zM6 10v7M10 10v7M14 10v7M18 10v7M4 20h16"/>',
  copy: '<path d="M8.500 8.500h11v11h-11zM15.500 8.500v-4h-11v11h4"/>',
  star: '<path d="m12 4 2.400 5 5.500.700-4 3.800 1 5.500-4.900-2.700L7.100 19l1-5.500-4-3.800 5.500-.700z"/>',
  bag: '<path d="M5.500 8h13l1 12h-15zM9 10.500V7a3 3 0 0 1 6 0v3.500"/>',
  info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11.200v5M12 7.800v.01"/>',
  gauge: '<path d="M4.500 17.500a8.500 8.500 0 1 1 15 0M12 14l3.500-4.500"/><circle cx="12" cy="14.500" r="1.200"/>',
  target: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.300"/><path d="M12 12h0"/>',
  truck: '<path d="M3 6.500h11v10H3zM14 10h3.500L21 13.500v3h-7"/><circle cx="7" cy="17.500" r="1.800"/><circle cx="17" cy="17.500" r="1.800"/>',
  chat: '<path d="M4 5.500h16v11h-9L7 20v-3.500H4zM8 9.500h8M8 12.500h5"/>',
  shield: '<path d="M12 3.500 19 6v5.500c0 4.500-3 7.300-7 9-4-1.700-7-4.500-7-9V6zM9 12l2.200 2.200 4-4.400"/>',
  clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  coins: '<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.700 3.100 3 7 3s7-1.300 7-3V7M5 12v5c0 1.700 3.100 3 7 3s7-1.300 7-3v-5"/>',
  person: '<circle cx="12" cy="8" r="3.700"/><path d="M4.800 20c.500-3.900 3.300-6 7.200-6s6.700 2.100 7.200 6"/>',
  bars: '<path d="M6 19v-5M12 19V9.500M18 19V5"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  again: '<path d="M5 5v5h5M5.500 10a7.500 7.500 0 1 1-1 4"/>',
  go: '<path d="m9 5 7 7-7 7"/>', back: '<path d="m15 5-7 7 7 7"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
};
export const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
export const ck = (c = '') => `<svg class="ck ${c}" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="11.500"/><path d="m7.800 13.400 3.600 3.600 7-7.600"/></svg>`;
export const short = n => { const a = Math.abs(n), m = n < 0 ? '\u2212' : ''; return m + (a >= 9.95e8 ? (a / 1e9).toFixed(a >= 1e10 ? 0 : 1).replace(/\.0$/, '') + 'B' : a >= 1e6 ? (a / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M' : a >= 1000 ? Math.round(a / 1000) + 'k' : Math.round(a)); };
export const seg = (id, opts, now, label) => `<div class="seg" role="group" aria-label="${label}" style="--n:${opts.length};--i:${Math.max(0, opts.findIndex(o => o[0] === now))}">${opts.map(o => `<button data-a="seg" data-id="${id}" data-v="${o[0]}" aria-pressed="${o[0] === now}">${o[1]}</button>`).join('')}</div>`;

/** Draws one series into el. Bars for amounts per month, a line for levels. onPick gets an index, or null when the finger leaves. */
/** Cost curves over volume, with today's point on the first one. list: [{ name, of, c, dash }]. Reads out the volume under the finger. */
export function curves(el, { list, from, to, at, top, label, onPick, right = 46, unit }) {
  const W = el.clientWidth || 320, H = 190, base = H - 22, n = 48, xs = [...Array(n + 1)].map((_, i) => from + (to - from) * i / n);
  const x = q => 4 + (q - from) / (to - from) * (W - right - 8), y = v => 8 + (1 - Math.min(v, top) / top) * (base - 8);
  const ends = list.map((l, i) => ({ i, y: y(l.of(to)) + 4 })).sort((a, b) => a.y - b.y); ends.forEach((e, i) => { if (i && e.y < ends[i - 1].y + 15) e.y = ends[i - 1].y + 15; });
  for (let i = ends.length - 1, most = base; i >= 0; i--, most -= 15) ends[i].y = Math.min(ends[i].y, most);
  const path = l => { let on = false; return xs.map(q => { const v = l.of(q); if (v > top) { on = false; return ''; } const p = `${on ? 'L' : 'M'}${x(q).toFixed(1)} ${y(v).toFixed(1)}`; on = true; return p; }).join(''); };
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}"><path d="M0 ${base}H${W - right}" stroke="var(--line)"/>${list.map(l => `<path d="${path(l)}" fill="none" stroke="var(--${l.c})" stroke-width="${l.dash ? 1.5 : 2.5}" ${l.dash ? 'stroke-dasharray="5 5"' : ''} stroke-linecap="round" stroke-linejoin="round"/>`).join('')}${ends.map(e => `<text x="${W - right + 6}" y="${e.y}">${list[e.i].name}</text>`).join('')}<path class="cross" stroke="var(--mute)" stroke-opacity=".5"/><circle class="here" r="5" fill="var(--${list[0].c})" stroke="var(--panel)" stroke-width="2"/><text x="4" y="${H - 3}">${unit ? unit(from) : short(from)}</text><text x="${W - right}" y="${H - 3}" text-anchor="end">${unit ? unit(to) : `${short(to)} pairs`}</text></svg>`;
  el.tabIndex = 0; el.setAttribute('role', 'img'); el.setAttribute('aria-label', label); let cur = at;
  const mark = q => { cur = q ?? at; const v = Math.min(list[0].of(cur), top); el.querySelector('.here').setAttribute('transform', `translate(${x(cur)} ${y(v)})`); el.querySelector('.cross').setAttribute('d', q === null ? '' : `M${x(cur)} 8V${base}`); onPick(q); };
  const pick = e => mark(Math.max(from, Math.min(to, from + (e.clientX - el.getBoundingClientRect().left - 4) / (W - right - 8) * (to - from))));
  el.onpointerdown = el.onpointermove = pick; el.onpointerleave = el.onpointercancel = el.onblur = () => mark(null);
  el.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); mark(Math.max(from, Math.min(to, cur + d * (to - from) / 24))); } };
  mark(null);
}
/** Demand, marginal revenue and marginal cost against volume. Demand and marginal revenue are only known as ranges, so they are bands. steps: [{ from, to, mc }]. area: the pairs between which they meet, or null when it isn't pointed out. you: { q, p }. */
export function margins(el, { demand, revenue, steps, to, top, area, you, unit, label, onPick }) {
  const W = el.clientWidth || 320, H = 230, base = H - 22, right = 58, X = W - right, x = q => Math.min(1, Math.max(0, q / to)) * X, y = v => 10 + (1 - Math.min(1, Math.max(0, v / top))) * (base - 10), f = n => n.toFixed(1), n = 60, qs = [...Array(n)].map((_, i) => to * (i + 1) / n);
  const edge = (of, j) => qs.map(q => `${f(x(q))} ${f(y(of(q)[j]))}`), band = (of, c, o) => `<path d="M${edge(of, 0).join('L')}L${edge(of, 1).reverse().join('L')}Z" fill="var(--${c})" fill-opacity="${o}"/>${[0, 1].map(j => `<path d="M${edge(of, j).join('L')}" fill="none" stroke="var(--${c})" stroke-width="1.5" stroke-opacity=".75"/>`).join('')}`;
  const at = v => steps.find(s => v < s.to) || steps.at(-1), mc = steps.filter(s => s.from < to).map((s, i) => `${i ? `V${f(y(s.mc))}` : `M0 ${f(y(s.mc))}`}H${f(x(Math.min(to, s.to)))}`).join('');
  const seen = of => { const [a, b] = of(to * 0.98).map(v => y(v)); return (a + b) / 2 + 4; }, ends = [['Demand', seen(demand), 'accent'], ['MR', seen(revenue), 'mute'], ['MC', y(at(to * 0.98).mc) + 4, 'warn']].sort((a, b) => a[1] - b[1]);
  ends.forEach((e, i) => { if (i && e[1] < ends[i - 1][1] + 15) e[1] = ends[i - 1][1] + 15; }); for (let i = ends.length - 1, most = base; i >= 0; i--, most -= 15) ends[i][1] = Math.min(ends[i][1], most);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}">${area ? `<rect x="${f(x(area[0]))}" y="10" width="${f(Math.max(3, x(area[1]) - x(area[0])))}" height="${base - 10}" rx="6" fill="var(--fill)"/>` : ''}<path d="M0 ${base}H${X}" stroke="var(--line)"/>${band(revenue, 'mute', 0.2)}${band(demand, 'accent', 0.16)}<path d="${mc}" fill="none" stroke="var(--warn)" stroke-width="2.5" stroke-linejoin="round"/>
    ${ends.map(e => `<text x="${X + 6}" y="${f(e[1])}" ${e[2] === 'accent' ? 'class="on"' : ''}>${e[0]}</text>`).join('')}<path class="cross" stroke="var(--mute)" stroke-opacity=".5"/><circle class="here" r="6" cx="${f(x(you.q))}" cy="${f(y(you.p))}" fill="var(--ink)" stroke="var(--panel)" stroke-width="2.5"/><text x="0" y="${H - 4}">0</text><text x="${X}" y="${H - 4}" text-anchor="end">${unit(to)}</text></svg>`;
  el.tabIndex = 0; el.setAttribute('role', 'img'); el.setAttribute('aria-label', label); let cur = you.q;
  const move = (q, v) => { cur = q; const d = el.querySelector('.here'); el.querySelector('.cross').setAttribute('d', `M${f(x(q))} 10V${base}`); d.setAttribute('cx', f(x(q))); d.setAttribute('cy', f(y(v))); };
  drag(el, px => onPick(Math.max(to / n, Math.min(to, px / X * to))), d => onPick(Math.max(to / n, Math.min(to, cur + d * to / 24)))); move(you.q, you.p); return move;
}
/** Dragging in a chart that chooses something: it follows the finger and stays where it was left. A mouse has to be pressed. */
function drag(el, pick, step) {
  const at = e => pick(e.clientX - el.getBoundingClientRect().left); el.onpointerleave = el.onpointercancel = el.onblur = null;
  el.onpointerdown = at; el.onpointermove = e => { if (e.buttons) at(e); }; el.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); step(d); } };
}
/** Profit against price, as a band, since demand is only an estimate. of(price) gives [lowest, highest]. area: the prices where it is likely to be best, or null when that isn't pointed out. at: null when the price is outside. Returns a function that moves the marker. */
export function profits(el, { of, from, to, at, area, step, unit, label, onPick }) {
  const W = el.clientWidth || 320, H = 230, base = H - 22, right = 44, X = W - right, n = 60, ps = [...Array(n + 1)].map((_, i) => from + (to - from) * i / n), vs = ps.map(of), top = Math.max(...vs.map(v => v[1])), most = Math.max(top, 1), low = Math.min(0, ...vs.map(v => v[0])), least = Math.max(low, -Math.max(top * 1.2, -top * 3, -low * 0.15)), room = (most - least) * 0.08, f = v => v.toFixed(1);
  const x = p => (p - from) / (to - from) * X, y = v => 10 + (1 - (Math.max(least - room, v) - least + room) / (most - least + room * 2)) * (base - 10), edge = j => vs.map((v, i) => `${f(x(ps[i]))} ${f(y(v[j]))}`), rough = (most - least) / 3, mag = 10 ** Math.floor(Math.log10(rough)), tick = [1, 2, 5, 10].map(k => k * mag).find(k => k >= rough), ticks = []; for (let v = Math.ceil(least / tick) * tick; v <= most; v += tick) ticks.push(v);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}">${area ? `<rect x="${f(x(Math.max(from, area[0])))}" y="10" width="${f(Math.max(3, x(Math.min(to, area[1])) - x(Math.max(from, area[0]))))}" height="${base - 10}" rx="6" fill="var(--fill)"/>` : ''}${ticks.map(v => `<path d="M0 ${f(y(v))}H${X}" stroke="var(--${v ? 'line' : 'mute'})"/><text x="${X + 6}" y="${f(y(v) + 4)}">${short(v)}</text>`).join('')}
    <path d="M${edge(0).join('L')}L${edge(1).reverse().join('L')}Z" fill="var(--accent)" fill-opacity=".2"/>${[0, 1].map(j => `<path d="M${edge(j).join('L')}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>`).join('')}
    <g class="now"><path class="cross" stroke="var(--mute)"/><path class="here" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/></g><text x="0" y="${H - 4}">${unit(from)}</text><text x="${X}" y="${H - 4}" text-anchor="end">${unit(to)}</text></svg>`;
  el.tabIndex = 0; el.setAttribute('role', 'img'); el.setAttribute('aria-label', label); let cur = at ?? (from + to) / 2; const fit = p => Math.min(Math.floor(to / step) * step, Math.max(Math.ceil(from / step) * step, Math.round(p / step) * step));
  const move = p => { const g = el.querySelector('.now'); g.style.display = p === null ? 'none' : ''; if (p === null) return; cur = p; const [a, b] = of(p); el.querySelector('.cross').setAttribute('d', `M${f(x(p))} 10V${base}`); el.querySelector('.here').setAttribute('d', `M${f(x(p))} ${f(y(a))}V${f(y(b))}`); };
  drag(el, px => onPick(fit(from + px / X * (to - from))), d => onPick(fit(cur + d * step))); move(at); return move;
}
/** The cost picture: average cost against price, with the volumes that matter as numbered points, what is earned at the volume under the finger as a shaded box, and how far it is down to break-even.
    lines: [{ name, v, c, dash }] flat ones. dots: [{ n, q, v }]. room is where the capacity ends. Returns a function that moves the reading to a volume. */
export function costPicture(el, { of, price, lines, dots, room, at, even, unit, label, onPick }) {
  const W = el.clientWidth || 320, H = 292, base = H - 46, left = 42, right = 50, end = Math.max(room * 1.06, 2), X = W - right, vals = [price, ...lines.map(l => l.v), of(Math.max(1, at))], lowest = Math.min(...vals), highest = Math.max(...vals), span = Math.max(highest - lowest, highest * 0.12);
  const rough = (span * 2.3) / 4, mag = Math.pow(10, Math.floor(Math.log10(rough))), step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= rough), lo = Math.max(0, Math.floor((lowest - span * 0.3) / step) * step), hi = Math.ceil((highest + span * 0.9) / step) * step;
  const x = q => left + q / end * (X - left), y = v => 24 + (hi - Math.min(hi, Math.max(lo, v))) / (hi - lo) * (base - 24), f = n => n.toFixed(1), path = (a, b) => { let d = ''; for (let i = 0; i <= 80; i++) { const q = a + (b - a) * i / 80, v = of(q); if (v <= hi) d += `${d ? 'L' : 'M'}${f(x(q))} ${f(y(v))}`; } return d; };
  const first = Math.max(1, end / 400), ticks = []; for (let v = lo; v <= hi + 1e-6; v += step) ticks.push(v);
  const ends = [{ name: 'ATC', v: of(end), c: 'accent' }, ...lines].map(l => ({ ...l, y: y(l.v) + 4 })).sort((a, b) => a.y - b.y); ends.forEach((e, i) => { if (i && e.y < ends[i - 1].y + 15) e.y = ends[i - 1].y + 15; });
  for (let i = ends.length - 1, most = base; i >= 0; i--, most -= 15) ends[i].y = Math.min(ends[i].y, most);
  // A number that would cover another one, or the player's own point, is lifted above the curve
  const spots = [], busy = [[x(at), y(of(at)), 16]]; for (const d of dots) { let a = x(d.q), b = y(d.v), up = 0; while (busy.some(([p, q, r]) => Math.hypot(p - a, q - b) < r) && up < 90) { b -= 3; up += 3; } busy.push([a, b, 21]); spots.push({ ...d, x: a, y: b, up }); }
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}">${ticks.map(v => `<path d="M${left} ${f(y(v))}H${X}" stroke="var(--line)"/><text x="${left - 6}" y="${f(y(v) + 4)}" text-anchor="end">${String(Math.round(v)).replace(/(?=(\d{3})+$)(?!^)/g, '\u00a0')}</text>`).join('')}<text x="${left - 6}" y="11" text-anchor="end">kr</text>
    <rect x="${f(x(room))}" y="24" width="${f(X - x(room))}" height="${base - 24}" fill="var(--fill)"/><path d="M${f(x(room))} 24V${base}" stroke="var(--mute)"/><rect class="gain"/>
    ${lines.map(l => `<path d="M${left} ${f(y(l.v))}H${X}" stroke="var(--${l.c})" stroke-width="${l.dash ? 1.5 : 2}" ${l.dash ? 'stroke-dasharray="5 5"' : ''}/>`).join('')}<path d="${path(first, room)}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${ends.map(e => `<text x="${X + 6}" y="${f(e.y)}" ${e.c === 'accent' ? 'class="on"' : ''}>${e.name}</text>`).join('')}<path class="cross" stroke="var(--mute)" stroke-opacity=".5"/>
    ${spots.reverse().map(d => `<g class="pt" data-n="${d.n}" transform="translate(${f(d.x)} ${f(d.y)})">${d.up ? `<path d="M0 0V${d.up}" stroke="var(--ink)" stroke-width="1.5"/>` : ''}<circle r="9.5" fill="var(--panel)" stroke="var(--ink)" stroke-width="1.5"/><text y="4.5" text-anchor="middle">${d.n}</text></g>`).join('')}
    <circle class="here" r="6" fill="var(--accent)" stroke="var(--panel)" stroke-width="2.5"/><g class="gap"></g><text x="${left}" y="${H - 4}">0</text><text x="${X}" y="${H - 4}" text-anchor="end">${unit(room)}</text></svg>`;
  el.tabIndex = 0; el.setAttribute('role', 'img'); el.setAttribute('aria-label', label); let cur = at;
  const box = el.querySelector('.gain'), gap = el.querySelector('.gap');
  const mark = (q, held = q !== null) => { cur = q ?? at; const v = of(cur), a = y(price), b = y(v), up = price >= v; el.querySelector('.here').setAttribute('transform', `translate(${f(x(cur))} ${f(b)})`); el.querySelector('.cross').setAttribute('d', `M${f(x(cur))} 24V${base}`);
    for (const [k, n] of [['x', left], ['y', Math.min(a, b)], ['width', x(cur) - left], ['height', Math.abs(a - b)]]) box.setAttribute(k, f(n)); box.setAttribute('fill', `var(--${up ? 'ok' : 'neg'})`);
    // The distance from break-even to here, under the axis
    const w = even === null ? 0 : x(cur) - x(even), text = even === null || even > room ? '' : cur >= even ? 'Safety' : 'Short'; gap.innerHTML = Math.abs(w) < 6 || !text ? '' : `<path d="M${f(x(even))} ${base + 5}v7M${f(x(even))} ${base + 8.5}H${f(x(cur))}M${f(x(cur))} ${base + 5}v7" fill="none" stroke="var(--${cur >= even ? 'ok' : 'neg'})" stroke-width="2"/>${Math.abs(w) > 50 ? `<text x="${f((x(even) + x(cur)) / 2)}" y="${base + 24}" text-anchor="middle">${text}</text>` : ''}`;
    onPick(q === null ? null : cur, held); };
  const pick = e => mark(Math.max(1, Math.min(room, Math.round((e.clientX - el.getBoundingClientRect().left - left) / (X - left) * end))));
  el.onpointerdown = el.onpointermove = pick; el.onpointerleave = el.onpointercancel = el.onblur = () => mark(null);
  el.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); mark(Math.max(1, Math.min(room, Math.round(cur + d * Math.max(1, room / 24))))); } };
  mark(null); return q => mark(q);
}
/** Demand month by month as bars, with what couldn't be delivered on top, an average as a line, and behind it all something from the world around as a quiet area without a scale. data: [{ x, met, missed, avg, back }], where avg and back can be null. */
const smooth = p => { // a soft line through the points that never goes past them
  const n = p.length, k = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0])), m = p.map((_, i) => (!i ? k[0] : i === n - 1 ? k[n - 2] : k[i - 1] * k[i] <= 0 ? 0 : 2 / (1 / k[i - 1] + 1 / k[i]))), f = v => v.toFixed(1);
  return `M${f(p[0][0])} ${f(p[0][1])}` + p.slice(1).map((q, i) => { const d = (q[0] - p[i][0]) / 3; return `C${f(p[i][0] + d)} ${f(p[i][1] + m[i] * d)} ${f(q[0] - d)} ${f(q[1] - m[i + 1] * d)} ${f(q[0])} ${f(q[1])}`; }).join('');
};
export function demandOver(el, { data, label, onPick }) {
  const W = el.clientWidth || 320, H = 220, right = 40, X = W - right, base = H - 24, top = Math.max(1, ...data.map(d => d.met + d.missed)) * 1.12, y = v => base - v / top * (base - 8), n = data.length, w = X / n, x = i => i * w + w / 2, bw = Math.max(2, Math.min(24, w * 0.5)), f = v => v.toFixed(1), last = n - 1;
  // The economy or the season lies behind, on one scale for all times: 100 in the middle, so that a small change looks small
  const l = data.map((d, i) => [x(i), d.back]).filter(d => d[1] !== null), by = v => base - (0.5 + Math.max(-1, Math.min(1, (v - 100) / 50)) * 0.45) * (base - 8), pts = l.map(d => [d[0], by(d[1])]), back = pts.length > 1 ? smooth([...(pts[0][0] < w ? [[0, pts[0][1]]] : []), ...pts, [X, pts.at(-1)[1]]]) : '';
  const bar = (i, a, b, c) => { const h = y(a) - y(b), q = Math.min(4, bw / 2, Math.max(0, h)), L = x(i) - bw / 2; return h < 0.5 ? '' : `<path class="${c}" d="M${f(L)} ${f(y(a))}V${f(y(b) + q)}q0 ${f(-q)} ${f(q)} ${f(-q)}h${f(bw - 2 * q)}q${f(q)} 0 ${f(q)} ${f(q)}V${f(y(a))}Z"/>`; };
  const named = data.map((d, i) => (d.x ? i : -1)).filter(i => i >= 0), tight = named.length < n && named.length > 1 && x(named[1]) - Math.max(16, x(named[0])) < 38 ? named[0] : -1;
  const avg = data.map((d, i) => [x(i), y(d.avg)]), step = 10 ** Math.floor(Math.log10(top)), tick = [1, 2, 5, 10].map(k => k * step / 2).filter(v => v <= top / 1.05).at(-1) || top, every = Math.ceil(n * 40 / X);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}"><defs><linearGradient id="dv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--mute)" stop-opacity=".2"/><stop offset="1" stop-color="var(--mute)" stop-opacity="0"/></linearGradient></defs>
    ${back ? `<path d="${back}V${base}H${pts[0][0] < w ? 0 : f(pts[0][0])}Z" fill="url(#dv)"/>` : ''}<path d="M0 ${f(y(tick))}H${X}" stroke="var(--line)" stroke-dasharray="2 4"/><path d="M0 ${base}H${X}" stroke="var(--line)"/><text x="${W}" y="${f(y(tick) + 4)}" text-anchor="end">${short(tick)}</text>
    ${data.map((d, i) => `<g class="dv${w < 8 ? ' thin' : ''}" data-i="${i}">${bar(i, 0, d.met + d.missed, 'all')}${bar(i, 0, d.met, 'met')}</g>`).join('')}
    <path d="${smooth(avg)}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle class="now" r="5.5" fill="var(--accent)" stroke="var(--panel)" stroke-width="2.5"/>
    ${data.map((d, i) => !d.x || i === tight || (data.every(z => z.x) && (last - i) % every) ? '' : `<text x="${f(Math.max(16, x(i)))}" y="${H - 4}" text-anchor="middle">${d.x}</text>`).join('')}</svg>`;
  el.tabIndex = 0; el.setAttribute('role', 'img'); el.setAttribute('aria-label', label); let cur = last;
  const mark = i => { cur = i ?? last; el.querySelectorAll('.dv').forEach(b => b.classList.toggle('on', +b.dataset.i === i)); const c = el.querySelector('.now'); c.setAttribute('cx', f(avg[cur][0])); c.setAttribute('cy', f(avg[cur][1])); onPick(cur, i !== null); }, at = e => mark(Math.max(0, Math.min(last, Math.floor((e.clientX - el.getBoundingClientRect().left) / w))));
  // A month that has been tapped stays chosen, so there is time to read about it
  el.onpointerdown = el.onpointermove = at; el.onpointerleave = e => { if (e.pointerType === 'mouse') mark(null); }; el.onblur = () => mark(null);
  el.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); mark(Math.max(0, Math.min(last, cur + d))); } }; mark(null);
}
/* A figure month by month: pale bars that can go below zero, a clear line for the average, and a month that can be tapped. */
export function monthly(el, { data, label, axis = short, onPick }) {
  const W = el.clientWidth || 320, H = 190, X = W - 44, base = H - 22, all = data.flatMap(d => [d.y, d.avg]), hi0 = Math.max(0, ...all), lo0 = Math.min(0, ...all), room = (hi0 - lo0 || 1) * 0.08, hi = hi0 + room, lo = lo0 < 0 ? lo0 - room : 0, y = v => 6 + (hi - v) / (hi - lo) * (base - 6), n = data.length, w = X / n, x = i => i * w + w / 2, bw = Math.max(1.5, Math.min(24, w * 0.55)), f = v => v.toFixed(1), last = n - 1;
  const bar = (v, i) => { const h = Math.abs(y(v) - y(0)), q = Math.min(4, bw / 2, h), up = v >= 0, L = x(i) - bw / 2, e = y(v), k = up ? 1 : -1; return h < 0.5 ? '' : `<path d="M${f(L)} ${f(y(0))}V${f(e + k * q)}q0 ${f(-k * q)} ${f(q)} ${f(-k * q)}h${f(bw - 2 * q)}q${f(q)} 0 ${f(q)} ${f(k * q)}V${f(y(0))}Z"/>`; };
  const size = Math.max(hi0, -lo0) || 1, step = 10 ** Math.floor(Math.log10(size)), tick = [1, 2, 5, 10].map(k => k * step / 2).filter(v => v <= size).at(-1) || size, ticks = [tick, -tick].filter(v => v < hi && v > lo), named = data.map((d, i) => (d.x ? i : -1)).filter(i => i >= 0), skip = Math.ceil(named.length * 40 / X), avg = data.map((d, i) => [x(i), y(d.avg)]);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}">${ticks.map(v => `<path d="M0 ${f(y(v))}H${X}" stroke="var(--line)" stroke-dasharray="2 4"/><text x="${W}" y="${f(y(v) + 4)}" text-anchor="end">${axis(v)}</text>`).join('')}<path d="M0 ${f(y(0))}H${X}" stroke="var(--line)"/>
    ${data.map((d, i) => `<g class="tb${w < 8 ? ' thin' : ''}${d.y < 0 ? ' low' : ''}" data-i="${i}">${bar(d.y, i)}</g>`).join('')}${n > 2 ? `<path d="${smooth(avg)}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
    ${named.map((i, j) => ((named.length - 1 - j) % skip || n > 24 && x(i) < 14 ? '' : `<text x="${f(Math.min(X - 12, Math.max(14, x(i))))}" y="${H - 4}" text-anchor="middle">${data[i].x}</text>`)).join('')}</svg>`;
  el.tabIndex = 0; el.setAttribute('role', 'img'); el.setAttribute('aria-label', label); let cur = last;
  const mark = i => { cur = i; el.querySelectorAll('.tb').forEach(b => b.classList.toggle('on', +b.dataset.i === i)); onPick(i); }, at = e => { const i = Math.max(0, Math.min(last, Math.floor((e.clientX - el.getBoundingClientRect().left) / w))); if (i !== cur) mark(i); };
  el.onpointerdown = el.onpointermove = at; el.onpointerleave = e => { if (e.pointerType === 'mouse') mark(last); };
  el.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); mark(Math.max(0, Math.min(last, cur + d))); } }; mark(last);
}
/* Steps from one figure to another, in parts that add up. Each bar starts where the one before it ended. x: { from: [name, value], rows: [[name, change]], to: [name, value] } */
export function steps(x, f = short) {
  let at = x.from[1]; const l = [{ t: x.from[0], a: 0, b: at, v: at, end: 1 }, ...x.rows.filter(y => y[0] !== 'The rest' || Math.abs(y[1]) > Math.max(Math.abs(x.from[1]), Math.abs(x.to[1])) * 0.005).map(([t, v]) => { const a = at; at += v; return { t, a, b: at, v }; }), { t: x.to[0], a: 0, b: x.to[1], v: x.to[1], end: 1 }];
  const ends = l.flatMap(y => (y.end ? [y.b] : [y.a, y.b])), top = Math.max(...ends), low = Math.min(...ends), zero = Math.min(0, low), hi = Math.max(0, top), p = v => (Math.max(zero, v) - zero) / (hi - zero || 1) * 100;
  return `<div class="stp" role="img" aria-label="${l.map(y => `${esc(y.t)} ${Math.round(y.v)}`).join(', ')}">${l.map(y => { const base = y.end ? 0 : y.a, a = Math.min(p(base), p(y.b)), b = Math.max(p(base), p(y.b)); return `<div class="${y.end ? 'end' : y.v < 0 ? 'down' : 'up'}"><span>${esc(y.t)}</span><i><b style="left:${a.toFixed(1)}%;width:${Math.max(0.8, b - a).toFixed(1)}%"></b></i><em>${y.end ? '' : y.v < 0 ? '\u2212' : '+'}${y.end ? f(y.v) : f(Math.abs(y.v))}</em></div>`; }).join('')}</div>`;
}
/* A few bars beside each other, with the ones that matter in full colour. x: { data: [{ x, y, on }], line: [name, value] } */
export function fewBars(x, f = short) {
  const W = 320, H = 132, base = H - 20, top = Math.max(...x.data.map(d => d.y), x.line?.[1] || 0, 1), n = x.data.length, w = W / n, bw = Math.min(40, w * 0.62), y = v => 18 + (1 - Math.max(0, v) / top) * (base - 18), few = n <= 6, show = i => few || i === n - 1 || !i || x.data[i].on !== x.data[i - 1].on;
  return `<svg class="strip" viewBox="0 0 ${W} ${H}" role="img" aria-label="${x.data.map(d => `${esc(d.x)} ${Math.round(d.y)}`).join(', ')}">${x.data.map((d, i) => { const X = i * w + w / 2, h = base - y(d.y), q = Math.min(4, h); return `<path class="${d.on ? 'on' : ''}" d="M${(X - bw / 2).toFixed(1)} ${base}V${(base - h + q).toFixed(1)}q0 ${-q} ${q} ${-q}h${(bw - 2 * q).toFixed(1)}q${q} 0 ${q} ${q}V${base}Z"/>${show(i) ? `<text class="v" x="${X}" y="${(y(d.y) - 5).toFixed(1)}" text-anchor="middle">${f(Math.round(d.y))}</text>` : ''}<text x="${X}" y="${H - 4}" text-anchor="middle">${esc(d.x)}</text>`; }).join('')}<path d="M0 ${base}H${W}" stroke="var(--line)"/>${x.line ? `<path d="M0 ${y(x.line[1]).toFixed(1)}H${W}" stroke="var(--ink)" stroke-dasharray="3 4" opacity=".55"/><text class="v" x="0" y="${(y(x.line[1]) - 5).toFixed(1)}">${esc(x.line[0])}</text>` : ''}</svg>`;
}
/* Closed months as bars and the months ahead as an area from low to high. then: the same area without the changes, as an outline. A month ahead can also have a dot: what happened. */
export function band(el, { past, next, then, label, onPick, axis = short }) {
  const W = el.clientWidth || 320, H = 190, X = W - 44, base = H - 22, all = [...past.map(d => d.y), ...next.flatMap(d => [d.lo, d.hi, d.y ?? d.hi]), ...(then || []).flatMap(d => [d.lo, d.hi])], hi0 = Math.max(0, ...all), lo0 = Math.min(0, ...all), room = (hi0 - lo0 || 1) * 0.08, hi = hi0 + room, lo = lo0 < 0 ? lo0 - room : 0, y = v => 6 + (hi - v) / (hi - lo) * (base - 6), N = past.length + next.length, w = X / N, x = i => i * w + w / 2, f = v => v.toFixed(1), bw = Math.max(3, Math.min(22, w * 0.55)), k = past.length;
  const size = Math.max(hi0, -lo0) || 1, step = 10 ** Math.floor(Math.log10(size)), tick = [1, 2, 5, 10].map(q => q * step / 2).filter(v => v <= size).at(-1) || size, ticks = [tick, -tick].filter(v => v < hi && v > lo), skip = Math.ceil(N * 34 / X);
  const area = l => l.length > 1 ? `${smooth(l.map((d, i) => [x(k + i), y(d.hi)]))}L${smooth(l.map((d, i) => [x(k + i), y(d.lo)]).reverse()).slice(1)}Z` : '';
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" class="band">${ticks.map(v => `<path d="M0 ${f(y(v))}H${X}" stroke="var(--line)" stroke-dasharray="2 4"/><text x="${W}" y="${f(y(v) + 4)}" text-anchor="end">${axis(v)}</text>`).join('')}<path d="M0 ${f(y(0))}H${X}" stroke="var(--line)"/>
    ${past.map((d, i) => `<rect class="bp" x="${f(x(i) - bw / 2)}" y="${f(Math.min(y(d.y), y(0)))}" width="${f(bw)}" height="${f(Math.max(1, Math.abs(y(d.y) - y(0))))}" rx="${f(Math.min(4, bw / 2))}"/>`).join('')}<path class="ba" d="${area(next)}"/>${then ? `<path class="bo" d="${area(then)}"/>` : ''}${next.length > 1 && next[0].mid !== undefined ? `<path class="bl" d="${smooth(next.map((d, i) => [x(k + i), y(d.mid)]))}"/>` : ''}
    ${next.map((d, i) => (d.y === undefined ? '' : `<circle class="bd${d.y > d.hi || d.y < d.lo ? ' out' : ''}" cx="${f(x(k + i))}" cy="${f(y(d.y))}" r="4.5"/>`)).join('')}${next.length === 1 ? `<path class="ba" d="M${f(x(k) - 8)} ${f(y(next[0].hi))}h16V${f(y(next[0].lo))}h-16Z"/>` : ''}<path class="bm" d=""/>
    ${[...past, ...next].map((d, i) => ((N - 1 - i) % skip ? '' : `<text x="${f(Math.min(X - 12, Math.max(14, x(i))))}" y="${H - 4}" text-anchor="middle">${d.x}</text>`)).join('')}</svg>`;
  el.tabIndex = 0; el.setAttribute('role', 'img'); el.setAttribute('aria-label', label); let cur = null; if (!onPick) { el.onpointerdown = el.onpointermove = null; return; }
  const mark = i => { cur = i; el.querySelector('.bm').setAttribute('d', i === null ? '' : `M${f(x(i))} 6V${base}`); onPick(i); }, at = e => { const i = Math.max(0, Math.min(N - 1, Math.floor((e.clientX - el.getBoundingClientRect().left) / w))); if (i !== cur) mark(i); };
  el.onpointerdown = el.onpointermove = at; el.onpointerleave = e => { if (e.pointerType === 'mouse') mark(null); }; el.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); mark(Math.max(0, Math.min(N - 1, (cur ?? (d > 0 ? -1 : N)) + d))); } }; mark(null);
}
export function chart(el, { type, data, label, onPick, axis = short, at: rest = data.length - 1 }) {
  const W = el.clientWidth || 320, H = 150, right = 44, base = H - 22;
  const ys = data.map(d => d.y); let lo = Math.min(0, ...ys), hi = Math.max(0, ...ys);
  if (type === 'line') { lo = Math.min(...ys); hi = Math.max(...ys); if (lo > 0) lo = Math.max(0, lo - (hi - lo) * 0.35); }
  if (hi === lo) hi = lo + Math.max(1, Math.abs(lo) * 0.2);
  const y = v => 8 + (hi - v) / (hi - lo) * (base - 14), w = (W - right) / Math.max(data.length, 1);
  const x = i => type === 'line' ? 6 + (data.length > 1 ? i * (W - right - 14) / (data.length - 1) : 0) : i * w + w / 2;
  const ticks = lo < 0 && hi > 0 ? [hi, 0, lo] : [hi, lo];
  const spaced = ticks.filter((t, i) => !i || t === 0 || Math.abs(y(t) - y(0)) > 15 || !ticks.includes(0));
  let g = spaced.map(t => `<path d="M0 ${y(t)}H${W - right}" stroke="var(--line)"/><text x="${W}" y="${y(t) + 4}" text-anchor="end">${axis(t)}</text>`).join('');
  if (type === 'line') {
    const p = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d.y).toFixed(1)}`).join('');
    const n = data.length - 1;
    g += `<path d="${p}L${x(n)} ${base}L${x(0)} ${base}Z" fill="var(--accent)" opacity=".1"/><path d="${p}" fill="none" stroke="var(--accent)" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/><g class="dot"><circle r="5" fill="var(--accent)" stroke="var(--panel)" stroke-width="2"/></g>`;
  } else g += data.map((d, i) => { const bw = Math.min(24, w - 4), a = y(Math.max(0, d.y)), h = Math.max(1.500, Math.abs(y(d.y) - y(0))); const q = Math.min(4, h, bw / 2), l = x(i) - bw / 2, r = l + bw;
    return `<path class="bar" d="${d.y >= 0 ? `M${l} ${a + h}V${a + q}Q${l} ${a} ${l + q} ${a}H${r - q}Q${r} ${a} ${r} ${a + q}V${a + h}Z` : `M${l} ${a}V${a + h - q}Q${l} ${a + h} ${l + q} ${a + h}H${r - q}Q${r} ${a + h} ${r} ${a + h - q}V${a}Z`}" fill="var(--${d.y < 0 ? 'neg' : 'accent'})"/>`; }).join('');
  const every = Math.ceil(data.length * 34 / (W - right));
  g += data.map((d, i) => (data.length - 1 - i) % every ? '' : `<text x="${x(i)}" y="${H - 3}" text-anchor="middle">${d.x}</text>`).join('');
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}">${g}</svg>`;
  el.tabIndex = 0; el.setAttribute('role', 'img'); el.setAttribute('aria-label', label + ': ' + data.map(d => d.x + ' ' + Math.round(d.y)).join(', '));
  let cur = rest;
  const mark = i => { const on = i !== null; cur = on ? i : rest;
    el.querySelector('.dot')?.setAttribute('transform', `translate(${x(cur)} ${y(data[cur].y)})`);
    el.querySelectorAll('.bar').forEach((b, k) => { b.style.opacity = !on || k === i ? 1 : 0.35; }); onPick?.(i); };
  const at = e => { const px = (e.clientX - el.getBoundingClientRect().left); let b = 0; data.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(b) - px)) b = i; }); mark(b); };
  el.onpointerdown = el.onpointermove = at; el.onpointerleave = el.onpointercancel = () => mark(null);
  el.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); mark(Math.min(data.length - 1, Math.max(0, cur + d))); } };
  el.onblur = () => mark(null); mark(null);
}

/* Changing numbers. Only the digits that differ move: the old one slides out and the new one slides in,
   upwards for an increase and downwards for a decrease. No values in between are shown.
   num() writes the span, roll() starts every span inside an element. The key says which figure it is,
   so the change is noticed also after the page around it is drawn again. */
const FORMAT = {}, shown = new Map(), calm = matchMedia('(prefers-reduced-motion:reduce)');
export const formats = f => Object.assign(FORMAT, f);
export const num = (key, value, format = 'n') => `<span class="num" data-n="${key}" data-to="${value}" data-f="${format}">${FORMAT[format](value)}</span>`;
export const roll = root => root.querySelectorAll('[data-n]').forEach(el => setNum(el, el.dataset.n, +el.dataset.to, el.dataset.f));
const split = html => { const i = html.indexOf('<'); return i < 0 ? [html, ''] : [html.slice(0, i), html.slice(i)]; };
export function setNum(el, key, to, format = 'n', { now = false, from = shown.get(key) } = {}) {
  if (!el) return;
  const old = el.last ?? from, plain = FORMAT[format](to), t = performance.now(), busy = t - (el.at || -999) < 260;
  shown.set(key, to); el.last = to;
  if (old === to && el.at) return; // already there, or on its way
  el.at = t; clearTimeout(el.done);
  if (now || busy || old === undefined || old === to || calm.matches) { el.innerHTML = plain; return; }
  const [a] = split(FORMAT[format](old)), [b, tail] = split(plain), big = !!tail;
  if (a === b) { el.innerHTML = plain; return; }
  let before; if (big) { el.innerHTML = FORMAT[format](old); before = edge(el); }
  let k = 0;
  // Compared from the right, so ones stay under ones when the number gets longer.
  const cells = [...b].map((c, i) => { const p = a[a.length - b.length + i] ?? ''; return c === p ? c : `<span class="d" style="--k:${k++}">${p.trim() ? `<i aria-hidden="true">${p}</i>` : ''}<b>${c}</b></span>`; }).join('');
  el.innerHTML = `<span class="roll ${to < old ? 'down' : ''} ${big ? 'big-roll' : ''}">${a.length > b.length ? `<span class="d"><i aria-hidden="true">${a.slice(0, a.length - b.length)}</i>&#8203;</span>` : ''}${cells}${tail}</span>`;
  if (big) { const dx = before - edge(el); if (Math.abs(dx) > 1) el.firstChild.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.32,.72,0,1)' }); }
  el.done = setTimeout(() => { el.innerHTML = plain; }, 720);
}
const edge = el => (el.querySelector('small') || el).getBoundingClientRect().right;

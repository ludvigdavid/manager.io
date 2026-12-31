// Small building blocks shared by the views.
export const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const I = {
  home: '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>',
  plan: '<path d="M4 7h9m5 0h2M4 17h2m5 0h9"/><circle cx="15.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>',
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
export const short = n => { const a = Math.abs(n), m = n < 0 ? '\u2212' : ''; return m + (a >= 1e6 ? (a / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M' : a >= 1000 ? Math.round(a / 1000) + 'k' : Math.round(a)); };
export const seg = (id, opts, now, label) => `<div class="seg" role="group" aria-label="${label}" style="--n:${opts.length};--i:${Math.max(0, opts.findIndex(o => o[0] === now))}">${opts.map(o => `<button data-a="seg" data-id="${id}" data-v="${o[0]}" aria-pressed="${o[0] === now}">${o[1]}</button>`).join('')}</div>`;

/** Draws one series into el. Bars for amounts per month, a line for levels. onPick gets an index, or null when the finger leaves. */
/** Cost curves over volume, with today's point on the first one. list: [{ name, of, c, dash }]. Reads out the volume under the finger. */
export function curves(el, { list, from, to, at, top, label, onPick, right = 46 }) {
  const W = el.clientWidth || 320, H = 190, base = H - 22, n = 48, xs = [...Array(n + 1)].map((_, i) => from + (to - from) * i / n);
  const x = q => 4 + (q - from) / (to - from) * (W - right - 8), y = v => 8 + (1 - Math.min(v, top) / top) * (base - 8);
  const ends = list.map((l, i) => ({ i, y: y(l.of(to)) + 4 })).sort((a, b) => a.y - b.y); ends.forEach((e, i) => { if (i && e.y < ends[i - 1].y + 15) e.y = ends[i - 1].y + 15; });
  for (let i = ends.length - 1, most = base; i >= 0; i--, most -= 15) ends[i].y = Math.min(ends[i].y, most);
  const path = l => { let on = false; return xs.map(q => { const v = l.of(q); if (v > top) { on = false; return ''; } const p = `${on ? 'L' : 'M'}${x(q).toFixed(1)} ${y(v).toFixed(1)}`; on = true; return p; }).join(''); };
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}"><path d="M0 ${base}H${W - right}" stroke="var(--line)"/>${list.map(l => `<path d="${path(l)}" fill="none" stroke="var(--${l.c})" stroke-width="${l.dash ? 1.5 : 2.5}" ${l.dash ? 'stroke-dasharray="5 5"' : ''} stroke-linecap="round" stroke-linejoin="round"/>`).join('')}${ends.map(e => `<text x="${W - right + 6}" y="${e.y}">${list[e.i].name}</text>`).join('')}<path class="cross" stroke="var(--mute)" stroke-opacity=".5"/><circle class="here" r="5" fill="var(--${list[0].c})" stroke="var(--panel)" stroke-width="2"/><text x="4" y="${H - 3}">${short(from)}</text><text x="${W - right}" y="${H - 3}" text-anchor="end">${short(to)} pairs</text></svg>`;
  el.tabIndex = 0; el.setAttribute('role', 'img'); el.setAttribute('aria-label', label); let cur = at;
  const mark = q => { cur = q ?? at; const v = Math.min(list[0].of(cur), top); el.querySelector('.here').setAttribute('transform', `translate(${x(cur)} ${y(v)})`); el.querySelector('.cross').setAttribute('d', q === null ? '' : `M${x(cur)} 8V${base}`); onPick(q); };
  const pick = e => mark(Math.max(from, Math.min(to, from + (e.clientX - el.getBoundingClientRect().left - 4) / (W - right - 8) * (to - from))));
  el.onpointerdown = el.onpointermove = pick; el.onpointerleave = el.onpointercancel = el.onblur = () => mark(null);
  el.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); mark(Math.max(from, Math.min(to, cur + d * (to - from) / 24))); } };
  mark(null);
}
export function chart(el, { type, data, label, onPick, axis = short, at: rest = data.length - 1 }) {
  const W = el.clientWidth || 320, H = 150, right = 44, base = H - 22;
  const ys = data.map(d => d.y); let lo = Math.min(0, ...ys), hi = Math.max(0, ...ys);
  if (type === 'line') { lo = Math.min(...ys); hi = Math.max(...ys); if (lo > 0) lo = Math.max(0, lo - (hi - lo) * 0.35); }
  if (hi === lo) hi = lo + Math.max(1, Math.abs(lo) * 0.2);
  const y = v => 8 + (hi - v) / (hi - lo) * (base - 14), w = (W - right) / Math.max(data.length, 6);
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

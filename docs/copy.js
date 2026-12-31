// A deep copy of plain data, which is all a company is made of. Much faster than structuredClone, and it is done many times when the managers play the company ahead.
export function copy(x) {
  if (x === null || typeof x !== 'object') return x;
  if (Array.isArray(x)) { const l = x.length, a = new Array(l); for (let i = 0; i < l; i++) a[i] = copy(x[i]); return a; }
  const o = {}; for (const k in x) o[k] = copy(x[k]); return o;
}

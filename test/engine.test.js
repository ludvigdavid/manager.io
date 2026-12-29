import test from 'node:test';import assert from 'node:assert';
import {newGame,step,balances,bridge,forecast,CF,PL} from '../docs/engine.js';import {bots,play} from './bots.mjs';
test('books balance and cash explains itself in every month, for every way of playing',()=>{
 for(const b in bots)for(let i=0;i<40;i++){const s=play(b,i*31+5);for(const h of s.history){
  assert(balances(h.b),b+' balance '+h.m);for(const k in h.b)assert(Number.isInteger(h.b[k]),k);
  const dc=h.b.cash-h.open.cash;assert.equal(CF.reduce((a,k)=>a+h.cf[k],0),dc);
  assert.equal(bridge(h).reduce((a,x)=>a+x[1],0),dc,b+' bridge '+h.m);
  assert.equal(PL.reduce((a,k)=>a+h.pl[k],0),h.pl.net);assert(h.units>=0);if(h.units===0)assert.equal(h.b.inventory,0);
  assert(h.b.receivables>=0&&h.b.equipment>=0&&h.b.loan>=0)}}});
test('step leaves the old state alone and repeats with the same seed',()=>{const s=newGame({seed:3}),c=JSON.stringify(s);const a=step(s),b=step(s);assert.equal(JSON.stringify(s),c);assert.deepEqual(a,b);forecast(s);assert.equal(JSON.stringify(s),c)});

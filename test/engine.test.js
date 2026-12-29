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
import * as B from '../docs/budget.js';import * as En from '../docs/engine.js';import {readFileSync} from 'node:fs';
const keys=Object.keys(B.LINES);
test('levels add up to net profit, and budget lines cover every account',()=>{
 assert.deepEqual(keys.flatMap(k=>B.LINES[k].of).concat('tax').sort(),[...PL].sort());
 for(const b of Object.keys(bots)){const s=play(b,11);for(const h of s.history){const x=B.actual(h.pl);
  assert.equal(x.sales,h.pl.revenue);assert.equal(x.l1,h.pl.gross);assert.equal(x.l2,h.pl.contribution);assert.equal(x.l3,h.pl.pretax);assert.equal(x.net,h.pl.net)}}});
test('budget months add up to the year, tax follows the engine, and it covers through December',()=>{
 for(const n of[0,1,5,11,12,17,24])for(const b of['careful','matcher','overmake']){const s=play(b,4,'easy',n);if(s.over)continue;const g=s.budgets[En.yearOf(s.month)];assert(g,b+n);
  const ms=B.months(g),t=B.total(g);assert.equal(ms.at(-1).m%12,11);assert.equal(t.sales,g.plan.sales);for(const k of keys)assert(Number.isInteger(t[k])&&(k==='sales'||t[k]<=0),k);
  assert.equal(t.net,t.l3+t.tax);assert(t.tax<=0||g.ytd>0);assert.equal(t.l3,t.sales+keys.slice(1).reduce((a,k)=>a+t[k],0))}});
test('a budget from the plan is close to what then happens when nothing else changes',()=>{let s=newGame({seed:2}),g=s.budgets[1];while(s.month<12){bots.matcher(s);s.plan.price=990;s=step(s);s.offer=null;s.news=null;s.market={factor:1,months:0};s.materials={factor:1,months:0}}
 const f=B.follow(s,0,11);assert(Math.abs(f.actual.sales/f.budget.sales-1)<.08,f.actual.sales+' '+f.budget.sales);assert(Math.abs(B.margin(f.actual.l3,f.actual.sales)-B.margin(f.budget.l3,f.budget.sales))<4)});
test('refilling mid-year keeps the start month, follow-up respects it, room and judge agree',()=>{let s=play('careful',6,'easy',5);const g=s.budgets[1];assert.equal(B.newBudget(s).from,g.from);
 const f=B.follow(s,0,4);assert.equal(f.from,0);assert.equal(f.budget.sales,B.months(s.budgets[1]).slice(0,5).reduce((a,x)=>a+x.sales,0));
 const x={sales:1000,l1:719.6};assert.equal(B.judge(71.96,72).state,'met');assert.equal(B.judge(71.9,72).state,'close');assert.equal(B.judge(60,72).state,'missed');assert(B.room(x,'l1',72)<=0)});
test('reviews: one a year, growth from year two',()=>{const s=play('careful',3,'easy',36);assert.deepEqual(s.reviews.map(x=>[x.year,x.of]),[[1,6],[2,7],[3,7]]);assert.equal(s.reviews[1].sales,s.history.slice(12,24).reduce((a,h)=>a+h.pl.revenue,0))});
test('games saved by earlier versions still open, balance and can be played on',()=>{for(const f of['0.2','0.3','0.4']){const old=JSON.parse(readFileSync(new URL('./save-'+f+'.json',import.meta.url)));const before=old.history.map(h=>h.pl.net),cash=old.b.cash;const s=En.upgrade(old);
 assert.equal(s.b.cash,cash);s.history.forEach((h,i)=>{assert.equal(h.pl.net,before[i]);assert.equal(PL.reduce((a,k)=>a+h.pl[k],0),before[i]);assert(!('cogs' in h.pl))});assert(s.budgets[En.yearOf(s.month)]);const t=step(step(s));assert(balances(t.b));assert(t.stockLabour>=0&&t.stockLabour<=t.b.inventory);assert(!JSON.stringify(t).includes('null,"net'))}});
import * as S from '../docs/strategy.js';
test('dividends are paid, come out of equity only, and respect the solidity target and cash',()=>{let paid=0;for(let i=0;i<40;i++){const s=play('rich',i*3+1,'easy');paid+=s.paidOut;assert.equal(s.paidOut,-s.history.reduce((a,h)=>a+h.cf.dividend,0));
 for(const h of s.history)if(h.cf.dividend){assert.equal(h.m%12,0);const eq=h.open.capital+h.open.retained+h.cf.dividend,as=h.open.cash+h.open.receivables+h.open.inventory+h.open.equipment+h.cf.dividend;assert(eq/as*100>=s.want.solidity-2.5,eq/as)}}assert(paid>0)});
test('borrowing stops at the solidity target or the bank, whichever is lower',()=>{const s=newGame({seed:1});s.want.solidity=60;const c=En.loanCaps(s);assert(c.own<c.bank);s.plan.loan=5e6;const h=step(s,{noise:false}).history[0];assert(h.b.loan<=Math.max(400000,c.own))});
test('payment terms decide when shops pay',()=>{for(const[t,n]of[['now',0],['30',1],['60',2]]){let s=newGame({seed:2});s.strategy.terms=t;for(let i=0;i<4;i++){s=step(s);s.offer=null;s.news=null}const h=s.history,sum=n?h.slice(-n).reduce((a,x)=>a+x.pl.wholesale,0):0;assert.equal(h.at(-1).b.receivables,sum)}});
test('better delivery and service raise satisfaction',()=>{const run=st=>{let s=newGame({seed:2,level:'easy'});Object.assign(s.strategy,st);for(let i=0;i<8;i++){bots.matcher(s);s=step(s)}return s.sat};assert(run({delivery:'express',service:'desk'})>run({})+10);assert(run({delivery:'slow'})<run({}))});
import * as Setup from '../docs/setup.js';import {COMPANY as Co} from '../docs/company.js';
test('every setup starts balanced, can be played, and its vision can be followed',()=>{for(const v of Setup.VISIONS)for(const p of Co.setup.position)for(const w of Co.setup.sales)for(const m of Co.setup.money){
 let s=newGame({seed:5,level:'easy',setup:{vision:v.id,position:p.id,sales:w.id,money:m.id}});assert(balances(s.b));assert(s.b.capital>0&&s.b.cash>0);assert(s.plan.make>=0&&s.plan.make<=En.capacity(s));
 for(const k in s.want)assert(s.want[k]>0&&s.want[k]<100,k);const y=Setup.firstYear(s);assert(Number.isFinite(y.margin));
 for(let i=0;i<14&&!s.over;i++){for(const a of Setup.progress(s))assert(a.part>=0&&a.part<=1&&a.text&&!/NaN|undefined/.test(a.text),a.text);bots.matcher(s);s=step(s);assert(balances(s.b))}}});

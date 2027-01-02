test('the pairs it takes to avoid a loss this month, by the costs on Home, are about right when the month is closed', () => {
  let near = 0, n = 0; for (const seed of [4, 11, 18, 25]) { let s = grown(seed, 8); for (let i = 0; i < 6; i++) { s.plan.make = En.followed(s); const x = Pr.ahead(s), left = x.price - x.avc, fixed = Upc.month(s), t = step(s), h = t.history.at(-1), guess = h.sold * left - fixed; n++; near += Math.abs(guess - (h.pl.pretax - h.pl.odd)) < h.pl.revenue * 0.08; s = t; } }
  assert(near >= n * 0.75, `${near} of ${n}`);
  const s = grown(4, 8), was = Upc.month(s); s.plan.managers.sales = false; assert(Upc.month(s) > was);
});
test('pairs are only bought when they bring in more than they cost, and own pairs and stock go first', () => {
  const s = grown(4, 8), n = En.makes(s); s.plan.fill = 'agent'; s.b.cash += 1e7; s.b.capital += 1e7; s.units = 0; s.b.inventory = 0; s.stockLabour = 0; s.plan.workers = 1; s.workers = 1;
  const at = p => { const t = structuredClone(s); t.plan.price = p; t.plan.make = 5000; En.cleanPlan(t); return [t, En.gains(t), En.split(t, t.plan.make)[1]]; }, cost = En.fillPrice(s), web = Co.delivery.find(x => x.id === s.strategy.delivery).cost;
  const [, a, dear] = at(Math.ceil((cost + 60) / 0.5 / 10) * 10), [, b, mid] = at(Math.ceil((cost + web + 40) / 10) * 10), [t, c, low] = at(Math.floor((cost - 20) / 10) * 10);
  assert(a.web > 0 && a.shops > 0 && b.web > 0 && b.shops < 0 && c.web < 0); assert(dear > mid && mid > 0, `${dear} ${mid}`); assert.equal(low, 0); const z = step(t); assert(!z.history.at(-1).bought); assert(balances(z.b)); assert(n);
});
test('managers with free rein act instead of listing problems, and only ask for what they may not decide', () => {
  let own = 0, trusted = 0, months = 0; for (const seed of [4, 11, 18]) { let s = grown(seed, 10); s.plan.managers = { cfo: true, production: true, sales: true, marketing: true }; s = step(s); for (let i = 0; i < 10 && !s.over; i++) { own += Voice.voices(s, true, true).length; s.people.rein = { cfo: 300000, production: 1500000, sales: 300000, marketing: 200000 }; Ord.rein(s); const l = Voice.voices(s); trusted += l.filter(v => !v.once).length; months++; for (const v of l) assert(!/undefined|NaN/.test(v.title + v.text + v.id)); for (const a of Meet.agenda(s, 1)) if (a.free) assert.equal(a.bad.length, 0); Ord.settle(s); s = step(s); } }
  assert(trusted < own * 0.6, `${trusted} of ${own} in ${months}`);
});
test('orders and missed orders are kept apart for online and shops, also in months from older versions', () => {
  for (const seed of [4, 11]) { let s = grown(seed, 6); s.plan.reps = 3; let both = 0; for (let i = 0; i < 10; i++) { s.plan.make = Math.round(En.expected(s) * (i % 2 ? 0.6 : 1.2)); En.cleanPlan(s); s = step(s); const h = s.history.at(-1), x = Shp.split(h); assert.equal(x.web.want + x.shops.want, h.want - (h.bulk || 0)); assert.equal(x.web.missed + x.shops.missed, h.missed); assert(x.web.want - x.web.missed === h.online && x.shops.missed <= x.shops.want); if (x.shops.missed && x.web.missed) both++; const { web, ...old } = h, y = Shp.split(old); if (y.known) assert.deepEqual([y.web, y.shops], [x.web, x.shops]); assert(web >= 0); } }
});
import * as Lab from "../docs/lab.js";
import * as Cam from '../docs/campaigns.js';
import * as Post from '../docs/mail.js';
import * as Sa from '../docs/shares.js';import * as Af from '../docs/after.js';import * as Mn from '../docs/mna.js';
test('FP&A explains the month from the books, costs a wage and repeats nothing', () => {
  let s = newGame({ seed: 134, level: 'hard', setup: { place: 'factory', position: 'value', sales: 'both' } }); s.b.cash += 3e6; s.b.capital += 3e6; const letters = [], told = {}; let without = null;
  for (let i = 0; i < 30; i++) {
    s.plan.analyst = i >= 2; s.plan.managers = i > 12 ? { ceo: true, production: true } : {}; s.plan.ads = { social: 25000 + (i > 9 ? 30000 : 0), creators: 40000 }; if (i === 8) s.plan.price += 100; s.plan.workers = Math.max(2, Math.min(s.lines * 4, Math.ceil(En.expected(s) * 1.1 / En.output(s)))); En.cleanPlan(s); s.plan.make = i ? Math.max(0, Math.round(En.expected(s) * 1.1 - s.units)) : 300;
    if (i === 20) { const z = structuredClone(s), y = structuredClone(s); delete z.analyst; z.plan.analyst = false; const a = step(y), b = step(z); assert(b.b.cash - a.b.cash >= En.analystCost(s) * 0.99, 'the wage is paid'); assert.equal(a.history.at(-1).want, b.history.at(-1).want, 'and changes nothing else'); }
    s = step(s); Post.collect(s, () => []); const m = s.mail.find(x => x.k === 'an' && x.m === s.month); if (i < 3) { assert(!m); continue; } assert(m, String(i)); letters.push(m); assert(!/NaN|undefined|Infinity|null|should|recommend/.test(JSON.stringify(m)), JSON.stringify(m));
    assert(m.list.length <= Math.min(4, s.month - s.analyst.start)); for (const x of m.list) { assert(x.rows.length && x.l.length === 3); if (told[x.t]) assert(s.month - told[x.t] > 1, x.t); told[x.t] = s.month; }
    const parts = m.list.find(x => /^Profit (rose|fell)/.test(x.t)); if (parts) { const v = parts.rows.map(x => +x[1].replace('\u2212', '-').replace(/[^\d-]/g, '')), end = v.pop(); assert(Math.abs(v.reduce((a, x) => a + x, 0) - end) <= v.length + 1, 'the parts add up'); }
    if (En.has(s, 'ceo') && m.a) assert(!Post.list(s).some(x => x.an === m.id)); else if (En.has(s, 'ceo')) { assert(m.list.some(x => x.c)); const sum = Post.list(s).find(x => x.k === 'sum' && x.m === s.month); assert.equal(sum.an, m.id); assert.equal(m.c, 1); assert(!sum.parts.includes(m.id)); }
  }
  assert(letters.reduce((a, m) => a + m.list.length, 0) > letters.length); assert(!s.over);
  s.plan.analyst = false; const paid = step(s); assert(!paid.analyst && paid.history.at(-1).notes.some(n => /FP&A/.test(n))); const old = structuredClone(s); delete old.analyst; delete old.plan.analyst; assert(!step(old).analyst);
});
import * as Cap from '../docs/capital.js';
import * as Ads from '../docs/ads.js';
import * as Stock from '../docs/stock.js';
import * as Kn from '../docs/customers.js';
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
import * as Gr from '../docs/growth.js';import * as Rs from '../docs/research.js';import * as Hire from '../docs/hiring.js';import * as Coach from '../docs/coach.js';import * as Sf from '../docs/staff.js';import * as De from '../docs/deals.js';import * as B from '../docs/budget.js';import * as En from '../docs/engine.js';import {readFileSync} from 'node:fs';
const keys=Object.keys(B.LINES);
test('levels add up to net profit, and budget lines cover every account',()=>{
 assert.deepEqual(keys.flatMap(k=>B.LINES[k].of).concat('tax').sort(),[...PL].sort());
 for(const b of Object.keys(bots)){const s=play(b,11);for(const h of s.history){const x=B.actual(h.pl);
  assert.equal(x.sales,h.pl.revenue);assert.equal(x.l1,h.pl.gross);assert.equal(x.l2,h.pl.contribution);assert.equal(x.l3,h.pl.pretax);assert.equal(x.net,h.pl.net)}}});
test('budget months add up to the year, tax follows the engine, and it covers through December',()=>{
 for(const n of[0,1,5,11,12,17,24])for(const b of['careful','matcher','overmake']){const s=play(b,4,'easy',n);if(s.over)continue;const g=s.budgets[En.yearOf(s.month)];assert(g,b+n);
  const ms=B.months(g),t=B.total(g);assert.equal(ms.at(-1).m%12,11);assert.equal(t.sales,g.plan.sales);for(const k of keys)assert(Number.isInteger(t[k])&&(k==='sales'||t[k]<=0),k);
  assert.equal(t.net,t.l3+t.tax);assert(t.tax<=0||g.ytd>0);assert.equal(t.l3,t.sales+keys.slice(1).reduce((a,k)=>a+t[k],0))}});
test('a new budget holds facts only: today\'s fixed costs without a sales estimate, then last year\'s result',()=>{const s=newGame({seed:2}),g=s.budgets[1];assert.equal(g.plan.sales,0);assert.equal(g.plan.staff,s.workers*40000);assert(B.total(g).l3<0);let t=play('careful',3,'easy',12);const h=t.history.slice(0,12),y=t.budgets[2];assert(Math.abs(y.plan.sales-h.reduce((a,x)=>a+x.pl.revenue,0))<=5000);assert(Math.abs(y.plan.staff*12+h.reduce((a,x)=>a+x.pl.making+x.pl.idle,0))<=6000);t.budgets[2].plan.sales=5e6;t.history.length&&assert(B.newBudget(t).plan.sales!==5e6)});
test('refilling mid-year keeps the start month, follow-up respects it, room and judge agree',()=>{let s=play('careful',6,'easy',5);const g=s.budgets[1];assert.equal(B.newBudget(s).from,g.from);
 const f=B.follow(s,0,4);assert.equal(f.from,0);assert.equal(f.budget.sales,B.months(s.budgets[1]).slice(0,5).reduce((a,x)=>a+x.sales,0));
 const x={sales:1000,l1:719.6};assert.equal(B.judge(71.96,72).state,'met');assert.equal(B.judge(71.9,72).state,'close');assert.equal(B.judge(60,72).state,'missed');assert(B.room(x,'l1',72)<=0)});
test('reviews: one a year, growth from year two',()=>{const s=play('careful',3,'easy',36);assert.deepEqual(s.reviews.map(x=>[x.year,x.of]),[[1,6],[2,7],[3,7]]);assert.equal(s.reviews[1].sales,s.history.slice(12,24).reduce((a,h)=>a+h.pl.revenue,0))});
test('games saved by earlier versions still open, balance and can be played on',()=>{for(const f of['0.2','0.3','0.4','0.5','0.6','0.15']){const old=JSON.parse(readFileSync(new URL('./save-'+f+'.json',import.meta.url)));const before=old.history.map(h=>h.pl.net),cash=old.b.cash;const s=En.upgrade(old);
 assert.equal(s.b.cash,cash);s.history.forEach((h,i)=>{assert.equal(h.pl.net,before[i]);assert.equal(PL.reduce((a,k)=>a+h.pl[k],0),before[i]);assert(!('cogs' in h.pl))});assert(s.budgets[En.yearOf(s.month)]);const t=step(step(s));assert(balances(t.b));assert(t.stockLabour>=0&&t.stockLabour<=t.b.inventory);assert(!JSON.stringify(t).includes('null,"net'))}});
import * as S from '../docs/strategy.js';
test('dividends are paid, come out of earned profits only, and never empty the account',()=>{let paid=0;for(let i=0;i<40;i++){const s=play('rich',i*3+1,'easy');paid+=s.paidOut;assert.equal(s.paidOut,-s.history.reduce((a,h)=>a+h.cf.dividend,0));
 for(const h of s.history)if(h.cf.dividend){assert.equal(h.m%12,0);assert(-h.cf.dividend<=h.open.retained);assert(-h.cf.dividend<=h.open.cash)}}assert(paid>0)});
test('only the bank stops a loan, and any solidity target can be played',()=>{const s=newGame({seed:1});s.want.solidity=60;const c=En.loanCaps(s);assert(c.own<c.bank);s.plan.loan=5e6;const h=step(s,{noise:false}).history[0];assert.equal(h.b.loan,c.bank);for(const t of[0,100]){let g=newGame({seed:2,level:'easy'});g.want.solidity=t;g.strategy.dividend=100;for(let i=0;i<30&&!g.over;i++){bots.onlineOnly(g);g=step(g);assert(balances(g.b))}assert(g.paidOut>0);assert(g.b.retained>=-1||g.history.at(-1).pl.net<0)}});
test('payment terms decide when shops pay',()=>{for(const[t,n]of[['now',0],['30',1],['60',2]]){let s=newGame({seed:2});s.strategy.terms=t;for(let i=0;i<4;i++){s=step(s);s.offer=null;s.news=null}const h=s.history,sum=n?h.slice(-n).reduce((a,x)=>a+x.pl.wholesale,0):0;assert.equal(h.at(-1).b.receivables,sum)}});
test('better delivery and service raise satisfaction',()=>{const run=st=>{let s=newGame({seed:2,level:'easy'});Object.assign(s.strategy,st);for(let i=0;i<8;i++){bots.matcher(s);s=step(s)}return s.sat};assert(run({delivery:'express',service:'desk'})>run({})+10);assert(run({delivery:'slow'})<run({}))});
import * as Setup from '../docs/setup.js';import {COMPANY as Co} from '../docs/company.js';
test('every setup starts balanced, can be played, and its vision can be followed',()=>{for(const v of Setup.VISIONS)for(const p of Co.setup.position)for(const w of Co.setup.sales)for(const m of Co.setup.money){
 let s=newGame({seed:5,level:'easy',setup:{vision:v.id,position:p.id,sales:w.id,money:m.id}});assert(balances(s.b));assert(s.b.capital>0&&s.b.cash>0);assert(s.plan.make>=0&&s.plan.make<=En.capacity(s));
 for(const k in s.want)assert(s.want[k]>0&&s.want[k]<100,k);
 for(let i=0;i<14&&!s.over;i++){for(const a of Setup.progress(s))assert(a.part>=0&&a.part<=1&&a.text&&!/NaN|undefined/.test(a.text),a.text);bots.matcher(s);s=step(s);assert(balances(s.b))}}});
import * as M from '../docs/rivals.js';
test('rivals keep sound books, stay within limits, and shares add up to the whole market',()=>{let closed=0,back=0,sale=0;for(const b of['careful','basic','premium','rich','matcher'])for(let i=0;i<12;i++){let s=newGame({seed:i*77+1,level:'easy'});
 while(s.month<60&&!s.over){bots[b](s);if(i%4===0&&s.month===20){const v=s.rivals.list[i/4];v.lines=1;v.b.loan=M.MAX_LOAN;v.b.cash=-1500000}s=step(s);assert(!s.rivals.list.find(v=>v.id==='holm').sale);const t=M.table(s),p=M.pressure(s);assert(Math.abs(t.reduce((a,x)=>a+x.share,0)-100)<.01);assert(p.factor>.25&&p.factor<=1.9,p.factor);assert(Math.abs(p.parts.reduce((a,x)=>a+x.effect,0)-(p.factor-1)*100)<.1);
  assert.equal(s.history.at(-1).market.rank,t.filter(x=>x.rev>s.history.at(-1).pl.revenue).length+1);
  for(const v of s.rivals.list){assert(v.price>=500&&v.price<=Math.max(1900,1900*s.history.at(-1).unit.prices+10),`${b} ${i} ${s.month} ${v.id} ${v.price}`);assert(v.b.inventory>=0&&v.b.equipment>=0&&v.units>=0&&v.b.loan>=0&&v.b.loan<=M.MAX_LOAN);for(const k in v.b)assert(Number.isInteger(v.b[k]),k+v.b[k]);assert(v.moves.length<=12&&v.hist.length<=24);closed+=v.closed===1;sale+=!!v.sale;back+=v.moves.some(x=>x.text.includes('new owners'))}}}
 assert(closed>0&&back>0&&sale>0,[closed,back,sale].join())});
test('a rival\'s cash moves by its profit, investments, loans and stock only',()=>{let s=newGame({seed:4,level:'easy'});for(let i=0;i<30;i++){bots.careful(s);const old=structuredClone(s.rivals.list);if(s.over)break;s=step(s);s.rivals.list.forEach((v,j)=>{const o=old[j];if(!o||v.closed||o.closed)return;const eq=x=>x.b.cash+x.b.inventory+x.b.equipment-x.b.loan,d=eq(v)-eq(o)-v.hist.at(-1).net;
 const known=[0,-150000,-1000000,-1150000,-250000,-400000];assert(known.some(k=>Math.abs(d-k)<2),v.id+' '+d)})}});
test('a stronger rival takes orders, similar shoes most, and a closed one gives them back',()=>{const f=(id,ch)=>{const s=newGame({seed:1});Object.assign(s.rivals.list.find(v=>v.id===id),ch);return M.pressure(s).factor},n=f('neon',{});
 assert(f('neon',{sale:2})<n);assert(f('neon',{sale:2})<f('holm',{sale:2}));assert(f('midtown',{closed:1})>n)});
test('competitors change their price at most every six months, except with news',()=>{
 let t=newGame({seed:8,level:'easy'});for(let i=0;i<40&&!t.over;i++){bots.careful(t);t=step(t);for(const v of t.rivals.list){const c=v.moves.filter(m=>/price from/.test(m.text)&&!/as costs went up/.test(m.text)).map(m=>m.m);c.slice(1).forEach((m,j)=>assert(c[j]-m>=6||v.moves.some(x=>/new model|new owners/.test(x.text)&&x.m>=m&&x.m<=c[j])))}}});
test('risk and market position hold together',()=>{const ids=new Set(),lv=new Set();for(const b of['idle','matcher','careful','allads','rich'])for(let i=0;i<4;i++){let s=newGame({seed:i*77+1,level:i%2?'easy':'normal'});lv.add(S.risk(s).level);assert.equal(M.position(s),null);
 while(s.month<48&&!s.over){bots[b](s);s=step(s);const p=M.position(s),x=S.risk(s);ids.add(p.id);lv.add(x.level);assert(Number.isFinite(p.lead)&&Number.isFinite(p.cash));assert.equal(p.growth!==null,s.month>=18);assert.equal(p.lead>=1,['star','cow'].includes(p.id));for(const k of['solid','months','safety'])assert(Number.isFinite(x[k]),k);
  const l=s.history.slice(-3),pre=l.reduce((a,h)=>a+h.pl.pretax,0);assert.equal(x.safety<0,pre<0)}}
 assert.equal(ids.size,4);assert.equal(lv.size,3)});
import * as I from '../docs/insights.js';import * as R from '../docs/reports.js';import {readFileSync as rd} from 'node:fs';
test('findings and what works read only closed months and always make sense',()=>{const seen=new Set();for(const b in bots)for(let i=0;i<6;i++){let s=newGame({seed:i*77+1,level:i%2?'easy':'normal',setup:{position:['low','value','premium'][i%3],sales:['online','both','shops'][i%3],money:'mix'}});assert.deepEqual(I.findings(s),[]);
 while(s.month<30&&!s.over){bots[b](s);s=step(s);const c=JSON.stringify(s);for(const n of[1,6,12]){const f=I.findings(s,n);assert.equal(new Set(f.map(x=>x.id)).size,f.length);for(const x of f){seen.add(x.id);assert(Number.isFinite(x.weight));assert(!/NaN|undefined|Infinity|null/.test(JSON.stringify([x.title,x.text,x.figures,x.links])),x.text);assert(x.links.length)}assert(!/NaN|undefined/.test(JSON.stringify(I.works(s,n))))}assert.equal(JSON.stringify(s),c)}}
 for(let i=0;i<8;i++){let s=newGame({seed:i,level:'easy'});while(s.month<12&&!s.over){bots.careful(s);s.plan.promo=s.month%2?'sale':'none';s=step(s);for(const f of I.findings(s))seen.add(f.id)}}
 for(const k of['overdraft','breakeven','idle','missed','stock','price','ads','team','promo','rivals','model','sat','interest','cash'])assert(seen.has(k),k);
 assert(!/E\.forecast|forecast\(|E\.demand|project\(/.test(rd(new URL('../docs/app.js',import.meta.url),'utf8')))});
test('the reports add up group by group, in annual report order',()=>{for(const b of['careful','overmake','rich','random'])for(let i=0;i<5;i++){const s=play(b,i*7+2,'easy',30);for(const m of s.history){const h=R.withYear(m,s.history),v=k=>R.valueOf(h,k),add=g=>g.slice(0,-1).reduce((a,k)=>a+v(k),0);
 for(const g of R.balanceRows)if(g.length>1)assert.equal(add(g),v(g.at(-1)),g.at(-1));assert.equal(v('assets'),v('debts'));assert.equal(v('pretax')+v('wear')+v('cf_tax'),v('before'));assert.equal(v('before')+v('dInventory')+v('dReceivables')+v('dPayables'),v('operating'));assert.equal(add(R.paidRows[0]),v('operating'));assert.equal(add(R.cashRows[2]),v('financing'));assert.equal(v('open')+v('change'),v('close'));assert.equal(v('ebit')+v('interest'),v('pretax'));assert(v('cash')>=0&&v('overdraft')>=0)}
 const y=R.withYear(s.history.at(-1),s.history),t=En.sum(s.history.slice(-(s.history.length%12||12)));assert.equal(R.valueOf(t,'operating')+R.valueOf(t,'investing')+R.valueOf(t,'financing'),t.b.cash-t.open.cash);assert(y)}});
test('a price below material and delivery is explained as a loss on every pair',()=>{let s=newGame({seed:3,level:'easy',setup:{position:'premium',sales:'online'}});s.plan.price=300;s.plan.make=500;s=step(s);const f=I.findings(s);assert(f.some(x=>x.id==='pair'));assert(!f.some(x=>x.id==='breakeven'))});
test('a new company has empty shelves and nothing planned, so the first month starts with production',()=>{for(const level of['easy','normal','hard'])for(const position of['low','value','premium']){let s=newGame({seed:5,level,setup:{position}});assert.equal(s.units,0);assert.equal(s.b.inventory,0);assert.equal(s.stockLabour,0);assert.equal(s.plan.make,0);assert(s.want.l1>0&&s.want.l1<100);
 const a=step(structuredClone(s)).history[0];assert.equal(a.sold,0);assert(a.missed>0);const f=I.findings({...step(structuredClone(s))}).map(x=>x.id);assert(f.includes('missed')&&f.includes('breakeven')&&f.includes('idle'));s.plan.make=300;assert(step(s).history[0].sold>0)}});
import * as Fu from '../docs/further.js';
import * as St from '../docs/setup.js';
const start={online:400,shops:120,price:1300,workers:3,reps:2,channels:['social','community'],service:'desk'};
test('the first budget: costs shared by the pairs give the lowest price, and that price leaves neither profit nor loss',()=>{for(const position of['low','value','premium'])for(const sales of['online','both','shops'])for(const online of[60,300,900]){const s=newGame({seed:3,setup:{position,sales,start:{online,shops:200}}}),e=s.estimate,x=St.calc(s,e.online,e.shops);
 assert.equal(e.shops,sales==='online'?0:200);assert.equal(x.fixed,I.fixedCosts(s).reduce((a,y)=>a+y[1],0));const y=St.at(x,x.lowest);assert(y.profit>=-x.pairs&&y.profit<=x.pairs*2,String(y.profit));assert(St.at(x,x.lowest-3).profit<0);
 if(s.plan.price<2500){assert(s.plan.price>=x.lowest&&s.plan.price<x.lowest+10);const p=St.at(x,s.plan.price);assert(p.even<=x.pairs);const t=B.total(s.budgets[1]);assert(Math.abs(t.l3/12-p.profit)<=p.revenue*0.0002+20,`${t.l3/12} ${p.profit}`);assert.equal(t.sales,p.revenue*12)}}});
test('the choices in the first budget are the plan the company starts with, and a restart keeps them',()=>{const s=newGame({seed:3,setup:{position:'value',sales:'both',start}});assert.equal(s.plan.price,1300);assert.equal(s.held.price,1300);assert.equal(s.workers,3);assert.equal(s.plan.workers,3);assert.equal(s.reps,2);assert.deepEqual(s.plan.ads,{social:25000,community:35000});assert.equal(s.strategy.service,'desk');assert.equal(s.plan.make,0);
 const t=newGame({seed:9,setup:{vision:s.vision,...s.setup}});assert.deepEqual(t.estimate,s.estimate);assert.deepEqual(t.budgets,s.budgets);assert.deepEqual(start.channels,['social','community']);
 const n=newGame({seed:3,setup:{position:'value',sales:'both'}});assert.equal(t.want.l1,s.want.l1);for(const k of['l1','l2'])assert(Math.abs(n.want[k]-s.want[k])<=2);
 const yr=Array.from({length:12},(_,m)=>B.expected(s,m));assert(Math.abs(yr.reduce((a,x)=>a+x,0)-520*12)<=6);assert(yr[11]>yr[0]);assert.equal(B.expected(s,12),null);assert.equal(B.expected(n,0),null)});
test('too high an estimate is explained afterwards, without looking ahead',()=>{let s=newGame({seed:3,setup:{position:'value',sales:'online',start:{online:1500,shops:0,price:1200}}});assert.deepEqual(I.findings(s),[]);for(let i=0;i<4;i++){s.plan.make=300;s=step(s);const f=I.findings(s);assert(f.some(x=>x.id==='estimate'));assert(!f.some(x=>x.id==='budget'));assert(!/NaN|undefined|Infinity/.test(JSON.stringify(f)))}
 let t=newGame({seed:3,setup:{position:'value',sales:'online',start:{online:100,shops:0,price:990}}});t.plan.make=300;t=step(t);assert(!I.findings(t).some(x=>x.id==='estimate'))});
test('managers: none at the start, a salary and an effect from the month after, notice pay when they leave',()=>{const make=o=>newGame({seed:3,level:'easy',setup:{position:'value',sales:'both'},...o});let a=make(),b=make();assert.deepEqual(a.managers,{});const cost=s=>I.fixedCosts(s).reduce((x,y)=>x+y[1],0);
 a.strategy.bonus=b.strategy.bonus=0;b.plan.managers={cfo:true,production:true,sales:true};a.plan.make=b.plan.make=500;a=step(a);b=step(b);assert.equal(a.history[0].pl.admin,b.history[0].pl.admin);assert.equal(a.history[0].b.cash,b.history[0].b.cash);
 assert.equal(En.capacity(b),560);for(const p of Object.values(b.people.list)){p.start=null;delete p.n}assert.equal(cost(b)-cost(a),108000-Math.round(a.b.loan*En.rate(a)/12)+Math.round(b.b.loan*En.rate(b)/12));assert(En.rate(b)<En.rate(a));assert.equal(En.capacity(a),500);assert.equal(En.capacity(b),600);assert(En.materialCost(b)<En.materialCost(a));assert(En.demand(b).wholesale>En.demand(a).wholesale);assert(Math.abs(En.demand(b).online/En.demand(a).online-1)<.02);
 a.plan.make=b.plan.make=500;const c=step(b),d=step(a);assert.equal(d.history[1].pl.admin-c.history[1].pl.admin,108000);c.plan.managers={};const e=step(c);assert.equal(e.history[2].pl.other-(c.history[1].pl.other),-108000);assert.deepEqual(e.managers,{})});
test('a company saved before managers existed keeps its finance person and its costs',()=>{const s=En.upgrade(JSON.parse(rd(new URL('./save-0.6.json',import.meta.url))));assert.deepEqual(s.managers,{cfo:true});const c=Object.fromEntries(I.fixedCosts(s));assert.equal(c.Managers+c['Office and bookkeeping'],95000+7000*Math.max(0,s.workers+s.reps+({self:0,desk:1,personal:3})[s.strategy.service]-4))});
test('staff and lines chosen before the start: more lines are paid from the starting cash',()=>{const mk=o=>newGame({seed:3,setup:{position:'value',sales:'online',start:{online:900,shops:0,...o}}}),a=mk({}),b=mk({workers:5,lines:3});assert.equal(a.lines,1);assert.equal(b.lines,3);assert.equal(b.workers,5);assert.equal(En.capacity(b),1250);assert.equal(a.b.cash-b.b.cash,900000);assert.equal(b.b.equipment-a.b.equipment,900000);assert.equal(a.b.capital,b.b.capital);
 assert.equal(b.b.cash+b.b.equipment,b.b.capital+b.b.loan);assert.equal(b.lineAssets.length,3);const c=Object.fromEntries(I.fixedCosts(b));assert.equal(c['Production lines, rent'],45000);assert.equal(newGame({seed:1,setup:b.setup}).b.cash,b.b.cash);b.plan.make=800;const n=step(b).history[0];assert.equal(n.b.cash+n.b.receivables+n.b.inventory+n.b.equipment,n.b.capital+n.b.retained+n.b.loan+n.b.payables+n.b.taxDebt)});

import {newer,brief} from '../docs/update.js';
test('one version number everywhere, and versions compare as numbers',()=>{const f=p=>rd(new URL(p,import.meta.url),'utf8'),v=JSON.parse(f('../docs/version.json')).version;assert.equal(v,JSON.parse(f('../package.json')).version);assert.equal(v,f('../docs/app.js').match(/VERSION = '(.+?)'/)[1]);assert(newer('0.14.0','0.9.9')&&newer('1.0.0','0.99.0')&&!newer('0.14.0','0.14.0')&&!newer('0.9.0','0.14.0'))});

test('a company saved in the middle of a month on the clock opens at the start of that month, and following the orders sets the next month',()=>{const old=JSON.parse(readFileSync(new URL('./save-0.15.json',import.meta.url))),cash=old.b.cash;assert(old.clock.part>0);let s=En.upgrade(old);assert(!s.clock);assert.equal(s.plan.follow,false);assert.equal(s.notice,'follow');s.managers={production:true};s.plan.managers={production:true};s.plan.follow=true;assert.equal(s.month,3);assert.equal(s.b.cash,cash);assert.equal(s.history.length,3);
 for(let i=0;i<5;i++){s=step(s);const h=s.history.at(-1);assert(balances(s.b));assert(h.want>0);assert.equal(s.plan.make,En.followed(s))}assert.equal(s.history[3].cf.loan,50000);assert.equal(s.history[3].price,1200)});

test('a start from home: goods are paid for the month after, but cost of goods follows the sale', () => {
  let s = newGame({ seed: 5, setup: { place: 'home', position: 'value' } });
  assert.equal(s.b.equipment + s.b.loan + s.workers + s.reps + s.lines, 0); assert.equal(s.b.cash, Co.home.cash.normal);
  s.plan.make = 60; const price = En.materialCost(s);
  s = step(s); const h = s.history.at(-1);
  assert.equal(h.cf.toSuppliers || 0, 0); assert.equal(h.b.payables, 60 * price);
  assert.ok(h.sold > 0); assert.equal(Math.round(-h.pl.material), h.sold * price); assert.equal(h.b.inventory, (60 - h.sold) * price);
  for (const k of ['making', 'idle', 'rent', 'lineRent', 'depreciation', 'salesStaff']) assert.equal(h.pl[k] || 0, 0, k);
  s.plan.make = 0; s = step(s); assert.equal(-s.history.at(-1).cf.toSuppliers, 60 * price);
});
test('home can grow into a warehouse and own production, and the balance sheet always balances', () => {
  let s = newGame({ seed: 5, setup: { place: 'home', position: 'value' } }); s.b.cash += 2e6; s.b.capital += 2e6;
  const go = f => { f(s.plan); s = step(s); const b = s.b, h = s.history.at(-1); assert.ok(Math.abs(b.cash + b.receivables + b.inventory + b.equipment - b.payables - b.taxDebt - b.loan - En.equity(s)) < 1); return h; };
  go(p => { p.make = 60; p.workers = 3; p.reps = 2; p.lines = 1; }); assert.equal(s.workers + s.reps + s.lines, 0);
  go(p => { p.place = 'store'; p.make = 999; p.reps = 1; }); assert.equal(s.place, 'store'); assert.equal(s.reps, 1); assert.equal(s.history.at(-1).units + s.history.at(-1).sold, Co.places[0].room);
  go(p => { p.place = 'factory'; p.workers = 2; p.make = 100; }); assert.equal(s.lines, 1); assert.equal(s.workers, 2);
  const h = go(p => { p.make = 400; }); assert.equal(h.made, 400); assert.ok(h.pl.rent < 0);
  const deal = En.sale(s, 1), eq = En.equity(s), back = go(p => { p.place = 'store'; p.make = 50; }); assert.equal(s.place, 'store'); assert.equal(s.lines + s.plan.workers + s.lineAssets.length + s.b.equipment, 0); assert.equal(s.workers, 2); assert.equal(back.cf.equipment, deal.price); assert.equal(back.pl.disposal, deal.price - deal.book); assert.equal(En.equity(s), eq + back.pl.net);
  const next = go(p => { p.make = 40; }); assert.equal(next.pl.lineRent + next.pl.depreciation, 0); assert.equal(next.pl.idle, -2 * Co.worker.wage); assert.equal(s.workers, 2); for (let i = 0; i < 2; i++) go(p => { p.make = 40; }); assert.equal(s.workers, 0); // three months of notice without anything to make
});
test('EBITDA, EBIT and EBT add up in every month, and a company from before them keeps its net profit and its budget', () => {
  const old = JSON.parse(readFileSync(new URL('./save-0.17.json', import.meta.url))), s = En.upgrade(structuredClone(old));
  s.history.forEach((h, i) => {
    const p = h.pl, q = old.history[i].pl; assert.equal(p.net, q.net); assert.equal(p.contribution, q.contribution - q.depreciation);
    assert.equal(p.ebitda + p.depreciation, p.ebit); assert.equal(p.ebit + p.interest, p.pretax); assert.equal(p.pretax + p.tax, p.net);
    const x = B.actual(p); assert.equal(x.ebitda, p.ebitda); assert.equal(x.ebit, p.ebit); assert.equal(x.l3, p.pretax);
  });
  for (const y in s.budgets) { const a = old.budgets[y].plan, b = s.budgets[y].plan; assert.equal(b.lines + b.wear, a.lines); assert(b.wear > 0); assert(Number.isFinite(B.total(s.budgets[y]).ebitda)); }
  assert(En.balances(step(s).history.at(-1).b));
});
test('happy customers return and unhappy ones leave, and every buyer is counted once', () => {
  const run = st => { let s = newGame({ seed: 3, setup: { place: 'factory', position: 'value' } }); s.b.cash += 9e6; s.b.capital += 9e6; for (let i = 0; i < 24; i++) { Object.assign(s.strategy, st); s.plan.workers = 3; s.plan.make = 750; const had = Kn.size(s.customers); s = step(s); const h = s.history.at(-1); assert.equal(h.base, had + h.online - h.again - h.lost); assert(h.again <= h.online && h.again >= 0 && h.lost >= 0); } return s; };
  const good = run({ delivery: 'express', service: 'personal' }), bad = run({ delivery: 'slow', service: 'self' });
  assert(good.customers.ready > bad.customers.ready * 1.3); assert(good.history.at(-1).again > bad.history.at(-1).again * 1.3); assert.equal(good.history[0].again, 0);
});
test('a company from before customers were counted gets a base from its own history', () => {
  const old = JSON.parse(readFileSync(new URL('./save-0.17.json', import.meta.url))), s = En.upgrade(structuredClone(old)), all = old.history.reduce((a, h) => a + h.online, 0);
  assert(Kn.size(s.customers) > 100 && Kn.size(s.customers) < all); assert(step(s).history.at(-1).again > 0);
});
test('the production manager sets the pairs from last month, for bought and made pairs, and the player can take over', () => {
  for (const place of ['store', 'factory']) {
    let s = newGame({ seed: 5, level: 'easy', setup: { place: place === 'store' ? 'home' : 'factory', position: 'value', sales: 'both' } });
    if (place === 'store') { s.plan.place = 'store'; s.b.cash += 5e5; s.b.capital += 5e5; s.plan.make = 100; s = step(s); }
    s.plan.make = 200; s.plan.follow = true;
    s = step(s); assert.equal(s.plan.follow, false); assert.equal(s.plan.make, Math.min(200, En.capacity(s))); // nobody hired: the number stays
    const wage = En.role(s, 'production').wage, before = En.materialCost(s);
    assert.equal(En.role(s, 'production').name, place === 'store' ? 'Purchasing manager' : 'Production manager');
    s.plan.managers.production = true; s = step(s);
    assert.equal(s.plan.follow, true); assert.equal(s.plan.make, En.followed(s)); assert.equal(En.managerCost(s), wage); assert(place === 'store' && !En.large(s) || En.materialCost(s) < before || s.materials.factor !== 1);
    s.plan.follow = false; s.plan.make = 40; s = step(s);
    assert.equal(s.plan.follow, false); assert.equal(s.plan.make, 40); // taken over: the manager stays out of it
    s.plan.follow = true; s.plan.managers.production = false; s = step(s);
    assert.equal(s.plan.follow, false); assert(balances(s.b));
  }
});
test('the inventory adds up in pairs: opening stock, plus what came in, less what was sold', () => {
  for (const file of ['0.2', '0.6', '0.17']) {
    let s = En.upgrade(JSON.parse(readFileSync(new URL(`./save-${file}.json`, import.meta.url)))); for (let i = 0; i < 4 && !s.over; i++) s = step(s);
    const [x] = Stock.items(s); assert.equal(x.units, s.units);
    x.months.forEach((f, i) => { assert.equal(f.open + f.made - f.sold, f.left); assert.equal(f.online + f.shops, f.sold); assert(f.open >= 0); if (i) assert.equal(f.open, x.months[i - 1].left); });
  }
  assert.equal(Stock.days([{ open: 100, left: 100, sold: 50 }]), 60); assert.equal(Stock.days([{ open: 1, left: 1, sold: 0 }]), null);
});
test('ad spend: zero gives nothing, more gives less for each krona, and the orders add up with online sales', () => {
  const run = (ads, sat = 60) => { const s = newGame({ seed: 4, level: 'easy', setup: { position: 'value', sales: 'online' } }); s.sat = sat; s.plan.ads = ads; s.plan.make = 500; return step(s).history[0]; };
  const none = Ads.sum([run({})]); assert.equal(none.spend, 0); assert.equal(none.clicks, 0); assert.equal(none.orders, 0); assert.equal(none.roas, null);
  const few = Ads.sum([run({ social: 10000 })]), many = Ads.sum([run({ social: 100000 })]);
  assert(many.clicks > few.clicks); assert(many.cpc > few.cpc); assert(many.roas < few.roas);
  assert(Ads.sum([run({ social: 25000 }, 90)]).rate > Ads.sum([run({ social: 25000 }, 20)]).rate);
  const h = run({ social: 25000, creators: 55000, outdoor: 110000 }); assert.equal(Ads.sum([h]).spend, -h.pl.marketing); assert(Ads.sum([h]).orders <= h.online - h.again); assert.equal(Ads.sum([h], 'outdoor').clicks, 0);
  assert.equal(Ads.share([{ orders: 10 }, { orders: 20 }], 60, 31).reduce((a, x) => a + x.orders, 0), 16);
  const old = JSON.parse(readFileSync(new URL('./save-0.17.json', import.meta.url))), up = En.upgrade(structuredClone(old));
  assert.equal(Ads.total(up.plan.ads), old.plan.channels.reduce((a, id) => a + ({ social: 25000, creators: 55000, outdoor: 110000, community: 35000, tiny: 6000 }[id] || 0), 0)); assert.equal(up.plan.channels, undefined);
});
test('large orders and the trade fair follow how the company is doing, and vary', () => {
  const noticed = Co.noticed, offers = (want, brand) => { const out = []; for (let seed = 1; seed < 160; seed++) { let s = newGame({ seed, level: 'easy' }); s.b.cash += 1e7; s.b.capital += 1e7; s.plan.make = 500; Co.noticed = { months: 0, pairs: 0, brand: 0, aware: 0 }; for (let i = 0; i < 3; i++) s = step(s); s.offer = null; s.lastOffer = null; for (const h of s.history) h.want = want; s.brand = brand; s.plan.make = 0; s.history.at(-1).want = want; const t = step(s); if (t.offer?.id === 'bulk') out.push(t.offer); } return out; };
  const avg = a => a.reduce((x, o) => x + o.units, 0) / a.length, small = offers(60, 30), big = offers(900, 80);
  assert(small.length > 5 && big.length > 5); assert(avg(big) > avg(small) * 3, `${avg(big)} ${avg(small)}`); assert(new Set(big.map(o => o.units)).size > 4); assert(Math.max(...big.map(o => o.units)) > 900); Co.noticed = noticed;
  // Nobody large writes to a company that few have heard of
  let early = 0, late = 0; for (let seed = 1; seed < 60; seed++) { let s = newGame({ seed, level: 'easy' }); s.stores = { list: { sonjas: { at: 'deal', m: 0, price: 600, units: 15, wait: 1, back: false, only: false, months: 99, until: 99, short: 0, sold: 0, rev: 0 } } }; s.b.cash += 1e7; s.b.capital += 1e7; s.plan.ads = { social: 100000 }; for (let i = 0; i < 20; i++) { s.plan.fill = 'agent'; s.plan.make = 1000; s = step(s); if (s.offer?.id === 'bulk') s.month < 9 ? early++ : late++; } } assert.equal(early, 0); assert(late > 5, late);
});
test('cost of capital: debt is cheaper at first and dearer in the end, and the advice keeps within the bank and the interest cover', () => {
  let seen = 0;
  for (const file of ['0.2', '0.6', '0.15', '0.17']) for (const loan of [0, 300000, 900000]) {
    const s = En.upgrade(JSON.parse(readFileSync(new URL(`./save-${file}.json`, import.meta.url)))); s.b.cash += loan - s.b.loan; s.b.loan = loan; if (En.equity(s) <= 0) { assert.equal(Cap.advice(s), null); continue; }
    const x = Cap.advice(s), c = x.curve; seen++;
    for (let i = 1; i < c.length; i++) assert(c[i].owner > c[i - 1].owner); // more debt, more risk for the owner
    if (x.saves) { assert(c[10].total < c[0].total); assert(c[70].total > c[35].total); }
    for (const y of [x.low, x.high]) assert(!y.p || y.loan <= En.loanCaps(s).bank && y.interest * 3 <= Math.max(0, x.ebit) + 1);
    if (x.act === 'borrow') assert(x.move > 0 && s.b.loan + x.move <= En.loanCaps(s).bank + 10000 && x.next.total <= x.now.total);
    if (x.act === 'repay') assert(x.move < 0 && s.b.loan + x.move >= 0 && s.b.cash + x.move >= x.bills);
    const ways = Cap.sources(s); assert.equal(ways.length, 4); assert(ways.find(w => w.id === 'invoices').rate > ways.find(w => w.id === 'overdraft').rate);
  }
  assert(seen > 5);
});
test('the marketing manager divides the budget from past results, gets more from each krona, and leaves it when you take over', () => {
  let s = newGame({ seed: 8, level: 'easy', setup: { position: 'value', sales: 'online' } }); s.b.cash += 5e6; s.b.capital += 5e6;
  s.plan.ads = { social: 60000, creators: 60000 }; s.plan.make = 500; const alone = Ads.traffic(s.plan.ads)[0].clicks;
  s.plan.managers.marketing = true; s = step(s); assert.equal(s.plan.adsBy, true); assert.equal(s.plan.adTotal, 120000);
  for (let i = 0; i < 6; i++) { assert.equal(Ads.total(s.plan.ads), 120000); s.plan.make = 500; s = step(s); assert.equal(-s.history.at(-1).pl.marketing, 120000); }
  assert(Ads.traffic({ social: 60000 }, En.adPower(s))[0].clicks > alone);
  for (const total of [0, 5000, 45000, 200000, 400000]) assert.equal(Ads.total(Ads.divide(s, total)), total);
  const h = s.history.at(-1), better = structuredClone(s); for (const x of better.history) for (const a of x.ads || []) if (a.id === 'creators') a.orders = a.orders * 5 + 40; assert(Ads.divide(better, 120000).creators > Ads.divide(s, 120000).creators);
  s.plan.adsBy = false; s.plan.ads = { social: 10000 }; s = step(s); assert.deepEqual(s.plan.ads, { social: 10000 });
  s.plan.adsBy = true; s.plan.managers.marketing = false; s = step(s); assert.equal(s.plan.adsBy, false); assert(balances(s.b)); assert(h.ads.length);
  for (const x of Ads.advice(s, String, m => 'm' + m)) assert(x.t && x.sub && !/NaN|undefined/.test(x.t + x.sub));
});
test('averages of the ads are weighed by spend, not a mean of the months', () => {
  const m = (spend, orders) => ({ shelf: 1000, ads: [{ id: 'social', spend, views: 0, clicks: spend / 10, orders }] }), t = Ads.sum([m(10000, 40), m(90000, 90)]);
  assert.equal(t.roas, 1.3); assert.equal(t.cpc, 10); assert.equal(t.rate, 1.3);
});
import * as Eco from '../docs/economics.js';import {TERMS} from '../docs/terms.js';
test('price elasticity is measured from your own price changes, and comes out near what the model uses',()=>{
 for(const [from,to] of [[900,1100],[1100,900]]){let s=newGame({seed:4,level:'easy',setup:{position:'value',sales:'online'}});s.b.cash+=9e6;s.b.capital+=9e6;s.plan.price=from;s.held={price:from,quality:s.plan.quality,until:0};
  for(let i=0;i<9;i++){s.plan.make=600;if(i===6)s.plan.price=to;assert.equal(Eco.elasticities(s).length,i>6?1:0);s=step(s,{noise:false})}
  const x=Eco.elasticities(s)[0];assert.equal(x.from,from);assert.equal(x.to,to);assert(x.e>0.8&&x.e<4,`elasticity ${x.e}`)}});
test('economic figures agree with the books',()=>{
 for(const b in bots){const s=play(b,77);if(!s.history.length)continue;const c=Eco.costs(s),r=Eco.returns(s),l=s.history.slice(-3),sum=k=>l.reduce((a,h)=>a+h.pl[k],0);
  assert(Math.abs(c.left-c.fixed-sum('ebit'))<1e-6);if(c.sold)assert(Math.abs(c.average-c.unitFixed-c.unitVariable)<1e-6);
  const v=S.risk(s).roe;if(v===null)assert.equal(r.roe,null);else assert(Math.abs(v-r.roe)<1e-9);
  if(r.parts)assert(Math.abs(r.parts.margin*r.parts.turnover*r.parts.lever-r.roe)<1e-6);
  for(const h of s.history){const x=Eco.balance(h);assert.equal(x.supply-x.left,x.demand-x.missed)}
  for(const n of [1,3,12])for(const f of I.findings(s,n)){assert(!/NaN|undefined/.test(JSON.stringify(f)));}}
 for(const k in TERMS)assert(TERMS[k].endsWith('.'))});

test('stock and new pairs fit in the storage together, everywhere, and too much stock is kept but not added to',()=>{
 let s=newGame({seed:5,level:'easy',setup:{place:'home',position:'value',sales:'online'}});s.plan.price=2400;s.plan.ads={};
 for(let i=0;i<8;i++){s.plan.make=120;s=step(s);assert(s.units<=En.storage(s));assert(s.plan.make<=En.space(s));}
 assert(s.history.some(h=>h.notes.some(n=>/pairs you chose fit|Nothing more fits/.test(n))));
 s.units=600;s.b.inventory+=300000;s.b.capital+=300000;s.plan.make=120;const n=step(s);assert.equal(n.history.at(-1).made,0);assert(n.units>400);assert(balances(n.b));
 for(const b in bots)for(const h of play(b,12).history)assert(h.units+h.sold<=1000+1000*h.lines+1,b)});
import * as Adv from '../docs/advice.js';
test('offers are both good and bad, the books balance when you take them, and only the right manager gives advice', () => {
  const seen = {}, kinds = {}, from = Co.volume.from, noticed = Co.noticed; Co.noticed = { months: 2, pairs: 20, brand: 0, aware: 0 }; Co.volume.from = 1; // also for this small company, to see every kind of offer
  for (const place of ['home', 'factory']) for (let seed = 1; seed < 45; seed++) {
    let s = newGame({ seed, level: 'easy', setup: { place, position: 'value', sales: place === 'home' ? 'online' : 'both' } }); s.b.cash += 2e6; s.b.capital += 2e6; if (place === 'home') s.plan.place = 'store'; s.plan.make = 110; s.plan.ads = { social: 60000 };
    for (let i = 0; i < 14; i++) {
      if (i === 1) s.plan.managers = { cfo: true, production: true, sales: true };
      if (s.offer) {
        const a = Adv.advise(s), id = s.offer.id; kinds[id] = true;
        if (i > 2) { assert(a, id); (seen[id] ??= new Set()).add(a.yes); assert(!/NaN|undefined|Infinity/.test(JSON.stringify(a))); }
        const none = structuredClone(s); none.managers = {}; assert.equal(Adv.advise(none), null);
        s.accepted = true; if (s.plan.follow) s.plan.make = En.followed(s);
      }
      s = step(s); const h = s.history.at(-1); assert(balances(s.b)); assert.equal(CF.reduce((a, k) => a + h.cf[k], 0), h.b.cash - h.open.cash); assert(h.units + h.sold <= En.storage({ ...h, plan: {} }) + 1); assert.equal(s.accepted, false);
    }
  }
  Co.volume.from = from; Co.noticed = noticed; assert(kinds.fair); for (const id of ['bulk', 'surplus', 'prepay', 'machine']) { assert(kinds[id], id); assert.equal(seen[id].size, 2, `${id} is always the same answer`); }
});
test('an accepted offer changes the number of pairs for one month only, and a minimum you have no room for is still paid', () => {
  let s = newGame({ seed: 5, level: 'easy', setup: { place: 'home', position: 'value', sales: 'online' } }); for (let i = 0; i < 2; i++) { s.plan.make = 40; s = step(s); }
  s.units = 0; s.b.capital -= s.b.inventory; s.b.inventory = 0; s.plan.make = 150; En.cleanPlan(s); assert.equal(s.plan.make, 120);
  s.offer = { id: 'surplus', units: 50, price: 400, was: 120 }; s.accepted = true; En.cleanPlan(s); assert.equal(s.plan.make, 70); s.offer.set = 70; const a = step(s); assert.equal(a.history.at(-1).made, 120); assert.equal(a.plan.make, Math.min(120, En.space(a)));
  s.offer = { id: 'prepay', cut: 0.1, months: 3, min: 300 }; const b = step(s); assert.equal(b.history.at(-1).made, 120); assert(b.history.at(-1).pl.other < 0); assert(balances(b.b));
});
test('the marketing manager\u2019s budget does better than hardly any ads', () => {
  const run = follow => { let sum = 0; for (let k = 0; k < 8; k++) { let s = newGame({ seed: k * 13 + 5, level: 'normal', setup: { place: 'factory', position: 'value', sales: 'online' } }); s.b.cash += 1e6; s.b.capital += 1e6; s.plan.ads = { social: 20000 }; s.plan.workers = 3; s.plan.make = 500;
    for (let i = 0; i < 24 && !s.over; i++) { if (i === 1) s.plan.managers = { marketing: true, production: true }; const b = Adv.adBudget(s); if (follow && b) { assert(b.to >= 0 && b.title && b.why); s.plan.ads = Ads.divide(s, s.plan.adTotal = b.to); } s = step(s); } sum += En.equity(s); } return sum; };
  assert(run(true) > run(false));
});
test('the sales manager weighs a trade fair against its cost and against orders you already miss', () => {
  const s = newGame({ seed: 5, level: 'easy' }); let x = s; x.plan.managers = { sales: true }; x.plan.reps = 3; for (let i = 0; i < 3; i++) { x.plan.make = 500; x = step(x); }
  for (const h of x.history) { h.missed = 0; h.wholesale = 120; } x.retailers = 10; x.b.cash = 3e6; const say = cost => { x.offer = { id: 'fair', cost, retailers: 6 }; return Adv.advise(x).yes; };
  assert.equal(say(5000), true); assert.equal(say(900000), false); for (const h of x.history) h.missed = 400; assert.equal(say(5000), false);
});
import * as Eco2 from '../docs/economy.js';import * as Voice from '../docs/voices.js';
test('the business cycle has uneven phases, moves premium more than basic, and old saves start in ordinary times', () => {
  const lengths = new Set(); let low = 0, high = 0;
  for (let k = 0; k < 40; k++) { const e = Eco2.start(k * 7 + 1); assert(Math.abs(e.level) < 0.3); let p = e.phase, n = 0; for (let m = 0; m < 60; m++) { Eco2.pass(e, m); n++; assert(e.level >= -1 && e.level <= 1); if (e.phase !== p) { lengths.add(n); p = e.phase; n = 0; } if (e.level < -0.4) low++; if (e.level > 0.4) high++; } assert(e.hist.length <= 60); }
  assert(lengths.size > 8 && low > 100 && high > 100);
  const at = level => ({ eco: { level, slow: level, hist: [] } }); assert(Eco2.lift(at(-1), 'premium') < Eco2.lift(at(-1), 'standard')); assert(Eco2.lift(at(-1), 'basic') > 1); assert(Eco2.strict(at(-1)) > 1); assert(Eco2.interest(at(-1)) < 0); assert(Eco2.failing(at(-1)) > Eco2.failing(at(1)));
  for (const f of ['0.2', '0.6', '0.15', '0.17']) { let s = En.upgrade(JSON.parse(readFileSync(new URL(`./save-${f}.json`, import.meta.url)))); assert(Math.abs(s.eco.level) < 0.3); assert.deepEqual(s.heard, {}); for (let i = 0; i < 3 && !s.over; i++) { s = step(s); assert(balances(s.b)); } }
});
test('the manager who sets the pairs counts on the season, not only on last month', () => {
  const s = newGame({ seed: 5, level: 'easy' }); let x = s; for (let i = 0; i < 2; i++) { x.plan.make = 500; x = step(x); } // February is closed, March is next
  assert(En.expected(x) > x.history.at(-1).want * 1.05); x.history.at(-1).m = 11; assert(En.expected(x, 12) < x.history.at(-1).want * 0.8);
});
test('managers speak up about new things once, and only when they are employed', () => {
  let s = newGame({ seed: 9, level: 'easy' }); s.help = 'normal'; s.b.cash += 1e6; s.b.capital += 1e6; for (let i = 0; i < 4; i++) { s.plan.make = 100; s = step(s); }
  assert.equal(Voice.voices(s).length, 0); s.managers = { production: true, sales: true, marketing: true, cfo: true };
  const all = Voice.voices(s); assert(all.some(x => /^production-(out|grow)/.test(x.id)), all.map(x => x.id).join()); for (const x of all) assert(x.title && x.text && x.link.length === 2 && !/NaN|undefined/.test(JSON.stringify(x)));
  const at = all.find(x => x.id.startsWith('production-')).area; assert(Voice.news(s, at).length); Voice.hear(s, at); Voice.hear(s, at); assert.equal(Voice.news(s, at).length, 0); assert(Voice.shown(s, at).length); s.month++; assert.equal(Voice.shown(s, at).length, 0);
});
test('every decision a finding or a manager points to has a link in the app', () => {
  const app = readFileSync(new URL('../docs/app.js', import.meta.url), 'utf8'), src = readFileSync(new URL('../docs/insights.js', import.meta.url), 'utf8');
  const used = new Set([...src.matchAll(/\[((?:'[a-z]+'(?:, )?)+)\]\)/g)].flatMap(m => m[1].match(/[a-z]+/g))); assert(used.size > 10);
  for (const k of used) assert(new RegExp(`[ {.]${k}(: \\(\\) =>| = \\(\\) =>) ?\\(\\{ a:`).test(app), k);
});
import * as Meet from '../docs/meeting.js';
test('every employed manager has a point in the meeting, only about their own part, and in line with the dots', () => {
  let s = newGame({ seed: 9, level: 'easy' }); assert.equal(Meet.agenda(s).length, 0); s.b.cash += 2e6; s.b.capital += 2e6; const all = ['cfo', 'production', 'sales', 'marketing'], split = new Set(); let calm = 0;
  for (let i = 0; i < 30 && !s.over; i++) {
    s.plan.make = i % 9 < 5 ? 500 : 200; s.plan.ads = { social: 40000 }; s = step(s); assert.equal(Meet.agenda({ ...s, managers: {} }).length, 0); assert.equal(Meet.differ({ ...s, managers: {} }).length, 0);
    for (const on of [all, ['marketing'], ['production', 'sales'], ['cfo']]) {
      const x = { ...s, managers: Object.fromEntries(on.map(k => [k, true])) }, list = Meet.agenda(x, i % 2 ? 1 : 3); assert.deepEqual(list.map(y => y.id).sort(), [...on].sort());
      for (const y of list) { assert(y.state.length > 20); assert(y.good.length <= 2 && y.asks.every(v => v.who === y.id && v.link[0] !== 'meeting')); if (!y.bad.length && !y.asks.length) calm++; for (const b of y.bad) assert(!y.asks.some(v => Meet.same(b.id, v.id))); }
      const ids = list.flatMap(y => y.bad.map(b => b.id)); assert.equal(new Set(ids).size, ids.length); if (!on.includes('cfo')) assert(!ids.some(k => ['cash', 'interest', 'breakeven', 'budget', 'pair', 'overdraft'].includes(k)));
      for (const d of Meet.differ(x)) { split.add(d.id); assert(d.sides.every(y => on.includes(y.who) && y.text)); assert.notEqual(d.sides[0].who, d.sides[1].who); }
      assert(!/NaN|undefined|Infinity/.test(JSON.stringify([list, Meet.differ(x)])));
    }
    Voice.heardAll(s, Voice.voices(s)); assert.equal(Voice.news(s).length, 0);
  }
  assert(calm > 0);
});
import * as Ord from '../docs/orders.js';
test('mad managers act within their own area, can be undone, and report the month after', () => {
  const area = { cfo: ['loan', 'dividend', 'lines', 'insure'], production: ['drop', 'supplier', 'fill', 'workers', 'temps_workers', 'lines', 'follow', 'buffer', 'place'], sales: ['reps', 'temps_reps', 'terms', 'price', 'model', 'service', 'delivery', 'promo'], marketing: ['ads', 'camp_tv', 'camp_sponsor', 'camp_collab', 'promo', 'model', 'service', 'watch'] }, used = new Set(); let better = 0, worse = 0, held = 0;
  for (let k = 0; k < 24; k++) {
    let s = newGame({ seed: k * 7 + 2, level: ['easy', 'normal', 'hard'][k % 3], setup: { place: k % 2 ? 'factory' : 'home', position: 'value', sales: k % 2 ? 'both' : 'online' } }); if (!(k % 2)) s.plan.place = 'store'; s.b.cash += k % 4 * 5e5; s.b.capital += k % 4 * 5e5; s.plan.make = 200; s.plan.ads = { social: 30000 };
    for (let i = 0; i < 26 && !s.over; i++) {
      if (i === 1) s.plan.managers = k % 5 === 4 ? { sales: true, production: true } : { cfo: true, production: true, sales: true, marketing: true };
      if (i > 2) {
        const rep = Ord.report(s); if (i > 3 && s.orders?.m === s.month - 1 && s.orders.done.length) assert(rep.by.length); for (const w of rep?.by || []) { if (w.proof) { assert(w.proof.from !== undefined); w.proof.better ? better++ : worse++; } } assert(!/NaN|undefined|Infinity/.test(JSON.stringify(rep) || '')); Ord.told(s);
        const before = JSON.stringify([s.plan, s.strategy]), copy = structuredClone(s); Ord.mad(copy); for (const x of copy.orders.done) assert.notEqual(x.from, x.to); Ord.undo(copy); assert.equal(JSON.stringify([copy.plan, copy.strategy]), before, copy.orders.keep);
        const o = Ord.mad(s); assert.equal(Ord.mad(s), o); for (const x of o.done) { used.add(x.key); assert(s.managers[x.who] && area[x.who].includes(x.key), x.key + ' ' + x.who + ' ' + !!s.managers[x.who]); assert(x.why && !/NaN|undefined/.test(x.why + Ord.KEYS[x.key].show(x.to))); } held += o.held.length; assert.deepEqual(En.cleanPlan(structuredClone(s)).plan, s.plan);
        if (i === 9) s.plan.reps = 5; Ord.settle(s);
      }
      s = step(s); assert(balances(s.b));
    }
  }
  assert(used.size >= 8, [...used].join()); assert(better > 20 && worse > 20 && held > 5, [better, worse, held].join());
});
test('at the limit the manager suggests the next step with the sums, and tells a season from a lasting need', () => {
  let s = newGame({ seed: 5, level: 'easy', setup: { place: 'home', position: 'value' } }); s.b.cash += 2e6; s.b.capital += 2e6; s.plan.place = 'store'; s = step(s); s.plan.managers = { production: true, cfo: true }; s = step(s); s.plan.follow = true;
  const at = (want, k = 1) => { const x = structuredClone(s); x.month = 24; x.units = 0; x.history = [0, 1, 2].map(i => ({ ...structuredClone(s.history.at(-1)), m: 21 + i, place: 'store', can: 800, made: 800, sold: Math.min(800, want[i]), online: Math.min(800, want[i]), wholesale: 0, missed: Math.max(0, want[i] - 800), want: want[i], bulk: 0, pl: { ...s.history.at(-1).pl, revenue: 800 * 990 * k, online: 800 * 990 * k, material: -800 * 480, shipping: -800 * 65 } })); return x; };
  const season = m => Eco2.season(m), all = f => [21, 22, 23].map(f), g = Adv.growth(at(all(m => Math.round(1500 * season(m))))); assert.equal(g.kind, 'grow'); assert.equal(g.next.to, 'depot'); assert(g.gain > 0 && g.cfo && g.figures.length > 6);
  const big = at(all(m => Math.round(1500 * season(m)))); assert(Voice.voices(big).some(v => v.id === 'production-grow-grow')); Ord.mad(big); assert.equal(big.plan.place, 'depot'); const after = step(big); assert.equal(after.place, 'depot'); assert.equal(En.storage(after), 2500); assert(balances(after.b));
  assert.equal(Adv.growth(at(all(m => Math.round(740 * season(m))))).kind, 'season'); assert.equal(Adv.growth(at([300, 300, 300])), null); assert.equal(Adv.growth({ ...at([900, 900, 1200]), managers: {} }), null);
});
test('a production line sells for the price that was shown, outside EBITDA, and the used price falls faster than the books at first', () => {
  let s = newGame({ seed: 8, level: 'easy' }); s.b.cash += 3e6; s.b.capital += 3e6; s.plan.lines = 1; s.plan.make = 300; s = step(s); assert.equal(s.lines, 2);
  const old = s.lineAssets[0].left, deal = En.sale(s, 1); assert.deepEqual(deal.list, [0]); assert.equal(deal.book, old - 7500); s.plan.lines = -1; const plain = structuredClone(s); plain.plan.lines = 0;
  const a = step(s), b = step(plain), h = a.history.at(-1), k = b.history.at(-1); assert.equal(a.lines, 1); assert.equal(h.pl.ebitda, k.pl.ebitda); assert.equal(h.pl.disposal, deal.gain); assert.equal(h.cf.equipment, deal.price); assert.equal(h.pl.depreciation, k.pl.depreciation); assert(balances(a.b)); assert.equal(R.valueOf(h, 'change'), h.b.cash - h.open.cash); assert.equal(bridge(h).reduce((x, y) => x + y[1], 0), h.b.cash - h.open.cash);
  s.plan.lines = -5; En.cleanPlan(s); assert.equal(s.lines + s.plan.lines, 1); // the last one stays as long as you make the shoes
  const at = left => ({ left, monthly: 7500 }), eco = { eco: { level: 0, slow: 0, hist: [] } }; assert(En.usedPrice(eco, at(450000)) < 450000 * 0.8); assert(En.usedPrice(eco, at(20000)) > 20000); assert(En.usedPrice({ eco: { level: -1, slow: 0, hist: [] } }, at(300000)) < En.usedPrice(eco, at(300000)));
  const x = structuredClone(b); x.managers = { cfo: true }; for (const q of x.history) { q.lines = 2; q.want = q.sold = 300; q.missed = 0; } const v = Adv.lines(x); assert(v.idle && v.make > 0 && v.buy > 0); assert(Voice.voices(x).some(y => y.id === 'cfo-line'));
});
import * as Prop from '../docs/proposal.js';
test('the CFO proposes a budget with a reason for every line, a no changes it, and closed months keep the budget they had', () => {
  let s = newGame({ seed: 6, level: 'easy' }); assert.equal(Prop.due(s), null); s.b.cash += 2e6; s.b.capital += 2e6; for (let i = 0; i < 4; i++) { s.plan.make = 500; if (i === 2) s.plan.managers = { cfo: true }; s = step(s); }
  assert.equal(Prop.due(s).why, 'first'); const x = Prop.propose(s), before = JSON.stringify(s.budgets), told = new Set(x.lines.map(l => l.k)); assert.equal(JSON.stringify(s.budgets), before);
  for (const k of keys) { assert(Number.isFinite(x.b.plan[k]), k); if (x.b.plan[k]) assert(told.has(k), k); } assert.equal(x.months, 8); assert(!/NaN|undefined/.test(JSON.stringify([x.lines, x.need, x.asks, x.wants])));
  const up = Prop.propose(s, ['more']); assert(up.asks[0].includes('can\u2019t make more') && up.total.sales === x.total.sales); assert(Prop.propose({ ...s, plan: { ...s.plan, workers: 9, lines: 2 } }, ['more']).total.sales > Prop.propose({ ...s, plan: { ...s.plan, workers: 9, lines: 2 } }).total.sales); { const w = { ...s, plan: { ...s.plan, workers: 9, lines: 2 } }; assert(Prop.propose(w, ['less', 'less', 'less', 'less']).total.sales < Prop.propose(w).total.sales); }; assert(Prop.propose(s, ['costs']).b.plan.ads < x.b.plan.ads); const m = Prop.propose(s, ['margin']); assert(B.margin(m.total.l1, m.total.sales) > B.margin(x.total.l1, x.total.sales)); assert(m.changes.length); assert(!Prop.propose(s, ['more', 'more', 'costs', 'margin']).more);
  const no = structuredClone(s); Prop.answer(no, 'no'); assert.equal(JSON.stringify(no.budgets), before); assert.equal(Prop.due(no), null);
  const old = B.months(s.budgets[1]).slice(0, 4).reduce((a, y) => a + y.ads, 0); Prop.answer(s, 'yes'); assert.equal(Prop.due(s), null); s = step(s); const f = B.follow(s, 0, 4); assert.equal(f.from, 0); assert.equal(f.budget.ads, old - x.b.plan.ads);
  const again = Prop.propose(s); assert.equal(again.b.past.from, 4); Prop.answer(s, 'own'); assert.equal(B.whole(s.budgets[1]).length, 12); Prop.answer(s, 'yes'); assert.equal(B.whole(s.budgets[1]).length, 12);
  while (s.month < 12) { s.plan.make = 500; s = step(s); } assert.equal(Prop.due(s).why, 'year'); assert.equal(Prop.propose(s).months, 12); assert.equal(Prop.propose(s).b.past, undefined);
});
test('every reason why cash moved has words for both directions', () => { let s = newGame({ seed: 3, level: 'easy' }); s = step(s); const src = readFileSync(new URL('../docs/reports.js', import.meta.url), 'utf8'); for (const [name] of bridge(s.history[0]).slice(1)) assert(src.includes(`'${name}': [`) || src.includes(`${name}: [`), name); });
import * as Cash from '../docs/cash.js';
test('spare cash is counted after a buffer and bills, uses are ranked, and an extra dividend only takes earlier profits', () => {
  let s = newGame({ seed: 6, level: 'easy' }); s.managers = { cfo: true }; s.plan.managers = { cfo: true }; s.b.cash += 6e6; s.b.capital += 6e6; for (let i = 0; i < 13; i++) { s.plan.make = 500; s = step(s); }
  const x = Cash.advice(s); assert(x.much && x.spare > 3e6); assert.equal(x.spare, Math.floor((x.cash - x.keep) / 10000) * 10000); assert(x.uses.length && x.uses.every(u => u.title && u.cost > 0 && !/NaN|undefined/.test(u.text))); assert(x.uses.every((u, i, l) => !i || (l[i - 1].back ?? 0) >= (u.back ?? 0))); assert(Voice.voices(s).some(v => v.id === 'cfo-spare'));
  assert.equal(Cash.advice({ ...s, managers: {} }), null); s.b.retained += 1e6; s.b.capital -= 1e6; const free = S.free(s); assert(free > 0); s.plan.payout = 1e9; En.cleanPlan(s); assert(s.plan.payout <= free); const pay = s.plan.payout, t = step(s); assert.equal(t.history.at(-1).cf.dividend, -pay); assert.equal(t.plan.payout, 0); assert(balances(t.b)); assert.equal(R.valueOf(t.history.at(-1), 'change'), t.history.at(-1).b.cash - t.history.at(-1).open.cash);
  const y = newGame({ seed: 6, level: 'easy' }); y.plan.payout = 50000; assert.equal(step(y).history[0].cf.dividend, 0);
});
import * as Dl from '../docs/delta.js';
test('a change is a percentage only where it means something, and higher costs are not good', () => {
  const t = (...a) => Dl.change(...a);
  assert.equal(t(110, 100).text, '+10%'); assert.equal(t(95, 100).text, '\u22125.0%'); assert.equal(t(95, 100).state, 'down'); assert.equal(t(110, 100, { good: -1 }).state, 'down'); assert.equal(t(100, 100).dir, 0);
  assert.equal(t(5000, -2000).text, '+7\u00a0000\u00a0kr'); assert.equal(t(-3000, 2000).pct, false); assert.equal(t(40, 0, { unit: 'pairs' }).text, '+40'); assert.equal(t(12.5, 10, { unit: 'points' }).text, '+2.5\u00a0pts'); assert.equal(t(1, null), null); assert.equal(t(1000.2, 1000).dir, 0);
  let s = newGame({ seed: 3 }); for (let i = 0; i < 14; i++) { s.plan.make = 300; s = step(s); }
  const h = s.history[13], b = Dl.before(s.history, h); assert.equal(b.month.m, 12); assert.equal(b.year.m, 1); assert.equal(Dl.before(s.history, s.history[0]).month, null); for (const f of Dl.FIGURES) assert(Dl.change(f.of(h), f.of(b.year), f));
});
import * as Pay from '../docs/pay.js'; import * as Bon from '../docs/bonus.js';
const books = s => { assert(balances(s.b)); for (const h of s.history) { const x = R.withYear(h, s.history); assert(balances(h.b)); assert.equal(R.valueOf(x, 'assets'), R.valueOf(x, 'debts')); assert.equal(R.valueOf(x, 'change'), h.b.cash - h.open.cash); assert.equal(En.bridge(h).reduce((a, y) => a + y[1], 0), h.b.cash - h.open.cash); } };
test('salaries are reviewed each January and prices follow, a little slower', () => {
  let s = newGame({ seed: 5, level: 'easy' }); s.b.cash += 9e6; s.b.capital += 9e6; const rival = s.rivals.list.find(v => v.id === 'holm').price, low = structuredClone(s); low.strategy.raise = -3; let l = low, left = 0;
  for (let i = 0; i < 37; i++) { s.plan.make = 450; l.plan.make = 450; if (i === 12) { assert.equal(Pay.own(s), 1); assert.equal(Pay.worker(s), 40000); } s = step(s); l = step(l); left += l.history.at(-1).notes.filter(x => /better paid/.test(x)).length; }
  assert(Pay.trade(s) > 1.04 && Pay.trade(s) < 1.15); assert.equal(Pay.own(s), Pay.trade(s)); assert(Pay.prices(s) < Pay.trade(s)); assert(Pay.worker(s) > 41000); assert.equal(Pay.worker(s) % 100, 0); assert(s.rivals.list.find(v => v.id === 'holm').price > rival); assert(En.materialCost(s) > 0 && En.placeOf(s).rent > 40000);
  assert(Pay.gap(l) < -5); assert(Pay.effort(l) < 1 && En.output(l) < En.output(s)); assert(left > 0); books(s); books(l);
});
test('a bonus follows the results, is a debt until January and never more than the cap', () => {
  let s = newGame({ seed: 5, level: 'easy' }); s.b.cash += 5e6; s.b.capital += 5e6; s.plan.managers = { cfo: true, production: true, sales: true, marketing: true }; s.strategy.bonusAll = true; for (let i = 0; i < 13; i++) { s.plan.make = 500; if (i === 5) s.strategy.bonus = 30; s = step(s); if (i === 5) assert.equal(s.bonus.rule.cap, 10); if (i === 11) { const b = s.bonus.last; assert.equal(b.rows.length, 5); assert.equal(b.total, s.b.bonusDebt); assert.equal(-s.history.reduce((a, h) => a + h.pl.bonus, 0), b.total); for (const x of b.rows) assert(x.amount >= 0 && x.amount <= x.most && x.parts.every(y => y.score >= 0 && y.score <= 1 && !/NaN|undefined/.test(y.value))); } }
  assert.equal(s.bonus.due, 0); assert.equal(s.bonus.rule.cap, 30); assert.equal(s.b.bonusDebt, Bon.standing(s).reduce((a, x) => a + x.amount, 0)); books(s);
  const t = structuredClone(s); t.plan.managers = {}; let u = step(t); u = step(u); assert(!u.bonus.base.cfo); books(u);
});
test('a game saved before pay reviews opens with today\u2019s salaries and no bonus', () => {
  let s = newGame({ seed: 5 }); for (let i = 0; i < 14; i++) { s.plan.make = 300; s = step(s); }
  const o = structuredClone(s); o.v = 15; delete o.pay; delete o.bonus; delete o.b.bonusDebt; for (const k of ['raise', 'bonus', 'bonusAll']) delete o.strategy[k]; for (const h of o.history) { delete h.pl.bonus; delete h.b.bonusDebt; delete h.open.bonusDebt; }
  o.b.retained += s.b.bonusDebt; const u = En.upgrade(o); assert.equal(u.strategy.bonus, 0); assert.equal(Pay.own(u), 1); assert.equal(step(u).history.at(-1).pl.bonus, 0); assert(balances(step(u).b));
});
test('the CFO says what growth takes, and can plan for it with the costs', () => {
  let s = newGame({ seed: 14, level: 'easy' }); s.managers = { cfo: true, production: true }; s.plan.managers = { cfo: true, production: true }; s.b.cash += 4e6; s.b.capital += 4e6; s.plan.ads = { social: 40000, community: 25000 }; s.plan.follow = true; for (let i = 0; i < 24; i++) { s.plan.price = 890; s = step(s); }
  s.want.growth = 25; const x = Prop.propose(s, []); assert(x.canGrow); assert(x.need.some(n => /what stops it/.test(n)) && x.need.some(n => /costs/.test(n))); assert(x.need.every(n => !/NaN|undefined|Infinity/.test(n)));
  const g = Prop.propose(s, ['grow']); assert(!g.canGrow); assert(g.total.sales > x.total.sales * 1.05); assert(g.changes.length); assert(g.b.plan.staff > x.b.plan.staff); assert(!/NaN|undefined/.test(JSON.stringify([g.lines, g.asks, g.changes, g.need])));
  assert.equal(En.dec(-0.04), '0.0'); assert.equal(En.dec(-0.06), '\u22120.1');
});
import * as P from '../docs/people.js';
const team = { cfo: true, production: true, sales: true, marketing: true };
test('candidates differ, start slowly, cost what they say, and leave with notice', () => {
  let s = newGame({ seed: 9, level: 'easy' }); const names = new Set(); for (const { id } of Co.managers) { const l = P.candidates(s, id); assert.deepEqual(l.map(x => P.kind(x.t)), ['cautious', 'balanced', 'bold']); assert.equal(new Set(l.map(x => x.k)).size, 3); l.forEach(x => names.add(x.name)); assert.deepEqual(l, P.candidates(s, id)); } assert.equal(names.size, 15);
  s.strategy.bonus = 0; s.b.cash += 5e6; s.b.capital += 5e6; const pick = P.candidates(s, 'marketing')[2]; s.people.picks.marketing = pick; s.plan.managers.marketing = true; s = step(s); const p = P.get(s, 'marketing'); assert.equal(p.name, pick.name); assert.equal(En.role(s, 'marketing').wage, En.wageOf(newGame({ seed: 9 }), 'marketing', pick)); assert.equal(P.skill(s, 'marketing'), pick.k * 0.6); assert.notEqual(P.candidates(s, 'marketing')[0].name, P.candidates(newGame({ seed: 9 }), 'marketing')[0].name);
  for (let i = 0; i < 13; i++) { s.plan.make = 400; s = step(s); } assert.equal(P.skill(s, 'marketing'), pick.k); assert.equal(P.notice(s, 'marketing'), 6); const w = En.role(s, 'marketing').wage;
  const out = structuredClone(s), swap = structuredClone(s); out.plan.managers.marketing = false; swap.people.picks.marketing = P.candidates(s, 'marketing')[0]; const a = step(out), b = step(swap), c = step(s); assert.equal(c.history.at(-1).pl.other - a.history.at(-1).pl.other, 6 * w); assert.equal(c.history.at(-1).pl.other - b.history.at(-1).pl.other, 6 * w); assert(!P.get(a, 'marketing')); assert.notEqual(P.get(b, 'marketing').name, p.name); assert(b.managers.marketing); assert(balances(a.b) && balances(b.b));
});
test('styles change with losses and shouting, and change what managers want', () => {
  let s = newGame({ seed: 9, level: 'easy' }); s.b.cash += 9e6; s.b.capital += 9e6; s.plan.managers = { ...team }; s = step(s); s.plan.make = 0; P.get(s, 'cfo').t = 0.5; for (let i = 0; i < 9; i++) { s.plan.follow = false; s.plan.make = 0; s = step(s); }
  assert.equal(P.kindOf(s, 'cfo'), 'cautious'); assert(Voice.voices(s).length); const t = structuredClone(s); P.get(t, 'cfo').t = 0.7; assert(Cash.buffer(t).keep < Cash.buffer(s).keep); P.get(t, 'production').t = 0.7; assert.equal(En.extra(t), En.extra(s));
  s = newGame({ seed: 9, level: 'easy' }); s.b.cash += 9e6; s.b.capital += 9e6; s.plan.managers = { ...team }; s.plan.make = 400; s = step(s); s.plan.make = 400; s = step(s); const was = P.style(s, 'sales'); Ord.mad(s); assert.equal(P.style(s, 'sales'), was); Ord.settle(s); assert(P.style(s, 'sales') < was);
});
test('free rein stays within the limit and the area, can be taken back, and is on the record', () => {
  const seen = new Set(); let logs = 0;
  for (let k = 0; k < 6; k++) { let s = newGame({ seed: k * 31 + 2, level: 'easy' }); s.b.cash += 4e6; s.b.capital += 4e6; s.plan.ads = { social: 40000, community: 20000 }; s.plan.make = 400;
    for (let i = 0; i < 30 && !s.over; i++) { if (i === 1) s.plan.managers = { ...team }; if (i === 2) s.people.rein = { marketing: 90000, production: k % 2 ? 100000 : 1e6, sales: 300000, cfo: 500000 };
      const lines = s.lines; Ord.settle(s); s = step(s); const o = Ord.rein(s); if (!o) continue; assert.equal(Ord.rein(s), null); assert(Ads.total(s.plan.ads) <= 90000 || !o.done.some(x => x.key === 'ads')); if (k % 2) assert(!o.done.some(x => x.key === 'lines' && x.to > x.from)); for (const x of o.done) { seen.add(x.key); assert.notEqual(x.from, x.to); }
      if (i === 12 && o.done.length) { const x = o.done[0], f = x.from; Ord.back(s, 0); if (x.key !== 'ads') assert.equal(Ord.KEYS[x.key].get(s), f); assert(P.get(s, x.who).rest[x.key] > s.month); }
      for (const { id } of Co.managers) for (const x of P.get(s, id)?.log || []) { logs++; const y = Judge.outcome(s, x); assert(!y || !y.v || Number.isInteger(y.v)); } }
    assert(balances(s.b)); }
  assert(seen.size >= 4, [...seen].join()); assert(logs > 20);
});
import * as Pr from '../docs/pricing.js';
import * as Ec from '../docs/economics.js';
test('the cost figures add up, and the price advice follows marginal cost and marginal revenue', () => {
  const seen = new Set();
  for (let k = 0; k < 12; k++) { let s = newGame({ seed: k * 13 + 5, level: 'easy', setup: { place: k % 2 ? 'home' : 'factory', position: ['low', 'value', 'premium'][k % 3], sales: k % 2 ? 'online' : 'both' } }); assert.equal(Pr.advice(s), null); s.b.cash += 2e6; s.b.capital += 2e6; if (k % 2) s.plan.place = 'store'; s.plan.price = k === 2 ? 300 : Math.round(s.plan.price * [0.6, 0.8, 1.3, 1][k % 4] / 10) * 10; s.plan.make = 200; s.plan.ads = { social: 30000 };
    for (let i = 0; i < 40 && !s.over; i++) { if (i === 1) s.plan.managers = { ...team }; if (i === 2) s.plan.follow = true; s = step(s); const x = Pr.advice(s); if (!x) continue; seen.add(x.by); const c = x.c;
      assert(Math.abs(c.atc - c.avc - c.afc) < 0.01); assert(Pr.atc(c, c.q * 2) < c.atc); const w = Pr.words(s, x); assert(!/NaN|undefined|Infinity|null/.test(w.title + w.why), w.why);
      if (x.act === 'raise') assert(x.to > s.plan.price); if (x.act === 'lower') { assert(x.to < s.plan.price); assert(x.mr > x.mc); } if (x.by === 'under') assert(c.price < c.avc); if (x.by === 'margin') assert(x.mr < x.mc);
      const o = structuredClone(s); if (Pr.wants(s, x)) { Ord.mad(o); s.plan.price = x.to; } } }
  for (const id of ['under', 'up', 'volume', 'margin', 'best', 'months']) assert(seen.has(id), id + ' ' + [...seen]);
});
test('the DuPont factors multiply to the return on equity already shown, and the changes add up', () => {
  let s = newGame({ seed: 8, level: 'easy' }); assert.equal(Ec.dupont(s), null); s.plan.make = 300; let moved = 0;
  for (let i = 0; i < 30; i++) { s.plan.make = 350; s = step(s); const d = Ec.dupont(s), x = Ec.returns(s); if (!d) continue; assert(Math.abs(d.now.margin * d.now.turnover * d.now.lever - x.roe) < 1e-6); assert(Math.abs(d.now.roa * d.now.lever - d.now.roe) < 1e-6);
    if (d.then) { moved++; assert(Math.abs(d.by.margin + d.by.turnover + d.by.lever - d.change) < 1e-6); } } assert(moved > 10);
});
import * as Ad from '../docs/advice.js';
test('the CFO and the managers count the same way on what can be paid for, and growth can mean own production', () => {
  const kinds = new Set(); let own = 0, loans = 0;
  for (const k of [...Array(14).keys(), 25, 27, 35]) { let s = newGame({ seed: k * 19 + 1, level: 'easy', setup: { place: k % 2 ? 'home' : 'factory', position: 'value', sales: 'online' } }); s.b.cash += k * 1e5; s.b.capital += k * 1e5; if (k % 2) s.plan.place = 'store'; s.plan.make = 250; s.plan.ads = { social: k > 6 ? 120000 : 60000, creators: k > 6 ? 80000 : 0, community: 20000 };
    for (let i = 0; i < 36 && !s.over; i++) { if (i === 1) s.plan.managers = { ...team }; if (i === 2) s.plan.follow = true; s = step(s); const g = Ad.growth(s); if (!g) continue; kinds.add(g.kind); assert(!/NaN|undefined|Infinity/.test(g.why + g.cfo + JSON.stringify(g.figures)));
      if (g.kind !== 'grow') continue; const x = structuredClone(s); if (g.own) own++; Ord.mad(x); const no = x.orders.held.find(y => y.key === g.next.key), yes = x.orders.done.find(y => y.key === g.next.key);
      if (g.cfo.startsWith('The money is there')) assert(!no || x.orders.done.length, g.cfo); if (/can.t pay/.test(g.cfo)) assert(!yes, g.cfo); if (yes && g.own) assert.equal(x.plan.lines, g.next.lines); if (x.orders.done.some(y => y.key === 'loan' && y.to > y.from)) loans++; if (yes && i % 4 === 0) s = x; } }
  assert(kinds.has('grow') && own && loans, JSON.stringify([[...kinds], own, loans]));
});
test('the marketing manager starts from the budget that is planned, and the CFO does not repay out of the buffer', () => {
  let s = newGame({ seed: 14, level: 'easy' }); s.b.cash += 4e6; s.b.capital += 4e6; s.plan.managers = { ...team }; s.plan.ads = { social: 30000 }; for (let i = 0; i < 6; i++) { s.plan.make = 600; s = step(s); }
  s.plan.ads = { social: 80000 }; let b = Ad.adBudget(s); if (['raise', 'keep'].includes(b.act) && b.to !== b.was) assert.equal(b.to, 80000); assert(!/Raise/.test(b.title));
  s.b.loan = 1e6; const c = Cap.advice(s), k = Cash.buffer(s); if (c?.move < 0) assert(s.b.cash + c.move >= k.keep - 1);
  s.workers = 2; s.lines = 2; for (const w of [1, 2, 3, 6]) { s.plan.workers = w; assert(Prop.propose(s, [])); }
});
import * as Ceo from '../docs/ceo.js';
test('the CEO picks what matters most, stays within the limit, and every decision can be taken back', () => {
  let nos = 0, splits = 0, followed = 0, ruled = 0;
  for (let k = 0; k < 8; k++) { let s = newGame({ seed: 14 + k, level: 'normal', setup: { place: 'factory', position: 'value', sales: 'both' } }); const own = [2.5e6, 1.5e6, 0.5e6, 0.6e6][k % 4]; s.b.cash += own; s.b.capital += own; s.plan.make = 300; s.plan.ads = { social: 40000 };
    for (let i = 0; i < 24 && !s.over; i++) { if (i === 1) s.plan.managers = { ...team, ceo: true }; if (i === 2) s.plan.follow = true; if (i === 12) s.people.rein.ceo = 200000; if (i > 2 && k % 2 && s.people.list.ceo) s.people.list.ceo.t = -1;
      if (i === 5) { assert(En.has(s, 'ceo')); assert(!Meet.agenda(s, 1).some(x => x.id === 'ceo')); }
      if (i > 2 && i < 12) { const h = Ceo.headline(s, 1); assert(h.title && h.text && !/NaN|undefined|Infinity/.test(h.title + h.text));
        const b = Ord.brief(s); for (const d of b.list) { assert(d.title && (d.no || d.why)); if (d.no) nos++; } splits += b.splits.length; for (const d of b.splits) assert(d.why && d.sides[d.side]);
        const j = b.list.findIndex(d => !d.no); if (j >= 0) { const was = JSON.stringify(s.plan); Ord.follow(s, j); if (JSON.stringify(s.plan) !== was) { followed++; const o = structuredClone(s); Ord.follow(o, j); assert.equal(Ord.stands(o, Ord.brief(o).list[j]), 'open', b.list[j].items[0].key); } } }
      Ord.settle(s); s = step(s); if (i >= 12) Ord.rein(s); if (i >= 12 && s.auto?.ceo) { ruled++; assert(s.auto.ceo.used <= 200000 + 1, String(s.auto.ceo.used)); assert(s.auto.ceo.yes <= Ceo.FOCUS); } } }
  assert(nos && splits && followed && ruled, JSON.stringify({ nos, splits, followed, ruled }));
});
import * as Pn from '../docs/planning.js';
test('the safety stock is what the owner set, the pairs follow the plans, and running out has a reason', () => {
  const out = { 0: 0, 10: 0, 20: 0 }; let limits = 0, more = 0;
  for (const b of [0, 10, 20]) for (let k = 0; k < 6; k++) { let s = newGame({ seed: k * 31 + 7, level: 'easy', setup: { place: 'factory', position: 'value', sales: 'both' } }); s.b.cash += 5e6; s.b.capital += 5e6; s.lines = 6; s.workers = s.plan.workers = 18; s.plan.make = 900; s.strategy.buffer = b;
    for (let i = 0; i < 30; i++) { if (i === 1) s.plan.managers.production = true; if (i > 2) { s.people.list.production.t = -0.8; assert.equal(En.extra(s), b);
        const x = En.followed(s), y = structuredClone(s); y.plan.ads = { social: 100000 }; assert(En.followed(y) >= x); { y.plan.price = Math.round(y.plan.price * 1.2 / 10) * 10; y.plan.ads = s.plan.ads; assert(En.followed(y) <= x); } }
      if (i === 24) { s.workers = s.plan.workers = 2; } { const n = Math.max(0, 1e6 - s.b.cash); s.b.cash += n; s.b.capital += n; } s = step(s); const h = s.history.at(-1), w = Pn.why(h); if (i > 4 && i < 24 && h.missed) out[b]++; if (w) { assert(!/NaN|undefined/.test(w.text), w.text); if (w.id === 'staff') limits++; if (w.id === 'more') more++; } } }
  assert(out[0] > out[10] && out[10] > out[20], JSON.stringify(out)); assert(limits && more);
});
import * as Mk from '../docs/markets.js';
import * as Ld from '../docs/lands.js';
test('other countries: the books balance, the figures add up, stock is shared, and one can leave', () => {
  let shared = 0, left = 0, seen = new Set();
  for (let k = 0; k < 4; k++) { const id = Co.markets[k].id; let s = newGame({ seed: k * 41 + 9, level: 'easy', setup: { place: 'factory', position: 'value', sales: 'both' } }); s.b.cash += 9e7; s.b.capital += 9e7; s.lines = 5; s.workers = s.plan.workers = 14; s.plan.ads = { social: 40000 }; s.plan.make = 1500;
    s.plan.enter = id; s = step(s); assert.equal(Mk.list(s).length, 1); assert.equal(s.plan.enter, null); assert(s.history[0].pl.officeAbroad < 0); s.plan.managers = { ...team }; s.plan.enter = id; En.cleanPlan(s); assert.equal(s.plan.enter, null);
    for (let i = 0; i < 26; i++) { const mk = Mk.get(s, id); if (mk && !mk.wait) { mk.agent = true; if (!mk.ads) mk.ads = Mk.firstAds(id); } if (i === 2) s.plan.follow = true; if (i > 10 && i < 14) { s.plan.follow = false; s.plan.make = 100; } if (i === 14) s.plan.follow = true; if (i === 22) s.plan.exit = id;
      for (const v of Voice.voices(s)) assert(!/NaN|undefined|Infinity/.test(v.title + v.text), v.text);
      Ord.rein(s); s = step(s); const h = s.history.at(-1), a = h.abroad || []; assert(balances(s.b), id); assert(s.b.inventory >= 0 && s.units >= 0 && s.stockLabour <= s.b.inventory);
      if (!a.length) continue; const x = a[0]; assert.equal(x.rev, h.pl.abroad); assert.equal(x.left, x.rev - x.goods - x.sent - x.duty - x.back - x.agent - x.adCost - x.office);
      assert.equal(Mk.home(h.pl).revenue, h.pl.online + h.pl.wholesale); assert(x.sold <= x.want); if (h.missed && x.missed) { shared++; assert(Math.abs(h.sold / h.want - x.sold / x.want) < 0.06, `${h.sold / h.want} ${x.sold / x.want}`); }
      if (Mk.get(s, id)) { const t = M.table(Mk.view(s, Mk.get(s, id))); assert(Math.abs(t.reduce((n, y) => n + y.share, 0) - 100) < 1e-6); } const m = Mk.byMarket([h]); assert.equal(m.reduce((n, y) => n + y.rev, 0), h.pl.revenue); assert.equal(Eco.balance(h).demand, h.want + x.want); seen.add(id); }
    assert.equal(Mk.list(s).length, 0); left += s.left.length; assert(!s.history.at(-1).abroad, JSON.stringify([s.left, s.month, s.history.at(-1).abroad]));
  }
  assert.equal(seen.size, 4); assert(shared); assert.equal(left, 4);
  const s = newGame({ seed: 3 }); s.v = 17; delete s.markets; delete s.world; const u = En.upgrade(s); assert(u.world.de && Array.isArray(u.markets)); u.b.cash = 1000; u.plan.enter = 'us'; En.cleanPlan(u); assert.equal(u.plan.enter, null);
});

test('a large shortage is always brought up, by whoever there is, with a step as large as it calls for', () => {
  const start = (team, place = 'factory') => { let s = newGame({ seed: 7, level: 'easy', setup: { place, position: 'value', sales: 'both' } }); s.b.cash += 2e7; s.b.capital += 2e7; if (place === 'home') s.plan.place = 'store'; s.plan.make = 300; s = step(s); s.plan.managers = Object.fromEntries(team.map(x => [x, true])); s = step(s); s.awareness = 60; s.brand = 75; s.retailers = 120; s.plan.ads = { social: 200000 }; s.plan.make = En.capacity(s); s.plan.follow = team.includes('production'); s = step(s); s.retailers = 120; s.plan.make = En.capacity(s); return step(s); };
  for (const [team, who] of [[['production', 'cfo'], 'production'], [['ceo', 'sales'], 'ceo'], [['sales'], 'sales'], [['marketing'], 'marketing'], [['cfo'], 'cfo']]) {
    const s = start(team), g = Ad.growth(s), h = Mk.all(s.history.at(-1)); assert(h.missed > 2000); assert.equal(g.who, who); assert.equal(g.kind, 'grow'); assert(g.next.lines > 2 && g.next.staff > 6, g.next.name); assert(/would have contributed/.test(g.why) && g.large);
    const v = Voice.voices(s)[0]; assert(v.id === `${who}-grow-grow` || v.level >= 1); assert(!/NaN|undefined|Infinity/.test(g.title + g.why + g.cfo + JSON.stringify(g.figures)));
    // What is already on order counts, and what has just come does too
    const x = structuredClone(s); Ad.take(x, g); assert.equal(x.plan.lines, g.next.lines); const more = Ad.growth(x); assert(!more || more.kind !== 'grow' || more.next.add < g.next.add / 2); const y = step(x); assert.equal(y.lines, s.lines + g.next.lines); assert(balances(y.b));
    // Getting mad does the same thing, but only for the one in production or the CEO
    const z = structuredClone(s); Ord.mad(z); if (['production', 'ceo'].includes(who)) assert(z.plan.lines > 2 && z.orders.done.find(d => d.key === 'lines').who === who); else { assert.equal(z.plan.lines, 0); assert(z.orders.notes.some(n => n[0] === who && /isn\u2019t my area/.test(n[1]))); }
  }
  const big = start(['production', 'cfo']); assert.equal(Ad.growth({ ...big, managers: {} }), null);
  // Changed last month, and still far too small: it is said all the same
  const again = structuredClone(big); again.history.at(-1).lines = 0; again.history.at(-1).can = 1; assert.equal(Ad.growth(again).kind, 'grow');
  // Free rein stays inside the limit, takes the step that fits, and says so when none does
  const free = structuredClone(big); free.people.rein = { production: 1500000 }; Ord.rein(free); assert(free.plan.lines > 0 && free.plan.lines < Ad.growth(big).next.lines); assert(/you allow/.test(free.auto.done.find(d => d.key === 'lines').why));
  const poor = structuredClone(big); poor.people.rein = { production: 100000 }; Ord.rein(poor); assert.equal(poor.plan.lines, 0); assert(poor.auto.held.some(x => /you allow/.test(x.why))); { const v = Voice.voices(poor); assert(!v.some(x => x.id === 'production-grow-grow')); assert(v.some(x => /^production-ask-/.test(x.id)), JSON.stringify([v.map(x => x.id), poor.auto.held])); const i = poor.auto.held.findIndex(x => x.ask), { to: n, key } = poor.auto.held[i]; Ord.yes(poor, i); assert.equal(Ord.KEYS[key].get(poor), n); assert(poor.plan.workers > 0); assert(!Voice.voices(poor).some(x => /-ask-/.test(x.id))); assert(poor.auto.done.some(x => x.yes)); }
  // Too few pairs ordered, although there was room
  const few = structuredClone(big); few.plan.follow = false; const f = few.history.at(-1); Object.assign(f, { can: 9000, made: 3000 }); few.lines = 12; few.workers = few.plan.workers = 40; assert.equal(Ad.growth(few).kind, 'few'); assert(/wasn\u2019t the room/.test(Ad.growth(few).why));
  // From a supplier: own production large enough for the orders
  const own = Ad.growth(start(['production'], 'home')); assert(own.own && own.next.lines > 2, own.title);
});
test('ten lines fill a factory, and the next ones take another building', () => {
  let s = newGame({ seed: 4, level: 'easy' }); s.b.cash += 3e7; s.b.capital += 3e7; s.plan.lines = 9; s = step(s); assert.equal(s.lines, 10); const one = En.placeOf(s).rent, cash = En.linesCost(s, 4); assert.equal(cash, 4 * Co.line.cost + Co.hall.once);
  s.plan.lines = 4; s = step(s); assert(balances(s.b)); assert.equal(s.lines, 14); assert(En.placeOf(s).rent > one * 1.9); assert.equal(En.storage(s), 15000); s.plan.workers = 60; s = step(s); assert(En.makes(s) >= 11200); assert(balances(s.b));
  s.plan.lines = 99; En.cleanPlan(s); assert.equal(s.plan.lines, 10); s.lines = 58; s.plan.lines = 9; En.cleanPlan(s); assert.equal(s.plan.lines, 2);
});
test('every line has places for so many people, also for the managers, the budget and a company from before', () => {
  let s = newGame({ seed: 12, level: 'easy' }); s.b.cash += 2e7; s.b.capital += 2e7; const n = Co.line.seats, put = (k, v) => { s.plan[k] = v; En.cleanPlan(s); };
  put('workers', 9); assert.equal(s.plan.workers, n); put('lines', 1); put('workers', 9); assert.equal(s.plan.workers, 2 * n); put('lines', 0); assert.equal(s.plan.workers, n); // an order that is taken back takes its places with it
  put('workers', 1); assert.equal(s.plan.workers, 1); put('workers', 0); assert.equal(s.plan.workers, 0); put('lines', 2); put('workers', 11); s = step(s); assert.deepEqual([s.lines, s.workers], [3, 11]);
  // Selling: those who no longer fit leave, and stay if the line does
  put('lines', -1); assert.equal(s.plan.workers, 2 * n); assert.equal(s.plan.cut, 11); put('lines', -2); assert.equal(s.plan.workers, n); put('lines', 0); assert.equal(s.plan.workers, 11); assert(!s.plan.cut); put('lines', -1); s = step(s); assert.deepEqual([s.lines, s.workers, s.plan.workers, s.plan.cut], [2, 11, 8, undefined]); put('workers', 11); assert.equal(s.plan.workers, 8); for (let i = 0; i < 3; i++) s = step(s); assert.equal(s.workers, 8); assert(balances(s.b));
  // More people than places from before: they stay, nobody more is hired, and nobody new after that
  s.workers = s.plan.workers = 13; En.cleanPlan(s); assert.equal(s.plan.workers, 13); put('workers', 14); assert.equal(s.plan.workers, 13); put('workers', 12); s = step(s); assert.equal(s.workers, 13); s = step(s); put('workers', 13); assert.equal(s.plan.workers, 12); put('lines', 2); put('workers', 40); assert.equal(s.plan.workers, 4 * n);
  // Whatever the managers do or propose, there is a place for everyone
  let sold = 0; for (let k = 0; k < 8; k++) { let g = newGame({ seed: k * 23 + 2, level: 'easy', setup: { place: k % 3 ? 'factory' : 'home', position: 'value', sales: 'both' } }); g.b.cash += 5e6; g.b.capital += 5e6; if (!(k % 3)) g.plan.place = 'store'; g.plan.make = 300; g.plan.ads = { social: 150000 }; if (k % 3 === 1) g.plan.lines = 3;
    for (let i = 0; i < 24 && !g.over; i++) { if (i === 1) g.plan.managers = { ...team, ...(k % 2 ? { ceo: true } : {}) }; g.plan.follow = true; if (i < 9 && k < 5) { g.awareness = 60; g.retailers = 80; } Ord.mad(g); for (const x of g.orders?.done || []) if (x.with) sold++; assert(g.plan.workers <= En.seats(g) || g.plan.workers <= Sf.staying(g, 'workers')); Ord.settle(g); g = step(g); assert(Sf.staying(g, 'workers') <= g.lines * n, `${g.workers} ${g.lines}`); assert(balances(g.b));
      const p = Prop.propose(g); for (const c of p?.changes || []) assert(!/undefined|NaN/.test(c.text)); } }
  assert(sold >= 0);
});

test('every action in the app has a name of its own', () => {
  const src = readFileSync(new URL('../docs/app.js', import.meta.url), 'utf8'), at = src.indexOf('\nconst A = {'), body = src.slice(at, src.indexOf('\n};', at)); assert(at > 0);
  const names = [...body.matchAll(/(?:\n {2}|\}, |\), )(\w+): (?:\([^)]*\)|\w+) =>/g)].map(m => m[1]), twice = names.filter((x, i) => names.indexOf(x) !== i); assert(names.length > 60, String(names.length)); assert.deepEqual(twice, []);
  for (const x of new Set([...src.matchAll(/data-a="(\w+)"/g)].map(m => m[1]))) assert(new RegExp(`[\\s,{]${x}[:,(]`).test(body), x);
});

test('whoever is let go has one to three months of notice, works and is paid until then, and can be asked to stay', () => {
  const wage = Co.worker.wage, rep = Co.rep.wage, make = () => { const s = newGame({ seed: 4, level: 'easy' }); s.b.cash += 5e7; s.b.capital += 5e7; s.lines = 4; s.month = 30; s.staff = { workers: [1, 1, 10, 10, 25, 25].map(at => ({ at })), reps: [{ at: 2 }, { at: 28 }], service: [{ at: 5 }, { at: 5 }, { at: 29 }] }; s.workers = s.plan.workers = 6; s.reps = s.plan.reps = 2; s.strategy.service = 'personal'; return s; };
  assert.deepEqual([[0, 0], [0, 11], [0, 12], [0, 24], [0, 90]].map(x => Sf.months(...x)), [1, 1, 2, 3, 3]);
  // The last ones hired go first, and the longer somebody has been here the longer they stay
  let s = make(); s.plan.workers = 1; assert.deepEqual(Sf.outlook(s, 'workers').fresh, [{ out: 31, n: 2 }, { out: 32, n: 2 }, { out: 33, n: 1 }]);
  assert.deepEqual([0, 1, 2, 3, 4].map(i => Sf.heads(s, 'workers', i)), [6, 6, 4, 2, 1]); assert.equal(Sf.tail(s, 12, ['workers']), (5 + 5 + 3 + 1) * wage);
  const cost = [], can = []; for (let i = 0; i < 5; i++) { s.plan.make = 5000; can.push(En.makes(s)); s = step(s); const h = s.history.at(-1); cost.push(h.workers); assert.equal(h.pl.other, 0); assert(balances(s.b)); }
  assert.deepEqual(cost, [6, 6, 4, 2, 1]); assert(can[0] === can[1] && can[1] > can[2] && can[2] > can[3]); assert.equal(s.staff.workers[0].at, 1);
  // Taken back in time, those who have been here longest first. Whoever has left is gone
  s = make(); s.plan.workers = 1; s = step(s); s.plan.workers = 3; assert.equal(Sf.outlook(s, 'workers').back, 2); s = step(s); assert.deepEqual(Sf.team(s, 'workers').map(x => [x.at, x.out]), [[1, undefined], [1, undefined], [10, undefined], [10, 32]]);
  s.plan.workers = 6; const o = Sf.outlook(s, 'workers'); assert.deepEqual([o.back, o.hired], [1, 2]); s = step(s); assert.equal(s.workers, 6); assert.equal(s.staff.workers.filter(x => x.at === 33).length, 2);
  // Sales and customer service work the same way
  s = make(); s.plan.reps = 0; s.strategy.service = 'self'; const sat = Sf.serving(s); assert.deepEqual([sat.people, sat.sat], [3, 22]);
  const got = []; for (let i = 0; i < 5; i++) { got.push([s.reps, Sf.serving(s).people]); s = step(s); const pl = s.history.at(-1).pl; assert.deepEqual([-pl.salesStaff, -pl.service], [got[i][0] * rep, got[i][1] * Co.service[1].cost]); } assert.deepEqual(got, [[2, 3], [2, 3], [1, 2], [1, 2], [0, 0]]);
  s = make(); s.strategy.service = 'self'; s.strategy.service = 'personal'; s = step(s); assert.equal(s.staff.service.filter(x => x.out).length, 0);
  // A company from before: read from its months
  s = make(); for (let i = 0; i < 3; i++) s = step(s); const old = JSON.parse(JSON.stringify(s)); old.v = 18; delete old.staff; const up = En.upgrade(old); assert.equal(up.staff.workers.length, up.workers); assert.equal(up.staff.service.length, 3); assert(balances(step(up).b));
  // The budget counts the wages until they leave, and a dip in the season is no reason to let anyone go
  s = make(); s.plan.make = 500; for (let i = 0; i < 2; i++) s = step(s); const a = Prop.propose(s); s.plan.workers = 2; const b = Prop.propose(s); if (a?.plan && b?.plan) assert(b.plan.staff > 2 * wage && b.plan.staff < a.plan.staff);
  s = make(); for (let i = 0; i < 3; i++) s = step(s); assert(Adv.crewNeed(s) >= Math.ceil(Math.min(Math.max(...[0, 1, 2, 3].map(i => En.expected(s, s.month + i))), s.lines * Co.line.capacity) / En.output(s)));
});

test('a competitor can be bought: the books balance, the people keep their time, hidden costs and goodwill come later, and somebody new enters', () => {
  const make = (k, cfo = true) => { let s = newGame({ seed: k * 77 + 5, level: 'easy', setup: { place: 'factory', position: ['value', 'premium', 'low'][k % 3], sales: 'both' } }); s.b.cash += 4e7; s.b.capital += 4e7; s.plan.make = 300; s.plan.ads = { social: 40000 }; for (let i = 0; i < 14; i++) { if (i === 1) s.plan.managers = { production: true, ...(cfo ? { cfo: true } : {}) }; if (i === 2) s.plan.follow = true; s = step(s); } return s; };
  let bought = 0, flaws = 0, impaired = 0, entered = 0, gains = 0;
  for (let k = 0; k < 5; k++) { const s0 = make(k); for (const v of s0.rivals.list) { if (De.stop(s0, v)) continue; let s = structuredClone(s0); const t = De.terms(s, v), cash = s.b.cash, eq = En.equity(s), staff = s.workers; s.plan.buy = v.id; En.cleanPlan(s); assert.equal(s.plan.buy, v.id); s = step(s); bought++;
      const h = s.history.at(-1), d = s.deals[0]; assert.equal(d.price, t.price); assert(balances(s.b), v.id); assert.equal(s.b.cash - cash, CF.reduce((a, x) => a + h.cf[x], 0)); assert.equal(En.equity(s) - eq, h.pl.net); assert.equal(s.b.goodwill, t.goodwill); if (t.price < t.assets) { gains++; assert.equal(h.pl.disposal, t.assets - t.price); }
      assert.equal(Math.round(['operating', 'investing', 'financing'].reduce((a, x) => a + R.valueOf(h, x), 0)), s.b.cash - cash); assert.equal(bridge(h).reduce((a, x) => a + x[1], 0), s.b.cash - cash);
      assert.equal(s.workers, staff + t.gets.people); if (t.gets.people) assert.equal(s.staff.workers.filter(x => x.at < s.month - 12).length >= t.gets.people, true); assert.equal(De.stop(s, De.find(s, v.id)), 'closed');
      let left = s.b.goodwill; for (let i = 0; i < 24 && !s.over; i++) { if (i === 8) s.plan.price = 500; const y = s.ytd; s = step(s); const p = s.history.at(-1).pl; assert(balances(s.b)); assert.equal(s.b.goodwill, left + p.impairment); left = s.b.goodwill; if (p.impairment) { impaired++; assert.equal(s.deals.reduce((a, x) => a + x.left, 0), left); } if (s.rivals.list.some(x => x.entered !== undefined)) entered++; }
      if (d.flaw && s.history.length > d.flaw.at) { flaws++; assert(-s.history[d.flaw.at].pl.other >= d.flaw.cost); } } }
  assert(bought > 8 && flaws && impaired && entered, [bought, flaws, impaired, entered, gains].join());
  // Not from home, not in the first months, not without the money, and a CFO finds what is hidden
  const poor = make(0); poor.b.cash = 1000; assert(poor.rivals.list.every(v => ['money', 'large', 'closed'].includes(De.stop(poor, v)))); poor.plan.buy = 'neon'; En.cleanPlan(poor); assert.equal(poor.plan.buy, null);
  assert.equal(De.stop(newGame({ seed: 3, setup: { place: 'home', position: 'value' } }), newGame({ seed: 3 }).rivals.list[0]), 'home'); assert.equal(De.advise(make(1, false), make(1, false).rivals.list[0]), null);
  const a = make(1), b = structuredClone(a); b.managers.cfo = false; for (const v of a.rivals.list) if (!v.closed && De.flaw(a, v)) assert(De.ask(a, v) <= De.ask(b, v));
  { const v = a.rivals.list.find(x => !De.stop(a, x)), was = De.advise(a, v); a.plan.buy = v.id; assert.deepEqual(De.advise(a, v), was); a.plan.buy = null; } // the advice stays the same once it is chosen
  // A company from before
  const old = JSON.parse(JSON.stringify(a)); old.v = 19; delete old.deals; delete old.b.goodwill; delete old.rivals.flaws; for (const h of old.history) { delete h.pl.impairment; delete h.pl.odd; delete h.cf.deals; } const up = En.upgrade(old); assert(balances(step(up).b));
});

test('nothing played is thrown away: a replaced, newer or broken company is kept, and an older one never saves over it', async () => {
  const box = {}; let full = Infinity; globalThis.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => { if (Object.entries(box).reduce((a, [x, y]) => a + (x === k ? 0 : y.length), 0) + v.length > full && !(v.length < box[k]?.length)) throw Error('full'); box[k] = v; } };
  const Keep = await import('../docs/keep.js'), at = n => { let s = newGame({ seed: 60 + n, name: 'C' + n }); s.begun = true; for (let i = 0; i < n; i++) s = step(s); return s; };
  assert.equal(Keep.load().state, 'none'); const a = at(3), b = at(1); assert(Keep.save(a)); assert.equal(Keep.load().s.month, 3);
  Keep.aside(); Keep.save(b); assert.deepEqual(Keep.earlier().map(x => x.name), ['C3']); assert.equal(Keep.bring(Keep.earlier()[0].at).s.name, 'C3'); Keep.save(a); assert.deepEqual(Keep.earlier().map(x => x.name), ['C1']);
  // Another tab, with a later version of the app, has saved since
  box['manager-game'] = JSON.stringify({ ...a, v: En.SAVE_VERSION + 1 }); assert(Keep.moved()); assert.equal(Keep.save(b), false); assert.equal(Keep.load().state, 'newer'); Keep.aside(); assert.equal(Keep.earlier().length, 2);
  for (const t of ['{', '{}', '{"v":20,"history":[{}]}']) assert.equal(Keep.open(t).state, 'broken');
  for (let i = 0; i < 8; i++) Keep.aside(JSON.stringify(at(1 + i))); assert.equal(Keep.earlier().length, 5);
  full = JSON.stringify(a).length + 100; assert(Keep.save(a)); full = 10; assert.equal(Keep.save({ ...a, name: 'A much longer name' }), false); assert(Keep.lost()); delete globalThis.localStorage;
});

test('a company that has run for some years is a whole one: it balances, has every report, and leaves the decisions to the player', () => {
  for (const place of ['home', 'factory']) for (const position of ['low', 'value', 'premium']) for (const level of ['easy', 'normal', 'hard']) for (const months of [12, 24, 36]) {
    const s = Fu.further({ name: 'T', level, setup: { place, position, vision: 'steady' } }, months, 40 + months), t = `${place} ${position} ${level} ${months}`;
    assert(!s.over && s.month === months && s.history.length === months, t); assert(En.balances(s.b), t); assert.deepEqual(s.people.rein, {}, t); assert(s.b.cash > -50000, t);
    const n = step(JSON.parse(JSON.stringify(s))); assert.equal(n.month, months + 1); assert(En.balances(n.b), t);
  }
  assert.equal(Fu.further({ name: 'T', level: 'normal', setup: { place: 'home' } }, 0).month, 0);
});

test('the preview keeps every company online, and nothing there is written over by an older one', async () => {
  const D = {}, box = {}; let down = false; globalThis.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } };
  const snap = (id, v) => ({ id, exists: !!v, data: () => v }), db = { collection: () => ({ get: async () => ({ docs: Object.entries(D).map(([k, v]) => snap(k, v)), metadata: { fromCache: false } }) }), doc: p => ({ set: async v => { if (down) throw Error('down'); D[p.split('/')[1]] = v; } }) };
  globalThis.window = { claude: { use: async () => db } }; const Keep = await import('../docs/keep.js?online'), rest = () => new Promise(r => setTimeout(r, 60));
  let s = newGame({ seed: 5, name: 'One', setup: { place: 'home' } }); s.begun = true; for (let i = 0; i < 4; i++) s = step(s); const early = JSON.parse(JSON.stringify(s));
  Keep.send(s, true); assert.deepEqual(D, {}); await Keep.connect(() => {}); assert.equal(Keep.cloud.state, 'on'); // not before the database has been read
  Keep.send(s, true); await rest(); assert.equal(Object.keys(D).length, 1); assert(JSON.stringify(D).length < JSON.stringify(s).length / 2); early.id = s.id;
  for (let i = 0; i < 3; i++) s = step(s); Keep.send(s); await rest(); assert.equal(Object.keys(D).length, 1); assert.equal(Object.values(D)[0].month, 7); // the same company, further on
  Keep.send(early, true); await rest(); assert.deepEqual(Object.values(D).map(x => x.month).sort(), [4, 7]);
  const two = step(newGame({ seed: 6, name: 'Two', setup: { place: 'home' } })); two.begun = true; Keep.send(two, true); await rest(); assert.equal(Object.keys(D).length, 3); assert.equal(Keep.online()[0].name, 'Two');
  const x = Keep.others(two); assert.deepEqual(x.map(y => y.month).sort(), [4, 7]); assert.equal(Keep.fetchBack(x.find(y => y.month === 7).key).s.name, 'One');
  down = true; Keep.send(step(two), true); await rest(); assert.equal(Keep.cloud.state, 'fail'); down = false; Keep.send(step(two), true); await rest(); assert.equal(Keep.cloud.state, 'on');
  delete globalThis.localStorage; delete globalThis.window;
});

import * as Ri from '../docs/rivals.js';import * as Wa from '../docs/watch.js';
const good = (s, n) => { s.plan.ads = 100000; for (let i = 0; i < n && !s.over; i++) { s.plan.make = En.followed(s); En.cleanPlan(s); s = step(s); assert(En.balances(s.b)); } return s; };
test('a company that earns well is copied, a new model or another shoe leaves the copies behind, and one without margin is left alone', () => {
  let seen = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    let s = Fu.further({ level: 'easy', setup: { place: 'factory', position: seed % 2 ? 'low' : 'premium', vision: 'steady' } }, 24, seed); for (let i = 0; i < 14 && !s.rivals.list.some(x => x.copy); i++) { s.rivals.heat.v = 0.8; s.rivals.list.forEach(x => { x.b.cash = Math.max(x.b.cash, 1e6); }); s.plan.make = En.followed(s); En.cleanPlan(s); s = step(s); }
    if (s.over) continue; const v = s.rivals.list.find(x => x.copy); assert(v); seen++;
    assert.equal(v.copy.quality, s.plan.quality); assert(v.copy.price > 0); const at = Ri.taken(s, v); assert(at > 0);
    assert(Ri.taken({ ...s, fresh: s.fresh + 0.3 }, v) < at, `${s.fresh} ${at}`); assert(Ri.taken({ ...s, plan: { ...s.plan, quality: s.plan.quality === 'basic' ? 'premium' : 'basic' } }, v) < at);
    const p = Ri.pressure(s); assert(p.factor > 0.3); for (const x of p.parts) assert(Number.isFinite(x.effect));
    let n = JSON.parse(JSON.stringify(s)); n.rivals.list.forEach(x => { if (x.copy) x.copy.k = 0.1; }); n.rivals.heat.v = 0; const c = n.rivals.list.find(x => x.copy).id; n = step(n); assert(!n.rivals.list.find(x => x.id === c).copy);
  }
  assert(seen > 0);
  const poor = good(newGame({ seed: 4, setup: { place: 'home' } }), 3); assert(!poor.rivals.list.some(x => x.copy));
});
test('what the competitors cost adds up, and the sums done by hand give the same answer', () => {
  const s = Fu.further({ level: 'normal', setup: { place: 'factory', position: 'premium', vision: 'steady' } }, 24, 3), x = Wa.toll(s); assert(x);
  assert(Math.abs(x.rows.reduce((a, r) => a + r.money, 0) - x.money) < 1); assert.equal(x.rows.length, s.rivals.list.length); assert(Math.abs(Wa.left(s) - x.unit) < 1e-6);
  assert.equal(Math.round(Wa.needed(1000, 400, 0.1) * 100), 33); assert.equal(Wa.needed(1000, 90, 0.1), null);
  assert.equal(Wa.toll(newGame({ seed: 1 })), null); assert.equal(Wa.view(newGame({ seed: 1 })), null);
});
test('large volumes are cheaper to buy, most for a basic shoe', () => {
  const q = id => Co.qualities.find(x => x.id === id), s = newGame({ seed: 1 }); assert.equal(En.bulkCut(s, q('basic'), 500), 0); assert(En.bulkCut(s, q('basic'), 3000) > En.bulkCut(s, q('premium'), 3000)); assert(En.bulkCut(s, q('basic'), 1e6) <= q('basic').bulk);
});
test('reputation starts at zero, grows with use, and sensible companies live through their first year', () => {
  for (const place of ['home', 'factory']) for (const level of ['easy', 'normal', 'hard']) { const a = newGame({ seed: 7, level, setup: { place } }); assert.equal(a.brand, 0); const s = Fu.further({ level, setup: { place, position: 'value', vision: 'steady' } }, 12, 7); assert(!s.over, place + level); assert(s.brand > 15, place + level); }
});
test('the price for a required margin or contribution covers all costs and leaves just that', () => {
  const x = { pairs: 100, online: 100, shops: 0, cover: 55000, fixed: 3000, full: 100 }; assert.equal(Setup.priceFor(x, 'margin', 20), 688); assert.equal(Setup.priceFor(x, 'margin', 0), 550); assert.equal(Setup.priceFor(x, 'unit', 30), 550); assert.equal(Setup.priceFor({ ...x, pairs: 0 }, 'margin', 20), null);
  const s = newGame({ seed: 2, setup: { place: 'factory' } }), y = Setup.calc(s, 300, 120);
  for (const m of [0, 5, 20, 40]) { const p = Setup.priceFor(y, 'margin', m), z = Setup.at(y, p); assert(z.profit / z.revenue * 100 >= m - 0.05 && Setup.at(y, p - 2).profit / Setup.at(y, p - 2).revenue * 100 < m, 'margin ' + m); }
  const p = Setup.priceFor(y, 'unit', 400); assert(Math.abs(Setup.at(y, p).left - 400) <= 2);
});

import * as Ending from '../docs/ending.js';
import * as An from '../docs/annual.js';
import * as Pcs from '../docs/prices.js';
import * as Th from '../docs/theory.js';import * as Thesis from '../docs/thesis.js';
test('every theory can be written about every kind of company, from the first day to a poor one, without holes in the text', () => {
  assert.equal(new Set(Th.THEORIES.map(x => x.id)).size, Th.THEORIES.length); for (const x of Th.THEORIES) { assert(Th.GROUPS.some(g => g[0] === x.of), x.id); assert(x.idea.length && x.use && x.but, x.id); }
  const app = readFileSync(new URL('../docs/app.js', import.meta.url), 'utf8'), go = app.slice(app.indexOf('const GO = {'), app.indexOf('const theoryView')), link = app.slice(app.indexOf('const LINK = {'), app.indexOf('const links = '));
  for (const x of Th.THEORIES) { for (const k of x.go || []) assert(new RegExp(`\\b${k}: \\[`).test(go), x.id + ' ' + k); for (const k of x.links || []) assert(new RegExp(`\\b${k}(:| =) \\(\\)`).test(link), x.id + ' ' + k); }
  const whole = (s, t) => { const before = JSON.stringify(s); for (const x of Th.THEORIES) { const o = JSON.stringify(Th.here(s, x.id), (k, v) => typeof v === 'function' ? [5, 80, 900].map(n => v(n)) : v); assert(o.length > 40, t + x.id); assert(!/undefined|NaN|null|Infinity|\[object/.test(o), `${t} ${x.id} ${o}`); } assert.equal(JSON.stringify(s), before); };
  for (const place of ['home', 'factory']) for (const position of ['low', 'value', 'premium']) for (const m of [0, 1, 12, 36]) { const s = Fu.further({ level: 'hard', name: 'T', setup: { place, position, vision: 'steady' } }, m, 3 + m); whole(s, `${place} ${position} ${m}`); s.b.cash = -50000; s.b.retained -= 2e6; whole(s, 'poor'); }
});
test('the theories agree with the reports', () => {
  const s = Fu.further({ level: 'normal', setup: { place: 'factory', position: 'premium', vision: 'steady' } }, 24, 3), b = Th.here(s, 'chain').find(x => x.bars).bars; assert(Math.abs(b.reduce((a, x) => a + x[1], 0) - 100) < 0.01);
  const w = Th.swot(Th.facts(s)); for (const k of 'swot') assert(w[k].length <= 4); assert(w.w.length && w.o.length && w.t.length); assert.equal(Th.forces(Th.facts(s)).length, 5);
});

import * as Gu from '../docs/guide.js';
import * as Mo from '../docs/model.js';
test('tips and tour: one step for each tab, every tip has words, and each is shown once', () => {
  assert.deepEqual(Gu.TOUR.map(x => x[0]), ['home', 'plan', 'money', 'strategy']);
  for (const place of ['home', 'factory']) { const s = newGame({ seed: 1, setup: { place } }); for (const [, , f] of Gu.TOUR) assert(f(s).length > 20 && !/undefined/.test(f(s))); for (const k in Gu.TIPS) assert(Gu.TIPS[k](s).length > 20 && !/undefined/.test(Gu.TIPS[k](s)), k); }
  assert(Gu.due({}, 'plan', 'a-1')); assert(Gu.due({ plan: 'a-1' }, 'plan', 'a-1')); assert(!Gu.due({ plan: 'a-1' }, 'plan', 'a-2')); assert(!Gu.due({ plan: true }, 'plan', 'a-1')); assert(!Gu.due({}, 'nothing', 'a-1'));
});
test('a supplier gives no discount of any kind until the company buys a thousand pairs a month', () => {
  let s = newGame({ seed: 9, level: 'easy', setup: { place: 'home' } }); s.b.cash += 5e6; s.b.capital += 5e6; s.plan.place = 'store'; s = step(s); s.plan.managers = { production: true };
  for (let i = 0; i < 40; i++) { s.plan.make = 200; s = step(s); assert(!En.large(s)); assert.equal(En.bulkCut(s), 0); assert.equal(En.role(s, 'production').saving || 0, 0); assert(!['prepay', 'surplus'].includes(s.offer?.id), String(i)); }
  const b = structuredClone(s); b.history.slice(-6).forEach(h => { h.made = 1500; }); assert(En.large(b)); assert(En.bulkCut(b) > 0); assert.equal(En.role(b, 'production').saving, 0.06); assert(En.materialCost(b) < En.materialCost(s));
});

test('a model grows, peaks and ages, some never catch on, and one straight after the last gives little', () => {
  const L = Co.model, go = (life, a, b) => { const s = { model: 1, fresh: 0.95, life }; assert.equal(Mo.pass(s, (l => () => l.shift())([a, b])), 'new'); return s; };
  const good = go(null, 0.5, 0.5), top = good.life.peak; assert(Math.abs(top - L.usual) < 1e-9 && good.fresh < top); let was = good.fresh; const seen = [];
  for (let i = 0; i < 30; i++) { const x = Mo.pass(good, null); if (x) seen.push(x); if (i < L.grow) assert(good.fresh > was); else if (i < L.grow + L.top) assert.equal(good.fresh, top); else assert(good.fresh < was); was = good.fresh; }
  assert.deepEqual(seen, ['hit']); assert(Mo.ripe(good)); const flop = go(null, 0.01, 0.5); for (let i = 0; i < 3; i++) Mo.pass(flop, null); assert(Mo.flopped(flop) && Mo.ripe(flop) && flop.life.peak < 1);
  const soon = go({ age: 2, peak: 1.15, flop: false }, 0.5, 0.5); assert(soon.life.peak < 1.06); assert(Mo.due({ fresh: 0.9, plan: {} }) && !Mo.due({ fresh: 1.1, plan: {}, life: good.life && { age: 3, peak: 1.15 } }));
  const s = newGame({ seed: 3, level: 'easy' }); let x = structuredClone(s); delete x.life; x = step(x); assert(Math.abs(x.fresh - (1 - L.fade)) < 1e-9); // a saved company without the new field goes on
});
test('the old model goes to an outlet when the new one comes, and the books still add up', () => {
  let s = newGame({ seed: 5, level: 'easy' }); s.plan.make = 500; s = step(s); s.model = 1; s.units += 700; s.b.inventory += 200000; s.b.retained += 200000; s = step(s); const h = s.history.at(-1);
  assert(h.aged.end && h.aged.n > 0 && h.aged.lost > 0); assert.equal(s.units, 0); assert.equal(s.b.inventory, 0); assert.equal(s.stockLabour, 0); assert.equal(h.b.cash + h.b.receivables + h.b.inventory + h.b.equipment, h.b.payables + h.b.taxDebt + (h.b.bonusDebt || 0) + h.b.loan + h.b.capital + h.b.retained);
  const f = Stock.items(s)[0].months.at(-1); assert.equal(f.open + f.made - f.sold - f.aged.n, f.left);
});
test('a CEO gets the emails and sums them up in one, with what needs an answer first', () => {
  let offers = 0, seen = 0; for (const seed of [3, 8, 12]) { let s = newGame({ seed, level: 'normal', setup: { place: 'factory' } }); s.b.cash += 8e6; s.b.capital += 8e6; s.plan.managers = { ceo: true, sales: true };
    for (let i = 0; i < 18 && !s.over; i++) { bots.careful(s); s.plan.managers = { ceo: true, sales: true, cfo: true }; Mail.answer(s); s = step(s); if (s.over) break; Mail.collect(s, () => [{ id: 'x', s: 'Extra', b: 'Text', l: [], ask: true }]);
      const now = Mail.list(s).filter(x => x.m === s.month), sum = now.find(x => x.k === 'sum'); assert(sum, 'one from the CEO'); assert(now.every(x => x === sum || x.id.endsWith('-bank'))); assert(Mail.unread(s) <= 2); seen++;
      const l = Mail.about(s, sum); assert.equal(l.length, sum.parts.length); assert(l.slice(0, sum.ask).every(x => x.ask) && !l.slice(sum.ask).some(x => x.ask) && sum.know <= 3); assert(l.some(x => x.s === 'Extra')); assert(s.mail.filter(x => x.c).every(x => s.mail.some(y => y.parts?.includes(x.id))));
      if (s.offer) { offers++; const o = l.slice(0, sum.ask).find(x => Mail.open(s, x)); assert(o); assert(Mail.waits(s, sum)); Mail.tidy(s); assert(Mail.list(s).includes(sum)); s.accepted = true; Mail.answer(s); assert.equal(o.yes, true); s.accepted = false; } else Mail.tidy(s); } }
  assert(offers > 2 && seen > 30, `${offers} ${seen}`);
});
test('managers work part time in a small company, and the hours follow in January', () => {
  let s = newGame({ seed: 4, level: 'easy', setup: { place: 'factory' } }); s.b.cash += 5e6; s.b.capital += 5e6; s.plan.managers = { sales: true }; s = step(s); const h = s.people.list.sales.h; assert(h < 1 && h >= 0.4); assert.equal(En.role(s, 'sales').wage, Math.round(60000 * h));
  delete s.people.list.sales.h; assert.equal(En.role(s, 'sales').wage, 60000); while (s.month < 12) { s.plan.make = 300; s = step(s); } s.history.forEach(x => { x.pl.revenue = 3e6; }); const old = s.people.list.sales.h; s = step(s); assert.equal(old, undefined); assert.equal(P.share(s, "sales"), 1);
  s.history.forEach(x => { x.pl.revenue = 1e5; }); assert.equal(P.rehour(s), 0.4); assert.equal(P.rehour(s), 0);
});
test('customer service grows with the orders, a bonus helps those who can reach it, and rivals answer a clear price cut', () => {
  const s = newGame({ seed: 2, level: 'easy' }), of = (n, id) => S.options({ ...s, history: [{ online: n }], staff: {} }, 'service').find(x => x.id === id); assert.deepEqual([of(200, 'personal').people, of(4000, 'personal').people, of(200, 'desk').people, of(4000, 'desk').people], [3, 8, 1, 2]); assert.equal(of(2000, 'desk').cost, 38000); assert.equal(of(4000, 'desk').cost, 76000); assert.equal(of(200, 'desk').cost, 9500);
  const b = { bonus: { rule: { cap: 20, all: false }, now: [{ id: 'cfo', score: 1 }, { id: 'sales', score: 0 }] } }; assert(Pay.drive(b, 'cfo') > 0.1); assert.equal(Pay.drive(b, 'sales'), 0); assert.equal(Pay.drive(b, 'staff'), 0);
  let n = 0, back = 0; for (let k = 0; k < 6; k++) { let c = newGame({ seed: k * 31 + 1, level: 'easy' }); c.b.cash += 2e7; c.b.capital += 2e7; for (let i = 0; i < 20; i++) { c.plan.make = 600; if (i === 6) { c.plan.price = 790; } if (i === 13) { c.plan.price = 1040; } c = step(c); if (i === 11) { n += c.rivals.list.some(v => v.moves.some(m => /to answer yours/.test(m.text))); } } back += c.rivals.list.some(v => v.moves.some(m => /when yours went up/.test(m.text))); }
  assert(n >= 5 && back >= 2, `${n} ${back}`);
});

test('the points on the cost curve: break-even, efficient scale, margin of safety and shutdown', () => {
  const c = { price: 850, avc: 592, fixed: 9667, q: 108, room: 120 }, p = Pr.points(c), profit = q => q * (c.price - c.avc) - c.fixed;
  assert.equal(p.even, 38); assert(profit(p.even) >= 0 && profit(p.even - 1) < 0); assert(p.fits && Math.abs(p.safety - 64.8) < 0.1); assert.equal(p.shut, 592);
  assert(p.scale <= 120 && Pr.atc(c, p.scale) <= p.low * 1.05 + 1e-9 && Pr.atc(c, p.scale - 1) > p.low * 1.05);
  const low = Pr.points({ ...c, price: 500 }); assert.equal(low.even, null); assert.equal(low.safety, null); assert.equal(Pr.points({ ...c, price: 600 }).fits, false); assert.equal(Pr.points({ ...c, fixed: 0 }).scale, null);
});

test('suppliers differ in price, smallest order, delivery time and payment, and the books still add up', () => {
  let s = newGame({ seed: 9, level: 'easy', setup: { place: 'home' } }); s.b.cash += 5e6; s.b.capital += 5e6;
  const old = structuredClone(s); delete old.plan.supplier; assert.deepEqual(step(old).history[0].b, step(s).history[0].b); // saved before there was a choice
  s.plan.supplier = 'direct'; s.plan.make = 100; En.cleanPlan(s); assert.equal(s.plan.make, 0); assert.equal(En.capacity(s), 0); // the order doesn't fit at home
  s.plan.supplier = 'agent'; s.plan.place = 'depot'; s = step(s); const t = structuredClone(s);
  const buy = (id, n) => { const x = structuredClone(t); x.plan.follow = false; x.plan.supplier = id; x.plan.make = n; return [x, step(x)]; };
  const [a, a1] = buy('agent', 500), [d, d1] = buy('direct', 500), [n, n1] = buy('near', 500), h = d1.history.at(-1);
  assert(En.materialCost(d) < En.materialCost(a) && En.materialCost(a) < En.materialCost(n)); assert(En.quality(n).target > En.quality(a).target);
  assert.equal(h.sold, Math.min(t.units, h.sold)); assert(d1.units >= 500); assert.equal(d1.b.payables, 0); assert(h.cf.toSuppliers <= -500 * En.materialCost(d) + 500); assert(a1.b.payables > 0 && n1.b.payables > a1.b.payables);
  for (const x of [a1, d1, n1]) assert(balances(x.b)); const d2 = step(d1); assert(d2.history.at(-1).sold > 0); assert(balances(d2.b));
  assert.equal(buy('direct', 250)[1].history.at(-1).made, 400); assert.equal(buy('direct', 100)[1].history.at(-1).made, 0);
});
test('own production and suppliers can be swapped, and the purchasing manager weighs suppliers on price, room and money', () => {
  let s = newGame({ seed: 5, level: 'easy', setup: { place: 'home' } }); s.b.cash += 2e7; s.b.capital += 2e7; s.plan.place = 'depot'; s = step(s); s.plan.managers = { production: true }; s.plan.follow = true; s.plan.ads.social = 150000; s.plan.ads.creators = 150000; for (let i = 0; i < 8; i++) s = step(s);
  const x = Adv.source(s); assert(x && x.x.id === 'direct' && x.gain > 0 && x.can, JSON.stringify(x)); assert(Voice.voices(s).some(v => v.id.startsWith('production-source')));
  const o = Ord.mad(structuredClone(s)); assert(o.done.some(y => y.key === 'supplier' && y.to === 'direct'));
  const poor = structuredClone(s); poor.b.cash = 0; assert(!Adv.source(poor)?.can); const home = structuredClone(s); home.place = home.plan.place = 'home'; assert.equal(Adv.source(home), null);
  s.plan.supplier = 'direct'; for (let i = 0; i < 6; i++) { s = step(s); assert(balances(s.b)); assert(s.units <= En.storage(s)); } assert(s.history.at(-1).sold > 0);
});

test('the bank waits one month, stops a company that owes more than it owns for a year', () => {
  let s = newGame({ seed: 4, level: 'normal', setup: { place: 'home' } }); s.b.cash -= 200000; s.b.capital -= 200000; s.plan.make = 0; const normal = En.loanLimit(s);
  s = step(s); assert(!s.over && s.grace === 1 && s.news.bank); assert(En.loanLimit(s) > normal && balances(s.b)); const t = structuredClone(s); s = step(s); assert(s.over && s.cause === 'cash');
  t.plan.loan = 200000; let u = step(t); assert(!u.over); for (let i = 0; i < 14 && !u.over; i++) { u.b.cash += 20000; u.b.capital += 20000; u.b.loan += 20000; u.b.capital -= 20000; u.plan.make = 0; u = step(u); } assert(u.over && u.cause === 'equity' && u.under === 12);
  const ads = newGame({ seed: 4, level: 'normal', setup: { place: 'home' } }); ads.plan.ads = { own: 1, social: 150000, creators: 250000 }; const y = step(ads); assert(-y.history[0].pl.marketing < 200000 && y.plan.ads.creators === 250000);
});

test('the supplier can send online orders straight to the customers: no stock, a long wait, and the books still add up', () => {
  const base = newGame({ seed: 6, level: 'normal', setup: { place: 'home' } }); base.plan.make = 12; base.plan.ads = { own: 1, social: 15000 };
  const run = how => { let s = structuredClone(base); s.plan.drop = how; for (let i = 0; i < 6; i++) { if (how === 'all') s.plan.make = 0; else s.plan.make = 12; s = step(s); assert(balances(s.b)); const f = Stock.flow(s.history.at(-1)); assert.equal(f.open, i ? s.history.at(-2).units : 0); assert.equal(f.open + f.made - f.sold - (f.aged?.n || 0), f.left); assert.equal(CF.reduce((a, k) => a + s.history.at(-1).cf[k], 0), s.b.cash - s.history.at(-1).open.cash); } return s; };
  const none = run('none'), rest = run('rest'), all = run('all'), sum = (s, f) => s.history.reduce((a, h) => a + f(h), 0);
  assert.equal(sum(none, h => h.direct || 0), 0); assert(sum(rest, h => h.sold) > sum(none, h => h.sold) && sum(rest, h => h.direct || 0) > 0); assert(sum(all, h => h.sold) > 0 && all.b.inventory === 0 && all.b.payables === 0); assert.equal(all.wait, 1); assert(all.history.at(-1).parts.find(x => x[0] === 'Delivery time')[1] < 0);
  for (const h of all.history) { assert.equal(h.direct, h.online); assert.equal(h.missed, 0); }
  const own = newGame({ seed: 6, setup: { place: 'factory' } }); own.plan.drop = 'all'; assert.equal(En.drop(own), 'none');
});

test('three modes: an advisor in Learning, managers in Normal, and in the real world only those you hire, who can be wrong', () => {
  assert.deepEqual(['easy', 'normal', 'hard'].map(level => newGame({ level }).help), ['learn', 'normal', 'real']);
  let s = newGame({ seed: 9, level: 'easy', setup: { place: 'home' } }); assert.equal(Coach.help({ ...s, help: undefined }), 'normal'); let said = 0;
  for (let i = 0; i < 30 && !s.over; i++) { s.plan.make = 60; s.plan.ads = { own: 1, social: 20000 }; if (i === 8) s.plan.place = 'store'; s = step(s); const v = Voice.voices(s), was = JSON.stringify(s); said += v.length;
    for (const x of v) { assert.equal(x.who, 'advisor'); assert(!/NaN|undefined|Infinity/.test(x.title + x.text), x.text); assert(!['meeting', 'proposal'].includes(x.link[0])); }
    const c = Coach.coached(s); for (const f of [En.materialCost, En.managerCost, En.output, En.adPower]) assert.equal(f(c), f(s)); assert.equal(JSON.stringify(s), was); assert.equal(Voice.voices({ ...s, help: 'normal' }).length, 0); assert.equal(Hire.alone({ ...s, help: 'real' }), null); }
  assert(said > 10);
  const g = new Set(); for (let m = 0; m < 24; m++) g.add(Coach.guess({ help: 'real', id: 'a', month: m, people: { list: { sales: { k: 1, name: 'x' } } } }, 'sales')); assert(g.size === 8 && Math.min(...g) < 0.95 && Math.max(...g) > 1.05 && Math.min(...g) > 0.6); assert.equal(Coach.guess(s, 'sales'), 1);
});
test('managers ask for another manager only when the wage is earned, and a small company is told to wait', () => {
  let s = newGame({ seed: 5, level: 'normal', setup: { place: 'home' } }); s.b.cash += 6e6; s.b.capital += 6e6; s.plan.place = 'depot'; s = step(s); s.plan.managers = { marketing: true }; s.plan.ads = { social: 120000, creators: 120000 }; const seen = new Set();
  for (let i = 0; i < 20; i++) { s.plan.make = Math.min(En.capacity(s), 900); s.plan.reps = 4; s = step(s); const x = Hire.asks(s); if (!x) continue; seen.add(x.id); assert(x.net > 0 || x.soft); assert.equal(x.who, 'marketing'); assert(!/NaN|undefined/.test(x.text)); assert(Voice.voices(s).some(v => v.id === `marketing-hire-${x.id}`)); }
  assert(seen.has('production'), [...seen].join());
  let t = newGame({ seed: 5, level: 'easy', setup: { place: 'home' } }); t.plan.place = 'store'; for (let i = 0; i < 8; i++) { t.plan.make = 60; t = step(t); } for (const id of ['sales', 'marketing', 'ceo']) assert(/wait/.test(Hire.view(t, id).text)); assert.equal(Hire.asks({ ...t, help: 'normal' }), null);
});

test('market research: levels, ranges that hold the truth, studies that grow old, and nothing known for free', () => {
  let s = newGame({ seed: 4, level: 'normal' }); s.b.cash += 3e7; s.b.capital += 3e7; const v = () => s.rivals.list[0]; let hit = 0, all = 0;
  assert(s.rivals.list.every(x => Rs.level(s, x.id) === 1)); for (let i = 0; i < 4; i++) { s.plan.make = 100; s = step(s); } assert.equal(Rs.est(s, v(), 'rev'), null); assert.equal(Rs.mid(s, v(), 'cash'), null); assert(!Rs.moves(s, { ...v(), moves: [{ m: 1, icon: 'pen', text: 'Started work on a new model' }] }).length);
  const before = s.b.cash, office = s.history.at(-1).pl.admin; Rs.toggle(s, 'tear', v().id); Rs.toggle(s, 'ask', 'se'); const cost = Rs.ordered(s); assert(cost > 35000); s.plan.make = 100; s = step(s); assert(Math.abs(s.history.at(-1).pl.admin - office + cost) < 3000); assert(Rs.est(s, v(), 'unit') && Rs.est(s, v(), 'brand') && !Rs.est(s, v(), 'cash')); assert.equal(s.plan.study, undefined);
  const w = x => x.hi - x.lo, first = w(Rs.est(s, v(), 'brand')); for (let i = 0; i < 8; i++) { s.plan.make = 100; s = step(s); } assert(!Rs.est(s, v(), 'brand') || w(Rs.est(s, v(), 'brand')) > first);
  s.plan.watch = 50000; for (let i = 0; i < 24; i++) { s.plan.make = 100; s = step(s); for (const x of s.rivals.list) if (!x.closed) for (const [k, t] of [['rev', x.hist.at(-1).rev], ['brand', x.brand], ['cash', x.b.cash]]) { const e = Rs.est(s, x, k); if (!e) continue; all++; hit += t >= e.lo - 1 && t <= e.hi + 1; assert(!/NaN/.test(JSON.stringify(e))); } }
  assert(all > 80 && hit / all > 0.75 && hit < all, `${hit} of ${all}`); assert(Rs.followed(s).every(x => Rs.level(s, x.id) >= 3)); const top = Rs.points(s, v().id); s.plan.watch = 0; for (let i = 0; i < 6; i++) { s.plan.make = 100; s = step(s); } assert(Rs.points(s, v().id) < top * 0.6);
  const old = JSON.parse(JSON.stringify(s)); delete old.know; En.upgrade(old); assert(Rs.level(old, v().id) === 3);
});
test('news about an update is short and never cut in the middle of a word', async () => {
  const live = JSON.parse((await import('node:fs')).readFileSync(new URL('../docs/version.json', import.meta.url))); assert(live.news.length <= 140 && /[.!?]$/.test(live.news), 'keep the news under 140 characters: older versions cut at 200');
  assert.equal(brief('One thing. Two things. ' + 'long '.repeat(40) + 'end.'), 'One thing. Two things.'); const x = brief('word '.repeat(60)); assert(x.length <= 141 && /word…$/.test(x)); assert.equal(brief('Short.'), 'Short.');
});

test('a new price applies at once, and the customers who are used to the old one answer', () => {
  const own = { low: 750, premium: 1390 }, grown = position => { let s = newGame({ seed: 21, level: 'normal', setup: { place: 'factory', position } }); for (let i = 0; i < 14; i++) { bots.careful(s); s.plan.price = own[position]; if (i === 6 && position === 'low') s.plan.lines = 1; s = step(s); } return s; }; // room for the pairs, so that only the price moves what people think
  const after = (s, f, n = 8) => { let x = JSON.parse(JSON.stringify(s)), left = 0, again = 0; const b = x.plan.price; for (let i = 0; i < n; i++) { bots.careful(x); x.plan.price = Math.round(b * f(i) / 10) * 10; x = step(x, { noise: false }); const h = x.history.at(-1); left += h.left?.lost || 0; again += h.again; } return { x, left, again }; };
  const low = grown('low'), fine = grown('premium'), same = after(low, () => 1), up = after(low, () => 1.25), steps = after(low, i => Math.min(1.25, 1.05 + 0.03 * i)), top = after(fine, () => 1.25);
  assert.equal(after(low, () => 1.25, 1).x.history.at(-1).left.lost > 0, true); assert(same.left < 3 && up.left > steps.left * 0.85 && steps.left > 0, `${same.left} ${up.left} ${steps.left}`);
  assert(up.again < steps.again && steps.again < same.again); assert(top.again / after(fine, () => 1).again > up.again / same.again, 'those who look at the shoe stay longer');
  const flip = after(low, i => (i % 2 ? 0.85 : 1.1)); assert(flip.x.brand < same.x.brand - 5 && Pcs.trust(flip.x) < 1); assert.equal(Pcs.trust(steps.x), 1);
  for (const s of [low, fine, up.x]) assert(Math.abs(Object.values(Pcs.crowd(s).mix).reduce((a, x) => a + x, 0) - 1) < 0.01);
  assert(Pcs.crowd(low).mix.low > 0.4 && Pcs.crowd(fine).mix.high > 0.4); assert(Pcs.usual(up.x) > Pcs.usual(same.x));
  const old = JSON.parse(JSON.stringify(low)); delete old.crowd; delete old.eco.trend; old.held = { price: low.plan.price, quality: 'basic', until: 99 }; const n = step(old); assert(n.crowd && n.eco.trend && En.balances(n.b));
});

test('competitors publish a report every year that agrees with what they did, and nothing else is free', () => {
  let s = newGame({ seed: 33, level: 'hard', setup: { place: 'factory' } }); assert(s.rivals.list.every(v => An.theirs(v).length === 1 && An.theirs(v)[0].y === 0));
  for (let i = 0; i < 24; i++) { bots.careful(s); s = step(s); }
  for (const v of s.rivals.list) { if (v.closed || v.entered !== undefined) continue; const [b, a, first] = An.theirs(v); assert.deepEqual([b.y, a.y, first.y], [2, 1, 0]);
    const l = v.hist.filter(h => h.m >= 12); assert(Math.abs(l.reduce((t, h) => t + h.rev, 0) - b.rev) < 2); assert(Math.abs(b.cash + b.stock + b.gear - b.bills - b.loan - b.equity) < 2); assert(Math.abs(b.cash - Math.max(0, l.at(-1).cash)) < 2.6e6);
    const paid = a.equity + b.net - b.equity; assert(Math.abs(paid - Math.round(paid / 1e6) * 1e6) < 30, v.id + ' ' + paid); // only a dividend comes between
    assert.equal(Rs.level(s, v.id), 1); assert.equal(Rs.quality(s, v), null); assert.deepEqual(Rs.moves(s, v).filter(x => !/^(Closed|Is back|Entered)/.test(x.text)), []); }
  assert(!Rs.market(s)); assert.equal(Rs.copies(s).length, 0); const me = An.yours(s, 2), l = s.history.slice(12); assert.equal(me.net, l.reduce((a, h) => a + h.pl.net, 0)); assert.equal(me.equity, En.equity({ b: l[11].b })); assert.equal(An.yours(s, 3), null);
  for (const v of s.rivals.list) { delete v.books; delete v.cap; delete v.acc; } const old = En.upgrade(JSON.parse(JSON.stringify(s))); for (const v of old.rivals.list) if (!v.closed && v.entered === undefined) { const b = An.theirs(v); assert.deepEqual(b.map(x => x.y), [2, 1]); assert(b.every(x => x.goods <= 0 && x.other <= 0)); }
});

test('a company that has gone bankrupt gets a story that adds up and names what was done', () => {
  const ruin = (place, f, n = 80) => { let s = newGame({ seed: 12, level: 'normal', setup: { place } }); for (let i = 0; i < n && !s.over; i++) { bots.careful(s); f(s); s = step(s); } assert(s.over); return s; };
  const cases = { price: ruin('factory', s => { s.plan.price = 380; }), ads: ruin('factory', s => { s.plan.ads = { social: 150000, creators: 250000, outdoor: 400000 }; }), office: ruin('factory', s => { for (const m of Co.managers) s.plan.managers[m.id] = true; }) };
  for (const [k, s] of Object.entries(cases)) { const x = Ending.story(s), t = x.road; assert(x.weights.some(w => w.id === k), k + ' ' + x.weights.map(w => w.id)); assert(Math.abs(t.start + t.rows.reduce((a, r) => a + r[1], 0) - t.end) < 2, k);
    assert.equal(x.curve.length, s.history.length + 1); assert(x.signs.length > 1 && x.signs.every((y, i, l) => !i || y.m >= l[i - 1].m)); for (const w of x.weights) { assert(w.cost > 0 && w.m <= x.m); assert(!/NaN|undefined|Infinity/.test(w.title + w.text + w.instead)); } }
});

import * as Dm from '../docs/demand.js';
test('a demand report can be had before anything is bought, costs what it says and is close to what is ordered', () => {
  let inside = 0, n = 0;
  for (let seed = 1; seed <= 12; seed++) for (const place of ['home', 'factory']) {
    let s = newGame({ seed: seed * 17, level: 'normal', name: 'T' + seed, setup: { place } }); const before = JSON.stringify({ ...s, demand: 0, plan: 0 }), x = Dm.order(s, 'survey');
    assert.equal(JSON.stringify({ ...s, demand: 0, plan: 0 }), before); assert.equal(Dm.order(s, 'survey'), undefined); assert.equal(Rs.ordered(s), Dm.cost(s, 'survey')); assert.deepEqual(Object.keys(x.by), Co.qualities.map(q => q.id));
    for (const l of Object.values(x.by)) for (const v of ['first', 'known']) l.forEach((p, i) => { assert(p[v].all[0] <= p[v].all[1]); if (i) assert(p[v].all[1] <= l[i - 1][v].all[1], 'fewer at a higher price'); });
    const row = x.by[s.plan.quality].find(p => p.price === s.plan.price), cost = Rs.ordered(s); assert(row); if (place === 'home') assert.deepEqual(row.first.shops, [0, 0]);
    const office = step({ ...structuredClone(s), plan: { ...structuredClone(s.plan), study: undefined } }, { noise: false }).history.at(-1).pl.admin; assert.equal(step(s, { noise: false }).history.at(-1).pl.admin, office - cost);
    let sum = 0; for (let i = 0; i < 3; i++) { s.offer = null; s.units += 20000; s.b.inventory += 20000; s.b.capital += 20000; s.plan.make = 0; s.b.cash += 1e6; s.b.capital += 1e6; s = step(s); assert(En.balances(s.b)); assert(!s.plan.study); sum += s.history.at(-1).want / 3; }
    n++; if (sum >= row.first.all[0] && sum <= row.first.all[1]) inside++;
  }
  assert(inside / n > 0.7, `${inside} of ${n}`);
  const s = newGame({ seed: 3, level: 'normal' }), w = k => { const p = Dm.make(s, k).by[s.plan.quality].find(p => p.price === s.plan.price).first.all; return (p[1] - p[0]) / (p[1] + p[0]); }; assert(w('quick') > w('survey') && w('survey') > w('test'));
  s.help = 'learn'; assert.equal(Dm.cost(s, 'quick'), 0); assert(Dm.cost(s, 'survey') > 0);
  const old = En.upgrade(JSON.parse(JSON.stringify(s))); assert.deepEqual(Dm.reports(old), []);
});

import * as Mail from '../docs/mail.js';
test('everything people have to say comes to the inbox once a month, and offers are answered there', () => {
  assert.equal(En.dated(0), 'January 2027'); assert.equal(En.dated(13), 'February 2028'); assert.equal(En.fy(1), 'FY2027');
  let offers = 0, said = 0; for (const [seed, place, help] of [[3, 'factory', 'normal'], [8, 'factory', 'learn'], [5, 'home', 'real'], [12, 'factory', 'normal']]) {
    let s = newGame({ seed, level: 'normal', setup: { place } }); s.help = help; assert(Mail.collect(s)); assert(!Mail.collect(s)); assert(Mail.unread(s) >= 1);
    for (let i = 0; i < 20 && !s.over; i++) { bots.careful(s); if (s.month === 4 && place === 'factory') s.plan.managers = { sales: true, cfo: true }; const had = Mail.list(s).find(x => Mail.open(s, x)); s.accepted = false; Mail.answer(s); s = step(s); if (had) { assert.equal(Mail.find(s, had.id).yes, false); assert(!Mail.open(s, Mail.find(s, had.id))); }
      if (s.over) break; const older = structuredClone(Mail.list(s)); assert(Mail.collect(s, () => [null, { id: 'x', s: 'Extra', b: 'Text', l: [] }])); const now = Mail.list(s).filter(x => x.m === s.month); assert(Mail.list(s).every(x => x.r || x.m === s.month) && !/bookkeeper/.test(JSON.stringify(s.mail))); if (older.length < 20) assert(older.every(x => Mail.list(s).some(y => y.id === x.id))); assert.equal(now.length, new Set(now.map(x => x.id)).size); assert(Mail.list(s).length <= 40);
      assert.equal(now.some(x => Mail.open(s, x)), !!s.offer); assert.equal(s.mail.some(x => x.m === s.month && x.s === s.news?.title), !!s.news && !/owes more/.test(s.news.title)); offers += !!s.offer; for (const x of now) { assert(x.f?.n && x.b.length && x.s); assert(!/undefined|NaN|null/.test(JSON.stringify([x.s, x.b, x.f]))); if (help === 'real') assert(x.f.n !== 'Your advisor'); }
      const cp = structuredClone(s), was = Mail.tidy(cp); assert(Mail.list(cp).every(x => Mail.waits(cp, x))); assert.equal(Mail.list(cp).some(x => Mail.open(cp, x)), !!s.offer); assert.equal(Mail.list(cp).length + Mail.archive(cp).length, s.mail.length); Mail.put(cp, was); assert.deepEqual(Mail.list(cp).filter(x => was.includes(x.id)).length, was.length); Mail.readAll(cp); assert.equal(Mail.unread(cp), 0); if (i === 9) Mail.tidy(s);
      const v = now.find(x => x.v); if (v) { said++; Mail.read(s, v.id); assert.equal(s.heard[v.v].m, s.month); assert(v.r); } }
  }
  assert(offers > 2 && said > 2);
});

import * as Mg from '../docs/margin.js';
test('research is only ranges, the truth can be anywhere in them, and looking twice gives nothing away', () => {
  const at = [0, 0, 0, 0, 0, 0]; let out = 0, n = 0;
  for (let i = 1; i <= 60; i++) {
    const s = newGame({ seed: i * 17, level: 'normal', name: 'q' + i, setup: { place: i % 2 ? 'home' : 'factory' } }), x = Dm.make(s, 'survey'), l = x.by[s.plan.quality], p = l[i % l.length], t = Dm.exact(s)(p.price), [lo, hi] = p.first.all, k = (t.web + t.shops - lo) / (hi - lo);
    assert.deepEqual(Dm.make(s, 'survey'), x); const later = structuredClone(s); later.month = 1; assert(lo < hi); n++; if (k < 0 || k > 1) out++; else at[Math.min(4, Math.floor(k * 5))]++;
    const a = Rs.about(s, 'market', 7.3, 0.12, 0.2, 100); assert(a.lo < a.hi); assert.deepEqual(a, Rs.about(s, 'market', 7.3, 0.12, 0.2, 100));
  }
  assert(at[2] / n < 0.35, 'the middle is no safe guess: ' + at); assert(at[0] + at[1] > n * 0.15 && at[3] + at[4] > n * 0.15, String(at)); assert(out > 0 && out < n * 0.3, 'outside ' + out);
  const s = newGame({ seed: 5, level: 'normal' }); s.know = Object.fromEntries(s.rivals.list.map(v => [v.id, { p: 100 }])); let k = s; for (let i = 0; i < 4; i++) { bots.careful(k); k = step(k); }
  for (const v of k.rivals.list) for (const key of ['brand', 'sat', 'unit', 'margin', 'cash', 'rev', 'sold']) { const e = Rs.est(k, v, key); if (e) assert(e.lo < e.hi, key + JSON.stringify(e)); }
});
test('marginal revenue meets marginal cost where the profit really is close to its best', () => {
  let good = 0, n = 0; for (const place of ['home', 'factory']) for (let i = 1; i <= 8; i++) {
    const s = newGame({ seed: i * 13, level: 'normal', name: 'z' + i, setup: { place } }), before = JSON.stringify(s); assert.equal(Mg.market(s), null); assert.equal(Mg.meet(s), null); assert(Mg.one(s, 990, 20).cost > 0); assert(!Mg.one(s, 990, 20).gain); assert.equal(JSON.stringify(s), before);
    Dm.order(s, 'survey'); const m = Mg.market(s), l = Mg.steps(s, m), b = Mg.meet(s, m); assert(m && b.price[0] < b.price[1] && b.pairs[0] < b.pairs[1]); l.forEach((x, j) => { assert(x.to > x.from); if (j) assert.equal(x.from, l[j - 1].to); }); assert.equal(l.at(-1).to, Infinity);
    const t = Dm.exact(s), cost = q => l.reduce((a, x) => a + Math.max(0, Math.min(q, x.to) - x.from) * x.mc, 0), profit = p => { const y = t(p); return y.web * p + y.shops * p * Co.wholesaleShare - cost(y.web + y.shops); }; let best = -Infinity; for (let p = 600; p <= 1600; p += 50) best = Math.max(best, profit(p));
    n++; if (profit((b.price[0] + b.price[1]) / 2) > best * 0.85) good++;
    // More pairs than anybody wants bring in less than when people are waiting, and a price nobody was asked about gives no figures
    const few = Mg.one(s, s.plan.price, 0), many = Mg.one(s, s.plan.price, m.q(s.plan.price)[1] + 5); assert.equal(few.wait, 'all'); assert.equal(many.wait, 'none'); assert(many.gain[1] < few.gain[0]); assert.equal(Mg.month(s, m.hi * 1.5, 50, 1000, m), null);
    const z = Mg.month(s, s.plan.price, 50, 1000, m); assert(z.profit[0] <= z.profit[1] && z.want[0] < z.want[1]);
  }
  assert(good / n > 0.85, `${good} of ${n}`);
  for (const [seed, place, help] of [[3, 'factory', 'normal'], [4, 'home', 'real'], [8, 'factory', 'learn']]) { let s = newGame({ seed, level: 'easy', setup: { place } }); s.help = help; for (let i = 0; i < 14 && !s.over; i++) { bots.careful(s); const x = JSON.stringify([Mg.next(s), Mg.steps(s)]); assert(!/NaN|undefined/.test(x), x); for (const y of Object.values(Mg.next(s))) assert(y.gain[0] <= y.gain[1] && y.cost > 0, JSON.stringify(y)); if (i === 5) s.plan.price += 150; if (i === 3) Dm.order(s, 'quick'); s = step(s); } }
});

test('a demand report tells the whole market apart from the player\'s own demand', () => {
  let inside = 0, n = 0; for (const place of ['home', 'factory']) for (let i = 1; i <= 12; i++) {
    let s = newGame({ seed: i * 19, level: 'normal', name: 'w' + i, setup: { place } }); for (let j = 0; j < i % 4; j++) { bots.careful(s); s = step(s); } const before = JSON.stringify(s), x = Dm.make(s, 'survey'), t = Dm.whole(s).first; assert.equal(JSON.stringify(s), before); assert.deepEqual(Dm.make(s, 'survey').market, x.market);
    for (const v of ['first', 'known']) for (const [a, b] of Object.values(x.market[v])) assert(a >= 0 && a < b); const own = x.by[s.plan.quality].find(p => p.price === s.plan.price).first.all; assert(x.market.first.all[0] > own[0], 'larger than one company');
    const [a, b] = Dm.part(x.market.first.all, own); assert(a < b && b <= 100); n++; if (t.all >= x.market.first.all[0] && t.all <= x.market.first.all[1]) inside++; assert(Math.abs(Object.entries(t).reduce((q, [k, v]) => q + (k === 'all' ? -v : v), 0)) < 1e-6);
  }
  assert(inside / n > 0.7, `${inside} of ${n}`);
});

test('the profit band peaks where marginal revenue meets marginal cost, and the pairs follow the price', () => {
  let n = 0, ok = 0; for (const kind of ['quick', 'survey', 'test']) for (const place of ['home', 'factory']) for (let i = 1; i <= 6; i++) {
    const s = newGame({ seed: i * 13, level: 'normal', name: 'z' + i, setup: { place } }); Dm.order(s, kind); const m = Mg.market(s), b = Mg.meet(s, m), f = Mg.fixed(s), l = Mg.steps(s, m), best = [0, 1].map(j => { let k = [0, -Infinity]; for (let p = m.lo; p <= m.hi; p += 10) { const v = Mg.band(s, p, f, m, l); assert(v[0] <= v[1]); if (v[j] > k[1]) k = [p, v[j]]; } return k[0]; });
    n++; if (best.every(p => p >= b.price[0] - 30 && p <= b.price[1] + 30)) ok++;
    let before = Infinity; for (let p = m.lo; p <= m.hi; p += 50) { const q = Mg.pairsAt(m, p); assert(q <= before); before = q; if (q > 20) assert(Math.abs(Mg.priceAt(m, q) - p) < 25, `${p} ${Mg.priceAt(m, q)}`); }
  }
  assert(ok / n > 0.9, `${ok} of ${n}`);
});
test('a demand report can be ordered in any month, also when the year is about to close',()=>{let s=newGame({seed:4,level:'easy'});for(let i=0;i<37&&!s.over;i++){if(i>21)assert(Dm.make(s,'quick').market);s.b.cash+=2e5;s.b.capital+=2e5;s.plan.make=300;s=step(s)}});
import * as Ch from '../docs/choice.js';
test('all companies share the same customers: what one wins the others lose, and the same shoe for less wins', () => {
  const s = newGame({ seed: 7, level: 'normal' }), at = (f, x = structuredClone(s)) => { f(x); return x; }, sold = x => M.shared(x, En.pulls(x)), mid = x => x.rivals.list.find(v => v.id === 'midtown'), base = sold(s);
  assert(Math.abs(base.parts.reduce((a, p) => a + p.to, 0) + base.you + base.none - 100) < 1e-6);
  const same = (d, x = at(y => { y.plan.price = 1000; Object.assign(mid(y), { price: 1000 + d, brand: 40 }); })) => sold(x).parts.find(p => p.id === 'midtown').to; assert(same(-150) > same(0) * 1.25 && same(0) > same(150) * 1.25);
  const cheap = at(x => { mid(x).price = 760; }), dear = at(x => { mid(x).price = 1300; }); assert(En.demand(cheap).online < En.demand(s).online && En.demand(dear).online > En.demand(s).online);
  const low = at(x => { x.plan.price = 850; }); for (const k of Ch.IDS) assert(sold(low).all[k] < base.all[k], k); assert(sold(low).you > base.you);
  const r = M.reasons(at(x => { x.plan.price = 1200; }), mid(s)); assert(r.find(x => x.id === 'price').n > 0 && r.every(x => Number.isFinite(x.n)));
});
test('good profits draw new companies, prices come down, and weak ones leave', () => {
  let came = 0, left = 0, up = 0, n = 0; for (let k = 0; k < 6; k++) { let s = newGame({ seed: k * 17 + 2, level: 'easy' }); const std = () => { const l = s.rivals.list.filter(v => !v.closed && v.quality === 'basic').map(v => v.price); return l.length ? Math.min(...l) / (s.pay.prices || 1) : 760; }, first = std(); for (let i = 0; i < 84; i++) { s.over = false; s.b.cash += 1e5; s.b.capital += 1e5; s.plan.make = 300; s = step(s); assert(s.rivals.list.filter(v => !v.closed).length <= Co.choice.most); }
    came += s.rivals.list.filter(v => v.entered !== undefined).length; left += s.rivals.list.some(v => v.moves.some(m => /^(Left the market|Closed)/.test(m.text))); up += std() > first; n++; } assert(came >= n, came); assert(left > 0); assert(up <= 1, up);
});
test('the same shoe and price do well in one country and badly in another', () => {
  const pull = (id, q, k) => { const p = Ch.prefs(id), ref = Co.qualities.find(x => x.id === q); return Ch.total(Ch.price(q, k - 1, p)) * ref.reach * (Co.markets.find(x => x.id === id).taste[q]); }, best = (id, q) => [0.8, 0.95, 1.1, 1.3].map(k => [k, pull(id, q, k) * (k * Co.qualities.find(x => x.id === q).ref - 420)]).sort((a, b) => b[1] - a[1])[0][0];
  assert(pull('no', 'premium', 1) / pull('no', 'basic', 1) > 2 * pull('de', 'premium', 1) / pull('de', 'basic', 1)); assert(best('no', 'premium') > best('de', 'premium')); assert(new Set(Co.markets.map(m => JSON.stringify(m.prefs))).size === Co.markets.length);
});
test('companies saved before the real market keep their orders at first', () => {
  let n = 0; for (const file of ['0.45', '0.55', '0.2', '0.6', '0.15', '0.17']) { let t; try { t = readFileSync(new URL(`./save-${file}.json`, import.meta.url)); } catch { continue; } const s = En.upgrade(JSON.parse(t)), h = s.history.at(-1); if (!h?.market?.factor) continue; n++; const p = En.pulls(s), all = M.shared(s, p), now = Ch.total(Ch.times(p, all.all)) / Ch.total(p); assert(Math.abs(now * (1 - all.lost) / h.market.factor - 1) < 0.03, `${file} ${now} ${h.market.factor}`); assert(step(s).month === s.month + 1); } assert(n > 1, n);
});
test('an order that was cut because the storage was full goes back up when there is room, unless another number is chosen', () => {
  const s = newGame({ seed: 3, level: 'normal', setup: { place: 'home' } }), top = En.storage(s), clean = (f, x = structuredClone(s)) => { f(x); return En.cleanPlan(x); };
  s.plan.make = 100; En.cleanPlan(s); assert(!s.plan.wish);
  const full = clean(x => { x.units = top - 30; }); assert.equal(full.plan.make, 30); assert.equal(full.plan.wish, 100);
  const none = clean(x => { x.units = top; }, structuredClone(full)); assert.equal(none.plan.make, 0); const back = clean(x => { x.units = 0; }, structuredClone(none)); assert.equal(back.plan.make, 100); assert(!back.plan.wish);
  const other = clean(x => { x.plan.make = 20; }, structuredClone(full)); assert(!other.plan.wish); assert.equal(clean(x => { x.units = 0; }, other).plan.make, 20);
  const most = structuredClone(s); most.units = top - 40; En.atMost(most); En.cleanPlan(most); assert.equal(most.plan.make, 40); assert.equal(clean(x => { x.units = 0; }, most).plan.make, top);
  let g = structuredClone(s), cut = 0, up = 0; g.plan.make = 90; for (let i = 0; i < 14 && !g.over; i++) { g.b.cash += 0; g.plan.ads = i > 5 ? { social: 20000 } : {}; g.plan.price = i > 5 ? 700 : 1400; g = step(g); if (g.plan.make < 90) { cut++; assert.equal(g.plan.wish, 90); } else if (cut) up++; assert(g.plan.make <= En.space(g)); } assert(cut && up, `${cut} ${up}`);
});
test('shoes from abroad come a month later, and nobody writes about the shelves', () => {
  let s = newGame({ seed: 5, level: 'normal', setup: { place: 'home' } }); s.plan.place = 'store'; s.plan.make = 0; s = step(s); s.plan.supplier = 'direct'; s.plan.make = 400; s.plan.ads = { social: 30000 }; En.cleanPlan(s); s = step(s);
  const h = s.history.at(-1); assert.equal(h.sold, 0); assert(h.missed > 100); assert.equal(h.late, 1); assert.equal(s.units, 400); assert(step(s).history.at(-1).sold > 0);
});
test('own production can be topped up with bought pairs, also while the lines and the staff are on their way', () => {
  for (const [fill, workers] of [['agent', 0], ['agent', 2], ['direct', 0], [undefined, 0]]) {
    let s = newGame({ seed: 5, level: 'normal', setup: { place: 'home' } }); s.b.cash += 2e6; s.b.capital += 2e6; s.plan.place = 'store'; s.plan.make = 100; En.cleanPlan(s); s = step(s); s.plan.make = 400; Object.assign(s.plan, { place: 'factory', lines: 1, workers, fill }); En.cleanPlan(s); s = step(s); assert.equal(s.history.at(-1).made, 400); assert.equal(s.place, 'factory');
    s.plan.make = 600; En.cleanPlan(s); const own = Math.min(500, workers * En.output(s)), n = s.plan.make, bill = En.bill(s), pay = s.b.payables; assert.equal(n, fill ? own + Math.max(600 - own, fill === 'direct' ? 400 : 0) : own);
    const [a, b] = En.split(s, n); if (fill) assert.equal(bill, a * En.materialCost(s) + b * En.fillPrice(s)); s = step(s); const h = s.history.at(-1); assert.equal(h.made, n); assert.equal(h.bought || 0, n - own); assert(balances(s.b)); if (fill === 'agent') assert(h.sold > 0 && s.b.payables >= bill && pay >= 0); if (fill === 'direct') assert(h.late && s.units >= n - own);
  }
});
test('raising the loan pays out the difference and nothing else', () => {
  let s = newGame({ seed: 4, level: 'normal' }); for (const want of [100000, 250000, 180000, 300000, 0]) { const had = s.b.loan; s.plan.make = 300; s.plan.loan = want - had; En.cleanPlan(s); const d = s.plan.loan; s = step(s); assert.equal(s.history.at(-1).cf.loan, d); assert.equal(s.b.loan, had + d); assert.equal(s.plan.loan, 0); }
});
import * as Shp from '../docs/stores.js';
const shopping = (f, n = 6, setup = { place: 'factory', position: 'value' }, seed = 2) => { let s = newGame({ seed, level: 'normal', setup }); s.b.cash += 2e6; s.b.capital += 2e6; for (let i = 0; i < n; i++) { s.plan.ads = { social: 40000 }; s.plan.make = 450; s.plan.workers = 3; s.plan.fill = 'agent'; f(s, i); En.cleanPlan(s); s = step(s); assert(balances(s.b), 'balance ' + i); } return s; };
test('a store answers the month after, says no with a reason or not at all, and takes the time there is for stores', () => {
  let s = newGame({ seed: 3, level: 'normal', setup: { place: 'home' } }); assert.equal(Shp.stop(s, 'sonjas'), 'new'); s.plan.make = 60; s = step(s); assert.equal(Shp.slots(s), 1); Shp.contact(s, 'nordens'); assert.equal(Shp.at(s, 'nordens').at, 'asked'); assert.equal(Shp.stop(s, 'sonjas'), 'full');
  Shp.contact(s, 'nordens'); assert.equal(Shp.at(s, 'nordens'), undefined); Shp.contact(s, 'nordens'); s = step(s); assert.equal(Shp.at(s, 'nordens').at, 'quiet'); assert.equal(Shp.stop(s, 'nordens'), 'wait');
  const l = shopping((x, i) => { if (i === 2) for (const id of ['vinden', 'steget', 'nordens']) Shp.contact(x, id); }, 3); assert.equal(l.stores.list.steget.at, 'talk'); assert(l.stores.mail.some(x => x.id === 'steget')); assert(['no', 'quiet'].includes(l.stores.list.nordens.at));
});
test('bargaining: a fair price is accepted, better terms are worth more, and pushing too hard ends the talks', () => {
  const s = shopping((x, i) => { if (i === 2) Shp.contact(x, 'steget'); }, 3), o = s.stores.list.steget.offer, top = Shp.most(s, 'steget', o), go = f => { const x = structuredClone(s); return [Shp.propose(x, 'steget', { ...o, ...f }), x.stores.list.steget]; };
  assert(o.price < top); assert.equal(go({ price: Math.floor(top) })[0], 'yes'); assert.equal(go({ price: Math.ceil(top) + 30 })[0], 'counter'); assert.equal(go({ price: Math.round(top * 1.6) })[0], 'no');
  for (const f of [{ wait: 3 }, { back: true }, { only: true }]) assert(Shp.most(s, 'steget', { ...o, ...f }) > top); assert(Shp.most(s, 'steget', { ...o, units: 300 }) < top); assert(go({ price: Math.ceil(top) + 30 })[1].offer.price > o.price);
  const x = structuredClone(s); let a, n = 0; while ((a = Shp.propose(x, 'steget', { ...o, price: Math.ceil(top) + 60 })) === 'counter') n++; assert.equal(a, 'no'); assert.equal(n, Co.bargain.rounds - 1);
});
test('a deal is delivered first, paid later, fined when pairs are missing, and ends when a store is let down or its time is out', () => {
  const deal = o => (x, i) => { if (i === 1) Shp.agree(x, 'steget', { price: 600, units: 80, wait: 2, back: false, only: false, months: 6, ...o }); if (o.make !== undefined && i > 1) { x.plan.make = o.make; delete x.plan.fill; x.plan.workers = 0; } };
  const s = shopping(deal({}), 6), l = s.history.slice(1); assert(l.every(h => h.deals > 40 && h.wholesale >= h.stores[0].sold)); assert(s.stores.list.steget.sold > 250); assert(s.due.some(x => x.in === 2 || x.in === 1));
  const end = shopping(deal({}), 8); assert.notEqual(end.stores.list.steget.at, 'deal');
  const bad = shopping(deal({ make: 0, units: 400, months: 12 }), 9); assert.equal(bad.stores.list.steget.at, 'no'); assert(bad.history.some(h => h.notes.some(n => /By the agreement that costs/.test(n))));
  const back = shopping(deal({ back: true }), 5); assert(back.history.at(-1).stores[0].back > 0);
  const out = shopping((x, i) => { deal({ months: 12 })(x, i); if (i === 2) Shp.give(x, 'steget'); }, 6); assert.equal(out.stores.list.steget.at, 'no');
});
test('a sales manager can look after the stores, and old companies get the same without a change', () => {
  const s = shopping((x, i) => { x.plan.managers = { sales: true }; x.plan.reps = 1; (x.stores ||= { list: {} }).by = true; }, 14); assert(s.history.some(h => h.notes.some(n => /sales manager/.test(n)))); assert(Object.keys(s.stores.list).length > 0);
});
import * as Upc from '../docs/upcoming.js';import { fixedCosts as fixedNow } from '../docs/insights.js';
test('the fixed costs from now on follow what has been decided, month by month', () => {
  let s = newGame({ seed: 5, level: 'normal' }); s.b.cash += 3e6; s.b.capital += 3e6; for (let i = 0; i < 14; i++) { s.plan.make = 300; s.plan.workers = 3; En.cleanPlan(s); s = step(s); } const at = i => Upc.sum(fixedNow(Upc.company(s, i)));
  assert(Math.abs(Upc.settled(s) - at(0)) < at(0) * 0.02); assert(Upc.lines(s).every(x => x.from === null));
  s.plan.place = 'depot'; En.cleanPlan(s); const l = Upc.lines(s), staff = l.find(x => x.name === 'Production staff'), rent = l.find(x => x.name === 'Production lines, rent'); assert.equal(staff.v, 0); assert(staff.from >= s.month + 2); assert.equal(rent.from, s.month + 1); assert(Upc.settled(s) < at(0) * 0.7);
  assert.equal(l.reduce((a, x) => a + x.v, 0), Upc.settled(s)); const c = Pr.ahead(s); assert.equal(c.fixed, Upc.settled(s)); assert(c.past.fixed > c.fixed); const guess = Upc.settled(s); for (let i = 0; i < Upc.SETTLED; i++) { s.plan.make = 200; s.eco.level = 0; s = step(s); } const now = Upc.sum(fixedNow(s)); assert(Math.abs(now / guess - 1) < 0.12, `${guess} ${now}`);
});
import * as Chg from '../docs/change.js';
const grown = (seed, months = 14) => { let s = newGame({ seed, level: 'normal', setup: { place: 'factory', position: 'value', sales: 'both' } }); s.b.cash += 3e6; s.b.capital += 3e6;
  for (let i = 0; i < months; i++) { s.plan.managers = { production: true, sales: true }; s.plan.ads = { social: 60000 }; s.plan.follow = true; s.plan.workers = Math.max(2, Math.min(s.lines * 4, Math.ceil(En.expected(s) * 1.1 / En.output(s)))); En.cleanPlan(s); s.plan.make = En.followed(s); s = step(s); } return s; };
test('the pairs follow the new shoe at once, and the managers plan the whole change', () => {
  let wins = 0, near = 0, n = 0; for (const seed of [4, 11, 18]) { const s = grown(seed), before = JSON.stringify(s), x = Chg.plan(s, 'premium'); assert.equal(JSON.stringify(s), before, 'nothing changes by asking'); assert(x.orders.first[0] < x.orders.first[1]); assert(x.workers === s.workers && x.price > s.plan.price); assert.equal(typeof x.yes, 'boolean');
    const only = structuredClone(s); only.plan.quality = 'premium'; only.plan.follow = true; En.cleanPlan(only); const d = En.demand(only); assert(Math.abs(En.expected(only) / (d.online + d.wholesale) - 1) < 0.35, `${En.expected(only)} ${d.online + d.wholesale}`);
    const all = structuredClone(s), done = Chg.apply(all, x); assert(done.some(y => y.key === 'price') && all.plan.quality === 'premium' && all.plan.price === x.price && all.plan.workers === x.staff); assert.equal(Chg.apply(structuredClone(s), x, true).length, 0, 'nobody has free rein');
    const run = z => { let l = []; for (let i = 0; i < 8; i++) { z.plan.follow = true; z.plan.make = En.followed(z); z = step(z); l.push(z.history.at(-1)); } return [z, l]; }; only.plan.make = En.followed(only); const [a, l] = run(all), [b] = run(only); wins += En.equity(a) > En.equity(b); n++;
    const first = l.slice(0, 3).reduce((t, h) => t + h.want, 0) / 3; near += first > x.orders.first[0] * 0.85 && first < x.orders.first[1] * 1.15; assert.equal(a.shift.to, 'premium'); assert.equal(a.shift.first.length, 2); }
  assert(wins >= 2 && near >= 2, `${wins} ${near} of ${n}`);
});
const broken = (seed = 4) => { let s = grown(seed, 14); s.b.cash += 2e7; s.b.capital += 2e7; s.plan.follow = true; s.lines = Math.max(s.lines, 12); s.plan.workers = 40; for (let i = 0; i < 3; i++) { En.cleanPlan(s); s = step(s); } s.managers = { ...s.managers, cfo: true, ceo: true }; s.plan.managers = { ...s.plan.managers, cfo: true, ceo: true }; return s; };
test('the variable cost of a pair comes from the books, and what moved it adds up', () => {
  let s = grown(4, 16); for (let i = 0; i < 10; i++) { const x = Va.moved(s), h = s.history.at(-1); assert(Math.abs(x.rows.reduce((a, y) => a + y[1], 0) - x.d) < 1e-6); assert(x.rows.every(y => y[2] && !/undefined|NaN/.test(y[2]))); assert(Math.abs(x.now.total + h.pl.material + h.pl.making + h.pl.goodsAbroad + h.pl.export + h.pl.shipping) < 1); s.plan.follow = true; s.plan.enter = i === 1 ? 'no' : null; En.cleanPlan(s); s = step(s); const no = Mk.get(s, 'no'); if (no) no.ads = 200000; }
  assert(Va.month(s.history.at(-1)).groups.some(g => g.id === 'no')); assert(Pr.even(s).avc > 0);
});
test('the work in a pair follows other prices over the years, and large changes are short where there is little room', () => {
  const s = newGame({ seed: 3, level: 'normal', setup: { place: 'factory', position: 'value', sales: 'both' } }); s.workers = 1; const was = En.labour(s), old = structuredClone(s); for (let i = 0; i < 20; i++) Pay.review(s); assert(Math.abs(En.labour(s) / was / Pay.prices(s) - 1) < 0.02); assert(Pay.worker(s) / 40000 > Pay.prices(s) * 1.1);
  old.pay.trade = old.pay.own = 2; old.pay.prices = 1.6; delete old.pay.skill; Pay.review(old); assert(old.pay.skill <= 1.0601, 'a little at a time'); const m = Pay.made(s, Pay.worker(s)); assert.equal(m.salary + m.fees, Pay.worker(s)); assert(m.today > 28000 && m.today < 40000);
  assert.equal(Dl.change(-460359, 1686523, { short: true }).text, '\u22122.1M'); assert.equal(Dl.change(-4, 300000, { short: true }).text, '\u2212300k');
});
test('the emergency meeting: the causes add up, who decided it is said, and every suggestion is what a yes sets', () => {
  const s = broken(), before = JSON.stringify(s.b), w = Cri.window(s); assert(w.broke && w.bad.length >= 2); assert.equal(Cri.alarm(s), true); const c = Cri.call(s); assert.equal(JSON.stringify(s.b), before);
  assert.equal(c.before + c.list.reduce((a, x) => a + x.v, 0), c.now); const idle = c.list.find(x => x.id === 'idle'); assert(idle.v < 0 && idle.by.by === 'you', JSON.stringify(c.list)); assert(c.list.every(x => x.t && !/undefined|NaN/.test(x.t + x.sub))); assert.equal(c.say.length, 4); assert(c.say.concat(c.no).every(x => x.t && !/undefined|NaN|null/.test(x.t + (x.no || ''))));
  assert(c.rows.length && c.rows[0].id === 'staff'); const sum = l => l.reduce((a, v) => a + v, 0); assert(Math.abs(sum(c.path) - sum(c.stay) - sum(c.rows.map(x => x.gain)) * 12) < 100); assert(sum(c.low) < sum(c.path) + 1); assert(c.rows.every(x => !/undefined|NaN|null/.test(x.t + x.sub)));
  const plan = JSON.stringify(s.plan); Cri.all(s); assert(c.rows.every(x => Cri.stands(s, x) === 'done'), JSON.stringify(c.rows.map(x => [x.sets, x.sets.map(y => Ord.KEYS[y[0]].get(s))]))); for (let i = c.rows.length - 1; i >= 0; i--) Cri.no(s, i); assert.deepEqual([s.plan.workers, s.plan.price, s.plan.promo], [JSON.parse(plan).workers, JSON.parse(plan).price, JSON.parse(plan).promo]); assert(c.rows.every(x => Cri.stands(s, x) === 'open'));
  Cri.all(s); const key = c.rows.flatMap(x => x.sets.map(y => y[0])).find(k => !['workers', 'follow', 'loan'].includes(k)); let t = step(s); if (key) assert(Chg.holds(t, key)); assert(!Chg.holds(t, 'dividend')); assert.equal(Cri.alarm(t), false, 'once in a crisis'); t = step(step(t)); const f = Cri.since(t); assert.equal(f.n, 3); assert(Math.abs(f.plan - sum(c.path.slice(0, 3))) < 10); const l = Cri.letter(t); assert(/3 months after/.test(l.s) && !/NaN|undefined/.test(l.b.join())); assert.deepEqual(JSON.parse(JSON.stringify(t.crisis)), t.crisis);
});
test('the managers only call an emergency meeting in a real one, and with a CEO who runs the company they have already acted', () => {
  let calls = 0; for (const seed of [4, 11]) { let s = grown(seed, 14); s.plan.managers.cfo = true; for (let i = 0; i < 14; i++) { s.plan.follow = true; En.cleanPlan(s); s = step(s); if (Cri.check(s)) { calls++; assert(s.history.slice(-2).every(h => h.pl.pretax < 0)); } } } assert(calls <= 2, String(calls));
  const s = broken(); delete s.crisis; Run.start(s); Cri.check(s); assert(s.crisis.auto && s.crisis.rows.some(x => x.yes && x.by === 'ceo')); const l = Cri.letter(s); assert(/emergency meeting/.test(l.s) && /already begun/.test(l.b.join())); Ord.rein(s); Mail.collect(s, () => [l]); assert(Mail.list(s).length);
  const n = broken(); n.managers.cfo = n.managers.ceo = false; n.plan.managers.cfo = n.plan.managers.ceo = false; assert.equal(Cri.alarm(n), false); assert(Cri.call(n)); assert(Cri.ready(newGame({ seed: 1, level: 'normal' })));
});
test('another shoe: what is counted is what a yes sets, and nobody pulls in another direction while it is young', () => {
  const s = grown(4); s.plan.promo = 'members'; s.plan.model = true; const x = Chg.plan(s, 'premium'); assert(x.path.length === 18 && x.stay.length === 18 && x.path[x.deep.i] === x.deep.v); assert(x.poor.low <= x.deep.v + 1e5 && x.poor.v <= x.path.reduce((a, v) => a + v, 0) * 1.5 + 1e6);
  assert(Math.abs(x.why.rev + x.why.goods + x.why.idle + x.why.rest - x.why.all) < 2); const c = structuredClone(s); Chg.apply(c, x); assert.equal(c.plan.promo, 'none'); assert.equal(c.plan.model, false); assert.equal(c.plan.price, x.price); assert.equal(c.plan.workers, x.staff); assert(c.plan.follow);
  c.plan.follow = true; const e = En.expected(c); assert(Math.abs(e / (x.start * En.expected({ ...s, plan: { ...s.plan, turn: null } })) - 1) < 0.02, 'the pairs are for the new shoe');
  let t = step(c); assert.equal(Chg.age(t), 1); assert.deepEqual(t.shift.path, x.path); for (const k of ['price', 'model', 'quality', 'hire_cfo']) assert(Chg.holds(t, k), k); assert(!Chg.holds(t, 'ads')); t.people.rein = { sales: 1e9, production: 1e9 }; const p = t.plan.price; Ord.rein(t); assert.equal(t.plan.price, p);
  // Half done: too few in production and a promotion that still runs. One yes sets the rest
  t = step(c); t.plan.workers = 1; t.plan.promo = 'members'; const r = Chg.rest(t); assert(r.list.some(y => y.key === 'promo')); const h = Chg.hands(t).to; if (h > 2) assert(r.list.some(y => y.key === 'workers' && y.to === h)); Chg.apply(t, r.x); assert.equal(Chg.rest(t), null);
  for (let i = 0; i < 6; i++) t = step(t); assert.equal(Chg.rest(t), null); assert(!Chg.holds(t, 'price'));
});
test('a plan for another shoe counts the customers abroad, and sets the price there', () => {
  const s = grown(4); s.b.cash += 5e7; s.b.capital += 5e7; s.plan.enter = 'no'; let t = step(s); for (let i = 0; i < 8; i++) { const mk = Mk.get(t, 'no'); if (mk) mk.ads = 300000; t.plan.follow = true; En.cleanPlan(t); t = step(t); }
  const h = t.history.at(-1); assert(h.abroad?.[0]?.sold > 50); const x = Chg.plan(t, 'premium'), y = Chg.steps(t, x).find(z => z.key === 'price_no'); assert(y && y.to > Mk.get(t, 'no').price); Chg.apply(t, x); assert.equal(Mk.get(t, 'no').price, y.to);
});
test('the CEO lets nobody go because of a new shoe, and never two in half a year', () => {
  const s = grown(4, 16); s.managers.cfo = s.plan.managers.cfo = true; assert.equal(Run.lean(s), null, 'no loss'); for (const h of s.history) { h.pl.pretax = -1e6; h.pl.odd = 0; h.pl.design = 0; } for (const p of Object.values(s.people.list)) p.start = -20; s.b.cash = 1e9; const x = Run.lean(s);
  if (x) { s.shift = { m: s.month - 2, to: s.plan.quality }; assert.equal(Run.lean(s), null); delete s.shift; s.gone = [{ id: 'cfo', why: 'ceo', m: s.month - 2, n: 'A' }]; assert.equal(Run.lean(s), null); }

});
test('managers with free rein see to their own areas, and the change is followed up', () => {
  const s = grown(4); s.people.rein = { sales: 300000 }; const x = Chg.plan(s, 'premium'), c = structuredClone(s); c.plan.quality = 'premium'; const done = Chg.apply(c, x, true); assert.deepEqual(done.map(y => y.key), ['price']); assert.equal(c.plan.workers, s.plan.workers);
  let z = c, said = 0; for (let i = 0; i < 8; i++) { z.plan.make = En.followed(z); z = step(z); const f = Chg.follow(z), v = Voice.voices(z).find(y => /-shift-/.test(y.id)); if (f) { said++; assert(v, String(i) + Voice.voices(z).map(y => y.id)); assert(!/NaN|undefined/.test(v.title + v.text)); assert(['shoe', 'edit'].includes(v.link[0])); } else assert(!v); } assert(said >= 3 && said <= 6, String(said)); const older = grown(4); older.plan.quality = 'premium'; const y = step(older); delete y.shift; const f = Chg.follow(y); assert(f.plain && f.n === 1); assert(Voice.voices(y).some(v => /-shift-/.test(v.id) && !/Infinity|NaN/.test(v.text)));
});
test('shares in a competitor: bought and sold in steps, booked by how much is owned, and the group adds up', () => {
  let trades = 0, controlled = 0, kinds = new Set();
  for (let g = 0; g < 4; g++) { let s = newGame({ seed: g * 77 + 5, level: 'normal', setup: { place: 'factory', position: ['value', 'premium', 'low'][g % 3], sales: 'both' } }); s.b.cash += 6e7; s.b.capital += 6e7;
    for (let i = 0; i < 40 && !s.over; i++) { s.plan.workers = 3; s.plan.make = Math.max(0, Math.round(En.expected(s) * 1.1 - s.units)) || 300;
      if (i > 6 && i % 4 === g) { const l = s.rivals.list.filter(v => !v.closed), v = l[(i * 7 + g) % l.length]; s.plan.stake = { id: v.id, to: [15, 30, 60, 100, 0, 40, 5][(i + g) % 7] }; }
      if (i > 25 && i % 9 === 3) { const v = s.rivals.list.find(x => De.held(s, x.id) > 50); if (v) { s.plan.buy = v.id; delete s.plan.stake; } }
      for (const v of s.rivals.list) if (v.ruled && g % 2) v.pays = 1;
      En.cleanPlan(s); const p = s.plan.stake, eq = En.equity(s), cash = s.b.cash, cost = Sa.planned(s); if (p) trades++; s = step(s); const h = s.history.at(-1); if (p && !s.deals.some(d => d.m === h.m)) assert.equal(h.cf.deals, -cost);
      assert(balances(s.b)); assert.equal(s.b.shares, Object.values(s.shares).reduce((a, x) => a + x.book, 0)); for (const x of Sa.list(s)) kinds.add(x.kind); assert.equal(bridge(h).reduce((a, x) => a + x[1], 0), s.b.cash - cash); assert.equal(En.equity(s) - eq, h.pl.net);
      const q = Sa.grouped(s.history).at(-1); assert.equal(R.valueOf(q, 'assets'), R.valueOf(q, 'debts')); assert.equal(q.pl.mine, h.pl.net); assert.equal(R.valueOf(q, 'change'), q.b.cash - q.open.cash); if (h.group) controlled++; } }
  assert(trades > 12 && controlled > 5 && kinds.size === 3, [trades, controlled, [...kinds]].join());
});
test('a share price follows what the company earns, control costs more, and owners who notice want more', () => {
  let s = newGame({ seed: 82, level: 'normal', setup: { place: 'factory', position: 'premium', sales: 'both' } }); s.b.cash += 6e7; s.b.capital += 6e7; for (let i = 0; i < 12; i++) { s.plan.make = 300; s.plan.workers = 3; s = step(s); }
  const v = s.rivals.list.filter(x => !x.closed).sort((a, b) => De.value(b).ebitda - De.value(a).ebitda)[0], x = De.value(v); assert.equal(x.worth, Math.round(Math.max(x.own, x.ebitda * x.times + x.net))); assert(x.times >= Co.deals.years * 0.7 && x.times <= Co.deals.years * 1.4);
  assert(Sa.price(s, v, 60) / 60 > Sa.price(s, v, 10) / 10); s.plan.stake = { id: v.id, to: 19 }; En.cleanPlan(s); const before = Sa.market(v) / De.value(v).worth; s = step(s); const w = De.find(s, v.id); assert.equal(De.held(s, v.id), 19); assert(Sa.market(w) / De.value(w).worth > before);
  assert(-Sa.price(s, w, 0) < Sa.market(w) * 0.19); assert.equal(Rs.level(s, v.id) < 2, true); s.shares[v.id].own = 60; assert.equal(Rs.level(s, v.id), 4); // whoever decides sees the books
  const poor = structuredClone(s); poor.shares = {}; poor.b.cash = 1000; poor.plan.stake = { id: v.id, to: 30 }; En.cleanPlan(poor); assert.equal(poor.plan.stake, undefined);
  const old = JSON.parse(JSON.stringify(newGame({ seed: 4 }))); old.v = 20; delete old.shares; delete old.b.shares; const up = En.upgrade(old); assert.deepEqual(up.shares, {}); assert.equal(up.b.shares, 0); step(up);
});
test('companies under control work together: the gains grow, cost once, and go further with an M&A manager', () => {
  const run = mna => { let s = newGame({ seed: 134, level: 'normal', setup: { place: 'factory', position: 'value', sales: 'both' } }); s.b.cash += 6e7; s.b.capital += 6e7; let start = null;
    for (let i = 0; i < 30; i++) { s.plan.workers = 3; s.plan.reps = 2; s.plan.make = Math.max(300, Math.round(En.expected(s) * 1.1)); if (mna && i > 10) s.plan.mna = true; if (i === 13) s.plan.stake = { id: 'neon', to: 60 }; if (i === 14) { s.plan.team = 'neon'; start = Mn.cost(De.find(s, 'neon')); } if (i === 5) { s.plan.team = 'neon'; En.cleanPlan(s); assert.equal(s.plan.team, undefined); }
      En.cleanPlan(s); const cash = s.b.cash; s = step(s); const h = s.history.at(-1); assert(balances(s.b)); assert.equal(bridge(h).reduce((a, x) => a + x[1], 0), s.b.cash - cash); if (i === 14) { assert.equal(s.shares.neon.team.cost, start); assert(Mn.degree(s, s.shares.neon) < 0.2); } }
    return s; };
  const a = run(true), b = run(false), v = De.find(a, 'neon'); assert.equal(Mn.degree(a, a.shares.neon), 1); assert.equal(Mn.degree(b, b.shares.neon), Co.together.alone); assert(Mn.volume(a) > 0 && Mn.shops(a) > 0 && v.help.office > 0); assert(En.bulkCut(a) > En.bulkCut(a, undefined, En.volume(a)));
  const g = Mn.gains(a, v); assert.equal(g.sum, g.list.reduce((t, x) => t + x[1], 0)); assert.equal(g.sum, g.mine + g.theirs); a.plan.stake = { id: 'neon', to: 30 }; En.cleanPlan(a); const c = step(a); assert.equal(c.shares.neon.team, undefined); assert.equal(Mn.volume(c), 0);
  assert(a.mna.name && a.pay && En.mnaCost(a) > 0 && fixedNow(a).some(x => x[0] === 'M&A manager' && x[1] === En.mnaCost(a)));
});
test('the M&A manager compares every open company, writes seldom, and says why', () => {
  let s = newGame({ seed: 134, level: 'normal', setup: { place: 'factory', position: 'value', sales: 'both' } }); s.b.cash += 6e7; s.b.capital += 6e7; assert.equal(Mn.view(s, s.rivals.list[0]), null); assert.equal(Mn.ready(newGame({ seed: 3, setup: { place: 'home' } })), false); let letters = 0, months = 0;
  for (let i = 0; i < 36; i++) { s.plan.workers = 3; s.plan.make = Math.max(300, Math.round(En.expected(s) * 1.1)); if (i > 7) s.plan.mna = true; En.cleanPlan(s); s = step(s); Post.arrive?.(s); if (!s.mna) continue; months++; const l = Mn.letter(s); if (l) { letters++; assert(l.title && l.text.length && l.text.every(x => !/undefined|NaN|null/.test(x))); }
    for (const x of Mn.all(s)) { assert(Mn.word(x)); assert(!/undefined|NaN/.test(Mn.say(s, x) + x.risks.join())); if (x.best) assert(x.best.worth >= x.best.price && x.best.price <= En.equity(s) * Co.mna.most); } }
  assert(letters > 1 && letters < months / 2, `${letters} ${months}`);
});
test('managers follow up a new price, and take it back or say so when it did not work', () => {
  const run = (rein, by = 1.35) => { let s = newGame({ seed: 5, level: 'normal', setup: { place: 'factory', position: 'low', sales: 'both' } }); s.b.cash += 3e6; s.b.capital += 3e6; const said = []; let old, back = null;
    for (let i = 0; i < 24; i++) { if (i < 9) { s.plan.reps = 1; s.plan.ads = { social: 25000, creators: 10000, outdoor: 0 }; } s.plan.make = s.history.length ? Math.round(En.expected(s) * 1.1) : 300; s.plan.workers = 3; if (i === 8) s.plan.managers = { cfo: true, production: true, sales: true, marketing: true }; if (i === 14) { old = s.plan.price; s.plan.price = Math.round(old * by / 10) * 10; }
      En.cleanPlan(s); s = step(JSON.parse(JSON.stringify(s))); if (i > 14) said.push(...Voice.voices(s).filter(v => v.id.startsWith('sales-after-price'))); if (rein && i >= 14) { s.people.rein = { sales: 300000 }; Ord.rein(s); if (s.plan.price === old && back === null) back = i - 14; } }
    return { s, said, back, old }; };
  const a = run(false); assert.equal(a.s.tried.find(x => x.k === 'price').by, 'you'); assert.match(a.said[0].title, /isn\u2019t working/); assert.match(a.said[0].text, /I would go back/); assert(!/undefined|NaN|null/.test(a.said.map(x => x.text).join()));
  assert(Af.failed(a.s, 'price', Math.round(a.old * 1.35), a.old)); assert(!Af.failed(a.s, 'price', a.old * 0.9, a.old)); assert.equal(run(true).back, 2);
  assert(!(run(false, 1.01).s.tried || []).some(x => x.k === 'price')); // a small change isn't worth a follow-up
});
test('shares in a competitor that owes more than it owns cost something, and the books hold', () => {
  let s = newGame({ seed: 82, level: 'normal', setup: { place: 'factory', position: 'premium', sales: 'both' } }); s.b.cash += 6e7; s.b.capital += 6e7; for (let i = 0; i < 8; i++) { s.plan.make = 300; s.plan.workers = 3; s = step(s); }
  const v = s.rivals.list.find(x => !x.closed); v.b.cash -= De.value(v).worth + 5e5; assert(De.value(v).worth < 0); let was = 0; for (let to = 1; to <= 100; to++) { const p = Sa.price(s, v, to); assert(p >= was); was = p; } assert(Sa.price(s, v, 10) > 0);
  for (const to of [10, 30, 0]) { s.plan.stake = { id: v.id, to }; En.cleanPlan(s); if (De.find(s, v.id)?.closed || !s.plan.stake) break; const cash = s.b.cash; s = step(s); assert(balances(s.b)); assert(Object.values(s.b).every(Number.isFinite)); assert.equal(bridge(s.history.at(-1)).reduce((a, x) => a + x[1], 0), s.b.cash - cash); if (to === 10) assert.match(s.history.at(-1).notes.join(), /Bought 10%/); assert((s.shares[v.id]?.book ?? 0) >= 0); }
});
test('a company that lost its books in 0.72.0 gets them back, and a sound one is left alone', () => {
  let s = newGame({ seed: 82, level: 'normal', setup: { place: 'factory', position: 'premium', sales: 'both' } }); s.b.cash += 6e7; s.b.capital += 6e7; for (let i = 0; i < 15; i++) { s.plan.make = 300; s.plan.workers = 3; if (i === 13) { s.plan.stake = { id: 'midtown', to: 10 }; En.cleanPlan(s); } s = step(s); }
  const sound = JSON.stringify(En.upgrade(structuredClone(s))); assert.equal(JSON.stringify(En.upgrade(JSON.parse(sound))), sound); const h = s.history.at(-1), kept = s.b.retained; assert(s.shares.midtown.book > 0);
  s.b.shares = s.b.retained = h.b.shares = h.b.retained = h.pl.shares = h.value = s.shares.midtown.book = s.shares.midtown.paid = s.ytd = s.plan.loan = null; s = En.upgrade(JSON.parse(JSON.stringify(s)));
  assert(balances(s.b) && balances(s.history.at(-1).b)); assert(Math.abs(s.b.retained - kept) < Math.abs(s.shares.midtown.book) * 0.2); assert.equal(s.ytd, JSON.parse(sound).ytd); assert.equal(s.history.at(-1).pl.net, PL.reduce((a, k) => a + s.history.at(-1).pl[k], 0));
  for (let i = 0; i < 3; i++) { s = step(s); assert(balances(s.b) && Object.values(s.b).every(Number.isFinite)); }
});
test('the managers’ advice is quick to read again, also after a new price', () => {
  let s = newGame({ seed: 23, level: 'normal', setup: { place: 'factory', position: 'premium', sales: 'both' } }); s.b.cash += 1e7; s.b.capital += 1e7;
  for (let i = 0; i < 43; i++) { if (i < 9) { s.plan.workers = 4; s.plan.reps = 1; s.plan.ads = { social: 60000, creators: 20000 }; s.plan.make = Math.max(300, Math.round(En.expected(s) * 1.15)); } if (i === 8) s.plan.managers = { cfo: true, production: true, sales: true, marketing: true }; En.cleanPlan(s); if (s.plan.follow) s.plan.make = En.followed(s); s = step(s); }
  assert.equal(s.month % 3, 1); Voice.voices(s); const all = Voice.voices(s); assert.deepEqual(Voice.news(s, 'sales', all), Voice.news(s, 'sales')); assert.deepEqual(Voice.shown(s, 'sales', all), Voice.shown(s, 'sales'));
  let n = 0; const t = performance.now(); for (let i = 0; i < 20; i++) { s.plan.price += 10; Voice.voices(s); n++; } assert((performance.now() - t) / n < 60);
});
test('a country is seen with the company’s own costs and yearly reports', () => {
  let s = newGame({ seed: 23, level: 'normal', setup: { place: 'factory', position: 'premium', sales: 'both' } }); s.b.cash += 1e7; s.b.capital += 1e7;
  for (let i = 0; i < 26; i++) { s.plan.workers = 4; s.plan.make = 500; if (i === 7) s.plan.enter = 'no'; En.cleanPlan(s); s = step(s); }
  const mk = s.markets[0]; assert(mk); const v = Mk.view(s, mk); assert(Number.isFinite(En.materialCost(v))); assert.deepEqual(An.yours(v, 2), An.yours(s, 2)); assert(An.yours(v, 2));
});
test('a company that loses money is priced for its customers, and what it gives is counted once and fades', () => {
  let s = newGame({ seed: 84, level: 'normal', setup: { place: 'factory', position: 'premium', sales: 'both' } }); s.b.cash += 6e7; s.b.capital += 6e7; s.plan.managers.cfo = true; for (let i = 0; i < 14; i++) { s.plan.make = 900; s.plan.workers = 4; s.plan.reps = 4; s = step(s); }
  const v = s.rivals.list.find(x => !x.closed), loss = structuredClone(s), w = De.find(loss, v.id); for (const h of w.hist) h.pre = -150000; w.red = 6; w.b.loan = 300000; w.b.cash = 300000; const x = De.value(w);
  assert(x.weak && x.worth > x.sales * Co.deals.name * 0.4); assert(De.ask(loss, w) > x.sales * 0.1, [De.ask(loss, w), x.sales].join());
  const g = De.gets(loss, w), d = En.demand({ ...loss, plan: { ...loss.plan, promo: 'none' } }, true); assert(Math.abs(g.scale / loss.scale * (d.online + d.wholesale) - g.online) < g.online * 0.1 + 2 || d.online + d.wholesale < Co.deals.pairs * loss.scale);
  const a = De.advise(loss, w); assert(a.low <= a.worth && a.worth <= a.high); assert(a.worth < x.sales * 3, [a.worth, x.sales].join()); assert(De.words(loss, w, a).join(' ').includes('in a row')); assert(!/NaN|undefined/.test(De.words(loss, w, a).join(' ')));
  s.plan.buy = v.id; const was = s.scale || 1; s = step(s); const top = s.scale; if (s.deals.length) { for (let i = 0; i < Co.deals.leaves + 2 && !s.over; i++) s = step(s); assert(Math.abs(s.scale - was - (top - was) * Co.deals.stays) < 0.002, [was, top, s.scale].join()); }
  const old = JSON.parse(JSON.stringify(loss)); old.mail = [{ id: 'x', m: 1, f: {}, s: 'Lyra would be worth buying', b: ['The owners want 200 000 kr. By my sums it is worth about 35 500 000 kr to us.'], l: [] }]; assert(!En.upgrade(old).mail[0].b[0].includes('35 500'));
});
test('growth compares with the same month last year, and a turn is told once', () => {
  let s = newGame({ seed: 91, level: 'normal', setup: { place: 'factory', position: 'premium', sales: 'both' } }); s.b.cash += 2e7; s.b.capital += 2e7; for (let i = 0; i < 27; i++) { s.plan.make = 500; s.plan.workers = 3; s = step(s); }
  const l = s.history; for (const [i, h] of l.entries()) h.pl.revenue = i < 12 ? 100000 : i < 24 ? 110000 : 90000;
  assert.equal(Gr.at(l, 0, 'revenue').d, null); assert.equal(Gr.at(l, 5, 'revenue').year, false); const x = Gr.at(l, 23, 'revenue'); assert(x.year && x.d.text === '+10%' && x.long.n === 12 && x.long.d.text === '+10%' && x.total === 1320000, JSON.stringify(x)); assert.equal(Gr.at(l, 16, 'revenue').long.n, 3);
  for (const k of Object.keys(Gr.SHOW)) for (let i = 0; i < l.length; i++) assert(Number.isFinite(Gr.at(l, i, k).now) && Number.isFinite(Gr.at(l, i, k).total));
  assert.equal(Gr.turn(s).dir, 'down'); assert(!/NaN|undefined|Infinity/.test(Gr.words(Gr.turn(s)).text)); s.managers = s.plan.managers = { ...s.managers, sales: true, cfo: true }; assert.equal(Voice.voices(s).filter(v => /-course-down/.test(v.id)).length, 1); assert.equal(Gr.turn({ ...s, history: l.slice(0, 17) }), null);
});
import * as Run from '../docs/running.js';
import * as Cri from '../docs/crisis.js';
import * as Va from '../docs/vary.js';
test('a CEO who runs the company closes month after month without the owner, by the rules', () => {
  const made = seed => { let s = newGame({ seed, level: 'normal', setup: { place: 'factory', position: 'premium', sales: 'both' } }); s.b.cash += 5e6; s.b.capital += 5e6; for (let i = 0; i < 9; i++) { s.plan.workers = 4; s.plan.reps = 1; s.plan.ads = { social: 60000, creators: 20000 }; s.plan.make = Math.max(30, Math.round(En.expected(s) * 1.15) - s.units); if (i === 8) s.plan.managers = { cfo: true, production: true, sales: true, marketing: true, ceo: true }; En.cleanPlan(s); s = step(s); } return s; };
  const play = (s, n, look) => { Ord.rein(s); for (let i = 0; i < n && !s.over; i++) { Mail.collect(s); look?.(s); if (s.plan.follow) s.plan.make = En.followed(s); En.cleanPlan(s); Ord.settle(s); s = step(s); assert(balances(s.b)); Ord.rein(s); } return s; };
  let inbox = 0, asks = 0, titles = [], loans = 0; const a = made(31), e0 = En.equity(a); Run.start(a, { keep: 3, loan: 0 }); const end = play(a, 48, s => { const l = Mail.list(s).filter(x => x.m === s.month); inbox += l.length; asks += l.filter(x => x.ask).length; titles.push(...l.map(x => x.s)); loans = Math.max(loans, s.plan.loan); assert.equal(Voice.voices(s).filter(v => /-(ask|hire|budget)-/.test(v.id)).length, 0); });
  assert(!end.over && En.equity(end) + end.paidOut > e0, [end.over, En.equity(end), e0].join()); assert(inbox < 20 && asks === 0, [inbox, asks].join()); assert.equal(loans, 0); assert(end.people.list.ceo.log.length > 10); assert(!end.markets?.length && !end.deals.length);
  const c = made(31); Run.start(c); c.people.calm = true; let n = 0; const calm = play(c, 30, s => { const l = Mail.list(s).filter(x => x.m === s.month); n += l.length; assert(l.every(x => x.crit || /-(bank|year|sum)$/.test(x.id)), JSON.stringify(l.map(x => x.id))); }); assert(n >= 2 && n < 8, String(n)); assert(calm.b.cash > 0);
  const old = JSON.parse(JSON.stringify(made(12))); old.people.rein = { ceo: 1000000 }; assert.equal(En.upgrade(old).people.run.keep, 3);
});
import * as Fp from '../docs/fpa.js';
import * as Ah from '../docs/ahead.js';
test('FP&A looks ahead as a range from what the company knows, holds most of the time, and splits the budget gap into parts that add up', () => {
  let hit = 0, all = 0; for (const seed of [5, 12, 19]) {
    let s = newGame({ seed, level: 'normal', setup: { place: 'factory', position: ['premium', 'value', 'low'][seed % 3], sales: 'both' } }); s.b.cash += 4e6; s.b.capital += 4e6; assert.deepEqual(Fp.outlook(s), []);
    for (let i = 0; i < 26 && !s.over; i++) {
      s.plan.workers = 4; s.plan.reps = 1; s.plan.analyst = true; s.plan.ads = { social: 50000, creators: 20000 }; s.plan.make = i ? Math.max(30, Math.min(En.capacity(s), Math.round(En.expected(s) * 1.15) - s.units)) : 300; En.cleanPlan(s); Mail.collect(s); s = step(s); if (!s.analyst || i < 4) continue;
      if (i % 6 === 5) { delete s.analyst.sim; const before = JSON.stringify(s), l = Fp.outlook(s); assert.equal(l.length, 12); Ah.all(s, 3); const f = s.analyst.sim; delete s.analyst.sim; assert.equal(JSON.stringify(s), before, 'changes nothing'); s.analyst.sim = f; Fp.note(s);
        const x = Fp.ahead(s); assert.equal(x.l.length, 12); for (const z of x.l) for (const k of Object.keys(Fp.KINDS)) assert(z[k].every(Number.isFinite) && z[k][0] < z[k][1] && z[k][1] < z[k][2], k + z[k]); for (const k of Object.keys(Fp.KINDS)) assert(x.y[k].every((v, j) => !j || v > x.y[k][j - 1])); assert(Math.abs(f.by.reduce((a, y) => a + y[1], 0) - 100) < 4, JSON.stringify(f.by));
        assert(Fp.ahead(s, { orders: 0.7 }).y.net[2] < x.y.net[2]); assert(Fp.ahead(s, { price: Math.round(s.plan.price * 1.3) }).l[3].rev.every(Number.isFinite)); assert(Fp.ahead({ ...s, month: s.month + 1 }) === null); }
      const h = Fp.held(s, 'net'); if (h && i % 6 === 5) { hit += h.hit; all += h.rows.length; } for (const z of Fp.past(s, 'net')) assert(z.y.length === 5 && Number.isFinite(z.v)); assert(Fp.aim(s).k >= 0.7 && Fp.aim(s).k <= 2);
      const at = s.month - 1, y = at - at % 12, b = s.budgets[En.yearOf(at)]; if (b) { b.plan.sales = b.plan.sales || 3e6; const g = Fp.gap(s, y, at); assert(Math.abs(g.parts.reduce((a, x) => a + x.v, 0) - g.d) < 12, [g.parts.reduce((a, x) => a + x.v, 0), g.d].join()); assert(Math.abs(g.show.reduce((a, x) => a + x.v, g.rest) - g.d) < 1); }
    }
  }
  assert(all > 20 && hit / all > 0.5, `${hit} of ${all}`);
  assert.equal(Co.analyst.name, 'FP&A manager');
});
test('an offer already in the inbox is answered by a CEO who takes over the same month, once', () => {
  let seen = 0; for (const seed of [31, 32, 33]) { let s = newGame({ seed, level: 'normal', setup: { place: 'factory', position: 'premium', sales: 'both' } }); s.b.cash += 5e6; s.b.capital += 5e6;
  for (let i = 0; i < 40; i++) {
    s.plan.workers = 4; s.plan.reps = 1; s.plan.managers = { cfo: true, production: true, sales: true, ceo: true }; s.plan.make = i ? Math.max(30, Math.min(En.capacity(s), Math.round(En.expected(s) * 1.1) - s.units)) : 200; En.cleanPlan(s);
    if (s.offer && s.history.length && En.has(s, 'ceo')) { const t = structuredClone(s), yes = Adv.advise(t)?.yes; Run.start(t); Ord.answer(t); assert(!Ord.taker(t) || t.took?.m === t.month); if (t.accepted) assert(t.took.yes); if (t.accepted) { seen++; t.accepted = false; Ord.answer(t); assert(!t.accepted, 'the owner can change it'); } }
    s = step(s); if (s.over) break;
  } }
  assert(seen > 0);
});


import * as Cr from '../docs/credit.js';
import * as Fa from '../docs/analyst.js';
import * as Rep from '../docs/reports.js';
test('a shop that closes costs what it owed, has its own line, and the insurance pays most of it three months later', () => {
  let s = newGame({ seed: 5, level: 'easy', setup: { place: 'factory', position: 'premium', sales: 'shops' } }); s.b.cash += 3e6; s.b.capital += 3e6; s.plan.managers = { cfo: true }; for (let i = 0; i < 4; i++) { s.lines = 3; s.plan.workers = 10; s.plan.make = 900; s = step(s, { noise: false }); }
  assert(s.b.receivables > 0); const few = Cr.part({ ...s, retailers: 5 }, true), many = Cr.part({ ...s, retailers: 200 }, true); assert(few === Co.credit.most && many === Co.credit.least);
  const hit = x => { const t = structuredClone(s); t.strategy.insure = x; const g = Cr.gone(t, true, 1); t.news = { title: 'x', text: '', ...g }; return { g, l: [1, 2, 3, 4].reduce(l => [...l, step(l.at(-1), { noise: false })], [t]) }; }, a = hit(false), b = hit(true), pl = x => x.l[1].history.at(-1).pl;
  assert.equal(pl(a).losses, -a.g.loss); assert.equal(pl(b).losses + b.l[1].history.at(-1).what.losses.reduce((n, x) => n - x[1], 0), 0); assert(pl(b).losses > pl(a).losses * 0.5); assert(b.l.every(x => balances(x.b)));
  assert(b.l[4].history.at(-1).cf.fromCustomers - a.l[4].history.at(-1).cf.fromCustomers >= b.g.cover * 0.95, 'paid after three months'); assert.equal(Cr.premium({ ...s, strategy: { ...s.strategy, insure: true } }, 0), 0);
  // An older save: the loss was among the other costs, and only the mail told
  const old = structuredClone(a.l[1]), h = old.history.at(-1); h.pl.other += h.pl.losses; delete h.pl.losses; delete h.what; for (const x of old.history) delete x.pl.losses; old.mail = [{ id: `${h.m}-news`, b: [`You will not be paid for ${En.fmt(a.g.loss)} kr of invoices.`] }]; delete old.strategy.insure; Cr.named(old); assert.equal(old.strategy.insure, false); assert.equal(h.pl.losses, -a.g.loss); assert.equal(h.pl.other, pl(a).other);
  for (const k of PL) for (const who of ['cfo', 'fpa']) { const x = Fa.explain(a.l[1], h.m, k, k, Rep.valueOf, who); assert(x.text && !/NaN|undefined|Infinity/.test(JSON.stringify(x)), k); } assert(Fa.explain(a.l[1], h.m, 'losses', '', Rep.valueOf, 'cfo').link);
});
test('two ways to hire: employees have notice, people on contract cost more and leave at once, for staff and managers', () => {
  const make = () => { const s = newGame({ seed: 4, level: 'easy' }); s.b.cash += 5e7; s.b.capital += 5e7; s.lines = 4; s.month = 30; s.staff = { workers: [1, 1, 10].map(at => ({ at })), reps: [{ at: 2 }], service: [] }; s.workers = s.plan.workers = 3; s.reps = s.plan.reps = 1; return s; }, w = Co.worker.wage;
  let s = make(); s.plan.workers = 6; s.plan.temps = { workers: 2 }; s.plan.make = 500; s = step(s); assert.deepEqual([s.workers, Sf.hired(s, 'workers'), Sf.wages(s, 'workers')], [6, 2, 4 * w + 2 * Pay.temp(w)]); assert.equal(s.staff.workers.find(x => !x.c && x.at === 31).n, 3);
  const before = s.b.cash; assert.equal(Object.fromEntries(I.fixedCosts(s))['Production staff'], 7 * w); assert(before); assert(En.labour(s) > En.labour(make()));
  // Fewer: those on contract go first and at once, employees after their notice
  const t = structuredClone(s); Sf.resize(t, 'workers', 4); assert(!t.plan.temps.workers); const u = step(t); assert.equal(u.workers, 4); assert.equal(u.staff.workers.filter(x => x.c || x.out).length, 0);
  Sf.resize(s, 'workers', 3); s = step(s); assert.equal(s.workers, 4); assert.equal(s.staff.workers.find(x => x.out).out, s.month + 2); for (let i = 0; i < 3; i++) s = step(s); assert.equal(s.workers, 3); assert(balances(s.b));
  // Managers, and FP&A
  for (const c of [0, 1]) { let m = make(); m.people.picks.cfo = { ...P.candidates(m, 'cfo')[1], ...(c ? { c: 1 } : {}) }; m.plan.managers.cfo = true; m.plan.analyst = c ? 'temp' : true; m = step(m); const one = En.role({ ...m, people: { ...m.people, list: { cfo: { ...P.get(m, 'cfo'), c: 0 } } } }, 'cfo').wage; assert.equal(En.role(m, 'cfo').wage, one * (c ? 2 : 1)); assert.deepEqual([P.notice(m, 'cfo'), P.notice(m, 'analyst')], c ? [0, 0] : [6, 6]);
    if (c) { const e = structuredClone(m); e.people.list.cfo.emp = 1; const f = step(e); assert.equal(P.notice(f, 'cfo'), 6); assert.equal(f.managers.cfo, true); assert(!P.get(f, 'cfo').c); }
    const gone = structuredClone(m); gone.plan.managers.cfo = false; gone.plan.analyst = false; assert.equal(step(m).history.at(-1).pl.other - step(gone).history.at(-1).pl.other, c ? 0 : 6 * (one + En.analystCost(m))); }
});

test('a job that becomes empty is said at once: who left, when and why, with somebody to say yes to, and a CEO who runs the company fills it', () => {
  for (const run of [0, 1]) for (const why of ['retired', 'pay']) { let s = newGame({ seed: 12, level: 'easy', setup: { place: 'depot', position: 'value', sales: 'both' } }); s.b.cash += 2e7; s.b.capital += 2e7; s.plan.managers = { cfo: true, sales: true, ceo: true }; for (let i = 0; i < 5; i++) { s.plan.make = 300; s = step(s); } s.people.rein = run ? { ceo: 1e6 } : {}; if (run) Run.start(s); Mail.collect(s);
    const name = P.get(s, 'cfo').name; if (why === 'retired') P.get(s, 'cfo').till = s.month + 1; else { P.left(s, 'cfo', 'pay', s.month + 1); delete s.plan.managers.cfo; } s = step(s); assert(!s.managers.cfo); const g = s.gone.find(x => x.id === 'cfo'); assert.deepEqual([g.n, g.why, g.m], [name, why, s.month]);
    Ord.rein(s); Mail.collect(s); const x = s.mail.find(y => y.id === `${s.month}-${why === 'retired' ? 'bye' : 'gone'}-cfo`); assert.equal(!!x?.ask, !run); assert.equal(!!x, !run || why === 'retired'); assert.equal(!!s.plan.managers.cfo, !!run); if (x) { assert(why === 'retired' ? x.f.n === name && x.b.length > 2 : x.s.startsWith(name)); assert(run || !x.a); } assert(!s.mail.some(y => /large enough/.test(y.s) && /CFO/.test(y.s))); s = step(s); assert.equal(!!s.managers.cfo, !!run); assert(balances(s.b)); }
});

test('the limits for free rein grow with the company and are never lowered, and several questions come in one email', () => {
  let s = newGame({ seed: 12, level: 'easy', setup: { place: 'depot', position: 'value', sales: 'both' } }); s.b.cash += 2e7; s.b.capital += 2e7; s.plan.managers = { cfo: true, sales: true, marketing: true }; for (let i = 0; i < 14; i++) { s.plan.make = 600; s = step(s); }
  const sales = s.history.slice(-12).reduce((a, h) => a + h.pl.revenue, 0) / 12; s.people.rein = { sales: 300000, marketing: 20000 }; P.widen(s); assert(P.limit(s, 'sales') >= Math.max(300000, sales)); assert(P.limit(s, 'marketing') >= 20000); assert.equal(P.limit(s, 'cfo'), undefined);
  P.allow(s, 'sales', 100000); assert.equal(P.limit(s, 'sales'), 100000); for (const h of s.history) h.pl.revenue *= 5; assert(Math.abs(P.limit(s, 'sales') / 500000 - 1) < 0.05); for (const h of s.history) h.pl.revenue /= 50; assert.equal(P.limit(s, 'sales'), 100000);
  s.people.rest = {}; s.auto = { m: s.month, by: [], done: [], notes: [], held: [['sales', 'model', true, 4e6], ['marketing', 'watch', 9000, 9e5]].map(([who, key, to, cost]) => ({ who, key, to, cost, need: cost, name: key, for: '', why: '', ask: 1 })) }; Mail.collect(s);
  const x = s.mail.find(y => y.k === 'limits'); assert(x && x.parts.length === 2 && Mail.about(s, x).length === 2); assert.equal(Mail.list(s).filter(y => /-ask-/.test(y.v || '')).length, 0); assert(Ord.wider(s.auto.held[0]) >= 4e6);
});

test('a country has somebody who runs it within the company policy, and loses orders without one', () => {
  let s = newGame({ seed: 21, level: 'easy', setup: { place: 'depot', position: 'value', sales: 'both' } }); s.b.cash += 3e7; s.b.capital += 3e7; s.plan.make = 900; s.plan.managers = { sales: true, marketing: true }; for (let i = 0; i < 4; i++) { s.plan.make = 900; s = step(s); }
  s.plan.enter = 'no'; s.plan.chief = { ...Ld.candidates(s, 'no')[2], id: 'no' }; const who = s.plan.chief.name; s = step(s); let mk = Mk.get(s, 'no'); assert.equal(mk.boss.name, who); assert.equal(mk.boss.start, s.month + mk.wait);
  for (let i = 0; i < 16; i++) { s.plan.make = 900; s = step(s); Ord.rein(s); mk = Mk.get(s, 'no'); if (mk.boss.start <= s.month) { assert(mk.price >= Ld.floor(s, 'no')); assert(mk.ads <= Ld.most(s, mk)); } assert.equal((s.auto?.done || []).filter(x => /_no$/.test(x.key)).length, 0); }
  assert(mk.boss.log.length > 2); const h = s.history.at(-1), far = h.abroad[0]; assert(far.boss > 0 && far.office > far.boss); assert(Number.isInteger(h.pl.officeAbroad)); { const t = structuredClone(s), x = { m: t.month, key: 'price_no', from: Math.round(mk.price * 0.8), to: mk.price, why: '' }; t.markets.find(y => y.id === 'no').boss.log.unshift(x); const j = Judge.jobs(t); assert(j.length && Number.isInteger(Judge.work(t, j[0]))); }
  // The owner's own choice is left alone, and the policy can be tightened
  s.strategy.policy = { ...Ld.policy(s), low: 100 }; Ld.act({ ...s, month: s.month }); mk.boss.acted = 0; mk.price = 100; Ld.act(s); assert(mk.price >= Ld.floor(s, 'no')); mk.boss.acted = 0; mk.boss.rest = { price: s.month + 3 }; mk.price = 700; Ld.act(s); assert.equal(mk.price, 700);
  // Letting them go costs the notice, and after a while the orders fall
  const cost = Ld.notice(s, 'no'); mk.out = true; s = step(s); mk = Mk.get(s, 'no'); assert(!mk.boss && s.history.at(-1).notes.some(t => t.includes('who ran Norway'))); assert(cost > 0); assert.equal(Ld.lead(s, mk), 1); assert(Ld.lead({ ...s, month: s.month + 20 }, mk) <= 0.8); assert.equal(Ld.empty(s).length, 1);
  Mail.collect(s); assert(s.mail.some(x => x.k === 'land' && x.ask && x.m === s.month)); Ld.hire(s, 'no', { ...Ld.pick(s, 'no'), c: 1 }); s = step(s); mk = Mk.get(s, 'no'); assert(mk.boss.c); assert.equal(Ld.notice(s, 'no'), 0);
  // One who retires writes a goodbye email, and somebody has to be chosen
  mk.boss.till = s.month + 1; mk.boss.start = s.month - 30; s = step(s); mk = Mk.get(s, 'no'); assert(!mk.boss); Mail.collect(s); const x = s.mail.find(y => y.k === 'bye'); assert(x && x.ask && x.l[0][1] === 'land' && x.f.as === 'Country manager, Norway'); assert.equal(s.mail.filter(y => y.k === 'land' && y.m === s.month).length, 0);
  // An older game gets time to find somebody
  const old = structuredClone(s); delete old.markets[0].by; const up = En.upgrade(old); assert.equal(up.markets[0].by, up.month + 6);
});

test('nobody is hired for a peak shorter than the notice', () => {
  let s = newGame({ seed: 8, level: 'easy', setup: { place: 'factory', position: 'value', sales: 'both' } }); s.plan.managers = { production: true }; s.plan.make = 300; for (let i = 0; i < 8; i++) s = step(s, { noise: false }); s.lines = 4;
  for (let m = 0; m < 12; m++) { const t = { ...s, month: s.month + m }, one = En.output(t), at = [1, 2, 3, 4].map(i => En.expected(t, t.month + i)), y = Adv.crewWorth(t, 40), n = y.all; assert(y.temp >= 0 && y.temp <= n); assert(n >= t.plan.workers && n <= Math.max(t.plan.workers, Math.ceil(Math.max(...at) / one))); if (n > t.plan.workers) assert(at.filter(x => x > (n - 1) * one).length >= 1); }
  const t = structuredClone(s); t.plan.workers = Math.max(0, t.workers - 1); assert(/leaves after/.test(Adv.leaving(t)));
});

test('managers grow old, say so a year ahead, and a successor learns the job beside them', () => {
  const made = (q = 9) => { let s = newGame({ seed: q, level: 'easy' }); s.b.cash += 9e6; s.b.capital += 9e6; s.plan.managers = { ...team, ceo: true }; s.plan.analyst = true; s.plan.make = 400; s = step(s); return s; }, ahead = (s, n) => { for (let i = 0; i < n; i++) { s.plan.make = 400; s = step(s); assert(balances(s.b)); } return s; };
  for (const { id } of Co.managers) for (const c of P.candidates(made(), id)) assert(c.age >= 29 && c.age <= 62);
  let s = made(); for (const p of [...Object.values(s.people.list), s.analyst]) { const a = P.age(s, p); assert(a >= 29 && a < 63); assert((p.till - p.birth) / 12 >= 64 && (p.till - p.birth) / 12 < 68); }
  s = made(); const p = P.get(s, 'cfo'); p.birth += s.month + 7 - p.till; p.till = s.month + 7; assert.equal(P.retires(s, 'cfo'), 7); assert.equal(P.retires(s, 'sales'), null); assert(Voice.voices(s).some(v => /^cfo-retire-/.test(v.id)));
  // Nobody is chosen: the job is empty, and there is no notice to pay. With a successor there are two for a while, and then one who knows the job
  const none = ahead(structuredClone(s), 7); assert(!En.has(none, 'cfo') && !none.plan.managers.cfo); assert(!(none.history.at(-1).what?.other || []).some(x => /Notice/.test(x[0])));
  const c = P.candidates(s, 'cfo')[1]; P.succeed(s, 'cfo', c); assert(!Voice.voices(s).some(v => /^cfo-retire-/.test(v.id))); const one = En.managerCost(s); let t = ahead(s, 4); assert.equal(P.beside(t).length, 1); assert(En.managerCost(t) > one); t = ahead(t, 3);
  assert.equal(P.get(t, 'cfo').name, c.name); assert(En.has(t, 'cfo') && !P.heir(t, 'cfo')); const own = P.get(t, 'cfo'); assert.equal(t.month - own.start, 3); assert(t.history.at(-1).notes.some(n => /retired/.test(n)));
  // The CEO who runs the company finds the others' successors, and the owner finds the CEO's
  const r = structuredClone(s); delete r.people.heirs; Run.start(r); r.people.list.ceo.till = r.month + 5; Ord.rein(r); assert(P.heir(r, 'cfo') && !P.heir(r, 'ceo')); assert(Voice.voices(r).some(v => /^ceo-retire-/.test(v.id))); assert(!Voice.voices(r).some(v => /^cfo-retire-/.test(v.id)));
  // A company from before: nobody leaves for two years, and never two in the same month
  const old = JSON.parse(JSON.stringify(made(4))); for (const q of [...Object.values(old.people.list), old.analyst]) { delete q.birth; delete q.till; } const up = En.upgrade(old), l = [...Object.values(up.people.list), up.analyst].map(q => q.till - up.month); assert(l.every(n => n >= 30)); assert.equal(new Set(l).size, l.length);
  const f = ahead(made(), 1); f.analyst.till = f.month + 1; const g = step(f); assert(g.analyst && g.analyst.start === g.month && g.analyst.name !== undefined);
});
test('a sales team can be as large as the shops need, and a number the owner sets is left alone', () => {
  let s = grown(4, 10); s.plan.managers = { cfo: true, sales: true }; s = step(s); s.retailers = 344; s.reps = s.plan.reps = 12; s.staff = null; s = En.upgrade(s); const need = En.repsFor(s); assert(need > 12 && need < 25, String(need)); assert(En.shopRoom(s, need) >= 344 && En.shopRoom(s, need - 1) < 344);
  s.b.cash += 1e8; s.b.capital += 1e8; const o = structuredClone(s); Ord.mad(o); assert(o.plan.reps >= 11 && o.plan.reps <= need, String(o.plan.reps)); /* only as many as pay for themselves */ s.plan.reps = need; En.cleanPlan(s); assert.equal(s.plan.reps, need); const t = step(s); assert.equal(t.reps, need); const w = structuredClone(s); w.plan.reps = w.reps = 12; w.staff = null; assert(step(t).retailers > step(step(En.upgrade(w))).retailers); assert(balances(t.b));
  const z = structuredClone(t); z.plan.reps = 10; En.cleanPlan(z); assert.equal(z.plan.reps, 10); z.people.rein = { sales: 1e7 }; P.get(z, 'sales').rest = { reps: z.month + 3 }; z.auto = null; Ord.rein(z); assert.equal(z.plan.reps, 10); z.plan.reps = 900; En.cleanPlan(z); assert.equal(z.plan.reps, Co.rep.most);
});
import * as Mz from '../docs/mail.js';
const firm = (n = 24, place = 'factory', position = 'value') => Fu.further({ level: 'normal', name: 'T', setup: { place, position, vision: 'steady' } }, n, 5);
const whole = s => { for (const h of s.history) for (const k of Object.keys(h.pl)) assert(Number.isInteger(h.pl[k]), k + ' ' + h.pl[k]); };
test('the bank stops payouts under its solidity line while there is a loan, and old loans keep their terms', () => {
  const s = firm(24); s.b.retained += 5e6; s.b.cash += 5e6; s.b.loan += 4e6; s.b.cash += 4e6; s.plan.loan = 0; const top = S.free(s); assert(top > 0);
  const t = structuredClone(s); t.b.cash -= top; t.b.retained -= top; assert(En.solidity(t.b) >= Co.bank.solid - 1, String(En.solidity(t.b))); const free = structuredClone(s); free.b.cash -= free.b.loan; free.b.loan = 0; assert.equal(S.bankLets(free), Infinity);
  const poor = structuredClone(s); poor.b.loan += 3e7; poor.b.cash += 3e7; assert(En.solidity(poor.b) < Co.bank.solid); assert.equal(S.free(poor), 0);
  const old = structuredClone(poor); delete old.oldLoan; const u = En.upgrade(old); assert.equal(u.oldLoan, u.b.loan); const dear = { ...structuredClone(poor), oldLoan: 0 }; assert(En.rate(dear) > En.rate(u)); assert(balances(step(u).b));
});
test('a member offer is for those who have bought before, and a launch price may come down once', () => {
  const s = firm(18); s.plan.promo = 'members'; assert.equal(En.shelfPrice(s), s.plan.price); assert.equal(En.againPrice(s), Math.round(s.plan.price * 0.9)); const t = step(s), h = t.history.at(-1); assert(h.pl.online < h.online * s.plan.price && h.pl.online > h.online * s.plan.price * 0.9); whole(t);
  s.plan.promo = 'sale'; assert.equal(En.shelfPrice(s), En.againPrice(s));
});
test('a new model follows the size of the company, and the price is set when the work starts', () => {
  const s = firm(24); const base = En.modelCost(s); for (const h of s.history) h.pl.revenue *= 100; const big = En.modelCost(s); assert(big > base * 5); s.plan.model = true; s.b.cash += 1e8; s.b.capital += 1e8; const t = step(s); assert(t.model > 0); const cost = En.modelCost(t); for (const h of t.history) h.pl.revenue = 0; assert.equal(En.modelCost(t), cost); whole(step(t));
});
test('the office costs more a person in a large company, little by little in an old one', () => {
  const s = { ...firm(24), workers: 100 }; s.eased = s.month; assert.equal(En.headCost(s), 1); s.month += 6; const half = En.headCost(s); s.month += 30; assert(half > 1 && En.headCost(s) > half); assert(En.headCost({ ...s, workers: 5, reps: 0 }) === 1); assert(Number.isInteger(En.officeCost(s)));
});
test('a bonus colours what each manager suggests, and no bonus doesn\u2019t', () => {
  const at = cap => { const s = firm(24); s.managers = { ...s.managers, sales: true, marketing: true, cfo: true, production: true }; s.plan.managers = { ...s.managers }; s.bonus = { ...s.bonus, rule: { cap, all: false } }; return s; };
  assert.equal(Pay.pull(at(0), 'sales'), 0); assert.equal(Pay.pull(at(15), 'sales'), 0.5); assert.equal(Pay.pull(at(30), 'sales'), 1); let less = 0;
  for (const c of [0, 30]) { const s = at(c), a = Pr.advice(s); assert(a === null || Number.isFinite(a.to ?? 0)); less += Adv.adBudget(s)?.to ?? 0; } assert(Number.isFinite(less));
});
test('one manager can be told off alone, then the others, and taking it back is for that one only', () => {
  let some = 0, rest = 0; for (const seed of [4, 11, 18, 25]) { let s = grown(seed, 10); s.plan.managers = { cfo: true, production: true, sales: true, marketing: true }; s = step(s); s.units = 0; s.b.inventory = 0; s.stockLabour = 0; for (const k of ['cash', 'capital']) s.b[k] += 0; s.sat = 45; s.plan.promo = 'sale';
    const before = JSON.stringify([s.plan, s.strategy]), w = Ord.wants(s, 'sales'); assert.equal(JSON.stringify([s.plan, s.strategy]), before); assert(w.done.every(x => x.who === 'sales' || x.key === 'loan'));
    const o = Ord.mad(s, 'sales'); assert.deepEqual(o.only, ['sales']); assert.equal(JSON.stringify(o.done.map(x => [x.key, x.to])), JSON.stringify(w.done.map(x => [x.key, x.to]))); assert.equal(Ord.mad(s, 'sales'), o); some += o.done.length;
    const t = structuredClone(s); Ord.mad(t, 'marketing'); assert.deepEqual(t.orders.only, ['sales', 'marketing']); Ord.undo(t, 'marketing'); assert.deepEqual(t.orders.only, ['sales']); assert(!t.orders.done.some(x => x.who === 'marketing')); assert.equal(JSON.stringify([t.plan, t.strategy]), JSON.stringify([s.plan, s.strategy]));
    Ord.undo(t, 'sales'); assert(t.orders.undone); assert.equal(JSON.stringify([t.plan, t.strategy]), before); const style = P.style(s, 'cfo'); Ord.settle(s); assert.equal(P.style(s, 'cfo'), style);
    const all = Ord.mad(s); assert(!all.only && all.by.length === 4); rest += all.done.length; assert(!/NaN|undefined/.test(JSON.stringify(all.done))); whole(step(s)); } assert(some > 0 && rest > some, `${some} ${rest}`);
});
test('an email knows which manager wrote it, and nobody is called to a meeting who has left', () => {
  let s = grown(4, 10); s.plan.managers = { cfo: true, sales: true }; s = step(s); const f = { n: P.get(s, 'cfo')?.name || En.role(s, 'cfo').name, as: En.role(s, 'cfo').name }; assert.equal(Mz.sender(s, { f }), 'cfo'); assert.equal(Mz.sender(s, { f: { n: 'Your bank' } }), null); assert.equal(Mz.sender(s, { f: { ...f, n: 'Somebody Else' } }), null);
  s.managers.cfo = false; s.plan.managers.cfo = false; assert.equal(Mz.sender(s, { f }), null);
});
test('a request in an email can be said yes to at once, and taken back again', () => {
  let n = 0, kinds = new Set(); for (const seed of [4, 11, 18, 25, 32, 39]) { let s = grown(seed, 9); s.plan.managers = { cfo: true, production: true, sales: true, marketing: true }; for (let i = 0; i < 8 && !s.over; i++) { if (i === 3) { s.sat = 45; s.units = 0; s.b.inventory = 0; s.stockLabour = 0; } s = step(s);
    for (const v of Voice.voices(s, true, true)) { const x = Ord.request(s, v.who, v.link); if (!x) continue; n++; x.list.forEach(y => kinds.add(y.key)); const before = JSON.stringify([s.plan, s.strategy, s.accepted]), u = Ord.accept(s, x); assert(x.cost >= 0 && x.list.length); if (!x.no) assert(u.list.length, v.id); whole(step(structuredClone(s))); Ord.untrack(s, JSON.parse(JSON.stringify(u))); const a = JSON.parse(before), b = [s.plan, s.strategy, s.accepted]; for (const k of ['price', 'workers', 'reps', 'lines', 'loan', 'promo', 'make', 'ads', 'place', 'fill', 'follow']) assert.deepEqual(b[0][k] ?? null, a[0][k] ?? null, v.id + ' ' + k); assert.deepEqual(b[1], a[1]); } } }
  assert(n > 10 && kinds.size > 3, `${n} ${[...kinds]}`);
});
test('pairs from the European workshop lift the name by their share, next to own production', () => {
  const at = fill => { const s = grown(4, 8); s.b.cash += 1e7; s.b.capital += 1e7; s.plan.place = s.place = 'factory'; s.plan.fill = fill; s.plan.follow = false; s.plan.workers = s.workers = 1; s.units = 0; s.b.inventory = 0; s.stockLabour = 0; s.plan.price = 1400; s.plan.make = 2000; En.cleanPlan(s); return step(s, { noise: false }); };
  const a = at('agent'), b = at('near'); assert(a.history.at(-1).bought > 0 && b.history.at(-1).bought > 0); assert(b.brand > a.brand + 0.1, `${a.brand} ${b.brand}`);
});

test('marketing: every channel can be used, the books balance, a large campaign is paid once and can go wrong', () => {
  let s = newGame({ seed: 5, setup: { place: 'factory', position: 'value', sales: 'both' } }); s.b.cash += 4e7; s.b.capital += 4e7;
  for (const c of Co.channels) s.plan.ads[c.id] = c.cost ? Ads.usual(c, s) : 1; s = En.cleanPlan(s); const spend = Ads.total(s.plan.ads); s.plan.ads.email = 1e6; En.cleanPlan(s); assert(s.plan.ads.email <= Ads.top(Ads.find('email'), s));
  s.plan.camps = { tv: true }; En.cleanPlan(s); assert(!s.plan.camps, 'a small company can\u2019t pay for TV'); assert(Cam.stop(s, 'tv'));
  for (let i = 0; i < 14; i++) { s = step(s); assert(balances(s.b)); assert(!/NaN/.test(JSON.stringify(s))); }
  assert(s.history.at(-1).ads.length >= 5 && spend > 0);
  for (const h of s.history.slice(-12)) h.pl.revenue = 5e6; s.brand = 60; s.plan.camps = { tv: true, collab: true, sponsor: true }; En.cleanPlan(s); assert.equal(Object.keys(s.plan.camps).length, 3); s.b.cash += 1e7; s.b.capital += 1e7;
  const paid = Cam.planned(s), ads = Ads.total(s.plan.ads), t = step(s); assert(balances(t.b)); assert.equal(-t.history.at(-1).pl.marketing, ads + paid); assert(!t.plan.camps && Cam.now(t, 'tv') && Cam.stop(t, 'tv') === 'Running already');
  let bad = 0, good = 0; for (let k = 0; k < 120; k++) { const q = structuredClone(t); q.seed = k * 977 + 3; let x = q; for (let i = 0; i < 2; i++) { x.b.cash = Math.max(x.b.cash, x.b.cash); x = step(x); assert(balances(x.b)); } const l = x.camps.find(y => y.id === 'sponsor'); if (l.n < 12) bad++; if (l.now && l.brand > 0) good++; } assert(good + bad > 0 && bad < 30);
});
test('the marketing manager mixes better than an equal split, and the best method differs between companies', () => {
  const run = (setup, ads, f) => { let s = newGame({ seed: 9, setup }); for (let i = 0; i < 12; i++) { s.over = null; s.b.cash = 3e7; s.units = 4000; s.b.inventory = s.units * En.materialCost(s); s.stockLabour = 0; s.plan.make = 0; s.plan.follow = false; s.plan.ads = f ? f(s, ads) : { social: ads }; s = step(s, { noise: false }); } return s; };
  const shops = run({ place: 'store', position: 'premium', sales: 'shops' }, 60000), web = run({ place: 'store', position: 'value', sales: 'online' }, 60000), top = s => Object.entries(Ads.worth(s)).map(([k, v]) => [k, v / Ads.usual(Ads.find(k), s)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  assert(top(web).indexOf('display') > top(shops).indexOf('display'), 'displays are for shops'); assert.notDeepEqual(top(web), top(shops));
  for (const s of [shops, web]) { const a = Ads.divide(s, 200000), w = Ads.worth(s), val = x => Co.channels.filter(c => c.cost).reduce((n, c) => n + w[c.id] * Ads.reach({ cost: Ads.usual(c, s) }, x[c.id] || 0), 0), same = Object.fromEntries(Co.channels.filter(c => c.cost).map(c => [c.id, 200000 / 9])); assert(val(a) > val(same)); assert(Ads.total(a) <= 200000 && Object.keys(a).length > 3, JSON.stringify(a)); }
});
test('R&D: projects are paid by the month, give something or nothing, and what was learned stays when it closes', () => {
  let s = newGame({ seed: 11, setup: { place: 'factory', position: 'value', sales: 'both' } }); s.b.cash += 3e7; s.b.capital += 3e7; const keys = new Set(), oks = new Set();
  s.plan.lab = ['material']; En.cleanPlan(s); assert(!s.plan.lab, 'nobody to do it'); s.plan.rd = true; s = step(s); assert(s.rd?.name && Lab.wage(s) > 0);
  for (let i = 0; i < 70; i++) {
    s.b.cash += 5e5; s.b.capital += 5e5; if (i === 5) s.plan.rdteam = 2; if (i > 6) for (const g of Lab.list(s)) for (const k of g.items) if (Lab.room(s) > 0 && !Lab.stop(s, k) && !keys.has(k)) Lab.pick(s, k);
    const due = Lab.fees(s) + Lab.planned(s).reduce((a, k) => a + Lab.cost(s, k) / Lab.parse(k).c.n, 0), t = step(s); assert(balances(t.b)); assert(Math.abs(-t.history.at(-1).pl.design - due) < 2 || s.model || s.plan.model, [i, t.history.at(-1).pl.design, due, JSON.stringify(s.plan.lab), JSON.stringify(Lab.running(s)), JSON.stringify(Lab.running(t))].join(' ')); assert(Lab.running(t).length <= Lab.slots(t)); assert(!/NaN|undefined|Infinity/.test(JSON.stringify(t)));
    for (const x of Lab.results(t)) { keys.add(x.key); if ('ok' in x) oks.add(x.ok); const y = Lab.tell(t, x); assert(y.title && y.text && !/NaN|undefined|null/.test(JSON.stringify(y)), JSON.stringify(y)); } if (t.over) break; s = t;
  }
  assert(keys.size >= 7, [...keys].join()); assert(oks.has(true)); const n = Lab.results(s).length, unit = En.materialCost(s), was = structuredClone(s); was.lab.gains = []; if (s.lab.gains.some(g => g.k === 'material')) assert(unit < En.materialCost(was));
  s.plan.rd = false; s = step(s); assert(!s.rd && !Lab.running(s).length && Lab.results(s).length >= n && Lab.monthly(s) === Lab.monthly({ ...s, lab: { ...s.lab } })); assert.equal(Lab.wage(s), 0);
});
test('a theory report uses two or three theories with figures and ends in one conclusion, and a small company can do without R&D', () => {
  let s = newGame({ seed: 4, setup: { place: 'store', position: 'value', sales: 'both' } }); s.b.cash += 2e6; s.b.capital += 2e6; s.plan.make = 300; for (let i = 0; i < 14 && !s.over; i++) { s = step(s); s.plan.make = 300; }
  const x = Lab.parse('theory') && Thesis.report(s); assert(x.parts.length >= 2 && x.parts.length <= 3 && x.title && x.end && x.not.length === 3); for (const p of x.parts) assert(Th.find(p.id) && /\d|cover/.test(p.shows) && p.then && p.sure, p.id);
  assert(!s.rd && Lab.fees(s) === 0 && Lab.results(s).length === 0); s.demand = []; assert(s.rivals.list.length);
});
test('every line in the balance sheet and the cash flow can be explained, and what moved the account adds up', () => {
  let s = newGame({ seed: 21, setup: { place: 'factory', position: 'value', sales: 'both' } }); s.plan.make = 500; const keys = new Set([...Rep.balanceRows, ...Rep.cashRows, ...Rep.paidRows].flat());
  for (let n = 0; n < 15 && !s.over; n++) {
    s = step(s); s.plan.make = 500; const of = (h, k) => Rep.valueOf(Rep.withYear(h, s.history), k), i = s.history.length - 1, h = s.history[i];
    for (const k of keys) { const x = Fa.explainHeld(s, i, k, Rep.nameOf, of); assert(x.text.length > 10 && !/NaN|undefined|null|Infinity/.test(JSON.stringify([x.text, x.rows])), `${k}: ${JSON.stringify(x)}`); assert(x.rows.every(y => y[0] && y[1] !== undefined)); }
    assert.equal(Math.round(['change', 'open'].reduce((a, k) => a + of(h, k), 0)), Math.round(of(h, 'close')));
  }
});
import * as Judge from '../docs/judge.js';
test('a decision is judged against the same months without it: a bad one is told from a good one, early and old ones are left out, and the company is untouched', () => {
  let s = grown(5, 14); s.plan.managers = { ...s.plan.managers, sales: true }; s = step(s); const p = P.get(s, 'sales'); assert(p);
  const was = s.plan.price, judge = (key, from, to) => { const t = structuredClone(s); P.get(t, 'sales').log = [{ m: t.month, key, from, to, why: '' }]; t.plan[key] = to; const before = JSON.stringify(t), next = step(t); Judge.all(t, next); assert.equal(JSON.stringify(t), before); return next; };
  const bad = judge('price', was, Math.round(was * 0.5 / 10) * 10), good = judge('price', Math.round(was * 0.5 / 10) * 10, was), x = bad && P.get(bad, 'sales').log[0], y = P.get(good, 'sales').log[0]; assert(x.v < 0 && y.v > 0 && Math.abs(x.v + y.v) < Math.abs(x.v) * 0.5, [x.v, y.v].join());
  assert.equal(Judge.outcome(bad, x).state, 'early'); bad.month += 6; assert.equal(Judge.outcome(bad, x).state, 'bad'); assert.equal(Judge.outcome(bad, { m: 3, key: 'price', from: 1, to: 2 }), null);
  const t = Judge.tally(bad, [x, { ...y, m: x.m }, { m: 3, key: 'price' }, { ...x, m: bad.month }]); assert.deepEqual([t.good, t.bad, t.known, t.early], [1, 1, 2, 1]); assert.equal(t.worst.v, x.v);
  const k = structuredClone(s); P.get(k, 'sales').log = [{ m: k.month, key: 'insure', from: false, to: true, why: '' }]; assert.equal(Judge.jobs(k).length, 0);
});
test('the sales manager knows that shops care less about the price than people who buy online, and never starts a new model straight after the last', () => {
  const s = grown(5, 14), web = structuredClone(s), shop = structuredClone(s); for (const h of web.history) h.wholesale = 0; for (const h of shop.history) { h.wholesale = h.sold; h.online = 0; } assert(Pr.trade(shop) < 1 && Pr.trade(web) > 1.5);
  const t = structuredClone(s); t.life = { age: 0, flop: false, peak: 1.1, m: t.month }; t.fresh = 1.02; t.history.at(-1).fresh = 0.7; assert(!I.findings(t).some(x => x.id === 'model')); const n = Adv.team(s); assert(Number.isInteger(n.n) && n.n >= 1);
});
test('FP&A, the M&A manager and the head of R&D can retire in a company that the CEO runs', () => {
  for (const id of ['analyst', 'mna', 'rd']) { let s = grown(5, 14); s.plan.managers = { ceo: true, sales: true }; s = step(s); s = step(s); s.people.rein = { ceo: 1e9 }; s.people.run ??= { keep: 3, loan: 0 }; s.gone = [...(s.gone || []), { id, n: 'X', m: s.month, why: 'retired', log: [], t: 0 }]; Ord.rein(s); assert(s.auto); assert(!s.auto.done.some(x => x.key === 'hire_' + id)); }
});
test('the pairs on Home and the result never contradict each other, with or without other countries: more than that is a profit, fewer a loss', () => {
  let right = 0, all = 0, far = 0; for (const seed of [3, 8]) { let s = grown(seed, 16); s.b.cash += 2e7; s.b.capital += 2e7; s.plan.managers = { cfo: true, production: true, sales: true, marketing: true }; s = step(s); s.people.rein = { cfo: 1e7, production: 1e7, sales: 1e7, marketing: 1e7 };
    for (let i = 0; i < 30 && !s.over; i++) { if (i === 8) s.plan.enter = 'no'; Ord.rein(s); const e = Pr.even(s); s = step(s); if (e.need === null) continue; const h = s.history.at(-1), sold = Mk.all(h).sold, pre = h.pl.pretax - (h.pl.odd || 0) - (h.pl.losses || 0) - (h.pl.other || 0); if (h.abroad?.length) far++; if (Math.abs(sold / e.need - 1) < 0.1) continue; all++; if ((sold >= e.need) === (pre >= 0)) right++; } }
  assert(all > 25 && far > 20 && right >= all * 0.9, [right, all, far].join());
});
test('offers go to the manager whose job it is, who decides for better or worse, and only reach the owner when nobody can take them', () => {
  let took = 0, mine = 0, yes = 0, wrong = 0; const who = {}; for (const seed of [3, 6, 9, 12, 15]) { let s = grown(seed, 14); s.b.cash += 1e7; s.b.capital += 1e7; s.plan.managers = { cfo: true, production: true, sales: true }; s = step(s);
    for (let i = 0; i < 24 && !s.over; i++) { s.plan.make = Math.max(200, Math.round(En.expected(s))); En.cleanPlan(s); const o = s.offer, x = o && Adv.advise(s); Ord.rein(s); Mail.collect(s);
      if (o) { const t = s.took?.m === s.month && s.took; if (t) { took++; who[o.id] = t.who; assert(['cfo', 'production', 'sales'].includes(t.who)); assert(!Mail.list(s).some(y => Mail.open(s, y)), 'no email'); assert(Mail.archive(s).some(y => y.by === t.who)); if (t.yes) yes++; if (x && x.yes !== t.yes) wrong++; const was = JSON.stringify(s); Ord.answer(s); assert.equal(JSON.stringify(s), was, 'once'); } else { mine++; assert(Mail.list(s).some(y => Mail.open(s, y))); } }
      Ord.settle(s); const t = s.took?.m === s.month && s.accepted && s.took; if (t) assert(P.get(s, t.who).log.some(y => y.key === 'offer' && y.m === s.month)); s = step(s); assert(balances(s.b)); } }
  assert(took > 15 && yes > 2 && wrong > 0 && wrong < took * 0.35, [took, mine, yes, wrong, JSON.stringify(who)].join());
  const s = grown(4, 14); s.offer = { id: 'fair', cost: 20000, retailers: 5 }; s.managers.sales = s.plan.managers.sales = false; assert.equal(Ord.taker(s), null); s.managers.sales = s.plan.managers.sales = true; assert.equal(Ord.taker(s), 'sales'); s.people.asks = { sales: true }; assert.equal(Ord.taker(s), null); delete s.people.asks; s.offer.cost = 1e8; assert.equal(Ord.taker(s), null, 'very large');
});
test('a closed month is a profit exactly when more was sold than its break-even, and what was known before it closed is counted', async () => {
  const Va = await import('../docs/vary.js'), Pr = await import('../docs/pricing.js'), E = await import('../docs/engine.js');
  let s = newGame({ seed: 4, level: 'normal' }); for (let i = 0; i < 24 && !s.over; i++) { s = step(s, { noise: true }); const h = s.history.at(-1), e = Va.even(h); if (e.need !== null) assert.equal(e.n >= e.need, h.pl.pretax >= 0, `${h.m}`); assert.equal(e.all, h.pl.revenue - h.pl.pretax); }
  // A minimum order is not paid for twice: pairs bought beside our own count, and only what doesn't fit is a loss
  const t = structuredClone(s); t.over = null; t.place = t.plan.place = 'factory'; t.lines = 2; t.b.cash = 5e7; t.units = 0; t.plan.fill = 'agent'; t.plan.make = 100; const room = E.capacity(t), own = E.makes(t); assert(room > own);
  const min = own + Math.floor((room - own) / 2); t.offer = { id: 'prepay', cut: 0.1, months: 3, min }; t.accepted = true;
  assert(!step(structuredClone(t), { noise: false }).history.at(-1).what?.other?.some(x => /no room/.test(x[0])));
  const over = structuredClone(t), free = Pr.even({ ...over, offer: { ...t.offer, min: room } }).fixed; over.offer.min = room + 50; const x = step(over, { noise: false }).history.at(-1), paid = -x.what.other.find(y => /no room/.test(y[0]))[1]; assert(paid > 0); assert(Math.abs(Pr.even(over).fixed - free - paid) < paid * 0.15 + 5);
});
test('fixed and variable cost are made of their parts, and the changes add up', async () => {
  const Va = await import('../docs/vary.js'); let s = newGame({ seed: 6, level: 'normal' });
  for (let i = 0; i < 20 && !s.over; i++) { s = step(s, { noise: true }); const h = s.history.at(-1), e = Va.even(h); for (const k of ['fixed', 'vary']) { const x = Va.compare(s, k); assert(Math.abs(x.now - e[k]) < 10, `${h.m} ${k} ${x.now} ${e[k]}`); if (x.was !== null && x.split) assert(Math.abs(x.split.more + x.split.each - (x.now - x.was)) <= 1); } }
});
test('a demand report every month brings the managers closer to the orders, costs half and never gives the truth away', async () => {
  const Dm = await import('../docs/demand.js'), E = await import('../docs/engine.js'), O = await import('../docs/orders.js'), Sh = await import('../docs/stores.js');
  const run = kind => { let s = newGame({ seed: 9, level: 'normal' }), miss = 0, n = 0; s.plan.panel = kind; s.b.cash += 5e6; s.b.capital += 5e6; for (let i = 0; i < 16 && !s.over; i++) { const q = i ? E.homeOf(s) : null, paid = E.step(s, { noise: true }); s = paid; const h = s.history.at(-1), w = h.want - Sh.single(h); if (i > 3 && w > 20) { miss += Math.abs(q / w - 1); n++; } Dm.pulse(s); O.rein(s); E.cleanPlan(s); } return { s, miss: miss / n }; };
  const a = run(null), b = run('test'); assert.equal(Dm.told(a.s), null); assert(b.miss < a.miss, `${b.miss} ${a.miss}`);
  const s = b.s, x = Dm.thisMonth(s); assert(x && x.range[0] < x.range[1]); assert(Dm.kept(s).length > 3); assert.equal(Dm.pulse(s), null); assert(Dm.monthly(s, 'test') <= Dm.cost(s, 'test') * 0.51);
  assert.equal(Dm.due(s), 'test'); const full = Dm.make(s, 'test', true); assert.deepEqual(Object.keys(full.by), [s.plan.quality]); Dm.file(s, full); assert.equal(Dm.due(s), null); Dm.file(s, full); assert.equal(Dm.reports(s).filter(y => y.m === s.month).length, 1);
});
test('managers with free rein act also when the CEO only writes about what is critical', async () => {
  const O = await import('../docs/orders.js'), E = await import('../docs/engine.js'), Pr = await import('../docs/pricing.js');
  let s = newGame({ seed: 5, level: 'normal' }); s.b.cash += 2e7; s.b.capital += 2e7; for (const id of ['ceo', 'sales', 'production']) { s.managers[id] = true; s.plan.managers[id] = true; } for (let i = 0; i < 4; i++) s = step(s, { noise: true }); assert(!s.over);
  const by = calm => { const t = structuredClone(s); delete t.auto; t.people.calm = calm; t.people.rein = { sales: 1e6, production: 1e6 }; O.rein(t); return t.auto.by.map(x => x.id); };
  assert.deepEqual(by(true), by(false)); assert(by(true).includes('sales'));
  // Sold mostly to shops and felt to be cheap: the price goes up a little
  const l = s.history; while (l.length < 8) l.push({ ...structuredClone(l.at(-1)), m: l.at(-1).m + 1 }); s.month = l.at(-1).m + 1; l.forEach(h => Object.assign(h, { price: s.plan.price, quality: s.plan.quality, online: 20, wholesale: 400, sold: 420, want: 420, missed: 0, fair: 3, bulk: 0 }));
  const x = Pr.advice(s); assert.equal(x.by, 'value'); assert(x.to > s.plan.price && x.to < s.plan.price * 1.08); l.at(-1).fair = -1; assert.notEqual(Pr.advice(s).by, 'value');
});

test('costs follow size and prices: lines, repairs, office, overdraft, and interest on a large balance', async () => {
  const { C } = await import('../docs/company.js').then(m => ({ C: m.COMPANY })), s = firm(24);
  assert.equal(En.lineCost({ ...s, pay: undefined }), C.line.cost); const dear = { ...s, pay: { own: 1, trade: 1, prices: 2, at: 1 } }; assert.equal(En.lineCost(dear), C.line.cost * 2); assert.equal(En.lineRent(dear), C.line.rent * 2);
  const old = { left: 0, monthly: 7500, extra: 60 }; assert.equal(En.repair(s, { ...old, left: 1 }), 0); assert(En.repair(s, { ...old, extra: 30 }) < En.repair(s, old)); assert.equal(En.repair(s, old), Math.round(En.lineWear(s)));
  const at = n => En.headCost({ ...s, eased: -99 }, n); assert(at(10) === 1 && at(100) > at(50) && at(500) - at(200) < at(200) - at(50) && at(5000) <= 3);
  const rich = structuredClone(s); rich.b.cash = 5e7; assert(En.saving(rich) > 0 && En.saving({ ...s, b: { ...s.b, cash: 1000 } }) === 0);
  for (const h of rich.history) h.pl.revenue = 2e7; rich.b.retained += 5e7; assert(En.overdraft(rich) >= 2e6); assert(En.overdraft(s) >= 0);
});

test('a country that earned more than it lost gets time to come back', async () => {
  const Ld = await import('../docs/lands.js'), n = 18, run = (a, b) => { const s = firm(1), mk = { id: 'no', since: 0, wait: 0 }; s.markets = [mk]; s.history = Array.from({ length: 36 }, (_, m) => ({ m, abroad: [{ id: 'no', left: m < n ? a : b, rev: 100, sold: 1 }] })); return Ld.over(s, mk); };
  assert.equal(run(500, -100), null); assert(run(0, -100)); assert(run(-50, -100));
});

test('every fixed cost that is booked stands in the list before the month is closed', async () => {
  const Up = await import('../docs/upcoming.js'), Dm = await import('../docs/demand.js');
  for (const place of ['store', 'home']) {
    let s = newGame({ seed: 5, level: 'easy', setup: { place } }); s.cash = s.b.cash += 2e6; s.b.equity += 2e6; Dm.subscribe(s, 'survey');
    for (let i = 0; i < 8 && !s.over; i++) {
      s.plan.ads = { own: 1, social: 15000 }; s.plan.make = Math.min(120, En.capacity(s)); En.cleanPlan(s); Dm.pulse(s);
      const list = Up.bill(s), by = {}; for (const x of list) by[x.acc] = (by[x.acc] || 0) + x.v;
      if (i) assert(list.some(x => x.name === 'Demand report every month' && x.v > 0), 'the report every month is a fixed cost');
      s = step(s); const p = s.history.at(-1).pl;
      for (const a of ['admin', 'salesStaff', 'service', 'marketing', 'design', 'rent', 'lineRent', 'depreciation']) assert(Math.abs((by[a] || 0) + (p[a] || 0)) <= 2, `${place}, month ${i}, ${a}: ${by[a]} against ${-p[a]}`);
    }
  }
});

test('the summary adds up, and follows the number of pairs at once', async () => {
  const P = await import('../docs/pricing.js'), s = step(newGame({ seed: 5, level: 'easy', setup: { place: 'store' } })); s.plan.make = 0; const a = P.plan(s); s.plan.make = 100; const b = P.plan(s);
  assert.equal(a.vary, 0); assert(b.vary > 0); assert.equal(a.fixed, b.fixed); assert.equal(b.all, b.fixed + b.vary); assert.equal(b.fixed, b.list.reduce((t, x) => t + x.v, 0));
  // The pairs it takes to avoid a loss follow the order as the result does: what one plan changes in the number, it changes in the books
  const f = step(newGame({ seed: 5, level: 'easy', setup: { place: 'factory' } })); const cap = En.capacity(f), at = n => { const q = structuredClone(f); q.plan.make = n; const x = P.plan(q), h = step(q, { noise: false }).history.at(-1); return { x, h, left: x.gets - x.each }; }, [u, v] = [at(Math.round(cap * 0.7)), at(Math.round(cap * 0.9))];
  assert.notEqual(u.x.need, v.x.need); const est = y => (y.h.sold + (y.h.wholesale || 0) - y.x.need) * y.left; assert(Math.abs(est(v) - est(u) - v.h.pl.pretax + u.h.pl.pretax) < Math.abs(v.h.pl.pretax - u.h.pl.pretax) * 0.1 + 900, `${est(u)} ${u.h.pl.pretax} ${est(v)} ${v.h.pl.pretax}`);
});

test('the summary knows what an offer, a small account and the price of bought pairs do to the month', async () => {
  const P = await import('../docs/pricing.js'), Up = await import('../docs/upcoming.js'), base = () => { const s = step(newGame({ seed: 7, level: 'easy', setup: { place: 'factory' } })); s.b.cash += 3e6; s.b.capital += 3e6; return s; }, listed = (s, a) => Up.bill(s).filter(x => x.acc === a).reduce((t, x) => t + x.v, 0), booked = (s, a) => -step(s).history.at(-1).pl[a];
  // A machine from an offer wears from the first month
  const m = base(); m.offer = { id: 'machine', cost: 240000 }; m.accepted = true; assert(Math.abs(listed(m, 'depreciation') - booked(m, 'depreciation')) <= 2);
  // A discount replaces the price there was
  const d = base(); d.materials = { factor: 1.3, months: 2 }; d.plan.make = 200; d.offer = { id: 'prepay', cut: 0.1, months: 3, min: 0 }; d.accepted = true; const h = step(d).history.at(-1); assert.equal(P.plan(d).vary, h.b.payables - h.open.payables - h.cf.toSuppliers);
  // The card pays for no more than the account holds
  const c = base(); c.b.capital -= c.b.cash + 450000; c.b.cash = -450000; c.b.payables = 0; c.plan.ads = { own: 1, social: 140000 }; assert(listed(c, 'marketing') < 140000); assert(Math.abs(listed(c, 'marketing') - booked(c, 'marketing')) <= 2);
  // A company that buys its pairs: what is ordered now sets the cost of a pair, not the few that were left
  let b = newGame({ seed: 5, level: 'easy', setup: { place: 'home' } }); b.plan.make = 30; b = step(b); b.units = 1; b.b.capital += 10 - b.b.inventory; b.b.inventory = 10; b.stockLabour = 0; b.plan.make = 30; const e = P.even(b); assert(e.avc > En.materialCost(b) * 0.9);
});

test('spend in an earlier month is the total that stood on Home before it was closed, and agrees with the income statement', async () => {
  const P = await import('../docs/pricing.js'), Va = await import('../docs/vary.js');
  for (const place of ['home', 'factory']) { let s = newGame({ seed: 5, level: 'easy', setup: { place } }); s.b.cash += 1e6; s.b.capital += 1e6;
    for (let i = 0; i < 8 && !s.over; i++) { s.plan.make = Math.min(150 + i * 10, En.capacity(s)); En.cleanPlan(s); const x = P.plan(s), late0 = s.b.inventory, late = En.saving(s); s = step(s); const h = s.history.at(-1), y = Va.closed(h); if (h.pl.bonus || h.pl.losses || h.aged) continue; if (x.need !== null) { const over = (x.need - x.big) * x.left - x.cover + x.gives; assert(Number.isInteger(over) && x.left === x.gets - x.each && over >= 0 && (x.need <= x.big + 1 || over < x.left), `${place} ${i}: ${over}`); assert.equal(x.cover, x.fixed + x.bonus - x.work); if (x.have) assert(Math.abs(x.each * x.have - late0 - x.now[1] - x.work) <= x.have * 0.5 + 2); } assert(Math.abs(y.spend - x.all) <= Math.max(5, x.made.n, late * 2), `${place} ${i}: ${y.spend} against ${x.all}`); assert.equal(y.got - y.spend, h.pl.pretax - y.stock); assert.equal(y.sales, h.pl.revenue); }
    const b = Va.before(s); assert.equal(b.list[0].m, s.month - 1); assert.equal(b.mean.orders, Math.round(b.list.reduce((a, x) => a + x.orders, 0) / b.list.length)); }
});

/* ---------- 0.92: a different market every run ---------- */
const Cl = await import('../docs/climate.js'), { COMPANY: Co92 } = await import('../docs/company.js');
const facts = () => JSON.stringify([Co92.prefs, Co92.taste, Co92.size, Co92.qualities, Co92.season, Co92.rivals, Co92.choice, Co92.places, Co92.suppliers, Co92.channels, Co92.bank, Co92.markets, Co92.managers, Co92.cycle, Co92.tax, Co92.lineup]);
test('a market code always gives the same market, and the ordinary one comes back unchanged', () => {
  Cl.use({ climate: Cl.ordinary() }); const plain = facts(), seen = new Set();
  for (let i = 0; i < 60; i++) { const code = Cl.codeOf(i * 7919 + 5), c = Cl.make(code); assert.deepEqual(Cl.make(code), c); Cl.use({ climate: c }); const now = facts(); assert.notEqual(now, plain); assert(!/null|NaN/.test(now.replace(/"[a-z]+":null/g, ''))); seen.add(now);
    assert.equal(new Set(c.four).size, 4); for (const f of Cl.FACTORS) assert(Math.abs(c.v[f.key]) <= 1, f.key); Cl.use({ climate: Cl.ordinary() }); assert.equal(facts(), plain); }
  assert.equal(seen.size, 60);
});
test('codes can be written by hand', () => { assert.equal(Cl.read(' k7q-2m4 '), 'K7Q2M4'); for (const x of ['', 'K7Q2M', 'K7Q2M44', 'K7Q2I0', null]) assert.equal(Cl.read(x), null); for (let i = 0; i < 50; i++) assert.equal(Cl.read(Cl.any()).length, 6); });
test('every factor lands inside its range, lowest at -1 and highest at 1', () => {
  for (const f of Cl.FACTORS) for (const now of f.x ? [100, 250] : [(f.lo + f.hi) / 2]) { const lo = f.x ? now * f.lo : f.lo, hi = f.x ? now * f.hi : f.hi, near = (a, b) => assert(Math.abs(a - b) <= (f.s || (f.r ? 1 : 1e-9)) + 1e-9, `${f.key} ${a} ${b}`); near(Cl.at(f, -1, now), lo); near(Cl.at(f, 1, now), hi); near(Cl.at(f, 0, now), now); assert(Object.values(f.causes).reduce((a, n) => a + n * n, 0) < 1, f.key); }
});
test('two companies in different markets never disturb each other', () => {
  const go = (c, n, between = () => {}) => { let s = newGame({ seed: 5, climate: c }); for (let i = 0; i < n; i++) { between(); s.plan.make = 300; s = step(s); } return s; };
  const a = Cl.make('K7Q2M4'), b = Cl.make('ABCDEF'), alone = go(structuredClone(a), 10), mixed = go(structuredClone(a), 10, () => step(newGame({ seed: 1, climate: structuredClone(b) }))); assert.deepEqual(mixed, alone);
});
test('the large change comes after news about it, once, and nobody who looks ahead knows', () => {
  for (const code of ['K7Q2M4', 'ABCDEF', 'H4H4H4', 'ZZZ999']) { let s = newGame({ seed: 7, level: 'easy', climate: Cl.make(code) }), told = 0, moved = 0; s.b.cash += 5e7; s.b.capital += 5e7;
    while (s.month < 60) { s.plan.make = 300; const was = s.climate; s = step(s); assert(balances(s.b)); if (s.climate.told && !was.told) { told = s.month; assert(s.news.title); } if (s.climate.moved && !was.moved) { moved = s.month; assert(s.news.title); } }
    assert(told >= 14 && moved >= told + 3, `${code} ${told} ${moved}`);
    let t = Cl.blind(newGame({ seed: 7, level: 'easy', climate: Cl.make(code) })); t.b.cash += 5e7; t.b.capital += 5e7; while (t.month < 60) { t.plan.make = 300; t = step(t); } assert(!t.climate.told && !t.climate.moved); }
});
test('a company from before keeps the market it had, and a restart gives the same market from the beginning', () => {
  const old = JSON.parse(readFileSync(new URL('./save-0.17.json', import.meta.url), 'utf8')), s = En.upgrade(old.s || old); assert.equal(s.climate.code, 'old'); assert.equal(Co92.qualities[0].buy, 390); assert.equal(Co92.choice.mix.premium.mid, 0.33);
  const c = Cl.make('K7Q2M4'); c.moved = true; c.told = 20; const back = Cl.again({ climate: c }); assert(!back.moved && !back.told); assert.equal(back.code, 'K7Q2M4'); newGame({ seed: 1 }); assert.equal(Co92.qualities[0].buy, 335);
});
test('most markets leave room for more than one kind of company: none is too poor for everybody', () => { for (let i = 0; i < 300; i++) assert(Cl.life(Cl.make(Cl.codeOf(i * 104729 + 77)).v) > -0.6); });
test('the books are in whole kronor in every market', () => {
  for (let i = 0; i < 40; i++) { let s = newGame({ seed: i, level: 'easy', climate: Cl.make(Cl.codeOf(i * 7919 + 5)), setup: { place: 'factory' } }); s.b.cash += 5e6; s.b.capital += 5e6; s.plan.lines = 1;
    for (let k = 0; k < 4 && !s.over; k++) { s.plan.make = 200; s = step(s); assert(balances(s.b), `${i} ${k}`); assert(Object.values(s.b).every(Number.isInteger), JSON.stringify(s.b)); } }
  Cl.use({ climate: Cl.ordinary() });
});
test('a market can be explained when the run is over: every factor has a name, and the large change says what it moved', async () => {
  const Rv = await import('../docs/reveal.js'); for (const f of Cl.FACTORS) assert(Rv.named(f.key)?.[1], f.key);
  for (let i = 0; i < 80; i++) { const c = Cl.make(Cl.codeOf(i * 7919 + 5)); Cl.use({ climate: c }); const m = Rv.market(c), x = Rv.change(c); Cl.use({ climate: Cl.ordinary() }); assert.deepEqual([Rv.market(c), Rv.change(c)], [m, x], 'the same whichever market is in place');
    assert(m.strong.length >= 2 && m.far.length === 8 && m.four.length === 4 && x.rows.length, c.code); assert(!/NaN|undefined|null|Infinity/.test(JSON.stringify([m, x])), c.code); }
});

test('a supplier discount with a smallest order shows in the number of pairs, whoever set it', async () => {
  const P = await import('../docs/pricing.js'), make = (n, min) => { const s = step(newGame({ seed: 7, level: 'easy', setup: { place: 'factory' } })); s.plan.make = n; s.offer = { id: 'prepay', cut: 0.1, months: 3, min, was: n }; s.accepted = true; En.cleanPlan(s); return s; };
  const a = make(0, 200); assert.equal(a.plan.make, 200); assert.equal(P.plan(a).made.n, 200); assert(En.followed(a) >= 200); assert.equal(step(a).history.at(-1).made, 200);
  const b = make(0, 0); assert.equal(b.plan.make, 0); assert.equal(P.plan(b).vary, 0); const c = make(0, 200); c.accepted = false; c.plan.make = 0; En.cleanPlan(c); assert.equal(P.plan(c).vary, 0);
  const d = make(0, 99999); assert.equal(d.plan.make, En.capacity(d)); assert.equal(make(300, 200).plan.make, 300);
});

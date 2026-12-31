import {newGame,step,capacity,forecast,valuation,demand} from '../docs/engine.js';
const tryBest=(s,f,opts)=>{let b=null,bv=-1e18;for(const o of opts){const t=structuredClone(s);f(t.plan,o);const v=forecast(t).pl.net;if(v>bv){bv=v;b=o}}f(s.plan,b)};
// The same company always gets the same choices, so that a test that fails can be played again
let q=1;const rand=()=>{q=(q+0x6D2B79F5)|0;let t=Math.imul(q^(q>>>15),1|q);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
const pick=a=>a[rand()*a.length|0];
const randomStrategy=s=>Object.assign(s.strategy,{delivery:pick(['slow','standard','express']),service:pick(['self','desk']),terms:pick(['now','30','60']),buffer:pick([0,10,30]),dividend:pick([0,50,100])});
export const bots={
 idle(){},
 matcher(s){const d=demand(s);s.plan.make=Math.max(0,Math.round(d.online+d.wholesale-s.units))},
 greedy(s){tryBest(s,(p,o)=>p.price=o,[700,800,900,1000,1100,1200,1300,1400]);bots.matcher(s)},
 careful(s){bots.matcher(s);const d=demand(s);const need=Math.ceil((d.online+d.wholesale)*1.1/250);s.plan.price=1050;
  s.plan.workers=Math.min(need,Math.ceil((s.lines*800)/250));if(s.b.cash>300000){s.plan.ads={social:25000,community:35000}}
  if(need*250>s.lines*800+100&&s.b.cash>700000)s.plan.lines=1;
  if(s.b.cash>500000){s.plan.reps=Math.min(6,s.reps+(s.month%3==0?1:0))}
  if(s.fresh<.88&&s.b.cash>400000)s.plan.model=true;s.accepted=s.offer?.id==='fair'},
 premium(s){bots.careful(s);s.plan.quality='premium';s.plan.price=1450},
 basic(s){bots.careful(s);s.plan.quality='basic';s.plan.price=800},
 allads(s){bots.careful(s);s.plan.ads={social:25000,creators:55000,outdoor:110000,community:35000}},
 overmake(s){s.plan.make=capacity(s);s.plan.workers=s.lines*800/250+.8|0;s.plan.lines=s.month<3?1:0;s.plan.loan=1e6;s.plan.reps=4},
 onlineOnly(s){bots.careful(s);s.plan.reps=0},
 random(s){const R=rand;s.plan.price=500+R()*1400|0;s.plan.make=R()*900|0;s.plan.workers=R()*6|0;s.plan.reps=R()*4|0;s.plan.lines=R()<.08?1:0;s.plan.loan=(R()-.5)*400000|0;s.plan.model=R()<.1;s.accepted=R()<.6;s.plan.promo=['none','members','sale'][R()*3|0];s.plan.quality=['basic','standard','premium'][R()*3|0];randomStrategy(s)},
 rich(s){bots.onlineOnly(s);randomStrategy(s)}};
export function play(bot,seed,level='normal',n=36){let s=newGame({seed,level});while(s.month<n&&!s.over){bots[bot](s);s=step(s)}return s}
if(process.argv[1].endsWith('bots.mjs')){for(const l of['normal','hard'])for(const b in bots){const rs=[...Array(30)].map((_,i)=>play(b,i*77+1,l));const med=f=>{const a=rs.map(f).sort((x,y)=>x-y);return Math.round(a[15])};
 console.log(l,b.padEnd(10),'dead',rs.filter(x=>x.over).length,'at',med(s=>s.month),'val',med(valuation),'cash',med(s=>s.b.cash),'lines',med(s=>s.lines),'sold',med(s=>s.history.at(-1).sold),'net',med(s=>s.history.at(-1).pl.net),'brand',med(s=>s.brand))}
 const s=play('careful',1);console.log(s.history.slice(0,12).map(h=>[h.sold,h.made,h.missed,h.pl.net,h.b.cash].join('/')).join('\n'))}
for(const k in bots){const f=bots[k];bots[k]=s=>{q=(s.seed^Math.imul(s.month+1,2654435761))|0;f(s)}}

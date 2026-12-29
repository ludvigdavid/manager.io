const {chromium,devices}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
(async()=>{const root=path.join(__dirname,'../docs');const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]});r.end(fs.readFileSync(f))}).listen(8123);
const out='/tmp/shots';fs.mkdirSync(out,{recursive:true});const b=await chromium.launch();const errs=[];
const mk=async(o)=>{const c=await b.newContext({...devices['iPhone 14'],deviceScaleFactor:1,...o});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()=='error'&&errs.push(m.text()));await p.goto('http://localhost:8123/');await p.waitForTimeout(700);return p};
const wide=async(p,n)=>{const w=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,...[...document.querySelectorAll('main *,dialog[open] *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('svg')).slice(0,3).map(e=>e.className+e.textContent.slice(0,30))]);if(w[0]>w[1]||w.length>2)errs.push(n+' overflow '+w)};
const run=async(tag,o)=>{const p=await mk(o);let i=0;const shot=async n=>{await p.waitForTimeout(650);await wide(p,tag+n);await p.screenshot({path:`${out}/${tag}-${n}.png`})};
 await shot('01start');await p.click('[data-a=begin]');await p.waitForTimeout(500);await shot('02home0');await p.click('nav [data-id=strategy]');await shot('02strategy');await p.click('[data-v=org]');await shot('02org');await p.click('nav [data-id=budget]');await shot('02budget');
 await p.click('nav [data-id=plan]');await shot('03plan');
 for(const k of['price','make','channels','workers','lines','reps','loan','quality','model','promo']){await p.click(`main [data-a=edit][data-id=${k}]`);if(k==='channels')await p.click('[data-v=community]');if(k==='workers')await p.click('[data-a=nudge][data-v="1"]');if(k==='make')await p.click('[data-a=makefor]');await shot('04'+k);await p.click('.pri');await p.waitForTimeout(500)}
 await p.click('#close');await p.waitForTimeout(1300);await shot('05result');await p.click('[data-a=next]');await p.waitForTimeout(500);
 for(let m=0;m<7;m++){await p.click('nav [data-id=plan]');await p.click('main [data-id=make]');await p.click('[data-a=makefor]');await p.click('.pri');await p.waitForTimeout(480);await p.click('#close');await p.waitForTimeout(1200);if(m==6)await shot('06result');await p.click('[data-a=next]');await p.waitForTimeout(480)}
 await p.click('nav [data-id=home]');await shot('07home');await p.screenshot({path:`${out}/${tag}-07full.png`,fullPage:true});
 await p.click('nav [data-id=money]');await shot('08pl');await p.click('main [data-id=net]');await shot('09line');await p.click('[data-a=shut]');await p.waitForTimeout(500);
 await p.click('[data-v=bs]');await shot('10bs');await p.click('[data-v=cf]');await p.waitForTimeout(400);await shot('11cf');await p.screenshot({path:`${out}/${tag}-11full.png`,fullPage:true});
 await p.click('nav [data-id=budget]');await shot('12budget');await p.click('nav [data-id=strategy]');await shot('12strategy');await p.click('#gear');await shot('13settings');
 await p.click('[data-a=restart]');await shot('14restart');await p.click('.sec');await p.waitForTimeout(500);await p.reload();await p.waitForTimeout(700);await shot('15reload');};
await Promise.all([run('L',{}),run('D',{colorScheme:'dark',viewport:{width:360,height:640}})]);
console.log(errs.length?errs.join('\n'):'no errors');await b.close();srv.close()})();

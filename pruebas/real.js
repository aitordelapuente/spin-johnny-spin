const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
await Promise.all([[1200,760,false],[390,760,true]].map(async([w,h,t],i)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:t,isMobile:t});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&!/fonts|ERR_/.test(m.text())&&console.log('C',m.text()));
await p.goto('file://'+require('path').resolve(__dirname,'../index.html'));await p.waitForTimeout(500);
const act=()=>t?p.touchscreen.tap(200,600):p.keyboard.press('Space');const st=()=>p.evaluate(()=>[document.getElementById('time').textContent,document.getElementById('title').textContent,document.getElementById('panel').hidden,document.getElementById('hearts').getAttribute('aria-label')].join('|'));
if(t)await p.tap('#go');else await act();await p.waitForTimeout(1500);console.log(i,await st());
await act();await p.waitForTimeout(150);
if(!t){await p.keyboard.press('p');console.log(await st());await p.waitForTimeout(300);console.log(await st());await act();await p.keyboard.press('m')}
for(let k=0;k<60;k++){await p.waitForTimeout(700);if(!(await p.evaluate(()=>document.getElementById('panel').hidden)))break}
console.log(i,await st());await p.waitForTimeout(700);await act();await p.waitForTimeout(500);console.log(i,await st());
console.log(await p.evaluate(()=>localStorage.getItem('sjs-best')));}));
await b.close()})()

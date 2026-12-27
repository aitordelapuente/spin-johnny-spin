// robot por mundo: node bot4.js <mundo> [m]   salta con error de pulso y mide golpes por minuto
const {chromium}=require('playwright');
(async()=>{const m=process.argv[3]==='m';const b=await chromium.launch();const c=await b.newContext({viewport:m?{width:390,height:760}:{width:1200,height:760},deviceScaleFactor:m?3:1});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.route(/fonts\./,r=>r.abort());await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});await p.goto('file://'+__dirname+'/test.html');
const w=+process.argv[2];
for(const jit of [0,.05,.08])console.log(w,m?'m':'d',jit,await p.evaluate(({jit,w})=>{const {S,KIND,near}=T;const why={},ev={n:0,met:0,ball:0,slab:0,gum:0};let secs=0,hits=0;const at={};let bk,be,rel=0;
 for(let g=0;g<30;g++){T.start();S.planet=[1,2,4,7][g%4];T.settle(T.WORLDS[w]);const pl=S.planet;rel=0;let fl=false,wasSlab=false;
  while(S.planet===pl&&S.mode==='play'){S.lives=3;S.power='';S.boxes.length=0;const v=T.speed();
   if(!S.leap){const hz=[...S.things.filter(q=>!q.sprout&&(q.kind!=='gum')&&!((q.kind==='vent'||q.kind==='pest')&&!q.lit&&near(q.phi-S.phi)*S.dir*S.R<v*.7)),...(S.ball?[S.ball]:[])];
    const air=T.hop();
    if(S.ground){let d=1e9,k=null;for(const q of hz){if(S.y>5)break;let a=near(q.phi-S.phi)*S.dir*S.R;if(q===S.ball)a*=v/(v+45);if(a>-4&&a<d){d=a;k=q}}
     if(k){const tall=KIND[k.kind].high>13;if(bk!==k){bk=k;be=(Math.random()*2-1)*jit*T.tempo()}if(d<=v*((tall?T.kick()/T.pull()*1:air/2)+be)){T.press();if(tall)rel=S.clock+.6;else T.release()}}
    }else if(rel&&S.clock>rel){T.release();rel=0}}
   const sf=S.safe,had=[...S.things],bl=S.ball,mt=S.meteor,yy=S.y,vy=S.vy;T.tick(T.tempo()/120);secs+=1/120;const kk=pl+':'+S.lap;if(S.planet===pl){at[kk]??=[0,0];if(!at[kk][1]){at[kk][0]=S.t.toFixed(1);at[kk][1]=1}}
   if(S.lap===0&&S.leap===0)ev.n=Math.max(ev.n,S.things.length);if(S.flung&&!fl)ev.gum++;fl=S.flung;if(S.y===30&&S.ground&&!wasSlab)ev.slab++;wasSlab=S.y===30&&S.ground;if(!S.meteor&&mt&&mt.t>.95)ev.met++;if(S.ball&&!bl)ev.ball++;
   if(S.safe>sf+1){hits++;const k=had.find(q=>!S.things.includes(q));const n=(k?k.kind:'ball')+(yy>0?'A':'G')+(S.R>100?'':'s');why[n]=(why[n]||0)+1}}}
 return JSON.stringify({golpesPorMin:+(hits/secs*60).toFixed(2),why,ev,at:jit?0:Object.entries(at).map(([k,v])=>k+'='+v[0]).join(' '),segPorMundo:Math.round(secs/30)})},{jit,w}));
await b.close()})()

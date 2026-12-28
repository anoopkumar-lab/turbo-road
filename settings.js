/* Player settings, tilt steering and vibration. Loaded before game.js. */
const OPT=Object.assign({nitro:'all',steer:'buttons',sens:1,vib:1,zero:0,gfx:'auto',voice:1},(()=>{try{return JSON.parse(localStorage.getItem('turbo-opt'))||{}}catch(e){return{}}})());
const saveOpt=()=>{try{localStorage.setItem('turbo-opt',JSON.stringify(OPT))}catch(e){}};

/* vibration: works in Android browsers, ignored elsewhere */
const Vib={can:'vibrate'in navigator,last:0,
 go(p,gap=0){const t=Date.now();if(!OPT.vib||!this.can||t-this.last<gap)return;this.last=t;try{navigator.vibrate(p)}catch(e){}},
 nitro(n=1){this.go(n>1?[40,25,60,25,110]:[35,20,70])},
 crash(h){this.go(h>.6?[160,40,90]:h>.25?[90]:[40],180)},
 rumble(){this.go(12,130)}};

/* tilt: how far the phone is rolled left or right, whichever way up the screen is */
const Tilt={v:0,raw:0,seen:0,on:0,
 read(e){if(e.beta==null||e.gamma==null)return;this.seen=1;const b=e.beta*Math.PI/180,g=e.gamma*Math.PI/180,a=((screen.orientation&&screen.orientation.angle)??window.orientation??0)*Math.PI/180;
  const x=-Math.cos(b)*Math.sin(g),y=Math.sin(b);this.raw=-Math.asin(Math.max(-1,Math.min(1,x*Math.cos(a)-y*Math.sin(a))))*180/Math.PI;
  const d=this.raw-OPT.zero,m=Math.max(0,Math.abs(d)-2)/(21/OPT.sens);this.v=Math.sign(d)*Math.min(1,m**1.15);const k=document.getElementById('tiltDot');if(k)k.style.left=50+this.v*46+'%'},
 async start(){try{if(typeof DeviceOrientationEvent==='undefined')return false;if(DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')return false;
   if(!this.on){this.on=1;addEventListener('deviceorientation',e=>this.read(e))}for(let i=0;i<15&&!this.seen;i++)await new Promise(r=>setTimeout(r,100));return !!this.seen}catch(e){return false}}};
const tilting=()=>OPT.steer==='tilt'&&Tilt.seen;

const SETS=[
 ['nitro','Pressing Nitro again while boosting',[['all','Uses all of it'],['one','Does nothing']]],
 ['steer','Steering',[['buttons','Buttons'],['tilt','Tilt the phone']]],
 ['sens','Tilt sensitivity',[[.7,'Low'],[1,'Medium'],[1.45,'High']]],
 ['vib','Vibration',[[1,'On'],[0,'Off']]],
 ['gfx','Graphics',[['auto','Auto'],['high','High, HDR'],['low','Low, smoother']]],
 ['voice','Rally co-driver voice',[[1,'On'],[0,'Off']]]];
function paintSet(msg){const el=document.getElementById('setL');
 el.innerHTML=SETS.filter(s=>s[0]!=='sens'||OPT.steer==='tilt').map(([k,t,o])=>`<p class="sl">${t}</p><div class="seg">${o.map(([v,n],i)=>`<button id="o-${k}-${i}" class="${OPT[k]===v?'on':''}" aria-pressed="${OPT[k]===v}">${n}</button>`).join('')}</div>`).join('')
  +(OPT.steer==='tilt'?'<div id="tiltBar"><i id="tiltDot"></i></div><button class="sec" id="zero" style="width:100%">Set this as straight ahead</button>':'')
  +`<p class="sl" id="setMsg" role="status">${msg||(OPT.vib&&!Vib.can?'This browser has no vibration support.':'')}</p>`;
 SETS.forEach(([k,,o])=>o.forEach(([v],i)=>{const b=document.getElementById(`o-${k}-${i}`);if(b)b.onclick=async()=>{OPT[k]=v;let m='';if(k==='gfx'&&typeof gfxSet==='function')gfxSet();if(k==='vib'&&v)Vib.go([60,40,60]);
   if(k==='steer'&&v==='tilt'&&!await Tilt.start()){OPT.steer='buttons';m='No tilt reading arrived, so steering stays on buttons. Tilt needs a phone, and the game opened in its own browser tab rather than inside the Claude app.'}
   saveOpt();paintSet(m);document.body.classList.toggle('tilt',!!tilting())}}));
 const z=document.getElementById('zero');if(z)z.onclick=()=>{OPT.zero=Tilt.raw;saveOpt();paintSet('Straight ahead is set.')}}
if(OPT.steer==='tilt')Tilt.start().then(ok=>document.body.classList.toggle('tilt',ok));

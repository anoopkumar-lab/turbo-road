/* One event, from lights to flag: driving, rivals, rules, camera and dials. */
/* Boost refill. A slow trickle all the time, in bars per second, plus energy won back under braking:
   the more speed a stop sheds, and the faster you were going, the more it pays. */
const REGEN=1/30,HARVEST={formula:.6,other:.36};
function harvest(v0,v){const lost=v0-v;if(lost<=0||G.over)return 0;G.shed+=lost;const e=(v0*v0-v*v)/(G.car.top*G.car.top);return e*(.55+Math.min(1.1,G.shed/32))*(G.E.cls==='formula'?HARVEST.formula:HARVEST.other)}
const CARL=4.7,CARW=2.05;
let G=null;const key={l:0,r:0,b:0};
const fmt=t=>{const m=t/60|0,s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(2)},ord=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const wrap=(z,L)=>{z=((z%L)+L)%L;return z>L/2?z-L:z};
const TC=[['#e9ebee','gt'],['#5b6472','muscle'],['#f06a14','van'],['#0fa39c','van'],['#0f5fd6','truck'],['#f2b600','hatch'],['#6a35c2','hyper'],['#d3122c','truck']];
const TYRE={soft:{n:'Soft',mu:1.05,w:.34,wet:.86},medium:{n:'Medium',mu:1.01,w:.2,wet:.88},hard:{n:'Hard',mu:.975,w:.11,wet:.88},wet:{n:'Wet',mu:.9,w:.2,wet:1.1}};
let CAMV=clamp(store.get('cam',0)|0,0,2);
const inTunnel=()=>{const T=G&&G.T;if(!T||!T.tunnel)return false;const f=(((G.s%T.L)+T.L)%T.L)/T.L;return f>T.tunnel[0]+.002&&f<T.tunnel[1]};

/* E: {type, track, laps, car, col, cls, n, p, diff, time, wx, goal, tyre, grid, demo} */
function newGame(E){
 if(G)G.objs.forEach(o=>scene.remove(o));
 const T=TR[E.track],fresh=wT!==T;build(T);const want=makeEnv(T,E.time,E.wx);if(fresh||!env||env.key!==want.key)setEnv(want);else lightUp();
 const car=E.car,demo=E.demo,loop=E.type,hw=T.half;T.cans.forEach(c=>{c.t=-99;c.o.visible=!demo&&loop!=='trial'&&loop!=='quali'});world.gate.visible=loop==='rush';world.guide.visible=!demo&&E.diff<2;if(world.userData.pit)world.userData.pit.visible=loop==='endure';sp3.fill(0);sg.attributes.position.needsUpdate=true;ps=[];
 G={E,T,type:loop,demo,car,s:-6,x:-hw*.43,psi:0,mv:0,v:0,st:0,slip:0,dr:0,t:0,cd:demo?0:5.4,lit:0,nit:1,aid:0,shed:0,chg:0,nb:1,nt:0,over:0,laps:[],lapT:0,shake:0,hitT:0,cars:[],objs:[],close:0,rec:[],recT:0,rank:1,drift:0,ay:0,ax:0,air:0,vy:0,fuel:1,tyre:TYRE[E.tyre]||TYRE.medium,wear:0,sun:1,
  R:{hits:0,drift:0,bestDrift:0,top:0,pass:0,lead:0,air:0,full:0},split:0,note:0,fl:0,nf:6+Math.random()*8};
 const put=o=>{scene.add(o);G.objs.push(o);return o};G.me=put(makeCar(car.k,PAINT[E.col||0],0,car.cls==='gt'?null:7));
 const off=c=>T.surf.map(s=>{const m=SURF[s].mu,w=s==='tarmac'||s==='gravel'?env.mu:1;return(c==='rally'?m+(1-m)*.42:m)*w});
 const tw=env.wet>.8?G.tyre.wet:1,form=E.cls==='formula';G.mu=off(E.cls).map(m=>m*(form?G.tyre.mu*tw:1));
 const aim=E.p?(([a,b,c])=>({top:a*E.p,acc:b*E.p,lat:c*(1+(E.p-1)*.8)}))(REF[E.cls]):car;G.ai=aim;G.mua=off(E.cls);
 G.prof=profile(T,car.top,car.lat*.97,30,G.mu);G.aprof=E.p?profile(T,aim.top,aim.lat*.97,30,G.mua):G.prof;
 const sk=[.86,.92,.975][E.diff??1],mix={gt:['hyper','gt','muscle','hatch'],formula:['formula'],rally:['hatch','gt','muscle'],stock:['stock']}[E.cls];
 G.sk=sk;G.par=lapTime(T,G.aprof,aim.acc,aim.top)/sk;
 const solo=['trial','rush','drift','stage','quali'].includes(loop);
 if(!solo&&!demo){const names=E.names||DRIVERS;for(let i=0;i<E.n;i++){const[n,c]=names[i%names.length],k=loop==='duel'&&E.bk?E.bk:mix[i%mix.length],slot=E.grid&&i>=E.grid-1?i+1:i;G.cars.push({n,c,k,s:-6-slot*8,x:(slot%2?1:-1)*hw*.43,v:0,skill:sk*(loop==='duel'?1.02:1)-.0035*i+[0,.008,-.008,.005,0,-.006,.008][i%7],w:i*2.1,yaw:0,ln:((i*37)%11/5-1)*(T.oval?hw-2.4:1.6),fuel:1,o:put(makeCar(k,c,0,c&&E.cls!=='gt'?(i*13+3)%89+2:null))})}
  const g=(E.grid||E.n+1)-1;G.s=-6-g*8;G.x=(g%2?1:-1)*hw*.43}
 G.rank=G.r0=G.cars.length?(E.grid||E.n+1):1;
 if(loop==='trial'&&!demo){const g=store.get('ghost4-'+E.track,null);if(g&&g.p){G.ghost=g;G.go=put(makeCar(g.k,'#fff',1))}}
 if(loop==='rush'){G.time=32;G.cp=900;G.cpn=0;for(let i=0;i<13;i++)traffic(70+i*58);gate()}
 if(loop==='drift')G.time=E.laps||60;if(loop==='elim')G.time=26;
 if(loop==='quali'){G.s=-170;G.x=0;G.v=48;G.cd=0;$('lights').classList.add('hide')}
 if(loop==='stage'){const r=rng(Date.now()&65535);G.times=(E.names||DRIVERS).slice(0,E.n||7).map(([n,c],i)=>({n,c,t:G.par*(1.012+.011*i+(r()-.5)*.02)}));G.best=Math.min(...G.times.map(t=>t.t))}
 if(loop==='endure'){const nt=makeEnv(T,'night','clear');G.nightE=nt;skyFor(nt)}
 if(demo){G.s=14;G.x=0;pose(T,14,0,{})}
 expo=env.exp;G.cy=null;cull(G.me.position.x,G.me.position.z);place()}
function gate(){const q=pose(G.T,G.cp,0);world.gate.position.set(q.x,q.y,q.z);world.gate.rotation.y=q.th}
function traffic(ahead,c){const t=TC[Math.random()*TC.length|0],x=[-1,0,1][Math.random()*3|0]*(G.T.half-2.4);if(c&&c.o){scene.remove(c.o);G.objs.splice(G.objs.indexOf(c.o),1)}else{c={};G.cars.push(c)}
 Object.assign(c,{tr:1,c:t[0],k:t[1],s:G.s+ahead,x,off:x,v:19+Math.random()*12,yaw:0,pass:0,w:0,o:makeCar(t[1],t[0])});scene.add(c.o);G.objs.push(c.o)}

function pilot(){ // follows the racing line and goes round slower cars
 const T=G.T,lm=T.half-1.4;let tx=at(T,T.line,G.s+G.v*.35)*.85;for(const c of G.cars){if(c.out)continue;const z=wrap(c.s-G.s,T.L);if(z>0&&z<12+Math.max(0,G.v-c.v)*1.6&&c.v<G.v+1&&Math.abs(c.x-tx)<2.6)tx=c.x>0?c.x-3.1:c.x+3.1}
 return clamp((clamp(tx,-lm,lm)-G.x)*.16-G.mv*3.2,-1,1)}
/* one press uses one tank; pressing again during a boost pours in the rest, if the setting allows */
function nitro(){if(!G||G.demo||G.cd>0||G.over||G.nit<1)return;if(G.nt>0){if(OPT.nitro!=='all')return;const n=Math.floor(G.nit);G.nit-=n;G.nb+=n;G.nt=Math.max(G.nt,2.1)+n*.5;if(G.nb>=3)G.R.full=1;note(G.E.cls==='formula'?'Full ERS!':'Full nitro!')}else{G.nit--;G.nb=1;G.nt=2.1*(G.car.nx||1)}Vib.nitro(G.nb);Snd.up(300,500,800);$('hud').classList.add('boost')}
function note(s,ms=1100){const n=$('note');n.textContent=s;n.classList.add('on');clearTimeout(note.t);note.t=setTimeout(()=>n.classList.remove('on'),ms)}

/* Easy steering. Turning the right way for a bend hands most of the work to the racing line, and the help
   lingers briefly so short taps are enough. The wrong way is softened, and the road edge nudges the car back. */
function easyAid(steer,k,dt){const T=G.T,ka=at(T,T.k,G.s+G.v*.4),bend=Math.abs(ka)>Math.abs(k)?ka:k,inBend=Math.abs(bend)>.0025,right=inBend&&steer*bend>0&&Math.abs(steer)>.12;
 G.aid+=((right?1:0)-G.aid)*Math.min(1,dt*(right?12:inBend?1.1:4));
 if(inBend&&steer*bend<0)steer*=.3;
 steer=lerp(steer,pilot(),.85*G.aid);
 const out=Math.sign(G.x),e=clamp((Math.abs(G.x)-(T.half-2.8))/2.4,0,1);if(e>0&&(steer*out>0||G.mv*out>-.02)&&!(G.type==='endure'&&T.half-G.x<3&&steer>0))steer=lerp(steer,clamp(-out*.45-G.mv*3,-1,1),e*(right||!inBend?.9:.38+.52*G.aid));
 return{steer,help:lerp(.66,1,G.aid)}}

function step(dt){
 const T=G.T,L=T.L,car=G.car,E=G.E;
 if(G.cd>0){G.cd-=dt;const n=clamp(Math.floor(5.4-G.cd),0,5);if(n!==G.lit&&G.cd>0){G.lit=n;Snd.tone(420,.16,.3);lamps(n)}
  if(G.cd<=0){lamps(0);$('lights').classList.add('hide');note('Go!');Snd.tone(880,.6,.35);Vib.go(60)}G.v=0;return}
 if(G.demo)return;
 G.t+=dt;const auto=G.over,i=idx(T,G.s),sf=T.surf[i];let steer=auto?pilot():tilting()&&!key.r&&!key.l?Tilt.v:key.r-key.l,help=auto?.8:[.72,.6,.46][E.diff];const k=at(T,T.k,G.s),off=Math.abs(G.x)>T.half+1,fly=G.air>.04,form=E.cls==='formula';
 if(E.diff===0&&!auto&&!G.dr){const a=easyAid(steer,k,dt);steer=a.steer;help=a.help}
 // speed
 let top=car.top*SURF[sf].top*(E.cls==='rally'?1+(1-SURF[sf].top)*.5:1),tow=0,near=0;for(const c of G.cars){if(c.out)continue;const z=wrap(c.s-G.s,L);if(z>4&&z<26&&Math.abs(c.x-G.x)<1.5)tow=1;if(z>0&&z<G.v*1.15)near=1}
 if(tow){top*=T.oval?1.055:1.03;if(E.cls==='stock')G.nit=Math.min(3,G.nit+dt*.09)}G.tow=tow;
 const sm=((G.s%L)+L)%L;G.drs=0;if(form&&!env.wet&&!auto&&(near||G.type==='trial'||G.type==='quali')&&G.t>8)for(const[a,b]of T.drs){const z=((sm-a)%L+L)%L;if(z<b-a)G.drs=1}if(G.drs)top*=1.07;
 if(G.nt<=0&&!G.demo&&!G.over)G.nit=Math.min(3,G.nit+dt*REGEN);
 let acc=car.acc;if(G.nt>0){G.nt-=dt;top*=1.14+.06*G.nb;acc*=1.5+.5*G.nb;if(G.nt<=0)$('hud').classList.remove('boost')}
 if(off)top*=G.nt>0?.75:E.cls==='rally'?.7:.5;if(G.type==='endure'&&G.fuel<=0)top*=.4;
 const lg=car.lat*G.mu[i]*(1-.2*G.wear),safe=at(T,G.prof,G.s+G.v*.12)*(1-.09*G.wear);let brk=key.b&&!auto,v0=G.v,slowed=0;
 if((E.diff===0||auto)&&!G.dr){const lim=safe*(auto?.8:1.02);if(G.v>lim){brk=0;G.v=Math.max(lim,G.v-46*dt);acc=0;slowed=1}}
 // tapping the brake while turning starts a slide; hold the steering to keep it going
 if(brk&&!G.pb&&Math.abs(G.st)>.35&&G.v>20&&!off&&!fly)G.dr=Math.sign(G.st);G.pb=brk;
 if(G.dr&&(Math.sign(steer)!==G.dr||G.v<14||off))G.dr=0;
 if(G.dr){G.v-=(brk?17:7)*dt;G.drift+=dt;G.R.drift+=dt;G.R.bestDrift=Math.max(G.R.bestDrift,G.drift);if(!form)G.nit=Math.min(3,G.nit+dt*.32)}else{if(G.drift>1.2)note('Drift '+G.drift.toFixed(1)+' s');G.drift=0;if(brk&&!fly)G.v-=44*Math.max(.6,G.mu[i])*dt}
 if((brk||slowed)&&!off&&!fly){const e=harvest(v0,Math.max(0,G.v))*(brk?1:.5);G.nit=Math.min(3,G.nit+e);G.chg=Math.max(G.chg*.9,e/dt)}else{G.shed*=.95;G.chg*=.85}
 if(G.v<top){if(!brk)G.v+=acc*(1-(G.v/top)**2*.94)*Math.min(1,.45+.55*G.mu[i]+G.v/60)*dt}else G.v=Math.max(top,G.v-(off?26:9)*dt);
 G.v=Math.max(0,G.v-at(T,T.slope,G.s)*6*dt);G.R.top=Math.max(G.R.top,G.v*3.6);
 // steering: tyres can only turn the car so hard at speed; banking helps
 G.st+=(steer-G.st)*Math.min(1,dt*(steer?7:11));
 const grip=(lg+Math.max(0,T.bank[i]*Math.sign(k)*30))*(off?.62:1)*(G.dr?1.4:1.12),ym=Math.min(1.7,grip/Math.max(G.v,9)),ff=clamp(k*G.v*help,-ym,ym);
 const yaw=fly?0:clamp(ff+G.st*ym*(.5+.35*(1-help)),-ym*1.12,ym*1.12);
 G.psi+=(yaw-k*G.v)*dt;G.psi-=G.psi*(Math.abs(steer)<.1?1.9*help:.4)*dt;G.psi=clamp(G.psi,-.8,.8);
 if(!fly)G.mv+=(G.psi-G.mv)*Math.min(1,dt*(G.dr?6:4+7*G.mu[i]));
 G.slip+=((G.dr?G.dr*.42:G.st*(.05+.12*(1-G.mu[i]))*Math.min(1,G.v/40))-G.slip)*Math.min(1,dt*5);
 const s0=G.s,y0=pose(T,G.s,0).y;G.s+=G.v*Math.cos(G.mv)/Math.max(.4,1-k*G.x)*dt;G.x+=G.v*Math.sin(G.mv)*dt;
 G.ax+=((G.v-v0)/dt-G.ax)*Math.min(1,dt*6);G.ay+=(yaw*G.v-G.ay)*Math.min(1,dt*6);
 // crests can throw the car into the air
 {const gy=(pose(T,G.s,0).y-y0)/dt;if(G.air>0){G.vy-=20*dt;G.air+=(G.vy-gy)*dt;if(G.air<=0){G.air=0;if(G.fT>.28){Vib.crash(.4);Snd.tone(70,.2,.5,'sine');G.R.air++;G.shake=calm?0:.35;for(let j=0;j<8;j++){const q=pose(T,G.s,G.x);puff('dust',q.x,q.y+.2,q.z)}if(G.fT>.6)note('Jump! '+G.fT.toFixed(1)+' s')}G.fT=0}else G.fT+=dt}else{if(gy<(G.gy||0)-26*dt&&G.v>25&&T.bump){G.vy=G.gy;G.air=.001;G.fT=0}}G.gy=lerp(G.gy||0,gy,.5)}
 // edge of the course
 G.hitT-=dt;const lim=T.wall-.75;if(Math.abs(G.x)>lim){const d=Math.sign(G.x),hard=Math.abs(Math.sin(G.mv))*G.v;G.x=d*lim;if(G.mv*d>0){G.v*=1-clamp(hard*.02,.004,.45);G.mv*=-.35;G.psi*=.2;G.dr=0}
  if(!auto)Vib.rumble();if(hard>2.5&&G.hitT<=0){Snd.hit();if(!auto){Vib.crash(hard/14);G.R.hits++}G.hitT=.35;if(!calm)G.shake=Math.min(1,hard/14)}if(G.v>15&&T.g!=='rally'){const q=pose(T,G.s,G.x+d*.9);for(let j=0;j<2;j++)puff('spark',q.x,q.y+.5,q.z,Math.sin(q.th)*G.v*.6,Math.cos(q.th)*G.v*.6)}}
 G.shake=Math.max(0,G.shake-dt*2.6);
 // smoke, dust, spray, skid marks from the rear wheels
 const slide=(G.dr||(brk&&G.v>20))&&!fly,loose=SURF[sf].dust,dust=(off||loose)&&G.v>12&&!fly;if(!auto&&off&&G.v>12)Vib.rumble();
 if(slide||dust||(env.wet>.8&&G.v>20)){const h=G.psi+G.slip,q=pose(T,G.s,G.x),a=q.th-h,W=[-.85,.85].map(e=>({x:q.x-Math.sin(a)*1.4-Math.cos(a)*e,y:q.y,z:q.z-Math.cos(a)*1.4+Math.sin(a)*e}));if(slide&&!off&&G.pw)W.forEach((b,j)=>mark(G.pw[j],b,.14));G.pw=W;if(Math.random()<(calm?.2:.8)&&(G.dr||dust||env.wet>.8)){const b=W[Math.random()*2|0],kd=env.wet>.8&&!loose?'spray':dust?'dust':'smoke';puff(kd,b.x,b.y+.3,b.z,Math.sin(q.th)*G.v*.3,Math.cos(q.th)*G.v*.3)}}else G.pw=null;
 if(G.type!=='trial'&&G.type!=='quali')for(const c of T.cans){const z=wrap(c.s-G.s,L),up=G.t-c.t>7;c.o.visible=up;if(up&&Math.abs(z)<2.5+G.v*dt&&Math.abs(c.x-G.x)<1.8){c.t=G.t;G.nit=Math.min(3,G.nit+1);Snd.up(660,990);note('Nitro +1')}}
 // wear, fuel, service bay, nightfall
 if(form)G.wear=Math.min(1,G.wear+G.v*dt/5200*G.tyre.w*(G.dr?3:1));
 if(G.type==='endure'){const tot=E.laps*L,burn=1/(L*1.7);if(!G.over){G.fuel=Math.max(0,G.fuel-G.v*dt*burn);G.wear=Math.min(1,G.wear+G.v*dt/(L*2.1))}
  if(!G.over&&sm>24&&sm<116&&G.x>T.half-.4){if(G.v>14)G.v-=30*dt;if(G.v<17&&(G.fuel<.98||G.wear>.02)){G.fuel=Math.min(1,G.fuel+dt*.3);G.wear=Math.max(0,G.wear-dt*.34);G.v=Math.min(G.v,2+(G.fuel>.9?6:0));if(!G.sv){G.sv=1;Snd.up(500,700)}note('Refuelling')}}else G.sv=0;
  if(G.fuel<.22&&!G.lowf){G.lowf=1;note('Low fuel. Yellow bay after the start line',2600)}if(G.fuel>.5)G.lowf=0;
  G.sun=lerp(1,.1,smooth(.12,.72,G.s/tot));if(G.sun<.34&&!G.dark){G.dark=1;setEnv(G.nightE)}lightUp(G.dark?lerp(1.25,1,smooth(.34,.1,G.sun)):G.sun);expo=env.exp*(G.dark?1:lerp(1.25,1,G.sun))}
 if(env.storm){G.nf-=dt;if(G.nf<0){G.nf=7+Math.random()*12;G.fl=calm?0:.5;Snd.thunder()}}
 if(G.fl>0||G.flp){G.fl-=dt;const f=G.fl>0&&Math.sin(G.fl*47)>-.2?G.fl*2:0;lightUp(1,f);G.flp=G.fl>0}
 rivals(dt);
 const tm=G.type==='rush'||G.type==='drift'||G.type==='elim';
 if(tm&&!G.over){G.time-=dt;
  if(G.type==='rush'&&G.s>=G.cp){G.cpn++;const a=Math.max(12.5,20-G.cpn*.75);G.time+=a;G.cp+=900;gate();note('Checkpoint  +'+Math.round(a)+' s');Snd.up(523,659,784,1047)}
  if(G.time<5&&Math.ceil(G.time)!==G.beep){G.beep=Math.ceil(G.time);Snd.tone(700,.1,.25)}
  if(G.time<=0){if(G.type==='elim'){const al=G.cars.filter(c=>!c.out),last=al.reduce((a,c)=>c.s<a.s?c:a,{s:G.s,me:1});if(last.me){G.place=al.length+1;finish()}else{last.out=G.t;last.o.visible=false;note(last.n+' is out');Snd.tone(300,.3,.3);if(al.length===1){G.place=1;finish()}else G.time=al.length>4?17:21}}else{G.time=0;finish()}}}
 if(!tm&&!G.over){const a=Math.floor(s0/L),b=Math.floor(G.s/L);if(b>a&&b>0){const lt=G.t-G.lapT;G.lapT=G.t;G.laps.push(lt);if(b>=E.laps)finish();else{note(b===E.laps-1?'Final lap!':'Lap '+fmt(lt));Snd.up(659,880)}}else if(b>a&&G.type==='quali'){G.t=0;G.lapT=0}
  if(G.type==='trial'){G.recT-=dt;if(G.recT<=0){G.recT+=.1;G.rec.push(Math.round(G.s*10),Math.round(G.x*100),Math.round((G.psi+G.slip)*100))}}
  if(G.type==='stage'){const q=Math.floor(G.s/L*4);if(q>G.split&&q<4){G.split=q;const d=G.t-G.best*(q/4)*(.985+.005*q);note((d>0?'+':'−')+Math.abs(d).toFixed(1)+' s to the leader',2000);Snd.up(d>0?440:880)}}}
 if(T.g==='rally'&&!G.over){const sn=sm+28+G.v*2.3;for(let j=0;j<T.corners.length;j++){const c=T.corners[j],z=wrap(c.s-sn,L);if(z<0&&z>-12&&G.note!==j+1){G.note=j+1;pace(c)}}if(G.pn&&wrap(G.pn.s+G.pn.len*.5-sm,L)<0){G.pn=null;$('pace').classList.add('hide')}}
 if(G.cars.length&&G.type!=='rush'){const rk=1+G.cars.filter(c=>!c.out&&c.s>G.s).length;if(!G.over){if(rk<G.rank&&G.t>4)G.R.pass+=G.rank-rk;if(rk===1&&G.t>3)G.R.lead+=dt}G.rank=rk}
 if(G.over){G.over+=dt;if(G.over>2.6&&!G.shown){G.shown=1;Snd.rain(0);results()}}}
function pace(c){G.pn=c;const e=$('pace');e.classList.remove('hide');e.innerHTML=`<svg viewBox="0 0 48 48" style="transform:scaleX(${c.d})"><path d="M14 44V26${c.n===1?'a11 11 0 0122 0v8':c.n<4?'q0-10 10-10h8':'q0-8 8-14l6-5'}" fill="none" stroke="currentColor" stroke-width="7"/><path d="${c.n===1?'M27 32h18l-9 12z':c.n<4?'M30 6l14 10-14 10z':'M22 4l18 0-6 16z'}" fill="currentColor"/></svg><b class="r">${c.n}</b>`;Snd.say((c.d<0?'left ':'right ')+['','hairpin','two','three','four','five','six'][c.n])}

function rivals(dt){const T=G.T,L=T.L,rush=G.type==='rush',A=G.ai,lm=T.half-1.3;
 for(const c of G.cars){if(c.out)continue;const px=c.x;
  if(!c.tr){const gap=c.s-G.s,i=idx(T,c.s);let want=at(T,G.aprof,c.s+c.v*.1)*c.skill*(1-(G.E.diff===0&&!G.demo?clamp(gap/(gap<0?650:500),-.155,G.type==='duel'?.12:.15):clamp(gap/900,-.05,G.type==='duel'?.05:[.12,.08,.04][G.E.diff??1])));if(c.fin)want*=.7;
   if(G.type==='endure'&&!c.fin){const sm=((c.s%L)+L)%L;if(c.s>L&&!c.pit&&sm>30&&sm<110&&c.w%3<2){c.pit=6}if(c.pit>0){c.pit-=dt;want=4;if(c.pit<=0)c.pit=-1}}
   c.w+=dt*.3;let tx=(T.oval?c.ln+Math.sin(c.w)*1.2:at(T,T.line,c.s+c.v*.3)*.8+Math.sin(c.w)*1.4+c.ln*.4),blk=0;if(c.pit>0)tx=T.half+1;
   const see=(z,x,v)=>{if(z>0&&z<9+Math.max(0,c.v-v)*1.5&&v<c.v+2){if(Math.abs(x-tx)<2.7)tx=x>0?x-3:x+3;if(z<CARL+3+Math.max(0,c.v-v)*.5&&Math.abs(x-c.x)<2.2)blk=Math.max(1,v)}else if(Math.abs(z)<CARL+.6&&Math.abs(x-c.x)<2.7)tx=c.x+Math.sign(c.x-x||1)*1.2;if(z>4&&z<24&&Math.abs(x-c.x)<1.5&&T.oval)want*=1.004};
   for(const o of G.cars)if(o!==c&&!o.out)see(wrap(o.s-c.s,L),o.x,o.v);see(wrap(G.s-c.s,L),G.x,G.v);
   if(blk)want=Math.min(want,blk*.98);c.v+=clamp(want-c.v,-38*dt,A.acc*(1-(c.v/A.top/1.04)**2*.94)*Math.min(1,.45+.55*G.mua[i]+c.v/60)*dt);tx=clamp(tx,-lm,c.pit>0?9:lm);c.x+=clamp((tx-c.x)*1.6,-5,5)*dt*Math.min(1,c.v/15);
   if(!c.fin&&G.type!=='elim'&&c.s>=G.E.laps*L)c.fin=G.t}
  else{let b=0;for(const o of G.cars)if(o!==c){const z=o.s-c.s;if(z>0&&z<14&&Math.abs(o.x-c.x)<2)b=o.v}c.v=b?Math.min(c.v,b):c.v;c.x+=(c.off-c.x)*dt}
  c.s+=c.v/Math.max(.5,1-at(T,T.k,c.s)*c.x)*dt;c.yaw+=(clamp((c.x-px)/dt/Math.max(c.v,8),-.3,.3)-c.yaw)*Math.min(1,dt*8);
  const z=wrap(c.s-G.s,L);
  if(c.v>18&&Math.abs(z)<110&&Math.random()<.35){const loose=SURF[T.surf[idx(T,c.s)]].dust;if(loose||env.wet>.8){const q=pose(T,c.s-2,c.x);puff(loose?'dust':'spray',q.x,q.y+.3,q.z,Math.sin(q.th)*c.v*.3,Math.cos(q.th)*c.v*.3)}}
  // contact with the player
  const ax=Math.abs(c.x-G.x),len=c.k==='truck'?6:c.k==='formula'?5:CARL,wd=c.tr?2.15:CARW;
  if(Math.abs(z)<len&&ax<wd&&G.air<1){const d=G.x>=c.x?1:-1,lt=G.hitT<=0;
   if(Math.abs(z)<len*.7||ax>wd*.8){const p=(wd-ax)*.55;G.x+=d*p;c.x-=d*p*(c.tr?.2:.7);if(c.tr)c.off=c.x;if(lt)G.v*=.98}
   else if(z>0&&G.v>c.v){const h=G.v-c.v;G.v=c.v*(c.tr?.75:.96);c.v+=Math.min(6,h*.3);G.x+=d*.15;G.nt=Math.min(G.nt,.3);if(h>9&&!calm)G.shake=Math.min(1,h/25);if(h>4&&lt)G.R.hits++}else if(z<0)c.v=Math.min(c.v,G.v*.96);
   if(lt){Snd.hit();if(!G.over)Vib.crash(z>0?.5:.2);const q=pose(T,G.s,(G.x+c.x)/2);for(let i=0;i<(calm?3:10);i++)puff('spark',q.x,q.y+.6,q.z,Math.sin(q.th)*G.v*.7,Math.cos(q.th)*G.v*.7)}G.hitT=.45;c.pass=1}
  if(rush&&!G.over){if(!c.pass&&z<-1&&z>-9){c.pass=1;if(ax<3.2&&G.v>40){G.close++;G.nit=Math.min(3,G.nit+.25);note('Close pass!');Snd.tone(1200,.08,.15,'triangle')}}if(c.s<G.s-40)traffic(560+Math.random()*260,c)}}
 if(rush&&G.cars.length<Math.min(24,13+G.cpn))traffic(600+Math.random()*200)}

/* ---------- put everything in the scene ---------- */
const q0={};
function set3(o,T,s,x,yaw,dist,steer,roll,pitch,up=0){pose(T,s,x,q0);const u=o.userData;o.position.set(q0.x,q0.y+up,q0.z);o.rotation.set(-Math.atan(q0.slope)*(up>.1?.4:1),q0.th-yaw,q0.bank);u.spin+=dist/u.r;u.wh.forEach(([p,e,i])=>{e.rotation.x=u.spin;if(!i)p.rotation.y=-steer});u.body.rotation.set(pitch,0,roll);return q0}
let cT=0;const DC={bay:'#8a7a50',canyon:'#c07a50',alp:'#eef4f8',city:'#77778a',desert:'#d9b577',snow:'#eef4f8'};
function place(dt=0){const T=G.T,g=G;
 const f=g.car.k==='formula'?.35:1,rough=T.g==='rally'&&g.v>8&&g.air<.05?Math.sin(g.s*1.9)*.006+Math.sin(g.s*3.7)*.004:0;set3(g.me,T,g.s,g.x,g.psi+g.slip,g.v*dt,g.dr?-g.dr*.35:g.st*.32,clamp(-g.ay*.0017,-.06,.06)*f+rough,clamp(-g.ax*.0011,-.03,.045)*f+rough,g.air);
 G.cars.forEach(c=>{const z=Math.abs(wrap(c.s-g.s,T.L));c.o.visible=!c.out&&z<520;if(c.o.visible)set3(c.o,T,c.s,c.x,c.yaw,c.v*dt,c.yaw*2,clamp(-at(T,T.k,c.s)*c.v*c.v*.0014,-.05,.05)*(c.k==='formula'?.3:1),0)});
 if(g.ghost){const i=g.t/.1,a=Math.floor(i),p=g.ghost.p,n=p.length/3;if(g.cd<=0&&a<n-1){const t=i-a;g.gd=lerp(p[a*3],p[a*3+3],t)/10;g.go.visible=true;set3(g.go,T,g.gd,lerp(p[a*3+1],p[a*3+4],t)/100,lerp(p[a*3+2],p[a*3+5],t)/100,0,0,0,0)}else g.go.visible=false}
 T.cans.forEach(c=>c.o.rotation.y+=dt*2.5);anim.forEach(a=>a(dt));
 const m=g.me.position,sd=V3(...env.sun).normalize();sun.target.position.copy(m);sun.position.copy(m).addScaledVector(sd,130);if((cT-=dt)<0){cT=.4;cull(m.x,m.z)}
 // particles and lights
 pn=0;const lum=(env.night||g.dark?.3:1)*(1-env.grey*.25);for(const p of ps){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const a=p.t/p.T;if(p.kind==='spark'){p.vy-=14*dt;dot(p.x,p.y,p.z,p.s,9*a,4.5*a,1.2*a,0)}else{p.s+=dt*(p.kind==='spray'?4.5:3);const sf=T.surf[idx(T,g.s)],c=p.kind==='dust'?C3(SURF[sf].dust||DC[T.zones[T.zi[idx(T,g.s)]][1]]||'#7d7a50'):C3('#dcdfe4'),o=a*(p.kind==='spray'?.16:.34);dot(p.x,p.y,p.z,p.s,c.r*o*lum,c.g*o*lum,c.b*o*lum,o)}}ps=ps.filter(p=>p.t>0);
 g.objs.forEach(o=>o.updateMatrixWorld());const e=V3(0,0,0),dark=env.lamps||g.sun<.6;
 const lamp=(o,k,b,front)=>{const l=k==='truck'?3.6:k==='formula'?2.45:2.36,xs=k==='formula'?[0]:[-.66,.66];xs.forEach(x=>{e.set(x,k==='formula'?.42:.72,-l).applyMatrix4(o.matrixWorld);dot(e.x,e.y,e.z,(b?.8:.5)*(k==='formula'?.6:1),b?2.6:1.1,.06,.05,0);if(front&&k!=='formula'){e.set(x,.62,2.3).applyMatrix4(o.matrixWorld);dot(e.x,e.y,e.z,.75,1.1,1,.8,0)}})};
 if(dark||key.b)lamp(g.me,g.car.k,key.b&&!g.demo,g.demo);if(dark)G.cars.forEach(c=>c.o.visible&&lamp(c.o,c.k,0,1));
 if(g.nt>0){(g.car.k==='formula'?[0]:[-.35,.35]).forEach(x=>{for(let i=0;i<4+g.nb;i++){e.set(x,.42,-2.4-i*.38).applyMatrix4(g.me.matrixWorld);const s=(1.15+.12*g.nb-i*.15)*(.8+Math.random()*.4);if(s>.1)dot(e.x,e.y,e.z,s,.6+2.4*(i<1),1.6+1.6*(i<1),4.5,0)}})}
 camera(dt);snowStep(dt);const h=q0;pose(T,g.s,g.x,h);const vx=Math.sin(h.th)*g.v,vz=Math.cos(h.th)*g.v;rainStep(dt,vx,vz);
 // the sun itself, far brighter than the sky, hidden by hills and trees
 if(!env.night&&!g.dark&&env.grey<.6)dot(cam.position.x+sd.x*1500,cam.position.y+sd.y*1500,cam.position.z+sd.z*1500,190,26*g.sun,21*g.sun,14*g.sun,0);
 pg.setDrawRange(0,pn);['position','col','sz'].forEach(a=>pg.attributes[a].needsUpdate=true);
 if(spot.intensity){pose(T,g.s,g.x,h);const a=h.th-g.psi;spot.position.set(h.x+Math.sin(a)*1.8,h.y+1.3,h.z+Math.cos(a)*1.8);spot.target.position.set(h.x+Math.sin(a)*34,h.y-1+h.slope*34,h.z+Math.cos(a)*34)}
 // eyes adjust: darker when facing the sun, brighter in the tunnel
 const fw=cam.getWorldDirection(e),fs=Math.max(0,fw.dot(sd));let ex=env.exp*(env.night?1:1-.3*fs**6*(1-env.grey));if(inTunnel())ex*=1.7;if(!(g.type==='endure'))expo+=(ex-expo)*(dt?Math.min(1,dt*2.2):1);
 g.pp.sunp.set(.5,.5);g.pp.flare=0;if(!env.night&&!g.dark&&env.grey<.5&&fs>.5){const v=V3(0,0,0).copy(cam.position).addScaledVector(sd,1000).project(cam);if(v.z<1&&Math.abs(v.x)<1.1&&Math.abs(v.y)<1.1){g.pp.sunp.set(v.x*.5+.5,v.y*.5+.5);g.pp.flare=.55*fs*(inTunnel()?0:1)}}
 g.pp.sunc.set(env.sunC);g.pp.blur=calm||g.demo?0:clamp((g.v/80-.6)*.5,0,.35)+(g.nt>0?.35+.15*g.nb:0);g.pp.wet=env.rain&&!inTunnel()&&!calm?env.rain*(CAMV===2?1:.45):0;g.pp.t=performance.now()/1000%100;g.pp.asp=W/H}
let orb=.6;
function camera(dt){const g=G,T=g.T,q=pose(T,g.s,g.x,{}),asp=W/H,m=g.me.position;let f=58;const sp=g.v/80;g.pp=g.pp||{sunp:new THREE.Vector2(),sunc:C3('#fff'),blur:0,wet:0,flare:0,t:0,asp:1};
 cam.clearViewOffset();cam.up.set(0,1,0);
 if(g.demo||g.over>.6){orb+=dt*(calm?.05:.2);const d=g.demo?(asp<1?7.4:6.6):9,h=g.demo?1.6:2.6,a=q.th+orb;cam.position.set(m.x+Math.sin(a)*d,m.y+h,m.z+Math.cos(a)*d);cam.lookAt(m.x,m.y+.55,m.z);f=asp<1?46:42;
  if(g.demo){const o=homeOffset();cam.setViewOffset(W,H,o[0]*W,o[1]*H,W,H)}}
 else{const head=q.th-(g.psi*.55+g.mv*.45)-g.slip*.25;if(g.cy==null)g.cy=head;g.cy+=Math.atan2(Math.sin(head-g.cy),Math.cos(head-g.cy))*Math.min(1,dt*7);const a=g.cy,b=g.nt>0?g.nb:0;g.cz=lerp(g.cz||0,b,Math.min(1,dt*3));
  const sh=g.shake*.25,jx=(Math.random()-.5)*sh,jy=(Math.random()-.5)*sh+(calm?0:Math.sin(g.t*47)*.006*sp*sp);
  if(CAMV===2){const h=q.th-g.psi-g.slip,F=g.car.k==='formula';cam.position.set(m.x+Math.sin(h)*(F?-.35:.75)+jx,m.y+(F?1.22:1.16)+jy,m.z+Math.cos(h)*(F?-.35:.75));cam.lookAt(m.x+Math.sin(h)*30,m.y+.6+q.slope*30,m.z+Math.cos(h)*30);cam.rotateZ(-q.bank*.9);f=66}
  else{const d=(CAMV?5.1:6.6)+sp*.5+g.cz*.55-clamp(g.ax*.012,-.35,.4),h=(CAMV?1.75:2.35)+g.air*.2;cam.position.set(m.x-Math.sin(a)*d+jx,m.y+h-q.slope*d*.75+jy,m.z-Math.cos(a)*d);cam.lookAt(m.x+Math.sin(a)*7,m.y+.95+q.slope*7,m.z+Math.cos(a)*7);cam.rotateZ(clamp(g.ay*.0009,-.035,.035)-q.bank*.45)}
  f+=sp*sp*9+g.cz*(calm?2:6)}
 // keep enough sideways view on upright phones
 const need=2*Math.atan(Math.tan((asp<1?25:30)*Math.PI/180)/asp)*180/Math.PI;cam.fov=clamp(Math.max(f,Math.min(need,g.demo||g.over>.6?66:76)+(f-58)*.4*(asp<1)),30,98);cam.aspect=asp;cam.updateProjectionMatrix();cam.updateMatrixWorld();pm.uniforms.h.value=H/(2*Math.tan(cam.fov*Math.PI/360))}

/* ---------- finish ---------- */
function finish(){G.over=.001;G.end=G.t;G.nt=0;$('hud').classList.remove('boost');$('pace').classList.add('hide');if(!G.place)G.place=1+G.cars.filter(c=>c.fin&&c.fin<G.t).length;$('big').textContent={rush:'Time up',drift:'Time up',elim:G.place===1?'You survive!':'Knocked out'}[G.type]||'Finish!';Snd.up(523,659,784,1047,1319);Vib.go([60,60,60])}
/* turns a finished event into plain numbers for the results sheet and the career */
function outcome(){const g=G,E=g.E,L=g.T.L,R0=g.R,me={n:'You',c:PAINT[E.col||0],me:1};let rows=[],title='',score=0,place=g.place,ok=false,win=false;
 if(['race','gp','duel','endure'].includes(g.type)){rows=g.cars.map(c=>({n:c.n,c:c.c,t:c.fin||Math.max(g.end+.1,g.t+(E.laps*L-c.s)/(L*E.laps/g.end*.97))}));rows.push({...me,t:g.end});rows.sort((a,b)=>a.t-b.t||(b.me||0)-(a.me||0));title=place===1?'You won!':ord(place)+' place';win=place===1;ok=g.type==='duel'?win:place<=3}
 if(g.type==='elim'){rows=g.cars.map(c=>({n:c.n,c:c.c,k:c.out||1e9+c.s,v:c.out?'Out at '+fmt(c.out).slice(0,-3):'Survived'}));rows.push({...me,k:place===1?2e9:g.end,v:place===1?'Winner':'Out at '+fmt(g.end).slice(0,-3)});rows.sort((a,b)=>b.k-a.k);title=place===1?'You won!':ord(place)+' place';win=place===1;ok=place<=3}
 if(g.type==='stage'||g.type==='quali'){const T=g.type==='quali'?DRIVERS.slice(0,E.n).map(([n,c],i)=>({n,c,t:g.par*(.985+.004*i+Math.random()*.008)})):g.times;rows=T.concat({...me,t:g.type==='quali'?g.laps[0]:g.end}).sort((a,b)=>a.t-b.t);place=1+rows.findIndex(r=>r.me);title=g.type==='quali'?'Qualified '+ord(place):place===1?'Stage win!':ord(place)+' place';win=place===1;ok=place<=3}
 if(g.type==='trial'){const par=g.par*E.laps*1.05;title=fmt(g.end);rows=g.laps.map((l,i)=>({n:'Lap '+(i+1),t:l,c:l===Math.min(...g.laps)?'#d3122c':'transparent'}));rows.push({n:'Target',t:par,c:'transparent'});ok=g.end<=par*1.07;win=g.end<=par;place=win?1:ok?2:5}
 if(g.type==='rush'){score=Math.max(0,Math.round(g.s+g.close*50));title=score.toLocaleString('en')+' points';rows=[{n:'Distance',v:(g.s/1000).toFixed(2)+' km'},{n:'Close passes ('+g.close+' × 50)',v:'+'+g.close*50},{n:'Checkpoints',v:g.cpn}];ok=score>=3000;win=score>=5000;place=win?1:ok?2:5}
 if(g.type==='drift'){score=Math.round(R0.drift*100);title=R0.drift.toFixed(1)+' s sideways';rows=[{n:'Longest drift',v:R0.bestDrift.toFixed(1)+' s'},{n:'Target',v:Math.round((E.laps||60)*.27)+' s'}];ok=R0.drift>=(E.laps||60)*.15;win=R0.drift>=(E.laps||60)*.27;place=win?1:ok?2:5}
 const go=E.goal,val=go&&{clean:R0.hits,drift:R0.drift,speed:R0.top,lead:R0.lead,pass:R0.pass,close:g.close,air:R0.air}[go[0]],goal=go?(go[0]==='clean'?val<=go[1]:val>=go[1]):false;
 return{type:g.type,track:E.track,rows,title,score,place,ok,win,goal,n:E.n||0,last:!E.grid||E.grid>E.n,km:Math.max(0,g.s)/1000,hits:R0.hits,drift:R0.drift,bestDrift:R0.bestDrift,top:R0.top,pass:R0.pass,air:R0.air,full:R0.full,wet:env.wet>.8,night:E.time==='night',wx:E.wx,time:g.end,best:g.laps.length?Math.min(...g.laps):0,order:rows.map(r=>r.n)}}

/* ---------- heads-up display ---------- */
function outline(x,T,w,h,pad,col,lw){measure(T);let a=1e9,b=-1e9,c=1e9,d=-1e9;T.P.forEach(p=>{a=Math.min(a,p.x);b=Math.max(b,p.x);c=Math.min(c,p.z);d=Math.max(d,p.z)});const s=Math.min((w-pad*2)/(b-a),(h-pad*2)/(d-c)),f=p=>[w/2+(p.x-(a+b)/2)*s,h/2+(p.z-(c+d)/2)*s];x.lineJoin='round';x.lineWidth=lw;x.strokeStyle=col;x.beginPath();T.P.forEach((p,i)=>i?x.lineTo(...f(p)):x.moveTo(...f(p)));x.closePath();x.stroke();return f}
const mm=$('map').getContext('2d'),mb=document.createElement('canvas');mb.width=mb.height=200;let mf=null;
function hudStart(){const x=mb.getContext('2d');x.clearRect(0,0,200,200);outline(x,G.T,200,200,16,'rgba(10,14,24,.75)',12);mf=outline(x,G.T,200,200,16,'#fff',5);$('pips').innerHTML='<i><b></b></i>'.repeat(3);$('nLab').textContent=G.E.cls==='formula'?'ERS':'Nitro';G.hud={};$('note').classList.remove('on');$('big').textContent='';$('hud').classList.remove('boost');$('lights').classList.toggle('hide',G.cd<=0);$('pace').classList.add('hide');lamps(0);$('bars').classList.toggle('hide',!(G.type==='endure'||G.E.cls==='formula'));$('fuelB').parentNode.parentNode.classList.toggle('hide',G.type!=='endure');note(G.T.n+', '+env.n.toLowerCase(),2600);Snd.rain(env.rain*.12)}
function lamps(n){[...$('lights').children].forEach((e,i)=>e.classList.toggle('on',i<n))}
function set(id,v){if(G.hud[id]!==v){G.hud[id]=v;$(id).innerHTML=v}}
let ht=0;
function hud(dt=1){const L=G.T.L,E=G.E;set('hSpd',''+Math.round(G.v*3.6));$('arc').style.strokeDashoffset=100-clamp(G.v/G.car.top/1.12,0,1)*100;
 const pp=$('pips').children;for(let i=0;i<3;i++)pp[i].firstChild.style.height=clamp(G.nit-i,0,1)*100+'%';$('bN').classList.toggle('no',G.nit<1);$('bN').classList.toggle('chg',G.chg>.12&&G.nit<3);
 if((ht+=dt)<.08)return;ht=0;const left=G.cars.filter(c=>!c.out).length+1;
 if(['rush','drift','elim'].includes(G.type)){set('hPos',Math.max(0,Math.ceil(G.time))+'<em> s</em>');set('hLap',G.type==='rush'?(Math.max(0,G.s)/1000).toFixed(1)+' km':G.type==='elim'?ord(G.rank)+' of '+left:G.R.drift.toFixed(1)+' s drift');set('hTime',G.type==='rush'?G.close+' close passes':G.type==='elim'?(G.rank===left?'You are last!':'Stay off last place'):'Tap Brake in a turn')}
 else{const rc=G.cars.length>0;set('hPos',rc?(G.place||G.rank)+'<em>/'+(G.cars.length+1)+'</em>':fmt(G.end||G.t).slice(0,-1));set('hLap',G.type==='stage'?Math.round(clamp(G.s/L,0,1)*100)+'% of stage':G.type==='quali'?'Qualifying lap':'Lap '+clamp(Math.floor(G.s/L)+1,1,E.laps)+' of '+E.laps);set('hTime',rc?fmt(G.end||G.t).slice(0,-1):G.ghost&&G.gd!=null?(G.gd>G.s?'Behind ':'Ahead ')+(Math.abs(G.gd-G.s)|0)+' m':'Target '+fmt(G.type==='stage'?G.best:G.par*(G.type==='quali'?1:E.laps*1.05)).slice(0,-1))}
 $('bars').classList.contains('hide')||($('fuelB').style.width=G.fuel*100+'%',$('tyreB').style.width=(1-G.wear)*100+'%');set('chip',G.drs?'DRS open':G.tow?'Slipstream':'');$('chip').classList.toggle('hide',!(G.drs||G.tow));
 mm.clearRect(0,0,200,200);mm.drawImage(mb,0,0);const d=(s,c,r,b)=>{const p=mf(G.T.P[idx(G.T,s)]);mm.beginPath();mm.arc(p[0],p[1],r,0,7);mm.fillStyle=c;mm.fill();mm.lineWidth=b;mm.strokeStyle='#10141e';mm.stroke()};
 if(G.type!=='rush')G.cars.forEach(c=>c.out||d(c.s,c.c,7,2));if(G.ghost&&G.gd!=null)d(G.gd,'#bfe8ff',7,2);if(G.type==='rush')d(G.cp,'#2f8dff',8,2);d(G.s,'#ffd23e',11,4)}

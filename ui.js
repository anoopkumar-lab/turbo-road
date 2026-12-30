/* Menus, career screens, input and the main loop. */
const cap=s=>s[0].toUpperCase()+s.slice(1),num=n=>Math.round(n).toLocaleString('en');
const MODE={
 formula:{n:'Formula racing',d:'Ten real circuits, tyres, DRS and ERS',cls:()=>'formula',tr:t=>t.g==='gp',ty:[['gp','Race'],['weekend','Qualify + race'],['trial','Time trial']],laps:[1,2,3,5],n0:9,info:{gp:'Nine rivals. DRS opens on straights when you are close behind another car, and braking charges ERS.',weekend:'One flying lap sets your place on the grid, then the race.',trial:'Alone against your own ghost.'}},
 rally:{n:'Rally and endurance',d:'Snow, mud, sand and gravel in one drive',cls:()=>'rally',tr:t=>t.g==='rally',ty:[['stage','Rally stage'],['endure','Endurance'],['race','Head to head']],laps:[2,3,5],n0:7,info:{stage:'You against the clock and seven drivers\' times. Your co-driver calls the corners: 1 is a hairpin, 6 is nearly flat.',endure:'Day turns to night. Fuel and tyres run down, so stop in the yellow bay after the start line.',race:'One lap, all cars on the road together.'}},
 track:{n:'Track racing',d:'Stock car ovals and street circuits',cls:t=>t.g==='oval'?'stock':'gt',tr:t=>t.g==='oval'||t.g==='road',ty:[['race','Race'],['elim','Knockout'],['drift','Drift'],['rush','Traffic'],['trial','Time trial']],laps:[2,3,5,10],n0:7,info:{race:'Pack racing. Sit behind another car for a slipstream that fills your nitro.',elim:'Every few seconds the last car is out.',drift:'Sixty seconds. Slide for as many as you can.',rush:'Weave through traffic and reach each checkpoint in time.',trial:'Alone against your own ghost.'}}};
const P=Object.assign({mode:'track',formula:{t:'monza',ty:'gp',laps:2,car:'arrow'},rally:{t:'summit',ty:'stage',laps:2,car:'scout'},track:{t:'bay',ty:'race',laps:2,car:{gt:'comet',stock:'thunder88'}},diff:0,wx:'random',tyre:'medium',col:0},store.get('prefs5',{}));
if(!MODE[P.mode])P.mode='track';for(const m in MODE)if(!TR[P[m].t]||!MODE[m].tr(TR[P[m].t]))P[m].t=TRACKS.find(MODE[m].tr).id;
const savP=()=>store.set('prefs5',P);
let run='home',view='home',tab='events',shop='pip',ctx=null,cur=null,pend=null;
const S0=()=>P[P.mode],clsNow=()=>MODE[P.mode].cls(TR[S0().t]);
const carId=()=>{const s=S0(),c=clsNow();let id=typeof s.car==='string'?s.car:s.car[c];if(!CAR[id]||CAR[id].cls!==c)id=CARS.find(x=>x.cls===c).id;return id};
const setCar=id=>{const s=S0();if(typeof s.car==='string')s.car=id;else s.car[clsNow()]=id};
const best=()=>store.get('best5',{}),bk=(ty,t,d)=>[ty,t,['trial','rush','drift'].includes(ty)?'':d].join('-');
const cover={};function thumb(T){if(cover[T.id])return cover[T.id];const c=document.createElement('canvas');c.width=200;c.height=124;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,124);g.addColorStop(0,T.card);g.addColorStop(1,hx(C3(T.card).multiplyScalar(.45)));x.fillStyle=g;x.fillRect(0,0,200,124);outline(x,T,200,124,18,'rgba(0,0,0,.35)',11);const f=outline(x,T,200,124,18,'#fff',4.5),p=f(T.P[0]);x.fillStyle='#ffd23e';x.beginPath();x.arc(p[0],p[1],6,0,7);x.fill();return cover[T.id]=c.toDataURL('image/webp',.8)}
const seg=(a,L,v)=>`<div class="seg">${L.map(([k,n])=>`<button data-a="${a}" data-v="${k}" class="${String(k)===String(v)?'on':''}" aria-pressed="${String(k)===String(v)}">${n}</button>`).join('')}</div>`;
const bars=(c,b)=>`<div class="st">${[['Speed',c.top,55,95],['Pick-up',c.acc,10,22],['Grip',c.lat,25,48]].map(([n,v,a,z])=>`<div>${n}<i><b style="width:${clamp((v-a)/(z-a)*100,6,100)}%"></b></i></div>`).join('')}</div>`;
const swatch=v=>`<div id="cols">${PAINT.map((c,i)=>`<button data-a="col" data-v="${i}" class="${i===v?'on':''}" aria-label="Paint ${i+1}"><i style="background:${c}"></i></button>`).join('')}</div>`;
const carRow=(c,x='')=>`<div class="car"><button class="ar" data-a="car" data-v="-1" aria-label="Previous car">‹</button><div class="cn"><h2>${c.n}</h2><small>${CLS[c.cls]}${x}</small></div>${bars(c)}<button class="ar" data-a="car" data-v="1" aria-label="Next car">›</button></div>`;
const wallet=()=>{const l=lvlOf(ME.xp),a=lvlXp(l),b=lvlXp(l+1);return`<div class="wal"><div><b>Level ${l}</b> ${titleOf(l)}<i><b style="width:${(ME.xp-a)/(b-a)*100}%"></b></i></div><div class="cr r">${num(ME.cr)}<small> credits</small></div></div>`};

const VIEW={
 home(){const d=daily(),nx=nextEvent();return wallet()+`<button class="big" data-a="go" data-v="career"><h2>Career</h2><span>${nx?`Next: ${nx.e[0]}, ${CHAPTERS[nx.c].n}`:'Every event won. Seasons and trophies await.'}</span></button>
  <div class="trio">${Object.entries(MODE).map(([k,m])=>`<button data-a="mode" data-v="${k}"><img alt="" src="${thumb(TR[P[k].t])}"><b>${m.n}</b><small>${m.d}</small></button>`).join('')}</div>
  <button class="row" data-a="daily"><span><b>Today's challenge</b><small>${d.T.n}, ${TYPE[d.type].toLowerCase()}, ${WEATHER[d.wx].n.toLowerCase()}</small></span><em>${ME.day===d.key?'Done':'+'+num(d.pay)}</em></button>`},
 setup(){const m=MODE[P.mode],s=S0(),T=TR[s.t],c=CAR[carId()],b=best()[bk(s.ty,s.t,P.diff)],tr=TRACKS.filter(m.tr),lapsOn=['gp','weekend','trial','endure'].includes(s.ty)||(s.ty==='race'&&P.mode==='track');
  return`<div class="hd"><button class="ar" data-a="go" data-v="home" aria-label="Back">‹</button><h2>${m.n}</h2></div>${carRow(c)}${swatch(P.col)}${seg('type',m.ty.filter(([k])=>T.g!=='oval'||k!=='drift'),s.ty)}
  <div class="scr" id="scr">${tr.map(t=>`<button data-a="track" data-v="${t.id}" class="${t.id===s.t?'on':''}" aria-pressed="${t.id===s.t}"><img alt="" src="${thumb(t)}"><b>${t.n}</b><small>${t.c}</small></button>`).join('')}</div>
  <p class="info">${m.info[s.ty]} ${b?'<b>Best: '+b+'.</b>':''}</p>
  ${lapsOn?`<p class="sl">Laps</p>${seg('laps',m.laps.map(l=>[l,l]),s.laps)}`:''}
  <p class="sl">Difficulty</p>${seg('diff',[[0,'Easy'],[1,'Normal'],[2,'Hard']],P.diff)}<p class="info">${['Brakes for you. Steer the right way and it helps you round the bend.','You brake. Some steering help.','Little help, no guide line, fast rivals.'][P.diff]}</p>
  <p class="sl">Weather</p><div class="chips">${[['random','Random'],...Object.entries(WEATHER).map(([k,w])=>[k,w.n])].map(([k,n])=>`<button data-a="wx" data-v="${k}" class="${P.wx===k?'on':''}">${n}</button>`).join('')}</div>
  ${P.mode==='formula'?`<p class="sl">Tyres</p>${seg('tyre',Object.entries(TYRE).map(([k,t])=>[k,t.n]),P.tyre)}<p class="info">Soft grips most and wears fastest. Wet tyres are the ones to have in rain.</p>`:''}
  <button class="go" data-a="start">Start</button>`},
 career(){const tabs=seg('tab',[['events','Events'],['garage','Garage'],['seasons','Seasons'],['trophies','Trophies']],tab);return`<div class="hd"><button class="ar" data-a="go" data-v="home" aria-label="Back">‹</button><h2>Career</h2><span class="stt">★ ${stars()}</span></div>${wallet()}${tabs}`+TAB[tab]()}};
const TAB={
 events(){return CHAPTERS.map((c,i)=>{const op=stars()>=c.need;return`<section class="${op?'':'lock'}"><h3>${c.n}</h3><p class="info">${op?c.intro:`Opens at ★ ${c.need}`}</p>${op?c.ev.map((e,j)=>{const id=i+'-'+j,n=ME.ev[id]||0,boss=j===5,ok=!boss||c.ev.slice(0,5).filter((_,q)=>ME.ev[i+'-'+q]).length>=3;return`<button class="row ${boss?'boss':''}" data-a="ev" data-v="${id}" ${ok?'':'disabled'}><span><b>${e[0]}</b><small>${ok?`${TR[e[2]].n}, ${TYPE[e[1]].toLowerCase()}, ${CLS[e[4]].toLowerCase()}`:'Finish 3 events to face '+c.boss[0]}</small></span><em class="sts">${starRow(n)}</em></button>`}).join(''):''}</section>`}).join('')},
 garage(){const c=CAR[shop],o=ME.cars[shop],t=tuned(c,o?o.up:{});return carRow(t,o?', yours':', '+num(c.price)+' credits')+(o?swatch(o.col)+UPS.map(([k,n,d])=>{const l=o.up[k]||0,cost=upCost(c,l);return`<div class="up"><span><b>${n}</b><small>${d}</small></span><i class="lv">${'<u class="f"></u>'.repeat(l)}${'<u></u>'.repeat(UPMAX-l)}</i>${l<UPMAX?`<button class="sec" data-a="up" data-v="${k}" ${ME.cr<cost?'disabled':''}>${num(cost)}</button>`:'<em>Full</em>'}</div>`}).join(''):`<button class="go" data-a="buy" ${ME.cr<c.price?'disabled':''}>${ME.cr<c.price?'You need '+num(c.price-ME.cr)+' more':'Buy for '+num(c.price)}</button>`)},
 seasons(){return SEASONS.map(s=>{const t=ME.sea[s.id]||{i:0,pts:{}},op=stars()>=s.need,tb=Object.entries(t.pts).sort((a,b)=>b[1]-a[1]).slice(0,5);return`<section class="${op?'':'lock'}"><h3>${s.n}</h3><p class="info">${op?`${s.r.length} rounds. Champion's prize: ${num(s.prize)}.${t.last?' Last time you finished '+t.last+'.':''}`:`Opens at ★ ${s.need}`}</p>${op?(tb.length?`<ol class="tb">${tb.map(([n,p],i)=>`<li class="${n==='You'?'me':''}"><span>${i+1}</span><span>${n}</span><u>${p}</u></li>`).join('')}</ol>`:'')+`<button class="row" data-a="sea" data-v="${s.id}"><span><b>Round ${t.i+1}: ${TR[s.r[t.i]].n}</b><small>${TYPE[s.type]}, points for the first ten</small></span><em>Drive</em></button>`:''}</section>`}).join('')},
 trophies(){const c=ME.con;return`<section><h3>Sponsor contract</h3>${c?`<div class="row"><span><b>${c[0]}</b><small>${c[3]}</small></span><em>${num(Math.min(c[2],c[5]||0))} / ${c[2]}</em></div>`:'<p class="info">Pick one. It counts in every mode.</p>'+offers().map((o,i)=>`<button class="row" data-a="con" data-v="${i}"><span><b>${o[0]}</b><small>${o[3]}</small></span><em>+${num(o[4])}</em></button>`).join('')}</section><section><h3>Trophies, ${Object.keys(ME.ach).length} of ${ACH.length}</h3><div class="ach">${ACH.map(([id,n,d])=>`<div class="${ME.ach[id]?'got':''}"><b>${n}</b><small>${d}</small></div>`).join('')}</div></section>`}};
function nextEvent(){for(let c=0;c<CHAPTERS.length;c++)if(stars()>=CHAPTERS[c].need)for(let j=0;j<6;j++)if(!ME.ev[c+'-'+j])return{c,j,e:CHAPTERS[c].ev[j]};return null}

const show=(...a)=>['home','hud','pauseS','endS','load','setS','evS'].forEach(i=>$(i).classList.toggle('hide',!a.includes(i)));
function render(keep){const p=$('panel'),y=p.scrollTop,sx=$('scr')&&$('scr').scrollLeft;p.innerHTML='<div class="kerb"></div>'+VIEW[view]();p.scrollTop=keep?y:0;const sc=$('scr');if(sc){if(keep&&sx!=null)sc.scrollLeft=sx;else{const o=sc.querySelector('.on');if(o)sc.scrollLeft=o.offsetLeft-sc.offsetLeft-60}}}
/* building a new track takes a moment, so show a message first */
function load(id,f){if(wT===TR[id])return f();$('loadT').textContent='Loading '+TR[id].n;$('load').classList.remove('hide');setTimeout(()=>{f();$('load').classList.add('hide')},40)}
function showroom(){const T=view==='setup'?TR[S0().t]:wT||TR[S0().t],gar=view!=='setup',id=gar?(view==='career'&&tab==='garage'?shop:ME.car):carId(),o=ME.cars[id];load(T.id,()=>newGame({type:'race',demo:1,track:T.id,laps:1,car:CAR[id],col:gar?(o?o.col:0):P.col,cls:CAR[id].cls,n:0,diff:1,wx:view==='setup'&&P.wx!=='random'?P.wx:'clear',time:T.time||'sunset'}))}
function goto(v){run='home';view=v;show('home');render();showroom()}
function begin(E,c){Snd.init();if(tilting())screen.orientation&&0;ctx=c||null;cur=E;load(E.track,()=>{run='race';key.l=key.r=key.b=0;newGame(E);hudStart();show('hud');hud();warm=0})}
const again=()=>begin({...cur,grid:cur.type==='gp'?cur.grid:undefined},ctx);
function quick(){const m=MODE[P.mode],s=S0(),T=TR[s.t],ty=s.ty,c=CAR[carId()],ov=T.g==='oval',E={type:ty==='weekend'?'quali':ty,track:s.t,car:c,col:P.col,cls:c.cls,diff:P.diff,wx:P.wx==='random'?rollWeather(T):P.wx,time:rollTime(T),tyre:P.tyre,n:P.mode==='formula'?9:ov&&ty==='race'?13:7,laps:ty==='stage'?1:ty==='race'&&P.mode==='rally'?1:ty==='drift'?60:s.laps*(ov&&ty==='race'?2:1)};if(ty==='endure')E.time='day';if(P.mode==='formula')E.p=c.top/REF.formula[0];pend=ty==='weekend'?{...E,type:'gp'}:null;if(pend)E.laps=1;begin(E)}
function careerCar(cls){const id=ME.cars[ME.car]&&CAR[ME.car].cls===cls?ME.car:bestCar(cls);return id?{car:tuned(CAR[id],ME.cars[id].up),col:ME.cars[id].col}:{car:CAR[loaner[cls]],col:4,loan:1}}
function evOpen(id){const[c,j]=id.split('-').map(Number),C=CHAPTERS[c],e=C.ev[j],T=TR[e[2]],boss=j===5?C.boss:null,k=careerCar(e[4]);
 const got=starsOf(id);
 $('evB').innerHTML=`<h2>${e[0]}</h2><p>${boss?`<b>${boss[0]}:</b> “${boss[1]}”`:`${T.n}, ${T.c}.`}</p><ul class="facts"><li>${TYPE[e[1]]}${e[3]&&!['drift','stage'].includes(e[1])?', '+e[3]+(e[3]>1?' laps':' lap'):''}</li><li>${WEATHER[e[9]].n}, ${e[10]}</li><li>${k.car.n}${k.loan?' (team car on loan)':''}</li></ul><ol class="goals"><li>${star(got[0])} ${boss?'Beat '+boss[0]:{trial:'Get close to the target time',rush:'Score 3,000',drift:`Drift ${Math.round(e[3]*.15)} s in total`}[e[1]]||'Finish in the top three'}</li><li>${star(got[1])} ${boss?'and take the car':{trial:'Beat the target time',rush:'Score 5,000',drift:`Drift ${Math.round(e[3]*.27)} s in total`}[e[1]]||'Win'}</li><li>${star(got[2])} ${GOAL[e[7][0]](e[7][1])}</li></ol>${seg('diff',[[0,'Easy'],[1,'Normal'],[2,'Hard']],P.diff)}<button class="go" id="evGo">Drive for ${num(e[8])}</button><div class="two"><button class="sec" id="evX">Back</button></div>`;
 $('evGo').onclick=()=>begin({type:e[1],track:e[2],laps:e[3]||1,cls:e[4],p:e[5],n:e[6],goal:e[7],wx:e[9],time:TR[e[2]].time||e[10],diff:P.diff,tyre:WEATHER[e[9]].wet>.8?'wet':'medium',...k,names:boss?[DRIVERS.find(d=>d[0]===boss[0])]:undefined,bk:boss?CAR[boss[2]].k:0},{ev:e,id,boss});$('evX').onclick=()=>show('home');show('home','evS')}

const ACT={
 go:v=>goto(v),mode:v=>{P.mode=v;savP();goto('setup')},tab:v=>{tab=v;render();showroom()},
 type:v=>{S0().ty=v;savP();render(1)},track:v=>{const c=clsNow();S0().t=v;if(clsNow()!==c&&S0().ty==='drift'&&TR[v].g==='oval')S0().ty='race';savP();render(1);showroom()},laps:v=>{S0().laps=+v;savP();render(1)},
 diff:v=>{P.diff=+v;savP();document.querySelectorAll('[data-a=diff]').forEach(b=>b.classList.toggle('on',+b.dataset.v===P.diff));if(view==='setup')render(1)},wx:v=>{P.wx=v;savP();render(1);showroom()},tyre:v=>{P.tyre=v;savP();render(1)},
 car:v=>{if(view==='career'){const i=CARS.findIndex(c=>c.id===shop);shop=CARS[(i+ +v+CARS.length)%CARS.length].id;if(ME.cars[shop]){ME.car=shop;saveMe()}}else{const L=CARS.filter(c=>c.cls===clsNow()),i=L.findIndex(c=>c.id===carId());setCar(L[(i+ +v+L.length)%L.length].id);savP()}render(1);showroom()},
 col:v=>{if(view==='career'){ME.cars[shop].col=+v;saveMe()}else{P.col=+v;savP()}render(1);showroom()},
 up:k=>{const o=ME.cars[shop],l=o.up[k]||0,c=upCost(CAR[shop],l);if(ME.cr>=c&&l<UPMAX){ME.cr-=c;o.up[k]=l+1;saveMe();Snd.init();Snd.up(500,700,900);render(1)}},
 buy:()=>{const c=CAR[shop];if(ME.cr>=c.price&&!ME.cars[shop]){ME.cr-=c.price;ME.cars[shop]={up:{},col:0};ME.car=shop;saveMe();Snd.init();Snd.up(400,600,800,1000);render(1);showroom()}},
 con:i=>{ME.con=[...offers()[+i],0];saveMe();render(1)},ev:evOpen,start:quick,
 daily:()=>{const d=daily(),k=careerCar(d.cls);begin({type:d.type,track:d.T.id,laps:d.laps,cls:d.cls,p:d.p,n:d.cls==='formula'?9:7,wx:d.wx,time:d.time,diff:P.diff,tyre:WEATHER[d.wx].wet>.8?'wet':'medium',...k},{daily:d})},
 sea:id=>{const s=SEASONS.find(x=>x.id===id),t=ME.sea[id]=ME.sea[id]||{i:0,pts:{}},T=TR[s.r[t.i]],k=careerCar(s.cls),wx=rollWeather(T);begin({type:s.type,track:T.id,laps:s.laps,cls:s.cls,p:s.p,n:9,wx,time:rollTime(T),diff:P.diff,tyre:WEATHER[wx].wet>.8?'wet':'medium',...k},{season:s})}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)ACT[b.dataset.a](b.dataset.v)});

function results(){const o=outcome();let lines=[],p='';$('big').textContent='';
 if(o.type==='quali'){pend.grid=o.place;p='You start '+ord(o.place)+' on the grid.'}
 else{lines=settle(o,ctx);if(!ctx){const B=best(),k=bk(o.type,o.track,cur.diff),old=B['#'+k],v=o.type==='trial'?o.time:['rush','drift'].includes(o.type)?-Math.max(o.score,0):o.place*1e4+o.time;if(old==null||v<old){B['#'+k]=v;B[k]=o.type==='trial'?fmt(o.time):['rush','drift'].includes(o.type)?num(o.score)+' points':ord(o.place)+' in '+fmt(o.time);store.set('best5',B);if(old!=null)p='New best! '}}
  if(o.type==='trial'){const g=store.get('ghost4-'+o.track,null);if(!g||o.time<g.t){store.set('ghost4-'+o.track,{t:o.time,p:G.rec,k:G.car.k})}}
  p+=`${TR[o.track].n}, ${env.n.toLowerCase()}.${o.best?' Best lap '+fmt(o.best)+'.':''} Top speed ${Math.round(o.top)} km/h.`}
 $('eT').textContent=o.title;$('eP').textContent=p;$('eR').innerHTML=lines.map(([a,b])=>`<li><span>${a}</span><u>${b}</u></li>`).join('');
 $('eL').innerHTML=o.rows.map((r,i)=>`<li class="${r.me?'me':''}"><span>${o.rows.length>4?i+1:''}</span><i style="background:${r.c||'transparent'}"></i><span>${r.n}</span><u>${r.v??fmt(r.t)}</u></li>`).join('');
 const q=o.type==='quali',cr=ctx&&(ctx.ev||ctx.season);$('again').textContent=q?'Go to the grid':cr?'Back to career':'Race again';$('again').onclick=q?()=>{const e=pend;begin(e)}:cr?()=>{tab=ctx.season?'seasons':'events';goto('career')}:again;$('alt').textContent=cr&&!ctx.season?'Try again':'Menu';$('alt').onclick=cr&&!ctx.season?again:()=>goto(ctx?'home':'setup');$('alt').classList.toggle('hide',!!(ctx&&ctx.season));show('endS')}

/* ---------- pause, settings, picture quality ---------- */
function pause(){if(run!=='race'||G.shown)return;run='pause';Snd.engine(0,false);Snd.rain(0);show('hud','pauseS');$('resume').focus({preventScroll:true})}
function resume(){Snd.init();run='race';key.l=key.r=key.b=0;show('hud');Snd.rain(env.rain*.12)}
let setBack='home';const openSet=b=>{setBack=b;paintSet();show(b==='home'?'home':'hud','setS')};
$('gear').onclick=()=>openSet('home');$('gear2').onclick=()=>openSet('pause');$('setX').onclick=()=>setBack==='home'?show('home'):show('hud','pauseS');
$('resume').onclick=resume;$('restart').onclick=again;$('pause').onclick=pause;$('quit').onclick=()=>goto(ctx?(ctx.daily?'home':'career'):'setup');
function paintMute(){const p='<path d="M4 9v6h4l6 5V4L8 9z" fill="currentColor"/>';$('mute1').innerHTML='<svg viewBox="0 0 24 24">'+p+(Snd.on?'<path d="M17 8q3 4 0 8M19.5 5.500q5 6.500 0 13" fill="none" stroke="currentColor" stroke-width="2"/>':'<path d="m17 9 6 6m0-6-6 6" stroke="currentColor" stroke-width="2.5"/>')+'</svg>';$('mute2').textContent=Snd.on?'Sound off':'Sound on'}
$('mute1').onclick=$('mute2').onclick=()=>Snd.toggle();
$('camB').onclick=()=>{CAMV=(CAMV+1)%3;store.set('cam',CAMV);note(['Chase view','Close view','Bonnet view'][CAMV])};
if(document.documentElement.requestFullscreen&&document.fullscreenEnabled)$('full').classList.remove('hide');
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else{await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape')}}catch(e){}};
/* quality levels, best first: [pixel ratio, HDR picture, smoothing samples, shadows] */
const LV=[[1.75,1,4,1],[1.4,1,2,1],[1.2,1,0,1],[1.1,1,0,0],[1.1,0,0,0],[.85,0,0,0],[.65,0,0,0]];
let W=1,H=1,Q=0,last=0,acc=0,slow=.016,warm=0;
const homeOffset=()=>W>H?[clamp(200/(cv.clientWidth||1),0,.3),0]:[0,.24];
function size(){const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight,l=LV[Q],s=Math.min(devicePixelRatio||1,l[0]);W=Math.max(1,w);H=Math.max(1,h);R.setPixelRatio(s);R.setSize(W,H,false);W=Math.round(W*s);H=Math.round(H*s);Post.on=Post.ok&&l[1];sun.castShadow=!!l[3];if(Post.on)Post.size(W,H,l[2])}
function gfxSet(){Q=OPT.gfx==='high'?0:OPT.gfx==='low'?5:clamp(store.get('q5',1)|0,0,6);size();if(world)world.traverse(o=>{if(o.material)o.material.needsUpdate=true})}
const draw=()=>Post.draw(G.pp);
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.1,(now-last)/1000||0);last=now;if(!G||run==='pause'||!$('load').classList.contains('hide'))return;
 if(run==='race'&&G.cd<=0&&OPT.gfx==='auto'){warm+=dt;if(warm>1.2){slow=slow*.97+dt*.03;if(slow>.0255&&Q<6){Q++;slow=.018;warm=0;size();store.set('q5',Q)}}}
 tick(dt);draw()}
function tick(dt){acc+=dt;while(acc>=1/60){acc-=1/60;step(1/60)}place(dt);const go=run==='race'&&!G.shown;if(go)hud(dt);
 Snd.engine(G.cd>0?.12+.1*Math.sin(performance.now()/160):G.v/G.car.top,go,Math.abs(G.x)>G.T.half+1||(go&&!!SURF[G.T.surf[idx(G.T,G.s)]].dust),G.nt>0,go&&!!G.dr,{formula:1.7,stock:.78,rally:1.2}[G.E.cls]||1.05)}

/* ---------- controls ---------- */
[['bL','l'],['bR','r'],['bB','b'],['bN','n']].forEach(([id,k])=>{const b=$(id),up=()=>{b.classList.remove('dn');if(k!=='n')key[k]=0};
 b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}b.classList.add('dn');k==='n'?nitro():key[k]=1});['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,up))});
document.addEventListener('contextmenu',e=>e.preventDefault());
const KM={ArrowLeft:'l',a:'l',A:'l',ArrowRight:'r',d:'r',D:'r',ArrowDown:'b',s:'b',S:'b'};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='m'||e.key==='M')return Snd.toggle();
 if(run==='race'){if(KM[e.key]){key[KM[e.key]]=1;e.preventDefault()}else if(!G.shown&&(e.key===' '||e.key==='ArrowUp'||e.key==='Shift')){e.preventDefault();if(!e.repeat)nitro()}else if(e.key==='c'||e.key==='C')$('camB').click();else if(e.key==='p'||e.key==='P'||e.key==='Escape')pause()}
 else if(run==='pause'&&(e.key==='p'||e.key==='P'||e.key==='Escape'))resume()});
addEventListener('keyup',e=>{if(KM[e.key])key[KM[e.key]]=0});addEventListener('blur',()=>{key.l=key.r=key.b=0});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();if(Snd.ac)Snd.ac.suspend()}else if(Snd.ac)Snd.ac.resume()});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();$('loadT').textContent='The 3D view stopped. Reload the page to carry on.';show('load')});
Post.init();gfxSet();const ro=new ResizeObserver(()=>{size();if(G){camera(0);draw()}});ro.observe(cv);
paintMute();
/* wait briefly for the lettering, which is also painted on signs */
Promise.race([document.fonts?document.fonts.load('40px "Racing Sans One"'):0,new Promise(r=>setTimeout(r,1500))]).catch(()=>{}).then(()=>{goto('home');requestAnimationFrame(frame)});

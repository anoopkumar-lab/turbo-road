/* Tracks: shapes, surfaces and the maths that turns road coordinates into world positions. */
const $=id=>document.getElementById(id), clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem('turbo-'+k));return v??d}catch(e){return d}},set(k,v){try{localStorage.setItem('turbo-'+k,JSON.stringify(v))}catch(e){}}};
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
function rng(s){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const V3=(x,y,z)=>new THREE.Vector3(x,y,z), C3=c=>new THREE.Color(c);

/* grip, top speed and dust for each kind of ground */
const SURF={tarmac:{mu:1,top:1},gravel:{mu:.76,top:.92,dust:'#a08a6c',n:'Gravel'},mud:{mu:.66,top:.85,dust:'#5d4630',n:'Mud'},sand:{mu:.7,top:.85,dust:'#d9b577',n:'Sand'},snow:{mu:.6,top:.92,dust:'#eef4f8',n:'Snow'}};

/* closed loops that never cross: a wobbling ring, seen from its centre */
function ring(seed,rx,rz,wob,n){const r=rng(seed),p=[];for(let i=0;i<n;i++){const a=-i/n*2*Math.PI+Math.PI/2,k=1+(i<2||i>n-3?0:(r()-.5)*2*wob)+.1*Math.sin(a*3+seed);p.push([Math.cos(a)*rx*k,0,Math.sin(a)*rz*k])}return p}
function hills(seed,amp){const r=rng(seed),A=[1,2,3,5,8].map((f,i)=>[f,amp*[.5,.3,.2,.12,.07][i],r()*6.283]),h=t=>A.reduce((s,[f,a,p])=>s+a*Math.sin(t*6.283*f+p),0),h0=h(0);return t=>(h(t)-h0)*smooth(0,.04,Math.min(t,1-t))}
function oval(st,R,bow){const p=[],n=14;for(let i=0;i<=8;i++){const t=i/8;p.push([-st/2+st*t,0,bow*Math.sin(t*Math.PI)])}for(let i=1;i<n;i++){const a=Math.PI/2-i/n*Math.PI;p.push([st/2+Math.cos(a)*R,0,-R+Math.sin(a)*R])}for(let i=0;i<=8;i++)p.push([st/2-st*i/8,0,-2*R]);for(let i=1;i<n;i++){const a=-Math.PI/2-i/n*Math.PI;p.push([-st/2+Math.cos(a)*R,0,-R+Math.sin(a)*R])}
 return[...p.slice(4),...p.slice(0,4)]}

/* group: road (the first four), gp (real circuits), oval, rally */
const TRACKS=[
 {id:'bay',g:'road',n:'Palm Bay',c:'Coast circuit',th:'bay',card:'#1c8fb4',p:[[0,0,0],[150,0,0],[300,1,0],[400,2,20],[440,5,90],[400,9,160],[310,12,170],[250,13,220],[280,11,300],[240,8,370],[140,6,380],[80,8,320],[90,12,230],[30,15,180],[-60,13,210],[-110,9,310],[-210,6,330],[-270,4,250],[-250,3,130],[-190,1,30],[-100,0,0]]},
 {id:'canyon',g:'road',n:'Red Canyon',c:'Desert circuit',th:'canyon',card:'#c4562f',p:[[0,0,0],[130,2,0],[270,8,-10],[380,14,-70],[500,17,-60],[540,14,50],[470,8,130],[350,6,120],[260,11,170],[280,18,270],[380,24,330],[370,27,430],[260,24,460],[150,17,410],[120,12,300],[60,14,210],[-50,20,200],[-130,22,270],[-240,16,250],[-270,8,130],[-200,3,30],[-100,0,0]]},
 {id:'alp',g:'road',n:'Alpine Pass',c:'Mountain circuit',th:'alp',card:'#4f86b8',p:[[0,0,0],[140,1,0],[260,5,20],[330,11,90],[290,17,160],[190,22,150],[120,27,190],[150,33,260],[260,37,260],[350,39,300],[350,37,390],[250,33,420],[130,29,390],[30,26,420],[-70,23,380],[-60,20,290],[10,17,220],[-20,13,130],[-120,11,120],[-190,13,180],[-280,9,150],[-290,4,50],[-200,1,0],[-100,0,0]]},
 {id:'city',g:'road',n:'Night City',c:'Street circuit',th:'city',time:'night',card:'#4a3b86',p:[[0,0,0],[120,0,0],[250,0,0],[330,0,10],[345,1,80],[345,4,180],[330,5,250],[250,4,262],[170,2,262],[140,1,200],[130,0,130],[70,0,110],[10,0,130],[0,1,210],[0,3,300],[-20,4,370],[-100,4,380],[-190,3,375],[-215,1,300],[-210,0,200],[-215,0,90],[-200,0,10],[-110,0,0]]},
 {id:'monza',g:'gp',n:'Monza',c:'Italy',th:'park',card:'#2f7d3f',el:[0,0,.12,2,.3,6,.45,9,.55,3,.7,-3,.9,0]},
 {id:'spa',g:'gp',n:'Spa-Francorchamps',c:'Belgium',th:'forest',card:'#1f5c45',el:[0,0,.04,1,.13,-26,.15,-27,.19,8,.24,30,.33,56,.4,40,.46,18,.53,0,.6,-22,.67,-44,.76,-40,.84,-26,.93,-6]},
 {id:'monaco',g:'gp',n:'Monaco',c:'Monaco',th:'riviera',card:'#c98a4b',half:5.6,wall:7.6,scale:1.12,tunnel:[.475,.555],el:[0,0,.05,2,.12,20,.2,40,.24,41,.3,30,.35,20,.42,5,.5,4,.62,1,.8,0]},
 {id:'silverstone',g:'gp',n:'Silverstone',c:'Great Britain',th:'park',card:'#4c8a3a',el:[0,0,.2,-3,.45,4,.6,7,.8,3]},
 {id:'interlagos',g:'gp',n:'Interlagos',c:'Brazil',th:'jungle',card:'#1d7a55',wall:9.6,el:[0,0,.05,-4,.1,-14,.3,-28,.42,-16,.5,-8,.58,-20,.68,-30,.77,-34,.88,-16]},
 {id:'bahrain',g:'gp',n:'Bahrain',c:'Bahrain',th:'desert',time:'night',card:'#a37a45',el:[0,0,.15,4,.25,9,.4,2,.6,-3,.8,-1]},
 {id:'austin',g:'gp',n:'Austin',c:'United States',th:'park',card:'#8a6a2f',el:[0,0,.045,20,.065,27,.11,10,.25,4,.42,-6,.6,-12,.8,-5]},
 {id:'singapore',g:'gp',n:'Marina Bay',c:'Singapore',th:'city',time:'night',card:'#37306e',half:6.2,wall:8.6},
 {id:'zandvoort',g:'gp',n:'Zandvoort',c:'Netherlands',th:'dunes',card:'#c7a55a',wall:9.4,el:[0,0,.08,3,.18,7,.3,2,.45,8,.6,3,.8,1]},
 {id:'spielberg',g:'gp',n:'Spielberg',c:'Austria',th:'meadow',card:'#5a8f3c',el:[0,0,.1,12,.27,54,.42,40,.55,20,.7,22,.88,3]},
 {id:'thunder',g:'oval',n:'Thunder Speedway',c:'Superspeedway, steep banking',th:'park',card:'#3f6f3a',p:oval(560,190,46),scale:1.2,half:9,wall:10.4,oval:.36},
 {id:'copper',g:'oval',n:'Copper Mile',c:'Desert oval',th:'canyon',card:'#b0522d',p:oval(330,125,0),scale:1.3,half:8.4,wall:9.8,oval:.3},
 {id:'lights',g:'oval',n:'Harbour Half-Mile',c:'Short track',th:'city',time:'night',card:'#53408f',p:oval(180,76,0),scale:1.45,half:8,wall:9.4,oval:.4},
 {id:'summit',g:'rally',n:'Coast to Summit',c:'Tarmac, mud, gravel, snow',card:'#2c8a7d',p:ring(11,860,640,.13,34),hill:[4,46],bump:1,zones:[[0,'bay','tarmac'],[.13,'jungle','mud'],[.33,'forest','gravel'],[.52,'alp','snow'],[.74,'canyon','gravel'],[.92,'bay','tarmac']]},
 {id:'winter',g:'rally',n:'Winter Rally',c:'Snow, ice-cold tarmac, forest',card:'#5b93bd',p:ring(23,780,700,.14,34),hill:[9,38],bump:1,zones:[[0,'alp','tarmac'],[.1,'alp','snow'],[.38,'forest','gravel'],[.55,'alp','snow'],[.8,'alp','tarmac']]},
 {id:'raid',g:'rally',n:'Desert Raid',c:'Sand, gravel, canyon road',card:'#c98b3e',p:ring(37,980,620,.12,34),hill:[14,30],bump:1.3,zones:[[0,'desert','tarmac'],[.1,'desert','sand'],[.4,'canyon','gravel'],[.66,'canyon','tarmac'],[.8,'desert','sand'],[.95,'desert','tarmac']]},
 {id:'highland',g:'rally',n:'Highland Trail',c:'Farm lanes, forest, moorland mud',card:'#4b7f4a',p:ring(52,820,680,.14,36),hill:[21,52],bump:1,zones:[[0,'meadow','tarmac'],[.18,'meadow','gravel'],[.36,'forest','gravel'],[.6,'park','mud'],[.76,'meadow','tarmac']]}];
const TR=Object.fromEntries(TRACKS.map(t=>[t.id,t]));

function measure(T){if(T.N)return T;
 const rally=T.g==='rally';T.half=T.half||(rally?4.8:7);T.wall=T.wall||(rally?13.5:11.6);T.zones=T.zones||[[0,T.th,'tarmac']];T.th=T.th||T.zones[0][1];
 let p=T.p;const sc=T.scale||(T.g==='gp'||rally?1:1.25);if(!p){const c=CIRCUITS[T.id];p=[];for(let i=0;i<c.length;i+=2)p.push([c[i],0,c[i+1]])}
 const c=new THREE.CatmullRomCurve3(p.map(q=>V3(q[0]*sc,q[1],q[2]*sc)),true,'centripetal');c.arcLengthDivisions=Math.max(3000,p.length*30);
 const N=T.N=Math.round(c.getLength()/4);let P=T.P=c.getSpacedPoints(N).slice(0,N);const m=i=>(i%N+N)%N;
 // open out corners too tight for the road width
 const Rm=T.half+9;for(let it=0;it<60;it++){let any=0;const Q=P.map((b,i)=>{const a=P[m(i-2)],d=P[m(i+2)],w=Math.hypot(a.x+d.x-2*b.x,a.z+d.z-2*b.z)/64;if(w<1/Rm)return b;any=1;return V3((P[m(i-1)].x+P[m(i+1)].x+b.x)/3,b.y,(P[m(i-1)].z+P[m(i+1)].z+b.z)/3)});P=Q;if(!any)break}
 T.P=P;let L=0;T.S=P.map((b,i)=>{const a=L;L+=Math.hypot(P[m(i+1)].x-b.x,P[m(i+1)].z-b.z);return a});T.L=L;T.ds=L/N;
 if(T.el){const e=[...T.el,1,T.el[1]];for(let i=0;i<N;i++){const t=i/N;let j=0;while(j<e.length-4&&t>e[j+2])j+=2;const u=(t-e[j])/(e[j+2]-e[j]);P[i].y=lerp(e[j+1],e[j+3],u*u*(3-2*u))}}
 if(T.hill){const h=hills(...T.hill);for(let i=0;i<N;i++)P[i].y=h(i/N)+(T.bump?T.bump*1.15*Math.sin(i*T.ds/13)*smooth(.35,.9,Math.sin(i*T.ds/150+T.hill[0]))*smooth(30,120,Math.min(i,N-i)*T.ds):0)}
 const blur=(a,r)=>a.map((_,i)=>{let s=0;for(let j=-r;j<=r;j++)s+=a[m(i+j)];return s/(2*r+1)});
 if(!T.p||T.el){const y=blur(P.map(q=>q.y),6);P.forEach((q,i)=>q.y=y[i])}
 T.th0=P.map((_,i)=>{const a=P[m(i-1)],b=P[m(i+1)];return Math.atan2(b.x-a.x,b.z-a.z)});
 T.k=blur(P.map((_,i)=>{let d=T.th0[m(i+1)]-T.th0[m(i-1)];d=Math.atan2(Math.sin(d),Math.cos(d));return-d/(2*T.ds)}),2);
 const kb=blur(T.k,T.oval?14:5),kx=Math.max(...kb.map(Math.abs));
 T.bank=kb.map(k=>T.oval?Math.sign(k||1)*lerp(.1,T.oval,smooth(0,1,Math.abs(k)/kx)):clamp(k*3.2,-.085,.085));if(T.oval)T.bank=blur(T.bank.map(b=>Math.abs(b)*Math.sign(T.k.reduce((a,b)=>a+b,0))),10);
 const lm=T.half-2.4;T.line=blur(blur(T.k,7).map(k=>clamp(k*(T.oval?150:330),-lm,lm)),5);
 T.slope=P.map((_,i)=>(P[m(i+1)].y-P[m(i-1)].y)/(2*T.ds));
 T.zi=P.map((_,i)=>{let z=0;while(z<T.zones.length-1&&i/N>=T.zones[z+1][0])z++;return z});T.surf=T.zi.map(z=>T.zones[z][2]);
 // corners for pace notes, straights for DRS
 T.corners=[];for(let i=0;i<N;i++)if(Math.abs(T.k[i])>1/140&&(i===0||Math.abs(T.k[i-1])<=1/140)){let j=i,mx=0;const d=Math.sign(T.k[i]);while(j<N&&Math.abs(T.k[j])>1/140&&Math.sign(T.k[j])===d){mx=Math.max(mx,Math.abs(T.k[j]));j++}if(j-i>3){const R=1/mx;T.corners.push({s:i*T.ds,d,n:R<24?1:R<36?2:R<52?3:R<74?4:R<104?5:6,len:(j-i)*T.ds})}i=j}
 T.drs=[];{let a=-1;const f=i=>Math.abs(T.k[m(i)])<1/480;for(let i=0;i<N*1.2;i++){if(f(i)){if(a<0)a=i}else{if(a>=0&&(i-a)*T.ds>380)T.drs.push([a*T.ds+90,i*T.ds-60]);a=-1}}}
 return T}
const at=(T,a,s)=>{const q=((s%T.L)+T.L)%T.L/T.ds,i=Math.floor(q)%T.N;return lerp(a[i],a[(i+1)%T.N],q-Math.floor(q))};
const idx=(T,s)=>Math.floor(((s%T.L)+T.L)%T.L/T.ds)%T.N;
function pose(T,s,lat,o={}){const q=((s%T.L)+T.L)%T.L/T.ds,i=Math.floor(q)%T.N,j=(i+1)%T.N,t=q-Math.floor(q);const a=T.th0[i],b=a+Math.atan2(Math.sin(T.th0[j]-a),Math.cos(T.th0[j]-a)),th=lerp(a,b,t),bk=lerp(T.bank[i],T.bank[j],t),w=T.wall+.4;
 o.th=th;o.bank=bk;o.slope=lerp(T.slope[i],T.slope[j],t);o.x=lerp(T.P[i].x,T.P[j].x,t)-Math.cos(th)*lat;o.z=lerp(T.P[i].z,T.P[j].z,t)+Math.sin(th)*lat;o.y=lerp(T.P[i].y,T.P[j].y,t)-Math.tan(bk)*clamp(lat,-w,w)+(T.oval?Math.tan(Math.abs(bk))*w:0)+.02;return o}
/* fastest safe speed at every point; mu is grip per sample */
function profile(T,top,lat,brk,mu){const v=T.k.map((k,i)=>{const u=mu?mu[i]:1,b=T.bank[i]*Math.sign(k)*30;return Math.min(top*(SURF[T.surf[i]].top),Math.sqrt((lat*u+Math.max(0,b))/Math.max(Math.abs(k),1e-4)))});for(let r=0;r<2;r++)for(let i=T.N-1;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[(i+1)%T.N]**2+2*brk*(mu?mu[i]:1)*T.ds));return v}
/* time to drive the profile, allowing for acceleration */
function lapTime(T,v,acc,top){let t=0,u=v[0];for(let r=0;r<2;r++){if(r)t=0;for(let i=0;i<T.N;i++){u=Math.min(v[i],Math.sqrt(u*u+2*acc*(1-(u/top/1.03)**2)*T.ds));t+=T.ds/Math.max(u,3)}}return t}

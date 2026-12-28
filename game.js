/* Turbo Road: a 3D racing game on three.js. Units are metres and seconds.
   Cars live in road coordinates: s = distance along the road, lat = metres right of centre,
   psi = heading relative to the road. pose() turns that into a place in the world. */
const $=id=>document.getElementById(id), clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem('turbo-'+k));return v??d}catch(e){return d}},set(k,v){try{localStorage.setItem('turbo-'+k,JSON.stringify(v))}catch(e){}}};
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
function rng(s){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const V3=(x,y,z)=>new THREE.Vector3(x,y,z), C3=c=>new THREE.Color(c);

const HALF=7, WALL=11.6, LAPS=2, CARL=4.7, CARW=2.05;

/* ---------- cars ---------- */
const CARS=[
 {n:'Comet',k:'hyper',top:80,acc:15,lat:31,s:[.8,.75,.75]},
 {n:'Arrow',k:'formula',top:84,acc:16.5,lat:37,s:[.95,.9,1]},
 {n:'Bolt',k:'gt',top:77,acc:17,lat:32,s:[.65,.95,.8]},
 {n:'Titan',k:'muscle',top:82,acc:16.5,lat:27.5,s:[.88,.88,.5]}];
const PAINT=['#d3122c','#0f5fd6','#f2b600','#0f8f5a','#e9ebee','#23262e'];
const RIVALS=[['Zara','#f06a14'],['Leo','#6a35c2'],['Mina','#e9ebee'],['Kofi','#0fa39c'],['Ines','#e23a8a'],['Taro','#2a2f3a'],['Ruby','#86b81f']];
const MODES=[['race','Race'],['trial','Time trial'],['rush','Traffic rush']], DIFFS=['Easy','Normal','Hard'];

/* ---------- tracks: [x, height, z] corner points ---------- */
const TRACKS=[
 {n:'Palm Bay',key:'bay',sky:['#1f6fc4','#6fb4e6','#d8eef4'],fog:'#c9e4ee',sun:[-.55,.62,-.45],sunC:'#fff1d6',sunI:3.1,hemi:['#bfe0ff','#8d8a5a',1.05],card:'#1c9fc0',far:620,
  p:[[0,0,0],[150,0,0],[300,1,0],[400,2,20],[440,5,90],[400,9,160],[310,12,170],[250,13,220],[280,11,300],[240,8,370],[140,6,380],[80,8,320],[90,12,230],[30,15,180],[-60,13,210],[-110,9,310],[-210,6,330],[-270,4,250],[-250,3,130],[-190,1,30],[-100,0,0]]},
 {n:'Red Canyon',key:'canyon',sky:['#41407c','#d9786a','#ffc98a'],fog:'#eeb189',sun:[.75,.3,.35],sunC:'#ffc58a',sunI:3.3,hemi:['#ffc9a8','#8a4a34',.95],card:'#c4562f',far:760,
  p:[[0,0,0],[130,2,0],[270,8,-10],[380,14,-70],[500,17,-60],[540,14,50],[470,8,130],[350,6,120],[260,11,170],[280,18,270],[380,24,330],[370,27,430],[260,24,460],[150,17,410],[120,12,300],[60,14,210],[-50,20,200],[-130,22,270],[-240,16,250],[-270,8,130],[-200,3,30],[-100,0,0]]},
 {n:'Alpine Pass',key:'alp',sky:['#2f6fb8','#8fc0e4','#eaf4fa'],fog:'#d3e4ef',sun:[.4,.5,-.6],sunC:'#fff6e6',sunI:3,hemi:['#d6eaff','#9fb0bb',1.1],card:'#4f86b8',far:640,
  p:[[0,0,0],[140,1,0],[260,5,20],[330,11,90],[290,17,160],[190,22,150],[120,27,190],[150,33,260],[260,37,260],[350,39,300],[350,37,390],[250,33,420],[130,29,390],[30,26,420],[-70,23,380],[-60,20,290],[10,17,220],[-20,13,130],[-120,11,120],[-190,13,180],[-280,9,150],[-290,4,50],[-200,1,0],[-100,0,0]]},
 {n:'Night City',key:'city',night:1,sky:['#070b1c','#1c2148','#5a3a68'],fog:'#2b2747',sun:[-.4,.7,.3],sunC:'#9db4ff',sunI:.75,hemi:['#6a74b8','#2a2438',1.15],card:'#3b2f6e',far:560,
  p:[[0,0,0],[120,0,0],[250,0,0],[330,0,10],[345,1,80],[345,4,180],[330,5,250],[250,4,262],[170,2,262],[140,1,200],[130,0,130],[70,0,110],[10,0,130],[0,1,210],[0,3,300],[-20,4,370],[-100,4,380],[-190,3,375],[-215,1,300],[-210,0,200],[-215,0,90],[-200,0,10],[-110,0,0]]}];

/* ---------- renderer ---------- */
const cv=$('cv');let R;
try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'})}catch(e){$('load').textContent='This game needs 3D graphics (WebGL), which this browser has switched off.';throw e}
R.outputColorSpace=THREE.SRGBColorSpace;R.toneMapping=THREE.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,.3,5000);
const hemi=new THREE.HemisphereLight(),sun=new THREE.DirectionalLight();scene.add(hemi,sun,sun.target);
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,near:1,far:260});
const spot=new THREE.SpotLight('#fff3dc',0,95,.5,.6,1.1);scene.add(spot,spot.target);
const pmrem=new THREE.PMREMGenerator(R);

/* ---------- textures drawn in code ---------- */
function tex(w,h,draw,rep,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function grain(x,w,h,n,a,r){for(let i=0;i<n;i++){const v=r()<.5?0:255;x.fillStyle=`rgba(${v},${v},${v},${r()*a})`;const s=1+r()*2;x.fillRect(r()*w,r()*h,s,s)}}
const roadTex=(night)=>tex(512,1024,(x,w,h)=>{const r=rng(3);x.fillStyle=night?'#33343c':'#55575c';x.fillRect(0,0,w,h);grain(x,w,h,26000,.13,r);
 // darker rubbered-in band where cars run
 const g=x.createLinearGradient(0,0,w,0);[[0,0],[.2,.02],[.34,.2],[.5,.1],[.66,.2],[.8,.02],[1,0]].forEach(([a,b])=>g.addColorStop(a,`rgba(8,8,12,${b})`));x.fillStyle=g;x.fillRect(0,0,w,h);
 for(let i=0;i<7;i++){x.strokeStyle='rgba(15,15,20,.35)';x.lineWidth=1.5;x.beginPath();let a=r()*w,b=r()*h;x.moveTo(a,b);for(let j=0;j<6;j++)x.lineTo(a+=(r()-.5)*70,b+=r()*50);x.stroke()}
 x.fillStyle='#f4f4f2';x.fillRect(12,0,11,h);x.fillRect(w-23,0,11,h);
 if(night){x.fillStyle='rgba(244,244,242,.85)';x.fillRect(w/3-4,0,8,h*.42);x.fillRect(w*2/3-4,0,8,h*.42)}},1);
const kerbTex=tex(32,128,(x,w,h)=>{x.fillStyle='#d3122c';x.fillRect(0,0,w,h/2);x.fillStyle='#f4f4f2';x.fillRect(0,h/2,w,h/2)},1);
const noiseTex=tex(256,256,(x,w,h)=>{x.fillStyle='#d8d8d8';x.fillRect(0,0,w,h);const r=rng(8);for(let i=0;i<900;i++){const v=r()<.5?90:255;x.fillStyle=`rgba(${v},${v},${v},.10)`;x.beginPath();x.arc(r()*w,r()*h,3+r()*16,0,7);x.fill()}grain(x,w,h,15000,.22,r)},1);
const F=s=>s+'px "Racing Sans One",Impact,sans-serif';
const wallTex=(night)=>tex(2048,64,(x,w,h)=>{const A=[['TURBO','#d3122c','#fff'],['VOLTA','#0f5fd6','#fff'],['KITE TYRES','#f2b600','#15171c'],['APEX OIL','#ffffff','#15171c'],['NOVA','#15171c','#fff'],['ZEPHYR','#0f8f5a','#fff']];
 A.forEach(([t,b,f],i)=>{const W=w/6;x.fillStyle=b;x.fillRect(i*W,0,W,h);x.fillStyle=f;x.font=F(44);x.textAlign='center';x.fillText(t,i*W+W/2,48);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(i*W,0,3,h)});x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,h-7,w,7)},1);
const softTex=tex(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.4,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)});
const shadTex=tex(64,128,(x)=>{x.filter='blur(7px)';x.fillStyle='#000';x.fillRect(12,14,40,100)});
const crowdTex=tex(256,128,(x,w,h)=>{const r=rng(4);x.fillStyle='#3a3f4a';x.fillRect(0,0,w,h);for(let j=0;j<8;j++)for(let i=0;i<42;i++){if(r()<.12)continue;x.fillStyle=['#d3122c','#0f5fd6','#f2b600','#fff','#e9a27a','#2b2f38','#7ac0ea'][r()*7|0];x.fillRect(i*6+1,j*16+6,5,9);x.fillStyle=['#e8b48c','#a86f4a','#6e452c'][r()*3|0];x.fillRect(i*6+2,j*16+2,3,4)}},1);
const winTex=(i)=>[0,1].map(em=>tex(128,256,(x,w,h)=>{const r=rng(20+i);x.fillStyle=em?'#000':['#4a5068','#5b4d66','#3c5266'][i];x.fillRect(0,0,w,h);for(let b=6;b<h-6;b+=12)for(let a=5;a<w-6;a+=10){const on=r()<.42;const c=['#ffd58a','#ffe9c0','#a8d4ff','#ff9bc4'][r()*r()*4|0];x.fillStyle=em?(on?c:'#05070f'):(on?'#cbb58c':'#222a3a');x.fillRect(a,b,7,7)}}));
const waveTex=tex(256,256,(x,w,h)=>{const d=x.createImageData(w,h),q=Math.PI*2/w,f=(a,b)=>Math.sin((a*3+b*2)*q)+.7*Math.sin((a*-5+b*7)*q+1)+.5*Math.sin((a*11+b*4)*q+2)+.35*Math.sin((a*-9+b*17)*q);for(let b=0;b<h;b++)for(let a=0;a<w;a++){const i=(b*w+a)*4;d.data[i]=128+(f(a-1,b)-f(a+1,b))*110;d.data[i+1]=128+(f(a,b-1)-f(a,b+1))*110;d.data[i+2]=255;d.data[i+3]=255}x.putImageData(d,0,0)},1,false);

/* sky picture, also used for reflections on the cars */
function skyTex(T){const t=tex(1024,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h/2);g.addColorStop(0,T.sky[0]);g.addColorStop(.62,T.sky[1]);g.addColorStop(1,T.sky[2]);x.fillStyle=g;x.fillRect(0,0,w,h/2);
 x.fillStyle=T.fog;x.fillRect(0,h/2-1,w,h/2+1);const lo=x.createLinearGradient(0,h/2,0,h);lo.addColorStop(0,T.fog);lo.addColorStop(.35,T.hemi[1]);x.fillStyle=lo;x.fillRect(0,h/2,w,h/2);
 const S=V3(...T.sun).normalize(),u=(Math.atan2(S.z,S.x)/(2*Math.PI)+.5)*w,v=(.5-Math.asin(S.y)/Math.PI)*h,r=rng(T.n.length*7);
 if(T.night){for(let i=0;i<420;i++){x.fillStyle=`rgba(255,255,255,${.2+r()*.7})`;x.fillRect(r()*w,r()*h*.42,1,1)}x.fillStyle='#eef2ff';x.beginPath();x.arc(u,v,7,0,7);x.fill()}
 else{[-w,0,w].forEach(o=>{const q=x.createRadialGradient(u+o,v,0,u+o,v,150);q.addColorStop(0,'rgba(255,255,240,1)');q.addColorStop(.06,'rgba(255,248,220,.95)');q.addColorStop(.12,'rgba(255,240,200,.4)');q.addColorStop(1,'rgba(255,230,180,0)');x.fillStyle=q;x.fillRect(0,0,w,h/2)});
  for(let i=0;i<26;i++){const cx=r()*w,cy=h*(.2+r()*.24),s=.5+r()*1.1,lit=T.key==='canyon'?'255,205,175':'255,255,255';for(let j=0;j<16;j++){const a=cx+(r()-.5)*110*s,b=cy+(r()-.5)*13*s,e=(9+r()*18)*s;[-w,0,w].forEach(o=>{if(a+o<-40||a+o>w+40)return;const q=x.createRadialGradient(a+o,b,0,a+o,b,e);q.addColorStop(0,`rgba(${lit},.26)`);q.addColorStop(1,`rgba(${lit},0)`);x.fillStyle=q;x.save();x.translate(0,b);x.scale(1,.5);x.translate(0,-b);x.fillRect(a+o-e,b-e,e*2,e*2);x.restore()})}}}
 });t.mapping=THREE.EquirectangularReflectionMapping;return t}

/* ---------- geometry helpers ---------- */
/* join coloured parts into one mesh per material */
class Kit{constructor(){this.g={}}
 add(m,geo,col,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){geo=geo.index?geo.toNonIndexed():geo.clone();geo.applyMatrix4(new THREE.Matrix4().compose(V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V3(sx,sy,sz)));
  const g=this.g[m]=this.g[m]||{p:[],n:[],c:[]},c=C3(col);g.p.push(geo.attributes.position.array);g.n.push(geo.attributes.normal.array);const q=geo.attributes.position.count,a=new Float32Array(q*3);for(let i=0;i<q;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.c.push(a);return this}
 box(m,col,w,h,l,x,y,z,rx,ry,rz){return this.add(m,new THREE.BoxGeometry(w,h,l),col,x,y,z,rx,ry,rz)}
 geo(m){const g=this.g[m],o=new THREE.BufferGeometry();['p','n','c'].forEach((k,i)=>{const n=g[k].reduce((a,b)=>a+b.length,0),f=new Float32Array(n);let q=0;g[k].forEach(a=>{f.set(a,q);q+=a.length});o.setAttribute(['position','normal','color'][i],new THREE.BufferAttribute(f,3))});return o}}
/* smooth skin over cross sections; sec(values) gives half outline from top centre down */
function loft(keys,sec,rows=26,caps=true){
 const z0=keys[0][0],z1=keys[keys.length-1][0],P=[],I=[];let M=0;
 for(let r=0;r<=rows;r++){const z=lerp(z0,z1,r/rows);let i=0;while(i<keys.length-2&&z<keys[i+1][0])i++;const a=keys[i],b=keys[i+1],t=(z-a[0])/(b[0]-a[0]),p=keys[i-1]||a,q=keys[i+2]||b,
   v=a.map((_,j)=>j?.5*(2*a[j]+(b[j]-p[j])*t+(2*p[j]-5*a[j]+4*b[j]-q[j])*t*t+(3*a[j]-p[j]-3*b[j]+q[j])*t*t*t):z),h=sec(v);
  const full=[...h.slice(1).reverse().map(([x,y])=>[-x,y]),...h];M=full.length;full.forEach(([x,y])=>P.push(x,y,z))}
 for(let r=0;r<rows;r++)for(let c=0;c<M-1;c++){const a=r*M+c,b=a+1,d=a+M,e=d+1;I.push(a,b,d,b,e,d)}
 if(caps)[0,rows].forEach(r=>{const o=P.length/3;for(let c=0;c<M;c++)P.push(P[(r*M+c)*3],P[(r*M+c)*3+1],P[(r*M+c)*3+2]);for(let c=1;c<M-1;c++)r?I.push(o,o+c,o+c+1):I.push(o,o+c+1,o+c)});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
const bodySec=([z,w,yb,hf,hc])=>[[0,hc],[w*.36,hc+(hf-hc)*.25],[w*.68,hf-.01],[w*.86,hf],[w*.96,hf-.07],[w,hf*.6+yb*.4],[w*.985,yb+.08],[w*.9,yb]];
const cabSec=([z,wb,wt,yb,yt])=>[[0,yt],[wt*.6,yt-.015],[wt*.9,yt-.05],[wt,yt-.1],[wb,yb]];

/* ---------- car models ---------- */
const mats={dark:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.2}),glass:new THREE.MeshStandardMaterial({color:'#0b1016',roughness:.04,metalness:.65,envMapIntensity:1.5}),light:new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
 shad:new THREE.MeshBasicMaterial({map:shadTex,transparent:true,opacity:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4})};
const paints={};
const paint3=c=>paints[c]=paints[c]||new THREE.MeshPhysicalMaterial({vertexColors:true,color:c,metalness:.45,roughness:.36,clearcoat:.8,clearcoatRoughness:.05,envMapIntensity:.8});
const SHAPES={
 hyper:{L:[[2.32,.72,.2,.4,.38],[2.05,.92,.15,.55,.45],[1.75,1,.15,.79,.52],[1.42,1.02,.15,.85,.6],[1.05,1,.15,.82,.66],[.6,.95,.15,.75,.71],[0,.92,.15,.74,.74],[-.7,.98,.15,.86,.8],[-1.4,1.03,.17,.93,.87],[-2,.99,.24,.9,.85],[-2.32,.9,.36,.8,.8]],
  C:[[1.15,.66,.5,.66,.68],[.5,.76,.55,.7,1.02],[-.15,.78,.54,.74,1.13],[-.8,.72,.48,.78,1.07],[-1.75,.56,.36,.84,.88]],roof:[.18,-1.05],w:.35,fz:1.42,rz:-1.4,wing:.98},
 gt:{L:[[2.22,.76,.22,.52,.52],[2,.93,.16,.66,.62],[1.72,.98,.16,.82,.67],[1.4,1.01,.16,.87,.72],[1.02,.98,.16,.84,.76],[.6,.93,.16,.79,.78],[0,.92,.16,.8,.8],[-.7,.96,.16,.86,.84],[-1.4,1,.18,.92,.88],[-2,.95,.26,.9,.86],[-2.24,.88,.36,.82,.82]],
  C:[[.95,.72,.56,.74,.76],[.35,.78,.58,.76,1.18],[-.4,.79,.57,.8,1.27],[-1.1,.75,.5,.84,1.16],[-1.95,.62,.4,.86,.9]],roof:[.1,-1.15],w:.35,fz:1.4,rz:-1.4,wing:1.25},
 muscle:{L:[[2.36,.86,.24,.74,.72],[2.2,.95,.18,.82,.8],[1.45,.98,.17,.88,.88],[.8,.95,.17,.87,.92],[0,.94,.17,.87,.87],[-.7,.97,.17,.92,.88],[-1.45,1.01,.18,.97,.93],[-2.1,.97,.26,.98,.95],[-2.4,.92,.36,.92,.92]],
  C:[[.7,.76,.6,.84,.86],[.1,.8,.62,.84,1.24],[-.6,.8,.61,.87,1.34],[-1.2,.76,.55,.9,1.26],[-1.9,.66,.46,.94,.97]],roof:[-.1,-1.3],w:.37,fz:1.45,rz:-1.45,duck:1}};
function wheelGeo(r,w,rim){const k=new Kit(),h=Math.PI/2;k.add('d',new THREE.CylinderGeometry(r,r,w,22),'#101114',0,0,0,0,0,h);k.add('d',new THREE.TorusGeometry(r*.93,r*.09,6,22),'#17181c',w*.44,0,0,0,h);k.add('d',new THREE.TorusGeometry(r*.93,r*.09,6,22),'#17181c',-w*.44,0,0,0,h);
 [1,-1].forEach(s=>{k.add('d',new THREE.CylinderGeometry(r*.7,r*.7,.02,18),'#24262c',s*w*.5,0,0,0,0,h);k.add('d',new THREE.TorusGeometry(r*.68,r*.05,5,20),rim,s*(w*.5+.005),0,0,0,h);for(let i=0;i<5;i++){const a=i/5*6.283;k.box('d',rim,.03,r*.66,r*.15,s*(w*.5+.015),Math.cos(a)*r*.34,Math.sin(a)*r*.34,a)}k.add('d',new THREE.CylinderGeometry(r*.13,r*.13,.05,8),rim,s*(w*.5+.015),0,0,0,0,h)});return k.geo('d')}
const wg={},kits={};
function carKit(k){if(kits[k])return kits[k];const K=new Kit(),B='#0f1115',W='#ffffff';
 if(k==='formula'){
  const sec=([z,w,yb,hf,hc])=>[[0,hc],[w*.5,hc-.01],[w*.85,hf],[w,(hf+yb)/2],[w*.85,yb+.03],[w*.5,yb]];
  K.add('paint',loft([[2.75,.1,.2,.3,.32],[2.2,.15,.2,.38,.42],[1.4,.24,.17,.54,.58],[.6,.33,.12,.62,.65],[.1,.37,.12,.6,.62],[-.3,.36,.12,.6,.62]],sec),W);
  K.add('paint',loft([[-.32,.24,.2,.82,1],[-.7,.27,.2,.8,.98],[-1.3,.22,.2,.66,.82],[-2,.12,.25,.46,.58],[-2.35,.08,.28,.4,.46]],sec),W);
  [1,-1].forEach(s=>K.add('paint',loft([[.55,.2,.16,.52,.54],[.1,.3,.12,.56,.58],[-.6,.3,.12,.5,.52],[-1.3,.18,.12,.34,.36],[-1.75,.08,.14,.24,.26]],sec),W,s*.5));
  [1,-1].forEach(s=>K.box('dark','#050608',.3,.26,.04,s*.5,.36,.56));
  K.box('dark',B,1.4,.05,3.1,0,.1,-.45);K.box('dark','#050608',.5,.06,.7,0,.63,.02);
  K.box('paint',W,.03,.34,.85,0,.92,-1.3);
  // wings
  K.box('dark',B,1.86,.03,.42,0,.14,2.72);K.box('paint',W,1.8,.025,.22,0,.23,2.56,-.35);K.box('paint',W,1.76,.025,.16,0,.31,2.42,-.55);[1,-1].forEach(s=>K.box('paint',W,.03,.27,.58,s*.94,.23,2.62));
  K.box('paint',W,1.1,.035,.36,0,.93,-2.42,-.2);K.box('dark',B,1.1,.03,.2,0,1.04,-2.58,-.6);[1,-1].forEach(s=>K.box('paint',W,.03,.62,.56,s*.56,.8,-2.45));K.box('dark',B,.06,.5,.2,0,.66,-2.4);
  // halo and driver
  K.add('dark',new THREE.TorusGeometry(.33,.035,6,18,Math.PI*1.1),B,0,.86,.02,Math.PI/2,0,-Math.PI*.05);K.box('dark',B,.05,.34,.05,0,.72,.4,-.45);
  K.add('paint',new THREE.SphereGeometry(.155,16,12),W,0,.8,-.05);K.box('glass','#000',.25,.07,.1,0,.81,.07);
  // suspension
  [1.62,-1.75].forEach(z=>[1,-1].forEach(s=>[.26,.44].forEach(y=>K.box('dark',B,.62,.025,.05,s*.5,y,z+(y>.3?.06:-.08),0,s*.12))));
  K.box('light','#ff1a1a',.1,.14,.03,0,.4,-2.42);
  kits[k]={K,w:.36,fw:.34,rwd:.42,fz:1.62,rz:-1.75,tr:.82,h:.36};return kits[k]}
 if(k==='van'||k==='truck'){const T=k==='truck',H=T?3.1:2.1,l=T?7:4.9;
  K.add('paint',loft([[l/2,.86,.3,T?1.1:.95,T?1.15:1],[l/2-.35,1,.25,T?1.5:1.1,T?1.55:1.15]],bodySec,3),W);
  if(T){K.box('paint',W,2.1,2.1,1.7,0,1.35,l/2-1);K.box('glass','#000',1.9,.8,.06,0,1.85,l/2-.12);K.box('dark','#e8ebef',2.3,2.5,5,0,1.85,-.9);K.box('dark',B,2,.4,l-.4,0,.55,0)}
  else{K.add('paint',loft([[2.1,1,.25,1.1,1.15],[1,1,.25,1.95,2.05],[-2.4,1,.25,1.95,2.05]],bodySec,8),W);K.box('glass','#000',1.7,.75,.05,0,1.52,1.62,-.83);K.box('glass','#000',1.5,.6,.04,0,1.5,-2.41);[1,-1].forEach(s=>K.box('glass','#000',.03,.5,2.4,s*1,1.5,-.2))}
  [.84,-.84].forEach(x=>{K.box('light','#ff2020',.2,.3,.04,x,T?.85:.95,-l/2-(T?.0:-.02));K.box('light','#fff6da',.26,.16,.04,x,.72,l/2+.01)});
  kits[k]={K,w:T?.48:.36,fw:.28,rwd:.28,fz:l/2-1,rz:-l/2+1.1,tr:.92,h:T?.48:.36};return kits[k]}
 const s=SHAPES[k];K.add('paint',loft(s.L,bodySec),W);K.add('glass',loft(s.C,cabSec,20,false),W);
 // painted roof just above the glass
 const at=z=>{let i=0;while(i<s.C.length-2&&z<s.C[i+1][0])i++;const a=s.C[i],b=s.C[i+1],t=(z-a[0])/(b[0]-a[0]);return a.map((v,j)=>lerp(v,b[j],t))};
 K.add('paint',loft([0,.33,.66,1].map(t=>at(lerp(s.roof[0],s.roof[1],t))),([z,wb,wt,yb,yt])=>[[0,yt+.02],[wt*.6,yt+.008],[wt*.92,yt-.03],[wt*1.01,yt-.09]],8,false),W);
 [1,-1].forEach(q=>{ // pillars, mirrors, sills, intakes
  const a=at(s.C[0][0]-.05),b=at(s.roof[0]);const dz=b[0]-a[0],dy=b[4]-.08-a[3];K.box('paint',W,.05,.05,Math.hypot(dz,dy),q*(a[1]+b[2])/2,(a[3]+b[4]-.08)/2,(a[0]+b[0])/2,Math.atan2(dy,-dz));
  K.box('paint',W,.2,.1,.13,q*(s.C[1][1]+.18),s.C[1][3]+.17,s.C[1][0]+.1);
  K.box('dark',B,.08,.1,2.05,q*.93,.18,0);K.box('dark','#050608',.03,.2,.5,q*.985,.55,-.72,0,0,0);
  // wheel arches
  [s.fz,s.rz].forEach(z=>K.add('dark',new THREE.CylinderGeometry(s.w+.055,s.w+.055,.3,24),'#060709',q*(z===s.fz?.855:.885),s.w,z,0,0,Math.PI/2));
  // lamps
  K.box('light','#fdf8e8',k==='muscle'?.2:.36,k==='muscle'?.16:.06,.1,q*(k==='muscle'?.66:.64),s.L[1][3]-(k==='muscle'?.12:.07),s.L[1][0]+(k==='muscle'?.1:.09),-.2,q*.35);
  if(k==='gt')K.add('light',new THREE.TorusGeometry(.085,.028,6,16),'#ff1c1c',q*.62,.68,-2.24);
  K.add('dark',new THREE.CylinderGeometry(.06,.06,.12,12),'#9aa0aa',q*(k==='hyper'?.12:.5),k==='hyper'?.5:.34,-2.34,Math.PI/2)});
 if(k!=='gt')K.box('light','#ff1c1c',k==='muscle'?.5:1.6,.045,.05,k==='muscle'?-.55:0,s.L[s.L.length-1][3]-.12,s.L[s.L.length-1][0]-.005);if(k==='muscle')K.box('light','#ff1c1c',.5,.045,.05,.55,s.L[s.L.length-1][3]-.12,s.L[s.L.length-1][0]-.005);
 K.box('dark',B,1.6,.05,.5,0,.14,2.16);K.box('dark','#050608',1.1,.16,.06,0,.32,s.L[0][0]-.02);
 K.box('dark',B,1.5,.2,.3,0,.3,-2.2);for(let i=-3;i<4;i++)K.box('dark','#1b1e24',.02,.16,.34,i*.2,.24,-2.26);
 K.box('dark','#e9e9e4',.46,.11,.02,0,.52,s.L[s.L.length-1][0]-.02);
 if(s.wing){const y=s.wing;K.box('paint',W,1.7,.035,.32,0,y,-2.12,-.12);[1,-1].forEach(q=>{K.box('dark',B,.04,y-.82,.18,q*.55,(y+.82)/2,-2.08);K.box('paint',W,.03,.16,.36,q*.85,y-.02,-2.12)})}
 if(s.duck)K.box('paint',W,1.75,.05,.3,0,1,-2.24,-.3);
 if(k==='muscle'){K.box('dark','#f2f3f5',.24,.012,1.5,.2,.925,1.35,.02);K.box('dark','#f2f3f5',.24,.012,1.5,-.2,.925,1.35,.02);K.box('dark',B,.55,.1,.6,0,.95,1.05)}
 return kits[k]={K,w:s.w,fw:.29,rwd:.32,fz:s.fz,rz:s.rz,tr:.875,h:s.w}}
const geoCache={};
function makeCar(k,col,ghost){const q=carKit(k),o=new THREE.Group(),body=new THREE.Group(),G=geoCache[k]=geoCache[k]||Object.fromEntries(Object.keys(q.K.g).map(m=>[m,q.K.geo(m)]));o.rotation.order='YXZ';o.add(body);
 const gm=ghost&&new THREE.MeshBasicMaterial({color:'#bfe8ff',transparent:true,opacity:.28,depthWrite:false});
 for(const m in G){const e=new THREE.Mesh(G[m],gm||(m==='paint'?paint3(col):mats[m]));e.castShadow=!ghost&&m!=='light';body.add(e)}
 const wh=[];[[q.fz,q.fw],[q.rz,q.rwd]].forEach(([z,w],i)=>[1,-1].forEach(s=>{const id=q.w+'/'+w,g=wg[id]=wg[id]||wheelGeo(q.w,w,'#b9bfc9'),p=new THREE.Group(),e=new THREE.Mesh(g,gm||mats.dark);e.castShadow=!ghost;p.position.set(s*q.tr,q.h,z);p.add(e);o.add(p);wh.push([p,e,i])}));
 const len=k==='truck'?8.2:k==='formula'?6.2:5.4;
 if(!ghost){const sh=new THREE.Mesh(new THREE.PlaneGeometry(3,len),mats.shad);sh.rotation.x=-Math.PI/2;sh.position.y=.03;o.add(sh)}
 o.userData={body,wh,spin:0,r:q.w};return o}

/* ---------- build a track once, then keep its numbers ---------- */
function measure(T){if(T.N)return T;
 const c=new THREE.CatmullRomCurve3(T.p.map(p=>V3(p[0]*1.25,p[1],p[2]*1.25)),true,'centripetal');c.arcLengthDivisions=3000;const N=T.N=Math.round(c.getLength()/4);T.P=c.getSpacedPoints(N).slice(0,N);T.L=c.getLength();T.ds=T.L/N;
 const m=i=>(i%N+N)%N;T.th=T.P.map((_,i)=>{const a=T.P[m(i-1)],b=T.P[m(i+1)];return Math.atan2(b.x-a.x,b.z-a.z)});for(let i=1;i<N;i++){while(T.th[i]-T.th[i-1]>Math.PI)T.th[i]-=2*Math.PI;while(T.th[i]-T.th[i-1]<-Math.PI)T.th[i]+=2*Math.PI}
 T.turn=T.th[0]-T.th[N-1];T.turn=T.th[N-1]-T.th[0]+Math.atan2(Math.sin(T.turn),Math.cos(T.turn));
 const blur=(a,r)=>a.map((_,i)=>{let s=0;for(let j=-r;j<=r;j++)s+=a[m(i+j)];return s/(2*r+1)});
 T.k=blur(T.P.map((_,i)=>{let d=T.th[m(i+1)]-T.th[m(i-1)];d=Math.atan2(Math.sin(d),Math.cos(d));return-d/(2*T.ds)}),2);
 T.bank=blur(T.k,5).map(k=>clamp(k*3.2,-.085,.085));
 T.line=blur(blur(T.k,7).map(k=>clamp(k*330,-4.4,4.4)),5);
 T.slope=T.P.map((_,i)=>(T.P[m(i+1)].y-T.P[m(i-1)].y)/(2*T.ds));return T}
const at=(T,a,s)=>{const q=((s%T.L)+T.L)%T.L/T.ds,i=Math.floor(q)%T.N;return lerp(a[i],a[(i+1)%T.N],q-Math.floor(q))};
/* road coordinates to world */
function pose(T,s,lat,o={}){const q=((s%T.L)+T.L)%T.L/T.ds,i=Math.floor(q)%T.N,j=(i+1)%T.N,t=q-Math.floor(q);let a=T.th[i],b=T.th[j];b=a+Math.atan2(Math.sin(b-a),Math.cos(b-a));const th=lerp(a,b,t),bk=lerp(T.bank[i],T.bank[j],t);
 o.th=th;o.bank=bk;o.slope=lerp(T.slope[i],T.slope[j],t);o.x=lerp(T.P[i].x,T.P[j].x,t)-Math.cos(th)*lat;o.z=lerp(T.P[i].z,T.P[j].z,t)+Math.sin(th)*lat;o.y=lerp(T.P[i].y,T.P[j].y,t)-bk*clamp(lat,-9,9)+.02;return o}
/* fastest safe speed at every point, for rivals, brake help and the guide line */
function profile(T,top,lat,brk){const v=T.k.map(k=>Math.min(top,Math.sqrt(lat/Math.max(Math.abs(k),1e-4))));for(let r=0;r<2;r++)for(let i=T.N-1;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[(i+1)%T.N]**2+2*brk*T.ds));return v}

let world=null,wT=null,anim=[];
function strip(T,la,lb,ya,yb,vs,keep,us=1){const N=T.N,P=[],U=[],I=[],q={};for(let i=0;i<=N;i++){const s=i*T.ds,a=typeof la==='function'?la(i%N):la,b=typeof lb==='function'?lb(i%N):lb;[[a,ya,0],[b,yb,us]].forEach(([l,y,u])=>{pose(T,s,l,q);P.push(q.x,q.y+y,q.z);U.push(u,s/vs)});if(i<N&&(!keep||keep(i))){const e=i*2;I.push(e,e+1,e+2,e+1,e+3,e+2)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
function build(T){
 if(wT===T)return;measure(T);if(world){scene.remove(world);world.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.userData.own){if(o.material.map&&o.material.map.userData.own)o.material.map.dispose();o.material.dispose()}})}
 const w=world=new THREE.Group();wT=T;anim=[];scene.add(w);const N=T.N,r=rng(T.n.length*31),night=T.night,m=i=>(i%N+N)%N;
 const add=(g,mat,sh=1,cast=0)=>{const o=new THREE.Mesh(g,mat);o.receiveShadow=!!sh;o.castShadow=!!cast;o.userData.own=1;w.add(o);return o};
 const std=p=>new THREE.MeshStandardMaterial(p);
 // light and sky
 if(!T.skyT){T.skyT=skyTex(T);T.env=pmrem.fromEquirectangular(T.skyT).texture}
 scene.background=T.skyT;scene.environment=T.env;scene.fog=new THREE.Fog(T.fog,night?60:130,T.far*1.5);
 hemi.color.set(T.hemi[0]);hemi.groundColor.set(T.hemi[1]);hemi.intensity=T.hemi[2];sun.color.set(T.sunC);sun.intensity=T.sunI;spot.intensity=night?260:0;spot.visible=!!night;R.toneMappingExposure=night?1.25:T.key==="canyon"?1.15:.95;
 // road, kerbs, run-off, walls
 add(strip(T,-HALF,HALF,.02,.02,16),std({map:roadTex(night),roughness:night?.34:.86,metalness:night?.1:0,envMapIntensity:night?1.3:.6}));
 const kb=T.k.map((k,i)=>{let a=0;for(let j=-5;j<=5;j++)a=Math.max(a,Math.abs(T.k[m(i+j)]));return a>1/150});
 const km=std({map:kerbTex,roughness:.7});add(strip(T,-HALF-1.1,-HALF+.05,.09,.03,3,i=>kb[i]),km);add(strip(T,HALF-.05,HALF+1.1,.03,.09,3,i=>kb[i]),km);
 const ro={bay:'#77a04a',canyon:'#b5673f',alp:'#e9f0f4',city:'#5c5c6c'}[T.key],rm=std({color:ro,map:noiseTex,roughness:.95});
 add(strip(T,-15,-HALF+.02,-.05,-.005,9,0,1),rm);add(strip(T,HALF-.02,15,-.005,-.05,9,0,1),rm);add(strip(T,-24,-15,-5,-.05,9),rm);add(strip(T,15,24,-.05,-5,9),rm);
 const wm=std({map:wallTex(night),roughness:.6,side:THREE.DoubleSide,emissive:'#fff',emissiveMap:null,emissiveIntensity:0});if(night){wm.emissiveMap=wm.map;wm.emissiveIntensity=.35}
 const wall=(l,f)=>{const g=strip(T,l,l,f?0:1.05,f?1.05:0,1),u=g.attributes.uv;for(let i=0;i<u.count;i++){const s=u.getY(i),v=(i%2)?1:0;u.setXY(i,(f?-1:1)*s/54,f?v:1-v)}add(g,wm,1,0)};wall(-WALL-.6,0);wall(WALL+.6,1);
 const rail=std({color:night?'#8b90a8':'#b9c0c8',roughness:.4,metalness:.7,side:THREE.DoubleSide});[-1,1].forEach(q=>{add(strip(T,q*(WALL+.45),q*(WALL+.85),1.07,1.07,4),rail)});
 // start line
 {const g=strip(T,-HALF+.6,HALF-.6,.035,.035,2,i=>i<1),t=tex(256,64,(x)=>{for(let i=0;i<16;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#111':'#fff';x.fillRect(i*16,j*16,16,16)}},1);const u=g.attributes.uv;add(g,std({map:t,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2}))}
 // grid boxes
 {const K=new Kit(),q={};for(let i=0;i<8;i++){pose(T,-6-i*8,i%2?3:-3,q);K.box('a','#f4f4f2',2.6,.01,.18,q.x,q.y+.03,q.z,0,q.th);[-1.3,1.3].forEach(d=>{pose(T,-7-i*8,(i%2?3:-3)+d,q);K.box('a','#f4f4f2',.15,.01,2,q.x,q.y+.03,q.z,0,q.th)})}add(K.geo('a'),std({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2}))}
 // guide line: green to go, yellow for bends, red to brake
 {const v=profile(T,80,28,24),P=[],C=[],I=[],q={},rows=N*2;for(let i=0;i<=rows;i++){const s=i*T.ds/2,a=at(T,v,s),b=at(T,v,s+14),l=at(T,T.line,s),c=C3(b<a-1.2?'#ff2038':a<62?'#ffc21a':'#25d06a');[-.55,.55].forEach(d=>{pose(T,s,l+d,q);P.push(q.x,q.y+.045,q.z);C.push(c.r,c.g,c.b)});if(i<rows&&i%3<2){const e=i*2;I.push(e,e+1,e+2,e+1,e+3,e+2)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);w.guide=add(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),0)}
 // terrain
 const near=(x,z)=>{let b=1e9,k=0;for(let i=0;i<N;i+=3){const p=T.P[i],d=(p.x-x)**2+(p.z-z)**2;if(d<b){b=d;k=i}}return[Math.sqrt(b),k]};
 const n2=(x,z)=>Math.sin(x*.011+1)*Math.cos(z*.013)+.5*Math.sin(x*.027+z*.021)+.25*Math.sin(x*.06-z*.05);
 const wild=(x,z)=>{const n=n2(x,z);switch(T.key){case'bay':return z<-25?-9:lerp(-9,9+n*8,smooth(-25,70,z));case'canyon':return 12+n*13;case'alp':return 24+n*20+Math.max(0,z-300)*.05;default:return -.4}};
 const hAt=(x,z)=>{const[d,i]=near(x,z),b=T.P[i].y;return lerp(b-1.1,wild(x,z),smooth(20,T.key==='bay'?55:95,d))};T.hAt=hAt;
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;T.P.forEach(p=>{x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z)});const pad=330,sx=x1-x0+pad*2,sz=z1-z0+pad*2,mx=(x0+x1)/2,mz=(z0+z1)/2,nx=150,nz=130;
 {const g=new THREE.PlaneGeometry(sx,sz,nx,nz);g.rotateX(-Math.PI/2);g.translate(mx,0,mz);const p=g.attributes.position,c=new Float32Array(p.count*3),u=g.attributes.uv,cs={bay:['#6f9c43','#87ac50','#e3cf97'],canyon:['#b0603a','#c97a4b','#8f4630'],alp:['#f3f8fb','#dfe9ef','#8d99a2'],city:['#2c2d3a','#262733','#2c2d3a']}[T.key].map(C3),t=new THREE.Color();
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=hAt(x,z);p.setY(i,y);u.setXY(i,x/14,z/14)}g.computeVertexNormals();
  for(let i=0;i<p.count;i++){const y=p.getY(i),n=.5+.5*n2(p.getX(i)*2.3,p.getZ(i)*2.3)/1.75;t.copy(cs[0]).lerp(cs[1],n);if(T.key==='bay')t.lerp(cs[2],1-smooth(-1.5,2.2,y));else if(T.key!=='city')t.lerp(cs[2],smooth(.93,.8,g.attributes.normal.getY(i)));c.set([t.r,t.g,t.b],i*3)}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));add(g,std({vertexColors:true,map:noiseTex,roughness:1,envMapIntensity:.5}))}
 // far ground or sea, and distant hills
 if(T.key==='bay'){const t=waveTex.clone();t.repeat.set(110,110);t.needsUpdate=true;const s=add(new THREE.PlaneGeometry(6000,6000).rotateX(-Math.PI/2),std({color:'#0d7896',roughness:.12,metalness:.25,normalMap:t,normalScale:new THREE.Vector2(.35,.35)}),0);s.position.y=-2.6;anim.push(d=>{t.offset.x+=d*.012;t.offset.y+=d*.02})}
 else add(new THREE.CircleGeometry(3000,24).rotateX(-Math.PI/2),std({color:{canyon:'#b86a44',alp:'#eef4f8',city:'#22232f'}[T.key],roughness:1}),0).position.y=-14;
 if(!night){[[1250,{bay:120,canyon:190,alp:420}[T.key],0],[1750,{bay:190,canyon:250,alp:640}[T.key],1]].forEach(([R0,H,l])=>{const seg=150,P=[],C=[],I=[],a=C3({bay:'#6e9a86',canyon:'#a35240',alp:'#7f9ab3'}[T.key]),f=C3(T.fog),sn=C3('#f7fbff'),q=rng(5+l),ph=[q()*6,q()*6,q()*6];
  for(let i=0;i<=seg;i++){const t=i/seg*Math.PI*2;let h=.5+.25*Math.sin(t*5+ph[0])+.17*Math.sin(t*13+ph[1])+.13*Math.sin(t*29+ph[2]);if(T.key==='canyon')h=Math.round(h*4)/4*.8+h*.2;if(T.key==='bay')h*=smooth(-.45,.25,Math.sin(t));h=Math.max(.02,h);
   for(let j=0;j<=4;j++){const e=j/4,rr=R0+e*260*(1-.3*Math.sin(t*40+j)),y=-16+H*h*Math.pow(e,.85)+(j&&j<4?(q()-.5)*H*.08:0);P.push(mx+Math.cos(t)*rr,y,mz+Math.sin(t)*rr);const c=a.clone().multiplyScalar(.72+.5*q());if(T.key==='alp')c.lerp(sn,smooth(H*.22,H*.5,y));c.lerp(f,l?.5:.25);C.push(c.r,c.g,c.b);if(i<seg&&j<4){const k=i*5+j;I.push(k,k+1,k+5,k+1,k+6,k+5)}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);add(g,new THREE.MeshBasicMaterial({vertexColors:true,fog:false,side:THREE.DoubleSide}),0)})}
 // scenery, instanced
 const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),Eu=new THREE.Euler();
 const many=(g,mat,L,cast=1)=>{if(!L.length)return;const o=new THREE.InstancedMesh(g,mat,L.length);L.forEach((e,i)=>{Q.setFromEuler(Eu.set(e.rx||0,e.ry||0,0));o.setMatrixAt(i,M4.compose(V3(e.x,e.y,e.z),Q,V3(e.sx||e.s||1,e.sy||e.s||1,e.sz||e.s||1)));if(e.c)o.setColorAt(i,C3(e.c))});o.castShadow=!!cast;o.receiveShadow=!!cast;o.frustumCulled=false;o.userData.own=1;w.add(o);return o};
 const vc=std({vertexColors:true,roughness:.85,side:THREE.DoubleSide});
 const scatter=(n,dmin,dmax,f)=>{const L=[];for(let t=0;t<n*8&&L.length<n;t++){const p=T.P[r()*N|0],x=p.x+(r()-.5)*2*dmax,z=p.z+(r()-.5)*2*dmax,[d]=near(x,z);if(d<dmin||d>dmax)continue;const y=hAt(x,z);const e=f(x,y,z,d);if(e)L.push(e)}return L};
 const side=(gap,lat,f)=>{const L=[],q={};for(let s=30;s<T.L-10;s+=gap){for(const d of[-1,1]){pose(T,s,d*lat,q);const e=f(q,d,s);if(e)L.push(e)}}return L};
 if(T.key==='bay'){
  const K=new Kit(),bend=t=>[Math.pow(t,2)*1.1,t*7.2];for(let i=0;i<6;i++){const a=bend(i/6),b=bend((i+1)/6);K.add('a',new THREE.CylinderGeometry(.17-.012*i,.2-.012*i,Math.hypot(b[0]-a[0],b[1]-a[1])+.05,7),i%2?'#8d6b48':'#7d5c3b',(a[0]+b[0])/2,(a[1]+b[1])/2,0,0,0,-Math.atan2(b[0]-a[0],b[1]-a[1]))}
  for(let i=0;i<11;i++){const a=i/11*6.283+.2,P=[],I=[],D=3.1+(i%3)*.35;for(let j=0;j<=5;j++){const t=j/5,x=t*D,y=.55*Math.sin(t*2.2)-t*t*(1.5+(i%2)*.7),wd=.5*Math.sin(Math.min(1,t*1.15+.12)*Math.PI*.92)+.03;P.push(x,y-.14,-wd,x,y+.06,0,x,y-.14,wd);if(j<5){const k=j*3;I.push(k,k+1,k+3,k+1,k+4,k+3,k+1,k+2,k+4,k+2,k+5,k+4)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();K.add('a',g,i%2?'#3f7d2c':'#54953a',1.1,7.2,0,0,a)}
  const g=K.geo('a');many(g,vc,[...side(26,16.5,(q,d,s)=>r()<.75&&{x:q.x,y:q.y-.5,z:q.z,ry:r()*6,s:.9+r()*.45}),...scatter(150,24,130,(x,y,z)=>y>-1.6&&{x,y:y-.2,z,ry:r()*6,s:.8+r()*.6})]);
  // white villas with terracotta roofs
  const H=new Kit();H.box('a','#f6f1e6',9,5,7,0,2.5,0).box('a','#c65b38',10,.5,8,0,5.2,0).box('a','#efe8da',5,3,5,1,6.6,0).box('a','#c65b38',5.8,.4,5.8,1,8.2,0);[-3,0,3].forEach(x=>[3.52,-3.52].forEach(z=>H.box('a','#2c6f8a',1.6,1.8,.08,x,2.7,z)));many(H.geo('a'),vc,scatter(60,42,150,(x,y,z)=>y>1&&{x,y:y-.6,z,ry:(r()*4|0)*1.57+.3,s:.9+r()*.7}));
  const B=new Kit();B.add('a',loft([[4,.05,.4,1.3,1.3],[2,1.1,0,1.2,1.2],[-3,1.2,0,1.1,1.1]],bodySec,8),'#fff');B.box('a','#2c6f8a',1.6,.9,2.4,0,1.7,-.6).add('a',new THREE.CylinderGeometry(.06,.06,9),'#ddd',0,5.5,.6);{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,1.8,.4,0,9.6,.5,0,1.8,-3.4],3));g.computeVertexNormals();B.add('a',g,'#fff')}
  const Bo=[];for(let i=0;i<26;i++)Bo.push({x:x0+r()*(x1-x0),y:-2.6,z:-95-r()*260,ry:r()*6,s:1+r()*1.6});many(B.geo('a'),vc,Bo,0)}
 if(T.key==='canyon'||T.key==='alp'){
  const rock=(c1,c2,seed)=>{const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position,c=[],q=rng(seed);const mp={};for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join();const f=mp[k]=mp[k]||.72+q()*.5;p.setXYZ(i,p.getX(i)*f,p.getY(i)*f*.8,p.getZ(i)*f)}g.computeVertexNormals();for(let i=0;i<p.count;i++){const t=C3(c1).lerp(C3(c2),smooth(-.1,.8,g.attributes.normal.getY(i)));c.push(t.r,t.g,t.b)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g};
  const al=T.key==='alp',g1=rock(al?'#6d7680':'#9c4a30',al?'#f4f9fc':'#d58455',2);many(g1,std({vertexColors:true,roughness:1}),[...scatter(130,19,140,(x,y,z)=>({x,y:y+.2,z,ry:r()*6,s:.7+r()*r()*5})),...side(38,17.5,q=>r()<.5&&{x:q.x,y:q.y-.2,z:q.z,ry:r()*6,s:.7+r()})]);}
 if(T.key==='canyon'){
  // layered buttes
  const P=[],C=[],I=[],q=rng(9),rows=[[0,1.5],[.16,1.18],[.3,1.02],[.32,1.1],[.55,.96],[.57,1.03],[.8,.92],[.82,.98],[1,.9],[1,0]],S=22,jit=Array.from({length:S},()=>.8+q()*.4);rows.forEach(([y,d],j)=>{for(let i=0;i<=S;i++){const a=i/S*6.283,f=d*jit[i%S];P.push(Math.cos(a)*f,y,Math.sin(a)*f);const c=C3(['#b9643e','#b05535','#8f3f2a','#c8744a','#b05535','#8f3f2a','#d18453','#a44c31','#cf7f50','#d08a5a'][j]);C.push(c.r,c.g,c.b);if(i<S&&j<rows.length-1){const k=j*(S+1)+i;I.push(k,k+S+1,k+1,k+1,k+S+1,k+S+2)}}});
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g=g.toNonIndexed();g.computeVertexNormals();
  many(g,vc,scatter(46,62,260,(x,y,z,d)=>{const s=12+r()*Math.min(30,d*.25);return{x,y:y-3,z,ry:r()*6,sx:s,sz:s*(.7+r()*.6),sy:22+r()*48}}));
  const K=new Kit(),c='#4c7a45';K.add('a',new THREE.CapsuleGeometry(.28,3,4,9),c,0,1.7,0);[[1,1.6,1.3],[-1,2.2,1]].forEach(([s,y,h])=>{K.add('a',new THREE.CapsuleGeometry(.17,.6,3,7),c,s*.5,y,0,0,0,Math.PI/2);K.add('a',new THREE.CapsuleGeometry(.17,h,3,7),c,s*.86,y+h/2,0)});many(K.geo('a'),vc,[...scatter(150,17,130,(x,y,z)=>({x,y:y-.1,z,ry:r()*6,s:.8+r()*.8})),...side(34,16,q=>r()<.5&&{x:q.x,y:q.y-.4,z:q.z,ry:r()*6,s:.9+r()*.5})])}
 if(T.key==='alp'){const K=new Kit();K.add('a',new THREE.CylinderGeometry(.18,.26,1.8,6),'#5a4030',0,.9,0);[[2.3,3.2,2.7],[1.85,2.8,4.4],[1.35,2.4,6],[.8,2,7.5]].forEach(([a,h,y],i)=>{K.add('a',new THREE.ConeGeometry(a,h,9),i%2?'#23543f':'#1d4836',0,y,0,0,i);K.add('a',new THREE.ConeGeometry(a*.72,h*.55,9),'#eef5f9',0,y+h*.24,0,0,i+.3)});
  many(K.geo('a'),vc,[...side(15,17.5,q=>r()<.6&&{x:q.x+(r()-.5)*2,y:q.y-1,z:q.z+(r()-.5)*2,ry:r()*6,s:.8+r()*.6}),...scatter(520,21,190,(x,y,z)=>({x,y:y-.3,z,ry:r()*6,s:.8+r()*.9}))]);
  const H=new Kit();H.box('a','#7b4a2c',8,3.6,7,0,1.8,0);[1,-1].forEach(s=>H.box('a','#f4f8fb',5.6,.4,8.4,s*2.35,5,0,0,0,-s*.62));H.box('a','#6b3f26',4.4,2.4,6.8,0,4.2,0);[-2,2].forEach(x=>H.box('a','#ffd98a',1.4,1.3,7.06,x,2,0));many(H.geo('a'),vc,scatter(26,34,120,(x,y,z)=>({x,y:y-.4,z,ry:r()*6,s:1+r()*.5})))}
 if(T.key==='city'){
  const tw=[0,1,2].map(i=>{const[a,b]=winTex(i);return std({map:a,emissiveMap:b,emissive:'#fff',emissiveIntensity:1.25,roughness:.5,metalness:.2})}),BG=[34,60,95].map((h,i)=>{const g=new THREE.BoxGeometry(18,h,18);g.translate(0,h/2,0);const u=g.attributes.uv,n=g.attributes.normal;for(let j=0;j<u.count;j++)n.getY(j)?u.setXY(j,0,0):u.setXY(j,u.getX(j)*1.2,u.getY(j)*[1,1.6,2.6][i]);tw[i].map.wrapS=tw[i].map.wrapT=tw[i].emissiveMap.wrapS=tw[i].emissiveMap.wrapT=THREE.RepeatWrapping;return g}),L=[[],[],[]],used=[];
  const place=(x,z,ry,big)=>{const[d]=near(x,z);if(d<26||used.some(u=>(u[0]-x)**2+(u[1]-z)**2<560))return;used.push([x,z]);L[big?1+(r()*2|0):r()*3|0].push({x,y:-1,z,ry,s:.85+r()*.35})};
  const q={};for(let s=0;s<T.L;s+=11)for(const d of[-1,1]){pose(T,s,d*(29+r()*5),q);place(q.x,q.z,q.th)}for(let i=0;i<520;i++)place(x0-200+r()*(x1-x0+400),z0-200+r()*(z1-z0+400),(r()*2|0)*.785,1);L.forEach((l,i)=>many(BG[i],tw[i],l,0));
  // lamps with pools of light
  const K=new Kit();K.add('a',new THREE.CylinderGeometry(.09,.14,8.5,7),'#4a4e60',0,4.25,0).box('a','#4a4e60',3.2,.1,.12,1.5,8.4,0);const lp=side(34,13,(q,d)=>({x:q.x,y:q.y-.2,z:q.z,ry:q.th+(d>0?0:Math.PI)}));many(K.geo('a'),vc,lp);
  many(new THREE.BoxGeometry(1,.1,.4).translate(2.8,8.33,0),new THREE.MeshBasicMaterial({color:'#ffe6b0',toneMapped:false}),lp,0);
  const pl=side(34,8.5,(q,d)=>({x:q.x,y:q.y+.07,z:q.z,ry:q.th}));many(new THREE.PlaneGeometry(19,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:softTex,color:'#ffbf6e',transparent:true,opacity:.3,blending:THREE.AdditiveBlending,depthWrite:false}),pl,0);
  // neon signs
  const SN=[['HOTEL','#ff3f7f'],['CAFE 24','#36d6ff'],['ARCADE','#ffd23e'],['RAMEN','#ff5a36'],['CINEMA','#b06bff']];SN.forEach(([t,c])=>{const mt=new THREE.MeshBasicMaterial({map:tex(256,96,(x)=>{x.fillStyle='#0c0d18';x.fillRect(0,0,256,96);x.strokeStyle=c;x.lineWidth=6;x.strokeRect(8,8,240,80);x.shadowColor=c;x.shadowBlur=14;x.fillStyle='#fff';x.font=F(52);x.textAlign='center';x.fillText(t,128,66)}),side:THREE.DoubleSide,toneMapped:false});for(let i=0;i<5;i++){pose(T,r()*T.L,(r()<.5?-1:1)*17.5,q);const o=add(new THREE.PlaneGeometry(8,3),mt,0);o.position.set(q.x,q.y+7+r()*5,q.z);o.rotation.y=q.th+Math.PI}})}
 // start gantry, stands and garages
 const S=new THREE.Group();w.add(S);const place=(o,s,lat,ry=0,dy=0)=>{const q=pose(T,s,lat);o.position.set(q.x,q.y+dy,q.z);o.rotation.y=q.th+ry;S.add(o);o.traverse(e=>{e.castShadow=e.receiveShadow=true;e.userData.own=1});return o};
 place(gantryObj('TURBO ROAD','#d3122c'),6,0);
 if(!night||1){const ct=crowdTex.clone();ct.repeat.set(7,2);ct.needsUpdate=true;[[-70,1],[-30,1],[40,1]].forEach(([s,d])=>{const g=new THREE.Group(),K=new Kit();for(let i=0;i<7;i++)K.box('a',i%2?'#8c929c':'#9ba1ab',34,.8,1.5,0,1.2+i*.8,i*1.5);K.box('a','#e9ebee',36,.35,13,0,11.5,5,-.08);[-17,-6,6,17].forEach(x=>K.box('a','#6b717c',.3,11.5,.3,x,5.8,10.5));K.box('a','#d3122c',34,1.4,.2,0,1,-.9);g.add(new THREE.Mesh(K.geo('a'),vc));const c=new THREE.Mesh(new THREE.PlaneGeometry(34,11.5),std({map:ct,roughness:1,emissive:night?'#555':'#000',emissiveMap:night?ct:null}));c.position.set(0,4.4,4.1);c.rotation.set(-Math.PI/2+.49,0,0);c.rotation.order='YXZ';c.rotation.set(-(Math.PI/2-.49),Math.PI,0);g.add(c);place(g,s,17.5,-Math.PI/2,-.6)});
  const g=new THREE.Group(),K=new Kit();K.box('a','#eef0f3',110,7,10,0,3.5,6).box('a','#d3122c',112,1,11,0,7.4,6).box('a','#20303f',108,2,.1,0,5.6,.95);for(let i=0;i<11;i++)K.box('a','#191c22',7.5,3.6,.1,-50+i*10,1.8,.94);g.add(new THREE.Mesh(K.geo('a'),vc));place(g,-20,-17,Math.PI/2,-.4)}
 // corner arrows and brake boards
 const chev=tex(128,64,(x)=>{x.fillStyle='#fff';x.fillRect(0,0,128,64);x.fillStyle='#d3122c';for(let i=0;i<3;i++){x.beginPath();const a=10+i*38;x.moveTo(a,6);x.lineTo(a+16,6);x.lineTo(a+36,32);x.lineTo(a+16,58);x.lineTo(a,58);x.lineTo(a+20,32);x.fill()}});
 const cm=std({map:chev,roughness:.6,side:THREE.DoubleSide,emissive:night?'#999':'#000',emissiveMap:chev}),AR=[],AL=[];for(let i=0;i<N;i+=5)if(Math.abs(T.k[i])>1/85){const d=T.k[i]>0?-1:1,q=pose(T,i*T.ds,d*(WALL+1.3));(d<0?AR:AL).push({x:q.x,y:q.y+1.75,z:q.z,ry:q.th+Math.PI-d*.5})}
 const cg=new THREE.PlaneGeometry(2.6,1.3);many(cg,cm,AR,0);const cl=cg.clone(),cu=cl.attributes.uv;for(let i=0;i<4;i++)cu.setX(i,1-cu.getX(i));many(cl,cm,AL,0);
 // nitro canisters
 T.cans=[];for(let s=180;s<T.L-60;s+=210)T.cans.push({s,x:[-3.6,0,3.6][r()*3|0],t:-99});
 const ck=new Kit();ck.add('a',new THREE.CapsuleGeometry(.3,.75,4,12),'#1283ff',0,1,0).add('a',new THREE.CylinderGeometry(.1,.1,.3,8),'#dfe5ee',0,1.75,0).add('a',new THREE.TorusGeometry(.31,.04,6,16),'#fff',0,1,0,Math.PI/2);const cgm=ck.geo('a'),cmt=std({vertexColors:true,emissive:'#0a56c8',emissiveIntensity:.8,roughness:.25,metalness:.5});
 T.cans.forEach(c=>{const o=c.o=new THREE.Mesh(cgm,cmt),q=pose(T,c.s,c.x);o.position.set(q.x,q.y,q.z);o.userData.own=1;w.add(o)});
 // checkpoint gate for traffic rush
 w.gate=gantryObj('CHECKPOINT','#0f5fd6');w.gate.visible=false;w.add(w.gate)}
function gantryObj(txt,col){const g=new THREE.Group(),K=new Kit();[-1,1].forEach(s=>{K.box('a','#3a3f49',.5,7.4,.5,s*12.8,3.7,0);K.box('a','#3a3f49',.5,7.4,.5,s*12.8,3.7,1.2)});K.box('a','#3a3f49',26,.25,1.5,0,7.4,.6);K.box('a','#3a3f49',26,.25,1.5,0,5.6,.6);g.add(new THREE.Mesh(K.geo('a'),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.4})));
 const t=tex(1024,80,(x)=>{x.fillStyle=col;x.fillRect(0,0,1024,80);x.fillStyle='#fff';x.font=F(62);x.textAlign='center';x.fillText(txt,512,62);for(let i=0;i<12;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#111':'#fff';x.fillRect(i*20,j*20,20,20);x.fillRect(784+i*20,j*20,20,20)}});
 const m=new THREE.MeshStandardMaterial({map:t,roughness:.6,emissive:'#fff',emissiveMap:t,emissiveIntensity:.25,side:THREE.DoubleSide}),b=new THREE.Mesh(new THREE.PlaneGeometry(24,1.8),m);b.position.set(0,6.5,-.2);b.rotation.y=Math.PI;g.add(b);return g}

/* ---------- particles, glows, skid marks ---------- */
const NP=260,pa={p:new Float32Array(NP*3),c:new Float32Array(NP*4),s:new Float32Array(NP)},pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pa.p,3));pg.setAttribute('col',new THREE.BufferAttribute(pa.c,4));pg.setAttribute('sz',new THREE.BufferAttribute(pa.s,1));
/* premultiplied: alpha 0 adds light, alpha 1 covers */
const pm=new THREE.ShaderMaterial({uniforms:{m:{value:softTex},h:{value:800}},vertexShader:'attribute vec4 col;attribute float sz;varying vec4 c;uniform float h;void main(){c=col;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(sz*h/max(.5,-v.z),h*.5);}',fragmentShader:'varying vec4 c;uniform sampler2D m;void main(){float a=texture2D(m,gl_PointCoord).a;gl_FragColor=vec4(c.rgb*a,c.a*a);}',transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
const pts=new THREE.Points(pg,pm);pts.frustumCulled=false;scene.add(pts);let ps=[],pn=0;
const dot=(x,y,z,s,r,g,b,a)=>{if(pn>=NP)return;pa.p.set([x,y,z],pn*3);pa.c.set([r,g,b,a],pn*4);pa.s[pn++]=s};
function puff(kind,x,y,z,vx=0,vz=0){if(ps.length>150)return;const q=Math.random;kind==='spark'?ps.push({kind,x,y,z,vx:vx+(q()-.5)*9,vy:2+q()*5,vz:vz+(q()-.5)*9,t:.5,T:.5,s:.14}):ps.push({kind,x,y,z,vx:vx+(q()-.5)*1.5,vy:.6+q(),vz:vz+(q()-.5)*1.5,t:1,T:1,s:1.1})}
const SK=420,sg=new THREE.BufferGeometry(),sp3=new Float32Array(SK*18);sg.setAttribute('position',new THREE.BufferAttribute(sp3,3));const skid=new THREE.Mesh(sg,new THREE.MeshBasicMaterial({color:'#08080a',transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,side:THREE.DoubleSide}));skid.frustumCulled=false;scene.add(skid);let sk=0;
function mark(a,b,w){const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,nx=-dz/l*w,nz=dx/l*w,y=.035;sp3.set([a.x+nx,a.y+y,a.z+nz,a.x-nx,a.y+y,a.z-nz,b.x+nx,b.y+y,b.z+nz,b.x+nx,b.y+y,b.z+nz,a.x-nx,a.y+y,a.z-nz,b.x-nx,b.y+y,b.z-nz],sk*18);sk=(sk+1)%SK;sg.attributes.position.needsUpdate=true}

/* ---------- sound, all synthesised ---------- */
const Snd={on:!store.get('mute',false),ac:null,
 init(){if(this.ac){this.ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{
  const a=this.ac=new A();this.m=a.createGain();this.m.gain.value=this.on?.5:0;this.m.connect(a.destination);
  this.eg=a.createGain();this.eg.gain.value=0;this.lp=a.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=500;this.lp.connect(this.eg);this.eg.connect(this.m);
  this.o=[['sawtooth',1,.5],['square',.5,.35],['sawtooth',1.01,.3]].map(([t,r,g])=>{const o=a.createOscillator(),q=a.createGain();o.type=t;q.gain.value=g;o.connect(q);q.connect(this.lp);o.start();return[o,r]});
  const b=a.createBuffer(1,a.sampleRate*2,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.nb=b;
  const n=a.createBufferSource();n.buffer=b;n.loop=true;this.wf=a.createBiquadFilter();this.wf.type='bandpass';this.wf.frequency.value=700;this.wg=a.createGain();this.wg.gain.value=0;n.connect(this.wf);this.sf=a.createBiquadFilter();this.sf.type='bandpass';this.sf.frequency.value=1150;this.sf.Q.value=9;this.sg=a.createGain();this.sg.gain.value=0;n.connect(this.sf);this.sf.connect(this.sg);this.sg.connect(this.m);this.wf.connect(this.wg);this.wg.connect(this.m);n.start()}catch(e){this.ac=null}},
 engine(v,run,off,nit,sq,pi=1){if(!this.ac)return;const t=this.ac.currentTime,g=[0,.2,.38,.56,.76,1.4];let i=0;while(i<4&&v>g[i+1])i++;const q=(v-g[i])/(g[i+1]-g[i]),hz=(48+q*62+i*9+(nit?16:0))*pi;this.sg.gain.setTargetAtTime(sq?.16:0,t,.06);
  this.o.forEach(([o,r])=>o.frequency.setTargetAtTime(hz*r,t,.05));this.lp.frequency.setTargetAtTime(350+v*900,t,.1);this.eg.gain.setTargetAtTime(run?.13:0,t,.08);
  this.wf.frequency.setTargetAtTime(off?260:nit?1500:800,t,.05);this.wg.gain.setTargetAtTime(run?(off&&v>.05?.4:nit?.3:v*v*.07):0,t,.08)},
 tone(f,d=.15,v=.3,type='square',at=0){if(!this.ac)return;const a=this.ac,t=a.currentTime+at,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(this.m);o.start(t);o.stop(t+d)},
 hit(){if(!this.ac)return;const a=this.ac,t=a.currentTime,n=a.createBufferSource(),g=a.createGain(),f=a.createBiquadFilter();n.buffer=this.nb;f.type='lowpass';f.frequency.value=900;g.gain.setValueAtTime(.8,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);n.connect(f);f.connect(g);g.connect(this.m);n.start();n.stop(t+.4);this.tone(80,.25,.5,'sine')},
 up(...f){f.forEach((q,i)=>this.tone(q,.18,.22,'triangle',i*.08))},
 toggle(){this.on=!this.on;store.set('mute',!this.on);if(this.on)this.init();if(this.ac)this.m.gain.value=this.on?.5:0;paintMute()}};
function paintMute(){const p='<path d="M4 9v6h4l6 5V4L8 9z" fill="currentColor"/>';$('mute1').innerHTML='<svg viewBox="0 0 24 24">'+p+(Snd.on?'<path d="M17 8q3 4 0 8M19.5 5.500q5 6.500 0 13" fill="none" stroke="currentColor" stroke-width="2"/>':'<path d="m17 9 6 6m0-6-6 6" stroke="currentColor" stroke-width="2.5"/>')+'</svg>';$('mute2').textContent=Snd.on?'Sound off':'Sound on'}


/* ---------- game state ---------- */
const P=Object.assign({car:0,col:0,track:0,mode:'race',diff:0,cam:0},store.get('prefs3',{}));
P.car=clamp(P.car|0,0,3);P.col=clamp(P.col|0,0,5);P.track=clamp(P.track|0,0,3);P.diff=clamp(P.diff|0,0,2);P.cam=clamp(P.cam|0,0,2);if(!MODES.some(m=>m[0]===P.mode))P.mode='race';
let G=null;const key={l:0,r:0,b:0};
const fmt=t=>{const m=t/60|0,s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(2)}, ord=n=>n+(['th','st','nd','rd'][n]||'th');
const wrap=(z,L)=>{z=((z%L)+L)%L;return z>L/2?z-L:z};
const TC=[['#e9ebee','gt'],['#5b6472','muscle'],['#f06a14','van'],['#0fa39c','van'],['#0f5fd6','truck'],['#f2b600','gt'],['#6a35c2','hyper'],['#d3122c','truck']];

function newGame(mode,demo){
 if(G)G.objs.forEach(o=>scene.remove(o));
 const T=TRACKS[P.track],car=CARS[P.car];build(T);T.cans.forEach(c=>{c.t=-99;c.o.visible=!demo&&mode!=='trial'});world.gate.visible=mode==='rush';world.guide.visible=!demo&&P.diff<2;sp3.fill(0);sg.attributes.position.needsUpdate=true;ps=[];
 G={T,mode,demo,car,s:-6,x:-3,psi:0,mv:0,v:0,st:0,slip:0,dr:0,yaw:0,t:0,cd:demo?0:5.4,lit:0,nit:1,nt:0,over:0,laps:[],lapT:0,shake:0,hitT:0,cars:[],objs:[],close:0,rec:[],recT:0,rank:1,drift:0,ay:0,ax:0};
 const put=o=>{scene.add(o);G.objs.push(o);return o};G.me=put(makeCar(car.k,PAINT[P.col]));
 G.prof=profile(T,car.top,car.lat*.97,30);
 if(mode==='race'){const sk=[.85,.915,.975][P.diff],mix=['hyper','gt','muscle'];
  RIVALS.forEach(([n,c],i)=>{const k=car.k==='formula'?'formula':mix[i%3];G.cars.push({n,c,k,s:-6-i*8,x:i%2?3:-3,v:0,skill:sk-.004*i+[0,.008,-.01,.006,0,-.008,.01][i],w:i*2.1,off:0,yaw:0,o:put(makeCar(k,c))})});G.s=-6-7*8;G.x=3}
 if(mode==='trial'){const g=store.get('ghost3-'+P.track,null);if(g&&g.p){G.ghost=g;G.go=put(makeCar(g.k,'#fff',1))}}
 if(mode==='rush'){G.time=32;G.cp=900;G.cpn=0;for(let i=0;i<13;i++)traffic(70+i*58);gate()}
 if(demo){G.s=14;G.x=0}
 G.rank=G.cars.length+1;if(T.night){hemi.intensity=T.hemi[2]*(demo?2.6:1);sun.intensity=T.sunI*(demo?3.5:1)}
 G.cy=null;place()}
function gate(){const q=pose(G.T,G.cp,0);world.gate.position.set(q.x,q.y,q.z);world.gate.rotation.y=q.th}
function traffic(ahead,c){const t=TC[Math.random()*TC.length|0],x=[-4.6,0,4.6][Math.random()*3|0];if(c&&c.o){scene.remove(c.o);G.objs.splice(G.objs.indexOf(c.o),1)}else{c={};G.cars.push(c)}
 Object.assign(c,{tr:1,c:t[0],k:t[1],s:G.s+ahead,x,off:x,v:19+Math.random()*12,yaw:0,pass:0,w:0,o:makeCar(t[1],t[0])});scene.add(c.o);G.objs.push(c.o)}

function pilot(){ // follows the racing line and goes round slower cars
 const T=G.T;let tx=at(T,T.line,G.s+G.v*.35)*.85;for(const c of G.cars){const z=wrap(c.s-G.s,T.L);if(z>0&&z<12+Math.max(0,G.v-c.v)*1.6&&c.v<G.v+1&&Math.abs(c.x-tx)<2.6)tx=c.x>0?c.x-3.1:c.x+3.1}
 return clamp((tx-G.x)*.16-G.mv*3.2,-1,1)}
/* one press uses one tank; pressing again during a boost pours in the rest, if the setting allows */
function nitro(){if(!G||G.demo||G.cd>0||G.over||G.nit<1)return;if(G.nt>0){if(OPT.nitro!=='all')return;const n=Math.floor(G.nit);G.nit-=n;G.nb+=n;G.nt=Math.max(G.nt,2.1)+n*.5;note('Full nitro!')}else{G.nit--;G.nb=1;G.nt=2.1}Vib.nitro(G.nb);Snd.up(300,500,800);$('hud').classList.add('boost')}
function note(s){const n=$('note');n.textContent=s;n.classList.add('on');clearTimeout(note.t);note.t=setTimeout(()=>n.classList.remove('on'),1100)}

function step(dt){
 const T=G.T,L=T.L,car=G.car;
 if(G.cd>0){G.cd-=dt;const n=clamp(Math.floor(5.4-G.cd),0,5);if(n!==G.lit&&G.cd>0){G.lit=n;Snd.tone(420,.16,.3);lamps(n)}
  if(G.cd<=0){lamps(0);$('lights').classList.add('hide');note('Go!');Snd.tone(880,.6,.35)}G.v=0;return}
 if(G.demo)return;
 G.t+=dt;const auto=G.over,steer=auto?pilot():tilting()&&!key.r&&!key.l?Tilt.v:key.r-key.l,help=auto?.8:[.66,.6,.46][P.diff],k=at(T,T.k,G.s),off=Math.abs(G.x)>HALF+1.2;
 // speed
 let top=car.top,tow=0;for(const c of G.cars){const z=wrap(c.s-G.s,L);if(z>5&&z<24&&Math.abs(c.x-G.x)<1.3)tow=1}
 if(tow)top*=1.03;let acc=car.acc;if(G.nt>0){G.nt-=dt;top*=1.14+.06*G.nb;acc*=1.5+.5*G.nb;if(G.nt<=0)$('hud').classList.remove('boost')}
 if(off){top*=G.nt>0?.75:.5}
 const safe=at(T,G.prof,G.s+G.v*.12);let brk=key.b&&!auto,v0=G.v;
 if((P.diff===0||auto)&&!G.dr){const lim=safe*(auto?.8:1.02);if(G.v>lim){brk=0;G.v=Math.max(lim,G.v-46*dt);acc=0}}
 // tapping the brake while turning starts a slide; hold the steering to keep it going
 if(brk&&!G.pb&&Math.abs(G.st)>.35&&G.v>24&&!off)G.dr=Math.sign(G.st);G.pb=brk;
 if(G.dr&&(Math.sign(steer)!==G.dr||G.v<16||off))G.dr=0;
 if(G.dr){G.v-=(brk?17:7)*dt;G.drift+=dt;G.nit=Math.min(3,G.nit+dt*.42)}else{if(G.drift>1.2)note('Drift '+G.drift.toFixed(1)+' s');G.drift=0;if(brk)G.v-=44*dt}
 if(G.v<top){if(!brk)G.v+=acc*(1-(G.v/top)**2*.94)*dt}else G.v=Math.max(top,G.v-(off?26:9)*dt);
 G.v=Math.max(0,G.v-at(T,T.slope,G.s)*6*dt);
 // steering: tyres can only turn the car so hard at speed
 G.st+=(steer-G.st)*Math.min(1,dt*(steer?7:11));
 const grip=car.lat*(off?.6:1)*(G.dr?1.4:1.12),ym=Math.min(1.7,grip/Math.max(G.v,9)),ff=clamp(k*G.v*help,-ym,ym);
 const yaw=clamp(ff+G.st*ym*(.5+.35*(1-help)),-ym*1.12,ym*1.12);G.yr=yaw;
 G.psi+=(yaw-k*G.v)*dt;G.psi-=G.psi*(Math.abs(steer)<.1?1.9*help:.4)*dt;G.psi=clamp(G.psi,-.8,.8);
 G.mv+=(G.psi-G.mv)*Math.min(1,dt*(G.dr?6:11));
 G.slip+=((G.dr?G.dr*.42:G.st*.05*Math.min(1,G.v/40))-G.slip)*Math.min(1,dt*5);
 const ps0=G.s;G.s+=G.v*Math.cos(G.mv)/Math.max(.4,1-k*G.x)*dt;G.x+=G.v*Math.sin(G.mv)*dt;
 G.ax+=((G.v-v0)/dt-G.ax)*Math.min(1,dt*6);G.ay+=(yaw*G.v-G.ay)*Math.min(1,dt*6);
 // wall
 G.hitT-=dt;const lim=WALL-.75;if(Math.abs(G.x)>lim){const d=Math.sign(G.x),hard=Math.abs(Math.sin(G.mv))*G.v;G.x=d*lim;if(G.mv*d>0){G.v*=1-clamp(hard*.02,.004,.45);G.mv*=-.35;G.psi*=.2;G.dr=0}
  if(!auto)Vib.rumble();if(hard>2.5&&G.hitT<=0){Snd.hit();if(!auto)Vib.crash(hard/14);G.hitT=.35;if(!calm)G.shake=Math.min(1,hard/14)}if(G.v>15){const q=pose(T,G.s,G.x+d*.9);for(let i=0;i<2;i++)puff('spark',q.x,q.y+.5,q.z,Math.sin(q.th)*G.v*.6,Math.cos(q.th)*G.v*.6)}}
 G.shake=Math.max(0,G.shake-dt*2.6);
 // smoke, dust, skid marks from the rear wheels
 if(!auto&&dustOn(off))Vib.rumble();const slide=G.dr||(brk&&G.v>20),dust=off&&G.v>12;if(slide||dust){const h=G.psi+G.slip,q=pose(T,G.s,G.x);const a=q.th-h,W=[-.85,.85].map(e=>({x:q.x-Math.sin(a)*1.4-Math.cos(a)*e,y:q.y,z:q.z-Math.cos(a)*1.4+Math.sin(a)*e}));if(slide&&!off&&G.pw)W.forEach((b,i)=>mark(G.pw[i],b,.14));G.pw=W;if(Math.random()<(calm?.2:.8)&&(G.dr||dust)){const b=W[Math.random()*2|0];puff(dust?'dust':'smoke',b.x,b.y+.3,b.z,Math.sin(q.th)*G.v*.25,Math.cos(q.th)*G.v*.25)}}else G.pw=null;
 if(G.mode!=='trial')for(const c of T.cans){const z=wrap(c.s-G.s,L),up=G.t-c.t>7;c.o.visible=up;if(up&&Math.abs(z)<2.5+G.v*dt&&Math.abs(c.x-G.x)<1.7){c.t=G.t;G.nit=Math.min(3,G.nit+1);Snd.up(660,990);note('Nitro +1')}}
 rivals(dt);
 if(G.mode==='rush'){if(!G.over){G.time-=dt;if(G.s>=G.cp){G.cpn++;const a=Math.max(12.5,20-G.cpn*.75);G.time+=a;G.cp+=900;gate();note('Checkpoint  +'+Math.round(a)+' s');Snd.up(523,659,784,1047)}
   if(G.time<5&&Math.ceil(G.time)!==G.beep){G.beep=Math.ceil(G.time);Snd.tone(700,.1,.25)}if(G.time<=0){G.time=0;finish()}}}
 else if(!G.over){const a=Math.floor(ps0/L),b=Math.floor(G.s/L);if(b>a&&b>0){const lt=G.t-G.lapT;G.lapT=G.t;G.laps.push(lt);if(b>=LAPS)finish();else{note('Final lap!');Snd.up(659,880)}}
  if(G.mode==='trial'){G.recT-=dt;if(G.recT<=0){G.recT+=.1;G.rec.push(Math.round(G.s*10),Math.round(G.x*100),Math.round((G.psi+G.slip)*100))}}}
 G.rank=1+G.cars.filter(c=>c.s>G.s).length;
 if(G.over){G.over+=dt;if(G.over>2.6&&!G.shown){G.shown=1;results()}}}

const dustOn=off=>off&&G.v>12;
function rivals(dt){const T=G.T,L=T.L,rush=G.mode==='rush';
 for(const c of G.cars){
  const px=c.x;
  if(!c.tr){const gap=c.s-G.s;let want=at(T,G.prof,c.s+c.v*.1)*c.skill*(1-clamp(gap/900,-.05,[.12,.08,.04][P.diff]));if(c.fin)want*=.7;
   c.w+=dt*.3;let tx=at(T,T.line,c.s+c.v*.3)*.8+Math.sin(c.w)*1.6,blk=0;
   const see=(z,x,v)=>{if(z>0&&z<9+Math.max(0,c.v-v)*1.5&&v<c.v+2){if(Math.abs(x-tx)<2.7)tx=x>0?x-3:x+3;if(z<CARL+3+Math.max(0,c.v-v)*.5&&Math.abs(x-c.x)<2.2)blk=Math.max(1,v)}else if(Math.abs(z)<CARL+.6&&Math.abs(x-c.x)<2.7)tx=c.x+Math.sign(c.x-x||1)*1.2};
   for(const o of G.cars)if(o!==c)see(wrap(o.s-c.s,L),o.x,o.v);see(wrap(G.s-c.s,L),G.x,G.v);
   if(blk)want=Math.min(want,blk*.98);c.v+=clamp(want-c.v,-38*dt,G.car.acc*(1-(c.v/G.car.top/1.04)**2*.94)*dt);tx=clamp(tx,-5.7,5.7);c.x+=clamp((tx-c.x)*1.6,-5,5)*dt*Math.min(1,c.v/15);
   if(!c.fin&&c.s>=LAPS*L)c.fin=G.t}
  else{let b=0;for(const o of G.cars)if(o!==c){const z=o.s-c.s;if(z>0&&z<14&&Math.abs(o.x-c.x)<2)b=o.v}c.v=b?Math.min(c.v,b):c.v;c.x+=(c.off-c.x)*dt}
  c.s+=c.v/Math.max(.5,1-at(T,T.k,c.s)*c.x)*dt;c.yaw+=(clamp((c.x-px)/dt/Math.max(c.v,8),-.3,.3)-c.yaw)*Math.min(1,dt*8);
  // contact with the player
  const z=wrap(c.s-G.s,L),ax=Math.abs(c.x-G.x),len=c.k==='truck'?6:c.k==='formula'?5:CARL,wd=c.tr?2.15:CARW;
  if(Math.abs(z)<len&&ax<wd){const d=G.x>=c.x?1:-1;
   if(Math.abs(z)<len*.7||ax>wd*.8){const p=(wd-ax)*.55;G.x+=d*p;c.x-=d*p*(c.tr?.2:.7);if(c.tr)c.off=c.x;if(G.hitT<=0)G.v*=.97}
   else if(z>0&&G.v>c.v){const h=G.v-c.v;G.v=c.v*(c.tr?.75:.95);c.v+=Math.min(6,h*.3);G.x+=d*.15;G.nt=Math.min(G.nt,.3);if(h>9&&!calm)G.shake=Math.min(1,h/25)}else if(z<0)c.v=Math.min(c.v,G.v*.96);
   if(G.hitT<=0){Snd.hit();if(!G.over)Vib.crash(z>0?.5:.2);const q=pose(T,G.s,(G.x+c.x)/2);for(let i=0;i<(calm?3:10);i++)puff('spark',q.x,q.y+.6,q.z,Math.sin(q.th)*G.v*.7,Math.cos(q.th)*G.v*.7)}G.hitT=.45;c.pass=1}
  if(rush&&!G.over){if(!c.pass&&z<-1&&z>-9){c.pass=1;if(ax<3.2&&G.v>42){G.close++;G.nit=Math.min(3,G.nit+.25);note('Close pass!');Snd.tone(1200,.08,.15,'triangle')}}if(c.s<G.s-40)traffic(560+Math.random()*260,c)}}
 if(rush&&G.cars.length<Math.min(24,13+G.cpn))traffic(600+Math.random()*200)}

/* ---------- put everything in the scene ---------- */
const q0={};
function set3(o,T,s,x,yaw,dist,steer,roll,pitch){pose(T,s,x,q0);const u=o.userData;o.position.set(q0.x,q0.y,q0.z);o.rotation.set(-Math.atan(q0.slope),q0.th-yaw,q0.bank);u.spin+=dist/u.r;u.wh.forEach(([p,e,i])=>{e.rotation.x=u.spin;if(!i)p.rotation.y=-steer});u.body.rotation.set(pitch,0,roll);return q0}
function place(dt=0){const T=G.T,g=G;
 const f=g.car.k==='formula'?.35:1;set3(g.me,T,g.s,g.x,g.psi+g.slip,g.v*dt,g.dr?-g.dr*.35:g.st*.32,clamp(-g.ay*.0017,-.06,.06)*f,clamp(-g.ax*.0011,-.03,.045)*f);
 G.cars.forEach(c=>{const z=Math.abs(wrap(c.s-g.s,T.L));c.o.visible=z<520;if(c.o.visible)set3(c.o,T,c.s,c.x,c.yaw,c.v*dt,c.yaw*2,clamp(-at(T,T.k,c.s)*c.v*c.v*.0014,-.05,.05)*(c.k==='formula'?.3:1),0)});
 if(g.ghost){const i=g.t/.1,a=Math.floor(i),p=g.ghost.p,n=p.length/3;if(g.cd<=0&&a<n-1){const t=i-a;g.gd=lerp(p[a*3],p[a*3+3],t)/10;g.go.visible=true;set3(g.go,T,g.gd,lerp(p[a*3+1],p[a*3+4],t)/100,lerp(p[a*3+2],p[a*3+5],t)/100,0,0,0,0)}else g.go.visible=false}
 T.cans.forEach(c=>c.o.rotation.y+=dt*2.5);anim.forEach(a=>a(dt));
 const m=g.me.position;sun.target.position.copy(m);sun.position.copy(m).addScaledVector(V3(...T.sun).normalize(),130);
 // particles and lights
 pn=0;for(const p of ps){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const a=p.t/p.T;if(p.kind==='spark'){p.vy-=14*dt;dot(p.x,p.y,p.z,p.s,1.6*a,.9*a,.3*a,0)}else{p.s+=dt*3;const d=p.kind==='dust',c=d?C3({bay:'#8a7a50',canyon:'#c07a50',alp:'#eef4f8',city:'#77778a'}[T.key]):C3(T.night?'#777a90':'#dcdfe4'),o=a*.34;dot(p.x,p.y,p.z,p.s,c.r*o,c.g*o,c.b*o,o)}}ps=ps.filter(p=>p.t>0);
 const lamp=(o,k,bright)=>{const q=carKit(k),l=k==='truck'?3.6:k==='formula'?2.45:2.36,xs=k==='formula'?[0]:[-.66,.66],e=V3(0,0,0);xs.forEach(x=>{e.set(x,k==='formula'?.42:.72,-l).applyMatrix4(o.matrixWorld);dot(e.x,e.y,e.z,bright?1.5:.8,bright?1.1:.5,.05,.04,0)})};
 g.objs.forEach(o=>o.updateMatrixWorld());
 if(T.night||key.b)lamp(g.me,g.car.k,key.b&&!g.demo);if(T.night)G.cars.forEach(c=>c.o.visible&&lamp(c.o,c.k,0));
 if(g.nt>0){const e=V3(0,0,0),r=g.car.k==='formula'?[0]:[-.35,.35];r.forEach(x=>{for(let i=0;i<5;i++){e.set(x,.42,-2.4-i*.38).applyMatrix4(g.me.matrixWorld);const s=(1.15-i*.17)*(.8+Math.random()*.4);dot(e.x,e.y,e.z,s,.25+.5*(i<1),.55+.3*(i<1),1.3,0)}})}
 pg.setDrawRange(0,pn);['position','col','sz'].forEach(a=>pg.attributes[a].needsUpdate=true);
 if(T.night){const a=q0;pose(T,g.s,g.x,a);const h=a.th-g.psi;spot.position.set(a.x+Math.sin(h)*1.8,a.y+1.3,a.z+Math.cos(h)*1.8);spot.target.position.set(a.x+Math.sin(h)*34,a.y-1+a.slope*34,a.z+Math.cos(h)*34)}
 camera(dt)}
let orb=.6;
function camera(dt){const g=G,T=g.T,q=pose(T,g.s,g.x,{}),asp=W/H,m=g.me.position;let f=58;const sp=g.v/80;
 cam.clearViewOffset();cam.up.set(0,1,0);
 if(g.demo||g.over>.6){orb+=dt*(calm?.05:.22);const d=g.demo?(asp<1?7.4:6.6):9,h=g.demo?1.75:2.6;const a=q.th+orb;cam.position.set(m.x+Math.sin(a)*d,m.y+h,m.z+Math.cos(a)*d);cam.lookAt(m.x,m.y+.55,m.z);f=asp<1?46:42;
  if(g.demo){if(W>H&&cv.clientHeight<=620)cam.setViewOffset(W,H,200*W/cv.clientWidth,0,W,H);else cam.setViewOffset(W,H,0,H*.2,W,H)}}
 else{const head=q.th-(g.psi*.55+g.mv*.45)-g.slip*.25;if(g.cy==null)g.cy=head;g.cy+=Math.atan2(Math.sin(head-g.cy),Math.cos(head-g.cy))*Math.min(1,dt*7);const a=g.cy,b=g.nt>0?1:0;g.cz=lerp(g.cz||0,b,Math.min(1,dt*3));
  const sh=g.shake*.25,jx=(Math.random()-.5)*sh,jy=(Math.random()-.5)*sh+(calm?0:Math.sin(g.t*47)*.006*sp*sp);
  if(P.cam===2){const h=q.th-g.psi-g.slip,F=g.car.k==='formula';cam.position.set(m.x+Math.sin(h)*(F?-.35:.75)+jx,m.y+(F?1.22:1.12)+jy,m.z+Math.cos(h)*(F?-.35:.75));cam.lookAt(m.x+Math.sin(h)*30,m.y+.6+q.slope*30,m.z+Math.cos(h)*30);f=66}
  else{const d=(P.cam?5.1:6.6)+sp*.5+g.cz*.9-clamp(g.ax*.012,-.35,.4),h=P.cam?1.75:2.35;cam.position.set(m.x-Math.sin(a)*d+jx,m.y+h-q.slope*d*.75+jy,m.z-Math.cos(a)*d);cam.lookAt(m.x+Math.sin(a)*7,m.y+.95+q.slope*7,m.z+Math.cos(a)*7);cam.rotateZ(clamp(g.ay*.0009,-.035,.035))}
  f+=sp*sp*9+g.cz*(calm?3:11)}
 // keep enough sideways view on upright phones
 const need=2*Math.atan(Math.tan((asp<1?25:30)*Math.PI/180)/asp)*180/Math.PI;cam.fov=clamp(Math.max(f,Math.min(need,g.demo||g.over>.6?66:76)+(f-58)*.4*(asp<1)),30,96);cam.aspect=asp;cam.updateProjectionMatrix();cam.updateMatrixWorld();pm.uniforms.h.value=H/(2*Math.tan(cam.fov*Math.PI/360))}

/* ---------- finish and records ---------- */
const rk=()=>P.mode+P.track+(P.mode==='race'?'-'+P.diff:'');
function finish(){G.over=.001;G.end=G.t;G.nt=0;$('hud').classList.remove('boost');G.place=1+G.cars.filter(c=>c.fin&&c.fin<G.t).length;$('big').textContent=G.mode==='rush'?'Time up':'Finish!';Snd.up(523,659,784,1047,1319)}
function results(){
 $('big').textContent='';const best=store.get('best3',{}),k=rk(),old=best[k];let t='',p='',rows=[];
 if(G.mode==='race'){t=G.place===1?'You won!':ord(G.place)+' place';
  const nb=!old||G.place<old.p||(G.place===old.p&&G.end<old.t);if(nb)best[k]={p:G.place,t:G.end};
  p=G.T.n+', '+DIFFS[P.diff]+'. Best lap '+fmt(Math.min(...G.laps))+(nb&&old?'. New best result!':'.');
  const L=G.T.L;rows=G.cars.map(c=>({n:c.n,c:c.c,t:c.fin||Math.max(G.end+.1,G.t+(LAPS*L-c.s)/(G.end?L*LAPS/G.end*.97:50))}));rows.push({n:'You',c:PAINT[P.col],t:G.end,me:1});rows.sort((a,b)=>a.t-b.t)}
 if(G.mode==='trial'){const nb=!old||G.end<old.t;t=fmt(G.end);if(nb){best[k]={t:G.end};store.set('ghost3-'+P.track,{p:G.rec,k:G.car.k})}
  p=nb?(old?'New record, '+(old.t-G.end).toFixed(2)+' s faster. Your ghost has been updated.':'First time set. Next time you race against its ghost.'):'Your record is '+fmt(old.t)+', '+(G.end-old.t).toFixed(2)+' s quicker.';
  rows=G.laps.map((l,i)=>({n:'Lap '+(i+1),t:l,c:l===Math.min(...G.laps)?'#d3122c':'transparent'}))}
 if(G.mode==='rush'){const km=G.s/1000,s=Math.max(0,Math.round(G.s+G.close*50)),nb=!old||s>old.s;if(nb)best[k]={s};t=s.toLocaleString('en')+' points';p=nb?(old?'New high score!':'First score on the board.'):'High score: '+old.s.toLocaleString('en');
  rows=[{n:'Distance',v:km.toFixed(2)+' km'},{n:'Close passes ('+G.close+' × 50)',v:'+'+G.close*50},{n:'Checkpoints',v:G.cpn}]}
 store.set('best3',best);$('eT').textContent=t;$('eP').textContent=p;
 $('eL').innerHTML=rows.map((r,i)=>`<li class="${r.me?'me':''}"><span>${G.mode==='race'?i+1:''}</span><i style="background:${r.c||'transparent'}"></i><span>${r.n}</span><u>${r.v??fmt(r.t)}</u></li>`).join('');
 $('again').textContent=G.mode==='race'?'Race again':'Go again';show('endS')}

/* ---------- heads-up display ---------- */
function outline(x,T,w,h,pad,col,lw){measure(T);let a=1e9,b=-1e9,c=1e9,d=-1e9;T.P.forEach(p=>{a=Math.min(a,p.x);b=Math.max(b,p.x);c=Math.min(c,p.z);d=Math.max(d,p.z)});const s=Math.min((w-pad*2)/(b-a),(h-pad*2)/(d-c)),f=p=>[w/2-(p.x-(a+b)/2)*s,h/2-(p.z-(c+d)/2)*s];x.lineJoin='round';x.lineWidth=lw;x.strokeStyle=col;x.beginPath();T.P.forEach((p,i)=>i?x.lineTo(...f(p)):x.moveTo(...f(p)));x.closePath();x.stroke();return f}
const mm=$('map').getContext('2d'),mb=document.createElement('canvas');mb.width=mb.height=200;let mf=null;
function hudStart(){const x=mb.getContext('2d');x.clearRect(0,0,200,200);outline(x,G.T,200,200,16,'rgba(10,14,24,.75)',13);mf=outline(x,G.T,200,200,16,'#fff',6);$('pips').innerHTML='<i><b></b></i>'.repeat(3);G.hud={};$('note').classList.remove('on');$('big').textContent='';$('hud').classList.remove('boost');$('lights').classList.remove('hide');lamps(0)}
function lamps(n){[...$('lights').children].forEach((e,i)=>e.classList.toggle('on',i<n))}
function set(id,v){if(G.hud[id]!==v){G.hud[id]=v;$(id).innerHTML=v}}
let ht=0;
function hud(dt=1){
 const L=G.T.L;set('hSpd',''+Math.round(G.v*3.6));const rv=clamp(G.v/G.car.top,0,1);$('arc').style.strokeDashoffset=100-rv*(G.nt>0?100:88);
 const pp=$('pips').children;for(let i=0;i<3;i++)pp[i].firstChild.style.height=clamp(G.nit-i,0,1)*100+'%';$('bN').classList.toggle('no',G.nit<1);
 if((ht+=dt)<.08)return;ht=0;
 if(G.mode==='rush'){set('hPos',Math.ceil(G.time)+'<em> s</em>');set('hLap',(Math.max(0,G.s)/1000).toFixed(1)+' km');set('hTime','Best '+(G.bs??=(store.get('best3',{})[rk()]||{s:0}).s).toLocaleString('en'))}
 else{set('hPos',G.mode==='race'?(G.place||G.rank)+'<em>/8</em>':fmt(G.end||G.t).slice(0,-1));set('hLap','Lap '+clamp(Math.floor(G.s/L)+1,1,LAPS)+' of '+LAPS);set('hTime',G.mode==='race'?fmt(G.end||G.t).slice(0,-1):G.ghost&&G.gd!=null?(G.gd>G.s?'Behind ':'Ahead ')+(Math.abs(G.gd-G.s)|0)+' m':'No ghost yet')}
 mm.clearRect(0,0,200,200);mm.drawImage(mb,0,0);const d=(s,c,r,b)=>{const p=mf(G.T.P[Math.floor((((s%L)+L)%L)/G.T.ds)%G.T.N]);mm.beginPath();mm.arc(p[0],p[1],r,0,7);mm.fillStyle=c;mm.fill();mm.lineWidth=b;mm.strokeStyle='#10141e';mm.stroke()};
 if(G.mode==='race')G.cars.forEach(c=>d(c.s,c.c,7,2));if(G.ghost&&G.gd!=null)d(G.gd,'#bfe8ff',7,2);if(G.mode==='rush')d(G.cp,'#2f8dff',8,2);d(G.s,'#ffd23e',11,4)}

/* ---------- main loop ---------- */
let W=1,H=1,Q=0,run='home',last=0,acc=0,slow=.016,warm=0;const DPR=[1.75,1.75,1.25,.95,.7];
function size(){const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight,s=Math.min(devicePixelRatio||1,DPR[Q]);W=Math.max(1,w);H=Math.max(1,h);R.setPixelRatio(s);R.setSize(W,H,false);H*=s;W*=s}
const draw=()=>R.render(scene,cam);
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.1,(now-last)/1000||0);last=now;if(!G||run==='pause')return;
 // step quality down on slower phones: shadows first, then resolution
 if(run==='race'&&G.cd<=0){warm+=dt;if(warm>1.5){slow=slow*.97+dt*.03;if(slow>.026&&Q<4){Q++;slow=.018;warm=0;if(Q===1)sun.castShadow=false;size();store.set('q',Q)}}}
 tick(dt);draw()}
function tick(dt){acc+=dt;while(acc>=1/60){acc-=1/60;step(1/60)}place(dt);if(run==='race'&&!G.shown)hud(dt);
 Snd.engine(G.cd>0?.12+.1*Math.sin(performance.now()/160):G.v/G.car.top,run==='race'&&!G.shown,Math.abs(G.x)>HALF+1.2,G.nt>0,G.dr&&run==='race'&&!G.shown,G.car.k==='formula'?1.7:G.car.k==='muscle'?.8:1.1)}

/* ---------- screens ---------- */
const show=(...a)=>['home','hud','pauseS','endS','load','setS'].forEach(i=>$(i).classList.toggle('hide',!a.includes(i)));
/* building a new track takes a moment, so show a message first */
function load(f){if(wT===TRACKS[P.track])return f();$('load').textContent='Loading '+TRACKS[P.track].n;$('load').classList.remove('hide');setTimeout(()=>{f();$('load').classList.add('hide')},40)}
function home(){run='home';load(()=>{newGame('demo',true);show('home');paint()})}
function go(){Snd.init();load(()=>{run='race';key.l=key.r=key.b=0;newGame(P.mode);hudStart();show('hud');hud();warm=0})}
function pause(){if(run!=='race'||G.shown)return;run='pause';Snd.engine(0,false);show('hud','pauseS');$('resume').focus({preventScroll:true})}
function resume(){Snd.init();run='race';key.l=key.r=key.b=0;show('hud')}
function paint(){store.set('prefs3',P);const c=CARS[P.car];$('carName').textContent=c.n;
 $('stats').innerHTML=['Speed','Pickup','Grip'].map((n,i)=>`<div>${n}<i><b style="width:${c.s[i]*100}%"></b></i></div>`).join('');
 [...$('cols').children].forEach((b,i)=>b.classList.toggle('on',i===P.col));
 [...$('tracks').children].forEach((b,i)=>{b.classList.toggle('on',i===P.track);b.setAttribute('aria-pressed',i===P.track)});
 [...$('modes').children].forEach((b,i)=>b.classList.toggle('on',MODES[i][0]===P.mode));[...$('diffs').children].forEach((b,i)=>b.classList.toggle('on',i===P.diff));
 const b=store.get('best3',{})[rk()],d=['Easy brakes for you and steers with you. ','Normal: you brake, with some steering help. ','Hard: no guide line and fast rivals. '][P.diff];
 $('info').textContent=d+(b?(P.mode==='race'?'Best: '+ord(b.p)+' in '+fmt(b.t):P.mode==='trial'?'Record: '+fmt(b.t):'High score: '+b.s.toLocaleString('en')):P.mode==='race'?'Two laps, seven rivals':P.mode==='trial'?'Two laps against your own ghost':'Beat the clock through traffic')+'.';
 $('start').textContent=P.mode==='race'?'Start race':'Start'}
$('tracks').innerHTML=TRACKS.map((t,i)=>`<button id="tr${i}"><canvas width="180" height="116" style="background:${t.card}"></canvas>${t.n}</button>`).join('');
$('modes').innerHTML=MODES.map(m=>`<button id="m-${m[0]}">${m[1]}</button>`).join('');$('diffs').innerHTML=DIFFS.map(m=>`<button id="d-${m}">${m}</button>`).join('');
$('cols').innerHTML=PAINT.map((c,i)=>`<button id="c${i}" aria-label="Paint ${i+1}"><i style="background:${c}"></i></button>`).join('');
[...$('tracks').children].forEach((b,i)=>{const x=b.firstChild.getContext('2d');outline(x,TRACKS[i],180,116,16,'rgba(0,0,0,.3)',12);outline(x,TRACKS[i],180,116,16,'#fff',6);b.onclick=()=>{if(P.track!==i){P.track=i;home()}}});
[...$('modes').children].forEach((b,i)=>b.onclick=()=>{P.mode=MODES[i][0];paint()});[...$('diffs').children].forEach((b,i)=>b.onclick=()=>{P.diff=i;paint()});
const swap=()=>{newGame('demo',true);paint()};[...$('cols').children].forEach((b,i)=>b.onclick=()=>{P.col=i;swap()});
const pick=n=>{P.car=(P.car+n+4)%4;swap()};$('prevCar').onclick=()=>pick(-1);$('nextCar').onclick=()=>pick(1);
$('start').onclick=$('again').onclick=$('restart').onclick=go;$('resume').onclick=resume;$('pause').onclick=pause;$('quit').onclick=$('toHome').onclick=home;
$('next').onclick=()=>{P.track=(P.track+1)%4;store.set('prefs3',P);go()};let setBack='home';const openSet=b=>{setBack=b;paintSet();show(...(b==='home'?['home']:['hud']),'setS')};$('gear').onclick=()=>openSet('home');$('gear2').onclick=()=>openSet('pause');$('setX').onclick=()=>show(...(setBack==='home'?['home']:['hud','pauseS']));
$('mute1').onclick=$('mute2').onclick=()=>Snd.toggle();
$('camB').onclick=()=>{P.cam=(P.cam+1)%3;store.set('prefs3',P);note(['Chase view','Close view','Bonnet view'][P.cam])};
/* full screen and sideways, where the phone allows it */
if(document.documentElement.requestFullscreen&&document.fullscreenEnabled)$('full').classList.remove('hide');
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else{await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape')}}catch(e){}};
[['bL','l'],['bR','r'],['bB','b'],['bN','n']].forEach(([id,k])=>{const b=$(id),up=()=>{b.classList.remove('dn');if(k!=='n')key[k]=0};
 b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}b.classList.add('dn');k==='n'?nitro():key[k]=1});['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,up))});
document.addEventListener('contextmenu',e=>e.preventDefault());
const KM={ArrowLeft:'l',a:'l',A:'l',ArrowRight:'r',d:'r',D:'r',ArrowDown:'b',s:'b',S:'b'};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='m'||e.key==='M')return Snd.toggle();
 if(run==='race'){if(KM[e.key]){key[KM[e.key]]=1;e.preventDefault()}else if(!G.shown&&(e.key===' '||e.key==='ArrowUp'||e.key==='Shift')){e.preventDefault();if(!e.repeat)nitro()}else if(e.key==='c'||e.key==='C')$('camB').click();else if(e.key==='p'||e.key==='P'||e.key==='Escape')pause()}
 else if(run==='pause'&&(e.key==='p'||e.key==='P'||e.key==='Escape'))resume();else if(run==='home'&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))pick(e.key==='ArrowLeft'?-1:1)});
addEventListener('keyup',e=>{if(KM[e.key])key[KM[e.key]]=0});addEventListener('blur',()=>{key.l=key.r=key.b=0});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();if(Snd.ac)Snd.ac.suspend()}else if(Snd.ac)Snd.ac.resume()});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();$('load').textContent='The 3D view stopped. Reload the page to carry on.';show('load')});
Q=clamp(store.get('q',0)|0,0,3);if(Q)sun.castShadow=false;
const ro=new ResizeObserver(()=>{size();if(G){camera(0);draw()}});ro.observe(cv);
size();paintMute();
/* wait briefly for the lettering, which is also painted on signs */
Promise.race([document.fonts?document.fonts.load('40px "Racing Sans One"'):0,new Promise(r=>setTimeout(r,1500))]).catch(()=>{}).then(()=>{home();requestAnimationFrame(frame)});

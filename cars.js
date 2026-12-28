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
const mats={dark:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.2}),glass:new THREE.MeshStandardMaterial({color:'#0b1016',roughness:.04,metalness:.65,envMapIntensity:1.5}),light:new THREE.MeshBasicMaterial({vertexColors:true,color:new THREE.Color(2.2,2.2,2.2)}),
 shad:new THREE.MeshBasicMaterial({map:shadTex,transparent:true,opacity:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4})};
const paints={};
const paint3=c=>paints[c]=paints[c]||new THREE.MeshPhysicalMaterial({vertexColors:true,color:c,metalness:.45,roughness:.36,clearcoat:.8,clearcoatRoughness:.05,envMapIntensity:.8});
const SHAPES={
 hatch:{L:[[2.15,.76,.3,.64,.62],[1.92,.9,.24,.76,.74],[1.62,.96,.24,.88,.77],[1.32,.99,.24,.93,.8],[.98,.96,.24,.91,.84],[.5,.92,.24,.88,.87],[0,.91,.24,.9,.9],[-.8,.94,.24,.94,.92],[-1.35,1,.26,.99,.95],[-1.95,.93,.32,.96,.95],[-2.2,.86,.42,.88,.88]],
  C:[[1.02,.72,.6,.84,.86],[.42,.78,.65,.86,1.36],[-.3,.79,.65,.9,1.49],[-1.25,.76,.61,.92,1.46],[-2.08,.68,.56,.95,1.02]],roof:[.2,-1.55],w:.36,fz:1.32,rz:-1.4,roofWing:1},
 proto:{L:[[2.45,.8,.16,.34,.32],[2.1,.98,.13,.56,.4],[1.72,1.02,.13,.8,.42],[1.4,1.03,.13,.86,.46],[1,1,.13,.78,.54],[.4,.96,.13,.68,.64],[-.3,.97,.13,.74,.72],[-1,1.01,.14,.84,.78],[-1.5,1.03,.16,.88,.74],[-2.1,1,.24,.8,.62],[-2.4,.96,.34,.7,.56]],
  C:[[.95,.5,.36,.58,.6],[.4,.58,.42,.62,.94],[-.2,.58,.4,.66,1.04],[-.9,.5,.32,.7,.94],[-2,.24,.12,.7,.72]],roof:[.15,-1.2],w:.35,fz:1.45,rz:-1.5,wing:1.12,fin:1},
 stock:{L:[[2.42,.88,.16,.7,.68],[2.2,.98,.12,.8,.78],[1.75,1,.12,.86,.82],[1.45,1.02,.12,.9,.84],[1.1,1,.12,.87,.86],[.6,.98,.12,.85,.86],[0,.97,.12,.86,.86],[-.7,.99,.12,.91,.88],[-1.45,1.03,.13,.96,.92],[-2.1,.99,.2,.97,.96],[-2.42,.95,.3,.93,.94]],
  C:[[.78,.78,.62,.84,.86],[.15,.82,.63,.84,1.2],[-.6,.82,.62,.87,1.29],[-1.25,.78,.56,.9,1.2],[-2,.7,.48,.95,.98]],roof:[-.05,-1.3],w:.36,fz:1.45,rz:-1.45,duck:1},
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
 if(s.roofWing){K.box('paint',W,1.36,.04,.42,0,1.5,-1.9,.1);K.box('dark',B,1.3,.1,.05,0,.66,2.2);[-.45,-.15,.15,.45].forEach(x=>{K.add('dark',new THREE.CylinderGeometry(.115,.115,.1,14),'#22252c',x,.8,2.12,Math.PI/2);K.add('light',new THREE.CylinderGeometry(.09,.09,.02,14),'#fff3cf',x,.8,2.18,Math.PI/2)});K.box('dark',B,.24,.09,.3,0,1.53,.1);[1,-1].forEach(q=>K.box('dark',B,.32,.3,.03,q*.84,.28,-1.86))}
 if(s.fin)K.box('paint',W,.03,.42,1.5,0,.98,-1.45);
 if(k==='muscle'){K.box('dark','#f2f3f5',.24,.012,1.5,.2,.925,1.35,.02);K.box('dark','#f2f3f5',.24,.012,1.5,-.2,.925,1.35,.02);K.box('dark',B,.55,.1,.6,0,.95,1.05)}
 return kits[k]={K,w:s.w,fw:.29,rwd:.32,fz:s.fz,rz:s.rz,tr:.875,h:s.w}}
const geoCache={},numMats={};
const numMat=(n,dk)=>numMats[n+dk]=numMats[n+dk]||new THREE.MeshStandardMaterial({map:tex(128,96,x=>{x.fillStyle=dk?'#15171c':'#f6f6f3';x.fillRect(0,0,128,96);x.fillStyle=dk?'#fff':'#15171c';x.font=F(82);x.textAlign='center';x.fillText(n,64,77)}),roughness:.5,polygonOffset:true,polygonOffsetFactor:-2});
function numGeo(k){const P=[],U=[],q=(a,b,c,d)=>{[a,b,c,a,c,d].forEach(p=>P.push(...p));U.push(0,0,1,0,1,1,0,0,1,1,0,1)};
 if(k==='formula'){[1,-1].forEach(s=>q([s*.035,.8,-1.3-s*-.28],[s*.035,.8,-1.3-s*.28],[s*.035,1.06,-1.3-s*.28],[s*.035,1.06,-1.3-s*-.28]));q([.16,.5,1.9],[-.16,.5,1.9],[-.16,.585,1.45],[.16,.585,1.45])}
 else{const s=SHAPES[k],i=s.L.reduce((b,l,j)=>Math.abs(l[0]+.1)<Math.abs(s.L[b][0]+.1)?j:b,0),w=s.L[i][1]+.025;[1,-1].forEach(e=>q([e*w,.32,e*.34-.1],[e*w,.32,-e*.34-.1],[e*w,.78,-e*.34-.1],[e*w,.78,e*.34-.1]))}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.computeVertexNormals();return g}
function makeCar(k,col,ghost,num){const q=carKit(k),o=new THREE.Group(),body=new THREE.Group(),G=geoCache[k]=geoCache[k]||Object.fromEntries(Object.keys(q.K.g).map(m=>[m,q.K.geo(m)]));o.rotation.order='YXZ';o.add(body);
 const gm=ghost&&new THREE.MeshBasicMaterial({color:'#bfe8ff',transparent:true,opacity:.28,depthWrite:false});
 for(const m in G){const e=new THREE.Mesh(G[m],gm||(m==='paint'?paint3(col):mats[m]));e.castShadow=!ghost&&m!=='light';body.add(e)}
if(num!=null&&!ghost&&(k==='formula'||SHAPES[k]))body.add(new THREE.Mesh(geoCache['#'+k]=geoCache['#'+k]||numGeo(k),numMat(num,num%2)));
 const wh=[];[[q.fz,q.fw],[q.rz,q.rwd]].forEach(([z,w],i)=>[1,-1].forEach(s=>{const id=q.w+'/'+w,g=wg[id]=wg[id]||wheelGeo(q.w,w,'#b9bfc9'),p=new THREE.Group(),e=new THREE.Mesh(g,gm||mats.dark);e.castShadow=!ghost;p.position.set(s*q.tr,q.h,z);p.add(e);o.add(p);wh.push([p,e,i])}));
 const len=k==='truck'?8.2:k==='formula'?6.2:5.4;
 if(!ghost){const sh=new THREE.Mesh((geoCache['s'+len]=geoCache['s'+len]||new THREE.PlaneGeometry(3,len)),mats.shad);sh.rotation.x=-Math.PI/2;sh.position.y=.03;o.add(sh)}
 o.userData={body,wh,spin:0,r:q.w};return o}


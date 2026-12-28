/* ---------- particles, glows, skid marks ---------- */
const NP=620,pa={p:new Float32Array(NP*3),c:new Float32Array(NP*4),s:new Float32Array(NP)},pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pa.p,3));pg.setAttribute('col',new THREE.BufferAttribute(pa.c,4));pg.setAttribute('sz',new THREE.BufferAttribute(pa.s,1));
/* premultiplied: alpha 0 adds light, alpha 1 covers */
const pm=new THREE.ShaderMaterial({uniforms:{m:{value:softTex},h:{value:800}},vertexShader:'attribute vec4 col;attribute float sz;varying vec4 c;uniform float h;void main(){c=col;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(sz*h/max(.5,-v.z),h*.5);}',fragmentShader:'varying vec4 c;uniform sampler2D m;void main(){float a=texture2D(m,gl_PointCoord).a;gl_FragColor=vec4(c.rgb*a,c.a*a);}',transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
const pts=new THREE.Points(pg,pm);pts.frustumCulled=false;scene.add(pts);let ps=[],pn=0;
const dot=(x,y,z,s,r,g,b,a)=>{if(pn>=NP)return;pa.p.set([x,y,z],pn*3);pa.c.set([r,g,b,a],pn*4);pa.s[pn++]=s};
function puff(kind,x,y,z,vx=0,vz=0){if(ps.length>230)return;const q=Math.random;kind==='spark'?ps.push({kind,x,y,z,vx:vx+(q()-.5)*9,vy:2+q()*5,vz:vz+(q()-.5)*9,t:.5,T:.5,s:.14}):ps.push({kind,x,y,z,vx:vx+(q()-.5)*1.5,vy:.6+q(),vz:vz+(q()-.5)*1.5,t:1,T:1,s:kind==='spray'?.8:1.1})}
const SK=420,sg=new THREE.BufferGeometry(),sp3=new Float32Array(SK*18);sg.setAttribute('position',new THREE.BufferAttribute(sp3,3));const skid=new THREE.Mesh(sg,new THREE.MeshBasicMaterial({color:'#08080a',transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,side:THREE.DoubleSide}));skid.frustumCulled=false;scene.add(skid);let sk=0;
function mark(a,b,w){const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,nx=-dz/l*w,nz=dx/l*w,y=.035;sp3.set([a.x+nx,a.y+y,a.z+nz,a.x-nx,a.y+y,a.z-nz,b.x+nx,b.y+y,b.z+nz,b.x+nx,b.y+y,b.z+nz,a.x-nx,a.y+y,a.z-nz,b.x-nx,b.y+y,b.z-nz],sk*18);sk=(sk+1)%SK;sg.attributes.position.needsUpdate=true}


/* rain streaks that wrap round the camera */
const RN=900,rg=new THREE.BufferGeometry(),rp=new Float32Array(RN*6),rs=Array.from({length:RN},()=>[Math.random()*30,Math.random()*16,Math.random()*30,.7+Math.random()*.6]);rg.setAttribute('position',new THREE.BufferAttribute(rp,3));
const rainM=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:'#c4d2e2',transparent:true,opacity:.34,depthWrite:false}));rainM.frustumCulled=false;rainM.visible=false;scene.add(rainM);
function rainStep(dt,vx,vz){const k=env.rain;rainM.visible=k>0&&!inTunnel();if(!rainM.visible)return;const c=cam.position,n=RN*k|0,l=.035,m=(a,b)=>((a%b)+b)%b;for(let i=0;i<n;i++){const q=rs[i];q[1]-=26*q[3]*dt;const x=c.x-15+m(q[0]-c.x,30),y=c.y-5+m(q[1]-c.y,16),z=c.z-15+m(q[2]-c.z,30);rp.set([x,y,z,x-vx*l*.6,y+26*q[3]*l,z-vz*l*.6],i*6)}rg.setDrawRange(0,n*2);rg.attributes.position.needsUpdate=true}
const flk=Array.from({length:300},()=>[Math.random()*36,Math.random()*16,Math.random()*36,.03+Math.random()*.05]);
function snowStep(dt){if(!env.snow)return;const c=cam.position,m=(a,b)=>((a%b)+b)%b;for(const f of flk){f[1]-=2.6*dt;f[0]+=1.5*dt;dot(c.x-18+m(f[0]-c.x,36),c.y-6+m(f[1]-c.y,16),c.z-18+m(f[2]-c.z,36),f[3]*2.4,.8*sunUp(),.84*sunUp(),.9*sunUp(),.85)}}
const sunUp=()=>env.night?.35:1;

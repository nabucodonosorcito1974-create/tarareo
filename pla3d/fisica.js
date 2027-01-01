// Física i efectes de les armes: partícules a la GPU (fum, foc, espurnes), coets amb motor i guiatge, i animació dels cops.
import * as THREE from 'three';
import {obra} from './eines.js';
const R=Math.random,V=(x,y,z)=>new THREE.Vector3(x,y,z);
// ---------- Partícules: la CPU només les crea; el moviment es calcula al shader
function nuvol(scene,N,ad){const g=new THREE.BufferGeometry(),at=(n,k)=>{const a=new THREE.BufferAttribute(new Float32Array(N*k),k);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a};const P=at('position',3),W=at('aV',3),T=at('aT',4),C=at('aC',4),K=at('aK',3);for(let i=0;i<N;i++)T.setXYZW(i,-99,.01,0,0);
 const U={uT:{value:0},uH:{value:800},uL:{value:1}},m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:ad?THREE.AdditiveBlending:THREE.NormalBlending,
  vertexShader:`attribute vec3 aV,aK;attribute vec4 aT,aC;uniform float uT,uH;varying vec4 vC;varying float vS,vK;void main(){float t=uT-aT.x,k=t/aT.y;if(k<0.||k>=1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}float d=aK.y,q=d>.01?(1.-exp(-d*t))/d:t;vec3 p=position+aV*q;p.y+=.5*aK.x*t*t;p.x+=.22*t*t*step(aK.x,.0001)*step(-.0001,aK.x);vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float s=mix(aT.z,aT.w,pow(k,.55));gl_PointSize=min(700.,s*projectionMatrix[1][1]*uH*.5/max(.3,-mv.z));float calor=exp(-t*aK.z);vC=vec4(mix(aC.rgb,vec3(1.,.52,.16)*1.6,aK.z>0.?calor:0.),aC.a*(1.-k)*smoothstep(0.,.05,k)*smoothstep(.5,2.2,-mv.z));vS=aT.x*37.3;vK=k;}`,
  fragmentShader:`varying vec4 vC;varying float vS,vK;uniform float uL;float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;${ad?'float a=pow(1.-r,1.6);gl_FragColor=vec4(vC.rgb*2.2,vC.a*a);':'vec2 w=q*1.7+vS;float f=n(w)*.6+n(w*2.3+vK)*.4,a=smoothstep(1.,.25,r+(f-.5)*.75);float l=.72+.34*(-q.y*.6+f*.5);gl_FragColor=vec4(vC.rgb*l*uL,vC.a*a);'}
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});const o=new THREE.Points(g,m);o.frustumCulled=false;o.renderOrder=ad?9:8;o.visible=false;scene.add(o);let i=0,a=0,b=0,fi=-1;const c=new THREE.Color();
 return{U,o,mes(x,y,z,v){const j=i++%N;P.setXYZ(j,x,y,z);W.setXYZ(j,v.vx||0,v.vy||0,v.vz||0);T.setXYZW(j,U.uT.value,v.l||1,v.a??.2,v.b??1);c.set(v.c||'#fff');C.setXYZW(j,c.r,c.g,c.b,v.o??.7);K.setXYZ(j,v.g||0,v.f||0,v.q||0);b++;fi=Math.max(fi,U.uT.value+(v.l||1))},
 tick(dt,H,L){U.uT.value+=dt;U.uH.value=H;U.uL.value=L;o.visible=U.uT.value<fi;if(b){for(const q of[P,W,T,C,K]){q.clearUpdateRanges();if(b<N){const s=(i-b)%N;if(s+b<=N)q.addUpdateRange(s*q.itemSize,b*q.itemSize);else{q.addUpdateRange(s*q.itemSize,(N-s)*q.itemSize);q.addUpdateRange(0,(s+b-N)*q.itemSize)}}q.needsUpdate=true}b=0}}}}
// ---------- Projectils
const VE='#56633c',NE='#1b1d1f',FE='#8d9396',GR='#a8792c';
const MOD={bazooka:k=>{k.c(.03,.03,.34,0,0,.02,VE);k.c(.001,.032,.14,0,0,-.22,GR);k.c(.033,.033,.03,0,0,-.14,NE);k.c(.018,.018,.16,0,0,.25,FE);for(let i=0;i<4;i++){const a=i*Math.PI/2+.78;k.b(.004,.07,.13,Math.cos(a)*.045,Math.sin(a)*.045,.27,FE,0,0,a-Math.PI/2)}},
 rpg:k=>{k.c(.001,.045,.17,0,0,-.33,VE);k.c(.045,.02,.13,0,0,-.18,VE);k.c(.019,.019,.42,0,0,.06,FE);k.c(.012,.012,.25,0,0,.38,NE);for(let i=0;i<4;i++){const a=i*Math.PI/2;k.b(.003,.11,.045,Math.cos(a)*.065,Math.sin(a)*.065,.44,FE,0,0,a-Math.PI/2)}},
 javelin:k=>{k.c(.062,.062,.86,0,0,.04,'#3c4232');k.c(.03,.062,.1,0,0,-.44,NE);k.s(.034,0,0,-.49,'#7a4a8a');for(let i=0;i<8;i++){const a=i*Math.PI/4;k.b(.004,.075,.11,Math.cos(a)*.095,Math.sin(a)*.095,.02,NE,0,0,a-Math.PI/2)}for(let i=0;i<4;i++){const a=i*Math.PI/2+.39;k.b(.004,.12,.08,Math.cos(a)*.115,Math.sin(a)*.115,.42,NE,0,0,a-Math.PI/2)}},
 granades:k=>{k.c(.02,.02,.06,0,0,.02,FE);k.s(.02,0,0,-.015,GR,1,1,1.6)}},GM={};
export const geoCoet=k=>GM[k]||=(o=>{MOD[k](o);return o.f()})(obra());
const gir=(d,w,mx)=>{const a=d.angleTo(w);if(a<1e-4)return d;const k=Math.min(1,mx/a),s=Math.sin(a);if(s<1e-3){d.x+=.02;return d.normalize()}const p=Math.sin((1-k)*a)/s,q=Math.sin(k*a)/s;return d.set(d.x*p+w.x*q,d.y*p+w.y*q,d.z*p+w.z*q).normalize()};
export function fisica({scene,canvas,mob,mat,halo,ground,raig,so}){
 const fum=nuvol(scene,mob?700:1800,false),foc=nuvol(scene,mob?400:900,true),CO=[];let sun=null;
 // flama del motor: dos cons que tremolen
 const fC=(r,l,c,o)=>{const g=new THREE.ConeGeometry(r,l,12,1,true).rotateX(Math.PI/2).translate(0,0,l/2);return new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}))};
 const esp=(p,n,v,d,c='#ffb347')=>{for(let i=0;i<n;i++){const a=R()*6.28,u=R()*2-1,w=Math.sqrt(1-u*u),s=v*(.3+R());foc.mes(p.x,p.y,p.z,{vx:w*Math.cos(a)*s+(d?d.x*v:0),vy:u*s*.7+v*.35+(d?d.y*v:0),vz:w*Math.sin(a)*s+(d?d.z*v:0),l:.25+R()*.55,a:.05,b:.015,c,o:1,g:-9.8,f:.6})}};
 // rebuf pel darrere del tub i flamarada a la boca
 const rebuf=(p,d,f=1)=>{for(let i=0;i<26*f;i++){const s=5+R()*13;fum.mes(p.x,p.y,p.z,{vx:-d.x*s+(R()-.5)*3.5,vy:-d.y*s+(R()-.5)*2.5,vz:-d.z*s+(R()-.5)*3.5,l:.9+R()*1.3,a:.18,b:1.5+R()*1.3,c:i%3?'#d9d3c8':'#b5aa98',o:.5,f:3.2,q:9})}for(let i=0;i<10*f;i++){const s=7+R()*9;foc.mes(p.x,p.y,p.z,{vx:-d.x*s+(R()-.5)*3,vy:-d.y*s+(R()-.5)*3,vz:-d.z*s+(R()-.5)*3,l:.1+R()*.12,a:.5,b:.9,c:'#ff9a3a',o:.9,f:3})}const gy=ground(p.x,p.z);for(let i=0;i<12*f;i++){const a=R()*6.28,s=1.5+R()*3;fum.mes(p.x-d.x*1.2,gy+.12,p.z-d.z*1.2,{vx:Math.cos(a)*s-d.x*2,vy:.3+R()*.5,vz:Math.sin(a)*s-d.z*2,l:1+R()*1.2,a:.3,b:1.6,c:'#bfae92',o:.35,f:2.4})}};
 const ences=c=>{c.mot=1;c.g.userData.fl.visible=true;so.coet(c.k=='javelin'?2.6:1.5,c.k=='javelin'?.3:.24);for(let i=0;i<12;i++){const s=3+R()*6;fum.mes(c.p.x,c.p.y,c.p.z,{vx:-c.d.x*s+(R()-.5)*3,vy:-c.d.y*s+(R()-.5)*3,vz:-c.d.z*s+(R()-.5)*3,l:1+R(),a:.25,b:1.5,c:'#e4dfd6',o:.6,f:2.6,q:7});foc.mes(c.p.x,c.p.y,c.p.z,{vx:(R()-.5)*3,vy:(R()-.5)*3,vz:(R()-.5)*3,l:.13,a:1.1,b:.3,c:'#ffc46a',o:.8})}};
 // k: arma; p: boca; d: direcció del tub; to: punt apuntat; seg(): posició de l'objectiu si es mou
 const llanca=(k,E,p,d,to,seg)=>{const g=new THREE.Group(),m=new THREE.Mesh(geoCoet(k),mat),fl=new THREE.Group(),s=new THREE.Sprite(halo);m.castShadow=true;m.scale.setScalar(k=='javelin'?1.1:1.35);const q=k=='javelin'?1.25:1;fl.add(fC(.075*q,1.5*q,0xff7a1e,.55),fC(.045*q,.85*q,0xffd27a,.9),fC(.022*q,.42*q,0xffffff,1));s.scale.setScalar(2.4*q);fl.add(s);fl.position.z=k=='javelin'?.5:.42;fl.visible=false;g.add(m,fl);g.userData.fl=fl;scene.add(g);
  const L=p.distanceTo(to),c={g,m,k,E,p:p.clone(),d:to.clone().sub(p).normalize(),to:to.clone(),seg,o:p.clone(),t:0,L,v:0,mot:0,st:0,rot:0,ac:0,w:R()*6};
  if(E.dalt){const h=V(to.x-p.x,0,to.z-p.z).normalize();c.h=h;c.H=Math.min(42,8+L*.55);c.vel=h.clone().multiplyScalar(7.5).setY(5.6);c.d.copy(c.vel).normalize();rebuf(p,d,.45)}
  else if(E.g){const v=E.v,dx=Math.hypot(to.x-p.x,to.z-p.z),dy=to.y-p.y,G=9.8,D=v**4-G*(G*dx*dx+2*dy*v*v),a=D>0?Math.atan2(v*v-Math.sqrt(D),G*dx):.7;const h=V(to.x-p.x,0,to.z-p.z).normalize();c.vel=h.multiplyScalar(v*Math.cos(a)).setY(v*Math.sin(a));for(let i=0;i<7;i++)fum.mes(p.x,p.y,p.z,{vx:d.x*(2+R()*5)+(R()-.5),vy:d.y*3+(R()-.5),vz:d.z*(2+R()*5)+(R()-.5),l:.8,a:.1,b:.8,c:'#d5d0c6',o:.5,f:3})}
  else{c.v=k=='rpg'?15:13;rebuf(p,d)}
  CO.push(c);return c};
 const A_=V(),B_=V();
 const pas=(c,dt,fi)=>{c.t+=dt;A_.copy(c.p);const E=c.E;if(c.seg){const q=c.seg();if(q)c.to.copy(q)}
  if(E.dalt){if(c.st==0){c.vel.y-=9.8*dt;c.p.addScaledVector(c.vel,dt);B_.copy(c.h).multiplyScalar(.8).setY(1).normalize();gir(c.d,B_,dt*1.1);if(c.t>.52){c.st=1;c.v=7;ences(c)}}
   else{c.v=Math.min(c.st==2?58:44,c.v+62*dt);const x=(c.p.x-c.o.x)*c.h.x+(c.p.z-c.o.z)*c.h.z;if(c.st==1){B_.copy(c.o).addScaledVector(c.h,c.L*.42);B_.y=c.o.y+c.H;B_.sub(c.p).normalize();if(c.p.y>c.o.y+c.H*.86||x>c.L*.4||c.t>2.4)c.st=2}if(c.st==2){B_.copy(c.to).sub(c.p).normalize();c.ac+=dt}gir(c.d,B_,dt*(c.st==1?3.6:3.4+c.ac*5));c.p.addScaledVector(c.d,c.v*dt)}}
  else if(E.g){c.vel.y-=9.8*dt;c.p.addScaledVector(c.vel,dt);c.d.copy(c.vel).normalize()}
  else{if(!c.mot&&c.t>(c.k=='rpg'?.17:.05))ences(c);if(c.mot)c.v=Math.min(E.v,c.v+(c.k=='rpg'?88:70)*dt);else c.p.y-=.25*dt;if(c.mot&&c.L>4){B_.copy(c.to).sub(c.p);if(B_.dot(c.d)>1)gir(c.d,B_.normalize(),dt*.8)}c.p.addScaledVector(c.d,c.v*dt)}
  B_.copy(c.p).sub(A_);const s=B_.length();if(s<1e-5)return false;B_.divideScalar(s);
  // estela: bafarades repartides al llarg del tram perquè no quedin forats
  const n=c.mot?Math.max(1,Math.ceil(s/(mob?.9:.42))):E.g&&R()<.7?1:0;for(let i=0;i<n;i++){const u=(i+R())/n,x=A_.x+(c.p.x-A_.x)*u-c.d.x*.55,y=A_.y+(c.p.y-A_.y)*u-c.d.y*.55,z=A_.z+(c.p.z-A_.z)*u-c.d.z*.55,w=c.mot?1:.25;fum.mes(x,y,z,{vx:(R()-.5)*.9-c.d.x*4*w,vy:(R()-.5)*.9+.25,vz:(R()-.5)*.9-c.d.z*4*w,l:(1.5+R()*1.7)*(c.mot?1:.4),a:.13,b:c.mot?1.15+R()*.7:.3,c:R()<.5?'#e9e5dd':'#cfc9be',o:c.mot?.5:.25,f:2.4,q:c.mot?11:0})}
  if(c.mot&&R()<.8)foc.mes(c.p.x-c.d.x*.7,c.p.y-c.d.y*.7,c.p.z-c.d.z*.7,{vx:-c.d.x*9+(R()-.5)*4,vy:-c.d.y*9+(R()-.5)*4,vz:-c.d.z*9+(R()-.5)*4,l:.3,a:.07,b:.02,c:'#ffb050',o:1,g:-6});
  if(E.dalt&&c.st==2&&c.p.distanceTo(c.to)<Math.max(1.1,s*1.2)){fi(c,null,B_.clone());return true}
  const r=c.t>.04?raig(A_,B_,s+.25):{k:''};if(r.k||c.t>9){fi(c,r.k?r:{k:'terra',pt:c.p.clone()},B_.clone());return true}
  return false};
 const llest=c=>{scene.remove(c.g);const i=CO.indexOf(c);if(i>=0)CO.splice(i,1);for(const o of c.g.userData.fl.children)if(o.isMesh){o.geometry.dispose();o.material.dispose()}};
 const tick=(dt,fi)=>{for(const c of[...CO]){const n=Math.max(1,Math.ceil(dt/.017));let f=false;for(let i=0;i<n&&!f;i++)f=pas(c,dt/n,fi);if(f){llest(c);continue}c.rot+=dt*(c.k=='rpg'?15:c.k=='bazooka'?9:c.k=='granades'?22:1.5);const w=c.mot&&!c.E.dalt?Math.min(.05,c.t*.05):0;c.g.position.copy(c.p);c.g.position.y+=Math.sin(c.t*19+c.w)*w;c.g.position.x+=Math.cos(c.t*16+c.w)*w*c.d.z;B_.copy(c.p).sub(c.d);c.g.up.set(0,1,0);if(Math.abs(c.d.y)>.97)c.g.up.set(c.h?.x||1,0,c.h?.z||0);c.g.lookAt(B_);c.m.rotation.z=c.rot;const fl=c.g.userData.fl;if(c.mot){const k=.75+R()*.5;fl.scale.set(.85+R()*.3,.85+R()*.3,k*Math.min(1.5,.6+c.v/40))}}
  sun||=scene.getObjectByProperty('isDirectionalLight',true);const H=canvas.height,L=sun?Math.min(1,.12+sun.intensity/3.2):1;fum.tick(dt,H,L);foc.tick(dt,H,1)};
 // explosió: llampec, bola de foc que s'enfosqueix, columna de fum, espurnes i ona de pols arran de terra
 const esclat=(p,r)=>{for(let i=0;i<4;i++)foc.mes(p.x,p.y,p.z,{l:.16,a:r*3.4,b:r*1.5,c:'#fff0c8',o:1});const n=mob?.5:1;for(let i=0;i<34*n;i++){const a=R()*6.28,u=R(),w=Math.sqrt(1-u*u),s=r*(2+R()*5);foc.mes(p.x,p.y,p.z,{vx:w*Math.cos(a)*s,vy:u*s*.9+1,vz:w*Math.sin(a)*s,l:.3+R()*.45,a:r*.5,b:r*(1+R()*.6),c:i%3?'#ff8426':'#ffc24a',o:.75,f:4.5})}
  for(let i=0;i<46*n;i++){const a=R()*6.28,u=R(),w=Math.sqrt(1-u*u),s=r*(1+R()*3.6);fum.mes(p.x+(R()-.5)*r*.6,p.y+R()*r*.4,p.z+(R()-.5)*r*.6,{vx:w*Math.cos(a)*s,vy:u*s+1.4+R()*2.2,vz:w*Math.sin(a)*s,l:2.4+R()*3.4,a:r*.55,b:r*(1.9+R()*1.5),c:['#3b3632','#4f4842','#6d645a','#8b8073'][i%4],o:.62,f:2.1,q:3.5})}
  const gy=ground(p.x,p.z);if(p.y-gy<4)for(let i=0;i<30*n;i++){const a=i/30*6.28*(1/n)+R()*.2,s=r*(5+R()*3);fum.mes(p.x+Math.cos(a)*r*.4,gy+.2,p.z+Math.sin(a)*r*.4,{vx:Math.cos(a)*s,vy:.4+R()*.6,vz:Math.sin(a)*s,l:1.4+R()*1.2,a:r*.3,b:r*1.2,c:'#c2b394',o:.42,f:2.8})}
  esp(p,mob?24:60,r*5.5)};
 return{CO,llanca,tick,esclat,esp,rebuf,fum:fum.mes,foc:foc.mes}}
// ---------- Cops: fotogrames clau. a: angle del mànec (0 endavant, 90 amunt, 150 darrere el cap); p: pla del cop (0 vertical, -80 de costat)
// [t, corba, a, p, x, y, z, mà dreta, mà esquerra, gir del tors, flexió, ajupir, pas]
const REP=[62,-28,-.04,1.02,-.28,-.34,.12,0,.04,.02,0],RPU=[14,0,.2,1.02,-.12,.12,-.38,.1,.04,.02,0];
const CL={alt:[[0,0,...REP],[.3,1,138,-24,.07,1.56,-.22,-.32,.12,.42,-.16,.03,.45],[.39,1,156,-20,.06,1.64,-.24,-.28,.12,.38,-.2,.01,.6],[.5,2,-8,-5,.01,1.1,-.5,-.05,.13,-.22,.4,.15,1]],
 lat:[[0,0,...REP],[.3,1,118,-76,.2,1.22,-.16,-.32,.12,.8,.02,.08,.45],[.38,1,126,-78,.22,1.24,-.12,-.28,.12,.88,0,.08,.55],[.5,2,-2,-84,.03,1.06,-.5,-.07,.13,-.3,.2,.14,1]],
 punxa:[[0,0,...RPU],[.3,1,10,0,.24,1.06,.1,.12,-.36,.5,-.04,.06,.35],[.36,1,8,0,.25,1.06,.13,.12,-.36,.55,-.05,.06,.45],[.48,2,2,0,.1,1.12,-.46,.13,-.34,-.3,.34,.13,1]]};
const SEG={alt:[-58,-2,-.02,.92,-.42,-.02,.13,-.3,.6,.22,1],lat:[-82,-84,-.24,1.1,-.34,-.1,.13,-.85,.16,.12,1],punxa:[2,0,.06,1.1,-.58,.13,-.34,-.4,.42,.14,1]},REB={alt:[22,-10,.03,1.2,-.42,-.1,.12,-.05,.22,.08,.9],lat:[30,-80,.1,1.12,-.4,-.12,.12,.05,.12,.08,.9],punxa:[6,0,.14,1.08,-.26,.12,-.36,0,.18,.08,.9]};
const ES=[u=>u,u=>u*u*(3-2*u),u=>u**2.3,u=>1-(1-u)**2.2];
export const TIPUS={aixada:['alt'],forca:['punxa'],destral:['alt','lat'],dalla:['lat'],pala:['punxa','alt'],maca:['alt','lat']};
export const IMP=.5;
// postura a l'instant t (0..1). toca: si el cop ha trobat resistència; el rebot és diferent
export function postura(tipus,t,toca){const K=CL[tipus].slice(),rep=tipus=='punxa'?RPU:REP;if(toca)K.push([.56,0,...CL[tipus][3].slice(2)],[.68,3,...REB[tipus]],[1,1,...rep]);else K.push([.62,3,...SEG[tipus]],[.7,0,...SEG[tipus]],[1,1,...rep]);let i=1;while(i<K.length-1&&t>K[i][0])i++;const a=K[i-1],b=K[i],u=ES[b[1]](Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0]))));return b.slice(2).map((v,j)=>a[j+2]+(v-a[j+2])*u)}

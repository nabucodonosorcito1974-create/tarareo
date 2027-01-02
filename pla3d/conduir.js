// Agafar cotxes, motos i vehicles en marxa, i conduir-los: model de bicicleta amb adherència lateral, fre de mà i xocs.
import * as THREE from 'three';
import {segueix} from './tractor.js';
const ang=a=>Math.atan2(Math.sin(a),Math.cos(a)),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
export function conduir({A,scene,pos,solid,wall,hit,ground,so,DE,actor}){
const W=A.world,F={};let V=null,idle=9,cam0=0;const fug=[],q2=new THREE.Quaternion(),eu=new THREE.Euler(),Z=new THREE.Vector3();
addEventListener('mousemove',e=>{if(V&&Math.abs(e.movementX)>1)idle=0});
// vehicle que es pot agafar des d'on ets
F.prop=()=>{let b=null,bd=9;for(const p of W.cars){if((p.dm||0)>=5)continue;const E=p.t==6?{a:.4,l:1}:{a:.95,l:2.1},dx=pos.x-p.x,dz=pos.z-p.z,s=Math.sin(p.a),c=Math.cos(p.a),u=Math.max(0,Math.abs(dx*s+dz*c)-E.l),v=Math.max(0,Math.abs(dx*c-dz*s)-E.a),d=Math.hypot(u,v);if(d<1.25&&d<bd){bd=d;b={p,moto:p.t==6}}}
 for(const e of W.extra){const d=Math.hypot(e.x-pos.x,e.z-pos.z);if(!e.drv&&d<3.9&&d-2<bd){bd=d-2;b={e}}}
 for(const m of W.mov)if(m.ok&&m.g.visible){const d=Math.hypot(m.g.position.x-pos.x,m.g.position.z-pos.z);if(d<3.9&&d-2<bd){bd=d-2;b={m}}}return b};
const COT=()=>['m13','f04','m11','f09'][Math.random()*4|0];
F.puja=b=>{let p=b.p,g,wh=[],r0=.31,E={L:b.moto?2:4.1,W:b.moto?.4:.9,ax:b.moto?1.35:2.5,v:b.moto?40:37,ac:b.moto?8.5:6.2};const robat=!!b.m;
 if(b.m){const m=b.m;if(m.cond){m.cond.visible=false}const x=m.g.position.x,z=m.g.position.z,a=m.a,i=W.mov.indexOf(m);if(m.t!==undefined){p=W.posa(x,z,a,m.t,m.c);m.s=Math.random()*m.r.L;m.jump=1;m.v=0;m.g.visible=false}else{W.mov.splice(i,1);g=m.g;p={x,z,a,t:9,g,mo:m,rem:m.rem};E={L:4.4,W:1.25,ax:2.3,v:11,ac:2.6}}
  // el conductor surt corrent
  const d=actor(COT());d.g.position.set(x+Math.cos(a)*1.7,ground(x,z)+.07,z-Math.sin(a)*1.7);fug.push({d,a:a+Math.PI/2+.5,t:0})}
 if(b.e){p=b.e;g=p.g;E={L:4.4,W:1.25,ax:2.3,v:11,ac:2.6};W.extra.splice(W.extra.indexOf(p),1)}if(!g){const m=W.own(p);if(!m)return false;g=m.g;wh=m.wh||[];r0=m.E?.r||.31}p.drv=1;
 V={p,g,wh,r0,E,moto:!!b.moto,x:p.x,z:p.z,a:p.a,vx:0,vz:0,u:0,st:0,y:g.position.y,pt:0,rl:0,q:g.quaternion.clone(),xoc:0};idle=9;cam0=A.yaw;so.vidre(b.moto);so.motor(true,b.moto?'moto':p.t==9?'tractor':'cotxe');W.por=4;return true};
F.baixa=(forca)=>{if(!V)return true;if(!forca&&Math.abs(V.u)>5)return false;V.cab?.removeFromParent();V.g.userData.dins?.(false);const s=Math.sin(V.a),c=Math.cos(V.a),k=V.E.W+.75;let ok=null;for(const[u,v]of[[.2,k],[.2,-k],[-V.E.L/2-.9,0],[V.E.L/2+.9,0],[-1,k+.5],[-1,-k-.5]]){const x=V.x+s*u+c*v,z=V.z+c*u-s*v;if(!solid(x,z)){ok=[x,z];break}}ok||=[V.x,V.z];const p=V.p;p.drv=0;p.x=V.x;p.z=V.z;p.a=V.a;W.recol?.(p);pos.x=ok[0];pos.z=ok[1];if(p.t==9){W.extra.push(p)}so.motor(false);const h=V.a+Math.PI;V=null;return{h}};
const cant=(x,z,a,E)=>{const s=Math.sin(a),c=Math.cos(a),o=[];for(const u of[-E.L/2,-E.L/4,0,E.L/4,E.L/2])for(const v of E.W<.5?[0]:[-E.W,0,E.W])o.push([x+s*u+c*v,z+c*u-s*v,u,v]);return o};
F.tick=(dt,f,t,fre)=>{for(const q of[...fug]){if(q.ko){fug.splice(fug.indexOf(q),1);continue}q.t+=dt;const g=q.d.g,sp=q.t<.5?0:4.2;if(sp){for(const k of[0,.6,-.6,1.2,-1.2,2.2]){const x=g.position.x-Math.sin(q.a+k)*sp*dt*3,z=g.position.z-Math.cos(q.a+k)*sp*dt*3;if(!solid(x,z)){q.a+=k*.3;break}}g.position.x-=Math.sin(q.a)*sp*dt;g.position.z-=Math.cos(q.a)*sp*dt;g.position.y=ground(g.position.x,g.position.z)+.07}if(!q.ko){g.rotation.y=q.a;q.d.update(dt,sp,'')}if(q.t>11){q.d.dispose();fug.splice(fug.indexOf(q),1)}}
 if(!V)return;const E=V.E,n=Math.max(1,Math.ceil(dt/.025),Math.ceil(Math.hypot(V.vx,V.vz)*dt/.25)),h=dt/n;const mort=(V.p.dm||0)>=5;if(mort)f=0;
 for(let i=0;i<n;i++){const s=Math.sin(V.a),c=Math.cos(V.a);let u=V.vx*s+V.vz*c,w=V.vx*c-V.vz*s;const av=Math.abs(u);V.st+=(t*cl(.62-av*.0155,.07,.62)-V.st)*Math.min(1,h*(t?5:8));
  if(f>0)u+=(u<-.3?12:E.ac*Math.max(0,1-(u/E.v)**2)*(u<3?.8:1))*f*h;else if(f<0)u+=(u>.3?-12.5:u>-7?-4:0)*-f*h;u-=Math.sign(u)*Math.min(Math.abs(u),(f?0:1.1)*h+.0012*u*u*h);if(fre)u-=Math.sign(u)*Math.min(Math.abs(u),7*h);
  const gr=fre?1.5:V.moto?11:8.5-Math.min(4,av*.13);w*=Math.exp(-gr*h);let yr=u/E.ax*Math.tan(V.st);yr=cl(yr,-(fre?2.6:1.9),fre?2.6:1.9);V.a=ang(V.a-yr*h);V.yr=yr;V.w=w;
  // la velocitat es conserva en món: en girar queda un resta lateral que l'adherència va matant
  V.vx=s*u+c*w;V.vz=c*u-s*w;const X=V.x+V.vx*h,Zz=V.z+V.vz*h;let x=null;
  for(const k of cant(X,Zz,V.a,E)){const[a,b,ku,kv]=k;const ox=V.x+(a-X),oz=V.z+(b-Zz);if(solid(a,b)&&!solid(ox,oz)||wall(a,b,ox,oz)||Math.abs(a)>612||Math.abs(b)>612){x={k,p:null};break}const o=W.qui(a,b,V.p);if(o&&W.qui(ox,oz,V.p)!=o){x={k,p:o};break}}
  if(x){const sp=Math.hypot(V.vx,V.vz),pt=new THREE.Vector3(x.k[0],V.y+.6,x.k[1]),d=new THREE.Vector3(V.vx,0,V.vz).normalize();if(V.xoc<=0&&sp>2.5){V.xoc=.35;so.xoc(Math.min(1,sp/18));A.xoc?.(sp);const D=DE();if(sp>5){D.cotxe(x.p?x.p:V.p,pt,x.p?sp*.13:sp*.085,d);if(x.p&&!V.moto)D.cotxe(V.p,pt,sp*.05,d.clone().negate());if(!x.p&&sp>11&&!V.moto)D.paret(pt,d,Math.min(.9,sp*.03),sp*.02,sp*.16);D.pols(pt.x,pt.y,pt.z,.5,3)}}
   // rellisca si el cop és de costat; rebot si és de cara
   const fr=Math.abs(x.k[2])>E.L*.4?1:.4;u*=-.22*fr+(1-fr)*.8;V.vx=Math.sin(V.a)*u;V.vz=Math.cos(V.a)*u;const lx=Math.sin(V.a)*x.k[2]+Math.cos(V.a)*x.k[3],lz=Math.cos(V.a)*x.k[2]-Math.sin(V.a)*x.k[3],l=Math.hypot(lx,lz)||1,nx=V.x-lx/l*.05,nz=V.z-lz/l*.05;if(!solid(nx,nz)){V.x=nx;V.z=nz}V.a=ang(V.a+x.k[3]*Math.sign(x.k[2])*-.02)}
  else{V.x=X;V.z=Zz}V.u=u}
 V.xoc-=dt;const p=V.p;p.x=V.x;p.z=V.z;p.a=V.a;const o=W.seat(V.x,V.z,V.a,{}),ac=(V.u-(V.u0??V.u))/Math.max(.004,dt);V.u0=V.u;V.pt+=(cl(-ac*.006,-.055,.055)-V.pt)*Math.min(1,dt*6);const la=V.moto?cl((V.yr||0)*V.u*.075,-.72,.72):cl(-(V.yr||0)*V.u*.009,-.075,.075);V.rl+=(la-V.rl)*Math.min(1,dt*6);
 {const gv=(o.y-(V.gy??o.y))/Math.max(.004,dt);V.gy=o.y;if(!V.air){const ve=V.vy??0;if(Math.abs(V.u)>6&&ve>.5&&gv<ve-9.8*dt-1.1){V.air=true;V.vy=Math.min(5,ve)}else{V.vy=ve+(cl(gv,-6,6)-ve)*Math.min(1,dt*12);V.y+=(o.y-V.y)*Math.min(1,dt*16);V.q.slerp(o.q,Math.min(1,dt*14))}}else{V.vy-=9.8*dt;V.y+=V.vy*dt;if(V.y<=o.y){V.y=o.y;V.air=false;if(V.vy<-2){so.xoc(Math.min(.8,-V.vy*.09));A.xoc?.(-V.vy*1.5);V.pt+=.05}V.vy=0}}}if(!p.fx){V.g.position.set(V.x,V.y,V.z);V.g.quaternion.copy(V.q).multiply(q2.setFromEuler(eu.set(V.pt,0,V.rl)))}p.y=V.y;p.q=V.q;V.g.visible=true;
 if(V.p.rem)segueix(V.p.rem,V,W,dt);V.g.userData.roda?.(V.u*dt,-V.st);V.g.userData.posa?.(V,Math.max(0,f));if(V.cab)V.cab.userData.posa(V,Math.max(0,f));
 for(const w of V.wh){w.rotation.order='YXZ';w.rotation.x+=V.u*dt/V.r0;if(w.position.z>0)w.rotation.y=-V.st}
 // fum de goma quan derrapa
 if((Math.abs(V.w||0)>2.4||fre&&Math.abs(V.u)>6)&&Math.random()<dt*30)A.fum?.(V.x-Math.sin(V.a)*1.3+(Math.random()-.5)*1.4,ground(V.x,V.z)+.15,V.z-Math.cos(V.a)*1.3+(Math.random()-.5)*1.4);
 W.aparta?.(V.x,V.z,V.a,V.u,dt);if(Math.abs(V.u)>9)W.por=Math.max(W.por,1.2);so.rpm(Math.abs(V.u)/E.v,Math.abs(f)>.05?Math.abs(f):0,V.moto,dt,V.u);so.derrapa?.(Math.abs(V.u)>3||Math.abs(V.w||0)>2?Math.max(0,(Math.abs(V.w||0)-1.6)*.3,fre&&Math.abs(V.u)>5?.7:0,f<0&&V.u>11?.45:0):0);F.cop?.(V);
 pos.x=V.x;pos.z=V.z;idle+=dt;if(F.dins){A.yaw+=ang(V.a-(V.a0??V.a));V.a0=V.a;if(idle>1.4){A.yaw+=ang(V.a+Math.PI-A.yaw)*Math.min(1,dt*3);A.pitch+=-A.pitch*Math.min(1,dt*2.5)}return}V.a0=undefined;if(idle>1.1&&Math.abs(V.u)>1)A.yaw+=ang(V.a+(V.u<-1.5?0:Math.PI)-A.yaw)*Math.min(1,dt*3.2);A.pitch+=idle>1.1?(-.24-A.pitch)*Math.min(1,dt*2.5):0};
F.fug=()=>fug;Object.defineProperty(F,'V',{get:()=>V});return F}

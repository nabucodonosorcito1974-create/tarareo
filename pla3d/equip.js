// Equipamientos modelados aparte: pabellón y supermercado. Plantas del Catastro y de la ortofoto de 2025; alturas del LiDAR.
import * as THREE from 'three';
export function equip({scene,town,ground,add,mob}){
const tex=(w,h,f,ru,rv)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(ru)t.repeat.set(1/ru,1/rv);return t};
const noise=(x,w,h,a)=>{const d=x.getImageData(0,0,w,h),p=d.data;for(let i=0;i<p.length;i+=4){const n=(Math.random()-.5)*a;p[i]+=n;p[i+1]+=n;p[i+2]+=n}x.putImageData(d,0,0)};
const ribs=(c1,c2,c3,n=8)=>(x,w,h)=>{for(let i=0;i<n;i++){const s=w/n,g=x.createLinearGradient(i*s,0,(i+1)*s,0);g.addColorStop(0,c1);g.addColorStop(.3,c1);g.addColorStop(.42,c3);g.addColorStop(.55,c2);g.addColorStop(.88,c2);g.addColorStop(1,c3);x.fillStyle=g;x.fillRect(i*s,0,s+1,h)}noise(x,w,h,10)};
const M=(o)=>new THREE.MeshStandardMaterial({roughness:.8,side:THREE.DoubleSide,...o});
const redW=M({map:tex(256,64,ribs('#8d2a30','#a4343a','#5f1b20'),2,2),roughness:.55}),redR=M({map:tex(256,64,ribs('#8f3a3e','#9f4649','#6d2a2e'),2.4,2.4),roughness:.55}),red=M({color:0x8f2a2f,roughness:.5}),sky=M({color:0xd9d6ca,roughness:.4}),dark=M({color:0x15191c,roughness:.12,metalness:.1});
const pan=M({map:tex(512,512,(x,w,h)=>{x.fillStyle='#e0d6c2';x.fillRect(0,0,w,h);x.fillStyle='#b9ae99';for(const q of[0,256])x.fillRect(q,0,5,h);x.fillRect(0,0,w,4);x.fillRect(0,300,w,4);noise(x,w,h,12)},6,5)}),cream=M({map:tex(256,256,(x,w,h)=>{x.fillStyle='#e3dac8';x.fillRect(0,0,w,h);noise(x,w,h,11)},3,3)});
const och=M({color:0xc2a274,roughness:.95});const wallG=(A,B,z0,za,zb,o=0)=>{const L=Math.hypot(B[0]-A[0],B[1]-A[1]),nx=(B[1]-A[1])/L*o,ny=-(B[0]-A[0])/L*o,g=new THREE.BufferGeometry(),a=[A[0]+nx,z0,-(A[1]+ny)],b=[B[0]+nx,z0,-(B[1]+ny)],c=[b[0],zb,b[2]],d=[a[0],za,a[2]];g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,L,0,L,zb-z0,0,0,L,zb-z0,0,za-z0],2));g.computeVertexNormals();return g};
const wall=(A,B,z0,za,zb,m,o)=>{const q=new THREE.Mesh(wallG(A,B,z0,za,zb,o),m);q.castShadow=q.receiveShadow=true;scene.add(q);return q};
const sign=(w,h,fn,px=128)=>M({map:tex(Math.round(w*px),Math.round(h*px),fn),roughness:.5});
// Panel plano sobre un muro: s = metros desde A, mirando desde la calle de izquierda a derecha
const on=(A,B)=>{const L=Math.hypot(B[0]-A[0],B[1]-A[1]),ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L,nx=uy,ny=-ux,r=Math.atan2(nx,-ny);return{L,r,at:(s,z,o)=>[A[0]+ux*s+nx*o,z,-(A[1]+uy*s+ny*o)],box(s,w,z,h,d,o,m){return add(new THREE.BoxGeometry(w,h,d),m,...this.at(s,z,o),r)}}};
// ---------- Pavelló Municipal d'Esports
{const b=town.b[555],gy=12.05;
 b.p.forEach((q,pi)=>{const pl=q[3],top=(x,n)=>pl[0]*x+pl[1]*n+pl[2],ws=q[4],hall=pi<2;
  for(let i=0;i<ws.length;i+=10){const A=[ws[i]/100,ws[i+1]/100],B=[ws[i+2]/100,ws[i+3]/100],za=ws[i+4]/100,zb=ws[i+5]/100,L=Math.hypot(B[0]-A[0],B[1]-A[1]),big=hall&&Math.min(za,zb)>16.9,z0=ws[i+6]/100;if(big){const ma=Math.max(15.1,za-2),mb=Math.max(15.1,zb-2);wall(A,B,z0,ma,mb,pan);wall(A,B,Math.min(ma,mb),za,zb,redW,-.04)}else wall(A,B,z0,za,zb,pi==2?och:cream);
   if(L>1.2&&pi!=2){const W=on(A,B),h=big?.75:.28,sl=Math.atan2(zb-za,L);const f=new THREE.Mesh(new THREE.BoxGeometry(L/Math.cos(sl)+(big?1.2:.3),h,.14),big?redW:red);f.position.set(...W.at(L/2,(za+zb)/2-h*.3,big?1.15:.3));f.rotation.set(0,W.r,0);f.rotateZ(sl);f.castShadow=true;scene.add(f);
    if(big){const s=new THREE.Mesh(new THREE.BoxGeometry(L/Math.cos(sl)+1.2,.08,1.2),red);s.position.set(...W.at(L/2,(za+zb)/2-.35,.6));s.rotation.set(0,W.r,0);s.rotateZ(sl);s.castShadow=true;scene.add(s)}}}
  const V=[];for(let i=0;i<q[2][0].length;i+=2)V.push(new THREE.Vector2(q[2][0][i]/100,q[2][0][i+1]/100));const P=[],T=[],e=[.951,.31];for(const t of THREE.ShapeUtils.triangulateShape(V,[]))for(const k of t){const v=V[k];P.push(v.x,top(v.x,v.y)+.05,-v.y);T.push(v.x*e[0]+v.y*e[1],-v.x*e[1]+v.y*e[0])}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.computeVertexNormals();const r=new THREE.Mesh(g,redR);r.castShadow=r.receiveShadow=true;scene.add(r);
  // lucernarios blancos entre paños de cubierta, como en la ortofoto
  if(hall)for(const s of[.25,.5,.75]){const a=pi?[-480.28-53.9*(1-s)*1,253.42-17.56*(1-s)]:[-534.19+53.91*s,235.86+17.56*s],b2=pi?[a[0]-6.6,a[1]+20.3]:[a[0]+5.2,a[1]-15.8],o=pi?0:0;const L=Math.hypot(b2[0]-a[0],b2[1]-a[1]),z1=top(a[0],a[1]),z2=top(b2[0],b2[1]),m=new THREE.Mesh(new THREE.BoxGeometry(1.1,.7,L),sky);m.position.set((a[0]+b2[0])/2,(z1+z2)/2+.3,-(a[1]+b2[1])/2);m.lookAt(b2[0],z2+.3,-b2[1]);m.castShadow=true;scene.add(m)}});
 // anejo bajo: ventanas con reja blanca y bajantes granate
 const gr=M({map:tex(192,160,(x,w,h)=>{x.fillStyle='#1b2024';x.fillRect(0,0,w,h);x.fillStyle='#e9e7e0';for(let i=0;i<9;i++)x.fillRect(i*w/8-3,0,6,h);for(let i=0;i<4;i++)x.fillRect(0,i*h/3-4,w,8)})});
 const F=on([-508.62,211.56],[-493.93,216.35]);for(const s of[2.2,5.1,8,10.9]){F.box(s,2.1,gy+1.95,1.55,.06,.03,gr);F.box(s,2.3,gy+1.1,.1,.16,.06,M({color:0xb98f78}))}for(const s of[.15,F.L-.15])F.box(s,.14,gy+1.5,3,.14,.08,red);
 const S=on([-493.93,216.35],[-496.21,223.33]);S.box(4.6,1.2,gy+1.9,1,.06,.03,gr);
 const W=on([-514.02,217.01],[-510.23,216.52]);W.box(1.8,1.6,gy+1.6,2.3,.08,.04,red);
 // porche de entrada con pilar granate y rótulo
 const E=on([-496.21,223.33],[-479,228.94]),y=gy+.02;E.box(9,16,gy+3.75,1.5,5.2,2.6,redW);E.box(9,15.8,gy+2.95,.1,5,2.5,M({color:0xcfc6b6}));add(new THREE.CylinderGeometry(.36,.36,4.6,20),red,...E.at(9.4,gy+2.1,5.1));
 E.box(9,6.4,y+1.3,2.6,.1,.08,dark);for(const s of[6,7.2,8.4,9.6,10.8,12])E.box(s,.1,y+1.3,2.6,.16,.12,red);for(const z of[.05,1.25,2.1,2.6])E.box(9,6.4,y+z,.1,.16,.12,red);
 E.box(8.2,7.2,gy+3.8,1.15,.06,5.24,sign(7.2,1.15,(x,w,h)=>{x.fillStyle='#2a2326';x.fillRect(0,0,w,h);x.fillStyle='#f1ece2';x.textAlign='center';x.textBaseline='middle';x.font='600 54px system-ui,sans-serif';x.fillText('PAVELLÓ MUNICIPAL',w/2,h*.33);x.fillText("D'ESPORTS",w/2,h*.72)}));
 const pot=M({color:0xa5583c}),lf=M({color:0x3f6a2c,roughness:1});for(const s of[4.4,13.8]){E.box(s,1.3,y+.25,.5,.5,1,pot);for(let i=0;i<3;i++){const p=E.at(s-.42+i*.42,y+.74,1);(town.vd||=[]).push([p[0],p[1],p[2],.34,.3,.3,'arbust','#dcebc0'])}}}
// ---------- Eurospar (avinguda de Gaudí): planta de la ortofoto de 2025
{const Z=[[79.7,-124.2],[110.8,-130.5],[112.6,-165.4],[71.1,-150.3]],g0=Math.max(...[[95,-145],[105,-155],[85,-140],[110,-160]].map(p=>ground(p[0],-p[1]))),H=5.6,ccw=[Z[3],Z[2],Z[1],Z[0]],white=M({map:tex(512,256,(x,w,h)=>{x.fillStyle='#e6e5e1';x.fillRect(0,0,w,h);x.fillStyle='#c4c3bf';for(const q of[0,256])x.fillRect(q,0,3,h);x.fillRect(0,128,w,3);noise(x,w,h,6)},6,3)}),rj=M({color:0xc4161c,roughness:.45}),gl=M({color:0x1a2226,roughness:.05,metalness:.2}),fr=M({color:0x2b3034,roughness:.5});
 for(let i=0;i<4;i++){const A=ccw[i],B=ccw[(i+1)%4];wall(A,B,g0-1.2,g0+H,g0+H,white)}
 const sh=new THREE.Shape(Z.map(p=>new THREE.Vector2(p[0],p[1])));const r=new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI/2),M({color:0xd8d7d2}));r.position.y=g0+H-.15;r.castShadow=r.receiveShadow=true;scene.add(r);
 const S=on(Z[3],Z[2]),E=on(Z[2],Z[1]);/* fachada sur y fachada a la avenida */
 const L=S.L;S.box(L-10.5,21,g0+1.9,3.8,.1,.06,gl);for(let s=L-21;s<=L;s+=2.1)S.box(s,.14,g0+1.9,3.8,.2,.1,fr);S.box(L-10.5,21,g0+3.75,.16,.22,.1,fr);S.box(12,16,g0+3.1,1.1,.1,.06,gl);for(let s=4;s<=20;s+=2)S.box(s,.1,g0+3.1,1.1,.16,.1,fr);
 E.box(5.5,11,g0+1.9,3.8,.1,.06,gl);for(let s=0;s<=11;s+=2.2)E.box(s,.14,g0+1.9,3.8,.2,.1,fr);
 S.box(L-11.2,24.8,g0+5.35,2.9,1.9,.95,rj);E.box(6.4,14.6,g0+5.35,2.9,1.9,.95,rj);
 const tx=(w,h)=>sign(w,h,(x,W,Hh)=>{x.fillStyle='#c4161c';x.fillRect(0,0,W,Hh);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font=`700 ${Hh*.62|0}px system-ui,sans-serif`;x.fillText('EUROSPAR',W*.44,Hh*.54);x.strokeStyle='#1f8a3c';x.lineWidth=Hh*.09;x.beginPath();x.arc(W*.86,Hh*.5,Hh*.34,0,7);x.stroke();x.fillStyle='#1f8a3c';x.beginPath();x.arc(W*.86,Hh*.5,Hh*.16,0,7);x.fill()},96);
 S.box(L-10,13,g0+5.4,1.9,.06,1.95,tx(13,1.9));E.box(6.4,9,g0+5.4,1.3,.06,1.95,tx(9,1.3));S.box(L-5.4,3,g0+1.5,3,.5,.3,rj);S.box(L-5.4,2.2,g0+1.3,2.5,.08,.58,gl);
 for(let i=0;i<5;i++)add(new THREE.BoxGeometry(.7,.55,.7),M({color:0xc9c5bb}),...S.at(L-9+i*2.1,g0+.27,2.6));
 // placas solares de la cubierta
 const pv=M({map:tex(256,128,(x,w,h)=>{x.fillStyle='#101b33';x.fillRect(0,0,w,h);x.strokeStyle='#5f6f8c';for(let i=0;i<=8;i++){x.strokeRect(i*32,0,32,h)}x.strokeRect(0,64,w,1)},2,1),roughness:.25});for(let i=0;i<3;i++)for(let j=0;j<7;j++){const q=new THREE.Mesh(new THREE.PlaneGeometry(3.4,1.7),pv);q.position.set(83.2+i*4.4+j*-.35,g0+H+.35,133.5+j*1.9+i*.9);q.rotation.set(-1.42,-.2,0,'YXZ');scene.add(q)}
 // murete y valla verde del aparcamiento, tótem
 const wm=M({color:0xd9d5cb}),gv=M({color:0x2e5a3c,roughness:.5}),PK=[[62,-146.5],[63.5,-167],[109.9,-181.9],[113.2,-179.3],[113.3,-171.5]];for(let i=0;i<4;i++){const q=on(PK[i],PK[i+1]),n=Math.ceil(q.L/3);for(let j=0;j<n;j++){if(i==0&&j>2&&j<5)continue;const s=(j+.5)*q.L/n,p=q.at(s,0,0),y=ground(p[0],p[2]);q.box(s,q.L/n,y+.3,.9,.18,0,wm);q.box(s,q.L/n,y+1.75,.05,.04,0,gv);for(let k=0;k<12;k++)q.box(s-q.L/n/2+k*q.L/n/12,.018,y+1.25,1,.018,0,gv)}}
 const tp=[111.6,-173.4],ty=ground(tp[0],-tp[1]);add(new THREE.BoxGeometry(1.5,3.4,.3),rj,tp[0],ty+1.7,-tp[1],.35);add(new THREE.BoxGeometry(1.3,1.3,.34),sign(1.3,1.3,(x,w,h)=>{x.fillStyle='#1558b0';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='700 130px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText('P',w/2,h*.55)}),tp[0],ty+2,-tp[1],.35)}
}

// Missió de la collita: tractor amb remolc, sacs oberts amb el producte i veïns que els carreguen. Tot modelat amb codi, sense marques.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {glb} from './people.js';
const R=Math.random,cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
export const PR=[
 {k:'ametlles',eu:3.2,n:'Ametlles',kg:25,c:['#b98652','#a87242','#c99a66'],s:[.021,.013,.033],m:70},
 {k:'avellanes',eu:2.6,n:'Avellanes',kg:25,c:['#9a5a2b','#83481f','#b06d38'],s:[.019,.018,.019],m:90},
 {k:'patates',eu:0.5,n:'Patates',kg:40,c:['#c9a868','#b8935a','#d6bb82'],s:[.05,.038,.062],m:22},
 {k:'garrofes',eu:0.6,n:'Garrofes',kg:30,c:['#3b2116','#4a2a1b','#2c1710'],s:[.014,.008,.085],m:60},
 {k:'olives',eu:0.9,n:'Olives',kg:30,c:['#5d6a2c','#46351f','#3a2436','#77803a'],s:[.015,.015,.021],m:110}];
const mem={};
// sac de jute obert, amb la vora girada i el producte a la vista
export function sac(i){const P=PR[i];if(!mem[i]){
  const jt=cv(512,256,(x,W,H)=>{x.fillStyle='#b99a68';x.fillRect(0,0,W,H);for(let j=0;j<H;j+=3){x.fillStyle=`rgba(${R()<.5?'70,48,22':'240,214,160'},${.10+R()*.16})`;x.fillRect(0,j,W,1.5)}for(let j=0;j<W;j+=3){x.fillStyle=`rgba(${R()<.5?'70,48,22':'240,214,160'},${.10+R()*.16})`;x.fillRect(j,0,1.5,H)}for(let j=0;j<40;j++){x.fillStyle=`rgba(70,45,20,${R()*.10})`;x.beginPath();x.ellipse(R()*W,R()*H,8+R()*30,6+R()*18,0,0,7);x.fill()}
   x.fillStyle='rgba(52,34,20,.85)';x.textAlign='center';for(const X of[W*.25,W*.75]){x.font='700 40px Georgia,serif';x.fillText(P.n.toUpperCase(),X,H*.50,W*.42);x.font='600 22px Georgia,serif';x.fillText('El Pla de Sta. Maria',X,H*.64,W*.4);x.fillText(P.kg+' kg',X,H*.76)}});jt.wrapS=THREE.RepeatWrapping;
  const pr=[[0,0],[.17,.005],[.222,.04],[.252,.15],[.262,.27],[.248,.40],[.222,.49],[.236,.52],[.262,.505],[.266,.465],[.246,.45]].map(p=>new THREE.Vector2(...p)),b=new THREE.LatheGeometry(pr,22),a=b.attributes.position;
  for(let j=0;j<a.count;j++){const x=a.getX(j),y=a.getY(j),z=a.getZ(j),t=Math.atan2(z,x),k=1+.045*Math.sin(t*3+i)*Math.min(1,y*3)+.03*Math.sin(t*7+y*14);a.setXYZ(j,x*k*1.04,y+(y>.44?.016*Math.sin(t*5+i*2):0),z*k*.94)}b.computeVertexNormals();
  const G=[],col=new THREE.Color(),O=new THREE.Object3D(),pinta=(g,c)=>{const n=g.attributes.position.count,A=new Float32Array(n*3);col.set(c);for(let j=0;j<n;j++)A.set([col.r,col.g,col.b],j*3);g.setAttribute('color',new THREE.BufferAttribute(A,3));return g};
  G.push(pinta(new THREE.SphereGeometry(.228,16,6,0,6.29,0,1.3).scale(1,.33,.92).translate(0,.432,0).toNonIndexed(),P.c[1]));
  for(let j=0;j<P.m;j++){const r=Math.sqrt(R())*.205,t=R()*6.28,g=new THREE.IcosahedronGeometry(1,1),s=.85+R()*.35;O.scale.set(P.s[0]*s,P.s[1]*s,P.s[2]*s);O.rotation.set((R()-.5)*.7,R()*6.28,(R()-.5)*.7);O.position.set(Math.cos(t)*r,.505-r*r*1.25+R()*.012,Math.sin(t)*r*.92);O.updateMatrix();G.push(pinta(g.applyMatrix4(O.matrix),P.c[R()*P.c.length|0]))}
  const gr=mergeGeometries(G.map(g=>{g.deleteAttribute('uv');return g.index?g.toNonIndexed():g}));
  mem[i]=[b,new THREE.MeshStandardMaterial({map:jt,bumpMap:jt,bumpScale:1.5,roughness:.96,side:THREE.DoubleSide}),gr,new THREE.MeshStandardMaterial({vertexColors:true,roughness:i==4?.35:i==3?.5:.72})]}
 const[a,b,c,d]=mem[i],g=new THREE.Group(),m=new THREE.Mesh(a,b),n=new THREE.Mesh(c,d);m.castShadow=m.receiveShadow=true;n.receiveShadow=true;g.add(m,n);g.userData.pr=i;return g}
// remolc agrícola d'un eix: l'origen és l'eix, a terra; l'enganxall queda a z=+LB
export const LB=2.75,LLARG=3.3,AMPLE=1.9,TERRA=.98;
export function remolc(){const g=new THREE.Group(),
 pla=cv(1024,256,(x,W,H)=>{x.fillStyle='#8f2f20';x.fillRect(0,0,W,H);for(let j=0;j<4;j++){const y=j*H/4,q=x.createLinearGradient(0,y,0,y+H/4);q.addColorStop(0,'rgba(255,190,160,.20)');q.addColorStop(.2,'rgba(0,0,0,0)');q.addColorStop(.9,'rgba(0,0,0,.12)');q.addColorStop(1,'rgba(0,0,0,.5)');x.fillStyle=q;x.fillRect(0,y,W,H/4)}for(let i=0;i<150;i++){x.fillStyle=`rgba(${R()<.6?'60,26,14':'190,150,120'},${R()*.35})`;const X=R()*W,Y=R()*H;x.fillRect(X,Y,1+R()*5,2+R()*16)}for(let i=0;i<60;i++){const y=H-R()*40;x.fillStyle=`rgba(150,120,84,${R()*.28})`;x.beginPath();x.ellipse(R()*W,y,10+R()*40,6+R()*18,0,0,7);x.fill()}}),
 fus=cv(512,512,(x,W,H)=>{x.fillStyle='#8d7350';x.fillRect(0,0,W,H);for(let i=0;i<6;i++){x.fillStyle=`rgba(${R()<.5?'40,26,12':'230,200,150'},${R()*.16})`;x.fillRect(i*W/6,0,W/6,H);x.fillStyle='rgba(20,12,6,.7)';x.fillRect(i*W/6,0,3,H)}for(let i=0;i<500;i++){x.fillStyle=`rgba(40,26,14,${R()*.2})`;x.fillRect(R()*W,R()*H,1,20+R()*80)}}),
 ver=new THREE.MeshStandardMaterial({map:pla,roughness:.62,metalness:.15}),fe=new THREE.MeshStandardMaterial({color:0x2b2d2e,roughness:.6,metalness:.4}),tau=new THREE.MeshStandardMaterial({map:fus,roughness:.95}),go=new THREE.MeshStandardMaterial({color:0x1b1b1b,roughness:.95}),ll=new THREE.MeshStandardMaterial({color:0xd9b53a,roughness:.55,metalness:.2}),vm=new THREE.MeshStandardMaterial({color:0xa3150f,roughness:.3,emissive:0x400500}),
 B=(w,h,l,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,l),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o},z0=.25,W=AMPLE,L=LLARG,H=.52;
 B(W,.07,L,tau,0,TERRA-.035,z0);B(.1,.14,L,fe,-.42,TERRA-.14,z0);B(.1,.14,L,fe,.42,TERRA-.14,z0);
 for(const s of[-1,1]){B(.05,H,L,ver,s*(W/2),TERRA+H/2-.05,z0);for(let i=0;i<5;i++)B(.05,H+.08,.07,fe,s*(W/2+.045),TERRA+H/2-.07,z0-L/2+.06+i*(L-.12)/4);B(.07,.05,L+.06,fe,s*W/2,TERRA+H-.03,z0)}
 for(const s of[-1,1]){B(W,H,.05,ver,0,TERRA+H/2-.05,z0+s*L/2);B(W+.06,.05,.07,fe,0,TERRA+H-.03,z0+s*L/2)}
 // llança, eix, peu i llums
 const zf=z0+L/2;for(const s of[-1,1]){const l=Math.hypot(.42,LB-zf+.5),o=B(.08,.1,l,fe,s*.21,TERRA-.25,(zf-.5+LB)/2);o.rotation.y=-s*Math.atan2(.42,LB-zf+.5);o.rotation.x=.14}B(.12,.06,.16,fe,0,.56,LB);B(.07,.55,.07,fe,.2,.55,zf+.25);B(W-.2,.1,.1,fe,0,.47,0);
 for(const s of[-1,1]){B(.16,.09,.03,vm,s*.72,TERRA-.15,z0-L/2-.03);B(.34,.05,1.05,ver,s*(W/2+.02),1.0-.03,0).visible=false}
 const rod=[],pr=[[.25,-.13],[.40,-.14],[.455,-.10],[.47,-.05],[.47,.05],[.455,.10],[.40,.14],[.25,.13]].map(p=>new THREE.Vector2(...p)),tg=new THREE.LatheGeometry(pr,26).rotateZ(Math.PI/2),rg=new THREE.CylinderGeometry(.26,.26,.16,18).rotateZ(Math.PI/2),hg=new THREE.CylinderGeometry(.07,.07,.24,10).rotateZ(Math.PI/2),ng=new THREE.BoxGeometry(.3,.035,.05),
 tac=mergeGeometries(Array.from({length:22},(_,i)=>ng.clone().rotateY(i%2?.45:-.45).translate(0,.47,0).rotateX(i/22*6.283)));
 for(const s of[-1,1]){const w=new THREE.Group();for(const[a,m]of[[tg,go],[tac,go],[rg,ll],[hg,fe]]){const o=new THREE.Mesh(a,m);o.castShadow=true;w.add(o)}w.position.set(s*(W/2-.16),.48,0);g.add(w);rod.push(w)}
 // lloc per a quinze sacs
 const LL=[];for(let i=0;i<5;i++)for(let j=0;j<3;j++)LL.push([(j-1)*.58+(R()-.5)*.03,TERRA,z0-L/2+.36+i*.645+(R()-.5)*.03,R()*6.28]);
 return{g,rod,LL}}
export async function tractor(){const s=await glb('trac');s.updateMatrixWorld(true);const g=new THREE.Group();s.traverse(m=>{if(m.isMesh){const o=new THREE.Mesh(m.geometry.clone().applyMatrix4(m.matrixWorld),m.material);o.castShadow=o.receiveShadow=true;g.add(o)}});return g}
// el remolc segueix l'enganxall: l'eix no rellisca de costat
export function segueix(T,t,W,dt){const hx=t.x-Math.sin(t.a)*T.eng,hz=t.z-Math.cos(t.a)*T.eng;let dx=hx-T.x,dz=hz-T.z,l=Math.hypot(dx,dz)||1,a=Math.atan2(dx,dz),d=Math.atan2(Math.sin(a-t.a),Math.cos(a-t.a));const mx=1.15;if(Math.abs(d)>mx)a=t.a+Math.sign(d)*mx;const x=hx-Math.sin(a)*LB,z=hz-Math.cos(a)*LB,v=(x-T.x)*Math.sin(a)+(z-T.z)*Math.cos(a);T.x=x;T.z=z;T.a=a;const o=W.seat(x,z,a,{});T.y=T.y===undefined?o.y:T.y+(o.y-T.y)*Math.min(1,dt*14);T.q?T.q.slerp(o.q,Math.min(1,dt*10)):T.q=o.q;T.g.position.set(x,T.y,z);T.g.quaternion.copy(T.q);for(const w of T.rod)w.rotation.x+=v/.47;T.v=v}

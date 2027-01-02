// Armeria del Pla: façana i interior amb tres seccions (camp, bricolatge i armes)
import * as THREE from 'three';
import {EI,matE,obra} from './eines.js';
import {arma3d} from './arsenal.js';
export function armeria({scene,ground}){
const C=[-175.55,227.585],th=2.449,cs=Math.cos(th),sn=Math.sin(th),W=(u,v)=>[C[0]+u*cs+v*sn,C[1]-u*sn+v*cs],L=(x,z)=>{const a=x-C[0],b=z-C[1];return[a*cs-b*sn,a*sn+b*cs]};
const d0=W(-12,0),y=ground(d0[0],d0[1])+.16,G=new THREE.Group(),Ex=new THREE.Group();for(const g of[G,Ex]){g.position.set(C[0],y,C[1]);g.rotation.y=th;scene.add(g)}G.visible=false;
const lum=(m,k=.5)=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*${k.toFixed(2)};`)};m.customProgramCacheKey=()=>'lum'+k;return m},M=(c,o={},k=.5)=>lum(new THREE.MeshStandardMaterial({color:c,roughness:.8,...o}),k),bx=(w,h,d,x,Y,z,m,g=G)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,Y,z);o.receiveShadow=true;g.add(o);return o};
const tex=(w,h,f,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);return t};
const cart=(s,w,h,bg,fg,px=200,f='800 $px "Segoe UI",sans-serif')=>new THREE.MeshBasicMaterial({map:tex(w*px|0,h*px|0,(x,A,B)=>{x.fillStyle=bg;x.fillRect(0,0,A,B);x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';let z=B*.74;do{x.font=f.replace('$',z|0);z-=2}while(x.measureText(s).width>A*.92);x.fillText(s,A/2,B*.54)}),toneMapped:false});
const pl=(w,h,m,x,Y,z,r,g=G)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);o.position.set(x,Y,z);o.rotation.y=r;g.add(o);return o};
// ---------- Façana (testera que mira a la deixalleria)
{const X=-11.05,fr=new THREE.MeshStandardMaterial({color:0x22262a,roughness:.5}),gl=new THREE.MeshStandardMaterial({color:0x1b2a33,roughness:.08,metalness:.3}),r=-Math.PI/2;bx(.16,2.85,4.4,X,1.3,0,fr,Ex);for(const z of[-1.55,1.55])bx(.1,2.4,1.1,X-.06,1.25,z,gl,Ex);for(const z of[-.48,.48])bx(.1,2.45,.9,X-.07,1.25,z,gl,Ex);for(const z of[-.08,.08])bx(.06,.7,.04,X-.15,1.2,z,new THREE.MeshStandardMaterial({color:0xc9ced1,roughness:.3,metalness:.6}),Ex);bx(1.1,.1,4.8,X-.55,2.85,0,fr,Ex);
 const s=cart('ARMERIA DEL PLA',7.4,.95,'#1d2a22','#f0c64a',150);s.toneMapped=true;const q=(m,w,h,Y)=>{const b=bx(.12,h,w,X-.04,Y,0,fr,Ex);const p=pl(w-.06,h-.06,m,X-.12,Y,0,r,Ex)};q(s,7.4,.95,3.7);q(cart('EINES DEL CAMP · BRICOLATGE · CAÇA',5.6,.42,'#f0ead8','#2b2f2a',150),5.6,.42,3.0);
 pl(.8,.3,cart('OBERT',.8,.3,'#1f7a3d','#ffffff'),X-.125,1.85,-.48,r,Ex);bx(1.6,.14,4.6,X-.75,-.1,0,new THREE.MeshStandardMaterial({color:0x9a958a,roughness:.95}),Ex)}
// ---------- Caixa interior
const H=4.5,A=10.7,B=5.85;{const f=M('#ffffff',{map:tex(512,512,(x,w,h)=>{x.fillStyle='#8d8c88';x.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const v=110+Math.random()*70|0;x.fillStyle=`rgba(${v},${v},${v-4},.25)`;x.fillRect(Math.random()*w,Math.random()*h,2,2)}x.strokeStyle='rgba(50,50,50,.5)';x.lineWidth=3;x.strokeRect(0,0,w,h)},7,4),roughness:.35},.35);const o=new THREE.Mesh(new THREE.PlaneGeometry(2*A,2*B).rotateX(-Math.PI/2),f);o.receiveShadow=true;G.add(o);
 const te=M('#3a3d40',{},.3);const t=new THREE.Mesh(new THREE.PlaneGeometry(2*A,2*B).rotateX(Math.PI/2),te);t.position.y=H;G.add(t);const ll=new THREE.MeshBasicMaterial({color:0xfff6e4});for(const z of[-3.4,0,3.4])for(let i=0;i<5;i++)bx(3,.05,.16,-8+i*4,H-.25,z,ll);for(let i=0;i<8;i++)bx(.14,.28,2*B,-9.5+i*2.7,H-.16,0,te);
 const wl=(c,j,n)=>M('#ffffff',{map:tex(64,256,(x,w,h)=>{x.fillStyle=c;x.fillRect(0,0,w,h);for(let i=0;i<8;i++){x.fillStyle=j;x.fillRect(0,i*32,w,4);x.fillStyle='rgba(255,255,255,.12)';x.fillRect(0,i*32+4,w,2)}},1,n)},.5),zo=[[-10.7,-3.3,'#a9824f','#6d5130'],[-3.3,3.7,'#d8a51f','#8a6710'],[3.7,10.7,'#2f343a','#14171a']];for(const[a,b,c,j]of zo){const m=wl(c,j,2.2);for(const s of[-1,1])pl(b-a,H,m,(a+b)/2,H/2,s*B,s>0?Math.PI:0)}pl(2*B,H,wl('#2f343a','#14171a',2.2),A,H/2,0,-Math.PI/2);pl(2*B,H,M('#d9d3c4'),-A,H/2,0,Math.PI/2);
 // porta vista de dins
 pl(3.4,2.6,new THREE.MeshBasicMaterial({color:0xdfeaf0}),-A+.03,1.3,0,Math.PI/2);for(const z of[-1.7,-.85,0,.85,1.7])bx(.08,2.6,.07,-A+.06,1.3,z,M('#22262a'));pl(1.2,.3,cart('SORTIDA',1.2,.3,'#1f7a3d','#ffffff'),-A+.06,2.85,0,Math.PI/2)}
for(const[t,x,w,bg,fg]of[['EINES DEL CAMP',-7,4.6,'#4b6b2c','#fff7d8'],['BRICOLATGE',.2,4.2,'#1b1b1b','#f5c02b'],['ARMES DE FOC',7.2,4.6,'#7c1d18','#ffffff']])for(const s of[-1,1])pl(w,.62,cart(t,w,.62,bg,fg,130),x,3.75,s*(B-.05),s>0?Math.PI:0);pl(5.2,.62,cart('ARTILLERIA PESADA',5.2,.62,'#7c1d18','#ffffff',130),A-.05,3.75,-.6,-Math.PI/2);
// ---------- Gènere amb el qual es pot interactuar
const ma=lum(matE.clone(),.55),IT=[],F=[],posa=(k,x,Y,z,ry,vert,px,pz)=>{const g=new THREE.Group(),m=arma3d(k,.42);if(vert)m.rotation.x=Math.PI/2;m.scale.setScalar(1.12);g.add(m);g.position.set(x,Y,z);g.rotation.y=ry;G.add(g);const[wx,wz]=W(px,pz);IT.push({k,x:wx,z:wz,g});return g};
const preu=(k,x,Y,z,r)=>pl(.86,.17,cart(EI[k].n,.86,.17,'#f7f4ea','#1c1e20',330,'700 $px "Segoe UI",sans-serif'),x,Y,z,r);
['aixada','forca','pala','dalla','destral','motosega'].forEach((k,i)=>{const x=-9.7+i*1.16,t=k=='motosega';posa(k,x,t?1.5:k=='destral'?1.35:1.05,-B+.2,t?Math.PI/2:0,!t,x,-B+1.1);preu(k,x,t?1.05:.34,-B+.03,0)});
['maca','demolidor','radial','trepant','serra','claus'].forEach((k,i)=>{const x=-2.6+i*1.14,v=k=='maca'||k=='demolidor';posa(k,x,v?1.3:1.5,-B+.22,v?0:Math.PI/2,v,x,-B+1.1);preu(k,x,v?.42:1.05,-B+.03,0)});
['escopeta','subfusell','fusell','precisio','metralladora'].forEach((k,i)=>{const x=4.5+i*1.36;posa(k,x-.25,1.55,-B+.16,-Math.PI/2,false,x,-B+1.1);preu(k,x,1.1,-B+.03,0);for(const q of[2.15,2.7]){const m=arma3d(i%2==(q>2.5)?'fusell':i==3?'precisio':'escopeta',.42);m.position.set(x-.25,q,-B+.14);m.rotation.y=-Math.PI/2;G.add(m)}});
['granades','rpg','bazooka','javelin'].forEach((k,i)=>{const z=-4.3+i*2.25;posa(k,A-.24,1.6,z,0,false,A-1.15,z);preu(k,A-.03,1.05,z,-Math.PI/2);for(const q of[-.35,.35])bx(.2,.03,.05,A-.12,1.52,z+q,M('#16181a'))});
// taulell de vidre amb pistoles
{const gl=new THREE.MeshStandardMaterial({color:0xbfd6dc,transparent:true,opacity:.22,roughness:.05}),w=M('#5a4028');bx(4.6,.7,.7,6.3,.35,3.1,w);bx(4.6,.34,.7,6.3,.87,3.1,gl);bx(4.66,.04,.76,6.3,1.06,3.1,gl);bx(4.5,.02,.6,6.3,.71,3.1,M('#7c1d18'));posa('pistola',5.3,.76,3.05,.5,false,5.3,2.1).children[0].rotation.z=Math.PI/2;posa('revolver',6.7,.76,3.05,.5,false,6.7,2.1).children[0].rotation.z=Math.PI/2;preu('pistola',5.3,.5,2.74,Math.PI);preu('revolver',6.7,.5,2.74,Math.PI);bx(.4,.28,.34,8.1,1.22,3.15,M('#2a2d30'));bx(.3,.2,.03,8.1,1.42,3.3,M('#1a3b57'));F.push([3.95,8.65,2.65,3.55])}
// ---------- Ambientació
{const k=obra();const caixa=(x,z,Y,w,h,d,c)=>k.b(w,h,d,x,Y+h/2,z,c),R=i=>{const v=Math.sin(i*91.7)*4375.5;return v-Math.floor(v)};
 // prestatgeries del costat +z: llaunes, sacs, caixes i munició
 const prest=(a,b,cs_)=>{for(let j=0;j<4;j++){k.b(b-a,.04,.5,(a+b)/2,.35+j*.62,B-.28,'#6b7075');let x=a+.15,i=0;while(x<b-.25){const w=.14+R(j*17+i+a)*.24,h=.14+R(j*7+i*3+a)*.32;caixa(x+w/2,B-.3,.37+j*.62,w,h,.3,cs_[(i+j)%cs_.length]);x+=w+.03;i++}}for(let x=a;x<=b+.01;x+=(b-a)/2)k.b(.05,2.5,.5,x,1.25,B-.28,'#4a4e52')};prest(-3,3.4,['#c63a22','#1d5fa8','#e0b31c','#2f3438','#d8d4c8']);prest(4,10.4,['#4d5a3a','#3c4a2e','#6d6a4a','#2f3438','#8a7a4a']);F.push([-3.2,3.6,5.2,5.9],[3.9,10.7,5.2,5.9]);
 // camp: sacs, carretó, motxilla, botes, cistells i mànega
 for(let i=0;i<9;i++)k.s(.34,-9.6+(i%3)*.75,.2+Math.floor(i/3)*.27,B-.5,['#c9b68c','#b7a273','#d8caa2'][i%3],1.05,.42,.8);F.push([-10.1,-7.6,4.9,5.9]);
 k.b(.62,.3,.85,-6.4,.55,4.5,'#3f7a45');k.c(.19,.19,.09,-6.4,.19,3.85,'#1b1d1f',0,Math.PI/2);for(const s of[-.26,.26]){k.c(.02,.02,1.3,-6.4+s,.5,4.95,'#8a5f38',.1);k.b(.03,.4,.03,-6.4+s,.2,4.95,'#70767a')}F.push([-6.8,-6,3.7,5.6]);
 k.b(.36,.5,.2,-4.9,.75,5.3,'#e8e3cf');k.c(.1,.1,.06,-4.9,1.04,5.3,'#2b6b3a',Math.PI/2);for(let i=0;i<4;i++){k.c(.09,.08,.4,-4.3+i*.22,.2,5.35,i%2?'#26522f':'#1f3f28',Math.PI/2)}for(let i=0;i<3;i++)k.o(.22+i*.05,.022,-5.4,1.9,B-.1,'#3e8b46');
 // gòndola central
 for(const[a,b,c]of[[-7.6,-4.4,['#4b8b3b','#c9a14a','#8a5f38','#d8caa2']],[-1.6,2.2,['#e0b31c','#1b1d1f','#c63a22','#1d5fa8']]]){k.b(b-a,.1,.9,(a+b)/2,.1,0,'#3a3d40');k.b(b-a,1.3,.05,(a+b)/2,.75,0,'#6b7075');for(let j=0;j<3;j++)for(const s of[-1,1]){k.b(b-a,.03,.4,(a+b)/2,.18+j*.44,s*.23,'#8b9094');let x=a+.1,i=0;while(x<b-.2){const w=.1+R(j*5+i+s)*.16,h=.12+R(i*3+j+s)*.2;caixa(x+w/2,s*.22,.2+j*.44,w,h,.24,c[(i+j)%4]);x+=w+.04;i++}}F.push([a-.1,b+.1,-.55,.55])}
 // caixes de munició i coets al fons
 for(let i=0;i<5;i++)caixa(9.9,4.0-i*.02,i*.26,.9,.25,.5,i%2?'#4d5a3a':'#55633f');for(let i=0;i<4;i++)k.c(.05,.05,.8,9.7+i*.13,1.45,4,'#4d5a3a');F.push([9.3,10.6,3.5,4.6]);
 const o=new THREE.Mesh(k.f(),ma);o.receiveShadow=true;G.add(o)}
const solid=(x,z)=>{const[u,v]=L(x,z);if(Math.abs(u)>A-.3||Math.abs(v)>B-.35)return true;for(const[a,b,c,d]of F)if(u>a&&u<b&&v>c&&v<d)return true;return false};
const P=(u,v)=>{const[x,z]=W(u,v);return{x,z}};
return{G,Ex,y,H,IT,solid,porta:P(-12,0),dins:P(-9.1,-2.2),sortida:P(-10.25,0),fora:P(-13.6,0),caixer:P(7.3,4.3),cara:th,ang:Math.atan2(-cs,sn)}}

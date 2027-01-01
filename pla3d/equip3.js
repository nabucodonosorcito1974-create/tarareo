// Cantonades i recintes singulars (segona part): L'esplanada. Mides de l'ortofoto de 2025, el LiDAR i el Cadastre.
import * as THREE from 'three';
export function equip3({scene,town,ground,add,stu,K}){const{M,on,uvb,tex,text,slab,pav,post}=K;
// Mur baix resseguint el terreny, amb coronament
const mur=(P,h,m,cp,g=.28,ov=.05)=>{for(let i=0;i<P.length-1;i++){const q=on(P[i],P[i+1]),n=Math.ceil(q.L/2.5);for(let k=0;k<n;k++){const s=(k+.5)*q.L/n,p=q.at(s,0,0),y=ground(p[0],p[2]);add(uvb(q.L/n+.02,h+.6,g,1.6,1.6),m,...q.at(s,y+h/2-.3,0),q.r);add(new THREE.BoxGeometry(q.L/n+.03,.07,g+ov*2),cp,...q.at(s,y+h+.03,0),q.r)}}};
// Tanca vegetal retallada: caixa densa amb fulles
const seto=(P,h,w=1.1)=>{const t=tex(256,256,(x,W,H)=>{x.fillStyle='#1d3316';x.fillRect(0,0,W,H);for(let i=0;i<5200;i++){const a=Math.random();x.fillStyle=`rgb(${24+a*48|0},${48+a*62|0},${18+a*28|0})`;x.beginPath();x.ellipse(Math.random()*W,Math.random()*H,1.2+a*2.4,1+a,Math.random()*3,0,7);x.fill()}});t.wrapS=t.wrapT=THREE.RepeatWrapping;const m=M({map:t,bumpMap:t,bumpScale:3,roughness:1});
 for(let i=0;i<P.length-1;i++){const q=on(P[i],P[i+1]),n=Math.ceil(q.L/2);for(let k=0;k<n;k++){const s=(k+.5)*q.L/n,p=q.at(s,0,0),y=ground(p[0],p[2]),b=new THREE.BoxGeometry(q.L/n+.15,h,w,5,6,3),a=b.attributes.position,u=b.attributes.uv;for(let j=0;j<a.count;j++){const X=a.getX(j),Y=a.getY(j),Z=a.getZ(j),e=Math.sin(X*5+k*2.1+Y*4)*.05+Math.sin(Y*9+Z*7+k)*.04;a.setXYZ(j,X,Y+e,Z*(1+e*1.2)+e);u.setXY(j,(X+Z+k*2)/1.4,Y/1.4)}b.computeVertexNormals();add(b,m,...q.at(s,y+h/2,0),q.r)}}};
const ter=M({color:0xbb7058,roughness:.95,normalMap:stu.normalMap}),cor=M({color:0xc9c1b2,roughness:.95}),alu=M({color:0x565f68,roughness:.45,metalness:.35}),iron=M({color:0x232527,roughness:.5,metalness:.3}),gal=M({color:0x9aa0a3,roughness:.45,metalness:.5}),red=M({color:0xb02a22,roughness:.5});
// ---------- L'esplanada
{const S=on([108.33,-400.87],[126.48,-401.41]),P0=on([108.2,-408.8],[116.99,-408.93]),PE=on([116.99,-408.93],[117.25,-401.14]),D=on([112.29,-394.8],[117.78,-395.22]),g=-9.45,y2=-6.3;
 // façana a la plaça: aplacat clar a dalt, persianes grises, franja clara i planta baixa amb persianes
 const pl=tex(1024,512,(x,W,H)=>{x.fillStyle='#d6d0c6';x.fillRect(0,0,W,H);for(let i=0;i<16;i++)for(let j=0;j<8;j++){const v=Math.random();x.fillStyle=`rgba(${v>.5?255:150},${v>.5?250:140},${v>.5?240:125},${Math.abs(v-.5)*.3})`;x.fillRect(i*64,j*64,64,64)}x.strokeStyle='rgba(120,112,100,.55)';x.lineWidth=2;for(let i=0;i<=16;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,H);x.stroke()}for(let j=0;j<=8;j++){x.beginPath();x.moveTo(0,j*64);x.lineTo(W,j*64);x.stroke()}});pl.wrapS=pl.wrapT=THREE.RepeatWrapping;
 const cl=M({map:pl,roughness:.7});add(uvb(S.L,6.3,.08,5.6,2.8),cl,...S.at(S.L/2,-6.3,.03),S.r);
 const lam=tex(64,256,(x,W,H)=>{for(let j=0;j<32;j++){const k=x.createLinearGradient(0,j*8,0,j*8+8);k.addColorStop(0,'#8a939a');k.addColorStop(.7,'#68727a');k.addColorStop(1,'#3d444a');x.fillStyle=k;x.fillRect(0,j*8,W,8)}}),pr=M({map:lam,roughness:.5,metalness:.2}),fosc=M({color:0x1a2026,roughness:.15,metalness:.3});
 // z = cota inferior; o = part oberta (0 persiana baixada)
 const fin=(F,s,w,z,h,o,part=1)=>{F.box(s,w+.16,z+h/2,h+.16,.07,.08,alu);F.box(s,w,z+h*o/2,Math.max(.02,h*o),.06,.1,fosc);F.box(s,w,z+h*(1+o)/2,h*(1-o),.06,.105,pr);for(let i=1;i<part;i++)F.box(s-w/2+i*w/part,.06,z+h/2,h,.05,.12,alu)};
 fin(S,1.5,2,y2,1.9,0,2);fin(S,4.0,2.3,y2,1.9,0,2);fin(S,6.9,1.9,y2+.35,1.25,.5,2);fin(S,10.2,3.1,y2,2,0,2);fin(S,13.2,2.3,y2,2,.1,1);fin(S,16.2,3.1,y2,2,0,2);
 S.box(S.L/2,S.L+.1,y2-.55,.16,.2,.1,cor);
 fin(S,11.1,2,g+.05,2.5,0,1);fin(S,13.6,2.4,g+.05,2.5,0,2);fin(S,16.4,2.4,g+.05,2.5,0,2);
 // cos de planta baixa: blanc trencat amb dues finestres i entrada en volum de color terra amb marquesina
 const bl=M({color:0xded6c8,roughness:.95,normalMap:stu.normalMap});for(const F of[P0,PE])F.box(F.L/2,F.L,-8,3.75,.06,.03,bl);P0.box(P0.L/2,P0.L+.2,-6.1,.1,.3,.02,cor);
 for(const s of[3.3,6.6]){P0.box(s,1.05,g+1.35,1.15,.06,.07,M({color:0x2a2f33,roughness:.3}));P0.box(s,.85,g+1.35,.95,.06,.085,fosc)}
 add(new THREE.BoxGeometry(2.6,3.9,2.4),ter,...S.at(9.9-.2,-7.75,1.3),S.r);S.box(9.7,2.8,-5.75,.1,2.6,1.3,cor);S.box(12.2,2.5,-6.95,.2,2.2,1.1,alu);S.box(12.1,1.9,g+1.15,2.3,.06,.12,fosc);
 {const X=on([117.78,-395.22],[118,-391.06]);D.box(D.L/2,D.L,-.45,2.6,.05,.02,ter);X.box(X.L/2,X.L,-.45,2.6,.05,.02,ter)}
 // golfa amb dues finestres
 for(const s of[1.6,3.9])fin(D,s,1.7,-.95,.75,.9,1);
 // xemeneia rodona de la cafeteria
 add(new THREE.CylinderGeometry(.32,.32,1.7,18),ter,...S.at(3.6,-1.25,-3),0);add(new THREE.CylinderGeometry(.42,.42,.12,18),cor,...S.at(3.6,-.38,-3),0);
 // terra: asfalt gris de la plaça i terrassa enrajolada
 const as=tex(512,512,(x,W,H)=>{x.fillStyle='#a79f97';x.fillRect(0,0,W,H);for(let i=0;i<16000;i++){const v=90+Math.random()*130|0;x.fillStyle=`rgba(${v},${v*.97|0},${v*.93|0},.28)`;x.fillRect(Math.random()*W,Math.random()*H,2,2)}for(let i=0;i<9;i++){x.strokeStyle='rgba(70,62,55,.18)';x.beginPath();let a=Math.random()*W,b=Math.random()*H;x.moveTo(a,b);for(let k=0;k<14;k++)x.lineTo(a+=Math.random()*40-20,b+=Math.random()*40-12);x.stroke()}});as.wrapS=as.wrapT=THREE.RepeatWrapping;
 slab([[100,-411.6],[129.6,-412],[129.8,-430.2],[120.2,-440],[99.4,-440]],M({map:as,roughness:.95}),.09,5);slab([[99.8,-391.3],[108,-392.5],[108,-411.6],[99.8,-411.6]],M({map:as,roughness:.95}),.09,5);
 slab([[108,-409],[117,-409.1],[117.2,-401.2],[126.5,-401.4],[128.6,-401.2],[129.4,-411.6],[108,-411.5]],pav('#c4ae9a','#a98f7c',8,8),.1);
 // murs de color terra amb coronament clar
 mur([[99.2,-431],[99.2,-440.3],[120.3,-440.3],[130,-430.4],[129.9,-423.6]],.62,ter,cor);mur([[129.6,-418],[129.1,-411.9]],.95,ter,cor);mur([[129.0,-411.9],[101,-411.5]],.55,ter,cor,.22);mur([[129,-411.7],[128.3,-403]],.8,ter,cor,.22);
 // tanca de malla sobre el mur de la terrassa
 {const q=on([128.8,-411.9],[101,-411.5]),t=tex(128,128,(x,W,H)=>{x.strokeStyle='rgba(215,220,222,.95)';x.lineWidth=5;for(let i=-4;i<8;i++){x.beginPath();x.moveTo(i*32,0);x.lineTo(i*32+128,128);x.moveTo(i*32+128,0);x.lineTo(i*32,128);x.stroke()}});t.wrapS=t.wrapT=THREE.RepeatWrapping;const mm=M({map:t,alphaTest:.35,roughness:.6}),n=10;for(let k=0;k<n;k++){const s=(k+.5)*q.L/n,p=q.at(s,0,0),y=ground(p[0],p[2])+.6,G=new THREE.PlaneGeometry(q.L/n,.85),u=G.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,u.getX(i)*q.L/n/.35,u.getY(i)*2.4);add(G,mm,...q.at(s,y+.42,0),q.r);add(new THREE.CylinderGeometry(.025,.025,.95,6),gal,...q.at(s-q.L/n/2,y+.45,0),0)}}
 seto([[99.9,-411.8],[99.9,-438.8]],2.1,1.5);
 // baranes vermelles
 for(const[a,b]of[[[101.8,-437.6],[107.8,-437.9]],[[101.6,-434.6],[106.4,-434.8]]]){const q=on(a,b),p=q.at(q.L/2,0,0),y=ground(p[0],p[2])+.09;q.box(q.L/2,q.L,y+.72,.1,.1,0,red);q.box(q.L/2,q.L,y+.36,.07,.07,0,red);for(const s of[.05,q.L/2,q.L-.05])q.box(s,.1,y+.36,.75,.1,0,red)}
 // rètol sobre dos pals: semicercle i faixa CAFETERIA
 {const F=on([121.2,-435.9],[124.7,-432.3]),p=F.at(F.L/2,0,0),y=ground(p[0],p[2])+.05,bk=M({color:0xe9e8e4});for(const s of[F.L/2-1.15,F.L/2+1.15])F.box(s,.16,y+.95,1.9,.12,-.1,gal);F.box(F.L/2,3.3,y+1.95,.82,.1,0,bk);const sh=new THREE.Shape();sh.absarc(0,0,1.32,0,Math.PI);add(new THREE.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:false,curveSegments:32}),bk,...F.at(F.L/2,y+2.34,-.05),F.r);
  const T=M({transparent:true,roughness:.6,map:tex(1056,720,(x,W,H)=>{x.textAlign='center';x.textBaseline='alphabetic';x.fillStyle='#23418f';x.font='700 190px Georgia,serif';x.fillText('CAFETERIA',W/2,H-42,980);x.strokeStyle='#23418f';x.lineWidth=7;x.beginPath();x.moveTo(20,H-262);x.lineTo(W-20,H-262);x.stroke();const s="L'esPLAnada",R=300,cy=H-268;for(let i=0;i<s.length;i++){const a=(i-(s.length-1)/2)*.235;x.save();x.translate(W/2+Math.sin(a)*R,cy-Math.cos(a)*R);x.rotate(a);x.fillStyle=i>3&&i<7?'#c4502f':'#23418f';x.font='700 112px Georgia,serif';x.fillText(s[i],0,0);x.restore()}x.fillStyle='#2b4fa3';x.beginPath();x.arc(W/2,cy-118,112,0,7);x.fill();x.fillStyle='#f4f2ec';x.fillRect(W/2-46,cy-150,80,58);x.lineWidth=11;x.strokeStyle='#f4f2ec';x.beginPath();x.arc(W/2+40,cy-122,20,-1.5,1.5);x.stroke();x.beginPath();x.ellipse(W/2-4,cy-74,68,10,0,0,7);x.fill()})});
  for(const[o,r]of[[.065,0],[-.07,Math.PI]])add(new THREE.PlaneGeometry(3.3,2.25),T,...F.at(F.L/2,y+2.665,o),F.r+r).castShadow=false}
 // para-sols plegats i escocells
 for(const[x,n]of[[119.3,-403.8],[123.6,-404]]){const y=ground(x,-n)+.1;add(new THREE.CylinderGeometry(.03,.03,2.7,8),gal,x,y+1.35,-n);add(new THREE.ConeGeometry(.24,1.6,9),M({color:0xe2dccd,roughness:.95}),x,y+1.95,-n)}
}
// ---------- Avinguda de Gaudí (fotos de referència: joostjakob, Mapillary, CC BY-SA 4.0)
{const C=(c,o={})=>M({color:c,roughness:.95,normalMap:stu.normalMap,...o}),gr=(F,s)=>{const p=F.at(s,0,.5);return ground(p[0],p[2])};
 const pan=(F,s,w,z,h,m,d=.05,su=2.4)=>add(uvb(w,h,d*2,su,su),m,...F.at(s,gr(F,s)+z+h/2,0),F.r);
 const arc=(F,s,w,h,m,o)=>{const S=new THREE.Shape();S.moveTo(-w/2,0);S.lineTo(w/2,0);S.lineTo(w/2,h-w/2);S.absarc(0,h-w/2,w/2,0,Math.PI);S.closePath();return add(new THREE.ShapeGeometry(S,20),m,...F.at(s,gr(F,s)+.03,o),F.r)};
 const fust=(a,b)=>M({roughness:.75,map:tex(128,128,(x,W,H)=>{x.fillStyle=a;x.fillRect(0,0,W,H);for(let i=0;i<9;i++){x.fillStyle=b;x.fillRect(i*14.2,0,2.4,H)}})});
 const bloc=(c,j)=>{const t=tex(512,256,(x,W,H)=>{x.fillStyle=j;x.fillRect(0,0,W,H);for(let k=0;k<4;k++)for(let i=-1;i<5;i++){x.globalAlpha=.86+Math.random()*.14;x.fillStyle=c;x.fillRect(i*128+(k%2)*64+2,k*64+2,124,60)}x.globalAlpha=1});t.wrapS=t.wrapT=THREE.RepeatWrapping;return M({map:t})};
 // L'esplanada, cara al carrer: cos salmó, gelosia, rètol vertical, finestra sortint i porta amb marc de pedra
 {const F=on([128.91,-397.76],[128.61,-392.12]),R=on([127.27,-397.77],[128.91,-397.76]),Q=on([127.29,-400.63],[127.27,-397.77]),sal=C(0xd9966f),tr=M({color:0xd8d1c3,roughness:.8,normalMap:stu.normalMap}),g=gr(F,2);
  add(uvb(F.L,6.0,.1,2.4,2.4),sal,...F.at(F.L/2,g+2.8,.0),F.r);add(uvb(R.L,6.3,.1,2.4,2.4),sal,...R.at(R.L/2,g+2.9,0),R.r);F.box(F.L/2,F.L+.1,g+5.85,.12,.22,.02,cor);R.box(R.L/2,R.L+.1,g+6.08,.12,.22,.02,cor);
  add(uvb(Q.L,6.3,.1,2.4,2.4),tr,...Q.at(Q.L/2,g+2.9,0),Q.r);
  for(let i=0;i<26;i++)R.box(.8,1.2,g+3.1+i*.105,.06,.07,.08,alu).rotation.x=.5;R.box(.8,1.3,g+4.4,2.9,.03,.055,alu);R.box(.8,1.2,g+2.5,.95,.05,.07,M({color:0x7f8c96,roughness:.5}));R.box(.8,1.2,g+1.05,2,.05,.07,alu);
  pan(F,F.L/2,F.L,-.3,.85,M({color:0x9a958b,roughness:.95,normalMap:stu.normalMap}),.07);
  F.box(1.7,1.35,g+1.75,1.6,.08,.06,alu);F.box(1.7,1.2,g+1.75,1.45,.04,.1,M({color:0x12171c,roughness:.2}));for(let i=0;i<8;i++){const o=F.box(1.7+(i-3.5)*.16,.025,g+1.75,1.5,.02,.14,gal);o.rotateZ(.18)}
  F.box(2.9,.95,g+4.35,1.9,.5,.27,alu);F.box(2.9,.7,g+4.35,1.6,.04,.53,M({color:0x8fb0c4,roughness:.12,metalness:.2}));
  F.box(4.6,2.1,g+1.5,3,.1,.06,cor);F.box(4.6,1.55,g+1.3,2.6,.04,.12,M({map:tex(64,256,(x,W,H)=>{for(let j=0;j<22;j++){x.fillStyle=j%2?'#77818a':'#a2abb1';x.fillRect(0,j*12,W,12)}}),roughness:.5}));
  const sg=tex(140,640,(x,W,H)=>{x.fillStyle='#14171c';x.fillRect(0,0,W,H);x.fillStyle='#2c6fa8';x.beginPath();x.arc(W/2,66,44,0,7);x.fill();x.fillStyle='#eef';x.fillRect(W/2-16,50,32,26);x.textAlign='center';x.font='600 46px Georgia,serif';[..."l'esPLAnada"].forEach((c,i)=>{x.fillStyle=i>3&&i<7?'#e8825a':'#a9c8ea';x.fillText(c,W/2,168+i*45)})}),bx=new THREE.BoxGeometry(.62,2.7,.16),mt=M({color:0xd9dcde,roughness:.4}),mf=M({map:sg,roughness:.4,emissive:0xffffff,emissiveMap:sg,emissiveIntensity:.15});add(bx,[mt,mt,mt,mt,mf,mf],...F.at(.75,g+4.3,.5),F.r+Math.PI/2);for(const z of[3.1,5.5])F.box(.75,.05,g+z,.05,.3,.15,gal)}
 // Casa vermellosa, portal antic amb galeria i mur arrebossat
 {const F=on([127.2,-392.1],[127.0,-368.3]),old=C(0xd9c491,{color:0xd4bd8c}),g=gr(F,5);pan(F,4.8,9.6,-.3,6.45,C(0xc27d74));pan(F,6.95,5.2,-.3,1.25,C(0xcdae7c),.075);pan(F,.65,1.3,-.3,1.25,C(0xcdae7c),.075);
  pan(F,11.3,3.4,-.3,6.5,old);F.box(11.3,3.5,g+6.35,.14,.7,.25,C(0xa8603f));arc(F,11.2,2.1,2.95,C(0xe0d2ae),.06);arc(F,11.2,1.6,2.65,fust('#8e2f35','#651f25'),.075);pan(F,18.6,11,-.3,1.3,C(0xcbb07c),.07);
  for(let i=0;i<7;i++)F.box(9.95+i*.45,.07,g+4.95,1.95,.06,.1,M({color:0x4a4038}));text&&F.box(.95,.42,g+4.2,.28,.03,.07,M({color:0xd9b64a}))}
 // Cantonada Joan Maragall: balcó blanc i mur llarg
 {const F=on([126.5,-358],[125.9,-349.1]),g=gr(F,1);pan(F,F.L/2,F.L,-.3,1,C(0xb9b4a8),.06);F.box(F.L/2,F.L,g+3.15,.16,.1,.04,C(0xcac3b2));const w=M({color:0xf1efe9,roughness:.5});F.box(1.6,3,g+4.35,.05,.05,.2,w);for(let i=0;i<22;i++)F.box(.15+i*.138,.022,g+3.85,.98,.022,.2,w);F.box(1.6,3,g+3.38,.05,.05,.2,w);
  mur([[125.7,-345.6],[125.05,-329.5]],2.85,C(0xd9d3c4),cor,.25)}
 // Casa de maó
 {const F=on([125,-329.4],[124.8,-319.1]),g=gr(F,5),pd=M({color:0xd6d1c6,roughness:.8,normalMap:stu.normalMap}),br=M({map:town.img.g_brick,roughness:.95,color:0xf2d8cc});for(const z of[1.35,1.95,2.55])F.box(2.1,4.2,g+z,.07,.03,.03,pd);pan(F,2.1,4.2,-.3,1.25,pd);pan(F,7.3,6,-.3,3.05,pd);
  add(uvb(6.4,1.15,1.1,2.1,1.05),br,...F.at(4.6,g+3.35,.55),F.r);F.box(4.6,6.3,g+4.35,.05,.05,1.05,iron);F.box(4.6,6.3,g+4.12,.03,.03,1.05,iron);F.box(5.1,10.7,g+8.3,.12,.5,.15,C(0xa8705a))}
 // Casa crema amb volum sortint
 {const F=on([124.8,-319.1],[124.6,-310.9]),g=gr(F,4),cr=C(0xe6dfc9);pan(F,F.L/2,F.L,-.3,1.25,C(0xc8825f));F.box(6.3,3.8,g+4.75,3.2,.9,.45,cr);F.box(6.3,3.9,g+3.1,.14,1,.5,C(0xc8825f));F.box(6.3,4.1,g+6.45,.16,1.3,.5,C(0xb5683f));F.box(2.1,4,g+3.2,.16,.95,.45,cr);for(let i=0;i<27;i++)F.box(.2+i*.15,.025,g+3.75,1,.025,.9,iron);F.box(2.1,4,g+4.25,.05,.05,.9,iron)}
 // Casa groga de cantonada
 {const F=on([123.2,-300.4],[121.8,-276.7]),S=on([115.53,-299.7],[123.21,-300.44]),pk=C(0xd8bda4);for(let i=0;i<6;i++)pan(F,(i+.5)*F.L/6,F.L/6+.02,-.3,1.15,pk);S.box(5.6,2.7,gr(S,5)+1.4,2.9,.05,.02,C(0xe3c75a));}
 // Murs de ponent cap al nord: bloc, porta de ferro i mur crema; pòrtic de senyalització
 mur([[121.9,-275.4],[121.3,-268.2]],2.35,bloc('#c2bdae','#8f8a7e'),cor,.22);mur([[120.5,-258.6],[118.4,-226.2]],2.15,C(0xe3d2bb),cor,.25);
 {const F=on([121.3,-268.2],[120.5,-258.6]),g=gr(F,5);F.box(F.L/2,F.L,g+.35,.6,.05,0,M({color:0x6f8494,roughness:.5}));F.box(F.L/2,F.L,g+1.95,.06,.06,0,gal);for(let i=0;i<=32;i++)F.box(i*F.L/32,i%8?.03:.09,g+1.1,1.75,i%8?.03:.09,0,gal)}
 {const x=119.9,n=-252,g=ground(x,-n);add(new THREE.BoxGeometry(.34,6.9,.34),gal,x,g+3.45,-n);for(const y of[6.7,5.3])add(new THREE.BoxGeometry(6.6,.16,.16),gal,x+3.3,g+y,-n);add(new THREE.BoxGeometry(3.9,1.7,.07),gal,x+4.6,g+6,-n+.14);for(let i=0;i<7;i++)add(new THREE.BoxGeometry(.06,1.5,.06),gal,x+.7+i*.95,g+6,-n);
  const T=M({map:tex(780,340,(x,W,H)=>{x.fillStyle='#f2f2ee';x.fillRect(0,0,W,H);x.strokeStyle='#111';x.lineWidth=8;x.strokeRect(10,10,W-20,H-20);x.fillStyle='#111';x.font='600 92px "Segoe UI",sans-serif';x.fillText('Valls',60,145);x.fillText('Montblanc',60,265);x.fillText('↑',640,145);x.fillText('→',620,265)})});add(new THREE.PlaneGeometry(3.9,1.7),T,x+4.6,g+6,-n-.14,Math.PI).castShadow=false}
 // ---- Vorera de llevant: paviment, murs i portals
 const KX=[[-440,144.6],[-430,142.9],[-420,141.4],[-410,140.8],[-400,140.2],[-390,139.3],[-380,138.4],[-370,137.6]],KN=[[-359.5,137.3],[-350,137.4],[-340,136.8],[-330,136.1],[-320,135.5],[-310,134.4],[-300,132.3],[-290,131.7],[-280,130.9],[-270,130.1]],kx=n=>{const K=n<-365?KX:KN;for(let i=1;i<K.length;i++)if(n<=K[i][0]||i==K.length-1){const[a,x]=K[i-1],[b,y]=K[i];return x+(y-x)*(n-a)/(b-a)}};
 const ll=pav('#c4a18b','#a5836e',6,12),H=.172;
 const WE=[[-438,145.9],[-421,143.1],[-407,142.3],[-396.5,142],[-390.5,141],[-368.8,139.7]],WN=[[-360.6,139.7],[-349,139.95],[-332,138.9],[-327.7,138.5],[-309.4,137.3],[-301.5,136.5],[-285.5,134.7],[-276.3,134.65],[-269.6,134.1]];
 slab([...KX.map(([n,x])=>[x-.06,n]),...WE.slice().reverse().map(([n,x])=>[x,n])],ll,H,2.4);slab([...KN.map(([n,x])=>[x-.06,n]),...WN.slice().reverse().map(([n,x])=>[x,n])],ll,H,2.4);
 // vorera de ponent: llamborda rogenca
 const KW=[[[-423,131.5],[-410,130.4],[-400,129.8],[-390,128.9],[-380,128.3],[-368.8,127.5]],[[-357.6,127.2],[-340,126.8],[-330,125.9],[-320,125.6],[-311.5,125.2]],[[-300,123.7],[-290,123.1],[-280,122.5],[-270,121.3],[-260,120.1],[-250,119.2],[-240,118.3],[-226,117.8]]];
 const bla=C(0xe9e6dd),crm=C(0xe6ddc8),pdr=C(0xc9a996),vell=C(0xcfcabd);
 mur([[144.3,-434],[143,-421],[142.2,-407.5]],1.75,bla,cor,.24);mur([[142.2,-407.5],[141.95,-400]],2.7,bla,cor,.24);mur([[141.95,-400],[141.9,-396.4]],1.9,bla,cor,.24);mur([[140.9,-390.4],[139.75,-368.9],[147,-371.6]],1.15,bla,cor,.24);
 {const F=on([140.95,-390.5],[141.85,-396.4]),g=gr(F,3);for(let i=0;i<=34;i++)F.box(i*F.L/34,.03,g+.95,1.8,.03,0,iron);for(const z of[.1,1.85])F.box(F.L/2,F.L,g+z,.06,.05,0,iron)}
 seto([[144.9,-431],[143.9,-421],[143.1,-412]],2.7,1.1);
 mur([[150,-364.2],[139.7,-360.6],[139.95,-349.1]],2.4,crm,cor,.26);mur([[139.63,-360.5],[139.88,-349.1]],.85,pdr,pdr,.3,0);mur([[138.85,-332],[138.45,-327.8]],3.6,bla,cor,.26);
 {const F=on([138.8,-332],[139.9,-348.9]),g=gr(F,10);for(const[a,b]of[[.1,3.8],[5,5.85],[8.75,13.55],[16.45,16.9]])pan(F,(a+b)/2,b-a,-.3,1.2,pdr);F.box(11,11.8,g+3.75,1.25,1.3,.62,C(0xe9e4d8));F.box(11,11.8,g+4.62,.05,.05,1.2,iron);F.box(6.6,13.2,g+7.2,.16,1,.35,C(0xd9cba6))}
 mur([[137.15,-309.2],[136.5,-301.6]],2.2,vell,cor,.26);mur([[136.2,-298],[134.75,-285.6]],2.05,vell,cor,.26);seto([[137.2,-297.6],[135.9,-286.4]],2.9,1);
 {const F=on([136.2,-298],[136.5,-301.6]),g=gr(F,2);F.box(F.L/2,F.L,g+1,1.95,.06,0,M({color:0x30343a,roughness:.5}))}
 // portal amb arc i teuladeta
 {const F=on([134.6,-280.6],[134.75,-285.6]),g=gr(F,2.5),w=F.L,s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(-w/2,2.2);s.quadraticCurveTo(-1.9,2.4,-1.75,3.9);s.lineTo(1.75,3.9);s.quadraticCurveTo(1.9,2.4,w/2,2.2);s.lineTo(w/2,0);s.lineTo(1.15,0);s.lineTo(1.15,2.1);s.absarc(0,2.1,1.15,0,Math.PI,false);s.lineTo(-1.15,0);s.closePath();add(new THREE.ExtrudeGeometry(s,{depth:.4,bevelEnabled:false,curveSegments:16}),bla,...F.at(w/2,g-.05,-.2),F.r);
  const o=new THREE.Shape();o.absarc(0,2.1,1.45,0,Math.PI,false);o.lineTo(-1.45,0);o.lineTo(-1.15,0);o.lineTo(-1.15,2.1);o.absarc(0,2.1,1.15,Math.PI,0,true);o.lineTo(1.15,0);o.lineTo(1.45,0);o.closePath();add(new THREE.ExtrudeGeometry(o,{depth:.06,bevelEnabled:false}),C(0xd3b98c),...F.at(w/2,g,.2),F.r);
  for(const q of[-1,1]){const r=F.box(w/2,3.9,g+4.02,.1,.55,q*.24,C(0xb5683f));r.rotateX(q*.45)}F.box(w/2,2.3,g+.75,1.5,.06,0,iron);for(let i=0;i<17;i++)F.box(w/2-1.1+i*.1375,.025,g+2,1.3+.0*i,.025,0,iron);for(const q of[-2,2])F.box(w/2+q,.16,g+2.5,.3,.16,.32,iron)}
 mur([[134.55,-280.6],[134.65,-276.3]],2.2,bla,cor,.24);{const F=on([134.1,-270.2],[134.6,-276.3]);F.box(F.L/2,F.L+.3,gr(F,3)+2.95,.12,.6,.1,C(0xb5683f))}
 // Casa blava: volum superior en voladís amb balcó
 {const F=on([146.3,-436.3],[146.3,-445.4]),g=gr(F,4),li=C(0xc3c5d3);pan(F,4.6,9.1,-.3,1.1,C(0x66708c),.25);F.box(4.5,8.8,g+4.9,3.1,1.1,.3,li);for(const s of[1.4,7.4]){F.box(s,1.2,g+4.9,1.4,.06,.87,alu);F.box(s,1.05,g+4.9,1.25,.06,.89,M({color:0x1b232b,roughness:.2}))}F.box(4.4,2.6,g+3.5,.16,1.2,.95,li);for(let i=0;i<18;i++)F.box(3.15+i*.147,.025,g+4.05,1,.025,1.5,iron);F.box(4.4,2.6,g+4.55,.05,.05,1.5,iron)}
 // ---- Mobiliari: jardineres de ferro, pilones, bancs, paperera, tòtem i fanals inclinats
 const fe=M({color:0x3a332e,roughness:.7,metalness:.3}),bowl=new THREE.LatheGeometry([[0,.1],[.42,.12],[.62,.28],[.78,.52],[.82,.56],[.74,.56],[.6,.4]].map(p=>new THREE.Vector2(...p)),20),bush=(r,s)=>{const b=new THREE.IcosahedronGeometry(r,3),a=b.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=1+.16*Math.sin(x*23+s)*Math.sin(y*19+s*2)+.1*Math.sin(z*37+s);a.setXYZ(i,x*k,y*k*.72,z*k)}b.computeVertexNormals();return b},lf=(a,b)=>M({roughness:1,map:tex(128,128,(x,W,H)=>{x.fillStyle=a;x.fillRect(0,0,W,H);for(let i=0;i<900;i++){x.fillStyle=Math.random()<.5?b:a;x.globalAlpha=.7;x.fillRect(Math.random()*W,Math.random()*H,4,2.4)}})}),L1=lf('#33452a','#5d7346'),L2=lf('#6e2f22','#a3563a');
 [[140.8+1,-425],[141.9,-419.5],[140.9,-408.4],[139.8,-396.6],[139.1,-384.6],[138.3,-373.6],[138.3,-357],[138.5,-347.2],[137.6,-339.5],[137.2,-329.5],[135.2,-302.6],[133.2,-292],[132.9,-283]].forEach(([x,n],i)=>{const y=ground(x,-n)+H;add(bowl,fe,x,y,-n);add(bush(.62,i),i%3==2?L2:L1,x,y+.72,-n,i);if(i%2)add(bush(.38,i+4),L1,x+.25,y+.8,-n+.2,i)});
 const pil=new THREE.CylinderGeometry(.055,.055,.95,12);for(let n=-424;n<-271;n+=4.6){if(n>-371&&n<-358||n>-356&&n<-346)continue;const x=kx(n)-1.45;add(pil,fe,x,ground(x,-n)+H+.47,-n)}
 const ban=(x,n,a)=>{const y=ground(x,-n)+H,w=M({color:0x6d4a3a,roughness:.7}),G=new THREE.Group();G.position.set(x,y,-n);G.rotation.y=a;const b=(w_,h,d,X,Y,Z,m,r=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w_,h,d),m);o.position.set(X,Y,Z);o.rotation.x=r;o.castShadow=true;G.add(o)};for(let i=0;i<4;i++)b(1.7,.035,.1,0,.45,-.18+i*.12,w);for(let i=0;i<3;i++)b(1.7,.1,.035,0,.58+i*.125,-.27-i*.03,w,-.2);for(const s of[-.78,.78]){b(.05,.45,.05,s,.22,.2,iron);b(.05,.9,.05,s,.45,-.28,iron,-.12);b(.05,.05,.5,s,.66,-.02,iron)}scene.add(G)};ban(139.7,-376.6,-Math.PI/2);ban(137.5,-324.4,-Math.PI/2);
 {const x=137.4,n=-371.4,y=ground(x,-n)+H;add(new THREE.CylinderGeometry(.2,.18,.6,16),gal,x,y+.62,-n);for(const s of[-.25,.25])add(new THREE.BoxGeometry(.05,.95,.05),gal,x,y+.47,-n+s)}
 {const x=140,n=-413.5,y=ground(x,-n)+H,br=M({color:0x4a2a22,roughness:.7});add(new THREE.BoxGeometry(.95,3.3,.16),br,x,y+1.65,-n);const T=tex(190,640,(x,W,H)=>{x.fillStyle='#4a2a22';x.fillRect(0,0,W,H);x.fillStyle='#f0e9df';x.textAlign='center';x.font='600 34px Georgia,serif';['El Pla','de Santa','Maria'].forEach((s,i)=>x.fillText(s,W/2,70+i*40));x.fillRect(20,190,W-40,3);x.save();x.translate(W/2+22,610);x.rotate(-Math.PI/2);x.textAlign='left';x.font='600 62px "Segoe UI",sans-serif';x.fillText('BENVINGUTS',0,0,390);x.restore()});for(const[o,r]of[[.085,0],[-.085,Math.PI]])add(new THREE.PlaneGeometry(.95,3.2),M({map:T}),x,y+1.65,-n+o,r).castShadow=false}
 // fanals: columna inclinada cap a la calçada, lluminària gran i una de petita cap a la vorera
 const fg=new THREE.CylinderGeometry(.06,.105,8.4,12).translate(0,4.2,0),hg=new THREE.SphereGeometry(1,14,8).scale(.46,.1,.17),fl=(x,n,d)=>{const y=ground(x,-n)+.14,G=new THREE.Group();G.position.set(x,y,-n);G.scale.x=d;const o=(g,X,Y,rz=0)=>{const q=new THREE.Mesh(g,gal);q.position.set(X,Y,0);q.rotation.z=rz;q.castShadow=true;G.add(q)};o(fg,0,0,-.075);o(hg,1.0,8.45,.12);o(new THREE.CylinderGeometry(.035,.035,.5,8).rotateZ(Math.PI/2),.1,5.2);o(hg.clone().scale(.6,.8,.7),-.25,5.22);scene.add(G)};
 for(const n of[-428,-396.3,-363.5+4,-331,-312.5,-290,-262,-236]){const K=KW.flat();let x=131.9;for(let i=1;i<K.length;i++)if(n>=K[i-1][0]&&n<=K[i][0])x=K[i-1][1]+(K[i][1]-K[i-1][1])*(n-K[i-1][0])/(K[i][0]-K[i-1][0]);fl(x+1.35,n,1)}for(const n of[-411,-380,-371,-337,-318.5,-297,-274])fl(kx(n)-1.3,n,-1)
}
return{mur,seto}}

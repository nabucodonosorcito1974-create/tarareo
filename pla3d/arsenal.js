// Armes i eines amb models detallats. Armes de foc: «Sint 3D» (CC BY 4.0). Maça, destral, pala i trepant: Poly Haven (CC0).
// La resta es modela aquí amb perfils bisellats i materials fotografiats d'ambientCG (CC0). Apunten cap a -Z i l'origen és l'empunyadura.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
const PI=Math.PI,X=PI/2,TL=new THREE.TextureLoader(),tx=(f,c)=>{const t=TL.load(f);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(c)t.colorSpace=THREE.SRGBColorSpace;return t};
// ---------- Materials: a (acer gastat), b (acer raspallat), n (pavonat negre), p (plàstic o pintura, tenyit), g (goma), f (fusta)
let MT=null;const mats=()=>{if(MT)return MT;const m=(k,o,c=1)=>new THREE.MeshStandardMaterial({vertexColors:true,map:c?tx(`mt_${k}_c.webp`,1):null,normalMap:tx(`mt_${k}_n.webp`),roughnessMap:tx(`mt_${k}_r.webp`),...o});
 return MT={a:m('ac',{metalness:.9,roughness:1.05,envMapIntensity:1.25}),b:m('br',{metalness:1,roughness:.9,envMapIntensity:1.3}),n:new THREE.MeshStandardMaterial({vertexColors:true,metalness:.75,roughness:.42,roughnessMap:null,envMapIntensity:1.2}),p:m('pl',{metalness:0,roughness:.62},0),g:m('go',{metalness:0,roughness:.95}),f:m('fu',{metalness:0,roughness:.9}),v:new THREE.MeshPhysicalMaterial({vertexColors:true,metalness:.1,roughness:.04,clearcoat:1,envMapIntensity:1.6}),y:m('pl',{metalness:.25,roughness:.78},0)}};
// ---------- Taller: peces amb cantells arrodonits, perfils extrudits, torn i tubs
const arrodoneix=(q,R)=>{const o=[],n=q.length;for(let i=0;i<n;i++){const a=q[(i+n-1)%n],b=q[i],c=q[(i+1)%n],la=Math.hypot(a[0]-b[0],a[1]-b[1]),lc=Math.hypot(c[0]-b[0],c[1]-b[1]),d=Math.min(R,la*.45,lc*.45);if(la<.003||lc<.003){o.push(b);continue}const p=[b[0]+(a[0]-b[0])/la*d,b[1]+(a[1]-b[1])/la*d],r=[b[0]+(c[0]-b[0])/lc*d,b[1]+(c[1]-b[1])/lc*d];for(let j=0;j<=5;j++){const t=j/5,u=1-t;o.push([u*u*p[0]+2*u*t*b[0]+t*t*r[0],u*u*p[1]+2*u*t*b[1]+t*t*r[1]])}}return o};
const taller=()=>{const L={},V3=(a)=>new THREE.Vector3(...a),fin=(k,g,c='#ffffff',p=[0,0,0],r=[0,0,0],wood)=>{g=g.index?g.toNonIndexed():g;if(!g.attributes.normal)g.computeVertexNormals();
  // UV cúbiques en metres: la textura té sempre la mateixa mida real
  const P=g.attributes.position,N=g.attributes.normal,u=new Float32Array(P.count*2),e=k=='f'?3.2:5;for(let i=0;i<P.count;i+=3){let nx=0,ny=0,nz=0;for(let j=0;j<3;j++){nx+=Math.abs(N.getX(i+j));ny+=Math.abs(N.getY(i+j));nz+=Math.abs(N.getZ(i+j))}for(let j=0;j<3;j++){const q=i+j,x=P.getX(q),y=P.getY(q),z=P.getZ(q);let a,b;if(nz>nx&&nz>ny){a=x;b=y}else if(nx>ny){a=y;b=z}else{a=x;b=z}u[q*2]=a*e*(k=='f'?2.4:1)+.31;u[q*2+1]=b*e+.17}}
  g.setAttribute('uv',new THREE.BufferAttribute(u,2));const C=new THREE.Color(c).multiplyScalar(k=='a'?2.1:k=='b'?1.5:k=='f'?1.25:1),a=new Float32Array(P.count*3);for(let i=0;i<P.count;i++)a.set([C.r,C.g,C.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));for(const n in g.attributes)if(!['position','normal','uv','color'].includes(n))g.deleteAttribute(n);
  g.applyMatrix4(new THREE.Matrix4().compose(V3(p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...r,'YXZ')),new THREE.Vector3(1,1,1)));(L[k]||=[]).push(g)};
 const t={
  // caixa arrodonida
  b:(k,c,w,h,d,p,r,ra=.006)=>fin(k,new RoundedBoxGeometry(w,h,d,3,Math.min(ra,w*.49,h*.49,d*.49)),c,p,r),
  // cilindre al llarg de Z
  c:(k,c,r0,r1,l,p,r,n=28)=>fin(k,new THREE.CylinderGeometry(r0,r1,l,n).rotateX(-X),c,p,r),
  // torn: [[radi,z],…]
  t:(k,c,q,p,r,n=32)=>fin(k,new THREE.LatheGeometry(q.map(a=>new THREE.Vector2(a[0],-a[1])),n).rotateX(-X),c,p,r),
  o:(k,c,R,r,p,q,a=PI*2)=>fin(k,new THREE.TorusGeometry(R,r,12,40,a),c,p,q),
  s:(k,c,r,p,e=[1,1,1])=>fin(k,new THREE.SphereGeometry(r,24,16).scale(...e),c,p),
  // perfil lateral [[z,y],…] extrudit en X amb bisell; fo: forats
  e:(k,c,q,w,p=[0,0,0],bi=.004,fo=[],r=[0,0,0],cor,R=w>.05?.03:w>.02?.014:.003)=>{q=arrodoneix(q,R);fo=fo.map(f=>arrodoneix(f,.02));const S=(a,T)=>{if(cor){const c=new THREE.SplineCurve(a.map(v=>new THREE.Vector2(-v[0],v[1])).concat([new THREE.Vector2(-a[0][0],a[0][1])]));T.setFromPoints(c.getPoints(a.length*8))}else T.setFromPoints(a.map(v=>new THREE.Vector2(-v[0],v[1])));return T},s=S(q,new THREE.Shape());for(const f of fo)s.holes.push(S(f,new THREE.Path()));
   const g=new THREE.ExtrudeGeometry(s,{depth:w-2*bi,bevelEnabled:bi>0,bevelThickness:bi,bevelSize:bi,bevelOffset:-bi,bevelSegments:4,curveSegments:10}).translate(0,0,-(w-2*bi)/2).rotateY(X);fin(k,toCreasedNormals(g,.75),c,p,r)},
  // tub per punts [x,y,z]
  u:(k,c,q,r,n=40)=>fin(k,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q.map(V3),false,'catmullrom',.5),n,r,12),c),
  // cargol allen o de cabota
  v:(x,y,z,s=.006,c='#8d9296')=>{const d=Math.sign(x)||1;fin('b',new THREE.CylinderGeometry(s,s*1.05,.004,18).rotateZ(-X*d),c,[x,y,z]);fin('n',new THREE.CylinderGeometry(s*.5,s*.5,.0015,6).rotateZ(-X*d),'#101112',[x+d*.0021,y,z])},
  cru:(k,c,g)=>fin(k,g,c),
  f:()=>{const ks=Object.keys(L),g=mergeGeometries(ks.map(k=>mergeGeometries(L[k])),true);g.computeBoundingBox();g.computeBoundingSphere();return[g,ks]}};
 // mànec de fusta tornejat, una mica irregular
 t.manec=(z0,z1,r=.0165,c='#e9dcc6')=>{const q=[],n=26;for(let i=0;i<=n;i++){const u=i/n;q.push([r*(1+.05*Math.sin(u*9+1)+.03*Math.sin(u*23)+(u<.06?.14*(1-u/.06):0)),z0+(z1-z0)*u])}q.unshift([0,z0+.006]);q.push([0,z1]);t.t('f',c,q)};return t};
const NE='#1c1e20',GR='#3a3e42',VE='#4b5534',ST='#c9cdd0';
const FET={
 aixada:k=>{k.manec(.26,-.93);k.t('a','#8d8a86',[[.0175,-.82],[.027,-.825],[.029,-.86],[.027,-.895],[.0185,-.9]]);
  k.e('a','#9a958e',[[-.84,-.01],[-.885,-.012],[-.9,-.06],[-.87,-.155],[-.82,-.245],[-.813,-.243],[-.852,-.15],[-.868,-.06]],.05,[0,0,0],.004);
  k.e('a','#b4b2ae',[[-.868,-.07],[-.862,-.07],[-.805,-.255],[-.8,-.262],[-.806,-.262],[-.835,-.18]],.165,[0,0,0],.0015);k.v(.0285,0,-.86,.005)},
 forca:k=>{k.manec(.3,-.8);k.t('a','#77746f',[[.0168,-.72],[.021,-.725],[.0205,-.82],[.012,-.86],[.009,-.89],[.009,-.9]]);k.v(.0205,0,-.76,.004);
  k.u('a','#8f8c88',[[-.1,.012,-1.0],[-.098,.004,-.945],[-.075,0,-.905],[0,0,-.893],[.075,0,-.905],[.098,.004,-.945],[.1,.012,-1.0]],.0058,60);
  for(const x of[-.1,-.034,.034,.1]){const a=Math.abs(x)>.05;const P=a?[[x,.012,-.99],[x,.028,-1.08],[x*.99,.03,-1.16],[x*.98,.02,-1.235]]:[[x,0,-.9],[x,.008,-.97],[x,.028,-1.08],[x,.03,-1.17],[x,.02,-1.25]];k.u('a','#a9a6a1',P,.0052,30);k.c('a','#c4c2be',.0008,.0052,.03,[x*(a?.98:1),.017,a?-1.249:-1.264],[-.2,0,0],12)}},
 dalla:k=>{ // mànec corbat amb dues anses i fulla llarga en arc
  k.u('f','#e6d6bd',[[0,.03,.36],[0,.03,.1],[0,-.01,-.25],[0,-.035,-.6],[0,-.02,-.93]],.0155,70);for(const z of[.02,-.42]){k.c('a','#77746f',.0195,.0195,.03,[0,z>0?.022:-.024,z]);k.u('f','#dccaae',[[0,z>0?.03:-.015,z],[.03,.05,z-.005],[.04,.11,z-.012]],.0115,16);k.s('f','#dccaae',.0125,[.04,.112,z-.012])}
  k.t('a','#6f6c68',[[.0165,-.86],[.02,-.865],[.02,-.935],[.0165,-.94]],[0,-.005,0]);
  const q=[],n=26,T=[],N=[];const P=(u,v)=>{const a=u*1.05,x=-.02-.64*Math.sin(a*.98),z=-.95+.30*(1-Math.cos(a*1.15)),w=.058*(1-u**2.2)+.006;return[x+(v*w)*Math.sin(a*.6)*.6,-.03-.018*u+(v?-.004:0),z+v*w]};
  const qd=(a,b,c,d)=>T.push(...a,...b,...c,...a,...c,...d);for(let i=0;i<n;i++){const u=i/n,w=(i+1)/n,up=(p,h)=>[p[0],p[1]+h,p[2]];const A=P(u,0),B=P(w,0),C=P(w,1),D=P(u,1);qd(up(A,.0022),up(B,.0022),C,D);qd(D,C,up(B,-.0022),up(A,-.0022));qd(up(A,-.0022),up(B,-.0022),up(B,.0022),up(A,.0022))}
  const g=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(T,3));g.computeVertexNormals();k.cru('b','#d3d6d8',g);const R=[];for(let i=0;i<=n;i++)R.push(P(i/n,-.04));k.u('a','#8c8984',R,.0042,60);k.u('a','#7d7a75',[[0,-.02,-.9],[-.01,-.03,-.94],[-.05,-.034,-.95]],.008,14)},
 motosega:k=>{const O='#e0661a',B='#d9d3c6';
  // cos: càrter, tapa del filtre i dipòsit
  k.e('p',O,[[.02,-.035],[.03,.05],[0,.105],[-.06,.13],[-.17,.125],[-.245,.085],[-.262,.02],[-.25,-.045],[-.2,-.06],[-.02,-.055]],.118,[0,.02,-.02],.012);
  k.e('p','#26282a',[[-.0,-.05],[.0,.0],[-.245,-.004],[-.25,-.05]],.132,[0,.012,-.02],.008);k.e('p','#f2efe8',[[-.03,.075],[-.075,.108],[-.165,.106],[-.215,.075],[-.17,.062],[-.08,.06]],.126,[0,.02,-.02],.006);
  // arrencada: reixeta circular
  k.t('p','#222426',[[0,-.012],[.05,-.01],[.056,-.004],[.058,.008],[.058,.02]].map(a=>[a[0],a[1]]),[-.066,.045,-.14],[0,X,0]);for(let i=0;i<12;i++){const a=i*PI/6;k.b('p','#3a3d40',.004,.006,.036,[-.0775,.045+Math.sin(a)*.031,-.14+Math.cos(a)*.031],[-a,0,0],.0015)}
  k.b('g','#1a1b1c',.014,.018,.045,[-.07,.118,-.1],[0,0,0],.006);
  // tapa de l'embragatge, cargols i tensor
  k.e('p','#2b2d2f',[[-.12,-.03],[-.12,.05],[-.16,.085],[-.25,.08],[-.3,.045],[-.305,-.01],[-.26,-.035]],.026,[.068,.01,-.02],.006);for(const z of[-.235,-.275])k.v(.083,.025,z,.0085);k.v(.083,.055,-.17,.005);
  // silenciador davanter
  k.b('a','#7e7b77',.085,.07,.045,[-.012,.055,-.29],[0,0,0],.008);for(let i=0;i<5;i++)k.b('n','#0c0c0c',.05,.004,.004,[-.012,.032+i*.011,-.3125],[0,0,0],.001);k.v(.032,.075,-.312,.004);
  // ansa posterior amb gallet i protector de mà
  k.e('p','#232527',[[-.01,-.04],[.045,-.058],[.15,-.05],[.19,-.025],[.196,.02],[.168,.062],[.09,.082],[.0,.1],[-.03,.085],[-.02,.05]],.036,[0,.0,.02],.01,[[[.02,-.022],[.13,-.018],[.155,.0],[.15,.025],[.085,.045],[.02,.056]]]);
  k.e('p','#e0661a',[[.06,.03],[.095,.022],[.09,.01],[.066,.012]],.014,[0,.0,.02],.003);k.b('p','#111214',.02,.01,.05,[0,.088,.11],[.22,0,0],.004);
  // ansa davantera tubular
  k.u('g','#1b1c1e',[[.066,-.02,-.2],[.088,.03,-.2],[.085,.13,-.19],[.05,.17,-.185],[-.04,.172,-.185],[-.086,.14,-.19],[-.092,.04,-.2],[-.07,-.03,-.2]],.0115,70);
  // palanca de fre
  k.e('p','#1f2123',[[-.215,.07],[-.25,.16],[-.262,.2],[-.272,.2],[-.266,.15],[-.24,.07]],.118,[-.005,.0,-.02],.004);
  // espasa i cadena
  const z0=-.26,z1=-.73;k.e('b','#dfe2e4',[[z0,-.026],[z1+.02,-.024],[z1-.008,-.014],[z1-.016,.004],[z1-.008,.022],[z1+.02,.032],[z0,.034]],.0045,[.052,.012,0],.001,[[[z1+.06,0],[z1+.08,.006],[z1+.1,0],[z1+.08,-.006]]]);
  const R=.0315,cy=.016,L1=(z1-.0+.018),seg=[];for(let z=z0;z>L1;z-=.0125)seg.push([z,cy+R,0]);for(let a=0;a<PI;a+=.38)seg.push([L1-Math.sin(a)*R,cy+Math.cos(a)*R,a]);for(let z=L1;z<z0;z+=.0125)seg.push([z,cy-R,PI]);seg.forEach(([z,y,a],i)=>{k.b('b',i%2?'#8f9296':'#b9bcc0',.0032,.0085,.012,[.052+(i%2?.0026:-.0026)*(i%4<2?1:-1),y,z],[-a,0,0],.0012);if(i%3==0)k.e('b','#d5b56a',[[.006,0],[-.004,0],[-.0065,.0085],[-.002,.0075]],.0055,[.052,y+Math.cos(a)*.003,z-Math.sin(a)*.003],.0008,[],[a,0,0])});
  for(let i=0;i<4;i++)k.e('a','#77746f',[[0,-.006],[-.02,-.014+0],[0,-.02]],.006,[.058,.05-i*.02,-.3],.001);
  k.c('p','#111214',.019,.019,.012,[-.066,-.012,-.06],[0,X,0]);k.c('p','#111214',.016,.016,.012,[-.066,-.012,-.215],[0,X,0])},
 demolidor:k=>{const C='#1d6f78';
  k.e('p',C,[[.05,-.02],[.06,.05],[.03,.105],[-.06,.118],[-.25,.112],[-.33,.088],[-.34,.0],[-.3,-.03],[-.16,-.045],[-.02,-.045]],.108,[0,.02,0],.016);
  for(const s of[-1,1]){for(let i=0;i<7;i++)k.b('n','#0b0c0d',.004,.006,.055,[s*.0535,.052+i*.0115,-.05],[0,0,0],.002);k.e('p','#17191a',[[-.12,-.01],[-.135,.07],[-.29,.066],[-.3,.0]],.006,[s*.0545,.02,0],.002);for(const[z,y]of[[.03,.095],[-.09,.12],[-.31,.09],[-.3,.005]])k.v(s*.055,y,z,.005)}
  // cap d'engranatges d'alumini amb nervis
  k.t('a','#b8babb',[[.02,-.31],[.056,-.312],[.06,-.33],[.058,-.4],[.05,-.43],[.044,-.47],[.044,-.5],[.03,-.505]],[0,.055,0]);for(let i=0;i<5;i++)k.o('a','#9c9e9f',.0585,.004,[0,.055,-.34-i*.014],[0,0,0]);
  k.t('g','#1b1c1d',[[.026,-.5],[.04,-.502],[.042,-.53],[.036,-.57],[.024,-.575]],[0,.055,0]);k.t('b','#b9bcbf',[[.0165,-.56],[.0165,-.8],[.015,-.84],[.0,-.845]],[0,.055,0],[0,0,0],6);k.e('b','#d0d2d4',[[-.82,-.016],[-.9,-.0025],[-.905,0],[-.9,.0025],[-.82,.016]],.034,[0,.055,0],.002);k.o('b','#85888b',.0165,.005,[0,.055,-.6]);
  // ansa posterior en D amb gallet
  k.e('p','#17191a',[[.03,-.03],[.06,-.1],[.11,-.12],[.15,-.1],[.155,.06],[.12,.115],[.05,.12],[.03,.09]],.04,[0,.0,0],.011,[[[.07,-.05],[.098,-.082],[.118,-.07],[.12,.05],[.1,.078],[.065,.075]]]);k.e('p','#a32018',[[.066,.055],[.085,.05],[.08,-.01],[.066,-.005]],.016,[0,.0,0],.003);
  // ansa lateral
  k.o('n','#2a2c2e',.056,.007,[0,.055,-.43]);k.c('n','#2a2c2e',.007,.007,.06,[-.083,.055,-.43],[0,X,0]);k.t('g','#1a1b1c',[[0,0],[.014,.002],[.019,.012],[.0165,.03],[.019,.05],[.0165,.07],[.019,.09],[.0165,.11],[.022,.125],[0,.128]].map(a=>[a[0],a[1]]),[-.105,.055,-.43],[0,-X,0]);
  k.u('g','#141516',[[0,-.09,.14],[0,-.13,.16],[.01,-.17,.2],[.0,-.2,.28]],.0065,24)},
 radial:k=>{const C='#1f5f9e';
  k.e('p',C,[[.06,-.03],[.065,.045],[.02,.062],[-.1,.058],[-.22,.062],[-.26,.05],[-.262,-.02],[-.22,-.032],[-.1,-.028],[.02,-.04]],.084,[0,.015,0],.02);k.t('p','#1c1e20',[[.0,.085],[.03,.083],[.041,.07],[.042,.05],[.04,.04]],[0,.018,0]);for(const s of[-1,1])for(let i=0;i<6;i++)k.b('n','#0b0c0d',.004,.034,.004,[s*.0415,.02,-.17-i*.011],[0,0,0],.0015);
  // cap angular
  k.e('a','#b3b6b8',[[-.245,-.03],[-.245,.05],[-.3,.056],[-.345,.044],[-.36,.01],[-.35,-.03],[-.3,-.04]],.078,[0,.018,0],.012);for(const s of[-1,1])for(const z of[-.262,-.335])k.v(s*.0395,.045,z,.0045);k.c('p','#c62f22',.011,.011,.008,[0,.078,-.305],[X,0,0]);
  const c=[0,-.05,-.305];k.c('b','#a9acaf',.012,.012,.05,[c[0],-.03,c[2]],[X,0,0]);k.c('a','#8d8379',.112,.112,.003,c,[X,0,0],64);k.t('p','#7b2a20',[[.018,0],[.05,0],[.05,.0008],[.018,.0008]],[c[0],c[1]-.0012,c[2]],[-X,0,0]);k.t('b','#c8cbce',[[0,-.008],[.02,-.007],[.022,-.001],[.022,.002],[0,.003]],[c[0],c[1]-.006,c[2]],[X,0,0]);
  // protector
  {const q=[],g=(r,a)=>[c[2]-Math.sin(a)*r,0];const pts=[];for(let i=0;i<=26;i++){const a=PI*.5+PI*i/26-.0;pts.push(a)}const T=[];const P=(a,r,y)=>[c[0]+Math.cos(a-PI/2)*r,y,c[2]+Math.sin(a-PI/2)*r];const qd=(A,B,C_,D)=>T.push(...A,...B,...C_,...A,...C_,...D,...A,...C_,...B,...A,...D,...C_);for(let i=0;i<26;i++){const a=pts[i],b=pts[i+1];qd(P(a,.03,-.034),P(b,.03,-.034),P(b,.118,-.034),P(a,.118,-.034));qd(P(a,.118,-.034),P(b,.118,-.034),P(b,.121,-.062),P(a,.121,-.062))}const ge=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(T,3));ge.computeVertexNormals();k.cru('n','#3a3d40',ge)}
  k.c('n','#8d9093',.006,.006,.03,[-.05,.022,-.3],[0,X,0]);k.t('g','#191a1b',[[0,0],[.015,.002],[.02,.014],[.016,.035],[.0185,.06],[.0165,.09],[.02,.115],[0,.12]],[-.062,.022,-.3],[0,-X,0]);k.b('p','#111214',.018,.012,.1,[0,-.022,-.03],[.06,0,0],.005);k.u('g','#141516',[[0,.0,.08],[0,-.01,.13],[.02,-.06,.2],[.03,-.14,.22]],.006,26)},
 claus:k=>{const C='#dba417';
  k.e('p',C,[[.06,.03],[.06,.115],[.02,.135],[-.06,.135],[-.1,.12],[-.11,.03],[-.05,.012]],.072,[0,0,0],.012);k.t('p','#1c1e20',[[0,.085],[.02,.084],[.033,.072],[.036,.055],[.036,.045]],[0,.078,0]);for(const[x,y]of[[1,.11],[1,.04],[-1,.11],[-1,.04]])k.v(x*.036,y,.045,.0045);
  k.e('p','#1c1e20',[[.055,.02],[.05,-.06],[.062,-.115],[.02,-.125],[.008,-.06],[-.02,.02],[-.03,.03]],.04,[0,0,0],.009);k.e('n','#2a2c2e',[[-.03,.018],[-.018,-.03],[-.01,-.03],[-.014,.018]],.012,[0,0,0],.002);k.e('p','#1c1e20',[[-.018,-.045],[-.055,-.04],[-.065,.02],[-.058,.02],[-.048,-.034],[-.018,-.038]],.012,[0,0,0],.002);
  // boca d'alumini amb seguretat
  k.e('a','#c0c2c4',[[-.1,.035],[-.1,.115],[-.15,.1],[-.17,.075],[-.235,.07],[-.235,.05],[-.17,.042]],.036,[0,0,0],.006);k.b('b','#d0d3d5',.014,.012,.05,[0,.045,-.245],[0,0,0],.003);k.u('b','#c9ccce',[[.014,.07,-.16],[.014,.05,-.21],[.01,.045,-.262],[-.01,.045,-.262],[-.014,.05,-.21],[-.014,.07,-.16]],.003,30);
  // carregador inclinat amb tira de claus
  k.e('b','#aeb1b4',[[.05,-.1],[.045,-.13],[-.2,.012],[-.2,.046]],.03,[0,0,0],.004);k.e('p','#1c1e20',[[.055,-.092],[.045,-.138],[-.01,-.108],[.0,-.07]],.036,[0,0,0],.006);for(let i=0;i<16;i++)k.c('b','#c8a24c',.0016,.0016,.03,[.0165,-.062+i*.0075,-.03-i*.0129],[1.05,0,0],8);
  k.c('b','#b58a3c',.008,.008,.03,[0,-.13,.045],[X,0,0]);k.u('g','#1a3f6b',[[0,-.145,.045],[0,-.19,.06],[.01,-.24,.12],[.03,-.27,.2]],.0065,26)},
 serra:k=>{const C='#1f5f9e',b=[-.036,-.005,-.15];
  // base amb ranura
  k.b('a','#b5b7b9',.145,.004,.3,[.03,-.072,-.15],[0,0,0],.0015);k.b('a','#a9abad',.004,.014,.3,[.1,-.066,-.15],[0,0,0],.0015);
  // disc dentat de vídia
  {const s=new THREE.Shape(),n=40;for(let i=0;i<n;i++){const a=i/n*PI*2,d=PI*2/n,p=(r,x)=>[Math.cos(a+x)*r,Math.sin(a+x)*r];if(!i)s.moveTo(...p(.088,0));s.lineTo(...p(.095,d*.1));s.lineTo(...p(.0945,d*.35));s.lineTo(...p(.087,d*.5));s.lineTo(...p(.088,d))}const g=new THREE.ExtrudeGeometry(s,{depth:.002,bevelEnabled:false}).rotateY(X).translate(b[0]-.001,b[1],b[2]);k.cru('b','#dfe2e4',g)}
  k.t('b','#85888b',[[0,-.008],[.018,-.007],[.02,0]],b,[0,X,0]);k.v(b[0]-.009,b[1],b[2],.008);
  // carcassa superior del disc
  {const q=[],z=b[2];for(let i=0;i<=20;i++){const a=PI*i/20-.1;q.push([z+Math.cos(a)*.108,b[1]+Math.sin(a)*.108])}k.e('a','#9da0a3',q.concat([[z-.108,-.02],[z+.108,-.02]]),.034,[b[0]-.002,0,0],.007,[[[z-.07,-.01],[z-.05,.035],[z,.06],[z+.05,.035],[z+.07,-.01]]]);k.e('p','#c8201a',[[z+.09,-.03],[z+.1,0],[z+.09,.03],[z+.075,.02],[z+.08,-.03]],.03,[b[0]-.002,0,0],.003)}
  // motor transversal
  k.t('p',C,[[0,.13],[.03,.128],[.043,.112],[.046,.07],[.048,.0],[.044,-.012]],[-.02,.018,-.16],[0,X,0]);for(let i=0;i<7;i++){const a=i*PI/3.5;k.b('n','#0b0c0d',.03,.004,.006,[.085,.018+Math.sin(a)*.0435,-.16+Math.cos(a)*.0435],[-a,0,0],.0015)}k.t('p','#1c1e20',[[0,.135],[.02,.134],[.028,.127]],[-.02,.018,-.16],[0,X,0]);
  // ansa en arc
  k.e('p',C,[[.05,-.02],[.065,.05],[.03,.115],[-.05,.145],[-.16,.14],[-.2,.1],[-.19,.05],[-.14,.05],[-.02,-.015]],.04,[.016,0,0],.011,[[[.025,.03],[.02,.06],[-.0,.088],[-.055,.108],[-.125,.104],[-.145,.085],[-.12,.07],[-.03,.03]]]);k.e('p','#111214',[[-.03,.1],[-.085,.108],[-.08,.088],[-.04,.084]],.018,[.016,0,0],.003);k.t('g','#191a1b',[[0,.05],[.015,.048],[.018,.03],[.014,.0]],[.016,.105,-.235],[PI,0,0]);
  k.u('g','#141516',[[.016,.01,.055],[.016,-.01,.11],[.02,-.06,.18],[.03,-.14,.2]],.006,26)},
 bazooka:k=>{const c='#59633d';
  k.t('y',c,[[.0505,.66],[.053,.665],[.053,-.02],[.0505,-.02]],[0,.08,-.1]);k.t('y',c,[[.05,.0],[.0535,.0],[.0535,-.68],[.05,-.68]],[0,.08,-.1]);k.t('n','#101112',[[.05,.66],[.049,.3],[0,.3]],[0,.08,-.1]);k.t('n','#101112',[[.05,-.7],[.049,-.35],[0,-.35]],[0,.08,-.1]);
  // maneguet d'unió, campana posterior i protector de boca
  k.t('y','#4d5635',[[.053,.06],[.06,.056],[.061,.01],[.061,-.03],[.06,-.055],[.053,-.06]],[0,.08,-.1]);for(const z of[.045,-.045])k.o('y','#3d452b',.0605,.0025,[0,.08,-.1+z]);k.t('y',c,[[.053,.63],[.056,.64],[.066,.69],[.076,.725],[.0775,.735],[.0745,.733],[.062,.69],[.051,.64]],[0,.08,-.1]);
  k.t('y','#4d5635',[[.053,-.64],[.058,-.645],[.066,-.68],[.0705,-.7],[.07,-.706],[.052,-.69]],[0,.08,-.1]);for(const z of[-.5,-.25,.25,.5])k.o('y','#4d5635',.0535,.0018,[0,.08,-.1+z]);
  // empunyadura amb gallet, guardamà i culata de fusta
  k.e('f','#b9916a',[[.03,.03],[.045,-.085],[.012,-.1],[-.008,-.09],[-.018,.03]],.034,[0,0,0],.008);k.b('y','#3d452b',.03,.02,.13,[0,.028,-.03],[0,0,0],.005);k.u('n',GR,[[0,.02,-.02],[0,-.03,-.03],[0,-.035,-.065],[0,0,-.08],[0,.022,-.08]],.0032,30);k.u('b','#a9acaf',[[0,.02,-.045],[0,-.005,-.04],[0,-.022,-.046]],.003,12);
  k.e('f','#b9916a',[[-.235,.032],[-.24,-.08],[-.262,-.088],[-.285,-.08],[-.28,.032]],.034,[0,0,0],.008);k.b('y','#3d452b',.03,.014,.08,[0,.029,-.26],[0,0,0],.004);
  k.e('f','#b28b66',[[.22,.032],[.2,-.02],[.22,-.055],[.36,-.07],[.385,-.05],[.38,.032]],.036,[0,0,0],.01,[[[.255,.01],[.25,-.015],[.265,-.03],[.33,-.035],[.345,-.02],[.34,.01]]]);
  // mira plegable, caixa de contactes i corretja
  k.b('y','#3d452b',.014,.05,.03,[-.056,.115,-.28],[0,0,.25],.003);k.o('n',GR,.019,.0025,[-.068,.158,-.28]);k.b('n',GR,.002,.036,.002,[-.068,.158,-.28]);k.b('n',GR,.036,.002,.002,[-.068,.158,-.28]);k.u('n',GR,[[-.054,.1,-.62],[-.066,.13,-.62],[-.068,.155,-.62]],.003,12);k.b('y','#4d5635',.028,.022,.07,[0,.142,.5],[0,0,0],.004);k.u('b','#a9683a',[[.006,.15,.53],[.02,.15,.57],[.05,.13,.6]],.0016,16);
  k.u('g','#8a7a50',[[.05,.06,.3],[.066,-.04,.2],[.07,-.12,-.0],[.066,-.06,-.25],[.052,.05,-.36]],.007,50);for(const z of[.3,-.36])k.o('n',GR,.012,.002,[.056,.06,z],[0,X,0]);k.b('y','#e0c02a',.0008,.018,.13,[.0537,.09,.16],[0,0,0],.0002)},
 javelin:k=>{const c='#5b6344',d='#454d33';
  k.t('y',c,[[.066,.5],[.0715,.498],[.0715,-.5],[.066,-.5]],[0,.09,-.02]);for(const z of[-.3,-.12,.08,.28])k.t('y',d,[[.0715,z+.012],[.075,z+.009],[.075,z-.009],[.0715,z-.012]],[0,.09,-.02]);
  // topalls d'escuma als extrems, amb cares
  for(const s of[-1,1]){k.t('g','#26282a',[[.06,.05],[.088,.048],[.0985,.036],[.0985,-.036],[.088,-.048],[.06,-.05]],[0,.09,-.02+s*.515],[0,0,0],8);k.t('p','#16181a',[[0,0],[.062,0]],[0,.09,-.02+s*.551],[s>0?0:PI,0,0]);k.t('y',d,[[.0,.006],[.045,.005],[.05,-.002]],[0,.09,-.02+s*.55],[s>0?PI:0,0,0])}
  // unitat d'observació amb dues òptiques
  k.e('y','#565e40',[[.06,-.05],[.065,.06],[.03,.1],[-.1,.105],[-.15,.085],[-.155,-.05],[-.1,-.08],[.02,-.075]],.17,[-.165,.06,-.09],.018);k.b('y',d,.03,.06,.09,[-.078,.075,-.09],[0,0,0],.006);
  for(const[x,y,r]of[[-.2,.105,.034],[-.125,.05,.026],[-.205,.02,.02]]){k.t('n',NE,[[r*.8,0],[r*1.15,.001],[r*1.2,.03],[r*1.1,.045]],[x,y,-.29],[0,0,0]);k.s('v','#27304a',r*.95,[x,y,-.268],[1,1,.32])}
  k.t('g','#191a1b',[[.02,0],[.034,.002],[.037,.03],[.03,.045],[.024,.05]].map(a=>[a[0],a[1]]),[-.165,.09,-.02],[0,0,0]);k.s('v','#1c2230',.02,[-.165,.09,.01],[1,1,.3]);
  for(const s of[-1,1]){k.e('g','#1b1c1e',[[.02,.0],[.035,-.1],[.005,-.11],[-.02,-.1],[-.025,.0]],.034,[-.165+s*.1,.045,-.06],.009);for(let i=0;i<3;i++)k.c('p',i?'#3a3d40':'#a32018',.0045,.0045,.006,[-.165+s*.1,.05-i*.014,-.03],[0,0,0],14)}
  for(let i=0;i<6;i++)k.b('n','#0f1011',.1,.003,.006,[-.165,.166,-.15+i*.014],[0,0,0],.001);
  k.e('g','#26282a',[[.02,.018],[.03,-.035],[.1,-.05],[.2,-.045],[.22,.018]],.09,[0,.0,.02],.012);k.u('g','#5d5a42',[[.07,.07,.38],[.09,-.04,.3],[.095,-.13,.05],[.09,-.06,-.25],[.072,.06,-.38]],.008,50);k.b('y','#d9b92a',.0008,.016,.18,[.0722,.1,.02],[0,0,0],.0002)}};
// ---------- Models escanejats o esculpits: escala, gir i posició de l'empunyadura
const q=(x,y,z)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z));
const MOD={pistola:{s:.225,y:PI,g:[0,.3,.325]},revolver:{s:.3,y:PI,g:[0,.2,.36]},escopeta:{s:1.12,y:PI,g:[0,.1,.215]},subfusell:{s:.62,y:PI,g:[0,.29,.03]},fusell:{s:.9,y:PI,g:[0,.115,.225]},precisio:{s:1.16,y:PI,g:[0,.075,.225]},metralladora:{s:1.16,y:PI,g:[0,.14,.235]},granades:{s:.78,y:PI,g:[0,.09,.165]},rpg:{s:1.04,y:PI,g:[0,.06,.245]},
 maca:{m:new THREE.Matrix4().makeBasis(new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,-1),new THREE.Vector3(-1,0,0)),z:-.48},destral:{m:new THREE.Matrix4().makeBasis(new THREE.Vector3(-1,0,0),new THREE.Vector3(0,0,-1),new THREE.Vector3(0,-1,0)),z:-.24,s:1.05},pala:{m:new THREE.Matrix4().makeBasis(new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,1),new THREE.Vector3(0,-1,0)),z:-.5},trepant:{s:1.2,y:-X,g:[0,.085,.0]}};
const C={},GL=new GLTFLoader();
const carrega=k=>C[k]||=(async()=>{if(FET[k]){const t=taller();FET[k](t);const[g,ks]=t.f(),m=mats();return[{g,m:ks.map(i=>m[i])}]}
 const d=MOD[k],s=(await GL.loadAsync(`ar_${k}.glb`)).scene,M=d.m?new THREE.Matrix4().makeTranslation(0,0,d.z).multiply(new THREE.Matrix4().makeScale(d.s||1,d.s||1,d.s||1)).multiply(d.m):new THREE.Matrix4().makeScale(d.s,d.s,d.s).multiply(new THREE.Matrix4().makeTranslation(-d.g[0],-d.g[1],-d.g[2])).multiply(new THREE.Matrix4().makeRotationY(d.y));
 s.updateMatrixWorld(true);const o=[];s.traverse(e=>{if(!e.isMesh)return;const m=e.material;for(const t of[m.map,m.normalMap,m.roughnessMap])if(t)t.anisotropy=8;m.envMapIntensity=1.25;o.push({g:e.geometry,m,M:M.clone().multiply(e.matrixWorld)})});return o})();
// grup que s'omple quan el model és a punt; llum: il·luminació pròpia per a l'interior de la botiga
const LL=new Map(),aclareix=(m,f)=>{const k=m.uuid+f;if(!LL.has(k)){const c=m.clone();c.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*${f.toFixed(2)};`)};c.customProgramCacheKey=()=>'arm'+f;c.envMapIntensity*=1.5;LL.set(k,c)}return LL.get(k)};
export const arma3d=(k,llum=0,fi)=>{const G=new THREE.Group();G.name=k;carrega(k).then(P=>{for(const p of P){const mm=llum?(Array.isArray(p.m)?p.m.map(m=>aclareix(m,llum)):aclareix(p.m,llum)):p.m,m=new THREE.Mesh(p.g,mm);if(p.M){m.matrixAutoUpdate=false;m.matrix.copy(p.M)}m.castShadow=!llum;G.add(m)}G.updateMatrixWorld(true);fi?.(G)}).catch(e=>console.warn('arma',k,e));return G};
export const esModel=k=>!!(FET[k]||MOD[k]);

import * as THREE from 'three';
import {MapControls} from 'three/addons/controls/MapControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {N8AOPass} from 'n8ao';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {makeGame} from './game.js';
import {makeWorld} from './world.js';
import {equip} from './equip.js';
import {facanes} from './facana.js';
import {equip2} from './equip2.js';
import {equip3} from './equip3.js';
import {verd} from './verd.js';
import {pell} from './pell.js';
import {aigua} from './aigua.js';
import {tanques} from './tanques.js';
import {especies,arbres} from './arbres.js';
import {sindicat} from './sindicat.js';
import {reria} from './reria.js';
import {reria2} from './reria2.js';
import {passeig} from './passeig.js';
import {escola} from './escola.js';
import {futbol} from './futbol.js';
import {maragall} from './maragall.js';
import {forn} from './forn.js';
import {terra} from './terra.js';
import {llegeix as llegeixF,prepara as preparaF,posa as posaF,aparta as apartaF} from './foto.js';
import {coop} from './coop.js';
import {cerralsa} from './cerralsa.js';
import {reria3} from './reria3.js';
import {prepara,gi,capes} from './gi.js';
import {mobil,to} from './mobil.js';
import {pau} from './pau.js';
import {fabrica} from './fabrica.js';
import {destrossa} from './destrossa.js';
const $=i=>document.getElementById(i),mob=matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad/i.test(navigator.userAgent);if(mob)document.body.classList.add('mob');let MO=null,tM=0;const pot=mob&&(navigator.deviceMemory||0)>=8&&navigator.hardwareConcurrency>=8;
// Ejes: x = este, y = altura, z = sur. Metros desde el centro del área (UTM 31N 357125, 4580575).
const H=625,gpu=(()=>{try{const g=document.createElement('canvas').getContext('webgl2',{powerPreference:'high-performance'}),x=g.getExtension('WEBGL_debug_renderer_info'),n=x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):'';g.getExtension('WEBGL_lose_context')?.loseContext();return n}catch{return''}})(),ult=!mob&&(/NVIDIA|GeForce|RTX|Radeon RX|Arc\(TM\) [AB]\d/i.test(gpu)||/[?&]ultra/.test(location.search)),gn=(gpu.match(/(NVIDIA )?(GeForce )?(RTX|GTX) ?\d+[^(,]*|AMD Radeon[^(,]*(\(TM\)[^(,]*)?|Intel[^,(]*(\([RT]M?\)[^,(]*)*/)||[gpu.slice(0,40)])[0].trim();let GI=null;if(!mob||pot)prepara();


async function load(){
  const F=['town.json','land.json','o0.jpg','o1.jpg','o2.jpg','ao.jpg','mask.jpg','leaf.png','mat_c.jpg','mat_n.jpg','gnd.jpg','cut.png','road.json'],tot=[.95e6,1.15e6,4.4e6,1.2e6,1.2e6,.4e6,.4e6,.74e6,.5e6,1.44e6,2.4e6,.07e6,5.5e6],got=F.map(()=>0),sum=tot.reduce((a,b)=>a+b);
  const get=async(f,i)=>{const r=await fetch(f);if(!r.ok)throw Error(f+' '+r.status);const rd=r.body.getReader(),c=[];
    for(;;){const{done,value}=await rd.read();if(done)break;c.push(value);got[i]=Math.min(tot[i],got[i]+value.length);$('lb').style.width=got.reduce((a,b)=>a+b)/sum*100+'%'}
    return new Blob(c,{type:f.endsWith('jpg')?'image/jpeg':f.endsWith('png')?'image/png':'application/json'})};
  const B=await Promise.all(F.map(get));
  const J=[JSON.parse(await B[0].text()),JSON.parse(await B[1].text())];
  J[0].img=Object.fromEntries(await Promise.all([['g_brick','g_brick'],['atlas','atlas'],...J[0].ph.map(p=>[p[0],'f_'+p[0]]),...J[0].fc.flatMap(f=>[[f[0],f[0]],...(f[9].some(e=>e[0]=='bay')?[[f[0]+'b',f[0]+'b'],[f[0]+'s',f[0]+'s']]:[])])].map(async p=>{const im=new Image();im.src=p[1]+'.webp';await im.decode();const t=new THREE.Texture(im);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;t.needsUpdate=true;return[p[0],t]})));
  J[1].road=JSON.parse(await B[12].text());J[0].foto=await llegeixF();if(J[0].foto)preparaF(J[0],J[0].foto);
  const T=await Promise.all(B.slice(2,12).map(async b=>{const im=new Image();im.src=URL.createObjectURL(b);await im.decode();const t=new THREE.Texture(im);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;t.needsUpdate=true;return t}));
  return[...J,...T];
}
const i16=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Int16Array(u.buffer)};

function start([town,land,tx0,tx1,tx2,txA,txM,txL,mc,mn,gd,cut]){
for(const t of[txA,txM])t.colorSpace=THREE.NoColorSpace;
// Materiales: 10 capas de 512 px en una textura en array. 0 teja, 1 revoco, 2 mampostería, 3 sillar, 4 chapa, 5 rasilla, 6 asfalto, 7 adoquín, 8 tierra, 9 hierba
const strip=t=>{const c=document.createElement('canvas');c.width=512;c.height=5120;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(t.image,0,0);return c},cC=strip(mc),cN=strip(mn);
const arr=c=>{const t=new THREE.DataArrayTexture(new Uint8Array(c.getContext('2d').getImageData(0,0,512,5120).data.buffer),512,512,10);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=mob?4:16;t.needsUpdate=true;return t};
const MC={value:arr(cC)},MN={value:arr(cN)},AO={value:txA},MK={value:txM};
const GN8=mob?512:1024,gstr=(()=>{const n=GN8,c=document.createElement('canvas');c.width=n;c.height=n*8;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(gd.image,0,0,n,n*8);const A=new Uint8Array(x.getImageData(0,0,n,n*8).data.buffer),B=new Uint8Array(A.length),K=[1.5,1.1,2.4,2.4,2.6,3.2,2.4,1.2];
  for(let l=0;l<8;l++){const o=l*n*n,h=new Float32Array(n*n);for(let i=0;i<n*n;i++)h[i]=(A[(o+i)*4]+A[(o+i)*4+1]+A[(o+i)*4+2])/320;const k=K[l]*n/1024;
   for(let y=0;y<n;y++)for(let X=0;X<n;X++){const i=y*n+X,r=y*n+(X+1)%n,q=y*n+(X+n-1)%n,u=((y+1)%n)*n+X,d=((y+n-1)%n)*n+X,dx=(h[q]-h[r])*k,dy=(h[d]-h[u])*k,L=1/Math.sqrt(dx*dx+dy*dy+1),j=(o+i)*4;B[j]=dx*L*127+128;B[j+1]=dy*L*127+128;B[j+2]=Math.min(255,140+h[i]*95);B[j+3]=255}}
  const mk=d=>{const t=new THREE.DataArrayTexture(d,n,n,8);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=mob?4:16;t.needsUpdate=true;return t};return[{value:mk(A)},{value:mk(B)}]})();
const GS=`uniform mediump sampler2DArray gC,gM;vec3 gc,gn;
// Mezcla dos tomas desplazadas de la misma foto para que no se note la repetición
void gs(vec2 u,float l,float no){vec2 dx=dFdx(u),dy=dFdy(u);if(no<.5){gc=textureGrad(gC,vec3(u,l),dx,dy).rgb*2.38;gn=textureGrad(gM,vec3(u,l),dx,dy).xyz;return;}
 float k=(ns(u*.63)*.65+ns(u*1.9+7.)*.35)*8.,i=floor(k),f=fract(k);vec2 a=sin(vec2(3.,7.)*i)*1.7,b=sin(vec2(3.,7.)*(i+1.))*1.7;vec3 c1=textureGrad(gC,vec3(u+a,l),dx,dy).rgb,c2=textureGrad(gC,vec3(u+b,l),dx,dy).rgb;float m=smoothstep(.2,.8,f-.12*(c1.r+c1.g+c1.b-c2.r-c2.g-c2.b));gc=mix(c1,c2,m)*2.38;gn=mix(textureGrad(gM,vec3(u+a,l),dx,dy).xyz,textureGrad(gM,vec3(u+b,l),dx,dy).xyz,m);}
vec3 g2n(vec3 t,float s){gA*=mix(1.,t.z*1.15,.55);vec2 n=(t.xy*2.-1.)*s;return vec3(n,sqrt(max(.08,1.-dot(n,n))));}
`;
const one=(k,u,v,srgb)=>{const c=document.createElement('canvas');c.width=c.height=512;c.getContext('2d').drawImage(srgb?cC:cN,0,k*512,512,512,0,0,512,512);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(u,v);t.anisotropy=16;return t};
const matl=(k,col,u,v)=>new THREE.MeshStandardMaterial({color:new THREE.Color(col).multiplyScalar(2.3),map:one(k,u,v,1),normalMap:one(k,u,v,0),roughness:.92,flatShading:true});
const GN=`
uniform mediump sampler2DArray mC,mN;uniform sampler2D aoT;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
uniform sampler2D pA,pB,pC;uniform mediump sampler2DArray iC,iN;uniform float iO;
float fb3(vec2 p){return ns(p)*.5+ns(p*2.13+3.1)*.3+ns(p*4.7+8.3)*.2;}
float vora(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),c=i+g;vec2 o=g+vec2(h1(c),h1(c+17.3))-f;float d=dot(o,o);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
// pell fotogràfica: dos arrebossats i un formigó a escales diferents, girats perquè no es repeteixin
vec3 pell(vec3 col,vec2 P,float k,inout vec2 nb){vec2 Q=mat2(.829,.559,-.559,.829)*P;vec3 a=texture2D(pB,P/2.1).rgb,b=texture2D(pB,Q/5.3+.37).rgb,c=texture2D(pA,P/1.35).rgb,d=texture2D(pA,Q/3.1+.2).rgb;
 float l=a.r*.45+b.r*.55-.5,m=c.b*.5+d.b*.5-.5,gr=texture2D(pB,Q/7.7+.61).g*.6+a.g*.4;
 col*=1.+k*(l*1.05+m*.6);col*=mix(vec3(1.),vec3(.70,.645,.575),smoothstep(.56,.24,gr)*.62*k);col=mix(col,vec3(dot(col,vec3(.33)))*vec3(1.12,1.1,1.05),smoothstep(.55,.8,b.r)*.28*k);

 if(iO>.5){vec2 u1=P/3.3,u2=Q/4.9+.37;float w=smoothstep(.38,.62,ns(P*.31+5.)*.7+ns(P*1.1)*.3);vec3 x1=texture(iC,vec3(u1,0.)).rgb,x2=texture(iC,vec3(u2,0.)).rgb,xr=mix(x1,x2,w)*2.38;col*=mix(vec3(1.),xr,min(1.,k)*.68);vec3 n1=texture(iN,vec3(u1,0.)).xyz,n2=texture(iN,vec3(u2,0.)).xyz;nb+=k*(mix(n1.xy,n2.xy,w)*2.-1.)*.55;}
 nb+=k*((c.xy*2.-1.)*.85+(d.xy*2.-1.)*.45+vec2(a.b-.5,0.)*.3);return col;}
vec3 vellesa(vec3 col,vec2 P,float v,float dt,float vell,float pelat,inout vec2 nb){
 float sol=fb3(P*.23),z2=fb3(P*.61+4.),g0=dot(col,vec3(.33));col=mix(col,mix(vec3(g0),col,.55)*1.14,smoothstep(.46,.72,sol)*.75*vell);col*=mix(vec3(1.),vec3(.86,.80,.72),smoothstep(.52,.78,z2)*.7*vell);
 float rg=fb3(vec2(P.x*3.1,P.y*.16)),r2=ns(vec2(P.x*9.,P.y*.3+2.)),r3=ns(vec2(P.x*31.,P.y*.5));float lg=.5+2.6*ns(vec2(P.x*1.3,2.));col*=mix(vec3(1.),vec3(.58,.53,.47),smoothstep(.38,.72,rg*.6+r2*.28+r3*.12)*(1.-smoothstep(0.,lg,dt))*.85*vell);col*=mix(vec3(1.),vec3(.80,.76,.70),(1.-smoothstep(0.,.55,dt))*.6*vell);
 float hh=.4+.95*fb3(vec2(P.x*.75,3.))+.2*ns(P*5.)+.07*ns(P*17.),hm=1.-smoothstep(hh-.2,hh+.05,v);col*=mix(vec3(1.),vec3(.69,.63,.55),hm*.75*vell);col=mix(col,vec3(.66,.63,.57),smoothstep(.11,.0,abs(v-hh))*.34*vell*ns(P*7.));
 if(pelat>.01&&iO>.5){vec2 e=P/4.6;vec4 t=texture(iC,vec3(e,4.));float zo=smoothstep(.50,.62,fb3(P*.19+31.)+(vell-.55)*.30),pe=t.a*zo*step(.38,vell);col*=mix(vec3(1.),t.rgb*2.38,(1.-t.a)*zo*.85);col=mix(col,pow(t.rgb*1.55,vec3(1.35)),pe);nb+=(texture(iN,vec3(e,4.)).xy*2.-1.)*zo*(.5+.9*t.a);}
 else if(pelat>.01){float pl=fb3(P*.55+9.)*.70+ns(P*6.)*.14+texture2D(pB,P/1.7).g*.10+(1.-smoothstep(0.,2.2,v))*.12,th=mix(.88,.675,vell),pe=smoothstep(th-.005,th+.005,pl)*step(.45,vell)*pelat;if(pe>.01){vec3 t=texture2D(pB,P/1.1).rgb;vec3 mo=mix(vec3(.43,.36,.28),vec3(.56,.49,.40),ns(P*.8+4.))*(.45+1.1*t.g);col=mix(col,mo,pe);nb+=pe*(texture2D(pA,P/.8).xy*2.-1.)*1.6;}float ed=smoothstep(th-.028,th-.004,pl)*(1.-pe)*step(.45,vell)*pelat;col*=1.-.28*ed;float e2=smoothstep(.02,.0,abs(pl-th))*pelat;nb+=vec2(0.,e2*.5*step(.45,vell));}
 // esquerdes fines i trencades, només en algunes zones
 vec2 cq=P*vec2(.5,.33)+(vec2(ns(P*7.),ns(P*7.+5.))-.5)*.085+(vec2(ns(P*23.),ns(P*23.+9.))-.5)*.03;float cz=smoothstep(.56,.70,fb3(P*.27+21.))*smoothstep(.25,.5,vell),fw=max(length(fwidth(P))*.5,.0012),wd=.0011+.0026*ns(P*2.3),cr=(1.-smoothstep(wd,wd+fw,vora(cq)))*cz*min(1.,wd*1.6/fw+.12);col*=1.-.6*cr;nb+=vec2(.4,-.4)*cr;return col;}
vec3 gN;float gR,gA;vec3 gT,gB;
vec3 tn(vec3 q){vec3 t=texture(mN,q).xyz;gA*=mix(1.,t.z,.6);vec2 n=(t.xy*2.-1.)*(q.z>1.5&&q.z<3.5?.55:q.z>.5&&q.z<1.5?.22:.85);return vec3(n,sqrt(max(.05,1.-dot(n,n))));}
`;
const hook=s=>{s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <normal_fragment_maps>','normal=normalize(gT*gN.x+gB*gN.y+normal*gN.z);').replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=.22+.78*gA;reflectedLight.indirectSpecular*=gA*gA;reflectedLight.directSpecular*=smoothstep(.2,.8,gA);')};
{const K='shadowmap_pars_fragment',c=THREE.ShaderChunk[K],m='#if defined( SHADOWMAP_TYPE_PCF )';
 const f=`float pcss(sampler2D sm,vec2 sz,float rad,vec3 c){float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831,b=0.,n=0.;float sr=max(rad*.011,2.5/sz.x);
 for(int i=0;i<PN1;i++){float r=sqrt((float(i)+.5)/float(PN1)),t=float(i)*2.39996+a;float d=unpackRGBAToDepth(texture2D(sm,c.xy+vec2(cos(t),sin(t))*r*sr));if(d<c.z){b+=d;n++;}}
 if(n<.5)return 1.;float w=clamp((c.z-b/n)*rad,1.1/sz.x,sr*1.1),s=0.;for(int i=0;i<PN2;i++){float r=sqrt((float(i)+.5)/float(PN2)),t=float(i)*2.39996+a;s+=step(c.z,unpackRGBAToDepth(texture2D(sm,c.xy+vec2(cos(t),sin(t))*r*w)));}return s/float(PN2);}
`.replaceAll('PN1',mob?'6':ult?'24':'16').replaceAll('PN2',mob?'9':ult?'48':'32');
 if(c.includes(m)&&c.includes('float getShadow('))THREE.ShaderChunk[K]=c.replace('float getShadow(',f+'float getShadow(').replace(m,'#if 1\nshadow=pcss(shadowMap,shadowMapSize,shadowRadius,shadowCoord.xyz);\n#elif defined( SHADOWMAP_TYPE_PCF )')}
const R=new THREE.WebGLRenderer({canvas:$('v'),antialias:true,powerPreference:'high-performance',stencil:false});
R.setPixelRatio(Math.min(devicePixelRatio,mob?pot?2.1:1.6:2));
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
R.toneMapping=THREE.AgXToneMapping;if(mob)to(R);
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xffffff,90,6500);
const cam=new THREE.PerspectiveCamera(50,1,1,24000);
const U={night:{value:0},mode:{value:0},sel:{value:-1}};
let nearTrees=()=>false,WD=null,wk=false;let dirty=true,shadowDirty=true,sized=null,GA={on:false},lampOff=false;

// ---------- Terreno: casco a 2,5 m, entorno de 4 km y horizonte de 20 km
const T0=i16(land.t0);
function ground(x,z){const n=501,u=Math.min(499.999,Math.max(0,(x+H)/2.5)),v=Math.min(499.999,Math.max(0,(z+H)/2.5)),i=u|0,j=v|0,a=u-i,b=v-j,k=j*n+i;
  return((T0[k]*(1-a)+T0[k+1]*a)*(1-b)+(T0[k+n]*(1-a)+T0[k+n+1]*a)*b)/100}
function terrain(A,n,size,k,step,hole,tex,dy){
  const m=(n-1)/step+1,P=new Float32Array(m*m*3),uv=new Float32Array(m*m*2),I=[],s=size/(m-1);
  for(let j=0;j<m;j++)for(let i=0;i<m;i++){const q=j*m+i;P[q*3]=i*s-size/2;P[q*3+1]=A[j*step*n+i*step]/k+dy;P[q*3+2]=j*s-size/2;uv[q*2]=i/(m-1);uv[q*2+1]=1-j/(m-1)}
  for(let j=0;j<m-1;j++)for(let i=0;i<m-1;i++){const x=i*s-size/2,z=j*s-size/2;if(x>=-hole&&x+s<=hole&&z>=-hole&&z+s<=hole)continue;const a=j*m+i;I.push(a,a+m,a+1,a+1,a+m,a+m+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(I);g.computeVertexNormals();
  const M=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:tex,roughness:1}));M.receiveShadow=true;scene.add(M);return M}
const IA=capes({mob,pot,R,fi:()=>{dirty=true}});Object.assign(U,IA);
const core=terrain(T0,501,1250,100,mob?2:1,0,tx0,0);
core.material.onBeforeCompile=s=>{Object.assign(s.uniforms,IA);s.uniforms.mC=MC;s.uniforms.mN=MN;s.uniforms.aoT=AO;s.uniforms.mk=MK;s.uniforms.cut={value:cut};s.uniforms.gC=gstr[0];s.uniforms.gM=gstr[1];s.vertexShader='varying vec3 vP;varying vec3 vT1,vB1;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vT1=normalMatrix*vec3(1.,0.,0.);vB1=normalMatrix*vec3(0.,0.,1.);');
  s.fragmentShader='varying vec3 vP;varying vec3 vT1,vB1;uniform sampler2D mk,cut;uniform float night;'+GN+GS+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
if(texture2D(cut,vMapUv).r>.5)discard;vec2 w=vP.xz;vec3 k=texture2D(mk,vMapUv).rgb;float so=max(0.,1.-k.r-k.g);k.b*=so;so-=k.b;gA=texture2D(aoT,vMapUv).r*.72+.28;gT=normalize(vT1);gB=normalize(vB1);gR=.95-.12*k.r;
float cam=length(vViewPosition),pt=smoothstep(.42,.62,ns(w*.16+3.)*.6+ns(w*.7)*.4);vec3 d=vec3(0.),n=vec3(0.);
gs(w/3.1,3.,1.);vec3 a1=gc,n1=g2n(gn,.9);gs(w/2.7,4.,1.);d+=mix(a1,gc,pt)*so;n+=mix(n1,g2n(gn,.9),pt)*so;
if(k.b>.02){gs(w/2.2,6.,1.);vec3 g1=gc,gg=g2n(gn,1.);gs(w/2.4,5.,1.);float dr=smoothstep(.45,.7,ns(w*.3+9.));d+=mix(g1,gc*vec3(1.05,1.,.85),dr)*k.b;n+=mix(gg,g2n(gn,1.),dr)*k.b;}
if(k.r>.02){gs(w/2.6,0.,1.);d+=gc*k.r;n+=g2n(gn,.7)*k.r;}if(k.g>.02){gs(w/3.,1.,1.);d+=gc*k.g*1.12;n+=g2n(gn,.6)*k.g;}
d*=.88+.24*ns(w*.31);vec3 far1=texture(gC,vec3(w.yx/19.,3.)).rgb*2.38;d=mix(d,d*far1,.4*(so+k.b));
vec3 c=diffuseColor.rgb;c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.84);c=mix(c,vec3(.58,.545,.49),k.g*.75);c=mix(c,c*1.25,k.r);float cl=dot(c,vec3(.33));c=mix(c,max(c,vec3(.11,.095,.075)),1.-smoothstep(25.,120.,cam));c/=1.+1.5*max(0.,dot(c,vec3(.33))-.24);d=mix(vec3(1.),d,mix(1.9,1.25,smoothstep(3.,28.,cam)));diffuseColor.rgb=c*max(d,vec3(.1))*.60;
gN=normalize(n);gA=max(gA,.12);`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.62,.32)*night*max(k.r*.55,k.g)*.3;');s.uniforms.night=U.night;hook(s)};
const far=t=>{t.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat g0=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(g0),diffuseColor.rgb,.84)*.85;')}};
far(terrain(i16(land.t1),201,4000,20,1,H,tx1,-.35));far(terrain(i16(land.t2),257,20000,20,1,2000,tx2,-4));

// ---------- Calles: calzada, aceras de panot y bordillo elevado
{const u8=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u},D=land.road,p=i16(D.p),an=u8(D.a),ty=u8(D.t),ix=new Uint32Array(u8(D.i).buffer),cb=i16(D.c),n=p.length/2,P=new Float32Array(n*3),K=new Float32Array(n*2);
 const GX=[[-430,137.3],[-420,136.4],[-400,135],[-380,133.4],[-360,132],[-340,131.8],[-320,130.6],[-300,128],[-280,126.7],[-260,124.8],[-240,123.1],[-220,122.5],[-204,121.8]],GD=(x,n)=>{if(n<-440||n>-204)return false;let i=1;while(i<GX.length-1&&n>GX[i][0])i++;const[a,u]=GX[i-1],[b,v]=GX[i];return Math.abs(x-(u+(v-u)*(n-a)/(b-a)))<6.2};
 const UP=.13;for(let i=0;i<n;i++){const x=p[i*2]/50,z=-p[i*2+1]/50;P[i*3]=x;P[i*3+1]=ground(x,z)+.045+(ty[i]==6?.012:ty[i]==2||ty[i]==3?UP:0);P[i*3+2]=z;K[i*2]=ty[i]==2&&GD(x,-z)?2.25:ty[i];K[i*2+1]=an[i]*Math.PI/180}
 for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+1],c=ix[i+2];if((P[b*3]-P[a*3])*(P[c*3+2]-P[a*3+2])-(P[b*3+2]-P[a*3+2])*(P[c*3]-P[a*3])>0){ix[i+1]=c;ix[i+2]=b}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aK',new THREE.BufferAttribute(K,2));g.setIndex(new THREE.BufferAttribute(ix,1));g.computeVertexNormals();
 const m=new THREE.MeshStandardMaterial();m.onBeforeCompile=s=>{Object.assign(s.uniforms,IA,{mC:MC,mN:MN,aoT:AO,night:U.night,gC:gstr[0],gM:gstr[1]});s.vertexShader='attribute vec2 aK;flat varying vec2 vK;varying vec3 vP,vT1,vB1;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vK=aK;vec2 cs=vec2(cos(aK.y),sin(aK.y));vT1=normalMatrix*vec3(cs.x,0.,-cs.y);vB1=normalMatrix*vec3(cs.y,0.,cs.x);');
  s.fragmentShader='uniform float night;flat varying vec2 vK;varying vec3 vP,vT1,vB1;'+GN+GS+s.fragmentShader.replace('#include <map_fragment>',`gA=texture2D(aoT,vec2(vP.x+625.,625.-vP.z)/1250.).r*.7+.3;gT=normalize(vT1);gB=normalize(vB1);
vec2 cs=vec2(cos(vK.y),sin(vK.y)),w=vec2(vP.x,vP.z),q=vec2(dot(w,vec2(cs.x,-cs.y)),dot(w,vec2(cs.y,cs.x)));float ty=vK.x,wn=ns(w*.22)*.6+ns(w*1.1)*.4,cam=length(vViewPosition),nr=1.-smoothstep(12.,60.,cam);vec3 b;float gk=.8;
// manchas, juntas selladas y parches
float st=smoothstep(.60,.80,ns(w*.55+20.)*.6+ns(w*2.3)*.4),cr=(1.-smoothstep(.0012,.0045,abs(ns(w*.23+5.)-.5+.05*(ns(w*2.6)-.5)+.012*(ns(w*13.)-.5))))*.0;
if(ty<.5){gs(q/1.5,0.,1.);gc=pow(max(gc,vec3(0.)),vec3(1.25));if(iO>.5){vec2 z1=q/3.7,z2=mat2(.8,.6,-.6,.8)*q/4.3+.4;float w=smoothstep(.42,.58,ns(q*.23+2.)*.7+ns(q*.9)*.3);vec3 x=mix(texture(iC,vec3(z1,5.)).rgb,texture(iC,vec3(z2,5.)).rgb,w)*2.38;gc=mix(gc,x,.72);gn=mix(gn,mix(texture(iN,vec3(z1,5.)).xyz,texture(iN,vec3(z2,5.)).xyz,w),.6);}b=vec3(.20,.192,.177)*(.80+.40*wn);float pa=smoothstep(.655,.665,ns(vec2(q.x*.085,q.y*.3)+4.));b=mix(b,vec3(.125,.122,.116),pa*.6);b*=1.-.42*cr*nr;b*=1.-.28*st;b=mix(b,b*vec3(1.35,1.25,1.1),smoothstep(.55,.8,ns(w*.09+30.))*.4);gk=1.25;gR=.88-.2*st-.12*pa;}
else if(ty<1.5){gs(q/1.9,1.,1.);gc=pow(max(gc,vec3(0.)),vec3(1.8));b=vec3(.50,.465,.415)*(.80+.36*wn);float jt=abs(fract(q.x/4.)-.5)*4.;b*=1.-.45*smoothstep(1.98,1.992,jt);b*=1.-.30*st;b*=1.-.3*cr*nr;gk=.7;gR=.84-.12*st;}
else if(ty>2.1&&ty<2.5){vec2 t2=vec2(q.x/.40,q.y/.20);t2.x+=.5*mod(floor(t2.y),2.);vec2 f2=abs(fract(t2)-.5),w2=fwidth(t2);gs(q/2.1,2.,0.);float j=max(smoothstep(.47-w2.x,.49+w2.x,f2.x),smoothstep(.45-w2.y,.48+w2.y,f2.y))*(1.-smoothstep(.5,1.4,max(w2.x,w2.y)));b=vec3(.55,.395,.305)*(.84+.28*wn)*(.82+.32*h1(floor(t2)));b*=1.-.45*j;b*=1.-.2*st;gc=mix(vec3(1.),gc,.45);gk=.5;gR=.8;}
else if(ty<2.5){vec2 t2=q/.20,id=floor(t2),f2=abs(fract(t2)-.5),w2=fwidth(t2);gs(q/1.9,1.,1.);float h=h1(id+3.),jt=max(smoothstep(.455-w2.x,.48+w2.x,f2.x),smoothstep(.455-w2.y,.48+w2.y,f2.y))*(1.-smoothstep(.5,1.5,max(w2.x,w2.y)));vec2 f4=abs(fract(t2*2.)-.5);float dr=max(smoothstep(.42,.47,f4.x),smoothstep(.42,.47,f4.y))*(1.-smoothstep(.02,.05,max(fwidth(q.x),fwidth(q.y))));b=vec3(.50,.475,.43)*(.84+.26*wn)*(.90+.2*h);b*=1.-.38*jt-.16*dr;b*=1.-.22*st;gk=.5;gR=.82;}
else if(ty<3.5){gs(q/1.7,7.,1.);b=vec3(.60,.575,.53)*(.86+.28*wn);float jt=abs(fract(q.x)-.5);b*=1.-.55*smoothstep(.484,.492,jt);gk=.9;gR=.72;}
else if(ty<4.5){gs(q/1.9,1.,1.);b=vec3(.40,.385,.355)*(.70+.40*wn);float jt=abs(fract(q.x/.5)-.5)*.5;b*=1.-.4*smoothstep(.242,.246,jt);b*=1.-.3*st;gk=.8;}
else if(ty<5.5){vec2 t2=vec2(q.x/.21,q.y/.105);t2.x+=.5*mod(floor(t2.y),2.);vec2 f=abs(fract(t2)-.5);float j2=max(smoothstep(.455,.485,f.x),smoothstep(.41,.46,f.y));gs(q/1.6,7.,1.);b=vec3(.30,.185,.15)*(.75+.5*h1(floor(t2)))*(.8+.35*wn);b=mix(b,vec3(.30,.28,.25),j2*(1.-smoothstep(8.,30.,cam)));gR=.8;}
else if(ty>6.5){vec2 t2=vec2(q.x/.60,q.y/.30);t2.x+=.5*mod(floor(t2.y),2.);vec2 id=floor(t2),f2=abs(fract(t2)-.5),w2=fwidth(t2);gs(q/2.1,2.,0.);float j=max(smoothstep(.478-w2.x,.49+w2.x,f2.x),smoothstep(.46-w2.y,.48+w2.y,f2.y))*(1.-smoothstep(.5,1.4,max(w2.x,w2.y)));b=vec3(.46,.445,.42)*(.84+.28*wn)*(.84+.3*h1(id));b*=1.-.45*j;b*=1.-.2*st;gc=mix(vec3(1.),gc,.45);gk=.5;gR=.78;}
else{gs(q/2.3,0.,1.);b=vec3(.72,.71,.68)*(.75+.35*wn);b=mix(b,vec3(.12),smoothstep(.60,.72,ns(w*6.)*.6+ns(w*21.)*.4)*.85);gk=.8;gR=.7;}
gN=g2n(gn,gk);diffuseColor.rgb=b*gc*.9;`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.62,.32)*night*.32;');hook(s)};
 const M=new THREE.Mesh(g,m);M.receiveShadow=true;scene.add(M);
 const V=[],N=[];for(let i=0;i<cb.length;i+=4){const ax=cb[i]/50,az=-cb[i+1]/50,bx=cb[i+2]/50,bz=-cb[i+3]/50,ya=ground(ax,az)-.25,yb=ground(bx,bz)-.25,l=Math.hypot(bx-ax,bz-az)||1,nx=(bz-az)/l,nz=-(bx-ax)/l;V.push(ax,ya,az,bx,yb,bz,bx,yb+UP+.295,bz,ax,ya,az,bx,yb+UP+.295,bz,ax,ya+UP+.295,az);for(let k=0;k<6;k++)N.push(nx,.3,nz)}
 // faldó sota la vorada: tapa les escletxes entre calçada i vorera
 for(let i=0;i<cb.length;i+=4){const ax=cb[i]/50,az=-cb[i+1]/50,bx=cb[i+2]/50,bz=-cb[i+3]/50,l=Math.hypot(bx-ax,bz-az)||1,ex=(bz-az)/l*.45,ez=-(bx-ax)/l*.45,y=(x,z)=>ground(x,z)+.012,a=[ax-ex,y(ax-ex,az-ez),az-ez],b=[bx-ex,y(bx-ex,bz-ez),bz-ez],c=[bx+ex,y(bx+ex,bz+ez),bz+ez],d=[ax+ex,y(ax+ex,az+ez),az+ez];V.push(...a,...b,...c,...a,...c,...d);for(let k=0;k<6;k++)N.push(0,1,0)}
 const c=new THREE.BufferGeometry();c.setAttribute('position',new THREE.BufferAttribute(new Float32Array(V),3));c.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));const C=new THREE.Mesh(c,new THREE.MeshStandardMaterial({color:0x9c968a,roughness:.85,side:THREE.DoubleSide}));C.receiveShadow=true;scene.add(C);
 // Tapas de registro y rejillas de desagüe
 const F=D.f,nf=F.length/4,dr=(fn)=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');fn(x);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;return t};
 const lid=dr(x=>{x.clearRect(0,0,256,256);x.fillStyle='#8b867c';x.beginPath();x.arc(128,128,126,0,7);x.fill();x.fillStyle='#4a4846';x.beginPath();x.arc(128,128,108,0,7);x.fill();x.strokeStyle='#2c2b2a';x.lineWidth=5;x.stroke();x.fillStyle='#5d5a57';for(let i=-6;i<7;i++)for(let j=-6;j<7;j++)if(Math.hypot(i,j)<6)x.fillRect(128+i*16-5,128+j*16-5,10,10);x.fillStyle='#4a4846';x.fillRect(74,112,108,32);x.fillStyle='#8f8a84';x.font='bold 22px sans-serif';x.textAlign='center';x.fillText('AIGUA',128,136)}),grt=dr(x=>{x.fillStyle='#4b4a48';x.fillRect(0,0,256,256);x.fillStyle='#0c0c0c';for(let i=0;i<11;i++)x.fillRect(18+i*20.5,16,11,224);x.fillStyle='#4b4a48';x.fillRect(0,121,256,14);x.strokeStyle='#6d6a66';x.lineWidth=8;x.strokeRect(4,4,248,248)});
 for(const kd of[0,1]){const L=[];for(let i=0;i<nf;i++)if(F[i*4+3]==kd)L.push(i);const m=new THREE.MeshStandardMaterial({map:kd?grt:lid,roughness:.6,metalness:.35,alphaTest:.5}),I=new THREE.InstancedMesh(new THREE.PlaneGeometry(kd?.62:.72,kd?.36:.72).rotateX(-Math.PI/2),m,L.length),o=new THREE.Object3D();L.forEach((i,j)=>{const x=F[i*4]/100,z=-F[i*4+1]/100;o.position.set(x,ground(x,z)+.062,z);o.rotation.y=F[i*4+2]/100;o.updateMatrix();I.setMatrixAt(j,o.matrix)});I.receiveShadow=true;I.frustumCulled=false;scene.add(I)}}

// ---------- Edificios
const rnd=s=>{s=Math.sin(s*127.1+3.7)*43758.5453;return s-Math.floor(s)};
const PLA=['#d9c39c','#e6dcc6','#cdb28a','#d9c4b2','#ecdfc0','#c7a676','#dfca9e','#cbb99e','#d6b096','#eee6d4','#d8c49c','#b99f7c','#e8d9b0','#c9b4a2'].map(c=>new THREE.Color(c));
const STO=['#c9b48e','#c0a883','#d3c19d'].map(c=>new THREE.Color(c));
const IND=['#d9d7d0','#c9cbc9','#e2dccf'].map(c=>new THREE.Color(c));
const yr=[[1,1900,'#8c2f39','Fins al 1900'],[1901,1940,'#c8553d','1901–1940'],[1941,1965,'#e69a4c','1941–1965'],[1966,1985,'#f0d182','1966–1985'],[1986,2005,'#8fbf9f','1986–2005'],[2006,2100,'#3f8fa8','Des del 2006'],[0,0,'#9a9a9a','Sense dades']];
const fl=[[1,'#f3e3b3','1 planta'],[2,'#eeb479','2 plantes'],[3,'#d97a58','3 plantes'],[4,'#a8485a','4 plantes'],[5,'#5f2a5c','5 o més']];
const cY=b=>new THREE.Color(yr.find(r=>b.y>=r[0]&&b.y<=r[1])?.[2]??'#9a9a9a'),cF=b=>new THREE.Color(fl[Math.min(5,Math.max(1,b.f))-1][1]);
const W={p:[],n:[],a:[],d:[],c:[],k:[],id:[],m:[]},Q={p:[],n:[],u:[],t:[],b:[],c:[],k:[],id:[],l:[]},X={p:[],n:[],c:[]},BA=[];
const PH=[...town.ph,...town.fc.map(f=>[f[0],...f.slice(2,6)])].map(p=>{const[,ax,ay,bx,by]=p,L=Math.hypot(bx-ax,by-ay);return{ax,ay,ux:(bx-ax)/L,uy:(by-ay)/L,L}}),onPh=(x,y)=>PH.some(p=>{const dx=x-p.ax,dy=y-p.ay,t=dx*p.ux+dy*p.uy;return t>-.4&&t<p.L+.4&&Math.abs(dx*p.uy-dy*p.ux)<1.3});
const YC=[[-7.1,-206.5],[-18.5,-204.4]].map(p=>p[0]),CB=[],DP=[];
const occ=document.createElement('canvas');occ.width=occ.height=1250;const ox=occ.getContext('2d',{willReadFrequently:true});ox.fillStyle='#fff';
town.b.forEach((b,bi)=>{
  const y=cY(b),f=cF(b),sd=rnd(bi+1),S=b.u==4?STO:b.u==1||b.u==2?IND:(b.y&&b.y<1930&&sd>.8?STO:PLA),w=b.w?new THREE.Color(b.w):S[Math.floor(rnd(bi+50)*S.length)].clone();if(b.w&&b.m!=1)w.multiplyScalar(.92);
  for(const[mt,hx,rs,pl,ws]of b.p){
    const top=(x,n)=>pl[0]*x+pl[1]*n+pl[2],V=rs.map(r=>{const o=[];for(let i=0;i<r.length;i+=2)o.push(new THREE.Vector2(r[i]/100,r[i+1]/100));return o});
    ox.beginPath();V.forEach(r=>{r.forEach((p,i)=>ox[i?'lineTo':'moveTo'](p.x+H,H-p.y));ox.closePath()});ox.fill('evenodd');if(b.x)continue;
    const N=new THREE.Vector3(-pl[0],1,pl[1]).normalize(),all=V.flat(),sl=Math.hypot(pl[0],pl[1]);
    let dx=-pl[0]/sl,dn=-pl[1]/sl;if(sl<.02){let m=0;V[0].forEach((p,i)=>{const q=V[0][(i+1)%V[0].length],l=p.distanceTo(q);if(l>m){m=l;dx=(q.y-p.y)/l;dn=-(q.x-p.x)/l}})}
    const ks=Math.sqrt(1+sl*sl),T=[-dn,0,-dx],D=[dx/ks,-(sl<.02?0:sl)/ks,-dn/ks],o1=rnd(bi+V[0][0].x)*7,o2=rnd(bi+V[0][0].y)*7,rc=new THREE.Color('#'+hx),gr=rc.r*.3+rc.g*.59+rc.b*.11,lum=mt==0?Math.max(.12,Math.min(.27,gr*.68)):Math.max(.15,Math.min(.42,gr*.8))
    rc.multiplyScalar(lum/gr);if(mt==0)rc.lerp(new THREE.Color(.40,.215,.125).multiplyScalar(lum/.26),.4);
    const rv=(x,h,n)=>{Q.p.push(x,h,-n);Q.n.push(N.x,N.y,N.z);Q.u.push(x*-dn+n*dx+o1,(x*dx+n*dn)*ks+o2);Q.t.push(...T);Q.b.push(...D);Q.c.push(rc.r,rc.g,rc.b);Q.k.push(y.r,y.g,y.b,f.r,f.g,f.b);Q.id.push(bi);Q.l.push(mt)};
    for(const t of THREE.ShapeUtils.triangulateShape(V[0],V.slice(1))){let q=t.map(i=>all[i]);if((q[1].x-q[0].x)*(q[2].y-q[0].y)-(q[1].y-q[0].y)*(q[2].x-q[0].x)<0)q.reverse();for(const p of q)rv(p.x,top(p.x,p.y),p.y)}
    for(let i=0;i<ws.length;i+=10){const xa=ws[i]/100,ya=ws[i+1]/100,xb=ws[i+2]/100,yb=ws[i+3]/100,za=ws[i+4]/100,zb=ws[i+5]/100,lo=ws[i+6]/100,g=ws[i+7]/100,fr=Math.max(0,ws[i+8]/10),sp=ws[i+9]==2,st=Math.min(1,ws[i+9]);
      const L=Math.hypot(xb-xa,yb-ya),nx=(yb-ya)/L,nz=(xb-xa)/L,nn=-nz,e=Math.min(za,zb)-g,s=b.s?.02+.25*rnd(bi*7.3):rnd(bi*7.3+i),house=b.u==0||b.u==3;
      // Huecos: puerta, garaje, balcones y ventanas por columna
      const nf=Math.max(1,Math.floor(e/3.05+.35)),fh=e/nf,nc=Math.max(1,Math.floor(L/3.3)),cw=L/nc,hs=S==STO&&b.u!=4;
      let door=-1,gar=-1,bal=0,win=0;if(house&&L>1.7&&!sp){if(st&&fr<.1){door=Math.floor(s*nc);if(b.u==0&&L>6&&s>.35)gar=(door+1)%nc}
        for(let c=0;c<Math.min(nc,20);c++){const q=rnd(bi*3.1+i+c*17.7);if(q<(st?.93:.62))win|=1<<c;if(b.u==0&&st&&nf>1&&q<.93&&q>.36&&fh>2.5&&cw>2.1)bal|=1<<c}}
      for(let c=0;c<nc&&c<20;c++)if(bal>>c&1)for(let k=1;k<nf;k++)if(k*fh+.6>fr){const t=(c+.5)*cw/L;if(onPh(xa+(xb-xa)*t,ya+(yb-ya)*t))continue;BA.push(xa+(xb-xa)*t,g+k*fh+.06,-(ya+(yb-ya)*t),Math.atan2(nx,nz))}
      if(!sp&&st&&b.u==0&&fr<.1&&e>4.5&&b.y<1990&&!onPh((xa+xb)/2,(ya+yb)/2)){const h=g+(nf>1?fh:3)-.12,cx=(xa+xb)/2+nx*.07,cy=(ya+yb)/2+nn*.07,a=Math.atan2(nx,nz);if(L>1.2&&!sp)CB.push(cx,h,-cy,a,L);if(rnd(bi+i*.7)>.5&&L>4)DP.push(xa+(xb-xa)*.06+nx*.08,g,-(ya+(yb-ya)*.06+nn*.08),e)}
      const wl=b.m||(b.u==4?3:hs?2:1),v=[[xa,lo,ya,0],[xb,lo,yb,L],[xb,zb,yb,L],[xa,lo,ya,0],[xb,zb,yb,L],[xa,za,ya,0]];
      for(const[x,h,n,u]of v){W.p.push(x,h,-n);W.n.push(nx,0,nz);W.a.push(u,h-g,L,e);W.d.push(fr,s,b.u==0&&b.y>=1945?.2:b.u,st);W.c.push(w.r,w.g,w.b);W.k.push(y.r,y.g,y.b,f.r,f.g,f.b);W.id.push(bi);W.m.push(door,gar,bal,win+wl*1048576)}
      // Alero: prolonga el faldón, con canto y sotabanco
      if(Math.min(za,zb)-g-fr>.7&&L>.5){const dz=pl[0]*nx+pl[1]*nn,ea=dz<-.03,o=mt==0?(ea?.42:.16):mt==4?.2:.1,z1=top(xa+nx*o,ya+nn*o),z2=top(xb+nx*o,yb+nn*o),A=[xa+nx*o,ya+nn*o],B=[xb+nx*o,yb+nn*o],th=.13;
        for(const p of[[xa,za,ya],[xb,zb,yb],[B[0],z2,B[1]],[xa,za,ya],[B[0],z2,B[1]],[A[0],z1,A[1]]].map((p,i,a)=>p))rv(...p);
        const tc=mt==0?[.34,.2,.14]:[.5,.48,.44],q=(ps,n,c)=>{for(const i of[0,1,2,0,2,3]){X.p.push(ps[i][0],ps[i][1],-ps[i][2]);X.n.push(...n);X.c.push(...c)}};
        q([[A[0],z1-th,A[1]],[B[0],z2-th,B[1]],[B[0],z2,B[1]],[A[0],z1,A[1]]],[nx,0,nz],tc);q([[xb,zb-th,yb],[B[0],z2-th,B[1]],[A[0],z1-th,A[1]],[xa,za-th,ya]],[0,-1,0],[w.r*.8,w.g*.78,w.b*.75])}}
  }});
const occD=ox.getImageData(0,0,1250,1250).data,solid=(x,z)=>{const i=Math.floor(x+H),j=Math.floor(z+H);return i>=0&&j>=0&&i<1250&&j<1250&&occD[(j*1250+i)*4+3]>120};
const fa=(a,n)=>new THREE.BufferAttribute(new Float32Array(a),n);
const wg=new THREE.BufferGeometry();wg.setAttribute('position',fa(W.p,3));wg.setAttribute('normal',fa(W.n,3));wg.setAttribute('aA',fa(W.a,4));wg.setAttribute('aD',fa(W.d,4));wg.setAttribute('aM',fa(W.m,4));wg.setAttribute('color',fa(W.c,3));wg.setAttribute('aV',fa(W.id.map(i=>town.b[i].y||1950),1));
const rg=new THREE.BufferGeometry();for(const[k,a,n]of[['position',Q.p,3],['normal',Q.n,3],['aU',Q.u,2],['aT',Q.t,3],['aB',Q.b,3],['color',Q.c,3],['aL',Q.l,1]])rg.setAttribute(k,fa(a,n));
for(const[g,o]of[[wg,W],[rg,Q]]){const ib=new THREE.InterleavedBuffer(new Float32Array(o.k),6);g.setAttribute('aY',new THREE.InterleavedBufferAttribute(ib,3,0));g.setAttribute('aF',new THREE.InterleavedBufferAttribute(ib,3,3));g.setAttribute('aI',fa(o.id,1))}
const VS='attribute vec3 aY,aF;attribute float aI;varying vec3 vK,vP;varying float vS;varying vec3 vT1,vB1;uniform float mode,sel;\n',VM='#include <begin_vertex>\nvK=mode<1.5?aY:aF;vS=abs(aI-sel)<.5?1.:0.;vP=position;\n';
{const L=k=>{const t=new THREE.TextureLoader().load('pell_'+k+'.webp',()=>{dirty=true});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=mob?4:16;return{value:t}};U.pA=L('a');U.pB=L('b');U.pC=L('c')}U.mC=MC;U.mN=MN;U.aoT=AO;U.sunW={value:new THREE.Vector3(0,1,0)};
const wm=new THREE.MeshStandardMaterial({vertexColors:true});
wm.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=VS+'attribute float aV;flat varying float vY;attribute vec4 aA,aD,aM;varying vec2 vA;flat varying vec4 vD,vM;flat varying vec2 vE;varying vec3 vN1,vSn;uniform vec3 sunW;\n'+s.vertexShader.replace('#include <begin_vertex>',VM+'vY=aV;vA=aA.xy;vE=aA.zw;vD=aD;vM=aM;vec3 t0=vec3(normal.z,0.,-normal.x);vT1=normalMatrix*t0;vB1=normalMatrix*vec3(0.,1.,0.);vN1=normalMatrix*normal;vSn=vec3(dot(sunW,t0),sunW.y,dot(sunW,normal));');
  s.fragmentShader=`uniform float mode,night;flat varying float vY;varying vec3 vK,vP;varying float vS;varying vec2 vA;flat varying vec4 vD,vM;flat varying vec2 vE;varying vec3 vT1,vB1,vN1,vSn;vec3 glow;float gM;`+GN+`
float bx(vec2 p,vec2 c,vec2 h,vec2 w){vec2 d=abs(p-c)-h;vec2 k=1.-smoothstep(-w,w,d);return k.x*k.y;}
bool bit(float m,float c){return c<20.&&mod(floor(m/exp2(c)),2.)>.5;}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
glow=vec3(0);gA=1.;gM=0.;gR=.93;gT=normalize(vT1);gB=normalize(vB1);vec3 NN=normalize(vN1);
float u=vA.x,v=vA.y,L=vE.x,E=vE.y,ty=vD.z,lay=floor(vM.w/1048576.),wmk=mod(vM.w,1048576.);vec2 p=vec2(u,v),w=max(fwidth(p)*.7,vec2(.003));float far=smoothstep(.12,.5,max(w.x,w.y));
vec2 o=vec2(vD.y*7.3,vD.y*3.1);vec3 q0=lay<1.5?vec3((p+o)/1.9,1.):lay<2.5?vec3((p+o)/2.6,2.):vec3((p+o)/vec2(4.4,2.7),3.);
if(ty>.5&&ty<2.5&&vD.y>.6&&v>3.)q0=vec3(p/vec2(2.1,3.),4.);if(lay>3.5)q0=vec3((p+o)/1.9,1.);
vec3 base=diffuseColor.rgb;{float g0=dot(base,vec3(.3,.59,.11));base=mix(vec3(g0),base,.80)*mix(1.,.86,smoothstep(.35,.9,g0));}gN=tn(q0);vec3 col=base*texture(mC,q0).rgb*2.38;
if(iO>.5&&lay>1.5&&lay<3.5){vec3 q4=lay<2.5?vec3((p+o)/3.1,1.):vec3((p+o)/2.9,3.);vec4 t=texture(iC,q4);vec3 tc=t.rgb*2.38;tc=mix(vec3(dot(tc,vec3(.33))),tc,lay<2.5?.62:.8);col=mix(base,vec3(dot(base,vec3(.33)))*vec3(1.08,1.,.86),.35)*tc*1.02;vec3 tx=texture(iN,q4).xyz;gN=vec3((tx.xy*2.-1.)*.95,1.);gA*=mix(1.,tx.z,.8);}
if(lay>3.5){vec2 b2=vec2(p.x/.245,p.y/.066);b2.x+=.5*mod(floor(b2.y),2.);vec2 f2=abs(fract(b2)-.5),wb=fwidth(b2);float j2=max(smoothstep(.46-wb.x,.475+wb.x,f2.x),smoothstep(.40-wb.y,.44+wb.y,f2.y))*(1.-smoothstep(.5,1.4,wb.y));float h2=h1(floor(b2)+vD.y*31.);col=mix(col*(.72+.5*h2)*mix(vec3(1.),vec3(1.1,.92,.85),h1(floor(b2)+3.)),vec3(.50,.46,.40),j2);gN=normalize(gN+vec3(0.,(fract(b2.y)-.5)*.5*j2,0.));}
if(lay<1.5){col*=.9+.2*ns(p*.45+o*9.);float peel=smoothstep(.72,.78,ns(p*.9+o*5.)*.7+ns(p*4.+o)*.3)*0.;if(peel>.01){vec3 q2=vec3((p+o)/2.6,2.);col=mix(col,vec3(.5,.4,.28)*texture(mC,q2).rgb*2.38,peel);gN=normalize(mix(gN,tn(q2),peel));}}
bool md=ty>.1&&ty<.3;float streak=ns(vec2(u*5.+o.x*9.,v*.35))*ns(vec2(u*17.,v*.8+o.y));col*=1.-.11*streak*smoothstep(-.2,1.,(v-E*.35)/max(E*.65,1.));
col*=mix(.82,1.,smoothstep(0.,.9+.5*ns(vec2(u*1.7,o.x)),v));
if(ty<3.5&&ty!=1.&&ty!=2.&&lay<1.5&&vD.x<.1&&vD.y>.3){float z=1.-smoothstep(-w.y,w.y,v-.62);col=mix(col,(vD.y>.62?vec3(.36,.33,.29)*texture(mC,vec3(p/2.6,2.)).rgb*2.38:(vD.y>.45?base*vec3(.62,.5,.42):vec3(dot(base,vec3(.33)))*vec3(.62,.6,.57))*texture(mC,q0).rgb*2.38),z*.92);}
float vell=clamp((1990.-vY)/90.,.18,1.)*(.34+.42*h1(vec2(vD.y*91.,4.)));if(mode<.5){vec2 P=p+o*11.,nb=vec2(0.);if(lay>3.5){vec3 br=texture2D(pC,P/1.25).rgb*2.,b2=texture2D(pC,P/1.25+vec2(.37,.5)).rgb*2.;br=mix(br,b2,smoothstep(.45,.55,fb3(P*.5)));col=base*br*1.05;}else col=pell(col,P,lay<1.5?1.:.45,nb);col=vellesa(col,P,v,E-v,vell,lay<1.5?1.:0.,nb);gN=normalize(vec3(gN.xy*.6+nb*.55,gN.z));
 {float ce=min(u,L-u),w2=.05+.05*ns(vec2(v*3.,o.x))+.10*smoothstep(.72,.9,ns(vec2(v*1.3,o.y+3.)));float cv=1.-smoothstep(w2*.5,w2,ce);col*=mix(vec3(1.),vec3(.80,.76,.70),cv*.55*vell);col=mix(col,vec3(dot(col,vec3(.33)))*1.25,(1.-smoothstep(.0,.022,ce))*.5*vell);}gR=mix(.90,.98,vell);}
if(mode>.5)col=vK*(.75+.25*texture(mC,q0).g*2.38);
vec2 a2=vec2((vP.x+625.)/1250.,(625.-vP.z)/1250.)+vec2(dot(vec3(1,0,0),vec3(0)),0.);vec3 ao=texture2D(aoT,a2).rgb;float Hh=max(3.,ao.g*25.);gA*=mix(ao.r*.8+.2,1.,smoothstep(0.,1.1,v/Hh))*(.6+.4*smoothstep(0.,1.1,E-v+.25));
float nf=max(1.,floor(E/3.05+.35)),fh=E/nf,k=floor(v/fh),fy=v-k*fh;
if(ty<.5||(ty>2.5&&ty<3.5)){ if(L>1.7&&v>0.&&k<nf&&k*fh+.6>vD.x){
  float n=max(1.,floor(L/3.3)),cw=L/n,c=clamp(floor(u/cw),0.,n-1.);vec2 q=vec2(u-(c+.5)*cw,fy);float rr=h1(vec2(c+vD.y*57.,k+vD.y*13.));bool gr=k<.5;
  vec2 ce=vec2(0.,1.62),hs=vec2(.48,.64);float kind=0.;bool on=bit(wmk,c);
  if(gr&&abs(c-vM.x)<.5){ce=vec2(0,1.08);hs=vec2(.5,1.08);kind=1.;on=true;}else if(gr&&abs(c-vM.y)<.5){ce=vec2(0,1.15);hs=vec2(min(1.25,cw*.42),1.15);kind=2.;on=true;}
  else if(!gr&&bit(vM.z,c)){ce=vec2(0,1.17);hs=vec2(.52,1.1);kind=3.;}
  if(on&&ce.y+hs.y<fh-.1&&hs.x*2.+.2<cw){float wi=bx(q,ce,hs,w),fm=bx(q,ce,hs+vec2(.13,.13),w);
   vec3 fc=mode>.5?col*1.1:mix(vec3(.62,.57,.49),vec3(.8,.78,.73),step(.5,vD.y))*texture(mC,vec3(p/3.,1.)).rgb*2.38;
   if(!md&&(vD.y>.4||kind==1.))col=mix(col,fc,fm);
   float sill=bx(q,vec2(0,ce.y-hs.y-.05),vec2(hs.x+.16,.05),w)*step(kind,.5);col=mix(col,fc*1.05,sill);col*=1.-.38*bx(q,vec2(0,ce.y-hs.y-.17),vec2(hs.x+.14,.06),w+.03)*step(kind,.5);{float dy=ce.y-hs.y-.1-q.y,sx=abs(q.x);float sg=step(0.,dy)*(1.-smoothstep(.2,1.3+.6*rr,dy))*(1.-smoothstep(hs.x+.02,hs.x+.2,sx))*(.35+.65*smoothstep(hs.x-.28,hs.x+.06,sx))*(.45+.55*ns(vec2(q.x*13.+rr*40.,q.y*.7)));if(mode<.5)col*=mix(vec3(1.),vec3(.62,.57,.50),sg*.8*vell*step(kind,.5));}
   if(wi>.01){ // hueco con profundidad real: se proyecta la mirada hasta el plano de la carpintería
    vec3 V=normalize(vViewPosition),tv=vec3(dot(V,gT),dot(V,gB),max(dot(V,NN),.12));float dp=.2;vec2 g=q-ce-tv.xy/tv.z*dp;vec2 ov=abs(g)-hs;vec3 g3;vec3 sh=vD.y<.25?vec3(.10,.19,.13):vD.y<.5?vec3(.24,.13,.07):vD.y<.75?vec3(.42,.40,.36):vec3(.17,.20,.23);
    float sun=1.;if(vSn.z>.05){vec2 sg=g+vSn.xy/vSn.z*dp;vec2 so=smoothstep(-.02,.02,hs-abs(sg));sun=mix(.3,1.,so.x*so.y);}
    vec3 cw3;gN=vec3(0,0,1);gR=.9;
    if(max(ov.x,ov.y)>0.){cw3=fc*.72;gN=ov.x>ov.y?vec3(-sign(g.x),0.,.25):vec3(0.,-sign(g.y),.25);gN=normalize(gN);gA*=.55;if(ov.y>ov.x&&g.y>0.)gA*=.6;}
    else if(kind==1.){vec2 z=vec2(g.x,g.y+hs.y);float pn=bx(vec2(abs(z.x)-.24,mod(z.y,.72)-.36),vec2(0),vec2(.15,.27),w);float ed=bx(vec2(abs(z.x)-.24,mod(z.y,.72)-.36),vec2(0),vec2(.18,.3),w)-pn;cw3=sh*1.5*(.8+.25*ns(vec2(z.x*40.,z.y*2.5)))*(1.-.45*ed)*(1.-.6*(1.-smoothstep(0.,.012+w.x,abs(z.x))));gR=.6;cw3=mix(cw3,vec3(.6,.5,.25),1.-smoothstep(.03,.03+w.x,length(z-vec2(.08,1.05))));}
    else if(kind==2.){float s1=fract(g.x*7.);cw3=sh*1.4*(.78+.3*smoothstep(0.,.1,s1)*smoothstep(1.,.9,s1)*(1.-far)+.2*far);gR=.55;}
    else{float cl=hs.y-2.*hs.y*(rr<.3?0.:(rr-.3)*1.15);
     if(g.y>cl){float sl=fract(g.y*19.);cw3=(md?(vD.y<.6?vec3(.8,.79,.76):vD.y<.8?vec3(.52,.45,.36):vec3(.3,.16,.11)):vD.y<.5?sh*1.7:vec3(.62,.59,.53))*(.7+.3*smoothstep(0.,.35,sl)+.0*far);gN=normalize(vec3(0.,mix(-.45+.9*sl,0.,far),1.));gR=.6;gA*=.85;}
     else{float b=.055;float fr=max(max(smoothstep(hs.x-b-w.x,hs.x-b+w.x,abs(g.x)),smoothstep(hs.y-b-w.y,hs.y-b+w.y,abs(g.y))),max(1.-smoothstep(.035,.035+w.x,abs(g.x)),kind<1.?0.:1.-smoothstep(.03,.03+w.y,abs(g.y+.45))));
      vec3 fcl=md||vD.y>.75?vec3(.74,.73,.70):sh*1.6;float cur=smoothstep(.45,.75,abs(g.x)/hs.x+.12*sin(g.y*3.+rr*9.))*step(.45,h1(vec2(rr,3.1)));
      vec3 gl=mix(vec3(.018,.022,.026),vec3(.32,.30,.27)*(.75+.25*sin(g.x*60.)),cur*.6);cw3=mix(gl,fcl,fr);gR=mix(.06,.5,fr);gM=(1.-fr)*.0;gN=normalize(vec3((rr-.5)*.02+.006*sin(q.y*5.+rr*40.),.01*sin(q.x*4.+rr*20.),1.));gA=mix(max(gA,.75),gA,fr);
      if(h1(vec2(rr,vD.y))>.55)glow=mix(vec3(1.,.62,.28),vec3(1.,.8,.55),h1(vec2(rr,9.)))*(1.-fr)*(.55+.6*rr)*(.7+.3*cur+.25*g.y)*night*1.15;}}
    if(mode>.5)cw3=mix(cw3,vK*.5,.25);col=mix(col,cw3*sun,wi);}
  }}}
else if(ty<2.5&&L>7.&&vD.x<.1&&vD.w>.5&&E>4.){float c=(vD.y*.5+.25)*L;vec2 h=vec2(min(2.,L*.25),1.8);float wi=bx(p,vec2(c,1.8),h,w);float sl=fract(v*7.);col=mix(col,vec3(.24,.3,.33)*(.75+.3*sl*(1.-far)),wi);if(wi>.5){gN=normalize(vec3(0.,.5-sl,1.));gR=.5;}}
gN.xy*=1.-.5*far;gN=normalize(gN);
col=mix(col,vec3(1.,.45,.12),vS*.55);diffuseColor.rgb=col;`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=glow*1.6+diffuseColor.rgb*vec3(1.,.6,.28)*night*(vD.w*.8+.2)*.5*exp(-max(vA.y,0.)*.24)+vS*vec3(.2,.06,0.);');hook(s)};
const rm=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide});
rm.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=VS+'attribute vec2 aU;attribute vec3 aT,aB;attribute float aL;varying vec2 vU;flat varying float vL;\n'+s.vertexShader.replace('#include <begin_vertex>',VM+'vU=aU;vL=aL;vT1=normalMatrix*aT;vB1=normalMatrix*aB;');
  s.fragmentShader='uniform float mode;varying vec3 vK,vP;varying float vS;varying vec3 vT1,vB1;varying vec2 vU;flat varying float vL;'+GN+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
gA=1.;gR=vL>3.5&&vL<4.5?.6:.88;gT=normalize(vT1);gB=normalize(vB1);vec3 q=vL<.5?vec3(vU/vec2(1.84,2.1),0.):vL<4.5?vec3(vU/vec2(2.1,3.),4.):vec3(vU/1.68,5.);vec3 t=texture(mC,q).rgb*2.38;t=mix(t,vec3(dot(t,vec3(.5,.35,.15)))*vec3(1.03,1.,.95),.6);gN=tn(q);
if(iO>.5&&vL<.5){vec2 tu=vU/4.7;float w=step(.5,ns(floor(vU/vec2(4.7,.376*3.))*1.7+3.));vec3 q5=vec3(tu+vec2(w*.37*0.,0.),2.);vec3 a=texture(iC,q5).rgb*2.38;t=mix(vec3(dot(a,vec3(.33))),a,.95)*vec3(.90,.84,.79);vec3 tx=texture(iN,q5).xyz;gN=normalize(vec3((tx.xy*2.-1.)*1.05,.8));gA*=mix(1.,tx.z,.7);}
vec3 c=diffuseColor.rgb*t;c*=.8+.24*ns(vP.xz*.55)+.18*ns(vP.xz*2.3);c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.02,1.,.9)*1.1,.55*smoothstep(.55,.85,ns(vP.xz*.8+7.)*.65+ns(vP.xz*3.)*.35));
if(vL<.5){float m1=ns(vP.xz*.35+3.)*.6+ns(vP.xz*1.7)*.4;c*=mix(vec3(1.),vec3(.58,.57,.5),smoothstep(.5,.78,m1)*.6);c=mix(c,vec3(.17,.17,.08)*(.7+.6*ns(vP.xz*9.)),smoothstep(.64,.8,ns(vP.xz*.9+30.)*.55+ns(vP.xz*5.)*.45)*.55);if(iO<.5){float tl=h1(floor(vU/vec2(.23,.42))+.5);c*=.84+.32*tl;if(tl>.965)c*=vec3(1.3,1.05,.85);}}
if(mode>.5)c=vK*(.6+.4*dot(t,vec3(.33)));diffuseColor.rgb=mix(c,vec3(1.,.45,.12),vS*.55);`);hook(s)};
if(!mob){const d=document.createElement('span');d.textContent=` · Gràfica: ${gn||'desconeguda'}${ult?' · nivell Ultra':''}`;$('src').append(d);d.style.cssText='font-weight:700;color:'+(ult?'#9be28a':'#ffc46b');
 if(!ult&&/AMD|Radeon|Intel/i.test(gpu)&&/Windows/.test(navigator.userAgent)&&!window.fixq){const v=document.createElement('div');v.style.cssText='position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:60;max-width:min(560px,92vw);background:#2a332fee;color:#fff;padding:10px 14px;border-radius:12px;font:14px/1.45 system-ui;display:flex;gap:12px;align-items:center';const t=document.createElement('span');t.textContent=`S’està fent servir la gràfica integrada (${gn}), no la NVIDIA. Si a Windows ja ho tens posat en Alt rendiment: al Chrome, activa chrome://flags/#force-high-performance-gpu i reinicia’l; o, en un portàtil ASUS, Armoury Crate → Dispositiu → Rendiment de GPU → Ultimate (cal reiniciar).`;const b=document.createElement('button');b.textContent='Entesos';b.style.cssText='background:#e8743b;color:#111;border:0;border-radius:8px;padding:8px 12px;font-weight:700;cursor:pointer';b.onclick=()=>v.remove();v.append(t,b);document.body.append(v)}}
const PRE=[...scene.children];const walls=new THREE.Mesh(wg,wm),roofs=new THREE.Mesh(rg,rm);
const xg=new THREE.BufferGeometry();xg.setAttribute('position',fa(X.p,3));xg.setAttribute('normal',fa(X.n,3));xg.setAttribute('color',fa(X.c,3));const trim=new THREE.Mesh(xg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide}));
for(const m of[walls,roofs,trim]){m.castShadow=m.receiveShadow=true;scene.add(m)}
const inst=(g,m,n,f,sh=true)=>{const I=new THREE.InstancedMesh(g,m,n),o=new THREE.Object3D();for(let i=0;i<n;i++){o.scale.set(1,1,1);o.rotation.set(0,0,0);f(o,i,I);o.updateMatrix();I.setMatrixAt(i,o.matrix)}I.castShadow=sh;I.receiveShadow=true;I.frustumCulled=false;scene.add(I);return I};
// Balcones con barandilla
{const n=BA.length/4,f=(o,i)=>{o.position.set(BA[i*4],BA[i*4+1],BA[i*4+2]);o.rotation.y=BA[i*4+3]};
 inst(mergeGeometries([new THREE.BoxGeometry(1.7,.11,.55).translate(0,-.03,.27),new THREE.BoxGeometry(1.5,.07,.4).translate(0,-.12,.2)]),new THREE.MeshStandardMaterial({color:0xb5a994,roughness:.95}),n,f);
 const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,256,9);x.fillRect(0,112,256,7);for(let i=0;i<16;i++){x.fillRect(i*16+5,0,5,128);if(i%2){x.beginPath();x.arc(i*16+8,60,5.5,0,7);x.fill()}}
 const t=new THREE.CanvasTexture(c);t.anisotropy=16;const m=new THREE.MeshStandardMaterial({color:0x1c1d1e,alphaMap:t,alphaTest:.35,side:THREE.DoubleSide,roughness:.5,metalness:.3});
 const x2=document.createElement('canvas');const a=t.clone();
 {const im=x.getImageData(0,0,256,128);for(let i=0;i<im.data.length;i+=4){const v=im.data[i+3];im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}x.putImageData(im,0,0);t.needsUpdate=true}
 const sd=new THREE.PlaneGeometry(.52,1);{const u=sd.attributes.uv;for(let i=0;i<4;i++)u.setX(i,u.getX(i)*.3)}
 inst(mergeGeometries([new THREE.PlaneGeometry(1.66,1).translate(0,.52,.53),sd.clone().rotateY(Math.PI/2).translate(.83,.52,.27),sd.clone().rotateY(-Math.PI/2).translate(-.83,.52,.27)]),m,n,f)}
// Cumbreras y chimeneas
{const G=town.rg,n=G.length/5;inst(new THREE.CylinderGeometry(.11,.11,1,7,1,true,-Math.PI/2,Math.PI).rotateX(Math.PI/2).rotateZ(0),new THREE.MeshStandardMaterial({color:0x9a624a,roughness:.95,side:THREE.DoubleSide}),n,(o,i)=>{const x1=G[i*5]/100,y1=G[i*5+1]/100,x2=G[i*5+2]/100,y2=G[i*5+3]/100;o.position.set((x1+x2)/2,G[i*5+4]/100+.0,-(y1+y2)/2);o.rotation.y=Math.atan2(x2-x1,-(y2-y1));o.scale.z=Math.hypot(x2-x1,y2-y1)});
 const C=town.ch,k=C.length/3,g=mergeGeometries([new THREE.BoxGeometry(.5,1.5,.42).translate(0,.45,0),new THREE.BoxGeometry(.66,.07,.58).translate(0,1.2,0),new THREE.BoxGeometry(.4,.2,.3).translate(0,1.33,0),new THREE.BoxGeometry(.62,.05,.54).translate(0,1.46,0)]);const col=new THREE.Color();
 inst(g,matl(1,'#ffffff',.3,.5),k,(o,i,I)=>{o.position.set(C[i*3]/10,C[i*3+2]/10,-C[i*3+1]/10);o.rotation.y=rnd(i)*3;const s=.8+.35*rnd(i+3);o.scale.set(s,.75+.6*rnd(i+5),s);I.setColorAt(i,col.set(['#c9b79c','#b5714f','#d8cdbb','#a89680'][i%4]))})}

// ---------- Campanario y cimborrios (posición, ancho y altura medidos en el LiDAR)
const stone=matl(3,'#c9b48c',5,5),tile=matl(0,'#a97350',8,2.6),tileD=matl(0,'#4d4a36',9,3),cream=matl(1,'#d3bd97',9,3),rosa=matl(1,'#b8a093',9,3),dark=new THREE.MeshStandardMaterial({color:0x17130f,roughness:.8}),iron=new THREE.MeshStandardMaterial({color:0x222222,roughness:.5}),wood=new THREE.MeshStandardMaterial({color:0x4d2c1c,roughness:.8});
const add=(g,m,x,y,z,r=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=r;o.castShadow=o.receiveShadow=true;scene.add(o);return o};
const flatN=g=>{const n=g.toNonIndexed();n.computeVertexNormals();return n},oct=(a,b,h)=>flatN(new THREE.CylinderGeometry(a,b,h,8));
// Panel con arco: rectángulo w×h con hueco de medio punto
const archShape=(w,h,aw,sp,x0=0)=>{const s=new THREE.Shape(),r=aw/2;s.moveTo(-w/2,0);s.lineTo(x0-r,0);s.lineTo(x0-r,sp);s.absarc(x0,sp,r,Math.PI,0,true);s.lineTo(x0+r,0);s.lineTo(w/2,0);s.lineTo(w/2,h);s.lineTo(-w/2,h);s.closePath();return s};
const uvm=(g,su,sv)=>{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/su,u.getY(i)/sv);return g};
const M2=(k,c)=>{const m=matl(k,c,1,1);m.side=THREE.DoubleSide;return m},ston2=M2(3,'#c9b48c'),rub2=M2(2,'#b9a27c'),stu2=M2(1,'#cbb7a6');
for(const[t,x,n,rr,hi]of town.sp){const g=ground(x,-n),z=-n,a=Math.PI/8,ap=Math.cos(Math.PI/8);
  if(t=='tower'){const f0=Math.atan2(-.55,-.84);add(oct(4.5,4.6,g+17.5-g),stone,x,g+8.6,z,a);add(oct(4.95,4.6,.5),stone,x,g+17.4,z,a);add(oct(3.75,4.5,1.9),stone,x,g+18.6,z,a);add(oct(3.7,3.7,4.6),stone,x,g+21.7,z,a);
    const b0=g+24,H=hi-1.5-b0,R=3.65,W=2*R*Math.sin(Math.PI/8);add(oct(4.05,3.7,.45),stone,x,b0,z,a);
    const pg=uvm(new THREE.ExtrudeGeometry(archShape(W+.02,H,W*.52,H*.62),{depth:.55,bevelEnabled:false}),4.4,2.7);
    for(let i=0;i<8;i++){const q=i*Math.PI/4,d=R*ap-.55;add(pg,ston2,x+Math.sin(q)*d,b0+.2,z+Math.cos(q)*d,q);
      for(let k=-2;k<=2;k++)add(new THREE.CylinderGeometry(.07,.09,.8,6),stone,x+Math.sin(q)*(d+.3)+Math.cos(q)*k*.24,b0+.62,z+Math.cos(q)*(d+.3)-Math.sin(q)*k*.24);add(new THREE.BoxGeometry(W*.55,.12,.3),stone,x+Math.sin(q)*(d+.3),b0+1.06,z+Math.cos(q)*(d+.3),q)}
    add(oct(4.0,3.65,.35),stone,x,b0+H+.3,z,a);add(oct(4.25,4.05,.4),stone,x,b0+H+.65,z,a);add(oct(3.7,3.8,.7),stone,x,b0+H+1.15,z,a);for(let i=0;i<8;i++){const q=i*Math.PI/4+a;add(new THREE.BoxGeometry(.7,.6,.5),stone,x+Math.sin(q)*3.55,b0+H+1.75,z+Math.cos(q)*3.55,q)}
    add(new THREE.CylinderGeometry(.04,.05,5,6),iron,x,b0+H+4,z);const bz=new THREE.MeshStandardMaterial({color:0x6b5530,metalness:.7,roughness:.45});add(new THREE.CylinderGeometry(.28,.62,1,14),bz,x,b0+H*.55,z);add(new THREE.BoxGeometry(5.6,.18,.18),wood,x,b0+H*.55+.6,z);
    const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d');q.fillStyle='#d9d4c6';q.beginPath();q.arc(128,128,126,0,7);q.fill();q.strokeStyle=q.fillStyle='#1c1c1c';q.lineWidth=12;q.beginPath();q.arc(128,128,119,0,7);q.stroke();q.font='bold 34px serif';q.textAlign='center';q.textBaseline='middle';['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'].forEach((s,i)=>q.fillText(s,128+Math.sin(i*Math.PI/6)*90,128-Math.cos(i*Math.PI/6)*90));q.lineWidth=9;q.beginPath();q.moveTo(128,128);q.lineTo(170,160);q.moveTo(128,128);q.lineTo(128,50);q.stroke();
    const ct=new THREE.CanvasTexture(c);ct.colorSpace=THREE.SRGBColorSpace;for(let i=0;i<8;i+=2){const w=i*Math.PI/4+Math.round(f0/(Math.PI/4))*Math.PI/4;add(new THREE.CircleGeometry(.95,32),new THREE.MeshStandardMaterial({map:ct,roughness:.6}),x+Math.sin(w)*(3.7*ap+.03),g+21.7,z+Math.cos(w)*(3.7*ap+.03),w)}}
  else{const S=n>300,R=S?5.7:6,ev=hi-(S?3.6:4.2),lo=ev-8,m=S?rosa:cream;add(oct(R,R,ev-lo),m,x,(ev+lo)/2,z,a);add(oct(R+.3,R+.05,.35),S?rosa:stone,x,ev-.1,z,a);if(!S)add(oct(R+.12,R+.12,.25),stone,x,ev-3.6,z,a);
    const rf=add(oct(.05,R+.55,S?4.1:5.4),S?tile:tileD,x,ev+(S?2.05:2.7),z,a);add(new THREE.CylinderGeometry(.03,.04,S?3.4:2.6,6),iron,x,ev+(S?5.6:6.5),z);if(!S)add(new THREE.BoxGeometry(.9,.3,.03),iron,x+.3,ev+7.2,z,.6);
    for(let i=0;i<8;i++){const q=i*Math.PI/4,d=R*ap+.02;if(S){const w=new THREE.Mesh(new THREE.ShapeGeometry((()=>{const s=new THREE.Shape();s.moveTo(-.55,0);s.lineTo(-.55,1.7);s.absarc(0,1.7,.55,Math.PI,0,true);s.lineTo(.55,0);return s})()),wood);w.position.set(x+Math.sin(q)*d,ev-3.3,z+Math.cos(q)*d);w.rotation.y=q;scene.add(w)}
      else{const w=add(new THREE.CircleGeometry(.52,20),dark,x+Math.sin(q)*d,ev-1.9,z+Math.cos(q)*d,q);w.scale.y=1.35;w.castShadow=false}}}}
// ---------- Fachadas reales, a partir de fotografías libres
const ABANS=new Set(scene.children);
for(const[k,ax,ay,bx,by,z0,z1]of town.ph){const L=Math.hypot(bx-ax,by-ay),nx=(by-ay)/L,ny=-(bx-ax)/L,sg=1,e=/^p|ros/.test(k)?.06:.1,m=new THREE.MeshStandardMaterial({map:town.img[k],roughness:.95,alphaTest:.5,color:/marq|mitg|sap/.test(k)?new THREE.Color(.92,.94,1.02):new THREE.Color(1.25,1.23,1.18)});
  m.onBeforeCompile=s=>{s.uniforms.night=U.night;s.fragmentShader='uniform float night;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.6,.28)*night*.34*(1.-.6*vMapUv.y);')};
  const o=add(new THREE.PlaneGeometry(L,z1-z0),m,(ax+bx)/2+nx*e*sg,(z0+z1)/2,-((ay+by)/2+ny*e*sg),Math.atan2(nx,-ny));o.castShadow=false}
// ---------- Casas modeladas una a una
{const nm=one(1,1,1,0),mk=(k,L,h)=>{const n=nm.clone();n.repeat.set(L/1.9,h/1.9);n.needsUpdate=true;const m=new THREE.MeshStandardMaterial({map:town.img[k],normalMap:n,normalScale:new THREE.Vector2(.25,.25),roughness:.92});m.onBeforeCompile=s=>{s.uniforms.night=U.night;s.fragmentShader='uniform float night;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.6,.28)*night*.34*(1.-.5*vMapUv.y);')};return m};
 const FL=[],brT=town.img.g_brick;brT.wrapS=brT.wrapT=THREE.RepeatWrapping;const brM=new THREE.MeshStandardMaterial({map:brT,roughness:.95}),cpM=new THREE.MeshStandardMaterial({color:0xa8583c,roughness:.9}),pcM=new THREE.MeshStandardMaterial({color:0x8f877a,roughness:.95}),hgM=new THREE.MeshStandardMaterial({color:0x2c4020,roughness:1,normalMap:rub2.normalMap});
 for(const[k,,ax,ay,bx,by,z0,z1,gr,ex]of town.fc){const L=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/L,uy=(by-ay)/L,nx=uy,ny=-ux,a=Math.atan2(nx,-ny),at=(t,y,o)=>[ax+ux*t+nx*o,y,-(ay+uy*t+ny*o)];
  const h=z1-gr,W0=add(new THREE.PlaneGeometry(L,h),mk(k,L,h),...at(L/2,gr+h/2,.05),a);W0.castShadow=false;const bs=add(new THREE.PlaneGeometry(L,.5),new THREE.MeshStandardMaterial({color:0x6d655a,roughness:.95}),...at(L/2,gr-.24,.05),a);bs.castShadow=false;
  for(const e of ex){if(e[0]=='bay'){const[,x0,x1,y0,y1,d,key,rf]=e,w=x1-x0,H1=y1-y0,sM=mk(key+'s',d,H1),fM=mk(key+'b',w,H1),lM=new THREE.MeshStandardMaterial({color:0xd8c6a8,roughness:.95});
     add(new THREE.BoxGeometry(w,H1,d),[sM,sM,lM,lM,fM,lM],...at((x0+x1)/2,gr+(y0+y1)/2,d/2+.05),a);add(new THREE.BoxGeometry(w+.12,.16,d+.1),lM,...at((x0+x1)/2,gr+y0-.06,d/2+.05),a);
     if(rf){const g=new THREE.BoxGeometry(w+.3,.09,d+.35),t=add(g,M2(0,'#b0603f'),...at((x0+x1)/2,gr+y1+.14,d/2+.1),a);t.material.map.repeat.set(w/1.84,.5);t.material.normalMap.repeat.set(w/1.84,.5);t.rotation.set(0,a,0);t.rotateX(.16)}else add(new THREE.BoxGeometry(w+.1,.12,d+.08),lM,...at((x0+x1)/2,gr+y1+.05,d/2+.05),a)}
   else if(e[0]=='pole'){const[,t,o,h1,y]=e;add(new THREE.CylinderGeometry(.11,.19,h1,4).rotateY(.78),pcM,...at(t,y+h1/2,o),a)}
   else if(e[0]=='flor'){const[,x0,x1,y,o]=e;for(let t=x0+.1;t<x1;t+=.17)FL.push([...at(t,gr+y+.72+.14*rnd(t*9+ax),o+.1*rnd(t*7)),.10+.07*rnd(t*3+ay),rnd(t*5+ax)>.5?1:0])}
   else if(e[0]=='tap'){const[,x0,x1,o,hh,kd,c,y1]=e,w=x1-x0,y=e[e.length-1],b0=kd=='rail'?e[7]:0,c0=(x0+x1)/2;
     if(kd=='brick'||kd=='stucco'||kd=='hedge'){const d=kd=='hedge'?.8:w<.5?.36:.16,g=new THREE.BoxGeometry(w,hh+.3,d),u=g.attributes.uv,D3=[[d,hh],[d,hh],[w,d],[w,d],[w,hh],[w,hh]];for(let i=0;i<24;i++){const q=D3[i>>2];u.setXY(i,u.getX(i)*q[0]/2.08,u.getY(i)*q[1]/1.05)}
       const mt=kd=='brick'?brM:kd=='hedge'?hgM:new THREE.MeshStandardMaterial({color:new THREE.Color(...c.map(v=>v/255)).convertSRGBToLinear(),roughness:.95,normalMap:stu2.normalMap});
       add(g,mt,...at(c0,y+hh/2-.15,o),a);if(kd!='hedge')add(new THREE.BoxGeometry(w+(w<.5?.1:.02),.06,d+.1),kd=='brick'?cpM:mt,...at(c0,y+hh+.03,o),a)}
     else{const G=[],pn=kd=='gate'?y1||0:0,lo=kd=='rail'?b0:.08,hr=hh-lo,n=Math.max(2,Math.round(w/.12));for(const q of[lo+.03,hh])G.push(new THREE.BoxGeometry(w,.045,.04).translate(0,q,0));if(pn)G.push(new THREE.BoxGeometry(w,pn*hh,.03).translate(0,lo+pn*hh/2,0));
       for(let i=0;i<=n;i++)G.push(new THREE.BoxGeometry(i%n?.022:.05,hr,i%n?.022:.05).translate(-w/2+i*w/n,lo+hr/2,0));add(mergeGeometries(G),new THREE.MeshStandardMaterial({color:new THREE.Color(...c.map(v=>v/255)).convertSRGBToLinear(),roughness:.5,metalness:.2}),...at(c0,y,o),a)}}
   else{const[,x0,x1,y,d,kd,c]=e,w=x1-x0,col=new THREE.Color(...c.map(v=>v/255)).convertSRGBToLinear(),im=new THREE.MeshStandardMaterial({color:col,roughness:.55,metalness:kd=='iron'?.3:0}),y0=gr+y,cm=(x0+x1)/2;
     add(new THREE.BoxGeometry(w,kd=='panel'?.3:.13,d),new THREE.MeshStandardMaterial({color:0xcfc2aa,roughness:.95}),...at(cm,y0-.06,d/2+.05),a);
     if(kd=='panel'){const pn=new THREE.MeshStandardMaterial({color:0x8d8272,roughness:.4}),wt=new THREE.MeshStandardMaterial({color:0xe9e7e2,roughness:.5});add(new THREE.BoxGeometry(w,.62,.04),pn,...at(cm,y0+.36,d),a);for(const s of[x0+.03,x1-.03])add(new THREE.BoxGeometry(.04,.62,d),pn,...at(s,y0+.36,d/2+.05),a);for(const v of[.72,.88,1.02]){add(new THREE.BoxGeometry(w,.045,.045),wt,...at(cm,y0+v,d),a);for(const s of[x0+.03,x1-.03])add(new THREE.BoxGeometry(.045,.045,d),wt,...at(s,y0+v,d/2+.05),a)}}
     else{const H2=d<.4?.45:.98,gs=[new THREE.BoxGeometry(w,.035,.035).translate(0,H2,d),new THREE.BoxGeometry(w,.03,.03).translate(0,.1,d)];for(let i=0;i<=Math.round(w/.12);i++)gs.push(new THREE.BoxGeometry(.018,H2,.018).translate(-w/2+i*w/Math.round(w/.12),H2/2,d));if(d>.4)for(const s of[-w/2,w/2]){gs.push(new THREE.BoxGeometry(.035,.035,d).translate(s,H2,d/2),new THREE.BoxGeometry(.03,.03,d).translate(s,.1,d/2));for(let i=1;i<d/.12;i++)gs.push(new THREE.BoxGeometry(.018,H2,.018).translate(s,H2/2,i*.12))}add(mergeGeometries(gs),im,...at(cm,y0,.05),a)}}}}
 FL.forEach((f,i)=>(town.vd||=[]).push([f[0],f[1]-.05,f[2],f[3]*1.15,f[3]*.95,f[3]*1.05,i%3?'flor':'arbust',i%3?(f[4]?'#ff8a94':'#ffb6cf'):'#dcebc0']));
}
// ---------- Tapias y verjas de los jardines (límite de parcela del Catastro)
equip({scene,town,ground,add,mob});
// si la targeta gràfica es queda sense memòria, es torna a carregar sol amb menys fotos en alta
const CTX=(()=>{try{return+sessionStorage.getItem('pla3d-ctx')||0}catch{return 0}})();R.domElement.addEventListener('webglcontextlost',()=>{if(CTX<2&&!/[?&]gi=/.test(location.search)){try{sessionStorage.setItem('pla3d-ctx',CTX+1)}catch{}setTimeout(()=>location.reload(),600)}});
let FOT=null;if(town.foto){FOT=posaF({scene,town,F:town.foto,mob,ult,pocs:CTX||/[?&]gi=/.test(location.search)?1:0,ani:mob?4:16,fet:()=>{dirty=true}});$('src').insertAdjacentText('beforeend',' · Façanes: a partir de les panoràmiques de 3D Carrers © Institut Cartogràfic i Geològic de Catalunya (CC BY 4.0), retallades i adaptades, sense afany de lucre')}
if(!mob)new ResizeObserver(()=>{$('bar').style.bottom=$('src').offsetHeight+7+'px'}).observe($('src'));
if(town.op)facanes({scene,town,U,GN,hook,MC,MN,AO,atlas:town.img.atlas,stu:stu2,rub:rub2,solid,ground,mob});
// baranes, tanques i murs modelats a mà: qualsevol travesser llarg i prim a l'alçada del cos fa de barrera
const addT=(g,m,x,y,z,a=0)=>{const q=g.parameters;if(g.type=='BoxGeometry'&&q.width>.85&&q.depth<.55){const e=ground(x,z),b=y-q.height/2-e,t=y+q.height/2-e;if(b<1.25&&t>.62&&t<4){const nx=Math.sin(a),nz=Math.cos(a),W=q.width/2;let f=0;for(const k of[-.9,.9])for(const u of[-.7,0,.7])if(solid(x+nx*k+nz*W*u,z+nz*k-nx*W*u))f=1;if(!f)(town.xs||=[]).push([x-nz*W,z+nx*W,x+nz*W,z-nx*W,Math.max(1,t),2])}}return add(g,m,x,y,z,a)};
town.pell=pell({U,GN});
{const K2=equip2({scene,town,ground,add:addT,stu:stu2,rub:rub2,ash:ston2});const q3=equip3({scene,town,ground,add:addT,stu:stu2,K:K2});fabrica({scene,town,ground,add:addT,stu:stu2,K:{...K2,...q3}});pau({scene,town,ground,add:addT,stu:stu2,rub:rub2,K:K2});sindicat({scene,town,ground,add:addT,stu:stu2,rub:rub2,K:K2});reria({scene,town,ground,add:addT,stu:stu2,rub:rub2,K:K2});reria2({scene,town,ground,add:addT,stu:stu2,rub:rub2,K:K2});passeig({scene,town,ground,add:addT,stu:stu2,rub:rub2,K:K2});escola({scene,town,ground,add:addT,stu:stu2,rub:rub2,K:K2});forn({scene,town,ground,add:addT,stu:stu2,rub:rub2,K:K2});coop({scene,town,ground,add:addT,stu:stu2,rub:rub2,K:K2});reria3({scene,town,ground,add:addT,stu:stu2,rub:rub2,K:K2});cerralsa({scene,town,ground,add:addT,stu:stu2,rub:rub2,K:K2});maragall({scene,town,ground,add:addT,stu:stu2,rub:rub2,K:K2});futbol({scene,town,ground,add:addT,stu:stu2,rub:rub2,K:K2})}
if(town.foto)window.APT=apartaF(scene,town,town.foto,ABANS);
tanques({scene,town,mob,ground});verd({scene,town,mob});
// Frontón curvo de la Assumpció, sobre el tramo central de la fachada
{const p=town.ph.find(p=>p[0]=='ass'),[,ax,ay,bx,by,z0]=p,L=Math.hypot(bx-ax,by-ay),nx=(by-ay)/L,ny=-(bx-ax)/L,s=new THREE.Shape(),w=4.3,h=18.8;s.moveTo(-w,0);s.lineTo(w,0);s.lineTo(w,h-1.2);s.absarc(0,h-1.2,w,0,Math.PI,false);s.closePath();const o=new THREE.Path();o.absarc(0,h+.9,.45,0,7);s.holes.push(o);
 const g=uvm(new THREE.ExtrudeGeometry(s,{depth:.9,bevelEnabled:false}),4.4,2.7);add(g,ston2,(ax+bx)/2-nx*.85,z0,-((ay+by)/2-ny*.85),Math.atan2(nx,-ny))}
// ---------- Pasos con arco sobre la calle
for(const[k,q,g,h,aw,sp,ml]of town.br){const P=[0,1,2,3].map(i=>new THREE.Vector2(q[i*2],q[i*2+1])),m=ml==3?ston2:ml==2?rub2:stu2,su=ml==3?4.4:ml==2?2:3,sv=ml==3?2.7:su;
  const side=(a,b)=>{const L=a.distanceTo(b),nx=(b.y-a.y)/L,ny=-(b.x-a.x)/L;add(uvm(new THREE.ShapeGeometry(archShape(L,h,Math.min(aw,L-.5),sp)),su,sv),m,(a.x+b.x)/2,g,-(a.y+b.y)/2,Math.atan2(nx,-ny))};
  side(P[0],P[1]);side(P[2],P[3]);
  const a=P[0].clone().add(P[1]).multiplyScalar(.5),b=P[2].clone().add(P[3]).multiplyScalar(.5),L=a.distanceTo(b),R=aw/2,pr=[[-R,-.3],[-R,sp]];for(let i=1;i<12;i++)pr.push([-R*Math.cos(i*Math.PI/12),sp+R*Math.sin(i*Math.PI/12)]);pr.push([R,sp],[R,-.3]);
  const V=[],T=[],I=[];let u=0;pr.forEach((p,i)=>{if(i)u+=Math.hypot(p[0]-pr[i-1][0],p[1]-pr[i-1][1]);for(const t of[0,L]){V.push(p[0],p[1],t);T.push(t/2,u/2)}if(i){const j=i*2;I.push(j-2,j-1,j,j,j-1,j+1)}});
  const tg=new THREE.BufferGeometry();tg.setAttribute('position',fa(V,3));tg.setAttribute('uv',fa(T,2));tg.setIndex(I);tg.computeVertexNormals();add(tg,rub2,a.x,g,-a.y,Math.atan2(b.x-a.x,-(b.y-a.y)));
  // cubierta a dos aguas suaves
  const c=P.map(p=>[p.x,g+h,-p.y]),r1=[(c[0][0]+c[3][0])/2,g+h+.55,(c[0][2]+c[3][2])/2],r2=[(c[1][0]+c[2][0])/2,g+h+.55,(c[1][2]+c[2][2])/2],rgG=new THREE.BufferGeometry(),q4=(a,b,c,d)=>[a,b,c,a,c,d].flat();
  rgG.setAttribute('position',fa([...q4(c[0],c[1],r2,r1),...q4(r1,r2,c[2],c[3])],3));rgG.setAttribute('uv',fa([0,2,2.4,2,2.4,0,0,2,2.4,0,0,0,0,0,2.4,0,2.4,2,0,0,2.4,2,0,2],2));rgG.computeVertexNormals();const rf=M2(0,'#a97350');add(rgG,rf,0,0,0)}
// Cables y bajantes en las fachadas del casco
{const n=CB.length/5;inst(new THREE.BoxGeometry(1,.028,.028),new THREE.MeshStandardMaterial({color:0x1b1b1b,roughness:.7}),n,(o,i)=>{o.position.set(CB[i*5],CB[i*5+1]-.06*rnd(i),CB[i*5+2]);o.rotation.y=CB[i*5+3];o.scale.x=CB[i*5+4]});
 const k=DP.length/4;inst(new THREE.CylinderGeometry(.05,.05,1,7).translate(0,.5,0),new THREE.MeshStandardMaterial({color:0x9a958c,roughness:.55,metalness:.2}),k,(o,i)=>{o.position.set(DP[i*4],DP[i*4+1],DP[i*4+2]);o.scale.y=DP[i*4+3]})}

// ---------- Árboles: copas de ramilletes con hojas recortadas
{const A=land.trees,n=A.length/8;txL.anisotropy=mob?4:16;
 const crown=(num,sz,k,sq,shape)=>{const P=[],N=[],T=[],C=[],I=[],v=new THREE.Vector3(),e=new THREE.Euler(),m=new THREE.Matrix4();
  for(let i=0;i<num;i++){const y=1-2*(i+.5)/num,a=i*2.39996,r=Math.sqrt(1-y*y),d=(.5+.42*rnd(i*3.3+k))*(1+.12*Math.sin(a*2+y*4));let cx=Math.cos(a)*r*d,cy=y*d*.92,cz=Math.sin(a)*r*d;const ts=shape?shape(cy):1;cx*=ts;cz*=ts;
   e.set((rnd(i+.1+k)-.5)*(k==1?.7:2.4),rnd(i*1.7)*6.28,(rnd(i*2.9)-.5)*(k==1?.5:1.6));m.makeRotationFromEuler(e);const s=sz*(.8+.45*rnd(i*5.1))*(shape?.55+.45*ts:1),b=P.length/3;
   for(const[x,z]of[[-1,-1],[1,-1],[1,1],[-1,1]]){v.set(x*s,z*s*sq,0).applyMatrix4(m);const px=cx+v.x,py=cy+v.y,pz=cz+v.z;P.push(px,py,pz);v.set(px,py*1.1+.25,pz).normalize();N.push(v.x,v.y,v.z);T.push((k+(x+1)/2)/3,(z+1)/2);const q=.38+.62*Math.min(1,Math.hypot(px,py,pz))*(.72+.28*(py*.5+.5));C.push(q,q,q)}
   I.push(b,b+1,b+2,b,b+2,b+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',fa(P,3));g.setAttribute('normal',fa(N,3));g.setAttribute('uv',fa(T,2));g.setAttribute('color',fa(C,3));g.setIndex(I);return g};
 const ESP=especies({land,town});arbres({scene,land,town,mob,ground,E:ESP});const sets=[[],[],[],[]];for(let i=0;i<n;i++){if(ESP[i])continue;const h=A[i*8+3]/10,r=A[i*8+4]/10;sets[h>5&&h/r>4?2:h<2.2?3:h<4?1:0].push(i)}
 const m=new THREE.MeshStandardMaterial({map:txL,vertexColors:true,roughness:.8,alphaTest:.42,side:THREE.DoubleSide,envMapIntensity:.8});
 m.onBeforeCompile=s=>{s.uniforms.night=U.night;s.fragmentShader='uniform float night;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <map_fragment>','vec4 lf=texture2D(map,vMapUv);float lod=log2(max(1.,length(fwidth(vMapUv*vec2(1536.,512.)))));lf.a*=1.+lod*.22;diffuseColor*=lf;')
  .replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*vec3(.9,1.,.35)*.10*(1.-.93*night);\n#include <opaque_fragment>')};
 const q=mob?.5:1,M=new THREE.Matrix4(),R4=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),c=new THREE.Color(),oc=new THREE.Color();
 const G=[crown(120*q|0,.36,0,1),crown(46*q|0,.44,2,1),crown(80*q|0,.34,1,1.1,y=>y>0?1-.75*y:1-.25*y*y),crown(18*q|0,.52,2,1)],B=[.24,.22,.05,.02];
 const tg=new THREE.CylinderGeometry(.55,1,1,mob?5:8,4,true).translate(0,.5,0);{const p=tg.attributes.position,u=tg.attributes.uv;for(let i=0;i<p.count;i++){const y=[0,.045,.14,.5,1][Math.round(p.getY(i)*4)];u.setY(i,y);const a=Math.atan2(p.getZ(i),p.getX(i)),f=1+1.15*Math.exp(-y*15)*(1+.5*Math.sin(a*5))+.10*Math.sin(a*3+y*9)+.07*Math.sin(a*7-y*14);p.setXYZ(i,p.getX(i)*f+Math.sin(y*4)*.35,y,p.getZ(i)*f+Math.sin(y*5+1)*.2);u.setXY(i,u.getX(i)*2,u.getY(i)*2.4)}tg.computeVertexNormals()}
 const tl=[...sets[0].map(i=>[i,.24]),...sets[1].map(i=>[i,.22]),...sets[2].map(i=>[i,.05])];
 const FT=[];sets.forEach((s,k)=>{const I=new THREE.InstancedMesh(G[k],m,s.length);s.forEach((i,j)=>{const x=A[i*8]/10,z=-A[i*8+1]/10,y=A[i*8+2]/10,h=A[i*8+3]/10,r=A[i*8+4]/10*(k==2?1.15:1.12),hh=h*(1-B[k])/2;
   R4.setFromAxisAngle(Y,rnd(i)*6.28);M.compose(new THREE.Vector3(x,y+h*B[k]+hh*.96,z),R4,new THREE.Vector3(r,hh*1.06,r));I.setMatrixAt(j,M);
   oc.setRGB(A[i*8+5]/255,A[i*8+6]/255,A[i*8+7]/255,THREE.SRGBColorSpace);const l=(oc.r+oc.g+oc.b)/3+.02;c.setRGB(1,1,1).lerp(oc.multiplyScalar(.75/l),.3).multiplyScalar(.62+.42*rnd(i+9));I.setColorAt(j,c)});
  I.castShadow=I.receiveShadow=true;I.frustumCulled=false;scene.add(I);FT[k]={I,s}});
 const trI=inst(tg,new THREE.MeshStandardMaterial({color:0x5d4d3e,roughness:1}),tl.length,(o,j)=>{const[i,b]=tl[j],h=A[i*8+3]/10,w=.016*h+.05;o.position.set(A[i*8]/10,A[i*8+2]/10-.2,-A[i*8+1]/10);o.rotation.y=rnd(i)*6;o.scale.set(w,h*.55,w)});
 // Cerca del paseante cada árbol se sustituye por uno con tronco ramificado, corteza y hoja menuda
 const tube=(pts,r0,r1,sd=8)=>{const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),n=7,g=new THREE.TubeGeometry(c,n,1,sd,false),p=g.attributes.position,u=g.attributes.uv,P=new THREE.Vector3(),C=new THREE.Vector3();for(let i=0;i<=n;i++){c.getPointAt(i/n,C);const r=r0+(r1-r0)*i/n;for(let j=0;j<=sd;j++){const k=i*(sd+1)+j;P.fromBufferAttribute(p,k).sub(C).multiplyScalar(r*(1+.14*Math.sin(j*2.4+i)));P.add(C);p.setXYZ(k,P.x,P.y,P.z);u.setXY(k,j/sd*2,i/n*c.getLength()*7)}}g.computeVertexNormals();return g};
 const mkT=seed=>{const R9=i=>rnd(seed*31+i),B=[tube([[0,-.02,0],[.012*(R9(1)-.5),.12,.01],[.03*(R9(2)-.5),.25,.02*(R9(3)-.5)],[.02,.34,0]],.036,.026,10)],tip=[];const n=4;for(let i=0;i<n;i++){const a=i/n*6.28+R9(i+4)*.9,d=.15+.05*R9(i+9),h=.56+.1*R9(i+13),e=[Math.cos(a)*d,h,Math.sin(a)*d];B.push(tube([[.015,.30,0],[Math.cos(a)*d*.45,.37+.04*R9(i+17),Math.sin(a)*d*.45],[e[0]*.85,h-.09,e[2]*.85],e],.021,.011,7));for(let j=0;j<3;j++){const b=a+(j-1)*.85+R9(i*3+j+20)*.4,q=.28+.08*R9(i*3+j+30),y=j==1?.9:.66+.16*R9(i*3+j+40),t=[Math.cos(b)*q*(j==1?.45:1),y,Math.sin(b)*q*(j==1?.45:1)];B.push(tube([e,[(e[0]+t[0])/2+.02,(h+y)/2+.03,(e[2]+t[2])/2],t],.011,.004,5));tip.push(t,[(e[0]+t[0])/2,(h+y)/2,(e[2]+t[2])/2])}}
  const P=[],N=[],T=[],C=[],I=[],v=new THREE.Vector3(),e=new THREE.Euler(),M5=new THREE.Matrix4(),nl=mob?420:1100;for(let i=0;i<nl;i++){const t=tip[i%tip.length],rr=()=>(rnd(seed*7+i*3.7+(k9++))+rnd(seed*3+i*1.9+k9)-1),cx=t[0]+rr()*.15,cy=Math.max(.42,t[1]+rr()*.12),cz=t[2]+rr()*.15,s=.03+.022*rnd(i*2.1+seed);e.set((rnd(i+seed)-.5)*2.2,rnd(i*1.7+seed)*6.28,(rnd(i*2.9+seed)-.5)*1.5);M5.makeRotationFromEuler(e);const b=P.length/3;for(const[x,z]of[[-1,-1],[1,-1],[1,1],[-1,1]]){v.set(x*s,z*s,0).applyMatrix4(M5);P.push(cx+v.x,cy+v.y,cz+v.z);const X=cx+v.x,Y=(cy+v.y-.62)*1.2+.12,Z=cz+v.z;v.set(X,Y,Z).normalize();N.push(v.x,v.y,v.z);T.push((x+1)/6,(z+1)/2);const q=.55+.45*Math.min(1,Math.hypot(X,Y,Z)/.34)*(.75+.25*(v.y*.5+.5));C.push(q,q,q)}I.push(b,b+1,b+2,b,b+2,b+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',fa(P,3));g.setAttribute('normal',fa(N,3));g.setAttribute('uv',fa(T,2));g.setAttribute('color',fa(C,3));g.setIndex(I);return[g,mergeGeometries(B)]};let k9=0;
 const bkT=(()=>{const W=mob?256:512,Hh=W*2,c=document.createElement('canvas');c.width=W;c.height=Hh;const x=c.getContext('2d'),I=x.createImageData(W,Hh),D=I.data,G=(i,j,k)=>{const q=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453;return q-Math.floor(q)},vn=(u,v,nu,nv,k)=>{const X=u*nu,Y=v*nv,i=Math.floor(X),j=Math.floor(Y),f=X-i,g=Y-j,s=f*f*(3-2*f),t=g*g*(3-2*g),m=(a,b)=>G((a+nu)%nu,(b+nv)%nv,k);return(m(i,j)*(1-s)+m(i+1,j)*s)*(1-t)+(m(i,j+1)*(1-s)+m(i+1,j+1)*s)*t};for(let y=0;y<Hh;y++)for(let X=0;X<W;X++){const u=X/W,v=y/Hh,w=(vn(u,v,4,6,1)-.5)*.22+(vn(u,v,12,20,2)-.5)*.06,uu=(u+w+2)%1,r=Math.abs(vn(uu,v,11,5,3)*2-1),r2=Math.abs(vn(uu,v,24,13,4)*2-1),cr=Math.min(1,Math.pow(r,.55)*.75+Math.pow(r2,.7)*.4),tr=Math.abs(vn(u,v,9,34,5)*2-1),f=vn(u,v,W/4,Hh/12,6),q=Math.min(1,cr*(.72+.28*Math.pow(tr,.5)))*(.82+.3*f),li=vn(u,v,5,5,7)>.72?1:0,k=(y*W+X)*4,m=.16+.84*q;D[k]=(148+14*li)*m+6;D[k+1]=(126+16*li)*m+4;D[k+2]=(104+6*li)*m+3;D[k+3]=255}x.putImageData(I,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=mob?4:16;return t})();
 trI.material.map=trI.material.bumpMap=bkT;trI.material.bumpScale=3;trI.material.color.set(0xd8c8b6);trI.castShadow=trI.receiveShadow=true;
 const NT=mob?5:ult?30:14,V3=[1,2,3].map(mkT),bk=new THREE.MeshStandardMaterial({map:bkT,bumpMap:bkT,bumpScale:4,roughness:1}),nr=V3.map(([a,b])=>[a,b].map((g,i)=>{const I=new THREE.InstancedMesh(g,i?bk:m,NT);I.count=0;I.castShadow=I.receiveShadow=true;I.frustumCulled=false;scene.add(I);return I}));let hid=[],tx=1e9,tz=0;const Z0=new THREE.Matrix4().makeScale(0,0,0),sv=new THREE.Matrix4(),tIx=new Map(tl.map((t,j)=>[t[0],j]));
 nearTrees=(x,z)=>{if(Math.hypot(x-tx,z-tz)<8)return false;tx=x;tz=z;for(const[I,j,mm]of hid)I.setMatrixAt(j,mm);hid=[];const L=[];for(const k of[0,1])FT[k].s.forEach((i,j)=>{const d=Math.hypot(A[i*8]/10-x,-A[i*8+1]/10-z);if(d<55&&A[i*8+3]>26)L.push([d,k,i,j])});L.sort((a,b)=>a[0]-b[0]);const n=[0,0,0];
  for(const[,k,i,j]of L.slice(0,NT*3)){const t=i%3;if(n[t]>=NT)continue;const X=A[i*8]/10,Z=-A[i*8+1]/10,y=A[i*8+2]/10,h=A[i*8+3]/10,r=A[i*8+4]/10,w=Math.max(.7*h,Math.min(1.5*h,r/.36));const c9=new THREE.Color();FT[k].I.getMatrixAt(j,sv);hid.push([FT[k].I,j,sv.clone()]);FT[k].I.getColorAt(j,c9);FT[k].I.setMatrixAt(j,Z0);const q=tIx.get(i);if(q!==undefined){trI.getMatrixAt(q,sv);hid.push([trI,q,sv.clone()]);trI.setMatrixAt(q,Z0)}
   R4.setFromAxisAngle(Y,rnd(i)*6.28);M.compose(new THREE.Vector3(X,y-.1,Z),R4,new THREE.Vector3(w,h*1.06,w));for(const I of nr[t])I.setMatrixAt(n[t],M);nr[t][0].setColorAt(n[t],c9.multiplyScalar(1.12));n[t]++}
  for(const f of[...FT.map(f=>f.I),trI])f.instanceMatrix.needsUpdate=true;nr.forEach((p,t)=>p.forEach(I=>{I.count=n[t];I.instanceMatrix.needsUpdate=true;if(I.instanceColor)I.instanceColor.needsUpdate=true}));return true};
}

// ---------- Matas de hierba
{const G=land.road.g,n=G.length/3,c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');for(let i=0;i<150;i++){const a=rnd(i),b=rnd(i+300),X=128+(a-.5)*190,h=(.35+.65*b)*112*(1-Math.abs(a-.5)*.9),l=(rnd(i+600)-.5)*70,v=120+rnd(i+900)*110|0;x.fillStyle=`rgb(${v},${v},${v*.86|0})`;x.beginPath();x.moveTo(X-2.4,128);x.quadraticCurveTo(X+l*.25,128-h*.6,X+l,128-h);x.quadraticCurveTo(X+l*.25+3,128-h*.55,X+2.4,128);x.fill()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const q=new THREE.PlaneGeometry(1,.5).translate(0,.24,0),g=mergeGeometries([q,q.clone().rotateY(1.05),q.clone().rotateY(2.1)]);{const N=g.attributes.normal;for(let i=0;i<N.count;i++)N.setXYZ(i,0,1,0)}
 const m=new THREE.MeshStandardMaterial({map:t,alphaTest:.4,side:THREE.DoubleSide,roughness:.9});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
 const C=new THREE.Color(),k=mob?2:1;inst(g,m,Math.floor(n/k),(o,i,I)=>{const j=i*k,x=G[j*3]/10,z=-G[j*3+1]/10,h=.45+1.0*rnd(j*1.3);o.position.set(x,ground(x,z)-.02,z);o.rotation.y=rnd(j)*6.28;o.scale.set(.7+.9*rnd(j+5),h,.7+.9*rnd(j+5));for(const[c]of[...town.pools,...(town.net||[]).map(q=>[q])]){let d=false;for(let p=0,q=c.length-2;p<c.length;q=p,p+=2)if(c[p+1]>-z!=c[q+1]>-z&&x<(c[q]-c[p])*(-z-c[p+1])/(c[q+1]-c[p+1])+c[p])d=!d;if(d)o.scale.setScalar(0)}I.setColorAt(i,C.set(G[j*3+2]?'#7f9a4c':'#b6a26a').multiplyScalar(.7+.5*rnd(j+8)))},false)}

// ---------- Farolas
const L=land.lamps,nl=L.length/5,lg=mergeGeometries([new THREE.CylinderGeometry(.05,.08,4.4,6).translate(0,2.2,0),new THREE.BoxGeometry(.9,.06,.06).translate(.42,4.4,0)]);
const wl4=mergeGeometries([new THREE.BoxGeometry(.7,.035,.035).translate(.35,3.55,0),new THREE.BoxGeometry(.05,.5,.05).translate(.02,3.4,0),new THREE.CylinderGeometry(.05,.2,.14,4).translate(.7,3.98,0),new THREE.CylinderGeometry(.1,.07,.05,4).translate(.7,3.55,0)]),wh4=new THREE.CylinderGeometry(.17,.09,.34,4).translate(.7,3.74,0);
const headM=new THREE.MeshStandardMaterial({color:0xddd6c4,emissive:0xffb765,emissiveIntensity:0});
const gc=document.createElement('canvas');gc.width=gc.height=64;{const x=gc.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,190,110,.75)');g.addColorStop(.4,'rgba(255,170,80,.28)');g.addColorStop(1,'rgba(255,160,70,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}
const glM=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(gc),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,fog:false});
const wl5=mergeGeometries([new THREE.CylinderGeometry(.028,.028,1.25,7).rotateZ(-1.25).translate(.58,4.75,0),new THREE.BoxGeometry(.04,.3,.1).translate(.02,4.55,0)]),wh5=new THREE.BoxGeometry(.52,.1,.2).rotateZ(.25).translate(1.35,4.98,0);
const irM=new THREE.MeshStandardMaterial({color:0x1d1e1e,roughness:.5}),pol2=new THREE.InstancedMesh(wl4,irM,nl),hea2=new THREE.InstancedMesh(wh4,headM,nl);
const pole=new THREE.InstancedMesh(lg,new THREE.MeshStandardMaterial({color:0x3b3f3d,roughness:.6}),nl),head=new THREE.InstancedMesh(new THREE.BoxGeometry(.5,.12,.24).translate(.85,4.34,0),headM,nl),glow=new THREE.InstancedMesh(new THREE.PlaneGeometry(17,17).rotateX(-Math.PI/2).translate(1.2,.35,0),glM,nl);
const pol3=new THREE.InstancedMesh(wl5,new THREE.MeshStandardMaterial({color:0x8f9394,roughness:.5,metalness:.4}),nl),hea3=new THREE.InstancedMesh(wh5,headM,nl);
{const o=new THREE.Object3D(),Z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<nl;i++){const w=L[i*5+4];o.position.set(L[i*5]/10,L[i*5+2]/10+.1,-L[i*5+1]/10);o.rotation.y=L[i*5+3]*Math.PI/180;o.updateMatrix();glow.setMatrixAt(i,o.matrix);pole.setMatrixAt(i,w?Z:o.matrix);head.setMatrixAt(i,w?Z:o.matrix);pol2.setMatrixAt(i,w==1?o.matrix:Z);hea2.setMatrixAt(i,w==1?o.matrix:Z);pol3.setMatrixAt(i,w==2?o.matrix:Z);hea3.setMatrixAt(i,w==2?o.matrix:Z)}}
for(const m of[pole,head,glow,pol2,hea2,pol3,hea3]){m.frustumCulled=false;scene.add(m)}

// ---------- Agua
aigua({scene,town,ground,mob});

// ---------- Luz y cielo
const sun=new THREE.DirectionalLight(0xffffff,3),hem=new THREE.HemisphereLight(0xffffff,0x8a7a60,1);sun.castShadow=true;const sm=mob&&!pot?2048:ult?Math.min(8192,R.capabilities.maxTextureSize):4096;sun.shadow.mapSize.set(sm,sm);sun.shadow.bias=-.0003;sun.shadow.normalBias=.25;scene.add(sun,sun.target,hem);
const tri3=new THREE.BufferGeometry();tri3.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));tri3.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e5);
const skM=new THREE.ShaderMaterial({side:THREE.DoubleSide,depthWrite:false,uniforms:{top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sd:{value:new THREE.Vector3()},sc:{value:new THREE.Color()},gc:{value:new THREE.Color()},env:{value:0},night:U.night},
 depthTest:true,vertexShader:'varying vec3 d;void main(){vec2 p=position.xy;d=transpose(mat3(viewMatrix))*vec3((p.x+projectionMatrix[2][0])/projectionMatrix[0][0],(p.y+projectionMatrix[2][1])/projectionMatrix[1][1],-1.);gl_Position=vec4(p,.999999,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 top,hor,sd,sc,gc;uniform float night,env;float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
 float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(vec3(i,1)),h(vec3(i+vec2(1,0),1)),f.x),mix(h(vec3(i+vec2(0,1),1)),h(vec3(i+1.,1)),f.x),f.y);}
 float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
 void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,top,1.-exp(-y*4.2));float s=max(dot(n,sd),0.);c+=sc*(pow(s,40.)*.25+pow(s,6.)*.1);
 if(env<.5)c+=sc*smoothstep(.99975,.9999,s)*8.;
 if(n.y>.01){vec2 p=n.xz/(n.y+.12)*1.15;float f=fb(p+vec2(3.7,1.2)),g=fb(p+sd.xz*.22+vec2(3.7,1.2));float m=smoothstep(.5,.78,f)*smoothstep(.02,.22,n.y);vec3 lit=mix(hor*1.02,vec3(1.)*max(max(hor.r,hor.g),hor.b)*1.08+sc*.12,clamp(.55+(f-g)*4.,0.,1.));c=mix(c,lit,m*.82*(1.-.75*night));}
 vec3 st=floor(n*260.);c+=night*(1.-env)*step(.9988,h(st))*step(.05,n.y)*vec3(.7);
 if(n.y<0.)c=mix(hor,env>.5?gc:hor*.9,smoothstep(0.,-.08,n.y));if(env>.5)c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.05,1.,.93),.6);gl_FragColor=vec4(c,1.);

 gl_FragColor.rgb*=mix(1.55,1.,env);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}),sky=new THREE.Mesh(tri3,skM);sky.frustumCulled=false;scene.add(sky);GI=gi({ult,R,scene,town,mob,core,roofs,sky,orto:tx0.image});
const envS=new THREE.Scene(),pm=new THREE.PMREMGenerator(R);{const m=new THREE.Mesh(tri3,skM);m.frustumCulled=false;envS.add(m)}let envRT=null,envDirty=true;
function envir(){envDirty=false;skM.uniforms.env.value=1;const n=pm.fromScene(envS,.01,.1,100);skM.uniforms.env.value=0;scene.environment=n.texture;envRT?.dispose();envRT=n}
const KEY=[[-.2,'#04070f','#0b1322','#5d78b8',.22,.5],[-.06,'#101c38','#4a3d50','#8f86b0',.2,.7],[.03,'#38598a','#e0946a','#ff8a48',1.7,.8],[.2,'#3d76b8','#d9c4a6','#ffd2a2',3.6,.85],[.6,'#2a68b4','#b4cbdf','#fff0dc',4.4,.9],[1,'#2560ac','#b2cce2','#fff8ec',4.6,.9]].map(k=>[k[0],...k.slice(1,4).map(c=>new THREE.Color(c)),k[4],k[5]]);
const sdir=new THREE.Vector3();
function light(){const h=+$('hr').value;$('ht').textContent=String(h|0).padStart(2,'0')+':'+String(Math.round(h%1*60)).padStart(2,'0');
  // Sol real para 41,36° N un 1 de mayo, en hora oficial de verano
  const lat=.7219,dec=.262,ha=(h-2+1.29/15+.05-12)*Math.PI/12,sa=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(ha);
  const e=-Math.cos(dec)*Math.sin(ha),n=Math.sin(dec)*Math.cos(lat)-Math.cos(dec)*Math.sin(lat)*Math.cos(ha);sdir.set(e,sa,-n).normalize();
  let i=0;while(i<KEY.length-2&&sa>KEY[i+1][0])i++;const a=KEY[i],b=KEY[i+1],t=Math.min(1,Math.max(0,(sa-a[0])/(b[0]-a[0]))),mx=k=>a[k].clone().lerp(b[k],t),nu=k=>a[k]+(b[k]-a[k])*t;
  const u=skM.uniforms;u.top.value=mx(1);u.hor.value=mx(2);u.sc.value=mx(3).multiplyScalar(Math.max(0,Math.min(1,sa*12+.8)));u.sd.value.copy(sdir);
  U.night.value=1-Math.min(1,Math.max(0,(sa+.05)/.13));sun.color=mx(3);sun.intensity=nu(4)*1.5;hem.intensity=.35+.85*Math.max(0,sa)*(1-U.night.value)-.05*U.night.value;hem.color.set('#dfe9f7');hem.groundColor.set('#c3a27e');scene.environmentIntensity=nu(5)*1.45;u.gc.value.set('#9a8468').multiplyScalar(.04+.55*Math.max(0,sa));envDirty=true;U.sunW.value.copy(sdir);
  if(sdir.y<.05){if(sdir.y<-.02)sdir.set(.35,.75,.3).normalize();else sdir.setY(.05).normalize()}
  scene.fog.color=mx(2).lerp(mx(1),.25);if(GI)GI.marca({d:sdir,c:sun.color.clone().multiplyScalar(sun.intensity),h:u.hor.value,t:u.top.value,a:1.-.8*U.night.value});headM.emissiveIntensity=U.night.value*7;glM.opacity=U.night.value*.6;if(lampOff){headM.emissiveIntensity=0;glM.opacity=0}glow.visible=U.night.value>.02;R.toneMappingExposure=1.18+U.night.value*.5;shadowDirty=dirty=true}

// ---------- Cámara
const ctl=new MapControls(cam,R.domElement);ctl.enableDamping=true;ctl.dampingFactor=.09;ctl.maxPolarAngle=1.5;ctl.minDistance=15;ctl.maxDistance=5000;ctl.zoomToCursor=true;
let walking=false,yaw=0,pitch=0,anim=null;const keys={},joy={x:0,y:0},pos=new THREE.Vector3();
const fly=(tx,tz,d,az,el,ms=1400)=>{const t=new THREE.Vector3(tx,ground(tx,tz)+4,tz),p=new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(d).add(t);
  if(!ms||matchMedia('(prefers-reduced-motion:reduce)').matches){cam.position.copy(p);ctl.target.copy(t);ctl.update();shadowDirty=dirty=true;return}
  anim={s:performance.now(),ms,p0:cam.position.clone(),t0:ctl.target.clone(),p,t}};
function free(x,z){for(let r=0;r<60;r+=1)for(let a=0;a<6.28;a+=.4){const X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r;if(![[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(q=>solid(X+q[0],Z+q[1])))return[X,Z]}return[x,z]}
function street(x,z){let b=[1e9];for(const r of town.rd)for(let i=0;i+3<r.length;i+=2){const ax=r[i],az=-r[i+1],dx=r[i+2]-ax,dz=-r[i+3]-az,t=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))),X=ax+dx*t,Z=az+dz*t,d=Math.hypot(X-x,Z-z);if(d<b[0]&&Math.abs(X)<610&&Math.abs(Z)<610)b=[d,X,Z,Math.atan2(-dx,-dz)]}return b.slice(1)}
function view(x,z,a){let d=0;while(d<80&&!solid(x-Math.sin(a)*d,z-Math.cos(a)*d))d+=1;return d}
function setWalk(w,at){if(w==walking&&!at)return;walking=w;anim=null;U.sel.value=-1;$('inf').hidden=true;$('walk').ariaPressed=w;$('fly').ariaPressed=!w;$('joy').hidden=!w||!mob;ctl.enabled=!w;cam.near=w?.15:1;cam.fov=w?68:50;size();
  if(w){let[x,z]=at||[ctl.target.x,ctl.target.z];x=Math.max(-615,Math.min(615,x));z=Math.max(-615,Math.min(615,z));let a;[x,z,a]=street(x,z);[x,z]=free(x,z);yaw=view(x,z,a)>=view(x,z,a+Math.PI)?a:a+Math.PI;pitch=.07;pos.set(x,ground(x,z)+1.65,z);$('v').focus()}
  else{const d=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));ctl.target.copy(pos);cam.position.copy(pos).addScaledVector(d,-110).setY(pos.y+80);ctl.update()}
  shadowDirty=dirty=true}
const C=R.domElement;let drag=null,moved=0;
C.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,id:e.pointerId};moved=0;anim=null;if(walking)C.setPointerCapture(e.pointerId)});
C.addEventListener('pointermove',e=>{if(!drag||e.pointerId!=drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;moved+=Math.abs(dx)+Math.abs(dy);if(walking){yaw+=dx*.0045;pitch=Math.max(-1.2,Math.min(1.3,pitch+dy*.0045))}drag.x=e.clientX;drag.y=e.clientY;dirty=true});
addEventListener('pointerup',e=>{if(drag&&e.button==0&&e.target==C&&moved<6&&(!GA.on||GA.lliure)&&!GA.armat?.())pick(e);drag=null});addEventListener('pointercancel',()=>drag=null);
C.addEventListener('wheel',()=>anim=null,{passive:true});
const KM={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',KeyD:'r',ArrowLeft:'tl',ArrowRight:'tr',ShiftLeft:'run'};
addEventListener('keydown',e=>{if(!walking||/SELECT|INPUT/.test(e.target.tagName))return;if(KM[e.code]){keys[KM[e.code]]=1;dirty=true;e.preventDefault()}if(e.code=='Escape'&&!GA.on)setWalk(false)});addEventListener('keyup',e=>{delete keys[KM[e.code]]});addEventListener('blur',()=>{for(const k in keys)delete keys[k]});
{const J=$('joy'),i=J.firstElementChild,mv=e=>{const r=J.getBoundingClientRect();let x=(e.clientX-r.left-55)/45,y=(e.clientY-r.top-55)/45;const m=Math.max(1,Math.hypot(x,y));joy.x=x/m;joy.y=y/m;i.style.transform=`translate(${joy.x*33}px,${joy.y*33}px)`;dirty=true},up=()=>{joy.x=joy.y=0;i.style.transform=''};
 J.onpointerdown=e=>{J.setPointerCapture(e.pointerId);mv(e)};J.onpointermove=e=>J.hasPointerCapture(e.pointerId)&&mv(e);J.onpointerup=J.onpointercancel=up}

// ---------- Ficha del edificio
const ray=new THREE.Raycaster(),USE=['Habitatge','Industrial','Agrari','Serveis','Església'];
function pick(e){const r=C.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);
  const h=ray.intersectObjects([walls,roofs,core])[0];let id=-1;if(h&&h.object!=core)id=(h.object==walls?W:Q).id[h.face.a];if(id==U.sel.value)id=-1;U.sel.value=id;const I=$('inf');I.hidden=id<0;
  if(id>=0){const b=town.b[id];const d=town.ad?.[id];I.innerHTML=`<b>${d||b.n||USE[b.u]}</b>${d?(b.n||USE[b.u])+'<br>':''}${b.y?(b.y==1900?'Cap al 1900 o abans':'Any '+b.y)+' segons el Cadastre':'Any sense dades'}<br>${b.f} ${b.f>1?'plantes':'planta'} · ${b.h.toLocaleString('ca')} m d’alçada`}dirty=true}

// ---------- Rótulos
const PN={srn:['Església de Sant Ramon de Penyafort',15],ass:["Església de l'Assumpció",13],marq:['Casa de la Marquesa',5],m31:['Casa del carrer Major, 31',7],mitg:['Casa Mitger',5],pn:['Portal Nord',11],pse:['Portal Sud',9],ros:['Portal del Roser',9],sing:['Casa Single',12],sap:['Casa Saperes',13]};
const VW={};for(const p of town.ph)if(PN[p[0]]){const[k,ax,ay,bx,by,z0,z1]=p,L=Math.hypot(bx-ax,by-ay),x=(ax+bx)/2,n=(ay+by)/2,nx=(by-ay)/L,nn=-(bx-ax)/L,[t,d]=PN[k];VW[t]={x:x+nx*d,z:-(n+nn*d),a:Math.atan2(nx,-nn),p:Math.min(.42,Math.atan2((z1-z0)*.42-1.6,d))};if(!town.lab.some(l=>l[0]==t))town.lab.push([t,x+nx*.5,n+nn*.5,z1-4,1,500])}
{const f=town.fc.find(f=>f[1]==785),x=(f[2]+f[4])/2,n=(f[3]+f[5])/2,t='Carrer Joan Maragall, 17';VW[t]={x:x-1.2,z:-n+6.6,a:-.12,p:.16};town.lab.push([t,x,n-.6,f[7]+.4,1,400])}
VW['La Fàbrica']={x:107,z:66,a:.55,p:.2};if(!town.lab.some(l=>l[0]=='La Fàbrica'))town.lab.push(['La Fàbrica',84,10,11,1,900]);
VW['Carrer de Joan Trenchs, 8']={x:-104.6,z:-5.2,a:-2.45,p:.14};town.lab.push(['Carrer de Joan Trenchs, 8',-102.6,.5,7.5,1,260]);
{const t='Plaça de Pau Casals, 1';VW[t]={x:-262.5,z:-111.5,a:1.4,p:.2};town.lab.push([t,-267.2,112.3,8.6,1,300])}
{const t="Pati de l'escola";VW[t]={x:-432,z:-211.5,a:-1.15,p:.06}}{const t='Cooperativa Agrícola';VW[t]={x:22.5,z:283.5,a:.98,p:.14};town.lab.push([t,6,-277,8.9,1,420])}{const t='Carrer de la Llibertat, 1';VW[t]={x:17.5,z:306.5,a:1.05,p:.12}}{const t='Carrer de la Rèria, 78';VW[t]={x:-203.6,z:-142.9,a:-1.07,p:.3}}{const t='Cerralsa (c. del Sindicat, 40)';VW[t]={x:-50.5,z:588,a:1.42,p:.1};town.lab.push(['Cerralsa',-67,-584,-7,1,300])}{const t='Forn de pa Pallarès';VW[t]={x:-102.6,z:97.2,a:1.16,p:.24}}{const t='Carrer Joan Maragall, 8';VW[t]={x:48.6,z:350.6,a:Math.PI+.05,p:.2};town.lab.push([t,49.3,-361,ground(49.3,361)+10.6,1,300])}{const t='Carrer Joan Maragall, 11';VW[t]={x:64.3,z:357.6,a:.05,p:.1};town.lab.push([t,64.3,-351.6,ground(64.3,351.6)+4.4,1,300])}{const t='Camp de futbol';VW[t]={x:-481.6,z:-279,a:.62,p:.14}}{const t='Casa Single';VW[t]={x:-12.5,z:-36,a:-1.1,p:.16};town.lab.push([t,-3.2,43.5,9.2,1,500])}{const t='Passeig del Pla, 2 (porta de La Fàbrica)';VW[t]={x:-12,z:-31.5,a:-1.25,p:.1}}{const t='Bassa de La Fàbrica';VW[t]={x:16.5,z:-243,a:-2.2,p:.02};town.lab.push([t,88,180,6,1,500])}
{const t='Ca la Carme (c. de la Rèria, 59)',a=2.066;VW[t]={x:-205.4+Math.sin(a)*7.6,z:-139.6+Math.cos(a)*7.6,a:a-.12,p:.2};town.lab.push([t,-205.4+.8,139.6+.45,9.9,1,420])}
for(const[k,t,d]of[['mer4','Carrer de la Mercè, 4',13],['mer2','Carrer de la Mercè, 2',12],['ma57','Carrer Major, 57',5],['ma52','Carrer Major, 52',5],['ma41','Carrer Major, 41',5]]){const f=town.fc.find(f=>f[0]=='c_'+k);if(!f)continue;const L=Math.hypot(f[4]-f[2],f[5]-f[3]),nx=(f[5]-f[3])/L,nn=-(f[4]-f[2])/L,q=k=='mer4'?.36:.5,x=f[2]+(f[4]-f[2])*q,n=f[3]+(f[5]-f[3])*q;VW[t]={x:x+nx*d,z:-(n+nn*d),a:Math.atan2(nx,-nn),p:d>9?.14:.3};town.lab.push([t,x+nx*.6,n+nn*.6,f[7]+.5,1,260])}
const stand=v=>{setWalk(true,[v.x,v.z]);pos.set(v.x,ground(v.x,v.z)+1.65,v.z);yaw=v.a;pitch=v.p;shadowDirty=dirty=true};
const lab=town.lab.map(l=>{const s=document.createElement('span');s.textContent=l[0];if(l[4])s.className='p';$('lab').append(s);return{s,v:new THREE.Vector3(l[1],l[3]+(l[4]?6:3),-l[2]),p:l[4],w:0,l:l[5]}});let showL=true;
function labels(){const w=innerWidth,h=innerHeight,put=[],v=new THREE.Vector3(),mx=walking?90:Math.max(80,cam.position.distanceTo(ctl.target)*2);
  const see=l=>{const dx=l.v.x-pos.x,dz=l.v.z-pos.z,n=Math.hypot(dx,dz);for(let i=1;i<n-(l.p?16:2);i+=1.5)if(solid(pos.x+dx*i/n,pos.z+dz*i/n))return false;return true};
  const o=lab.map(l=>[l,l.v.distanceTo(cam.position)]).sort((a,b)=>(b[0].p-a[0].p)||(a[1]-b[1]));
  for(const[l,d]of o){let ok=showL&&d<(l.p?mx*1.8:mx);if(ok){v.copy(l.v).project(cam);ok=v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1&&(!walking||see(l))}
    if(ok){l.w||=l.s.offsetWidth;const x=(v.x+1)/2*w-l.w/2,y=(1-v.y)/2*h-9;ok=!put.some(q=>x<q[0]+q[2]+8&&x+l.w+8>q[0]&&Math.abs(y-q[1])<20);if(ok){put.push([x,y,l.w]);l.s.style.transform=`translate(${x|0}px,${y|0}px)`}}
    l.s.style.visibility=ok?'':'hidden'}}

// ---------- Interfaz
const passeja=()=>{GA=game();if(GA.on)GA.stop();GA.start(true)};$('fly').onclick=()=>{if(GA.on)GA.stop();setWalk(false)};$('walk').onclick=()=>{if(GA.on)return;setWalk(true);passeja()};$('hr').oninput=light;
$('cal').onclick=()=>{showL=!showL;$('cal').ariaPressed=showL;dirty=true};
$('col').onchange=()=>{const m=+$('col').value;U.mode.value=m;const g=$('leg');g.hidden=!m;g.innerHTML=(m==1?yr.map(r=>[r[2],r[3]]):fl.map(r=>[r[1],r[2]])).map(r=>`<span><i style="background:${r[0]}"></i>${r[1]}</span>`).join('');dirty=true};
const GO=[['Tot el poble',-30,-20,1150,.5,.62],...town.lab.filter(l=>l[4]&&!/Repsol|Perruq|Bassa/.test(l[0])).sort((a,b)=>a[0].localeCompare(b[0])).map(l=>[l[0],l[1],-l[2],/Església/.test(l[0])?95:130,-.6,.5])];
GO.forEach((g,i)=>$('go').add(new Option(g[0],i)));
$('go').add(new Option('El 206 del gual (prova)','p'),1);$('go').add(new Option('Armeria del Pla','a'),1);$('go').onchange=()=>{const pv=$('go').value=='p',g=GO[$('go').value];const ar=$('go').value=='a';$('go').value='';if(ar){GA=game();if(GA.on)GA.stop();const q=GA.AR;stand({x:q.fora.x,z:q.fora.z,a:q.ang,p:.02});passeja();C.focus();return}if(pv){if(GA.on)GA.stop();stand({x:100.6,z:362.3,a:.3,p:-.12});passeja();GA.prova();C.focus();return}if(!g)return;if(GA.on)GA.stop();if(VW[g[0]]){stand(VW[g[0]]);passeja();return}if(walking&&g[3]<1000){setWalk(true,[g[1],g[2]]);yaw=Math.atan2(pos.x-g[1],pos.z-g[2]);pitch=.35;passeja()}else{setWalk(false);fly(...g.slice(1))}};
function size(){R.setSize(innerWidth,innerHeight,false);sized?.();cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();dirty=true}addEventListener('resize',size);

// ---------- Bucle: solo dibuja cuando algo cambia
let comp=null,ao=null,blm=null;const post=()=>{if(!comp){comp=new EffectComposer(R,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType}));comp.setPixelRatio(R.getPixelRatio());
  ao=new N8AOPass(scene,cam,innerWidth,innerHeight);Object.assign(ao.configuration,{distanceFalloff:1,intensity:2.1,gammaCorrection:false,aoSamples:ult?40:24,denoiseSamples:ult?16:8,denoiseRadius:8});ao.configuration.color=new THREE.Color(.03,.022,.015);ao.beautyRenderTarget.samples=4;
  if(ql>0){ao.configuration.halfRes=true;ao.configuration.aoSamples=14}blm=new UnrealBloomPass(new THREE.Vector2(256,256),.38,.5,.9);comp.addPass(ao);comp.addPass(blm);comp.addPass(new OutputPass());{const g=new ShaderPass({uniforms:{tDiffuse:{value:null},tm:{value:0},px:{value:new THREE.Vector2(1/innerWidth,1/innerHeight)}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 px;uniform float tm;varying vec2 v;void main(){vec3 c=texture2D(tDiffuse,v).rgb,b=(texture2D(tDiffuse,v+vec2(px.x,0.)).rgb+texture2D(tDiffuse,v-vec2(px.x,0.)).rgb+texture2D(tDiffuse,v+vec2(0.,px.y)).rgb+texture2D(tDiffuse,v-vec2(0.,px.y)).rgb)*.25;c+=(c-b)*.35;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.16);c=mix(c,c*c*(3.-2.*c),.42);c*=mix(vec3(.965,.99,1.045),vec3(1.025,1.005,.965),smoothstep(.15,.7,l));float d=length((v-.5)*vec2(1.,.8));c*=1.-.32*smoothstep(.38,.82,d);c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)*.014;gl_FragColor=vec4(c,1.);}`});g.onSize=()=>g.uniforms.px.value.set(1/innerWidth,1/innerHeight);comp.addPass(g)}comp.setSize(innerWidth,innerHeight)}
 ao.configuration.aoRadius=walking?1.6:Math.min(9,Math.max(2,cam.position.distanceTo(ctl.target)*.03));blm.enabled=U.night.value>.4;comp.render()};
const sc=new THREE.Vector3(1e9,0,0);let sr=0,last=performance.now(),ql=0,qs=0,qn=0,lr=0;
function shadows(){const f=walking?pos:ctl.target,r=walking?(mob?pot?50:42:75):Math.min(700,Math.max(120,cam.position.distanceTo(f)*.75));
  if(!shadowDirty&&sc.distanceTo(f)<r*.2&&Math.abs(r-sr)<r*.2)return;sc.copy(f);sr=r;shadowDirty=false;const s=sun.shadow.camera;s.left=s.bottom=-r;s.right=s.top=r;s.near=10;s.far=3000;sun.shadow.radius=2990*.022/(2*r);s.updateProjectionMatrix();sun.target.position.copy(f);sun.position.copy(f).addScaledVector(sdir,1500);sun.target.updateMatrixWorld();sun.shadow.normalBias=r/sm*2.2;R.shadowMap.needsUpdate=true}
ctl.addEventListener('change',()=>dirty=true);
let t0=performance.now(),tq=0,nq=0;
// un cop pujades a la targeta gràfica, les imatges pintades ja no cal tenir-les també a la memòria de l'ordinador
if(!mob){const pr=R.properties,neteja=()=>{const C=new Map();scene.traverse(o=>{for(const m of[].concat(o.material||[]))for(const k in m){const t=m[k];if(t?.isTexture&&t.image?.getContext&&t.image.width*t.image.height>6e4)(C.get(t.image)||C.set(t.image,new Set()).get(t.image)).add(t)}});for(const[c,S]of C)if([...S].every(t=>pr.get(t).__webglTexture&&pr.get(t).__version===t.version)){c.width=c.height=1}};for(const t of[4e3,9e3,2e4,45e3,9e4])setTimeout(neteja,t)}
if(FOT)setInterval(()=>FOT(cam.position.x,cam.position.z,cam.position.y-ground(Math.max(-620,Math.min(620,cam.position.x)),Math.max(-620,Math.min(620,cam.position.z)))),350);
const TER=terra({scene,mask:txM.image,cut:cut.image,ground,solid,mob,ult,pools:[...town.pools.map(q=>q[0]??q),...(town.net||[])].filter(Array.isArray)});
if(ult)new THREE.TextureLoader().load('o8.webp',t=>{t.colorSpace=tx0.colorSpace;t.anisotropy=16;t.flipY=tx0.flipY;t.wrapS=tx0.wrapS;core.material.map=t;dirty=true});
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;
  if(GA.on){GA.tick(dt);dirty=true}
  else if(walking){const sp=(keys.run?9:3.6)*dt,f=(keys.f?1:0)-(keys.b?1:0)-joy.y,s=(keys.r?1:0)-(keys.l?1:0)+joy.x;yaw+=((keys.tl?1:0)-(keys.tr?1:0))*1.7*dt;
    if(f||s||keys.tl||keys.tr){const dx=(-Math.sin(yaw)*f+Math.cos(yaw)*s)*sp,dz=(-Math.cos(yaw)*f-Math.sin(yaw)*s)*sp,m=.55;
      if(!solid(pos.x+dx+Math.sign(dx)*m,pos.z)&&Math.abs(pos.x+dx)<620)pos.x+=dx;if(!solid(pos.x,pos.z+dz+Math.sign(dz)*m)&&Math.abs(pos.z+dz)<620)pos.z+=dz;pos.y=ground(pos.x,pos.z)+1.65;dirty=true}
    cam.position.copy(pos);cam.rotation.set(pitch,yaw,0,'YXZ')}
  else{if(anim){const k=Math.min(1,(now-anim.s)/anim.ms),e=k<.5?4*k*k*k:1-(2-2*k)**3/2;cam.position.lerpVectors(anim.p0,anim.p,e);ctl.target.lerpVectors(anim.t0,anim.t,e);if(k==1)anim=null;dirty=true}
    ctl.update();const g=(Math.abs(cam.position.x)<H&&Math.abs(cam.position.z)<H?ground(cam.position.x,cam.position.z):-200)+2;if(cam.position.y<g)cam.position.y=g}
  if(Math.abs(cam.position.x)<625&&Math.abs(cam.position.z)<625&&TER(cam.position.x,cam.position.z,cam.position.y-ground(cam.position.x,cam.position.z)))dirty=true;
  if(WD){if(walking){if(!wk){wk=true;WD.start(pos.x,pos.z);WD.show(true)}if(WD.tick(dt,pos.x,pos.z)&&!mob)shadowDirty=true;if(nearTrees(pos.x,pos.z))shadowDirty=true;dirty=true}else{if(cam.position.y-ground(cam.position.x,cam.position.z)<30&&Math.abs(cam.position.x)<600&&Math.abs(cam.position.z)<600&&nearTrees(cam.position.x,cam.position.z))shadowDirty=dirty=true;if(wk){wk=false;WD.show(false)}if(WD.near(ctl.target.x,ctl.target.z))shadowDirty=dirty=true}}
  if(MO){const w=walking,f=w?pos:ctl.target,d=w?0:cam.position.distanceTo(f);if(MO.tick(f.x,f.z,w?(pot?[210,175,145,115,90]:[150,125,105,85,70])[ql]:d>700?60:Math.min(300,150+d)))shadowDirty=dirty=true}
  if(GI&&GI.tick(dt))dirty=true;
  if(dirty){dirty=false;if(envDirty)envir();if(!mob||now-tM>160){tM=now;if(mob)for(const o of scene.children)if(o.isGroup&&!MO?.fixos.has(o))o.traverse(c=>{c.castShadow=false});shadows()}sky.position.copy(cam.position);if(!mob&&ql<3)post();else R.render(scene,cam);if(!window.fixq){const d=now-lr;lr=now;if(d<700&&document.visibilityState=='visible'&&(mob?now>t0+6000:document.hasFocus())){qs+=Math.min(d,120);if(++qn==40){const f=qs/40;qs=qn=0;const pj=f>(mob?30:19.5)&&ql<4,mi=mob&&f<21&&ql>0&&now-tq>9000&&nq<4;if(pj||mi){if(pj&&mob&&now-tq<14000)nq++;tq=now;ql+=pj?1:-1;const q=(mob?pot?[2.1,1.8,1.55,1.3,1.1]:[1.6,1.4,1.25,1.1,.95]:[0,Math.min(devicePixelRatio,1.25),1,1,.8])[ql];R.setPixelRatio(q);comp?.setPixelRatio(q);if(ao){ao.configuration.halfRes=true;ao.configuration.aoSamples=ql>1?8:14}size()}}}}labels()}
  requestAnimationFrame(frame)}
sized=()=>comp?.setSize(innerWidth,innerHeight);size();light();fly(-165,-8,150,-2.5,.42,0);requestAnimationFrame(frame);
window.PLA={R,scene,gi:()=>GI,go:n=>stand(VW[n]),at:(x,n,a,p=.1)=>stand({x,z:-n,a,p}),fly,setWalk,look:(y,p)=>{yaw=y;pitch=p;dirty=true},hour:h=>{$('hr').value=h;light()}};
// ---------- Juego
const place=n=>{const v=VW[n];if(v)return free(v.x,v.z);const l=town.lab.find(l=>l[0]==n),[x,z]=street(l[1],-l[2]);return /Parc la/.test(n)?free(l[1],-l[2]):free(x,z)};
WD=makeWorld({scene,town,ground,solid,mob,place});WD.ombres=()=>{shadowDirty=dirty=true};WD.onReady=()=>{shadowDirty=dirty=true;WD.near(ctl.target.x,ctl.target.z,true)};
let GM=null,DS=null;const game=()=>GM||=makeGame({canvas:R.domElement,walls,roofs,des:()=>DS||=destrossa({mob,scene,town,ground,walls,roofs,world:WD,skip:PRE}),scene,cam,ground,solid,pos,keys,joy,town,place,mob,world:WD,get yaw(){return yaw},set yaw(v){yaw=v},get pitch(){return pitch},set pitch(v){pitch=v},hour:h=>{$('hr').value=h;light()},lamps:o=>{lampOff=o;light()},focus:()=>C.focus(),unstick:()=>{const[x,z]=street(pos.x,pos.z);[pos.x,pos.z]=free(x,z)},
  enter:(x,z)=>{qs=qn=0;setWalk(true,[x,z]);cam.fov=mob?66:58;cam.updateProjectionMatrix();$('joy').hidden=!mob},leave:()=>{setWalk(true,[pos.x,pos.z])}});
let DM=null;window.PLA.demo=async i=>{GA=game();if(!GA.on||!GA.lliure){if(GA.on)GA.stop();setWalk(true);passeja()}DM||=(await import('./demo.js')).demo(window.PLA.A||GA.A,GA);(await DM).entra(i);return DM};$('demo').onclick=()=>{$('demo').blur();window.PLA.demo().catch(e=>console.warn('demo',e))};$('rei').onclick=()=>{GA=game();if(!GA.on){GA.reinicia();GA.stop()}};$('play').onclick=()=>{GA=game();if(GA.on)GA.stop();GA.start()};window.PLA.q=()=>ql;window.PLA.world=WD;window.PLA.game=()=>{GA=game();return GA};window.PLA.passeja=passeja;window.PLA.des=()=>DS;
if(mob){MO=mobil({scene,town});dirty=shadowDirty=true;$('fon').hidden=false;$('fon').onclick=()=>document.body.classList.toggle('fonts');{const d=document.createElement('div');d.style.cssText='margin-top:6px;opacity:.85';$('src').append(d);const g=R.getContext(),x=g.getExtension('WEBGL_debug_renderer_info'),n=x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):'';let k=0,t=performance.now();const c=()=>{k++;requestAnimationFrame(c)};c();setInterval(()=>{const a=performance.now(),f=k*1000/(a-t);k=0;t=a;if(document.body.classList.contains('fonts'))d.textContent=`Rendiment: ${f.toFixed(0)} fps · nivell ${ql} · resolució ×${R.getPixelRatio()} · ${R.info.render.calls} objectes · ${(R.info.render.triangles/1e6).toFixed(2)} M triangles · ${navigator.deviceMemory||'?'} GB · ${n}`},1000)}const ple=()=>{try{document.documentElement.requestFullscreen?.({navigationUI:'hide'})?.catch?.(()=>{})}catch{}};$('play').addEventListener('click',ple);$('walk').addEventListener('click',ple);R.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();$('ld').hidden=false;$('lt').textContent='El mòbil s’ha quedat sense memòria gràfica. Tanca altres aplicacions i torna a carregar.'})}t0=performance.now();
$('ld').hidden=true;
}
load().then(start).catch(e=>{console.error(e);$('lt').textContent='No s’ha pogut obrir la vista 3D en aquest navegador. Prova de tornar a carregar la pàgina.'});

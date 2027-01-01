// Il·luminació global calculada a la gràfica: per a una graella 3D de punts del poble es llancen raigs contra el model d'alçades
// i es desa quant de cel es veu (amb direcció) i quina llum de color reboten façanes i terra. Tots els materials la llegeixen.
import * as THREE from 'three';
const U={giA:{value:null},giB:{value:null},giG:{value:null},giO:{value:0},giH:{value:null}},Z=[.5,1.9,3.5,5.5,8,11,15,21];
let actiu=false;
// s'ha de cridar abans de crear cap material
export function prepara(){const C=THREE.ShaderChunk,a=C.lights_pars_begin,e=C.lights_fragment_end;if(!e.includes('RE_IndirectDiffuse'))return;actiu=true;
 C.lights_pars_begin=`#ifdef STANDARD
uniform mediump sampler2DArray giA,giB;uniform sampler2D giG;uniform float giO;
float giS=1.;
void giL(vec3 p,vec3 n,out vec4 A,out vec3 B){vec2 u=vec2(p.x+n.x*1.15+625.,625.-(p.z+n.z*1.15))/1250.;float h=max(0.,p.y+n.y*.4-texture2D(giG,u).r),k=h<.5?0.:h<1.9?(h-.5)/1.4:h<3.5?1.+(h-1.9)/1.6:h<5.5?2.+(h-3.5)/2.:h<8.?3.+(h-5.5)/2.5:h<11.?4.+(h-8.)/3.:h<15.?5.+(h-11.)/4.:min(7.,6.+(h-15.)/6.),f=floor(k);k-=f;
 vec3 a=vec3(u,f),b=vec3(u,min(7.,f+1.));A=mix(texture(giA,a),texture(giA,b),k);B=mix(texture(giB,a),texture(giB,b),k).rgb;vec2 q=abs(u-.5);float o=smoothstep(.46,.5,max(q.x,q.y));A=mix(A,vec4(0.,.25,0.,.5),o);B*=1.-o;}
#endif
`+a;
 C.lights_fragment_end=`#if defined( STANDARD ) && defined( RE_IndirectDiffuse )
if(giO>0.){vec3 gP=cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz,gW=inverseTransformDirection(normal,viewMatrix);vec4 gA4;vec3 gB3;giL(gP,gW,gA4,gB3);
 float gV=clamp((gA4.w+2.*dot(gA4.xyz,gW))/max(.5+.5*gW.y,.16),.05,1.08);gV=mix(1.,gV,giO);irradiance*=gV;iblIrradiance*=gV;irradiance+=gB3*3.14159*giO;
 #ifdef RE_IndirectSpecular
 vec3 gR3=reflect(-inverseTransformDirection(geometryViewDir,viewMatrix),gW);float gK=clamp((gA4.w+2.*dot(gA4.xyz,gR3))/max(.5+.5*gR3.y,.25),0.,1.);radiance*=mix(1.,.12+.88*gK*gK,giO);
 #endif
}
#endif
`+e;
 const base=function(s){Object.assign(s.uniforms,U)};base.toString=()=>'gi0';
 const P=THREE.MeshStandardMaterial.prototype;Object.defineProperty(P,'onBeforeCompile',{configurable:true,get(){return this._obc||base},set(f){const w=function(s,r){Object.assign(s.uniforms,U);f.call(this,s,r)};w.toString=()=>String(f);this._obc=w}})}
export function gi({ult,R,scene,town,mob,core,roofs,sky,orto}){if(!actiu)return null;
 const g=new URLSearchParams(location.search).get('gi'),N=g?+g:mob?384:ult?1024:640,RA=g?24:mob?32:ult?96:56,PA=g?12:mob?16:ult?26:22,TI=g?4:ult?16:8;
 const ft=THREE.HalfFloatType,rt=(n)=>new THREE.WebGLRenderTarget(n,n,{type:ft,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true});
 const cam=new THREE.OrthographicCamera(-625,625,625,-625,1,900);cam.position.set(0,600,0);cam.up.set(0,0,-1);cam.lookAt(0,0,0);cam.updateMatrixWorld();
 const hm=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'varying float y;void main(){y=(modelMatrix*vec4(position,1.)).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float y;void main(){gl_FragColor=vec4(y,0.,0.,1.);}'});
 const pren=(L,n)=>{const s=new THREE.Scene(),t=rt(n);for(const q of L){const m=new THREE.Mesh(q,hm);m.frustumCulled=false;s.add(m)}const o=R.getRenderTarget(),c=R.getClearColor(new THREE.Color()),a=R.getClearAlpha();R.setRenderTarget(t);R.setClearColor(0,1);R.clear();R.render(s,cam);R.setRenderTarget(o);R.setClearColor(c,a);return t};
 // edificis modelats a mà que no són a la malla general
 const ex=[];{const P=[];town.b.forEach(b=>{if(!b.x)return;for(const[,,rs,pl]of b.p){const V=rs.map(r=>{const o=[];for(let i=0;i<r.length;i+=2)o.push(new THREE.Vector2(r[i]/100,r[i+1]/100));return o}),al=V.flat();for(const t of THREE.ShapeUtils.triangulateShape(V[0],V.slice(1)))for(const i of t)P.push(al[i].x,pl[0]*al[i].x+pl[1]*al[i].y+pl[2],-al[i].y)}});if(P.length){const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));ex.push(q)}}
 const tg=core.geometry.clone();tg.setDrawRange(0,Infinity);const rf=roofs.geometry.clone();rf.setDrawRange(0,Infinity);
 const G=pren([tg],1024),Hh=pren([tg,rf,...ex],mob?1024:2048);tg.dispose();rf.dispose();U.giG.value=G.texture;U.giH.value=Hh.texture;
 // colors: parets per edifici sobre l'ortofoto
 const cs=mob?512:1024,cv=document.createElement('canvas');cv.width=cv.height=cs;const x=cv.getContext('2d');x.filter='blur(1.5px)';x.drawImage(orto,0,0,cs,cs);x.filter='none';x.fillStyle='rgba(120,108,92,.25)';x.fillRect(0,0,cs,cs);const k=cs/1250;
 for(const b of town.b){x.fillStyle=x.strokeStyle=b.w||'#d6c3a2';x.lineWidth=2;for(const p of b.p){x.beginPath();for(const r of p[2]){for(let i=0;i<r.length;i+=2)x[i?'lineTo':'moveTo']((r[i]/100+625)*k,(625-r[i+1]/100)*k);x.closePath()}x.fill('evenodd');x.stroke()}}
 const ct=new THREE.CanvasTexture(cv);ct.colorSpace=THREE.NoColorSpace;
 const ar=()=>{const t=new THREE.WebGLArrayRenderTarget(N,N,8,{depthBuffer:false});t.texture.type=ft;t.texture.format=THREE.RGBAFormat;t.texture.minFilter=t.texture.magFilter=THREE.LinearFilter;t.scissorTest=true;return t},A=ar(),B=ar();U.giA.value=A.texture;U.giB.value=B.texture;
 const u={H:{value:Hh.texture},G:{value:G.texture},C:{value:ct},z:{value:0},sd:{value:new THREE.Vector3()},sc:{value:new THREE.Color()},hz:{value:new THREE.Color()},tp:{value:new THREE.Color()},am:{value:1}};
 const fs=q=>`precision highp float;varying vec2 v;uniform sampler2D H,G,C;uniform float z,am;uniform vec3 sd,sc,hz,tp;
vec2 uv(vec2 p){return vec2(p.x+625.,625.-p.y)/1250.;}float al(vec2 p){return texture2D(H,uv(p)).r;}
float vis(vec3 o,vec3 d){float t=.7;for(int i=0;i<12;i++){vec3 p=o+d*t;if(al(p.xz)>p.y)return 0.;t*=1.38;}return 1.;}
void main(){vec2 P=vec2(v.x*1250.-625.,625.-v.y*1250.);float g=texture2D(G,v).r,y=g+z;
// punts dins d'un edifici: es prenen del buit més proper, perquè no s'escoli foscor a les façanes
 if(al(P)>y+.05){float bd=9.;vec2 bp=P;for(int i=0;i<24;i++){float a=float(i)*2.39996,r=.6+float(i)*.16;vec2 q=P+vec2(cos(a),sin(a))*r;if(r<bd&&al(q)<=y+.05){bd=r;bp=q;}}P=bp;y=max(y,texture2D(G,uv(P)).r+.25);}
 vec3 o=vec3(P.x,y,P.y);vec4 A=vec4(0.);vec3 B=vec3(0.);float rn=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 for(int i=0;i<${RA};i++){float c=1.-(2.*float(i)+1.)/float(${RA}),s=sqrt(1.-c*c),f=float(i)*2.39996+rn*6.283;vec3 d=vec3(cos(f)*s,c,sin(f)*s);float t=.55,pt=0.;bool h=false;vec3 p=o;
  if(al(P)>y+.05)h=true;else for(int j=0;j<${PA};j++){p=o+d*t;if(abs(p.x)>624.||abs(p.z)>624.||p.y>60.)break;if(al(p.xz)>p.y){h=true;break;}pt=t;t*=${mob||g?'1.42':ult?'1.24':'1.3'};}
  ${q?`if(h){float lo=pt,hi=t;for(int j=0;j<4;j++){float m=.5*(lo+hi);if(al((o+d*m).xz)>(o+d*m).y)hi=m;else lo=m;}p=o+d*lo;vec3 e=o+d*(hi+.35);bool pa=al(e.xz)-p.y>.55;vec3 col=pow(texture2D(C,uv(pa?e.xz:p.xz)).rgb,vec3(2.2)),n=pa?normalize(vec3(-d.x,0.,-d.z)+1e-4):vec3(0.,1.,0.);if(pa)n=abs(n.x)>abs(n.z)?normalize(vec3(n.x,0.,n.z*.5)):normalize(vec3(n.x*.5,0.,n.z));
   float nl=max(dot(n,sd),0.);if(nl>.01)nl*=vis(p+n*.25+vec3(0.,.1,0.),sd);B+=col*min(.318,1.)*(sc*nl+mix(hz,tp,.5)*3.14*am*(pa?.32:.5));}`:`if(!h&&d.y>0.)A+=vec4(d,1.);`}}
 gl_FragColor=${q?`vec4(B/float(${RA}),1.)`:`vec4(A/float(${RA}))`};}`;
 const mk=q=>{const s=new THREE.Scene(),t=new THREE.BufferGeometry();t.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const m=new THREE.Mesh(t,new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:fs(q)}));m.frustumCulled=false;s.add(m);return s},SA=mk(0),SB=mk(1),oc=new THREE.Camera();
 // feina repartida en trossos perquè el joc no s'aturi
 let job=0,pas=0,cua=true,ms=0,pr=1,fet=false,t0=0;const tot=8*TI;
 return{U,estat:()=>({pas,job,tot,fet,N,pr}),marca(s){u.sd.value.copy(s.d);u.sc.value.copy(s.c);u.hz.value.copy(s.h);u.tp.value.copy(s.t);u.am.value=s.a;cua=true},
 tick(dt){if(fet&&U.giO.value<1){U.giO.value=Math.min(1,U.giO.value+dt*1.2);return true}
  if(pas==2){if(!cua)return false;pas=1;job=0;cua=false}if(pas==1&&job==0)cua=false;
  const ra=R.autoClear,o=R.getRenderTarget();R.autoClear=false;if(dt<.022)pr=Math.min(6,pr+.1);else pr=Math.max(1,pr*.8);
  for(let i=0;i<(fet?Math.max(1,pr/2|0):g?64:pr|0)&&job<tot;i++,job++){const l=job>>Math.log2(TI),k=job%TI,T=pas?B:A;u.z.value=Z[l];T.scissor.set(0,k*N/TI,N,N/TI);R.setRenderTarget(T,l);R.render(pas?SB:SA,oc)}
  R.setRenderTarget(o);R.autoClear=ra;if(job>=tot){job=0;pas++;if(pas==2){fet=true;return true}}return false}}}
// ---------- materials d'IA: 6 capes (arrebossat, maçoneria, teula, carreu, escrostonat amb màscara, asfalt)
export function capes({mob,pot,R,fi}){const n=mob&&!pot?512:1024,q=n==512?'5':'',T=()=>{const d=new Uint8Array(4*6).fill(107);const t=new THREE.DataArrayTexture(d,1,1,6);t.needsUpdate=true;return t},c={value:T()},m={value:T()},o={value:0};
 const im=k=>new Promise((r,e)=>{const i=new Image();i.onload=()=>r(i);i.onerror=e;i.src='ia_'+k+q+'.webp'});
 Promise.all([im('c'),im('n'),im('m')]).then(async([a,b,k])=>{const llegeix=(i,w,h)=>{const v=document.createElement('canvas');v.width=w;v.height=h;const x=v.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);return new Uint8Array(x.getImageData(0,0,w,h).data.buffer)};const A=llegeix(a,n,n*6);await 0;const B=llegeix(b,n,n*6),K=llegeix(k,n,n);for(let i=0;i<n*n;i++)A[(4*n*n+i)*4+3]=K[i*4];for(let l of[0,1,2,3,5])for(let i=0;i<n*n;i++)A[(l*n*n+i)*4+3]=0;
  const mk=d=>{const t=new THREE.DataArrayTexture(d,n,n,6);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=mob?6:16;t.needsUpdate=true;return t};c.value=mk(A);m.value=mk(B);o.value=1;fi()}).catch(e=>console.warn('capes',e));return{iC:c,iN:m,iO:o}}

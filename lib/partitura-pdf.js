/* Partitura en PDF -> MIDI, todo en el navegador.
   1) pdf.js dibuja cada página  2) se localizan los pentagramas y los sistemas
   3) un modelo lee cada pentagrama (pesos «homr», CC BY-SA 4.0, github.com/liebharc/homr; aquí comprimidos a 16 bits)
   4) los símbolos se colocan en el tiempo, compás a compás, y se escribe el MIDI.
   Uso: PartituraPDF.leer(bytes,{aviso, cancelado}) -> lectura ;  PartituraPDF.midi(lectura,{bpm, repeticiones}) -> {bytes, ...} */
(function(){
'use strict';
const REDONDA=80640, DIV=480;               // unidades por redonda (divisible por 3, 5, 7…) y pulsos por negra del MIDI
const raiz=new URL('.', document.currentScript.src).href;

// ---------- Vocabulario del modelo ----------
const VOC=(()=>{
  const r=['PAD','BOS','EOS','chord','barline','doublebarline','bolddoublebarline','repeatStart','repeatEnd','repeatEndStart','voltaStart','voltaStop','voltaDiscontinue'];
  for(const c of [3,4,5]) r.push('clef_F'+c); for(let c=1;c<6;c++) r.push('clef_C'+c); r.push('clef_G1','clef_G2','clef_TAB5');
  for(let k=-7;k<8;k++) r.push('keySignature_'+k);
  for(const d of [1,2,3,4,6,8,12,16,32,48]) r.push('timeSignature/'+d);
  for(let c=2;c<11;c++) r.push('rest_'+c+'m');
  const val=[]; for(const d of [0,1,2,3,4,5,6,8,10,12,16,32,64,128]) for(const g of ['','G']) for(const p of ['','.','..']) val.push(d+g+p);
  const irr=[7,11,13,18,20,21,22,24,26,28,30,34,36,40,48,56,96];
  for(const t of ['note_','rest_']){ for(const v of val) r.push(t+v); for(const v of irr) r.push(t+v); }
  for(const d of 'pppp ppp pp p mp mf f ff fff sfz sffz fp sf fz rf rfz sfp empty'.split(' ')) r.push('dynamic_'+d);
  r.push('clef_G2_8vb','clef_G2_8va','clef_F4_8vb','clef_F4_8va','octaveShift_8va','octaveShift_8vb','octaveShiftStop');
  const n=[]; for(let o=9;o>=0;o--) for(const l of 'BAGFEDC') n.push(l+o);
  const s=['','_'], lig=['slurStart_slurStop','slurStart','slurStop']; s.push(...lig); for(const b of ['beamStart','beamContinue','beamStop']){ s.push(b); for(const x of lig) s.push(b+'_'+x); }
  return {r, p:['','_',...n], l:[0,0,1,2,0,-1,-2], pos:['','arriba','arriba2','abajo','abajo2'], s};
})();

// ---------- Trabajadores: cada uno lee un pentagrama ----------
const CODIGO=`
let ojo,lector;
onmessage=async e=>{ const m=e.data;
  try{
    if(m.t==='ini'){ importScripts(m.ort); ort.env.wasm.wasmPaths=m.rutas; ort.env.wasm.numThreads=1; ort.env.wasm.proxy=false; ort.env.logLevel='error';
      ojo=await ort.InferenceSession.create(m.ojo,{executionProviders:['wasm']}); lector=await ort.InferenceSession.create(m.lector,{executionProviders:['wasm']}); postMessage({ok:true}); return; }
    const T=(d,s)=>new ort.Tensor('float32',d,s), I=v=>new ort.Tensor('int64',BigInt64Array.from([BigInt(v)]),[1,1]);
    const ctx=(await ojo.run({input:T(m.x,[1,1,256,1280])})).output, corto=T(ctx.data.slice(0,512),[1,1,512]);
    const cache=[]; for(let i=0;i<32;i++) cache.push(T(new Float32Array(0),[1,8,0,64]));
    const propias=[], todas=['out_rhythms','out_pitchs','out_lifts','out_positions','out_articulations','out_slurs']; for(let i=0;i<32;i++) if(i%4<2) propias.push(i);
    const max=a=>{ let k=0; for(let i=1;i<a.length;i++) if(a[i]>a[k]) k=i; return k; };
    let v=[1,0,0,0,0]; const sale=[];
    for(let paso=0;paso<600;paso++){
      const f={rhythms:I(v[0]),pitchs:I(v[1]),lifts:I(v[2]),articulations:I(v[3]),slurs:I(v[4]),context:paso?corto:ctx,cache_len:new ort.Tensor('int64',BigInt64Array.from([BigInt(paso)]),[1])};
      for(let i=0;i<32;i++) f['cache_in'+i]=cache[i];
      const pide=todas.concat((paso?propias:[...cache.keys()]).map(i=>'cache_out'+i)), r=await lector.run(f,pide);   // lo aprendido de la imagen no cambia: se pide solo la primera vez
      for(const i of paso?propias:cache.keys()) cache[i]=r['cache_out'+i];
      const [a,b,c,p,art,s]=todas.map(n=>max(r[n].data)); if(a===2) break;
      sale.push([a,b,c,p,s]); v=[a,b,c,art,s];
      if(paso%12===0) postMessage({avance:paso});
    }
    postMessage({ok:true, sale});
  }catch(err){ postMessage({ok:false, err:String(err&&err.message||err)}); }
};`;
let equipo=null, MAN=null;
async function bajar(nombre, prog){
  if(!MAN){ const r=await fetch(raiz+'../modelo/partitura.json'); if(!r.ok) throw new Error('no encuentro el lector de partituras junto a la app'); MAN=await r.json(); }
  const info=MAN[nombre], trozos=[]; let cache=null; try{ cache=await caches.open('taller-partitura-v1'); }catch(e){}
  for(let i=0;i<info.parts;i++){
    const url=raiz+'../modelo/'+info.file+'.part'+i+'.txt'; let r=null; try{ r=cache&&await cache.match(url); }catch(e){}
    if(!r){ r=await fetch(url); if(!r.ok) throw new Error('no se ha podido bajar el lector de partituras'); try{ if(cache) await cache.put(url,r.clone()); }catch(e){} }
    const s=atob(await r.text()), b=new Uint8Array(s.length); for(let k=0;k<s.length;k++) b[k]=s.charCodeAt(k); trozos.push(b); prog(b.length);
  }
  return new Uint8Array(await new Response(new Blob(trozos).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
function pedir(w, msg, alAvance){ return new Promise((ok,ko)=>{ w.ko=ko; w.onerror=e=>ko(new Error(e.message||'fallo del lector')); w.onmessage=e=>{ const m=e.data; if('avance' in m){ alAvance&&alAvance(m.avance); return; } m.ok?ok(m):ko(new Error(m.err)); }; w.postMessage(msg); }); }
async function preparar(aviso, cuantos){
  if(equipo&&equipo.length>=cuantos) return equipo;
  if(equipo){ const url=URL.createObjectURL(new Blob([CODIGO],{type:'text/javascript'})), ort=new URL('../ort/',raiz).href, ojo=await bajar('partitura-ojo',()=>{}), lector=await bajar('partitura-lector',()=>{});
    while(equipo.length<cuantos){ const w=new Worker(url); try{ await pedir(w,{t:'ini', ort:ort+'ort.wasm.min.js', rutas:ort, ojo, lector}); equipo.push(w); }catch(e){ w.terminate(); break; } }
    return equipo; }
  const tot=63139487; let van=0; const prog=n=>{ van+=n; aviso('Descargando el lector de partituras (solo la primera vez) · '+Math.min(100,Math.round(van/tot*100))+' %', .15*van/tot); };
  const ojo=await bajar('partitura-ojo',prog), lector=await bajar('partitura-lector',prog);
  aviso('Preparando el lector…', .15);
  const ws=[], url=URL.createObjectURL(new Blob([CODIGO],{type:'text/javascript'})), ort=new URL('../ort/',raiz).href;
  for(let i=0;i<cuantos;i++){ const w=new Worker(url);
    try{ await pedir(w,{t:'ini', ort:ort+'ort.wasm.min.js', rutas:ort, ojo, lector}); ws.push(w); }catch(e){ w.terminate(); if(!ws.length) throw e; break; } }
  return equipo=ws;
}
function soltar(){ if(equipo){ for(const w of equipo){ w.terminate(); w.ko&&w.ko(new Error('cancelado')); } equipo=null; } }

// ---------- PDF -> imagen en grises ----------
let pdfjs=null;
async function abrirPdf(bytes){
  if(!pdfjs){ globalThis.pdfjsWorker=await import(raiz+'pdf.worker.min.mjs'); pdfjs=await import(raiz+'pdf.min.mjs'); }
  return pdfjs.getDocument({data:bytes.slice(), isEvalSupported:false}).promise;
}
async function pintarPagina(pag, ancho){
  const v1=pag.getViewport({scale:1}), vp=pag.getViewport({scale:Math.min(ancho/v1.width, 3400/v1.height)}), c=document.createElement('canvas');
  c.width=Math.round(vp.width); c.height=Math.round(vp.height); const x=c.getContext('2d',{willReadFrequently:true}); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height);
  await pag.render({canvasContext:x, viewport:vp}).promise;
  const d=x.getImageData(0,0,c.width,c.height).data, W=c.width, H=c.height, g=new Uint8ClampedArray(W*H);
  for(let i=0,j=0;i<g.length;i++,j+=4) g[i]=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8;
  c.width=0; const im=limpiarFondo({g,W,H}); im.vp=vp; return im;
}
// papel gris o amarillento de un escaneo -> blanco
function limpiarFondo(im){
  const {g,W,H}=im, B=64, nx=Math.ceil(W/B), ny=Math.ceil(H/B), f=new Float32Array(nx*ny), h=new Uint32Array(256);
  for(let by=0;by<ny;by++) for(let bx=0;bx<nx;bx++){ h.fill(0); let n=0; for(let y=by*B;y<Math.min(H,by*B+B);y+=2) for(let x=bx*B;x<Math.min(W,bx*B+B);x+=2){ h[g[y*W+x]]++; n++; }
    let s=0,k=255; while(k>0 && (s+=h[k])<n*.35) k--; f[by*nx+bx]=Math.max(90,k); }
  if(f.every(v=>v>=250)) return im;
  for(let y=0;y<H;y++){ const fy=Math.max(0,Math.min(ny-1,y/B-.5)), y0=fy|0, y1=Math.min(ny-1,y0+1), ty=fy-y0;
    for(let x=0;x<W;x++){ const fx=Math.max(0,Math.min(nx-1,x/B-.5)), x0=fx|0, x1=Math.min(nx-1,x0+1), tx=fx-x0;
      const p=(f[y0*nx+x0]*(1-tx)+f[y0*nx+x1]*tx)*(1-ty)+(f[y1*nx+x0]*(1-tx)+f[y1*nx+x1]*tx)*ty; g[y*W+x]=Math.min(255,g[y*W+x]*252/p); } }
  return im;
}

// ---------- Pentagramas ----------
// según lo finas o pálidas que sean las líneas conviene un umbral u otro: se queda el que más pentagrama encuentra
function buscarPentagramas(im){
  let mejor=null; const largo=r=>r.pent.reduce((s,p)=>s+(p.b-p.a),0);
  for(const c of [150,185,212]){ const r=buscarCon(im,c); if(!mejor||largo(r)>largo(mejor)*1.03) mejor=r; }
  return mejor;
}
function buscarCon(im, corte){
  const {g,W,H}=im, n=new Uint8Array(W*H); for(let i=0;i<n.length;i++) n[i]=g[i]<corte?1:0;
  // separación entre líneas: la suma (línea + hueco) que más se repite en vertical
  const hist=new Uint32Array(120);
  for(let x=0;x<W;x+=3){ let ini=-1, negro=0; for(let y=1;y<H;y++){ const a=n[y*W+x], b=n[(y-1)*W+x]; if(a&&!b){ if(ini>=0 && y-ini<120 && negro<=(y-ini)*.4) hist[y-ini]++; ini=y; } else if(!a&&b&&ini>=0) negro=y-ini; } }
  let u=0; for(let k=6;k<119;k++){ const s=hist[k-1]+hist[k]+hist[k+1]; if(s>u){ u=s; hist.k=k; } }
  if(!hist.k) return {n,u:0,pent:[]};
  const k=hist.k; u=((k-1)*hist[k-1]+k*hist[k]+(k+1)*hist[k+1])/(hist[k-1]+hist[k]+hist[k+1]);
  // solo lo fino en vertical (líneas), sin cabezas ni plicas
  const fino=new Uint8Array(W*H), tope=Math.max(3,u*.42);
  for(let x=0;x<W;x++) for(let y=0;y<H;){ if(!n[y*W+x]){ y++; continue; } let z=y; while(z<H&&n[z*W+x]) z++; if(z-y<=tope) for(let q=y;q<z;q++) fino[q*W+x]=1; y=z; }
  // en cada franja vertical, dónde encajan cinco líneas a distancia u
  const F=Math.max(24,Math.round(u*4)), nf=Math.floor(W/F), cand=[];
  for(let f=0;f<nf;f++){
    const x0=f*F, p=new Float32Array(H+2); for(let y=0;y<H;y++){ let s=0; for(let x=x0;x<x0+F;x++) s+=fino[y*W+x]; p[y]=s/F; }
    const q=y=>{ const a=Math.round(y); return a<1||a>=H-1?0:Math.max(p[a],Math.min(1,p[a-1]+p[a]),Math.min(1,p[a]+p[a+1])); };
    const pt=new Float32Array(H), uu=new Float32Array(H);
    for(let y=Math.ceil(u*2.2);y<H-u*2.2;y++) for(const e of [.97,1,1.03]){ const w=u*e, v=[-2,-1,0,1,2].map(i=>q(y+i*w)); const mn=Math.min(...v), s=v.reduce((a,b)=>a+b)/5; const t= mn>.25 ? s : s*.6; if(t>pt[y]){ pt[y]=t; uu[y]=w; } }
    const l=[]; for(;;){ let m=0; for(let y=1;y<H;y++) if(pt[y]>pt[m]) m=y; if(pt[m]<.55) break; l.push({f,y:m,u:uu[m],v:pt[m]}); pt.fill(0,Math.max(0,Math.round(m-u*4.2)),Math.round(m+u*4.2)); }
    cand.push(l);
  }
  // se encadenan las franjas vecinas (admite algo de inclinación y curvatura)
  const cad=[];
  for(const l of cand) for(const c of l){ let mejor=null; for(const d of cad){ const z=d[d.length-1], df=c.f-z.f; if(df<1||df>12) continue; const dy=Math.abs(c.y-z.y); if(dy<u*Math.min(.6,.3+.08*df) && (!mejor||dy<mejor.dy)) mejor={d,dy}; } if(mejor) mejor.d.push(c); else cad.push([c]); }
  const pent=[];
  for(const d of cad){ if(d.length<4) continue;
    const pts=d.map(c=>[(c.f+.5)*F,c.y]); for(let i=1;i<pts.length-1;i++){ const m=[pts[i-1][1],pts[i][1],pts[i+1][1]].sort((a,b)=>a-b)[1]; pts[i].m=m; } for(const q of pts) if(q.m!=null) q[1]=q.m;
    const yEn=x=>{ if(pts.length<2) return pts[0][1]; let i=1; while(i<pts.length-1&&pts[i][0]<x) i++; const a=pts[i-1],b=pts[i]; if(x<a[0]||x>b[0]){ const A=x<a[0]?pts[0]:pts[Math.max(0,pts.length-5)], B=x<a[0]?pts[Math.min(4,pts.length-1)]:pts[pts.length-1], O=x<a[0]?A:B; return O[1]+(x-O[0])*(B[1]-A[1])/Math.max(1,B[0]-A[0]); } return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]); };
    const h=Math.max(2,Math.round(u*.2)), hay=x=>{ if(x<0||x>=W) return 0; let s=0; for(let i=-2;i<=2;i++){ const y=Math.round(yEn(x)+i*u); for(let e=-h;e<=h;e++) if(n[(y+e)*W+x]){ s++; break; } } return s>=4; };
    const lim=(x,dir)=>{ let fin=x, falta=0; while(x>=0&&x<W&&falta<u*2.5){ if(hay(x)){ fin=x; falta=0; } else falta++; x+=dir; } return fin; };
    const a=lim(Math.round(pts[0][0]),-1), b=lim(Math.round(pts[pts.length-1][0]),1);
    if(b-a<u*12) continue;
    pent.push({a,b,yEn,v:d.reduce((s,c)=>s+c.v,0),u:d.reduce((s,c)=>s+c.u,0)/d.length, y:yEn((a+b)/2)});
  }
  // si dos se pisan (líneas adicionales de notas agudas que parecen otro pentagrama), queda el mejor
  const bien=[]; for(const p of pent.sort((p,q)=>q.v-p.v)) if(!bien.some(q=>{ const a=Math.max(p.a,q.a), b=Math.min(p.b,q.b); return b>a && Math.abs(p.yEn((a+b)/2)-q.yEn((a+b)/2))<u*4.5; })) bien.push(p);
  bien.sort((p,q)=>p.y-q.y); return {n,u,pent:bien};
}
// ¿hay una línea vertical que una los dos pentagramas a la altura de x? (perpendicular al pentagrama si la hoja está girada)
function unidos(im,n,p,q,xa,xb=xa){
  const {W}=im, m=(p.yEn(p.b)-p.yEn(p.a))/Math.max(1,p.b-p.a);
  for(let c=Math.round(xa);c<=xb;c++){ const y0=Math.round(p.yEn(c)+2*p.u), y1=Math.round(q.yEn(c)-2*q.u); if(y1<=y0) return false;
    let s=0, f=0; for(let y=y0;y<=y1;y++){ const x=Math.round(c-m*(y-y0)); if(x<1||x>=W-1){ f=9e9; break; } if(n[y*W+x]||n[y*W+x-1]||n[y*W+x+1]) s++; else if(++f>(y1-y0)*.05+1) break; }
    if(s>=(y1-y0)*.95) return true; }
  return false;
}
function agrupar(im,n,pent){
  const sis=[]; let act=null;
  pent.forEach((p,i)=>{ const q=pent[i-1]; let junto=false, barras=0;
    if(q && Math.abs(p.a-q.a)<p.u*8 && p.yEn(p.a)-q.yEn(p.a)<p.u*26){ junto=unidos(im,n,q,p,Math.min(p.a,q.a)-p.u*.8,Math.max(p.a,q.a)+p.u*.8);
      // barras de compás que atraviesan el hueco: son las dos manos de un mismo instrumento
      const vistas=[]; for(let x=Math.round(Math.max(p.a,q.a)+p.u*4);x<=Math.min(p.b,q.b)+2;x++) if(unidos(im,n,q,p,x)){ if(!vistas.length||x-vistas[vistas.length-1]>p.u*1.5) vistas.push(x); else vistas[vistas.length-1]=x; }
      barras=vistas.length; if(!junto&&barras>1) junto=true; }
    if(junto){ act.p.push(p); act.j.push(barras>0); } else { act={p:[p],j:[]}; sis.push(act); } });
  for(const s of sis){ s.partes=[]; for(let i=0;i<s.p.length;){ let k=i; while(k<s.j.length&&s.j[k]) k++; const t=k-i+1; if(t===2||t===3){ s.partes.push([s.p[i],s.p[i+1]]); if(t===3) s.partes.push([s.p[k]]); } else for(let z=i;z<=k;z++) s.partes.push([s.p[z]]); i=k+1; } }
  return sis;
}
// recorte enderezado de una parte, al tamaño que espera el modelo
function recorte(im, pent, parte){
  const {g,W,H}=im, p=parte[0], q=parte[parte.length-1], u=(p.u+q.u)/2, x0=Math.min(p.a,q.a)-2*u, x1=Math.max(p.b,q.b)+2*u, xm=(x0+x1)/2;
  const ia=pent.indexOf(p), ib=pent.indexOf(q); let arr=p.y-6*p.u, aba=q.y+6*q.u;
  if(ia>0) arr=Math.max(arr,pent[ia-1].y+2*pent[ia-1].u); if(ib<pent.length-1) aba=Math.min(aba,pent[ib+1].y-2*pent[ib+1].u);
  const w=x1-x0, h=aba-arr, e=Math.min(1280/w,256/h), cw=Math.min(1280,Math.round(w*e)), ch=Math.min(256,Math.round(h*e)), oy=(256-ch)>>1, out=new Float32Array(256*1280).fill((1-.7931)/.1738);
  const sub=Math.max(1,Math.ceil(1/e*1.2));
  for(let X=0;X<cw;X++){ for(let Y=0;Y<ch;Y++){ let s=0;
      for(let a=0;a<sub;a++){ const x=x0+(X+(a+.5)/sub)/e, xi=Math.max(0,Math.min(W-1,Math.round(x-.5))), d1=p.yEn(x)-p.y, d2=q.yEn(x)-q.y;
        for(let b=0;b<sub;b++){ const y=arr+(Y+(b+.5)/sub)/e, t=p===q?0:Math.max(0,Math.min(1,(y-p.y)/(q.y-p.y))), yy=y+d1*(1-t)+d2*t-.5, y0=Math.floor(yy), fy=yy-y0;
          s+= x<0||x>=W||y0<0||y0>=H-1 ? 255 : g[y0*W+xi]*(1-fy)+g[(y0+1)*W+xi]*fy; } }
      out[(Y+oy)*1280+X]=(s/(sub*sub)/255-.7931)/.1738; } }
  return out;
}

// texto (nombre del instrumento) a la izquierda de una parte
function etiqueta(textos, pt){
  const p=pt[0], q=pt[pt.length-1], u=p.u, a=Math.min(p.a,q.a), y0=p.yEn(a)-2.5*u, y1=q.yEn(a)+2.5*u, ym=(p.yEn(a)+q.yEn(a))/2;
  let mejor=null;
  for(const t of textos){ if(t.x+t.w>a+u*.5||t.y<y0||t.y>y1+u) continue; const s=t.s.replace(/\s+/g,' ');
    if(s.length<2||s.length>34||/^[\d\s.,:=()♩♪-]+$/.test(s)||/^(p{1,4}|m[pf]|f{1,4}|sfz?|fz|rit|rall|a tempo|dolce|cresc)\.?$/i.test(s)) continue;
    const d=Math.abs(t.y-u*.4-ym); if(!mejor||d<mejor.d) mejor={s,d}; }
  return mejor?mejor.s:'';
}
// instrumento General MIDI (0-127) por el nombre escrito o el del archivo
const INSTR=[[/bater|drum|perc|caja|bombo|platos/i,'bat'],[/viola\b|vla\b|vla\./i,41],[/viol[ií]n|vln|vl\.|violí|geige/i,40],[/chelo|cello|vc\.|vlc|violoncel/i,42],[/contrab|double ?bass|kontrab|cb\./i,43],
  [/flaut[ií]n|picc/i,72],[/flaut|fl\.|flute|flûte|flauta/i,73],[/oboe|ob\./i,68],[/corno ingl|english horn|c\. ?ingl/i,69],[/clarin|cl\.|clar/i,71],[/fag|bassoon|fg\./i,70],
  [/sax.*(sop)|sop.*sax/i,64],[/sax.*ten|ten.*sax/i,66],[/sax.*bar|bar.*sax/i,67],[/sax/i,65],[/trompet|trp|tpt|trumpet|tromba\b/i,56],[/tromb|trb|tbn/i,57],[/tuba|bombard/i,58],[/trompa|horn|corno|cor\b|hn\./i,60],
  [/guit.*(el[eé]c|eléc)|e\.? ?g(ui)?t/i,27],[/bajo el[eé]c|bass guit|e\.? ?bass|baix/i,33],[/guit|gtr|guitarra/i,24],[/arpa|harp/i,46],[/timbal|timp/i,47],[/xil[oó]f|xylo/i,13],[/marimba/i,12],[/vibraf|vibraph/i,11],[/gloc|carill/i,9],
  [/[oó]rgan|orgue|org\./i,19],[/acorde[oó]n|accord/i,21],[/arm[oó]nica|harmonica/i,22],[/clave|cembal|harpsi/i,6],[/pian|pno|klav|teclad/i,0],
  [/sopran|contralt|\balt(o|a)?\b|tenor|bar[ií]ton|\bbaj(o|a)s?\b|\bbass(o)?\b|coro|cor\b|choir|chor|voz|voces|voice|veu|canto|cantant|s\.? ?a\.? ?t\.? ?b/i,52]];
function instrumento(txt){ for(const [re,v] of INSTR) if(re.test(txt||'')) return v==='bat'?{bateria:true,prog:0}:{prog:v}; return null; }
// ---------- Leer todo el PDF ----------
async function leer(bytes, {aviso=()=>{}, cancelado=()=>false}={}){
  const alto=()=>{ if(cancelado()) throw new Error('cancelado'); };
  aviso('Abriendo el PDF…',0);
  let doc; try{ doc=await abrirPdf(bytes); }catch(e){ throw new Error(e&&e.name==='PasswordException'?'este PDF tiene contraseña':'no se puede abrir este PDF'); }
  const trabajos=[], sistemas=[]; let bpm=null;
  for(let i=1;i<=doc.numPages;i++){ alto(); aviso('Buscando pentagramas · página '+i+' de '+doc.numPages,0);
    const pag=await doc.getPage(i);
    if(bpm==null){ try{ const t=(await pag.getTextContent()).items.map(x=>x.str).join(' '), m=t.match(/=\s*(?:c(?:a|irca)?\.?\s*)?(\d{2,3})(?!\d)/); if(m&&+m[1]>=30&&+m[1]<=280) bpm=+m[1]; }catch(e){} }
    const v=pag.getViewport({scale:1}), im=await pintarPagina(pag, v.width>v.height?2600:2000), {n,pent}=buscarPentagramas(im);
    let textos=[]; try{ textos=(await pag.getTextContent()).items.filter(x=>x.str&&x.str.trim()).map(x=>{ const [a,b]=im.vp.convertToViewportPoint(x.transform[4],x.transform[5]); return {s:x.str.trim(), x:a, y:b, w:(x.width||0)*im.vp.scale}; }); }catch(e){}
    for(const s of agrupar(im,n,pent)){ const z={pagina:i, partes:[]}; sistemas.push(z); s.partes.forEach((pt,k)=>{ const t={doble:pt.length===2, x:recorte(im,pent,pt), sim:null, etiqueta:etiqueta(textos,pt)}; z.partes.push(t); trabajos.push(t); }); }
    await new Promise(r=>setTimeout(r));
  }
  try{ doc.destroy(); }catch(e){}
  if(!trabajos.length) throw new Error('no encuentro pentagramas en este PDF. ¿Seguro que es una partitura?');
  const nuc=navigator.hardwareConcurrency||2, mem=navigator.deviceMemory||4, movil=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  const ws=await preparar(aviso, Math.min(trabajos.length, movil?1:Math.max(1,Math.min(4,Math.floor(nuc/2),Math.floor(mem/2))))); alto();
  let sig=0, hechos=0; const t0=performance.now(), prog=ws.map(()=>0);
  const pinta=()=>{ const f=Math.min(.99,(hechos+prog.reduce((a,b)=>a+b,0))/trabajos.length), s=(performance.now()-t0)/1000, q=f>.04?s/f-s:null; aviso('Leyendo la partitura · '+Math.round(f*100)+' %'+(q!=null?' · quedan unos '+(q<60?Math.max(1,Math.round(q))+' s':Math.round(q/60)+' min'):''), .15+.85*f); };
  await Promise.all(ws.map(async(w,k)=>{ while(sig<trabajos.length){ alto(); const t=trabajos[sig++]; const r=await pedir(w,{t:'leer',x:t.x},p=>{ prog[k]=Math.min(.95,p/220); pinta(); }); t.x=null; t.sim=r.sale.map(([a,b,c,p,s])=>({r:VOC.r[a],p:VOC.p[b],l:VOC.l[c],pos:VOC.pos[p],s:VOC.s[s]})); prog[k]=0; hechos++; pinta(); } }));
  return {sistemas, bpm, paginas:doc.numPages};
}

// ---------- Símbolos -> compases ----------
function dur(r){ const m=r.match(/^(?:note|rest)_(\d+)(G?)(\.*)$/); if(!m) return 0; if(m[2]) return 0; const b=+m[1], u=b===0?REDONDA:REDONDA/b; return Math.round(u*(m[3].length===2?1.75:m[3].length===1?1.5:1)); }
const esTiempo=s=>/^(note|rest)_/.test(s.r), esBarra=r=>/barline|repeat/.test(r);
const VEL={pppp:20,ppp:28,pp:40,p:54,mp:68,mf:82,f:98,ff:112,fff:122,fp:60,sf:104,sfz:108,sffz:114,fz:104,rf:100,rfz:102,sfp:58};
// de una parte en un sistema: lista de compases {notas, largo, ...}
function compasesDe(sim, doble, est){
  const gr=[]; let junta=false;
  for(const s of sim){ if(s.r==='chord'){ junta=true; continue; } if(!doble && s.pos.startsWith('abajo')) continue; if(junta&&gr.length) gr[gr.length-1].push(s); else gr.push([s]); junta=false; }
  const comp=[]; let c=null, t=0, suenan=[], libre={}, gracias=[]; est.desp={};
  const nuevo=()=>{ c={notas:[],largo:0,n:0,ini:false,fin:false,doble:false,volta:0,voltaFin:false,tipo:null}; t=0; suenan=[]; libre={}; gracias=[]; }; nuevo();
  const cierra=()=>{ if(c.n){ comp.push(c); nuevo(); return true; } return false; };
  const octava=m=>(est.clave[m]||0)+(est.desp[m]||0);
  for(const g of gr){
    for(const s of g){ const m=s.pos.startsWith('abajo')?1:0;
      if(s.r.startsWith('clef')) est.clave[m]=/_8va$/.test(s.r)?1:/_8vb$/.test(s.r)?-1:0;
      else if(s.r.startsWith('octaveShift')) est.desp[m]= s.r==='octaveShift_8va'?1:s.r==='octaveShift_8vb'?-1:0;
      else if(s.r.startsWith('timeSignature')){ if(c.n) cierra(); c.tipo=+s.r.split('/')[1]; }
      else if(s.r.startsWith('keySignature')) c.tono=+s.r.split('_')[1];
      else if(s.r.startsWith('dynamic_')){ const v=VEL[s.r.slice(8)]; if(v){ est.vel=v; } }
      else if(s.r==='voltaStart'){ if(c.n) cierra(); c.volta=1; }
      else if(s.r==='voltaStop'||s.r==='voltaDiscontinue'){ const z=c.n?c:comp[comp.length-1]; if(z) z.voltaFin=true; }
      else if(/^rest_\d+m$/.test(s.r)){ c.n++; c.multi=true; }
    }
    const tt=g.filter(s=>esTiempo(s)&&!/m$/.test(s.r));
    if(tt.length){
      const con=tt.filter(s=>!/G/.test(s.r)), gra=tt.filter(s=>/G/.test(s.r));
      if(con.length) t=Math.max(t,...con.map(s=>libre[s.pos]||0));
      suenan=suenan.filter(x=>x>t);
      for(const s of gra) if(s.p.length===2) gracias.push(s);
      if(con.length){
        const solo=con.length===con.filter(s=>s.r.startsWith('rest')).length;
        for(const s of con){ const d=dur(s.r), m=s.pos.startsWith('abajo')?1:0; c.n++;
          if(s.r.startsWith('note')&&s.p.length===2){ const alt=midiDe(s,octava(m)); c.notas.push({t,d,n:alt,m,pos:s.pos,vel:est.vel,li:/slurStart/.test(s.s),lf:/slurStop/.test(s.s)}); } }
        if(gracias.length){ const paso=REDONDA/32; gracias.forEach((s,i)=>{ const m=s.pos.startsWith('abajo')?1:0; c.notas.push({t:t-(gracias.length-i)*paso,d:paso,n:midiDe(s,octava(m)),m,pos:'g',vel:est.vel-8,adorno:true}); }); gracias=[]; }
        // un silencio de redonda solo en su mano llena el compás, mida lo que mida
        const cuenta=con.filter(s=>!(s.r==='rest_1'||s.r==='rest_0')||c.notas.length&&false);
        for(const s of [...con].sort((a,b)=>dur(b.r)-dur(a.r))) libre[s.pos]=t+dur(s.r);
        for(const s of cuenta) c.largo=Math.max(c.largo,t+dur(s.r));
        if(!cuenta.length) c.silencio=true;
        for(const s of con) if(cuenta.includes(s)||!con.some(x=>cuenta.includes(x))) suenan.push(t+dur(s.r));
        t=Math.min(...suenan); suenan=suenan.filter(x=>x>t);
      }
    }
    const b=g.find(s=>esBarra(s.r));
    if(b){ if(b.r==='repeatStart'){ cierra(); c.ini=true; } else { const z=cierra()?comp[comp.length-1]:comp[comp.length-1]; if(z){ if(b.r.startsWith('repeatEnd')) z.fin=true; if(/double/.test(b.r)) z.doble=true; } if(b.r==='repeatEndStart') c.ini=true; } }
  }
  cierra(); return comp;
}
const SEMI={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const midiDe=(s,oct)=>Math.max(0,Math.min(127,12*(+s.p[1]+1+oct)+SEMI[s.p[0]]+s.l));
const moda=a=>{ const m=new Map(); let k=null; for(const x of a){ m.set(x,(m.get(x)||0)+1); if(k==null||m.get(x)>m.get(k)) k=x; } return k; };

function montar(lec){
  // a qué instrumento pertenece cada pentagrama: manda el sistema más completo
  const may=lec.sistemas.reduce((a,s)=>s.partes.length>a.partes.length?s:a), pl=may.partes.map(p=>p.doble), partes=pl.map(d=>({doble:d}));
  const est=pl.map(()=>({clave:{},desp:{},vel:82})), filas=[]; let dudosos=0, multi=false;
  for(const s of lec.sistemas){
    const sitio=[]; let k=0; const sobra=pl.length-s.partes.length;
    s.partes.forEach((p,i)=>{ let j=k; while(j<pl.length-(s.partes.length-i-1)&&pl[j]!==p.doble) j++; if(j>=pl.length-(s.partes.length-i-1)) j=k; sitio.push(j); k=j+1; });
    s.partes.forEach((p,i)=>{ if(p.etiqueta&&!partes[sitio[i]].etiqueta) partes[sitio[i]].etiqueta=p.etiqueta; });
    const cs=s.partes.map((p,i)=>compasesDe(p.sim, p.doble, est[sitio[i]])), n=moda(cs.map(c=>c.length).filter(x=>x))||0;
    for(let i=0;i<n;i++){ const f={partes:pl.map(()=>null), pagina:s.pagina, ini:false, fin:false, doble:false, volta:0, voltaFin:false, tipo:null, tono:null, largos:[]};
      cs.forEach((c,q)=>{ const z=c[i]; if(c.length!==n) f.duda=true; if(!z) return; f.partes[sitio[q]]=z; for(const a of ['ini','fin','doble','volta','voltaFin']) f[a]=f[a]||z[a]; f.tipo=f.tipo||z.tipo; if(z.tono!=null&&f.tono==null) f.tono=z.tono; if(z.largo) f.largos.push(z.largo); if(z.multi) multi=true; });
      filas.push(f); }
  }
  // compás de cada tramo: la medida que más se repite desde cada cambio de compás
  let a=0; for(let i=1;i<=filas.length;i++) if(i===filas.length||filas[i].tipo){ const tr=filas.slice(a,i), m=moda(tr.flatMap(f=>f.largos))||REDONDA; let tipo=tr[0].tipo||4; while(tipo<64&&(m*tipo/REDONDA)%1) tipo*=2; for(const f of tr){ f.nominal=m; f.den=tipo; } a=i; }
  filas.forEach((f,i)=>{ const mx=Math.max(0,...f.largos), cortes=i===0||i===filas.length-1||f.fin||f.ini||f.doble||filas[i-1].fin||filas[i-1].doble||(filas[i+1]&&filas[i+1].ini);
    const coinc=f.largos.length&&f.largos.every(x=>x===mx), vec=[filas[i-1],filas[i+1]].some(z=>z&&z.largos.length&&moda(z.largos)===mx);
    if(!mx||mx===f.nominal) f.largo=f.nominal;
    else if(mx<f.nominal) f.largo=cortes&&coinc?mx:f.nominal;
    else f.largo=coinc&&(vec||f.largos.length>1)?mx:f.nominal;
    if(f.largos.some(x=>x!==f.largo)||f.duda){ f.duda=true; dudosos++; } });
  return {partes, filas, dudosos, multi};
}
function ordenar(filas, repetir){
  const n=filas.length, ord=[]; if(!repetir) return filas.map((_,i)=>i);
  // casillas: número de casilla de cada compás (1.ª, 2.ª…)
  const cas=new Array(n).fill(0); let num=0, dentro=false;
  for(let i=0;i<n;i++){ const f=filas[i]; if(f.volta){ num= i&&cas[i-1] ? num+1 : 1; dentro=true; } if(dentro) cas[i]=num; if(dentro&&(f.voltaFin||f.fin)) dentro=false; else if(dentro&&num>1&&!filas.slice(i+1,i+9).some(z=>z.voltaFin)) dentro=false; }
  let ini=0, i=0, vuelta=1;
  while(i<n && ord.length<n*6){ const f=filas[i]; if(f.ini&&i!==ini){ ini=i; vuelta=1; }
    if(cas[i]&&cas[i]!==vuelta){ let j=i; while(j<n&&cas[j]&&cas[j]!==vuelta) j++; if(j<n&&cas[j]===vuelta){ i=j; continue; } }
    ord.push(i);
    if(f.fin){ const otra=cas[i]? cas.slice(i+1,i+2)[0]>vuelta : vuelta<2; if(otra){ vuelta++; i=ini; continue; } ini=i+1; vuelta=1; }
    else if(cas[i]&&vuelta>1&&!cas[i+1]){ ini=i+1; vuelta=1; }
    i++; }
  return ord;
}

// ---------- MIDI ----------
const ata=(an,x,t,mias)=>{ if(an.li&&x.lf) return true; const b=mias.filter(o=>o.t===x.t&&o.pos===x.pos); return b.length>1&&an.ac.length===b.length&&an.ac.every(o=>b.some(z=>z.n===o.n))&&an.ac.some(o=>o.li&&b.some(z=>z.n===o.n&&z.lf)); };
// notas de cada pista de un PDF (tiempo en unidades de redonda, desde 0)
function pistasDe(lec, {repeticiones=true}={}){
  const M=lec.montada||(lec.montada=montar(lec)), ord=ordenar(M.filas, repeticiones), meta=[];
  const defs=[]; M.partes.forEach((p,i)=>{ const b=p.etiqueta||(M.partes.length>1?(p.doble?'Piano':'Voz '+(i+1)):(p.doble?'Piano':'')); if(p.doble) defs.push([i,0,b+' · mano derecha'],[i,1,b+' · mano izquierda']); else defs.push([i,0,b]); });
  const sue=defs.map(()=>[]), abiertas=defs.map(()=>new Map()); let T=0, ult='', tono=null;
  for(const i of ord){ const f=M.filas[i], k=f.nominal+'/'+f.den;
    if(k!==ult){ const num=Math.max(1,Math.round(f.nominal*f.den/REDONDA)); if(num<256) meta.push([T,[0xFF,0x58,4,num,Math.round(Math.log2(f.den)),24,8]]); ult=k; }
    if(f.tono!=null&&f.tono!==tono){ tono=f.tono; meta.push([T,[0xFF,0x59,2,tono&255,0]]); }
    defs.forEach(([p,m],q)=>{ const c=f.partes[p]; if(!c) return; const ab=abiertas[q], mias=c.notas.filter(x=>x.m===m).sort((a,b)=>a.t-b.t);
      for(const x of mias){ const t=T+Math.max(x.adorno?-T:0,x.t); if(!x.adorno&&x.t>=f.largo) continue; const d=x.adorno?x.d:Math.min(x.d,f.largo-x.t), an=ab.get(x.n);
        // ligadura de unión: misma nota, justo a continuación (si se repite el acorde entero, basta con que la lleve una de sus notas)
        if(an&&ata(an,x,t,mias)&&!x.adorno&&Math.abs(an.t+an.d-t)<REDONDA/64){ an.d+=d; an.li=x.li; an.ac=mias.filter(o=>o.t===x.t&&o.pos===x.pos); continue; }
        const z={t,d,n:x.n,v:x.vel,li:x.li,ac:mias.filter(o=>o.t===x.t&&o.pos===x.pos)}; sue[q].push(z); if(!x.adorno) ab.set(x.n,z); } });
    T+=f.largo; }
  return {pistas:defs.map(([p,m,nombre],q)=>({nombre, etiqueta:M.partes[p].etiqueta||'', doble:M.partes[p].doble, mano:m, notas:sue[q].map(z=>({t:z.t,d:z.d,n:z.n,v:z.v}))})),
    meta, largo:T, compases:M.filas.length, dudosos:M.filas.map((f,i)=>f.duda?i+1:0).filter(Boolean), multi:M.multi, repite:M.filas.some(f=>f.fin)};
}
// une trozos (cada PDF, con su inicio) en un solo MIDI; pistas con mismo nombre y canal se juntan
function combinar(trozos, {bpm=100, nombre='Partitura'}={}){
  const tk=x=>Math.round(x*DIV*4/REDONDA), grupos=new Map(), meta=[], pistas=[];
  for(const tr of trozos){ for(const [t,b] of tr.meta||[]) meta.push([t+tr.inicio,b]);
    for(const p of tr.pistas){ const k=p.ch+'|'+p.nombre; let g=grupos.get(k); if(!g){ g={nombre:p.nombre,ch:p.ch,prog:p.prog,notas:[]}; grupos.set(k,g); }
      for(const z of p.notas) g.notas.push({t:z.t+tr.inicio,d:z.d,n:z.n,v:z.v}); } }
  const vlq=n=>{ const b=[n&127]; while(n>>=7) b.unshift((n&127)|128); return b; }, lat=s=>[...s].map(c=>c.charCodeAt(0)&255);
  const pista=ev=>{ ev.sort((a,b)=>a[0]-b[0]||(a[2]||0)-(b[2]||0)); const o=[]; let u=0; for(const e of ev){ o.push(...vlq(e[0]-u),...e[1]); u=e[0]; } o.push(0,0xFF,0x2F,0); return [0x4D,0x54,0x72,0x6B,(o.length>>>24)&255,(o.length>>16)&255,(o.length>>8)&255,o.length&255].concat(o); };
  const us=Math.round(60e6/bpm), tit=lat(nombre).slice(0,120), vistos=new Set();
  pistas.push(pista([[0,[0xFF,3,tit.length,...tit]],[0,[0xFF,0x51,3,us>>16&255,us>>8&255,us&255]],...meta.filter(([t,b])=>{ const k=tk(t)+'|'+b.join(','); if(vistos.has(k)) return false; vistos.add(k); return true; }).map(([t,b])=>[tk(t),b])]));
  let total=0; const nombres=[];
  for(const g of grupos.values()){ if(!g.notas.length) continue; const ch=g.ch&15, nm=lat(g.nombre||'Pista').slice(0,120), ev=[[0,[0xFF,3,nm.length,...nm],-3]]; if(ch!==9) ev.push([0,[0xC0|ch,(g.prog|0)&127],-2]); nombres.push(g.nombre);
    // la misma tecla no puede sonar dos veces a la vez
    const por=new Map(); for(const z of g.notas.sort((a,b)=>a.t-b.t||b.d-a.d)){ const p=por.get(z.n); if(p){ if(p.t===z.t) continue; if(p.t+p.d>z.t) p.d=z.t-p.t; } por.set(z.n,z); z.ok=true; }
    for(const z of g.notas){ if(!z.ok||z.d<=0) continue; const a=tk(z.t), b=Math.max(a+1,tk(z.t+z.d)-(z.d>REDONDA/32?2:0)); ev.push([a,[0x90|ch,z.n,Math.max(1,z.v)],1],[b,[0x80|ch,z.n,64],0]); total++; }
    pistas.push(pista(ev)); }
  if(!total) throw new Error('no hay ninguna nota en las pistas elegidas');
  return {bytes:new Uint8Array([0x4D,0x54,0x68,0x64,0,0,0,6,0,1,pistas.length>>8,pistas.length&255,DIV>>8,DIV&255].concat(...pistas)), notas:total, nombres};
}
// un solo PDF tal cual (cada pista en su canal)
function midi(lec, o={}){
  const r=pistasDe(lec,o); let ch=0; const ps=r.pistas.map(p=>{ if(ch===9) ch++; return {...p, nombre:p.nombre||o.nombre||'Melodía', ch:ch++%16, prog:0}; });
  return {...combinar([{inicio:0, meta:r.meta, pistas:ps}], o), compases:r.compases, dudosos:r.dudosos, multi:r.multi, repite:r.repite};
}
window.PartituraPDF={leer, midi, pistasDe, combinar, instrumento, soltar, VOC, _:{buscarPentagramas,agrupar,recorte,pintarPagina,abrirPdf,montar}};
})();

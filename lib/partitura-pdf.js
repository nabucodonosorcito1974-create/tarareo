/* Partitura en PDF -> MIDI, todo en el navegador.
   1) pdf.js dibuja cada página  2) se localizan los pentagramas y los sistemas
   3) un modelo lee cada pentagrama (pesos «homr», CC BY-SA 4.0, github.com/liebharc/homr; aquí comprimidos a 16 bits)
   4) los símbolos se colocan en el tiempo, compás a compás, y se escribe el MIDI.
   Uso: PartituraPDF.leer(bytes,{aviso, cancelado}) -> lectura ;  PartituraPDF.midi(lectura,{bpm, repeticiones}) -> {bytes, ...} */
(function(){
'use strict';
const REDONDA=80640, DIV=480;               // unidades por redonda (divisible por 3, 5, 7…) y pulsos por negra del MIDI
const raiz=new URL('.', document.currentScript.src.split('?')[0]).href;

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
    for(let paso=0;paso<(m.pasos||600);paso++){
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
// ---------- Tarjeta gráfica (WebGPU): cada pentagrama se sigue leyendo solo, de izquierda a derecha;
// la tarjeta lee varios a la vez, pero cada uno con su propia memoria (no se mezclan entre ellos) ----------
const CODIGO_GPU=`
let ojo,lector;
onmessage=async e=>{ const m=e.data;
  try{
    if(m.t==='ini'){ importScripts(m.ort); ort.env.wasm.wasmBinary=m.bin; ort.env.wasm.wasmPaths=m.rutas; ort.env.wasm.numThreads=1; ort.env.wasm.proxy=false; ort.env.logLevel='error';
      try{ ort.env.webgpu.powerPreference='high-performance'; }catch(_){}
      const ep=m.ep||'webgpu', op={executionProviders:[ep], graphOptimizationLevel:'all'}, salen={}; if(ep==='webgpu') for(let i=0;i<32;i++) salen['cache_out'+i]='gpu-buffer'; else ort.env.wasm.numThreads=m.hilos||1;
      ojo=await ort.InferenceSession.create(m.ojo,op); lector=await ort.InferenceSession.create(m.grafo,{...op, preferredOutputLocation:salen, externalData:[{path:'lector.onnx', data:m.lector}]});
      postMessage({ok:true}); return; }
    const xs=m.xs, B=xs.length, T=(d,s)=>new ort.Tensor('float32',d,s);
    const ctx=new Float32Array(B*1280*512), corto=new Float32Array(B*512);
    for(let b=0;b<B;b++){ const o=(await ojo.run({input:T(xs[b],[1,1,256,1280])})).output; const d=o.data; ctx.set(d,b*1280*512); corto.set(d.subarray(0,512),b*512); try{o.dispose();}catch(_){} }
    const ctxT=T(ctx,[B,1280,512]), cortoT=T(corto,[B,1,512]);
    let cache=[]; for(let i=0;i<32;i++) cache.push(T(new Float32Array(0),[B,8,0,64]));
    const propias=[], todas=['out_rhythms','out_pitchs','out_lifts','out_positions','out_articulations','out_slurs']; for(let i=0;i<32;i++) if(i%4<2) propias.push(i);
    const max=(a,b,n)=>{ let k=0, o=b*n; for(let i=1;i<n;i++) if(a[o+i]>a[o+k]) k=i; return k; };
    let v=xs.map(()=>[1,0,0,0,0]); const sale=xs.map(()=>[]), vivo=xs.map(()=>true);
    const IB=k=>new ort.Tensor('int64',BigInt64Array.from(v.map(r=>BigInt(r[k]))),[B,1]);
    try{
      for(let paso=0;paso<(m.pasos||600);paso++){
        const f={rhythms:IB(0),pitchs:IB(1),lifts:IB(2),articulations:IB(3),slurs:IB(4),context:paso?cortoT:ctxT,cache_len:new ort.Tensor('int64',BigInt64Array.from([BigInt(paso)]),[1])};
        for(let i=0;i<32;i++) f['cache_in'+i]=cache[i];
        const cuales=paso?propias:[...cache.keys()], r=await lector.run(f, todas.concat(cuales.map(i=>'cache_out'+i)));
        for(const i of cuales){ if(paso) try{ cache[i].dispose(); }catch(_){} cache[i]=r['cache_out'+i]; }
        const tam=todas.map(n=>r[n].dims[r[n].dims.length-1]), dat=todas.map(n=>r[n].data);
        for(let b=0;b<B;b++){ const [a,bb,c,pp,art,ss]=tam.map((n,k)=>max(dat[k],b,n));
          v[b]=[a,bb,c,art,ss]; if(!vivo[b]) continue; if(a===2){ vivo[b]=false; continue; } sale[b].push([a,bb,c,pp,ss]); }
        if(!vivo.some(x=>x)) break;
        if(paso%12===0) postMessage({avance:paso});
      }
    } finally { for(const c of cache) try{ c.dispose(); }catch(_){} }
    postMessage({ok:true, sale});
  }catch(err){ postMessage({ok:false, err:String(err&&err.message||err)}); }
};`;
let gpuW=null, gpuNo=false; const LOTE=16;
async function gpuSirve(){
  try{ let forzar=false; try{ const q=localStorage.getItem('taller-gpu'); if(q==='no') return false; forzar=q==='forzar'; }catch(e){}
    if(gpuNo || !navigator.gpu || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)&&!forzar) return false;
    const a=await navigator.gpu.requestAdapter({powerPreference:'high-performance'}); if(!a) return false;
    const i=a.info||{}, soft=a.isFallbackAdapter || /swiftshader|llvmpipe|software|basic render/i.test([i.vendor,i.architecture,i.description,i.device].join(' '));
    return !soft || forzar;
  }catch(e){ return false; }
}
async function prepararGPU(aviso){
  if(gpuW) return gpuW;
  let prueba=false; try{ prueba=localStorage.getItem('taller-gpu')==='prueba-cpu'; }catch(e){}   // solo para pruebas: el mismo camino, pero haciendo las cuentas en el procesador
  if(!prueba && !await gpuSirve()) return null;
  try{
    const tot=63139487+6.9e6; let van=0;   // los mismos ojo y lector que con el procesador; de la tarjeta solo cambia cómo se hacen las cuentas
    const prog=n=>{ van+=n; aviso('Descargando el lector de partituras (solo la primera vez) · '+Math.min(100,Math.round(van/tot*100))+' %', .15*Math.min(1,van/tot)); };
    const man=await bajar('partitura-ojo',prog), lector=await bajar('partitura-lector',prog), grafo=await bajar('partitura-lector-gpu',()=>{});
    const ortDir=new URL('../ort/',raiz).href, r=await fetch(ortDir+'ort-jsep.wasm.gz.txt'); if(!r.ok) throw new Error('falta el motor de la tarjeta gráfica');
    const t=await r.text(); prog(t.length); const s=atob(t), gz=new Uint8Array(s.length); for(let k=0;k<s.length;k++) gz[k]=s.charCodeAt(k);
    const bin=await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    aviso('Preparando la tarjeta gráfica…', .15);
    const w=new Worker(URL.createObjectURL(new Blob([CODIGO_GPU],{type:'text/javascript'})));
    try{ await pedir(w,{t:'ini', ort:ortDir+'ort.webgpu.min.js', rutas:ortDir, bin, ojo:man, lector, grafo, ep:prueba?'wasm':'webgpu', hilos:2}); }catch(e){ w.terminate(); throw e; }
    return gpuW=w;
  }catch(e){ gpuNo=true; console.warn('Tarjeta gráfica no disponible, sigo con el procesador:', e); return null; }
}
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
function soltar(){ if(gpuW){ gpuW.terminate(); gpuW.ko&&gpuW.ko(new Error('cancelado')); gpuW=null; } if(equipo){ for(const w of equipo){ w.terminate(); w.ko&&w.ko(new Error('cancelado')); } equipo=null; } }

// ceder el turno sin setTimeout (en segundo plano el navegador lo retrasa hasta un minuto)
const ceder=()=>new Promise(r=>{ const c=new MessageChannel(); c.port1.onmessage=()=>{ c.port1.close(); r(); }; c.port2.postMessage(0); });
// ---------- PDF -> imagen en grises ----------
let pdfjs=null;
async function abrirPdf(bytes){
  if(!pdfjs){ globalThis.pdfjsWorker=await import(raiz+'pdf.worker.min.mjs'); pdfjs=await import(raiz+'pdf.min.mjs'); }
  return pdfjs.getDocument({data:bytes.slice(), isEvalSupported:false}).promise;
}
async function pintarPagina(pag, ancho){
  const v1=pag.getViewport({scale:1}), vp=pag.getViewport({scale:Math.min(ancho/v1.width, 3400/v1.height)}), c=document.createElement('canvas');
  c.width=Math.round(vp.width); c.height=Math.round(vp.height); const x=c.getContext('2d',{willReadFrequently:true}); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height);
  await pag.render({canvasContext:x, viewport:vp, intent:'print'}).promise;   // 'print': sin requestAnimationFrame, que se para con la ventana en segundo plano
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
  if(mejor.pent.length) lineasSueltas(im,mejor);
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
  bien.sort((p,q)=>p.y-q.y); return {n,u,pent:bien,fino};
}
// pentagramas de una sola línea (caja, bombo, platos…): una línea larga, sola, a lo ancho del sistema
function lineasSueltas(im,R){
  const {W,H}=im, F=R.fino, P=R.pent, nuevos=[];
  const ocupado=new Uint8Array(H); for(const p of P) for(let y=Math.max(0,Math.round(p.y-3*p.u));y<Math.min(H,p.y+3*p.u);y++) ocupado[y]=1;
  let y=0;
  while(y<H){ if(ocupado[y]){ y++; continue; }
    // pentagrama de cinco líneas más cercano: da el ancho, la separación y la inclinación
    let cerca=null; for(const p of P) if(!cerca||Math.abs(p.y-y)<Math.abs(cerca.y-y)) cerca=p;
    if(!cerca||Math.abs(cerca.y-y)>cerca.u*60){ y++; continue; }
    const u=cerca.u, xm=(cerca.a+cerca.b)/2, d=x=>cerca.yEn(x)-cerca.yEn(xm);
    // la línea puede estar tapada por muchas notas (caja): basta con que haya negro casi todo el ancho y que sea fina donde no hay nada encima
    let s=0, tot=0, fina=0; for(let x=Math.round(cerca.a+u);x<cerca.b-u;x+=2){ const yy=Math.round(y+d(x)); tot++; if(yy>1&&yy<H-2&&(R.n[yy*W+x]||R.n[(yy-1)*W+x]||R.n[(yy+1)*W+x])){ s++; if(F[yy*W+x]||F[(yy-1)*W+x]||F[(yy+1)*W+x]) fina++; } }
    if(fina<tot*.35) s=0;
    if(tot&&s>tot*.9){ let z=y; while(z<y+u*.5&&z<H) z++; const yl=y+.2*u;
      // que no tenga otras líneas paralelas cerca (si las tuviera, sería parte de otra cosa)
      let otra=false; for(const e of [-2,-1,1,2]){ const yy=Math.round(yl+e*u); if(yy<0||yy>=H) continue; let c=0,t=0; for(let x=Math.round(cerca.a+u);x<cerca.b-u;x+=6){ t++; if(F[Math.round(yy+d(x))*W+x]) c++; } if(c>t*.6) otra=true; }
      if(!otra) nuevos.push({a:cerca.a, b:cerca.b, u, y:yl, yEn:x=>yl+d(x), v:s, uno:true});
      y=Math.round(y+u*2); continue; }
    y++; }
  if(nuevos.length){ P.push(...nuevos); P.sort((p,q)=>p.y-q.y); }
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
    // un pentagrama que empieza más a la derecha (p. ej. una línea de wood block que a media línea pasa a timbales) sigue siendo del sistema si la barra del sistema llega hasta él
    const s0=q&&act?Math.min(...act.p.map(z=>z.a)):1e9, x0=q&&Math.min(p.a,q.a,s0), lejos=q && (Math.abs(p.a-q.a)>=p.u*8 || Math.max(p.a,q.a)-x0>=p.u*8);
    if(q && p.yEn(x0)-q.yEn(x0)<p.u*(q.uno||p.uno?40:26)){ junto=lejos ? unidos(im,n,q,p,x0-p.u*1.2,x0+p.u*2.5) : unidos(im,n,q,p,Math.min(p.a,q.a)-p.u*1.2,Math.max(p.a,q.a)+p.u*2.5);
      // barras de compás que atraviesan el hueco: son las dos manos de un mismo instrumento
      const vistas=[]; for(let x=Math.round(Math.max(p.a,q.a)+p.u*4);x<=Math.min(p.b,q.b)+2;x++) if(unidos(im,n,q,p,x)){ if(!vistas.length||x-vistas[vistas.length-1]>p.u*1.5) vistas.push(x); else vistas[vistas.length-1]=x; }
      barras=vistas.length; if(!junto&&barras>1) junto=true; if(p.uno||q.uno) barras=0; }
    if(junto){ act.p.push(p); act.j.push(barras>0); } else { act={p:[p],j:[]}; sis.push(act); } });
  // el que empieza tarde se lee desde el principio del sistema; lo de antes se ve como pentagrama de una línea
  for(const s of sis){ const a0=Math.min(...s.p.map(p=>p.a)); for(const p of s.p) if(p.a-a0>p.u*8){ p.desde=p.a; p.a=a0; } }
  for(const s of sis){ s.partes=[]; for(let i=0;i<s.p.length;){ let k=i; while(k<s.j.length&&s.j[k]) k++; const t=k-i+1; if(t===2||t===3){ s.partes.push([s.p[i],s.p[i+1]]); if(t===3) s.partes.push([s.p[k]]); } else for(let z=i;z<=k;z++) s.partes.push([s.p[z]]); i=k+1; } }
  return sis;
}
// recorte enderezado de una parte, al tamaño que espera el modelo
// recorte enderezado de una parte, al tamaño que espera el modelo. «tramos»: trozos de la línea [desde,hasta] que se ponen
// seguidos, con una barra de compás dibujada entre ellos (para leer una línea larga por partes con su clave delante)
function recorte(im, pent, parte, tramos){
  const {g,W,H}=im, p=parte[0], q=parte[parte.length-1], u=(p.u+q.u)/2, x0=Math.min(p.a,q.a)-2*u, x1=Math.max(p.b,q.b)+2*u;
  if(!tramos) tramos=[[x0,x1]];
  const ia=pent.indexOf(p), ib=pent.indexOf(q); let arr=p.y-6*p.u, aba=q.y+6*q.u;
  if(ia>0) arr=Math.max(arr,pent[ia-1].y+2*pent[ia-1].u); if(ib<pent.length-1) aba=Math.min(aba,pent[ib+1].y-2*pent[ib+1].u);
  const hueco=.6*u, w=tramos.reduce((t,[a,b])=>t+b-a,0)+hueco*(tramos.length-1), h=aba-arr, e=Math.min(1280/w,256/h), cw=Math.min(1280,Math.round(w*e)), ch=Math.min(256,Math.round(h*e)), oy=(256-ch)>>1, out=new Float32Array(256*1280).fill((1-.7931)/.1738);
  const sub=Math.max(1,Math.ceil(1/e*1.2)), neg=(0-.7931)/.1738;
  // posición virtual -> x real (o null en el hueco entre tramos)
  const real=v=>{ for(let i=0;i<tramos.length;i++){ const [a,b]=tramos[i]; if(v<b-a) return a+v; v-=b-a; if(i<tramos.length-1){ if(v<hueco) return null; v-=hueco; } } return tramos[tramos.length-1][1]; };
  const barras=[]; { let v=0; for(let i=0;i<tramos.length-1;i++){ v+=tramos[i][1]-tramos[i][0]; barras.push(v+hueco/2); v+=hueco; } }
  for(let X=0;X<cw;X++){ for(let Y=0;Y<ch;Y++){ let s=0, k=0;
      for(let a=0;a<sub;a++){ const x=real((X+(a+.5)/sub)/e); if(x==null){ continue; } const xi=Math.max(0,Math.min(W-1,Math.round(x-.5))), d1=p.yEn(x)-p.y, d2=q.yEn(x)-q.y;
        for(let b=0;b<sub;b++){ const y=arr+(Y+(b+.5)/sub)/e, t=p===q?0:Math.max(0,Math.min(1,(y-p.y)/(q.y-p.y))), yy=y+d1*(1-t)+d2*t-.5, y0=Math.floor(yy), fy=yy-y0; k++;
          s+= x<0||x>=W||y0<0||y0>=H-1 ? 255 : g[y0*W+xi]*(1-fy)+g[(y0+1)*W+xi]*fy; } }
      out[(Y+oy)*1280+X]=k?(s/k/255-.7931)/.1738:(1-.7931)/.1738; } }
  // pentagrama de una línea: se le dibujan las otras cuatro para que el lector lo vea como uno normal (se lee el ritmo)
  const lineas=[]; for(const z of parte) for(const k of z.uno?[-2,-1,0,1,2]:[]) lineas.push(z.y+k*z.u);
  const grueso=Math.max(1,Math.round(.11*u*e));
  for(const z of parte) if(z.desde) for(let X=0;X<cw;X++){ const x=real((X+.5)/e); if(x==null||x>=z.desde-.5*u) continue;
    for(let k=-2;k<=2;k++){ const Y0=Math.round((z.y+k*z.u-arr)*e-.5)+oy; for(let Y=Y0;Y<Y0+grueso;Y++) if(Y>=0&&Y<256) out[Y*1280+X]=neg; } }
  if(p.uno) for(const yl of lineas){ const Y0=Math.round((yl-arr)*e-.5)+oy; for(let Y=Y0;Y<Y0+grueso;Y++) if(Y>=0&&Y<256) for(let X=0;X<cw;X++) out[Y*1280+X]=neg; }
  // en los huecos entre tramos: las líneas del pentagrama siguen y se dibuja una barra
  for(const v of barras){ const Xa=Math.round((v-hueco/2)*e), Xb=Math.round((v+hueco/2)*e), Xm=Math.round(v*e);
    for(const z of parte){ for(let k=-2;k<=2;k++){ const Y0=Math.round((z.y+k*z.u-arr)*e-.5)+oy; for(let Y=Y0;Y<Y0+grueso;Y++) if(Y>=0&&Y<256) for(let X=Xa;X<Xb&&X<1280;X++) out[Y*1280+X]=neg; } }
  }
  return out;
}
// barras de compás de una parte: líneas verticales finas que cubren el pentagrama entero (o los dos, en el piano)
function barrasDe(im, n, parte){
  const {W,H}=im, p=parte[0], q=parte[parte.length-1], u=p.u, a=Math.round(Math.max(p.a,q.a)+u*6), b=Math.round(Math.min(p.b,q.b)-u*1.5), xs=[];
  const llena=(x,y0,y1)=>{ if(x<1||x>=W-1) return false; let s=0; for(let y=Math.round(y0);y<=y1;y++) if(y>=0&&y<H&&(n[y*W+x]||n[y*W+x-1]||n[y*W+x+1])) s++; return s>=(y1-y0)*.97; };
  for(let x=a;x<=b;x++){ let ok=true;
    for(const z of parte){ const yc=z.yEn(x), r=z.uno?.9*u:2*u; if(!llena(x,yc-r,yc+r)){ ok=false; break; } }
    if(ok&&parte.length===2&&!llena(x,p.yEn(x)+2*u,q.yEn(x)-2*q.u)) ok=false;
    // fina: a un espacio a cada lado no hay otra línea entera (descarta acordes grandes y plicas pegadas a notas)
    if(ok){ const z=parte[0], yc=z.yEn(x), r=z.uno?.9*u:2*u; if(llena(Math.round(x-u*.9),yc-r,yc+r)&&llena(Math.round(x+u*.9),yc-r,yc+r)) ok=false; }
    if(ok){ if(xs.length&&x-xs[xs.length-1].b<=2) xs[xs.length-1].b=x; else xs.push({a:x,b:x}); } }
  return xs.filter(z=>z.b-z.a<u*.6).map(z=>(z.a+z.b)/2);
}
// dónde acaba la clave + armadura al principio de una línea: manchas de tinta (sin las líneas del pentagrama), la clave y luego k alteraciones
function finCabecera(im, R, pt, k){
  const {W}=im, p=pt[0], u=p.u, a=Math.round(Math.min(...pt.map(q=>q.a))), n=R.n, F=R.fino, tinta=[];
  for(let x=a;x<a+u*(5+1.6*Math.max(k,0)+4)&&x<W;x++){ let c=0; for(const q of [p]){ const yc=q.yEn(x); for(let y=Math.round(yc-2.6*u);y<=yc+2.6*u;y++){ const i=y*W+x; if(n[i]&&!F[i]) c++; } } tinta.push(c>=2); }
  const manchas=[]; let ini=-1, hueco=0;
  for(let i=0;i<=tinta.length;i++){ if(i<tinta.length&&tinta[i]){ if(ini<0) ini=i; hueco=0; } else if(ini>=0){ if(++hueco>u*.22||i===tinta.length){ manchas.push([ini,i-hueco]); ini=-1; hueco=0; } } }
  const grandes=manchas.filter(([x0,x1])=>x1-x0>=1);
  let j=grandes.findIndex(([x0,x1])=>x1-x0>=u*1.3); if(j<0) return null;         // la clave
  let fin=grandes[j][1]; // las manchas de la clave pueden ir partidas: se juntan las que están pegadas
  while(grandes[j+1]&&grandes[j+1][0]-fin<u*.3&&grandes[j+1][1]-grandes[j][0]<u*3.4){ j++; fin=grandes[j][1]; }
  for(let i=0;i<k;i++){ const m=grandes[j+1+i]; if(!m||m[0]-fin>u*1.6) return null; fin=m[1]; }
  return a+fin+u*.45;
}
// dónde partir una línea larga: barras que comparten la mayoría de las partes del sistema, cerca de trozos iguales
function cortes(im, n, partes){
  const p=partes[0][0], u=p.u, a=Math.min(...partes.map(t=>t[0].a)), b=Math.max(...partes.map(t=>t[0].b)), largo=(b-a)/u;
  if(largo<118) return [];
  const listas=partes.map(t=>barrasDe(im,n,t)), todas=listas.flat().sort((x,y)=>x-y), grupos=[];
  for(const x of todas){ const g=grupos[grupos.length-1]; if(g&&x-g.x<=u*.5){ g.v.push(x); g.x=g.v.reduce((s,y)=>s+y,0)/g.v.length; } else grupos.push({x,v:[x]}); }
  const minimo=Math.max(1,Math.ceil(partes.length*.45)), buenas=grupos.filter(g=>g.v.length>=minimo).map(g=>g.x);
  const k=Math.ceil(largo/95), paso=(b-a)/k, res=[];
  for(let i=1;i<k;i++){ const t=a+i*paso; let m=null; for(const x of buenas) if(Math.abs(x-t)<paso*.3&&(m==null||Math.abs(x-t)<Math.abs(m-t))) m=x; if(m!=null&&(!res.length||m-res[res.length-1]>paso*.4)) res.push(m); }
  return res;
}
// une los trozos de una línea: de cada trozo (salvo el primero) se tira lo que había antes de la barra dibujada (la clave copiada);
// si la clave o la armadura cambiaron antes del trozo, se corrigen sus notas hasta que el trozo enseñe la nueva
const LET='CDEFGAB', REF={clef_G1:36,clef_G2:34,clef_F3:24,clef_F4:22,clef_F5:20,clef_C1:32,clef_C2:30,clef_C3:28,clef_C4:26,clef_C5:24,clef_G2_8vb:27,clef_G2_8va:41,clef_F4_8vb:15,clef_F4_8va:29};
const ARM=(k,l)=>k>0?('FCGDAEB'.indexOf(l)<k?1:0):k<0?('BEADGCF'.indexOf(l)< -k?-1:0):0;
function unir(partes){
  const out=[], cab=[null,null]; let cabK=null; const act=[null,null]; let actK=0;
  const mano=s=>s.pos&&s.pos.startsWith('abajo')?1:0;
  partes.forEach((sim,i)=>{
    let resto=sim;
    const vista=[cab[0],cab[1]]; let vistaK=cabK;
    if(i){ let b=0; vistaK=null; while(b<sim.length&&/^(clef|keySignature|timeSignature|chord)/.test(sim[b].r)){ const x=sim[b]; if(x.r.startsWith('clef')) vista[mano(x)]=x.r; else if(x.r.startsWith('keySignature')) vistaK=+x.r.split('_')[1]; b++; } if(vistaK==null) vistaK=0; resto=sim.slice(b); }
    const fijo=[false,false]; let kFijo=false;
    for(const s0 of resto){ let s=s0; const m=mano(s);
      if(s.r.startsWith('clef')){ if(!i&&cab[m]==null) cab[m]=s.r; act[m]=s.r; fijo[m]=true; }
      else if(s.r.startsWith('keySignature')){ const k=+s.r.split('_')[1]; if(!i&&cabK==null) cabK=k; actK=k; kFijo=true; }
      else if(i&&s.r.startsWith('note')&&s.p.length===2){
        // el lector leyó el trozo con la clave y armadura que vio delante (vista); las de verdad son las que van sonando (act)
        const dc=!fijo[m]&&vista[m]&&act[m]&&REF[vista[m]]!=null&&REF[act[m]]!=null?REF[act[m]]-REF[vista[m]]:0, dk=!kFijo&&vistaK!=null&&actK!==vistaK;
        if(dc||dk){ const l0=s.p[0], d=+s.p[1]*7+LET.indexOf(l0)+dc, l1=LET[((d%7)+7)%7], o=Math.floor(d/7);
          if(o>=0&&o<=9) s={...s, p:l1+o, l:s.l===ARM(vistaK||0,l0)?ARM(actK,l1):s.l}; } }
      out.push(s); }
  });
  return out;
}
// ---------- Letras dibujadas (PDF sin texto): nombres de instrumento y tempo, con Tesseract en el propio equipo ----------
let ocrW=null;
async function lectorLetras(){
  if(ocrW!==null) return ocrW;
  try{
    if(!window.Tesseract) await new Promise((ok,ko)=>{ const e=document.createElement('script'); e.src=raiz+'ocr/tesseract.min.js'; e.onload=ok; e.onerror=ko; document.head.appendChild(e); });
    const base=new URL('ocr/',raiz).href;
    const blob=URL.createObjectURL(new Blob(['const B='+JSON.stringify(base)+';const f0=self.fetch.bind(self);self.fetch=async(u,o)=>{ if(String(u).includes("traineddata")){ const t=await (await f0(B+"eng.traineddata.gz.txt")).text(), s=atob(t), b=new Uint8Array(s.length); for(let i=0;i<s.length;i++) b[i]=s.charCodeAt(i); return new Response(b); } return f0(u,o); }; importScripts(B+"worker.min.js");'],{type:'text/javascript'}));
    const plazo=(p,ms)=>Promise.race([p,new Promise((_,ko)=>setTimeout(()=>ko(new Error('tiempo agotado')),ms))]);
    ocrW=await plazo(Tesseract.createWorker('eng',1,{workerPath:blob, workerBlobURL:false, corePath:base, langPath:base, cacheMethod:'none', logger:()=>{}}),40000);
    ocrW.plazo=plazo;
    await ocrW.setParameters({tessedit_pageseg_mode:'7'});
  }catch(e){ console.warn('Sin lector de letras:',e); ocrW=false; }
  return ocrW;
}
async function leerLetras(im, x0, y0, x1, y1, psm='7'){
  const w=await lectorLetras(); if(!w) return ''; try{ await w.setParameters({tessedit_pageseg_mode:psm}); }catch(e){}
  x0=Math.max(0,Math.round(x0)); y0=Math.max(0,Math.round(y0)); x1=Math.min(im.W,Math.round(x1)); y1=Math.min(im.H,Math.round(y1));
  const k=3, cw=(x1-x0)*k, ch=(y1-y0)*k; if(cw<20||ch<20) return '';
  const c=document.createElement('canvas'); c.width=cw+40; c.height=ch+40; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height);
  const D=g.createImageData(cw,ch);
  for(let Y=0;Y<ch;Y++) for(let X=0;X<cw;X++){ const v=im.g[Math.floor(y0+Y/k)*im.W+Math.floor(x0+X/k)], j=(Y*cw+X)*4; D.data[j]=D.data[j+1]=D.data[j+2]=v; D.data[j+3]=255; }
  g.putImageData(D,20,20);
  try{ const r=await w.plazo(w.recognize(c),15000); return (r.data.text||'').replace(/\s+/g,' ').trim(); }catch(e){ return ''; }
}
const limpiaEt=t=>{ t=t.replace(/\bHorm\b/g,'Horn').replace(/[^\p{L}\p{N} .\/&-]+/gu,' ').replace(/\s+/g,' ').trim(); return /\p{L}{2,}/u.test(t)&&t.length<=34?t:''; };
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
  [/sax.*(sop)|sop.*sax/i,64],[/sax.*ten|ten.*sax/i,66],[/sax.*bar|bar.*sax/i,67],[/sax/i,65],[/trompet|trp|tpt|trumpet|tromba\b/i,56],[/tromb|trb|tbn/i,57],[/tuba|bombard/i,58],[/trompa|hor[nm]|corno|cor\b|\bhn\b/i,60],
  [/guit.*(el[eé]c|eléc)|e\.? ?g(ui)?t/i,27],[/bajo el[eé]c|bass guit|e\.? ?bass|baix/i,33],[/guit|gtr|guitarra/i,24],[/arpa|harp/i,46],[/timbal|timp/i,47],[/xil[oó]f|xylo/i,13],[/marimba/i,12],[/vibraf|vibraph/i,11],[/gloc|carill/i,9],
  [/[oó]rgan|orgue|org\./i,19],[/acorde[oó]n|accord/i,21],[/arm[oó]nica|harmonica/i,22],[/clave|cembal|harpsi/i,6],[/pian|pno|klav|teclad/i,0],
  [/sopran|contralt|\balt(o|a)?\b|tenor|bar[ií]ton|\bbaj(o|a)s?\b|\bbass(o)?\b|coro|cor\b|choir|chor|voz|voces|voice|veu|canto|cantant|s\.? ?a\.? ?t\.? ?b/i,52]];
// sonido de batería (General MIDI, canal 10) de un pentagrama de percusión, por su nombre o por su orden
const TAMB=[[/caja|snare|tamburo|tambor|s\.? ?d\.?$|perc/i,38,'Caja'],[/bombo|bass ?drum|gran cassa|b\.? ?d\.?$/i,36,'Bombo'],[/plat|cym|piatti|crash|becken/i,49,'Platos'],
  [/hi.?hat|charles/i,42,'Charles'],[/ride/i,51,'Ride'],[/tri[aá]ng/i,81,'Triángulo'],[/pandero|tambour|tambourine/i,54,'Pandereta'],[/wood|madera|caja china/i,76,'Caja china'],[/clave/i,75,'Claves'],[/cencerro|cowbell/i,56,'Cencerro'],[/tom/i,45,'Tom']];
function tambor(et, i){ for(const [re,n,nombre] of TAMB) if(re.test(et||'')) return {n,nombre}; return [{n:38,nombre:'Caja'},{n:36,nombre:'Bombo'},{n:49,nombre:'Platos'}][i]||{n:38,nombre:'Percusión '+(i+1)}; }
// instrumentos transpositores: semitonos de lo escrito a lo que suena
const TRANSP=[[/picc|flaut[ií]n/i,12],[/gloc|carill|campan[oó]logo/i,24],[/xil[oó]f|xylo|celest/i,12],[/contrafag|contrabassoon/i,-12],[/contrab|double ?bass|kontrab/i,-12],
  [/guit|gtr/i,-12],[/bajo el[eé]c|bass guit|e\.? ?bass|baix/i,-12],[/clar.*(baj|bass|b[aà]ix)|bass ?clar/i,-14],[/(clar|\bcl\b|cl\.).*(mi ?b|\be ?b\b|e-?flat)/i,3],[/(clar|\bcl\b|cl\.).*(\bla\b|\bin a\b)/i,-3],[/clar|\bcl\b|cl\./i,-2],
  [/sax.*sop|sop.*sax/i,-2],[/sax.*ten|ten.*sax/i,-14],[/sax.*bar|bar.*sax/i,-21],[/sax/i,-9],
  [/(trompet|\btrp|\btpt|trumpet|cornet|flisc|flugel).*(\bc\b|\bdo\b|in c)/i,0],[/(trompet|\btrp|\btpt|trumpet|cornet).*(mi ?b|\be ?b\b)/i,3],[/(trompet|\btrp|\btpt|trumpet|cornet|flisc|flugel)/i,-2],
  [/(trompa|hor[nm]|corno|\bhn\b).*(mi ?b|\be ?b\b|e-?flat)/i,-9],[/trompa|hor[nm]|corno|\bhn\b/i,-7]];
function transposicion(txt){ for(const [re,v] of TRANSP) if(re.test(txt||'')) return v; return null; }
// en quintas: cuánto cambia la armadura al transportar s semitonos
const quintas=s=>{ let q=((s*7)%12+12)%12; return q>6?q-12:q; };
function instrumento(txt){ for(const [re,v] of INSTR) if(re.test(txt||'')) return v==='bat'?{bateria:true,prog:0}:{prog:v}; return null; }
// ---------- Leer todo el PDF ----------
async function leer(bytes, {aviso=()=>{}, cancelado=()=>false}={}){
  const alto=()=>{ if(cancelado()) throw new Error('cancelado'); };
  aviso('Abriendo el PDF…',0);
  let doc; try{ doc=await abrirPdf(bytes); }catch(e){ throw new Error(e&&e.name==='PasswordException'?'este PDF tiene contraseña':'no se puede abrir este PDF'); }
  const sistemas=[]; let bpm=null, hay=0, ocrHecho=false, bpmOcr=false;
  const nuc=navigator.hardwareConcurrency||2, mem=navigator.deviceMemory||4, movil=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  const cpus=movil?1:Math.max(1,Math.min(4,Math.floor(nuc/2),Math.floor(mem/2)));
  let gpu=await prepararGPU(aviso), ws=gpu?[]:await preparar(aviso, cpus); alto();
  const t0=performance.now(); let pag0=0, enPag=1, hechosPag=0; const prog=[0,0,0,0];
  const pinta=()=>{ const f=Math.min(.99,(pag0+Math.min(1,(hechosPag+prog.reduce((a,b)=>a+b,0))/enPag))/doc.numPages), s=(performance.now()-t0)/1000, q=f>.04?s/f-s:null;
    aviso((gpu?'Leyendo con la tarjeta gráfica':'Leyendo la partitura')+' · página '+Math.min(doc.numPages,pag0+1)+' de '+doc.numPages+' · '+Math.round(f*100)+' %'+(q!=null?' · quedan unos '+(q<60?Math.max(1,Math.round(q))+' s':Math.round(q/60)+' min'):''), .15+.85*f); };
  const aSim=sale=>sale.map(([a,b,c,p,s])=>({r:VOC.r[a],p:VOC.p[b],l:VOC.l[c],pos:VOC.pos[p],s:VOC.s[s]}));
  const leerTodos=async lista=>{
    if(gpu){ try{ const tam=Math.ceil(lista.length/Math.ceil(lista.length/LOTE));   // lotes parejos: 17 pentagramas van en 9+8, no en 16+1
        for(let k=0;k<lista.length;k+=tam){ alto(); const g=lista.slice(k,k+tam);
          const r=await pedir(gpu,{t:'lote',xs:g.map(t=>t.x)},p=>{ prog[0]=Math.min(.95,p/120)*g.length; pinta(); });
          g.forEach((t,j)=>{ t.x=null; t.sim=aSim(r.sale[j]); hechosPag++; }); prog[0]=0; pinta(); }
        return; }
      catch(e){ if(cancelado()||/cancelado/.test(e&&e.message)) throw e; console.warn('La tarjeta gráfica ha fallado, sigo con el procesador:', e);
        try{ gpu.terminate(); }catch(_){} gpuW=null; gpuNo=true; gpu=null; prog[0]=0; ws=await preparar(aviso, cpus); lista=lista.filter(t=>!t.sim); } }
    let sig=0; await Promise.all(ws.map(async(w,k)=>{ while(sig<lista.length){ alto(); const t=lista[sig++]; const r=await pedir(w,{t:'leer',x:t.x},p=>{ prog[k]=Math.min(.95,p/120); pinta(); }); t.x=null; t.sim=r.sale.map(([a,b,c,p,s])=>({r:VOC.r[a],p:VOC.p[b],l:VOC.l[c],pos:VOC.pos[p],s:VOC.s[s]})); prog[k]=0; hechosPag++; pinta(); } })); };
  // dibujar una página y buscar sus pentagramas (lo hace el procesador): la siguiente se prepara mientras la tarjeta lee la actual
  const prepara=async i=>{ const pag=await doc.getPage(i);
    let tc=[]; try{ tc=(await pag.getTextContent()).items; }catch(e){}
    const v=pag.getViewport({scale:1}), im=await pintarPagina(pag, v.width>v.height?2600:2000), R=buscarPentagramas(im);
    return {tc, im, R}; };
  let sig=null; const tPag=performance.now(); let tDibujo=0;
  for(let i=1;i<=doc.numPages;i++){ alto(); pag0=i-1; hechosPag=0; enPag=1; pinta();
    const t1=performance.now(), P=await (sig||prepara(i)); tDibujo+=performance.now()-t1; sig=null;
    let textos=[]; { const tc=P.tc; if(bpm==null){ const t=tc.map(x=>x.str).join(' '), m=t.match(/=\s*(?:c(?:a|irca)?\.?\s*)?(\d{2,3})(?!\d)/); if(m&&+m[1]>=30&&+m[1]<=280) bpm=+m[1]; } textos=tc.filter(x=>x.str&&x.str.trim()); }
    const {im,R}=P, {n,pent}=R;
    textos=textos.map(x=>{ const [a,b]=im.vp.convertToViewportPoint(x.transform[4],x.transform[5]); return {s:x.str.trim(), x:a, y:b, w:(x.width||0)*im.vp.scale}; });
    const primeros=[], luego=[];
    for(const s of agrupar(im,n,pent)){ const z={pagina:i, partes:[]}, cs=cortes(im,n,s.partes); sistemas.push(z);
      s.partes.forEach(pt=>{ const u=pt[0].u, a=Math.min(...pt.map(p=>p.a)), x0=a-2*u, x1=Math.max(...pt.map(p=>p.b))+2*u, lim=[x0,...cs.map(c=>c+.5*u),x1];
        const t={doble:pt.length===2, perc:!!pt[0].uno, trozos:[{x:recorte(im,pent,pt,[[lim[0],lim[1]]])}], sim:null, etiqueta:etiqueta(textos,pt)};
        primeros.push(t.trozos[0]); if(lim.length>2) luego.push({t,pt,u,a,lim,cs});
        z.partes.push(t); hay++; }); }
    enPag=primeros.length+luego.reduce((s,l)=>s+l.lim.length-2,0)||1;
    // PDF sin texto: se leen las letras dibujadas (una vez: nombres del primer sistema y el tempo)
    if(!textos.length&&!ocrHecho&&sistemas.length&&pent.length){ ocrHecho=true; aviso('Leyendo los nombres de los instrumentos…',.15);
      const S=agrupar(im,n,pent)[0], z=sistemas[sistemas.length-agrupar(im,n,pent).length];
      if(S&&z) for(let k=0;k<S.partes.length;k++){ const pt=S.partes[k], u=pt[0].u, a=Math.min(...pt.map(p=>p.a)), ya=pt[0].yEn(a), yb=pt[pt.length-1].yEn(a), m=(ya+yb)/2, h=Math.max(1.5*u,(yb-ya)/2+1.2*u);
        if(!z.partes[k].etiqueta) z.partes[k].etiqueta=limpiaEt(await leerLetras(im,a-26*u,m-h-u,a-.15*u,m+h+u,'6'))||limpiaEt(await leerLetras(im,a-26*u,m-h,a-.15*u,m+h)); }
      if(bpm==null&&S){ const p=S.partes[0][0], u=p.u, y=p.yEn(p.a)-2*u, t=await leerLetras(im,p.a-3*u,y-9*u,p.a+60*u,y-.4*u,'6'), mm=t.match(/[=\-–:]\s*(\d{2,3})(?!\d)/)||(/allegr|andant|moder|larg|adag|prest|vivac|tempo|marc|lent|march|swing|rock|ballad/i.test(t)&&t.match(/(?<!\d)(\d{2,3})(?!\d)/)); if(mm&&+mm[1]>=30&&+mm[1]<=280){ bpm=+mm[1]; bpmOcr=true; } }
      aviso('Leyendo la partitura…',.15); }
    if(gpu&&i<doc.numPages) sig=prepara(i+1).catch(()=>null).then(x=>x||prepara(i+1));
    await leerTodos(primeros);
    // la clave y la armadura del principio de la línea, con el ancho justo según las alteraciones leídas
    const resto=[];
    for(const {t,pt,u,a,lim,cs} of luego){ const ks=t.trozos[0].sim.find(x=>x.r.startsWith('keySignature')), k=ks?Math.abs(+ks.r.split('_')[1]):0, fc=finCabecera(im,R,pt,k), cab=[lim[0],Math.min(fc||a+(4.2+1.35*k)*u,cs[0]-.8*u)];
      for(let j=1;j<lim.length-1;j++){ const z={x:recorte(im,pent,pt,[cab,[lim[j],lim[j+1]]])}; t.trozos.push(z); resto.push(z); } }
    await leerTodos(resto);
    await ceder();
  }
  try{ doc.destroy(); }catch(e){}
  if(!hay) throw new Error('no encuentro pentagramas en este PDF. ¿Seguro que es una partitura?');
  for(const z of sistemas) for(const t of z.partes){ t.sim=unir(t.trozos.map(x=>x.sim)); t.trozos=null; }
  try{ console.info('Partitura leída en '+Math.round((performance.now()-tPag)/1000)+' s'+(gpu?' con la tarjeta gráfica':' con el procesador')+' (dibujar páginas: '+Math.round(tDibujo/1000)+' s de espera)'); }catch(e){}
  return {sistemas, bpm, bpmOcr, paginas:doc.numPages, gpu:!!gpu};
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
  const may=lec.sistemas.reduce((a,s)=>s.partes.length>a.partes.length?s:a), pl=may.partes.map(p=>p.doble), partes=may.partes.map(p=>({doble:p.doble, perc:!!p.perc}));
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
  // transposición de cada parte: por su nombre; si no se sabe, por la diferencia de armadura con las partes que suenan como se escriben
  const arm=partes.map((_,j)=>{ for(const s of lec.sistemas){ const p=s.partes.find((x,i)=>i===j&&x.sim); if(p){ const k=p.sim.find(x=>x.r.startsWith('keySignature')); if(k) return +k.r.split('_')[1]; } } return null; });
  // las notas se dejan tal como están escritas: no se transporta nada (la casilla Tr de cada pista permite hacerlo a mano)
  partes.forEach((p,j)=>{ p.arm=arm[j]; p.transp=0; });
  const tr0=0;
  // compás de cada tramo: la medida que más se repite desde cada cambio de compás
  let a=0; for(let i=1;i<=filas.length;i++) if(i===filas.length||filas[i].tipo){ const tr=filas.slice(a,i), m=moda(tr.flatMap(f=>f.largos))||REDONDA; let tipo=tr[0].tipo||4; while(tipo<64&&(m*tipo/REDONDA)%1) tipo*=2; for(const f of tr){ f.nominal=m; f.den=tipo; } a=i; }
  filas.forEach((f,i)=>{ const mx=Math.max(0,...f.largos), cortes=i===0||i===filas.length-1||f.fin||f.ini||f.doble||filas[i-1].fin||filas[i-1].doble||(filas[i+1]&&filas[i+1].ini);
    const coinc=f.largos.length&&f.largos.every(x=>x===mx), vec=[filas[i-1],filas[i+1]].some(z=>z&&z.largos.length&&moda(z.largos)===mx);
    if(!mx||mx===f.nominal) f.largo=f.nominal;
    else if(mx<f.nominal) f.largo=cortes&&coinc?mx:f.nominal;
    else f.largo=coinc&&(vec||f.largos.length>1)?mx:f.nominal;
    if(f.largos.some(x=>x!==f.largo)||f.duda){ f.duda=true; dudosos++; } });
  return {partes, filas, dudosos, multi, tr0};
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
  const sue=defs.map(()=>[]), abiertas=defs.map(()=>new Map()), armas=defs.map(()=>[]); let T=0, ult='', tono=null;
  for(const i of ord){ const f=M.filas[i], k=f.nominal+'/'+f.den;
    if(k!==ult){ const num=Math.max(1,Math.round(f.nominal*f.den/REDONDA)); if(num<256) meta.push([T,[0xFF,0x58,4,num,Math.round(Math.log2(f.den)),24,8]]); ult=k; }
    if(f.tono!=null&&f.tono!==tono){ tono=f.tono; const real=Math.max(-7,Math.min(7,tono+quintas(M.tr0||0))); meta.push([T,[0xFF,0x59,2,real&255,0]]); }
    const borde=i===0||i===M.filas.length-1||f.ini||f.fin||(M.filas[i-1]&&M.filas[i-1].fin);
    defs.forEach(([p,m],q)=>{ const c=f.partes[p]; if(!c) return; if(c.tono!=null&&(!armas[q].length||armas[q][armas[q].length-1][1]!==c.tono)) armas[q].push([T,c.tono]); const ab=abiertas[q], k=!borde&&c.largo>0&&c.largo!==f.largo&&f.largo/c.largo>=.6&&f.largo/c.largo<=1.7?f.largo/c.largo:1, mias=c.notas.filter(x=>x.m===m).map(x=>k===1||x.adorno?x:{...x,t:x.t*k,d:x.d*k}).sort((a,b)=>a.t-b.t);
      for(const x of mias){ const t=T+Math.max(x.adorno?-T:0,x.t); if(!x.adorno&&x.t>=f.largo-1) continue; const d=x.adorno?x.d:Math.min(x.d,f.largo-x.t), an=ab.get(x.n);
        // ligadura de unión: misma nota, justo a continuación (si se repite el acorde entero, basta con que la lleve una de sus notas)
        if(an&&ata(an,x,t,mias)&&!x.adorno&&Math.abs(an.t+an.d-t)<REDONDA/64){ an.d+=d; an.li=x.li; an.ac=mias.filter(o=>o.t===x.t&&o.pos===x.pos); continue; }
        const z={t,d,n:x.n,v:x.vel,li:x.li,ac:mias.filter(o=>o.t===x.t&&o.pos===x.pos)}; sue[q].push(z); if(!x.adorno) ab.set(x.n,z); } });
    T+=f.largo; }
  let np=0; const percs=M.partes.map(p=>p.perc?np++:-1);
  return {pistas:defs.map(([p,m,nombre],q)=>{ const P=M.partes[p], dr=P.perc?tambor(P.etiqueta,percs[p]):null; let notas=sue[q].map(z=>({t:z.t,d:dr?Math.min(z.d,REDONDA/8):z.d,n:dr?dr.n:z.n,v:z.v}));
      if(dr){ const vistos=new Set(); notas=notas.filter(z=>!vistos.has(z.t)&&vistos.add(z.t)); }
      return {nombre:nombre||(dr?dr.nombre:''), etiqueta:P.etiqueta||'', doble:P.doble, perc:!!P.perc, transp:P.transp||0, mano:m, notas, armadura:armas[q]}; }),
    compuesto:M.filas.length>0&&M.filas[0].den===8&&[6,9,12].includes(Math.round(M.filas[0].nominal*8/REDONDA)),
    meta, largo:T, compases:M.filas.length, dudosos:M.filas.map((f,i)=>f.duda?i+1:0).filter(Boolean), multi:M.multi, repite:M.filas.some(f=>f.fin)};
}
// une trozos (cada PDF, con su inicio) en un solo MIDI; pistas con mismo nombre y canal se juntan
function combinar(trozos, {bpm=100, nombre='Partitura'}={}){
  const tk=x=>Math.round(x*DIV*4/REDONDA), grupos=new Map(), meta=[], pistas=[];
  for(const tr of trozos){ for(const [t,b] of tr.meta||[]) meta.push([t+tr.inicio,b]);
    for(const p of tr.pistas){ const k=p.ch+'|'+p.nombre; let g=grupos.get(k); if(!g){ g={nombre:p.nombre,ch:p.ch,prog:p.prog,tr:p.tr|0,notas:[]}; grupos.set(k,g); }
      if(p.ch!==9&&p.armadura) for(const [t,k] of p.armadura){ const tt=t+tr.inicio; if(!g.arm) g.arm=[]; if(!g.arm.length||g.arm[g.arm.length-1][1]!==k) g.arm.push([tt,k]); }
      const tp=p.ch===9?0:(p.tr|0); for(const z of p.notas){ const n=z.n+tp; if(n>=0&&n<=127) g.notas.push({t:z.t+tr.inicio,d:z.d,n,v:z.v}); } } }
  const vlq=n=>{ const b=[n&127]; while(n>>=7) b.unshift((n&127)|128); return b; }, lat=s=>[...s].map(c=>c.charCodeAt(0)&255);
  const pista=ev=>{ ev.sort((a,b)=>a[0]-b[0]||(a[2]||0)-(b[2]||0)); const o=[]; let u=0; for(const e of ev){ o.push(...vlq(e[0]-u),...e[1]); u=e[0]; } o.push(0,0xFF,0x2F,0); return [0x4D,0x54,0x72,0x6B,(o.length>>>24)&255,(o.length>>16)&255,(o.length>>8)&255,o.length&255].concat(o); };
  const us=Math.round(60e6/bpm), tit=lat(nombre).slice(0,120), vistos=new Set();
  pistas.push(pista([[0,[0xFF,3,tit.length,...tit]],[0,[0xFF,0x51,3,us>>16&255,us>>8&255,us&255]],...meta.filter(([t,b])=>{ const k=tk(t)+'|'+b.join(','); if(vistos.has(k)) return false; vistos.add(k); return true; }).map(([t,b])=>[tk(t),b])]));
  let total=0; const nombres=[];
  for(const g of grupos.values()){ if(!g.notas.length) continue; const ch=g.ch&15, nm=lat(g.nombre||'Pista').slice(0,120), ev=[[0,[0xFF,3,nm.length,...nm],-3]]; if(ch!==9) ev.push([0,[0xC0|ch,(g.prog|0)&127],-2]); for(const [t,k] of g.arm||[]){ const kk=Math.max(-7,Math.min(7,k+quintas(g.tr|0))); ev.push([tk(t),[0xFF,0x59,2,kk&255,0],-4]); } nombres.push(g.nombre);
    // la misma tecla no puede sonar dos veces a la vez
    const por=new Map(); for(const z of g.notas.sort((a,b)=>a.t-b.t||b.d-a.d)){ const p=por.get(z.n); if(p){ if(p.t===z.t) continue; if(p.t+p.d>z.t) p.d=z.t-p.t; } por.set(z.n,z); z.ok=true; }
    for(const z of g.notas){ if(!z.ok||z.d<=0) continue; const a=tk(z.t), b=Math.max(a+1,tk(z.t+z.d)-(z.d>REDONDA/32?2:0)); ev.push([a,[0x90|ch,z.n,Math.max(1,z.v)],1],[b,[0x80|ch,z.n,64],0]); total++; }
    pistas.push(pista(ev)); }
  if(!total) throw new Error('no hay ninguna nota en las pistas elegidas');
  return {bytes:new Uint8Array([0x4D,0x54,0x68,0x64,0,0,0,6,0,1,pistas.length>>8,pistas.length&255,DIV>>8,DIV&255].concat(...pistas)), notas:total, nombres};
}
// un solo PDF tal cual (cada pista en su canal)
function midi(lec, o={}){
  const r=pistasDe(lec,o); let ch=0; const ps=r.pistas.map(p=>{ if(ch===9) ch++; return {...p, nombre:p.nombre||o.nombre||'Melodía', ch:ch++%16, prog:0, tr:p.transp||0}; });
  return {...combinar([{inicio:0, meta:r.meta, pistas:ps}], o), compases:r.compases, dudosos:r.dudosos, multi:r.multi, repite:r.repite};
}
window.PartituraPDF={leer, transposicion, midi, pistasDe, combinar, instrumento, soltar, VOC, _:{buscarPentagramas,agrupar,unidos,recorte,pintarPagina,abrirPdf,montar,cortes,barrasDe,leerLetras,finCabecera}};
})();

// So: enregistraments reals (motors, neumàtics, xocs, trets, passes) amb mescla per revolucions, posició i efecte Doppler.
// Procedència i llicències (CC0) al LLEGEIX-ME.
export function sons(){
let AC=null,B={},L={},OUT=null,on=true,ok=false;const R=Math.random,F={};
F.obre=async ac=>{if(AC)return;AC=ac;OUT=AC.createDynamicsCompressor();OUT.threshold.value=-14;OUT.ratio.value=5;OUT.attack.value=.002;OUT.release.value=.18;const m=AC.createGain();m.gain.value=.9;OUT.connect(m).connect(AC.destination);F.m=m;
 try{const j=await fetch('so.json').then(r=>r.json());L=j.l;await Promise.all(Object.entries(j.d).map(async([k,v])=>{const s=atob(v),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);B[k]=await AC.decodeAudioData(u.buffer)}));ok=true}catch(e){console.warn('sons',e)}};
F.actiu=v=>{on=v;if(F.m)F.m.gain.setTargetAtTime(v?.9:0,AC.currentTime,.05)};Object.defineProperty(F,'ok',{get:()=>ok});F.B=B;
const pan=(x,y,z,ref=5)=>{const p=AC.createPanner();p.panningModel='equalpower';p.distanceModel='inverse';p.refDistance=ref;p.rolloffFactor=1.25;p.maxDistance=400;if(p.positionX){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z}else p.setPosition(x,y,z);return p};
// reprodueix una mostra; pt: posició al món
F.toca=(k,{v=1,r=1,pt=null,t=0,ref=5,lp=0}={})=>{if(!ok||!on||!B[k])return false;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=B[k];s.playbackRate.value=r;g.gain.value=v;let n=s;if(lp){const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;n=n.connect(f)}n=n.connect(g);if(pt)n=n.connect(pan(pt.x,pt.y,pt.z,ref));n.connect(OUT);s.start(AC.currentTime+t);return true};
const un=(k,n)=>k+(1+(R()*n|0));
F.oient=(c,fx,fz)=>{if(!AC)return;const l=AC.listener;if(l.positionX){const t=AC.currentTime;l.positionX.setTargetAtTime(c.x,t,.02);l.positionY.setTargetAtTime(c.y,t,.02);l.positionZ.setTargetAtTime(c.z,t,.02);l.forwardX.setTargetAtTime(fx,t,.02);l.forwardZ.setTargetAtTime(fz,t,.02);l.forwardY.value=0;l.upY.value=1;l.upX.value=l.upZ.value=0}else{l.setPosition(c.x,c.y,c.z);l.setOrientation(fx,0,fz,0,1,0)}};
// ---------- Motors: capes en bucle que es barregen segons les revolucions
const TIP={cotxe:{c:[['idle',820,.95],['run',2900,1.15]],g:[8,15,23,31,41],ral:850,tall:5600,puja:3500},moto:{c:[['fiat',1000,.8],['fiat',2300,.75],['run',3400,.5]],g:[9,16,24,32,42],ral:1250,tall:7600,puja:5200},tractor:{c:[['dies',1000,1.15],['trac',1350,.7]],g:[3.4,6.5,12],ral:780,tall:2300,puja:1900}};
const LN=Math.log;
const motor=(tip,pt,v0=1)=>{const T=TIP[tip],o=AC.createGain(),f=AC.createBiquadFilter(),t0=AC.currentTime;f.type='lowpass';f.frequency.value=900;o.gain.value=0;const C=T.c.map(([k,b,v])=>{const s=AC.createBufferSource(),g=AC.createGain();s.buffer=B[k];s.loop=true;s.loopStart=.3;s.loopEnd=.3+L[k];g.gain.value=0;s.connect(g).connect(f);s.start(t0,.3+R()*L[k]*.9);return{s,g,b,v}});let p=null;f.connect(o);if(pt){p=pan(pt.x,pt.y,pt.z,4.5);o.connect(p).connect(OUT)}else o.connect(OUT);
 const M={tip,rpm:T.ral,gas:0,mar:0,canvi:0,act(dt,vel,gas,dop=1){const v=Math.abs(vel),G=T.g;M.canvi-=dt;const de=m=>T.ral+(T.tall-T.ral)*Math.min(1.05,v/G[m]);if(M.canvi<=0){if(M.mar<G.length-1&&de(M.mar)>T.puja*(gas>.5?1.18:.9)){M.mar++;M.canvi=.3}else if(M.mar>0&&de(M.mar-1)<T.puja*.72){M.mar--;M.canvi=.25}}
  // en arrencar l'embragatge patina i el motor puja de voltes abans que les rodes
  const obj=Math.max(de(M.mar),T.ral+(gas>0&&v<4?(T.puja-T.ral)*.45*gas:0));M.rpm+=(obj-M.rpm)*Math.min(1,dt*(M.canvi>0?9:6));const ca=gas*(M.canvi>.08?.15:1);M.gas+=(ca-M.gas)*Math.min(1,dt*9);const t=AC.currentTime,jt=1+(R()-.5)*.006,w=C.map((c,i)=>{const a=C[i-1]?.b,b=C[i+1]?.b,x=M.rpm;if(x<c.b)return a?Math.max(0,LN(x/a)/LN(c.b/a)):1;return b?Math.max(0,1-LN(x/c.b)/LN(b/c.b)):1});
  C.forEach((c,i)=>{c.s.playbackRate.setTargetAtTime(Math.max(.4,Math.min(3.6,M.rpm/c.b))*dop*jt,t,.03);c.g.gain.setTargetAtTime(Math.sqrt(w[i])*c.v,t,.05)});const k=(M.rpm-T.ral)/(T.tall-T.ral);f.frequency.setTargetAtTime(700+M.gas*3800+k*4200,t,.07);o.gain.setTargetAtTime(v0*(.34+.34*M.gas+.3*k),t,.07)},
  lloc(x,y,z){if(p?.positionX){const t=AC.currentTime;p.positionX.setTargetAtTime(x,t,.04);p.positionY.setTargetAtTime(y,t,.04);p.positionZ.setTargetAtTime(z,t,.04)}},
  para(d=.25){const t=AC.currentTime;o.gain.setTargetAtTime(0,t,d/3);C.forEach(c=>{c.s.playbackRate.setTargetAtTime(.35,t,d);c.s.stop(t+d*2.5)})}};return M};
let meu=null,pati=null;
F.engega=tip=>{if(!ok||!on||meu)return;F.toca(tip=='moto'?'start2':'start',{v:.55,r:tip=='tractor'?.72:tip=='moto'?1.25:1});meu=motor(tip,null,tip=='tractor'?1.1:.85)};F.apaga=()=>{meu?.para(.35);meu=null;F.derrapa(0)};F.rpm=(dt,v,gas)=>{if(meu)meu.act(dt,v,gas)};F.meu=()=>meu;
F.derrapa=k=>{if(!ok)return;if(!pati){if(k<.05)return;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=B.skid;s.loop=true;s.loopStart=.3;s.loopEnd=.3+L.skid;g.gain.value=0;s.connect(g).connect(OUT);s.start(0,.3);pati={s,g}}pati.g.gain.setTargetAtTime(on?Math.min(.5,k*.5):0,AC.currentTime,.06);pati.s.playbackRate.setTargetAtTime(.86+.22*Math.min(1,k),AC.currentTime,.1)};
// trànsit: se senten els dos vehicles en marxa més propers, amb Doppler
const TR=[];F.transit=(dt,l,c)=>{if(!ok)return;const V=on?l.map(m=>({m,d:Math.hypot(m.x-c.x,m.z-c.z)})).filter(a=>a.d<48).sort((a,b)=>a.d-b.d).slice(0,2):[];for(const t of[...TR])if(!V.some(v=>v.m.id==t.id)){t.M.para(.3);TR.splice(TR.indexOf(t),1)}for(const{m,d}of V){let t=TR.find(t=>t.id==m.id);if(!t){t={id:m.id,M:motor(m.tip,{x:m.x,y:m.y,z:m.z},.95),d};TR.push(t)}const vr=(t.d-d)/Math.max(.004,dt);t.d=d;t.vr=(t.vr||0)+(Math.max(-30,Math.min(30,vr))-(t.vr||0))*Math.min(1,dt*5);t.M.lloc(m.x,m.y+.5,m.z);t.M.act(dt,m.v,m.v>1?.35:0,1+t.vr/340)}};
// ---------- Efectes
const GUN={pistola:['gPist',.75],revolver:['gRev',.85],escopeta:['gEsc',1],subfusell:['gSub',.6],fusell:['gFus',.75],precisio:['gPre',1],metralladora:['gMet',.8],claus:['cos0',.5]};
F.arma=k=>{const g=GUN[k];if(!g)return false;const r=F.toca(g[0],{v:g[1],r:(k=='claus'?1.5:1)*(.97+R()*.06)});if(r&&k!='claus'&&k!='revolver')F.toca(un('case',3),{v:.16,r:.9+R()*.3,t:.35+R()*.15});if(r&&(k=='escopeta'||k=='precisio'))F.toca('reload1',{v:.3,t:.42});return r};
F.esclata=(d=0)=>{const a=F.toca('boom',{v:1/(1+d/60),r:.8+R()*.15,t:d/340});F.toca('boom2',{v:1.2/(1+d/90),r:.75,t:d/340});F.toca('thun',{v:.35/(1+d/200),r:.8,t:.12+d/340,lp:1400});return a};
F.ferro=v=>{F.toca('crash'+(1+(R()*2|0)),{v:v*.35,r:1.2+R()*.3});return F.toca('metal'+(R()*3|0),{v:v*1.3,r:.75+R()*.3})};F.pedra=v=>F.toca('slam',{v:v*1.5,r:.85+R()*.35});
F.xoc=k=>F.toca('crash'+(1+(R()*2|0)),{v:.35+.65*k,r:1.05-.25*k+R()*.1});
F.pas=(ter,c=1)=>F.toca(ter=='g'?'gram'+(R()*3|0):'step'+(R()*5|0),{v:(ter=='g'?.3:.55)*c,r:.85+R()*.25});
F.caiguda=(c=1)=>{F.toca('cos'+(R()*3|0),{v:.5*c,r:.9+R()*.2});return F.pas('',1.3)};F.un=un;return F}

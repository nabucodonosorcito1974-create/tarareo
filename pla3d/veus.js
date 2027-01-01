// Veus en català: síntesi Festival Català (UPC), generades amb Piper.
let M=null,cur=null,on=0;const ld=fetch('veus.json').then(r=>r.json()).then(j=>M=j).catch(()=>{});
const play=(f,v)=>{const a=new Audio('v_'+f+'.mp3');a.volume=v;on=performance.now()+6000;a.onended=()=>on=0;a.play().catch(()=>on=0);return a};
export const VO={say(t,s=true){VO.stop();const f=M?.d[t];if(!f||!s)return false;cur=play(f,1);return true},stop(){cur?.pause();cur=null;on=0},
 amb(k,h,v){if(!M||performance.now()<on)return'';const L=M.a.filter(e=>e[0]==k&&(!/Bon dia|Bona tarda|Bona nit|esmorzat|pa,|dia més/.test(e[1])||(/Bon dia|esmorzat|pa,/.test(e[1])&&h<13&&h>5)||(/dia més/.test(e[1])&&h<19&&h>7)||(/Bona tarda/.test(e[1])&&h>=13&&h<20)||(/Bona nit/.test(e[1])&&(h>=20||h<5)))),e=L[Math.floor(Math.random()*L.length)];if(!e)return'';if(v>0)play(e[2],v);else on=performance.now()+2500;return e[1]}};

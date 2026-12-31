// Lector de tiendas para la búsqueda en vivo: baja la página de la tienda ya montada (r.jina.ai, gratuito y sin clave)
// y saca de ella cada producto con su foto, su precio y su enlace.
const Vivo=(()=>{
const PRE=/(?:€\s*\d{1,3}(?:[.\s]\d{3})*(?:[.,]\d{1,2})?|\d{1,3}(?:\.\d{3})*(?:[.,]\d{1,2})?\s*(?:€|EUR))/g;
const num=t=>{t=t.replace(/[^\d.,]/g,"");if(/[.,]\d{1,2}$/.test(t))t=t.replace(/[.,](?=\d{3})/g,"").replace(",",".");else t=t.replace(/[.,]/g,"");return+t};
const abs=(u,b)=>{try{const x=new URL(u,b);return/^https?:$/.test(x.protocol)?x.href.replace(/^http:/,"https:"):""}catch{return""}};
async function pagina(u,signal){
 for(let i=0;;i++){
  const r=await fetch("https://r.jina.ai/"+(u.includes("?")?encodeURIComponent(u):u),{signal,headers:{"X-Return-Format":"html"}});
  if(r.status===429&&i<2){await new Promise(z=>setTimeout(z,6000*(i+1)));if(signal?.aborted)throw new Error("parado");continue}
  if(!r.ok)throw Object.assign(new Error("HTTP "+r.status),{status:r.status});
  return r.text();
 }
}
function fotoDe(c,base){
 for(const i of c.querySelectorAll("img,source")){
  const g=n=>i.getAttribute(n)||"";
  const set=(g("data-srcset")||g("srcset")).split(/,\s+/).map(s=>s.trim().split(/\s+/)).filter(s=>s[0]&&!s[0].startsWith("data:")).map(([u,w])=>[u,parseInt(w)||0]).sort((a,b)=>a[1]-b[1]);
  const s=set.find(x=>x[1]>=300)||set.at(-1);
  const u=[g("data-src"),g("data-original"),g("data-home-size-image-url"),s?.[0],g("src")].find(x=>x&&!x.startsWith("data:"));
  if(!u||/\.svg|logo|icon|sprite|placeholder|blank|pixel|badge|flag|swatch|loader/i.test(u))continue;
  const a=abs(u.replace("{width}","400"),base);if(a)return[a,g("alt")];
 }
 return null;
}
function extraer(html,base){
 const d=new DOMParser().parseFromString(html,"text/html");d.querySelectorAll("script,style,noscript,header,footer,nav").forEach(x=>x.remove());
 const out=new Map(),limpia=u=>u.split("#")[0].split("?")[0];
 for(const a of d.querySelectorAll("a[href]")){
  const h=abs(a.getAttribute("href"),base);if(!h||out.has(limpia(h))||limpia(h)===limpia(base)||new URL(h).pathname.length<6)continue;
  let c=a,n=0;while(c&&c!==d.body&&n++<9&&!((c.textContent.match(PRE)||[]).length&&c.querySelector("img,source")))c=c.parentElement;
  if(!c||c===d.body||n>9||c.textContent.length>3000)continue;
  const links=new Set([...c.querySelectorAll("a[href]")].map(x=>limpia(abs(x.getAttribute("href"),base))).filter(x=>x&&x!==limpia(base)&&new URL(x).pathname.length>5));
  if((c.textContent.match(PRE)||[]).length>5||links.size>30)continue;
  const f=fotoDe(c,base);if(!f)continue;
  const P=[...new Set((c.textContent.match(PRE)||[]).map(num))].filter(x=>x>4&&x<3000);if(!P.length)continue;
  const ts=[a.getAttribute("title"),a.getAttribute("aria-label"),c.querySelector("h2,h3,h4,h5,[class*=name i],[class*=title i]")?.textContent,a.textContent,f[1]].map(x=>(x||"").replace(PRE,"").replace(/\s+/g," ").trim()).filter(x=>x.length>5&&x.length<140&&!/^(ver|añadir|comprar|favorit|wishlist|image)/i.test(x));
  if(!ts.length)continue;
  const p=P.slice(0,2);if([...out.values()].some(x=>x.foto===f[0]))continue;
  out.set(limpia(h),{titulo:ts[0],alt:f[1],precio:Math.min(...p),antes:p.length>1?Math.max(...p):0,url:limpia(h),foto:f[0]});
 }
 return[...out.values()];
}
const TIENDAS=[
{k:"parfois",n:"Parfois",marca:"Parfois",u:"https://www.parfois.com/es/es/search?q=%s"},
{k:"bimba",n:"Bimba y Lola",marca:"Bimba y Lola",u:"https://www.bimbaylola.com/es_es/search?q=%s"},
{k:"desigual",n:"Desigual",marca:"Desigual",u:"https://www.desigual.com/es_ES/search?q=%s"},
{k:"pdh",n:"Pedro del Hierro",marca:"Pedro del Hierro",u:"https://pedrodelhierro.com/es/es/search?q=%s"},
{k:"cortefiel",n:"Cortefiel",marca:"Cortefiel",u:"https://cortefiel.com/es/es/search?q=%s"},
{k:"tous",n:"Tous",marca:"Tous",u:"https://www.tous.com/es-es/search?q=%s"},
{k:"zalando",n:"Zalando",u:"https://www.zalando.es/bolsos-mujer/?q=%s"},
{k:"misako",n:"Misako",marca:"Misako",u:"https://www.misako.com/es/search?q=%s"},
{k:"amazon",n:"Amazon",u:"https://www.amazon.es/s?k=%s"},
{k:"ebay",n:"eBay",u:"https://www.ebay.es/sch/i.html?LH_ItemCondition=1000&_nkw=%s"},
{k:"abbacino",n:"Abbacino",marca:"Abbacino",u:"https://www.abbacino.es/search?type=product&q=%s"},
{k:"lonbali",n:"Lonbali",marca:"Lonbali",u:"https://lonbali.com/search?type=product&q=%s"},
{k:"hispanitas",n:"Hispanitas",marca:"Hispanitas",u:"https://www.hispanitas.com/es/search?q=%s"},
{k:"pikolinos",n:"Pikolinos",marca:"Pikolinos",u:"https://www.pikolinos.com/es/search?q=%s"},
{k:"kipling",n:"Kipling",marca:"Kipling",u:"https://www.kipling.com/es-es/search?q=%s"},
{k:"casademunt",n:"Lola Casademunt",marca:"Lola Casademunt",u:"https://www.lolacasademunt.com/es/search?q=%s"},
{k:"adolfo",n:"Adolfo Domínguez",marca:"Adolfo Domínguez",u:"https://www.adolfodominguez.com/es-es/search?q=%s"},
{k:"mdutti",n:"Massimo Dutti",marca:"Massimo Dutti",u:"https://www.massimodutti.com/es/search?q=%s"},
{k:"mango",n:"Mango",marca:"Mango",u:"https://shop.mango.com/es/es/search/mujer?q=%s"},
{k:"asos",n:"ASOS",u:"https://www.asos.com/es/search/?q=%s"},
{k:"hm",n:"H&M",u:"https://www2.hm.com/es_es/search-results.html?q=%s"},
{k:"sfera",n:"Sfera",u:"https://www.sfera.com/es/search/?s=%s"},
{k:"eci",n:"El Corte Inglés",u:"https://www.elcorteingles.es/search-nwx/1/?s=%s"},
{k:"spartoo",n:"Spartoo",u:"https://www.spartoo.es/buscar.php?search=%s"},
{k:"sarenza",n:"Sarenza",u:"https://www.sarenza.es/search?q=%s"},
{k:"inside",n:"INSIDE",marca:"INSIDE",u:"https://inside-shops.com/es/buscar?s=%s"},
{k:"kelkoo",n:"Kelkoo",u:"https://www.kelkoo.es/buscar?consulta=%s"},
{k:"idealo",n:"idealo",u:"https://www.idealo.es/resultados.html?q=%s"},
{k:"nuba",n:"Nuba Bolsos",u:"https://www.nubabolsos.com/es/buscar?controller=search&s=%s"},
{k:"zacaris",n:"Zacaris",u:"https://www.zacaris.com/buscar?search_query=%s"}
];
return{pagina,extraer,TIENDAS};
})();

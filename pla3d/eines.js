// Models propis i simplificats d'eines i armes de joc. Apunten cap a -Z; l'origen és on s'agafen.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const X=Math.PI/2;
export const obra=()=>{const L=[],fin=(g,c,x,y,z,a=0,b=0,d=0)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const C=new THREE.Color(c),n=g.attributes.position.count,k=new Float32Array(n*3);for(let i=0;i<n;i++)k.set([C.r,C.g,C.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(k,3));g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(a,b,d)),new THREE.Vector3(1,1,1)));L.push(g)};
 return{b:(w,h,d,x,y,z,c,...r)=>fin(new THREE.BoxGeometry(w,h,d),c,x,y,z,...r),c:(r0,r1,l,x,y,z,c,...r)=>fin(new THREE.CylinderGeometry(r0,r1,l,14).rotateX(-X),c,x,y,z,...r),o:(r,t,x,y,z,c,...q)=>fin(new THREE.TorusGeometry(r,t,8,22),c,x,y,z,...q),s:(r,x,y,z,c,sx=1,sy=1,sz=1)=>fin(new THREE.SphereGeometry(r,14,10).scale(sx,sy,sz),c,x,y,z),f:()=>mergeGeometries(L)}};
// z: secció; n: nom; d: dany a cotxes; h: radi de forat; e: dany a edificis; c: cadència; t: tipus (cop, tret, coet); ma: posició de la mà esquerra
export const EI={
 aixada:{z:0,n:'Aixada',t:'cop',d:1,h:.25,e:.1,c:.82},
 forca:{z:0,n:'Forca',t:'cop',d:1,h:.2,e:.08,c:.74},
 destral:{z:0,n:'Destral',t:'cop',d:1.3,h:.3,e:.14,c:.78},
 dalla:{z:0,n:'Dalla',t:'cop',d:1,h:.25,e:.08,c:.9},
 pala:{z:0,n:'Pala',t:'cop',d:1,h:.25,e:.1,c:.78},
 motosega:{z:0,n:'Motosega',t:'cop',d:.5,h:.22,e:.06,c:.12,so:1,ma:[-.02,.17,-.185]},
 maca:{z:1,n:'Maça de 5 kg',t:'cop',d:1.8,h:.5,e:.45,c:1.02},
 demolidor:{z:1,n:'Martell demolidor',t:'cop',d:.6,h:.42,e:.22,c:.14,so:1,ma:[-.17,.055,-.43]},
 radial:{z:1,n:'Radial de 230',t:'cop',d:.45,h:.2,e:.07,c:.12,so:1,ma:[-.12,.022,-.3]},
 trepant:{z:1,n:'Trepant percutor',t:'cop',d:.3,h:.14,e:.04,c:.14,so:1,ma:[-.03,-.04,.02]},
 claus:{z:1,n:'Pistola de claus',t:'tret',d:.12,h:.05,e:.01,c:.16,bo:[.05,-.28]},
 serra:{z:1,n:'Serra circular',t:'cop',d:.4,h:.2,e:.05,c:.14,so:1,ma:[.016,.1,-.235]},
 pistola:{z:2,n:'Pistola 9 mm',t:'tret',d:.25,h:.06,e:.01,c:.25,ma:[-.02,-.02,.02],bo:[.054,-.185]},
 revolver:{z:2,n:'Revòlver .357',t:'tret',d:.45,h:.08,e:.015,c:.5,ma:[-.02,-.02,.02],bo:[.07,-.255]},
 escopeta:{z:2,n:'Escopeta de caça',t:'tret',d:1,h:.3,e:.05,c:.8,pf:7,ma:[0,.01,-.35],bo:[.07,-.8]},
 subfusell:{z:2,n:'Subfusell',t:'tret',d:.2,h:.05,e:.01,c:.07,au:1,ma:[0,.03,-.17],bo:[.07,-.33]},
 fusell:{z:2,n:'Fusell d’assalt',t:'tret',d:.35,h:.07,e:.02,c:.1,au:1,ma:[0,.06,-.34],bo:[.1,-.65]},
 precisio:{z:2,n:'Rifle de precisió',t:'tret',d:1.4,h:.1,e:.04,c:1.1,ma:[0,.03,-.37],bo:[.125,-.84]},
 metralladora:{z:2,n:'Metralladora',t:'tret',d:.45,h:.1,e:.03,c:.07,au:1,ma:[0,.05,-.42],bo:[.12,-.85]},
 granades:{z:2,n:'Llançagranades',t:'coet',d:3.5,h:1.1,e:1.1,c:.9,v:34,g:9.8,ma:[0,.04,-.31],bo:[.15,-.52]},
 bazooka:{z:2,n:'Bazooka',t:'coet',d:6,h:2,e:3,c:2.2,v:62,g:0,esp:1,ma:[0,-.03,-.26],bo:[.08,-.82]},
 rpg:{z:2,n:'Llançacoets RPG',t:'coet',d:6,h:1.8,e:2.6,c:2.3,v:78,g:0,esp:1,ma:[0,0,-.15],bo:[.1,-.78]},
 javelin:{z:2,n:'Javelin',t:'coet',d:9,h:2.8,e:6,c:4,v:58,g:0,dalt:1,esp:1,ma:[-.265,0,-.06],bo:[.09,-.6]}};
export const matE=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.25});

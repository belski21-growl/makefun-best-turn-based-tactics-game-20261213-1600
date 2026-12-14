// 3D unit builders: armored specialists, machine foes, NEXUS CORE.
// Layered armor, human proportions, distinct silhouettes per kind.
import * as THREE from '../vendor/three.module.min.js';

const M=(c,r=0.55,m=0.65,e=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,
 emissive:e?c:0x000000,emissiveIntensity:e});
const glow=(c,i=1.6)=>new THREE.MeshStandardMaterial({color:c,roughness:0.3,metalness:0.1,
 emissive:c,emissiveIntensity:i});
function mesh(geo,mat,x=0,y=0,z=0){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);
 o.castShadow=true;o.receiveShadow=true;return o;}
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
const cyl=(r0,r1,h,s=14)=>new THREE.CylinderGeometry(r0,r1,h,s);
const sph=(r,s=18)=>new THREE.SphereGeometry(r,s,Math.max(10,s-4));
const cap=(r,l)=>new THREE.CapsuleGeometry(r,l,5,12);
function limb(mat,r,len,x,y,z,rz=0,rx=0){const o=mesh(cap(r,len),mat,x,y,z);o.rotation.z=rz;o.rotation.x=rx;return o;}

// ---- humanoid specialist, ~1.55 units tall on a 1-unit tile ----
function humanoid(u){
 const g=new THREE.Group();
 const acc=new THREE.Color(u.color),visor=u.kind==='scout'?0x52ffb8:0x7ee7ff;
 const armor=M(0xc7d9ea,0.38,0.75,0.12),dark=M(0x3d5268,0.55,0.7),joint=M(0x18222e,0.75,0.5);
 const accM=M(acc,0.4,0.6,0.35),visorM=glow(visor,2.2);
 const bulk=u.kind==='vanguard'?1.22:u.kind==='scout'?0.86:1;
 // legs: thigh, shin guard, boot
 for(const s of[-1,1]){
  g.add(limb(dark,0.085*bulk,0.26,s*0.13,0.52,0,s*0.06));
  const shin=mesh(box(0.17*bulk,0.42,0.2),armor,s*0.15,0.24,0.02);shin.rotation.x=0.06;g.add(shin);
  g.add(mesh(box(0.19*bulk,0.09,0.34),dark,s*0.15,0.045,0.07));           // boot
  g.add(mesh(sph(0.085),accM,s*0.15,0.47,0.11));                          // knee light
 }
 g.add(mesh(box(0.4*bulk,0.2,0.28),dark,0,0.74,0));                        // pelvis
 // torso: tapered chest, layered plates, glowing core
 const chest=mesh(cyl(0.24*bulk,0.17*bulk,0.52,10),armor,0,1.08,0);chest.scale.z=0.72;g.add(chest);
 const plate=mesh(box(0.42*bulk,0.34,0.1),accM,0,1.14,0.15);plate.rotation.x=-0.1;g.add(plate);
 g.add(mesh(box(0.34*bulk,0.1,0.08),dark,0,0.9,0.15));
 g.add(mesh(sph(0.07),glow(0xeafcff,2.4),0,1.16,0.22));                    // chest core
 for(const s of[-1,1]){                                                    // pauldrons, 2 layers
  const p=mesh(sph(0.19*bulk),armor,s*0.34*bulk,1.32,0);p.scale.set(1,0.78,1);g.add(p);
  const p2=mesh(sph(0.15*bulk),accM,s*0.36*bulk,1.4,0);p2.scale.set(1,0.6,1);g.add(p2);
  g.add(limb(dark,0.075*bulk,0.24,s*0.4*bulk,1.06,0.02,s*0.16));         // upper arm
  g.add(limb(armor,0.07*bulk,0.22,s*0.45*bulk,0.78,0.1,s*0.1,-0.5));     // forearm forward
  g.add(mesh(sph(0.075),joint,s*0.47*bulk,0.64,0.2));                     // hand
 }
 // helmet: dome, face plate, glowing visor slit, crest
 const helm=mesh(sph(0.19),armor,0,1.56,0);helm.scale.set(0.92,1.05,0.98);g.add(helm);
 g.add(mesh(box(0.26,0.2,0.08),dark,0,1.5,0.14));
 g.add(mesh(box(0.24,0.055,0.03),visorM,0,1.56,0.19));
 g.add(mesh(box(0.05,0.12,0.3),accM,0,1.74,-0.02));
 g.add(mesh(cyl(0.09,0.11,0.12),joint,0,1.36,0));                          // neck ring
 // signature gear
 if(u.kind==='vanguard'){
  const sh=mesh(box(0.62,0.95,0.07),M(0x1d5f86,0.35,0.7,0.25),-0.42,0.78,0.34);sh.rotation.y=0.25;g.add(sh);
  const rim=mesh(box(0.66,0.08,0.09),glow(0x54e0ff,1.4),-0.42,1.28,0.34);rim.rotation.y=0.25;g.add(rim);
  g.add(mesh(sph(0.09),glow(0xdffaff,2),-0.42,0.82,0.4));
  const gun=mesh(box(0.09,0.13,0.55),dark,0.47,0.72,0.38);g.add(gun);
 }
 if(u.kind==='scout'){
  const ant=mesh(cyl(0.012,0.012,0.5),dark,0.16,1.9,-0.05);ant.rotation.z=-0.25;g.add(ant);
  g.add(mesh(sph(0.04),glow(0x52ffb8,2.4),0.22,2.13,-0.05));
  g.add(mesh(box(0.3,0.42,0.14),dark,0,1.12,-0.24));                      // slim pack
  const carbine=mesh(box(0.07,0.11,0.62),dark,0.3,0.86,0.34);carbine.rotation.x=0.12;g.add(carbine);
  g.add(mesh(box(0.05,0.05,0.2),glow(0x52ffb8,1.8),0.3,0.9,0.68));
 }
 if(u.kind==='engineer'){
  g.add(mesh(box(0.42,0.56,0.2),dark,0,1.14,-0.27));                      // tech backpack
  for(const dy of[-0.14,0.12])g.add(mesh(sph(0.055),glow(0x37e0ff,2.2),0,1.14+dy,-0.39));
  const ring=mesh(new THREE.TorusGeometry(0.16,0.025,10,28),glow(0x37e0ff,2),0.5,0.72,0.3);
  ring.rotation.x=1.1;g.add(ring);                                         // hijack gauntlet ring
  const tool=mesh(box(0.07,0.1,0.5),dark,-0.42,0.8,0.32);g.add(tool);
 }
 if(u.kind==='marksman'){
  const rifle=mesh(box(0.07,0.1,1.05),dark,0.34,1.02,0.42);rifle.rotation.x=-0.06;g.add(rifle);
  g.add(mesh(cyl(0.035,0.035,0.22),dark,0.34,1.14,0.4)).children;
  const scope=mesh(cyl(0.04,0.04,0.24),joint,0.34,1.15,0.42);scope.rotation.x=Math.PI/2;g.add(scope);
  g.add(mesh(sph(0.035),glow(0xffd166,2.4),0.34,1.15,0.55));
  g.add(mesh(box(0.36,0.4,0.13),M(0x4a4232,0.7,0.4),0,1.1,-0.24));
 }
 return g;
}

// ---- machine foes: no humanoid copies ----
function striker(){
 const g=new THREE.Group(),body=M(0x5c4048,0.5,0.8),red=M(0xff5a4e,0.4,0.6,0.4);
 const torso=mesh(cyl(0.16,0.3,0.62,8),body,0,0.86,0);torso.rotation.x=0.35;g.add(torso);
 g.add(mesh(sph(0.17),body,0,1.22,0.18));
 g.add(mesh(box(0.2,0.05,0.04),glow(0xff2e2e,2.6),0,1.24,0.34));
 for(const s of[-1,1]){
  g.add(limb(body,0.06,0.4,s*0.24,0.42,0.08,s*0.35,0.3));
  g.add(limb(body,0.06,0.4,s*0.24,0.42,-0.18,s*0.35,-0.3));
  const blade=mesh(box(0.03,0.72,0.16),red,s*0.46,0.86,0.3);blade.rotation.x=0.7;blade.rotation.z=s*0.3;g.add(blade);
  const spike=mesh(new THREE.ConeGeometry(0.07,0.4,8),red,s*0.18,1.32,-0.1);spike.rotation.x=-0.6;g.add(spike);
 }
 g.add(mesh(sph(0.09),glow(0xff5a4e,2.2),0,0.92,0.24));
 return g;
}
function sentinel(){
 const g=new THREE.Group(),body=M(0x6e4c42,0.45,0.85),org=M(0xff8a5c,0.4,0.6,0.35);
 g.add(mesh(cyl(0.42,0.5,0.22,8),body,0,0.12,0));
 for(let i=0;i<4;i++){const a=i*Math.PI/2+0.4;
  g.add(limb(body,0.07,0.3,Math.cos(a)*0.36,0.34,Math.sin(a)*0.36,Math.cos(a)*0.5,Math.sin(a)*0.5));}
 const hull=mesh(box(0.66,0.72,0.5),body,0,0.86,0);g.add(hull);
 g.add(mesh(box(0.72,0.16,0.56),org,0,1.26,0));
 g.add(mesh(box(0.3,0.06,0.04),glow(0xffb35c,2.4),0,1.02,0.27));
 const ring=mesh(new THREE.TorusGeometry(0.52,0.03,10,36),glow(0xff8a5c,1.5),0,0.9,0);
 ring.rotation.x=Math.PI/2;g.add(ring);                                   // shield ring
 for(const s of[-1,1])g.add(mesh(cyl(0.05,0.05,0.55),body,s*0.42,0.95,0.3)).children;
 for(const s of[-1,1]){const gun=mesh(cyl(0.045,0.045,0.55),body,s*0.42,0.95,0.32);
  gun.rotation.x=Math.PI/2;g.add(gun);}
 return g;
}
function artillery(){
 const g=new THREE.Group(),body=M(0x5c3850,0.5,0.8),pink=M(0xff3d7e,0.4,0.6,0.4);
 g.add(mesh(box(0.78,0.24,0.9),body,0,0.14,0));
 for(const s of[-1,1]){const tr=mesh(box(0.2,0.3,0.96),M(0x241a26,0.8,0.5),s*0.36,0.16,0);g.add(tr);}
 const tur=mesh(cyl(0.34,0.42,0.4,8),body,0,0.48,0);g.add(tur);
 for(const s of[-1,1]){const tube=mesh(cyl(0.09,0.11,0.95),pink,s*0.17,1.0,0.1);
  tube.rotation.x=-0.85;g.add(tube);
  g.add(mesh(sph(0.1),glow(0xff3d7e,2),s*0.17,1.34,0.42));}
 g.add(mesh(box(0.34,0.3,0.3),body,0,0.72,-0.3));
 g.add(mesh(box(0.2,0.05,0.04),glow(0xff3d7e,2.6),0,0.78,0.28));
 return g;
}
function commander(){
 const g=new THREE.Group(),body=M(0x4e3870,0.45,0.85),pur=M(0xc44dff,0.4,0.6,0.45);
 g.add(mesh(cyl(0.14,0.34,0.95,8),body,0,0.55,0));
 const chest=mesh(box(0.56,0.5,0.4),body,0,1.22,0);g.add(chest);
 g.add(mesh(sph(0.2),body,0,1.66,0));
 g.add(mesh(box(0.26,0.06,0.04),glow(0xe08aff,2.8),0,1.68,0.18));
 for(const s of[-1,1]){
  const p=mesh(sph(0.2),pur,s*0.4,1.44,0);p.scale.set(1,0.7,1);g.add(p);
  g.add(limb(body,0.07,0.42,s*0.48,1.0,0.05,s*0.22));
  const ant=mesh(cyl(0.014,0.014,0.85),body,s*0.24,2.1,-0.08);ant.rotation.z=s*-0.35;g.add(ant);
  g.add(mesh(sph(0.05),glow(0xc44dff,2.6),s*0.38,2.5,-0.08));
 }
 g.add(mesh(sph(0.11),glow(0xc44dff,2.6),0,1.26,0.24));
 const halo=mesh(new THREE.TorusGeometry(0.42,0.022,10,40),glow(0xc44dff,1.8),0,1.95,0);
 halo.rotation.x=Math.PI/2.4;g.add(halo);
 return g;
}
function core(){
 const g=new THREE.Group(),body=M(0x2a1226,0.4,0.9),pink=M(0xff2e63,0.35,0.6,0.5);
 g.add(mesh(cyl(0.55,0.75,0.35,8),body,0,0.18,0));
 const pillar=mesh(cyl(0.3,0.45,1.5,8),body,0,1.1,0);g.add(pillar);
 const eye=mesh(sph(0.42,26),glow(0xff2e63,1.9),0,2.15,0);g.add(eye);
 g.add(mesh(sph(0.2,20),glow(0xffffff,2.4),0,2.15,0.3));
 for(let i=0;i<3;i++){const ring=mesh(new THREE.TorusGeometry(0.72+i*0.22,0.035,10,48),
   i===1?glow(0x54e0ff,1.6):pink,0,2.15,0);
  ring.rotation.x=Math.PI/2+i*0.42;ring.rotation.y=i*0.7;ring.name='coreRing'+i;g.add(ring);}
 for(let i=0;i<6;i++){const a=i*Math.PI/3;
  const fin=mesh(box(0.08,0.9,0.3),body,Math.cos(a)*0.62,0.75,Math.sin(a)*0.62);
  fin.rotation.y=-a;fin.rotation.z=Math.cos(a)*0.25;g.add(fin);}
 return g;
}
export function buildUnit(u){
 const g=u.side==='player'?humanoid(u)
  :u.kind==='striker'?striker():u.kind==='sentinel'?sentinel()
  :u.kind==='artillery'?artillery():u.kind==='commander'?commander():core();
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 return g;
}
export function ghostOf(kind,color){
 const src=buildUnit({side:'player',kind,color});
 const mat=new THREE.MeshStandardMaterial({color:0x7ee7ff,transparent:true,opacity:0.42,
  emissive:0x37b6ff,emissiveIntensity:1.1,roughness:0.2,metalness:0,depthWrite:false});
 src.traverse(o=>{if(o.isMesh){o.material=mat;o.castShadow=false;}});
 return src;
}
export {M,glow,mesh,box,cyl,sph};

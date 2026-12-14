// 3D unit builders: layered-armor specialists, detailed machine foes,
// NEXUS CORE. Human proportions, many parts, distinct silhouettes.
import * as THREE from '../vendor/three.module.min.js';

const M=(c,r=0.5,m=0.75,e=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,
 emissive:e?c:0x000000,emissiveIntensity:e});
const glow=(c,i=1.8)=>new THREE.MeshStandardMaterial({color:c,roughness:0.25,metalness:0.1,
 emissive:c,emissiveIntensity:i});
function mesh(geo,mat,x=0,y=0,z=0){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);
 o.castShadow=true;o.receiveShadow=true;return o;}
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
const cyl=(r0,r1,h,s=16)=>new THREE.CylinderGeometry(r0,r1,h,s);
const sph=(r,s=20)=>new THREE.SphereGeometry(r,s,Math.max(12,s-6));
const cap=(r,l)=>new THREE.CapsuleGeometry(r,l,6,14);
function limb(mat,r,len,x,y,z,rz=0,rx=0){const o=mesh(cap(r,len),mat,x,y,z);o.rotation.z=rz;o.rotation.x=rx;return o;}
function plate(mat,w,h,d,x,y,z,rx=0,ry=0,rz=0){const o=mesh(box(w,h,d),mat,x,y,z);
 o.rotation.set(rx,ry,rz);return o;}

// ---- specialist: layered armor, ~1.7 units tall ----
function humanoid(u){
 const g=new THREE.Group();
 const acc=new THREE.Color(u.color),visor=u.kind==='scout'?0x52ffb8:0x7ee7ff;
 const armor=M(0x2e3a4a,0.34,0.88),armor2=M(acc.clone().multiplyScalar(0.42),0.32,0.85,0.14),
  dark=M(0x1c2531,0.5,0.8),joint=M(0x121a24,0.7,0.6),accM=M(acc.clone().multiplyScalar(0.8),0.3,0.75,0.4),
  visorM=glow(visor,3),trim=glow(0xff9a3d,1.6);
 const bulk=u.kind==='vanguard'?1.28:u.kind==='scout'?0.84:1;
 for(const s of[-1,1]){ // legs: thigh armor, knee, shin plate, boot, toe
  g.add(limb(dark,0.09*bulk,0.24,s*0.14,0.56,0,s*0.05));
  g.add(plate(armor,0.19*bulk,0.3,0.22,s*0.15,0.58,0.05,0.08));
  g.add(mesh(sph(0.095*bulk),accM,s*0.16,0.42,0.1));
  g.add(plate(armor2,0.18*bulk,0.4,0.2,s*0.16,0.22,0.03,0.05));
  g.add(plate(trim,0.05,0.3,0.03,s*0.16,0.24,0.14));
  g.add(plate(dark,0.2*bulk,0.1,0.36,s*0.16,0.05,0.08));
  g.add(plate(accM,0.2*bulk,0.05,0.12,s*0.16,0.1,0.22));
 }
 g.add(plate(dark,0.42*bulk,0.22,0.3,0,0.8,0));                       // pelvis
 g.add(plate(accM,0.3*bulk,0.09,0.06,0,0.82,0.16));                   // belt light
 const chest=mesh(cyl(0.27*bulk,0.18*bulk,0.56,12),armor,0,1.16,0);chest.scale.z=0.74;g.add(chest);
 g.add(plate(accM,0.46*bulk,0.38,0.1,0,1.22,0.16,-0.1));              // chest plate
 g.add(plate(armor2,0.4*bulk,0.14,0.09,0,0.98,0.16,-0.06));           // ab plate
 g.add(mesh(sph(0.075),glow(0x7ee7ff,3),0,1.24,0.23));              // core
 g.add(plate(trim,0.3*bulk,0.035,0.03,0,1.38,0.2));
 for(const s of[-1,1]){ // pauldrons 3 layers, arms, gauntlets
  const p=mesh(sph(0.21*bulk),armor,s*0.37*bulk,1.42,0);p.scale.set(1.05,0.8,1.05);g.add(p);
  const p2=mesh(sph(0.17*bulk),accM,s*0.39*bulk,1.5,0);p2.scale.set(1,0.62,1);g.add(p2);
  g.add(plate(trim,0.2*bulk,0.04,0.24,s*0.4*bulk,1.34,0));
  g.add(limb(dark,0.08*bulk,0.22,s*0.43*bulk,1.14,0.02,s*0.14));
  g.add(plate(armor2,0.16*bulk,0.3,0.18,s*0.47*bulk,0.86,0.12,-0.45,0,s*0.08));
  g.add(mesh(sph(0.08),joint,s*0.49*bulk,0.7,0.24));
 }
 // helmet: dome, brow, face plate, visor, jaw, crest, side pods
 const helm=mesh(sph(0.2),armor,0,1.66,0);helm.scale.set(0.94,1.06,1);g.add(helm);
 g.add(plate(dark,0.3,0.09,0.1,0,1.74,0.13,-0.15));
 g.add(plate(dark,0.27,0.22,0.09,0,1.58,0.15));
 g.add(plate(visorM,0.25,0.06,0.035,0,1.66,0.21));
 g.add(plate(armor2,0.2,0.09,0.08,0,1.47,0.15));
 g.add(plate(accM,0.055,0.14,0.34,0,1.86,-0.02));
 for(const s of[-1,1])g.add(mesh(cyl(0.055,0.055,0.07),accM,s*0.19,1.62,0)).children;
 for(const s of[-1,1]){const pod=mesh(cyl(0.055,0.055,0.08),accM,s*0.19,1.62,0);
  pod.rotation.z=Math.PI/2;g.add(pod);}
 g.add(mesh(cyl(0.1,0.12,0.13),joint,0,1.44,0));
 if(u.kind==='vanguard'){
  const sh=plate(M(0x1d6f9e,0.3,0.8,0.3),0.68,1.05,0.08,-0.46,0.82,0.36,0,0.25);
  g.add(sh);g.add(plate(glow(0x54e0ff,1.8),0.72,0.09,0.1,-0.46,1.38,0.36,0,0.25));
  g.add(plate(glow(0x54e0ff,1.2),0.09,0.9,0.1,-0.46,0.82,0.38,0,0.25));
  g.add(mesh(sph(0.1),glow(0xdffaff,2.4),-0.46,0.88,0.44));
  g.add(plate(dark,0.14,0.2,0.9,0.52,0.82,0.5));
  g.add(plate(trim,0.05,0.05,0.3,0.5,0.84,0.62));
 }
 if(u.kind==='scout'){
  const ant=mesh(cyl(0.013,0.013,0.55),dark,0.17,2.0,-0.05);ant.rotation.z=-0.25;g.add(ant);
  g.add(mesh(sph(0.045),glow(0x52ffb8,2.8),0.24,2.26,-0.05));
  g.add(plate(dark,0.32,0.46,0.15,0,1.2,-0.26));
  g.add(plate(glow(0x52ffb8,1.6),0.2,0.06,0.04,0,1.34,-0.35));
  const car=plate(dark,0.12,0.17,0.95,0.34,0.98,0.46,0.12);g.add(car);
  g.add(plate(glow(0x52ffb8,2),0.05,0.05,0.24,0.32,0.98,0.74));
 }
 if(u.kind==='engineer'){
  g.add(plate(dark,0.46,0.62,0.22,0,1.22,-0.29));
  g.add(plate(armor2,0.38,0.2,0.06,0,1.42,-0.41));
  for(const dy of[-0.16,0.1])g.add(mesh(sph(0.06),glow(0x37e0ff,2.6),0,1.22+dy,-0.42));
  const ring=mesh(new THREE.TorusGeometry(0.18,0.028,10,32),glow(0x37e0ff,2.4),0.53,0.78,0.34);
  ring.rotation.x=1.1;g.add(ring);
  const ring2=mesh(new THREE.TorusGeometry(0.12,0.02,10,28),glow(0xaef4ff,2),0.53,0.78,0.34);
  ring2.rotation.x=1.1;ring2.rotation.y=0.7;g.add(ring2);
  g.add(plate(dark,0.12,0.16,0.8,-0.47,0.9,0.44));
 }
 if(u.kind==='marksman'){
  g.add(plate(dark,0.13,0.18,1.55,0.38,1.12,0.58,-0.05));
  g.add(plate(accM,0.09,0.16,0.3,0.36,1.02,0.2));
  const scope=mesh(cyl(0.045,0.045,0.28),joint,0.36,1.23,0.46);scope.rotation.x=Math.PI/2;g.add(scope);
  g.add(mesh(sph(0.04),glow(0xffd166,2.8),0.36,1.23,0.62));
  g.add(plate(M(0x5a4c34,0.65,0.5),0.38,0.44,0.14,0,1.18,-0.26));
  g.add(plate(glow(0xffd166,1.4),0.24,0.05,0.04,0,1.32,-0.34));
 }
 return g;
}

function striker(){
 const g=new THREE.Group(),body=M(0x232830,0.36,0.9),dark=M(0x14181f,0.55,0.8),
  red=M(0xd63a30,0.35,0.65,0.45);
 const torso=mesh(cyl(0.18,0.34,0.7,10),body,0,0.94,0);torso.rotation.x=0.38;g.add(torso);
 g.add(plate(red,0.4,0.3,0.1,0,1.06,0.2,0.38));
 g.add(mesh(sph(0.19),body,0,1.34,0.22));
 g.add(plate(glow(0xff2e2e,3),0.24,0.06,0.04,0,1.37,0.4));
 g.add(plate(dark,0.2,0.12,0.16,0,1.22,0.34,0.3));
 for(const s of[-1,1]){
  g.add(limb(dark,0.065,0.42,s*0.27,0.46,0.1,s*0.38,0.32));
  g.add(limb(dark,0.065,0.42,s*0.27,0.46,-0.2,s*0.38,-0.32));
  g.add(plate(body,0.16,0.34,0.2,s*0.34,0.2,0.16,0.3));
  const blade=plate(red,0.035,0.85,0.18,s*0.52,0.95,0.34,0.7,0,s*0.3);g.add(blade);
  g.add(plate(glow(0xff8a7a,2),0.02,0.7,0.04,s*0.52,0.98,0.44,0.7,0,s*0.3));
  const spike=mesh(new THREE.ConeGeometry(0.08,0.46,8),red,s*0.2,1.46,-0.12);
  spike.rotation.x=-0.6;g.add(spike);
  const p=mesh(sph(0.17),body,s*0.34,1.24,0.06);p.scale.set(1,0.75,1);g.add(p);
 }
 g.add(mesh(sph(0.1),glow(0xff5a4e,2.6),0,1.0,0.3));
 return g;
}
function sentinel(){
 const g=new THREE.Group(),body=M(0x272b33,0.36,0.92),dark=M(0x171b22,0.55,0.8),
  org=M(0xe07a3d,0.35,0.65,0.4);
 g.add(mesh(cyl(0.46,0.56,0.24,10),dark,0,0.13,0));
 g.add(mesh(new THREE.TorusGeometry(0.52,0.04,10,36),org,0,0.26,0)).children;
 const base=mesh(new THREE.TorusGeometry(0.52,0.04,10,36),org,0,0.26,0);
 base.rotation.x=Math.PI/2;g.add(base);
 for(let i=0;i<4;i++){const a=i*Math.PI/2+0.4;
  g.add(limb(dark,0.075,0.32,Math.cos(a)*0.4,0.38,Math.sin(a)*0.4,Math.cos(a)*0.5,Math.sin(a)*0.5));}
 g.add(plate(body,0.72,0.78,0.56,0,0.94,0));
 g.add(plate(org,0.78,0.12,0.62,0,1.36,0));
 g.add(plate(body,0.6,0.3,0.5,0,1.52,0));
 g.add(plate(dark,0.5,0.34,0.08,0,1.02,0.3));
 g.add(plate(glow(0xffb35c,2.8),0.36,0.07,0.04,0,1.1,0.35));
 g.add(mesh(sph(0.09),glow(0xffd166,2.6),0,0.86,0.34));
 const ring=mesh(new THREE.TorusGeometry(0.58,0.033,10,40),glow(0xff8a5c,1.8),0,0.98,0);
 ring.rotation.x=Math.PI/2;g.add(ring);
 for(const s of[-1,1]){const gun=mesh(cyl(0.05,0.06,0.62),dark,s*0.46,1.04,0.36);
  gun.rotation.x=Math.PI/2;g.add(gun);
  g.add(mesh(sph(0.055),glow(0xffb35c,2.2),s*0.46,1.04,0.68));
  g.add(plate(body,0.14,0.5,0.4,s*0.44,0.8,0));}
 return g;
}
function artillery(){
 const g=new THREE.Group(),body=M(0x211f2a,0.38,0.9),dark=M(0x131118,0.6,0.75),
  pink=M(0x8e2a52,0.4,0.7,0.3);
 g.add(plate(body,0.84,0.26,0.98,0,0.16,0));
 for(const s of[-1,1]){g.add(plate(dark,0.22,0.34,1.04,s*0.4,0.18,0));
  for(let i=0;i<4;i++){const w=mesh(cyl(0.11,0.11,0.06,14),M(0x4a3444,0.5,0.8),s*0.52,0.13,-0.36+i*0.24);
   w.rotation.z=Math.PI/2;g.add(w);}}
 g.add(mesh(cyl(0.38,0.46,0.44,10),body,0,0.54,0));
 g.add(plate(pink,0.6,0.14,0.5,0,0.8,-0.08));
 for(const s of[-1,1]){const tube=mesh(cyl(0.11,0.14,1.2,14),dark,s*0.19,1.12,0.12);
  tube.rotation.x=-0.85;g.add(tube);
  const muzzle=mesh(cyl(0.13,0.13,0.16,14),dark,s*0.19,1.5,0.5);muzzle.rotation.x=-0.85;g.add(muzzle);
  g.add(mesh(sph(0.11),glow(0xff3d7e,2.4),s*0.19,1.56,0.55));}
 g.add(plate(body,0.38,0.34,0.34,0,0.8,-0.34));
 g.add(plate(glow(0xff3d7e,3),0.24,0.06,0.04,0,0.86,0.3));
 const ant=mesh(cyl(0.014,0.014,0.7),dark,0.3,1.2,-0.4);ant.rotation.z=-0.2;g.add(ant);
 g.add(mesh(sph(0.045),glow(0xff3d7e,2.6),0.37,1.54,-0.4));
 return g;
}
function commander(){
 const g=new THREE.Group(),body=M(0x1e1c2e,0.36,0.92),dark=M(0x12101e,0.55,0.8),
  pur=M(0x7a34b8,0.38,0.7,0.4);
 g.add(mesh(cyl(0.16,0.38,1.05,10),body,0,0.6,0));
 g.add(mesh(new THREE.TorusGeometry(0.34,0.035,10,32),pur,0,0.32,0)).children;
 const skirt=mesh(new THREE.TorusGeometry(0.34,0.035,10,32),pur,0,0.32,0);
 skirt.rotation.x=Math.PI/2;g.add(skirt);
 g.add(plate(body,0.62,0.56,0.44,0,1.34,0));
 g.add(plate(pur,0.5,0.36,0.09,0,1.38,0.24,-0.08));
 g.add(mesh(sph(0.22),body,0,1.82,0));
 g.add(plate(dark,0.3,0.2,0.1,0,1.78,0.16));
 g.add(plate(glow(0xe08aff,3.2),0.3,0.07,0.04,0,1.84,0.22));
 g.add(plate(pur,0.06,0.2,0.36,0,2.04,-0.02));
 for(const s of[-1,1]){
  const p=mesh(sph(0.23),pur,s*0.45,1.58,0);p.scale.set(1.05,0.72,1.05);g.add(p);
  g.add(limb(dark,0.075,0.46,s*0.54,1.1,0.06,s*0.22));
  g.add(mesh(sph(0.085),dark,s*0.62,0.82,0.14));
  const ant=mesh(cyl(0.015,0.015,0.95),dark,s*0.27,2.3,-0.09);ant.rotation.z=s*-0.35;g.add(ant);
  g.add(mesh(sph(0.055),glow(0xc44dff,3),s*0.43,2.74,-0.09));
 }
 g.add(mesh(sph(0.125),glow(0xc44dff,3),0,1.38,0.3));
 const halo=mesh(new THREE.TorusGeometry(0.46,0.025,10,44),glow(0xc44dff,2.2),0,2.14,0);
 halo.rotation.x=Math.PI/2.4;g.add(halo);
 return g;
}
function core(){
 const g=new THREE.Group(),body=M(0x241e30,0.36,0.92),dark=M(0x151020,0.55,0.85),
  pink=M(0xff2e63,0.32,0.65,0.6);
 g.add(mesh(cyl(0.6,0.82,0.38,10),dark,0,0.2,0));
 const base=mesh(new THREE.TorusGeometry(0.72,0.045,10,40),pink,0,0.42,0);
 base.rotation.x=Math.PI/2;g.add(base);
 g.add(mesh(cyl(0.32,0.5,1.6,10),body,0,1.2,0));
 for(let i=0;i<4;i++){const a=i*Math.PI/2+0.4;
  g.add(plate(pink,0.09,1.2,0.09,Math.cos(a)*0.4,1.15,Math.sin(a)*0.4));}
 g.add(mesh(sph(0.46,28),glow(0xff2e63,2.1),0,2.34,0));
 g.add(mesh(sph(0.22,22),glow(0xffffff,2.8),0,2.34,0.34));
 g.add(plate(dark,0.7,0.16,0.5,0,2.86,0));
 for(let i=0;i<3;i++){const ring=mesh(new THREE.TorusGeometry(0.78+i*0.24,0.038,10,52),
   i===1?glow(0x54e0ff,1.9):pink,0,2.34,0);
  ring.rotation.x=Math.PI/2+i*0.42;ring.rotation.y=i*0.7;ring.name='coreRing'+i;g.add(ring);}
 for(let i=0;i<6;i++){const a=i*Math.PI/3;
  const fin=plate(body,0.09,1.0,0.34,Math.cos(a)*0.68,0.82,Math.sin(a)*0.68,0,-a,Math.cos(a)*0.25);
  g.add(fin);
  g.add(mesh(sph(0.05),glow(0xff2e63,2.4),Math.cos(a)*0.78,1.34,Math.sin(a)*0.78));}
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
 const mat=new THREE.MeshStandardMaterial({color:0x7ee7ff,transparent:true,opacity:0.4,
  emissive:0x37b6ff,emissiveIntensity:1.2,roughness:0.2,metalness:0,depthWrite:false});
 src.traverse(o=>{if(o.isMesh){o.material=mat;o.castShadow=false;}});
 return src;
}
export {M,glow,mesh,box,cyl,sph};

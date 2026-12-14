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
// limb segment between two joints: dynamic poses, not stiff standing
function seg(mat,r,a,b){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b);
 const d=B.clone().sub(A),o=mesh(cap(r,Math.max(0.02,d.length()-r*1.2)),mat);
 o.position.copy(A.clone().lerp(B,0.5));
 o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;}
// detailed long gun: receiver, barrel, muzzle brake, mag, stock, sight, glow strip
function gun(dark,accM,trim,len=1.05){
 const g=new THREE.Group();
 g.add(plate(dark,0.11,0.17,len*0.52,0,0,0));
 g.add(plate(accM,0.13,0.07,len*0.4,0,0.1,0.02));
 const bar=mesh(cyl(0.032,0.032,len*0.52,10),dark,0,0.035,len*0.48);bar.rotation.x=Math.PI/2;g.add(bar);
 g.add(plate(dark,0.09,0.11,0.16,0,0.035,len*0.74));
 g.add(plate(trim,0.1,0.035,0.05,0,0.035,len*0.82));
 g.add(plate(dark,0.07,0.24,0.11,0,-0.18,0.08,0.35));            // magazine
 g.add(plate(dark,0.08,0.13,0.3,0,-0.02,-len*0.38,0.12));        // stock
 g.add(plate(dark,0.06,0.16,0.08,0,-0.16,-len*0.12,0.5));        // grip
 const sc=mesh(cyl(0.042,0.042,0.24,10),dark,0,0.19,0.05);sc.rotation.x=Math.PI/2;g.add(sc);
 g.add(mesh(sph(0.036),glow(0xffe3b3,2.2),0,0.19,0.18));
 g.add(plate(trim,0.125,0.03,len*0.34,0,-0.045,0.04));           // side glow strip
 for(let i=0;i<4;i++)g.add(plate(accM,0.125,0.025,0.045,0,0.02,-len*0.16+i*0.09)); // rail teeth
 return g;}

// ---- specialist: layered armor, ~1.7 units tall ----
function humanoid(u){
 const g=new THREE.Group();
 const acc=new THREE.Color(u.color),visor=u.kind==='scout'?0x52ffb8:0x7ee7ff;
 const FABRIC={vanguard:0x3d4a3a,scout:0x1e4a4e,engineer:0x4a3a2a,marksman:0x3a4030}[u.kind];
 const armor=M(0x7e97ac,0.38,0.88),armor2=M(acc.clone(),0.34,0.8),
  dark=M(FABRIC,0.88,0.12),joint=M(0x141c26,0.62,0.55),accM=M(acc.clone().lerp(new THREE.Color(0x223344),0.18),0.38,0.8),
  ceramic=M(0x54687c,0.45,0.75),visorM=glow(visor,3.4),trim=glow(acc.getHex(),1.1);
 const bulk=u.kind==='vanguard'?1.34:u.kind==='scout'?0.88:u.kind==='marksman'?0.94:1.05;
 // dynamic pose per specialist: hip height, torso lean, joint chains
 const POSE={
  vanguard:{hip:0.74,lean:0.07,legs:[[[-0.2,0.74,0],[-0.3,0.42,0.16],[-0.32,0.08,0.02]],
    [[0.2,0.74,0],[0.3,0.42,0.1],[0.34,0.08,-0.14]]],
   arms:[[[-0.46,1.4,0.04],[-0.58,1.05,0.22],[-0.46,0.86,0.4]],
    [[0.46,1.4,0.04],[0.6,1.08,0.18],[0.5,0.9,0.48]]]},
  scout:{hip:0.68,lean:0.2,legs:[[[-0.15,0.68,0],[-0.24,0.4,0.3],[-0.2,0.07,0.42]],
    [[0.15,0.68,0],[0.22,0.44,-0.3],[0.3,0.1,-0.58]]],
   arms:[[[-0.36,1.4,0.06],[-0.44,1.12,0.3],[-0.2,1.02,0.58]],
    [[0.36,1.4,0.06],[0.5,1.16,0.22],[0.3,1.06,0.42]]]},
  engineer:{hip:0.76,lean:0.09,legs:[[[-0.17,0.76,0],[-0.26,0.44,0.2],[-0.24,0.07,0.34]],
    [[0.17,0.76,0],[0.24,0.44,-0.12],[0.28,0.07,-0.3]]],
   arms:[[[-0.4,1.4,0.04],[-0.54,1.1,0.14],[-0.44,0.92,0.42]],
    [[0.4,1.4,0.04],[0.58,1.18,0.3],[0.54,1.02,0.62]]]},
  marksman:{hip:0.62,lean:0.15,legs:[[[-0.17,0.62,0],[-0.28,0.38,0.34],[-0.26,0.07,0.4]],
    [[0.17,0.62,0],[0.26,0.16,-0.06],[0.3,0.07,-0.5]]],
   arms:[[[-0.4,1.4,0.06],[-0.42,1.08,0.36],[-0.08,1.14,0.72]],
    [[0.4,1.4,0.06],[0.56,1.12,0.2],[0.34,1.16,0.4]]]}}[u.kind];
 for(const leg of POSE.legs){ // thigh, knee light, shin plate, boot along the pose
  g.add(seg(dark,0.095*bulk,leg[0],leg[1]));g.add(seg(armor2,0.085*bulk,leg[1],leg[2]));
  const mid=[(leg[0][0]+leg[1][0])/2,(leg[0][1]+leg[1][1])/2,(leg[0][2]+leg[1][2])/2+0.07];
  const tp=plate(armor,0.2*bulk,0.34,0.09,...mid);tp.lookAt(mid[0],mid[1],mid[2]+1);
  tp.rotation.x+=Math.atan2(leg[0][2]-leg[1][2],leg[0][1]-leg[1][1]);g.add(tp);
  g.add(mesh(sph(0.09*bulk),accM,...leg[1]));
  const sm=[(leg[1][0]+leg[2][0])/2,(leg[1][1]+leg[2][1])/2,(leg[1][2]+leg[2][2])/2+0.06];
  g.add(plate(trim,0.045,0.26,0.03,...sm));
  g.add(plate(dark,0.2*bulk,0.1,0.38,leg[2][0],0.05,leg[2][2]+0.07));
  g.add(plate(accM,0.2*bulk,0.05,0.12,leg[2][0],0.1,leg[2][2]+0.22));
 }
 g.add(plate(dark,0.42*bulk,0.22,0.3,0,POSE.hip+0.04,POSE.lean*0.4)); // pelvis
 g.add(plate(accM,0.3*bulk,0.09,0.06,0,POSE.hip+0.06,0.16+POSE.lean*0.4));
 for(const s of[-1,1])g.add(plate(armor2,0.09,0.2,0.24,s*0.24*bulk,POSE.hip-0.02,0.02,0,0,s*0.18)); // hip skirts
 const U=new THREE.Group();U.position.set(0,POSE.hip-0.8,POSE.lean);U.rotation.x=POSE.lean*0.55;g.add(U);
 const chest=mesh(cyl(0.24*bulk,0.16*bulk,0.56,10),armor,0,1.16,0);chest.scale.z=0.74;U.add(chest);
 U.add(plate(accM,0.46*bulk,0.38,0.1,0,1.22,0.16,-0.1));              // chest plate
 for(const dx of[-0.13,0.13])U.add(plate(dark,0.035,0.3,0.03,dx*bulk,1.22,0.215,-0.1)); // panel lines
 for(let ri=0;ri<3;ri++)U.add(plate(ri%2?ceramic:armor,0.42*bulk,0.11,0.05,0,1.34-ri*0.13,0.2,-0.1)); // segmented chest rows
 for(let ri=0;ri<2;ri++)U.add(plate(dark,0.34*bulk,0.09,0.06,0,0.9-ri*0.11,0.15,-0.05)); // fabric abdomen
 U.add(plate(trim,0.4*bulk,0.04,0.03,0,1.05,0.21,-0.08));             // decal stripe
 U.add(plate(armor2,0.4*bulk,0.14,0.09,0,0.98,0.16,-0.06));
 U.add(mesh(sph(0.075),glow(0xffc266,2.4),0,1.24,0.23));
 const coreRing=mesh(new THREE.TorusGeometry(0.11,0.018,8,24),trim,0,1.24,0.23);U.add(coreRing);
 U.add(plate(trim,0.3*bulk,0.035,0.03,0,1.38,0.2));
 for(let i=0;i<3;i++)U.add(plate(dark,0.3*bulk,0.03,0.04,0,1.06+i*0.13,-0.21)); // back vents
 POSE.arms.forEach((arm,i)=>{const s=i?1:-1; // pauldrons, posed arms, gauntlets
  U.add(plate(armor,0.42*bulk,0.16,0.5,s*0.42*bulk,1.52,0,0,0,s*-0.22));
  U.add(plate(accM,0.38*bulk,0.14,0.46,s*0.46*bulk,1.4,0,0,0,s*-0.3));
  U.add(plate(ceramic,0.26*bulk,0.1,0.34,s*0.47*bulk,1.3,0,0,0,s*-0.38));
  U.add(plate(trim,0.22*bulk,0.04,0.26,s*0.4*bulk,1.34,0));
  U.add(plate(dark,0.05,0.16,0.2,s*0.52*bulk,1.42,0));               // pauldron decal
  U.add(seg(dark,0.082*bulk,arm[0],arm[1]));U.add(seg(armor2,0.088*bulk,arm[1],arm[2]));
  U.add(mesh(sph(0.085),joint,...arm[1]));
  U.add(plate(accM,0.15,0.16,0.18,...arm[2]));                        // gauntlet
 });
 // helmet: dome, brow, face plate, visor, jaw, crest, side pods
 const helm=mesh(cyl(0.15,0.21,0.34,10),armor2,0,1.68,0);helm.scale.z=1.12;U.add(helm);U.add(plate(ceramic,0.3,0.07,0.34,0,1.86,0));
 U.add(plate(dark,0.34,0.05,0.3,0,1.8,0.02)); // helmet brim plate
 U.add(plate(trim,0.3,0.025,0.03,0,1.6,0.22)); // visor lower light line
 U.add(plate(dark,0.3,0.09,0.1,0,1.74,0.13,-0.15));
 U.add(plate(M(0xb98a68,0.75,0.05),0.24,0.2,0.09,0,1.58,0.15)); // skin face, human not robot
 U.add(plate(visorM,0.25,0.06,0.035,0,1.66,0.21));
 U.add(plate(armor2,0.2,0.09,0.08,0,1.47,0.15));
 U.add(plate(accM,0.055,0.14,0.34,0,1.86,-0.02));
 for(const s of[-1,1])U.add(mesh(cyl(0.055,0.055,0.07),accM,s*0.19,1.62,0)).children;
 for(const s of[-1,1]){const pod=mesh(cyl(0.055,0.055,0.08),accM,s*0.19,1.62,0);
  pod.rotation.z=Math.PI/2;U.add(pod);}
 U.add(mesh(cyl(0.1,0.12,0.13),joint,0,1.44,0));
 if(u.kind==='vanguard'){
  const sh=plate(M(0x2a4a66,0.42,0.75,0.18),0.52,0.86,0.07,-0.44,0.8,0.36,0,0.25);
  U.add(sh);U.add(plate(glow(0x54c8ff,1.1),0.54,0.06,0.09,-0.44,1.26,0.36,0,0.25));
  U.add(plate(glow(0x54c8ff,0.9),0.06,0.74,0.09,-0.44,0.8,0.38,0,0.25));
  U.add(mesh(sph(0.1),glow(0xffe3b3,2),-0.46,0.88,0.44));
  const vg=gun(dark,accM,trim,0.85);vg.position.set(0.5,0.92,0.5);vg.rotation.x=-0.04;U.add(vg);
  U.add(plate(trim,0.68,0.05,0.1,-0.46,0.42,0.38,0,0.25)); // shield bottom trim
 }
 if(u.kind==='scout'){
  const ant=mesh(cyl(0.013,0.013,0.55),dark,0.17,2.0,-0.05);ant.rotation.z=-0.25;U.add(ant);
  U.add(mesh(sph(0.045),glow(0xd8b36a,2.2),0.24,2.26,-0.05));
  U.add(plate(dark,0.32,0.46,0.15,0,1.2,-0.26));
  U.add(plate(glow(0xd8b36a,1.3),0.2,0.06,0.04,0,1.34,-0.35));
  const car=gun(dark,accM,glow(0xd8b36a,1.6),0.95);car.position.set(0.05,1.04,0.52);car.rotation.y=0.06;U.add(car);
 }
 if(u.kind==='engineer'){
  U.add(plate(dark,0.46,0.62,0.22,0,1.22,-0.29));
  U.add(plate(armor2,0.38,0.2,0.06,0,1.42,-0.41));
  for(const dy of[-0.16,0.1])U.add(mesh(sph(0.06),glow(0xd8b36a,2.2),0,1.22+dy,-0.42));
  const ring=mesh(new THREE.TorusGeometry(0.2,0.03,10,32),glow(0xd8b36a,2.2),0.54,1.02,0.66);
  ring.rotation.x=1.1;U.add(ring);
  const ring2=mesh(new THREE.TorusGeometry(0.13,0.022,10,28),glow(0xffe3b3,1.9),0.54,1.02,0.66);
  ring2.rotation.x=1.1;ring2.rotation.y=0.7;U.add(ring2);
  const ep=gun(dark,accM,trim,0.62);ep.position.set(-0.44,0.94,0.48);U.add(ep);
 }
 if(u.kind==='marksman'){
  const rifle=gun(dark,accM,glow(0xffd166,1.8),1.5);rifle.position.set(0.12,1.16,0.58);
  rifle.rotation.x=-0.02;U.add(rifle);
  for(const s of[-1,1]){const bip=mesh(cyl(0.016,0.016,0.42,6),dark,0.12+s*0.12,0.86,1.12);
   bip.rotation.z=s*0.42;U.add(bip);} // bipod legs
  U.add(plate(M(0x8a7a58,0.65,0.4),0.38,0.44,0.14,0,1.18,-0.26));
  U.add(plate(glow(0xffd166,1.4),0.24,0.05,0.04,0,1.32,-0.34));
 }
 // class helmet identity: hood / sensor band / optic / jaw guard
 if(u.kind==='scout'){const hood=mesh(sph(0.24),dark,0,1.7,-0.04);hood.scale.set(1,1.05,1);U.add(hood);
  U.add(plate(joint,0.26,0.14,0.08,0,1.52,0.16)); // mask
  U.add(mesh(cyl(0.05,0.05,0.1),accM,0.16,1.72,0.14));} // sensor pod
 if(u.kind==='engineer'){U.add(plate(accM,0.38,0.07,0.34,0,1.78,0)); // sensor band
  for(const dx of[-0.12,0,0.12])U.add(mesh(sph(0.035),visorM,dx,1.78,0.18));
  const cable=mesh(new THREE.TorusGeometry(0.22,0.025,8,24),joint,0.3,1.3,-0.2);
  cable.rotation.y=0.8;U.add(cable);} // backpack cable loop
 if(u.kind==='marksman'){const optic=mesh(cyl(0.055,0.065,0.16),joint,0.11,1.68,0.24);
  optic.rotation.x=Math.PI/2;U.add(optic); // monocle optic
  U.add(mesh(sph(0.04),glow(0xffd166,2.6),0.11,1.68,0.33));
  U.add(plate(dark,0.3,0.16,0.06,0,1.84,-0.08,0.3));} // hood flap
 if(u.kind==='vanguard'){U.add(plate(ceramic,0.34,0.16,0.12,0,1.46,0.14)); // heavy jaw guard
  for(const sd of[-1,1])U.add(plate(armor2,0.08,0.3,0.3,sd*0.24,1.6,0));} // cheek guards
 // layered leg armor: thigh ceramic, knee disc, shin guard, toe cap
 for(const leg of POSE.legs){
  const kd=mesh(cyl(0.11*bulk,0.11*bulk,0.06,14),ceramic,leg[1][0],leg[1][1],leg[1][2]+0.1);
  kd.rotation.x=Math.PI/2;g.add(kd);
  g.add(plate(ceramic,0.17*bulk,0.3,0.06,(leg[1][0]+leg[2][0])/2,(leg[1][1]+leg[2][1])/2,(leg[1][2]+leg[2][2])/2+0.11));
  g.add(plate(joint,0.21*bulk,0.07,0.16,leg[2][0],0.045,leg[2][2]+0.3));} // boot toe cap
 // forearm guards + glove cuffs along posed arms
 for(const arm of POSE.arms){
  g.add(seg(ceramic,0.1*bulk,arm[1],[(arm[1][0]+arm[2][0])/2,(arm[1][1]+arm[2][1])/2,(arm[1][2]+arm[2][2])/2]));
  g.add(mesh(sph(0.075),joint,...arm[2]));}
 // shared hero detail: backpack antenna, holster, chest light strips, elbow pads
 U.add(plate(dark,0.34*bulk,0.5,0.16,0,1.18,-0.3));
 const ant2=mesh(cyl(0.012,0.012,0.62),dark,-0.24*bulk,1.85,-0.3);ant2.rotation.z=0.18;U.add(ant2);
 U.add(mesh(sph(0.04),glow(0xd8b36a,2.2),-0.3*bulk,2.16,-0.3));
 U.add(plate(dark,0.13,0.3,0.09,0.3*bulk,0.62,0.1,0.15)); // thigh holster
 U.add(plate(trim,0.05,0.2,0.04,-0.2*bulk,1.3,0.22));U.add(plate(trim,0.05,0.2,0.04,0.2*bulk,1.3,0.22));
 for(const arm of POSE.arms)U.add(mesh(sph(0.1*bulk),accM,...arm[1])); // elbow pads
 for(let i=0;i<3;i++)U.add(plate(dark,0.11,0.15,0.07,-0.16+i*0.16,0.9,0.2)); // chest rig pouches
 U.add(mesh(sph(0.045),glow(0xfff2c9,2.4),-0.42*bulk,1.52,0.14)); // shoulder lamp
 U.add(plate(dark,0.4*bulk,0.06,0.3,0,0.86,0.02)); // utility belt
 return g;
}

function striker(){
 const g=new THREE.Group(),body=M(0x161a20,0.28,0.95),dark=M(0x0a0d12,0.45,0.9),
  red=M(0x9c2b22,0.36,0.75,0.45);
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
 for(let i=0;i<3;i++){const sp=mesh(new THREE.ConeGeometry(0.06,0.4,7),red,0,1.28-i*0.22,-0.24-i*0.05);
  sp.rotation.x=-0.9;g.add(sp);} // spine spikes, hunched predator pose
 g.add(plate(dark,0.44,0.07,0.06,0,0.78,0.34,0.38));
 const bigBlade=plate(red,0.05,1.25,0.3,0.72,0.82,0.5,0.85,0,0.45);g.add(bigBlade); // asymmetric mega-blade
 g.add(plate(glow(0xff2e2e,2.4),0.03,1.05,0.06,0.78,0.86,0.62,0.85,0,0.45));
 for(let i=0;i<3;i++){const claw=mesh(new THREE.ConeGeometry(0.045,0.42,7),red,-0.62+i*0.13,0.62,0.52);
  claw.rotation.x=1.9;g.add(claw);} // claw hand opposite side
 for(let i=0;i<4;i++){const tail=mesh(new THREE.ConeGeometry(0.09-i*0.015,0.34,8),body,0,0.72-i*0.13,-0.42-i*0.26);
  tail.rotation.x=-1.25;g.add(tail);
  g.add(mesh(sph(0.04),glow(0xff2e2e,2.2),0,0.78-i*0.13,-0.52-i*0.26));} // segmented tail
 for(let i=0;i<3;i++)g.add(plate(body,0.42-i*0.05,0.11,0.08,0,1.18-i*0.15,0.26-i*0.03,0.38)); // segmented assault chest
 for(const sd of[-1,1]){g.add(plate(red,0.16,0.3,0.2,sd*0.3,0.34,0.24,0.3)); // shin guards
  const ks=mesh(new THREE.ConeGeometry(0.06,0.3,7),red,sd*0.34,0.52,0.34);ks.rotation.x=1.2;g.add(ks);}
 const cable=mesh(new THREE.TorusGeometry(0.3,0.03,8,24),dark,0.3,1.15,-0.15);
 cable.rotation.y=0.7;g.add(cable);
 return g;
}
function sentinel(){
 const g=new THREE.Group(),body=M(0x272b33,0.36,0.92),dark=M(0x171b22,0.55,0.8),
  org=M(0x8f3524,0.4,0.7,0.4);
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
 g.add(plate(glow(0xff5a4e,2.8),0.36,0.07,0.04,0,1.1,0.35));
 g.add(mesh(sph(0.09),glow(0xff2e2e,2.8),0,0.86,0.34));
 const ring=mesh(new THREE.TorusGeometry(0.58,0.033,10,40),glow(0xff3d5e,2),0,0.98,0);
 ring.rotation.x=Math.PI/2;g.add(ring);
 for(const s of[-1,1]){const gun=mesh(cyl(0.05,0.06,0.62),dark,s*0.46,1.04,0.36);
  gun.rotation.x=Math.PI/2;g.add(gun);
  g.add(mesh(sph(0.055),glow(0xff5a4e,2.2),s*0.46,1.04,0.68));
  g.add(plate(body,0.14,0.5,0.4,s*0.44,0.8,0));
  g.add(plate(org,0.05,0.42,0.34,s*0.52,0.8,0));} // side trim decals
 for(let i=0;i<4;i++)g.add(plate(dark,0.09,0.16,0.05,-0.27+i*0.18,0.62,0.3));
 const cannon=mesh(cyl(0.11,0.14,1.05,12),dark,0.62,1.28,0.3);cannon.rotation.x=Math.PI/2.15;g.add(cannon);
 g.add(mesh(sph(0.1),glow(0xff2e2e,2.8),0.62,1.42,0.78)); // one huge cannon arm
 for(let i=0;i<5;i++){const sp=mesh(new THREE.ConeGeometry(0.07,0.44,7),org,-0.36+i*0.18,1.86,-0.1);
  sp.rotation.x=-0.35;g.add(sp);} // crown spikes
 for(const sd of[-1,1]){g.add(plate(dark,0.24,0.3,1.0,sd*0.52,0.16,0)); // side tracks
  for(let i=0;i<4;i++){const w=mesh(cyl(0.1,0.1,0.07,12),org,sd*0.65,0.14,-0.36+i*0.24);
   w.rotation.z=Math.PI/2;g.add(w);}
  g.add(mesh(cyl(0.06,0.08,0.55,10),dark,sd*0.3,1.75,-0.28)); // exhaust stacks
  g.add(mesh(sph(0.07),glow(0xff8a3d,2),sd*0.3,2.06,-0.28));}
 for(let i=0;i<3;i++)g.add(plate(i%2?body:org,0.62,0.16,0.07,0,1.24-i*0.2,0.33)); // fortress front shield rows
 for(let i=0;i<5;i++)g.add(plate(dark,0.07,0.3,0.05,-0.28+i*0.14,0.66,0.32)); // vent grille
 return g;
}
function artillery(){
 const g=new THREE.Group(),body=M(0x211f2a,0.38,0.9),dark=M(0x131118,0.6,0.75),
  pink=M(0x7e2a4c,0.42,0.72,0.35);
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
 for(let i=0;i<3;i++){const shell=mesh(cyl(0.055,0.07,0.34,10),M(0x8a6a3a,0.45,0.8),-0.34+i*0.16,0.42,-0.42);
  shell.rotation.x=0.25;g.add(shell);
  g.add(mesh(sph(0.05),glow(0xff3d7e,1.8),-0.34+i*0.16,0.58,-0.46));}
 const tube3=mesh(cyl(0.07,0.09,1.35,12),dark,0.44,1.3,-0.05);tube3.rotation.x=-0.6;tube3.rotation.z=-0.22;g.add(tube3);
 g.add(mesh(sph(0.085),glow(0xff3d7e,2.6),0.58,1.82,0.32)); // asymmetric third mortar
 for(const sx of[-0.42,0.42]){const sp=mesh(new THREE.ConeGeometry(0.08,0.5,7),pink,sx,0.72,0.42);
  sp.rotation.x=0.7;g.add(sp);}
 for(const sd of[-1,1]){const leg=mesh(cyl(0.045,0.045,0.95,8),dark,sd*0.72,0.3,-0.42);
  leg.rotation.z=sd*0.85;g.add(leg);
  g.add(plate(dark,0.34,0.07,0.34,sd*1.05,0.04,-0.42));} // stabilizer legs
 g.add(plate(pink,0.7,0.08,0.08,0,0.34,0.52));
 for(let i=0;i<4;i++){const sh2=mesh(cyl(0.06,0.075,0.42,10),M(0xa87c3a,0.42,0.85),0.52,0.55,-0.3+i*0.2);
  sh2.rotation.x=0.15;g.add(sh2);} // side ammo rack
 for(const sd of[-1,1])g.add(plate(pink,0.06,0.4,0.8,sd*0.56,0.62,0)); // side armor skirts
 return g;
}
function commander(){
 const g=new THREE.Group(),body=M(0x1e1c2e,0.36,0.92),dark=M(0x12101e,0.55,0.8),
  pur=M(0x5c4390,0.4,0.75,0.4);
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
 for(const s of[-1,1]){const cape=plate(M(0x2a1450,0.8,0.3),0.3,1.05,0.05,s*0.24,0.86,-0.3,0.14,0,s*0.1);
  g.add(cape);g.add(plate(pur,0.3,0.06,0.06,s*0.26,0.36,-0.38,0.14,0,s*0.1));} // command cape panels
 for(const s of[-1,1])for(let i=0;i<3;i++){const claw=mesh(new THREE.ConeGeometry(0.05,0.55,7),pur,
   s*0.62+(i-1)*0.13,0.52,0.3);claw.rotation.x=2.4;claw.rotation.z=s*0.25;g.add(claw);} // long claw hands
 const staff=mesh(cyl(0.035,0.045,2.5,10),dark,0.78,1.25,0.34);staff.rotation.z=0.1;g.add(staff); // command staff
 g.add(mesh(sph(0.14),glow(0xe08aff,3),0.9,2.56,0.34));
 const staffRing=mesh(new THREE.TorusGeometry(0.24,0.03,10,32),pur,0.9,2.56,0.34);
 staffRing.rotation.y=0.6;g.add(staffRing);
 for(const sd of[-1,1]){const fin=plate(pur,0.07,0.5,0.34,sd*0.2,2.1,-0.05,0,0,sd*-0.35);g.add(fin);} // crown fins
 for(let i=0;i<4;i++){const sp=mesh(new THREE.ConeGeometry(0.06,0.42,7),pur,0,1.62-i*0.3,-0.3-i*0.04);
  sp.rotation.x=-0.8;g.add(sp);} // spine spikes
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
   i===1?glow(0xd8b36a,1.6):pink,0,2.34,0);
  ring.rotation.x=Math.PI/2+i*0.42;ring.rotation.y=i*0.7;ring.name='coreRing'+i;g.add(ring);}
 for(let i=0;i<6;i++){const a=i*Math.PI/3;
  const fin=plate(body,0.09,1.0,0.34,Math.cos(a)*0.68,0.82,Math.sin(a)*0.68,0,-a,Math.cos(a)*0.25);
  g.add(fin);
  g.add(mesh(sph(0.05),glow(0xff2e63,2.4),Math.cos(a)*0.78,1.34,Math.sin(a)*0.78));}
 for(let i=0;i<8;i++){const a=i*Math.PI/4;
  const shard=mesh(new THREE.ConeGeometry(0.11,0.52,6),pink,Math.cos(a)*1.15,2.34+Math.sin(i*2.2)*0.3,Math.sin(a)*1.15);
  shard.rotation.z=Math.cos(a)*1.2;shard.rotation.x=-Math.sin(a)*1.2;shard.name='coreRing'+(i%3);g.add(shard);}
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
 const mat=new THREE.MeshStandardMaterial({color:0xffd9a0,transparent:true,opacity:0.4,
  emissive:0xff9a3d,emissiveIntensity:1.2,roughness:0.2,metalness:0,depthWrite:false});
 src.traverse(o=>{if(o.isMesh){o.material=mat;o.castShadow=false;}});
 return src;
}
export {M,glow,mesh,box,cyl,sph};

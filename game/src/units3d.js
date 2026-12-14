// 3D units: cyber-human specialists (skin, hair, clothes, partial armor)
// and four unmistakable machine foes. Rounded anatomy, no box mannequins.
import * as THREE from '../vendor/three.module.min.js';

const M=(c,r=0.55,m=0.35,e=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,
 emissive:e?c:0x000000,emissiveIntensity:e});
const glow=(c,i=1.8)=>new THREE.MeshStandardMaterial({color:c,roughness:0.25,metalness:0.1,
 emissive:c,emissiveIntensity:i});
function mesh(geo,mat,x=0,y=0,z=0){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);
 o.castShadow=true;o.receiveShadow=true;return o;}
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
const cyl=(r0,r1,h,s=18)=>new THREE.CylinderGeometry(r0,r1,h,s);
const sph=(r,s=22)=>new THREE.SphereGeometry(r,s,Math.max(14,s-6));
const cap=(r,l)=>new THREE.CapsuleGeometry(r,l,6,16);
const cone=(r,h,s=18)=>new THREE.ConeGeometry(r,h,s);
const tor=(r,t)=>new THREE.TorusGeometry(r,t,10,36);
// ellipsoid: the workhorse for heads, shoulders, hips, armor shells
function ell(mat,rx,ry,rz,x,y,z,rxn=0,ry2=0,rzn=0){
 const o=mesh(sph(1,24),mat,x,y,z);o.scale.set(rx,ry,rz);o.rotation.set(rxn,ry2,rzn);return o;}
// limb segment between two joints
function seg(mat,r,a,b){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b);
 const d=B.clone().sub(A),o=mesh(cap(r,Math.max(0.02,d.length()-r*1.1)),mat);
 o.position.copy(A.clone().lerp(B,0.5));
 o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;}
// curved armor shell: partial cylinder wrapping the torso/limb
function shell(mat,r,h,x,y,z,arc=2.1,tilt=0){
 const o=mesh(new THREE.CylinderGeometry(r,r*0.88,h,20,1,true,-arc/2+Math.PI/2,arc),
  new THREE.MeshStandardMaterial({color:mat.color,roughness:0.32,metalness:0.78,
   emissive:mat.emissive,emissiveIntensity:mat.emissiveIntensity,side:THREE.DoubleSide}),x,y,z);
 o.rotation.x=tilt;return o;}
function gun(dark,accM,trim,len=1.05){
 const g=new THREE.Group();
 const body=mesh(cap(0.075,len*0.42),dark,0,0,0);body.rotation.x=Math.PI/2;body.scale.x=0.72;g.add(body);
 g.add(ell(accM,0.07,0.05,len*0.2,0,0.09,0.02));
 const bar=mesh(cyl(0.028,0.028,len*0.55,12),dark,0,0.03,len*0.5);bar.rotation.x=Math.PI/2;g.add(bar);
 const muz=mesh(cyl(0.05,0.04,0.14,12),dark,0,0.03,len*0.76);muz.rotation.x=Math.PI/2;g.add(muz);
 g.add(ell(trim,0.045,0.045,0.03,0,0.03,len*0.84));
 const mag=mesh(cap(0.045,0.14),dark,0,-0.16,0.1);mag.rotation.x=0.35;g.add(mag);
 const stock=mesh(cap(0.055,len*0.24),dark,0,-0.03,-len*0.36);stock.rotation.x=Math.PI/2-0.14;g.add(stock);
 const grip=mesh(cap(0.04,0.1),dark,0,-0.15,-len*0.1);grip.rotation.x=0.5;g.add(grip);
 const sc=mesh(cyl(0.04,0.04,0.24,12),dark,0,0.17,0.05);sc.rotation.x=Math.PI/2;g.add(sc);
 g.add(ell(glow(0xffe3b3,2.2),0.034,0.034,0.02,0,0.17,0.18));
 g.add(ell(trim,0.012,0.03,len*0.17,0.055,-0.03,0.04));
 g.add(ell(trim,0.012,0.03,len*0.17,-0.055,-0.03,0.04));
 return g;}

// ---- cyber-human specialists: face, hair, clothes, partial armor ----
const LOOK={
 vanguard:{skin:0x8a5a3c,hair:0x1c1410,coat:0x1f6f78,pants:0x8a6f4d,armor:0xd8e4ee,acc:0x37c8e8,style:'bun'},
 scout:{skin:0xe8b48c,hair:0xc23a6e,coat:0x2e8a5a,pants:0x2c3444,armor:0xf0e6d2,acc:0x52ffb8,style:'mohawk'},
 engineer:{skin:0x6e4530,hair:0x14100c,coat:0xc26a2a,pants:0x3a4a5e,armor:0xe8dcc2,acc:0xffb347,style:'curls'},
 marksman:{skin:0xd89a6a,hair:0x4a3220,coat:0xb89a3a,pants:0x4e4234,armor:0xd2dce8,acc:0xffd166,style:'cap'}};
function humanoid(u){
 const L=LOOK[u.kind],g=new THREE.Group();
 const skin=M(L.skin,0.72,0.02),hair=M(L.hair,0.85,0.02),
  coat=M(L.coat,0.82,0.05),coatD=M(new THREE.Color(L.coat).multiplyScalar(0.62),0.85,0.05),
  pants=M(L.pants,0.88,0.04),armor=M(L.armor,0.3,0.8),accM=M(L.acc,0.36,0.72,0.25),
  dark=M(0x1c2430,0.6,0.5),boot=M(0x2a2118,0.7,0.2),trim=glow(L.acc,1.5);
 const bulk=u.kind==='vanguard'?1.14:u.kind==='scout'?0.82:u.kind==='marksman'?0.88:0.97;
 const POSE={
  vanguard:{hip:0.78,lean:0.06,legs:[[[-0.17,0.78,0],[-0.28,0.44,0.17],[-0.3,0.09,0.03]],
    [[0.17,0.78,0],[0.28,0.44,0.1],[0.32,0.09,-0.15]]],
   arms:[[[-0.4,1.42,0.04],[-0.54,1.08,0.24],[-0.42,0.9,0.42]],
    [[0.4,1.42,0.04],[0.56,1.1,0.2],[0.48,0.94,0.5]]]},
  scout:{hip:0.7,lean:0.2,legs:[[[-0.13,0.7,0],[-0.22,0.42,0.31],[-0.18,0.08,0.44]],
    [[0.13,0.7,0],[0.2,0.46,-0.3],[0.28,0.1,-0.56]]],
   arms:[[[-0.31,1.4,0.06],[-0.4,1.13,0.31],[-0.17,1.04,0.58]],
    [[0.31,1.4,0.06],[0.46,1.17,0.23],[0.27,1.08,0.44]]]},
  engineer:{hip:0.79,lean:0.09,legs:[[[-0.15,0.79,0],[-0.24,0.46,0.21],[-0.22,0.08,0.35]],
    [[0.15,0.79,0],[0.22,0.46,-0.12],[0.26,0.08,-0.3]]],
   arms:[[[-0.35,1.42,0.04],[-0.5,1.12,0.15],[-0.4,0.95,0.44]],
    [[0.35,1.42,0.04],[0.54,1.2,0.31],[0.52,1.05,0.64]]]},
  marksman:{hip:0.64,lean:0.15,legs:[[[-0.15,0.64,0],[-0.26,0.4,0.35],[-0.24,0.08,0.42]],
    [[0.15,0.64,0],[0.24,0.18,-0.05],[0.28,0.08,-0.48]]],
   arms:[[[-0.35,1.4,0.06],[-0.38,1.1,0.37],[-0.06,1.16,0.72]],
    [[0.35,1.4,0.06],[0.52,1.14,0.21],[0.32,1.18,0.42]]]}}[u.kind];
 // legs: cloth thighs/shins, rounded knee armor, boots with toe caps
 for(const leg of POSE.legs){
  g.add(seg(pants,0.105*bulk,leg[0],leg[1]));
  g.add(seg(pants,0.082*bulk,leg[1],leg[2]));
  g.add(ell(armor,0.1*bulk,0.11*bulk,0.07,leg[1][0],leg[1][1],leg[1][2]+0.07));
  g.add(ell(trim,0.035,0.035,0.02,leg[1][0],leg[1][1],leg[1][2]+0.14));
  g.add(ell(boot,0.09*bulk,0.06,0.19,leg[2][0],0.055,leg[2][2]+0.07));
  g.add(ell(accM,0.085*bulk,0.035,0.07,leg[2][0],0.09,leg[2][2]+0.2));
  // shin guard shell on the front leg only: partial armor, cloth shows
  g.add(shell(armor,0.1*bulk,0.3,(leg[1][0]+leg[2][0])/2,(leg[1][1]+leg[2][1])/2,
   (leg[1][2]+leg[2][2])/2+0.015,1.7));
 }
 // hips + belt + coat skirt (cloth, flared lathe)
 g.add(ell(pants,0.21*bulk,0.15,0.16,0,POSE.hip+0.05,POSE.lean*0.4));
 const skirtPts=[new THREE.Vector2(0.17*bulk,0.24),new THREE.Vector2(0.23*bulk,0.1),
  new THREE.Vector2(0.29*bulk,-0.12),new THREE.Vector2(0.31*bulk,-0.2)];
 const skirt=mesh(new THREE.LatheGeometry(skirtPts,22),coatD,0,POSE.hip+0.02,POSE.lean*0.4);
 skirt.scale.z=0.78;g.add(skirt);
 const belt=mesh(tor(0.2*bulk,0.035),dark,0,POSE.hip+0.16,POSE.lean*0.4);
 belt.rotation.x=Math.PI/2;belt.scale.set(1,0.78,1);g.add(belt);
 g.add(ell(trim,0.05,0.04,0.02,0,POSE.hip+0.16,0.17));
 for(const s of[-1,1])g.add(ell(coatD,0.07,0.11,0.05,s*0.2*bulk,POSE.hip+0.02,0.1)); // pouches
 const U=new THREE.Group();U.position.set(0,POSE.hip-0.8,POSE.lean);U.rotation.x=POSE.lean*0.55;g.add(U);
 // torso: cloth coat (lathe, tapered waist to chest), open front shows shirt
 const torsoPts=[new THREE.Vector2(0.145*bulk,0.78),new THREE.Vector2(0.175*bulk,0.95),
  new THREE.Vector2(0.21*bulk,1.18),new THREE.Vector2(0.2*bulk,1.36),new THREE.Vector2(0.13*bulk,1.48)];
 const torso=mesh(new THREE.LatheGeometry(torsoPts,24),coat,0,0,0);torso.scale.z=0.76;U.add(torso);
 U.add(ell(M(0xf2ead8,0.85,0.02),0.11*bulk,0.24,0.07,0,1.16,0.1)); // shirt front
 // partial armor: curved chest vest shell + collar ring + core light
 U.add(shell(armor,0.225*bulk,0.34,0,1.24,0,2.3,-0.06));
 U.add(shell(accM,0.23*bulk,0.09,0,1.08,0,2.3,-0.06));
 const collar=mesh(tor(0.14*bulk,0.04),coatD,0,1.46,0);collar.rotation.x=Math.PI/2;U.add(collar);
 U.add(ell(glow(0xfff2c9,2.4),0.045,0.045,0.03,0,1.28,0.19));
 const coreRing=mesh(tor(0.07,0.014),trim,0,1.28,0.19);U.add(coreRing);
 // diagonal sash in class color, cloth over armor
 const sash=mesh(cap(0.045,0.42),accM,0,1.22,0.17);sash.rotation.z=0.72;sash.scale.z=0.45;U.add(sash);
 // arms: coat sleeves, skin hands, one armored forearm (cyber prosthetic)
 POSE.arms.forEach((arm,i)=>{const s=i?1:-1;
  U.add(ell(armor,0.14*bulk,0.11,0.15,s*0.34*bulk,1.46,0));            // rounded pauldron
  U.add(ell(accM,0.1*bulk,0.05,0.11,s*0.36*bulk,1.53,0));
  U.add(seg(coat,0.085*bulk,arm[0],arm[1]));                            // sleeve
  U.add(ell(coatD,0.09*bulk,0.09*bulk,0.09*bulk,...arm[1]));            // elbow
  if(i===1){U.add(seg(armor,0.075*bulk,arm[1],arm[2]));                // cyber forearm
   U.add(ell(trim,0.03,0.09,0.03,(arm[1][0]+arm[2][0])/2,(arm[1][1]+arm[2][1])/2,
    (arm[1][2]+arm[2][2])/2+0.06));}
  else U.add(seg(skin,0.062*bulk,arm[1],arm[2]));                       // bare forearm
  U.add(ell(skin,0.06,0.075,0.065,...arm[2]));                          // hand
 });
 // head: skin ellipsoid, nose, eyes with cyber glow, ears, neck
 U.add(mesh(cyl(0.055,0.07,0.14,14),skin,0,1.5,0));
 const head=ell(skin,0.125,0.155,0.135,0,1.68,0.01);U.add(head);
 U.add(ell(skin,0.028,0.045,0.035,0,1.65,0.145));                       // nose
 for(const s of[-1,1]){
  U.add(ell(glow(0x9beaff,2.6),0.02,0.014,0.012,s*0.05,1.7,0.13));     // cyber eyes
  U.add(ell(hair,0.035,0.012,0.012,s*0.05,1.745,0.13));                // brows
  U.add(ell(skin,0.025,0.04,0.03,s*0.125,1.68,0));                     // ears
  U.add(ell(glow(L.acc,2),0.014,0.014,0.014,s*0.135,1.62,0.02));       // ear stud light
 }
 U.add(ell(M(0x9a5a4a,0.8,0.02),0.035,0.012,0.015,0,1.585,0.135));      // mouth
 // hair by character: bun / mohawk / curls / cap+beard
 if(L.style==='bun'){
  const capTop=ell(hair,0.135,0.11,0.145,0,1.76,-0.025);U.add(capTop);
  U.add(ell(hair,0.075,0.075,0.075,0,1.88,-0.1));                       // bun
  const tail=mesh(cap(0.045,0.3),hair,0,1.62,-0.17);tail.rotation.x=0.25;U.add(tail);
  U.add(ell(trim,0.05,0.02,0.05,0,1.84,-0.06));}                        // hair tie light
 if(L.style==='mohawk'){
  for(let i=0;i<5;i++)U.add(ell(hair,0.028,0.11-i*0.012,0.055,0,1.86-Math.abs(i-2)*0.015,-0.1+i*0.055));
  U.add(ell(hair,0.13,0.07,0.14,0,1.79,-0.03));
  const shave=ell(skin,0.128,0.1,0.138,0,1.74,0);U.add(shave);
  U.add(ell(hair,0.02,0.16,0.05,0.1,1.6,-0.08));}                       // side braid
 if(L.style==='curls'){
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2;
   U.add(ell(hair,0.055,0.055,0.055,Math.cos(a)*0.1,1.8+Math.sin(i*2.7)*0.045,Math.sin(a)*0.1-0.02));}
  U.add(ell(hair,0.13,0.1,0.14,0,1.79,-0.03));}
 if(L.style==='cap'){
  const capTop=ell(coatD,0.14,0.08,0.15,0,1.8,0);U.add(capTop);
  U.add(ell(accM,0.11,0.02,0.09,0,1.76,0.16));                          // cap brim
  U.add(ell(hair,0.1,0.09,0.06,0,1.56,0.09));                           // beard
  U.add(ell(hair,0.13,0.08,0.13,0,1.76,-0.05));}
 // class gear, rounded and readable
 if(u.kind==='vanguard'){
  const sh=ell(M(0x2a5a6e,0.35,0.8,0.15),0.24,0.42,0.05,-0.42,0.88,0.38,0,0.3);
  U.add(sh);U.add(ell(glow(0x54c8ff,1.6),0.05,0.34,0.03,-0.44,0.88,0.44,0,0.3));
  U.add(ell(glow(0xffe3b3,2.2),0.07,0.07,0.04,-0.46,0.92,0.46));
  const vg=gun(dark,accM,trim,0.85);vg.position.set(0.48,0.96,0.5);U.add(vg);}
 if(u.kind==='scout'){
  const ant=mesh(cyl(0.01,0.01,0.5,8),dark,0.15,2.0,-0.05);ant.rotation.z=-0.25;U.add(ant);
  U.add(ell(glow(0xffd166,2.4),0.035,0.035,0.035,0.21,2.24,-0.05));
  U.add(ell(coatD,0.16,0.24,0.09,0,1.2,-0.22));                         // slim pack
  U.add(ell(trim,0.1,0.03,0.03,0,1.34,-0.3));
  const car=gun(dark,accM,glow(0xffd166,1.6),0.95);car.position.set(0.03,1.06,0.52);car.rotation.y=0.06;U.add(car);}
 if(u.kind==='engineer'){
  U.add(ell(dark,0.2,0.3,0.13,0,1.22,-0.26));                           // rounded backpack
  for(const dy of[-0.14,0.08])U.add(ell(glow(0xffb347,2.4),0.045,0.045,0.03,0,1.22+dy,-0.39));
  const ring=mesh(tor(0.19,0.028),glow(0xffb347,2.4),0.52,1.05,0.66);ring.rotation.x=1.1;U.add(ring);
  const ring2=mesh(tor(0.12,0.02),glow(0xffe3b3,2),0.52,1.05,0.66);
  ring2.rotation.x=1.1;ring2.rotation.y=0.7;U.add(ring2);
  const ep=gun(dark,accM,trim,0.62);ep.position.set(-0.42,0.97,0.48);U.add(ep);
  const gog=mesh(tor(0.11,0.02),accM,0,1.82,0.06);gog.rotation.x=1.25;U.add(gog);} // goggles up
 if(u.kind==='marksman'){
  const rifle=gun(dark,accM,glow(0xffd166,1.8),1.5);rifle.position.set(0.1,1.18,0.58);U.add(rifle);
  for(const s of[-1,1]){const bip=mesh(cyl(0.014,0.014,0.4,8),dark,0.1+s*0.11,0.88,1.1);
   bip.rotation.z=s*0.42;U.add(bip);}
  U.add(ell(M(0x8a7a58,0.8,0.1),0.17,0.23,0.08,0,1.18,-0.23));          // canvas pack
  const optic=mesh(cyl(0.045,0.055,0.14,14),dark,0.09,1.7,0.2);optic.rotation.x=Math.PI/2;U.add(optic);
  U.add(ell(glow(0xffd166,2.8),0.032,0.032,0.02,0.09,1.7,0.28));}
 return g;
}

// ---- foes: four silhouettes you cannot confuse ----
function striker(){ // lean hunched predator, twin blades, segmented tail
 const g=new THREE.Group(),body=M(0x3a2e34,0.4,0.85),dark=M(0x1e181e,0.5,0.85),
  red=M(0xc23a2a,0.34,0.75,0.5);
 const torso=ell(body,0.24,0.38,0.2,0,0.98,0.05,0.42);g.add(torso);
 g.add(shell(red,0.26,0.3,0,1.08,0.08,2.2,0.42));
 g.add(ell(body,0.16,0.17,0.19,0,1.4,0.28));                            // head
 g.add(ell(glow(0xff2e2e,3.2),0.11,0.025,0.02,0,1.43,0.46));            // eye slit
 const jaw=ell(dark,0.11,0.07,0.13,0,1.28,0.36,0.3);g.add(jaw);
 for(let i=0;i<4;i++){const t=mesh(cone(0.018,0.07,8),M(0xf2ead8,0.5,0.2),-0.06+i*0.04,1.24,0.46);
  t.rotation.x=Math.PI;g.add(t);}                                       // teeth
 for(const s of[-1,1]){
  g.add(seg(dark,0.07,[s*0.16,0.72,0.05],[s*0.3,0.4,0.22]));           // digitigrade legs
  g.add(seg(dark,0.055,[s*0.3,0.4,0.22],[s*0.32,0.08,0.02]));
  g.add(ell(red,0.08,0.05,0.16,s*0.32,0.05,0.12));                      // claw foot
  g.add(ell(body,0.15,0.12,0.15,s*0.3,1.28,0.08));                      // shoulder
  g.add(seg(dark,0.06,[s*0.34,1.24,0.1],[s*0.52,0.92,0.3]));           // long arms
  const blade=ell(red,0.025,0.46,0.09,s*0.58,0.66,0.42,0.5,0,s*0.18);g.add(blade);
  g.add(ell(glow(0xff8a7a,2.2),0.012,0.38,0.02,s*0.6,0.66,0.5,0.5,0,s*0.18));
  const spike=mesh(cone(0.07,0.44,10),red,s*0.17,1.56,-0.05);spike.rotation.x=-0.6;g.add(spike);}
 for(let i=0;i<3;i++){const sp=mesh(cone(0.055,0.38,9),red,0,1.34-i*0.24,-0.16-i*0.06);
  sp.rotation.x=-0.9;g.add(sp);}                                        // spine spikes
 g.add(ell(glow(0xff5a4e,2.8),0.075,0.075,0.04,0,1.06,0.3));            // chest core
 for(let i=0;i<4;i++){const tail=mesh(cone(0.085-i*0.014,0.34,10),body,0,0.74-i*0.13,-0.34-i*0.25);
  tail.rotation.x=-1.25;g.add(tail);
  g.add(ell(glow(0xff2e2e,2.2),0.032,0.032,0.032,0,0.8-i*0.13,-0.44-i*0.25));}
 return g;
}
function sentinel(){ // fortress mech: dome, shield disc, tracks, crown spikes
 const g=new THREE.Group(),body=M(0x5a687c,0.34,0.88),dark=M(0x283242,0.55,0.8),
  org=M(0xb44a2c,0.38,0.7,0.45);
 for(const s of[-1,1]){const tr=mesh(cap(0.17,0.62),dark,s*0.46,0.18,0);
  tr.rotation.x=Math.PI/2;g.add(tr);                                    // rounded tracks
  for(let i=0;i<4;i++){const w=mesh(cyl(0.1,0.1,0.07,16),org,s*0.6,0.16,-0.34+i*0.23);
   w.rotation.z=Math.PI/2;g.add(w);}}
 g.add(ell(body,0.42,0.46,0.36,0,0.88,0));                              // rounded hull
 g.add(shell(org,0.44,0.22,0,1.18,0,2.6));
 const dome=ell(body,0.3,0.26,0.28,0,1.44,0);g.add(dome);
 g.add(ell(glow(0xff5a4e,3),0.17,0.035,0.03,0,1.48,0.27));              // eye band
 g.add(ell(glow(0xff2e2e,2.8),0.07,0.07,0.04,0,0.92,0.37));
 const shield=ell(M(0x8a4a34,0.4,0.8,0.2),0.4,0.52,0.06,-0.52,0.92,0.3,0,0.35);g.add(shield);
 g.add(ell(glow(0xff8a3d,1.8),0.04,0.42,0.03,-0.56,0.92,0.37,0,0.35));
 const cannon=mesh(cyl(0.09,0.13,1.0,16),dark,0.56,1.16,0.34);cannon.rotation.x=Math.PI/2.15;g.add(cannon);
 g.add(ell(glow(0xff2e2e,2.8),0.08,0.08,0.05,0.56,1.3,0.8));
 const ring=mesh(tor(0.52,0.03),glow(0xff3d5e,2),0,0.94,0);ring.rotation.x=Math.PI/2;g.add(ring);
 for(let i=0;i<5;i++){const sp=mesh(cone(0.06,0.4,9),org,-0.3+i*0.15,1.82,-0.08);
  sp.rotation.x=-0.35;g.add(sp);}                                       // crown spikes
 for(const s of[-1,1]){g.add(mesh(cyl(0.05,0.07,0.5,12),dark,s*0.26,1.66,-0.26));
  g.add(ell(glow(0xff8a3d,2.2),0.055,0.055,0.055,s*0.26,1.94,-0.26));}  // exhausts
 for(let i=0;i<4;i++)g.add(ell(dark,0.04,0.12,0.03,-0.2+i*0.13,0.62,0.34)); // vents
 return g;
}
function artillery(){ // tripod mortar: round tanks, triple tubes, ammo orbs
 const g=new THREE.Group(),body=M(0x524a66,0.36,0.86),dark=M(0x2a2438,0.6,0.75),
  pink=M(0xa83a66,0.4,0.72,0.4);
 for(let i=0;i<3;i++){const a=i/3*Math.PI*2+0.5;
  g.add(seg(dark,0.055,[Math.cos(a)*0.24,0.62,Math.sin(a)*0.24],[Math.cos(a)*0.72,0.06,Math.sin(a)*0.72]));
  g.add(ell(dark,0.14,0.05,0.14,Math.cos(a)*0.76,0.04,Math.sin(a)*0.76));} // tripod feet
 g.add(ell(body,0.4,0.34,0.38,0,0.72,0));                               // round hull
 g.add(shell(pink,0.42,0.18,0,0.92,0,2.6));
 for(const s of[-1,1]){const tube=mesh(cyl(0.1,0.14,1.15,16),dark,s*0.18,1.22,0.14);
  tube.rotation.x=-0.85;g.add(tube);
  const muz=mesh(cyl(0.13,0.13,0.16,16),pink,s*0.18,1.58,0.52);muz.rotation.x=-0.85;g.add(muz);
  g.add(ell(glow(0xff3d7e,2.6),0.09,0.09,0.05,s*0.18,1.64,0.58));
  g.add(ell(body,0.17,0.26,0.17,s*0.44,0.66,-0.1));                     // side tanks
  g.add(ell(glow(0xff3d7e,2),0.05,0.12,0.03,s*0.58,0.66,0.02));}
 const tube3=mesh(cyl(0.065,0.09,1.3,14),dark,0.42,1.38,-0.05);
 tube3.rotation.x=-0.6;tube3.rotation.z=-0.22;g.add(tube3);
 g.add(ell(glow(0xff3d7e,2.8),0.07,0.07,0.05,0.56,1.88,0.3));
 g.add(ell(glow(0xff3d7e,3),0.13,0.035,0.03,0,0.82,0.38));              // eye band
 for(let i=0;i<4;i++)g.add(ell(M(0xc9a44d,0.42,0.85),0.07,0.11,0.07,-0.3+i*0.2,0.42,0.36)); // shells
 const ant=mesh(cyl(0.012,0.012,0.66,8),dark,0.3,1.3,-0.36);ant.rotation.z=-0.2;g.add(ant);
 g.add(ell(glow(0xff3d7e,2.8),0.04,0.04,0.04,0.37,1.62,-0.36));
 return g;
}
function commander(){ // tall robed elite: cone cloak, halo, staff, crown fins
 const g=new THREE.Group(),body=M(0x4e4470,0.4,0.8),dark=M(0x2a2342,0.55,0.8),
  pur=M(0x7a5ab0,0.38,0.75,0.45);
 const cloakPts=[new THREE.Vector2(0.42,0.02),new THREE.Vector2(0.34,0.5),
  new THREE.Vector2(0.24,1.0),new THREE.Vector2(0.27,1.34)];
 const cloak=mesh(new THREE.LatheGeometry(cloakPts,24),M(0x3a2a5e,0.8,0.25),0,0,0);
 cloak.scale.z=0.85;g.add(cloak);
 const hem=mesh(tor(0.4,0.03),pur,0,0.1,0);hem.rotation.x=Math.PI/2;hem.scale.set(1,0.85,1);g.add(hem);
 g.add(ell(body,0.3,0.34,0.24,0,1.42,0));                               // chest
 g.add(shell(pur,0.32,0.3,0,1.46,0,2.3));
 g.add(ell(glow(0xc44dff,3),0.09,0.09,0.05,0,1.46,0.26));               // core
 g.add(ell(M(0xd8c8e8,0.6,0.2),0.15,0.19,0.16,0,1.9,0.01));             // pale mask face
 g.add(ell(glow(0xe08aff,3.4),0.1,0.028,0.02,0,1.94,0.16));             // visor eyes
 g.add(ell(dark,0.05,0.08,0.04,0,1.78,0.14));                           // mask mouth grille
 for(const s of[-1,1]){
  g.add(ell(pur,0.17,0.13,0.17,s*0.36,1.62,0));                         // pauldrons
  g.add(seg(dark,0.06,[s*0.4,1.56,0.02],[s*0.54,1.14,0.14]));           // arms
  for(let i=0;i<3;i++){const claw=mesh(cone(0.035,0.4,9),pur,s*0.54+(i-1)*0.09,0.86,0.24);
   claw.rotation.x=2.5;claw.rotation.z=s*0.2;g.add(claw);}              // long claws
  const fin=ell(pur,0.035,0.26,0.14,s*0.16,2.14,-0.04,0,0,s*-0.32);g.add(fin); // crown fins
  const ant=mesh(cyl(0.012,0.012,0.85,8),dark,s*0.22,2.34,-0.08);ant.rotation.z=s*-0.32;g.add(ant);
  g.add(ell(glow(0xc44dff,3),0.045,0.045,0.045,s*0.36,2.74,-0.08));}
 const halo=mesh(tor(0.4,0.022),glow(0xc44dff,2.4),0,2.22,0);
 halo.rotation.x=Math.PI/2.4;g.add(halo);
 const staff=mesh(cyl(0.028,0.04,2.4,12),dark,0.68,1.2,0.3);staff.rotation.z=0.08;g.add(staff);
 g.add(ell(glow(0xe08aff,3.2),0.11,0.13,0.11,0.78,2.48,0.3));
 const sRing=mesh(tor(0.2,0.026),pur,0.78,2.48,0.3);sRing.rotation.y=0.6;g.add(sRing);
 for(let i=0;i<4;i++){const sp=mesh(cone(0.05,0.38,9),pur,0,1.66-i*0.3,-0.28-i*0.03);
  sp.rotation.x=-0.8;g.add(sp);}                                        // spine spikes
 return g;
}
function core(){
 const g=new THREE.Group(),body=M(0x342a48,0.36,0.9),dark=M(0x1e1830,0.55,0.85),
  pink=M(0xff2e63,0.32,0.65,0.6);
 g.add(mesh(cyl(0.55,0.78,0.36,14),dark,0,0.2,0));
 const base=mesh(tor(0.68,0.045),pink,0,0.42,0);base.rotation.x=Math.PI/2;g.add(base);
 const towerPts=[new THREE.Vector2(0.48,0.36),new THREE.Vector2(0.36,1.1),
  new THREE.Vector2(0.3,1.8),new THREE.Vector2(0.38,2.0)];
 g.add(mesh(new THREE.LatheGeometry(towerPts,20),body,0,0,0));
 for(let i=0;i<4;i++){const a=i*Math.PI/2+0.4;
  g.add(ell(pink,0.045,0.55,0.045,Math.cos(a)*0.38,1.15,Math.sin(a)*0.38));}
 g.add(ell(glow(0xff2e63,2.1),0.46,0.46,0.46,0,2.34,0));
 g.add(ell(glow(0xffffff,2.8),0.2,0.2,0.14,0,2.34,0.36));
 g.add(ell(dark,0.36,0.09,0.28,0,2.84,0));
 for(let i=0;i<3;i++){const ring=mesh(tor(0.78+i*0.24,0.038),
   i===1?glow(0xd8b36a,1.6):pink,0,2.34,0);
  ring.rotation.x=Math.PI/2+i*0.42;ring.rotation.y=i*0.7;ring.name='coreRing'+i;g.add(ring);}
 for(let i=0;i<6;i++){const a=i*Math.PI/3;
  const fin=ell(body,0.05,0.5,0.18,Math.cos(a)*0.64,0.82,Math.sin(a)*0.64,0,-a,Math.cos(a)*0.25);
  g.add(fin);
  g.add(ell(glow(0xff2e63,2.4),0.045,0.045,0.045,Math.cos(a)*0.74,1.34,Math.sin(a)*0.74));}
 for(let i=0;i<8;i++){const a=i*Math.PI/4;
  const shard=mesh(cone(0.1,0.5,8),pink,Math.cos(a)*1.12,2.34+Math.sin(i*2.2)*0.3,Math.sin(a)*1.12);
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
 const mat=new THREE.MeshStandardMaterial({color:0x7ee7ff,transparent:true,opacity:0.5,
  emissive:0x1899c8,emissiveIntensity:0.85,roughness:0.2,metalness:0,depthWrite:false});
 src.traverse(o=>{if(o.isMesh){o.material=mat;o.castShadow=false;}});
 return src;
}
export {M,glow,mesh,box,cyl,sph};

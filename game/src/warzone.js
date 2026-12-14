// Warzone dressing: smoke columns, searchlights, crashed drone,
// barricades, hedgehogs, supply crates, broken elevated rail.
import * as THREE from '../vendor/three.module.min.js';
import {M,glow,mesh,box,cyl,sph} from './units3d.js';
import {rubble,hazard} from './textures.js';

function smoke(group,x,y,z,scale=1,dark=0x2e2418){
 for(let i=0;i<7;i++){const r=(0.32+i*0.13)*scale;
  const puff=mesh(sph(r,12),new THREE.MeshBasicMaterial({color:dark,transparent:true,
   opacity:0.3-i*0.03,depthWrite:false}),x+Math.sin(i*1.7)*0.22*scale,y+i*0.52*scale,z+Math.cos(i*1.3)*0.16*scale);
  puff.name='smokePuff';puff.castShadow=false;puff.userData.phase=i*0.9+x;group.add(puff);}
}
function fire(group,x,y,z,s=1){
 const outer=mesh(new THREE.ConeGeometry(0.55*s,1.45*s,14),
  new THREE.MeshBasicMaterial({color:0xff7a2e,transparent:true,opacity:0.85,depthWrite:false}),x,y+0.55*s,z);
 outer.name='fireGlow';outer.castShadow=false;group.add(outer);
 const inner=mesh(new THREE.ConeGeometry(0.22*s,0.75*s,12),
  new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0.92,depthWrite:false}),x,y+0.32*s,z);
 inner.name='fireGlow';inner.castShadow=false;group.add(inner);
 const glowDisc=mesh(new THREE.CircleGeometry(0.85*s,24),
  new THREE.MeshBasicMaterial({color:0xff9a3d,transparent:true,opacity:0.3,depthWrite:false}),x,y+0.03,z);
 glowDisc.rotation.x=-Math.PI/2;glowDisc.castShadow=false;group.add(glowDisc);
}
function jersey(group,x,z,rot,seed){
 const g=new THREE.Group();g.position.set(x,-0.48,z);g.rotation.y=rot;
 const hz=new THREE.MeshStandardMaterial({map:hazard(seed,'#e0a83d'),roughness:0.8,metalness:0.3});
 const body=new THREE.Mesh(box(1.7,0.62,0.42),[hz,hz,M(0x3a465c,0.9,0.2),hz,hz,hz]);
 body.position.y=0.34;body.castShadow=true;body.receiveShadow=true;g.add(body);
 g.add(mesh(box(1.8,0.16,0.62),M(0x2a3444,0.92,0.18),0,0.08,0));
 g.add(mesh(box(1.72,0.06,0.05),glow(0xffd166,1.3),0,0.68,0.2));
 group.add(g);
}
function hedgehog(group,x,z,rot){
 const g=new THREE.Group();g.position.set(x,-0.5,z);g.rotation.y=rot;
 for(let i=0;i<3;i++){const beam=mesh(box(0.13,1.35,0.13),M(0x3a2e1e,0.65,0.6),0,0.48,0);
  beam.rotation.z=(i-1)*0.85;beam.rotation.x=i===1?0.85:0;g.add(beam);}
 g.add(mesh(sph(0.11),glow(0xff5a4e,1.6),0,0.95,0));
 group.add(g);
}
function drone(group,x,z,rot){
 const g=new THREE.Group();g.position.set(x,-0.42,z);g.rotation.y=rot;g.rotation.z=0.16;
 g.add(mesh(box(0.95,0.3,0.7),M(0x1e2838,0.55,0.65),0,0.28,0));
 g.add(mesh(sph(0.17,16),glow(0xff2e2e,2.2),0.3,0.34,0.36));
 for(const[ax,az]of[[-0.62,-0.45],[0.62,-0.45],[-0.62,0.45],[0.62,0.45]]){
  g.add(mesh(box(Math.abs(ax)*1.4,0.06,0.08),M(0x2a3444,0.7,0.5),ax*0.55,0.42,az));
  const ring=mesh(new THREE.TorusGeometry(0.26,0.035,8,24),M(0x3a465c,0.65,0.55),ax,0.46,az);
  ring.rotation.x=Math.PI/2;g.add(ring);
  for(let i=0;i<3;i++){const blade=mesh(box(0.44,0.025,0.07),M(0x7e93a8,0.6,0.55),ax,0.47,az);
   blade.rotation.y=i*Math.PI/3;g.add(blade);}}
 fire(g,0.1,0.42,0,0.75);smoke(g,0.1,1.15,0,0.7);
 group.add(g);
}
function crates(group,x,z,rot,th){
 const g=new THREE.Group();g.position.set(x,-0.52,z);g.rotation.y=rot;
 const spots=[[0,0.3,0,0.62],[0.66,0.26,0.12,0.52],[0.2,0.86,-0.05,0.5],[-0.6,0.24,0.3,0.46]];
 spots.forEach(([cx,cy,cz,s],i)=>{
  const crate=mesh(box(s,s,s),M(i%2?0x5c4a2e:0x4a4a34,0.8,0.35),cx,cy,cz);crate.rotation.y=i*0.24;g.add(crate);
  g.add(mesh(box(s*1.02,0.055,s*1.02),glow(th.glow,1.1),cx,cy+s*0.32,cz));
  g.add(mesh(box(0.07,s*0.7,0.07),M(0x141c2a,0.75,0.45),cx+s*0.36,cy,cz+s*0.36));});
 group.add(g);
}
export function addWarzone(group,th,rnd,mission){
 // smoke columns rising from ruined blocks and wrecks
 smoke(group,-9.5,4.6,-10.5,1.5);smoke(group,5.2,3.4,-11.5,1.15);
 smoke(group,-12.8,5,-0.5,1.35);smoke(group,12.8,5.4,0,1.25);
 smoke(group,11.4,0.8,-7.7,0.8);smoke(group,-11.2,0.8,7.7,0.75);
 // searchlight beams sweeping from relay towers
 for(const[sx,sz,tilt,ry]of[[-5.55,-5.55,0.72,0.6],[5.55,-5.55,0.8,-0.5],[-5.55,3.4,0.9,1.1]]){
  const beam=mesh(new THREE.ConeGeometry(0.65,10,20,1,true),
   new THREE.MeshBasicMaterial({color:0xbfefff,transparent:true,opacity:0.035,
    side:THREE.DoubleSide,depthWrite:false}),sx,3.4,sz);
  beam.rotation.z=tilt;beam.rotation.y=ry;beam.name='searchlight';
  beam.userData.baseTilt=tilt;beam.castShadow=false;group.add(beam);
  group.add(mesh(sph(0.14,12),glow(0xd8f7ff,2.2),sx,6.2,sz));}
 // broken elevated rail crossing behind the battlefield
 const rail=new THREE.Group();rail.position.set(-2,0,-14.5);rail.rotation.y=0.08;
 for(let i=0;i<5;i++){const px=-9+i*4.6;
  rail.add(mesh(box(0.65,4.6,0.65),M(0x232c3a,0.85,0.4),px,1.75,0));
  rail.add(mesh(box(1.3,0.4,1.1),M(0x2a3444,0.85,0.4),px,4.15,0));}
 const deck=mesh(box(19,0.42,2.1),M(0x2c3646,0.8,0.45),-1.5,4.55,0);rail.add(deck);
 for(const s of[-1,1])rail.add(mesh(box(19,0.09,0.09),glow(th.glow,1.2),-1.5,4.86,s*0.85));
 const broken=mesh(box(3.4,0.4,2),new THREE.MeshStandardMaterial({map:rubble(77),roughness:0.95,metalness:0.2}),9.6,3.9,0.4);
 broken.rotation.z=-0.42;rail.add(broken);
 const train=mesh(box(4.6,1.15,1.7),M(0x36445a,0.6,0.55),-4.5,5.35,0);rail.add(train);
 rail.add(mesh(box(4.2,0.34,0.06),glow(0xffca7a,1.5),-4.5,5.55,0.87));
 rail.add(mesh(box(4.65,0.14,1.75),glow(th.glow,1.1),-4.5,5.98,0));
 fire(rail,8.2,4.75,0.3,0.9);smoke(rail,8.2,5.8,0.3,0.85);
 group.add(rail);
 // street-level war dressing, clear of the 9x9 fight area
 jersey(group,-3.9,5.55,0,mission*3+1);jersey(group,3.9,5.55,0,mission*3+2);
 jersey(group,-5.55,-3.8,Math.PI/2,mission*3+3);jersey(group,5.55,4.7,Math.PI/2,mission*3+4);
 hedgehog(group,-5.55,1.9,0.5);hedgehog(group,5.55,-1.9,1.1);hedgehog(group,-1.9,-5.55,0.2);
 drone(group,10.8,10.6,0.7);drone(group,-10.7,-10.6,-0.5);
 crates(group,-5.35,-4.6,0.4,th);crates(group,10.6,9.9,-0.3,th);crates(group,-10.8,1.8,0.9,th);
 // scattered shell casings and glowing debris on the streets
 for(let i=0;i<42;i++){const a=rnd()*Math.PI*2,d=4.6+rnd()*1.2;
  const casing=mesh(cyl(0.028,0.034,0.16,8),M(0xc9a44d,0.4,0.9),Math.cos(a)*d,-0.44,Math.sin(a)*d);
  casing.rotation.z=Math.PI/2;casing.rotation.y=rnd()*3;casing.castShadow=false;group.add(casing);}
}
export function addBoardWar(group,th,rnd,mission){
 // fresh explosion scars with fire, smoke and thrown debris
 for(const[fx,fz,s]of[[-5.35,-5.35,1],[5.35,5.35,0.9],[-5.35,5.35,0.8]]){
  fire(group,fx,-0.05,fz,s);smoke(group,fx,0.9*s,fz,0.72*s);
  for(let i=0;i<9;i++){const a=i/9*Math.PI*2;
   const chunk=mesh(box(0.14+rnd()*0.22,0.1+rnd()*0.16,0.14+rnd()*0.22),
    M(rnd()>0.5?0x4a5a72:0x2c3646,0.95,0.12),fx+Math.cos(a)*(0.7+rnd()*0.8),0.04,fz+Math.sin(a)*(0.7+rnd()*0.8));
   chunk.rotation.y=rnd()*3;group.add(chunk);}}
 // signal pylons: hijack network made physical at the field edges
 for(const[px,pz,mine]of[[-5.55,0.2,true],[5.55,-0.4,false],[0.3,5.55,true],[-0.5,-5.55,false]]){
  const col=mine?0x37e0ff:0xff5a4e;
  group.add(mesh(cyl(0.09,0.2,1.7,8),M(0x232c3a,0.65,0.6),px,0.8,pz));
  const orb=mesh(sph(0.17,16),glow(col,2.5),px,1.82,pz);orb.name='relayOrb';group.add(orb);
  const ring=mesh(new THREE.TorusGeometry(0.34,0.025,8,32),glow(col,1.8),px,1.82,pz);
  ring.rotation.x=Math.PI/2.4;ring.name='relayRing';group.add(ring);}
}

export function addPlaza(group,mission){
 // painted plaza rings and scorched cracks: terrain detail that reads top-side
 for(const[pr,pc,po]of[[3.4,0xffd166,0.3],[5.2,0x37e0ff,0.18],[6.8,0xff6a3d,0.18]]){
  const ring=mesh(new THREE.RingGeometry(pr-0.09,pr,64),
   new THREE.MeshBasicMaterial({color:pc,transparent:true,opacity:po,depthWrite:false}),0,-0.028,0);
  ring.rotation.x=-Math.PI/2;ring.castShadow=false;group.add(ring);}
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2; // radial plaza ticks
  const tick=mesh(box(0.55,0.02,0.11),glow(i%2?0xffd166:0x37e0ff,0.7),
   Math.cos(a)*4.3,-0.022,Math.sin(a)*4.3);tick.rotation.y=-a;tick.castShadow=false;group.add(tick);}
 let cs=mission*53+7;const crnd=()=>{cs=(cs*1103515245+12345)%2147483648;return cs/2147483648;};
 for(let i=0;i<26;i++){let cx=(crnd()-0.5)*14,cz=(crnd()-0.5)*14; // glowing battle cracks
  for(let seg=0;seg<4;seg++){const nx=cx+(crnd()-0.5)*1.3,nz=cz+(crnd()-0.5)*1.3;
   const len=Math.hypot(nx-cx,nz-cz);
   const crack=mesh(box(len,0.018,0.045),glow(seg%2?0xff6a3d:0xffd166,1.15),
    (cx+nx)/2,-0.02,(cz+nz)/2);crack.rotation.y=-Math.atan2(nz-cz,nx-cx);
   crack.castShadow=false;group.add(crack);cx=nx;cz=nz;}}
}

// Central digital breach: reactor tower, server stacks, hologram panels,
// elevated walkways, generators, cables, floating corrupted fragments.
// Sits behind / beside the 9x9 lanes so units stay readable.
export function addBreach(group,th,rnd,mission){
 const steel=M(0x232e3e,0.42,0.88),dark=M(0x121a28,0.55,0.82),
  cyan=glow(0x37e0ff,2.2),mag=glow(0xff3dc8,2),red=glow(0xff3d4e,2.2);
 // breach reactor: tapered tower + glowing core + rotating rings, back centre
 const bx=-1.5,bz=-12.2;
 group.add(mesh(cyl(1.5,2.1,0.7,10),dark,bx,-0.2,bz));
 group.add(mesh(cyl(0.55,1.05,5.6,10),steel,bx,2.9,bz));
 for(let i=0;i<6;i++){const a=i*Math.PI/3;
  group.add(mesh(box(0.13,4.6,0.13),i%2?cyan:mag,bx+Math.cos(a)*0.82,2.9,bz+Math.sin(a)*0.82));}
 const coreBall=mesh(sph(0.95,26),glow(0x9beaff,2.4),bx,6.6,bz);group.add(coreBall);
 group.add(mesh(sph(0.42,20),glow(0xffffff,3),bx,6.6,bz+0.55));
 for(let i=0;i<3;i++){const ring=mesh(new THREE.TorusGeometry(1.5+i*0.55,0.045,10,56),
   i===1?mag:cyan,bx,6.6,bz);
  ring.rotation.x=Math.PI/2.3+i*0.35;ring.rotation.y=i*0.7;ring.name='breachRing';group.add(ring);}
 group.add(mesh(cyl(0.1,0.5,7,12),new THREE.MeshBasicMaterial({color:0x37e0ff,transparent:true,
  opacity:0.14,depthWrite:false}),bx,10.6,bz)); // energy beam to sky
 // server towers flanking the reactor: stacked racks, blinking strips
 for(const[sx,sz,sh]of[[-7.6,-11.6,7.4],[5.2,-11.8,6.2],[-11.8,-6.5,5.4],[10.8,-7.5,5.8]]){
  const tw=new THREE.Group();tw.position.set(sx,-0.55,sz);tw.rotation.y=(rnd()-0.5)*0.2;
  tw.add(mesh(box(1.7,sh,1.25),steel,0,sh/2,0));
  tw.add(mesh(box(1.9,0.3,1.45),dark,0,sh+0.15,0));
  for(let i=0;i<Math.floor(sh/0.62);i++){
   tw.add(mesh(box(1.45,0.09,0.06),i%3?cyan:red,0,0.5+i*0.62,0.66));
   tw.add(mesh(box(0.5,0.34,0.05),dark,-0.4,0.5+i*0.62,0.65));}
  tw.add(mesh(cyl(0.03,0.03,1.6,6),dark,0.6,sh+1,0));
  tw.add(mesh(sph(0.09),red,0.6,sh+1.85,0));
  group.add(tw);}
 // hologram control panels hovering at lane edges (objective read)
 for(const[hx,hz,ry]of[[-6.4,-4.6,0.7],[6.4,-4.6,-0.7],[-6.4,4.4,2.2],[6.4,4.4,-2.2]]){
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(1.9,1.25),
   new THREE.MeshBasicMaterial({color:0x37e0ff,transparent:true,opacity:0.4,
    side:THREE.DoubleSide,depthWrite:false}));
  panel.position.set(hx,2.1,hz);panel.rotation.y=ry;panel.name='holoPanel';
  panel.userData.phase=hx+hz;panel.castShadow=false;group.add(panel);
  const frame=mesh(box(2.0,0.07,0.07),cyan,hx,2.76,hz);frame.rotation.y=ry;group.add(frame);
  group.add(mesh(cyl(0.05,0.09,1.5,8),dark,hx,0.7,hz));}
 // elevated walkways along both flanks with rails and support legs
 for(const s of[-1,1]){
  const wx=s*10.4;
  group.add(mesh(box(1.5,0.18,13.5),steel,wx,2.55,-1));
  for(const rz of[-7.4,5.4])group.add(mesh(box(1.5,0.18,0.3),dark,wx,2.55,rz));
  for(let i=0;i<7;i++){const lz=-6.6+i*1.9;
   group.add(mesh(box(0.16,3.1,0.16),dark,wx-0.6,1.0,lz));
   group.add(mesh(box(0.16,3.1,0.16),dark,wx+0.6,1.0,lz));
   group.add(mesh(sph(0.07),cyan,wx-0.72,3.25,lz));}
  for(const rx of[-0.72,0.72])group.add(mesh(box(0.06,0.06,13.5),cyan,wx+rx,3.28,-1));
  group.add(mesh(box(1.3,0.9,2.2),dark,wx,3.1,-4.6)); // walkway control booth
  group.add(mesh(box(1.34,0.3,2.24),cyan,wx,3.42,-4.6));}
 // generators + vents + cable runs feeding the breach
 for(const[gx,gz]of[[-8.8,6.8],[8.8,6.8],[-8.8,-8.6],[8.6,-9.2]]){
  group.add(mesh(box(1.7,1.15,1.15),steel,gx,0.05,gz));
  group.add(mesh(cyl(0.3,0.3,0.9,12),dark,gx+0.45,0.95,gz));
  group.add(mesh(sph(0.1),mag,gx-0.5,0.72,gz+0.6));
  for(let i=0;i<4;i++)group.add(mesh(box(0.09,0.7,0.06),cyan,gx-0.66+i*0.3,0.08,gz+0.6));}
 for(const[cx,cz]of[[-4.5,-8.8],[2.5,-9.2]]){ // thick cables reactor -> plaza pylons
  const curve=new THREE.QuadraticBezierCurve3(
   new THREE.Vector3(bx,3.4,bz),new THREE.Vector3(cx,0.4,cz),new THREE.Vector3(cx*0.7,0.1,-5.4));
  const tube=new THREE.Mesh(new THREE.TubeGeometry(curve,20,0.07,7),dark);
  tube.castShadow=false;group.add(tube);
  const pulse=new THREE.Mesh(new THREE.TubeGeometry(curve,20,0.028,6),
   new THREE.MeshBasicMaterial({color:0xff3dc8,transparent:true,opacity:0.75,depthWrite:false}));
  pulse.castShadow=false;group.add(pulse);}
 // floating corrupted fragments around the reactor and lanes
 for(let i=0;i<26;i++){const a=rnd()*Math.PI*2,d=2.2+rnd()*6.5;
  const frag=mesh(new THREE.OctahedronGeometry(0.09+rnd()*0.17),
   i%3?cyan:mag,bx+Math.cos(a)*d,1.2+rnd()*5.4,bz+Math.sin(a)*d*0.55);
  frag.name='breachFrag';frag.userData={y0:frag.position.y,phase:rnd()*6};
  frag.castShadow=false;group.add(frag);}
 // digital particle field: cyan data motes + magenta anomaly sparks
 for(const[col,n,sz]of[[0x7ee7ff,340,0.06],[0xff3dc8,130,0.075]]){
  const geo=new THREE.BufferGeometry(),pts=[];
  for(let i=0;i<n;i++){const a=rnd()*Math.PI*2,d=1.5+rnd()*10;
   pts.push(bx+Math.cos(a)*d,rnd()*6.5,bz+Math.sin(a)*d*0.7+3);}
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  const p=new THREE.Points(geo,new THREE.PointsMaterial({color:col,size:sz,
   transparent:true,opacity:0.8,depthWrite:false}));
  p.name='embers';group.add(p);}
 // glitch signage slabs on side structures
 for(const[sx,sz,ry]of[[-9.6,-2.5,Math.PI/2],[9.6,-2.5,-Math.PI/2]]){
  const slab=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.5),
   new THREE.MeshBasicMaterial({color:0xff3dc8,transparent:true,opacity:0.3,
    side:THREE.DoubleSide,depthWrite:false}));
  slab.position.set(sx,3.6,sz);slab.rotation.y=ry;slab.name='holoPanel';
  slab.userData.phase=sx;slab.castShadow=false;group.add(slab);}
}

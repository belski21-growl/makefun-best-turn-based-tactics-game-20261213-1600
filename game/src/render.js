// Three.js battlefield: wide isometric 3D warzone filling the frame,
// streets and ruined buildings around the board, armored units,
// telegraphed intent, hijack network, temporal ghosts. Mechanics: engine.js.
import * as THREE from '../vendor/three.module.min.js';
import {G,reachable,networkLinks} from './engine.js';
import {buildUnit,ghostOf,M,glow,mesh,box,cyl,sph} from './units3d.js';

const THEMES={
 ash:{sky:0x0d2c52,fog:0x16365e,tile:0x93adc6,tile2:0x7f9ab6,prop:0x51677f,sun:0xffc98a,amb:0x8fc8ff,glow:0x54e0ff,ground:0x22344c},
 iron:{sky:0x07263e,fog:0x0d3a52,tile:0x88aec0,tile2:0x7198ac,prop:0x406276,sun:0xaef4ff,amb:0x7ee7ff,glow:0x37e0ff,ground:0x1a3044},
 city:{sky:0x1a1450,fog:0x2a2066,tile:0x969ac6,tile2:0x7e82b4,prop:0x4e4c88,sun:0xffb0ec,amb:0xa8a0ff,glow:0xff5ce1,ground:0x26204c},
 core:{sky:0x240a34,fog:0x3d1145,tile:0x9e80a8,tile2:0x866a96,prop:0x5e466e,sun:0xff8aa8,amb:0xc49aff,glow:0xff2e63,ground:0x2e1a3c}};
const THEME_OF=['ash','iron','city','core'];
let renderer,scene,camera,labelCv,labelCtx,tileMeshes=[],unitObjs=new Map();
let dynGroup,boardGroup,envGroup,builtKey='',W=1280,H=720;
const ray=new THREE.Raycaster();
const V=(x,y,z=0)=>new THREE.Vector3(x-4,z,y-4);
const COND='"Noto Sans Display Condensed","Arial Narrow",sans-serif';
const MONO='"DejaVu Sans Mono",Consolas,monospace';
const CAM=new THREE.Vector3(8.4,8.6,8.4),LOOK=new THREE.Vector3(0,-0.2,0.2);

function init(){
 const wrap=document.getElementById('wrap');
 renderer=new THREE.WebGLRenderer({antialias:true});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 renderer.domElement.id='gl';
 wrap.insertBefore(renderer.domElement,wrap.firstChild);
 labelCv=document.createElement('canvas');labelCv.id='labels';
 labelCv.style.cssText='position:absolute;inset:0;pointer-events:none';
 wrap.insertBefore(labelCv,document.getElementById('mission'));
 labelCtx=labelCv.getContext('2d');
 scene=new THREE.Scene();
 camera=new THREE.PerspectiveCamera(40,16/9,0.1,220);
 camera.position.copy(CAM);camera.lookAt(LOOK);
 scene.add(new THREE.HemisphereLight(0xd6efff,0x24384e,1.45));
 const sun=new THREE.DirectionalLight(0xffc98a,2.7);sun.position.set(-10,16,7);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13});
 sun.shadow.bias=-0.0004;scene.add(sun);scene.userData.sun=sun;
 const rim=new THREE.DirectionalLight(0x54e0ff,1.15);rim.position.set(11,7,-11);scene.add(rim);
 envGroup=new THREE.Group();boardGroup=new THREE.Group();dynGroup=new THREE.Group();
 scene.add(envGroup,boardGroup,dynGroup);
}
function seeded(n){let s=n*9973+7;return()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648;};}
function windowTexture(base,lit,seed){
 const cv=document.createElement('canvas');cv.width=128;cv.height=256;const c=cv.getContext('2d');
 c.fillStyle=base;c.fillRect(0,0,128,256);const rnd=seeded(seed);
 for(let y=8;y<248;y+=13)for(let x=8;x<120;x+=13){
  c.fillStyle=rnd()>0.42?lit:'rgba(16,34,58,.95)';c.globalAlpha=0.35+rnd()*0.65;
  c.fillRect(x,y,7,8);}
 c.globalAlpha=1;return new THREE.CanvasTexture(cv);
}
function building(x,z,w,h,d,th,rnd,ruined=false){
 const g=new THREE.Group();g.position.set(x,-0.55,z);g.rotation.y=(rnd()-0.5)*0.14;
 const wt=windowTexture('#2a4562','#ffd9a0',Math.floor(x*31+z*17+h*7));
 const mat=new THREE.MeshStandardMaterial({map:wt,roughness:0.82,metalness:0.25,
  emissive:0xffffff,emissiveMap:wt,emissiveIntensity:0.42});
 const body=mesh(box(w,h,d),mat,0,h/2,0);g.add(body);
 g.add(mesh(box(w+0.18,0.22,d+0.18),M(0x182c44,0.8,0.5),0,h+0.1,0));       // roof slab
 g.add(mesh(box(w*0.4,0.5,d*0.4),M(0x2c4258,0.7,0.6),w*0.2,h+0.4,0));      // rooftop unit
 g.add(mesh(sph(0.09),glow(0xff5a4e,2.2),-w*0.35,h+0.35,-d*0.3));          // beacon
 if(ruined){ // collapsed corner: tilted slab + rubble + exposed glow
  const slab=mesh(box(w*0.7,0.24,d*0.8),M(0x39526e,0.9,0.3),w*0.45,h*0.42,d*0.3);
  slab.rotation.z=0.62;slab.rotation.x=0.2;g.add(slab);
  for(let i=0;i<6;i++)g.add(mesh(box(0.3+rnd()*0.5,0.25+rnd()*0.4,0.3+rnd()*0.5),
   M(0x46586c,0.95,0.2),(rnd()-0.5)*w*1.5,0.18,(rnd()-0.5)*d*1.5));
  g.add(mesh(box(0.06,h*0.5,0.06),glow(th.glow,1.5),w/2+0.05,h*0.4,0));
 }
 envGroup.add(g);return g;
}
function streetLamp(x,z,th){
 const g=new THREE.Group();g.position.set(x,-0.55,z);
 g.add(mesh(cyl(0.045,0.07,2.6,8),M(0x2c4258,0.6,0.85),0,1.3,0));
 g.add(mesh(box(0.7,0.06,0.06),M(0x2c4258,0.6,0.85),0.3,2.58,0));
 g.add(mesh(sph(0.11),glow(0xffd9a0,2.4),0.62,2.5,0));
 const pt=new THREE.PointLight(0xffc98a,5,7,1.8);pt.position.set(0.62,2.45,0);g.add(pt);
 envGroup.add(g);
}
function wreck(x,z,rot,th){
 const g=new THREE.Group();g.position.set(x,-0.5,z);g.rotation.y=rot;
 g.add(mesh(box(1.9,0.42,0.85),M(0x4a3a30,0.75,0.6),0,0.34,0));
 g.add(mesh(box(0.95,0.4,0.78),M(0x39526e,0.6,0.7),-0.15,0.72,0));
 for(const[wx,wz]of[[-0.65,0.45],[0.65,0.45],[-0.65,-0.45],[0.65,-0.45]]){
  const wheel=mesh(cyl(0.21,0.21,0.14,14),M(0x141c26,0.9,0.3),wx,0.21,wz);
  wheel.rotation.x=Math.PI/2;g.add(wheel);}
 g.add(mesh(box(0.5,0.07,0.5),glow(0xff9a3d,1.2),0.55,0.6,0));
 envGroup.add(g);
}
function buildEnv(th){
 envGroup.clear();scene.background=new THREE.Color(th.sky);
 scene.fog=new THREE.Fog(th.fog,30,72);scene.userData.sun.color.set(th.sun);
 const rnd=seeded(G.mission+3);
 // wide city ground: streets around the board, not empty void
 const ground=mesh(new THREE.CircleGeometry(46,56),M(th.ground,0.95,0.15),0,-0.58,0);
 ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;envGroup.add(ground);
 const grid=new THREE.GridHelper(64,64,th.glow,0x1c4a72);
 grid.position.y=-0.56;grid.material.transparent=true;grid.material.opacity=0.22;envGroup.add(grid);
 // streets: dark asphalt bands with glowing lane markings flanking the board
 for(const[rx,rz,rot]of[[0,-7.6,0],[0,7.6,0],[-7.6,0,Math.PI/2],[7.6,0,Math.PI/2]]){
  const road=mesh(box(30,0.05,3.1),M(0x141f30,0.92,0.2),rx,-0.53,rz);road.rotation.y=rot;
  road.receiveShadow=true;envGroup.add(road);
  for(let i=-7;i<=7;i++){
   const dash=mesh(box(0.85,0.03,0.14),glow(0xffd166,0.85),
    rot?rx:rx+i*1.9,-0.49,rot?rz+i*1.9:rz);
   if(rot)dash.rotation.y=Math.PI/2;dash.castShadow=false;envGroup.add(dash);}
 }
 // MIDGROUND buildings hugging the board: clearly visible, varied heights
 const mid=[[-7.9,-7.9,3.4,7.5,3.2,1],[-3.9,-8.6,3,5.2,3,0],[0.4,-9.2,3.6,8.6,3.4,0],
  [4.6,-8.6,3,6,3,1],[8.3,-7.7,3.4,7.8,3.2,0],[-8.8,-3.7,3.2,5.6,3,0],[-9.2,0.6,3.4,8.2,3.2,1],
  [-8.8,4.6,3,4.8,3,0],[8.8,-3.3,3.2,6.4,3,0],[9.2,1,3.4,8.8,3.2,0],[8.8,5,3,5.4,3,1]];
 for(const[x,z,w,h,d,r]of mid)building(x,z,w,h,d,th,rnd,!!r);
 // FOREGROUND ruined blocks at bottom corners, framing the shot
 building(-8.2,8.6,3.6,3.2,3.2,th,rnd,true);
 building(8.6,8.4,3.8,3.9,3.4,th,rnd,true);
 building(-11.5,6.4,3,5.8,3,th,rnd,false);
 building(11.8,6.2,3,6.6,3,th,rnd,false);
 // BACKGROUND skyline, taller and further
 for(let i=0;i<24;i++){
  const a=Math.PI*(0.74+i/24*0.92)+rnd()*0.04,d=21+rnd()*7;
  building(Math.cos(a)*d,Math.sin(a)*d,2.4+rnd()*2.4,5+rnd()*9,2.6,th,rnd,rnd()>0.7);
 }
 // energy dome + beam over the district
 const dome=new THREE.Mesh(new THREE.SphereGeometry(17,30,15,0,Math.PI*2,0,Math.PI/2),
  new THREE.MeshBasicMaterial({color:th.glow,transparent:true,opacity:0.06,side:THREE.DoubleSide,depthWrite:false}));
 dome.position.y=-0.55;envGroup.add(dome);
 for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(17*Math.cos(i*0.4),0.03,8,80),
   new THREE.MeshBasicMaterial({color:th.glow,transparent:true,opacity:0.32}));
  ring.rotation.x=Math.PI/2;ring.position.y=-0.55+17*Math.sin(i*0.4);envGroup.add(ring);}
 envGroup.add(mesh(cyl(0.12,0.6,18,12),
  new THREE.MeshBasicMaterial({color:th.glow,transparent:true,opacity:0.25,depthWrite:false}),-8,8.5,-11));
 // relay towers, street lamps, wrecks, debris
 for(const[tx,tz,th2]of[[-6.8,-6.8,6.5],[7,-6.6,5.2],[-7,3.4,4.6]]){
  const tw=new THREE.Group();tw.position.set(tx,-0.55,tz);
  tw.add(mesh(cyl(0.09,0.32,th2,8),M(0x2c4258,0.6,0.85),0,th2/2,0));
  for(let i=1;i<=3;i++)tw.add(mesh(box(1.6-i*0.32,0.07,0.07),M(0x2c4258,0.6,0.85),0,th2*i/3.4,0));
  tw.add(mesh(sph(0.17),glow(0xff5a4e,2.4),0,th2+0.16,0));envGroup.add(tw);
 }
 for(const[lx,lz]of[[-6.2,-6.2],[6.2,-6.2],[-6.2,6.2],[6.2,6.2],[0,-6.4],[-6.4,0],[6.4,0]])
  streetLamp(lx,lz,th);
 wreck(-6.6,7.7,0.4,th);wreck(6.9,-7.7,-0.3,th);wreck(7.8,4.6,1.2,th);
 for(let i=0;i<46;i++){ // rubble scattered on streets and sidewalks
  const a=rnd()*Math.PI*2,d=6+rnd()*5.5;
  const rock=mesh(box(0.16+rnd()*0.5,0.12+rnd()*0.34,0.16+rnd()*0.5),
   M(rnd()>0.5?0x46586c:0x39526e,0.95,0.2),Math.cos(a)*d,-0.42,Math.sin(a)*d);
  rock.rotation.y=rnd()*3;envGroup.add(rock);
 }
 // giant mech silhouette behind skyline + mountains + stars
 const mech=new THREE.Group();mech.position.set(13,-0.55,-14);mech.rotation.y=-0.6;
 const mm=M(0x16283e,0.85,0.5);
 mech.add(mesh(box(2.1,3.2,1.3),mm,0,4.2,0));mech.add(mesh(sph(0.68),mm,0,6.4,0));
 for(const s of[-1,1]){mech.add(mesh(box(0.65,3.4,0.65),mm,s*1.55,3.9,0));
  mech.add(mesh(box(0.85,2.9,0.85),mm,s*0.68,1.35,0));}
 mech.add(mesh(box(0.85,0.14,0.06),glow(0xff2e63,2),0,6.45,0.64));
 mech.traverse(o=>{o.castShadow=false;});envGroup.add(mech);
 for(let i=0;i<7;i++){const a=Math.PI*(0.8+i*0.14);
  const mt=mesh(new THREE.ConeGeometry(4.2,5.5+i%3,6),M(0x142c48,0.95,0.1),
   Math.cos(a)*30,1.8,Math.sin(a)*30);mt.castShadow=false;envGroup.add(mt);}
 const starGeo=new THREE.BufferGeometry(),pts=[];
 for(let i=0;i<420;i++){const a=rnd()*Math.PI*2,e=0.25+rnd()*1.1,r=60;
  pts.push(Math.cos(a)*r*Math.cos(e),Math.sin(e)*r*0.55,Math.sin(a)*r*Math.cos(e));}
 starGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
 envGroup.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xcfeaff,size:0.16,transparent:true,opacity:0.8})));
}
function buildBoard(th){
 boardGroup.clear();tileMeshes=[];
 const slab=mesh(box(10.2,0.55,10.2),M(0x1c324e,0.7,0.7),0,-0.34,0);
 slab.receiveShadow=true;boardGroup.add(slab);
 boardGroup.add(mesh(box(10.42,0.13,10.42),glow(th.glow,0.75),0,-0.11,0));
 const rnd=seeded(G.mission*31+5);
 for(const row of G.tiles)for(const t of row){
  const h=0.17+(t.elev?0.36:0);
  const tile=mesh(box(0.95,h,0.95),M((t.x+t.y)%2?th.tile:th.tile2,0.48,0.55),t.x-4,h/2-0.06,t.y-4);
  tile.receiveShadow=true;tile.userData={x:t.x,y:t.y};boardGroup.add(tile);tileMeshes.push(tile);
  const edge=new THREE.LineSegments(new THREE.EdgesGeometry(box(0.96,h+0.01,0.96)),
   new THREE.LineBasicMaterial({color:th.glow,transparent:true,opacity:0.42}));
  edge.position.copy(tile.position);boardGroup.add(edge);
  if(rnd()>0.7)boardGroup.add(mesh(cyl(0.035,0.035,0.025,8),M(0x39526e,0.4,0.9),
   t.x-4+(rnd()-0.5)*0.6,h-0.045,t.y-4+(rnd()-0.5)*0.6));
  const topY=h-0.06;
  if(t.cover){
   const bh=t.cover===2?0.8:0.48;
   boardGroup.add(mesh(box(0.84,bh,0.25),M(th.prop,0.52,0.78),t.x-4,topY+bh/2,t.y-4+0.31));
   boardGroup.add(mesh(box(0.86,0.09,0.28),glow(t.cover===2?0xffd166:0x54e0ff,1.15),t.x-4,topY+bh+0.03,t.y-4+0.31));
   for(const s of[-1,1])boardGroup.add(mesh(box(0.12,bh*0.82,0.32),M(0x2c4258,0.6,0.85),t.x-4+s*0.35,topY+bh*0.41,t.y-4+0.31));
  }
  if(t.block&&!t.relay){
   const rh=1+rnd()*1;
   const ruin=mesh(box(0.88,rh,0.88),M(th.prop,0.82,0.42),t.x-4,topY+rh/2,t.y-4);
   ruin.rotation.y=(rnd()-0.5)*0.15;boardGroup.add(ruin);
   boardGroup.add(mesh(box(0.62,0.17,0.62),M(0x2c4258,0.82,0.42),t.x-4.1,topY+rh+0.07,t.y-4.05));
   boardGroup.add(mesh(box(0.32,0.05,0.03),glow(0xffd166,1.7),t.x-4,topY+rh*0.66,t.y-4+0.46));
  }
  if(t.boom){
   boardGroup.add(mesh(cyl(0.28,0.28,0.64,16),M(0xb45a1e,0.5,0.72),t.x-4,topY+0.32,t.y-4));
   const band=mesh(new THREE.TorusGeometry(0.29,0.032,8,24),glow(0xff9a3d,1.7),t.x-4,topY+0.5,t.y-4);
   band.rotation.x=Math.PI/2;boardGroup.add(band);
   boardGroup.add(mesh(sph(0.075),glow(0xffd166,2.3),t.x-4,topY+0.7,t.y-4));
  }
  if(t.relay){
   const col=G.relayMine?0x37e0ff:0xff5a4e;
   boardGroup.add(mesh(cyl(0.35,0.47,0.3,8),M(0x2c4258,0.5,0.88),t.x-4,topY+0.15,t.y-4));
   boardGroup.add(mesh(cyl(0.07,0.17,1.3,8),M(0x39526e,0.45,0.9),t.x-4,topY+0.93,t.y-4));
   const orb=mesh(sph(0.22,20),glow(col,2.3),t.x-4,topY+1.74,t.y-4);
   orb.name='relayOrb';boardGroup.add(orb);
   const ring=mesh(new THREE.TorusGeometry(0.42,0.03,10,36),glow(col,1.8),t.x-4,topY+1.74,t.y-4);
   ring.rotation.x=Math.PI/2.3;ring.name='relayRing';boardGroup.add(ring);
  }
  if(t.elev)boardGroup.add(mesh(box(0.52,0.05,0.52),glow(0xffd166,0.95),t.x-4,topY+0.03,t.y-4));
 }
}
function ensureBuilt(){
 const key=G.mission+'|'+G.relayMine+'|'+G.tiles.flat().map(t=>t.c).join('');
 if(key===builtKey)return;builtKey=key;
 const th=THEMES[THEME_OF[G.mission]];
 buildEnv(th);buildBoard(th);
 for(const[,o]of unitObjs)dynGroup.remove(o);unitObjs.clear();
}
function syncUnits(dt){
 const alive=new Set();
 for(const u of G.units){
  if(u.hp<=0)continue;alive.add(u.uid);
  let o=unitObjs.get(u.uid);
  if(!o){o=buildUnit(u);o.scale.setScalar(u.kind==='core'?1.15:1.38);o.position.copy(V(u.x,u.y,0.11));
   o.rotation.y=u.side==='player'?Math.PI*0.85:Math.PI*0.12;unitObjs.set(u.uid,o);dynGroup.add(o);}
  o.position.lerp(V(u.x,u.y,0.11),Math.min(1,dt*7));
  o.position.y=0.11+(u.kind==='core'?Math.sin(G.time*1.6)*0.07:Math.sin(G.time*2.2+u.anim)*0.018);
  const want=u.side==='player'?Math.PI*0.85:Math.PI*0.12;
  o.rotation.y+=(want-o.rotation.y)*Math.min(1,dt*6);
  if(u.kind==='core')o.traverse(n=>{if(n.name.startsWith('coreRing')){n.rotation.z+=dt*0.7;n.rotation.y+=dt*0.4;}});
  const dim=(u.moved&&u.acted&&u.side==='player')?0.55:1;
  o.traverse(n=>{if(n.isMesh){n.material.transparent=dim<1;n.material.opacity=dim;}});
 }
 for(const[uid,o]of unitObjs)if(!alive.has(uid)){dynGroup.remove(o);unitObjs.delete(uid);}
 const ring=boardGroup.getObjectByName('relayRing');
 if(ring)ring.rotation.z+=dt*1.4;
}
function flatRing(x,y,r,color,opacity=0.9,yOff=0.15){
 const ring=new THREE.Mesh(new THREE.RingGeometry(r*0.82,r,40),
  new THREE.MeshBasicMaterial({color,transparent:true,opacity,side:THREE.DoubleSide,depthWrite:false}));
 ring.rotation.x=-Math.PI/2;ring.position.set(x-4,yOff,y-4);return ring;
}
function tileGlow(x,y,color,opacity){
 const p=new THREE.Mesh(new THREE.PlaneGeometry(0.91,0.91),
  new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false}));
 p.rotation.x=-Math.PI/2;p.position.set(x-4,0.14,y-4);return p;
}
function line3(a,b,color,opacity=0.85,dashed=false){
 const geo=new THREE.BufferGeometry().setFromPoints([a,b]);
 const mat=dashed?new THREE.LineDashedMaterial({color,transparent:true,opacity,dashSize:0.16,gapSize:0.11})
  :new THREE.LineBasicMaterial({color,transparent:true,opacity});
 const l=new THREE.Line(geo,mat);if(dashed)l.computeLineDistances();return l;
}
function syncDyn(){
 const keep=new Set(unitObjs.values());
 for(const child of[...dynGroup.children])if(!keep.has(child))dynGroup.remove(child);
 for(const link of networkLinks()){
  const a=V(link.a.x,link.a.y,1.4),b=V(link.b.x,link.b.y,1.4);
  const mid=a.clone().lerp(b,0.5);mid.y+=0.38;
  const curve=new THREE.QuadraticBezierCurve3(a,mid,b);
  dynGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(18)),
   new THREE.LineBasicMaterial({color:link.mine?0x37e0ff:0xff5a6e,transparent:true,
    opacity:link.mine?0.95:0.55})));
  const pulse=curve.getPoint((G.time*0.55+link.b.x*0.13)%1);
  const dot=mesh(sph(0.05,10),glow(link.mine?0xaef4ff:0xff9a8a,2),pulse.x,pulse.y,pulse.z);
  dot.castShadow=false;dynGroup.add(dot);
 }
 const sel=G.sel;
 if(G.phase==='player'&&sel&&sel.hp>0&&G.mode==='move'&&!sel.moved)
  for(const[,t]of reachable(sel))dynGroup.add(tileGlow(t.x,t.y,0x54e0ff,0.32));
 if(G.hover&&G.hover.x>=0&&G.hover.x<9&&G.hover.y>=0&&G.hover.y<9)
  dynGroup.add(flatRing(G.hover.x,G.hover.y,0.51,0xffffff,0.95));
 if(sel&&sel.hp>0){
  dynGroup.add(flatRing(sel.x,sel.y,0.53,0x54e0ff,1));
  dynGroup.add(flatRing(sel.x,sel.y,0.64+Math.sin(G.time*4)*0.04,0x54e0ff,0.5));
 }
 G.units.filter(u=>u.side==='enemy'&&u.hp>0).forEach(e=>{
  if(!e.intent||!e.intent.target)return;
  const t=e.intent.target;
  dynGroup.add(line3(V(e.x,e.y,1.15),V(t.x,t.y,0.35),0xff5a4e,0.75,true));
  dynGroup.add(flatRing(t.x,t.y,0.55,0xff5a4e,0.95));
  if(e.intent.area)for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
   const x=t.x+dx,y=t.y+dy;if(x<0||y<0||x>8||y>8)continue;
   dynGroup.add(tileGlow(x,y,0xff3d7e,0.3));}
 });
 for(const ec of G.echoes){
  const owner=G.units.find(u=>u.name===ec.of);
  const ghost=ghostOf(owner?owner.kind:'scout','#7ee7ff');
  ghost.position.copy(V(ec.x,ec.y,0.11));ghost.rotation.y=Math.PI*0.85;dynGroup.add(ghost);
  dynGroup.add(flatRing(ec.x,ec.y,0.56,0x7ee7ff,0.95));
  const path=owner&&G.lastPath[owner.uid];
  if(path)for(let i=0;i<path.length;i++){
   dynGroup.add(tileGlow(path[i].x,path[i].y,0x7ee7ff,0.16+i*0.06));
   if(i)dynGroup.add(line3(V(path[i-1].x,path[i-1].y,0.5),V(path[i].x,path[i].y,0.5),0x7ee7ff,0.8,true));}
 }
 for(const f of G.fx){
  const a=V(f.x,f.y,1.15),b=V(f.x2,f.y2,1.05),col=new THREE.Color(f.color);
  if(f.kind==='beam'){
   const beam=mesh(cyl(0.038,0.038,a.distanceTo(b),8),
    new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:1-f.t}),0,0,0);
   beam.position.copy(a.clone().lerp(b,0.5));
   beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());
   beam.castShadow=false;dynGroup.add(beam);
   dynGroup.add(mesh(sph(0.17+f.t*0.22,14),
    new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.8*(1-f.t)}),b.x,b.y,b.z));
  }else{
   const r=0.26+f.t*(f.kind==='boom'?1.2:0.68);
   const burst=mesh(sph(r,18),new THREE.MeshBasicMaterial({color:col,transparent:true,
    opacity:0.55*(1-f.t),depthWrite:false}),a.x,a.y,a.z);
   burst.castShadow=false;dynGroup.add(burst);
   dynGroup.add(flatRing(f.x,f.y,r+0.16,col,0.8*(1-f.t),0.17));
  }
 }
}
function project(v){
 const p=v.clone().project(camera);
 return {x:(p.x*0.5+0.5)*W,y:(-p.y*0.5+0.5)*H,behind:p.z>1};
}
function pill(c,x,y,text,fg,bg,font){
 c.font=font;const w=c.measureText(text).width+16;
 c.fillStyle=bg;c.beginPath();c.roundRect(x-w/2,y-11,w,22,5);c.fill();
 c.strokeStyle=fg;c.lineWidth=1.2;c.stroke();
 c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y+0.5);
}
function drawLabels(){
 const c=labelCtx;c.clearRect(0,0,W,H);
 G.units.filter(u=>u.side==='enemy'&&u.hp>0).forEach((e,i)=>{
  if(!e.intent||!e.intent.target)return;
  const t=e.intent.target,p=project(V(t.x,t.y,0.15));
  c.fillStyle='#ff5a4e';c.beginPath();c.arc(p.x-32,p.y+18,11.5,0,7);c.fill();
  c.fillStyle='#1a0605';c.font='700 13px '+MONO;c.textAlign='center';c.textBaseline='middle';
  c.fillText(String(i+1),p.x-32,p.y+18.5);
  if(e.intent.dmg)pill(c,p.x+18,p.y+18,'-'+e.intent.dmg,'#ffd166','rgba(40,14,10,.9)','700 14px '+MONO);
 });
 const sorted=[...G.units].filter(u=>u.hp>0).sort((a,b)=>(a.x+a.y)-(b.x+b.y));
 for(const u of sorted){
  const headY=u.kind==='core'?3.5:u.kind==='commander'?3.85:2.85;
  const p=project(V(u.x,u.y,headY));if(p.behind)continue;
  pill(c,p.x,p.y,u.name,u.side==='player'?'#54e0ff':'#ff8a7a',
   u.side==='player'?'rgba(6,26,48,.9)':'rgba(48,12,16,.9)','800 15px '+COND);
  const seg=10,on=Math.round(Math.max(0,u.hp/u.maxhp)*seg),w=seg*7;
  for(let i=0;i<seg;i++){c.fillStyle=i<on?(u.side==='player'?'#54e0ff':'#ff6a5c'):'rgba(30,50,74,.92)';
   c.fillRect(p.x-w/2+i*7,p.y+14,5.5,5);}
  c.fillStyle='#fff';c.font='700 12px '+MONO;c.textAlign='left';c.textBaseline='middle';
  c.fillText(String(u.hp),p.x+w/2+4,p.y+17);
  if(u.jam>0)pill(c,p.x,p.y-27,'JAMMED','#ffd166','rgba(40,26,4,.92)','800 12px '+COND);
  if(u.redirect>0)pill(c,p.x,p.y-27,'HIJACKED','#37e0ff','rgba(4,32,48,.94)','800 12px '+COND);
  if(u.marked>0)pill(c,p.x,p.y-27,'MARKED +4','#52ffb8','rgba(4,36,24,.92)','800 12px '+COND);
 }
 for(const ec of G.echoes){
  const p=project(V(ec.x,ec.y,2.15));
  pill(c,p.x,p.y,'◈ ECHO','#7ee7ff','rgba(6,32,52,.92)','800 14px '+COND);
 }
 for(const row of G.tiles)for(const t of row)if(t.cover){
  const p=project(V(t.x,t.y,0.34));
  c.font='800 11px '+COND;c.textAlign='center';c.textBaseline='middle';
  const label=(t.cover===2?'HEAVY':'COVER')+' -'+(t.cover===2?5:3);
  const w=c.measureText(label).width+10;
  c.fillStyle='rgba(4,18,34,.78)';c.fillRect(p.x-w/2,p.y-8,w,16);
  c.fillStyle=t.cover===2?'#ffd166':'#aef4ff';c.fillText(label,p.x,p.y+0.5);
 }
 for(const f of G.floaters){
  const p=project(V(f.x,f.y,2.3+f.t*0.9));
  c.globalAlpha=Math.max(0,1-f.t/1.5);c.font='800 24px '+COND;c.textAlign='center';
  c.lineWidth=4;c.strokeStyle='rgba(3,16,30,.92)';c.strokeText(f.text,p.x,p.y);
  c.fillStyle=f.color;c.fillText(f.text,p.x,p.y);c.globalAlpha=1;
 }
}
let lastT=performance.now();
export function draw(_c,w,h){
 if(!renderer)init();
 W=w;H=h;
 if(renderer.domElement.width!==w||renderer.domElement.height!==h){
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  labelCv.width=w;labelCv.height=h;}
 const now=performance.now(),dt=Math.min(0.05,(now-lastT)/1000);lastT=now;
 ensureBuilt();syncUnits(dt);syncDyn();
 if(G.shake>0){camera.position.set(CAM.x+(Math.random()-0.5)*G.shake*0.03,
   CAM.y+(Math.random()-0.5)*G.shake*0.03,CAM.z);G.shake*=0.82;if(G.shake<0.1)G.shake=0;}
 else camera.position.copy(CAM);
 camera.lookAt(LOOK);
 renderer.render(scene,camera);
 drawLabels();
}
export function pick(mx,my,w,h){
 if(!renderer)return{x:-1,y:-1};
 ray.setFromCamera(new THREE.Vector2((mx/w)*2-1,-(my/h)*2+1),camera);
 const hits=ray.intersectObjects(tileMeshes,false);
 if(hits.length)return{x:hits[0].object.userData.x,y:hits[0].object.userData.y};
 const pt=new THREE.Vector3();
 if(ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-0.1),pt))
  return{x:Math.round(pt.x+4),y:Math.round(pt.z+4)};
 return{x:-1,y:-1};
}
export function iso(x,y){return project(V(x,y,0));}

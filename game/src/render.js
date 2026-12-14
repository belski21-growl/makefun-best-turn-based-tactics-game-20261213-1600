// Three.js battlefield: isometric warzone, intent telegraph, hijack network, ghosts.
import * as THREE from '../vendor/three.module.min.js';
import {G,reachable,networkLinks} from './engine.js';
import {buildUnit,ghostOf,M,glow,mesh,box,cyl,sph} from './units3d.js';
import {facade,asphalt,concrete,tileTop,hazard,signage,rubble,seeded as texSeed} from './textures.js';
import {addWarzone,addBoardWar,addPlaza} from './warzone.js';

const THEMES={
 ash:{sky:0x2a1a10,fog:0x4a3220,tile:'#7a6244',tile2:'#4e3e2a',prop:0x5c4a34,sun:0xffa85c,amb:0xd8b490,glow:0xffb347,ground:'#4a3826',facade:'#54402a'},
 iron:{sky:0x1c1a16,fog:0x3a3428,tile:'#4e4a3e',tile2:'#423e32',prop:0x4e4a3e,sun:0xffd9a0,amb:0xc9b498,glow:0xffb347,ground:'#3e382c',facade:'#463e30'},
 city:{sky:0x241610,fog:0x45301e,tile:'#57452e',tile2:'#4a3a26',prop:0x57452e,sun:0xff9a4d,amb:0xd8a878,glow:0xff8a3d,ground:'#44331f',facade:'#503c26'},
 core:{sky:0x200d0a,fog:0x3e2016,tile:'#503628',tile2:'#442c20',prop:0x503628,sun:0xff7a4d,amb:0xc98a6a,glow:0xff5a3d,ground:'#3e2a1c',facade:'#4a3222'}};
const THEME_OF=['ash','iron','city','core'];
let renderer,scene,camera,labelCv,labelCtx,tileMeshes=[],unitObjs=new Map();
let dynGroup,boardGroup,envGroup,builtKey='',W=1280,H=720;
const ray=new THREE.Raycaster();
const V=(x,y,z=0)=>new THREE.Vector3(x-4,z,y-4);
const COND='"Noto Sans Display Condensed","Arial Narrow",sans-serif';
const MONO='"DejaVu Sans Mono",Consolas,monospace';
const CAM=new THREE.Vector3(16.6,15.9,16.6),LOOK=new THREE.Vector3(0,0,-0.2);

function init(){
 const wrap=document.getElementById('wrap');
 renderer=new THREE.WebGLRenderer({antialias:true});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
 renderer.domElement.id='gl';
 wrap.insertBefore(renderer.domElement,wrap.firstChild);
 labelCv=document.createElement('canvas');labelCv.id='labels';
 labelCv.style.cssText='position:absolute;inset:0;pointer-events:none';
 wrap.insertBefore(labelCv,document.getElementById('mission'));
 labelCtx=labelCv.getContext('2d');
 scene=new THREE.Scene();
 camera=new THREE.PerspectiveCamera(34,16/9,0.1,220);
 camera.position.copy(CAM);camera.lookAt(LOOK);
 scene.add(new THREE.HemisphereLight(0xffd9a8,0x3a2814,0.85));
 const sun=new THREE.DirectionalLight(0xffa85c,4.3);sun.position.set(-15,7.5,-5);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13});
 sun.shadow.bias=-0.0004;scene.add(sun);scene.userData.sun=sun;
 const rim=new THREE.DirectionalLight(0xffc98a,1.1);rim.position.set(11,5,-11);scene.add(rim);
 const fill=new THREE.PointLight(0xff9a4d,18,28,1.7);fill.position.set(0,5,4);scene.add(fill);
 envGroup=new THREE.Group();boardGroup=new THREE.Group();dynGroup=new THREE.Group();
 scene.add(envGroup,boardGroup,dynGroup);
}
function seeded(n){let s=n*9973+7;return()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648;};}
function building(x,z,w,h,d,th,rnd,ruined=false){
 const g=new THREE.Group();g.position.set(x,-0.55,z);g.rotation.y=(rnd()-0.5)*0.04;
 const seed=Math.abs(Math.floor(x*131+z*57+h*17))+11;
 const f=facade(seed,th.facade);
 const mat=new THREE.MeshStandardMaterial({map:f.map,roughness:0.78,metalness:0.32,
  emissive:0xffffff,emissiveMap:f.emissiveMap,emissiveIntensity:0.09});
 const roofM=M(0x3a2c1c,0.9,0.25);
 const body=new THREE.Mesh(box(w,h,d),[mat,mat,roofM,roofM,mat,mat]);
 body.position.y=h/2;body.castShadow=true;body.receiveShadow=true;g.add(body);
 g.add(mesh(box(w+0.9,0.3,d+0.9),M(0x54432c,0.95,0.15),0,0.08,0)); // block plinth: building sits on its lot, never on road
 g.add(mesh(box(w+0.24,0.24,d+0.24),M(0x2e2114,0.85,0.3),0,h+0.1,0));
 if(rnd()>0.45){const tw=mesh(box(w*0.55,h*0.34,d*0.55),mat,-w*0.14,h+h*0.17,0); // setback tower
  tw.castShadow=true;g.add(tw);
  g.add(mesh(cyl(0.03,0.03,1.1,6),M(0x6e5c42,0.6,0.6),-w*0.14,h+h*0.34+0.5,0));}
 g.add(mesh(box(0.09,h*0.82,0.09),glow(th.glow,1.5),w/2+0.03,h*0.46,d/2+0.03)); // neon corner strip
 g.add(mesh(box(w*0.42,0.55,d*0.42),M(0x4e3e28,0.75,0.4),w*0.2,h+0.45,0));
 g.add(mesh(cyl(0.16,0.16,0.7,12),M(0x5c4a34,0.65,0.55),-w*0.28,h+0.5,-d*0.2));
 g.add(mesh(sph(0.1),glow(0xff5a4e,2.6),-w*0.38,h+0.4,-d*0.32));
 // hologram signage on the board-facing side
 if(rnd()>0.35){
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(1.5,w*0.55),Math.min(2.3,h*0.5)),
   new THREE.MeshBasicMaterial({map:signage(seed+5,'#'+new THREE.Color(th.glow).getHexString()),
    transparent:true,opacity:0.45,side:THREE.DoubleSide}));
  const fx=x>0?-1:1,fz=z>0?-1:1;
  if(Math.abs(x)>Math.abs(z)){sign.position.set(fx*(w/2+0.06),h*0.55,0);sign.rotation.y=fx>0?Math.PI/2:-Math.PI/2;}
  else{sign.position.set(0,h*0.55,fz*(d/2+0.06));sign.rotation.y=fz>0?0:Math.PI;}
  g.add(sign);
 }
 // ground floor: lit storefront band + awning
 const shop=mesh(box(w*0.86,0.85,0.08),glow(0xffca7a,0.4),0,0.62,d/2+0.03);g.add(shop);
 for(let i=0;i<5;i++)g.add(mesh(box(0.06,0.85,0.1),M(0x241a0e,0.65,0.5),-w*0.34+i*w*0.17,0.62,d/2+0.05));
 const awn=mesh(box(w*0.9,0.07,0.55),M(0x8a4a2e,0.7,0.4),0,1.12,d/2+0.26);awn.rotation.x=0.28;g.add(awn);
 for(const px of[-w*0.42,w*0.42])g.add(mesh(cyl(0.05,0.05,h*0.8,8),M(0x6e5c42,0.6,0.6),px,h*0.4,d/2+0.07));
 if(ruined){
  const slab=mesh(box(w*0.72,0.26,d*0.82),
   new THREE.MeshStandardMaterial({map:rubble(seed+9),roughness:0.95,metalness:0.15}),
   w*0.48,h*0.44,d*0.32);
  slab.rotation.z=0.62;slab.rotation.x=0.2;g.add(slab);
  for(let i=0;i<8;i++){const rock=mesh(box(0.3+rnd()*0.55,0.24+rnd()*0.42,0.3+rnd()*0.55),
   new THREE.MeshStandardMaterial({map:rubble(seed+i),roughness:0.95,metalness:0.15}),
   (rnd()-0.5)*w*1.6,0.18,(rnd()-0.5)*d*1.6);rock.rotation.y=rnd()*3;g.add(rock);}
  g.add(mesh(box(0.07,h*0.52,0.07),glow(th.glow,1.8),w/2+0.06,h*0.42,0));
  const fire=mesh(sph(0.34,14),new THREE.MeshBasicMaterial({color:0xff8a3d,transparent:true,opacity:0.55}),
   w*0.3,h*0.72,d*0.2);fire.name='fireGlow';g.add(fire);
 }
 envGroup.add(g);return g;
}
function streetLamp(x,z,th){
 const g=new THREE.Group();g.position.set(x,-0.55,z);
 g.add(mesh(cyl(0.045,0.07,2.6,8),M(0x3e3020,0.65,0.6),0,1.3,0));
 g.add(mesh(box(0.7,0.06,0.06),M(0x3e3020,0.65,0.6),0.3,2.58,0));
 g.add(mesh(sph(0.11),glow(0xffd9a0,2.4),0.62,2.5,0));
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
 const hood=mesh(box(0.7,0.05,0.8),M(0x5c4636,0.7,0.6),0.95,0.72,0);hood.rotation.z=0.55;g.add(hood);
 g.add(mesh(sph(0.09),glow(0xffe9b0,1.6),0.98,0.42,0.28)); // surviving headlight
 const smoke=mesh(sph(0.42,12),new THREE.MeshBasicMaterial({color:0x2a2a30,transparent:true,opacity:0.4,depthWrite:false}),0.4,1.25,0);
 smoke.name='fireGlow';g.add(smoke);
 envGroup.add(g);
}
function buildEnv(th){
 envGroup.clear();scene.background=new THREE.Color(th.sky);
 {const cv=document.createElement('canvas');cv.width=16;cv.height=256;
  const c=cv.getContext('2d'),gr=c.createLinearGradient(0,0,0,256);
  gr.addColorStop(0,'#2e1c10');gr.addColorStop(0.45,'#5c3a1e');
  gr.addColorStop(0.72,'#a85a2e');gr.addColorStop(0.88,'#ff9a4d');gr.addColorStop(1,'#241408');
  c.fillStyle=gr;c.fillRect(0,0,16,256);
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
  const skyDome=new THREE.Mesh(new THREE.SphereGeometry(85,24,16),
   new THREE.MeshBasicMaterial({map:tex,side:THREE.BackSide,fog:false}));
  envGroup.add(skyDome);
  const glowSun=new THREE.Mesh(new THREE.CircleGeometry(7,32),
   new THREE.MeshBasicMaterial({color:0xff8a3d,transparent:true,opacity:0.5,fog:false,depthWrite:false}));
  glowSun.position.set(-34,7,-46);glowSun.lookAt(0,4,0);envGroup.add(glowSun);
  const coreSun=new THREE.Mesh(new THREE.CircleGeometry(2.6,32),
   new THREE.MeshBasicMaterial({color:0xffd9a0,transparent:true,opacity:0.9,fog:false,depthWrite:false}));
  coreSun.position.set(-34,7,-45.5);coreSun.lookAt(0,4,0);envGroup.add(coreSun);}
 scene.fog=new THREE.Fog(th.fog,26,66);scene.userData.sun.color.set(th.sun);
 const rnd=seeded(G.mission+3);
 // wide city ground: streets around the board, not empty void
 const conc=concrete(G.mission*7+3,th.ground);conc.repeat.set(14,14);
 const ground=mesh(new THREE.CircleGeometry(46,56),
  new THREE.MeshStandardMaterial({map:conc,roughness:0.94,metalness:0.18}),0,-0.58,0);
 ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;envGroup.add(ground);
 const grid=new THREE.GridHelper(64,64,th.glow,0x4a3418);
 grid.position.y=-0.56;grid.material.transparent=true;grid.material.opacity=0.03;envGroup.add(grid);
 for(const[swx,swz,swr]of[[0,-5.55,0],[0,5.55,0],[-5.55,0,Math.PI/2],[5.55,0,Math.PI/2]]){
  const walk=mesh(box(12.2,0.06,1.0),M(0x6e5a3e,0.95,0.12),swx,-0.5,swz);walk.rotation.y=swr;
  walk.receiveShadow=true;envGroup.add(walk);} // sidewalks ring the plaza
 // streets: dark asphalt bands with glowing lane markings flanking the board
 for(const[rx,rz,rot]of[[0,-7.6,0],[0,7.6,0],[-7.6,0,Math.PI/2],[7.6,0,Math.PI/2]]){
  const asp=asphalt(G.mission*13+Math.floor(rx+rz)+20);asp.repeat.set(7,1);
  const road=mesh(box(19.4,0.05,3.1),
   new THREE.MeshStandardMaterial({map:asp,roughness:0.92,metalness:0.2}),rx,-0.53,rz);road.rotation.y=rot;
  road.receiveShadow=true;envGroup.add(road);
  for(let i=-7;i<=7;i++){
   const dash=mesh(box(0.85,0.03,0.14),glow(0xffd166,0.85),
    rot?rx:rx+i*1.9,-0.49,rot?rz+i*1.9:rz);
   if(rot)dash.rotation.y=Math.PI/2;dash.castShadow=false;envGroup.add(dash);}
 }
 // MIDGROUND buildings hugging the board: clearly visible, varied heights
 const mid=[[-11,-15.5,3.6,1.5,3.4,1],[-5.5,-16,3.2,1.2,3.2,1],[0,-16.4,4,1.8,3.6,1],[5.6,-16,3.2,1.3,3.2,0],[11,-15.5,3.6,1.6,3.4,1],[-16,-6,3.4,1.2,3.2,1],[-16.4,0,3.6,1.7,3.4,1],[16,-5.5,3.4,1.3,3.2,0],[16.4,0,3.6,1.8,3.4,1]];
 for(const[x,z,w,h,d,r]of mid)building(x,z,w,h,d,th,rnd,!!r);
 // FOREGROUND ruined blocks at bottom corners, framing the shot
 building(-13.6,12.6,4.2,1.5,3.4,th,rnd,true);
 building(13.8,12.4,4.4,1.7,3.6,th,rnd,true);
 // foreground rubble silhouettes framing the bottom corners
 for(const[fx,fz,fs]of[[-10.9,10.9,1.6],[11.1,10.7,1.9],[-12.4,9.9,1.2],[12.6,9.7,1.3]]){
  const rock=mesh(box(fs,fs*0.55,fs*0.8),
   new THREE.MeshStandardMaterial({map:rubble(Math.floor(fx*10+fz)),roughness:0.97,metalness:0.1}),
   fx,-0.35,fz);rock.rotation.y=fx*0.3;rock.rotation.z=0.12;envGroup.add(rock);
  const rebar=mesh(cyl(0.025,0.025,fs*0.9,6),M(0x2a2018,0.6,0.8),fx+0.3,0.1,fz);
  rebar.rotation.z=0.7;envGroup.add(rebar);}
 // BACKGROUND skyline, taller and further
 for(let i=0;i<24;i++){
  const a=Math.PI*(1.04+i/24*0.92)+rnd()*0.03,d=21+rnd()*7;
  building(Math.cos(a)*d,Math.sin(a)*d,2.4+rnd()*2.4,1.4+rnd()*1.8,2.6,th,rnd,rnd()>0.45);
 }
 // energy dome + beam over the district
 const dome=new THREE.Mesh(new THREE.SphereGeometry(17,30,15,0,Math.PI*2,0,Math.PI/2),
  new THREE.MeshBasicMaterial({color:th.glow,transparent:true,opacity:0.015,side:THREE.DoubleSide,depthWrite:false}));
 dome.position.y=-0.55;envGroup.add(dome);
 for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(17*Math.cos(i*0.4),0.03,8,80),
   new THREE.MeshBasicMaterial({color:th.glow,transparent:true,opacity:0.1}));
  ring.rotation.x=Math.PI/2;ring.position.y=-0.55+17*Math.sin(i*0.4);envGroup.add(ring);}
 envGroup.add(mesh(cyl(0.12,0.6,18,12),
  new THREE.MeshBasicMaterial({color:th.glow,transparent:true,opacity:0.08,depthWrite:false}),-8,8.5,-11));
 // relay towers, street lamps, wrecks, debris
 for(const[tx,tz,th2]of[[-5.55,-5.55,6.5],[5.55,-5.55,5.2],[-5.55,3.4,4.6]]){
  const tw=new THREE.Group();tw.position.set(tx,-0.55,tz);
  tw.add(mesh(cyl(0.09,0.32,th2,8),M(0x3e3020,0.65,0.6),0,th2/2,0));
  for(let i=1;i<=3;i++)tw.add(mesh(box(1.6-i*0.32,0.07,0.07),M(0x3e3020,0.65,0.6),0,th2*i/3.4,0));
  tw.add(mesh(sph(0.17),glow(0xff5a4e,2.4),0,th2+0.16,0));envGroup.add(tw);
 }
 for(const[lx,lz]of[[-5.55,-5.55],[5.55,-5.55],[-5.55,5.55],[5.55,5.55],[0,-5.55],[-5.55,0],[5.55,0]])
  streetLamp(lx,lz,th);
 wreck(-11.2,7.7,0.4,th);wreck(11.4,-7.7,-0.3,th);wreck(10.9,4.6,1.2,th);
 for(const[bx,bz]of[[-5.55,4.6],[5.55,4.9],[-4.8,-5.55],[5.55,-3.4]]){ // burning barrels, warm pools of light
  const bar=mesh(cyl(0.3,0.3,0.78,14),M(0x6e3a22,0.65,0.65),bx,-0.16,bz);envGroup.add(bar);
  const flame=mesh(new THREE.ConeGeometry(0.3,0.85,12),
   new THREE.MeshBasicMaterial({color:0xff8a3d,transparent:true,opacity:0.75,depthWrite:false}),bx,0.62,bz);
  flame.name='fireGlow';envGroup.add(flame);
  const core2=mesh(new THREE.ConeGeometry(0.16,0.55,10),
   new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0.9,depthWrite:false}),bx,0.55,bz);
  core2.name='fireGlow';envGroup.add(core2);
}
 for(let i=0;i<9;i++){const a=rnd()*Math.PI*2,d=3.2+rnd()*2.2; // rain puddles catching neon
  const pud=mesh(new THREE.CircleGeometry(0.5+rnd()*0.8,20),
   new THREE.MeshBasicMaterial({color:th.glow,transparent:true,opacity:0.13,depthWrite:false}),
   Math.cos(a)*d,-0.47,Math.sin(a)*d);pud.rotation.x=-Math.PI/2;pud.castShadow=false;envGroup.add(pud);}
 const embGeo=new THREE.BufferGeometry(),epts=[];
 for(let i=0;i<260;i++){const a=rnd()*Math.PI*2,d=2+rnd()*11;
  epts.push(Math.cos(a)*d,rnd()*3.4,Math.sin(a)*d);}
 embGeo.setAttribute('position',new THREE.Float32BufferAttribute(epts,3));
 const embers=new THREE.Points(embGeo,new THREE.PointsMaterial({color:0xffa04d,size:0.07,
  transparent:true,opacity:0.85,depthWrite:false}));
 embers.name='embers';envGroup.add(embers);
 for(let i=0;i<46;i++){ // rubble on plaza and sidewalk only, road stays clear
  const a=rnd()*Math.PI*2,d=4.7+rnd()*1.1;
  const rock=mesh(box(0.16+rnd()*0.5,0.12+rnd()*0.34,0.16+rnd()*0.5),
   M(rnd()>0.5?0x6e5a3e:0x54432c,0.95,0.12),Math.cos(a)*d,-0.42,Math.sin(a)*d);
  rock.rotation.y=rnd()*3;envGroup.add(rock);
 }
 // giant mech silhouette behind skyline + mountains + stars
 const mech=new THREE.Group();mech.position.set(13,-0.55,-14);mech.rotation.y=-0.6;
 const mm=M(0x241a10,0.9,0.35);
 mech.add(mesh(box(2.1,3.2,1.3),mm,0,4.2,0));mech.add(mesh(sph(0.68),mm,0,6.4,0));
 for(const s of[-1,1]){mech.add(mesh(box(0.65,3.4,0.65),mm,s*1.55,3.9,0));
  mech.add(mesh(box(0.85,2.9,0.85),mm,s*0.68,1.35,0));}
 mech.add(mesh(box(0.85,0.14,0.06),glow(0xff2e63,2),0,6.45,0.64));
 mech.traverse(o=>{o.castShadow=false;});envGroup.add(mech);
 for(let i=0;i<7;i++){const a=Math.PI*(0.8+i*0.14);
  const mt=mesh(new THREE.ConeGeometry(4.2,5.5+i%3,6),M(0x2e2012,0.95,0.08),
   Math.cos(a)*30,1.8,Math.sin(a)*30);mt.castShadow=false;envGroup.add(mt);}
 const dustGeo=new THREE.BufferGeometry(),dpts=[];
 for(let i=0;i<520;i++){const a=rnd()*Math.PI*2,d=3+rnd()*15;
  dpts.push(Math.cos(a)*d,0.2+rnd()*4.6,Math.sin(a)*d);}
 dustGeo.setAttribute('position',new THREE.Float32BufferAttribute(dpts,3));
 const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xffd9a8,size:0.055,
  transparent:true,opacity:0.55,depthWrite:false}));
 dust.name='dust';envGroup.add(dust);
 addWarzone(envGroup,th,rnd,G.mission);
 const starGeo=new THREE.BufferGeometry(),pts=[];
 for(let i=0;i<420;i++){const a=rnd()*Math.PI*2,e=0.25+rnd()*1.1,r=60;
  pts.push(Math.cos(a)*r*Math.cos(e),Math.sin(e)*r*0.55,Math.sin(a)*r*Math.cos(e));}
 starGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
 envGroup.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffd9a8,size:0.16,transparent:true,opacity:0.8})));
}
function buildBoard(th){
 boardGroup.clear();tileMeshes=[];
 // continuous city terrain: battle ground flows into streets, no floating board
 const asp=asphalt(G.mission*17+4);asp.repeat.set(6,6);
 const terrain=mesh(new THREE.PlaneGeometry(30,30),
  new THREE.MeshStandardMaterial({map:asp,roughness:0.94,metalness:0.16,emissive:0x2a1c0e,emissiveMap:asp,emissiveIntensity:0.3}),0,-0.09,0);
 terrain.rotation.x=-Math.PI/2;terrain.receiveShadow=true;boardGroup.add(terrain);
 const wash=mesh(new THREE.PlaneGeometry(30,30),
  new THREE.MeshBasicMaterial({color:0x8a5a34,transparent:true,opacity:0.1,depthWrite:false}),0,-0.075,0);
 wash.rotation.x=-Math.PI/2;wash.castShadow=false;boardGroup.add(wash); // warm scorched-earth tint
 for(const[sx,sz,sr]of[[-5.35,3.4,0.5],[5.35,2.2,-0.4],[-4.4,-5.35,0.2],[4.8,-5.3,0.9]]){
  for(let r2=0;r2<3;r2++)for(let i2=0;i2<6;i2++){ // long sandbag lines framing the fight
   const bag=mesh(new THREE.CapsuleGeometry(0.13,0.2,4,10),M(r2%2?0x8a764f:0x6e5c3a,0.95,0.08),
    sx+Math.cos(sr)*(i2-2.5)*0.27,0.02+r2*0.2,sz-Math.sin(sr)*(i2-2.5)*0.27);
   bag.rotation.z=Math.PI/2;bag.rotation.y=sr;boardGroup.add(bag);}}
 addPlaza(boardGroup,G.mission);
 for(const[tz,tr]of[[-2.2,0.06],[2.6,-0.05],[-6.4,0.1]]){ // dug trench lines, Dawn of War style
  const trench=mesh(box(11,0.05,0.85),M(0x1e140a,0.98,0.05),0,-0.045,tz);trench.rotation.y=tr;boardGroup.add(trench);
  for(let i=0;i<16;i++){const bag=mesh(new THREE.CapsuleGeometry(0.15,0.24,4,10),
    M(i%2?0x8a764f:0x77653f,0.95,0.08),-5.2+i*0.7,0.1,tz+0.62+Math.sin(i*2.1)*0.05);
   bag.rotation.z=Math.PI/2;bag.rotation.y=tr+(i%3-1)*0.12;boardGroup.add(bag);}}
 // craters and scattered debris across the ground
 const drnd=seeded(G.mission*41+9);
 for(let i=0;i<14;i++){const cx=(drnd()-0.5)*15,cz=(drnd()-0.5)*15;
  const crater=mesh(new THREE.CircleGeometry(0.4+drnd()*0.7,20),
   new THREE.MeshBasicMaterial({color:0x140c04,transparent:true,opacity:0.55,depthWrite:false}),cx,-0.03,cz);
  crater.rotation.x=-Math.PI/2;crater.castShadow=false;boardGroup.add(crater);
  const rim2=mesh(new THREE.RingGeometry(0.4+drnd()*0.5,0.55+drnd()*0.6,20),
   new THREE.MeshBasicMaterial({color:0xff9a3d,transparent:true,opacity:0.28,depthWrite:false}),cx,-0.025,cz);
  rim2.rotation.x=-Math.PI/2;rim2.castShadow=false;boardGroup.add(rim2);}
 for(let i=0;i<60;i++){const a=drnd()*Math.PI*2,d=2+drnd()*8;
  const rock=mesh(box(0.1+drnd()*0.34,0.08+drnd()*0.2,0.1+drnd()*0.34),
   M(drnd()>0.5?0x6e5a3e:0x54432c,0.95,0.12),Math.cos(a)*d,0.02,Math.sin(a)*d);
  rock.rotation.y=drnd()*3;boardGroup.add(rock);}
 // burning crater foreground: explosion aftermath framing the fight
 for(const[fx2,fz2]of[[-10.6,10.4],[10.9,10.2]]){
  const flame=mesh(new THREE.ConeGeometry(0.85,1.9,14),
   new THREE.MeshBasicMaterial({color:0xff7a2e,transparent:true,opacity:0.72,depthWrite:false}),fx2,0.55,fz2);
  flame.name='fireGlow';boardGroup.add(flame);
  const fcore=mesh(new THREE.ConeGeometry(0.45,1.25,12),
   new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0.9,depthWrite:false}),fx2,0.35,fz2);
  fcore.name='fireGlow';boardGroup.add(fcore);}
 for(const[fx2,fz2,fs]of[[-6.6,-2.6,1.9],[7.8,4.8,1.1]]){
  const flame=mesh(new THREE.ConeGeometry(0.9*fs,2.4*fs,16),
   new THREE.MeshBasicMaterial({color:0xff7a2e,transparent:true,opacity:0.8,depthWrite:false}),fx2,0.8*fs,fz2);
  flame.name='fireGlow';boardGroup.add(flame);
  const fcore=mesh(new THREE.ConeGeometry(0.5*fs,1.6*fs,14),
   new THREE.MeshBasicMaterial({color:0xffe9a0,transparent:true,opacity:0.95,depthWrite:false}),fx2,0.55*fs,fz2);
  fcore.name='fireGlow';boardGroup.add(fcore);
  const smoke=mesh(sph(0.9*fs,14),new THREE.MeshBasicMaterial({color:0x241a12,transparent:true,opacity:0.5,depthWrite:false}),fx2,2.3*fs,fz2);
  smoke.name='smokePuff';smoke.userData.phase=fx2;boardGroup.add(smoke);}
 // stairs and ramps up to the plaza edges: elevation reads as architecture
 for(const[rx,rz,ry]of[[0,5.55,0],[0,-5.55,Math.PI],[-5.55,0,Math.PI/2],[5.55,0,-Math.PI/2]]){
  for(let i=0;i<4;i++){const step=mesh(box(3.4-i*0.3,0.13,0.42),M(0x5c4a34,0.85,0.3),
    rx+Math.sin(ry)*(i*0.4),-0.02+i*0.05,rz+Math.cos(ry)*(i*0.4));step.rotation.y=ry;boardGroup.add(step);}
  const ramp=mesh(box(1.3,0.09,2.4),M(0x54432c,0.88,0.25),
   rx+Math.sin(ry)*1.1+Math.cos(ry)*2.6,0.08,rz+Math.cos(ry)*1.1-Math.sin(ry)*2.6);
  ramp.rotation.y=ry;ramp.rotation.x=0.24;boardGroup.add(ramp);
 }
 addBoardWar(boardGroup,th,drnd,G.mission);
 const rnd=seeded(G.mission*31+5);
 for(const row of G.tiles)for(const t of row){
  const h=t.elev?0.4:0.02;
  const sideM=M(0x3e3020,0.75,0.35);
  const topM=t.elev?new THREE.MeshStandardMaterial({map:tileTop(t.x*17+t.y*31+G.mission*101,
   th.tile,'#'+new THREE.Color(th.glow).getHexString()),
   roughness:0.5,metalness:0.6})
   :new THREE.MeshBasicMaterial({color:th.glow,transparent:true,opacity:0.045,depthWrite:false});
  const tile=new THREE.Mesh(box(0.95,h,0.95),[sideM,sideM,topM,sideM,sideM,sideM]);
  tile.position.set(t.x-4,h/2-0.06,t.y-4);tile.castShadow=!!t.elev;tile.receiveShadow=true;
  tile.userData={x:t.x,y:t.y};boardGroup.add(tile);tileMeshes.push(tile);
  const edge=new THREE.LineSegments(new THREE.EdgesGeometry(box(0.96,h+0.01,0.96)),
   new THREE.LineBasicMaterial({color:th.glow,transparent:true,opacity:t.elev?0.4:0.13}));
  edge.position.copy(tile.position);boardGroup.add(edge);
  if(rnd()>0.7)boardGroup.add(mesh(cyl(0.035,0.035,0.025,8),M(0x39526e,0.4,0.9),
   t.x-4+(rnd()-0.5)*0.6,h-0.045,t.y-4+(rnd()-0.5)*0.6));
  const topY=h-0.06;
  if(t.cover){
   const bh=t.cover===2?0.86:0.52,cz=t.y-4+0.31;
   const hz=new THREE.MeshStandardMaterial({map:hazard(t.x*7+t.y*13,t.cover===2?'#e0a83d':'#8a764f'),
    roughness:0.6,metalness:0.55});
   const barrier=new THREE.Mesh(box(0.86,bh,0.24),[hz,hz,M(0x3e3020,0.75,0.4),hz,hz,hz]);
   barrier.position.set(t.x-4,topY+bh/2,cz);barrier.castShadow=true;barrier.receiveShadow=true;
   boardGroup.add(barrier);
   for(let r2=0;r2<3;r2++)for(let i2=0;i2<4;i2++){ // sandbag rows, Gears-style cover
    const bag=mesh(new THREE.CapsuleGeometry(0.11,0.16,4,10),
     M(r2%2?0x8a764f:0x77653f,0.95,0.08),t.x-4-0.33+i2*0.22+(r2%2)*0.1,topY+0.12+r2*0.19,cz+0.26);
    bag.rotation.z=Math.PI/2;bag.rotation.y=(i2-1.5)*0.09;boardGroup.add(bag);}
   // translucent energy shield above the barrier
   const shield=new THREE.Mesh(new THREE.PlaneGeometry(0.86,bh*0.62),
    new THREE.MeshBasicMaterial({color:t.cover===2?0xffd166:0xffb347,transparent:true,
     opacity:0.07,side:THREE.DoubleSide,depthWrite:false}));
   shield.position.set(t.x-4,topY+bh+bh*0.3,cz);boardGroup.add(shield);
   boardGroup.add(mesh(box(0.88,0.07,0.27),glow(t.cover===2?0xffd166:0xffb347,1.2),t.x-4,topY+bh+0.02,cz));
   for(const s of[-1,1]){
    boardGroup.add(mesh(cyl(0.055,0.07,bh+0.24,10),M(0x3e3020,0.6,0.6),t.x-4+s*0.4,topY+(bh+0.24)/2,cz));
    boardGroup.add(mesh(sph(0.06),glow(t.cover===2?0xffd166:0xffb347,1.6),t.x-4+s*0.4,topY+bh+0.28,cz));}
  }
  if(t.block&&!t.relay){
   const rh=1+rnd()*1;
   const ruin=mesh(box(0.88,rh,0.88),
    new THREE.MeshStandardMaterial({map:rubble(t.x*19+t.y*23),roughness:0.94,metalness:0.18}),
    t.x-4,topY+rh/2,t.y-4);
   ruin.rotation.y=(rnd()-0.5)*0.15;boardGroup.add(ruin);
   const cap2=mesh(box(0.62,0.17,0.62),
    new THREE.MeshStandardMaterial({map:rubble(t.x*29+t.y*3),roughness:0.94,metalness:0.18}),
    t.x-4.1,topY+rh+0.07,t.y-4.05);cap2.rotation.y=0.4;boardGroup.add(cap2);
   const rebar=mesh(cyl(0.02,0.02,0.55,6),M(0x6e4a34,0.6,0.8),t.x-3.8,topY+rh+0.22,t.y-4.2);
   rebar.rotation.z=0.5;boardGroup.add(rebar);
   boardGroup.add(mesh(box(0.32,0.05,0.03),glow(0xffd166,1.7),t.x-4,topY+rh*0.66,t.y-4+0.46));
  }
  if(t.boom){
   boardGroup.add(mesh(cyl(0.28,0.28,0.64,16),M(0xb45a1e,0.5,0.72),t.x-4,topY+0.32,t.y-4));
   const band=mesh(new THREE.TorusGeometry(0.29,0.032,8,24),glow(0xff9a3d,1.7),t.x-4,topY+0.5,t.y-4);
   band.rotation.x=Math.PI/2;boardGroup.add(band);
   boardGroup.add(mesh(sph(0.075),glow(0xffd166,2.3),t.x-4,topY+0.7,t.y-4));
  }
  if(t.relay){
   const col=G.relayMine?0xffb347:0xff5a4e;
   boardGroup.add(mesh(cyl(0.35,0.47,0.3,8),M(0x3e3020,0.6,0.6),t.x-4,topY+0.15,t.y-4));
   boardGroup.add(mesh(cyl(0.07,0.17,1.3,8),M(0x4e3e28,0.55,0.65),t.x-4,topY+0.93,t.y-4));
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
  if(!o){o=buildUnit(u);if(u.side==='player')o.scale.set(0.74,0.96,0.74);else o.scale.setScalar(u.kind==='core'?1.55:1.32);o.position.copy(V(u.x,u.y,0.11));
   o.rotation.y=u.side==='player'?0.62:0.88;unitObjs.set(u.uid,o);dynGroup.add(o);}
  o.position.lerp(V(u.x,u.y,0.11),Math.min(1,dt*7));
  o.position.y=0.11+(u.kind==='core'?Math.sin(G.time*1.6)*0.07:Math.sin(G.time*2.2+u.anim)*0.018);
  const want=u.side==='player'?0.62:0.88;
  o.rotation.y+=(want-o.rotation.y)*Math.min(1,dt*6);
  if(u.kind==='core')o.traverse(n=>{if(n.name.startsWith('coreRing')){n.rotation.z+=dt*0.7;n.rotation.y+=dt*0.4;}});
  const dim=(u.moved&&u.acted&&u.side==='player')?0.55:1;
  o.traverse(n=>{if(n.isMesh){n.material.transparent=dim<1;n.material.opacity=dim;}});
 }
 for(const[uid,o]of unitObjs)if(!alive.has(uid)){dynGroup.remove(o);unitObjs.delete(uid);}
 const ring=boardGroup.getObjectByName('relayRing');
 if(ring)ring.rotation.z+=dt*1.4;
 const emb=envGroup.getObjectByName('embers');if(emb){emb.rotation.y-=dt*0.03;emb.position.y=(G.time*0.22)%1.2;}
 const dust=envGroup.getObjectByName('dust');if(dust){dust.rotation.y+=dt*0.016;dust.position.y=Math.sin(G.time*0.4)*0.14;}
 envGroup.traverse(o=>{if(o.name==='fireGlow'){const k=1+Math.sin(G.time*7+o.position.x)*0.16;
  o.scale.set(k,k*1.25,k);}
  if(o.name==='smokePuff'){const k=1+Math.sin(G.time*0.9+o.userData.phase)*0.12;o.scale.set(k,k*1.18,k);}
  if(o.name==='searchlight')o.rotation.z=o.userData.baseTilt+Math.sin(G.time*0.35+o.position.x)*0.16;});
 boardGroup.traverse(o=>{if(o.name==='fireGlow'){const k=1+Math.sin(G.time*7+o.position.x)*0.16;
  o.scale.set(k,k*1.25,k);}
  if(o.name==='smokePuff'){const k=1+Math.sin(G.time*0.9+o.userData.phase)*0.12;o.scale.set(k,k*1.18,k);}});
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
   new THREE.LineBasicMaterial({color:link.mine?0xffb347:0xff5a4e,transparent:true,
    opacity:link.mine?0.95:0.55})));
  const tube=new THREE.Mesh(new THREE.TubeGeometry(curve,18,link.mine?0.028:0.016,6),
   new THREE.MeshBasicMaterial({color:link.mine?0xffb347:0xff5a4e,transparent:true,
    opacity:link.mine?0.75:0.4,depthWrite:false}));
  tube.castShadow=false;dynGroup.add(tube);
  for(const np of[a,b]){const node=mesh(sph(0.075,10),glow(link.mine?0xffe3b3:0xff9a8a,2.2),np.x,np.y,np.z);
   node.castShadow=false;dynGroup.add(node);}
  const pulse=curve.getPoint((G.time*0.55+link.b.x*0.13)%1);
  const dot=mesh(sph(0.05,10),glow(link.mine?0xffe3b3:0xff9a8a,2),pulse.x,pulse.y,pulse.z);
  dot.castShadow=false;dynGroup.add(dot);
 }
 const sel=G.sel;
 if(G.phase==='player'&&sel&&sel.hp>0&&G.mode==='move'&&!sel.moved)
  for(const[,t]of reachable(sel))dynGroup.add(tileGlow(t.x,t.y,0xffb347,0.3));
 if(G.hover&&G.hover.x>=0&&G.hover.x<9&&G.hover.y>=0&&G.hover.y<9)
  dynGroup.add(flatRing(G.hover.x,G.hover.y,0.51,0xffffff,0.95));
 if(sel&&sel.hp>0){
  dynGroup.add(flatRing(sel.x,sel.y,0.53,0xffc266,1));
  dynGroup.add(flatRing(sel.x,sel.y,0.64+Math.sin(G.time*4)*0.04,0xffc266,0.5));
  for(let ti=0;ti<8;ti++){const ta=ti*Math.PI/4+G.time*0.7; // rotating gear ticks, selected unit
   const tick=mesh(box(0.09,0.03,0.2),glow(0xffc266,1.6),
    sel.x-4+Math.cos(ta)*0.66,0.17,sel.y-4+Math.sin(ta)*0.66);
   tick.rotation.y=-ta;tick.castShadow=false;dynGroup.add(tick);}
 }
 for(const u of G.units)if(u.hp>0){
  dynGroup.add(flatRing(u.x,u.y,0.5,u.side==='player'?0xffc266:0xff4a3d,0.85,0.16));
  if(u.side==='enemy')for(let ti=0;ti<7;ti++){const ta=ti*Math.PI*2/7; // spiked red ring
   const spike=mesh(new THREE.ConeGeometry(0.07,0.24,6),glow(0xff2e2e,1.7),
    u.x-4+Math.cos(ta)*0.58,0.18,u.y-4+Math.sin(ta)*0.58);
   spike.rotation.z=-Math.PI/2;spike.rotation.y=-ta;spike.castShadow=false;dynGroup.add(spike);}
  const disc=new THREE.Mesh(new THREE.CircleGeometry(0.42,28),
   new THREE.MeshBasicMaterial({color:u.side==='player'?0xffc266:0xff4a3d,transparent:true,opacity:0.16,depthWrite:false}));
  disc.rotation.x=-Math.PI/2;disc.position.set(u.x-4,0.155,u.y-4);dynGroup.add(disc);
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
  const ghost=ghostOf(owner?owner.kind:'scout','#ffd9a0');
  ghost.position.copy(V(ec.x,ec.y,0.11));ghost.rotation.y=0.62;ghost.scale.set(0.66,0.9,0.66);dynGroup.add(ghost);
  for(let gi=1;gi<=2;gi++){const trail=ghostOf(owner?owner.kind:'scout','#ffd9a0'); // echo afterimages
   trail.traverse(n=>{if(n.isMesh)n.material.opacity=0.4-gi*0.13;});
   trail.position.copy(V(ec.x-gi*0.32,ec.y+gi*0.32,0.11));trail.rotation.y=0.62;
   trail.scale.set(0.66,0.9,0.66);dynGroup.add(trail);}
  dynGroup.add(flatRing(ec.x,ec.y,0.56,0xffd9a0,0.95));
  const path=owner&&G.lastPath[owner.uid];
  if(path)for(let i=0;i<path.length;i++){
   dynGroup.add(tileGlow(path[i].x,path[i].y,0xffd9a0,0.16+i*0.06));
   if(i)dynGroup.add(line3(V(path[i-1].x,path[i-1].y,0.5),V(path[i].x,path[i].y,0.5),0xffd9a0,0.8,true));}
 }
 for(const f of G.fx){
  const a=V(f.x,f.y,1.15),b=V(f.x2,f.y2,1.05),col=new THREE.Color(f.color);
  if(f.kind==='beam'){
   const beam=mesh(cyl(0.038,0.038,a.distanceTo(b),8),
    new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:1-f.t}),0,0,0);
   beam.position.copy(a.clone().lerp(b,0.5));
   beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());
   beam.castShadow=false;dynGroup.add(beam);
   const haloB=mesh(cyl(0.11,0.11,a.distanceTo(b),8),
    new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.32*(1-f.t),depthWrite:false}),0,0,0);
   haloB.position.copy(beam.position);haloB.quaternion.copy(beam.quaternion);haloB.castShadow=false;dynGroup.add(haloB);
   const muzzle=mesh(sph(0.14+f.t*0.1,12),
    new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.9*(1-f.t),depthWrite:false}),a.x,a.y,a.z);
   muzzle.castShadow=false;dynGroup.add(muzzle);
   for(let si=0;si<7;si++){const ang=si*2.4+f.x,rr=0.12+f.t*0.55; // impact sparks
    const spark=mesh(sph(0.035,8),new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:1-f.t}),
     b.x+Math.cos(ang)*rr,b.y+Math.sin(ang*1.7)*rr*0.7,b.z+Math.sin(ang)*rr);
    spark.castShadow=false;dynGroup.add(spark);}
   const hring=mesh(new THREE.TorusGeometry(0.34+f.t*0.5,0.03,8,32),
    new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.85*(1-f.t),depthWrite:false}),b.x,b.y,b.z);
   hring.rotation.x=Math.PI/2.6;hring.castShadow=false;dynGroup.add(hring);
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
 const placed=[];
 sorted.forEach((u,ui)=>{
  const headY=u.kind==='core'?3.6:u.kind==='commander'?3.55:u.side==='player'?1.9:2.85;
  const p=project(V(u.x,u.y,headY));if(p.behind)return;
  for(let guard=0;guard<8;guard++){
   const hit=placed.find(q=>Math.abs(q.x-p.x)<104&&Math.abs(q.y-p.y)<34);
   if(!hit)break;p.y=hit.y-36;}
  placed.push({x:p.x,y:p.y});
  pill(c,p.x,p.y,u.name,u.side==='player'?'#ffc266':'#ff8a7a',
   u.side==='player'?'rgba(36,24,8,.92)':'rgba(48,12,8,.92)','800 12.5px '+COND);
  const seg=10,on=Math.round(Math.max(0,u.hp/u.maxhp)*seg),w=seg*7;
  for(let i=0;i<seg;i++){c.fillStyle=i<on?(u.side==='player'?'#ffc266':'#ff4a3d'):'rgba(52,40,24,.92)';
   c.fillRect(p.x-w/2+i*7,p.y+14,5.5,5);}
  c.fillStyle='#fff';c.font='700 12px '+MONO;c.textAlign='left';c.textBaseline='middle';
  c.fillText(String(u.hp),p.x+w/2+4,p.y+17);
  if(u.jam>0)pill(c,p.x,p.y-27,'JAMMED','#ffd166','rgba(40,26,4,.92)','800 12px '+COND);
  if(u.redirect>0)pill(c,p.x,p.y-27,'HIJACKED','#ffb347','rgba(40,24,4,.94)','800 12px '+COND);
  if(u.marked>0)pill(c,p.x,p.y-27,'MARKED +4','#52ffb8','rgba(4,36,24,.92)','800 12px '+COND);
 });
 for(const ec of G.echoes){
  const p=project(V(ec.x,ec.y,2.6));
  pill(c,p.x,p.y,'◈ ECHO','#ffd9a0','rgba(40,26,8,.92)','800 14px '+COND);
 }
 for(const f of G.floaters){
  const p=project(V(f.x,f.y,2.3+f.t*0.9));
  c.globalAlpha=Math.max(0,1-f.t/1.5);c.font='800 24px '+COND;c.textAlign='center';
  c.lineWidth=4;c.strokeStyle='rgba(20,10,2,.92)';c.strokeText(f.text,p.x,p.y);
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

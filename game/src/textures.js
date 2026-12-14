// Procedural canvas textures: lit damaged facades, cracked asphalt,
// plated tiles, hazard barriers, hologram signage. No external assets.
import * as THREE from '../vendor/three.module.min.js';

export function seeded(n){let s=(n*9973+7)>>>0;return()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648;};}
function canvas(w,h,fn){const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 fn(cv.getContext('2d'),w,h);const t=new THREE.CanvasTexture(cv);
 t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function grime(c,w,h,rnd,n,alpha){for(let i=0;i<n;i++){const x=rnd()*w,y=rnd()*h,r=8+rnd()*46;
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,`rgba(8,12,20,${alpha*(0.4+rnd()*0.6)})`);g.addColorStop(1,'rgba(8,12,20,0)');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}}
function cracks(c,w,h,rnd,n,col){c.strokeStyle=col;c.lineWidth=1.4;
 for(let i=0;i<n;i++){let x=rnd()*w,y=rnd()*h;c.beginPath();c.moveTo(x,y);
  for(let j=0;j<6;j++){x+=(rnd()-0.5)*54;y+=(rnd()-0.5)*54;c.lineTo(x,y);}c.stroke();}}

// Building facade: panel grid, lit windows in warm/cool mix, broken dark
// windows, scorch streaks, floor bands. Returns {map, emissiveMap}.
export function facade(seed,base='#33465e',warm=true){
 const rnd=seeded(seed),lit=[];
 const draw=(c,w,h,emissive)=>{
  c.fillStyle=emissive?'#000000':base;c.fillRect(0,0,w,h);
  if(!emissive){ // vertical panel seams + floor bands
   c.fillStyle='rgba(255,255,255,.06)';
   for(let x=0;x<w;x+=32)c.fillRect(x,0,2,h);
   c.fillStyle='rgba(0,0,0,.28)';
   for(let y=0;y<h;y+=26)c.fillRect(0,y,w,3);
   grime(c,w,h,rnd,26,0.5);
   // scorch streaks from random windows downward
   for(let i=0;i<7;i++){const x=rnd()*w,y=rnd()*h*0.7;
    const g=c.createLinearGradient(0,y,0,y+70);
    g.addColorStop(0,'rgba(5,5,8,.75)');g.addColorStop(1,'rgba(5,5,8,0)');
    c.fillStyle=g;c.fillRect(x,y,10+rnd()*16,70);}
  }
  const r2=seeded(seed+999);
  for(let y=10;y<h-14;y+=26)for(let x=9;x<w-14;x+=21){
   const roll=r2();
   if(emissive){ if(roll>0.45){const warmWin=r2()>0.35;
     c.fillStyle=warmWin?'#ffca7a':'#9fe8ff';c.globalAlpha=0.55+r2()*0.45;
     c.fillRect(x,y,12,15);c.globalAlpha=1;} }
   else if(roll>0.45){c.fillStyle='#1a2c44';c.fillRect(x,y,12,15);}
   else if(roll>0.18){c.fillStyle='rgba(10,18,30,.96)';c.fillRect(x,y,12,15);
    c.strokeStyle='rgba(160,200,230,.35)';c.lineWidth=1;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+12,y+15);c.moveTo(x+12,y);c.lineTo(x,y+15);c.stroke();}
   else{c.fillStyle='#0d1624';c.fillRect(x,y,12,15);}
  }
  if(!emissive){cracks(c,w,h,rnd,5,'rgba(6,10,18,.55)');
   for(let i=0;i<9;i++){const x=14+rnd()*(w-50),y=30+rnd()*(h-90); // balconies + AC units
    c.fillStyle='rgba(20,34,52,.9)';c.fillRect(x,y,34,5);
    c.strokeStyle='rgba(160,200,230,.4)';c.lineWidth=1;
    for(let b=0;b<6;b++){c.beginPath();c.moveTo(x+b*6,y-9);c.lineTo(x+b*6,y);c.stroke();}
    c.fillStyle='rgba(120,150,180,.75)';c.fillRect(x+38,y-8,13,11);}
   const gx=rnd()*w*0.6,gy=h*0.55+rnd()*h*0.3; // graffiti streak, war-tagged wall
   c.fillStyle=['rgba(84,224,255,.5)','rgba(255,92,225,.45)','rgba(255,209,102,.5)'][seed%3];
   for(let i=0;i<5;i++)c.fillRect(gx+i*17,gy+((i*29)%23),12,5);
   c.fillStyle='rgba(4,6,10,.85)';c.beginPath(); // blasted hole
   c.ellipse(w*0.72,h*0.3,26,38,0.4,0,7);c.fill();}
 };
 return{map:canvas(256,512,(c,w,h)=>draw(c,w,h,false)),
        emissiveMap:canvas(256,512,(c,w,h)=>draw(c,w,h,true))};
}

// Cracked asphalt with worn lane paint and oil stains.
export function asphalt(seed){
 const rnd=seeded(seed);
 const t=canvas(512,512,(c,w,h)=>{
  c.fillStyle='#232b38';c.fillRect(0,0,w,h);
  for(let i=0;i<5200;i++){c.fillStyle=rnd()>0.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.16)';
   c.fillRect(rnd()*w,rnd()*h,2,2);}
  grime(c,w,h,rnd,20,0.55);cracks(c,w,h,rnd,16,'rgba(5,8,14,.8)');
  c.fillStyle='rgba(255,209,102,.5)';
  for(let x=10;x<w;x+=86)c.fillRect(x,h/2-4,48,8);
  c.fillStyle='rgba(120,220,255,.28)';c.fillRect(0,26,w,5);c.fillRect(0,h-31,w,5);
  for(let i=0;i<7;i++){const x=rnd()*w,y=rnd()*h,r=26+rnd()*60; // scorch patches
   const g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,'rgba(6,6,8,.72)');g.addColorStop(0.7,'rgba(90,44,20,.32)');g.addColorStop(1,'rgba(0,0,0,0)');
   c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
  c.strokeStyle='rgba(8,10,14,.55)';c.lineWidth=13; // tire tracks
  for(const off of[-42,42]){c.beginPath();c.moveTo(-20,h*0.72+off);
   c.bezierCurveTo(w*0.35,h*0.4+off,w*0.65,h*0.85+off,w+20,h*0.55+off);c.stroke();}
  for(let i=0;i<260;i++){c.fillStyle=rnd()>0.6?'rgba(255,170,90,.35)':'rgba(180,205,230,.3)';
   c.fillRect(rnd()*w,rnd()*h,3,2);} // debris flecks
 });
 t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}

// Ground concrete for the wide district.
export function concrete(seed,base='#2b3a4e'){
 const rnd=seeded(seed);
 const t=canvas(512,512,(c,w,h)=>{
  c.fillStyle=base;c.fillRect(0,0,w,h);
  for(let i=0;i<4200;i++){c.fillStyle=rnd()>0.5?'rgba(255,255,255,.045)':'rgba(0,0,0,.14)';
   c.fillRect(rnd()*w,rnd()*h,2,2);}
  c.strokeStyle='rgba(8,16,28,.65)';c.lineWidth=3;
  for(let x=0;x<=w;x+=128){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();
   c.beginPath();c.moveTo(0,x);c.lineTo(w,x);c.stroke();}
  grime(c,w,h,rnd,24,0.5);cracks(c,w,h,rnd,12,'rgba(6,10,18,.6)');
 });
 t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}

// Armored tile top: plating, bevel highlight, rivets, energy seam, wear.
export function tileTop(seed,base,glowCss){
 const rnd=seeded(seed);
 return canvas(256,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,h);
  g.addColorStop(0,base);g.addColorStop(1,'#5d7694');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<900;i++){c.fillStyle=rnd()>0.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.12)';
   c.fillRect(rnd()*w,rnd()*h,2,2);}
  c.strokeStyle='rgba(255,255,255,.34)';c.lineWidth=5;c.strokeRect(4,4,w-8,h-8);
  c.strokeStyle='rgba(10,22,38,.7)';c.lineWidth=4;c.strokeRect(14,14,w-28,h-28);
  c.strokeStyle=glowCss;c.globalAlpha=0.75;c.lineWidth=3;
  c.strokeRect(24,24,w-48,h-48);c.globalAlpha=1;
  c.beginPath();c.moveTo(w/2,24);c.lineTo(w/2,h-24);
  c.moveTo(24,h/2);c.lineTo(w-24,h/2);
  c.strokeStyle='rgba(12,26,44,.5)';c.lineWidth=3;c.stroke();
  for(const[x,y]of[[34,34],[w-34,34],[34,h-34],[w-34,h-34],[w/2,34],[w/2,h-34]]){
   c.fillStyle='#d9ecff';c.beginPath();c.arc(x,y,6,0,7);c.fill();
   c.fillStyle='#33506e';c.beginPath();c.arc(x,y,3,0,7);c.fill();}
  grime(c,w,h,rnd,7,0.35);
 });
}

// Hazard barrier face: chevrons, scuffs, warning stripe.
export function hazard(seed,main='#c9862e'){
 const rnd=seeded(seed);
 return canvas(256,128,(c,w,h)=>{
  c.fillStyle='#3a4658';c.fillRect(0,0,w,h);
  for(let i=0;i<700;i++){c.fillStyle=rnd()>0.5?'rgba(255,255,255,.06)':'rgba(0,0,0,.18)';
   c.fillRect(rnd()*w,rnd()*h,2,2);}
  c.fillStyle=main;
  for(let x=-40;x<w+40;x+=56){c.beginPath();c.moveTo(x,h);c.lineTo(x+28,0);
   c.lineTo(x+56,0);c.lineTo(x+28,h);c.fill();}
  c.fillStyle='rgba(10,16,26,.55)';c.fillRect(0,h-26,w,26);
  grime(c,w,h,rnd,10,0.5);cracks(c,w,h,rnd,4,'rgba(5,8,14,.7)');
 });
}

// Hologram signage panel with glyphs and bars.
export function signage(seed,colorCss='#54e0ff'){
 const rnd=seeded(seed);
 return canvas(256,384,(c,w,h)=>{
  c.fillStyle='rgba(4,24,44,.92)';c.fillRect(0,0,w,h);
  c.strokeStyle=colorCss;c.lineWidth=5;c.strokeRect(8,8,w-16,h-16);
  c.fillStyle=colorCss;
  c.beginPath();c.arc(w/2,86,44,0,7);c.globalAlpha=0.25;c.fill();c.globalAlpha=1;
  c.lineWidth=7;c.beginPath();c.arc(w/2,86,44,0,7);c.stroke();
  c.beginPath();c.moveTo(w/2,48);c.lineTo(w/2+34,112);c.lineTo(w/2-34,112);c.closePath();c.stroke();
  for(let i=0;i<6;i++){const bw=60+rnd()*(w-120);
   c.globalAlpha=0.55+rnd()*0.45;c.fillRect(28,168+i*30,bw,13);}
  c.globalAlpha=1;
  for(let y=0;y<h;y+=6){c.fillStyle='rgba(0,0,0,.22)';c.fillRect(0,y,w,2);}
 });
}

// Rubble / ruined concrete block face.
export function rubble(seed){
 const rnd=seeded(seed);
 return canvas(256,256,(c,w,h)=>{
  c.fillStyle='#4c5a6c';c.fillRect(0,0,w,h);
  for(let i=0;i<1600;i++){c.fillStyle=rnd()>0.5?'rgba(255,255,255,.07)':'rgba(0,0,0,.2)';
   c.fillRect(rnd()*w,rnd()*h,3,3);}
  c.strokeStyle='rgba(10,16,26,.7)';c.lineWidth=3;
  for(let y=0;y<h;y+=52){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
  for(let x=0;x<w;x+=64){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}
  grime(c,w,h,rnd,18,0.6);cracks(c,w,h,rnd,10,'rgba(5,8,14,.85)');
 });
}

// Isometric battlefield renderer: layered environment, textured tiles,
// large detailed armored units, network, effects. Mechanics live in engine.js.
import {G,tileAt,reachable,networkLinks} from './engine.js';
export const TW=94,TH=47;
export function origin(w,h){return {x:w/2,y:h*0.13};}
export function iso(x,y,w,h){const o=origin(w,h);return {x:o.x+(x-y)*TW/2,y:o.y+(x+y)*TH/2};}
export function pick(mx,my,w,h){const o=origin(w,h),dx=(mx-o.x)/(TW/2),dy=(my-o.y)/(TH/2);
 const x=Math.round((dx+dy)/2),y=Math.round((dy-dx)/2);return {x,y};}
const THEMES={ash:{sky:['#3a2417','#170f1c'],sun:'#ffb35c',far:'#241610',mid:'#3d281a',
  tile:['#9c7a52','#86643f'],tileHi:'#c49a68',edgeL:'#5d4128',edgeR:'#45301d',prop:'#6e5136',glow:'#ffb35c',fog:'rgba(255,179,92,'},
 iron:{sky:['#0d2038','#050a16'],sun:'#37e0ff',far:'#0a1828',mid:'#14304a',
  tile:['#4a6c8c','#3a5874'],tileHi:'#6d92b4',edgeL:'#213c56',edgeR:'#16293e',prop:'#2c4c6c',glow:'#37e0ff',fog:'rgba(55,224,255,'},
 city:{sky:['#1d1838','#080614'],sun:'#ff5ce1',far:'#120e28',mid:'#241e44',
  tile:['#5a5282','#473f6c'],tileHi:'#7d72a8',edgeL:'#2c2648',edgeR:'#1e1a34',prop:'#38305e',glow:'#ff5ce1',fog:'rgba(255,92,225,'},
 core:{sky:['#260a1e','#05060f'],sun:'#ff2e63',far:'#180614',mid:'#30102a',
  tile:['#5e3854','#4a2c44'],tileHi:'#82506f',edgeL:'#331c30',edgeR:'#221222',prop:'#42223c',glow:'#ff2e63',fog:'rgba(255,46,99,'}};
function diamond(c,p,w2,h2){c.beginPath();c.moveTo(p.x,p.y-h2);c.lineTo(p.x+w2,p.y);
 c.lineTo(p.x,p.y+h2);c.lineTo(p.x-w2,p.y);c.closePath();}
function poly(c,pts,fill,stroke,lw){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));
 c.closePath();if(fill){c.fillStyle=fill;c.fill();}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=lw||1.4;c.stroke();}}
function grad(c,x,y0,y1,c0,c1){const g=c.createLinearGradient(x,y0,x,y1);
 g.addColorStop(0,c0);g.addColorStop(1,c1);return g;}
function shade(hex,f){if(!hex.startsWith('#'))return hex;const n=parseInt(hex.slice(1),16);
 const r=Math.min(255,((n>>16)&255)*f),g=Math.min(255,((n>>8)&255)*f),b=Math.min(255,(n&255)*f);
 return `rgb(${r|0},${g|0},${b|0})`;}
// tapered armored limb segment between two joints
function limb(c,x,y,x2,y2,w0,w1,col){const dx=x2-x,dy=y2-y,len=Math.hypot(dx,dy)||1;
 const nx=-dy/len,ny=dx/len;
 poly(c,[[x+nx*w0,y+ny*w0],[x2+nx*w1,y2+ny*w1],[x2-nx*w1,y2-ny*w1],[x-nx*w0,y-ny*w0]],
  grad(c,x,y-w0,y2+w0,shade(col.startsWith('#')?col:'#3c4c5e',1.35),shade(col.startsWith('#')?col:'#3c4c5e',0.55)),
  'rgba(4,14,26,.55)',1.2);
 c.fillStyle='rgba(255,255,255,.20)';c.beginPath();c.arc(x+nx*w0*0.4,y+ny*w0*0.4,w0*0.42,0,7);c.fill();}
function plate(c,pts,col,edge){const ys=pts.map(p=>p[1]);
 poly(c,pts,grad(c,pts[0][0],Math.min(...ys),Math.max(...ys),shade(col,1.45),shade(col,0.5)),
  edge||'rgba(4,14,26,.6)',1.4);
 // top edge highlight
 const top=[...pts].sort((a,b)=>a[1]-b[1]).slice(0,2);
 c.strokeStyle='rgba(255,255,255,.45)';c.lineWidth=1.8;c.beginPath();
 c.moveTo(top[0][0],top[0][1]);c.lineTo(top[1][0],top[1][1]);c.stroke();}
function glowDot(c,x,y,r,col){const g=c.createRadialGradient(x,y,0,x,y,r*3);
 g.addColorStop(0,'#ffffff');g.addColorStop(0.35,col);g.addColorStop(1,'rgba(0,0,0,0)');
 c.fillStyle=g;c.beginPath();c.arc(x,y,r*3,0,7);c.fill();}

export function draw(c,w,h){
 const m=['ash','iron','city','core'][G.mission],th=THEMES[m];
 const grd=c.createLinearGradient(0,0,0,h);grd.addColorStop(0,th.sky[0]);grd.addColorStop(1,th.sky[1]);
 c.fillStyle=grd;c.fillRect(0,0,w,h);
 drawBackdrop(c,w,h,m,th);
 const shx=G.shake?(Math.random()-0.5)*G.shake:0,shy=G.shake?(Math.random()-0.5)*G.shake:0;
 if(G.shake>0)G.shake*=0.82;if(G.shake<0.2)G.shake=0;
 c.save();c.translate(shx,shy);
 drawApron(c,w,h,th);
 const sel=G.sel,reach=(sel&&G.phase==='player'&&!sel.moved&&G.mode==='move')?reachable(sel):null;
 for(let s=0;s<=16;s++)for(let x=0;x<9;x++){const y=s-x;if(y<0||y>8)continue;
  drawTile(c,x,y,w,h,th,reach);}
 drawNetwork(c,w,h);
 for(const ec of G.echoes)drawGhost(c,ec,w,h);
 if(G.mode==='echo'&&sel&&G.lastPath[sel.uid]){c.strokeStyle='rgba(174,244,255,.95)';
  c.lineWidth=4;c.setLineDash([8,7]);c.beginPath();
  G.lastPath[sel.uid].forEach((pt,i)=>{const p=iso(pt.x,pt.y,w,h);i?c.lineTo(p.x,p.y-16):c.moveTo(p.x,p.y-16);});
  c.stroke();c.setLineDash([]);}
 const units=[...G.units].filter(u=>u.hp>0).sort((a,b)=>(a.x+a.y)-(b.x+b.y));
 for(const u of units)drawUnit(c,u,w,h);
 drawFx(c,w,h);
 c.restore();
 drawFog(c,w,h,th);
 c.textAlign='center';
 for(const f of G.floaters){const p=iso(f.x,f.y,w,h);c.globalAlpha=Math.max(0,1-f.t/1.4);
  c.font='800 26px Rajdhani, Arial';c.fillStyle=f.color;c.strokeStyle='#04121f';c.lineWidth=5;
  const yy=p.y-118-f.t*38;c.strokeText(f.text,p.x,yy);c.fillText(f.text,p.x,yy);c.globalAlpha=1;}
}
function drawBackdrop(c,w,h,m,th){
 // sun / core glow
 const sx=w*0.78,sy=h*0.16;
 const sg=c.createRadialGradient(sx,sy,0,sx,sy,240);
 sg.addColorStop(0,th.fog+'0.55)');sg.addColorStop(1,th.fog+'0)');
 c.fillStyle=sg;c.fillRect(sx-240,sy-240,480,480);
 c.fillStyle=th.sun;c.globalAlpha=0.85;c.beginPath();c.arc(sx,sy,26,0,7);c.fill();c.globalAlpha=1;
 // far mountain / ruin ridge
 c.fillStyle=th.far;c.beginPath();c.moveTo(0,h*0.40);
 for(let i=0;i<=16;i++)c.lineTo(i*w/16,h*0.40-((i*137)%90)-20);
 c.lineTo(w,h*0.44);c.lineTo(0,h*0.44);c.closePath();c.fill();
 // mid structures: towers, relay masts, ruined blocks with lit windows
 for(let i=0;i<22;i++){const bx=(i*197)%w,bw=34+((i*53)%46),bh=70+((i*97)%170),by=h*0.42;
  c.fillStyle=th.mid;c.fillRect(bx,by-bh,bw,bh);
  c.fillStyle='rgba(255,255,255,.10)';c.fillRect(bx,by-bh,bw,4);
  c.fillStyle='rgba(0,0,0,.35)';c.fillRect(bx+bw-7,by-bh,7,bh);
  if(i%4===0){c.strokeStyle=th.mid;c.lineWidth=4;c.beginPath();
   c.moveTo(bx+bw/2,by-bh);c.lineTo(bx+bw/2,by-bh-42);c.stroke();
   glowDot(c,bx+bw/2,by-bh-46,3.4,th.glow);}
  c.fillStyle=th.glow;for(let k=0;k<7;k++){if((i*3+k)%4===0){c.globalAlpha=0.55;
   c.fillRect(bx+6+((k*17)%(bw-14)),by-bh+12+k*20,5,7);}}c.globalAlpha=1;}
 if(m==='ash'){ // energy dome + giant walker silhouette, reference language
  const p=iso(4,-2.2,w,h);
  c.strokeStyle='rgba(84,224,255,.55)';c.lineWidth=2.4;
  c.beginPath();c.arc(p.x,p.y+70,215,Math.PI,0);c.stroke();
  c.strokeStyle='rgba(84,224,255,.22)';
  for(const r of[160,105]){c.beginPath();c.arc(p.x,p.y+70,r,Math.PI,0);c.stroke();}
  c.beginPath();c.moveTo(p.x,p.y-145);c.lineTo(p.x,p.y+70);c.stroke();
  glowDot(c,p.x,p.y-145,5,'#54e0ff');
  const mx=w*0.13,my=h*0.40;c.fillStyle='rgba(16,10,8,.92)';
  poly(c,[[mx-46,my-150],[mx+40,my-168],[mx+58,my-96],[mx+18,my-72],[mx-34,my-80]],'rgba(16,10,8,.92)');
  limb(c,mx-24,my-80,mx-40,my,11,7,'#14100c');limb(c,mx+30,my-76,mx+52,my,11,7,'#14100c');
  limb(c,mx+44,my-130,mx+96,my-96,9,5,'#14100c');
  glowDot(c,mx+16,my-138,4,'#ff5a4e');}
 if(m==='core'){const p=iso(4,-2,w,h);
  c.strokeStyle='rgba(255,46,99,.5)';c.lineWidth=3;
  c.beginPath();c.arc(p.x,p.y-30,150+Math.sin(G.time*1.6)*8,0,7);c.stroke();
  c.beginPath();c.arc(p.x,p.y-30,104,0,7);c.stroke();}
}
function drawApron(c,w,h,th){ // ground slab the board sits on
 const a=iso(-1.1,-1.1,w,h),b=iso(9.1,-1.1,w,h),cc=iso(9.1,9.1,w,h),d=iso(-1.1,9.1,w,h);
 poly(c,[[d.x,d.y+26],[cc.x,cc.y+26],[cc.x,cc.y+58],[d.x,d.y+58]],th.edgeR);
 poly(c,[[a.x,a.y],[b.x,b.y],[cc.x,cc.y+26],[d.x,d.y+26]],
  grad(c,w/2,a.y,cc.y,shade(th.tile[1],0.72),shade(th.tile[1],0.42)));
 c.strokeStyle=th.fog+'0.35)';c.lineWidth=2;
 poly(c,[[a.x,a.y],[b.x,b.y],[cc.x,cc.y+26],[d.x,d.y+26]],null,th.fog+'0.35)',2);
 // scattered debris on apron
 for(let i=0;i<46;i++){const px=(i*271)%w,py=h*0.52+((i*149)%(h*0.42));
  c.fillStyle='rgba(0,0,0,.28)';c.fillRect(px,py,10+((i*7)%22),3);}
}
function drawTile(c,x,y,w,h,th,reach){
 const t=tileAt(x,y),p=iso(x,y,w,h),lift=t.elev*18,top={x:p.x,y:p.y-lift};
 // side faces, two tones for depth
 poly(c,[[p.x-TW/2,p.y],[p.x,p.y+TH/2],[p.x,p.y+TH/2+13],[p.x-TW/2,p.y+13]],th.edgeL);
 poly(c,[[p.x+TW/2,p.y],[p.x,p.y+TH/2],[p.x,p.y+TH/2+13],[p.x+TW/2,p.y+13]],th.edgeR);
 const base=(x+y)%2?th.tile[0]:th.tile[1];
 diamond(c,top,TW/2-1,TH/2-1);
 c.fillStyle=grad(c,p.x,top.y-TH/2,top.y+TH/2,shade(base,1.22),shade(base,0.78));c.fill();
 // inner bevel
 diamond(c,top,TW/2-9,TH/2-6);c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=1.6;c.stroke();
 diamond(c,top,TW/2-1,TH/2-1);c.strokeStyle='rgba(170,235,255,.34)';c.lineWidth=1;c.stroke();
 // deterministic texture: cracks, rivets, wear
 const seed=(x*31+y*57)%97;
 c.fillStyle='rgba(0,0,0,.20)';
 for(let i=0;i<4;i++){const ox=((seed*(i+3))%56)-28,oy=((seed*(i+5))%22)-11;
  c.fillRect(p.x+ox,top.y+oy,7+((seed+i)%9),2);}
 c.fillStyle='rgba(255,255,255,.30)';
 c.beginPath();c.arc(p.x-TW/2+13,top.y,2,0,7);c.arc(p.x+TW/2-13,top.y,2,0,7);c.fill();
 if(seed%5===0){c.strokeStyle=th.fog+'0.5)';c.lineWidth=2;c.beginPath();
  c.moveTo(p.x-26,top.y+8);c.lineTo(p.x+26,top.y-8);c.stroke();}
 if(reach&&reach.has(x+','+y)){c.fillStyle='rgba(64,224,255,0.36)';
  diamond(c,top,TW/2-4,TH/2-3);c.fill();
  c.strokeStyle='rgba(174,244,255,.9)';c.lineWidth=2;diamond(c,top,TW/2-4,TH/2-3);c.stroke();}
 if(G.hover&&G.hover.x===x&&G.hover.y===y){c.strokeStyle='#ffffff';c.lineWidth=3;
  diamond(c,top,TW/2-3,TH/2-2);c.stroke();}
 drawProp(c,t,p,lift,th);
}
function drawProp(c,t,p,lift,th){
 const y=p.y-lift;
 if(t.c==='#'){ // isometric ruin block, three faces
  const hh=74;
  poly(c,[[p.x-34,y-8],[p.x,y+9],[p.x,y-hh+9],[p.x-34,y-hh-8]],shade(th.prop,0.85));
  poly(c,[[p.x+34,y-8],[p.x,y+9],[p.x,y-hh+9],[p.x+34,y-hh-8]],shade(th.prop,0.55));
  poly(c,[[p.x,y-hh-24],[p.x+34,y-hh-8],[p.x,y-hh+9],[p.x-34,y-hh-8]],shade(th.prop,1.3));
  c.fillStyle=th.glow;c.globalAlpha=0.75;
  c.fillRect(p.x-24,y-hh+18,8,10);c.fillRect(p.x+12,y-hh+30,8,10);c.globalAlpha=1;
  c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=2;c.beginPath();
  c.moveTo(p.x-30,y-hh+44);c.lineTo(p.x-6,y-hh+58);c.lineTo(p.x-18,y-hh+72);c.stroke();}
 else if(t.cover){const hh=t.cover===2?46:30;
  poly(c,[[p.x-36,y+4],[p.x-36,y-hh],[p.x+36,y-hh+12],[p.x+36,y+16]],grad(c,p.x,y-hh,y+16,'#93a9bc','#4c5f72'));
  poly(c,[[p.x-36,y-hh],[p.x-26,y-hh-9],[p.x+46,y-hh+3],[p.x+36,y-hh+12]],'#c3d5e4');
  c.fillStyle=t.cover===2?'#ffb35c':'#54e0ff';
  for(let i=0;i<4;i++)c.fillRect(p.x-30+i*17,y-hh+16+i*3,10,5);
  c.fillStyle='#04121f';c.font='800 17px Rajdhani, Arial';c.textAlign='center';
  c.fillText(t.cover===2?'HEAVY':'COVER',p.x,y-hh+38);}
 else if(t.relay){ // lattice relay tower
  const col=G.relayMine?'#37e0ff':'#ff5a4e';
  poly(c,[[p.x-22,y+6],[p.x+22,y+6],[p.x+13,y-16],[p.x-13,y-16]],'#22364d');
  c.strokeStyle='#7d97ad';c.lineWidth=4;
  c.beginPath();c.moveTo(p.x-13,y-14);c.lineTo(p.x-5,y-92);c.moveTo(p.x+13,y-14);c.lineTo(p.x+5,y-92);c.stroke();
  c.lineWidth=2.4;c.beginPath();
  for(let i=0;i<4;i++){const yy=y-26-i*17;c.moveTo(p.x-11+i*1.6,yy);c.lineTo(p.x+11-i*1.6,yy-13);
   c.moveTo(p.x+11-i*1.6,yy);c.lineTo(p.x-11+i*1.6,yy-13);}c.stroke();
  c.strokeStyle=col;c.lineWidth=3.4;
  c.beginPath();c.arc(p.x,y-104,17+Math.sin(G.time*4)*2.4,0,7);c.stroke();
  c.beginPath();c.arc(p.x,y-104,27+Math.sin(G.time*4)*3,Math.PI*1.15,Math.PI*1.85);c.stroke();
  glowDot(c,p.x,y-104,6,col);
  c.fillStyle='#fff';c.font='800 14px Rajdhani, Arial';c.textAlign='center';c.fillText('RELAY',p.x,y+24);}
 else if(t.boom){ // explosive barrel, cylinder shading
  const bg=c.createLinearGradient(p.x-20,0,p.x+20,0);
  bg.addColorStop(0,'#7a3c10');bg.addColorStop(0.35,'#e08a3c');bg.addColorStop(1,'#5c2c0c');
  c.fillStyle=bg;
  c.beginPath();c.ellipse(p.x,y-46,20,8,0,Math.PI,0);c.fill();
  c.fillRect(p.x-20,y-46,40,44);
  c.beginPath();c.ellipse(p.x,y-2,20,8,0,0,Math.PI);c.fill();
  c.fillStyle='#f4b266';c.beginPath();c.ellipse(p.x,y-46,20,8,0,0,7);c.fill();
  c.fillStyle='#5c2c0c';c.fillRect(p.x-20,y-32,40,5);c.fillRect(p.x-20,y-16,40,5);
  c.fillStyle='#fff';c.font='800 24px Rajdhani, Arial';c.textAlign='center';c.fillText('!',p.x,y-16);}
 else if(t.elev){c.fillStyle='rgba(174,244,255,.9)';c.font='800 13px Rajdhani, Arial';
  c.textAlign='center';c.fillText('▲ HIGH GROUND',p.x,y+6);}
}
function drawNetwork(c,w,h){
 for(const l of networkLinks()){const a=iso(l.a.x,l.a.y,w,h),b=iso(l.b.x,l.b.y,w,h);
  const col=l.mine?'55,224,255':'255,70,80';
  c.strokeStyle=`rgba(${col},.30)`;c.lineWidth=7;c.setLineDash([7,8]);c.lineDashOffset=-G.time*30;
  c.beginPath();c.moveTo(a.x,a.y-84);c.quadraticCurveTo((a.x+b.x)/2,Math.min(a.y,b.y)-150,b.x,b.y-84);c.stroke();
  c.strokeStyle=`rgba(${col},.95)`;c.lineWidth=2.6;
  c.beginPath();c.moveTo(a.x,a.y-84);c.quadraticCurveTo((a.x+b.x)/2,Math.min(a.y,b.y)-150,b.x,b.y-84);c.stroke();
  c.setLineDash([]);
  for(const t of[(G.time*0.55)%1,(G.time*0.55+0.5)%1]){
   const px=a.x+(b.x-a.x)*t,py=(a.y-84)+(b.y-a.y)*t-Math.sin(t*Math.PI)*52;
   glowDot(c,px,py,3.6,l.mine?'#37e0ff':'#ff4650');}}
}
function drawGhost(c,ec,w,h){
 for(let i=4;i>=0;i--){const p=iso(ec.x-i*0.26,ec.y+i*0.13,w,h),s=1-i*0.07;
  c.globalAlpha=0.13+(4-i)*0.15;
  c.fillStyle='#7ee7ff';
  poly(c,[[p.x-15*s,p.y-6],[p.x-10*s,p.y-58*s],[p.x+12*s,p.y-62*s],[p.x+17*s,p.y-8]],'#7ee7ff');
  c.beginPath();c.arc(p.x+2,p.y-76*s,12*s,0,7);c.fill();
  limb(c,p.x-8,p.y-46*s,p.x-26*s,p.y-18,6,4,'#54c8ff');
  limb(c,p.x+10,p.y-48*s,p.x+30*s,p.y-64*s,6,4,'#54c8ff');}
 c.globalAlpha=1;const p=iso(ec.x,ec.y,w,h);
 c.strokeStyle='#aef4ff';c.lineWidth=2.6;diamond(c,p,TW/2-8,TH/2-5);c.stroke();
 c.fillStyle='#dffaff';c.font='800 16px Rajdhani, Arial';c.textAlign='center';
 c.fillText('ECHO '+ec.turns,p.x,p.y-108);}
function drawFog(c,w,h,th){
 for(let i=0;i<3;i++){const fy=h*(0.46+i*0.17)+Math.sin(G.time*0.5+i*2)*8;
  const g=c.createLinearGradient(0,fy-34,0,fy+34);
  g.addColorStop(0,th.fog+'0)');g.addColorStop(0.5,th.fog+'0.10)');g.addColorStop(1,th.fog+'0)');
  c.fillStyle=g;c.fillRect(0,fy-34,w,68);}
 const v=c.createRadialGradient(w/2,h/2,h*0.42,w/2,h/2,h*0.95);
 v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(2,6,14,.5)');
 c.fillStyle=v;c.fillRect(0,0,w,h);
}
export function drawUnit(c,u,w,h){
 const t=tileAt(u.x,u.y),p=iso(u.x,u.y,w,h),lift=t?t.elev*18:0;
 const bob=Math.sin(G.time*2.4+u.anim)*2.4,x=p.x,y=p.y-lift+bob,gy=p.y-lift;
 // contact shadow + selection ring
 c.fillStyle='rgba(0,0,0,.45)';c.beginPath();c.ellipse(p.x,gy+5,34,12,0,0,7);c.fill();
 c.fillStyle='rgba(0,0,0,.30)';c.beginPath();c.ellipse(p.x,gy+5,48,16,0,0,7);c.fill();
 const sel=G.sel===u&&u.side==='player';
 c.strokeStyle=sel?'#ffffff':u.side==='player'?'rgba(84,200,255,.85)':'rgba(255,90,78,.9)';
 c.lineWidth=sel?4:2.6;diamond(c,{x:p.x,y:gy},TW/2-6,TH/2-4);c.stroke();
 if(sel){c.strokeStyle='rgba(126,231,255,.55)';c.lineWidth=2;
  diamond(c,{x:p.x,y:gy},TW/2+2+Math.sin(G.time*5)*2,TH/2+1);c.stroke();}
 if(u.kind==='core')drawBoss(c,u,x,y);
 else if(u.side==='player')drawSpecialist(c,u,x,y);
 else drawMachine(c,u,x,y);
 // name plate + hp, big and readable
 const topY=u.kind==='core'?y-196:y-138;
 c.textAlign='center';c.font='800 16px Rajdhani, Arial';
 const label=u.name+(u.side==='player'&&u.acted?' ✓':'');
 const tw=c.measureText(label).width+18;
 c.fillStyle='rgba(4,16,30,.82)';c.beginPath();c.roundRect(x-tw/2,topY-16,tw,21,6);c.fill();
 c.strokeStyle=u.side==='player'?'rgba(84,224,255,.7)':'rgba(255,120,100,.7)';c.lineWidth=1.4;c.stroke();
 c.fillStyle=u.side==='player'?'#c9f4ff':'#ffd2c9';c.fillText(label,x,topY);
 c.fillStyle='#0a1a2c';c.beginPath();c.roundRect(x-32,topY+8,64,10,4);c.fill();
 c.fillStyle=u.hp/u.maxhp>0.35?(u.side==='player'?'#37e0a0':'#ff5a4e'):'#ffb35c';
 c.beginPath();c.roundRect(x-30,topY+10,60*Math.max(0,u.hp/u.maxhp),6,3);c.fill();
 c.fillStyle='#fff';c.font='800 15px Rajdhani, Arial';
 c.strokeStyle='#04121f';c.lineWidth=3.4;c.strokeText(u.hp+'',x,topY+33);c.fillText(u.hp+'',x,topY+33);
}
function drawSpecialist(c,u,x,y){
 const A=u.color,armor='#54687e',dark='#22303f',heavy=u.kind==='vanguard',
  slim=u.kind==='scout'||u.kind==='marksman',bw=heavy?27:slim?18:21;
 // legs: thigh, shin, boot, knee light
 for(const s of[-1,1]){const hx=x+s*(bw*0.42),fx=x+s*(bw*0.72);
  limb(c,hx,y-46,x+s*bw*0.58,y-24,heavy?11:8.5,heavy?9:7,armor);
  limb(c,x+s*bw*0.58,y-24,fx,y-4,heavy?9:7,heavy?8:6,dark);
  plate(c,[[fx-9,y-6],[fx+13,y-6],[fx+15,y],[fx-10,y]],dark);
  glowDot(c,x+s*bw*0.58,y-24,2.2,A);}
 // pelvis + torso armor layers
 plate(c,[[x-bw*0.8,y-52],[x+bw*0.8,y-52],[x+bw*0.62,y-38],[x-bw*0.62,y-38]],dark);
 plate(c,[[x-bw,y-96],[x+bw,y-96],[x+bw*0.78,y-48],[x-bw*0.78,y-48]],armor);
 plate(c,[[x-bw*0.82,y-96],[x+bw*0.82,y-96],[x+bw*0.6,y-66],[x-bw*0.6,y-66]],A);
 plate(c,[[x-bw*0.5,y-64],[x+bw*0.5,y-64],[x+bw*0.42,y-50],[x-bw*0.42,y-50]],shade(armor,0.8));
 glowDot(c,x,y-80,4.6,'#aef4ff'); // chest core
 c.fillStyle='rgba(255,255,255,.85)';c.fillRect(x-bw*0.55,y-92,bw*1.1,3);
 // pauldrons, layered
 for(const s of[-1,1]){const px=x+s*(bw+4);
  plate(c,[[px-s*13,y-104],[px+s*13,y-100],[px+s*11,y-82],[px-s*10,y-84]],heavy?A:armor);
  plate(c,[[px-s*11,y-86],[px+s*11,y-83],[px+s*9,y-74],[px-s*8,y-75]],shade(heavy?A:armor,0.72));}
 // helmet: dome, faceplate, visor, crest
 plate(c,[[x-13,y-104],[x+13,y-104],[x+11,y-122],[x-11,y-122]],'#c9d9e8');
 c.fillStyle=grad(c,x,y-134,y-104,'#eef7ff','#8fa9c0');
 c.beginPath();c.arc(x,y-116,14,Math.PI,0);c.fill();
 c.strokeStyle='rgba(4,14,26,.55)';c.lineWidth=1.4;c.stroke();
 poly(c,[[x-11,y-118],[x+13,y-118],[x+10,y-106],[x-8,y-106]],'#0a2438');
 c.fillStyle=u.kind==='scout'?'#52ffb8':'#7ee7ff';
 c.beginPath();c.roundRect(x-8,y-116,19,4.6,2);c.fill();
 glowDot(c,x+4,y-114,2.6,u.kind==='scout'?'#52ffb8':'#54e0ff');
 if(heavy)plate(c,[[x-4,y-146],[x+5,y-146],[x+3,y-128],[x-3,y-128]],A);
 if(u.kind==='scout'){c.strokeStyle=A;c.lineWidth=3;
  c.beginPath();c.arc(x,y-116,21,-0.7,1.0);c.stroke();
  limb(c,x+10,y-128,x+24,y-142,2.6,1.6,A);glowDot(c,x+25,y-143,2.8,A);}
 if(u.kind==='engineer'){plate(c,[[x-bw-16,y-100],[x-bw-2,y-100],[x-bw-2,y-56],[x-bw-16,y-56]],dark);
  glowDot(c,x-bw-9,y-90,3.4,A);glowDot(c,x-bw-9,y-74,3.4,A);
  limb(c,x-bw-9,y-100,x-bw-14,y-126,2.6,1.6,armor);glowDot(c,x-bw-14,y-128,2.8,A);}
 if(u.kind==='marksman'){plate(c,[[x-15,y-104],[x-6,y-104],[x-6,y-70],[x-15,y-70]],dark);
  c.fillStyle=A;c.fillRect(x-14,y-98,7,4);c.fillRect(x-14,y-88,7,4);}
 // arms + signature gear
 if(u.kind==='vanguard'){
  limb(c,x-bw-4,y-92,x-bw-18,y-62,9,7,armor);limb(c,x-bw-18,y-62,x-bw-12,y-38,7,6,dark);
  limb(c,x+bw+4,y-92,x+bw+16,y-70,9,7,armor);
  // tower shield, layered energy face
  plate(c,[[x+bw+8,y-108],[x+bw+40,y-96],[x+bw+36,y-18],[x+bw+8,y-6]],'#1d5f86');
  plate(c,[[x+bw+14,y-100],[x+bw+34,y-91],[x+bw+31,y-26],[x+bw+14,y-17]],'rgba(84,224,255,.85)');
  c.strokeStyle='#eafcff';c.lineWidth=2.4;
  poly(c,[[x+bw+8,y-108],[x+bw+40,y-96],[x+bw+36,y-18],[x+bw+8,y-6]],null,'#eafcff',2.4);
  glowDot(c,x+bw+23,y-62,5,'#aef4ff');}
 else if(u.kind==='scout'){
  limb(c,x-bw-4,y-92,x-bw-16,y-64,7.5,6,armor);limb(c,x-bw-16,y-64,x-bw-6,y-44,6,5,dark);
  limb(c,x+bw+4,y-92,x+bw+20,y-80,7.5,6,armor);
  plate(c,[[x+bw+16,y-88],[x+bw+44,y-94],[x+bw+45,y-84],[x+bw+17,y-78]],dark); // probe gun
  glowDot(c,x+bw+46,y-89,3.4,A);}
 else if(u.kind==='engineer'){
  limb(c,x-bw-4,y-92,x-bw-15,y-66,8,6.5,armor);limb(c,x-bw-15,y-66,x-bw-5,y-46,6.5,5.5,dark);
  limb(c,x+bw+4,y-92,x+bw+22,y-74,8,6.5,armor);
  plate(c,[[x+bw+14,y-84],[x+bw+34,y-88],[x+bw+36,y-70],[x+bw+16,y-66]],dark); // hack gauntlet
  glowDot(c,x+bw+26,y-77,5,A);
  c.strokeStyle=A;c.lineWidth=2.2;c.beginPath();c.arc(x+bw+26,y-77,13+Math.sin(G.time*5)*2,0,7);c.stroke();}
 else{ // marksman, long precision rifle
  limb(c,x-bw-4,y-92,x-6,y-72,7.5,6,armor);
  limb(c,x+bw+4,y-92,x+bw+18,y-82,7.5,6,armor);
  limb(c,x-2,y-84,x+58,y-104,5,3.4,'#141e2a');
  plate(c,[[x+2,y-92],[x+30,y-100],[x+31,y-92],[x+4,y-84]],dark);
  c.fillStyle=A;c.fillRect(x+52,y-108,10,5);
  glowDot(c,x+24,y-99,2.8,A);}
 if(u.shield>0){c.strokeStyle='rgba(126,231,255,.9)';c.lineWidth=4;
  c.beginPath();c.arc(x,y-72,52,Math.PI*0.85,Math.PI*2.1);c.stroke();
  c.strokeStyle='rgba(126,231,255,.35)';c.lineWidth=9;
  c.beginPath();c.arc(x,y-72,52,Math.PI*0.95,Math.PI*2.0);c.stroke();}
}
function drawMachine(c,u,x,y){
 const A=u.color,dark='#1c2431',armor='#3a4658';
 if(u.kind==='striker'){ // hunched blade mech
  limb(c,x-10,y-40,x-24,y-4,10,7,dark);limb(c,x+14,y-40,x+28,y-4,10,7,dark);
  plate(c,[[-26,-8],[2,-8],[4,0],[-28,0]].map(p=>[x+p[0],y+p[1]]),dark);
  plate(c,[[x+16,y-8],[x+42,y-8],[x+44,y],[x+14,y]],dark);
  plate(c,[[x-24,y-92],[x+26,y-104],[x+34,y-52],[x-8,y-36]],armor);
  plate(c,[[x-16,y-96],[x+22,y-104],[x+26,y-76],[x-8,y-68]],A);
  plate(c,[[x+8,y-118],[x+34,y-112],[x+30,y-94],[x+6,y-98]],dark); // head wedge
  glowDot(c,x+24,y-106,4,'#ff2e2e');
  limb(c,x+26,y-88,x+52,y-58,9,6,armor);
  plate(c,[[x+48,y-66],[x+82,y-34],[x+72,y-26],[x+44,y-50]],'#c8d6e4'); // blade
  limb(c,x-20,y-84,x-44,y-104,9,6,armor);
  plate(c,[[x-48,y-112],[x-76,y-128],[x-70,y-116],[x-42,y-96]],'#c8d6e4');
  for(let i=0;i<3;i++)plate(c,[[x-14+i*13,y-104],[x-6+i*13,y-122],[x+2+i*13,y-102]],A);}
 else if(u.kind==='sentinel'){ // fortress walker
  limb(c,x-22,y-36,x-36,y-2,13,10,dark);limb(c,x+22,y-36,x+36,y-2,13,10,dark);
  plate(c,[[x-46,y-8],[x-20,y-8],[x-18,y],[x-48,y]],dark);
  plate(c,[[x+20,y-8],[x+46,y-8],[x+48,y],[x+18,y]],dark);
  plate(c,[[x-34,y-112],[x+34,y-112],[x+30,y-34],[x-30,y-34]],armor);
  plate(c,[[x-34,y-112],[x+34,y-112],[x+32,y-88],[x-32,y-88]],A);
  plate(c,[[x-24,y-84],[x+24,y-84],[x+20,y-44],[x-20,y-44]],shade(armor,0.75));
  c.strokeStyle='rgba(255,178,92,.85)';c.lineWidth=4;
  c.beginPath();c.arc(x,y-64,40,0,7);c.stroke();
  c.strokeStyle='rgba(255,178,92,.30)';c.lineWidth=10;
  c.beginPath();c.arc(x,y-64,40,Math.PI*0.1,Math.PI*0.9);c.stroke();
  glowDot(c,x,y-98,5,'#ffffff');
  plate(c,[[x-44,y-96],[x-30,y-96],[x-30,y-52],[x-44,y-52]],dark);
  plate(c,[[x+30,y-96],[x+44,y-96],[x+44,y-52],[x+30,y-52]],dark);}
 else if(u.kind==='artillery'){ // heavy mortar platform
  limb(c,x-26,y-26,x-42,y-2,12,9,dark);limb(c,x+26,y-26,x+42,y-2,12,9,dark);
  plate(c,[[x-52,y-8],[x-26,y-8],[x-24,y],[x-54,y]],dark);
  plate(c,[[x+26,y-8],[x+52,y-8],[x+54,y],[x+24,y]],dark);
  plate(c,[[x-40,y-58],[x+40,y-58],[x+34,y-24],[x-34,y-24]],armor);
  plate(c,[[x-40,y-58],[x+40,y-58],[x+38,y-44],[x-38,y-44]],A);
  limb(c,x-6,y-56,x+16,y-122,17,13,dark); // mortar barrel
  limb(c,x-2,y-62,x+17,y-118,10,8,shade(armor,1.1));
  c.fillStyle='#0a0f18';c.beginPath();c.ellipse(x+18,y-124,13,7,-0.5,0,7);c.fill();
  c.strokeStyle=A;c.lineWidth=3;c.beginPath();c.ellipse(x+18,y-124,13,7,-0.5,0,7);c.stroke();
  glowDot(c,x-22,y-68,4.4,'#ffffff');
  plate(c,[[x-38,y-84],[x-16,y-84],[x-16,y-58],[x-38,y-58]],dark);
  c.fillStyle=A;c.fillRect(x-34,y-78,14,4);c.fillRect(x-34,y-70,14,4);}
 else{ // commander, network spire mech
  limb(c,x-12,y-44,x-26,y-2,11,8,dark);limb(c,x+12,y-44,x+26,y-2,11,8,dark);
  plate(c,[[x-36,y-8],[x-14,y-8],[x-12,y],[x-38,y]],dark);
  plate(c,[[x+14,y-8],[x+36,y-8],[x+38,y],[x+12,y]],dark);
  plate(c,[[x-26,y-104],[x+26,y-104],[x+18,y-40],[x-18,y-40]],armor);
  plate(c,[[x-20,y-104],[x+20,y-104],[x+14,y-72],[x-14,y-72]],A);
  glowDot(c,x,y-88,6,'#ffffff');
  plate(c,[[x-15,y-128],[x+15,y-128],[x+12,y-106],[x-12,y-106]],dark);
  glowDot(c,x,y-117,4.4,A);
  limb(c,x,y-128,x,y-162,4.4,2.6,A);
  c.strokeStyle=A;c.lineWidth=3;
  c.beginPath();c.arc(x,y-168,10+Math.sin(G.time*4)*2,0,7);c.stroke();
  glowDot(c,x,y-168,4.6,A);
  limb(c,x-24,y-94,x-48,y-66,10,7,armor);limb(c,x+24,y-94,x+48,y-66,10,7,armor);
  plate(c,[[x-58,y-76],[x-40,y-76],[x-40,y-54],[x-58,y-54]],dark);
  plate(c,[[x+40,y-76],[x+58,y-76],[x+58,y-54],[x+40,y-54]],dark);
  glowDot(c,x-49,y-65,3.4,A);glowDot(c,x+49,y-65,3.4,A);}
 if(u.jam>0){c.fillStyle='#aef4ff';c.font='800 18px Rajdhani, Arial';c.textAlign='center';
  c.strokeStyle='#04121f';c.lineWidth=4;c.strokeText('⚡ JAMMED',x,y-150);c.fillText('⚡ JAMMED',x,y-150);}
 if(u.redirect>0){c.fillStyle='#7ee7ff';c.font='800 18px Rajdhani, Arial';c.textAlign='center';
  c.strokeStyle='#04121f';c.lineWidth=4;c.strokeText('⇄ REDIRECTED',x,y-150);c.fillText('⇄ REDIRECTED',x,y-150);}
 if(u.marked>0){c.strokeStyle='#52ffb8';c.lineWidth=3;
  c.beginPath();c.arc(x,y-74,46,0,7);c.stroke();
  c.beginPath();c.moveTo(x-56,y-74);c.lineTo(x-40,y-74);c.moveTo(x+40,y-74);c.lineTo(x+56,y-74);
  c.moveTo(x,y-130);c.lineTo(x,y-114);c.stroke();}
}
function drawBoss(c,u,x,y){
 const A=u.color;
 for(let i=0;i<6;i++){const a=i/6*Math.PI*2+G.time*0.35;
  limb(c,x+Math.cos(a)*44,y-96+Math.sin(a)*40,x+Math.cos(a)*76,y-96+Math.sin(a)*60,10,6,'#3a1626');}
 plate(c,[[x-52,y-30],[x+52,y-30],[x+34,y],[x-34,y]],'#2a1220');
 c.fillStyle=grad(c,x,y-176,y-30,'#5e2440','#240e1c');
 c.beginPath();c.ellipse(x,y-102,56,76,0,0,7);c.fill();
 c.strokeStyle='rgba(255,92,138,.6)';c.lineWidth=2.4;c.stroke();
 for(let i=0;i<5;i++){const yy=y-158+i*26;
  c.strokeStyle='rgba(255,46,99,.4)';c.lineWidth=3;
  c.beginPath();c.ellipse(x,yy,50-i*3,13,0,0.15*Math.PI,0.85*Math.PI);c.stroke();}
 c.strokeStyle=A;c.lineWidth=5;
 c.beginPath();c.arc(x,y-112,42+Math.sin(G.time*3)*4,0,7);c.stroke();
 c.strokeStyle='rgba(255,46,99,.35)';c.lineWidth=12;
 c.beginPath();c.arc(x,y-112,42,Math.PI*0.1,Math.PI*0.9);c.stroke();
 glowDot(c,x,y-112,15,A);
 c.fillStyle='#fff';c.beginPath();c.arc(x,y-112,7,0,7);c.fill();
 plate(c,[[x-8,y-206],[x+8,y-206],[x+5,y-172],[x-5,y-172]],A);
 glowDot(c,x,y-212,5,A);
}
function drawFx(c,w,h){
 for(const f of G.fx){const a=iso(f.x,f.y,w,h),b=iso(f.x2,f.y2,w,h),t=f.t;
  if(f.kind==='beam'){c.globalAlpha=1-t;
    c.strokeStyle=f.color;c.lineWidth=8;c.globalAlpha=(1-t)*0.35;
    c.beginPath();c.moveTo(a.x,a.y-84);c.lineTo(b.x,b.y-74);c.stroke();
    c.globalAlpha=1-t;c.lineWidth=3.6;
    c.beginPath();c.moveTo(a.x,a.y-84);c.lineTo(b.x,b.y-74);c.stroke();
    glowDot(c,b.x,b.y-74,7*(1-t)+3,f.color);}
  else if(f.kind==='boom'){c.strokeStyle=f.color;c.lineWidth=5;c.globalAlpha=1-t;
    c.beginPath();c.arc(a.x,a.y-44,12+t*70,0,7);c.stroke();
    for(let i=0;i<10;i++){const an=i/10*6.28;c.fillStyle=f.color;
      c.fillRect(a.x+Math.cos(an)*t*62-3,a.y-44+Math.sin(an)*t*46-3,7,7);}}
  else{c.strokeStyle=f.color;c.lineWidth=4;c.globalAlpha=1-t;
    c.beginPath();c.arc(a.x,a.y-68,10+t*48,0,7);c.stroke();}
  c.globalAlpha=1;}
}

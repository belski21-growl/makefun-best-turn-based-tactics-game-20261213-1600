// Isometric battlefield renderer: navy hologram world, layered backdrop,
// bright plated tiles, armored units, telegraphed intent. Mechanics: engine.js.
import {G,tileAt,reachable,networkLinks} from './engine.js';
export const TW=106,TH=53;
const COND='"Noto Sans Display Condensed","Arial Narrow",sans-serif';
export function origin(w,h){return {x:w/2,y:h*0.14};}
export function iso(x,y,w,h){const o=origin(w,h);return {x:o.x+(x-y)*TW/2,y:o.y+(x+y)*TH/2};}
export function pick(mx,my,w,h){const o=origin(w,h),dx=(mx-o.x)/(TW/2),dy=(my-o.y)/(TH/2);
 const x=Math.round((dx+dy)/2),y=Math.round((dy-dx)/2);return {x,y};}
// Bright navy-cyan hologram themes; amber/magenta only as accent light.
const THEMES={ash:{sky:['#0b2a52','#123f6e','#7a4a2e'],sun:'#ffb35c',far:'#10294a',mid:'#1b3d66',
  tile:['#8ba7c2','#7492b0'],tileHi:'#b9d2e8',edgeL:'#33506e',edgeR:'#223c56',prop:'#476482',glow:'#54e0ff',fog:'rgba(84,224,255,'},
 iron:{sky:['#07263e','#0d4258','#0a5a66'],sun:'#37e0ff',far:'#0a2c44',mid:'#12425e',
  tile:['#7fa8bc','#648da6'],tileHi:'#a9cadd',edgeL:'#2c4e66',edgeR:'#1e3a50',prop:'#3a6076',glow:'#37e0ff',fog:'rgba(55,224,255,'},
 city:{sky:['#181448','#2a2066','#5a2a5e'],sun:'#ff5ce1',far:'#1c1850',mid:'#2e2870',
  tile:['#8d8fc0','#7274a8'],tileHi:'#b4b6dc',edgeL:'#3c3a6e',edgeR:'#2a2852',prop:'#4a4884',glow:'#ff5ce1',fog:'rgba(255,92,225,'},
 core:{sky:['#20082e','#3a0f42','#571233'],sun:'#ff2e63',far:'#2a0e3a',mid:'#421856',
  tile:['#9678a4','#7a5f8c'],tileHi:'#bda3c9',edgeL:'#4a3460',edgeR:'#36244a',prop:'#5c4472',glow:'#ff2e63',fog:'rgba(255,46,99,'}};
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
function limb(c,x,y,x2,y2,w0,w1,col){const dx=x2-x,dy=y2-y,len=Math.hypot(dx,dy)||1;
 const nx=-dy/len,ny=dx/len,base=col.startsWith('#')?col:'#3c4c5e';
 poly(c,[[x+nx*w0,y+ny*w0],[x2+nx*w1,y2+ny*w1],[x2-nx*w1,y2-ny*w1],[x-nx*w0,y-ny*w0]],
  grad(c,x,y-w0,y2+w0,shade(base,1.5),shade(base,0.5)),'rgba(4,16,32,.6)',1.2);
 c.fillStyle='rgba(255,255,255,.28)';c.beginPath();c.arc(x+nx*w0*0.4,y+ny*w0*0.4,w0*0.4,0,7);c.fill();}
function plate(c,pts,col,edge){const ys=pts.map(p=>p[1]);
 poly(c,pts,grad(c,pts[0][0],Math.min(...ys),Math.max(...ys),shade(col,1.55),shade(col,0.52)),
  edge||'rgba(4,16,32,.65)',1.4);
 const top=[...pts].sort((a,b)=>a[1]-b[1]).slice(0,2);
 c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=1.8;c.beginPath();
 c.moveTo(top[0][0],top[0][1]);c.lineTo(top[1][0],top[1][1]);c.stroke();}
function glowDot(c,x,y,r,col){const g=c.createRadialGradient(x,y,0,x,y,r*3.2);
 g.addColorStop(0,'#ffffff');g.addColorStop(0.35,col);g.addColorStop(1,'rgba(0,0,0,0)');
 c.fillStyle=g;c.beginPath();c.arc(x,y,r*3.2,0,7);c.fill();}
function brackets(c,p,w2,h2,col,lw){ // corner brackets, Into the Breach readability
 const L=13;c.strokeStyle=col;c.lineWidth=lw||3;c.beginPath();
 for(const [sx,sy] of[[-1,-1],[1,-1],[1,1],[-1,1]]){
  const cx=p.x+sx*w2,cy=p.y+sy*h2;
  c.moveTo(cx-sx*L,cy);c.lineTo(cx,cy);c.lineTo(cx,cy-sy*L*0.55);}
 c.stroke();}

export function draw(c,w,h){
 const m=['ash','iron','city','core'][G.mission],th=THEMES[m];
 const grd=c.createLinearGradient(0,0,0,h);
 grd.addColorStop(0,th.sky[0]);grd.addColorStop(0.52,th.sky[1]);grd.addColorStop(1,th.sky[2]);
 c.fillStyle=grd;c.fillRect(0,0,w,h);
 drawBackdrop(c,w,h,m,th);
 const shx=G.shake?(Math.random()-0.5)*G.shake:0,shy=G.shake?(Math.random()-0.5)*G.shake:0;
 if(G.shake>0)G.shake*=0.82;if(G.shake<0.2)G.shake=0;
 c.save();c.translate(shx,shy);
 drawGround(c,w,h,th);
 const sel=G.sel,reach=(sel&&G.phase==='player'&&!sel.moved&&G.mode==='move')?reachable(sel):null;
 for(let s=0;s<=16;s++)for(let x=0;x<9;x++){const y=s-x;if(y<0||y>8)continue;
  drawTile(c,x,y,w,h,th,reach);}
 drawIntentTelegraph(c,w,h);
 drawNetwork(c,w,h);
 if(G.mode==='echo'&&sel&&G.lastPath[sel.uid]){c.strokeStyle='rgba(174,244,255,.95)';
  c.lineWidth=4;c.setLineDash([8,7]);c.beginPath();
  G.lastPath[sel.uid].forEach((pt,i)=>{const p=iso(pt.x,pt.y,w,h);i?c.lineTo(p.x,p.y-16):c.moveTo(p.x,p.y-16);});
  c.stroke();c.setLineDash([]);}
 const units=[...G.units].filter(u=>u.hp>0).sort((a,b)=>(a.x+a.y)-(b.x+b.y));
 for(const u of units)drawUnit(c,u,w,h);
 for(const ec of G.echoes)drawGhost(c,ec,w,h);
 drawFx(c,w,h);
 c.restore();
 drawForeground(c,w,h,th);
 c.textAlign='center';
 for(const f of G.floaters){const p=iso(f.x,f.y,w,h);c.globalAlpha=Math.max(0,1-f.t/1.4);
  c.font='800 30px '+COND;c.fillStyle=f.color;c.strokeStyle='#04121f';c.lineWidth=5;
  const yy=p.y-132-f.t*40;c.strokeText(f.text,p.x,yy);c.fillText(f.text,p.x,yy);c.globalAlpha=1;}
}
function drawBackdrop(c,w,h,m,th){
 // stars / ash particles
 for(let i=0;i<90;i++){const px=(i*173)%w,py=(i*97)%(h*0.42);
  c.globalAlpha=0.25+((i*7)%10)/16;c.fillStyle=i%5?'#cfeeff':th.sun;
  c.fillRect(px,py,i%7?2:3,i%7?2:3);}
 c.globalAlpha=1;
 // sun / core glow low on horizon, amber against navy
 const sx=w*0.80,sy=h*0.30;
 const sg=c.createRadialGradient(sx,sy,0,sx,sy,300);
 sg.addColorStop(0,th.fog+'0.5)');sg.addColorStop(1,th.fog+'0)');
 c.fillStyle=sg;c.fillRect(sx-300,sy-300,600,600);
 c.fillStyle=th.sun;c.globalAlpha=0.9;c.beginPath();c.arc(sx,sy,24,0,7);c.fill();c.globalAlpha=1;
 // far skyline layer
 skyline(c,w,h,th.far,th,0.44,26,150,0.75);
 // energy dome centre-back with meridian arcs and beam
 const p=iso(4,-2.6,w,h);
 c.strokeStyle='rgba(84,224,255,.85)';c.lineWidth=2.6;
 c.beginPath();c.arc(p.x,p.y+96,252,Math.PI,0);c.stroke();
 c.strokeStyle='rgba(84,224,255,.26)';
 for(const r of[196,138,80]){c.beginPath();c.arc(p.x,p.y+96,r,Math.PI,0);c.stroke();}
 for(const f of[-0.66,-0.33,0,0.33,0.66]){c.beginPath();
  c.moveTo(p.x+f*252,p.y+96);c.quadraticCurveTo(p.x+f*120,p.y-120,p.x,p.y-156);c.stroke();}
 const beam=c.createLinearGradient(0,p.y-210,0,p.y+40);
 beam.addColorStop(0,'rgba(174,244,255,.75)');beam.addColorStop(1,'rgba(84,224,255,0)');
 c.fillStyle=beam;c.beginPath();
 c.moveTo(p.x-7,p.y-210);c.lineTo(p.x+7,p.y-210);c.lineTo(p.x+30,p.y+40);c.lineTo(p.x-30,p.y+40);
 c.closePath();c.fill();
 glowDot(c,p.x,p.y-156,6,'#54e0ff');
 // mid skyline: towers, relay masts, lit windows
 skyline(c,w,h,th.mid,th,0.46,20,205,0.95);
 if(m==='ash'){ // giant walker silhouette, rim-lit, right of dome
  const mx=w*0.905,my=h*0.475;
  limb(c,mx-26,my-96,mx-48,my,13,8,'#0d1c30');limb(c,mx+30,my-92,mx+58,my,13,8,'#0d1c30');
  plate(c,[[mx-58,my-178],[mx+44,my-196],[mx+66,my-112],[mx+16,my-84],[mx-42,my-96]],'#12263e');
  plate(c,[[mx-58,my-178],[mx+44,my-196],[mx+50,my-172],[mx-48,my-156]],'#1d3d5e');
  limb(c,mx+48,my-158,mx+104,my-116,10,6,'#0d1c30');
  c.strokeStyle='rgba(255,179,92,.8)';c.lineWidth=2.4;c.beginPath();
  c.moveTo(mx-58,my-178);c.lineTo(mx+44,my-196);c.lineTo(mx+66,my-112);c.stroke();
  glowDot(c,mx+18,my-164,4.4,'#ff5a4e');glowDot(c,mx-30,my-140,3,'#54e0ff');}
 if(m==='core'){c.strokeStyle='rgba(255,46,99,.55)';c.lineWidth=3;
  c.beginPath();c.arc(p.x,p.y-40,168+Math.sin(G.time*1.6)*9,0,7);c.stroke();
  c.beginPath();c.arc(p.x,p.y-40,118,0,7);c.stroke();}
}
function skyline(c,w,h,col,th,baseY,n,maxH,alpha){
 c.globalAlpha=alpha;
 for(let i=0;i<n;i++){const bx=((i*197+((i*i)*31))%w)-20,bw=36+((i*53)%52),
   bh=56+((i*97)%maxH),by=h*baseY;
  c.fillStyle=col;c.fillRect(bx,by-bh,bw,bh);
  c.fillStyle='rgba(174,244,255,.28)';c.fillRect(bx,by-bh,bw,3);
  c.fillStyle='rgba(0,0,0,.32)';c.fillRect(bx+bw-8,by-bh,8,bh);
  if(i%4===0){c.strokeStyle=col;c.lineWidth=4;c.beginPath();
   c.moveTo(bx+bw/2,by-bh);c.lineTo(bx+bw/2,by-bh-46);c.stroke();
   glowDot(c,bx+bw/2,by-bh-50,3.4,th.glow);}
  for(let k=0;k<9;k++){if((i*3+k)%3===0){c.globalAlpha=alpha*0.8;
   c.fillStyle=k%4?'#aef4ff':th.sun;
   c.fillRect(bx+6+((k*17)%(bw-14)),by-bh+13+k*19,5,7);}}
  c.globalAlpha=alpha;}
 c.globalAlpha=1;
}
function drawGround(c,w,h,th){
 // ground plane to frame edges with perspective hologram grid
 const gy=h*0.44;
 c.fillStyle=grad(c,w/2,gy,h,shade(th.tile[1],0.62),shade(th.edgeR,0.72));
 c.fillRect(0,gy,w,h-gy);
 c.strokeStyle=th.fog+'0.20)';c.lineWidth=1.6;
 for(let i=-8;i<=8;i++){c.beginPath();c.moveTo(w/2+i*46,gy);c.lineTo(w/2+i*190,h);c.stroke();}
 for(let i=0;i<7;i++){const yy=gy+Math.pow(i/6,1.7)*(h-gy);
  c.globalAlpha=0.35+i*0.09;c.beginPath();c.moveTo(0,yy);c.lineTo(w,yy);c.stroke();}
 c.globalAlpha=1;
 // board slab with glowing edge and corner nodes
 const a=iso(-1.15,-1.15,w,h),b=iso(9.15,-1.15,w,h),cc=iso(9.15,9.15,w,h),d=iso(-1.15,9.15,w,h);
 poly(c,[[d.x,d.y+30],[cc.x,cc.y+30],[cc.x,cc.y+64],[d.x,d.y+64]],th.edgeR);
 poly(c,[[b.x,b.y],[cc.x,cc.y+30],[cc.x,cc.y+64],[b.x,b.y+34]],shade(th.edgeR,0.8));
 poly(c,[[a.x,a.y],[b.x,b.y],[cc.x,cc.y+30],[d.x,d.y+30]],
  grad(c,w/2,a.y,cc.y,shade(th.tile[1],0.86),shade(th.tile[1],0.52)));
 poly(c,[[a.x,a.y],[b.x,b.y],[cc.x,cc.y+30],[d.x,d.y+30]],null,'rgba(84,224,255,.55)',2.4);
 for(const p of[a,b,cc,d])glowDot(c,p.x,p.y+(p===cc||p===d?30:0),4,'#54e0ff');
 for(let i=0;i<40;i++){const px=(i*271)%w,py=h*0.56+((i*149)%(h*0.4));
  c.fillStyle='rgba(0,0,0,.25)';c.fillRect(px,py,10+((i*7)%24),3);}
}
function drawTile(c,x,y,w,h,th,reach){
 const t=tileAt(x,y),p=iso(x,y,w,h),lift=t.elev*20,top={x:p.x,y:p.y-lift};
 poly(c,[[p.x-TW/2,p.y],[p.x,p.y+TH/2],[p.x,p.y+TH/2+15],[p.x-TW/2,p.y+15]],th.edgeL);
 poly(c,[[p.x+TW/2,p.y],[p.x,p.y+TH/2],[p.x,p.y+TH/2+15],[p.x+TW/2,p.y+15]],th.edgeR);
 const base=(x+y)%2?th.tile[0]:th.tile[1];
 diamond(c,top,TW/2-1,TH/2-1);
 c.fillStyle=grad(c,p.x,top.y-TH/2,top.y+TH/2,shade(base,1.28),shade(base,0.82));c.fill();
 // plated panel: inner bevel, cross seams, corner rivets
 diamond(c,top,TW/2-10,TH/2-7);c.strokeStyle='rgba(255,255,255,.30)';c.lineWidth=1.6;c.stroke();
 c.strokeStyle='rgba(10,32,56,.28)';c.lineWidth=1.4;c.beginPath();
 c.moveTo(top.x-TW/2+14,top.y);c.lineTo(top.x+TW/2-14,top.y);
 c.moveTo(top.x,top.y-TH/2+7);c.lineTo(top.x,top.y+TH/2-7);c.stroke();
 diamond(c,top,TW/2-1,TH/2-1);c.strokeStyle='rgba(174,244,255,.5)';c.lineWidth=1.2;c.stroke();
 const seed=(x*31+y*57)%97;
 c.fillStyle='rgba(10,32,56,.22)';
 for(let i=0;i<3;i++){const ox=((seed*(i+3))%62)-31,oy=((seed*(i+5))%24)-12;
  c.fillRect(p.x+ox,top.y+oy,8+((seed+i)%10),2);}
 c.fillStyle='rgba(255,255,255,.5)';
 for(const s of[-1,1]){c.beginPath();c.arc(p.x+s*(TW/2-14),top.y,2.2,0,7);c.fill();}
 if(seed%5===0){c.strokeStyle=th.fog+'0.65)';c.lineWidth=2.4;c.beginPath();
  c.moveTo(p.x-30,top.y+9);c.lineTo(p.x+30,top.y-9);c.stroke();}
 if(reach&&reach.has(x+','+y)){c.fillStyle='rgba(64,224,255,0.42)';
  diamond(c,top,TW/2-4,TH/2-3);c.fill();brackets(c,top,TW/2-5,TH/2-4,'rgba(223,250,255,.95)',3);}
 if(G.hover&&G.hover.x===x&&G.hover.y===y)brackets(c,top,TW/2-3,TH/2-2,'#ffffff',3.4);
 drawProp(c,t,p,lift,th);
}
function drawProp(c,t,p,lift,th){
 const y=p.y-lift;
 if(t.c==='#'){const hh=86;
  poly(c,[[p.x-38,y-8],[p.x,y+10],[p.x,y-hh+10],[p.x-38,y-hh-8]],shade(th.prop,0.92));
  poly(c,[[p.x+38,y-8],[p.x,y+10],[p.x,y-hh+10],[p.x+38,y-hh-8]],shade(th.prop,0.58));
  poly(c,[[p.x,y-hh-27],[p.x+38,y-hh-8],[p.x,y-hh+10],[p.x-38,y-hh-8]],shade(th.prop,1.45));
  c.fillStyle=th.glow;c.globalAlpha=0.85;
  c.fillRect(p.x-27,y-hh+20,9,11);c.fillRect(p.x+13,y-hh+34,9,11);c.fillRect(p.x-14,y-hh+50,7,9);
  c.globalAlpha=1;
  c.strokeStyle='rgba(4,16,32,.5)';c.lineWidth=2;c.beginPath();
  c.moveTo(p.x-34,y-hh+48);c.lineTo(p.x-8,y-hh+62);c.lineTo(p.x-20,y-hh+78);c.stroke();
  limb(c,p.x+8,y-hh-18,p.x+18,y-hh-46,2.6,1.6,th.prop);glowDot(c,p.x+19,y-hh-48,2.8,th.glow);}
 else if(t.cover){const hh=t.cover===2?52:34,col=t.cover===2?'#ffb35c':'#54e0ff';
  poly(c,[[p.x-40,y+5],[p.x-40,y-hh],[p.x+40,y-hh+13],[p.x+40,y+18]],
   grad(c,p.x,y-hh,y+18,'#a9c2d8','#546e88'));
  poly(c,[[p.x-40,y-hh],[p.x-29,y-hh-10],[p.x+51,y-hh+3],[p.x+40,y-hh+13]],'#d7e8f6');
  poly(c,[[p.x+40,y-hh+13],[p.x+51,y-hh+3],[p.x+51,y+8],[p.x+40,y+18]],'#3c546e');
  c.fillStyle=col;for(let i=0;i<4;i++)c.fillRect(p.x-33+i*19,y-hh+17+i*3.2,11,5.5);
  // shield glyph + small label, no billboard text
  poly(c,[[p.x-9,y-hh+27],[p.x+9,y-hh+27],[p.x+9,y-hh+38],[p.x,y-hh+46],[p.x-9,y-hh+38]],col);
  c.fillStyle='#04182c';c.font='800 13px '+COND;c.textAlign='center';
  c.fillText(t.cover===2?'HEAVY −5':'COVER −3',p.x,y-hh+62);}
 else if(t.relay){const col=G.relayMine?'#37e0ff':'#ff5a4e';
  poly(c,[[p.x-25,y+7],[p.x+25,y+7],[p.x+15,y-18],[p.x-15,y-18]],'#2a4662');
  c.strokeStyle='#9db8ce';c.lineWidth=4.4;
  c.beginPath();c.moveTo(p.x-15,y-16);c.lineTo(p.x-6,y-104);c.moveTo(p.x+15,y-16);c.lineTo(p.x+6,y-104);c.stroke();
  c.lineWidth=2.6;c.beginPath();
  for(let i=0;i<4;i++){const yy=y-30-i*19;c.moveTo(p.x-13+i*1.8,yy);c.lineTo(p.x+13-i*1.8,yy-15);
   c.moveTo(p.x+13-i*1.8,yy);c.lineTo(p.x-13+i*1.8,yy-15);}c.stroke();
  c.strokeStyle=col;c.lineWidth=3.6;
  c.beginPath();c.arc(p.x,y-118,19+Math.sin(G.time*4)*2.6,0,7);c.stroke();
  c.beginPath();c.arc(p.x,y-118,31+Math.sin(G.time*4)*3.4,Math.PI*1.12,Math.PI*1.88);c.stroke();
  glowDot(c,p.x,y-118,7,col);
  c.fillStyle='#fff';c.font='800 15px '+COND;c.textAlign='center';
  c.strokeStyle='#04121f';c.lineWidth=3.4;c.strokeText('RELAY',p.x,y+27);c.fillText('RELAY',p.x,y+27);}
 else if(t.boom){const bg=c.createLinearGradient(p.x-22,0,p.x+22,0);
  bg.addColorStop(0,'#8a4412');bg.addColorStop(0.35,'#f09a44');bg.addColorStop(1,'#66320e');
  c.fillStyle=bg;c.beginPath();c.ellipse(p.x,y-52,22,9,0,Math.PI,0);c.fill();
  c.fillRect(p.x-22,y-52,44,50);
  c.beginPath();c.ellipse(p.x,y-2,22,9,0,0,Math.PI);c.fill();
  c.fillStyle='#ffc078';c.beginPath();c.ellipse(p.x,y-52,22,9,0,0,7);c.fill();
  c.fillStyle='#66320e';c.fillRect(p.x-22,y-36,44,6);c.fillRect(p.x-22,y-18,44,6);
  c.fillStyle='#fff';c.font='800 27px '+COND;c.textAlign='center';c.fillText('!',p.x,y-18);}
 else if(t.elev){c.fillStyle='#dffaff';c.font='800 14px '+COND;c.textAlign='center';
  c.strokeStyle='#04121f';c.lineWidth=3.4;
  c.strokeText('▲ HIGH +2',p.x,y+7);c.fillText('▲ HIGH +2',p.x,y+7);}
}
// XCOM/Into-the-Breach telegraph: numbered order, target tile, exact damage.
function drawIntentTelegraph(c,w,h){
 const foes=G.units.filter(u=>u.side==='enemy'&&u.hp>0);
 foes.forEach((e,i)=>{
  if(!e.intent||!e.intent.target||!e.intent.dmg)return;
  const t=e.intent.target,tp=iso(t.x,t.y,w,h),ep=iso(e.x,e.y,w,h);
  const mine=e.redirect>0,col=mine?'84,224,255':'255,90,78';
  c.strokeStyle=`rgba(${col},.55)`;c.lineWidth=2.4;c.setLineDash([6,7]);
  c.lineDashOffset=-G.time*26;c.beginPath();
  c.moveTo(ep.x,ep.y-96);c.quadraticCurveTo((ep.x+tp.x)/2,Math.min(ep.y,tp.y)-150,tp.x,tp.y-70);
  c.stroke();c.setLineDash([]);
  c.fillStyle=`rgba(${col},.20)`;diamond(c,tp,TW/2-6,TH/2-4);c.fill();
  brackets(c,tp,TW/2-5,TH/2-4,`rgba(${col},.98)`,3.4);
  if(e.intent.area){c.strokeStyle=`rgba(${col},.5)`;c.lineWidth=2.4;
   diamond(c,tp,TW-8,TH-6);c.stroke();}
  // order badge matches the intent panel timeline
  const bx=tp.x-TW/2+8,by=tp.y-6;
  c.fillStyle=mine?'#54e0ff':'#ff5a4e';c.beginPath();c.arc(bx,by,12,0,7);c.fill();
  c.strokeStyle='#fff';c.lineWidth=2;c.stroke();
  c.fillStyle='#16060a';c.font='800 15px '+COND;c.textAlign='center';
  c.fillText((i+1)+'',bx,by+5.5);
  c.font='800 19px '+COND;c.fillStyle=mine?'#aef4ff':'#ffb0a4';
  c.strokeStyle='#04121f';c.lineWidth=4;
  const label='−'+e.intent.dmg;c.strokeText(label,tp.x+TW/2-22,tp.y+TH/2-2);
  c.fillText(label,tp.x+TW/2-22,tp.y+TH/2-2);});
}
function drawNetwork(c,w,h){
 for(const l of networkLinks()){const a=iso(l.a.x,l.a.y,w,h),b=iso(l.b.x,l.b.y,w,h);
  const col=l.mine?'55,224,255':'255,70,80';
  c.strokeStyle=`rgba(${col},.30)`;c.lineWidth=7;c.setLineDash([7,8]);c.lineDashOffset=-G.time*30;
  c.beginPath();c.moveTo(a.x,a.y-96);c.quadraticCurveTo((a.x+b.x)/2,Math.min(a.y,b.y)-168,b.x,b.y-96);c.stroke();
  c.strokeStyle=`rgba(${col},.95)`;c.lineWidth=2.6;
  c.beginPath();c.moveTo(a.x,a.y-96);c.quadraticCurveTo((a.x+b.x)/2,Math.min(a.y,b.y)-168,b.x,b.y-96);c.stroke();
  c.setLineDash([]);
  for(const t of[(G.time*0.55)%1,(G.time*0.55+0.5)%1]){
   const px=a.x+(b.x-a.x)*t,py=(a.y-96)+(b.y-a.y)*t-Math.sin(t*Math.PI)*58;
   glowDot(c,px,py,3.8,l.mine?'#37e0ff':'#ff4650');}}
}
function drawGhost(c,ec,w,h){
 for(let i=5;i>=0;i--){const p=iso(ec.x-i*0.27,ec.y+i*0.135,w,h),s=1.12-i*0.08;
  c.globalAlpha=Math.min(0.92,0.22+(5-i)*0.15);
  poly(c,[[p.x-16*s,p.y-6],[p.x-11*s,p.y-64*s],[p.x+13*s,p.y-68*s],[p.x+18*s,p.y-8]],'#7ee7ff');
  c.beginPath();c.arc(p.x+2,p.y-84*s,13*s,0,7);c.fillStyle='#aef4ff';c.fill();
  limb(c,p.x-9,p.y-50*s,p.x-28*s,p.y-18,6.5,4,'#54c8ff');
  limb(c,p.x+11,p.y-52*s,p.x+33*s,p.y-70*s,6.5,4,'#54c8ff');}
 c.globalAlpha=1;const p=iso(ec.x,ec.y,w,h);
 brackets(c,p,TW/2-8,TH/2-5,'#aef4ff',3);
 c.fillStyle='#dffaff';c.font='800 18px '+COND;c.textAlign='center';
 c.strokeStyle='#04121f';c.lineWidth=4;c.strokeText('ECHO '+ec.turns,p.x,p.y-122);
 c.fillText('ECHO '+ec.turns,p.x,p.y-122);}
function drawForeground(c,w,h,th){
 // framing silhouettes bottom corners + light fog, never over the grid centre
 c.fillStyle='rgba(5,16,32,.88)';
 poly(c,[[0,h],[0,h-92],[54,h-128],[118,h-64],[168,h]],'rgba(5,16,32,.88)');
 poly(c,[[w,h],[w,h-108],[w-66,h-140],[w-132,h-70],[w-184,h]],'rgba(5,16,32,.88)');
 c.strokeStyle=th.fog+'0.5)';c.lineWidth=2.4;c.beginPath();
 c.moveTo(0,h-92);c.lineTo(54,h-128);c.lineTo(118,h-64);c.stroke();
 c.beginPath();c.moveTo(w,h-108);c.lineTo(w-66,h-140);c.lineTo(w-132,h-70);c.stroke();
 glowDot(c,54,h-130,3,th.glow);glowDot(c,w-66,h-142,3,th.glow);
 for(let i=0;i<2;i++){const fy=h*(0.52+i*0.2)+Math.sin(G.time*0.5+i*2)*7;
  const g=c.createLinearGradient(0,fy-30,0,fy+30);
  g.addColorStop(0,th.fog+'0)');g.addColorStop(0.5,th.fog+'0.08)');g.addColorStop(1,th.fog+'0)');
  c.fillStyle=g;c.fillRect(0,fy-30,w,60);}
 const v=c.createRadialGradient(w/2,h/2,h*0.55,w/2,h/2,h*1.05);
 v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(2,8,20,.38)');
 c.fillStyle=v;c.fillRect(0,0,w,h);
}
export function drawUnit(c,u,w,h){
 const t=tileAt(u.x,u.y),p=iso(u.x,u.y,w,h),lift=t?t.elev*20:0;
 const bob=Math.sin(G.time*2.4+u.anim)*2.4,x=p.x,y=p.y-lift+bob,gy=p.y-lift;
 c.fillStyle='rgba(2,10,22,.42)';c.beginPath();c.ellipse(p.x,gy+6,40,13,0,0,7);c.fill();
 c.fillStyle='rgba(2,10,22,.26)';c.beginPath();c.ellipse(p.x,gy+6,56,17,0,0,7);c.fill();
 const sel=G.sel===u&&u.side==='player';
 c.strokeStyle=sel?'#ffffff':u.side==='player'?'rgba(84,200,255,.9)':'rgba(255,90,78,.92)';
 c.lineWidth=sel?4.4:2.8;diamond(c,{x:p.x,y:gy},TW/2-7,TH/2-4);c.stroke();
 if(sel){c.strokeStyle='rgba(126,231,255,.6)';c.lineWidth=2.2;
  diamond(c,{x:p.x,y:gy},TW/2+2+Math.sin(G.time*5)*2,TH/2+1);c.stroke();
  brackets(c,{x:p.x,y:gy},TW/2-2,TH/2-1,'#dffaff',3);}
 c.save();c.translate(x,y);const us=u.kind==='core'?0.86:1.14;c.scale(us,us);c.translate(-x,-y);
 if(u.kind==='core')drawBoss(c,u,x,y);
 else if(u.side==='player')drawSpecialist(c,u,x,y);
 else drawMachine(c,u,x,y);
 c.restore();
 // compact flag: name, segmented HP pips, number. Stagger height by column
 // parity so clustered back rows do not stack plates on each other.
 const stag=((u.x+u.y)%2)*-8;
 const topY=(u.kind==='core'?y-188:y-158)+stag;
 c.textAlign='center';c.font='800 15px '+COND;
 const label=u.name+(u.side==='player'&&u.acted?' ✓':'');
 const tw=c.measureText(label).width+16;
 c.fillStyle='rgba(4,18,36,.88)';
 c.beginPath();c.moveTo(x-tw/2+7,topY-15);c.lineTo(x+tw/2,topY-15);
 c.lineTo(x+tw/2,topY+3);c.lineTo(x+tw/2-7,topY+10);c.lineTo(x-tw/2,topY+10);
 c.lineTo(x-tw/2,topY-8);c.closePath();c.fill();
 c.strokeStyle=u.side==='player'?'rgba(84,224,255,.85)':'rgba(255,120,100,.85)';
 c.lineWidth=1.5;c.stroke();
 c.fillStyle=u.side==='player'?'#dff6ff':'#ffd9d2';c.fillText(label,x,topY+1);
 const seg=8,on=Math.round(Math.max(0,u.hp/u.maxhp)*seg);
 for(let i=0;i<seg;i++){c.fillStyle=i<on?(u.hp/u.maxhp>0.35?
   (u.side==='player'?'#37e0a0':'#ff5a4e'):'#ffb35c'):'rgba(10,32,56,.9)';
  c.save();c.translate(x-34+i*8.6,topY+14);c.transform(1,0,-0.32,1,0,0);
  c.fillRect(0,0,6.4,6);c.restore();}
 c.fillStyle='#fff';c.font='800 16px '+COND;
 c.strokeStyle='#04121f';c.lineWidth=3.6;
 c.strokeText(u.hp+'',x+44,topY+21);c.fillText(u.hp+'',x+44,topY+21);
}
function drawSpecialist(c,u,x,y){
 const A=u.color,armor='#6d87a3',dark='#26384c',heavy=u.kind==='vanguard',
  slim=u.kind==='scout'||u.kind==='marksman',bw=heavy?27:slim?18:21;
 for(const s of[-1,1]){const hx=x+s*(bw*0.42),fx=x+s*(bw*0.74);
  limb(c,hx,y-46,x+s*bw*0.58,y-24,heavy?11:8.5,heavy?9:7,armor);
  limb(c,x+s*bw*0.58,y-24,fx,y-4,heavy?9:7,heavy?8:6,dark);
  plate(c,[[fx-9,y-6],[fx+14,y-6],[fx+16,y],[fx-10,y]],dark);
  glowDot(c,x+s*bw*0.58,y-24,2.4,A);}
 plate(c,[[x-bw*0.8,y-52],[x+bw*0.8,y-52],[x+bw*0.62,y-38],[x-bw*0.62,y-38]],dark);
 plate(c,[[x-bw,y-96],[x+bw,y-96],[x+bw*0.78,y-48],[x-bw*0.78,y-48]],armor);
 plate(c,[[x-bw*0.82,y-96],[x+bw*0.82,y-96],[x+bw*0.6,y-66],[x-bw*0.6,y-66]],A);
 plate(c,[[x-bw*0.5,y-64],[x+bw*0.5,y-64],[x+bw*0.42,y-50],[x-bw*0.42,y-50]],shade(armor,0.85));
 c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=1.6;c.beginPath();
 c.moveTo(x-bw*0.7,y-92);c.lineTo(x-bw*0.55,y-52);c.stroke();
 glowDot(c,x,y-80,5,'#aef4ff');
 c.fillStyle='rgba(255,255,255,.9)';c.fillRect(x-bw*0.55,y-92,bw*1.1,3);
 for(const s of[-1,1]){const px=x+s*(bw+4);
  plate(c,[[px-s*13,y-104],[px+s*13,y-100],[px+s*11,y-82],[px-s*10,y-84]],heavy?A:armor);
  plate(c,[[px-s*11,y-86],[px+s*11,y-83],[px+s*9,y-74],[px-s*8,y-75]],shade(heavy?A:armor,0.75));}
 plate(c,[[x-13,y-104],[x+13,y-104],[x+11,y-122],[x-11,y-122]],'#d7e6f2');
 c.fillStyle=grad(c,x,y-134,y-104,'#f4faff','#93aec6');
 c.beginPath();c.arc(x,y-116,14,Math.PI,0);c.fill();
 c.strokeStyle='rgba(4,16,32,.55)';c.lineWidth=1.4;c.stroke();
 poly(c,[[x-11,y-118],[x+13,y-118],[x+10,y-106],[x-8,y-106]],'#071c30');
 c.fillStyle=u.kind==='scout'?'#52ffb8':'#7ee7ff';
 c.beginPath();c.roundRect(x-8,y-116,19,4.6,2);c.fill();
 glowDot(c,x+4,y-114,2.8,u.kind==='scout'?'#52ffb8':'#54e0ff');
 if(heavy)plate(c,[[x-4,y-146],[x+5,y-146],[x+3,y-128],[x-3,y-128]],A);
 if(u.kind==='scout'){c.strokeStyle=A;c.lineWidth=3;
  c.beginPath();c.arc(x,y-116,21,-0.7,1.0);c.stroke();
  limb(c,x+10,y-128,x+24,y-142,2.6,1.6,A);glowDot(c,x+25,y-143,3,A);}
 if(u.kind==='engineer'){plate(c,[[x-bw-16,y-100],[x-bw-2,y-100],[x-bw-2,y-56],[x-bw-16,y-56]],dark);
  glowDot(c,x-bw-9,y-90,3.6,A);glowDot(c,x-bw-9,y-74,3.6,A);
  limb(c,x-bw-9,y-100,x-bw-14,y-126,2.6,1.6,armor);glowDot(c,x-bw-14,y-128,3,A);}
 if(u.kind==='marksman'){plate(c,[[x-15,y-104],[x-6,y-104],[x-6,y-70],[x-15,y-70]],dark);
  c.fillStyle=A;c.fillRect(x-14,y-98,7,4);c.fillRect(x-14,y-88,7,4);}
 if(u.kind==='vanguard'){
  limb(c,x-bw-4,y-92,x-bw-18,y-62,9,7,armor);limb(c,x-bw-18,y-62,x-bw-12,y-38,7,6,dark);
  limb(c,x+bw+4,y-92,x+bw+16,y-70,9,7,armor);
  plate(c,[[x+bw+8,y-108],[x+bw+40,y-96],[x+bw+36,y-18],[x+bw+8,y-6]],'#1d6f9e');
  plate(c,[[x+bw+14,y-100],[x+bw+34,y-91],[x+bw+31,y-26],[x+bw+14,y-17]],'rgba(110,232,255,.92)');
  poly(c,[[x+bw+8,y-108],[x+bw+40,y-96],[x+bw+36,y-18],[x+bw+8,y-6]],null,'#eafcff',2.4);
  glowDot(c,x+bw+23,y-62,5.4,'#aef4ff');}
 else if(u.kind==='scout'){
  limb(c,x-bw-4,y-92,x-bw-16,y-64,7.5,6,armor);limb(c,x-bw-16,y-64,x-bw-6,y-44,6,5,dark);
  limb(c,x+bw+4,y-92,x+bw+20,y-80,7.5,6,armor);
  plate(c,[[x+bw+16,y-88],[x+bw+44,y-94],[x+bw+45,y-84],[x+bw+17,y-78]],dark);
  glowDot(c,x+bw+46,y-89,3.6,A);}
 else if(u.kind==='engineer'){
  limb(c,x-bw-4,y-92,x-bw-15,y-66,8,6.5,armor);limb(c,x-bw-15,y-66,x-bw-5,y-46,6.5,5.5,dark);
  limb(c,x+bw+4,y-92,x+bw+22,y-74,8,6.5,armor);
  plate(c,[[x+bw+14,y-84],[x+bw+34,y-88],[x+bw+36,y-70],[x+bw+16,y-66]],dark);
  glowDot(c,x+bw+26,y-77,5.4,A);
  c.strokeStyle=A;c.lineWidth=2.2;c.beginPath();c.arc(x+bw+26,y-77,13+Math.sin(G.time*5)*2,0,7);c.stroke();}
 else{
  limb(c,x-bw-4,y-92,x-6,y-72,7.5,6,armor);
  limb(c,x+bw+4,y-92,x+bw+18,y-82,7.5,6,armor);
  limb(c,x-2,y-84,x+58,y-104,5,3.4,'#182636');
  plate(c,[[x+2,y-92],[x+30,y-100],[x+31,y-92],[x+4,y-84]],dark);
  c.fillStyle=A;c.fillRect(x+52,y-108,10,5);
  glowDot(c,x+24,y-99,3,A);}
 if(u.shield>0){c.strokeStyle='rgba(126,231,255,.92)';c.lineWidth=4;
  c.beginPath();c.arc(x,y-72,52,Math.PI*0.85,Math.PI*2.1);c.stroke();
  c.strokeStyle='rgba(126,231,255,.35)';c.lineWidth=9;
  c.beginPath();c.arc(x,y-72,52,Math.PI*0.95,Math.PI*2.0);c.stroke();}
}
function drawMachine(c,u,x,y){
 const A=u.color,dark='#232f42',armor='#4a5c74';
 if(u.kind==='striker'){
  limb(c,x-10,y-40,x-24,y-4,10,7,dark);limb(c,x+14,y-40,x+28,y-4,10,7,dark);
  plate(c,[[x-26,y-8],[x+2,y-8],[x+4,y],[x-28,y]],dark);
  plate(c,[[x+16,y-8],[x+42,y-8],[x+44,y],[x+14,y]],dark);
  plate(c,[[x-24,y-92],[x+26,y-104],[x+34,y-52],[x-8,y-36]],armor);
  plate(c,[[x-16,y-96],[x+22,y-104],[x+26,y-76],[x-8,y-68]],A);
  plate(c,[[x+8,y-118],[x+34,y-112],[x+30,y-94],[x+6,y-98]],dark);
  glowDot(c,x+24,y-106,4.4,'#ff2e2e');
  limb(c,x+26,y-88,x+52,y-58,9,6,armor);
  plate(c,[[x+48,y-66],[x+82,y-34],[x+72,y-26],[x+44,y-50]],'#d3e2f0');
  limb(c,x-20,y-84,x-44,y-104,9,6,armor);
  plate(c,[[x-48,y-112],[x-76,y-128],[x-70,y-116],[x-42,y-96]],'#d3e2f0');
  for(let i=0;i<3;i++)plate(c,[[x-14+i*13,y-104],[x-6+i*13,y-122],[x+2+i*13,y-102]],A);}
 else if(u.kind==='sentinel'){
  limb(c,x-22,y-36,x-36,y-2,13,10,dark);limb(c,x+22,y-36,x+36,y-2,13,10,dark);
  plate(c,[[x-46,y-8],[x-20,y-8],[x-18,y],[x-48,y]],dark);
  plate(c,[[x+20,y-8],[x+46,y-8],[x+48,y],[x+18,y]],dark);
  plate(c,[[x-34,y-112],[x+34,y-112],[x+30,y-34],[x-30,y-34]],armor);
  plate(c,[[x-34,y-112],[x+34,y-112],[x+32,y-88],[x-32,y-88]],A);
  plate(c,[[x-24,y-84],[x+24,y-84],[x+20,y-44],[x-20,y-44]],shade(armor,0.8));
  c.strokeStyle='rgba(255,178,92,.88)';c.lineWidth=4;
  c.beginPath();c.arc(x,y-64,40,0,7);c.stroke();
  c.strokeStyle='rgba(255,178,92,.32)';c.lineWidth=10;
  c.beginPath();c.arc(x,y-64,40,Math.PI*0.1,Math.PI*0.9);c.stroke();
  glowDot(c,x,y-98,5.4,'#ffffff');
  plate(c,[[x-44,y-96],[x-30,y-96],[x-30,y-52],[x-44,y-52]],dark);
  plate(c,[[x+30,y-96],[x+44,y-96],[x+44,y-52],[x+30,y-52]],dark);}
 else if(u.kind==='artillery'){
  limb(c,x-26,y-26,x-42,y-2,12,9,dark);limb(c,x+26,y-26,x+42,y-2,12,9,dark);
  plate(c,[[x-52,y-8],[x-26,y-8],[x-24,y],[x-54,y]],dark);
  plate(c,[[x+26,y-8],[x+52,y-8],[x+54,y],[x+24,y]],dark);
  plate(c,[[x-40,y-58],[x+40,y-58],[x+34,y-24],[x-34,y-24]],armor);
  plate(c,[[x-40,y-58],[x+40,y-58],[x+38,y-44],[x-38,y-44]],A);
  limb(c,x-6,y-56,x+16,y-122,17,13,dark);
  limb(c,x-2,y-62,x+17,y-118,10,8,shade(armor,1.15));
  c.fillStyle='#0a1424';c.beginPath();c.ellipse(x+18,y-124,13,7,-0.5,0,7);c.fill();
  c.strokeStyle=A;c.lineWidth=3;c.beginPath();c.ellipse(x+18,y-124,13,7,-0.5,0,7);c.stroke();
  glowDot(c,x-22,y-68,4.8,'#ffffff');
  plate(c,[[x-38,y-84],[x-16,y-84],[x-16,y-58],[x-38,y-58]],dark);
  c.fillStyle=A;c.fillRect(x-34,y-78,14,4);c.fillRect(x-34,y-70,14,4);}
 else{
  limb(c,x-12,y-44,x-26,y-2,11,8,dark);limb(c,x+12,y-44,x+26,y-2,11,8,dark);
  plate(c,[[x-36,y-8],[x-14,y-8],[x-12,y],[x-38,y]],dark);
  plate(c,[[x+14,y-8],[x+36,y-8],[x+38,y],[x+12,y]],dark);
  plate(c,[[x-26,y-104],[x+26,y-104],[x+18,y-40],[x-18,y-40]],armor);
  plate(c,[[x-20,y-104],[x+20,y-104],[x+14,y-72],[x-14,y-72]],A);
  glowDot(c,x,y-88,6.4,'#ffffff');
  plate(c,[[x-15,y-128],[x+15,y-128],[x+12,y-106],[x-12,y-106]],dark);
  glowDot(c,x,y-117,4.8,A);
  limb(c,x,y-128,x,y-162,4.4,2.6,A);
  c.strokeStyle=A;c.lineWidth=3;
  c.beginPath();c.arc(x,y-168,10+Math.sin(G.time*4)*2,0,7);c.stroke();
  glowDot(c,x,y-168,5,A);
  limb(c,x-24,y-94,x-48,y-66,10,7,armor);limb(c,x+24,y-94,x+48,y-66,10,7,armor);
  plate(c,[[x-58,y-76],[x-40,y-76],[x-40,y-54],[x-58,y-54]],dark);
  plate(c,[[x+40,y-76],[x+58,y-76],[x+58,y-54],[x+40,y-54]],dark);
  glowDot(c,x-49,y-65,3.6,A);glowDot(c,x+49,y-65,3.6,A);}
 c.font='800 19px '+COND;c.textAlign='center';
 if(u.jam>0){c.fillStyle='#aef4ff';c.strokeStyle='#04121f';c.lineWidth=4;
  c.strokeText('⚡ JAMMED',x,y-172);c.fillText('⚡ JAMMED',x,y-172);}
 if(u.redirect>0){c.fillStyle='#7ee7ff';c.strokeStyle='#04121f';c.lineWidth=4;
  c.strokeText('⇄ REDIRECTED',x,y-172);c.fillText('⇄ REDIRECTED',x,y-172);}
 if(u.marked>0){c.strokeStyle='#52ffb8';c.lineWidth=3;
  c.beginPath();c.arc(x,y-74,46,0,7);c.stroke();
  c.beginPath();c.moveTo(x-56,y-74);c.lineTo(x-40,y-74);c.moveTo(x+40,y-74);c.lineTo(x+56,y-74);
  c.moveTo(x,y-130);c.lineTo(x,y-114);c.stroke();}
}
function drawBoss(c,u,x,y){
 const A=u.color;
 for(let i=0;i<6;i++){const a=i/6*Math.PI*2+G.time*0.35;
  limb(c,x+Math.cos(a)*44,y-96+Math.sin(a)*40,x+Math.cos(a)*78,y-96+Math.sin(a)*62,10,6,'#4a1e38');}
 plate(c,[[x-52,y-30],[x+52,y-30],[x+34,y],[x-34,y]],'#38182c');
 c.fillStyle=grad(c,x,y-176,y-30,'#7a3460','#33122a');
 c.beginPath();c.ellipse(x,y-102,56,76,0,0,7);c.fill();
 c.strokeStyle='rgba(255,92,138,.65)';c.lineWidth=2.4;c.stroke();
 for(let i=0;i<5;i++){const yy=y-158+i*26;
  c.strokeStyle='rgba(255,46,99,.45)';c.lineWidth=3;
  c.beginPath();c.ellipse(x,yy,50-i*3,13,0,0.15*Math.PI,0.85*Math.PI);c.stroke();}
 c.strokeStyle=A;c.lineWidth=5;
 c.beginPath();c.arc(x,y-112,42+Math.sin(G.time*3)*4,0,7);c.stroke();
 c.strokeStyle='rgba(255,46,99,.35)';c.lineWidth=12;
 c.beginPath();c.arc(x,y-112,42,Math.PI*0.1,Math.PI*0.9);c.stroke();
 glowDot(c,x,y-112,16,A);
 c.fillStyle='#fff';c.beginPath();c.arc(x,y-112,7,0,7);c.fill();
 plate(c,[[x-8,y-206],[x+8,y-206],[x+5,y-172],[x-5,y-172]],A);
 glowDot(c,x,y-212,5.4,A);
}
function drawFx(c,w,h){
 for(const f of G.fx){const a=iso(f.x,f.y,w,h),b=iso(f.x2,f.y2,w,h),t=f.t;
  if(f.kind==='beam'){c.globalAlpha=(1-t)*0.35;
    c.strokeStyle=f.color;c.lineWidth=8;
    c.beginPath();c.moveTo(a.x,a.y-96);c.lineTo(b.x,b.y-84);c.stroke();
    c.globalAlpha=1-t;c.lineWidth=3.6;
    c.beginPath();c.moveTo(a.x,a.y-96);c.lineTo(b.x,b.y-84);c.stroke();
    glowDot(c,b.x,b.y-84,7*(1-t)+3,f.color);}
  else if(f.kind==='boom'){c.strokeStyle=f.color;c.lineWidth=5;c.globalAlpha=1-t;
    c.beginPath();c.arc(a.x,a.y-44,12+t*70,0,7);c.stroke();
    for(let i=0;i<10;i++){const an=i/10*6.28;c.fillStyle=f.color;
      c.fillRect(a.x+Math.cos(an)*t*62-3,a.y-44+Math.sin(an)*t*46-3,7,7);}}
  else{c.strokeStyle=f.color;c.lineWidth=4;c.globalAlpha=1-t;
    c.beginPath();c.arc(a.x,a.y-76,10+t*52,0,7);c.stroke();}
  c.globalAlpha=1;}
}

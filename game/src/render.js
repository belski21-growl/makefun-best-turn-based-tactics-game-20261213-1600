// Isometric battlefield renderer: terrain, props, network, units, effects.
import {G,tileAt,unitAt,reachable,networkLinks,relayTile,dist} from './engine.js';
export const TW=94,TH=47;
export function origin(w,h){return {x:w/2,y:h*0.13};}
export function iso(x,y,w,h){const o=origin(w,h);return {x:o.x+(x-y)*TW/2,y:o.y+(x+y)*TH/2};}
export function pick(mx,my,w,h){const o=origin(w,h),dx=(mx-o.x)/(TW/2),dy=(my-o.y)/(TH/2);
 const x=Math.round((dx+dy)/2),y=Math.round((dy-dx)/2);return {x,y};}
const THEMES={ash:{sky:['#2a1c14','#120d18'],tile:['#8a6a4a','#75563c'],edge:'#4a3423',prop:'#5c4630',glow:'#ffb35c'},
 iron:{sky:['#0a1626','#050a14'],tile:['#3d5a74','#2e465e'],edge:'#16283c',prop:'#27435e',glow:'#37e0ff'},
 city:{sky:['#141126','#070612'],tile:['#4a4468','#393354'],edge:'#1d1a30',prop:'#2e2a4a',glow:'#ff5ce1'},
 core:{sky:['#1a0714','#05060f'],tile:['#4a2c44','#382136'],edge:'#1c0f1e',prop:'#33182e',glow:'#ff2e63'}};
function diamond(c,p,w2,h2){c.beginPath();c.moveTo(p.x,p.y-h2);c.lineTo(p.x+w2,p.y);c.lineTo(p.x,p.y+h2);c.lineTo(p.x-w2,p.y);c.closePath();}
export function draw(c,w,h){
 const m=['ash','iron','city','core'][G.mission],th=THEMES[m];
 const grd=c.createLinearGradient(0,0,0,h);grd.addColorStop(0,th.sky[0]);grd.addColorStop(1,th.sky[1]);
 c.fillStyle=grd;c.fillRect(0,0,w,h);
 // backdrop skyline / structures
 c.save();for(let i=0;i<26;i++){const bx=(i*173)%w,bh=60+((i*97)%150);
  c.fillStyle='rgba(10,18,34,0.85)';c.fillRect(bx,h*0.34-bh,44,bh);
  c.fillStyle=th.glow;c.globalAlpha=0.5;
  for(let k=0;k<5;k++)if((i+k)%3===0)c.fillRect(bx+6+((k*13)%30),h*0.34-bh+10+k*22,4,6);
  c.globalAlpha=1;}c.restore();
 if(m==='ash'){const p=iso(4,-1.4,w,h);c.strokeStyle='rgba(84,224,255,.5)';c.lineWidth=2;
  c.beginPath();c.arc(p.x,p.y+40,150,Math.PI,0);c.stroke();
  c.beginPath();c.moveTo(p.x,p.y-110);c.lineTo(p.x,p.y+40);c.stroke();}
 const shx=G.shake? (Math.random()-0.5)*G.shake:0,shy=G.shake?(Math.random()-0.5)*G.shake:0;
 if(G.shake>0)G.shake*=0.82;if(G.shake<0.2)G.shake=0;
 c.save();c.translate(shx,shy);
 const sel=G.sel,reach=(sel&&G.phase==='player'&&!sel.moved&&G.mode==='move')?reachable(sel):null;
 // tiles back to front
 for(let s=0;s<=16;s++)for(let x=0;x<9;x++){const y=s-x;if(y<0||y>8)continue;
  const t=tileAt(x,y),p=iso(x,y,w,h),lift=t.elev*16;
  // side faces
  c.fillStyle=th.edge;diamond(c,{x:p.x,y:p.y+10},TW/2,TH/2);c.fill();
  c.fillStyle=(x+y)%2?th.tile[0]:th.tile[1];diamond(c,{x:p.x,y:p.y-lift},TW/2-1,TH/2-1);c.fill();
  c.strokeStyle='rgba(160,230,255,0.28)';c.lineWidth=1;diamond(c,{x:p.x,y:p.y-lift},TW/2-1,TH/2-1);c.stroke();
  if(reach&&reach.has(x+','+y)){c.fillStyle='rgba(64,224,255,0.34)';diamond(c,{x:p.x,y:p.y-lift},TW/2-3,TH/2-3);c.fill();}
  if(G.hover&&G.hover.x===x&&G.hover.y===y){c.strokeStyle='#aef4ff';c.lineWidth=2.5;
    diamond(c,{x:p.x,y:p.y-lift},TW/2-2,TH/2-2);c.stroke();}
  drawProp(c,t,p,lift,th);
 }
 drawNetwork(c,w,h);
 // echo path + ghosts
 for(const ec of G.echoes){drawGhost(c,ec,w,h);}
 if(G.mode==='echo'&&sel&&G.lastPath[sel.uid]){c.strokeStyle='rgba(174,244,255,.9)';c.lineWidth=3;c.setLineDash([7,6]);
  c.beginPath();G.lastPath[sel.uid].forEach((pt,i)=>{const p=iso(pt.x,pt.y,w,h);i?c.lineTo(p.x,p.y-14):c.moveTo(p.x,p.y-14);});
  c.stroke();c.setLineDash([]);}
 // units sorted by depth
 const units=[...G.units].filter(u=>u.hp>0).sort((a,b)=>(a.x+a.y)-(b.x+b.y));
 for(const u of units)drawUnit(c,u,w,h);
 drawFx(c,w,h);
 c.restore();
 // floaters
 c.textAlign='center';
 for(const f of G.floaters){const p=iso(f.x,f.y,w,h);c.globalAlpha=Math.max(0,1-f.t/1.4);
  c.font='800 21px Rajdhani, Arial';c.fillStyle=f.color;c.strokeStyle='#04121f';c.lineWidth=4;
  const yy=p.y-78-f.t*34;c.strokeText(f.text,p.x,yy);c.fillText(f.text,p.x,yy);c.globalAlpha=1;}
}
function drawProp(c,t,p,lift,th){
 const y=p.y-lift;
 if(t.c==='#'){c.fillStyle=th.prop;c.fillRect(p.x-20,y-46,40,46);c.fillStyle='rgba(255,255,255,.14)';
  c.fillRect(p.x-20,y-46,40,7);c.strokeStyle='rgba(140,220,255,.35)';c.strokeRect(p.x-20,y-46,40,46);}
 else if(t.cover){const hh=t.cover===2?30:18;c.fillStyle=t.cover===2?'#6b7f92':'#8a97a5';
  c.beginPath();c.moveTo(p.x-24,y);c.lineTo(p.x-24,y-hh);c.lineTo(p.x+24,y-hh+8);c.lineTo(p.x+24,y+8);c.closePath();c.fill();
  c.fillStyle='rgba(255,255,255,.22)';c.fillRect(p.x-24,y-hh,48,5);
  c.fillStyle='#dff6ff';c.font='700 13px Arial';c.textAlign='center';c.fillText('🛡',p.x,y-hh+16);}
 else if(t.relay){c.fillStyle='#22364d';c.fillRect(p.x-9,y-58,18,58);
  c.strokeStyle=G.relayMine?'#37e0ff':'#ff5a4e';c.lineWidth=3;
  c.beginPath();c.arc(p.x,y-68,13+Math.sin(G.time*4)*2,0,7);c.stroke();
  c.fillStyle=G.relayMine?'#aef4ff':'#ffb0a6';c.beginPath();c.arc(p.x,y-68,5,0,7);c.fill();
  c.font='700 12px Rajdhani, Arial';c.textAlign='center';c.fillText('RELAY',p.x,y+16);}
 else if(t.boom){c.fillStyle='#a8541e';c.fillRect(p.x-15,y-30,30,30);c.fillStyle='#ffcf5c';
  c.font='800 17px Arial';c.textAlign='center';c.fillText('!',p.x,y-9);
  c.strokeStyle='#5c2c0c';c.strokeRect(p.x-15,y-30,30,30);}
 else if(t.elev){c.fillStyle='rgba(174,244,255,.75)';c.font='700 12px Arial';c.textAlign='center';c.fillText('▲ HIGH',p.x,y+4);}
}
function drawNetwork(c,w,h){
 for(const l of networkLinks()){const a=iso(l.a.x,l.a.y,w,h),b=iso(l.b.x,l.b.y,w,h);
  c.strokeStyle=l.mine?'rgba(55,224,255,.85)':'rgba(255,70,80,.85)';c.lineWidth=l.mine?3:2.2;
  c.setLineDash([6,7]);c.lineDashOffset=-G.time*26;
  c.beginPath();c.moveTo(a.x,a.y-52);c.quadraticCurveTo((a.x+b.x)/2,Math.min(a.y,b.y)-96,b.x,b.y-52);c.stroke();c.setLineDash([]);
  const t=(G.time*0.7)%1,px=a.x+(b.x-a.x)*t,py=(a.y-52)+(b.y-a.y)*t-Math.sin(t*Math.PI)*34;
  c.fillStyle=l.mine?'#aef4ff':'#ff8a7a';c.beginPath();c.arc(px,py,3.4,0,7);c.fill();}
}
function drawGhost(c,ec,w,h){
 for(let i=3;i>=0;i--){const p=iso(ec.x-i*0.22,ec.y+i*0.1,w,h);
  c.globalAlpha=0.16+ (3-i)*0.14;c.fillStyle='#7ee7ff';
  c.beginPath();c.ellipse(p.x,p.y-34,13,26,0,0,7);c.fill();
  c.beginPath();c.arc(p.x,p.y-66,9,0,7);c.fill();}
 c.globalAlpha=1;const p=iso(ec.x,ec.y,w,h);
 c.strokeStyle='#aef4ff';c.lineWidth=2;diamond(c,p,TW/2-8,TH/2-5);c.stroke();
 c.fillStyle='#dffaff';c.font='700 13px Rajdhani, Arial';c.textAlign='center';c.fillText('ECHO '+ec.turns,p.x,p.y-88);
}
function limb(c,x,y,x2,y2,w,col){c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';
 c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();}
export function drawUnit(c,u,w,h){
 const t=tileAt(u.x,u.y),p=iso(u.x,u.y,w,h),lift=t?t.elev*16:0;
 const bob=Math.sin(G.time*2.4+u.anim)*2,x=p.x,y=p.y-lift+bob;
 c.fillStyle='rgba(0,0,0,.38)';c.beginPath();c.ellipse(p.x,p.y-lift+4,24,9,0,0,7);c.fill();
 const sel=G.sel===u&&u.side==='player';
 c.strokeStyle=sel?'#aef4ff':u.side==='player'?'rgba(84,200,255,.75)':'rgba(255,90,78,.8)';
 c.lineWidth=sel?3.4:2;diamond(c,{x:p.x,y:p.y-lift},TW/2-7,TH/2-4);c.stroke();
 const A=u.color,dark='#1b2735',mid='#3c4c5e';
 if(u.kind==='core'){ // boss
   c.fillStyle='#2a1220';c.beginPath();c.ellipse(x,y-58,42,58,0,0,7);c.fill();
   c.strokeStyle='#ff2e63';c.lineWidth=4;c.beginPath();c.arc(x,y-72,30+Math.sin(G.time*3)*3,0,7);c.stroke();
   c.fillStyle='#ff5c8a';c.beginPath();c.arc(x,y-72,15,0,7);c.fill();
   c.fillStyle='#fff';c.beginPath();c.arc(x,y-72,6,0,7);c.fill();
   for(let i=0;i<6;i++){const a=i/6*Math.PI*2+G.time*0.4;
     limb(c,x+Math.cos(a)*34,y-72+Math.sin(a)*30,x+Math.cos(a)*52,y-72+Math.sin(a)*44,7,'#4a1e33');}
 } else if(u.side==='player'){
   const heavy=u.kind==='vanguard',slim=u.kind==='scout'||u.kind==='marksman';
   const bw=heavy?17:slim?11:13;
   limb(c,x-5,y-26,x-9,y,heavy?10:7,dark);limb(c,x+5,y-26,x+10,y,heavy?10:7,dark); // legs
   c.fillStyle=mid;c.beginPath();c.ellipse(x,y-40,bw,19,0,0,7);c.fill(); // torso armor
   c.fillStyle=A;c.beginPath();c.ellipse(x,y-46,bw-3,11,0,0,7);c.fill(); // chest plate
   c.fillStyle='#e8fbff';c.fillRect(x-2,y-52,4,12); // core light
   // pauldrons
   c.fillStyle=heavy?A:mid;c.beginPath();c.ellipse(x-bw-2,y-52,heavy?11:7,heavy?9:6,0,0,7);c.fill();
   c.beginPath();c.ellipse(x+bw+2,y-52,heavy?11:7,heavy?9:6,0,0,7);c.fill();
   // helmet + visor
   c.fillStyle='#d7e6f2';c.beginPath();c.arc(x,y-66,10,0,7);c.fill();
   c.fillStyle='#0a2a3a';c.beginPath();c.ellipse(x+3,y-66,7,4.4,0,0,7);c.fill();
   c.fillStyle=u.kind==='scout'?'#52ffb8':'#7ee7ff';c.fillRect(x+1,y-68,8,2.6);
   if(u.kind==='vanguard'){c.fillStyle='rgba(84,200,255,.85)';
     c.beginPath();c.moveTo(x+14,y-58);c.lineTo(x+30,y-52);c.lineTo(x+28,y-14);c.lineTo(x+14,y-8);c.closePath();c.fill();
     c.strokeStyle='#dff6ff';c.lineWidth=2;c.stroke();
     limb(c,x-bw,y-48,x-bw-12,y-30,7,mid);}
   if(u.kind==='scout'){limb(c,x+bw,y-48,x+bw+15,y-58,6,mid);
     c.fillStyle=A;c.fillRect(x+bw+13,y-62,13,5);
     c.strokeStyle=A;c.lineWidth=2;c.beginPath();c.arc(x,y-66,15,-0.6,0.9);c.stroke();}
   if(u.kind==='engineer'){c.fillStyle=dark;c.fillRect(x-bw-9,y-56,9,24);
     c.fillStyle=A;c.fillRect(x-bw-7,y-52,5,5);c.fillRect(x-bw-7,y-43,5,5);
     limb(c,x+bw,y-48,x+bw+14,y-40,6,mid);c.fillStyle=A;c.beginPath();c.arc(x+bw+17,y-39,5,0,7);c.fill();}
   if(u.kind==='marksman'){limb(c,x+4,y-50,x+30,y-62,5,'#141e2a');
     c.fillStyle=A;c.fillRect(x+27,y-65,7,4);limb(c,x-bw,y-48,x-4,y-36,6,mid);}
   if(u.shield>0){c.strokeStyle='rgba(126,231,255,.9)';c.lineWidth=3;
     c.beginPath();c.arc(x,y-40,32,Math.PI*0.9,Math.PI*2.05);c.stroke();}
 } else { // enemy machines, distinct silhouettes
   if(u.kind==='striker'){c.fillStyle=dark;c.beginPath();c.ellipse(x,y-36,14,20,0.25,0,7);c.fill();
     c.fillStyle=A;c.beginPath();c.ellipse(x+4,y-48,11,9,0,0,7);c.fill();
     limb(c,x-6,y-20,x-14,y,7,dark);limb(c,x+8,y-20,x+16,y,7,dark);
     limb(c,x+12,y-46,x+30,y-26,6,A);limb(c,x-12,y-44,x-24,y-58,6,A); // blades
     c.fillStyle='#ff2e2e';c.beginPath();c.arc(x+7,y-50,3.4,0,7);c.fill();}
   else if(u.kind==='sentinel'){c.fillStyle=dark;c.fillRect(x-17,y-58,34,58);
     c.fillStyle=A;c.fillRect(x-17,y-58,34,10);c.fillStyle='rgba(255,138,92,.5)';
     c.beginPath();c.arc(x,y-34,24,0,7);c.fill();
     c.fillStyle='#fff';c.beginPath();c.arc(x,y-40,5,0,7);c.fill();
     limb(c,x-17,y-30,x-28,y,9,dark);limb(c,x+17,y-30,x+28,y,9,dark);}
   else if(u.kind==='artillery'){c.fillStyle=dark;c.beginPath();c.ellipse(x,y-22,22,15,0,0,7);c.fill();
     limb(c,x-14,y-12,x-22,y,8,dark);limb(c,x+14,y-12,x+22,y,8,dark);
     limb(c,x,y-34,x+8,y-74,11,mid);c.fillStyle=A;c.beginPath();c.arc(x+9,y-76,8,0,7);c.fill();
     c.fillStyle='#fff';c.beginPath();c.arc(x-6,y-30,3.6,0,7);c.fill();}
   else if(u.kind==='commander'){c.fillStyle=dark;c.beginPath();c.ellipse(x,y-42,15,24,0,0,7);c.fill();
     c.fillStyle=A;c.beginPath();c.ellipse(x,y-52,12,12,0,0,7);c.fill();
     limb(c,x,y-64,x,y-92,4,A);c.beginPath();c.arc(x,y-96,6+Math.sin(G.time*4)*1.6,0,7);c.fill();
     limb(c,x-14,y-46,x-28,y-30,7,dark);limb(c,x+14,y-46,x+28,y-30,7,dark);
     c.fillStyle='#fff';c.beginPath();c.arc(x,y-54,4,0,7);c.fill();}
   if(u.jam>0){c.fillStyle='#aef4ff';c.font='800 15px Rajdhani, Arial';c.textAlign='center';c.fillText('⚡JAMMED',x,y-96);}
   if(u.redirect>0){c.fillStyle='#7ee7ff';c.font='800 15px Rajdhani, Arial';c.textAlign='center';c.fillText('⇄ REDIRECTED',x,y-96);}
   if(u.marked>0){c.strokeStyle='#52ffb8';c.lineWidth=2.4;c.beginPath();c.arc(x,y-44,26,0,7);c.stroke();}
 }
 // name + hp bar, big and readable
 const topY=u.kind==='core'?y-142:y-88;
 c.textAlign='center';c.font='700 14px Rajdhani, Arial';
 c.fillStyle='#04121f';const label=u.name+(u.side==='player'&&u.acted?' ✓':'');
 const tw=c.measureText(label).width+12;
 c.globalAlpha=0.72;c.beginPath();c.roundRect(x-tw/2,topY-13,tw,17,5);c.fill();c.globalAlpha=1;
 c.fillStyle=u.side==='player'?'#aef4ff':'#ffb0a6';c.fillText(label,x,topY);
 c.fillStyle='#0a1a2c';c.fillRect(x-24,topY+5,48,7);
 c.fillStyle=u.hp/u.maxhp>0.35?(u.side==='player'?'#37e0a0':'#ff5a4e'):'#ffb35c';
 c.fillRect(x-23,topY+6,46*Math.max(0,u.hp/u.maxhp),5);
 c.fillStyle='#fff';c.font='700 12px Arial';c.fillText(u.hp+'',x,topY+22);
}
function drawFx(c,w,h){
 for(const f of G.fx){const a=iso(f.x,f.y,w,h),b=iso(f.x2,f.y2,w,h),t=f.t;
  if(f.kind==='beam'){c.strokeStyle=f.color;c.lineWidth=3.4;c.globalAlpha=1-t;
    c.beginPath();c.moveTo(a.x,a.y-50);c.lineTo(b.x,b.y-44);c.stroke();
    c.fillStyle='#fff';c.beginPath();c.arc(b.x,b.y-44,6*(1-t)+2,0,7);c.fill();}
  else if(f.kind==='boom'){c.strokeStyle=f.color;c.lineWidth=4;c.globalAlpha=1-t;
    c.beginPath();c.arc(a.x,a.y-30,10+t*52,0,7);c.stroke();
    for(let i=0;i<8;i++){const an=i/8*6.28;c.fillStyle=f.color;
      c.fillRect(a.x+Math.cos(an)*t*46-2,a.y-30+Math.sin(an)*t*34-2,5,5);}}
  else{c.strokeStyle=f.color;c.lineWidth=3;c.globalAlpha=1-t;
    c.beginPath();c.arc(a.x,a.y-40,8+t*34,0,7);c.stroke();}
  c.globalAlpha=1;}
}

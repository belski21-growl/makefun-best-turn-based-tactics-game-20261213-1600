// Unit nameplates, intent badges, HP pips, floaters (2D overlay).
const COND='"Noto Sans Display Condensed","Arial Narrow",sans-serif';
const MONO='"DejaVu Sans Mono",Consolas,monospace';
function project(v,camera,W,H){
 const p=v.clone().project(camera);
 return {x:(p.x*0.5+0.5)*W,y:(-p.y*0.5+0.5)*H,behind:p.z>1};
}
function pill(c,x,y,text,fg,bg,font){
 c.font=font;const w=c.measureText(text).width+16;
 c.fillStyle=bg;c.beginPath();c.roundRect(x-w/2,y-11,w,22,5);c.fill();
 c.strokeStyle=fg;c.lineWidth=1.2;c.stroke();
 c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y+0.5);
}
export function drawLabels(c,W,H,camera,G,V){
 c.clearRect(0,0,W,H);
 G.units.filter(u=>u.side==='enemy'&&u.hp>0).forEach((e,i)=>{
  if(!e.intent||!e.intent.target)return;
  const t=e.intent.target,p=project(V(t.x,t.y,0.15),camera,W,H);
  c.fillStyle='#ff5a4e';c.beginPath();c.arc(p.x-32,p.y+18,11.5,0,7);c.fill();
  c.fillStyle='#1a0605';c.font='700 13px '+MONO;c.textAlign='center';c.textBaseline='middle';
  c.fillText(String(i+1),p.x-32,p.y+18.5);
  if(e.intent.dmg)pill(c,p.x+18,p.y+18,'-'+e.intent.dmg,'#ffd166','rgba(40,14,10,.9)','700 14px '+MONO);
 });
 const sorted=[...G.units].filter(u=>u.hp>0).sort((a,b)=>(a.x+a.y)-(b.x+b.y));
 const placed=[];
 sorted.forEach((u,ui)=>{
  const headY=u.kind==='core'?3.4:u.kind==='commander'?2.95:u.side==='player'?2.55:2.5;
  const p=project(V(u.x,u.y,headY),camera,W,H);if(p.behind)return;
  for(let guard=0;guard<8;guard++){
   const hit=placed.find(q=>Math.abs(q.x-p.x)<104&&Math.abs(q.y-p.y)<34);
   if(!hit)break;p.y=hit.y-36;}
  placed.push({x:p.x,y:p.y});
  pill(c,p.x,p.y,u.name,u.side==='player'?'#7ee7ff':'#ff8a7a',
   u.side==='player'?'rgba(6,32,48,.92)':'rgba(48,12,8,.92)','800 11.5px '+COND);
  const seg=10,on=Math.round(Math.max(0,u.hp/u.maxhp)*seg),w=seg*7;
  for(let i=0;i<seg;i++){c.fillStyle=i<on?(u.side==='player'?'#7ee7ff':'#ff4a3d'):'rgba(24,40,56,.92)';
   c.fillRect(p.x-w/2+i*7,p.y+14,5.5,5);}
  c.fillStyle='#fff';c.font='700 12px '+MONO;c.textAlign='left';c.textBaseline='middle';
  c.fillText(String(u.hp),p.x+w/2+4,p.y+17);
  if(u.jam>0)pill(c,p.x,p.y-27,'JAMMED','#ffd166','rgba(40,26,4,.92)','800 12px '+COND);
  if(u.redirect>0)pill(c,p.x,p.y-27,'HIJACKED','#37e0ff','rgba(40,24,4,.94)','800 12px '+COND);
  if(u.marked>0)pill(c,p.x,p.y-27,'MARKED +4','#52ffb8','rgba(4,36,24,.92)','800 12px '+COND);
 });
 for(const ec of G.echoes){
  const p=project(V(ec.x,ec.y,2.6),camera,W,H);
  pill(c,p.x,p.y,'◈ ECHO','#bfefff','rgba(6,32,48,.92)','800 14px '+COND);
 }
 for(const f of G.floaters){
  const p=project(V(f.x,f.y,2.3+f.t*0.9),camera,W,H);
  c.globalAlpha=Math.max(0,1-f.t/1.5);c.font='800 24px '+COND;c.textAlign='center';
  c.lineWidth=4;c.strokeStyle='rgba(2,10,20,.92)';c.strokeText(f.text,p.x,p.y);
  c.fillStyle=f.color;c.fillText(f.text,p.x,p.y);c.globalAlpha=1;
 }
}

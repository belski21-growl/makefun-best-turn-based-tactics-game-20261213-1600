// SIGNAL//BREACH — input, HUD, actions, campaign flow.
import {G,startMission,reachable,unitAt,tileAt,dist,los,previewDamage,dealDamage,explode,
 enemyPhase,computeIntents,log,floater,fx,checkEnd,hijackTargets,relayTile} from './engine.js';
import {MISSIONS,UPGRADES} from './data.js';
import {draw,pick,iso} from './render.js';
import {sfx} from './audio.js';
// Detailed SVG portraits per specialist: helmet, visor, armor, signature gear.
function portrait(u){const A=u.color,visor='#37e0ff';const SK={vanguard:'#8a5a3c',scout:'#e8b48c',engineer:'#6e4530',marksman:'#d89a6a'}[u.kind],HR={vanguard:'#1c1410',scout:'#c23a6e',engineer:'#14100c',marksman:'#4a3220'}[u.kind],CT={vanguard:'#1f6f78',scout:'#2e8a5a',engineer:'#c26a2a',marksman:'#b89a3a'}[u.kind];
 const gear={vanguard:`<path d="M34 16 L46 21 L44 44 L34 48 Z" fill="#5c5638" stroke="#d8f7ff" stroke-width="1.6"/><circle cx="39" cy="32" r="3.4" fill="#d8f7ff"/>`,
  scout:`<path d="M12 14 A15 15 0 0 1 38 10" fill="none" stroke="${A}" stroke-width="2.4"/><line x1="33" y1="9" x2="43" y2="2" stroke="${A}" stroke-width="2"/><circle cx="44" cy="2" r="2.4" fill="${A}"/>`,
  engineer:`<rect x="2" y="18" width="9" height="26" rx="2" fill="#22303f"/><circle cx="6.5" cy="25" r="2.6" fill="${A}"/><circle cx="6.5" cy="35" r="2.6" fill="${A}"/><circle cx="40" cy="38" r="6" fill="none" stroke="${A}" stroke-width="2"/>`,
  marksman:`<line x1="14" y1="40" x2="47" y2="26" stroke="#0b1220" stroke-width="4"/><rect x="42" y="22" width="7" height="4" fill="${A}"/><circle cx="30" cy="31" r="2.4" fill="${A}"/>`}[u.kind]||'';
 return `<svg viewBox="0 0 50 50" width="50" height="50" aria-hidden="true">
 <defs><linearGradient id="pg${u.kind}" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0" stop-color="#36445a"/><stop offset="1" stop-color="#060d18"/></linearGradient>
 <linearGradient id="pa${u.kind}" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0" stop-color="${CT}"/><stop offset="1" stop-color="#22303f"/></linearGradient></defs>
 <rect width="50" height="50" fill="url(#pg${u.kind})"/>
 <path d="M0 12 H50 M0 25 H50 M0 38 H50 M12 0 V50 M25 0 V50 M38 0 V50" stroke="rgba(126,231,255,.14)"/>
 <circle cx="25" cy="24" r="19" fill="none" stroke="${A}" stroke-opacity=".45"/>
 <path d="M5 50 L11 33 L39 33 L45 50 Z" fill="url(#pa${u.kind})"/>
 <path d="M11 33 L39 33 L35 44 L15 44 Z" fill="${A}"/>
 <path d="M15 44 L35 44 L33 50 L17 50 Z" fill="#22303f"/>
 <circle cx="25" cy="39" r="3" fill="#eafcff"/>
 <path d="M4 37 L12 32 L13 43 L6 46 Z" fill="${A}"/><path d="M46 37 L38 32 L37 43 L44 46 Z" fill="${A}"/>
 <ellipse cx="25" cy="22" rx="10" ry="12" fill="${SK}"/><path d="M14 20 a11 11 0 0 1 22 0 l-2 -6 -18 0 Z" fill="${HR}"/><circle cx="25" cy="8" r="4" fill="${HR}"/>
 <ellipse cx="21" cy="23" rx="1.8" ry="1.2" fill="#9beaff"/><ellipse cx="29" cy="23" rx="1.8" ry="1.2" fill="#9beaff"/>
 <path d="M21 29 Q25 31 29 29" stroke="#7a4636" fill="none" stroke-width="1.4"/>
 <path d="M14 21 a11 11 0 0 1 22 0" fill="none" stroke="#ffffff" stroke-opacity=".65" stroke-width="1.6"/>
 <path d="M25 10 L25 20 M17 13 L20 21 M33 13 L30 21" stroke="#22303f" stroke-width="1.4"/>
 <path d="M18 30 L32 30 L30 36 L20 36 Z" fill="#2c4258"/>
 <rect x="21" y="31.6" width="8" height="2" fill="${visor}"/>
 <path d="M8 44 L42 44" stroke="${A}" stroke-width="1.6"/>
 <path d="M12 36 L18 50 M38 36 L32 50" stroke="rgba(174,244,255,.5)" stroke-width="1.2"/>
 <circle cx="25" cy="39" r="5.4" fill="none" stroke="${A}" stroke-opacity=".7"/>
 <path d="M0 50 L9 40 L17 50 Z M50 50 L42 39 L34 50 Z" fill="rgba(6,18,34,.75)"/>
 <rect x="18" y="24.4" width="6" height="1.6" fill="#ffffff" opacity=".85"/>
 <path d="M14 18 L20 12 M36 18 L31 12" stroke="${A}" stroke-width="1.6"/>
 <circle cx="7" cy="8" r="2" fill="${A}"/><rect x="39" y="5" width="8" height="3" fill="${A}" opacity=".8"/>
 <path d="M6 30 L11 33 M44 30 L39 33" stroke="#dffaff" stroke-width="1.3"/>${gear}</svg>`;}
const cv=document.getElementById('game'),c=null; // battlefield renders in WebGL (render.js)
const $=id=>document.getElementById(id);
let W=1280,H=720,bannerT=0;
function resize(){W=cv.width=innerWidth;H=cv.height=innerHeight;}
addEventListener('resize',resize);resize();
function banner(big,small=''){const b=$('banner');b.innerHTML=big+(small?'<small>'+small+'</small>':'');bannerT=2.4;}
export function refresh(){
 const m=MISSIONS[G.mission];
 $('mTitle').textContent=m.name;$('mObj').textContent=m.objective;
 $('phase').textContent=G.phase==='player'?'PLAYER PHASE':G.phase==='enemy'?'ENEMY PHASE':'MISSION END';
 $('phase').style.color=G.phase==='enemy'?'#ff9a8a':'#7ee7ff';
 $('turnSub').textContent='TURN '+G.turn+' · SENTINEL-09'+(G.mission===3?' · CORE PHASE '+G.bossPhase:'');
 $('hostiles').textContent=G.units.filter(u=>u.side==='enemy'&&u.hp>0).length;
 $('relayLbl').textContent='RELAY: '+(G.relayMine?'CAPTURED ✓':'HOSTILE');
 $('squad').innerHTML=G.units.filter(u=>u.side==='player').map(u=>{
  const seg=10,on=Math.round(Math.max(0,u.hp/u.maxhp)*seg);
  return `<div class="card ${G.sel===u?'sel':''} ${u.acted&&u.moved?'done':''}" data-uid="${u.uid}" style="--acc:${u.color}">
   <div class="face">${portrait(u)}</div>
   <div style="flex:1"><div class="nm">${u.name} ${u.hp<=0?'✕':u.acted?'✓':''}</div>
   <div class="role">${u.role}</div>
   <div class="hp">HP <b>${u.hp}</b>/${u.maxhp} · MOV ${u.move}</div>
   <div class="bar">${Array.from({length:seg},(_,i)=>`<i class="${i<on?(u.hp/u.maxhp>0.35?'on':'low'):''}"></i>`).join('')}</div></div></div>`;}).join('');
 document.querySelectorAll('.card').forEach(el=>el.onclick=()=>{
   const u=G.units.find(x=>x.uid==el.dataset.uid);if(u&&u.hp>0){G.sel=u;G.mode='move';sfx.select();refresh();}});
 $('intentRows').innerHTML=G.units.filter(u=>u.side==='enemy'&&u.hp>0).map((e,i)=>
  `<div class="irow"><span class="ord">${i+1}</span><b>${e.name}</b> ${e.hp}HP<br>${e.intent?e.intent.text.replace('Guards COMMANDER, shoots','Guards CMD >'):''}${e.intent&&e.intent.dmg?' · <span class="dmg">'+e.intent.dmg+' DMG</span>':''}</div>`).join('')||'<div class="irow">No hostiles.</div>';
 $('log').innerHTML=G.log.map(s=>'▸ '+s).join('<br>');
 buildActions();
 if(G.over)showOver();
}
function btn(label,mode,dis=false,cls=''){return `<button data-mode="${mode}" class="${G.mode===mode?'on':''} ${cls}" ${dis?'disabled':''}>${label}</button>`;}
function buildActions(){
 const u=G.sel,dis=G.phase!=='player'||!u||u.hp<=0;
 let h=`<div id="res"><div class="r">⚡ ENERGY <span>${G.energy}</span></div><div class="r echo">◈ ECHO <span>${G.charge}</span></div></div>`;
 h+=btn('MOVE','move',dis||u.moved)+btn('ATTACK','attack',dis||u.acted);
 if(u)for(const a of u.abilities)h+=btn(a.name,a.id,dis||u.acted);
 h+=btn('◈ TEMPORAL ECHO','echo',dis||u.acted||G.charge<=0);
 h+=`<button id="endTurn" class="warn" ${G.phase!=='player'?'disabled':''}>END TURN ▸</button>`;
 $('actions').innerHTML=h;
 document.querySelectorAll('#actions button[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
 const et=$('endTurn');if(et)et.onclick=endTurn;
}
function setMode(mode){
 const u=G.sel;if(!u)return;
 if(mode==='shield'){u.acted=true;for(const a of G.units)if(a.side==='player'&&a.hp>0&&dist(u,a)<=1)a.shield=1;
   fx('hit',u.x,u.y,u.x,u.y,'#7ee7ff');log('SHIELD WALL up — adjacent allies take half damage.');sfx.echo();afterAction();return;}
 G.mode=mode;sfx.select();
 const hints={move:'Click a highlighted tile to move.',attack:'Click an enemy in range. Preview = exact damage.',
  knock:'Click an adjacent enemy to knock it back.',probe:'Click an enemy to mark it (+4 damage taken).',
  ghost:'Click a tile within 4 to Ghost Step.',hijack:'SIGNAL HIJACK: click a networked enemy (2⚡). Then pick REDIRECT / JAM / OVERLOAD.',
  overload:'Click the relay or an enemy: everything linked takes damage.',
  precision:'PRECISION SHOT: click an enemy, +6 damage ignores cover.',
  pierce:'PIERCING ROUND: shot continues to the tile behind the target.',
  echo:'TEMPORAL ECHO: click a tile within 4. The decoy draws enemy fire for 2 turns.'};
 log(hints[mode]||'');refresh();
}
function afterAction(){computeIntents();checkEnd();refresh();}
function endTurn(){
 if(G.phase!=='player')return;banner('ENEMY PHASE','NEXUS IS MOVING');sfx.hit();refresh();
 enemyPhase(()=>{if(G.over){refresh();return;}banner('TURN '+G.turn,'SENTINEL-09, YOUR MOVE');
   const alive=G.units.find(u=>u.side==='player'&&u.hp>0&&!u.acted);
   if(alive)G.sel=alive;G.mode='move';refresh();});
 refresh();
}
function showOver(){
 const o=$('over');o.style.display='grid';
 const win=G.over==='victory'||G.over==='campaign';
 $('overTitle').textContent=G.over==='campaign'?'ZERO SIGNAL — NEXUS DOWN':win?'MISSION COMPLETE':'SQUAD LOST';
 $('overText').textContent=G.over==='campaign'?'The network goes silent. SENTINEL-09 holds the last signal. Campaign complete in '+G.turn+' turns.'
  :win?MISSIONS[G.mission].short+' secured in '+G.turn+' turns. Choose one upgrade:'
  :'SENTINEL-09 has fallen. Rewind and try another line.';
 if(win)sfx.win();else sfx.lose();
 $('upg').innerHTML=win&&G.over!=='campaign'?UPGRADES.map(u=>
  `<button data-upg="${u.id}">${u.name}<br><small>${u.desc}</small></button>`).join(''):'';
 document.querySelectorAll('[data-upg]').forEach(b=>b.onclick=()=>{
   G.upgrades[b.dataset.upg]++;o.style.display='none';
   startMission(Math.min(3,G.mission+1));banner(MISSIONS[G.mission].short,MISSIONS[G.mission].intro);
   save();refresh();});
 $('btnRestart').textContent=win&&G.over!=='campaign'?'REPLAY MISSION':'RESTART MISSION';
}
$('btnRestart').onclick=()=>{$('over').style.display='none';startMission(G.mission);refresh();};
function save(){try{localStorage.setItem('signal-breach',JSON.stringify({mission:G.mission,upgrades:G.upgrades}));}catch(e){}}
function startCampaign(cont){
 if(cont){try{const s=JSON.parse(localStorage.getItem('signal-breach'));
   if(s){G.upgrades=s.upgrades;startMission(s.mission);}}catch(e){}}
 if(!cont||G.phase==='menu')startMission(0);
 $('menu').style.display='none';banner(MISSIONS[G.mission].short,MISSIONS[G.mission].intro);refresh();
}
$('btnNew').onclick=()=>{G.upgrades={hp:0,dmg:0,energy:0,charge:0};startCampaign(false);};
$('btnCont').onclick=()=>startCampaign(true);
// ---- pointer ----
cv.addEventListener('mousemove',e=>{G.hover=pick(e.clientX,e.clientY,W,H);updatePreview();});
cv.addEventListener('click',e=>{
 if(G.phase!=='player'||G.over)return;
 const p=pick(e.clientX,e.clientY,W,H);if(p.x<0||p.y<0||p.x>8||p.y>8)return;
 const u=G.sel,target=unitAt(p.x,p.y);
 if(target&&target.side==='player'&&G.mode==='move'){G.sel=target;sfx.select();refresh();return;}
 if(!u||u.hp<=0)return;
 const t=tileAt(p.x,p.y);
 if(G.mode==='move'&&!u.moved){const r=reachable(u).get(p.x+','+p.y);
   if(r){G.lastPath[u.uid]=[{x:u.x,y:u.y},...r.path];u.x=p.x;u.y=p.y;u.moved=true;sfx.move();
     log(u.name+' moves to cover position.');afterAction();}return;}
 if(G.mode==='echo'&&!u.acted&&G.charge>0&&dist(u,p)<=4&&!target&&!t.block){
   G.charge--;u.acted=true;G.echoes.push({x:p.x,y:p.y,turns:2,of:u.name});
   fx('echo',p.x,p.y,p.x,p.y,'#7ee7ff');sfx.echo();
   log('TEMPORAL ECHO deployed — enemies will target the decoy.');afterAction();return;}
 if(G.mode==='ghost'&&!u.acted&&dist(u,p)<=4&&!target&&!t.block){
   fx('echo',u.x,u.y,p.x,p.y,'#52ffb8');u.x=p.x;u.y=p.y;u.acted=true;u.moved=true;sfx.echo();
   log('GHOST STEP — Scout slips through the line.');afterAction();return;}
 if(!target&&t.relay&&(G.mode==='hijack'||G.mode==='overload')){relayAction(u,t);return;}
 if(!target||target.side!=='enemy')return;
 actOnEnemy(u,target,p);
});
function relayAction(u,t){
 if(u.acted)return;
 if(G.mode==='hijack'){if(u.kind!=='engineer'){log('Only the ENGINEER can capture the relay.');refresh();return;}
   if(dist(u,t)>1){log('Engineer must be adjacent to the relay.');refresh();return;}
   if(G.energy<2){log('Need 2 energy to hijack.');refresh();return;}
   G.energy-=2;u.acted=true;G.relayMine=true;fx('beam',u.x,u.y,t.x,t.y,'#37e0ff');sfx.hijack();
   banner('RELAY CAPTURED','THE NETWORK IS OURS');log('RELAY CAPTURED — network flipped to amber.');afterAction();return;}
 if(G.mode==='overload'){u.acted=true;sfx.boom();fx('boom',t.x,t.y,t.x,t.y,'#37e0ff');
   for(const e of[...G.units])if(e.side==='enemy'&&e.hp>0)dealDamage(u,e,7,'Network overload');
   log('OVERLOAD cascades through every linked hostile.');afterAction();}
}
function actOnEnemy(u,target,p){
 if(u.acted)return;
 const d=dist(u,target);
 if(G.mode==='attack'||G.mode==='precision'||G.mode==='pierce'){
   const rng=u.range+(G.mode==='precision'?1:0);
   if(d>rng){log('Out of range ('+d+' > '+rng+').');refresh();return;}
   if(!los(u,target)){log('No line of sight — reposition.');refresh();return;}
   u.acted=true;const pv=previewDamage(u,target,G.mode==='precision'?6:0,G.mode==='precision');
   fx('beam',u.x,u.y,target.x,target.y,u.color);sfx.shoot();
   dealDamage(u,target,pv.dmg,u.name);
   if(G.mode==='pierce'){const bx=target.x+Math.sign(target.x-u.x),by=target.y+Math.sign(target.y-u.y);
     const behind=unitAt(bx,by);if(behind&&behind.side==='enemy')dealDamage(u,behind,Math.ceil(pv.dmg/2),'Piercing round');}
   const boomTile=[tileAt(target.x,target.y)];
   afterAction();return;}
 if(G.mode==='knock'){if(d!==1){log('Knockback needs an adjacent enemy.');refresh();return;}
   u.acted=true;const dx=Math.sign(target.x-u.x),dy=Math.sign(target.y-u.y);
   let nx=target.x,ny=target.y;
   for(let i=0;i<2;i++){const tx=nx+dx,ty=ny+dy;
     if(tx<0||ty<0||tx>8||ty>8||tileAt(tx,ty).block||unitAt(tx,ty))break;nx=tx;ny=ty;}
   target.x=nx;target.y=ny;sfx.hit();dealDamage(u,target,6,'KNOCKBACK');
   const t=tileAt(nx,ny);if(t.boom)explode(t);
   log(target.name+' slammed out of position — cover denied.');afterAction();return;}
 if(G.mode==='probe'){if(d>6){log('Probe range 6.');refresh();return;}
   u.acted=true;target.marked=2;fx('beam',u.x,u.y,target.x,target.y,'#52ffb8');sfx.hijack();
   log('SIGNAL PROBE: '+target.name+' marked, +4 damage taken.');afterAction();return;}
 if(G.mode==='hijack'){if(G.energy<2){log('Need 2 energy.');refresh();return;}
   if(!hijackTargets(u).includes(target)){log('Target not hackable from here (range 5, core immune).');refresh();return;}
   showHijackChoice(u,target);return;}
 if(G.mode==='overload'){u.acted=true;sfx.boom();
   fx('boom',target.x,target.y,target.x,target.y,'#37e0ff');
   dealDamage(u,target,8,'OVERLOAD');
   for(const e of[...G.units])if(e.side==='enemy'&&e.hp>0&&e!==target)dealDamage(u,e,4,'Linked overload');
   afterAction();return;}
}
function showHijackChoice(u,target){
 const pv=$('preview');pv.style.display='block';
 pv.innerHTML=`<div class="hd" style="font-size:20px;color:#37e0ff">SIGNAL HIJACK · ${target.name}</div>
 <div class="ln">Cost 2⚡ · network link visible · pick the consequence:</div>
 <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
 <button data-hj="redirect">⇄ REDIRECT<br><small>attacks its own ally</small></button>
 <button data-hj="jam">⚡ JAM<br><small>skips 1 turn, buff off</small></button>
 <button data-hj="overload">✦ OVERLOAD<br><small>9 dmg + linked 4</small></button>
 <button data-hj="cancel">CANCEL</button></div>`;
 pv.querySelectorAll('[data-hj]').forEach(b=>b.onclick=()=>{
   pv.style.display='none';const k=b.dataset.hj;if(k==='cancel'){refresh();return;}
   G.energy-=2;u.acted=true;sfx.hijack();fx('beam',u.x,u.y,target.x,target.y,'#37e0ff');
   if(k==='redirect'){target.redirect=1;banner('SIGNAL HIJACKED','TARGET REDIRECTED');}
   if(k==='jam'){target.jam=1;banner('SIGNAL JAMMED',target.name+' OFFLINE');}
   if(k==='overload'){dealDamage(u,target,9,'Hijack overload');
     for(const e of[...G.units])if(e.side==='enemy'&&e.hp>0&&e!==target)dealDamage(u,e,4,'Linked overload');}
   log('HIJACK '+k.toUpperCase()+' on '+target.name+'.');afterAction();});
}
function updatePreview(){
 const pv=$('preview');if(G.phase!=='player'||!G.sel||!G.hover){return;}
 if(pv.querySelector('[data-hj]'))return;
 const target=unitAt(G.hover.x,G.hover.y),u=G.sel;
 if(target&&target.side==='enemy'&&(G.mode==='attack'||G.mode==='precision'||G.mode==='pierce')){
   const bonus=G.mode==='precision'?6:0,pvD=previewDamage(u,target,bonus,G.mode==='precision');
   pv.style.display='block';
   const rows=[`<div><span>Weapon damage</span><b>${u.dmg}</b></div>`];
   if(bonus)rows.push(`<div><span>Precision shot</span><b class="pos">+${bonus}</b></div>`);
   for(const n of pvD.notes){const m=n.match(/^(.*?)\s*([+-]\d+)$/);
     rows.push(m?`<div><span>${m[1]}</span><b class="${m[2][0]==='-'?'neg':'pos'}">${m[2]}</b></div>`
       :`<div><span>${n}</span><b>½</b></div>`);}
   if(!pvD.notes.length&&!bonus)rows.push('<div><span>Modifiers</span><b>none</b></div>');
   rows.push(`<div><span>Total</span><b>${pvD.dmg}</b></div>`);
   pv.innerHTML=`<div class="hd">${u.name} → ${target.name}</div>
   <div class="dmg">${pvD.dmg} <small>DMG</small></div>
   <div class="ln">Target HP ${target.hp} → ${Math.max(0,target.hp-pvD.dmg)}${target.hp-pvD.dmg<=0?' · <span class="kill">KILL</span>':''}
   · Range ${dist(u,target)}/${u.range} · ${los(u,target)?'LOS clear':'NO LINE OF SIGHT'}</div>
   <div class="math">${rows.join('')}</div>`;
 } else if(target&&target.side==='enemy'&&G.mode==='hijack'){
   pv.style.display='block';
   pv.innerHTML=`<div class="hd" style="font-size:18px;color:#37e0ff">HIJACK ${target.name}</div>
   <div class="ln">Cost 2⚡ · range ${dist(u,target)}/5 · redirect, jam or overload its network link.</div>`;
 } else pv.style.display='none';
}
addEventListener('keydown',e=>{
 if(e.key===' '||e.key==='Enter'){e.preventDefault();endTurn();}
 const modes=['move','attack'];const u=G.sel;
 if(u&&u.abilities[+e.key-3])setMode(u.abilities[+e.key-3].id);
 if(modes[+e.key-1])setMode(modes[+e.key-1]);
 if(e.key==='e'||e.key==='E')setMode('echo');
 if(e.key==='Tab'){e.preventDefault();const alive=G.units.filter(x=>x.side==='player'&&x.hp>0);
   G.sel=alive[(alive.indexOf(G.sel)+1)%alive.length];G.mode='move';refresh();}
});
// ---- shot staging for screenshots ----
const shot=new URLSearchParams(location.search).get('shot');
function stage(name){
 document.body.className='shot-'+name;
 $('menu').style.display='none';
 if(name==='a'){startMission(0);
   const pos=[[4,6],[0,6],[7,5],[2,8]];G.units.filter(x=>x.side==='player')
    .forEach((x,i)=>{x.x=pos[i][0];x.y=pos[i][1];});
   const epos=[[0,2],[7,2],[5,1],[8,1],[2,0]];
   G.units.filter(x=>x.side==='enemy').forEach((x,i)=>{if(epos[i]){x.x=epos[i][0];x.y=epos[i][1];}});
   const u=G.units[3];G.sel=u;G.mode='attack';
   G.hover={x:2,y:0};computeIntents();log('Marksman lines up the COMMANDER — preview is exact.');}
 if(name==='b'){startMission(1);
   const pos=[[1,7],[0,5],[4,5],[7,7]];G.units.filter(x=>x.side==='player').forEach((x,i)=>{x.x=pos[i][0];x.y=pos[i][1];});
   const epos=[[1,2],[7,2],[4,2],[8,0],[4,1]];G.units.filter(x=>x.side==='enemy').forEach((x,i)=>{if(epos[i]){x.x=epos[i][0];x.y=epos[i][1];}});
   const eng=G.units[2];G.sel=eng;G.mode='hijack';G.relayMine=true;G.energy=3;
   const cmd=G.units.find(x=>x.kind==='commander');cmd.redirect=1;
   const sen=G.units.find(x=>x.kind==='sentinel');sen.hp=22;
   fx('beam',eng.x,eng.y,cmd.x,cmd.y,'#37e0ff');fx('beam',cmd.x,cmd.y,sen.x,sen.y,'#ff4a3d');
   computeIntents();
   log('REDIRECT: MALACH turns on GORGON. Their network, our weapon.');
   banner('SIGNAL HIJACKED','MALACH → GORGON · REDIRECT');}
 if(name==='c'){startMission(2);
   const pos=[[6,7],[3,5],[8,5],[0,8]];G.units.filter(x=>x.side==='player').forEach((x,i)=>{x.x=pos[i][0];x.y=pos[i][1];});
   const epos=[[1,1],[6,1],[4,2],[8,0],[2,0]];G.units.filter(x=>x.side==='enemy').forEach((x,i)=>{if(epos[i]){x.x=epos[i][0];x.y=epos[i][1];}});
   const sc=G.units[1];G.sel=sc;G.mode='echo';G.charge=2;
   G.lastPath[sc.uid]=[{x:3,y:8},{x:3,y:7},{x:3,y:6},{x:3,y:5}];
   G.echoes.push({x:5,y:6,turns:2,of:'JUNO · SCOUT'},{x:2,y:4,turns:1,of:'JUNO · SCOUT'});
   fx('echo',5,6,5,6,'#bfefff');computeIntents();
   log('TEMPORAL ECHO: every hostile intent now hunts a ghost.');
   banner('TEMPORAL ECHO','DECOY DEPLOYED · FIRE DRAWN');}
 if(name==='d'){startMission(3);
   const pos=[[2,6],[0,5],[6,6],[8,7]];G.units.filter(x=>x.side==='player').forEach((x,i)=>{x.x=pos[i][0];x.y=pos[i][1];});
   G.bossPhase=3;const core=G.units.find(x=>x.kind==='core');core.hp=34;core.x=4;core.y=0;
   const cmd2=G.units.find(x=>x.kind==='commander');if(cmd2){cmd2.x=7;cmd2.y=1;}
   G.sel=G.units[0];G.mode='attack';G.hover={x:4,y:0};
   fx('beam',3,7,4,0,'#ffd166');fx('beam',8,8,4,0,'#37e0ff');fx('boom',4,0,4,0,'#ff3d7e');
   computeIntents();
   log('CORE EXPOSED: +4 damage taken. End it now.');
   banner('NEXUS CORE','PHASE 3 · CORE EXPOSED');}
 refresh();if(name==='b'){const eng=G.units[2],cmd=G.units.find(x=>x.kind==='commander');showHijackChoice(eng,cmd);}if(name==='a')updatePreview();
}
let last=performance.now();
function loop(now){const dt=Math.min(0.05,(now-last)/1000);last=now;G.time+=dt;
 for(const f of G.fx)f.t+=dt*1.6;G.fx=G.fx.filter(f=>f.t<1);
 for(const f of G.floaters)f.t+=dt;G.floaters=G.floaters.filter(f=>f.t<1.5);
 if(bannerT>0){bannerT-=dt;if(bannerT<=0)$('banner').innerHTML='';}
 draw(c,W,H);requestAnimationFrame(loop);}
startMission(0);refresh();
if(shot)stage(shot);
window.__game={G,startMission,refresh,stage};
requestAnimationFrame(loop);

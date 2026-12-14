// Game state, combat math, hijack/echo rules, enemy intent and AI.
import {SQUAD,FOES,MISSIONS} from './data.js';
export const G = {mission:0,turn:1,phase:'menu',units:[],tiles:[],sel:null,mode:'move',
 energy:3,energyMax:3,charge:3,relayMine:false,log:[],fx:[],floaters:[],echoes:[],lastPath:{},
 upgrades:{hp:0,dmg:0,energy:0,charge:0},bossPhase:1,over:null,hover:null,shake:0,time:0};
let uid=1;
export const key=(x,y)=>x+','+y;
export const inGrid=(x,y)=>x>=0&&y>=0&&x<9&&y<9;
export const tileAt=(x,y)=>G.tiles[y]&&G.tiles[y][x];
export const unitAt=(x,y)=>G.units.find(u=>u.hp>0&&u.x===x&&u.y===y);
export const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export function log(s){G.log.unshift(s);G.log=G.log.slice(0,5);}
export function floater(x,y,text,color){G.floaters.push({x,y,text,color,t:0});}
export function fx(kind,x,y,x2,y2,color){G.fx.push({kind,x,y,x2,y2,color,t:0});}

export function startMission(idx){
 const m=MISSIONS[idx];G.mission=idx;G.turn=1;G.phase='player';G.over=null;G.relayMine=false;
 G.energyMax=3+G.upgrades.energy;G.energy=G.energyMax;G.charge=3+2*G.upgrades.charge;
 G.echoes=[];G.fx=[];G.floaters=[];G.log=[];G.bossPhase=1;G.mode='move';
 G.tiles=m.grid.map((row,y)=>[...row].map((c,x)=>({x,y,c,
   cover:c==='l'?1:c==='H'?2:0,elev:c==='^'?1:0,block:c==='#'||c==='R',relay:c==='R',boom:c==='X'})));
 G.units=[];
 m.squad.forEach((p,i)=>{const s=SQUAD[i];G.units.push({uid:uid++,side:'player',kind:s.id,name:s.name,role:s.role,
   x:p[0],y:p[1],hp:s.hp+8*G.upgrades.hp,maxhp:s.hp+8*G.upgrades.hp,move:s.move,range:s.range,
   dmg:s.dmg+2*G.upgrades.dmg,color:s.color,accent:s.accent,abilities:s.abilities,moved:false,acted:false,
   shield:0,marked:0,facing:-1,anim:Math.random()*6});});
 m.foes.forEach(f=>{const s=FOES[f[0]];G.units.push({uid:uid++,side:'enemy',kind:f[0],name:s.name,role:f[0],
   x:f[1],y:f[2],hp:s.hp,maxhp:s.hp,move:s.move,range:s.range,dmg:s.dmg,color:s.color,
   moved:false,acted:false,jam:0,redirect:0,marked:0,facing:1,anim:Math.random()*6,intent:null});});
 G.sel=G.units[0];computeIntents();log(m.intro);
}
export function relayTile(){for(const r of G.tiles)for(const t of r)if(t.relay)return t;return null;}
export function networkLinks(){
 const links=[],cmd=G.units.find(u=>u.side==='enemy'&&u.kind==='commander'&&u.hp>0),relay=relayTile();
 for(const u of G.units){if(u.side!=='enemy'||u.hp<=0||u.kind==='core')continue;
   if(cmd&&u!==cmd)links.push({a:cmd,b:u,mine:u.jam>0||u.redirect>0});
   if(relay)links.push({a:{x:relay.x,y:relay.y},b:u,mine:G.relayMine});}
 return links;
}
export function reachable(u){
 const seen=new Map([[key(u.x,u.y),{x:u.x,y:u.y,cost:0,path:[] }]]),q=[seen.get(key(u.x,u.y))];
 while(q.length){const cur=q.shift();if(cur.cost>=u.move)continue;
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=cur.x+dx,y=cur.y+dy;if(!inGrid(x,y))continue;
   const t=tileAt(x,y),occ=unitAt(x,y);if(t.block||(occ&&occ!==u))continue;
   const k=key(x,y);if(seen.has(k))continue;
   const n={x,y,cost:cur.cost+1,path:[...cur.path,{x,y}]};seen.set(k,n);q.push(n);}}
 seen.delete(key(u.x,u.y));return seen;
}
export function los(a,b){
 let x=a.x,y=a.y;const dx=Math.abs(b.x-x),dy=Math.abs(b.y-y),sx=x<b.x?1:-1,sy=y<b.y?1:-1;let err=dx-dy;
 for(let i=0;i<24;i++){if(x===b.x&&y===b.y)return true;
  const e2=2*err;if(e2>-dy){err-=dy;x+=sx;}if(e2<dx){err+=dx;y+=sy;}
  if(!(x===b.x&&y===b.y)&&tileAt(x,y)&&tileAt(x,y).block)return false;}
 return true;
}
// Exact damage preview: cover, elevation, flank, mark, shield, commander buff.
export function previewDamage(att,def,bonus=0,ignoreCover=false){
 let dmg=att.dmg+bonus;const notes=[];
 const t=tileAt(def.x,def.y);
 if(!ignoreCover&&t.cover&&dist(att,def)>1){const red=t.cover===2?5:3;dmg-=red;notes.push((t.cover===2?'Heavy':'Light')+' cover -'+red);}
 if(tileAt(att.x,att.y).elev&&!t.elev){dmg+=2;notes.push('High ground +2');}
 const flank=att.side==='player'&&G.units.some(u=>u.side==='player'&&u.hp>0&&u!==att&&dist(u,def)===1);
 if(flank){dmg+=3;notes.push('Flanked +3');}
 if(def.marked>0){dmg+=4;notes.push('Probed +4');}
 if(att.side==='enemy'&&G.units.some(u=>u.side==='enemy'&&u.kind==='commander'&&u.hp>0&&u.jam<=0)&&att.kind!=='commander'){dmg+=2;notes.push('Commander link +2');}
 if(def.kind==='commander'&&G.units.some(u=>u.side==='enemy'&&u.kind==='sentinel'&&u.hp>0&&u.jam<=0)){dmg-=2;notes.push('Sentinel guard -2');}
 if(def.kind==='core'&&G.bossPhase===3){dmg+=4;notes.push('Core exposed +4');}
 if(def.shield>0){dmg=Math.ceil(dmg/2);notes.push('Shield Wall halves');}
 return {dmg:Math.max(1,dmg),notes};
}
export function dealDamage(att,def,amount,label=''){
 def.hp-=amount;floater(def.x,def.y,'-'+amount,def.side==='enemy'?'#ffe28a':'#ff9a8a');
 fx('hit',def.x,def.y,def.x,def.y,'#ffd166');G.shake=Math.max(G.shake,3);
 log((label||att.name)+' hits '+def.name+' for '+amount+'.');
 if(def.hp<=0){def.hp=0;floater(def.x,def.y,'DOWN','#ffffff');fx('boom',def.x,def.y,def.x,def.y,def.color);
  log(def.name+' is down.');}
 checkEnd();
}
export function explode(t){
 t.boom=false;t.c='.';fx('boom',t.x,t.y,t.x,t.y,'#ff9a3d');G.shake=8;log('Container detonates!');
 for(const u of[...G.units])if(u.hp>0&&Math.abs(u.x-t.x)+Math.abs(u.y-t.y)<=1)
   dealDamage({name:'EXPLOSION'},u,8,'Explosion');
}
export function checkEnd(){
 if(G.over)return;
 const foes=G.units.filter(u=>u.side==='enemy'&&u.hp>0),squad=G.units.filter(u=>u.side==='player'&&u.hp>0);
 const core=G.units.find(u=>u.kind==='core');
 if(!squad.length){G.over='defeat';G.phase='over';}
 else if(core&&core.hp<=0){G.over='campaign';G.phase='over';}
 else if(!foes.length||G.relayMine&&G.mission<3){G.over='victory';G.phase='over';}
}
export function computeIntents(){
 for(const e of G.units){if(e.side!=='enemy'||e.hp<=0)continue;
  if(e.jam>0){e.intent={text:'JAMMED — skips turn',target:null,dmg:0};continue;}
  if(e.redirect>0){const t=G.units.filter(u=>u.side==='enemy'&&u.hp>0&&u!==e)
      .sort((a,b)=>dist(e,a)-dist(e,b))[0];
    e.intent={text:'REDIRECTED → '+(t?t.name:'nothing'),target:t,dmg:t?previewDamage(e,t).dmg:0};continue;}
  const targets=[...G.units.filter(u=>u.side==='player'&&u.hp>0),
    ...G.echoes.map(ec=>({x:ec.x,y:ec.y,name:'ECHO',echo:true,hp:1,shield:0,marked:0,side:'player'}))];
  targets.sort((a,b)=>(dist(e,a)-dist(e,b))||((a.echo?0:1)-(b.echo?0:1)));
  const t=targets[0];if(!t){e.intent=null;continue;}
  if(e.kind==='artillery')e.intent={text:'Shells '+t.name+' area',target:t,dmg:e.dmg,area:{x:t.x,y:t.y}};
  else if(e.kind==='sentinel'&&G.units.some(u=>u.kind==='commander'&&u.hp>0))
    e.intent={text:'Guards COMMANDER, shoots '+t.name,target:t,dmg:previewDamage(e,t).dmg};
  else e.intent={text:'Targets '+t.name,target:t,dmg:previewDamage(e,t).dmg};
 }
}
function stepToward(e,t){
 for(let s=0;s<e.move;s++){const opts=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:e.x+dx,y:e.y+dy}))
   .filter(p=>inGrid(p.x,p.y)&&!tileAt(p.x,p.y).block&&!unitAt(p.x,p.y))
   .sort((a,b)=>Math.abs(a.x-t.x)+Math.abs(a.y-t.y)-Math.abs(b.x-t.x)-Math.abs(b.y-t.y));
  if(!opts.length)break;const best=opts[0];
  if(Math.abs(best.x-t.x)+Math.abs(best.y-t.y)>=Math.abs(e.x-t.x)+Math.abs(e.y-t.y))break;
  e.x=best.x;e.y=best.y;if(dist(e,t)<=e.range)break;}
}
export function enemyPhase(done){
 G.phase='enemy';let i=0;const foes=G.units.filter(u=>u.side==='enemy'&&u.hp>0);
 const next=()=>{if(G.over){done();return;}
  if(i>=foes.length){endEnemyPhase();done();return;}
  const e=foes[i++];if(e.hp<=0){next();return;}
  actEnemy(e);setTimeout(next,520);};
 setTimeout(next,450);
}
function actEnemy(e){
 if(e.jam>0){e.jam--;log(e.name+' is jammed and loses its turn.');return;}
 const intent=e.intent;if(!intent||!intent.target)return;
 let t=intent.target;
 if(e.redirect>0){e.redirect--;const real=G.units.find(u=>u.uid===(t.uid||-1));
   if(real&&real.hp>0&&dist(e,real)<=e.range+2){fx('beam',e.x,e.y,real.x,real.y,'#37e0ff');
     dealDamage(e,real,previewDamage(e,real).dmg,e.name+' (redirected)');}return;}
 const echo=G.echoes.find(ec=>ec.x===t.x&&ec.y===t.y);
 if(dist(e,t)>e.range)stepToward(e,t);
 if(e.kind==='artillery'){
   const cx=t.x,cy=t.y;fx('boom',cx,cy,cx,cy,'#ff3d7e');G.shake=6;log('ARTILLERY shells the marked area!');
   G.echoes=G.echoes.filter(ec=>Math.abs(ec.x-cx)+Math.abs(ec.y-cy)>1);
   for(const u of[...G.units])if(u.side==='player'&&u.hp>0&&Math.abs(u.x-cx)+Math.abs(u.y-cy)<=1)
     dealDamage(e,u,Math.max(1,e.dmg-(tileAt(u.x,u.y).cover?3:0)),'Artillery');
   return;}
 if(echo&&dist(e,t)<=e.range){G.echoes=G.echoes.filter(ec=>ec!==echo);
   floater(echo.x,echo.y,'ECHO SHATTERED','#aef4ff');fx('echo',echo.x,echo.y,echo.x,echo.y,'#7ee7ff');
   log(e.name+' destroys the Echo decoy.');return;}
 const real=G.units.find(u=>u.uid===(t.uid||-1));
 if(real&&real.hp>0&&dist(e,real)<=e.range&&los(e,real)){
   fx('beam',e.x,e.y,real.x,real.y,'#ff5a4e');
   dealDamage(e,real,previewDamage(e,real).dmg);}
}
function endEnemyPhase(){
 for(const e of G.echoes)e.turns--;G.echoes=G.echoes.filter(e=>e.turns>0);
 for(const u of G.units){u.moved=false;u.acted=false;if(u.shield>0)u.shield--;if(u.marked>0)u.marked--;}
 G.turn++;G.energy=G.energyMax;G.phase='player';G.mode='move';
 const core=G.units.find(u=>u.kind==='core'&&u.hp>0);
 if(core){const frac=core.hp/core.maxhp;const ph=frac>0.66?1:frac>0.33?2:3;
   if(ph!==G.bossPhase){G.bossPhase=ph;log(ph===2?'FRACTURE PROTOCOL: core pulses shockwaves!':'ZERO SIGNAL: core exposed, +damage taken!');
     if(ph===2)for(const u of G.units)if(u.side==='player'&&u.hp>0)dealDamage(core,u,4,'Fracture pulse');}}
 computeIntents();log('Turn '+G.turn+' — your move, Sentinel-09.');
}
export function hijackTargets(u){return G.units.filter(e=>e.side==='enemy'&&e.hp>0&&e.kind!=='core'&&dist(u,e)<=5);}

import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,LEVELS,DIFFICULTIES,SAVE_VERSION,loadLevel,wall,visible,flowField} from './game.js';

const dirs=[[1,0],[-1,0],[0,1],[0,-1]], dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const advance=(g,n,input={})=>{for(let i=0;i<n;i++)g.tick(1/60,input);};
const play=(difficulty='normal')=>{const g=new Game();g.setDifficulty(difficulty);g.start();return g;};
const at=(g,id)=>{const o=g.entities.find(e=>e.id===id||e.type===id);Object.assign(g.player,{x:o.x,y:o.y});return o;};

test('maps closed; landmark and safe route to all objectives after gates rise',()=>{
 for(let i=0;i<LEVELS.length;i++){
   const {map,spawn,entities}=loadLevel(i),w=map[0].length;
   assert.ok(map.every(r=>r.length===w&&r[0]==='#'&&r.at(-1)==='#'));
   assert.ok(map[0].split('').every(c=>c==='#'));assert.ok(map.at(-1).split('').every(c=>c==='#'));
   const open=map.map(r=>r.replaceAll('D','.').replaceAll('~','#'));
   const f=flowField(open,spawn.x,spawn.y),locked=flowField(map,spawn.x,spawn.y);
   for(const e of entities){assert.ok(f[(e.y|0)*w+(e.x|0)]>=0,e.type+' in '+i);}
   const exit=entities.find(e=>e.type==='exit');assert.equal(locked[(exit.y|0)*w+(exit.x|0)],-1);
 }
});

test('frontier gates, key, pump, floor and rescued drone visibly change once',()=>{
 const g=play(),events=[];g.onEvent=n=>events.push(n);const rev=g.mapRevision;
 at(g,'crank');assert.equal(g.interact(),false);at(g,'shelter-power');assert.ok(g.interact());at(g,'crank'); assert.ok(g.interact()); assert.equal(g.cores,2); assert.ok(!g.map.some(r=>r.includes('D')));assert.ok(g.mapRevision>rev);
 assert.equal(g.interact(),false); at(g,'exit');assert.ok(g.interact());assert.equal(g.stage,2);
 at(g,'route-clue');assert.ok(g.interact());at(g,'route-b');assert.ok(g.interact());at(g,'exit');assert.ok(g.interact());assert.equal(g.stage,3);
 at(g,'pump');assert.equal(g.interact(),false);assert.ok(g.map.some(r=>r.includes('~')));
 at(g,'fuse');assert.ok(g.interact());assert.ok(g.hasFuse);at(g,'pump');assert.ok(g.interact());
 assert.ok(!g.map.some(r=>/[~D]/.test(r)));assert.equal(g.cores,2);at(g,'rescue');assert.ok(g.interact());assert.ok(g.rescued);
 assert.equal(events.filter(n=>n==='door').length,4);assert.equal(events.filter(n=>n==='core').length,7);
});

test('pause/restart, steps, bounded pitch, sprint, pickups and collision',()=>{
 const g=play(),events=[];g.onEvent=n=>events.push(n);
 advance(g,18,{forward:1,pitch:.35,sprint:true});assert.equal(g.player.pitch,.5);assert.ok(g.player.x>3.8);assert.ok(events.includes('step'));
 g.pause();const time=g.time;advance(g,40,{forward:1});assert.equal(g.time,time);assert.equal(g.dash(),false);
 g.resume();g.player.angle=Math.PI;assert.equal(g.dash(),false);advance(g,120,{forward:1,pitch:-1});
 assert.ok(g.player.x>=1.2);assert.ok(!wall(g.map,g.player.x,g.player.y));assert.equal(g.player.pitch,-.5);
 at(g,'med');g.player.hp=45;g.tick(.01);assert.equal(g.player.hp,79);
 g.hurt(100);assert.equal(g.status,'dead');assert.equal(g.interact(),false);g.restart();assert.equal(g.elapsed,0);assert.equal(g.player.hp,100);
});

test('logs reusable without score farming; crates break on focused pulse; closed doors obstruct line of sight',()=>{
 const g=play();at(g,'log');assert.ok(g.interact());const score=g.score;assert.ok(g.interact());assert.equal(g.score,score);
 const c=g.entities.find(e=>e.type==='crate');g.player.x=c.x-2;g.player.y=c.y;g.player.angle=0;
 assert.ok(g.pulse());assert.equal(c.alive,false);assert.equal(g.pulse(),false);
 assert.ok(!visible(g.map,21.4,9.5,23.2,9.5));at(g,'shelter-power');assert.ok(g.interact());at(g,'crank');g.interact();assert.ok(visible(g.map,21.4,9.5,23.2,9.5));
});

test('watcher windup warns, evasion avoids damage; exposed operator takes damage',()=>{
 const g=play(),events=[];g.setup(3);g.onEvent=n=>events.push(n);
 for(const e of g.actors)if(e.type!=='warden')e.alive=false;
 const e=g.actors.find(e=>e.type==='warden');Object.assign(g.player,{x:8.5,y:3.5});
 Object.assign(e,{x:10.5,y:3.5,cooldown:0});g.tick(1/60);assert.ok(e.charge>0);assert.ok(events.includes('charge'));
 advance(g,53,{strafe:1});assert.equal(g.player.hp,100);
 assert.equal(e.anim,'attack');advance(g,32);
 Object.assign(g.player,{x:8.5,y:3.5});Object.assign(e,{x:10.5,y:3.5,cooldown:0,sense:0});
 advance(g,57);assert.equal(g.player.hp,80);assert.ok(events.includes('enemy-attack'));
});

test('cannot evacuate early, reserve actually shortens arrival and works only once',()=>{
 const g=play();g.setup(5);g.carrier.alive=false;for(const e of g.actors)e.alive=false;at(g,'exit');assert.equal(g.interact(),false);at(g,'boost');assert.equal(g.interact(),false);
 at(g,'beacon');assert.equal(g.interact(),false);at(g,'traction');assert.ok(g.interact());at(g,'beacon');assert.ok(g.interact());const old=g.hold;at(g,'boost');assert.ok(g.interact());assert.ok(g.hold<old/2);assert.equal(g.interact(),false);
 advance(g,435);assert.equal(g.cores,3);assert.ok(!g.map.some(r=>r.includes('D')));at(g,'exit');assert.ok(g.interact());assert.equal(g.stage,6);
});

// Bot uses ONLY movement, aim, pulse and interaction after spawn. Active enemies, hazards and energy limits stay enabled.
function run(useBoost,step=1/60,difficulty='normal'){
 const g=play(difficulty),events=[];g.onEvent=n=>events.push(n);
 let frame=0,route=null,key='',previousStage=1;
 for(;frame<360/step&&g.status==='playing';frame++){
   const p=g.player,w=g.map[0].length;
   const waiting=(g.stage===5&&g.cores===2&&(!useBoost||g.entities.find(e=>e.id==='boost').active))||(g.stage===6&&g.cores===2);
   let target=waiting?null:g.waypoint;
   if(target?.type==='exit'&&g.security){
     target=g.actors.filter(e=>e.alive&&e.spawnFromCarrier).sort((a,b)=>dist(a,p)-dist(b,p))[0]||null;
   }
   if(target&&g.nearest()===target&&!(target.type==='exit'&&g.security)){g.interact();continue;}
   if(g.stage!==previousStage){previousStage=g.stage;key='';}
   let tx=p.x,ty=p.y;
   if(target){
     const stamp=g.mapRevision+':'+target.x+':'+target.y;
     if(stamp!==key){route=flowField(g.map,target.x,target.y);key=stamp;}
     const x=p.x|0,y=p.y|0,cost=route[y*w+x];tx=x+.5;ty=y+.5;
     assert.ok(cost>=0,'waypoint blocked '+g.objective);
     if(cost>0)for(const [dx,dy] of dirs){
       if(route[(y+dy)*w+x+dx]!==cost-1)continue;
       if((dx&&Math.abs(ty-p.y)>.13)||(dy&&Math.abs(tx-p.x)>.13))continue;
       tx+=dx;ty+=dy;break;
     }
   }
   // The campaign bot demonstrates the arcade danger markers rather than tanking all damage.
   const danger=g.actors.find(e=>e.alive&&e.charge>0&&e.charge<.40&&Math.hypot(p.x-e.aimX,p.y-e.aimY)<1.4);
   if(danger){
     const away=Math.atan2(p.y-danger.y,p.x-danger.x),opts=[away+Math.PI/2,away-Math.PI/2,away];
     const dodge=opts.find(a=>!wall(g.map,p.x+Math.cos(a)*1.6,p.y+Math.sin(a)*1.6));
     if(dodge!==undefined){tx=p.x+Math.cos(dodge)*1.6;ty=p.y+Math.sin(dodge)*1.6;}
   }
   const dir=Math.atan2(ty-p.y,tx-p.x);
   const enemy=g.actors.filter(e=>e.alive&&dist(e,p)<6.8&&visible(g.map,p.x,p.y,e.x,e.y)).sort((a,b)=>dist(a,p)-dist(b,p))[0];
   const aim=enemy?Math.atan2(enemy.y-p.y,enemy.x-p.x):dir;
   const delta=Math.atan2(Math.sin(aim-p.angle),Math.cos(aim-p.angle));
   const look=Math.max(-.75,Math.min(.75,delta));if(enemy&&Math.abs(delta)<.17){
     if(g.ammo===0&&g.reserve===0){const next=Object.keys(g.loadout).find(id=>g.loadout[id].owned&&(g.loadout[id].ammo+g.loadout[id].reserve)>0);if(next)g.selectWeapon(next);}
     g.pulse();
   }
   const theta=dir-(p.angle+look),mag=(target||danger)?Math.min(1,Math.hypot(tx-p.x,ty-p.y)/(4*step)):0;
   g.tick(step,{forward:Math.cos(theta)*mag,strafe:Math.sin(theta)*mag,look,sprint:p.energy>26});
   assert.ok(!wall(g.map,p.x,p.y));assert.ok(p.energy>=0);
 }
 assert.equal(g.status,'victory','failed at '+g.stage+' '+g.objective+' '+g.player.x+','+g.player.y+' HP '+g.player.hp);
 assert.equal(g.stagesCleared,6);assert.equal(events.filter(n=>n==='door').length,8);assert.ok(events.includes('enemy-alert'));assert.ok(g.loadout.carbine.owned);assert.ok(events.filter(e=>e==='reinforcement').length>=2);assert.ok(events.includes('blackout'));assert.ok(events.includes('power-restore'));assert.ok(events.includes('anomaly-warning'));assert.ok(events.includes('anomaly-pulse'));assert.ok(events.includes('machinery'));
}
test('entire campaign survives at 60Hz, no optional power assist',()=>run(false));
test('entire campaign survives at 30Hz with optional power assist',()=>run(true,1/30));
test('full campaign on story difficulty',()=>run(true,1/60,'easy'));
test('full campaign on survival difficulty',()=>run(true,1/60,'hard'));


test('weapon and effects: immediate response, kick, recover, ready, bounded lifetime',()=>{
 const g=play(),p=g.player;
 for(const e of g.actors)e.alive=false;
 g.player.angle=0;assert.equal(p.tool.ready,true);
 assert.ok(g.pulse());assert.equal(p.tool.state,'pulse');assert.equal(p.tool.kick,1);assert.equal(p.tool.ready,false);
 let f=g.effects.find(e=>e.type==='pulse');assert.ok(f&&f.tx>f.x&&f.progress===0);
 advance(g,9);assert.equal(p.tool.state,'recover');assert.ok(p.tool.kick<1&&p.tool.kick>0);assert.ok(p.tool.heat>0);
 advance(g,24);assert.equal(p.tool.state,'idle');assert.equal(p.tool.ready,true);assert.equal(g.effects.length,0);
 const initial=p.stride;advance(g,13,{forward:1,strafe:.3,turn:.25});assert.notEqual(p.stride,initial);assert.ok(p.turn>0&&p.strafe>0);
 assert.equal(g.dash(),false);advance(g,24);assert.equal(p.tool.state,'idle');
 at(g,'log');assert.ok(g.interact());assert.equal(p.tool.state,'interact');advance(g,30);assert.equal(p.tool.state,'idle');
});
test('hostile locomotion, attack state, stagger and dissolve are persistent, not single-frame',()=>{
 const g=play(),e=g.actors.find(o=>o.type==='shade'),p=g.player;
 Object.assign(e,{x:6.5,y:7.5,cooldown:9,sense:0});Object.assign(p,{x:2.5,y:7.5,angle:0});
 const x=e.x;advance(g,30);assert.ok(e.x<x);assert.ok(e.travel>.5);assert.ok(e.moving>.2);assert.ok(Math.abs(e.yaw)>1);
 assert.ok(g.pulse());assert.equal(e.alive,true);advance(g,15);assert.ok(g.pulse());assert.equal(e.alive,false);assert.equal(e.anim,'dissolve');assert.equal(e.deadAt,g.time);
 advance(g,12);assert.ok(e.dissolve>0&&e.dissolve<1);assert.ok(g.effects.some(f=>f.type==='dissolve'));
 advance(g,45);assert.equal(e.dissolve,1);assert.ok(!g.effects.some(f=>f.type==='dissolve'));
 g.setup(3,g.player);
 const w=g.actors.find(o=>o.type==='warden');
 Object.assign(g.player,{x:8.5,y:4.5,angle:0});Object.assign(w,{x:10.5,y:4.5,cooldown:0,sense:0});
 advance(g,4);assert.equal(w.anim,'charge');assert.ok(w.animProgress>0);
 const aimX=w.aimX,aimY=w.aimY;assert.ok(g.pulse());assert.equal(w.alive,true);assert.equal(w.anim,'hurt');assert.equal(w.charge,0);
 advance(g,12);assert.equal(w.anim,'hurt');assert.ok(w.animTime>.1&&w.animProgress<1);assert.ok(w.x>aimX);
 advance(g,18);assert.notEqual(w.anim,'hurt');assert.ok(g.player.hp===100&&aimY===4.5);
});

test('two weapon types only, unlocks, counted ammo, reload, switch and persistence',()=>{
 const g=play(),events=[];g.onEvent=(name,detail)=>events.push({name,detail});
 assert.deepEqual(Object.keys(g.loadout),['pistol','carbine']);
 for(let i=0;i<LEVELS.length;i++)for(const e of loadLevel(i).entities)if(e.weaponId)assert.ok(['pistol','carbine'].includes(e.weaponId));
 assert.equal(g.weaponId,'pistol');assert.equal(g.player.weapon,'pistol');assert.equal(g.ammo,10);assert.equal(g.reserve,30);
 assert.equal(g.selectWeapon('carbine'),false);assert.equal(g.selectWeapon('pulse'),false);assert.equal(g.selectWeapon('scattergun'),false);assert.equal(g.selectWeapon('__proto__'),false);
 assert.ok(g.pulse());assert.equal(g.ammo,9);assert.equal(g.pulse(),false);assert.equal(g.ammo,9);
 assert.ok(g.reload());assert.equal(g.player.tool.state,'reload');assert.equal(g.pulse(),false);
 advance(g,18);assert.ok(g.player.tool.progress>0&&g.reloadTime>0);advance(g,50);assert.equal(g.ammo,10);assert.equal(g.reserve,29);
 const gear=g.entities.find(e=>e.type==='weapon');Object.assign(g.player,{x:gear.x,y:gear.y});g.tick(.01);
 assert.equal(gear.alive,false);assert.equal(g.reserve,39);
 at(g,'shelter-power');g.interact();at(g,'crank');g.interact();at(g,'exit');g.interact();at(g,'route-clue');g.interact();at(g,'route-b');g.interact();at(g,'exit');g.interact();
 assert.equal(g.weaponId,'pistol');assert.equal(g.ammo,10);assert.equal(g.reserve,39);
 const carbine=g.entities.find(e=>e.type==='weapon');Object.assign(g.player,{x:carbine.x,y:carbine.y});g.tick(.01);
 assert.equal(g.weaponId,'carbine');assert.equal(g.ammo,20);
 const supply=g.entities.find(e=>e.type==='ammo'&&e.weaponId==='carbine');Object.assign(g.player,{x:supply.x,y:supply.y});g.tick(.01);
 assert.equal(g.reserve,85);assert.equal(supply.alive,false);
 const slot=g.loadout.carbine;slot.ammo=0;g.pulseCooldown=0;assert.equal(g.pulse(),false);assert.ok(g.reloadTime>0);
 advance(g,15);assert.ok(g.selectWeapon('pistol'));assert.equal(g.reloadTime,0);assert.equal(slot.ammo,0);assert.equal(slot.reserve,85);
 assert.ok(g.cycleWeapon());assert.equal(g.weaponId,'carbine');g.pulseCooldown=0;assert.equal(g.pulse(),false);
 advance(g,92);assert.equal(g.ammo,20);assert.equal(g.reserve,65);
 slot.ammo=0;slot.reserve=0;assert.equal(g.pulse(),false);assert.ok(events.some(e=>e.name==='dry'));
 assert.ok(events.some(e=>e.name==='reload-complete'));assert.ok(events.some(e=>e.name==='weapon-pickup'));
 g.restart();assert.equal(g.weaponId,'pistol');assert.equal(g.loadout.carbine.owned,false);assert.equal(g.ammo,10);
});
test('only actual sprint movement consumes stamina; exhaustion requires recovery and release',()=>{
 const g=play();for(const e of g.actors)e.alive=false;const p=g.player;
 assert.equal(p.energy,100);assert.ok(g.pulse());assert.equal(p.energy,100);assert.ok(g.reload());
 advance(g,45,{sprint:true});assert.equal(p.energy,100);assert.equal(p.sprinting,false);
 advance(g,18,{forward:1});assert.equal(p.energy,100);
 p.energy=3;advance(g,20,{forward:1,sprint:true});assert.equal(p.sprintBlocked,true);assert.equal(p.sprinting,false);
 const low=p.energy;assert.ok(low>0&&low<26);advance(g,110,{sprint:true});assert.ok(p.energy>26);assert.equal(p.sprintBlocked,true);
 advance(g,1);assert.equal(p.sprintBlocked,false);Object.assign(p,{x:3.5,y:7.5,angle:0});
 const energy=p.energy;advance(g,12,{forward:1,sprint:true});assert.ok(p.energy<energy);assert.ok(p.sprinting);
 advance(g,15);assert.equal(p.sprinting,false);assert.ok(p.energy>energy-4);
 const before=p.energy;assert.equal(g.dash(),false);assert.equal(p.energy,before);
 // Standing against a wall cannot waste stamina.
 Object.assign(p,{x:1.21,y:7.5,angle:Math.PI,energy:50});advance(g,18,{forward:1,sprint:true});
 assert.ok(p.energy>=50);assert.equal(p.sprinting,false);
});
test('encounter ramp has more distinct enemies without spawn traps; heavy enemies resist repeated light hits',()=>{
 const g=play();
 for(let i=0;i<LEVELS.length;i++){
   const {map,entities,spawn}=loadLevel(i),foes=entities.filter(e=>g.isHostile(e));
   assert.ok(foes.length>=[5,5,6,6,8,7][i]);
   assert.ok(foes.every(e=>!wall(map,e.x,e.y)));
   assert.ok(foes.every(e=>dist(e,spawn)>5));
 }
 g.setup(5);for(const e of g.actors)if(e.type!=='boss')e.alive=false;
 const b=g.actors.find(e=>e.type==='boss');
 Object.assign(g.player,{x:3.5,y:9.5,angle:0});Object.assign(b,{x:6.5,y:9.5,cooldown:0,sense:0});
 advance(g,9);assert.equal(b.anim,'charge');const old=b.hp;assert.ok(g.pulse());assert.ok(b.hp<old&&b.alive);assert.ok(b.charge>0);
 // Continuous light pressure does not cancel the marked attack.
 advance(g,16);assert.ok(g.pulse());assert.ok(b.charge>0);advance(g,56);assert.ok(b.attacks>0);
});

test('carrier spots operator immediately, telegraphs finite arrival, spawns exactly one wave and locks extraction',()=>{
 const g=play(),events=[];g.onEvent=(event,detail)=>events.push({event,detail});
 for(const e of g.actors)e.alive=false;
 const c=g.carrier;
 Object.assign(g.player,{x:c.x-5,y:c.y,angle:0});
 g.tick(1/60);
 assert.equal(c.flightState,'alert');assert.equal(g.alarm.state,'alert');assert.ok(g.security>0);assert.ok(events.some(o=>o.event==='alarm'));
 advance(g,95);assert.equal(c.flightState,'arrive');assert.ok(c.altitude>0);assert.equal(g.alarm.spawned,0);
 advance(g,95);assert.equal(g.alarm.waves,1);assert.equal(g.alarm.spawned,2);assert.equal(c.flightState,'drop');
 const rein=g.actors.filter(e=>e.spawnFromCarrier);
 assert.equal(rein.length,2);assert.ok(rein.every(e=>e.spawnHeight>0&&e.weaponVariant!==undefined&&!wall(g.map,e.x,e.y)));
 at(g,'shelter-power');assert.ok(g.interact());at(g,'crank');assert.ok(g.interact());at(g,'exit');assert.equal(g.interact(),false);
 advance(g,150);assert.equal(g.alarm.waves,1);assert.equal(g.alarm.state,'departed');
 assert.ok(rein.every(e=>e.spawnHeight===0));assert.equal(g.security,2);
 for(const e of rein)e.alive=false;
 assert.equal(g.security,0);at(g,'exit');assert.ok(g.interact());assert.equal(g.stage,2);
});
test('transport can be disabled before wave; no phantom security requirement',()=>{
 const g=play(),events=[];g.onEvent=(event,detail)=>events.push({event,detail});
 for(const e of g.actors)e.alive=false;
 const c=g.carrier;Object.assign(g.player,{x:c.x-3,y:c.y,angle:0});
 g.tick(.01);assert.equal(c.flightState,'alert');
 for(let i=0;i<3;i++){
   g.player.angle=Math.atan2(c.y-g.player.y,c.x-g.player.x);
   assert.ok(g.pulse());advance(g,16);
 }
 assert.equal(c.flightState,'disabled');assert.equal(g.security,0);assert.equal(c.alive,false);advance(g,240);
 assert.equal(g.alarm.waves,0);assert.ok(events.some(o=>o.event==='carrier-disabled'));assert.equal(events.some(o=>o.event==='reinforcement'),false);
});

test('shelter blackout triggers once, restoration visibly persists, machinery gates obey the story',()=>{
 const g=play(),events=[];g.onEvent=(name,detail)=>events.push({name,detail});
 for(const e of g.actors)e.alive=false;g.carrier.alive=false;
 assert.equal(g.environment.stageTag,'shelter');assert.equal(g.environment.blackout,false);
 advance(g,30,{forward:1,sprint:true});advance(g,2);
 assert.equal(g.environment.blackout,true);assert.ok(g.environment.power<.3);
 assert.equal(events.filter(e=>e.name==='blackout').length,1);
 at(g,'crank');assert.equal(g.interact(),false);assert.ok(g.map.some(r=>r.includes('D')));
 at(g,'shelter-power');assert.ok(g.interact());assert.equal(g.environment.blackout,false);assert.equal(g.environment.power,1);
 at(g,'crank');assert.ok(g.interact());assert.ok(!g.map.some(r=>r.includes('D')));
 assert.ok(g.environment.machinery>0);advance(g,150);
 assert.equal(events.filter(e=>e.name==='blackout').length,1);assert.equal(events.filter(e=>e.name==='power-restore').length,1);
 assert.ok(events.some(e=>e.name==='machinery'&&e.detail.phase==='gate'));
});
test('anomaly telegraphs before ambient surge, synchronized hazards and no invisible damage',()=>{
 for(const stage of [3,4,5,6]){
   const g=play(),events=[];g.setup(stage);g.onEvent=e=>events.push(e);g.carrier.alive=false;
   for(const e of g.actors)e.alive=false;
   const hazard=g.entities.find(e=>e.type==='hazard');Object.assign(g.player,{x:hazard.x,y:hazard.y});
   const hp=g.player.hp;let warned=false,active=false;
   for(let i=0;i<600;i++){
     g.tick(1/60);
     if(g.environment.anomalyPhase==='warning'){warned=true;assert.ok(hazard.charge>0);assert.equal(hazard.active,false);}
     if(g.environment.anomalyPhase==='active'){active=true;assert.ok(warned&&hazard.active);assert.ok(g.environment.power<.4);}
   }
   assert.ok(warned&&active);assert.equal(g.player.hp,hp);assert.ok(events.indexOf('anomaly-warning')<events.indexOf('anomaly-pulse'));
   assert.equal(g.environment.anomalyPhase,'idle');
 }
});
test('checkpoint restores stage entrance, resources, timer and score without farming prior run',()=>{
 const g=play();at(g,'shelter-power');assert.ok(g.interact());at(g,'crank');assert.ok(g.interact());
 advance(g,3);g.carrier.alive=false;at(g,'exit');
 // No pending encounter before this isolated checkpoint test.
 g.alarm.state='disabled';assert.ok(g.interact());at(g,'route-clue');assert.ok(g.interact());at(g,'route-b');assert.ok(g.interact());at(g,'exit');assert.ok(g.interact());assert.equal(g.checkpoint.stage,3);assert.equal(g.status,'playing');
 const baseline=JSON.stringify(g.loadout),score=g.score,time=g.elapsed,hp=g.player.hp,cp=g.checkpoint;
 at(g,'weapon');g.tick(.01);assert.equal(g.weaponId,'carbine');assert.ok(g.loadout.carbine.owned);
 at(g,'log');assert.ok(g.interact());advance(g,25);assert.ok(g.score>score&&g.elapsed>time);
 g.hurt(100);assert.equal(g.status,'dead');assert.ok(g.restartCheckpoint());
 assert.equal(g.stage,3);assert.equal(g.checkpoint.stageName,cp.stageName);assert.equal(g.player.hp,hp);
 assert.equal(g.score,score);assert.equal(g.elapsed,time);assert.equal(JSON.stringify(g.loadout),baseline);
 assert.equal(g.weaponId,'pistol');assert.equal(g.cores,0);assert.ok(g.entities.find(e=>e.type==='weapon').alive);
 assert.equal(g.alarm.state,'patrol');assert.equal(g.environment.anomalyPhase,'idle');
 g.restart();assert.equal(g.checkpoint.stage,1);assert.equal(g.elapsed,0);
});

test('clue-driven transit panels: no guessing lock, both wrong choices retryable, correct route changes geometry',()=>{
 const g=play(),events=[];g.setup(2);g.carrier.alive=false;for(const e of g.actors)e.alive=false;g.onEvent=n=>events.push(n);
 assert.equal(g.visualStage,1);assert.equal(g.environment.stageTag,'redline');
 at(g,'route-b');assert.equal(g.interact(),false);assert.equal(g.cores,0);
 at(g,'route-clue');assert.ok(g.interact());const score=g.score;assert.equal(g.cores,1);assert.ok(g.routeClue);
 assert.ok(g.interact());assert.equal(g.cores,1);assert.equal(g.score,score);
 for(const id of ['route-a','route-c']){at(g,id);assert.equal(g.interact(),false);assert.equal(g.cores,1);assert.ok(g.map.some(r=>r.includes('D')));}
 at(g,'route-b');assert.ok(g.interact());assert.equal(g.cores,2);assert.ok(!g.map.some(r=>r.includes('D')));
 assert.equal(events.filter(x=>x==='route-clue').length,1);assert.equal(events.filter(x=>x==='route-wrong').length,2);assert.equal(events.filter(x=>x==='route-correct').length,1);
 at(g,'exit');assert.ok(g.interact());assert.equal(g.stage,3);
});
test('echo archives can be collected in either order; revisiting cannot increment; stabilizer opens both paths',()=>{
 for(const order of [['record-a','record-b'],['record-b','record-a']]){
   const g=play();g.setup(4);g.carrier.alive=false;for(const e of g.actors)e.alive=false;
   assert.equal(g.visualStage,2);assert.equal(g.environment.stageTag,'echo');
   at(g,'stabilizer');assert.equal(g.interact(),false);
   at(g,order[0]);assert.ok(g.interact());const score=g.score;assert.equal(g.cores,1);
   assert.ok(g.interact());assert.equal(g.cores,1);assert.equal(g.score,score);
   at(g,'stabilizer');assert.equal(g.interact(),false);assert.equal(g.map[10][11],'D');
   at(g,order[1]);assert.ok(g.interact());assert.equal(g.records.length,2);assert.equal(g.cores,2);
   at(g,'stabilizer');assert.ok(g.interact());assert.equal(g.cores,3);assert.equal(g.map[10][11],'.');assert.equal(g.map[10][24],'.');
   at(g,'exit');assert.ok(g.interact());assert.equal(g.stage,5);
 }
});
test('final transmission + automatic shelter entry + finite wait, explicit victory only after exit',()=>{
 const g=play(),events=[];g.setup(6);g.carrier.alive=false;for(const e of g.actors)e.alive=false;g.onEvent=n=>events.push(n);
 assert.equal(g.visualStage,3);assert.equal(g.totalStages,6);assert.equal(g.environment.stageTag,'terminus');
 at(g,'exit');assert.equal(g.interact(),false);at(g,'final-shelter');assert.equal(g.interact(),false);assert.equal(g.hold,0);
 at(g,'transmit');assert.ok(g.interact());assert.equal(g.cores,1);assert.equal(g.hold,0);
 const e=at(g,'final-shelter');Object.assign(g.player,{x:e.x-.85,y:e.y});g.tick(.01);assert.equal(g.cores,2);assert.ok(g.hold>9.8);
 at(g,'exit');assert.equal(g.interact(),false);advance(g,620);assert.equal(g.cores,3);assert.equal(g.status,'playing');
 assert.ok(events.includes('archive-transmit')&&events.includes('shelter-enter'));assert.ok(g.interact());assert.equal(g.status,'victory');assert.equal(g.exportSave(),null);
});
test('difficulty rules scale only bounded arcade stats; presets persist and cannot change mid-chapter',()=>{
 const damage=[],reserve=[],wave=[];
 for(const difficulty of ['easy','normal','hard']){
   const g=play(difficulty);assert.equal(g.difficulty,difficulty);assert.equal(g.setDifficulty('normal'),false);
   reserve.push(g.reserve);g.setup(3);for(const e of g.actors)if(e.type!=='warden')e.alive=false;g.carrier.alive=false;
   const w=g.actors.find(e=>e.type==='warden');Object.assign(g.player,{x:8.5,y:3.5});Object.assign(w,{x:10.5,y:3.5,cooldown:0,sense:0});
   advance(g,75);damage.push(100-g.player.hp);wave.push(DIFFICULTIES[difficulty].wave);
 }
 assert.ok(damage[0]<damage[1]&&damage[1]<damage[2]);assert.ok(reserve[0]>reserve[1]&&reserve[1]>reserve[2]);assert.ok(wave[0]<=wave[1]&&wave[1]<=wave[2]);
});
test('checkpoint JSON export/import validates schema, versions, bounds, resource consistency and does not mutate on failure',()=>{
 const g=play('hard');assert.equal(new Game().exportSave(),null);
 at(g,'shelter-power');assert.ok(g.interact());at(g,'crank');assert.ok(g.interact());at(g,'exit');assert.ok(g.interact());
 at(g,'route-clue');g.interact();at(g,'route-b');g.interact();at(g,'exit');g.interact();
 assert.equal(g.stage,3);const original=g.exportSave();assert.equal(original.version,SAVE_VERSION);assert.equal(original.chapter,3);
 assert.equal(original.difficulty,'hard');assert.equal(original.stagesCleared,2);
 const data=JSON.stringify(original),fresh=new Game(),events=[];fresh.onEvent=(n,d)=>events.push({n,d});
 assert.ok(fresh.importSave(data));assert.equal(fresh.status,'playing');assert.equal(fresh.stage,3);assert.equal(fresh.difficulty,'hard');
 assert.equal(JSON.stringify(fresh.exportSave()),data);assert.ok(events.some(e=>e.n==='checkpoint'&&e.d.imported===true));
 original.loadout.pistol.reserve=0;assert.notEqual(fresh.exportSave().loadout.pistol.reserve,0);
 const invalid=[
   null,'whatever','{}',' '.repeat(17000),{...JSON.parse(data),version:2},{...JSON.parse(data),chapter:7},
   {...JSON.parse(data),chapter:0},{...JSON.parse(data),difficulty:'impossible'},
   {...JSON.parse(data),stagesCleared:0},{...JSON.parse(data),score:-1},{...JSON.parse(data),score:1.3},
   {...JSON.parse(data),hp:0},{...JSON.parse(data),elapsed:Infinity},{...JSON.parse(data),weaponId:'carbine'},
   {...JSON.parse(data),arbitrary:'x'}
 ];
 const edits=[s=>s.loadout.pistol.owned=false,s=>s.loadout.pistol.ammo=11,s=>s.loadout.pistol.reserve=-1,s=>s.loadout.pistol.reserve=151,s=>s.loadout.carbine.ammo=1,s=>delete s.loadout.carbine,s=>s.loadout.pistol.extra=true];
 for(const edit of edits){const c=JSON.parse(data);edit(c);invalid.push(c);}
 for(const bad of invalid){assert.equal(fresh.importSave(bad),false);assert.equal(JSON.stringify(fresh.exportSave()),data);assert.equal(fresh.stage,3);}
 fresh.player.hp=0;fresh.status='dead';assert.ok(fresh.restartCheckpoint());assert.equal(fresh.player.hp,JSON.parse(data).hp);assert.equal(fresh.cores,0);
});
test('every chapter reinforcement pad is reachable, finite and does not trap the player behind a locked door',()=>{
 for(let i=1;i<=LEVELS.length;i++){
   const g=play();g.setup(i);for(const e of g.actors)e.alive=false;
   const c=g.carrier;Object.assign(g.player,{x:c.x-5,y:c.y});g.tick(.02);
   assert.equal(c.flightState,'alert','chapter '+i);advance(g,245);
   assert.equal(g.alarm.waves,1);const spawned=g.actors.filter(e=>e.spawnFromCarrier),w=g.map[0].length;
   const route=flowField(g.map,g.player.x,g.player.y);
   assert.ok(spawned.length>=2&&spawned.length<=3);
   assert.ok(spawned.every(e=>!wall(g.map,e.x,e.y)&&route[(e.y|0)*w+(e.x|0)]>=0),'chapter '+i);
 }
});

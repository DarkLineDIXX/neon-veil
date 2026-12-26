import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,LEVELS,loadLevel,wall,visible,flowField} from './game.js';

const dirs=[[1,0],[-1,0],[0,1],[0,-1]], dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const advance=(g,n,input={})=>{for(let i=0;i<n;i++)g.tick(1/60,input);};
const play=()=>{const g=new Game();g.start();return g;};
const at=(g,id)=>{const o=g.entities.find(e=>e.id===id||e.type===id);Object.assign(g.player,{x:o.x,y:o.y});return o;};

test('maps closed; landmark and safe route to all objectives after gates rise',()=>{
 for(let i=0;i<LEVELS.length;i++){
   const {map,spawn,entities}=loadLevel(i),w=map[0].length;
   assert.ok(map.every(r=>r.length===w&&r[0]==='#'&&r.at(-1)==='#'));
   assert.ok(map[0].split('').every(c=>c==='#'));assert.ok(map.at(-1).split('').every(c=>c==='#'));
   const open=map.map(r=>r.replaceAll('D','.').replaceAll('~','#'));
   const f=flowField(open,spawn.x,spawn.y),locked=flowField(map,spawn.x,spawn.y);
   for(const e of entities){if(e.type==='warden')continue;assert.ok(f[(e.y|0)*w+(e.x|0)]>=0,e.type+' in '+i);}
   const exit=entities.find(e=>e.type==='exit');assert.equal(locked[(exit.y|0)*w+(exit.x|0)],-1);
 }
});

test('frontier gates, key, pump, floor and rescued drone visibly change once',()=>{
 const g=play(),events=[];g.onEvent=n=>events.push(n);const rev=g.mapRevision;
 at(g,'crank'); assert.ok(g.interact()); assert.equal(g.cores,1); assert.ok(!g.map.some(r=>r.includes('D')));assert.ok(g.mapRevision>rev);
 assert.equal(g.interact(),false); at(g,'exit');assert.ok(g.interact());assert.equal(g.stage,2);
 at(g,'pump');assert.equal(g.interact(),false);assert.ok(g.map.some(r=>r.includes('~')));
 at(g,'fuse');assert.ok(g.interact());assert.ok(g.hasFuse);at(g,'pump');assert.ok(g.interact());
 assert.ok(!g.map.some(r=>/[~D]/.test(r)));assert.equal(g.cores,2);at(g,'rescue');assert.ok(g.interact());assert.ok(g.rescued);
 assert.equal(events.filter(n=>n==='door').length,2);assert.equal(events.filter(n=>n==='core').length,4);
});

test('pause/restart, steps, bounded pitch, sprint, dash, pickups and collision',()=>{
 const g=play(),events=[];g.onEvent=n=>events.push(n);
 advance(g,18,{forward:1,pitch:.35,sprint:true});assert.equal(g.player.pitch,.5);assert.ok(g.player.x>3.8);assert.ok(events.includes('step'));
 g.pause();const time=g.time;advance(g,40,{forward:1});assert.equal(g.time,time);assert.equal(g.dash(),false);
 g.resume();g.player.angle=Math.PI;assert.ok(g.dash());assert.equal(g.dash(),false);advance(g,120,{forward:1,pitch:-1});
 assert.ok(g.player.x>=1.2);assert.ok(!wall(g.map,g.player.x,g.player.y));assert.equal(g.player.pitch,-.5);
 at(g,'med');g.player.hp=45;g.tick(.01);assert.equal(g.player.hp,79);
 g.hurt(100);assert.equal(g.status,'dead');assert.equal(g.interact(),false);g.restart();assert.equal(g.elapsed,0);assert.equal(g.player.hp,100);
});

test('logs reusable without score farming; crates break on focused pulse; closed doors obstruct line of sight',()=>{
 const g=play();at(g,'log');assert.ok(g.interact());const score=g.score;assert.ok(g.interact());assert.equal(g.score,score);
 const c=g.entities.find(e=>e.type==='crate');g.player.x=c.x-2;g.player.y=c.y;g.player.angle=0;
 assert.ok(g.pulse());assert.equal(c.alive,false);assert.equal(g.pulse(),false);
 assert.ok(!visible(g.map,16.4,7.5,18.2,7.5));at(g,'crank');g.interact();assert.ok(visible(g.map,16.4,7.5,18.2,7.5));
});

test('watcher windup warns, evasion avoids damage; exposed operator takes damage',()=>{
 const g=play(),events=[];g.setup(2);g.onEvent=n=>events.push(n);
 for(const e of g.actors)if(e.type!=='warden')e.alive=false;
 const e=g.actors.find(e=>e.type==='warden');Object.assign(g.player,{x:8.5,y:3.5});
 Object.assign(e,{x:10.5,y:3.5,cooldown:0});g.tick(1/60);assert.ok(e.charge>0);assert.ok(events.includes('charge'));
 advance(g,53,{strafe:1});assert.equal(g.player.hp,100);
 assert.equal(e.anim,'attack');advance(g,32);
 Object.assign(g.player,{x:8.5,y:3.5});Object.assign(e,{x:10.5,y:3.5,cooldown:0,sense:0});
 advance(g,57);assert.equal(g.player.hp,83);assert.ok(events.includes('enemy-attack'));
});

test('cannot evacuate early, reserve actually shortens arrival and works only once',()=>{
 const g=play();g.setup(3);at(g,'exit');assert.equal(g.interact(),false);at(g,'boost');assert.equal(g.interact(),false);
 at(g,'beacon');assert.ok(g.interact());const old=g.hold;at(g,'boost');assert.ok(g.interact());assert.ok(g.hold<old/2);assert.equal(g.interact(),false);
 advance(g,345);assert.equal(g.cores,2);assert.ok(!g.map.some(r=>r.includes('D')));at(g,'exit');assert.ok(g.interact());assert.equal(g.status,'victory');
});

// Bot uses ONLY movement, aim, pulse and interaction after spawn. Active enemies, hazards and energy limits stay enabled.
function run(useBoost,step=1/60){
 const g=play(),events=[];g.onEvent=n=>events.push(n);
 let frame=0,route=null,key='',previousStage=1;
 for(;frame<180/step&&g.status==='playing';frame++){
   const p=g.player,w=g.map[0].length;
   const waiting=g.stage===3&&g.cores===1&&(!useBoost||g.entities.find(e=>e.id==='boost').active);
   const target=waiting?null:g.waypoint;
   if(target&&g.nearest()===target){g.interact();continue;}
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
   const dir=Math.atan2(ty-p.y,tx-p.x);
   const enemy=g.actors.filter(e=>e.alive&&dist(e,p)<6.8&&visible(g.map,p.x,p.y,e.x,e.y)).sort((a,b)=>dist(a,p)-dist(b,p))[0];
   const aim=enemy?Math.atan2(enemy.y-p.y,enemy.x-p.x):dir;
   const delta=Math.atan2(Math.sin(aim-p.angle),Math.cos(aim-p.angle));
   const look=Math.max(-.75,Math.min(.75,delta));if(enemy&&Math.abs(delta)<.17)g.pulse();
   const theta=dir-(p.angle+look),mag=target?Math.min(1,Math.hypot(tx-p.x,ty-p.y)/(4*step)):0;
   g.tick(step,{forward:Math.cos(theta)*mag,strafe:Math.sin(theta)*mag,look,sprint:true});
   assert.ok(!wall(g.map,p.x,p.y));assert.ok(p.energy>=0);
 }
 assert.equal(g.status,'victory','failed at '+g.stage+' '+g.objective+' '+g.player.x+','+g.player.y+' HP '+g.player.hp);
 assert.equal(g.stagesCleared,3);assert.equal(events.filter(n=>n==='door').length,3);assert.ok(events.includes('enemy-alert'));
}
test('entire campaign survives at 60Hz, no optional power assist',()=>run(false));
test('entire campaign survives at 30Hz with optional power assist',()=>run(true,1/30));


test('energy tool and effects: immediate response, kick, recover, ready, bounded lifetime',()=>{
 const g=play(),p=g.player;
 for(const e of g.actors)e.alive=false;
 g.player.angle=0;assert.equal(p.tool.ready,true);
 assert.ok(g.pulse());assert.equal(p.tool.state,'pulse');assert.equal(p.tool.kick,1);assert.equal(p.tool.ready,false);
 let f=g.effects.find(e=>e.type==='pulse');assert.ok(f&&f.tx>f.x&&f.progress===0);
 advance(g,9);assert.equal(p.tool.state,'recover');assert.ok(p.tool.kick<1&&p.tool.kick>0);assert.ok(p.tool.heat>0);
 advance(g,24);assert.equal(p.tool.state,'idle');assert.equal(p.tool.ready,true);assert.equal(g.effects.length,0);
 const initial=p.stride;advance(g,13,{forward:1,strafe:.3,turn:.25});assert.notEqual(p.stride,initial);assert.ok(p.turn>0&&p.strafe>0);
 assert.ok(g.dash());assert.equal(p.tool.state,'dash');advance(g,24);assert.equal(p.tool.state,'idle');
 at(g,'log');assert.ok(g.interact());assert.equal(p.tool.state,'interact');advance(g,30);assert.equal(p.tool.state,'idle');
});
test('hostile locomotion, attack state, stagger and dissolve are persistent, not single-frame',()=>{
 const g=play(),e=g.actors.find(o=>o.type==='shade'),p=g.player;
 Object.assign(e,{x:6.5,y:7.5,cooldown:9,sense:0});Object.assign(p,{x:2.5,y:7.5,angle:0});
 const x=e.x;advance(g,30);assert.ok(e.x<x);assert.ok(e.travel>.5);assert.ok(e.moving>.2);assert.ok(Math.abs(e.yaw)>1);
 assert.ok(g.pulse());assert.equal(e.alive,false);assert.equal(e.anim,'dissolve');assert.equal(e.deadAt,g.time);
 advance(g,12);assert.ok(e.dissolve>0&&e.dissolve<1);assert.ok(g.effects.some(f=>f.type==='dissolve'));
 advance(g,45);assert.equal(e.dissolve,1);assert.ok(!g.effects.some(f=>f.type==='dissolve'));
 g.setup(2);
 const w=g.actors.find(o=>o.type==='warden');
 Object.assign(g.player,{x:8.5,y:4.5,angle:0});Object.assign(w,{x:10.5,y:4.5,cooldown:0,sense:0});
 advance(g,4);assert.equal(w.anim,'charge');assert.ok(w.animProgress>0);
 const aimX=w.aimX,aimY=w.aimY;assert.ok(g.pulse());assert.equal(w.alive,true);assert.equal(w.anim,'hurt');assert.equal(w.charge,0);
 advance(g,12);assert.equal(w.anim,'hurt');assert.ok(w.animTime>.1&&w.animProgress<1);assert.ok(w.x>aimX);
 advance(g,18);assert.notEqual(w.anim,'hurt');assert.ok(g.player.hp===100&&aimY===4.5);
});

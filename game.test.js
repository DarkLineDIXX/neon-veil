import test from 'node:test';
import {strict as assert} from 'node:assert';
import {Game, LEVELS, loadLevel, wall, visible, flowField} from './game.js';

const advance = (game, n, input = {}) => { for(let i=0;i<n;i++) game.tick(1/60,input); };
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const hostile = e => e.alive && ['shade','warden'].includes(e.type);

test('authored sectors are enclosed and every objective is reachable', () => {
  for (const [i,l] of LEVELS.entries()) {
    const {map,spawn,entities} = loadLevel(i), w=map[0].length;
    assert.ok(map[0].split('').every(c=>c==='#'));
    assert.ok(map.at(-1).split('').every(c=>c==='#'));
    assert.ok(map.every(r => r.length===w && r[0]==='#' && r.at(-1)==='#'));
    assert.equal(entities.filter(e=>e.type==='exit').length,1);
    assert.ok(entities.filter(e=>e.type==='core').length>=2);
    const f=flowField(map,spawn.x,spawn.y);
    assert.ok(entities.every(e=>f[Math.floor(e.y)*w+Math.floor(e.x)]>=0),l.name);
  }
});

test('start, move, slide against walls, pause, resume, dash and restart', () => {
  const game = new Game(), events=[];
  game.onEvent = e => events.push(e);
  assert.equal(game.status,'menu');
  assert.equal(game.pulse(),false);
  game.start();
  advance(game,240,{forward:1});
  assert.ok(game.player.x>6 && game.player.x<7);
  assert.ok(!wall(game.map,game.player.x,game.player.y));
  game.pause();
  const time = game.time, x = game.player.x;
  advance(game,60,{forward:-1});
  assert.deepEqual([time,x],[game.time,game.player.x]);
  assert.equal(game.dash(),false);
  game.resume();
  game.player.angle = Math.PI;
  assert.equal(game.dash(),true);
  assert.equal(game.dash(),false);
  advance(game,12);
  assert.ok(game.player.x < x-1.5);
  assert.ok(game.player.energy < 100);
  game.restart();
  assert.deepEqual([game.stage,game.elapsed,game.player.hp,game.score],[1,0,100,0]);
  assert.deepEqual(events.filter(e=>e==='start' || e==='dash'),['start','dash','start']);
});

test('pulse rejects occluded targets, respects energy/cooldown, and scores a hit', () => {
  const game = new Game();
  game.start(); game.player.angle = 0;
  const mob = game.entities.find(hostile);
  const hp=mob.hp;
  Object.assign(mob,{x:8.5,y:1.5});
  assert.equal(visible(game.map,1.5,1.5,8.5,1.5),false);
  assert.equal(game.pulse(),true);
  assert.equal(mob.hp,hp);
  assert.equal(game.pulse(),false);
  advance(game,24);
  Object.assign(mob,{x:4.5,y:1.5});
  assert.equal(game.pulse(),true);
  assert.equal(mob.alive,false);
  assert.ok(game.score>0);
  advance(game,24);
  game.player.energy = 0;
  assert.equal(game.pulse(),false);
  advance(game,92);
  assert.ok(game.player.energy>16);
});

test('locked exit stays locked, hostile damage can kill, pickups heal', () => {
  const game = new Game();
  game.start();
  const exit = game.entities.find(e=>e.type==='exit');
  Object.assign(game.player,{x:exit.x,y:exit.y});
  assert.equal(game.interact(),false);
  assert.equal(game.stage,1);
  const med=game.entities.find(e=>e.type==='med');
  Object.assign(game.player,{x:med.x,y:med.y,hp:45});
  game.tick(.01);
  assert.equal(game.player.hp,79);
  assert.equal(med.alive,false);
  game.hurt(79);
  assert.equal(game.status,'dead');
  assert.equal(game.interact(),false);
});

test('real-time route completes all three sectors without bypassing collisions', () => {
  const game = new Game(), events=[];
  game.onEvent = event => events.push(event);
  game.start();
  let lastStage=-1, target, route;
  for(let frame=0; frame<60*210 && game.status==='playing'; frame++) {
    const p=game.player, w=game.map[0].length;
    const near=game.nearest();
    if (near?.type==='core' || (near?.type==='exit' && game.cores===game.required)) {
      game.interact();
      continue;
    }
    if (lastStage!==game.stage || !target?.alive) {
      target=game.entities.find(e=>e.type==='core'&&e.alive) ?? game.entities.find(e=>e.type==='exit');
      route=flowField(game.map,target.x,target.y);
      lastStage=game.stage;
    }
    let x=Math.floor(p.x),y=Math.floor(p.y), tx=x+.5,ty=y+.5;
    const cost=route[y*w+x];
    if (cost<0) throw new Error('unreachable');
    if (Math.hypot(p.x-tx,p.y-ty)<.16 || cost===0) {
      if (cost>0) {
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          if(route[(y+dy)*w+x+dx]===cost-1) {tx+=dx;ty+=dy;break;}
        }
      }
    } else {
      // Move toward the nearest valid tile center to clear corners.
      const tx0=Math.floor(tx),ty0=Math.floor(ty);
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        if(!dx && Math.abs(p.x-(tx0+.5))>.13) continue;
        if(!dy && Math.abs(p.y-(ty0+.5))>.13) continue;
        if(route[(y+dy)*w+x+dx]===cost-1) {tx+=dx;ty+=dy;break;}
      }
    }
    const direction=Math.atan2(ty-p.y,tx-p.x);
    const foe=game.entities.filter(e=>hostile(e)&&dist(e,p)<6.9&&visible(game.map,p.x,p.y,e.x,e.y))
      .sort((a,b)=>dist(a,p)-dist(b,p))[0];
    p.angle = foe ? Math.atan2(foe.y-p.y,foe.x-p.x) : direction;
    if(foe) game.pulse();
    const theta = direction-p.angle;
    const m = Math.min(1,Math.hypot(tx-p.x,ty-p.y)/.08);
    game.tick(1/60,{forward:Math.cos(theta)*m,strafe:Math.sin(theta)*m});
    assert.ok(!wall(game.map,p.x,p.y));
  }
  assert.equal(game.status,'victory',`sector=${game.stage} hp=${game.player.hp} cores=${game.cores} x,y=${game.player.x},${game.player.y}`);
  assert.equal(game.stagesCleared,3);
  assert.equal(events.filter(e=>e==='core').length,8);
  assert.equal(events.filter(e=>e==='stage').length,2);
  assert.ok(game.score>=2800);
  assert.ok(events.includes('victory'));
});

test('warden telegraph can be dodged; an operator standing still is hit', () => {
  const game = new Game(), events=[];
  game.onEvent = e=>events.push(e);
  game.start(); game.setup(2);
  for(const e of game.entities) if(hostile(e) && e.type!=='warden') e.alive=false;
  const ward = game.entities.find(e=>e.type==='warden');
  Object.assign(ward,{x:3.5,y:1.5,cooldown:0});
  game.tick(1/60);
  assert.ok(ward.charge>0);
  assert.equal(events.at(-1),'charge');
  advance(game,45,{strafe:1});
  assert.equal(game.player.hp,100);
  game.player.y=1.5;
  ward.cooldown=0;
  advance(game,48);
  assert.equal(game.player.hp,76);
});

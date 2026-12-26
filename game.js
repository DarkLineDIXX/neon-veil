/* NEON VEIL · original micro-campaign. World geometry is baked once, not generated per frame. */
const TAU = Math.PI*2;
const cap=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const wrap=a=>((a+Math.PI)%TAU+TAU)%TAU-Math.PI;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const solid='#12345D';
const obj=(type,x,y,label='',id='')=>({type,x:x+.5,y:y+.5,label,id});
export const WEAPONS=Object.freeze({
 pistol:{id:'pistol',name:'VEIL-9',mag:10,damage:38,range:9,delay:.24,spread:.09,targets:1,reload:1.05,description:'Лёгкое, точное игровое оружие'},
 scattergun:{id:'scattergun',name:'FROST-12',mag:5,damage:82,range:5.6,delay:.66,spread:.38,targets:3,reload:1.5,description:'Широкий сектор, ближняя дистанция'},
 carbine:{id:'carbine',name:'ARC-4',mag:20,damage:29,range:10,delay:.15,spread:.085,targets:1,reload:1.35,description:'Быстрые последовательные импульсы'}
});
const arm=(id,x,y)=>({...obj('weapon',x,y,WEAPONS[id].name),weaponId:id});
const ammo=(id,x,y,amount)=>({...obj('ammo',x,y,'Запас '+WEAPONS[id].name),weaponId:id,amount});
const initialLoadout=()=>Object.fromEntries(Object.keys(WEAPONS).map(id=>[id,{owned:id==='pistol',ammo:id==='pistol'?10:0,reserve:id==='pistol'?30:0}]));

function district(name,briefing,w,h,spawn,shapes,items) {
  const a=Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>x===0||y===0||x===w-1||y===h-1?'#':'.'));
  for(const [x,y,dx,dy,c] of shapes) for(let j=y;j<y+dy;j++) for(let i=x;i<x+dx;i++) a[j][i]=c;
  for(const e of items) if(e.type==='door')a[e.y|0][e.x|0]='D';
  return {name,briefing,layout:a.map(r=>r.join('')),items,spawn:{x:spawn[0]+.5,y:spawn[1]+.5}};
}
export const LEVELS=[
  district('Двор последнего трамвая','В эфире один живой голос: «Я под депо». У рельсов лежит VEIL-9. Дальше пульт ворот.',24,15,[2,7],[
    [1,7,22,1,'='],[1,8,22,1,'='],[3,2,4,2,'1'],[10,2,3,3,'4'],[3,11,4,2,'1'],[9,10,4,2,'4'],
    [17,1,1,13,'1'],[20,2,2,3,'3'],[20,11,2,2,'3']
  ],[obj('terminal',13,7,'Пульт грузовых ворот','crank'),obj('door',17,7,'Грузовые ворота'),obj('exit',21,7,'Лифт в насосную'),
    obj('log',4,5,'Билет диспетчера'),obj('crate',8,6,'Ящик с резервом'),obj('med',14,11,'Аптечка'),arm('pistol',6,7),ammo('pistol',11,7,40),obj('med',19,9,'Аптечка'),
    obj('shade',15,3),obj('shade',12,12),obj('drone',16,5),obj('warden',19,4),obj('drone',20,8),obj('carrier',13,8,'Небесный дозор')]),
  district('Насосная № 6','Рабочий дрон за переборкой. Достаньте плавкий ключ из аварийного шкафа.',22,17,[2,3],[
    [2,6,17,3,'~'],[8,6,2,3,'='],[15,6,2,3,'='],[1,10,20,1,'2'],[5,2,2,3,'2'],[11,2,2,2,'2'],
    [3,12,2,2,'4'],[11,12,2,3,'2'],[16,12,1,2,'2']
  ],[obj('crate',8,3,'Аварийный шкаф','fuse'),obj('generator',17,5,'Насос аварийной откачки','pump'),
    obj('door',9,10,'Переборка'),obj('loot',8,13,'Ремонтный дрон ИВА','rescue'),obj('exit',18,14,'Технический подъёмник'),
    obj('log',2,5,'Вахтенный журнал'),arm('scattergun',4,3),ammo('scattergun',10,5,23),ammo('pistol',17,4,20),ammo('scattergun',14,14,12),
    obj('warden',14,7),obj('shade',14,4),obj('drone',18,9),obj('shade',5,14),obj('brute',17,13),obj('drone',18,15),
    ammo('scattergun',9,8,12),obj('med',10,12,'Аптечка'),obj('med',17,14,'Аптечка'),obj('carrier',15,5,'Небесный дозор')]),
  district('Реактор рассвета','Крыша открыта ветру. Установите спасённого дрона на маяк, чтобы вызвать кабину.',25,19,[3,9],[
    [2,8,21,3,'='],[1,3,23,1,'~'],[1,15,23,1,'~'],[5,3,2,1,'='],[18,15,2,1,'='],
    [7,5,3,2,'5'],[15,5,3,2,'5'],[7,12,3,2,'5'],[15,12,3,2,'5'],[12,7,1,1,'5'],[12,11,1,1,'5'],
    [21,1,1,17,'3']
  ],[obj('beacon',12,9,'Крыша: аварийный маяк','beacon'),obj('switch',17,9,'Резервная линия','boost'),obj('door',21,9,'Люк кабины'),
    obj('exit',23,9,'Эвакуационная кабина'),obj('log',5,6,'Последняя смена'),obj('med',18,11,'Аптечка'),
    obj('crate',5,11,'Ящик с резервом'),obj('hazard',14,9,'Разряд пола'),arm('carbine',5,9),ammo('carbine',11,9,85),ammo('carbine',18,9,40),ammo('scattergun',10,10,10),
    obj('med',10,6,'Аптечка'),obj('med',20,10,'Аптечка'),
    obj('boss',18,5),obj('drone',15,14),obj('warden',12,5),obj('brute',16,10),obj('shade',11,13),obj('drone',20,6),obj('shade',20,13),obj('warden',23,12),obj('carrier',13,9,'Небесный дозор')])
];
const enemies={shade:[45,2.25,1.05,.38,18,1.2],warden:[92,1.24,5.1,.78,20,1.85],drone:[42,2.05,4.5,.55,14,1.55],brute:[125,1.5,3.4,.85,32,2.1],boss:[185,1.5,5.3,1.1,30,1.9]};
// Static arcade encounter markers. No dynamic routing or real-world targeting systems.
const landingPads=[[[13,9,'shade'],[15,7,'drone']],[[12,5,'warden'],[18,5,'drone'],[18,4,'shade']],[[15,8,'drone'],[16,9,'brute'],[18,10,'warden']]];
const guardVariant={warden:'needle',drone:'burst',boss:'flare',brute:'flare'};
function entityState(o,i) {
    const h=o.type==='carrier'?95:enemies[o.type]?.[0]||1;
    return {...o,alive:true,active:false,hp:h,maxHp:h,cooldown:1+(i%4)*.23,phase:i*1.37,alert:0,charge:0,stun:0,flash:0,anim:'idle',sense:0,
      homeX:o.x,homeY:o.y,yaw:0,facing:0,travel:0,stride:0,moving:0,animTime:0,animAt:0,animProgress:0,dissolve:0,deadAt:null,
      recovery:0,attackTime:0,attacks:0,staggerLock:0,hitDX:0,hitDY:0,weaponVariant:guardVariant[o.type]||null,
      flightState:o.type==='carrier'?'patrol':null,flightAt:0,flightProgress:0,altitude:o.type==='carrier'?1.8:0,spawnHeight:0};
}
const actionNames={terminal:'Повернуть привод ворот',generator:'Отремонтировать насос',exit:'Войти в кабину',log:'Прочесть запись',crate:'Открыть ящик',loot:'Забрать дрона',beacon:'Вызвать кабину',switch:'Подключить резерв'};
export function loadLevel(index){
  const l=LEVELS[index],entities=l.items.map(entityState);
  return {map:l.layout.slice(),entities,spawn:{...l.spawn},name:l.name,briefing:l.briefing};
}
export function wall(map, x, y) {
  const c = map[Math.floor(y)]?.[Math.floor(x)];
  return !c || solid.indexOf(c)>=0;
}

export function visible(map, x, y, targetX, targetY) {
  const dx = targetX - x, dy = targetY - y;
  const n = Math.ceil(Math.hypot(dx, dy) / .12);
  for (let i = 1; i < n; i++) {
    if (wall(map, x + dx * i/n, y + dy * i/n)) return false;
  }
  return !wall(map,targetX,targetY);
}

function placeable(map, x, y, r) {
  return !wall(map, x-r,y-r) && !wall(map,x-r,y+r) &&
         !wall(map, x+r,y-r) && !wall(map,x+r,y+r);
}

function slide(map, actor, dx, dy, radius) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / .18));
  for (let i = 0; i < n; i++) {
    if (placeable(map,actor.x+dx/n,actor.y,radius)) actor.x += dx/n;
    if (placeable(map,actor.x,actor.y+dy/n,radius)) actor.y += dy/n;
  }
}

export function flowField(map, x, y) {
  const w = map[0].length, h = map.length;
  const costs = new Int16Array(w*h).fill(-1);
  const queue = new Int16Array(w*h);
  const origin = Math.floor(y)*w + Math.floor(x);
  let read = 0, write = 1;
  queue[0] = origin; costs[origin] = 0;
  while (read < write) {
    const i = queue[read++], ix = i % w, iy = (i/w)|0;
    for (const [dx,dy] of dirs) {
      const nx = ix + dx, ny = iy+dy, j = ny*w+nx;
      if (wall(map,nx,ny) || costs[j] !== -1) continue;
      costs[j] = costs[i] + 1;
      queue[write++] = j;
    }
  }
  return costs;
}

export class Game {
  constructor() {
    this.status = 'menu';
    this.time = 0;
    this.score = 0;
    this.elapsed = 0;
    this.stagesCleared = 0;
    this.onEvent = null;
    this.setup(1);
  }
  setup(stage, carry = null) {
    const {map, entities, spawn, name, briefing} = loadLevel(stage-1);
    this.stage = stage; this.stageName = name;
    this.map = map; this.entities = entities;
    this.player = {
      ...spawn, pitch:0, angle:0, hp:carry ? Math.min(100,carry.hp+32) : 100,
      energy:100,flash:0,hit:0,moving:0,dashing:0,sprinting:false,sprintBlocked:false,turn:0,strafe:0,stride:0,
      tool:{state:'idle',t:0,progress:1,kick:0,charge:1,heat:0,ready:true,contact:0},
    };
    if(!carry||!this.loadout){this.loadout=initialLoadout();this.weaponId='pistol';}
    this.player.weapon=this.weaponId;
    this.reloadTime=0;this.reloadTotal=0;this.cores=0;
    this.required = [1,3,2][stage-1];
    this.mapRevision=(this.mapRevision||0)+1;
    this.hold=0; this.footDistance=0; this.hasFuse=false; this.rescued=stage>2;
    this.actors=entities.filter(e=>this.isHostile(e));
    this.carrier=entities.find(e=>e.type==='carrier');this.alarm={state:'patrol',remaining:0,waves:0,spawned:0,sector:stage};
    this.interactives=entities.filter(e=>actionNames[e.type]);
    this.viewRevision=0; this.effects=[];this.enemyZones=[];
    this.stageTime=0;this.pulseCooldown=0;
    this.flowKey = -1; this.flow = null;
    this.near = null; this.prompt = '';
    this.notify(briefing, 5.5);
    this.setObjective();
  }
  start() {
    this.time = 0; this.elapsed = 0; this.score = 0; this.stagesCleared = 0;
    this.setup(1); this.status = 'playing'; this.emit('start');
    return true;
  }
  restart() { return this.start(); }
  pause() {
    if (this.status !== 'playing') return false;
    this.status = 'paused';
    return true;
  }
  resume() {
    if (this.status !== 'paused') return false;
    this.status = 'playing';
    return true;
  }
  emit(name, detail) { this.onEvent?.(name, detail); }
  effect(type,data,life){
    this.effects.push({type,...data,life,age:0,progress:0});
    if(this.effects.length>24)this.effects.shift();
  }
  toolState(state,contact=0){
    Object.assign(this.player.tool,{state,t:0,progress:0,contact});
  }
  animateEnemy(e,state,duration=0){
    if(e.anim===state)return;
    e.anim=state;e.animAt=this.time;e.animTime=0;e.animProgress=0;e.animDuration=duration;
  }
  enemyFace(e,angle,dt){
    const d=wrap(angle-e.yaw);e.yaw=wrap(e.yaw+cap(d,-dt*9,dt*9));e.facing=e.yaw;
  }
  enemyMove(e,dx,dy,dt){
    const x=e.x,y=e.y;
    slide(this.map,e,dx,dy,e.type==='boss'?.25:.19);
    const length=Math.hypot(e.x-x,e.y-y);
    e.travel+=length;e.stride=e.travel*(e.type==='brute'||e.type==='boss'?4:6.1);
    e.moving+=(Math.min(1,length/(dt*1.5))-e.moving)*Math.min(1,dt*12);
  }
  notify(text, duration = 2.8) {
    this.message = text; this.messageUntil = this.time + duration;
  }
  setObjective() {
    const find=k=>this.entities.find(e=>e.id===k||e.type===k);
    const cue=this.stage===1 ? [['crank','Откройте ворота пультом у рельсов'],['exit','Пройдите через ворота к лифту']] :
      this.stage===2 ? [['fuse','Возьмите плавкий ключ из аварийного шкафа'],['pump','Вставьте ключ в насос у мостков'],['rescue','Заберите дрона за переборкой'],['exit','Доставьте дрона к подъёмнику']] :
      [['beacon','Установите дрона на маяк в центре'],['boost','Дождитесь кабины; резерв справа ускорит подачу'],['exit','Кабина прибыла: войдите в открытый люк']];
    this.waypoint=find(cue[this.cores][0]);this.objective=cue[this.cores][1];
  }
  get questDetails(){
    const p=this.player,active=this.waypoint?.type==='exit'&&this.security>0;
    const q=active?(this.actors.filter(e=>e.alive&&e.spawnFromCarrier).sort((a,b)=>distance(a,p)-distance(b,p))[0]||this.carrier||this.waypoint):this.waypoint;
    if(!q || !p)return this.stageName;
    const turn=wrap(Math.atan2(q.y-p.y,q.x-p.x)-p.angle);
    const arrow=Math.abs(turn)<.60?'↑':Math.abs(turn)>2.55?'↓':turn>0?'→':'←';
    const eta=this.hold>0?' · кабина: '+Math.ceil(this.hold)+' с':'';
    return arrow+' '+q.label+' · '+Math.ceil(distance(q,p))+' м'+eta+(this.security?' · '+this.securityText:'');
  }
  get security(){
    const pending=['alert','arrive','drop'].includes(this.alarm.state);
    return this.actors.filter(e=>e.alive&&e.spawnFromCarrier).length+(pending?1:0);
  }
  get securityText(){
    if(['alert','arrive','drop'].includes(this.alarm.state))return 'Тревога! Противник прибывает: '+Math.ceil(this.alarm.remaining)+' с';
    return 'Десант: '+this.security;
  }
  carrierState(e,state){
    e.flightState=state;e.flightAt=this.time;e.flightProgress=0;
    this.alarm.state=state;
  }
  updateCarrier(e,dt){
    const p=this.player,detail={x:e.x,y:e.y,type:'carrier'};
    let elapsed=this.time-e.flightAt;
    if(e.flightState==='patrol'){
      // Deliberately authored, predictable on-screen patrol loop.
      const tx=e.homeX+Math.sin(this.stageTime*.7)*1.15,ty=e.homeY+Math.sin(this.stageTime*.46)*.24;
      const dx=tx-e.x,dy=ty-e.y;this.enemyMove(e,dx*Math.min(1,dt*3),dy*Math.min(1,dt*3),dt);
      e.altitude=1.8+Math.sin(this.stageTime*2)*.12;
      if(distance(p,e)<6.5&&visible(this.map,p.x,p.y,e.x,e.y)){
        this.carrierState(e,'alert');e.active=true;e.charge=3;this.alarm.remaining=3;
        this.notify('НЕБЕСНЫЙ ДОЗОР: десант через 3 секунды! Остановите транспорт или отбейте волну.',3);
        this.emit('alarm',{...detail,remaining:3});
      }
      return;
    }
    if(e.flightState==='alert'){
      e.flightProgress=cap(elapsed/1.45,0,1);e.charge=Math.max(0,3-elapsed);
      this.alarm.remaining=e.charge;e.altitude=1.8+.4*e.flightProgress;
      if(elapsed>=1.45){this.carrierState(e,'arrive');this.emit('carrier-arrival',detail);}return;
    }
    if(e.flightState==='arrive'){
      e.flightProgress=cap(elapsed/1.55,0,1);e.charge=Math.max(0,1.55-elapsed);this.alarm.remaining=e.charge;
      e.altitude=2.2-1.65*e.flightProgress;
      if(elapsed>=1.55){
        this.carrierState(e,'drop');e.charge=0;
        this.alarm.waves++;this.alarm.remaining=.85;
        for(const [x,y,type] of landingPads[this.stage-1]){
          const actor=entityState(obj(type,x,y,'Десант'),this.entities.length);
          actor.spawnFromCarrier=true;actor.spawnAt=actor.spawnedAt=this.time;actor.spawnHeight=1.5;
          actor.cooldown=1.2;actor.alert=4;actor.anim='idle';
          this.entities.push(actor);this.actors.push(actor);this.alarm.spawned++;
        }
        this.notify('Десант на площадке! Уничтожьте прибывших противников.',3);
        this.emit('reinforcement',{...detail,count:this.alarm.spawned});
      }return;
    }
    if(e.flightState==='drop'){
      e.flightProgress=cap(elapsed/.85,0,1);this.alarm.remaining=Math.max(0,.85-elapsed);
      if(elapsed>=.85){this.carrierState(e,'depart');this.emit('carrier-departure',detail);}return;
    }
    if(e.flightState==='depart'){
      e.flightProgress=cap(elapsed/1.35,0,1);e.altitude=.55+3.1*e.flightProgress;
      if(e.flightProgress>=1){e.alive=false;this.alarm.state='departed';this.alarm.remaining=0;}return;
    }
  }
  disableCarrier(e){
    this.carrierState(e,'disabled');this.alarm.remaining=0;e.alive=false;e.charge=0;e.deadAt=this.time;e.dissolve=0;
    this.animateEnemy(e,'dissolve',.85);this.effect('dissolve',{x:e.x,y:e.y,kind:'carrier'},.85);
    this.score+=250;this.emit('carrier-disabled',{x:e.x,y:e.y,type:'carrier'});
    this.notify(this.security?'Транспорт нейтрализован. Остался десант.':'Транспорт нейтрализован. Подкрепление отменено.',2.6);
  }
  nearest() {
    let best=null,low=Infinity;
    for(const e of this.interactives) {
      if(!e.alive || (e.active && e.type!=='log')) continue;
      const dx=e.x-this.player.x,dy=e.y-this.player.y,d=dx*dx+dy*dy;
      if(d>1.55*1.55 || d>=low || !visible(this.map,this.player.x,this.player.y,e.x,e.y))continue;
      best=e;low=d;
    } return best;
  }
  updatePrompt(){
    const e=this.nearest();this.near=e?.type||null;
    this.prompt=e?(e.id==='fuse'?'Взять плавкий ключ':e.type==='exit'?(this.security?'Сначала устраните десант':this.stage===3?'Войти в эвакуационную кабину':'Войти в подъёмник'):actionNames[e.type]):'';
  }
  openGate(){
    const e=this.entities.find(o=>o.type==='door');
    if(!e||e.active)return;
    const x=e.x|0,y=e.y|0,r=this.map[y];
    this.map[y]=r.slice(0,x)+'.'+r.slice(x+1);
    e.active=true;e.alive=false;e.openedAt=this.time;this.mapRevision++;this.flowKey=-1;
    this.emit('door',{x:e.x,y:e.y,open:true});
  }
  completeBeat(e,text){
    this.cores++;this.score+=175; this.setObjective();this.notify(text,4);
    this.emit('core',{done:this.cores===this.required,x:e.x,y:e.y});
  }
  openCrate(e){
    if(e.active||!e.alive)return false;
    e.active=true;e.alive=false;
    if(e.id==='fuse'){
      this.hasFuse=true;this.completeBeat(e,'Ключ в руках. Насос стоит за каналом, справа от мостков.');
    }else {
      this.player.hp=Math.min(100,this.player.hp+22);
      const slot=this.loadout[this.weaponId];slot.reserve=Math.min(150,slot.reserve+this.weapon.mag*2);
      this.score+=40;this.notify('Аварийный запас: +22 здоровья и боеприпасы.');
    }
    this.emit('loot',{x:e.x,y:e.y,type:e.type});this.updatePrompt();return true;
  }
  interact() {
    if(this.status!=='playing')return false;
    const e=this.nearest(),p=this.player;
    if(!e){this.notify(this.objective,1.6);return false;}
    const d={x:e.x,y:e.y,type:e.type};if(!this.reloadTime)this.toolState('interact');e.usedAt=this.time;this.emit('interact',d);
    if(e.type==='log'){
      this.notify(['Билет № 73: «Последний рейс вниз. Ворота открываются вручную, пульт у рельсов».','Запись мастера: «Синяя вода под напряжением. До насоса можно дойти по любому мостику».','Эфир: «Резервная линия справа сократит время подачи кабины вдвое».' ][this.stage-1],7);
      if(!e.active)this.score+=35;e.active=true;this.emit('log',d);return true;
    }
    if(e.type==='crate')return this.openCrate(e);
    if(e.type==='terminal'){
      e.active=true;this.emit('terminal',d);this.openGate();this.completeBeat(e,'Зубья привода зацепились. Ворота открылись: за ними лифт.');this.updatePrompt();return true;
    }
    if(e.type==='generator'){
      if(!this.hasFuse){this.notify('Пустое гнездо: нужен ключ из аварийного шкафа.');this.emit('blocked',d);return false;}
      this.hasFuse=false;e.active=true;
      this.map=this.map.map(r=>r.replace(/~/g,'='));
      this.openGate();this.emit('generator',d);this.completeBeat(e,'Вода ушла, переборка поднялась. За ней мигает ремонтный дрон.');this.updatePrompt();return true;
    }
    if(e.type==='loot'){
      if(this.cores!==2){this.notify('Сначала откачайте воду.');return false;}
      e.alive=false;this.rescued=true;this.emit('loot',d);this.completeBeat(e,'ИВА с вами. Несите дрона к подъёмнику.');this.updatePrompt();return true;
    }
    if(e.type==='beacon'){
      e.active=true;this.hold=12;this.emit('beacon',d);this.completeBeat(e,'Маяк ответил! До кабины 12 секунд. Можно подключить резерв.');this.updatePrompt();return true;
    }
    if(e.type==='switch'){
      if(this.cores!==1){this.notify(this.cores===0?'Нет сигнала: сначала включите маяк.':'Кабина уже здесь.');return false;}
      e.active=true;this.hold=Math.max(.15,this.hold*.45);
      this.notify('Резерв подключён. Подача кабины ускорена.');this.emit('terminal',d);
      this.waypoint=this.entities.find(o=>o.type==='door');
      this.objective='Дождитесь кабины у восточного люка';this.updatePrompt();return true;
    }
    if(e.type==='exit'){
      if(this.cores<this.required){this.notify('Кабина заблокирована. '+this.objective);this.emit('blocked',d);return false;}
      if(this.security){this.notify('Выход заблокирован: '+this.securityText+'.',2.8);this.emit('blocked',d);return false;}
      this.stagesCleared++;this.score+=400;
      if(this.stage===LEVELS.length){this.status='victory';this.prompt='';this.waypoint=null;this.objective='Эвакуация завершена';
        this.notify('ИВА включает свет. Где-то внизу снова идёт первый трамвай.',60);this.emit('victory',d);}
      else {this.setup(this.stage+1,p);this.emit('stage',{stage:this.stage,x:this.player.x,y:this.player.y});}
      return true;
    }
    return false;
  }
  isHostile(e) { return !!enemies[e.type]; }
  get weapon(){return WEAPONS[this.weaponId]||WEAPONS.pistol;}
  get ammo(){return this.loadout[this.weaponId].ammo;}
  get reserve(){return this.loadout[this.weaponId].reserve;}
  selectWeapon(id){
    if(this.status!=='playing'||!Object.prototype.hasOwnProperty.call(WEAPONS,id)||!this.loadout[id]?.owned||this.weaponId===id)return false;
    this.weaponId=id;this.player.weapon=id;this.reloadTime=0;this.pulseCooldown=.10;
    this.toolState('recover');this.player.tool.ready=false;
    this.notify(this.weapon.name+' · '+this.weapon.description,1.6);
    this.emit('weapon-switch',{weaponId:id,x:this.player.x,y:this.player.y});return true;
  }
  cycleWeapon(dir=1){
    const owned=Object.keys(WEAPONS).filter(id=>this.loadout[id].owned),i=owned.indexOf(this.weaponId);
    return this.selectWeapon(owned[(i+(dir<0?-1:1)+owned.length)%owned.length]);
  }
  reload(){
    if(this.status!=='playing'||this.reloadTime>0||this.ammo>=this.weapon.mag||this.reserve<1)return false;
    this.reloadTime=this.reloadTotal=this.weapon.reload;
    this.toolState('reload');this.player.tool.ready=false;
    this.emit('reload',{weaponId:this.weaponId,x:this.player.x,y:this.player.y});return true;
  }
  collectGear(e){
    if(!e.alive)return false;
    const id=e.weaponId, slot=this.loadout[id];if(!slot)return false;
    if(e.type==='weapon'){
      const fresh=!slot.owned;
      if(fresh){slot.owned=true;slot.ammo=this.weaponId===id?slot.ammo:WEAPONS[id].mag;slot.reserve+=WEAPONS[id].mag*2;this.selectWeapon(id);}
      else slot.reserve+=WEAPONS[id].mag;
      this.notify('Найдено оружие: '+WEAPONS[id].name,2.1);
      this.emit('weapon-pickup',{weaponId:id,x:e.x,y:e.y});
    }else{
      slot.reserve=Math.min(150,slot.reserve+e.amount);
      this.notify(WEAPONS[id].name+' · запас +'+e.amount,1.6);
      this.emit('pickup',{weaponId:id,type:'ammo',amount:e.amount,x:e.x,y:e.y});
    }
    e.alive=false;return true;
  }
  pulse() {
    if(this.status!=='playing'||this.pulseCooldown>0||this.reloadTime>0)return false;
    const p=this.player,w=this.weapon,slot=this.loadout[this.weaponId];
    if(slot.ammo===0){
      if(this.reload())return false;
      this.notify('Нет боезапаса. Выберите другое оружие (колесо / Q).',1.2);
      this.toolState('empty');this.pulseCooldown=.22;p.tool.ready=false;
      this.emit('dry',{weaponId:this.weaponId,x:p.x,y:p.y});return false;
    }
    slot.ammo--;
    p.flash=.24;this.pulseCooldown=w.delay;
    this.toolState('pulse');p.tool.kick=w.id==='scattergun'?1:w.id==='carbine'?.72:1;p.tool.heat=Math.min(1,p.tool.heat+.27);p.tool.ready=false;p.tool.charge=0;
    const shots = [];
    for (const e of this.entities) {
      if (!e.alive || (!this.isHostile(e)&&e.type!=='crate'&&e.type!=='carrier')) continue;
      const d = distance(p,e), a = wrap(Math.atan2(e.y-p.y,e.x-p.x)-p.angle);
      if (d < w.range && Math.abs(a) < w.spread + Math.atan2(.27,d) &&
          visible(this.map,p.x,p.y,e.x,e.y)) shots.push({e,d,a});
      if (d < 6) e.alert = Math.max(e.alert,2);
    }
    shots.sort((a,b) => a.d-b.d);
    for (const [i,{e,d}] of shots.slice(0,w.targets).entries()) {
      if(e.type==='crate'){this.openCrate(e);break;}
      if(e.type==='carrier'){
        e.hp-=w.damage;e.flash=.2;this.effect('impact',{x:e.x,y:e.y,kind:'carrier'},.24);
        if(e.hp<=0)this.disableCarrier(e);continue;
      }
      const strength=w.id==='scattergun'?w.damage*(i?.55:d<3.6?1:.69):w.damage;
      e.hp-=strength;
      const heavy=e.type==='brute'||e.type==='boss',
        interrupt=w.id==='scattergun'||(!heavy&&e.staggerLock<=0)||(strength>55&&e.staggerLock<=0);
      e.flash=.24;e.stun=interrupt?(w.id==='carbine'?.13:.34):.10;
      if(interrupt){e.charge=0;e.recovery=0;e.attackTime=0;e.cooldown=Math.max(e.cooldown,.42);e.staggerLock=.72;}
      e.hitDX=Math.cos(p.angle);e.hitDY=Math.sin(p.angle);
      if(e.charge===0){this.animateEnemy(e,'hurt',e.stun);e.animAt=this.time;e.animTime=0;e.animProgress=0;}
      this.effect('impact',{x:e.x,y:e.y,kind:e.type},.24);
      if(e.hp>0)this.emit('enemy-stagger',{x:e.x,y:e.y,type:e.type});
      if (e.hp <= 0) {
        e.alive=false;e.deadAt=this.time;e.dissolve=0;e.moving=0;this.animateEnemy(e,'dissolve',.85);
        this.effect('dissolve',{x:e.x,y:e.y,kind:e.type},.85);
        this.score += e.type === 'warden' ? 380 : 110;
        this.emit('banish',{type:e.type,x:e.x,y:e.y});
      }
    }
    const target=shots[0]?.e,dx=Math.cos(p.angle),dy=Math.sin(p.angle);
    let length=w.range;
    if(!target) for(let d=.2;d<=w.range;d+=.18){if(wall(this.map,p.x+dx*d,p.y+dy*d)){length=d-.13;break;}}
    const tx=target?target.x:p.x+dx*length,ty=target?target.y:p.y+dy*length;
    p.tool.contact=target?1:0;
    this.effect('pulse',{x:p.x,y:p.y,tx,ty,kind:target?.type||'air',weaponId:this.weaponId},.16);
    if(w.id==='scattergun')for(const {e} of shots.slice(1,w.targets)){
      this.effect('pulse',{x:p.x,y:p.y,tx:e.x,ty:e.y,kind:e.type,weaponId:w.id},.13);
    }
    this.emit('pulse',{hit:shots.length>0,x:p.x,y:p.y,tx,ty,weaponId:this.weaponId});
    return true;
  }
  dash(){return false;} // old control intentionally retired
  hurt(amount) {
    const p = this.player;
    if (p.hit > .15) return;
    p.hp = Math.max(0,p.hp-amount);
    p.hit = .55;
    this.emit('hit',{amount,x:p.x,y:p.y});
    if (p.hp === 0) {
      this.status = 'dead'; this.objective = 'Связь потеряна';
      this.notify('Оператор не отвечает.',60); this.emit('dead');
    }
  }
  tick(dt, input = {}) {
    if (this.status !== 'playing' || !Number.isFinite(dt) || dt <= 0) return;
    dt = Math.min(dt,.075);
    this.time += dt; this.elapsed += dt; this.stageTime += dt;
    if (this.time >= this.messageUntil) this.message = '';
    const p = this.player;
    this.pulseCooldown = Math.max(0,this.pulseCooldown-dt);
    p.flash = Math.max(0,p.flash-dt); p.hit = Math.max(0,p.hit-dt);
    const tool=p.tool;
    tool.t+=dt;tool.heat=Math.max(0,tool.heat-dt*.62);
    tool.kick=Math.max(0,tool.kick-dt*5.25);tool.contact=Math.max(0,tool.contact-dt*4);
    if(this.reloadTime>0){
      this.reloadTime=Math.max(0,this.reloadTime-dt);
      tool.state='reload';tool.progress=cap(1-this.reloadTime/this.reloadTotal,0,1);
      if(!this.reloadTime){
        const slot=this.loadout[this.weaponId],n=Math.min(this.weapon.mag-slot.ammo,slot.reserve);
        slot.ammo+=n;slot.reserve-=n;this.toolState('idle');
        this.emit('reload-complete',{weaponId:this.weaponId,x:p.x,y:p.y});
      }
    }
    const power=this.ammo>0?1:0;
    tool.charge=Math.min(1,Math.max(0,1-this.pulseCooldown/this.weapon.delay),power);
    const wasReady=tool.ready;tool.ready=this.pulseCooldown<=0&&power>=1&&!this.reloadTime;
    if(!wasReady&&tool.ready)this.emit('tool-ready',{x:p.x,y:p.y});
    if(tool.state==='pulse'&&tool.t>.12){tool.state='recover';tool.t=0;}
    const duration={pulse:.12,recover:.26,interact:.48,dash:.30,empty:.22,idle:0}[tool.state];
    if(duration&&tool.t>=duration){tool.state='idle';tool.t=0;tool.progress=1;}else if(tool.state!=='reload')tool.progress=duration?cap(tool.t/duration,0,1):1;
    for(let i=this.effects.length-1;i>=0;i--){
      const fx=this.effects[i];fx.age+=dt;fx.progress=cap(fx.age/fx.life,0,1);
      if(fx.age>=fx.life)this.effects.splice(i,1);
    }
    const num = n => Number.isFinite(n) ? cap(n,-1,1) : 0;
    const f = num(input.forward), s = num(input.strafe);
    p.pitch=cap(p.pitch+(Number.isFinite(input.pitch)?input.pitch:0),-.5,.5);
    const wantSprint=!!input.sprint && Math.hypot(f,s)>.09;
    if(p.sprintBlocked && p.energy>=26 && !input.sprint)p.sprintBlocked=false;
    const sprinting=wantSprint&&!p.sprintBlocked&&p.energy>0;
    const speed=(sprinting?4.85:3.2)*dt/Math.max(1,Math.hypot(f,s));
    const fromX = p.x, fromY = p.y;
    const look = Number.isFinite(input.look) ? cap(input.look,-1,1) : 0;
    const turnDelta=num(input.turn)*2.55*dt+look;
    p.turn+=(cap(turnDelta/(dt*3.1),-1,1)-p.turn)*Math.min(1,dt*14);
    p.strafe+=(s-p.strafe)*Math.min(1,dt*12);
    p.angle=wrap(p.angle+turnDelta);
    const c=Math.cos(p.angle),a=Math.sin(p.angle);
    slide(this.map,p,(f*c-s*a)*speed,(f*a+s*c)*speed,.21);
    const movingDist=Math.hypot(p.x-fromX,p.y-fromY);
    const before=p.sprinting;
    p.sprinting=sprinting&&movingDist>dt*.20;
    if(p.sprinting){
      p.energy=Math.max(0,p.energy-dt*19);
      if(p.energy<=0){p.sprintBlocked=true;p.sprinting=false;}
    }else p.energy=Math.min(100,p.energy+dt*15);
    if(before!==p.sprinting)this.emit(p.sprinting?'sprint-start':'sprint-stop',{x:p.x,y:p.y,exhausted:p.sprintBlocked});
    const movement = Math.hypot(p.x-fromX,p.y-fromY)/(dt*3.2);
    p.moving += (Math.min(1,movement)-p.moving)*Math.min(1,dt*12);
    const motion=Math.hypot(p.x-fromX,p.y-fromY);
    p.stride=wrap(p.stride+motion*5);
    this.footDistance+=motion;
    if(this.footDistance>=1.14){
      this.footDistance%=1.14;this.emit('step',{x:p.x,y:p.y,surface:this.map[p.y|0][p.x|0]});
    }
    if(this.stage===2 && this.map[p.y|0][p.x|0]==='~' && Math.floor(this.stageTime*1.4)!==Math.floor((this.stageTime-dt)*1.4)) this.hurt(5);
    if(this.status!=='playing')return;
    if(this.hold>0){
      this.hold=Math.max(0,this.hold-dt);
      if(!this.hold){const b=this.entities.find(o=>o.type==='beacon');this.openGate();this.completeBeat(b,'Кабина у восточного люка. ИВА ждёт вас внутри.');}
    }
    for(let i=this.enemyZones.length-1;i>=0;i--){
      const z=this.enemyZones[i];z.remaining-=dt;
      if(z.remaining>0)continue;
      this.enemyZones.splice(i,1);
      this.effect('wave',{x:z.x,y:z.y,tx:z.tx,ty:z.ty,kind:z.kind,radius:z.radius,weaponVariant:z.weaponVariant},.3);
      this.emit('enemy-attack',{x:z.x,y:z.y,type:z.kind,tx:z.tx,ty:z.ty,radius:z.radius,weaponVariant:z.weaponVariant,burstIndex:2});
      if(visible(this.map,z.x,z.y,p.x,p.y)&&Math.hypot(p.x-z.tx,p.y-z.ty)<z.radius)this.hurt(z.damage);
      if(this.status!=='playing')return;
    }
    const flowKey = Math.floor(p.y)*this.map[0].length + Math.floor(p.x);
    if (this.flowKey !== flowKey) { this.flowKey = flowKey; this.flow = flowField(this.map,p.x,p.y); }
    for (const e of this.entities) {
      if(!e.alive){
        if(e.deadAt!==null&&e.anim==='dissolve'){e.animTime=this.time-e.deadAt;e.dissolve=cap(e.animTime/.85,0,1);e.animProgress=e.dissolve;}
        continue;
      }
      if(e.type==='carrier'){
        this.updateCarrier(e,dt);
      }else if (this.isHostile(e)) {
        if(e.spawnHeight>0){
          e.spawnHeight=Math.max(0,1.5*(1-(this.time-e.spawnAt)/.7));
          if(e.spawnHeight>0)continue;
        }
        this.updateHostile(e,dt);
        if (this.status !== 'playing') break;
      } else if((e.type==='weapon'||e.type==='ammo') && distance(p,e)<.9){this.collectGear(e);
      } else if(e.type==='hazard') {
        e.active=this.stageTime%3.5<.85;e.charge=this.stageTime%3.5>2.8?.5:0;
        if(e.active && distance(p,e)<.77) this.hurt(8);
      } else if(e.type==='med'&&distance(p,e)<.54){
        if(p.hp>=99)continue;
        p.hp=Math.min(100,p.hp+34);
        e.alive = false;
        this.emit('pickup',{type:e.type,x:e.x,y:e.y});
        this.notify('Ткань стабилизирована. + Здоровье',1.8);
      }
    }
    this.updatePrompt();
  }
  updateHostile(e,dt){
    const p=this.player,profile=enemies[e.type],range=distance(p,e);
    e.cooldown=Math.max(0,e.cooldown-dt);e.staggerLock=Math.max(0,e.staggerLock-dt);e.flash=Math.max(0,e.flash-dt);
    e.stun=Math.max(0,e.stun-dt);e.animTime=this.time-e.animAt;
    e.animProgress=e.animDuration?cap(e.animTime/e.animDuration,0,1):0;
    e.moving=Math.max(0,e.moving-dt*3);
    if(e.stun>0&&e.charge===0){
      this.animateEnemy(e,'hurt',.34);
      const stagger=Math.max(0,e.stun)*1.9;
      this.enemyMove(e,e.hitDX*stagger*dt,e.hitDY*stagger*dt,dt);
      return;
    }
    if(e.attackTime>0){
      this.animateEnemy(e,'attack',.2);
      e.attackTime=Math.max(0,e.attackTime-dt);
      if(!e.attackTime){e.recovery=.26;this.animateEnemy(e,'recover',.26);}return;
    }
    if(e.recovery>0){
      e.recovery=Math.max(0,e.recovery-dt);this.animateEnemy(e,'recover',.26);return;
    }
    e.sense-=dt;
    if(e.sense<=0){e.sees=range<7.9&&visible(this.map,e.x,e.y,p.x,p.y);e.sense=.12+(e.phase%1)*.04;}
    const seen=e.sees,old=e.alert;
    e.alert=seen?4.3:Math.max(0,e.alert-dt);
    const d={x:e.x,y:e.y,type:e.type,weaponVariant:e.weaponVariant};
    if(!old&&e.alert)this.emit('enemy-alert',d);
    if(e.charge>0){
      this.animateEnemy(e,'charge',profile[3]);e.charge=Math.max(0,e.charge-dt);e.animProgress=1-e.charge/profile[3];e.moving*=1-dt*8;
      if(!e.charge){
        const melee=e.type==='shade';
        const radius=e.weaponVariant==='flare'?1.32:e.weaponVariant==='burst'?.95:e.weaponVariant==='needle'?.72:.64;
        this.animateEnemy(e,'attack',.2);e.attackTime=.2;e.cooldown=profile[5];e.attacks++;
        this.effect('wave',{x:e.x,y:e.y,tx:e.aimX,ty:e.aimY,kind:e.type,radius,weaponVariant:e.weaponVariant},.36);
        this.emit('enemy-attack',{...d,tx:e.aimX,ty:e.aimY,radius});
        if(e.weaponVariant==='burst'&&this.enemyZones.length<12){
          this.enemyZones.push({x:e.x,y:e.y,tx:e.aimX,ty:e.aimY,remaining:.34,radius:radius*.83,kind:e.type,weaponVariant:e.weaponVariant,damage:9});
          this.effect('warning',{x:e.aimX,y:e.aimY,tx:e.aimX,ty:e.aimY,radius:radius*.83,kind:e.type,weaponVariant:e.weaponVariant},.34);
        }
        // Every attack marks the intended zone before it resolves. The close-range
        // entities surge a little toward the *locked* point; wall sliding prevents clipping.
        if(melee){
          const ax=e.aimX-e.x,ay=e.aimY-e.y,len=Math.hypot(ax,ay),l=Math.max(0,Math.min(e.type==='shade'?.29:.41,len-.28));
          if(len>.001)this.enemyMove(e,ax*l/len,ay*l/len,dt);
        }
        if(visible(this.map,e.x,e.y,p.x,p.y)&&Math.hypot(p.x-e.aimX,p.y-e.aimY)<radius)this.hurt(profile[4]);
      }return;
    }
    if(!e.alert){
      this.animateEnemy(e,'idle');
      // Small recognizable patrols, never random teleporting. Heavy sentries remain at their post.
      if(e.type==='shade'||e.type==='drone'){
        const tx=e.homeX+Math.cos(this.stageTime*.55+e.phase)*.8,ty=e.homeY+Math.sin(this.stageTime*.55+e.phase)*.8;
        const dx=tx-e.x,dy=ty-e.y,len=Math.hypot(dx,dy);
        if(len>.1){const k=Math.min(1,dt*.58/len);this.enemyFace(e,Math.atan2(dy,dx),dt);this.enemyMove(e,k*dx,k*dy,dt);}
      }
      return;
    }
    this.animateEnemy(e,'alert');
    if(seen&&e.cooldown<=0&&range<profile[2]){
      e.charge=profile[3];e.aimX=p.x;e.aimY=p.y;this.enemyFace(e,Math.atan2(p.y-e.y,p.x-e.x),.35);
      this.animateEnemy(e,'charge',profile[3]);this.emit('charge',{...d,tx:e.aimX,ty:e.aimY,duration:e.charge});return;
    }
    let tx=p.x,ty=p.y;
    if(!seen){
      const w=this.map[0].length,x=e.x|0,y=e.y|0;let best=this.flow[y*w+x];
      if(best<=0)return;
      for(const [dx,dy] of dirs){
        const nx=x+dx,ny=y+dy,v=this.flow[ny*w+nx];
        if(v>=0&&v<best){best=v;tx=nx+.5;ty=ny+.5;}
      }
    }else{
      const angle=Math.atan2(p.y-e.y,p.x-e.x);
      this.enemyFace(e,angle,dt);
      if(range<profile[2]*.86){
        if(e.type==='drone'){
          const ang=angle+Math.PI/2*(e.attacks%2?1:-1);
          tx=e.x+Math.cos(ang);ty=e.y+Math.sin(ang);
        }else if(e.type==='warden'&&range<1.8){
          tx=e.x-Math.cos(angle);ty=e.y-Math.sin(angle);
        }else if(e.type==='boss'&&range<3.5){
          const side=(e.attacks%2?1:-1);tx=e.x+Math.cos(angle+side*1.68);ty=e.y+Math.sin(angle+side*1.68);
        }else return;
      }
    }
    const dx=tx-e.x,dy=ty-e.y,len=Math.hypot(dx,dy);
    if(!seen&&len>.001)this.enemyFace(e,Math.atan2(dy,dx),dt);
    if(len>.001){
      const k=Math.min(1,profile[1]*dt/len);let mx=k*dx,my=k*dy;
      for(const other of this.actors)if(other!==e&&other.alive){
        const ax=e.x-other.x,ay=e.y-other.y,l=Math.hypot(ax,ay);
        if(l>.001&&l<.65){mx+=ax/l*(.65-l)*dt;my+=ay/l*(.65-l)*dt;}
      }
      this.enemyMove(e,mx,my,dt);
    }
  }
}

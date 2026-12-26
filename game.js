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
 carbine:{id:'carbine',name:'ARC-4',mag:20,damage:36,range:10,delay:.15,spread:.085,targets:1,reload:1.35,description:'Быстрые последовательные импульсы'}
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
  district('Убежище узла С-17','Последний маршрут закрыт. Из глубины тоннеля идёт сообщение: «Предел работает… берите питание в убежище».',28,19,[2,9],[
    [1,8,26,3,'='],[3,2,3,3,'1'],[9,2,1,4,'1'],[9,6,5,1,'4'],[13,2,3,3,'4'],
    [4,13,3,4,'1'],[9,12,5,2,'1'],[14,15,3,2,'4'],[18,2,2,4,'3'],[18,13,2,4,'3'],
    [22,1,1,17,'1'],[24,2,2,4,'3'],[24,14,2,3,'3']
  ],[
    obj('switch',7,5,'Распределитель убежища','shelter-power'),obj('terminal',18,9,'Пульт тоннельных ворот','crank'),
    obj('door',22,9,'Тоннельные ворота','main-gate'),obj('door',10,6,'Служебная перемычка','service'),obj('exit',25,9,'Выход на Красную линию'),
    {...obj('log',4,11,'Письмо с платформы'),text:'«Раньше мы спускались сюда ждать поезда. Теперь ждём, когда погаснет небо». На полях: распределитель в северной комнате.'},
    {...obj('log',13,5,'Журнал дежурного'),text:'«ИВА хранит не карту. Она хранит последние сообщения людей. С-17 связан с лабораторией Предела». '},
    obj('crate',8,11,'Склад убежища'),obj('med',14,11,'Аптечка'),arm('pistol',6,9),ammo('pistol',11,9,40),obj('med',24,11,'Аптечка'),
    obj('shade',16,3),obj('shade',16,14),obj('drone',20,7),obj('warden',24,7),obj('drone',24,12),obj('carrier',17,9,'Небесный дозор')
  ]),
  district('Красная линия','Тоннель завален, но служебная линия ещё жива. На посту диспетчера должна остаться схема свободного пути.',32,19,[2,9],[
    [1,8,30,3,'='],[3,2,3,3,'1'],[9,2,3,2,'3'],[5,12,5,3,'4'],[12,3,2,3,'4'],
    [16,3,4,2,'1'],[14,13,4,3,'3'],[20,12,2,4,'4'],[23,1,1,17,'1'],[26,3,3,3,'3'],[25,14,3,2,'4']
  ],[
    {...obj('log',7,5,'Схема диспетчера','route-clue'),text:'«Путь А завален, путь В возвращает к убежищу. Единственный проход к Пределу — путь Б». Найдите пульт Б на платформе.'},
    obj('terminal',12,8,'Путь А','route-a'),obj('terminal',15,8,'Путь Б','route-b'),obj('terminal',18,8,'Путь В','route-c'),
    obj('door',23,9,'Перевод маршрута','main-gate'),obj('exit',28,9,'Станция Предел'),
    {...obj('log',10,11,'Письмо машиниста'),text:'«Если станция погасла, не ждите состав. Переходите по служебной линии. ИВА услышит поезд, которого не было». '},
    ammo('pistol',8,9,30),obj('med',13,11,'Аптечка'),obj('crate',19,11,'Склад транспортной службы'),
    obj('shade',16,11),obj('drone',20,7),obj('warden',21,11),obj('shade',26,11),obj('drone',28,7),obj('carrier',18,9,'Небесный дозор')
  ]),
  district('Лаборатория Предела','В вентиляции слышны обрывки голосов. ИВА за переборкой; нужен ключ из поста наблюдения, чтобы осушить камеру.',28,21,[2,3],[
    [9,6,12,5,'~'],[13,6,2,5,'='],[3,7,3,4,'2'],[5,2,2,3,'2'],[11,2,2,2,'5'],
    [18,2,3,2,'5'],[23,4,3,2,'4'],[1,13,26,1,'2'],[4,15,4,3,'5'],[14,15,2,4,'2'],[20,16,2,3,'4']
  ],[
    obj('crate',8,3,'Контейнер ключа','fuse'),obj('generator',22,9,'Пульт изоляции камеры','pump'),obj('door',12,13,'Переборка Предела'),
    obj('loot',10,16,'Архивный дрон ИВА','rescue'),obj('exit',24,17,'Промышленный лифт'),
    {...obj('log',2,5,'Протокол испытаний'),text:'«Никакой портал не открывался. Предел лишь заставил пространство повторять чужие секунды. Перекройте камеру; мостки сухие». '},
    {...obj('log',17,12,'Последний образец'),text:'«Архив ИВА переносит память станции. Помощь с поверхности отозвана. Единственный подъёмник ведёт на промышленный разлом». '},
    arm('carbine',4,3),ammo('carbine',10,5,45),ammo('pistol',22,8,20),ammo('carbine',18,17,35),
    obj('warden',16,11),obj('shade',16,4),obj('drone',24,11),obj('shade',9,18),obj('brute',23,16),obj('drone',24,19),
    ammo('carbine',13,9,30),obj('med',12,15,'Аптечка'),obj('med',22,17,'Аптечка'),obj('carrier',20,11,'Небесный дозор'),
    obj('hazard',14,9,'Аномалия камеры')
  ]),
  district('Эхо комплекса','ИВА не может расшифровать сообщения: два резервных архива хранят разные части истории. Найдите их до запуска стабилизатора.',30,22,[2,10],[
    [1,9,28,3,'='],[4,3,3,4,'2'],[11,1,1,5,'5'],[11,7,1,8,'5'],[11,16,1,5,'5'],
    [14,3,4,3,'4'],[18,7,3,2,'2'],[15,13,2,4,'5'],[6,14,3,4,'4'],
    [21,3,2,5,'3'],[24,1,1,20,'2'],[26,3,2,4,'4'],[26,15,2,3,'4']
  ],[
    {...obj('log',8,5,'Архив А · команда «Порог»','record-a'),text:'«Предел не связывался с другим миром. Аппаратура записала обычные голоса в замкнутой петле. Люди всё ещё в архиве». '},
    {...obj('log',20,16,'Архив Б · команда «Тишина»','record-b'),text:'«Ошибка была в реконструкции времени. Остановить её можно, удерживая две записи в одном архиве. Стабилизатор на центральной площадке». '},
    obj('generator',15,10,'Стабилизатор записей','stabilizer'),obj('door',11,10,'Служебная галерея','service'),
    obj('door',24,10,'Шлюз комплекса','main-gate'),obj('exit',28,10,'Выход в промзону'),
    {...obj('log',5,12,'Личный дневник'),text:'«Пытаюсь помнить настоящее. Каждый день одно и то же сообщение, но голос уже не мой». '},
    ammo('carbine',7,10,45),ammo('pistol',17,11,30),obj('med',13,11,'Аптечка'),obj('med',22,15,'Аптечка'),
    obj('crate',18,12,'Резерв комплексной службы'),obj('hazard',19,10,'Эхо записи'),
    obj('shade',9,16),obj('drone',14,7),obj('warden',17,7),obj('brute',22,11),obj('shade',21,19),obj('drone',27,12),obj('carrier',19,10,'Небесный дозор')
  ]),
  district('Разлом промзоны','Наверху ничего не осталось целым. ИВА слышит старый грузовой подъёмник. Запустите тягу, вызовите кабину и уходите.',30,21,[3,10],[
    [2,9,27,3,'='],[1,3,28,1,'~'],[1,17,28,1,'~'],[6,3,2,1,'='],[21,17,2,1,'='],
    [8,5,3,3,'5'],[15,4,5,3,'4'],[8,14,4,2,'5'],[14,13,2,3,'5'],[19,13,3,3,'4'],
    [13,8,1,1,'5'],[13,12,1,1,'5'],[23,5,2,3,'3'],[26,1,1,19,'3']
  ],[
    obj('generator',7,12,'Пульт тяги подъёмника','traction'),obj('beacon',13,10,'Аварийный маяк ИВА','beacon'),
    obj('switch',22,10,'Резервная линия','boost'),obj('door',26,10,'Люк кабины'),obj('exit',28,10,'Грузовая кабина'),
    {...obj('log',5,8,'Записка сменщика'),text:'«Кран обрывает свет, но кабина ещё ходит. Если в шахте гудит сирена, держитесь на площадке до открытия люка». '},
    {...obj('log',24,8,'Терминал диспетчера'),text:'«ИВА, если слышишь: уводи их. Мы оставили питание на резервной линии». '},
    obj('med',23,12,'Аптечка'),obj('crate',5,13,'Неповреждённый ящик'),obj('hazard',15,10,'Разлом'),obj('hazard',20,10,'Эхо'),
    arm('carbine',5,10),ammo('carbine',12,10,85),ammo('carbine',22,11,40),ammo('pistol',11,12,30),
    obj('med',11,7,'Аптечка'),obj('med',24,10,'Аптечка'),
    obj('boss',20,7),obj('drone',17,16),obj('warden',13,6),obj('brute',18,11),obj('shade',12,13),obj('drone',24,8),obj('shade',24,15),obj('warden',28,13),obj('carrier',15,10,'Небесный дозор')
  ]),
  district('Последняя станция','Кабина вывела вас к последней станции. Передайте архив ИВА, переждите последнее эхо и уйдите к открытому выходу.',32,23,[3,11],[
    [1,10,30,3,'='],[5,3,4,4,'1'],[10,4,2,3,'4'],[14,3,4,5,'5'],
    [20,4,3,4,'3'],[10,15,3,4,'4'],[16,17,4,3,'5'],[20,14,3,3,'4'],
    [26,1,1,21,'3'],[28,3,2,5,'4'],[28,16,2,4,'3']
  ],[
    obj('terminal',12,11,'Передатчик архива ИВА','transmit'),obj('beacon',18,15,'Укрытие от эха','final-shelter'),
    obj('door',26,11,'Последний шлюз','main-gate'),obj('exit',29,11,'Открытая дорога'),
    {...obj('log',7,8,'Открытая частота'),text:'«С-17 слышит вас. Не пытайтесь вернуть старый мир; просто донесите имена. Когда эхо стихнет, шлюз откроется». '},
    {...obj('log',24,12,'Последнее сообщение'),text:'«Сегодня на частоте снова живые голоса. Мы ждём вас на другой стороне». '},
    ammo('carbine',8,11,50),ammo('pistol',13,12,30),ammo('carbine',22,11,35),obj('med',14,12,'Аптечка'),obj('med',24,11,'Аптечка'),
    obj('crate',7,14,'Последний запас'),obj('hazard',16,11,'Эхо частоты'),obj('hazard',22,13,'Последний разлом'),
    obj('shade',10,9),obj('warden',19,9),obj('drone',22,10),obj('shade',15,15),obj('brute',24,13),obj('boss',24,8),obj('drone',29,13),
    obj('carrier',19,11,'Небесный дозор')
  ])
];
const enemies={shade:[45,2.25,1.05,.38,18,1.2],warden:[92,1.24,5.1,.78,20,1.85],drone:[42,2.05,4.5,.55,14,1.55],brute:[125,1.5,3.4,.85,32,2.1],boss:[185,1.5,5.3,1.1,30,1.9]};
// Static arcade encounter markers. No dynamic routing or real-world targeting systems.
const landingPads=[[[17,11,'shade'],[20,9,'drone']],[[19,9,'shade'],[21,10,'drone']],[[20,12,'warden'],[23,10,'drone'],[23,8,'shade']],[[17,10,'drone'],[20,11,'warden'],[22,10,'shade']],[[17,9,'drone'],[19,10,'brute'],[22,9,'warden']],[[20,11,'warden'],[21,12,'drone'],[25,10,'brute']]];
export const DIFFICULTIES=Object.freeze({easy:Object.freeze({name:'История',damage:.72,speed:.88,tempo:1.18,heal:42,startReserve:42,wave:2}),normal:Object.freeze({name:'Нормально',damage:1,speed:1,tempo:1,heal:32,startReserve:30,wave:3}),hard:Object.freeze({name:'Выживание',damage:1.18,speed:1.07,tempo:.90,heal:26,startReserve:26,wave:3})});
export const SAVE_VERSION=1;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const finite=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const keysExactly=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>own(o,k));
function validatedSave(input){
  try{
    if(typeof input==='string'){if(input.length>16000)return null;input=JSON.parse(input);}
    const s=input;
    if(!keysExactly(s,['version','difficulty','chapter','score','elapsed','stagesCleared','hp','weaponId','loadout'])||
      s.version!==SAVE_VERSION||typeof s.difficulty!=='string'||!own(DIFFICULTIES,s.difficulty)||!Number.isInteger(s.chapter)||!finite(s.chapter,1,LEVELS.length)||
      s.stagesCleared!==s.chapter-1||!Number.isInteger(s.score)||!finite(s.score,0,1e7)||!finite(s.elapsed,0,604800)||
      !finite(s.hp,1,100)||typeof s.weaponId!=='string'||!own(WEAPONS,s.weaponId)||!keysExactly(s.loadout,['pistol','carbine']))return null;
    for(const id of Object.keys(WEAPONS)){
      const slot=s.loadout[id];
      if(!keysExactly(slot,['owned','ammo','reserve'])||typeof slot.owned!=='boolean'||
        !Number.isInteger(slot.ammo)||!finite(slot.ammo,0,WEAPONS[id].mag)||!Number.isInteger(slot.reserve)||!finite(slot.reserve,0,150)||
        (!slot.owned&&slot.ammo!==0))return null;
    }
    if(!s.loadout.pistol.owned||!s.loadout[s.weaponId].owned)return null;
    return {version:SAVE_VERSION,difficulty:s.difficulty,chapter:s.chapter,score:s.score,elapsed:s.elapsed,stagesCleared:s.stagesCleared,hp:s.hp,weaponId:s.weaponId,
      loadout:{pistol:{...s.loadout.pistol},carbine:{...s.loadout.carbine}}};
  }catch(_){return null;}
}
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
    this.onEvent=null;this.difficulty='normal';this.rules=DIFFICULTIES.normal;this.totalStages=LEVELS.length;
    this.setup(1);
  }
  setup(stage, carry = null) {
    const {map, entities, spawn, name, briefing} = loadLevel(stage-1);
    this.stage=stage;this.stageName=name;this.visualStage=Math.ceil(stage/2);this.stageTag=['shelter','redline','annex','echo','fracture','terminus'][stage-1];
    this.map = map; this.entities = entities;
    this.player = {
      ...spawn, pitch:0, angle:0, hp:carry ? Math.min(100,carry.hp+this.rules.heal) : 100,
      energy:100,flash:0,hit:0,moving:0,dashing:0,sprinting:false,sprintBlocked:false,turn:0,strafe:0,stride:0,
      tool:{state:'idle',t:0,progress:1,kick:0,charge:1,heat:0,ready:true,contact:0},
    };
    if(!carry||!this.loadout){this.loadout=initialLoadout();this.loadout.pistol.reserve=this.rules.startReserve;this.weaponId='pistol';}
    this.player.weapon=this.weaponId;
    this.reloadTime=0;this.reloadTotal=0;this.cores=0;
    this.required=[2,2,3,3,3,3][stage-1];this.routeClue=false;this.records=[];
    this.mapRevision=(this.mapRevision||0)+1;
    this.hold=0; this.footDistance=0; this.hasFuse=false; this.rescued=stage>3;
    this.actors=entities.filter(e=>this.isHostile(e));
    this.carrier=entities.find(e=>e.type==='carrier');this.alarm={state:'patrol',remaining:0,waves:0,spawned:0,sector:stage};
    this.interactives=entities.filter(e=>actionNames[e.type]);
    this.viewRevision=0;this.effects=[];this.enemyZones=[];
    this.environment={power:stage<=2?.68:stage<=4?.82:.63,blackout:false,anomalyPhase:'idle',anomalyRemaining:0,shake:0,stageTag:this.stageTag,visualStage:this.visualStage,blackoutTriggered:false,machinery:0};
    this.stageTime=0;this.pulseCooldown=0;
    this.flowKey = -1; this.flow = null;
    this.near = null; this.prompt = '';
    this.notify(briefing, 5.5);
    this.setObjective();
    this.checkpoint={stage,stageName:name,difficulty:this.difficulty,score:this.score,elapsed:this.elapsed,time:this.time,stagesCleared:this.stagesCleared,
      hp:this.player.hp,weaponId:this.weaponId,loadout:JSON.parse(JSON.stringify(this.loadout))};
  }
  restartCheckpoint(){
    if(!this.checkpoint)return this.start();
    const c=this.checkpoint;
    this.time=c.time;this.elapsed=c.elapsed;this.score=c.score;this.stagesCleared=c.stagesCleared;
    this.loadout=JSON.parse(JSON.stringify(c.loadout));this.weaponId=c.weaponId;
    this.difficulty=c.difficulty||'normal';this.rules=DIFFICULTIES[this.difficulty];this.setup(c.stage,{hp:Math.max(0,c.hp-this.rules.heal)});this.player.hp=c.hp;this.checkpoint=c;this.status='playing';
    this.emit('checkpoint',{x:this.player.x,y:this.player.y,stage:c.stage,restored:true});return true;
  }
  setDifficulty(id){
    if((this.status==='playing'||this.status==='paused')||!own(DIFFICULTIES,id))return false;
    this.difficulty=id;this.rules=DIFFICULTIES[id];return true;
  }
  exportSave(){
    if(!this.checkpoint||this.status==='menu'||this.status==='victory')return null;
    const c=this.checkpoint;
    return validatedSave({version:SAVE_VERSION,difficulty:c.difficulty,chapter:c.stage,score:c.score,elapsed:c.elapsed,stagesCleared:c.stagesCleared,
      hp:c.hp,weaponId:c.weaponId,loadout:JSON.parse(JSON.stringify(c.loadout))});
  }
  importSave(payload){
    const s=validatedSave(payload);if(!s)return false;
    this.difficulty=s.difficulty;this.rules=DIFFICULTIES[s.difficulty];
    this.time=this.elapsed=s.elapsed;this.score=s.score;this.stagesCleared=s.stagesCleared;
    this.loadout=s.loadout;this.weaponId=s.weaponId;this.setup(s.chapter,{hp:Math.max(0,s.hp-this.rules.heal)});
    this.player.hp=s.hp;this.checkpoint.hp=s.hp;this.status='playing';
    this.emit('checkpoint',{x:this.player.x,y:this.player.y,stage:this.stage,restored:true,imported:true});return true;
  }
  start() {
    this.time = 0; this.elapsed = 0; this.score = 0; this.stagesCleared = 0;
    this.setup(1);this.status='playing';this.emit('start');this.emit('checkpoint',{x:this.player.x,y:this.player.y,stage:1});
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
    let cue;
    switch(this.stage){
      case 1:cue=[['shelter-power','Восстановите свет в северной комнате'],['crank','Откройте тоннельные ворота с платформы'],['exit','Выйдите на Красную линию']];break;
      case 2:cue=[['route-clue','Найдите диспетчерскую схему свободного пути'],['route-b','Выберите свободный путь по схеме диспетчера'],['exit','Пройдите через открытый маршрут']];break;
      case 3:cue=[['fuse','Найдите ключ в посту наблюдения'],['pump','Откройте сухую переборку пультом изоляции'],['rescue','Заберите архив ИВА из нижнего зала'],['exit','Доставьте ИВА к комплексу Эхо']];break;
      case 4:cue=[[this.records.includes('record-a')?'record-b':'record-a','Восстановите первый резервный архив'],[this.records.includes('record-a')?'record-b':'record-a','Восстановите второй резервный архив'],['stabilizer','Объедините обе записи в стабилизаторе'],['exit','Выйдите из комплекса Эхо']];break;
      case 5:cue=[['traction','Запустите тягу грузового подъёмника'],['beacon','Подайте сигнал маяком ИВА'],['boost','Дождитесь кабины. Резерв справа ускорит подъём'],['exit','Войдите в прибывшую грузовую кабину']];break;
      default:cue=[['transmit','Передайте архив ИВА на открытой частоте'],['final-shelter','Доберитесь до укрытия от последнего эха'],['final-shelter','Переждите последнее эхо и дождитесь шлюза'],['exit','Войдите в открытый последний шлюз']];
    }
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
        for(const [x,y,type] of landingPads[this.stage-1].slice(0,this.rules.wave)){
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
    this.prompt=e?(e.id==='shelter-power'?'Восстановить свет':e.id==='traction'?'Запустить тягу':e.id==='fuse'?'Взять плавкий ключ':e.type==='exit'?(this.security?'Сначала устраните десант':this.stage>=5?'Войти в эвакуационную кабину':'Войти в подъёмник'):actionNames[e.type]):'';
  }
  openGate(id='main-gate'){
    const e=this.entities.find(o=>o.type==='door'&&o.id===id)|| (id==='main-gate'?this.entities.find(o=>o.type==='door'&&o.id!=='service'):null);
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
      this.notify(e.text||'Запись повреждена. Осталось только имя ИВА.',8);
      if(!e.active)this.score+=35;e.active=true;this.emit('log',d);
      if(e.id==='route-clue'&&!this.routeClue){this.routeClue=true;this.emit('route-clue',{...d,stage:this.stage});this.completeBeat(e,e.text);}
      if(e.id.startsWith('record-')&&!this.records.includes(e.id)){this.records.push(e.id);this.emit('record-recover',{...d,stage:this.stage,count:this.records.length});this.completeBeat(e,e.text);}
      return true;
    }
    if(e.type==='crate')return this.openCrate(e);
    if(e.type==='terminal'){
      if(e.id.startsWith('route-')){
        if(!this.routeClue){this.notify('Нужна схема диспетчера. Ищите запись в северной комнате.');return false;}
        if(e.id!=='route-b'){this.notify(e.id==='route-a'?'Путь А завален. Сверьте схему.':'Путь В замкнут на убежище. Сверьте схему.');this.emit('route-wrong',{...d,stage:this.stage});return false;}
        e.active=true;this.openGate();this.environment.machinery=1;this.emit('route-correct',{...d,stage:this.stage});this.emit('machinery',{...d,stage:this.stage,phase:'route'});
        this.completeBeat(e,'Свободный путь Б открыт. Перейдите на станцию Предел.');this.updatePrompt();return true;
      }
      if(e.id==='transmit'){
        if(this.cores!==0)return false;e.active=true;this.environment.machinery=1;
        this.emit('archive-transmit',{...d,stage:this.stage});this.completeBeat(e,'Архив ИВА передан. Последнее эхо приближается — доберитесь до отмеченного укрытия.');this.updatePrompt();return true;
      }
      if(this.stage===1&&this.cores!==1){this.notify('Без света пульт не отвечает. Сначала восстановите питание.');this.emit('blocked',d);return false;}
      e.active=true;this.emit('terminal',d);this.openGate();this.environment.machinery=1;
      this.emit('machinery',{...d,stage:this.stage,phase:'gate'});
      this.completeBeat(e,'Привод гудит. Ворота медленно разошлись: впереди лабораторный шлюз.');this.updatePrompt();return true;
    }
    if(e.type==='generator'){
      if(e.id==='stabilizer'){
        if(this.records.length!==2){this.notify('Стабилизатор ждёт обе записи А и Б.');return false;}
        e.active=true;this.environment.machinery=1;this.environment.power=1;this.openGate('service');this.openGate();
        this.emit('machinery',{...d,stage:this.stage,phase:'stabilize'});
        this.completeBeat(e,'Записи согласованы. Служебная галерея раскрылась, выход в промзону открыт.');this.updatePrompt();return true;
      }
      if(e.id==='traction'){
        if(this.cores!==0)return false;e.active=true;this.environment.power=1;this.environment.machinery=1;
        this.emit('machinery',{...d,stage:this.stage,phase:'traction'});
        this.completeBeat(e,'Тяга включена. Теперь маяк ИВА может вызвать кабину.');this.updatePrompt();return true;
      }
      if(!this.hasFuse){this.notify('Пустое гнездо: нужен ключ из аварийного шкафа.');this.emit('blocked',d);return false;}
      this.hasFuse=false;e.active=true;
      this.map=this.map.map(r=>r.replace(/~/g,'='));
      this.openGate();this.environment.power=1;this.environment.machinery=1;this.emit('generator',d);this.emit('machinery',{...d,stage:this.stage,phase:'isolate'});this.completeBeat(e,'Камера осушена; свет вернулся. За переборкой пульсирует архив ИВА.');this.updatePrompt();return true;
    }
    if(e.type==='loot'){
      if(this.cores!==2){this.notify('Сначала откачайте воду.');return false;}
      e.alive=false;this.rescued=true;this.emit('loot',d);this.completeBeat(e,'ИВА хранит голоса пропавших. Несите архив к промышленному лифту.');this.updatePrompt();return true;
    }
    if(e.type==='beacon'){
      if(e.id==='final-shelter'){
        if(this.cores===1)return this.enterShelter(e);
        this.notify(this.cores===0?'Сначала передайте архив ИВА.':'Дождитесь открытия шлюза.');return false;
      }
      if(this.cores!==1){this.notify('Маяк ждёт тягу подъёмника.');return false;}
      e.active=true;this.hold=15;this.emit('beacon',d);this.completeBeat(e,'Маяк ответил! До кабины 15 секунд. Можно подключить резерв.');this.updatePrompt();return true;
    }
    if(e.type==='switch'){
      if(e.id==='shelter-power'){
        if(this.cores!==0)return false;e.active=true;
        this.environment.blackout=false;this.environment.blackoutTriggered=true;this.environment.power=1;
        this.environment.shake=.33;this.emit('power-restore',{...d,stage:this.stage});this.openGate('service');this.emit('machinery',{...d,stage:this.stage,phase:'bypass'});
        this.completeBeat(e,'Свет пошёл по тоннелю. Пульт ворот снова работает.');this.updatePrompt();return true;
      }
      if(this.cores!==2){this.notify(this.cores<2?'Нет сигнала: сначала включите маяк.':'Кабина уже здесь.');return false;}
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
        this.notify('За шлюзом впервые не повторяется ни один голос. ИВА передаёт имена С-17. Вы дошли до открытой дороги.',60);this.emit('victory',d);}
      else {this.setup(this.stage+1,p);this.emit('stage',{stage:this.stage,x:this.player.x,y:this.player.y});this.emit('checkpoint',{stage:this.stage,x:this.player.x,y:this.player.y});}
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
      if(fresh){slot.owned=true;slot.ammo=this.weaponId===id?slot.ammo:WEAPONS[id].mag;slot.reserve=Math.min(150,slot.reserve+WEAPONS[id].mag*2);this.selectWeapon(id);}
      else slot.reserve=Math.min(150,slot.reserve+WEAPONS[id].mag);
      this.notify(fresh?'Найдено оружие: '+WEAPONS[id].name:'Дополнительный запас: '+WEAPONS[id].name,2.1);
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
      this.notify('Нет боезапаса. Выберите другое оружие, найдите запас или начните с контрольной точки.',1.2);
      this.toolState('empty');this.pulseCooldown=.22;p.tool.ready=false;
      this.emit('dry',{weaponId:this.weaponId,x:p.x,y:p.y});return false;
    }
    slot.ammo--;
    p.flash=.24;this.pulseCooldown=w.delay;
    this.toolState('pulse');p.tool.kick=w.id==='carbine'?.72:1;p.tool.heat=Math.min(1,p.tool.heat+.27);p.tool.ready=false;p.tool.charge=0;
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
      const strength=w.damage;
      e.hp-=strength;
      const heavy=e.type==='brute'||e.type==='boss',
        interrupt=!heavy&&e.staggerLock<=0;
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
  enterShelter(e){
    if(this.stage!==6||this.cores!==1||e.active)return false;
    e.active=true;this.hold=10;this.environment.shake=.45;
    this.emit('shelter-enter',{x:e.x,y:e.y,type:e.type,stage:this.stage});
    this.completeBeat(e,'Дождитесь окончания эха. Шлюз откроется через 10 секунд.');this.updatePrompt();return true;
  }
  updateEnvironment(dt){
    const env=this.environment,p=this.player,emit=(name,phase)=>this.emit(name,{x:p.x,y:p.y,type:'environment',stage:this.stage,phase});
    env.shake=Math.max(0,env.shake-dt*.9);
    env.machinery=Math.max(0,env.machinery-dt*.55);
    if(this.stage===1){
      if(!env.blackoutTriggered&&p.x>4.5){env.blackoutTriggered=true;env.blackout=true;env.power=.18;env.shake=.7;
        this.notify('Свет погас. Резервный распределитель в северной комнате.',3.2);emit('blackout','loss');}
      return;
    }
    // Entirely fictional, ambient periodic distortion. No physical hazard or damage here.
    const cycle=this.visualStage===2?10:this.stage===6?7.8:8.5,phase=this.stageTime%cycle;
    const warning=this.visualStage===2?7.2:5.4,active=warning+1.35,finish=active+.60;
    const next=phase>=warning&&phase<active?'warning':phase>=active&&phase<finish?'active':'idle';
    if(next!==env.anomalyPhase){
      env.anomalyPhase=next;
      if(next==='warning'){env.shake=.18;emit('anomaly-warning','warning');}
      if(next==='active'){env.shake=.85;emit('anomaly-pulse','active');}
    }
    env.anomalyRemaining=next==='warning'?active-phase:next==='active'?finish-phase:0;
    const base=this.visualStage===2?(this.cores>=2?1:.82):(this.cores>=1?1:.63);
    env.power=next==='active'?base*.32:next==='warning'?base*.76:base;
  }
  tick(dt, input = {}) {
    if (this.status !== 'playing' || !Number.isFinite(dt) || dt <= 0) return;
    dt = Math.min(dt,.075);
    this.time+=dt;this.elapsed+=dt;this.stageTime+=dt;this.updateEnvironment(dt);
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
    if(this.stage===3 && this.map[p.y|0][p.x|0]==='~' && Math.floor(this.stageTime*1.4)!==Math.floor((this.stageTime-dt)*1.4)) this.hurt(5);
    if(this.status!=='playing')return;
    if(this.stage===6&&this.cores===1){const e=this.entities.find(o=>o.id==='final-shelter');if(e&&distance(p,e)<1.25)this.enterShelter(e);}
    if(this.hold>0){
      this.hold=Math.max(0,this.hold-dt);
      if(!this.hold){const b=this.entities.find(o=>o.type==='beacon');this.openGate();this.environment.machinery=1;this.emit('machinery',{x:b.x,y:b.y,stage:this.stage,phase:'arrival'});this.completeBeat(b,this.stage===6?'Эхо стихло. Последний шлюз открыт — выходите!':'Кабина у восточного люка. Архив ИВА готов к эвакуации.');}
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
        e.active=this.environment.anomalyPhase==='active';e.charge=this.environment.anomalyPhase==='warning'?this.environment.anomalyRemaining:0;
        if(e.active&&distance(p,e)<1.1)this.environment.shake=Math.max(this.environment.shake,.28);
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
      this.animateEnemy(e,'charge',e.chargeDuration||profile[3]);e.charge=Math.max(0,e.charge-dt);e.animProgress=1-e.charge/(e.chargeDuration||profile[3]);e.moving*=1-dt*8;
      if(!e.charge){
        const melee=e.type==='shade';
        const radius=e.weaponVariant==='flare'?1.32:e.weaponVariant==='burst'?.95:e.weaponVariant==='needle'?.72:.64;
        this.animateEnemy(e,'attack',.2);e.attackTime=.2;e.cooldown=profile[5]*this.rules.tempo;e.attacks++;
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
        if(visible(this.map,e.x,e.y,p.x,p.y)&&Math.hypot(p.x-e.aimX,p.y-e.aimY)<radius)this.hurt(Math.max(1,Math.round(profile[4]*this.rules.damage)));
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
      e.charge=e.chargeDuration=profile[3]*this.rules.tempo;e.aimX=p.x;e.aimY=p.y;this.enemyFace(e,Math.atan2(p.y-e.y,p.x-e.x),.35);
      this.animateEnemy(e,'charge',e.chargeDuration||profile[3]);this.emit('charge',{...d,tx:e.aimX,ty:e.aimY,duration:e.charge});return;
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
      const k=Math.min(1,profile[1]*this.rules.speed*dt/len);let mx=k*dx,my=k*dy;
      for(const other of this.actors)if(other!==e&&other.alive){
        const ax=e.x-other.x,ay=e.y-other.y,l=Math.hypot(ax,ay);
        if(l>.001&&l<.65){mx+=ax/l*(.65-l)*dt;my+=ay/l*(.65-l)*dt;}
      }
      this.enemyMove(e,mx,my,dt);
    }
  }
}

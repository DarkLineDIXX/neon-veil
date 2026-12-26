/* NEON VEIL: deterministic simulation, no browser dependencies. */
export const LEVELS = [
  {
    name: 'Релейный зал',
    briefing: 'Сектор 01. Канал молчит. Восстановите два узла сигнала.',
    layout: [
      '###################',
      '#@.....#....c.....#',
      '#......#..........#',
      '#..11..#..111.....#',
      '#..11..#..1e1..s..#',
      '#.................#',
      '#..###....###..####',
      '#.....s...........#',
      '####...##.##......#',
      '#..m...#...#...11.#',
      '#......#...#...11.#',
      '#..####....###....#',
      '#........s........#',
      '#...11.......###..#',
      '#....c..##....X...#',
      '###################',
    ],
  },
  {
    name: 'Шахта отражений',
    briefing: 'Сектор 02. Смотритель собирает заряд перед ударом. Уйдите с его линии.',
    layout: [
      '######################',
      '#@...#.....c.........#',
      '#....#...22....22....#',
      '#........22..W22...s.#',
      '####...######....#####',
      '#...........#........#',
      '#.222.s.....#..222...#',
      '#.2e2...##..#..2c2...#',
      '#.......##...........#',
      '####..######...##..###',
      '#.......#.......#....#',
      '#..22...#..22...#..m.#',
      '#..22......22s..#....#',
      '#......######...#....#',
      '#..s............#....#',
      '#.####.....###.......#',
      '#.c........#..W..X...#',
      '######################',
    ],
  },
  {
    name: 'Сердце завесы',
    briefing: 'Сектор 03. Последняя линия связи. Возвращайтесь к шлюзу после настройки.',
    layout: [
      '########################',
      '#@....#.......#........#',
      '#.....#..33...#...c....#',
      '#........33.......33...#',
      '#..####.....#####..3...#',
      '#...c.#..s..#..........#',
      '#.....#.....#...W......#',
      '#..3..####..#..##..##..#',
      '#..3...s....#..........#',
      '#..####.....#..33......#',
      '#....e..##.....33..s...#',
      '#####...##...######....#',
      '#..............#......m#',
      '#...33...W.....#.......#',
      '#...33....##...#...33..#',
      '#..c......##.......33..#',
      '#...###.......###....X.#',
      '#........s.............#',
      '########################',
    ],
  },
];

const TAU = Math.PI * 2;
const cap = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const symbols = {s:'shade', W:'warden', c:'core', m:'med', e:'cell', X:'exit'};
const SOLID = /[#123]/;

export function loadLevel(index) {
  const {layout, name, briefing} = LEVELS[index];
  const entities = [];
  let spawn;
  const width = layout[0].length;
  const map = layout.map((row, y) => {
    if (row.length !== width) throw new Error(`Неровная карта ${index + 1}, строка ${y + 1}: ${row.length} ≠ ${width}`);
    return row.replace(/[@sWcmeX]/g, (char, x) => {
      const pos = {x: x + .5, y: y + .5};
      if (char === '@') spawn = pos;
      else {
        const type = symbols[char];
        const hp = type === 'warden' ? (index === 2 ? 122 : 96) : 45;
        entities.push({...pos, type, alive:true, phase:(x * .61 + y * .27) % TAU, hp, maxHp:hp,
          cooldown:.7 + ((x+y)%5)*.14, alert:0, charge:0, stun:0, flash:0});
      }
      return '.';
    });
  });
  return {map, entities, spawn, name, briefing};
}

export function wall(map, x, y) {
  const c = map[Math.floor(y)]?.[Math.floor(x)];
  return !c || SOLID.test(c);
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
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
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
      ...spawn, angle:0, hp:carry ? Math.min(100,carry.hp+24) : 100,
      energy:100, flash:0, hit:0, moving:0, dashing:0,
    };
    this.cores = 0;
    this.required = entities.filter(e => e.type === 'core').length;
    this.stageTime = 0; this.pulseCooldown = 0; this.dashCooldown = 0;
    this.dashVector = [0,0]; this.energyDelay = 0;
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
  notify(text, duration = 2.8) {
    this.message = text; this.messageUntil = this.time + duration;
  }
  setObjective() {
    this.objective = this.cores < this.required
      ? `Восстановите узлы сигнала: ${this.cores}/${this.required}`
      : this.stage === LEVELS.length ? 'Доберитесь до эвакуационного шлюза' : 'Пройдите через шлюз в следующий сектор';
  }
  nearest() {
    return this.entities.reduce((best, e) => {
      if (!e.alive || !['core','exit'].includes(e.type)) return best;
      const d = distance(this.player,e);
      if (d > 1.22 || (best && distance(this.player,best) <= d) ||
          !visible(this.map,this.player.x,this.player.y,e.x,e.y)) return best;
      return e;
    },null);
  }
  interact() {
    if (this.status !== 'playing') return false;
    const e = this.nearest();
    if (!e) { this.notify('Подойдите к узлу сигнала или шлюзу.',1.5); return false; }
    if (e.type === 'core') {
      e.alive = false;
      this.cores++; this.score += 200;
      this.player.energy = Math.min(100,this.player.energy+20);
      this.setObjective();
      const done = this.cores === this.required;
      this.notify(done ? 'Сигнал восстановлен. Шлюз открыт.' : `Узел восстановлен · ${this.cores}/${this.required}`);
      for (const m of this.entities) if (m.alive && this.isHostile(m) && distance(m,e) < 6) m.alert = Math.max(3,m.alert);
      this.emit('core',{done});
      return true;
    }
    if (this.cores < this.required) {
      this.notify(`Шлюз заперт. Осталось узлов: ${this.required-this.cores}.`,2);
      this.emit('blocked'); return false;
    }
    this.stagesCleared++;
    this.score += 400;
    if (this.stage === LEVELS.length) {
      this.status = 'victory';
      this.objective = 'Эвакуация завершена';
      this.notify('Передача принята. Вы выбрались.',60);
      this.emit('victory');
    } else {
      this.setup(this.stage+1,this.player);
      this.emit('stage',{stage:this.stage});
    }
    return true;
  }
  isHostile(e) { return e.type === 'shade' || e.type === 'warden'; }
  pulse() {
    if (this.status !== 'playing' || this.pulseCooldown > 0) return false;
    const p = this.player;
    if (p.energy < 16) {
      this.notify('Импульс заряжается.',.9);
      this.pulseCooldown = .15;
      this.emit('blocked'); return false;
    }
    p.energy -= 16; p.flash = .24; this.energyDelay = .34; this.pulseCooldown = .38;
    const shots = [];
    for (const e of this.entities) {
      if (!e.alive || !this.isHostile(e)) continue;
      const d = distance(p,e), a = wrap(Math.atan2(e.y-p.y,e.x-p.x)-p.angle);
      if (d < 7.6 && Math.abs(a) < .13 + Math.atan2(.27,d) &&
          visible(this.map,p.x,p.y,e.x,e.y)) shots.push({e,d,a});
      if (d < 6) e.alert = Math.max(e.alert,2);
    }
    shots.sort((a,b) => a.d-b.d);
    for (const [i,{e,d}] of shots.slice(0,2).entries()) {
      e.hp -= (i ? 25 : (d < 4.5 ? 56 : 44));
      e.flash = .24; e.stun = .34; e.charge = 0; e.cooldown = Math.max(e.cooldown,.65);
      if (e.hp <= 0) {
        e.alive = false;
        this.score += e.type === 'warden' ? 380 : 110;
        this.emit('banish',{type:e.type});
      }
    }
    this.emit('pulse',{hit:shots.length>0});
    return true;
  }
  dash() {
    if (this.status !== 'playing' || this.dashCooldown > 0 || this.player.energy < 22) return false;
    const p = this.player;
    p.energy -= 22; this.energyDelay = .4; this.dashCooldown = .92; p.dashing = .18;
    this.dashVector = [Math.cos(p.angle),Math.sin(p.angle)];
    this.emit('dash'); return true;
  }
  hurt(amount) {
    const p = this.player;
    if (p.hit > .15 || p.dashing > 0) return;
    p.hp = Math.max(0,p.hp-amount);
    p.hit = .55;
    this.emit('hit',{amount});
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
    this.dashCooldown = Math.max(0,this.dashCooldown-dt);
    this.energyDelay = Math.max(0,this.energyDelay-dt);
    p.flash = Math.max(0,p.flash-dt); p.hit = Math.max(0,p.hit-dt);
    if (this.energyDelay === 0) p.energy = Math.min(100,p.energy+18*dt);
    const num = n => Number.isFinite(n) ? cap(n,-1,1) : 0;
    const f = num(input.forward), s = num(input.strafe);
    const speed = 3.2*dt/Math.max(1,Math.hypot(f,s));
    const fromX = p.x, fromY = p.y;
    const look = Number.isFinite(input.look) ? cap(input.look,-1,1) : 0;
    p.angle = wrap(p.angle + num(input.turn)*2.55*dt + look);
    if (p.dashing > 0) {
      const dashStep = Math.min(p.dashing,dt) * 10;
      slide(this.map,p,this.dashVector[0]*dashStep,this.dashVector[1]*dashStep,.21);
      p.dashing = Math.max(0,p.dashing-dt);
    } else {
      const c = Math.cos(p.angle), a = Math.sin(p.angle);
      slide(this.map,p,(f*c-s*a)*speed,(f*a+s*c)*speed,.21);
    }
    const movement = Math.hypot(p.x-fromX,p.y-fromY)/(dt*3.2);
    p.moving += (Math.min(1,movement)-p.moving)*Math.min(1,dt*12);
    const flowKey = Math.floor(p.y)*this.map[0].length + Math.floor(p.x);
    if (this.flowKey !== flowKey) { this.flowKey = flowKey; this.flow = flowField(this.map,p.x,p.y); }
    for (const e of this.entities) {
      if (!e.alive) continue;
      if (this.isHostile(e)) {
        this.updateHostile(e,dt);
        if (this.status !== 'playing') break;
      } else if ((e.type === 'med' || e.type === 'cell') && distance(p,e) < .54) {
        const stat = e.type === 'med' ? 'hp' : 'energy';
        if (p[stat] >= 99) continue;
        p[stat] = Math.min(100,p[stat]+(stat === 'hp' ? 34 : 55));
        e.alive = false;
        this.emit('pickup',{type:e.type});
        this.notify(stat === 'hp' ? 'Ткань стабилизирована. + Здоровье' : 'Ячейка поглощена. + Энергия',1.8);
      }
    }
    this.near = this.nearest()?.type ?? null;
    this.prompt = this.near === 'core' ? 'Настроить узел' : this.near === 'exit' ?
      (this.cores === this.required ? 'Открыть шлюз' : 'Проверить шлюз') : '';
  }
  updateHostile(e, dt) {
    const p = this.player;
    e.cooldown = Math.max(0,e.cooldown-dt); e.stun = Math.max(0,e.stun-dt);
    e.flash = Math.max(0,e.flash-dt);
    if (e.stun > 0) return;
    const range = distance(p,e);
    const sees = range < 7.6 && visible(this.map,e.x,e.y,p.x,p.y);
    const warden = e.type === 'warden';
    e.alert = sees ? 5.5 : Math.max(0,e.alert-dt);
    if (e.alert <= 0) return;
    if (warden && e.charge > 0) {
      e.charge -= dt;
      if (e.charge <= 0) {
        e.charge = 0;
        if (sees && range < 5.15 && Math.hypot(p.x-e.aimX,p.y-e.aimY) < .83) this.hurt(24);
        e.cooldown = 2.15;
      }
      return;
    }
    if (sees && e.cooldown <= 0) {
      if (warden && range < 4.8) {
        e.charge = .72; e.aimX = p.x; e.aimY = p.y;
        this.notify('Смотритель заряжает поле. В сторону!',.9);
        this.emit('charge'); return;
      }
      if (!warden && range < .78) {
        this.hurt(17+this.stage*2);
        e.cooldown = 1.12;
        return;
      }
    }
    const minimum = warden ? 2.65 : .58;
    if (sees && range < minimum) return;
    let tx = p.x, ty = p.y;
    if (!sees) {
      const w = this.map[0].length, x = Math.floor(e.x), y = Math.floor(e.y);
      let best = this.flow[y*w+x];
      for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx = x+dx, ny = y+dy, d = this.flow[ny*w+nx];
        if (d >= 0 && d < best) { best = d; tx = nx+.5; ty = ny+.5; }
      }
    }
    const dx = tx-e.x, dy = ty-e.y, length = Math.hypot(dx,dy);
    if (length < .001) return;
    const step = Math.min(length,dt*(warden ? 1.18 : 1.57 + this.stage*.13));
    let nx = dx/length*step, ny = dy/length*step;
    // Slight separation when creatures converge in a doorway.
    for (const other of this.entities) {
      if (other === e || !other.alive || !this.isHostile(other)) continue;
      const dist = distance(e,other);
      if (dist > .01 && dist < .65) {
        nx += (e.x-other.x)/dist*(.65-dist)*dt;
        ny += (e.y-other.y)/dist*(.65-dist)*dt;
      }
    }
    slide(this.map,e,nx,ny,.19);
  }
}

import { Game, WEAPONS } from './game.js?v=0.8.0';
import { Renderer } from './render.js?v=0.8.0';
import { GameAudio } from './audio.js?v=0.8.0';
import { Viewmodel } from './viewmodel.js?v=0.8.0';

const $ = id => document.getElementById(id);
const game = new Game();
const renderer = new Renderer($('screen'));
const viewmodel = new Viewmodel($('viewmodel'));
const keys = new Set();
const input = {forward:0, strafe:0, turn:0};
let moveX=0, moveY=0, look=0, pitch=0, last=0, previous='', muted=false;
let sprintPointer=null, pulsePointer=null, pulseHeld=false, feedbackUntil=0, feedback='', lastStage=0;
let overlayElapsed=0, hitchCount=0,lastP95=0;
let accumulator=0, hudElapsed=0, frames=0, fpsTime=0, measuredFps=0, renderElapsed=0, rafSamples=[], firstFrame=true;
let movePointer=null, lookPointer=null, lookX=0, lookY=0, dragPointer=null, mouseX=0, mouseY=0;
const overlay=$('overlay'), canvas=$('screen'), body=document.body;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const isTouch=()=>matchMedia('(any-pointer: coarse)').matches;
const storage={get(key, def){try{return localStorage.getItem(key)??def;}catch{return def}},set(key,v){try{localStorage.setItem(key,v)}catch{}}};
let best=Number(storage.get('neon-veil-best','0'))||0;
muted=storage.get('neon-veil-muted','0')==='1';
const audio=new GameAudio();
let volume=clamp(Number(storage.get('neon-veil-volume','65'))||0,0,100);
let quality=storage.get('neon-veil-quality','low');
if(!['auto','low','medium','high'].includes(quality))quality='auto';
function unlockAudio(){if(!muted)audio.unlock()}
for(const el of document.querySelectorAll('[data-slot]'))el.addEventListener('click',()=>{if(game.status==='playing'){unlockAudio();game.selectWeapon(el.dataset.slot)}});

audio.setVolume(volume/100);audio.setMuted(muted);
game.onEvent=(event,detail)=>{
  audio.event(event,detail,game);
  viewmodel.event?.(event,detail);
  if(event==='pulse'&&!(feedback==='banish'&&game.time<feedbackUntil)){feedback=detail?.hit?'hit':'pulse';feedbackUntil=game.time+.19;}
  if(event==='banish'){feedback='banish';feedbackUntil=game.time+.28;}
  if(event==='blocked'||event==='dry'){feedback='blocked';feedbackUntil=game.time+.24;}
  if(event==='start'||event==='stage'||event==='checkpoint'){feedback='';feedbackUntil=0;}if(event==='start'){hitchCount=0;lastP95=0;}
};
function soundToggle(){
  muted=!muted;storage.set('neon-veil-muted',muted?'1':'0');
  audio.setMuted(muted);
  $('muteButton')?.setAttribute('aria-pressed',String(muted));
  $('muteButton')?.setAttribute('title',muted?'Включить звук':'Выключить звук');
  if(!muted) unlockAudio();
}
$('muteButton')?.setAttribute('aria-pressed',String(muted));
$('muteButton')?.addEventListener('click',soundToggle);
const qualityInput=$('graphicsQuality'), volumeInput=$('volume');
function applyQuality(next){
  if(!['auto','low','medium','high'].includes(next))return;
  quality=next;storage.set('neon-veil-quality',quality);renderer.setQuality?.(quality);viewmodel.setQuality?.(quality);
  setText('renderMode',[renderer.stats?.backend||renderer.mode||quality,renderer.stats?.quality].filter(Boolean).join(' · '));
}
if(qualityInput){qualityInput.value=quality;qualityInput.addEventListener('change',()=>applyQuality(qualityInput.value))}
if(volumeInput){volumeInput.value=volume;volumeInput.addEventListener('input',()=>{volume=clamp(Number(volumeInput.value),0,100);storage.set('neon-veil-volume',String(volume));audio.setVolume(volume/100)})}
applyQuality(quality);
$('restartButton')?.addEventListener('click',()=>{clearInput();unlockAudio();game.restart()});
function clearInput(){
  keys.clear();pulseHeld=false;pulsePointer=null;sprintPointer=null;moveX=moveY=look=pitch=accumulator=0;movePointer=lookPointer=dragPointer=null;
  const knob=$('moveKnob');
  knob?.style.setProperty('--move-x','0px');knob?.style.setProperty('--move-y','0px');
}
function releaseMouse(){if(document.pointerLockElement===canvas) document.exitPointerLock?.()}
function togglePause(){
  if(game.status==='playing'){game.pause();clearInput();releaseMouse();}
  else if(game.status==='paused'){game.resume();unlockAudio()}
}
function activeAction(action){
  unlockAudio();
  if(game.status==='playing') game[action]?.();
}
const startButton=$('startButton');
if(viewmodel.ready && typeof viewmodel.ready.then==='function'){
  startButton.disabled=true;
  const unlock=()=>{startButton.disabled=false;setText('assetStatus','')};
  setText('assetStatus','Загрузка моделей…');viewmodel.ready.then(ok=>{unlock();if(!ok)setText('assetStatus','Часть моделей недоступна')},unlock);
}
startButton?.addEventListener('click',()=>{
  unlockAudio();clearInput();
  if(game.status==='paused')game.resume();
  else if(game.status==='menu') game.start();
  else if(game.status==='dead'&&game.checkpoint&&typeof game.restartCheckpoint==='function')game.restartCheckpoint();
  else game.restart();
});
$('pauseButton')?.addEventListener('click',togglePause);
$('fullscreenButton')?.addEventListener('click',async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
});
for(const [id,action] of [['pulseButton','pulse'],['interactButton','interact'],['cycleButton','cycleWeapon'],['reloadButton','reload']]){
  const el=$(id);
  el?.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();
    if(action==='pulse'){pulsePointer=e.pointerId;try{el.setPointerCapture(e.pointerId)}catch{}}
    activeAction(action)
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])el?.addEventListener(name,e=>{if(pulsePointer===e.pointerId)pulsePointer=null;});
  el?.addEventListener('click',e=>{if(e.detail===0)activeAction(action)});
}
const sprintButton=$('sprintButton');
sprintButton?.addEventListener('pointerdown',e=>{if(game.status!=='playing')return;e.preventDefault();sprintPointer=e.pointerId;try{sprintButton.setPointerCapture(e.pointerId)}catch{}});
for(const kind of ['pointerup','pointercancel','lostpointercapture'])sprintButton?.addEventListener(kind,e=>{if(sprintPointer===e.pointerId)sprintPointer=null;});
document.addEventListener('keydown',e=>{
  const controls=['Digit1','Digit2','KeyQ','KeyR','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','KeyE','Escape','KeyP'];
  if(controls.includes(e.code) && (game.status==='playing'||e.code==='Escape'))e.preventDefault();
  if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)togglePause();return}
  if(game.status!=='playing')return;
  keys.add(e.code);
  if(e.repeat)return;
  if(e.code==='Space')activeAction('pulse');
  if(e.code==='KeyE')activeAction('interact');
  if(e.code==='KeyQ')activeAction('cycleWeapon');
  if(e.code==='KeyR')activeAction('reload');
  if(/^Digit[1-2]$/.test(e.code))game.selectWeapon(['pistol','carbine'][Number(e.code.slice(-1))-1]);
});
document.addEventListener('keyup',e=>keys.delete(e.code));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&game.status==='playing')togglePause()});
window.addEventListener('blur',clearInput);
document.addEventListener('pointerlockchange',()=>{
  if(!document.pointerLockElement&&game.status==='playing')clearInput();
});
canvas.addEventListener('pointerdown',e=>{
  if(game.status!=='playing'||e.pointerType==='touch')return;
  unlockAudio();
  if(document.pointerLockElement===canvas){if(e.button===0){pulseHeld=true;activeAction('pulse')}return;}
  // Optional desktop pointer lock. Drag-to-look remains available when unsupported.
  if(canvas.requestPointerLock&&!isTouch()){
    try{const p=canvas.requestPointerLock();p?.catch?.(()=>{});}catch{}
  }
  dragPointer=e.pointerId;mouseX=e.clientX;mouseY=e.clientY;
  try{canvas.setPointerCapture(e.pointerId)}catch{}
});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&game.status==='playing'){look+=e.movementX*.0029;pitch-=e.movementY*.0018}});
canvas.addEventListener('pointermove',e=>{
  if(dragPointer===e.pointerId&&document.pointerLockElement!==canvas){look+=(e.clientX-mouseX)*.006;pitch-=(e.clientY-mouseY)*.004;mouseX=e.clientX;mouseY=e.clientY}
});
canvas.addEventListener('pointerup',e=>{if(dragPointer===e.pointerId){dragPointer=null}});
canvas.addEventListener('pointercancel',()=>{dragPointer=null});
document.addEventListener('pointerup',e=>{if(e.button===0)pulseHeld=false;});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',e=>{if(game.status==='playing'){e.preventDefault();game.cycleWeapon(e.deltaY<0?-1:1)}},{passive:false});
const pad=$('movePad'),knob=$('moveKnob');
function updateMove(e){
  const r=pad.getBoundingClientRect(),rad=Math.max(20,Math.min(r.width,r.height)*.38);
  const x=e.clientX-(r.left+r.width/2),y=e.clientY-(r.top+r.height/2);
  const len=Math.hypot(x,y),scale=len>rad?rad/len:1;
  moveX=x*scale/rad;moveY=-y*scale/rad;
  knob?.style.setProperty('--move-x',x*scale+'px');
  knob?.style.setProperty('--move-y',y*scale+'px');
}
pad?.addEventListener('pointerdown',e=>{if(game.status!=='playing'||movePointer!==null)return;e.preventDefault();movePointer=e.pointerId;pad.setPointerCapture(e.pointerId);updateMove(e)});
pad?.addEventListener('pointermove',e=>{if(movePointer===e.pointerId)updateMove(e)});
function endMove(e){if(movePointer!==e.pointerId)return;movePointer=null;moveX=moveY=0;knob?.style.setProperty('--move-x','0px');knob?.style.setProperty('--move-y','0px')}
pad?.addEventListener('pointerup',endMove);pad?.addEventListener('pointercancel',endMove);pad?.addEventListener('lostpointercapture',endMove);
const lookPad=$('lookPad');
lookPad?.addEventListener('pointerdown',e=>{if(game.status!=='playing'||lookPointer!==null)return;e.preventDefault();lookPointer=e.pointerId;lookX=e.clientX;lookY=e.clientY;lookPad.setPointerCapture(e.pointerId)});
lookPad?.addEventListener('pointermove',e=>{if(lookPointer===e.pointerId){look+=(e.clientX-lookX)*.007;pitch-=(e.clientY-lookY)*.003;lookX=e.clientX;lookY=e.clientY}});
function endLook(e){if(lookPointer===e.pointerId)lookPointer=null}
lookPad?.addEventListener('pointerup',endLook);lookPad?.addEventListener('pointercancel',endLook);lookPad?.addEventListener('lostpointercapture',endLook);
function setText(id,value){const el=$(id);if(el&&el.textContent!==String(value))el.textContent=String(value)}
function setVisible(el,visible){el?.classList.toggle('hidden',!visible);if(el)el.hidden=!visible}
let radarKey='', radarBackground=null;
function drawRadar(){
  const c=$('radar');if(!c||!game.map||!game.player)return;
  const ctx=c.getContext('2d'), size=c.width, w=game.map[0].length,h=game.map.length;
  const step=Math.min((size-12)/w,(size-12)/h), ox=(size-w*step)/2, oy=(size-h*step)/2;
  const key=game.map.join('|')+'|'+size;
  if(key!==radarKey){
    radarKey=key;
    radarBackground=document.createElement('canvas');radarBackground.width=radarBackground.height=size;
    const r=radarBackground.getContext('2d');r.fillStyle='#090916';r.fillRect(0,0,size,size);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const ch=game.map[y][x];
      r.fillStyle=ch==='D'?'#ed8a56':/[#12345]/.test(ch)?'#494261':ch==='~'?'#213c44':ch==='='?'#283043':'#181927';
      r.fillRect(ox+x*step,oy+y*step,Math.max(1,step-.35),Math.max(1,step-.35));
    }
  }
  ctx.drawImage(radarBackground,0,0);
  for(const e of game.actors||[]){if(!e.alive||!(e.alert>0)||Math.hypot(e.x-game.player.x,e.y-game.player.y)>9)continue;ctx.fillStyle=e.charge>0?'#ffd388':'#db6a85';ctx.fillRect(ox+e.x*step-1,oy+e.y*step-1,2,2);}
  const icons={carrier:'#d9b1ff',core:'#65f6e5',terminal:'#65f6e5',switch:'#65f6e5',generator:'#f8d57d',beacon:'#f8d57d',door:'#f59c6c',exit:'#8effa9',log:'#b58aff',loot:'#b58aff',med:'#89f7a9',cell:'#85cfff',crate:'#e6be86',hazard:'#fc7495',weapon:'#ffd88a',ammo:'#adce91'};
  for(const e of game.entities||[]){
    if(!e.alive||!icons[e.type])continue;
    ctx.fillStyle=e.used||e.active?'#587981':icons[e.type];
    if(e.type==='carrier'){
      ctx.strokeStyle=e.flightState==='alert'||e.flightState==='arrive'||e.flightState==='drop'?'#ffcc98':'#c49eff';
      const x=ox+e.x*step,y=oy+e.y*step,r=Math.max(2,step*.65);
      ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();ctx.stroke();
    }else ctx.fillRect(ox+e.x*step-step*.29,oy+e.y*step-step*.29,Math.max(2,step*.58),Math.max(2,step*.58));
  }
  const q=game.waypoint;if(q&&Number.isFinite(q.x)&&Number.isFinite(q.y)){ctx.strokeStyle='#ffffff';ctx.lineWidth=1.15;ctx.strokeRect(ox+q.x*step-step*.55,oy+q.y*step-step*.55,step*1.1,step*1.1);}
  const p=game.player;
  ctx.save();ctx.translate(ox+p.x*step,oy+p.y*step);ctx.rotate(p.angle);ctx.fillStyle='#fff';
  ctx.beginPath();ctx.moveTo(step*.89,0);ctx.lineTo(-step*.54,step*.54);ctx.lineTo(-step*.54,-step*.54);ctx.closePath();ctx.fill();ctx.restore();
}
function updateMeters(p){
  setText('hp',Math.max(0,Math.round(p.hp??100)));setText('energy',Math.max(0,Math.round(p.energy??100)));
  $('hud')?.style.setProperty('--health',clamp((p.hp??100),0,100)+'%');
  $('hud')?.style.setProperty('--energy',clamp((p.energy??100),0,100)+'%');
}
function showState(){
  const playing=game.status==='playing';
  if(previous!==game.status){
    previous=game.status;
    setVisible(overlay,!playing);setVisible($('hud'),playing||game.status==='paused');setVisible($('touchControls'),playing);
    body.dataset.state=game.status;
    if(!playing){releaseMouse();clearInput()}
    if(game.status==='victory'||game.status==='dead'){
      best=Math.max(best,game.score||0);storage.set('neon-veil-best',String(best));
    }
    if(game.status==='menu'){setText('overlayTitle','NEON VEIL');setText('overlayText','Убежище С-17 эвакуировано. Последний сигнал с объекта «Предел» оборвался, аварийный выход закрыт. Пройдите вымерший узел, изучите лабораторию и доберитесь до промзоны.');setText('startButton','Начать эвакуацию')}
    if(game.status==='paused'){setText('overlayTitle','ПАУЗА');setText('overlayText','Операция приостановлена. Тьма подождёт.');setText('startButton','Продолжить')}
    if(game.status==='dead'){setText('overlayTitle','СИГНАЛ ПОТЕРЯН');setText('overlayText','Очки: '+game.score+' · Рекорд: '+best+(game.checkpoint?' · Контрольная точка: '+(game.checkpoint.stageName||game.stageName):''));setText('startButton',game.checkpoint?'С контрольной точки':'Повторить')}
    if(game.status==='victory'){setText('overlayTitle','СИГНАЛ ВОССТАНОВЛЕН');setText('overlayText','Операция завершена. Очки: '+game.score+' · Рекорд: '+best);setText('startButton','Новая операция')}
  }
  const p=game.player||{};
  updateMeters(p);
  const threat=(game.actors||[]).filter(e=>e.alive&&e.alert>0&&Math.hypot(e.x-p.x,e.y-p.y)<9);
  const imminent=threat.some(e=>e.charge>0);
  setText('threatText',imminent?'АТАКА':threat.length?'КОНТАКТ ×'+threat.length:'ТИХО');
  $('threatReadout').dataset.danger=imminent?'attack':threat.length?'alert':'quiet';
  const alarm=game.alarm||{},carrier=(game.entities||[]).find(e=>e.type==='carrier'&&e.alive);
  const state=alarm.state||carrier?.flightState||'patrol';
  const alarmNames={patrol:'Воздушный патруль',quiet:'Воздушный патруль',idle:'Воздушный патруль',alert:'ОБНАРУЖЕНЫ · вызов',called:'ОБНАРУЖЕНЫ · вызов',arrive:'НОСИТЕЛЬ ПРИБЛИЖАЕТСЯ',incoming:'НОСИТЕЛЬ ПРИБЛИЖАЕТСЯ',drop:'ВЫСАДКА ПОДКРЕПЛЕНИЯ',active:'ПОДКРЕПЛЕНИЕ В СЕКТОРЕ',depart:'Носитель отходит',departed:'Носитель покинул сектор',disabled:'Носитель отключён',clear:'Тревога снята',done:'Подкрепление прибыло',complete:'Подкрепление прибыло',cooldown:'Повторный сигнал'};
  const pending=Number(alarm.remaining)||0,hot=['alert','arrive','drop','incoming','called','active'].includes(state);
  setText('alarmText',(alarmNames[state]||'В секторе тревога')+(pending>.01?' · '+Math.ceil(pending)+'с':''));
  $('alarmReadout').dataset.alarm=hot?'hot':state==='disabled'||state==='clear'?'clear':'quiet';
  setText('alarmCount',Number(alarm.spawned)>0?'Подкрепление: '+alarm.spawned:'');
  const env=game.environment||{},phase=env.anomalyPhase||'idle',remaining=Math.max(0,Number(env.anomalyRemaining)||0);
  const seconds=remaining>.01?' · '+Math.ceil(remaining)+'с':'';
  const environment=$('environmentReadout');
  let envText='',envDetail='',envState='quiet';
  if(phase==='active'){envText='РАЗЛОМ АКТИВЕН';envDetail='Искажение поля'+seconds;envState='danger';}
  else if(phase==='warning'){envText='Аномалия нестабильна';envDetail='До выброса'+seconds;envState='warning';}
  else if(env.blackout){envText='ПИТАНИЕ ОТКЛЮЧЕНО';envDetail='В секторе темно';envState='danger';}
  else if(env.power<.9){envText='Низкое напряжение';envDetail='Питание '+Math.round(clamp(env.power,0,1)*100)+'%';envState='warning';}
  else if(env.stageTag==='annex'){envText='Питание восстановлено';envDetail='Система активна';envState='clear';}
  if(environment){environment.dataset.environment=envState;setText('environmentText',envText);setText('environmentDetail',envDetail);setVisible(environment,!!envText);}
  const security=game.security;
  const guards=Number.isFinite(security)?security:security?.remaining??0;
  setText('securityText',guards>0?'Выход закрыт · '+(security&&game.securityText?game.securityText:guards):'');


  const ready=p.tool?.ready??(game.pulseCooldown<=0);
  const toolState=p.tool?.state||'idle', id=game.weaponId||'pistol';
  const weapon=game.weapon||WEAPONS[id]||{};
  const name=weapon.label||weapon.name||({pistol:'VEIL-9',carbine:'ARC-4'}[id]);
  setText('activeWeapon',name);setText('ammoCount',String(game.ammo??0));setText('ammoReserve','/ '+(game.reserve??0));
  setText('toolState',toolState==='reload'?'ПЕРЕЗАРЯДКА':game.ammo===0?'НЕТ ПАТРОНОВ':toolState==='interact'?'КОНТАКТ':ready?'ГОТОВ':'ВОССТАНОВЛЕНИЕ');
  const slots=$('weaponSlots');
  if(slots)for(const el of slots.querySelectorAll('[data-slot]')){const owned=!!game.loadout?.[el.dataset.slot]?.owned;el.dataset.owned=String(owned);el.disabled=!owned;el.setAttribute('aria-pressed',String(el.dataset.slot===id));}
  const rb=$('reloadButton');if(rb)rb.disabled=toolState==='reload'||!(game.reserve>0);

  $('toolReadout').dataset.ready=String(ready);
  if(lastStage!==game.stage){lastStage=game.stage;setText('districtName',game.stageName||'');}
  $('crosshair').dataset.feedback=game.time<feedbackUntil?feedback:'';
  $('crosshair').dataset.ready=String(ready);
  $('hud').dataset.damage=String(p.hit>.1);$('hud').dataset.sprint=String(!!p.sprinting);$('hud').dataset.exhausted=String(!!p.sprintBlocked);
  sprintButton?.classList.toggle('active',!!p.sprinting);sprintButton?.setAttribute('aria-pressed',String(!!p.sprinting));
  $('pulseButton')?.classList.toggle('unready',!ready);
  $('interactButton')?.classList.toggle('active',!!game.prompt);

  setText('stage',String(game.stage??1).padStart(2,'0')+'/'+String(game.totalStages||3).padStart(2,'0'));setText('score',String(game.score??0).padStart(5,'0'));
  setText('objective',game.objective||'');setText('message',game.message||'');setText('prompt',game.prompt||'');
  setText('questDetails',game.questDetails||game.stageName||'');setVisible($('restartButton'),game.status==='paused'||(game.status==='dead'&&!!game.checkpoint));
  setText('fps',measuredFps||'—');setText('perfSummary',measuredFps?measuredFps+' FPS · p95 '+lastP95+' мс · задержки >50 мс: '+hitchCount:'');setText('renderMode',[renderer.stats?.backend||renderer.mode||quality,renderer.stats?.quality].filter(Boolean).join(' · '));drawRadar();
}
// Independent fixed-step simulation; rendering and HUD are decoupled.
const STEP=1/60;
function update(now){
  const elapsed=last?Math.max(0,(now-last)/1000):0;last=now;
  const dt=Math.min(.12,elapsed);
  const playing=game.status==='playing';
  if(playing){
    input.forward=clamp((keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)+moveY,-1,1);
    input.strafe=clamp((keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+moveX,-1,1);
    input.turn=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0);
    input.sprint=keys.has('ShiftLeft')||keys.has('ShiftRight')||sprintPointer!==null;
    accumulator=Math.min(accumulator+dt,STEP*5);
    let n=0;
    while(accumulator>=STEP && n++<5){
      input.look=look;input.pitch=pitch;look=pitch=0;game.tick(STEP,input);
      if((keys.has('Space')||pulseHeld||pulsePointer!==null)&&game.pulseCooldown<=0&&game.reloadTime<=0&&game.player.tool?.state!=='reload'&&(game.player.tool?.ready||(game.ammo===0&&game.reserve>0)))game.pulse();
      accumulator-=STEP;
    }
  }else accumulator=0;
  audio.update(game,dt);
  // The GPU path draws once per frame; menu/paused only 15 fps.
  renderElapsed+=dt;
  if(game.map&&game.player&&(playing||firstFrame||renderElapsed>=1/15)){
    const frameDt=Math.min(.14,renderElapsed);renderer.draw(game,frameDt);
    overlayElapsed+=frameDt;
    if(renderer.stats?.backend!=='Canvas 2D'||overlayElapsed>=1/(quality==='low'?24:30)||firstFrame){viewmodel.draw(game,Math.min(.14,overlayElapsed));overlayElapsed=0;}
    renderElapsed=0;firstFrame=false;
  }
  if(playing&&elapsed>.05)hitchCount++;
  if(playing&&elapsed>0&&elapsed<.5){frames++;fpsTime+=elapsed;rafSamples.push(elapsed);if(fpsTime>=1){measuredFps=Math.round(frames/fpsTime);frames=fpsTime=0;const sorted=rafSamples.sort((a,b)=>a-b);document.body.dataset.fps=String(measuredFps);lastP95=Math.round((sorted[Math.floor((sorted.length-1)*.95)]||0)*1000);document.body.dataset.p95Ms=String(lastP95);rafSamples=[];}}
  else if(!playing){frames=fpsTime=0;rafSamples=[];}
  hudElapsed+=dt;
  if(previous!==game.status||hudElapsed>=.10){showState();hudElapsed=0;}
  requestAnimationFrame(update);
}
const resize=()=>{renderer.resize();viewmodel.resize()};
window.addEventListener('resize',resize);
window.addEventListener('orientationchange',resize);
resize();
showState();
requestAnimationFrame(update);

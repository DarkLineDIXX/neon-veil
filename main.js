import { Game } from './game.js';
import { Renderer } from './render.js';

const $ = id => document.getElementById(id);
const game = new Game();
const renderer = new Renderer($('screen'));
const keys = new Set();
const input = {forward:0, strafe:0, turn:0};
let moveX=0, moveY=0, look=0, last=0, previous='', muted=false;
let movePointer=null, lookPointer=null, lookX=0, dragPointer=null, mouseX=0;
const overlay=$('overlay'), canvas=$('screen'), body=document.body;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const isTouch=()=>matchMedia('(any-pointer: coarse)').matches;
const storage={get(key, def){try{return localStorage.getItem(key)??def;}catch{return def}},set(key,v){try{localStorage.setItem(key,v)}catch{}}};
let best=Number(storage.get('neon-veil-best','0'))||0;
muted=storage.get('neon-veil-muted','0')==='1';
let audio=null;
function unlockAudio(){
  if(muted) return;
  try{
    audio??=new (window.AudioContext||window.webkitAudioContext)();
    if(audio.state==='suspended') audio.resume().catch(()=>{});
  }catch{}
}
// Original, non-musical synthetic UI and game sound effects.
function sfx(event){
  if(muted||!audio||audio.state!=='running')return;
  const kind=typeof event==='string'?event:event?.type;
  const profiles={
    pulse:[120,540,.12,'sawtooth',.075],dash:[90,260,.19,'triangle',.065],
    hit:[100,42,.22,'sawtooth',.07],core:[250,710,.22,'sine',.09],
    pickup:[420,810,.13,'sine',.05],stage:[110,480,.30,'triangle',.085],
    dead:[140,40,.48,'triangle',.06],victory:[220,880,.42,'sine',.07],
    blocked:[180,90,.09,'square',.025],charge:[440,610,.08,'sine',.035]
  };
  const p=profiles[kind];if(!p)return;
  const [f1,f2,d,type,amp]=p,t=audio.currentTime;
  const o=audio.createOscillator(),g=audio.createGain();
  o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+.012);
  g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(audio.destination);
  o.start(t);o.stop(t+d);o.onended=()=>{o.disconnect();g.disconnect()};
}
game.onEvent=sfx;
function soundToggle(){
  muted=!muted;storage.set('neon-veil-muted',muted?'1':'0');
  $('muteButton')?.setAttribute('aria-pressed',String(muted));
  $('muteButton')?.setAttribute('title',muted?'Включить звук':'Выключить звук');
  if(!muted) unlockAudio();
}
$('muteButton')?.setAttribute('aria-pressed',String(muted));
$('muteButton')?.addEventListener('click',soundToggle);
function clearInput(){
  keys.clear();moveX=moveY=look=0;movePointer=lookPointer=dragPointer=null;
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
$('startButton')?.addEventListener('click',()=>{
  unlockAudio();clearInput();
  if(game.status==='paused')game.resume();
  else if(game.status==='menu') game.start();
  else game.restart();
});
$('pauseButton')?.addEventListener('click',togglePause);
$('fullscreenButton')?.addEventListener('click',async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
});
for(const [id,action] of [['pulseButton','pulse'],['dashButton','dash'],['interactButton','interact']]){
  const el=$(id);
  el?.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();activeAction(action)});
  el?.addEventListener('click',e=>{if(e.detail===0)activeAction(action)});
}
document.addEventListener('keydown',e=>{
  const controls=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','KeyE','Escape','KeyP'];
  if(controls.includes(e.code) && (game.status==='playing'||e.code==='Escape'))e.preventDefault();
  if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)togglePause();return}
  if(game.status!=='playing')return;
  keys.add(e.code);
  if(e.repeat)return;
  if(e.code==='Space')activeAction('pulse');
  if(e.code==='ShiftLeft'||e.code==='ShiftRight')activeAction('dash');
  if(e.code==='KeyE')activeAction('interact');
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
  if(document.pointerLockElement===canvas){activeAction('pulse');return;}
  // Optional desktop pointer lock. Drag-to-look remains available when unsupported.
  if(canvas.requestPointerLock&&!isTouch()){
    try{const p=canvas.requestPointerLock();p?.catch?.(()=>{});}catch{}
  }
  dragPointer=e.pointerId;mouseX=e.clientX;
  try{canvas.setPointerCapture(e.pointerId)}catch{}
});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&game.status==='playing')look+=e.movementX*.0029});
canvas.addEventListener('pointermove',e=>{
  if(dragPointer===e.pointerId&&document.pointerLockElement!==canvas){look+=(e.clientX-mouseX)*.006;mouseX=e.clientX}
});
canvas.addEventListener('pointerup',e=>{if(dragPointer===e.pointerId){dragPointer=null}});
canvas.addEventListener('pointercancel',()=>{dragPointer=null});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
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
lookPad?.addEventListener('pointerdown',e=>{if(game.status!=='playing'||lookPointer!==null)return;e.preventDefault();lookPointer=e.pointerId;lookX=e.clientX;lookPad.setPointerCapture(e.pointerId)});
lookPad?.addEventListener('pointermove',e=>{if(lookPointer===e.pointerId){look+=(e.clientX-lookX)*.007;lookX=e.clientX}});
function endLook(e){if(lookPointer===e.pointerId)lookPointer=null}
lookPad?.addEventListener('pointerup',endLook);lookPad?.addEventListener('pointercancel',endLook);lookPad?.addEventListener('lostpointercapture',endLook);
function setText(id,value){const el=$(id);if(el&&el.textContent!==String(value))el.textContent=String(value)}
function setVisible(el,visible){el?.classList.toggle('hidden',!visible);if(el)el.hidden=!visible}
function drawRadar(){
  const c=$('radar');if(!c||!game.map||!game.player)return;
  const ctx=c.getContext('2d'), size=c.width, w=game.map[0].length,h=game.map.length;
  const step=Math.min((size-12)/w,(size-12)/h), ox=(size-w*step)/2, oy=(size-h*step)/2;
  ctx.clearRect(0,0,size,size);ctx.fillStyle='rgba(4,6,15,.65)';ctx.fillRect(0,0,size,size);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    ctx.fillStyle=game.map[y][x]==='.'?'#17152a':'#463b64';
    ctx.fillRect(ox+x*step,oy+y*step,Math.max(1,step-.5),Math.max(1,step-.5));
  }
  for(const e of game.entities||[]){
    if(!e.alive||!['core','exit'].includes(e.type))continue;
    ctx.fillStyle=e.type==='core'?'#67f4e6':game.cores===game.required?'#a2ffb8':'#f59469';
    ctx.beginPath();ctx.arc(ox+e.x*step,oy+e.y*step,Math.max(1.4,step*.34),0,Math.PI*2);ctx.fill();
  }
  const p=game.player;
  ctx.save();ctx.translate(ox+p.x*step,oy+p.y*step);ctx.rotate(p.angle);ctx.fillStyle='#fff';
  ctx.beginPath();ctx.moveTo(step*.85,0);ctx.lineTo(-step*.48,step*.45);ctx.lineTo(-step*.48,-step*.45);ctx.closePath();ctx.fill();ctx.restore();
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
    if(game.status==='menu'){setText('overlayTitle','NEON VEIL');setText('overlayText','Сигнал исчез. Три сектора. Соберите ядра и доберитесь до точки эвакуации.');setText('startButton','Начать операцию')}
    if(game.status==='paused'){setText('overlayTitle','ПАУЗА');setText('overlayText','Операция приостановлена. Тьма подождёт.');setText('startButton','Продолжить')}
    if(game.status==='dead'){setText('overlayTitle','СИГНАЛ ПОТЕРЯН');setText('overlayText','Очки: '+game.score+' · Рекорд: '+best);setText('startButton','Повторить')}
    if(game.status==='victory'){setText('overlayTitle','СИГНАЛ ВОССТАНОВЛЕН');setText('overlayText','Три сектора пройдены. Очки: '+game.score+' · Рекорд: '+best);setText('startButton','Новая операция')}
  }
  const p=game.player||{};
  setText('hp',Math.max(0,Math.round(p.hp??100)));setText('energy',Math.max(0,Math.round(p.energy??100)));
  setText('stage',String(game.stage??1).padStart(2,'0')+'/03');setText('score',String(game.score??0).padStart(5,'0'));
  setText('objective',game.objective||'');setText('message',game.message||'');setText('prompt',game.prompt||'');drawRadar();
  $('hud')?.style.setProperty('--health',clamp((p.hp??100),0,100)+'%');
  $('hud')?.style.setProperty('--energy',clamp((p.energy??100),0,100)+'%');
}
function update(now){
  const dt=Math.min(.05,last?(now-last)/1000:0);last=now;
  if(game.status==='playing'){
    input.forward=clamp((keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)+moveY,-1,1);
    input.strafe=clamp((keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+moveX,-1,1);
    input.turn=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0);
    input.look=look;look=0;game.tick(dt,input);
  }
  if(game.map&&game.player)renderer.draw(game,dt);
  showState();requestAnimationFrame(update)
}
window.addEventListener('resize',()=>renderer.resize());
window.addEventListener('orientationchange',()=>renderer.resize());
renderer.resize();
showState();
requestAnimationFrame(update);

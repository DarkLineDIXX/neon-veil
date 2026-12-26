import assert from 'node:assert/strict';
import {GameAudio} from './audio.js';
import {Game, LEVELS} from './game.js';
import test from 'node:test';

// Deterministic Web Audio graph test, not a real browser rendering/listening test.
// The mock tracks finite parameters, live source bounds and node disposal.
class Param {
  constructor(v=1){this.value=v}
  check(v,t){assert(Number.isFinite(v)&&Number.isFinite(t));this.value=v}
  setValueAtTime(v,t){this.check(v,t)}
  setTargetAtTime(v,t,q){assert(q>0);this.check(v,t)}
  linearRampToValueAtTime(v,t){this.check(v,t)}
  exponentialRampToValueAtTime(v,t){assert(v>0);this.check(v,t)}
  cancelScheduledValues(){}
}
let counts={contexts:0,live:0,started:0,stopped:0};
class Node{
 constructor(ctx){this.ctx=ctx;counts.live++;for(const k of ['gain','frequency','Q','playbackRate','pan','threshold','knee','ratio','attack','release'])this[k]=new Param()}
 connect(){} disconnect(){if(!this.disconnected){this.disconnected=true;counts.live--}}
 start(t){counts.started++;this.startTime=t;this.ctx.sources.add(this)}
 stop(t){if(t===undefined){this.ctx.sources.delete(this);counts.stopped++;}else this.stopTime=t;}
}
class AudioContext{
 constructor(){counts.contexts++;this.sampleRate=48000;this.state='suspended';this.currentTime=0;this.destination={};this.sources=new Set()}
 createGain(){return new Node(this)} createBiquadFilter(){return new Node(this)} createBufferSource(){return new Node(this)}
 createOscillator(){return new Node(this)} createStereoPanner(){return new Node(this)} createDynamicsCompressor(){return new Node(this)}
 createBuffer(c,n,r){let a=new Float32Array(n);return {duration:n/r,getChannelData:()=>a}}
 async resume(){await Promise.resolve();this.state='running'}
 async close(){this.state='closed'}
 tick(dt){this.currentTime+=dt;for(const x of this.sources)if(x.stopTime!==undefined&&x.stopTime<=this.currentTime){this.sources.delete(x);counts.stopped++;x.onended?.()}}
}
const entries=['rail','traction','lab','archive','rupture','station'];
const tags=['shelter','redline','annex','echo','fracture','terminus'];
const hasSample=(audio,name)=>[...audio.voices].some(v=>v.src.buffer===audio.transients[name]);
const flushResume=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve();};
const install=(t, modern, legacy)=>{
  const current=globalThis.AudioContext, fallback=globalThis.webkitAudioContext;
  globalThis.AudioContext=modern;globalThis.webkitAudioContext=legacy;
  t.after(()=>{globalThis.AudioContext=current;globalThis.webkitAudioContext=fallback;});
};

test('audio entrypoint: six campaign chapters, events, and bounded long session',async t=>{
  install(t,AudioContext,undefined);
  const audio=new GameAudio(), game=new Game();
  t.after(()=>audio.dispose());
  game.onEvent=(name,detail)=>audio.event(name,detail,game);
  audio.update(game,.16);
  assert.equal(audio.ctx,null,'no autoplay context before user gesture');
  audio.setMuted(true);assert(!audio.unlock(),'mute prevents creating context');
  audio.setMuted(false);
  assert(audio.unlock());game.start();
  await flushResume();
  assert.equal(audio.ctx.state,'running');
  assert(hasSample(audio,'rail'),'queued start plays after asynchronous unlock');
  assert.equal(LEVELS.length,6);
  for(let stage=1;stage<=LEVELS.length;stage++){
    // Exercise real chapter maps and entities; simulate an explicit transition.
    game.setup(stage); game.status='playing';
    assert.equal(game.stageTag,tags[stage-1]);
    assert.equal(game.visualStage,Math.ceil(stage/2));
    game.environment.power=1;
    audio.ctx.tick(2);game.emit('stage',{stage,x:game.player.x,y:game.player.y});
    assert(hasSample(audio,entries[stage-1]),'chapter '+stage+' entry');
    audio.update(game,.2);
    const normal=audio.low.gain.gain.value;
    game.environment.blackout=true;game.environment.power=0;
    audio.ctx.tick(1);audio.update(game,.2);
    assert(audio.low.gain.gain.value<normal,'chapter '+stage+' blackout');
    game.environment.blackout=false;game.environment.power=1;game.environment.anomalyPhase='active';game.environment.shake=.9;
    audio.ctx.tick(1);audio.update(game,.2);
    assert(audio.low.gain.gain.value>normal,'chapter '+stage+' surge');
    // 40 minutes of audio-clock time total, using the real campaign state.
    for(let step=0;step<800;step++){
      audio.ctx.tick(.5);audio.update(game,.5);
      if(step%5===0)game.emit('pulse',{x:game.player.x,y:game.player.y,weaponId:step%2?'carbine':'pistol'});
      assert(audio.voices.size<=24&&audio.ctx.sources.size<=27,'bounded graph');
    }
  }
  const routes={'route-clue':'radio','route-correct':'latch','route-wrong':'flicker','record-recover':'archive',
    'archive-transmit':'radio','shelter-enter':'shaft','checkpoint':'radio','blackout':'flicker','power-restore':'cable',
    'anomaly-warning':'cable','anomaly-pulse':'rift','machinery':'traction'};
  for(const [name,sample] of Object.entries(routes)){
    audio.ctx.tick(3);game.emit(name,{x:game.player.x,y:game.player.y,phase:'bypass'});
    assert(hasSample(audio,sample),name+' sample route');
  }
  for(const [key,buffer] of Object.entries(audio.transients)){
    let energy=0;
    for(const x of buffer.getChannelData(0)){assert(Number.isFinite(x),key);energy+=x*x;}
    assert(energy>0,key+' non-silent buffer');
  }
  game.pause();audio.update(game,.01);
  assert.equal(audio.voices.size,0);
  assert.equal(audio.ambience.gain.value,0);
  game.resume();audio.ctx.tick(.5);audio.update(game,.01);
  assert(audio.ambience.gain.value>0);
  game.emit('pulse',{weaponId:'pistol'});assert(audio.voices.size>0);
  audio.setMuted(true);assert.equal(audio.voices.size,0);assert.equal(audio.master.gain.value,0);
  audio.setMuted(false);audio.setVolume(.6);assert.equal(audio.master.gain.value,.6);
  audio.dispose();assert.equal(counts.live,0);assert.equal(audio.ctx,null);assert(!audio.unlock());
});

test('audio entrypoint supports webkit fallback without stereo/compressor',async t=>{
  class OldAudio extends AudioContext {
    constructor(){super();this.createStereoPanner=undefined;this.createDynamicsCompressor=undefined;}
  }
  install(t,undefined,OldAudio);
  // Older browser fallback also covers absent base64 decoder.
  const decode=globalThis.atob;globalThis.atob=undefined;
  t.after(()=>{globalThis.atob=decode;});
  const old=new GameAudio(),game=new Game();
  t.after(()=>old.dispose());
  game.onEvent=(name,detail)=>old.event(name,detail,game);
  assert(old.unlock());game.start();await flushResume();
  assert(hasSample(old,'rail'),'procedural chapter sample fallback');
  old.update(game,.2);game.emit('pulse',{weaponId:'pistol'});
  assert(old.voices.size>0);
  old.dispose();assert.equal(counts.live,0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { CampaignSaves, SAVE_KEY } from './persistence.js';
import { Game } from './game.js';

function memoryStorage() {
 const data=new Map();
 return {data, getItem:key=>data.get(key)??null,
  setItem:(key,value)=>data.set(key,String(value)),removeItem:key=>data.delete(key)};
}
function validate(payload) {
 const game=new Game();
 return game.importSave(payload)===true;
}
function checkpoint(chapter=1,difficulty='normal') {
 const game=new Game();
 assert.ok(game.setDifficulty(difficulty));
 game.start();
 const save=game.exportSave();
 // Build a consistent later chapter checkpoint for the public restore API.
 save.chapter=chapter;
 save.stagesCleared=chapter-1;
 save.score=chapter>1?1200:0;
 save.elapsed=chapter>1?240:0;
 assert.ok(validate(save));
 return save;
}

test('empty storage has no checkpoint and does not write automatically',()=>{
 const memory=memoryStorage();
 const saves=new CampaignSaves(validate,()=>memory);
 assert.equal(saves.state,'empty');
 assert.equal(saves.available,false);
 assert.equal(saves.snapshot(),null);
 assert.equal(memory.data.size,0);
 assert.ok(saves.statusText);
});

test('checkpoint round-trip preserves chapter, difficulty and inventory independently',()=>{
 const memory=memoryStorage();
 const saves=new CampaignSaves(validate,()=>memory);
 const source=checkpoint(4,'hard');
 assert.ok(saves.put(source));
 assert.equal(saves.state,'saved');
 source.chapter=5;
 assert.equal(JSON.parse(memory.getItem(SAVE_KEY)).chapter,4);
 const reopened=new CampaignSaves(validate,()=>memory);
 assert.equal(reopened.state,'saved');
 const snapshot=reopened.snapshot();
 assert.equal(snapshot.chapter,4);
 assert.equal(snapshot.difficulty,'hard');
 snapshot.loadout.pistol.reserve=0;
 assert.notEqual(reopened.snapshot().loadout.pistol.reserve,0);
 const game=new Game();
 assert.ok(game.importSave(reopened.snapshot()));
 assert.equal(game.stage,4);
 assert.equal(game.difficulty,'hard');
 assert.equal(game.score,1200);
});

test('malformed or incompatible checkpoint remains untouched until explicit clearing',()=>{
 const memory=memoryStorage();
 const cases=['not json','null','[]',JSON.stringify({...checkpoint(),version:999}),
  JSON.stringify({...checkpoint(3),stagesCleared:0}), 'x'.repeat(131073)];
 for(const raw of cases){
  memory.setItem(SAVE_KEY,raw);
  const saves=new CampaignSaves(validate,()=>memory);
  assert.equal(saves.state,'invalid');
  assert.equal(saves.available,false);
  assert.equal(saves.snapshot(),null);
  assert.equal(memory.getItem(SAVE_KEY),raw);
 }
});

test('denied local storage retains a session-only checkpoint and explicit clear resets it',()=>{
 const denied=()=>{throw new Error('Storage access denied')};
 const saves=new CampaignSaves(validate,denied);
 assert.equal(saves.state,'unavailable');
 assert.equal(saves.available,false);
 assert.ok(saves.put(checkpoint(2,'easy')));
 assert.equal(saves.state,'memory');
 assert.ok(saves.available);
 assert.equal(saves.snapshot().chapter,2);
 saves.clear();
 assert.equal(saves.state,'unavailable');
 assert.equal(saves.available,false);
 assert.equal(saves.snapshot(),null);
});

test('quota failure preserves prior disk checkpoint, exposes session checkpoint, and can clear explicitly',()=>{
 const memory=memoryStorage();
 memory.setItem(SAVE_KEY,JSON.stringify(checkpoint(3)));
 const saves=new CampaignSaves(validate,()=>memory);
 const old=memory.getItem(SAVE_KEY);
 memory.setItem=()=>{throw new Error('Quota exceeded')};
 assert.ok(saves.put(checkpoint(4)));
 assert.equal(saves.state,'memory');
 assert.equal(saves.snapshot().chapter,4);
 assert.equal(memory.getItem(SAVE_KEY),old);
 saves.clear();
 assert.equal(saves.state,'empty');
 assert.equal(saves.available,false);
 assert.equal(memory.getItem(SAVE_KEY),null);
});

test('unserializable and oversized writes cannot replace the previous checkpoint',()=>{
 const memory=memoryStorage();
 const saves=new CampaignSaves(validate,()=>memory);
 saves.put(checkpoint(5));
 const old=memory.getItem(SAVE_KEY);
 const circular={};circular.self=circular;
 for(const invalid of [null,undefined,circular,{text:'x'.repeat(131073)}]){
  assert.equal(saves.put(invalid),false);
  assert.equal(saves.snapshot().chapter,5);
  assert.equal(memory.getItem(SAVE_KEY),old);
 }
});

test('rejecting an invalid in-memory checkpoint does not erase disk; clearing does',()=>{
 const memory=memoryStorage();
 const saves=new CampaignSaves(validate,()=>memory);
 saves.put(checkpoint(2));
 const old=memory.getItem(SAVE_KEY);
 saves.reject();
 assert.equal(saves.state,'invalid');
 assert.equal(saves.available,false);
 assert.equal(memory.getItem(SAVE_KEY),old);
 saves.clear();
 assert.equal(memory.getItem(SAVE_KEY),null);
});

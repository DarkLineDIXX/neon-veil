// The only persistent campaign datum is the simulation's chapter checkpoint envelope.
export const SAVE_KEY='neon-veil-checkpoint-v1';
const MAX_LENGTH=128*1024;
export class CampaignSaves {
 constructor(validator,storageProvider=()=>globalThis.localStorage){
  this.validator=validator;this.storageProvider=storageProvider;this.value=null;this.state='empty';
  try{
   const store=this.storageProvider();if(!store)throw Error('storage');
   const raw=store.getItem(SAVE_KEY);if(raw===null)return;
   if(raw.length>MAX_LENGTH){this.state='invalid';return;}
   const parsed=JSON.parse(raw);
   if(!parsed||typeof parsed!=='object'||!validator(parsed)){this.state='invalid';return;}
   this.value=parsed;this.state='saved';
  }catch(err){this.state=err instanceof SyntaxError?'invalid':'unavailable';}
 }
 get available(){return this.value!==null}
 snapshot(){return this.value===null?null:JSON.parse(JSON.stringify(this.value));}
 put(value){
  if(!value||typeof value!=='object')return false;
  let serialized;try{serialized=JSON.stringify(value)}catch{return false}
  if(!serialized||serialized.length>MAX_LENGTH)return false;
  this.value=JSON.parse(serialized);
  try{const store=this.storageProvider();if(!store)throw Error('storage');store.setItem(SAVE_KEY,serialized);this.state='saved';}
  catch{this.state='memory';}
  return true;
 }
 clear(){
  this.value=null;
  try{const store=this.storageProvider();if(!store)throw Error('storage');store.removeItem(SAVE_KEY);this.state='empty';}
  catch{this.state='unavailable';}
 }
 reject(){this.value=null;this.state='invalid';}
 get statusText(){
  return {empty:'Контрольная точка появится после входа в главу.',saved:'Контрольная точка сохранена на этом устройстве.',invalid:'Сохранение несовместимо. Можно начать новую кампанию.',unavailable:'Хранилище недоступно. Сохранение между сеансами не гарантируется.',memory:'Контрольная точка доступна только в этой вкладке.'}[this.state];
 }
}

// A single transparent atlas blit per frame. All artwork is decorative and pre-rendered.
const IDS=['pistol','scattergun','carbine'];
const FRAMES=8;
const POSES={
 pistol:{lift:13,roll:-.043,release:.155,build:.028,sway:1.12},
 scattergun:{lift:24,roll:-.056,release:.22,build:.04,sway:.87},
 carbine:{lift:9,roll:-.020,release:.105,build:.022,sway:.95}
};
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const smooth=(current,target,rate,dt)=>target+(current-target)*Math.exp(-rate*dt);
const eased=x=>x*x*(3-2*x);

function loadAtlas(id){
 const image=new Image();
 const ready=new Promise(resolve=>{
  image.onload=()=>{
   const w=image.naturalWidth/FRAMES,h=image.naturalHeight;
   if(!Number.isInteger(w)||w<120||h<100){resolve(null);return;}
   const frames=[];
   for(let i=0;i<FRAMES;i++){const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d',{alpha:true}).drawImage(image,i*w,0,w,h,0,0,w,h);frames.push(c);}
   resolve({image,w,h,frames});
  };
  image.onerror=()=>resolve(null);
  image.src=new URL('./assets/'+id+'.webp?v=0.5.0',import.meta.url).href;
 });
 return ready;
}

export class Viewmodel {
 constructor(canvas){
  this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:true});this.quality='auto';
  this.atlases={};this.loading=true;this.selected=null;this.frame=0;this.hitTime=1;this.switchTime=1;
  this.stride=0;this.walk=0;this.run=0;this.turn=0;this.previousAngle=null;this.sprintTime=0;this.use=0;this.reload=0;
  this.ready=Promise.all(IDS.map(async id=>{const atlas=await loadAtlas(id);if(atlas)this.atlases[id]=atlas;return !!atlas;})).then(results=>{
   this.loading=false;return results.every(Boolean);
  });
  this.resize();
 }
 setQuality(value){this.quality=value;this.resize()}
 resize(){
  const c=this.canvas,r=c.getBoundingClientRect(),dpr=Math.min(1.5,window.devicePixelRatio||1),
   cap=this.quality==='high'?390000:this.quality==='medium'?220000:110000;
  const w=Math.max(1,r.width*dpr),h=Math.max(1,r.height*dpr),scale=Math.min(1,Math.sqrt(cap/(w*h)));
  this.w=Math.max(1,Math.round(w*scale));this.h=Math.max(1,Math.round(h*scale));
  if(c.width!==this.w)c.width=this.w;if(c.height!==this.h)c.height=this.h;
  this.ctx.imageSmoothingEnabled=true;this.lastKey=null;
 }
 event(name){
  if(name==='start'||name==='stage'){this.selected=null;this.switchTime=1;this.hitTime=1;this.previousAngle=null;this.run=0;this.use=0;this.reload=0}
  if(name==='weapon-switch')this.switchTime=0;
  if(name==='pulse')this.hitTime=0;
  if(['interact','door','terminal','generator','log','loot','beacon'].includes(name))this.use=1;
 }
 draw(game,elapsed=.016){
  const c=this.ctx,player=game.player,w=this.w,h=this.h;
  if(!player||(game.status!=='playing'&&game.status!=='paused')){if(this.lastKey!==null){c.clearRect(0,0,w,h);this.lastKey=null;}return;}
  const dt=clamp(Number(elapsed)||0,0,.10);
  const id=IDS.includes(game.weaponId)?game.weaponId:'pistol',pose=POSES[id];
  if(id!==this.selected){
   const previous=this.selected;
   this.selected=id;
   if(previous!==null)this.switchTime=0;
  }
  const rotate=Number.isFinite(player.angle)&&this.previousAngle!==null?Math.atan2(Math.sin(player.angle-this.previousAngle),Math.cos(player.angle-this.previousAngle)):0;
  this.previousAngle=Number.isFinite(player.angle)?player.angle:null;
  if(game.status==='playing'){
   this.hitTime+=dt;this.switchTime+=dt;this.sprintTime+=dt*(player.sprinting?12.2:8);
   this.walk=smooth(this.walk,clamp(player.moving||0,0,1),12,dt);
   this.run=smooth(this.run,player.sprinting?1:0,11,dt);
   this.turn=smooth(this.turn,clamp(rotate/(dt||1),-4,4),13,dt);
   this.use*=Math.exp(-5.8*dt);
  }
  const tool=player.tool||{},reload=tool.state==='reload',progress=clamp(tool.progress||0,0,1);
  const atlas=this.atlases[id];
  this.frame=reload?1+Math.min(FRAMES-2,Math.floor(progress*(FRAMES-1))):0;
  const aspect=atlas?atlas.w/atlas.h:1.6;
  const height=Math.min(h*.995,w/aspect),width=height*aspect,unit=h/300;
  const stride=Number.isFinite(player.stride)?player.stride:this.sprintTime;
  const motion=Math.sin(stride)*this.walk, bob=(Math.cos(2*stride)*.65+.35)*this.walk;
  const t=this.hitTime,recoil=t<pose.build?eased(t/pose.build):Math.exp(-(t-pose.build)/pose.release);
  const equip=1-eased(clamp(this.switchTime/.27,0,1));
  const sprint=this.run,swing=sprint*Math.sin(this.sprintTime);
  const dx=(motion*6*pose.sway+(player.strafe||0)*3-this.turn*1.7+swing*7+sprint*15)*unit;
  const gesture=reload?Math.sin(Math.PI*progress):0;
  const dy=(bob*3.6+sprint*23+equip*69+this.use*7+gesture*11-recoil*pose.lift)*unit;
  const angle=swing*.048+sprint*.11+equip*.105+gesture*.035-this.turn*.014+recoil*pose.roll;
  const drawKey=[id,this.frame,Math.round(dx*2),Math.round(dy*2),Math.round(angle*400),atlas?'art':'fallback'].join('|');
  if(drawKey===this.lastKey)return;
  this.lastKey=drawKey;c.clearRect(0,0,w,h);
  c.save();
  c.translate(w-width+dx,h-height+dy);
  c.translate(width*.62,height*.88);c.rotate(angle);c.translate(-width*.62,-height*.88);
  if(atlas){
   c.drawImage(atlas.frames[this.frame],0,0,width,height);
  }else{
   // Degraded-mode placeholder: soft, understated silhouette rather than a blank input state.
   c.scale(width/480,height/300);
   c.fillStyle='rgba(21,23,28,.94)';c.beginPath();
   c.moveTo(171,300);c.lineTo(222,218);c.lineTo(271,168);c.lineTo(296,178);c.lineTo(314,221);c.lineTo(372,300);
   c.closePath();c.fill();
   c.fillStyle='#343a45';c.beginPath();
   c.moveTo(245,184);c.lineTo(235,id==='pistol'?151:121);c.lineTo(253,id==='pistol'?142:108);c.lineTo(285,168);c.lineTo(298,218);c.lineTo(270,225);
   c.closePath();c.fill();
  }
  c.restore();
 }
}

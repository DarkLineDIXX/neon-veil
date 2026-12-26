// A single transparent atlas blit per frame. All artwork is decorative and pre-rendered.
const IDS=['pistol','carbine'];
const FRAMES=8;
const POSES={
 pistol:{lift:15,roll:-.045,release:.145,build:.020,sway:1.07,tip:[256,35],flash:17},
 carbine:{lift:10,roll:-.025,release:.100,build:.019,sway:.95,tip:[202,44],flash:13}
};
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const smooth=(current,target,rate,dt)=>target+(current-target)*Math.exp(-rate*dt);
const eased=x=>x*x*(3-2*x);

// Match the scene without altering the approved art geometry or its sprite anchors.
// Composite the existing shaded and character-texture atlases once during preload.
// Runtime draws use the same small cached frame and a cheap bounded light overlay.
function loadImage(path){
 return new Promise(resolve=>{
  const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>resolve(null);
  image.src=new URL(path+'?v=1.0.0',import.meta.url).href;
 });
}
async function loadAtlas(id){
 const [ascii,shaded]=await Promise.all([
  loadImage('./assets/'+id+'-ascii.webp'),loadImage('./assets/'+id+'.webp')
 ]);
 const image=ascii||shaded;if(!image)return null;
 const w=image.naturalWidth/FRAMES,h=image.naturalHeight;
 if(!Number.isInteger(w)||w<120||h<100)return null;
 const blend=ascii&&shaded&&ascii.naturalWidth===shaded.naturalWidth&&ascii.naturalHeight===shaded.naturalHeight;
 const frames=[];
 // Blend photographic shading with fine typographic texture rather than a separate saturated neon layer.
 // Color-graded once at asset load; no image-data readback in the render loop.
 for(let i=0;i<FRAMES;i++){
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{alpha:true});
  ctx.filter='saturate(.42) contrast(.96)';
  ctx.drawImage(image,i*w,0,w,h,0,0,w,h);
  if(blend){ctx.globalCompositeOperation='source-atop';ctx.globalAlpha=.36;ctx.drawImage(shaded,i*w,0,w,h,0,0,w,h);}
  ctx.filter='none';ctx.globalAlpha=1;ctx.globalCompositeOperation='source-atop';
  ctx.fillStyle='rgba(58,55,48,.115)';ctx.fillRect(0,0,w,h);
  ctx.globalCompositeOperation='source-over';
  frames.push(c);
 }
 return {w,h,frames};
}
const AREA_LIGHTS={
  1:[105,97,78], // warm concrete and weathered metal
  2:[77,92,96],  // pump-house steel and cool wet reflections
  3:[111,83,67]  // low dusty red/amber at the reactor
};
export class Viewmodel {
 constructor(canvas){
  this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:true});this.quality='auto';
  this.atlases={};this.loading=true;this.selected=null;this.frame=0;this.hitTime=1;this.switchTime=1;
  this.stride=0;this.walk=0;this.run=0;this.turn=0;this.previousAngle=null;this.sprintTime=0;this.use=0;this.reload=0;this.pending=null;this.equipDip=0;this.wobble=0;this.prevHp=null;this.hitSerial=0;this.lightR=105;this.lightG=97;this.lightB=78;this.lightMix=.11;
  this.ready=Promise.all(IDS.map(async id=>{const atlas=await loadAtlas(id);if(atlas)this.atlases[id]=atlas;return !!atlas;})).then(results=>{
   this.loading=false;return results.every(Boolean);
  });
  this.resize();
 }
 setQuality(value){this.quality=value;this.resize()}
 setReducedMotion(value){this.reducedMotion=!!value;this.lastKey=null;}
 resize(){
  const c=this.canvas,r=c.getBoundingClientRect(),dpr=Math.min(1.5,window.devicePixelRatio||1),
   cap=this.quality==='high'?390000:this.quality==='medium'?220000:110000;
  const w=Math.max(1,r.width*dpr),h=Math.max(1,r.height*dpr),scale=Math.min(1,Math.sqrt(cap/(w*h)));
  this.w=Math.max(1,Math.round(w*scale));this.h=Math.max(1,Math.round(h*scale));
  if(c.width!==this.w)c.width=this.w;if(c.height!==this.h)c.height=this.h;
  this.ctx.imageSmoothingEnabled=true;this.ctx.imageSmoothingQuality='low';this.lastKey=null;
  const parent=c.parentElement?.getBoundingClientRect?.()||{left:0,top:0,width:r.width,height:r.height};
  this.aimX=((parent.left||0)+parent.width*.5-(r.left||0))*this.w/Math.max(1,r.width);
  this.aimY=((parent.top||0)+parent.height*.5-(r.top||0))*this.h/Math.max(1,r.height);
 }
 event(name){
  if(name==='start'||name==='stage'){this.selected=null;this.switchTime=1;this.hitTime=1;this.previousAngle=null;this.run=0;this.use=0;this.reload=0;this.pending=null;this.equipDip=0;this.wobble=0;this.prevHp=null}
  if(name==='weapon-switch'){this.switchTime=0;this.equipDip=Math.max(.2,this.equipDip);}
  if(name==='pulse'){this.hitTime=0;this.hitSerial++;}
  if(['interact','door','terminal','generator','log','loot','beacon'].includes(name))this.use=1;
 }
 draw(game,elapsed=.016){
  const c=this.ctx,player=game.player,w=this.w,h=this.h;
  if(!player||(game.status!=='playing'&&game.status!=='paused')){if(this.lastKey!==null){c.clearRect(0,0,w,h);this.lastKey=null;}return;}
  const dt=clamp(Number(elapsed)||0,0,.10);
  const requested=IDS.includes(game.weaponId)?game.weaponId:'pistol';
  if(this.selected===null)this.selected=requested;
  if(requested!==this.selected&&!this.pending){this.pending=requested;this.switchTime=0;}
  if(this.pending)this.pending=requested;
  if(game.status==='playing'&&this.pending&&this.switchTime>=.112){this.selected=this.pending;this.pending=null;this.switchTime=.112;}
  if(this.hitTime<.1&&requested!==this.selected){this.selected=requested;this.pending=null;this.switchTime=.28;}
  const id=this.selected,pose=POSES[id];
  const rotate=Number.isFinite(player.angle)&&this.previousAngle!==null?Math.atan2(Math.sin(player.angle-this.previousAngle),Math.cos(player.angle-this.previousAngle)):0;
  this.previousAngle=Number.isFinite(player.angle)?player.angle:null;
  if(game.status==='playing'){
   this.hitTime+=dt;this.switchTime+=dt;this.sprintTime+=dt*(player.sprinting?12.2:8);
   this.walk=smooth(this.walk,clamp(player.moving||0,0,1),12,dt);
   this.run=smooth(this.run,player.sprinting?1:0,11,dt);
   this.turn=smooth(this.turn,clamp(rotate/(dt||1),-4,4),13,dt);
   this.use*=Math.exp(-5.8*dt);
   if(this.prevHp!==null&&Number.isFinite(player.hp)&&player.hp<this.prevHp)this.wobble=Math.min(1.4,this.wobble+.7);
   this.wobble*=Math.exp(-5*dt);this.prevHp=Number.isFinite(player.hp)?player.hp:null;
   this.equipDip=smooth(this.equipDip,this.pending?1:0,this.pending?18:10,dt);
  }
  const tool=player.tool||{},reload=tool.state==='reload'&&!this.pending,progress=clamp(tool.progress||0,0,1);
  const atlas=this.atlases[id];
  this.frame=reload?1+Math.min(FRAMES-2,Math.floor(progress*(FRAMES-1))):0;
  const aspect=atlas?atlas.w/atlas.h:1.6;
  const height=Math.min(h*.995,w/aspect),width=height*aspect,unit=height/300;
  const stride=Number.isFinite(player.stride)?player.stride:this.sprintTime;
  const damp=this.reducedMotion?.24:1;
  const motion=Math.sin(stride)*this.walk*damp,bob=(Math.cos(2*stride)*.65+.35)*this.walk*damp;
  const t=this.hitTime,recoil=t<pose.build?eased(t/pose.build):Math.exp(-(t-pose.build)/pose.release);
  const equip=this.equipDip;
  const sprint=this.run,swing=sprint*Math.sin(this.sprintTime)*damp;
  const dx=(motion*6*pose.sway+(player.strafe||0)*3-this.turn*1.7+swing*7+sprint*15+Math.sin(this.sprintTime*2.3)*this.wobble*6*damp)*unit;
  const gesture=reload?Math.sin(Math.PI*progress):0;
  const dy=(bob*2.9+sprint*21+equip*69+this.use*7+gesture*11-recoil*pose.lift)*unit;
  const angle=swing*.048+sprint*.11+equip*.105+gesture*.035-this.turn*.014+recoil*pose.roll+this.wobble*Math.sin(this.sprintTime*2.1)*.04*damp;
  const env=game.environment||{};
  const light=AREA_LIGHTS[game.visualStage||game.stage]||AREA_LIGHTS[1];
  const anomaly=env.anomalyPhase==='active',warn=env.anomalyPhase==='warning';
  const power=Number.isFinite(env.power)?clamp(env.power,0,1):1;
  const dark=env.blackout?1:1-power;
  const amount=clamp(.11+dark*.40+(anomaly?.14:warn?.07:0),.08,.63);
  const pulseTint=anomaly?[50,117,112]:warn?[117,96,57]:dark>.55?[5,9,11]:light;
  const step=game.status==='paused'?0:dt;
  this.lightR=smooth(this.lightR,pulseTint[0],7,step);
  this.lightG=smooth(this.lightG,pulseTint[1],7,step);
  this.lightB=smooth(this.lightB,pulseTint[2],7,step);
  this.lightMix=smooth(this.lightMix,amount,7,step);
  const quake=(this.reducedMotion?0:(Number(env.shake)||0)*Math.sin(this.sprintTime*2.4)*3*unit);
  const flash=!reload&&!this.pending&&t<.13?Math.max(0,1-t/.13)*(this.reducedMotion?.45:1):0;
  const drawKey=[id,this.frame,Math.round((dx+quake)*2),Math.round(dy*2),Math.round(angle*400),Math.round(flash*48),Math.round(this.lightMix*64),Math.round(this.lightR/4),Math.round(this.lightG/4),Math.round(this.lightB/4),atlas?'art':'fallback'].join('|');
  if(drawKey===this.lastKey)return;
  this.lastKey=drawKey;c.clearRect(0,0,w,h);
  c.save();
  const baseX=w-width+dx+quake,baseY=h-height+dy;
  c.translate(baseX,baseY);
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
  if(atlas){
   // Light overlay respects the original sprite alpha mask, leaving the world transparent.
   c.save();c.globalCompositeOperation='source-atop';
   c.fillStyle='rgba('+Math.round(this.lightR)+','+Math.round(this.lightG)+','+Math.round(this.lightB)+','+this.lightMix.toFixed(3)+')';
   c.fillRect(0,0,w,h);c.restore();
  }
  if(flash>0&&atlas){
   // Artwork-space anchor follows the exact draw transform. This is a purely cosmetic
   // light effect; game aim/impact are provided independently by the world renderer.
   const tx=pose.tip[0]/480*width-width*.62,ty=pose.tip[1]/300*height-height*.88;
   const cs=Math.cos(angle),sn=Math.sin(angle),x=baseX+width*.62+cs*tx-sn*ty,y=baseY+height*.88+sn*tx+cs*ty;
   this.drawFlash(c,x,y,flash,pose,unit);
  }
 }
 drawFlash(c,x,y,power,pose,unit){
  const vx=this.aimX-x,vy=this.aimY-y,l=Math.hypot(vx,vy)||1,ux=vx/l,uy=vy/l;
  const r=Math.max(3,pose.flash*unit),f=power;
  c.save();c.globalCompositeOperation='lighter';
  const beam=Math.min(l,Math.max(r*2,uy<-.01?(y+2)/(-uy):l));
  c.globalAlpha=f*.52;c.strokeStyle='#ffd49b';c.lineWidth=Math.max(.65,unit*.7);
  c.beginPath();c.moveTo(x,y);c.lineTo(x+ux*beam,y+uy*beam);c.stroke();
  c.globalAlpha=f*.21;c.lineWidth=Math.max(2,r*.35);c.strokeStyle='#e28d44';c.stroke();
  c.globalAlpha=1;
  const grad=c.createRadialGradient(x,y,0,x,y,r*1.8);
  grad.addColorStop(0,'rgba(255,250,219,'+(f*.92)+')');grad.addColorStop(.24,'rgba(255,202,111,'+(f*.65)+')');grad.addColorStop(1,'rgba(255,102,46,0)');
  c.fillStyle=grad;c.fillRect(x-r*1.8,y-r*1.8,r*3.6,r*3.6);
  c.strokeStyle='#ffdc9c';c.globalAlpha=f*.84;c.lineWidth=Math.max(.7,unit);
  for(let i=0;i<4;i++){const a=(i*.91+this.hitSerial*.31)%3.1-1.55,co=Math.cos(a),si=Math.sin(a),sx=ux*co-uy*si,sy=uy*co+ux*si;
   const len=r*(.72+i*.12)*(1.2-f*.25);c.beginPath();c.moveTo(x+sx*r*.17,y+sy*r*.17);c.lineTo(x+sx*len,y+sy*len);c.stroke();
  }
  c.restore();
 }
}

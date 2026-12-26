/* NEON VEIL – continuous CPU ray rasterizer.
   All surfaces and light levels are baked once into compact RGBA tiles.
   Geometry is original fictional industrial ruin/lab scenery. No remote assets. */
const SZ=64,MASK=63,AREA=4096,LEVELS=12,TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const rgb=(r,g,b)=>0xff000000|((clamp(b|0,0,255)&255)<<16)|((clamp(g|0,0,255)&255)<<8)|(clamp(r|0,0,255)&255);
const f=v=>v-Math.floor(v);
const hash=(x,y,s=0)=>{
  let n=Math.imul(x+131*s,0x9e3779b1)^Math.imul(y+73*s,0x85ebca77);
  n=Math.imul(n^(n>>>13),0xc2b2ae3d);return ((n^(n>>>16))>>>0)/4294967295;
};
const noise=(x,y,k)=>{const X=Math.floor(x),Y=Math.floor(y),u=f(x),v=f(y),a=u*u*(3-2*u),b=v*v*(3-2*v);
 return (hash(X,Y,k)*(1-a)+hash(X+1,Y,k)*a)*(1-b)+(hash(X,Y+1,k)*(1-a)+hash(X+1,Y+1,k)*a)*b;};
const mod=(x,n)=>((x%n)+n)%n;
const inkMasks=[[0,0,0,0,2],[0,2,0,2,0],[0,0,7,0,0],[0,2,7,2,0],[0,5,2,5,0],[5,7,5,7,5]];
const kindCodes='#12345D.=~C';
// Keep at most two chapter texture banks. A chapter's 22 small texture variants
// are baked when first visited. The optional photo texture updates existing banks
// one tile per idle slice instead of synchronously rebuilding every chapter.
const PROFILES={
 shelter:{id:0,stage:1,tint:[7,1,-4],ambient:0,sky:[13,15,19],haze:[36,24,23]},
 redline:{id:1,stage:1,tint:[15,-5,-11],ambient:-1,sky:[15,11,13],haze:[32,18,17]},
 annex:{id:2,stage:2,tint:[-5,4,5],ambient:0,sky:[10,17,20],haze:[25,33,34]},
 echo:{id:3,stage:2,tint:[3,-8,14],ambient:-1,sky:[12,12,24],haze:[28,28,44]},
 fracture:{id:4,stage:3,tint:[5,-1,-4],ambient:0,sky:[13,15,19],haze:[36,24,23]},
 terminus:{id:5,stage:3,tint:[-5,2,8],ambient:1,sky:[17,25,34],haze:[39,36,29]}
};
const DEFAULT_TAG=['shelter','annex','fracture'];
const banks=new Map();let activeTag=null,external=null,materialStatus='procedural',materialPromise=null,resolveMaterial=null,finished=false;
function finishMaterial(status){if(finished)return;finished=true;materialStatus=status;resolveMaterial?.(status);}
function loadOptionalTexture(){
 if(materialPromise)return materialPromise;
 if(typeof Image==='undefined'||typeof document==='undefined')return Promise.resolve('procedural');
 materialStatus='loading';materialPromise=new Promise(resolve=>{resolveMaterial=resolve;});
 const image=new Image();const timeout=setTimeout(()=>finishMaterial('procedural'),11000);
 image.onload=()=>{
  if(finished)return;
  try{
   const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
   const cx=canvas.getContext('2d',{willReadFrequently:true});cx.drawImage(image,0,0,128,128);
   const d=cx.getImageData(0,0,128,128).data;external=Array.from({length:4},()=>new Float32Array(AREA));
   for(let q=0;q<4;q++)for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const p=(((q>>1)*64+y)*128+(q&1)*64+x)*4;
    external[q][y*64+x]=(d[p]*.29+d[p+1]*.59+d[p+2]*.12-100)*.25;
   }
   clearTimeout(timeout);
   // Atomic, single bounded enhancement. No per-tile idle deadlines and
   // no background work after this one completion. Existing bank IDs remain
   // unchanged; a restart/frame cannot trigger another rebake.
   const rebake=()=>{
     try{
       for(const bank of banks.values())for(let i=0;i<bank.tex.length;i++)if(bank.tex[i])bank.tex[i]=bake(bank.stage,kindCodes[i>>1],i&1,bank.profile);
       finishMaterial('generated+procedural');
     }catch{finishMaterial('procedural');}
   };
   // V8 path: exactly one idle callback, not a recurring 180ms forced-deadline loop.
   if(typeof requestIdleCallback==='function')requestIdleCallback(rebake,{timeout:1600});else setTimeout(rebake,30);
  }catch{clearTimeout(timeout);finishMaterial('procedural');}
 };
 image.onerror=()=>{clearTimeout(timeout);finishMaterial('procedural');};
 image.src=new URL('./assets/world-materials.png?v=1.0.0',import.meta.url).href;
 return materialPromise;
}
function bake(stage,k,v,profile){
 const data=new Uint32Array(LEVELS*AREA),seed=stage*24+profile.id*37+kindCodes.indexOf(k)*5+v;
 for(let y=0;y<SZ;y++)for(let x=0;x<SZ;x++){
  const u=(x+.5)/64,w=(y+.5)/64,n=hash(x,y,seed),big=noise(u*4,w*5,seed),fine=noise(u*17,w*18,seed+5),grain=(n-.5)*16;
  let r=100,g=95,b=88,l=0,emit=0,material=0;
  const concrete=(base=0)=>{r=98+base;g=91+base;b=82+base;l=(big-.48)*42+(fine-.5)*23+grain;material=0;};
  const steel=(base=0)=>{r=79+base;g=87+base;b=91+base;l=(big-.5)*35+grain+(fine-.5)*12;material=1;};
  const rust=(s=1)=>{const m=Math.max(0,(big+fine*.32-.69)*s);r+=m*75;g-=m*18;b-=m*32;};
  const groove=(s)=>{l+=s;};
  const rivet=(cx,cy)=>{const d=(x-cx)**2+(y-cy)**2;if(d<5){l+=d<1.4?40:(x<cx&&y<cy?25:-32);}};
  if(k==='#'){
   concrete(stage===1?-4:stage===2?-9:2);
   const seam=(y%16<1||mod(x+(y>>4)*23,32)<1);
   if(seam)groove(-27);else if(y%16===1)groove(18);
   const crack=Math.abs(u-(.17+noise(w*6,2,seed)*.57));
   if(crack<.012&&w>.32&&big>.38)groove(-36);
   if(w>.77){r-=12;g-=13;b-=13;}
   if(v&&w>.10&&w<.18){r=71;g=76;b=75;l=grain-5;}
  }else if(k==='1'){
   concrete(3);
   // Broken transit-tile bands and the recess of an old carriage window.
   if(w>.45){r=84;g=91;b=87;l=grain+(fine-.5)*18;if(x%13===0||y%11===0)groove(-26);else if(x%13===1||y%11===1)groove(14);}
   else if(u>.09&&u<.90&&w>.08&&w<.40){
    r=25;g=32;b=33;l=(big-.5)*12;
    if(x===7||x===56||y===6||y===25||x===31){steel(14);groove(13);}
    else if(Math.abs(u-w*.8-.42)<.035)groove(18);
   }
   if(w>.39&&w<.45){steel(6);groove(w<.42?15:-17);}
   if(w>.87){r=99;g=75;b=60;rust(1);}
  }else if(k==='2'){
   steel(4);rust(1.4);
   const rib=x%13;if(rib<2)groove(-39);else if(rib<5)groove(25-rib*4);
   // Raised instrument cabinet, not a model of any real machine.
   if(u>.15&&u<.85&&w>.20&&w<.78){
    r=49;g=55;b=53;l=grain*.4;
    if(u<.19||u>.81||w<.24||w>.74){steel(10);groove(u<.19||w<.24?26:-24);}
    if(w>.31&&w<.46&&u>.23&&u<.77){r=18;g=28;b=28;groove(-5);if(y%8===0&&x%9<4){r=71;g=159;b=145;emit=.6;}}
    if(w>.64&&w<.72){r=82;g=78;b=64;groove(x%6<2?-32:12);}
   }
   if(w>.08&&w<.11){r=120;g=91;b=50;emit=.28;}
   for(const cx of [4,58])for(const cy of [6,57])rivet(cx,cy);
  }else if(k==='3'){
   steel(-21);rust(.6);r-=9;g+=5;b+=8;
   const rib=x%16;if(rib<2)groove(-28);if(rib===2||rib===3)groove(24);
   if(w>.19&&w<.67&&u>.15&&u<.85){r=22;g=39;b=39;l=(big-.4)*24;
    if(u<.19||u>.81||w<.23||w>.63){steel(4);groove(w<.23||u<.19?23:-25);}
    if((x%10===0&&y%5<2)||Math.abs(u-w*.5-.35)<.016){r=42;g=147;b=134;emit=.55;}
   }
   if(w>.75&&w<.80){r=44;g=140;b=125;l=grain*.3;emit=.42;}
  }else if(k==='4'){
   steel(-1);rust(2);r+=9;g-=5;b-=10;material=3;
   const edge=u<.08||u>.92||w<.10||w>.90;
   if(edge){steel(18);groove(w<.1||u<.08?20:-27);}
   else if(Math.abs(u-w*.76-.1)<.021||Math.abs((1-u)-w*.76-.1)<.021)groove(23);
   if(w>.72&&w<.80&&u>.24&&u<.76){r=117;g=92;b=53;groove((x>>2)&1?17:-22);}
   for(const cx of [5,58])for(const cy of [6,56])rivet(cx,cy);
  }else if(k==='5'){
   steel(-6);rust(.9);r-=7;g+=4;b+=6;
   const fin=x%8;groove(fin<1?-34:fin<3?20:fin>5?-14:0);
   if(y%21<3){r=54;g=76;b=77;l=grain*.5;groove(y%21===0?16:-13);}
   if(w>.30&&w<.40&&u>.10&&u<.90){r=23;g=91;b=84;l=18;emit=.45;}
   if(w>.48&&w<.66&&u>.24&&u<.76){r=38;g=45;b=46;l=(x%6<2?-15:10);}
  }else if(k==='D'){
   steel(7);rust(1.9);material=3;
   if(u<.07||u>.93||w<.07||w>.93){steel(21);groove(u<.07||w<.07?22:-28);}
   else if(Math.abs(u-.5)<.027){groove(-36);}
   else if(x%19===0)groove(-16);
   if(w>.10&&w<.19||w>.78&&w<.87){
    const st=((x+y)>>3)&1;r=st?129:44;g=st?94:43;b=st?51:39;l=grain*.4;
   }
   if(w>.51&&w<.57&&u>.20&&u<.80){r=91;g=48;b=30;emit=.38;}
   for(const cx of [5,58])for(const cy of [5,58])rivet(cx,cy);
  }else if(k==='.'){
   concrete(stage===1?-18:stage===2?-11:-6);material=2;rust(.5);
   const seam=(x%32<1||y%32<1);
   if(seam)groove(-21);else if(x%32===1||y%32===1)groove(9);
   const crack=Math.abs(u-(.23+noise(w*5,4,seed)*.4));if(crack<.015&&big>.36)groove(-28);
   if(big<.28){r-=10;g-=7;b-=3;l+=Math.max(0,n-.7)*40;}
  }else if(k==='='){
   if(stage===1){
    // Parallel tram grooves in ballast, with weathered transverse sleepers.
    concrete(-25);material=2;
    const rail=Math.min(Math.abs(w-.16),Math.abs(w-.84));
    if(rail<.074){r=60;g=60;b=57;groove(-26);
     if(rail<.032){steel(39);material=3;groove(rail<.013?30:rail<.021?2:-18);}}
    else if(u<.11||u>.89){r=82;g=67;b=55;l=(fine-.5)*20;groove(u<.025||u>.975?18:-8);}
    else if(n>.87)groove(26);
   }else{
    steel(-10);material=3;rust(.5);
    if(u<.044||u>.956||w<.044||w>.956){steel(17);groove(u<.044||w<.044?25:-23);}
    else {const bar=(x%7),cross=y%16;groove(bar<2||cross<2?26:bar<4?-4:-31);}
   }
  }else if(k==='~'){
   r=20;g=47;b=45;material=2;l=(big-.5)*18+Math.sin(x*.35+y*.11+v*1.8)*8+(fine-.5)*15;
   if(big>.49&&mod(y+x*.16+v*8,17)<1.8){r=39;g=92;b=85;l+=15;emit=.16;}
  }else{
   // Low, shadowed sheet-metal ceiling. Light tubes are surface artwork.
   steel(-35);material=1;
   if(u<.10||u>.9||w<.07||w>.93){steel(-3);groove(u<.10||w<.07?18:-20);}
   else if(x%9===0)groove(-11);
   if(v===1&&u>.39&&u<.61&&w>.20&&w<.80){r=106;g=114;b=102;emit=.62;l=10;}
  }
  const t=profile.tint;
  if(profile.id===1&&emit>.25&&k==='C'){r=137;g=59;b=32;emit=.46;}
  if(profile.id===3&&emit>.20&&k!=='D'){r+=14;g-=12;b+=27;}
  if(profile.id===5&&k==='5'){r-=5;g+=6;b+=12;}
  r+=t[0];g+=t[1];b+=t[2];
  // Subtle original glyph microtexture is integrated into material albedo,
  // not drawn as oversized isolated characters floating over it.
  const char=inkMasks[clamp(((big*.85+fine*.15)*6)|0,0,5)],bit=char[(y%6)]||0;
  if(x%4<3&&bit&(4>>(x%4)))l+=8;else l-=2;
  const texel=y*64+x,photo=external?external[material][texel]:0;
  for(let shade=0;shade<LEVELS;shade++){
   const power=.11+shade*.083,hot=Math.max(power,emit);
   const fog=(1-power)*6;
   data[shade*AREA+texel]=rgb((r+l+photo)*hot+fog,(g+l+photo)*hot+fog*1.16,(b+l+photo)*hot+fog*1.22);
  }
 }
 return data;
}
function ensureBank(stage,tag){
 let bank=banks.get(tag);
 if(bank){if(activeTag!==tag){banks.delete(tag);banks.set(tag,bank);activeTag=tag;}return bank;}
 const profile=PROFILES[tag]||PROFILES[DEFAULT_TAG[stage-1]],tex=new Array(kindCodes.length*2);
 bank={stage,tag,profile,tex};banks.set(tag,bank);activeTag=tag;
 // A map uses the same small texture set throughout its lifetime. Two stage
 // banks are enough for transitions and restart; older chapters release memory.
 while(banks.size>2)banks.delete(banks.keys().next().value);
 return bank;
}
function getTile(bank,i){
 let tile=bank.tex[i];
 if(!tile){tile=bake(bank.stage,kindCodes[i>>1],i&1,bank.profile);bank.tex[i]=tile;}
 return tile;
}
const KVOID=kindCodes.indexOf('.'),KC=kindCodes.indexOf('C');
const lamps=[
 [[3.5,9.5,3.7,2],[7.5,5.5,3,2],[11.5,9.5,4,3],[18.5,9.5,3.8,3],[22.5,9.5,3.2,2]],
 [[3.5,3.5,3.3,3],[8.5,3.5,3.7,2],[13.5,8.5,4.3,3],[22.5,9.5,4,3],[12.5,13.5,3.5,2]],
 [[4.5,10.5,3.7,2],[7.5,12.5,3.4,3],[13.5,10.5,4.5,4],[22.5,10.5,4,3],[26.5,10.5,3.8,2]]
];
const chapterLamps={
 redline:[[3.5,9.5,4,2],[7.5,5.5,3.3,3],[12.5,8.5,3.5,3],[15.5,8.5,3.5,3],[18.5,8.5,4,3],[23.5,9.5,4,2],[28.5,9.5,3,2]],
 echo:[[3.5,10.5,3.6,3],[8.5,5.5,3.4,2],[11.5,10.5,3.5,2],[15.5,10.5,4.8,4],[20.5,16.5,3.3,2],[24.5,10.5,4,3]],
 terminus:[[4.5,11.5,4,2],[12.5,11.5,4,3],[18.5,15.5,4.5,4],[20.5,11.5,4,3],[26.5,11.5,4.6,3],[29.5,11.5,3,2]]
};
function cacheMap(map,stage,tag,bank){
 const W=map[0].length,H=map.length,id=new Uint16Array(W*H),kind=new Uint8Array(W*H),light=new Uint8Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const p=y*W+x,k=kindCodes.indexOf(map[y][x]);kind[p]=k<0?0:k;
  const v=(x*17+y*29)&1;id[p]=(k<7?KVOID:k)*2+v;
  let power=0;for(const [lx,ly,range,amount] of (chapterLamps[tag]||lamps[stage-1])){const d=Math.hypot(x+.5-lx,y+.5-ly);power=Math.max(power,Math.max(0,1-d/range)*amount);}
  light[p]=power+.5;
 }
 // Warm only the texture families actually present on this map, plus the
 // ceiling, blank floor and animated water alternate. No first-use bake inside
 // the pixel loop.
 const family=new Set([KVOID,KC]);for(const k of kind)family.add(k);
 for(const k of family){getTile(bank,k*2);getTile(bank,k*2+1);}
 return {W,H,id,kind,light,map,stage,tag};
}
const isSolid=k=>k>=0&&k<7;
function trace(world,px,py,dx,dy){
 const {W,H,kind}=world;let x=px|0,y=py|0,side=0,d=24,k=0;
 const ax=Math.abs(1/(dx||1e-9)),ay=Math.abs(1/(dy||1e-9)),sx=dx<0?-1:1,sy=dy<0?-1:1;
 let tx=(sx<0?px-x:x+1-px)*ax,ty=(sy<0?py-y:y+1-py)*ay;
 for(let i=0;i<80;i++){
   if(tx<ty){x+=sx;d=tx;tx+=ax;side=0;}else{y+=sy;d=ty;ty+=ay;side=1;}
   if(x<0||x>=W||y<0||y>=H){k=0;break;}
   k=kind[y*W+x];if(isSolid(k)||d>24)break;
 }
 let u=f(side?px+dx*d:py+dy*d);if(side?dy<0:dx>0)u=1-u;
 return [clamp(d,.045,24),k,side,x,y,u];
}
const horizonArt=Array.from({length:768},(_,i)=>{const block=i>>4,slab=hash(block,7)*.55+.2,chimney=(i%45>7&&i%45<11)?.38:0;return slab+chimney;});
const microLow=[0b000001,0b001001,0b010110,0b011001,0b111010,0b111111];
function phosphor(pix,w,h,lite){
 const cw=lite?2:4,ch=lite?3:6;
 for(let y=0;y+ch<h;y+=ch)for(let x=0;x+cw<w;x+=cw){
   const sample=pix[(y+1)*w+x+1],lum=((sample&255)+((sample>>8)&255)*2+((sample>>16)&255))>>2;
   if(lum<25)continue;
   const shade=Math.min(5,(lum/28)|0);
   if(lite){
     const bits=microLow[shade];for(let a=0;a<6;a++)if(bits&(1<<a)){
       const j=(y+(a>>1))*w+x+(a&1),p=pix[j]&0xffffff;pix[j]=0xff000000|(p+((p&0xf8f8f8)>>>3));
     }
   }else{
     const bits=inkMasks[shade];
     for(let yy=0;yy<5;yy++)for(let xx=0;xx<3;xx++)if(bits[yy]&(4>>xx)){
      const j=(y+yy)*w+x+xx,p=pix[j]&0xffffff;pix[j]=0xff000000|(p+((p&0xf0f0f0)>>>4));
     }
   }
 }
}
export class RasterWorld {
 constructor(){this.materialReady=loadOptionalTexture();this.cache=null;}
 get materialStatus(){return materialStatus;}
 draw(r,state,c,s,fx,fy,hz,t,flash,lite,reducedMotion=false){
  const stage=clamp(state.visualStage??state.environment?.visualStage??state.stage??1,1,3),map=state.map,p=state.player,env=state.environment||{};
  const tag=PROFILES[env.stageTag||state.stageTag]?env.stageTag||state.stageTag:DEFAULT_TAG[stage-1],bank=ensureBank(stage,tag),profile=bank.profile,textureBank=bank.tex;
  if(!this.cache||this.cache.map!==map||this.cache.tag!==tag||this.rev!==state.mapRevision||this.bank!==bank){
   this.cache=cacheMap(map,stage,tag,bank);this.rev=state.mapRevision;this.bank=bank;
  }
  const w=r.canvas.width,h=r.canvas.height,pix=r.pixels,FX=fx*r.rw,FY=fy*r.rh,HZ=hz*r.rh,world=this.cache,{W,H,kind,id,light}=world;
  const active=env.anomalyPhase==='active',warn=env.anomalyPhase==='warning',black=!!env.blackout,reduce=!!(state.reducedMotion??reducedMotion);
  const power=env.power??1,breath=active?(reduce?1:Math.floor(1.5+Math.sin(t*3)*1.4)):0,murk=black?4:power<.5?2:0;
  const ambience=profile.ambient,warning=warn?1:0,waterFrame=reduce?0:(t*2|0);
  const headroom=clamp(Math.ceil(HZ),0,h),farFloor=rgb(18+profile.tint[0]*.25,20+profile.tint[1]*.25,23+profile.tint[2]*.25);
  // Ceiling/floor use scanline perspective. One tile/albedo lookup, one RGBA write.
  for(let y=0;y<h;y++){
   const upper=y<headroom,at=y*w;
   if(upper&&stage===3){
    const sky=Math.max(0,1-(HZ-y)/Math.max(1,h*.45)),rr=profile.sky[0]+sky*profile.haze[0],gg=profile.sky[1]+sky*profile.haze[1],bb=profile.sky[2]+sky*profile.haze[2];
    pix.fill(rgb(rr,gg,bb),at,at+w);continue;
   }
   const z=(upper?(stage===1?1.13:1.04):.50)*FY/Math.max(.35,Math.abs(y+.5-HZ)),step=z/FX,du=-s*step,dv=c*step;
   let wx=p.x+z*c+du*(.5-w/2),wy=p.y+z*s+dv*(.5-w/2);
   const base=clamp((10-z*.64)|0,1,10),cut=upper?1:0;
   for(let x=0;x<w;x++,wx+=du,wy+=dv){
    if(z>25||wx<0||wy<0||wx>=W||wy>=H){pix[at+x]=farFloor;continue;}
    const tx=wx|0,ty=wy|0,n=ty*W+tx,k=kind[n];
    let bright=base+light[n]-cut-murk+ambience; if(z<2.5&&black)bright+=2;
    if(k===9&&active)bright+=2+breath;else if(k===9&&warning)bright+=1;
    bright=clamp(bright,0,11);
    const tex=upper?KC*2+((tx+ty)&1):(k===9?18+((waterFrame+tx+ty)&1):id[n]);
    pix[at+x]=textureBank[tex][bright*AREA+(((wy*64)|0)&MASK)*64+(((wx*64)|0)&MASK)];
   }
  }
  // Outdoor horizon silhouette. Each column's sky contour is angle coherent.
  if(stage===3){
   const base=Math.max(0,Math.min(h,headroom));
   for(let x=0;x<w;x++){
    const side=(x+.5-w/2)/FX,az=mod(Math.floor((p.angle+Math.atan(side))*768/TAU),768),shape=horizonArt[az]+(profile.id===5&&az%83<7?.48:0),top=Math.max(0,Math.floor(HZ-h*(profile.id===5?.21:.16)*shape));
    for(let y=top;y<base;y++){
     const window=((az&7)===2&&(y%7)===2&&hash(az>>2,y>>3)>.82);
     pix[y*w+x]=window?rgb(69,53,39):rgb(15,20,24);
    }
   }
  }
  // Continuous perspective texture columns. Low samples two raster pixels per ray;
  // the atlas stays detailed while geometry and alpha writes stay bounded.
  const block=lite?2:1;
  for(let x=0;x<w;x+=block){
   const side=(x+block*.5-w/2)/FX,dx=c-s*side,dy=s+c*side;
   const hit=trace(world,p.x,p.y,dx,dy),d=hit[0],k=hit[1],normal=hit[2],tx=hit[3],ty=hit[4],u=hit[5];
   const height=k===5?1.94:k===4?1.0:k===6?1.28:k===0?(stage===3?1.04:1.46):1.38,
    bottom=HZ+.50*FY/d,top=bottom-height*FY/d,dh=bottom-top,lo=Math.max(0,Math.floor(top)),hi=Math.min(h,Math.ceil(bottom));
   const cell=(x/r.rw)|0;if(cell<r.cols){r.depth[cell]=d;r.wallLo[cell]=Math.max(0,Math.floor(top/r.rh));r.wallHi[cell]=Math.min(r.rows,Math.ceil(bottom/r.rh));}
   if(d>=23.95||!isSolid(k)||lo>=hi)continue;
   const n=ty*W+tx,lit=light[n]||0,normalLight=normal?(dy>0?0:1):(dx>0?1:-1);
   const value=clamp((9-d*.48|0)+lit+normalLight-murk+ambience+(flash>.5?1:0)+(black&&d<3?2:0)+(active&&(k===3||k===5)?breath:0),0,11);
   const id2=k*2+((tx*13+ty*17)&1),tex=textureBank[id2],U=clamp(u*64|0,0,63);
   let vv=(lo+.5-top)*64/dh,dv=64/dh;
   for(let y=lo,j=lo*w+x;y<hi;y++,j+=w,vv+=dv){
    const V=clamp(vv|0,0,63),shade=clamp(value+(V<8?1:V>51?-1:0),0,11),color=tex[shade*AREA+V*64+U];
    pix[j]=color;if(block===2&&x+1<w)pix[j+1]=color;
   }
  }
  phosphor(pix,w,h,lite);
  return true;
 }
}

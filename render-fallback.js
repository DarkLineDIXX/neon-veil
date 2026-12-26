/* NEON VEIL: a textured ASCII raycaster, with no dependencies or external assets. */
const TAU = Math.PI * 2;
const SHADE = ' .:;=+*#%@';
const PALETTES = [
  ['#251a37','#4b346b','#6e4897','#8a5cb7','#aa79d6','#c795f1','#dfc1ff','#f6ecff'],
  ['#0c2329','#11383f','#1c555d','#2b7b81','#41a8a5','#71d9d0','#b6fff4','#edfffc'],
  ['#281227','#42213c','#6e2854','#a33773','#cf4b90','#fb70aa','#ffabc8','#ffe6ef'],
  ['#231723','#43283b','#6f3949','#a84958','#ce6673','#fc8991','#ffb8b5','#ffebe9'],
  ['#24201b','#3f3221','#69462b','#9b6838','#d09147','#f9bf69','#ffe0a1','#fff2d5'],
  ['#1c2534','#33445b','#4e6386','#697ca0','#8ba0c4','#b2c4da','#c7d2e8','#ebf0ff'],
  ['#16251d','#224034','#315e46','#4a8762','#62ac7a','#87d9a2','#bbf3c8','#e1ffeb'],
];
const GLYPHS = Array.from(new Set(SHADE + '/\\[]{}<>!|~-_oO0X:⋮·∆◇⌗'));
const MARKS = new Map(GLYPHS.map((c,i) => [c,i]));
const clamp = (x,a,b) => Math.max(a,Math.min(x,b));
const frac = x => x - Math.floor(x);
function noise(x,y) {
  let n = Math.imul(x | 0,0x43b0d7e5) ^ Math.imul(y | 0,0x9e3779b1);
  n = Math.imul(n ^ (n >>> 16),0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
const THEMES = {
  1:{surface:0,accent:1,floor:5,ambient:'#100d1a',base:'#06050c'},
  2:{surface:5,accent:4,floor:0,ambient:'#11101b',base:'#07070d'},
  3:{surface:2,accent:1,floor:0,ambient:'#180916',base:'#08050b'}
};
const MODELS = {
  shade: {scale:.79, width:.63, lift:.03, tint:2, pose:[
    '       /\\       ',
    '      /%%\\      ',
    '     {#OO#}     ',
    '      \\##/      ',
    '     /@@@@\\     ',
    '   /%%#@@#%%\\   ',
    ' _/#+#@@@@#+#\\_ ',
    ' /+  %@@@@%  +\\ ',
    ' |;   @@@@   ;| ',
    '/+    #@@#    +\\',
    '      /##\\      ',
    '     /%/\\%\\     ',
    '    /#/  \\#\\    ',
    '   /+/    \\+\\   ',
    '  ;;;      ;;;  ',
  ]},
  warden: {scale:1.14,width:.94,lift:-.02,tint:3,pose:[
    '     _/\\____/\\_     ',
    '    /%#@@@@@@#%\\    ',
    '   /#%%[OO]%%#\\   ',
    '   \\%%#====#%%/   ',
    '  _/@@%%##%%@@\\_  ',
    ' /%%#@@@@@@@@#%%\\ ',
    '[##%@#%%OO%%#@%##]',
    '|##@@@%%%@@%@@@##|',
    ' \\%%|%@@@@@@%|%%/ ',
    '  |#||##@@##||#|  ',
    '  }#}|%%##%%|{#{  ',
    '     /@@/\\@@\\     ',
    '    /%%/  \\%%\\    ',
    '   /##/    \\##\\   ',
    '  [##]      [##]  ',
  ]},
  core: {scale:.35,width:.92,lift:.31,tint:1,pose:[
    '    /\\    ',
    '   /##\\   ',
    '  /%OO%\\  ',
    ' <#O@@O#> ',
    '  \\%OO%/  ',
    '   \\##/   ',
    '    \\/    ',
  ]},
  med: {scale:.26,width:1.08,lift:.16,tint:6,pose:[
    '  _====_  ',
    ' /#%%%%#\\ ',
    '[##+@@+##]',
    '[#@@@@@@#]',
    '[##+@@+##]',
    ' \\#%%%%#/ ',
  ]},
  cell: {scale:.27,width:.80,lift:.18,tint:4,pose:[
    '   _==_   ',
    '  /#%%#\\  ',
    '  |%@@%|  ',
    '  |#OO#|  ',
    '  |%@@%|  ',
    '  \\#%%#/  ',
  ]},
  exit: {scale:1,width:.85,lift:0,tint:1,pose:[
    ' .;;;;;;. ',
    ' :/####\\: ',
    ' [#::::#] ',
    ' [# <> #] ',
    ' [# <> #] ',
    ' [# <> #] ',
    ' [# <> #] ',
    ' [# <> #] ',
    ' [#;;;;#] ',
    ' [######] ',
  ]}
};
const extra={
  drone:['   —╳—   ','╲__[#]__╱','—==[O]==—','   ▾▾▾   '],boss:[' ╲  ╱╲  ╱ ','  ╲[OO]╱  ','╭[#####]╮','╱[◆###◆]╲','  )<#>(  ',' /#) (#\\',' ▀▀   ▀▀ '],
  terminal:['┌───────┐','│>_ === │','└───┬───┘','   /#   ','  ════  '], generator:['   |O|   ','  /│@│\\  ',' | ▓█▓ | ','  ╲▓#▓╱  ','  =====  '],
  crate:['╔══════╗','║╲ [=]╱║','║ ╲  ╱ ║','╚══════╝'], log:['╭────╮','│=── │','│─── │','│─   │','╰────╯'],
  beacon:['   ◆   ','  ╱O╲  ','  ║█║  ',' ╱│█│╲ ',' ─┴─┴─ '], hazard:['  ╱!╲  ',' ╱═══╲ ',' ▰▰▰▰▰ '],};
for(const [name,pose] of Object.entries(extra))MODELS[name]={scale:({boss:1.38,drone:.5,crate:.49,log:.42})[name]||.79,width:.83,lift:name==='drone'?.47:0,tint:['boss','drone','hazard'].includes(name)?3:name==='log'?1:4,pose};
MODELS.brute={...MODELS.warden,scale:1.3};MODELS.loot={...MODELS.drone,scale:.5,lift:.15,tint:1};
MODELS.switch={...MODELS.terminal,tint:1};MODELS.door={...MODELS.exit,tint:4};
for (const model of Object.values(MODELS)) {
  const width = Math.max(...model.pose.map(row=>row.length));
  model.pose = model.pose.map(row => row.padStart(row.length + Math.floor((width-row.length)/2),' ').padEnd(width,' '));
}

function cast(map,px,py,dx,dy) {
  let x=Math.floor(px), y=Math.floor(py), side=0, type, depth=24;
  const ax=dx ? Math.abs(1/dx) : 1e9;
  const ay=dy ? Math.abs(1/dy) : 1e9;
  const sx=dx<0?-1:1, sy=dy<0?-1:1;
  let tx=(sx<0?px-x:x+1-px)*ax, ty=(sy<0?py-y:y+1-py)*ay;
  for (let i=0;i<100;i++) {
    if (tx<ty) {x+=sx;depth=tx;tx+=ax;side=0;}
    else {y+=sy;depth=ty;ty+=ay;side=1;}
    type=map[y]?.[x];
    if (!type || '#12345D'.includes(type)) break;
    if (depth>24) break;
  }
  let u=frac(side ? px+dx*depth : py+dy*depth);
  if ((side && dy<0) || (!side && dx>0)) u=1-u;
  return {d:clamp(depth,.06,24),side,type,x,y,u};
}

function canvasSize(canvas) {
  const rect=canvas.getBoundingClientRect?.();
  const parent=canvas.parentElement;
  return [Math.max(1, Math.round(rect?.width || parent?.clientWidth || canvas.clientWidth || 640)),
    Math.max(1, Math.round(rect?.height || parent?.clientHeight || canvas.clientHeight || 360))];
}

// Screen-space phosphor cells: sampling geometry into a real 5×7 glyph atlas avoids
// tiny, stretched bits of a perspective texture masquerading as ASCII.
const symbols=' .:;-=+*#%@/\\|_[]<>OoX~!^';
const masks=[
 [0,0,0,0,0,0,0],[0,0,0,0,0,0,4],[0,0,4,0,0,4,0],[0,4,0,0,4,4,8],
 [0,0,0,14,0,0,0],[0,0,31,0,31,0,0],[0,4,4,31,4,4,0],[0,17,10,31,10,17,0],
 [0,10,31,10,31,10,0],[17,2,4,8,16,17,0],[14,17,23,21,23,16,14],[1,2,2,4,8,8,16],
 [16,8,8,4,2,2,1],[4,4,4,4,4,4,4],[0,0,0,0,0,0,31],[14,8,8,8,8,8,14],
 [14,2,2,2,2,2,14],[0,2,4,8,4,2,0],[0,8,4,2,4,8,0],[14,17,17,17,17,17,14],
 [0,0,14,17,17,14,0],[17,17,10,4,10,17,17],[0,0,0,9,22,0,0],[4,4,4,4,0,4,0],[0,4,10,17,0,0,0]
];
const tileN=symbols.length;
const lid=Object.fromEntries(Array.from(symbols,(k,i)=>[k,i]));
const glyphOf=Object.create(null);for(const c of symbols)glyphOf[c]=lid[c];
for(const [s,d] of Object.entries({'─═—':'=','█▓▰▀':'#','╱':'/','╲':'\\','└╰╔┌╭':'[','╮╕╚╝┐╯┘':']','│┬║┴':'|','◆▾':'O','╳':'X','}':']','{':'['}))for(const ch of s)glyphOf[ch]=lid[d];
const pack=(r,g,b)=>(255<<24)|((b&255)<<16)|((g&255)<<8)|(r&255);
const idx=(pal,level,g)=>((pal*8+level)*tileN+g);
const ramp=Array.from('..:;+*#@',x=>lid[x]);
const motif=Array.from(':;+-#=./|%#*+;:=',x=>lid[x]);
const atlas=new Uint32Array(PALETTES.length*8*tileN*48);
for(let pal=0;pal<PALETTES.length;pal++)for(let l=0;l<8;l++){
  const col=parseInt(PALETTES[pal][l].slice(1),16),r=col>>16,g=col>>8&255,b=col&255;
  const fg=pack(r,g,b), bg=pack(3+r*.16,3+g*.16,7+b*.18);
  for(let ch=0;ch<tileN;ch++){let i=idx(pal,l,ch)*48;for(let y=0;y<8;y++){
    const bits=masks[ch][y]||0;for(let k=4;k>=0;k--)atlas[i++]=(bits&(1<<k))?fg:bg;atlas[i++]=bg;
  }}
}
for(const m of Object.values(MODELS))if(!m.bitmap)m.bitmap=m.pose.map(row=>Array.from(row,ch=>ch===' '?-1:glyphOf[ch]??lid['#']));
const wave=new Int8Array(256);for(let i=0;i<256;i++)wave[i]=Math.round(Math.sin(i*Math.PI/128)*15);
const h32=(a,b)=>{let n=Math.imul(a,36963)^Math.imul(b,41851);return (Math.imul(n^(n>>>13),1597334677)>>>24);};
const panorama=Array.from({length:3},(_,stage)=>Array.from({length:512},(_,i)=>{
  const tower=i%47, roof=i%67, lamp=tower===8||tower===31;
  let height=5+(h32(i>>3,stage)&7);
  if(tower>=7&&tower<=9 || tower>=30&&tower<=32)height=22+(h32(i/47|0,stage)&7);
  if(roof>37&&roof<59)height=9+Math.min(roof-37,59-roof)*.7;
  if(stage===2)height+=3;
  return [height,lamp];
}));
// Authored, non-colliding landmark silhouettes; station gantries, overhead pipe racks
// and antenna arrays. Endpoints are world coordinates so they follow camera parallax.
const landmarks=[[],[],[]];
function structure(stage, segments){landmarks[stage-1].push(...segments);}
function span(x,y,z,X,Y,Z,pal,l,mark){return [x,y,z,X,Y,Z,idx(pal,l,lid[mark])];}
for(const x of [6.9,12.8,16.7]){
  const a=5.93,b=9.2,h=1.86;
  structure(1,[
    span(x,a,0,x,a,h,5,5,'|'),span(x,b,0,x,b,h,5,5,'|'),
    span(x,a,h,x,b,h,5,5,'='),span(x,a,h-.28,x,b,h-.28,5,4,'-'),
    span(x,a,.9,x,a+.76,h-.28,5,5,'/'),span(x,b,.9,x,b-.76,h-.28,5,5,'/'),
    span(x,a+.4,h-.30,x,a+.76,h-.30,4,7,'='),
    span(x,b-.76,h-.30,x,b-.4,h-.30,4,7,'=')]);
  for(let j=0;j<6;j++){const w=(b-a)/6;structure(1,[span(x,a+j*w,h-(j%2)*.28,x,a+(j+1)*w,h-((j+1)%2)*.28,5,4,'X')]);}
}
for(const y of [6.77,8.36]){
  structure(1,[span(6.9,y,1.86,9.8,y,1.58,5,3,'-'),span(9.8,y,1.58,12.8,y,1.86,5,3,'-'),
    span(12.8,y,1.86,14.8,y,1.64,5,3,'-'),span(14.8,y,1.64,16.7,y,1.86,5,3,'-')]);
}
for(const y of [1.7,2.05,4.65,4.95]){
  structure(2,[span(1,y,1.45,15,y,1.45,5,4,'='),span(15,y,1.45,15,y,.32,4,6,'|')]);
  for(let x=3;x<17;x+=3)structure(2,[span(x,y-.12,1.47,x,y+.12,1.47,4,7,'+')]);
}
for(const y of [3,15])for(const x of [5,12,19]){
 const h=2.65, w=.6;
 structure(3,[span(x,y-w,0,x,y,h,0,5,'/'),span(x,y+w,0,x,y,h,0,5,'/'),
  span(x,y-w,.44,x,y+w,.44,0,4,'='),span(x,y,1.3,x,y,h+.46,5,4,'|'),
  span(x,y,h+.4,x,y,h+.5,2,7,'*'),span(x,y-.9,h*.7,x,y+.9,h*.7,1,5,'=')]);
}
function wireGrid(renderer,segments,p,c,s,fx,fy,hz){
 const {cols,rows,depth,tiles}=renderer,half=cols*.5;
 for(const k of segments){
   let rx=k[0]-p.x,ry=k[1]-p.y,da=c*rx+s*ry,qa=-s*rx+c*ry,za=.5-k[2];
   rx=k[3]-p.x;ry=k[4]-p.y;
   let db=c*rx+s*ry,qb=-s*rx+c*ry,zb=.5-k[5];if(da<.18&&db<.18)continue;
   if(da<.18){const u=(.18-da)/(db-da);qa+=(qb-qa)*u;za+=(zb-za)*u;da=.18;}
   if(db<.18){const u=(.18-db)/(da-db);qb+=(qa-qb)*u;zb+=(za-zb)*u;db=.18;}
   const ax=half+qa/da*fx,ay=hz+za/da*fy,bx=half+qb/db*fx,by=hz+zb/db*fy;
   if(Math.max(ax,bx)<0||Math.min(ax,bx)>cols||Math.max(ay,by)<0||Math.min(ay,by)>rows)continue;
   // Clip in screen space before stepping. Perspective-correct depth keeps lines behind walls.
   const dx=bx-ax,dy=by-ay;let u=0,v=1;
   if(dx){let i=-ax/dx,j=(cols-ax)/dx;u=Math.max(u,Math.min(i,j));v=Math.min(v,Math.max(i,j));}
   if(dy){let i=-ay/dy,j=(rows-ay)/dy;u=Math.max(u,Math.min(i,j));v=Math.min(v,Math.max(i,j));}
   if(u>v)continue;
   const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))*(v-u))),ia=1/da,ib=1/db;
   for(let j=0;j<=n;j++){const f=u+(v-u)*j/n,x=Math.floor(ax+dx*f),y=Math.floor(ay+dy*f);
     if(x>=0&&x<cols&&y>=0&&y<rows&&1/(ia+(ib-ia)*f)<depth[x]+.06)tiles[y*cols+x]=k[6];}
 }
}
export class Renderer{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});this.quality='auto';this.walk=0;this.clock=0;this.step=0;this.resScale=1;this.sampleTime=0;this.sampleFrames=0;this.slowRuns=0;this.fastRuns=0;this.resize();}
 setQuality(q){this.quality=q||'auto';this.resScale=1;this.sampleTime=this.sampleFrames=this.slowRuns=this.fastRuns=0;this.resize();}
 resize(){
   const [w,h]=canvasSize(this.canvas),narrow=w<640;
   const max=({low:80,auto:94,medium:108,high:128})[this.quality]||94;
   // Bound image-data writes even in tall portrait displays and adapt under sustained load.
   const budget=({low:2700,auto:3300,medium:4200,high:6200})[this.quality]||3300;
   const cap=Math.floor(Math.sqrt(budget*this.resScale*this.resScale*w/(h*.75)));
   const cols=Math.max(28,Math.min(Math.floor(max*this.resScale),cap,Math.round(w/(narrow?7.2:9))));
   const rows=Math.max(20,Math.round((h/w)*cols*.75));
   if(w===this.W&&h===this.H&&this.cols===cols&&this.rows===rows)return;
   this.W=w;this.H=h;this.cols=cols;this.rows=rows;this.cw=w/cols;this.ch=h/rows;this.narrow=narrow;
   this.canvas.width=6*cols;this.canvas.height=8*rows;this.frame=this.ctx.createImageData(6*cols,8*rows);
   this.pixels=new Uint32Array(this.frame.data.buffer);this.tiles=new Uint16Array(cols*rows);
   this.depth=new Float32Array(cols);this.ctx.setTransform(6*cols/w,0,0,8*rows/h,0,0);
   this.sceneList=[];this.skyCols=new Int16Array(cols);this.floorTop=new Int16Array(cols);
 }
 draw(state,dt=1/60){
   if(!state?.map?.length||!state.player)return;
   this.clock+=clamp(dt,0,.1);
   if(state.status==='playing'&&dt>0){this.sampleTime+=dt;this.sampleFrames++;if(this.sampleTime>=1.35){
     const fps=this.sampleFrames/this.sampleTime;this.slowRuns=fps<31?this.slowRuns+1:0;this.fastRuns=fps>55?this.fastRuns+1:0;
     if(this.slowRuns>=2&&this.resScale>.63){this.resScale=Math.max(.63,this.resScale*.82);this.slowRuns=this.fastRuns=0;this.resize();}
     else if(this.quality==='auto'&&this.fastRuns>=8&&this.resScale<1){this.resScale=Math.min(1,this.resScale*1.09);this.fastRuns=0;this.resize();}
     this.sampleTime=this.sampleFrames=0;
   }}
   if(this.clock>this.step){this.resize();this.step=this.clock+1;}
   const {W,H,cols,rows,cw,ch,tiles}=this,p=state.player,t=state.time||this.clock,stage=state.stage||1;
   const theme=THEMES[stage]||THEMES[1],map=state.map;
   const c=Math.cos(p.angle),s=Math.sin(p.angle),focal=Math.min(W*.85,H*.97)/(this.narrow?1.02:1),fx=focal/cw,fy=focal/ch;
   const disp=this.lastX===undefined?0:Math.hypot(p.x-this.lastX,p.y-this.lastY);
   this.lastX=p.x;this.lastY=p.y;this.walk+=(Math.min(1,p.moving??disp*15)-this.walk)*.22;
   const bob=Math.sin(t*11)*this.walk*.65,flash=clamp((+p.flash||0)/.24,0,1),hit=clamp((+p.hit||0)/.55,0,1);
   const hz=rows*.48+bob+(p.pitch||0)*rows*.54, hrow=clamp(Math.ceil(hz),0,rows),sky=panorama[stage-1]||panorama[0];
   const tick=t*12|0, sunA=stage===3?.32:-.23, sunx=cols/2+Math.tan(sunA-p.angle)*fx,suny=hz-rows*.28;
   const seesSun=Math.cos(sunA-p.angle)>.75, rr=rows*(stage===3?.117:.075);
   const tsky=stage===3?2:5,acc=theme.accent;
   for(let x=0;x<cols;x++){
     const side=(x+.5-cols/2)/fx,az=(Math.atan(side)+p.angle)/TAU;
     const k=((Math.floor(az*512)%512)+512)&511,sk=sky[k],skyH=hz-sk[0]*rows/150;
     for(let y=0;y<hrow;y++){
       let id;const at=y*cols+x, v=hz-y,star=h32(k,y);
       if(stage===2){
         const beam=Math.abs(((k+Math.floor(v*.65))%26)-13),line=(Math.floor(v*2.5)%14);
         id=beam<2?idx(5,3,lid['/']):line<2?idx(5,2,lid['-']):idx(5,0,star>242?lid['.']:0);
         if(line===0 && (k%16)<4)id=idx(4,5,lid['=']);
       }else if(y>=skyH){
         const lamp=sk[1]&&Math.abs(y-skyH)<1;
         id=lamp?idx(3,5,lid['+']):((k&3)===0&&((y-(skyH|0))%3)===1)?idx(4,3,lid[':']):idx(tsky,2,y<skyH+1?lid['_']:lid['|']);
       }else{
         const d=((x-sunx)*.75)**2+(y-suny)**2;
         if(seesSun&&d<rr*rr*1.1&&d>rr*rr*.67)id=idx(stage===3?4:0,5,lid[(y&1)?'=':'-']);
         else if(seesSun&&d<rr*rr*.68)id=idx(0,0,0);
         else id=star>251?idx(tsky,4,star===255?lid['+']:lid['.']):idx(tsky,0,0);
       }
       tiles[at]=id;
     }
   }
   // Scanline perspective: two additions per sample; no transformed grid strokes.
   for(let y=hrow;y<rows;y++){
     const d=.50*fy/Math.max(.16,y+.5-hz),step=d/fx,du=-s*step,dv=c*step;
     let wx=p.x+d*c+du*(.5-cols/2),wy=p.y+d*s+dv*(.5-cols/2);
     const lit=clamp(4-(d*.45|0),0,4),at=y*cols;
     for(let x=0;x<cols;x++,wx+=du,wy+=dv){
       const tx=Math.floor(wx),ty=Math.floor(wy),u=wx-tx,v=wy-ty,kind=map[ty]?.[tx];
       let color=theme.floor,l=lit,g=lid['.'];
       if(kind==='='){
         if(stage===1){
           const rail=Math.min(Math.abs(v-.16),Math.abs(v-.84)),sleeper=u<.14||u>.92;
           if(rail<Math.min(.12,.031+step*.25)){color=1;l=Math.min(6,lit+2);g=lid['='];}
           else if(sleeper){color=4;l=Math.min(5,lit+1);g=lid['#'];}
           else if(((u*8|0)+(v*6|0))%5===0){color=5;g=lid[':'];}else{l=Math.max(1,l-2);g=lid[';'];}
         }else{color=5;g=u*8%1<.30?lid['|']:lid[':'];if(g===lid['|'])l=Math.min(6,l+1);}
       }else if(kind==='~'){
         const w=wave[((wx*27+wy*18+tick*2)|0)&255]+wave[((wy*41-tick*3)|0)&255];
         color=stage===3?2:1;g=w>13?lid['~']:w>3?lid['-']:lid['.'];l=clamp(l+(w>14?2:-1),1,6);
       }else if(u<Math.min(.12,.02+step*.14)||v<Math.min(.12,.02+step*.14)){l=Math.max(2,l);g=(u<v)?lid['|']:lid['-'];}
       else if(((tx+ty*3)&3)===0 && u>.25 && u<.75 && v>.33 && v<.7){color=5;l=Math.max(1,l-1);g=lid['='];}
       else{l=Math.max(0,l-2);g=((u*7|0)+(v*9|0))%6===0?lid[':']:lid['.'];}
       tiles[at+x]=idx(color,l,g);
     }
   }
   for(let x=0;x<cols;x++){
     const offset=(x+.5-cols/2)/fx,r=cast(map,p.x,p.y,c-s*offset,s+c*offset),d=r.d;
     this.depth[x]=d;if(d>=23.95||!r.type)continue;
     const dest=r.type==='5'?1.87:r.type==='4'?.93:r.type==='D'?1.08:r.type==='#'?.96:1.31;
     const bot=hz+.5*fy/d,top=bot-dest*fy/d,dh=bot-top;
     const lo=Math.max(0,Math.floor(top)),hi=Math.min(rows,Math.ceil(bot)),u=r.u,edge=Math.min(u,1-u);
     const tint=r.type==='1'?0:r.type==='2'?5:r.type==='3'?2:r.type==='D'?4:theme.surface,varn=h32(r.x,r.y)%4;
     const base=clamp(5-(d*.23|0)-r.side,1,6),qu=u*16|0;
     for(let y=lo;y<hi;y++){
       const v=clamp((y+.5-top)/dh,0,.999),qv=v*18|0;
       let l=base,col=tint,g=motif[(qu+qv*3+varn)&15];
       if(r.type==='D'){
         if(v<.17||v>.83){g=lid[(qu&2)?'/':'\\'];l=base+1;}
         else if(edge<.10||Math.abs(u-.5)<.04){g=lid['|'];l=base+1;}
         else if(qv&1){g=lid['='];l=base-1;}else{g=lid['#'];l=base;}
       }else if(r.type==='5'){
         g=(qu&3)===0?lid['|']:lid[':'];l=base-1;
         if((qv%5)===0){g=lid['='];col=acc;l=base+1;}
       }else if(edge<.047){g=lid['|'];l=edge<.024?base-2:base+1;}
       else if(v<.075||v>.91||Math.abs(v-.70)<.022){g=lid['='];l=v<.075?base+1:base-2;}
       else if(v>.16&&v<.23 && u>.13&&u<.79){g=lid['='];col=acc;l=base+1;}
       else if(v>.34&&v<.62&&u>.20&&u<.77&&varn===1){g=(qv&1)?lid['=']:lid[':'];l=(qv&1)?base+1:base-2;}
       else if(varn===2&&Math.abs(u-(.92-v*.72))<.065){g=lid['/'];l=base+1;}
       else if(qv===5||qu===4){g=qv===5?lid['-']:lid['|'];l=base-1;}
       else l=base-((qu+qv+varn)%3===0?1:0);
       tiles[y*cols+x]=idx(col,clamp(l+Math.round(flash),0,7),g);
     }
   }
   wireGrid(this,landmarks[stage-1]||[],p,c,s,fx,fy,hz);
   const list=this.sceneList;list.length=0;
   for(const e of state.entities||[]){if(!e.alive||!MODELS[e.type])continue;
     const rx=e.x-p.x,ry=e.y-p.y,d=rx*c+ry*s,q=-rx*s+ry*c;if(d>.13&&d<22)list.push({e,d,q});}
   list.sort((a,b)=>b.d-a.d);
   for(const {e,d,q} of list){
     const m=MODELS[e.type],tw=m.bitmap[0].length,th=m.bitmap.length,sh=m.scale*fy/d,sw=m.width*m.scale*fx/d;
     const mid=cols*.5+q/d*fx,x0=mid-sw*.5,bob2=Math.sin(t*3+(e.phase||0))*.017;
     const y0=hz+(.5-m.lift-bob2)*fy/d-sh,left=Math.max(0,Math.floor(x0)),right=Math.min(cols,Math.ceil(x0+sw));
     const tint=e.active?6:m.tint,target=e===state.waypoint;
     for(let x=left;x<right;x++){if(this.depth[x]+.08<d)continue;
       const xx=clamp((tw*(x+.5-x0)/sw)|0,0,tw-1);
       for(let y=Math.max(0,Math.floor(y0)),b=Math.min(rows,Math.ceil(y0+sh));y<b;y++){
         const yy=clamp((th*(y+.5-y0)/sh)|0,0,th-1),g=m.bitmap[yy][xx];
         if(g>=0){const bright=e.flash>0?7:g===lid['O']||g===lid['@']?7:g===lid['#']?4:6;tiles[y*cols+x]=idx(tint,bright,g);}
       }
     }
     const xc=Math.floor(mid),yc=Math.floor(y0-2.1+(Math.sin(t*4)*.42));
     if(target&&xc>1&&xc<cols-2&&yc>1&&yc<rows&&this.depth[xc]+.35>=d){
       tiles[yc*cols+xc]=idx(4,7,lid['!']);tiles[yc*cols+xc-1]=idx(4,6,lid['[']);tiles[yc*cols+xc+1]=idx(4,6,lid[']']);
     }
   }
   const pix=this.pixels,stride=cols*6;
   for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
     let si=tiles[y*cols+x]*48,j=y*8*stride+x*6;
     for(let yy=0;yy<8;yy++,j+=stride){
       pix[j]=atlas[si++];pix[j+1]=atlas[si++];pix[j+2]=atlas[si++];pix[j+3]=atlas[si++];pix[j+4]=atlas[si++];pix[j+5]=atlas[si++];
     }
   }
   this.ctx.putImageData(this.frame,0,0);
   this.instrument(t,flash,hit,bob,p.energy,hz*ch,p.dashing||0);
 }
  instrument(t,flash,hit,bob,energy,horizon,dashing) {
    const {ctx,W,H}=this;
    const unit=clamp(Math.min(W,H)*.0023,.67,1.6);
    const y=H*(this.narrow ? .80 : .87)+bob*2.2;
    const x=W*.5;
    // A levitating energy prism; intentionally not a representation of a real device.
    ctx.save();ctx.translate(x,y);ctx.scale(unit,unit);
    const red=(energy??100)<16;
    const l=flash*16;
    if(flash>.02){const halo=ctx.createRadialGradient(0,0,0,0,0,64+l);
    halo.addColorStop(0,red?'rgba(255,85,134,.20)':`rgba(136,115,255,${.15+flash*.37})`);
    halo.addColorStop(1,'transparent');
    ctx.fillStyle=halo;ctx.fillRect(-80,-80,160,160);}
    ctx.fillStyle='rgba(10,7,22,.72)';
    ctx.strokeStyle='rgba(160,113,235,.62)';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(-52,52);ctx.lineTo(-47,17);ctx.lineTo(-20,-6);ctx.lineTo(-7,-16);ctx.lineTo(7,-16);ctx.lineTo(20,-6);ctx.lineTo(47,17);ctx.lineTo(52,52);ctx.fill();ctx.stroke();
    ctx.strokeStyle='rgba(185,145,255,.35)';
    ctx.beginPath();ctx.moveTo(-38,40);ctx.lineTo(-35,21);ctx.lineTo(-16,6);ctx.moveTo(38,40);ctx.lineTo(35,21);ctx.lineTo(16,6);ctx.stroke();
    ctx.rotate(Math.sin(t*1.8)*.27);
    const pulse=.80+Math.sin(t*6)*.12;
    ctx.strokeStyle=red?`rgba(255,85,134,${pulse})`:`rgba(165,251,243,${pulse})`;
    ctx.lineWidth=1.8+flash*1.5;
    ctx.beginPath();ctx.moveTo(0,-13-l*.25);ctx.lineTo(12+l*.21,0);ctx.lineTo(0,13+l*.25);ctx.lineTo(-12-l*.21,0);ctx.closePath();ctx.stroke();
    ctx.font='bold 10px monospace';ctx.fillStyle=red?'#ff90a8':'#ccfff7';ctx.textAlign='center';
    ctx.fillText('+',0,3);
    ctx.restore();

    if(flash>.02) {
      const cx=W*.5,cy=horizon;
      ctx.save();
      ctx.globalAlpha=flash*.51;
      const bolt=ctx.createLinearGradient(cx,cy,cx,y);
      bolt.addColorStop(0,'rgba(215,255,248,0)');bolt.addColorStop(.32,'rgba(182,251,244,.88)');bolt.addColorStop(1,'rgba(183,136,255,.65)');
      ctx.strokeStyle=bolt;ctx.lineWidth=3.4*unit;
      for(const n of [-1,1]) {
        ctx.beginPath();ctx.moveTo(cx+n*(16+flash*15)*unit,y);ctx.quadraticCurveTo(cx+n*16*unit,(cy+y)*.5,cx,cy);ctx.stroke();
      }
      ctx.strokeStyle='rgba(212,241,255,.48)';ctx.lineWidth=1;
      ctx.beginPath();ctx.ellipse(cx,cy,(1-flash)*38+8,(1-flash)*19+4,0,0,TAU);ctx.stroke();
      ctx.restore();
    }
    if(dashing>.02) {
      const p=clamp(dashing/.18,0,1);
      ctx.strokeStyle=`rgba(145,222,252,${p*.28})`;ctx.lineWidth=1.25;
      for(let i=0;i<9;i++) {
        const originX=noise(i,6)*W,originY=noise(i,12)*H;
        if(Math.abs(originX-W*.5)<W*.3)continue;
        const start=.65+(1-p)*.30;
        ctx.beginPath();ctx.moveTo(x+(originX-x)*start,horizon+(originY-horizon)*start);
        ctx.lineTo(originX,originY);ctx.stroke();
      }
    }
    if(hit>.03) {
      const pain=ctx.createRadialGradient(W*.5,H*.49,H*.12,W*.5,H*.5,Math.hypot(W*.51,H*.53));
      pain.addColorStop(.24,'transparent');pain.addColorStop(1,`rgba(224,31,89,${hit*.57})`);
      ctx.fillStyle=pain;ctx.fillRect(0,0,W,H);
      ctx.fillStyle=`rgba(251,108,147,${hit*.11})`;
      for(let n=0;n<4;n++) {
        const j=noise(n,Math.floor(t*27));
        ctx.fillRect(n%2?0:W*.49,H*j,W*.51,1+3*j);
      }
    }
  }
}

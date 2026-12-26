import {RasterWorld} from './cpu-world.js?v=1.0.0';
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
  ['#123646','#164656','#307784','#41a7ba','#69ced7','#9cebef','#bef8ff','#e5feff'],
  ['#422a18','#63421e','#926336','#b88d4b','#dbb56e','#ffdc8e','#ffe7b5','#fff6d7'],
  ['#32121a','#481b23','#7d2638','#af404e','#e06466','#ff9890','#ffc1ad','#fff0df'],
  ['#21213e','#373452','#5b5780','#8077ae','#ada1de','#d6c9ff','#e4dfff','#faf4ff'],
  ['#2d1235','#4a1d58','#762968','#a44b99','#d16fca','#ff9ee7','#ffd0f5','#fff0fb'],
  // Steel, graphite, stone, oxidized metal and brushed concrete.
  ['#101722','#202d3d','#374b61','#566b82','#8194a8','#abbaCC','#d5e0e9','#f4f8ff'],
  ['#10161e','#1b2531','#283a4a','#405363','#647787','#97a9b6','#cbd5df','#ebf5fc'],
  ['#131b24','#2a3542','#424f5a','#62707d','#8f99a2','#bcbfc3','#e0e3e4','#f3f5f7'],
  ['#101e25','#1b3440','#2e4d58','#416b77','#6b96a0','#9cb9bc','#d0dfe1','#e5f4f4'],
  ['#181b21','#30333a','#4d4647','#6f6362','#928784','#b8aaa3','#e2d7ce','#f8eee9'],
];
// Palette fog is baked once at initialization, not blended per pixel at runtime.
// Base colours remain distinguishable; all distant surfaces move toward the
// district's atmospheric colour and lose contrast with distance.
const BASE_PALS=PALETTES.length;
const fogHues=[[38,42,78],[31,54,65],[88,43,53]];
for(const hue of fogHues)for(let p=0;p<BASE_PALS;p++){
 PALETTES.push(PALETTES[p].map(hex=>{
   const n=parseInt(hex.slice(1),16),rgb=[n>>16,n>>8&255,n&255];
   return '#'+rgb.map((v,i)=>Math.round(v*.66+hue[i]*.34).toString(16).padStart(2,'0')).join('');
 }));
}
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
  1:{surface:12,accent:7,floor:13,ambient:'#100d1a',base:'#06050c'},
  2:{surface:15,accent:7,floor:13,ambient:'#11101b',base:'#07070d'},
  3:{surface:12,accent:7,floor:12,ambient:'#180916',base:'#08050b'}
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
// Three collectible emblems are intentionally geometric fictional arcade tokens;
// no depiction of a real mechanism. Hover rings and the P/S/C centre glyph read
// together with each pickup's distinct amber, violet or cyan colour.
MODELS.weapon={scale:.48,width:1.06,lift:.17,tint:7,pose:["   /---\\   ", "  /[ P ]\\  ", "  \\#===#/  ", "   \\___/   "]};
MODELS.pistol={...MODELS.weapon,tint:8,pose:["   /---\\   ", "  /[ P ]\\  ", "  \\#===#/  ", "   \\___/   "]};
MODELS.scattergun={...MODELS.weapon,tint:11,width:1.26,pose:[" .---O---. ", " |<# S #>| ", " |<===== >| ", "  \\_____/  "]};
MODELS.carbine={...MODELS.weapon,tint:7,pose:["   /[+]\\   ", "  <[ C ]>  ", "  <[===]>  ", "   \\[_]/   "]};
MODELS.ammo={scale:.36,width:1.10,lift:.11,tint:6,pose:["  _______  ", " /[ A A ]\\ ", "|[=+ + =]|", " \\_______/ "]};
MODELS.carrier={scale:1.12,width:2.6,lift:0,tint:10,pose:[' /===\\ ','<=#==#=>',' \\___/ ']};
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
const symbols=' .:;-=+*#%@/\\|_[]<>OoX~!^PSCAHNT';
const masks=[
 [0,0,0,0,0,0,0],[0,0,0,0,0,0,4],[0,0,4,0,0,4,0],[0,4,0,0,4,4,8],
 [0,0,0,14,0,0,0],[0,0,31,0,31,0,0],[0,4,4,31,4,4,0],[0,17,10,31,10,17,0],
 [0,10,31,10,31,10,0],[17,2,4,8,16,17,0],[14,17,23,21,23,16,14],[1,2,2,4,8,8,16],
 [16,8,8,4,2,2,1],[4,4,4,4,4,4,4],[0,0,0,0,0,0,31],[14,8,8,8,8,8,14],
 [14,2,2,2,2,2,14],[0,2,4,8,4,2,0],[0,8,4,2,4,8,0],[14,17,17,17,17,17,14],
 [0,0,14,17,17,14,0],[17,17,10,4,10,17,17],[0,0,0,9,22,0,0],[4,4,4,4,0,4,0],[0,4,10,17,0,0,0],
 [30,17,17,30,16,16,16],[15,16,16,14,1,1,30],[14,17,16,16,16,17,14],[14,17,17,31,17,17,17],[17,17,17,31,17,17,17],[17,25,21,19,17,17,17],[31,4,4,4,4,4,4]
];
const tileN=symbols.length;
const lid=Object.fromEntries(Array.from(symbols,(k,i)=>[k,i]));
const glyphOf=Object.create(null);for(const c of symbols)glyphOf[c]=lid[c];
for(const [s,d] of Object.entries({'─═—':'=','█▓▰▀':'#','╱':'/','╲':'\\','└╰╔┌╭':'[','╮╕╚╝┐╯┘':']','│┬║┴':'|','◆▾':'O','╳':'X','}':']','{':'['}))for(const ch of s)glyphOf[ch]=lid[d];
const pack=(r,g,b)=>(255<<24)|((b&255)<<16)|((g&255)<<8)|(r&255);
const idx=(pal,level,g)=>((pal*8+level)*tileN+g);
const ramp=Array.from('..:;+*#@',x=>lid[x]);
const motif=Array.from(':;+-#=./|%#*+;:=',x=>lid[x]);
const fogTiles=Array.from({length:3},(_,stage)=>Array.from({length:2},(_,far)=>{
 const table=new Uint16Array(BASE_PALS*8*tileN);
 for(let pal=0;pal<BASE_PALS;pal++)for(let l=0;l<8;l++)for(let g=0;g<tileN;g++){
   table[idx(pal,l,g)]=idx(BASE_PALS*(stage+1)+pal,Math.max(0,l-far-1),g);
 }
 return table;
}));
// A purpose-built compact 3×5 phosphor font gives nearly twice as many true
// glyph samples at the same backing pixel budget. No font APIs per frame.
const MICRO=[
 [0,0,0,0,0],[0,0,0,0,2],[0,2,0,2,0],[0,2,0,2,4],
 [0,0,7,0,0],[0,7,0,7,0],[0,2,7,2,0],[0,5,2,5,0],[5,7,5,7,5],
 [5,1,2,4,5],[7,5,7,4,7],[1,1,2,4,4],[4,4,2,1,1],[2,2,2,2,2],
 [0,0,0,0,7],[6,4,4,4,6],[3,1,1,1,3],[1,2,4,2,1],[4,2,1,2,4],
 [7,5,5,5,7],[0,0,7,5,7],[5,5,2,5,5],[0,0,5,2,0],[2,2,2,0,2],[0,2,5,0,0],
 [6,5,6,4,4],[7,4,7,1,7],[7,4,4,4,7],[2,5,7,5,5],[5,5,7,5,5],[5,7,7,7,5],[7,2,2,2,2]
];
const CELLW=4,CELLH=6,TILEPIX=24;
const atlas=new Uint32Array(PALETTES.length*8*tileN*TILEPIX);
for(let pal=0;pal<PALETTES.length;pal++)for(let l=0;l<8;l++){
  const col=parseInt(PALETTES[pal][l].slice(1),16),r=col>>16,g=col>>8&255,b=col&255;
  const source=pal%BASE_PALS,material=source>=12;
  for(let ch=0;ch<tileN;ch++){
    let i=idx(pal,l,ch)*TILEPIX;
    const edge=material&&'|/\\[]<>OoX^PSCAHNT'.includes(symbols[ch]);
    const back=material?(edge?.37+l*.018:.43+l*.024):source>=7?.31:.19;
    const inkScale=material?(edge?.96:.82+l*.008):1;
    for(let y=0;y<CELLH;y++){
      const bits=MICRO[ch][y]||0,shade=y<2?1.12:y<4?1.0:.86;
      const ink=pack(Math.min(255,r*shade*inkScale),Math.min(255,g*shade*inkScale),Math.min(255,b*shade*inkScale));
      const ground=pack(3+r*back*shade,3+g*back*shade,7+b*(back+.02)*shade);
      atlas[i++]=bits&4?ink:ground;atlas[i++]=bits&2?ink:ground;atlas[i++]=bits&1?ink:ground;atlas[i++]=ground;
    }
  }
}
// Medium/High render four compact glyphs per geometry sample. Fine surface
// texture reads at roughly the same character size as the separate viewmodel,
// but rays and actor poses keep their bounded coarse geometry grid. Low never
// allocates or writes this denser atlas.
for(const m of Object.values(MODELS))if(!m.bitmap)m.bitmap=m.pose.map(row=>Array.from(row,ch=>ch===' '?-1:glyphOf[ch]??lid['#']));
// Quantized, articulated actor poses. Each limb is posed independently around an
// anchored foot/hip joint. Cells are encoded with a material role, rather than a
// single colour, so glass, plates, hot cores and telegraphs read at a distance.
const ACTORS={
 shade:{w:23,h:23,size:.93,aspect:.79,tint:11,arm:1.0,torso:3.0,span:4,leg:2.5,head:2.5},
 warden:{w:25,h:23,size:1.19,aspect:.94,tint:8,arm:1.6,torso:4.2,span:6,leg:3.1,head:3},
 brute:{w:27,h:23,size:1.35,aspect:1.15,tint:9,arm:2.7,torso:5.3,span:6.3,leg:4.4,head:3.1},
 boss:{w:29,h:25,size:1.68,aspect:1.17,tint:10,arm:1.8,torso:5.0,span:6.5,leg:3.4,head:3.4},
 drone:{w:27,h:15,size:.71,aspect:1.91,tint:7}
};
const ACTOR_POSES=new Map(), encode=(role,g)=>role*tileN+lid[g];
// The patrol carrier is a stylised, invented airborne shuttle silhouette, not
// a real aircraft or drone diagram. All luminous accents are decorative pixels.
const carrierArt=[
 ['          /----\\\\          ',
  '      ___/======\\\\___      ',
  '  ___/[--o------o--]\\\\___  ',
  '<====|%[O======O]%|=====>',
  '  \\\\[|#============#|]//  ',
  '     \\\\#===||||===#//     ',
  '       \\\\__====__//       ',
  '        :   ::   :        ',
  '            ..            '],
 ['          /----\\\\          ',
  '      ___/======\\\\___      ',
  '  ___/[--o------o--]\\\\___  ',
  '<====|%[O======O]%|=====>',
  '  \\\\[|#====####====#|]//  ',
  '     \\\\#==[O  O]==#//     ',
  '       \\\\_||  ||_//       ',
  '         [|    |]         ',
  '          *    *          '],
 ['          /----\\\\          ',
  '      ___/======\\\\___      ',
  '  ___/[--o------o--]\\\\___  ',
  '<====|%[*======*]%|=====>',
  '  \\\\[|#=== X  X ===#|]//  ',
  '     \\\\#=::    ::= #//    ',
  '       \\\\__====__//       ',
  '         .  :  .          ',
  '            .             ']
];
const carrierFrames=carrierArt.map(lines=>{
 const w=Math.max(...lines.map(v=>v.length)),h=lines.length,cells=new Int16Array(w*h);cells.fill(-1);
 for(let y=0;y<h;y++){
   const line=lines[y].padStart(lines[y].length+Math.floor((w-lines[y].length)/2),' ').padEnd(w,' ');
   for(let x=0;x<w;x++){
     const g=line[x];if(g===' ')continue;
     // Classifies animated decorative lamp, panel, support and glowing exhaust glyphs.
     const role='Oo*'.includes(g)?3:':.'.includes(g)?2:'=/\\\\<>'.includes(g)?1:0;
     cells[y*w+x]=encode(role,glyphOf[g]!==undefined?g:'#');
   }
 }
 return {cells,w,h};
});
function carrierFrame(e,t){
 const f=e.flightState||'patrol';
 return carrierFrames[f==='drop'?1:f==='disabled'?2:0];
}
const poseSlots=['idle','walk','charge','attack','recover','hurt','dissolve'];
function actorPose(type,state,frame,turn,variant=''){
 const a=ACTORS[type],key=type+state+frame+turn+variant;
 let b=ACTOR_POSES.get(key);if(b)return b;
 const {w,h}=a,mid=(w-1)*.5,cells=new Int16Array(w*h);cells.fill(-1);
 const cycle=frame/8*TAU,phase=frame/7,walk=state==='walk',charge=state==='charge',attack=state==='attack',recover=state==='recover',hurt=state==='hurt',dying=state==='dissolve';
 const motion=walk?Math.sin(cycle):0,weight=walk?Math.abs(motion):0;
 const action=attack?Math.sin(Math.PI*phase):recover?Math.pow(1-phase,2)*.65:charge?-.6-.4*phase:0;
 const recoil=hurt?Math.sin(Math.PI*phase)*1.6:0;
 const sway=(walk?motion*.45:Math.sin(cycle)*.4)+recoil*1.15;
 const side=turn===3?0:turn,back=turn===3;
 function put(x,y,role,g){x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<w&&y<h)cells[y*w+x]=encode(role,g);}
 function oval(x,y,rx,ry,role,seed=0){
   const rx2=rx*rx,ry2=ry*ry;
   for(let j=Math.floor(y-ry);j<=Math.ceil(y+ry);j++)for(let i=Math.floor(x-rx);i<=Math.ceil(x+rx);i++){
     const ux=i-x,uy=j-y,d=ux*ux/rx2+uy*uy/ry2;if(d>1.08)continue;
     const g=d>.64?(Math.abs(ux)*ry>Math.abs(uy)*rx?'|':uy<0?'_':'-'):((i+j+seed)%4===0?'%':(i*3+j+seed)%5===0?'X':'#');
     put(i,j,d>.64&&ux+uy<0?Math.max(1,role):role,g);
   }
 }
 function limb(x,y,u,v,r,role){
   const dx=u-x,dy=v-y,l=dx*dx+dy*dy||1;
   for(let j=Math.floor(Math.min(y,v)-r);j<=Math.ceil(Math.max(y,v)+r);j++)for(let i=Math.floor(Math.min(x,u)-r);i<=Math.ceil(Math.max(x,u)+r);i++){
     const k=clamp(((i-x)*dx+(j-y)*dy)/l,0,1),d=Math.hypot(i-(x+dx*k),j-(y+dy*k));
     if(d>r+.16)continue;put(i,j,role,d>r*.65?(Math.abs(dx)>Math.abs(dy)*2?'=':Math.abs(dx)<Math.abs(dy)*.35?'|':dx*dy>0?'\\':'/'):((i+j)%3===0?'%':'#'));
   }
 }
 function light(x,y,role=2){put(x,y,role,'O');put(x-1,y,role,'<');put(x+1,y,role,'>');}
 function factor(r){return r*(side===0?1:.73);}
 if(type==='drone'){
   const y=h*.48+Math.sin(cycle)*.60+(charge?-.8:attack?1.15:0)+recoil*.25;
   const cx=mid+sway;
   let tilt=walk?motion*.9:side*1.3;
   if(hurt)tilt+=1.9*(1-phase);
   for(let wing=-1;wing<=1;wing+=2){
     const tip=cx+wing*(10.4+action*2.0),wy=y-2+tilt*wing;
     limb(cx+wing*2,y,tip,wy,1,0);limb(tip-1.2*wing,wy-2,tip+1.0*wing,wy+2,1.5,1);
     put(tip,wy-3,2,'*');put(tip,wy+3,2,(frame&1)?':':'!');
     limb(cx+wing*4,y+1,tip-1.4*wing,wy+1,.5,1);
   }
   oval(cx,y,4.4,3.5,1,frame);
   oval(cx+side*.9,y+.15,2.6,1.6,0);light(cx+side*.9,y+.4,charge?3:2);
   if(variant){put(cx,y+2.3,4,'+');put(cx-1,y+2.3,4,'=');put(cx+1,y+2.3,4,'=');}
   const jets=dying?0:(attack?3:charge?1:2+(frame&1));
   for(let j=1;j<=jets;j++){put(cx-2,y+3+j,2,j===jets?'.':'~');put(cx+2,y+3+j,2,j===jets?'.':'!');}
 }else{
   const large=type==='brute'||type==='boss',center=mid+sway+side*.6,hip=h-10.0+(charge?1.35:0)-(attack?Math.max(0,action)*.9:0)+(weight*.75)+recoil*.45;
   const shoulderY=hip-(large?6.4:6.7)+action*(type==='shade'?2.4:1.6);
   const headY=shoulderY-2.4+(type==='brute'?1.6:0),cx=center+side*1.25+action*side*.7;
   const torso=factor(a.torso),span=factor(a.span),stance=factor(a.leg);
   for(let k=-1;k<=1;k+=2){
      const gait=motion*k,lift=Math.max(0,gait)*2.7,fx=mid+k*(stance+1.3)+gait*1.4;
      const footY=h-2-lift-(attack&&k===1?action*1.3:0);
      const kneeX=center+k*stance+gait*.55,kneeY=(hip+footY)*.51+1.4;
      limb(center+k*stance*.74,hip,kneeX,kneeY,large?1.55:1.05,0);
      oval(kneeX,kneeY,large?1.5:1.1,1.0,1);
      limb(kneeX,kneeY,fx,footY,large?1.38:.95,1);
      limb(fx-1.2,footY,fx+1.2,footY,.73,0);
      if(type==='shade')put(fx,footY,2,';');
   }
   // Back arches and shoulder pads before the torso.
   if(type==='boss')for(let k=-1;k<=1;k+=2){
      const angle=(walk?motion*.8:Math.sin(cycle)*.6)*k;
      limb(center+k*2.6,shoulderY+1,center+k*9.2,shoulderY-3.1+angle,.95,1);
      limb(center+k*9.2,shoulderY-3.1+angle,center+k*11.0,shoulderY-4.4+angle,.7,2);
      limb(center+k*3.9,hip-.8,center+k*9.9,hip-1.3-action*2,.92,1);
      put(center+k*11,shoulderY-4.4+angle,2,'*');
   }
   if(type==='shade'){
     for(let y=Math.round(shoulderY);y<hip+4;y++){
       const r=torso+(y-shoulderY)*.45;
       for(let x=Math.floor(center-r);x<=center+r;x++){
         if((y>hip+1)&&((x+y+frame)%4===0))continue;
         const edge=Math.abs(x-center)>r-1;put(x,y,edge?1:0,edge?(x<center?'/':'\\'):((x+y)%3?'%':':'));
       }
     }
   }else{
     oval(center,(shoulderY+hip)*.5,torso,(hip-shoulderY)*.55,0);
     oval(center,shoulderY+1.55,torso*.89,2.4,1,frame);
     oval(center,hip-.2,torso*.65,1.1,1);
     if(back){for(let j=-2;j<=2;j++)put(center,shoulderY+3.1+j,1,'=');}
     else {
       const lens=center+side*.9,ly=shoulderY+2.1;
       oval(lens,ly,torso*.47,1.5,0);light(lens,ly,charge?3:2);
       if(large)for(let k=-1;k<=1;k+=2){put(center+k*torso*.6,ly+1.7,2,'=');}
     }
   }
   for(let k=-1;k<=1;k+=2){
     const ax=center+k*span,ay=shoulderY+1+(k===side?.35:0);
     const ax2=ax+k*(large?1.7:1.2)+k*action*2.1+k*motion*.38,ay2=ay+3.35+action*-.95+k*motion*.8;
     // Retract in windup; extend in the attack phase; recoil folds the elbow in.
     const wx=ax2+k*(charge?.7+phase*1.9:attack?action*1.8:recover?action*.8:-.5),wy=ay2+3.0+(charge?-3.6*phase:attack?-4.2*action:0)-recoil*.7;
     const r=a.arm;oval(ax,ay,r+1.0,r+.40,1);
     limb(ax,ay,ax2,ay2,r*.73,0);oval(ax2,ay2,r*.72,r*.57,1);
     limb(ax2,ay2,wx,wy,r*.86,1);
     if(type==='shade'){
       limb(wx,wy,wx+k*.85,wy+1.5,.48,2);put(wx+k*1.4,wy+1,2,(k===1?'>':'<'));
     } else {oval(wx,wy,r*.90,r*.68,0);put(wx,wy,charge?3:2,'+');}
     if(variant&&k===1){oval(wx+.7,wy-.55,variant==='burst'?2.0:1.35,variant==='flare'?1.45:1.05,4);put(wx+.6,wy-.55,4,variant==='burst'?'=':variant==='flare'?'O':'+');}
   }
   oval(cx,headY,a.head*(side===0?1:.84),2.65,1,frame);
   if(type==='shade'){
      put(cx-.8,headY-2.4,1,'/');put(cx+.8,headY-2.4,1,'\\');
   }else{put(cx-a.head+.4,headY-2,0,'/');put(cx+a.head-.4,headY-2,0,'\\');}
   if(!back){
      const pos=cx+side*.7;put(pos-1,headY,charge?3:2,'-');put(pos+1,headY,charge?3:2,'-');put(pos,headY,charge?3:2,'=');
      put(pos,headY+1.25,0,'#');
   }else{put(cx,headY,0,'#');}
 }
 b={cells,w,h};if(ACTOR_POSES.size>=720)ACTOR_POSES.delete(ACTOR_POSES.keys().next().value);ACTOR_POSES.set(key,b);return b;
}
function actorFrame(e,p,t){
 let state=e.anim||'idle';
 if(!e.alive)state='dissolve';
 else if(e.stun>0||e.flash>0)state='hurt';
 else if(e.charge>0)state='charge';
 else if(state==='alert'||state==='idle')state=e.moving>.07?'walk':'idle';
 if(!poseSlots.includes(state))state='idle';
 const progress=clamp(e.animProgress??(state==='hurt'?1-(e.stun||0)/.34:state==='charge'?.5:.25),0,1);
 const frame=state==='walk'?((Math.floor((e.stride??t*13)*8/TAU)%8)+8)%8:state==='idle'?(Math.floor(t*7+(e.phase||0))&7):Math.min(7,Math.floor(progress*8));
 const ang=Math.atan2(p.y-e.y,p.x-e.x)-(e.yaw??e.facing??Math.atan2(p.y-e.y,p.x-e.x)),co=Math.cos(ang),si=Math.sin(ang);
 return actorPose(e.type,state,frame,co<-.57?3:si>.58?1:si<-.58?-1:0,e.weaponVariant||'');
}
const h32=(a,b)=>{let n=Math.imul(a,36963)^Math.imul(b,41851);return (Math.imul(n^(n>>>13),1597334677)>>>24);};
const landmarks=[[],[],[]];
function span(x,y,z,X,Y,Z,pal,l,mark){return [x,y,z,X,Y,Z,idx(pal,l,lid[mark])];}
function structure(stage,segments){landmarks[stage-1].push(...segments);}
for(const x of [6.5,12.5,18.5,21.5]){
 const a=7.6,b=11.4,z=1.55;
 structure(1,[span(x,a,0,x,a,z,16,5,'|'),span(x,b,0,x,b,z,16,5,'|'),
  span(x,a,z,x,b,z,12,5,'='),span(x,a,z-.16,x,b,z-.16,13,5,'='),
  span(x,a,z-.41,x,a+.53,z-.16,12,4,'/'),span(x,b,z-.41,x,b-.53,z-.16,12,4,'/'),
  span(x,a+.38,z-.17,x,a+.68,z-.17,8,6,'-'),span(x,b-.68,z-.17,x,b-.38,z-.17,8,6,'-')]);
}
for(const y of [8.3,10.8])structure(1,[span(3.7,y,1.46,12.5,y,1.46,12,4,'-'),span(12.5,y,1.46,21.6,y,1.46,12,4,'-')]);
for(const x of [9.2,14.0,20.7]){
 const a=5.8,b=11.2,z=1.46;
 structure(2,[span(x,a,0,x,a,z,15,4,'|'),span(x,b,0,x,b,z,15,4,'|'),
  span(x,a,z,x,b,z,12,5,'='),span(x+.22,a,z-.15,x+.22,b,z-.15,15,4,'-'),
  span(x,a+.3,z-.19,x,a+.7,z-.19,7,6,'-'),span(x,b-.7,z-.19,x,b-.3,z-.19,7,6,'-')]);
}
for(const y of [6.15,10.85])structure(2,[span(9.15,y,.25,20.85,y,.25,12,5,'-')]);
for(const x of [10.2,13.0,16.8,20.2])for(const y of [6.15,10.85]){
 structure(2,[span(x,y,0,x,y,.27,12,4,'|'),span(x,y,.27,x+.18,y,.27,7,5,'-')]);
}
for(const x of [7.5,13.5,22.5])for(const y of [8.7,12.5]){
 const z=2.35;
 structure(3,[span(x,y-.42,0,x,y,z,16,5,'/'),span(x,y+.42,0,x,y,z,16,5,'/'),
  span(x,y-.42,.54,x,y+.42,.54,12,4,'='),span(x,y,1.2,x,y,z+.24,13,5,'|'),
  span(x,y,z+.24,x,y,z+.34,3,6,'*'),span(x,y-.64,z*.69,x,y+.64,z*.69,15,5,'=')]);
}
const chapterLandmarks={shelter:landmarks[0],annex:landmarks[1],fracture:landmarks[2],redline:[],echo:[],terminus:[]};
function chapterSpan(tag,segments){chapterLandmarks[tag].push(...segments);}
for(const x of [5.5,10.5,15.5,20.5,23.5,28.5]){
 const a=7.4,b=11.6,z=1.42;
 chapterSpan('redline',[span(x,a,0,x,a,z,16,5,'|'),span(x,b,0,x,b,z,16,5,'|'),
  span(x,a,z,x,b,z,13,5,'='),span(x,a,z-.12,x,b,z-.12,16,4,'='),
  span(x,a,z-.40,x,a+.48,z-.12,12,4,'/'),span(x,b,z-.40,x,b-.48,z-.12,12,4,'/'),
  span(x,a+.27,z-.13,x,a+.65,z-.13,3,6,'-'),span(x,b-.65,z-.13,x,b-.27,z-.13,3,6,'-')]);
}
for(const x of [4.2,10.2,16.2,22.2,28.2])for(const y of [8.2,10.9]){
 chapterSpan('redline',[span(x,y,1.36,x+2.8,y,1.36,13,4,'-'),span(x,y,1.36,x,y,1.22,16,4,'|')]);
}
for(const x of [5.8,11.45,15.5,20.2,24.5]){
 const a=8.6,b=12.0,z=1.44;
 chapterSpan('echo',[span(x,a,0,x,a,z,15,4,'|'),span(x,b,0,x,b,z,15,4,'|'),span(x,a,z,x,b,z,12,5,'='),
  span(x+.17,a,z-.2,x+.17,b,z-.2,10,4,'-'),span(x,a+.21,z-.19,x,a+.61,z-.19,10,6,'-'),
  span(x,b-.61,z-.19,x,b-.21,z-.19,10,6,'-')]);
}
for(const y of [9.0,12.2])chapterSpan('echo',[span(12.4,y,.25,23.7,y,.25,13,4,'-')]);
for(const x of [7.5,12.5,18.5,24.5,27.8]){
 const a=9.8,b=13.1,z=2.19;
 chapterSpan('terminus',[span(x,a,0,x,a,z,16,5,'|'),span(x,b,0,x,b,z,16,5,'|'),span(x,a,z,x,b,z,12,5,'='),
  span(x,a,z-.27,x+.6,a,z-.27,12,4,'-'),span(x,b,z-.27,x+.6,b,z-.27,12,4,'-'),
  span(x,a+.33,z-.26,x,a+.65,z-.26,8,6,'-'),span(x,b-.65,z-.26,x,b-.33,z-.26,8,6,'-')]);
}
for(const y of [10.0,12.9])chapterSpan('terminus',[span(5.3,y,2.05,12.5,y,2.05,13,4,'-'),span(12.5,y,2.05,18.5,y,1.97,13,4,'-'),span(18.5,y,1.97,27.8,y,2.05,13,4,'-')]);
const liteLandmarks=landmarks;
function wireGrid(renderer,segments,p,c,s,fx,fy,hz){
 const {cols,rows,depth,pixels,rw,rh}=renderer,W=cols*rw,H=rows*rh,half=W*.5;
 fx*=rw;fy*=rh;hz*=rh;
 for(const k of segments){
   let rx=k[0]-p.x,ry=k[1]-p.y,da=c*rx+s*ry,qa=-s*rx+c*ry,za=.5-k[2];
   rx=k[3]-p.x;ry=k[4]-p.y;
   let db=c*rx+s*ry,qb=-s*rx+c*ry,zb=.5-k[5];if(da<.18&&db<.18)continue;
   if(da<.18){const u=(.18-da)/(db-da);qa+=(qb-qa)*u;za+=(zb-za)*u;da=.18;}
   if(db<.18){const u=(.18-db)/(da-db);qb+=(qa-qb)*u;zb+=(za-zb)*u;db=.18;}
   const ax=half+qa/da*fx,ay=hz+za/da*fy,bx=half+qb/db*fx,by=hz+zb/db*fy,dx=bx-ax,dy=by-ay;
   if(Math.max(ax,bx)<0||Math.min(ax,bx)>W||Math.max(ay,by)<0||Math.min(ay,by)>H)continue;
   let u=0,v=1;
   if(dx){let i=-ax/dx,j=(W-ax)/dx;u=Math.max(u,Math.min(i,j));v=Math.min(v,Math.max(i,j));}
   if(dy){let i=-ay/dy,j=(H-ay)/dy;u=Math.max(u,Math.min(i,j));v=Math.min(v,Math.max(i,j));}
   if(u>v)continue;
   const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))*(v-u))),ia=1/da,ib=1/db;
   const tile=k[6],pal=(tile/(tileN*8))|0,l=((tile/tileN)|0)&7,hex=parseInt(PALETTES[pal][l].slice(1),16),
    R=hex>>16,G=hex>>8&255,B=hex&255,em=pal===7||pal===8||pal===3;
   const bright=em?.88:.61,lit=pack(R*bright,G*bright,B*bright),sh=pack(R*.31,G*.31,B*.31);
   for(let j=0;j<=n;j++){
     const f=u+(v-u)*j/n,x=Math.floor(ax+dx*f),y=Math.floor(ay+dy*f),z=1/(ia+(ib-ia)*f);
     if(x<0||x>=W||y<0||y>=H)continue;
     const cell=(x/rw)|0,yy=(y/rh)|0;
     if(z>depth[cell]+.06&&yy>=renderer.wallLo[cell]&&yy<renderer.wallHi[cell])continue;
     const at=y*W+x,wide=z<4?2:1;
     pixels[at]=lit;if(wide===2&&x+1<W&&y+1<H)pixels[at+(Math.abs(dx)>Math.abs(dy)?W:1)]=sh;
   }
 }
}
// World-space fragments, not screen overlays: all marks are projected and
// rejected behind the same ray depth used by actors. At most seven marks/effect.
function worldEffects(r,effects,p,c,s,fx,fy,hz,t){
 const {cols,rows,depth,tiles}=r;
 function mark(wx,wy,z,pal,l,g){
   const rx=wx-p.x,ry=wy-p.y,d=rx*c+ry*s;if(d<.18||d>24)return;
   const x=Math.floor(cols*.5+(-rx*s+ry*c)*fx/d),y=Math.floor(hz+(.5-z)*fy/d);
   if(x<0||x>=cols||y<0||y>=rows||depth[x]+.045<d)return;
   tiles[y*cols+x]=idx(pal,l,lid[g]);
 }
 for(let k=Math.max(0,effects.length-10);k<effects.length;k++){
   const e=effects[k];if(!Number.isFinite(e.x)||!Number.isFinite(e.y))continue;
   const progress=clamp(e.progress||0,0,1);
   if(e.type==='pulse'||e.type==='wave'){
     const dx=(e.tx??e.x)-e.x,dy=(e.ty??e.y)-e.y,len=Math.hypot(dx,dy);if(!Number.isFinite(len)||len<.015)continue;
     const lead=.08+.91*progress;
     if(e.type==='pulse'){
       const shotPal=e.weaponId==='scattergun'?8:e.weaponId==='carbine'?7:4;
       // A compact advancing packet with trailing glyphs. During the .16 s
       // animation the endpoint is the actually selected surface or actor.
       for(let j=4;j>=0;j--){
         const f=lead-j*.048;if(f<.48||len*f<2.65)continue;
         const w=.012*(j&1),x=e.x+dx*f-dy/len*w,y=e.y+dy*f+dx/len*w;
         mark(x,y,.62-.043*j,shotPal,Math.max(3,7-j),j===0?'*':j===1?'+':j===2?'-':'.');
       }
       const fringe=.12+progress*.07,cx=e.x+dx*lead,cy=e.y+dy*lead;
       if(lead>.54&&len*lead>2.8){mark(cx-dy/len*fringe,cy+dx/len*fringe,.62,shotPal,5,'+');mark(cx+dy/len*fringe,cy-dx/len*fringe,.62,shotPal,5,'+');}
     }else{
       // An expanding arc centered on the locked point as the ripple arrives.
       // Moving aside leaves the attack's original world-space endpoint intact.
       const cx=e.x+dx*lead,cy=e.y+dy*lead,radius=Math.max(.18,(e.radius||1)*(.20+.68*progress)),ux=dx/len,uy=dy/len;
       for(let j=-3;j<=3;j++){
         const q=j/3,bow=(1-q*q)*.13*radius,span=q*radius;
         const firePal=e.weaponVariant==='needle'?7:e.weaponVariant==='burst'?8:e.weaponVariant==='flare'?11:3;
         mark(cx+ux*bow-uy*span,cy+uy*bow+ux*span,.53+.08*(1-Math.abs(q)),firePal,Math.max(4,7-(progress*3|0)),j===0?'O':e.weaponVariant==='needle'?'-':Math.abs(j)===1?'*':'+');
       }
     }
   }else if(e.type==='impact'||e.type==='dissolve'){
     const death=e.type==='dissolve',count=death?6:7,level=Math.max(2,7-(progress*4|0));
     const h=e.kind==='boss'?1.02:e.kind==='drone'?.82:e.kind==='shade'?.57:.75;
     for(let j=0;j<count;j++){
       const a=j*TAU/count+(death?t*.6:0),rad=(death?.10:.05)+progress*(death?.62:.31),z=h+Math.sin(a*2.34)*rad+progress*.18;
       if(death&&j>Math.ceil((1-progress)*7))continue;
       mark(e.x+Math.cos(a)*rad,e.y+Math.sin(a)*rad,z,death?1:4,level,progress<.34?'*':progress<.7?'+':'.');
     }
   }
 }
}
// Screen-space silhouettes use real pixel projection and a soft material atlas.
// No additional sprite texture bank or full-size canvas composition is needed.
function rasterShadow(r,x,y,strong){
 const rw=r.rw,rh=r.rh,stride=r.cols*rw,pix=r.pixels;let j=y*rh*stride+x*rw;
 for(let yy=0;yy<rh;yy++,j+=stride)for(let xx=0;xx<rw;xx++){
  const p=pix[j+xx]&0xffffff,c=strong?p-((p&0xfcfcfc)>>>2):p-((p&0xf8f8f8)>>>3);
  pix[j+xx]=0xff000000|c;
 }
}
function rasterSprite(r,work,tw,th,x0,y0,sw,sh,d,carrier,lite){
 const rw=r.rw,rh=r.rh,pix=r.pixels,W=r.cols*rw,H=r.rows*rh;
 const ax=x0*rw,ay=y0*rh,pw=sw*rw,ph=sh*rh;
 const lx=Math.max(0,Math.floor(ax)),rx=Math.min(W,Math.ceil(ax+pw)),lo=Math.max(0,Math.floor(ay)),hi=Math.min(H,Math.ceil(ay+ph));
 if(lx>=rx||lo>=hi||pw<=0||ph<=0)return;
 const sx=tw/pw,sy=th/ph;
 for(let x=lx,uu=(lx+.5-ax)*sx;x<rx;x++,uu+=sx){
   const cell=(x/rw)|0,behind=r.depth[cell]+.08<d;if(behind&&!carrier)continue;
   const ix=clamp(uu|0,0,tw-1),u=clamp(uu-ix,0,.999),pxmod=x&3;
   let vv=(lo+.5-ay)*sy;
   for(let y=lo,at=lo*W+x;y<hi;y++,at+=W,vv+=sy){
     if(behind){const yy=(y/rh)|0;if(yy>=r.wallLo[cell]&&yy<r.wallHi[cell])continue;}
     const iy=clamp(vv|0,0,th-1),v=clamp(vv-iy,0,.999),n=iy*tw+ix,tile=work[n];
     if(tile<0)continue;
     const g=tile%tileN,mark=symbols[g],semantic='PSCAO!'.includes(mark);
     const tx=semantic?(u*4)|0:pxmod,ty=semantic?(v*6)|0:y%6;
     const ink=atlas[tile*TILEPIX+ty*4+tx];
     // Blend the immediate boundary to keep cutouts from reading as square
     // glyph tiles against smoothly shaded walls. Foreground sigils stay crisp.
     const soft=!semantic&&((u<.16&&(ix===0||work[n-1]<0))||(u>.84&&(ix===tw-1||work[n+1]<0))||
       (v<.16&&(iy===0||work[n-tw]<0))||(v>.84&&(iy===th-1||work[n+tw]<0)));
     pix[at]=soft?(0xff000000|((ink&0xfefefe)>>>1)+((pix[at]&0xfefefe)>>>1)):ink;
   }
 }
}
export class Renderer{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});this.quality='auto';this.walk=0;this.run=0;this.clock=0;this.step=0;this.resScale=1;this.sampleTime=0;this.sampleFrames=0;this.slowRuns=0;this.fastRuns=0;this.reducedMotion=false;this.raster=new RasterWorld();this.materialReady=this.raster.materialReady;this.resize();}
 get materialStatus(){return this.raster.materialStatus;}
 setReducedMotion(v){this.reducedMotion=!!v;}
 setQuality(q){this.quality=q||'auto';this.resScale=1;this.sampleTime=this.sampleFrames=this.slowRuns=this.fastRuns=0;this.resize();}
 resize(){
   const [w,h]=canvasSize(this.canvas),narrow=w<640;
   const dense=(this.quality==='medium'||this.quality==='high')&&this.resScale>.80;
   const max=({low:111,auto:128,medium:150,high:175})[this.quality]||128;
   // Bound image-data writes even in tall portrait displays and adapt under sustained load.
   const budget=dense?(this.quality==='high'?6200:4000):({low:4150,auto:5150,medium:6850,high:10000})[this.quality]||5150;
   const cap=Math.floor(Math.sqrt(budget*this.resScale*this.resScale*w/(h*(CELLW/CELLH))));
   const cols=Math.max(28,Math.min(Math.floor(max*this.resScale),cap,Math.round(w/(narrow?5.6:7.0))));
   const rows=Math.max(20,Math.round((h/w)*cols*(CELLW/CELLH)));
   if(w===this.W&&h===this.H&&this.cols===cols&&this.rows===rows&&this.dense===dense)return;
   this.W=w;this.H=h;this.cols=cols;this.rows=rows;this.cw=w/cols;this.ch=h/rows;this.narrow=narrow;
   this.dense=dense;this.rw=dense?8:CELLW;this.rh=dense?12:CELLH;
   this.canvas.width=this.rw*cols;this.canvas.height=this.rh*rows;this.frame=this.ctx.createImageData(this.rw*cols,this.rh*rows);
   this.pixels=new Uint32Array(this.frame.data.buffer);this.tiles=new Uint16Array(cols*rows);
   this.depth=new Float32Array(cols);this.wallLo=new Int16Array(cols);this.wallHi=new Int16Array(cols);this.ctx.setTransform(this.rw*cols/w,0,0,this.rh*rows/h,0,0);
   this.sceneList=[];this.spriteWork=new Int32Array(1200);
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
   const {W,H,cols,rows,cw,ch,tiles}=this,p=state.player,t=state.time||this.clock,stage=clamp(state.visualStage??state.environment?.visualStage??state.stage??1,1,3);
   const theme=THEMES[stage]||THEMES[1],map=state.map,lite=this.quality==='low'||this.resScale<.82,reduce=!!(state.reducedMotion??this.reducedMotion);
   const fog=fogTiles[stage-1]||fogTiles[0];
   this.run+=(+(!!p.sprinting)-this.run)*Math.min(1,dt*7.5);
   const c=Math.cos(p.angle),s=Math.sin(p.angle),focal=Math.min(W*.85,H*.97)*(1-(reduce?0:this.run*.085))/(this.narrow?1.02:1),fx=focal/cw,fy=focal/ch;
   const disp=this.lastX===undefined?0:Math.hypot(p.x-this.lastX,p.y-this.lastY);
   this.lastX=p.x;this.lastY=p.y;this.walk+=(Math.min(1,p.moving??disp*15)-this.walk)*.22;
   const gait=p.stride??t*11,bob=reduce?0:Math.sin(gait)*this.walk*(.53+this.run*.38)+Math.sin(gait*.5)*this.run*.15,flash=clamp((+p.flash||0)/.24,0,1),hit=clamp((+p.hit||0)/.55,0,1);
   const env=state.environment||{},hz=rows*.48+bob+(p.pitch||0)*rows*.54+(reduce?0:Math.sin(t*27)*(env.shake||0)*.36);
   tiles.fill(65535);
   this.raster.draw(this,state,c,s,fx,fy,hz,t,reduce?0:flash,lite,reduce);
   wireGrid(this,chapterLandmarks[env.stageTag||state.stageTag]||landmarks[stage-1]||[],p,c,s,fx,fy,hz);
   const list=this.sceneList;list.length=0;
   for(const e of state.entities||[]){if((!e.alive&&!(ACTORS[e.type]&&e.deadAt!=null&&(e.dissolve??1)<1)&&!(e.type==='carrier'&&e.flightState==='disabled'&&(e.flightProgress??1)<1))||!MODELS[e.type])continue;
     const rx=e.x-p.x,ry=e.y-p.y,d=rx*c+ry*s,q=-rx*s+ry*c;if(d>.13&&d<22)list.push({e,d,q});}
   list.sort((a,b)=>b.d-a.d);
   for(const {e,d,q} of list){
     const m=e.type==='weapon'?(MODELS[e.weaponId]||MODELS.weapon):MODELS[e.type],carrier=e.type==='carrier',a=ACTORS[e.type],f=carrier?carrierFrame(e,t):a?actorFrame(e,p,reduce?0:t):null,tw=f?f.w:m.bitmap[0].length,th=f?f.h:m.bitmap.length;
     const sh=(a?a.size:m.scale)*fy/d,sw=(a?a.aspect*a.size:m.width*m.scale)*fx/d;
     const mid=cols*.5+q/d*fx,x0=mid-sw*.5,bob2=a?(e.type==='drone'?Math.sin((reduce?0:t)*4+(e.phase||0))*.09:0):Math.sin((reduce?0:t)*3+(e.phase||0))*(e.type==='weapon'||e.type==='ammo'?.047:.017);
     const ground=hz+.5*fy/d;
     const fade=e.alive?0:clamp(carrier?e.flightProgress??1:e.dissolve??1,0,1),settle=fade*.22;
     const lift=carrier?clamp(e.altitude??1.5,0,4):m.lift+(e.spawnHeight||0);
     const y0=ground-(lift+bob2-settle)*fy/d-sh;
     const left=Math.max(0,Math.floor(x0)),right=Math.min(cols,Math.ceil(x0+sw));
     const tint=e.active?6:(a?a.tint:m.tint),target=e===state.waypoint,charge=!!(a&&e.alive&&e.charge>0),attack=a&&e.anim==='attack'&&e.alive;
     const pickup=e.type==='weapon'||e.type==='ammo';
     const progress=clamp(e.animProgress??0,0,1),hi=Math.min(rows,Math.ceil(y0+sh)),lo=Math.max(0,Math.floor(y0));
     const chargeRole=e.type==='shade'?2:3;
     if(a||pickup||carrier){
       // Foot contact and hovering drones share the same world-space ground projection.
       const sx=Math.max(1,Math.min(cols*.28,sw*(carrier?.42:.30))),sy=Math.max(.65,sx*.22);
       for(let x=Math.max(0,Math.floor(mid-sx));x<Math.min(cols,Math.ceil(mid+sx));x++){
         if(this.depth[x]+.08<d)continue;
         const rx=(x+.5-mid)/sx;
         for(let y=Math.max(0,Math.floor(ground-sy));y<Math.min(rows,Math.ceil(ground+sy));y++){
           const ry=(y+.5-ground)/sy,dist=rx*rx+ry*ry;
           if(dist<1){if((pickup||carrier&&e.flightState==='drop')&&dist>.40)tiles[y*cols+x]=idx(carrier?4:tint,5,lid['-']);else if(this.quality==='high'&&this.dense&&d<5)rasterShadow(this,x,y,dist<.55);else tiles[y*cols+x]=idx(theme.floor,1,dist<.55?0:lid['.']);}
         }
       }
     }
     if(this.quality==='high'&&this.dense&&d<5){
     if(left>=right||lo>=hi)continue;
     let visible=carrier;
     if(!visible)for(let x=left;x<right;x++)if(this.depth[x]+.08>=d){visible=true;break;}
     if(!visible)continue;
     if(this.spriteWork.length<tw*th)this.spriteWork=new Int32Array(tw*th);
     const work=this.spriteWork;
     for(let yy=0;yy<th;yy++)for(let xx=0;xx<tw;xx++){
         let raw=f?f.cells[yy*tw+xx]:m.bitmap[yy][xx];
         if(raw<0){work[yy*tw+xx]=-1;continue;}
         let role=f?(raw/tileN)|0:0,g=raw%tileN;
         if(f&&fade>0){
           let seed=h32(xx+(e.phase*10|0),yy);
           if((seed/255)<fade*.93){work[yy*tw+xx]=-1;continue;}
           g=fade>.56?lid['.']:seed<160?lid[':']:lid['*'];role=2;
         }
         const lit=e.flash>0&&e.alive?7:role===3?7:role===4?6:role===2?6:role===1?5:3;
         let col=role===3?chargeRole:role===2?(e.type==='shade'?2:e.type==='boss'?4:e.type==='warden'?3:1):tint;
         // Close silhouettes carry material contrast; distant ones stay bright enough to read.
         const bevel=f&&role<2?(xx<tw*.38&&yy<th*.68?1:xx>tw*.73?-1:0)+(yy<th*.28?1:yy>th*.77?-1:0):0;
         let level=f?clamp(lit+bevel-(d>9&&role<2?1:0)+(e.flash>0&&e.alive?1:0),1,7):(e.flash>0?7:g===lid['O']||g===lid['@']?7:g===lid['#']?4:6);
         if(f&&a&&role===2&&e.type==='brute')col=4;
         if(role===4)col=e.weaponVariant==='needle'?7:e.weaponVariant==='burst'?8:11;
         if(carrier&&role<2)col=role===1?12:13;
         if(a&&role<2){if(e.type==='shade')col=role===0?13:12;else if(e.type==='brute')col=16;else if(e.type==='drone')col=15;else col=role===1?12:13;if(role===0&&g===lid['#']&&(h32(xx,yy)&3)===0)g=lid[';'];if(env.blackout&&!e.flash)level=Math.max(1,level-1);}
         if(!a&&!carrier&&!pickup&&!target&&!e.active&&(e.type==='terminal'||e.type==='generator'||e.type==='crate'||e.type==='door'||e.type==='switch'||e.type==='beacon')){if(g===lid['#']||g===lid['%']||g===lid['|']||g===lid['-']||g===lid['='])col=e.type==='crate'?16:12;}
         if(pickup&&!'PSCA'.includes(symbols[g])){col=e.type==='ammo'?15:16;level=Math.min(level,4);}
         if(!a&&!carrier&&!pickup&&e.type!=='exit'&&'|#%=-'.includes(symbols[g])){col=e.type==='crate'?16:12;level=Math.min(level,5);}
         if(carrier&&role===3)col=e.flightState==='drop'?4:e.flightState==='disabled'?3:(Math.floor((reduce?0:t)*4)&1)?7:3;
       const tile=idx(col,level,g);work[yy*tw+xx]=lite?tile:d>13?fog[1][tile]:d>6.5?fog[0][tile]:tile;
     }
     rasterSprite(this,work,tw,th,x0,y0,sw,sh,d,carrier,lite);
     }else{
     for(let x=left;x<right;x++){if(this.depth[x]+.08<d&&!carrier)continue;
       const xx=clamp((tw*(x+.5-x0)/sw)|0,0,tw-1);
       for(let y=lo;y<hi;y++){
         if(carrier&&this.depth[x]+.08<d&&y>=this.wallLo[x]&&y<this.wallHi[x])continue;
         const yy=clamp((th*(y+.5-y0)/sh)|0,0,th-1);
         let raw=f?f.cells[yy*tw+xx]:m.bitmap[yy][xx];
         if(raw<0)continue;
         let role=f?(raw/tileN)|0:0,g=raw%tileN;
         if(f&&fade>0){
           let seed=h32(xx+(e.phase*10|0),yy);
           if((seed/255)<fade*.93)continue;
           g=fade>.56?lid['.']:seed<160?lid[':']:lid['*'];role=2;
         }
         const lit=e.flash>0&&e.alive?7:role===3?7:role===4?6:role===2?6:role===1?5:3;
         let col=role===3?chargeRole:role===2?(e.type==='shade'?2:e.type==='boss'?4:e.type==='warden'?3:1):tint;
         // Close silhouettes carry material contrast; distant ones stay bright enough to read.
         const bevel=f&&role<2?(xx<tw*.38&&yy<th*.68?1:xx>tw*.73?-1:0)+(yy<th*.28?1:yy>th*.77?-1:0):0;
         let level=f?clamp(lit+bevel-(d>9&&role<2?1:0)+(e.flash>0&&e.alive?1:0),1,7):(e.flash>0?7:g===lid['O']||g===lid['@']?7:g===lid['#']?4:6);
         if(f&&a&&role===2&&e.type==='brute')col=4;
         if(role===4)col=e.weaponVariant==='needle'?7:e.weaponVariant==='burst'?8:11;
         if(carrier&&role<2)col=role===1?12:13;
         if(a&&role<2){if(e.type==='shade')col=role===0?13:12;else if(e.type==='brute')col=16;else if(e.type==='drone')col=15;else col=role===1?12:13;if(role===0&&g===lid['#']&&(h32(xx,yy)&3)===0)g=lid[';'];if(env.blackout&&!e.flash)level=Math.max(1,level-1);}
         if(!a&&!carrier&&!pickup&&!target&&!e.active&&(e.type==='terminal'||e.type==='generator'||e.type==='crate'||e.type==='door'||e.type==='switch'||e.type==='beacon')){if(g===lid['#']||g===lid['%']||g===lid['|']||g===lid['-']||g===lid['='])col=e.type==='crate'?16:12;}
         if(pickup&&!'PSCA'.includes(symbols[g])){col=e.type==='ammo'?15:16;level=Math.min(level,4);}
         if(!a&&!carrier&&!pickup&&e.type!=='exit'&&'|#%=-'.includes(symbols[g])){col=e.type==='crate'?16:12;level=Math.min(level,5);}
         if(carrier&&role===3)col=e.flightState==='drop'?4:e.flightState==='disabled'?3:(Math.floor((reduce?0:t)*4)&1)?7:3;
         const tile=idx(col,level,g);tiles[y*cols+x]=lite?tile:d>13?fog[1][tile]:d>6.5?fog[0][tile]:tile;
       }
     }
     }
     const xc=Math.floor(mid),yc=Math.floor(y0-1.7+(Math.sin((reduce?0:t)*4)*.42));
     if(pickup&&xc>1&&xc<cols-1&&yc>=0&&yc<rows&&this.depth[xc]+.1>=d){tiles[yc*cols+xc]=idx(tint,6,lid[e.type==='ammo'?'A':e.weaponId==='pistol'?'P':e.weaponId==='scattergun'?'S':'C']);}
     if(target&&xc>1&&xc<cols-2&&yc>1&&yc<rows&&this.depth[xc]+.35>=d){
       tiles[yc*cols+xc]=idx(4,7,lid['!']);tiles[yc*cols+xc-1]=idx(4,6,lid['[']);tiles[yc*cols+xc+1]=idx(4,6,lid[']']);
     }
     if(carrier&&['alert','arrive','drop','depart'].includes(e.flightState)){
       const drop=e.flightState==='drop',count=drop?6:3,span=Math.max(2,sw*.22);
       for(let j=0;j<count;j++){
         const f=(((reduce?0:t)*.7+j/count)%1),xx=Math.floor(mid+(j%2?-1:1)*span*(1-f*.38)),yy=Math.floor(y0+sh+f*Math.max(1,ground-y0-sh));
         if(xx>=0&&xx<cols&&yy>=0&&yy<rows&&(this.depth[xx]+.08>=d||yy<this.wallLo[xx]||yy>=this.wallHi[xx]))tiles[yy*cols+xx]=idx(drop?4:7,5+(j%2),lid[drop?'*':'.']);
       }
       const ay=Math.floor(y0-1);if(xc>0&&xc<cols-1&&ay>=0&&ay<rows&&(this.depth[xc]+.08>=d||ay<this.wallLo[xc]))tiles[ay*cols+xc]=idx(4,7,lid['!']);
     }
     if(a&&(charge||attack||fade>0)){
       // Sparse halos animate windup and aftermath without an extra canvas, shaders, or
       // a full-resolution particle buffer. They obey the same wall-depth buffer.
       const ring=charge?Math.max(1.8,sw*(.60-progress*.13)):attack?Math.max(2,sw*(.45+.60*progress)):Math.max(2,sw*(.55+.52*fade));
       const py=y0+sh*.40+(fade*sh*.32),rise=charge?.36:attack?.38:.52;
       const count=fade>0?10:12,col=charge?4:fade>0?1:3;
       for(let j=0;j<count;j++){
         const angle=(j/count)*TAU+(reduce?0:t)*(charge?2.5:fade>0?.8:.4),x=Math.floor(mid+Math.cos(angle)*ring),y=Math.floor(py+Math.sin(angle)*ring*rise);
         if(x<0||x>=cols||y<0||y>=rows||this.depth[x]+.1<d||fade>0&&h32(j,Math.floor(fade*6))<fade*245)continue;
         tiles[y*cols+x]=idx(col,charge?6:fade>0?Math.max(2,6-(fade*5|0)):5,lid[charge?'+':fade>0?'.':'*']);
       }
       if(charge&&xc>=0&&xc<cols&&yc>=0&&yc<rows&&this.depth[xc]+.1>=d)tiles[yc*cols+xc]=idx(4,7,lid['!']);
     }
   }
   if(state.effects?.length)worldEffects(this,state.effects,p,c,s,fx,fy,hz,reduce?0:t);
   if(env.anomalyPhase==='active'||env.anomalyPhase==='warning'){
     const a=(state.entities||[]).find(e=>e.type==='hazard')||(state.entities||[]).find(e=>e.type==='beacon');
     if(a){const count=env.anomalyPhase==='active'?12:5;
       for(let j=0;j<count;j++){const angle=j*TAU/count+(reduce?0:t)*.65,rad=.35+(j%3)*.34,
         xw=a.x+Math.cos(angle)*rad,yw=a.y+Math.sin(angle)*rad,rx=xw-p.x,ry=yw-p.y,d=rx*c+ry*s,q=-rx*s+ry*c;
         if(d<.16||d>20)continue;const x=Math.floor(cols*.5+q*fx/d),y=Math.floor(hz+(.50-.24-(j%4)*.11)*fy/d);
         if(x>=0&&x<cols&&y>=0&&y<rows&&this.depth[x]+.08>=d)tiles[y*cols+x]=idx(env.anomalyPhase==='active'?7:8,5+(j%2),lid[j%2?'*':'+']);
       }
     }
   }
   const pix=this.pixels,stride=cols*this.rw,rw=this.rw,rh=this.rh,scale=this.dense?2:1;
   for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
     const tile=tiles[y*cols+x];if(tile===65535)continue;
     const g=tile%tileN,light=((tile/tileN)|0)&7,mark=symbols[g],shadow=light<=1&&(mark===' '||mark==='.');
     const transparent=light>=5&&'!+*.:'.includes(mark);
     const si=tile*TILEPIX;let j=y*rh*stride+x*rw;
     for(let yy=0;yy<rh;yy++,j+=stride){
       for(let xx=0;xx<rw;xx++){
         const at=j+xx;
         if(shadow)pix[at]=0xff000000|((pix[at]&0xfefefe)>>>1);
         else if(!transparent||(MICRO[g][Math.floor(yy/scale)]||0)&(4>>Math.floor(xx/scale)))pix[at]=atlas[si+((yy/scale)|0)*4+((xx/scale)|0)];
       }
     }
   }
   this.ctx.putImageData(this.frame,0,0);
 }
}

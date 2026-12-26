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
let fineAtlas=null;
function getFineAtlas(){
 if(fineAtlas)return fineAtlas;
 const count=atlas.length/TILEPIX,output=new Uint32Array(count*96),density=' .:;-=+*#%@';
 for(let tile=0;tile<count;tile++){
   const g=tile%tileN,mark=symbols[g],level=((tile/tileN)|0)&7,pal=(tile/(tileN*8))|0;
   const form=density.includes(mark),p=density.indexOf(mark);
   for(let y=0;y<12;y++)for(let x=0;x<8;x++){
     let val;
     if(form){
       const quadrant=(x>=4?1:0)+(y>=6?2:0),variation=(quadrant===1&&p>1&&p<9)?-1:(quadrant===2&&p>3&&p<9)?1:0;
       const near=idx(pal,clamp(level-(quadrant===3&&p>2?1:0),0,7),lid[density[clamp(p+variation,0,density.length-1)]]);
       val=atlas[near*TILEPIX+(y%6)*4+(x%4)];
     }else val=atlas[tile*TILEPIX+(y>>1)*4+(x>>1)];
     output[tile*96+y*8+x]=val;
   }
 }
 fineAtlas=output;return output;
}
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
 b={cells,w,h};ACTOR_POSES.set(key,b);return b;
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
/* Material swatches: shade tables bake the hand-authored 32×24 UV panels once.
   Nearest-neighbour ASCII sampling remains one table read per visible cell. */
const TEXW=32,TEXH=24,TEXA=TEXW*TEXH;
const materials=Object.create(null),wallKinds='#12345D';
for(let stage=1;stage<=3;stage++)for(const kind of wallKinds)for(let variant=0;variant<4;variant++){
 const tex=new Uint16Array(8*TEXA),thm=THEMES[stage];
 for(let v=0;v<TEXH;v++)for(let u=0;u<TEXW;u++){
  const edge=u<2||u>29,top=v<2,bottom=v>21,n=(u*17+v*13+variant*7)%23;
  let g='.',pal=thm.surface,l=0,em=0;
  if(kind==='#'){
   pal=stage===1?14:stage===2?13:12;
   const seam= ((u+(v>>2)*5)%16===0)||v%6===0;
   g=seam?'-':n<5?':':'.';l=seam?-1:0;
   if(v<3){g='=';pal=12;l=1;}
   if(v>18&&u>2&&u<28&&v%3===0){g='#';l=-1;}
   if(stage===3&&v<9&&u>4&&u<27){g=(u%5===0)?'|':'.';pal=13;l=-1;}
   if(variant===2&&v===5&&u>5&&u<25){g='-';pal=thm.accent;l=2;em=3;}
  }else if(kind==='1'){
   // Transit depot: recessed black windows above weathered enamel siding.
   pal=stage===1?12:15;
   const window=v>=4&&v<13&&u>=3&&u<=28&&variant!==3;
   if(window){pal=13;g=u===3||u===28||v===4||v===12||u===16?'|':n<4?':':' ';l=(u===3||v===4)?2:-3;if(v===6&&u>4&&u<26&&u%7!==0){g='-';pal=15;l=-1;}if(Math.abs(u-v-4)<1&&u>7){g='/';pal=15;l=-1;}}
   else {g=v%5===0?'=':n<3?'%':':';l=v%5===0?0:-2;}
   if(v>=17&&v<=19){pal=15;g=v===18?'=':'-';l=0;em=2;}
   if(variant===3&&v===8&&u>7&&u<24){g='N';pal=8;l=2;}
  }else if(kind==='2'){
   // Pump facility: corrugated oxidized metal, heavy brackets and bright service line.
   pal=15;g=u%5===0?'|':n<5?'#':':';l=u%5===0?1:u%5===1?-2:0;
   if(v>4&&v<9){pal=12;g=v===7?'=':'-';l=1;em=3;if(variant===1&&u===5){pal=7;g='+';em=5;}}
   if(v>12&&v<18&&u>5&&u<26){pal=13;g=v%2?'=':'#';l=-1;}
   if(v===14&&u===16&&variant!==0){pal=7;g='O';em=5;}
  }else if(kind==='3'){
   // Security energy cells: dark plate with inlaid violet strips and a bright matrix.
   pal=13;g=(u%8===0?'|':n<4?'%':':');l=-1;
   if(v>2&&v<20&&(u===3||u===4||u===27||u===28)){g='|';pal=7;l=1;em=4;}
   if(v>7&&v<14&&u>8&&u<24){g=v%2?'X':'#';pal=12;l=0;em=2;}
   if(v===14||v===7){g='=';pal=5;l=-1;}
  }else if(kind==='4'){
   // Stacked freight modules: big corner frames, broad chevrons, dimpled panels.
   pal=16;g=n<4?'#':'.';l=-1;
   if(v===5||v===18||u===7||u===24){g=v===5||v===18?'=':'|';l=1;}
   if(v>7&&v<17&&u>8&&u<23){const a=Math.abs(u-16);g=Math.abs(a-(v-8)*.8)<1.8?(u>16?'\\':'/'):'.';l=1;}
   if(v>19&&u>7&&u<23){g='-';l=-1;pal=5;}
  }else if(kind==='5'){
   // Reactor tower: vertical cooling fins, inspection vents and status light collars.
   pal=12;g=u%4===0?'|':'.';l=u%4===0?1:u%4===1?-2:0;
   if(v%7<2){g='=';pal=15;l=1;em=3;}
   if(v>8&&v<15&&u>9&&u<22){g=u%3===0?'|':'#';pal=5;l=-1;}
   if(v===5&&u>12&&u<20){g='O';pal=8;em=5;}
  }else if(kind==='D'){
   pal=14;g=u%4===0?'|':v%4===0?'=':'#';l=-1;
   if(v<4||v>19){g=((u>>2)&1)?'/':'\\';pal=16;l=2;}
   if(Math.abs(u-15.5)<1.7){g='|';pal=5;l=2;}
   if(v===6&&u>8&&u<23){pal=3;g='=';em=5;}
  }
  if(edge||top||bottom){g=edge?'|':'=';pal=kind==='4'?16:12;l=edge?-1:1;}
  // Rivet clusters on each interface remain legible even at modest render quality.
  if((u===2||u===29)&&(v===3||v===20)){g='+';l=2;}
  if(!edge&&v>2&&v<21&&pal>=12){
    // Micro-pitting, rolled paint and slight oxidation make the plane read as a continuous surface.
    const pits=((u*19+v*11+variant*13)^(u*v+v*3))&15;
    if((g==='.'||g===':')&&pits<2){l-=1;g=';';}
    if((g==='.'||g===':')&&pits===11&&v>13){l+=1;g='+';}
    // Shade under ledges / along recessed seam borders.
    if((kind==='1'&&v===13)||(kind==='2'&&v===10)||(kind==='4'&&v===6)||(kind==='5'&&v%7===2))l-=2;
  }
  for(let b=0;b<8;b++){
    const shade=(v<6?1:v>19?-1:0)+(pal>=12&&!edge&&!top&&!bottom?(u<6?1:u>26?-1:0):0),lev=clamp(Math.max(em,clamp(b+shade,0,7)+l),0,7);
    // The glyph density changes with the surface luminance, not just its foreground colour.
    let mark=g;
    if(pal>=12&&(g==='.'||g===':'||g===';')){
      const pattern=' .:;-=+*#',grain=(n%3)-1;
      mark=pattern[clamp(lev+grain,1,8)];
    }
    tex[b*TEXA+v*TEXW+u]=idx(pal,lev,lid[mark]);
  }
 }
 materials[stage+kind+variant]=tex;
}
const wave=new Int8Array(256);for(let i=0;i<256;i++)wave[i]=Math.round(Math.sin(i*Math.PI/128)*15);
const h32=(a,b)=>{let n=Math.imul(a,36963)^Math.imul(b,41851);return (Math.imul(n^(n>>>13),1597334677)>>>24);};
const panorama=Array.from({length:3},(_,stage)=>Array.from({length:512},(_,i)=>{
  const tower=i%47, roof=i%67, lamp=tower===8||tower===31;
  let height=5+(h32(i>>3,stage)&7);
  if(tower>=7&&tower<=9 || tower>=30&&tower<=32)height=22+(h32(i/47|0,stage)&7);
  if(roof>37&&roof<59)height=9+Math.min(roof-37,59-roof)*.7;
  if(stage===2)height+=3;
  const ridge=14+(h32(i>>5,stage+21)&11)+(wave[(i*2+stage*37)&255]+15)*.18;return [height,lamp,ridge];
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
// Stage-specific key landmarks. Every added piece sits high over the playable
// route or hugs an existing wall; visual detail does not imply new collision.
for(const x of [3.6,10.7,15.8]){
 const y=6.45;
 structure(1,[span(x,y,.12,x,y,1.25,5,4,'|'),span(x,y,1.25,x,y,1.44,3,7,'O'),
  span(x,y,1.12,x,y+.24,1.12,8,5,'='),span(x,y+.24,1.12,x,y+.24,1.38,5,4,'|')]);
}
for(const x of [7.3,13.1]){
 const a=3.0,b=5.6,h=1.6;
 structure(2,[span(x,a,h,x,b,h,5,5,'='),span(x,a,h+.14,x,b,h+.14,8,4,'='),
  span(x,a,1.03,x,a,h,5,3,'|'),span(x,b,1.03,x,b,h,5,3,'|'),
  span(x,a+.28,h-.10,x,a+.38,h-.10,7,7,'+'),span(x,b-.38,h-.10,x,b-.28,h-.10,7,7,'+')]);
}
for(const y of [6.0,12.8]){
 const cx=12.4,z=2.12,r=.65;
 for(let j=0;j<10;j++){
  const a=TAU*j/10,b=TAU*(j+1)/10;
  structure(3,[span(cx+Math.cos(a)*r,y+Math.sin(a)*r,z,cx+Math.cos(b)*r,y+Math.sin(b)*r,z,7,j%2?5:4,'=')]);
 }
 structure(3,[span(cx,y,1.5,cx,y,z+.3,5,5,'|'),span(cx,y,z+.3,cx,y,z+.4,8,7,'O')]);
}
const liteLandmarks=landmarks.map(stage=>stage.slice());
for(const x of [6.9,12.8,16.7]){
 const a=5.93,b=9.2,h=1.86,x2=x+.32;
 structure(1,[span(x2,a,h,x2,b,h,5,3,'-'),span(x,a,h,x2,a,h,5,5,'/'),span(x,b,h,x2,b,h,5,5,'/'),
  span(x2,a,h-.29,x2,b,h-.29,5,3,'='),span(x2,a,h-.29,x,a,h-.29,5,4,'-'),span(x2,b,h-.29,x,b,h-.29,5,4,'-')]);
 for(const f of [.6,1.4,2.2])structure(1,[span(x,a+f,h,x2,a+f,h-.29,5,4,'X')]);
}
for(const x of [4.5,8.5,11.5]){
 const y=1.65,z=1.64;
 structure(2,[span(x,y,z,x,y+3.9,z,5,3,'='),span(x+.31,y,z,x+.31,y+3.9,z,5,4,'-'),
  span(x,y,z,x+.31,y,z,8,5,'+'),span(x,y+3.9,z,x+.31,y+3.9,z,8,5,'+')]);
 for(let j=1;j<5;j++)structure(2,[span(x,y+j*.7,z,x+.31,y+j*.7,z,5,3,'-')]);
}
for(const x of [8.5,16.5])for(const y of [5.8,12.8]){
 const h=2.08,r=.42;
 for(let j=0;j<8;j++){
  const a=TAU*j/8,b=TAU*(j+1)/8;
  structure(3,[span(x+r*Math.cos(a),y+r*Math.sin(a),h,x+r*Math.cos(b),y+r*Math.sin(b),h,5,4,'-'),
   span(x+r*Math.cos(a),y+r*Math.sin(a),h,x+r*Math.cos(a),y+r*Math.sin(a),h+.26,5,3,'|')]);
 }
 structure(3,[span(x,y,h+.09,x,y,h+.72,7,5,'|'),span(x,y,h+.72,x,y,h+.77,2,7,'*')]);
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
     if(x>=0&&x<cols&&y>=0&&y<rows&&(y<renderer.wallLo[x]||y>=renderer.wallHi[x]||1/(ia+(ib-ia)*f)<depth[x]+.06))tiles[y*cols+x]=k[6];}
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
// 1/4-tile spatial light field, cached per map revision. Small authored pools of
// light are occluded by nearby geometry. World coordinates keep lighting stable
// when camera rotates, moves or changes its rendering resolution.
const lamps=[
 [[3.6,6.6,2.2,2],[6.9,7.7,3.4,1],[10.7,6.5,2.1,2],[12.8,7.7,3.3,1],[16.8,7.7,3.4,2],[20.6,7.8,2.5,1],[5,10,2.4,1]],
 [[2.3,3.0,2.8,2],[7.3,3.9,3.1,1],[10.8,4.7,2.8,2],[13.1,3.9,3.25,1],[9.3,7.6,3.1,1],[16.7,5.2,3.4,2],[9.5,12,3.1,1],[17.7,13,3,2]],
 [[4.7,9.5,2.8,1],[9.5,6.2,2.8,2],[12.4,9.5,3.6,1],[16.7,10.8,3.5,3],[19.4,7.5,2.8,1],[22.4,9.5,2.7,2]]
];
function lightField(map,stage){
 const w=(map[0]?.length||1)*4,h=map.length*4,data=new Uint8Array(w*h),src=lamps[stage-1]||lamps[0];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=(x+.5)*.25,v=(y+.5)*.25;
   let pow=0,pal=0;
   for(const [lx,ly,r,c] of src){
     const d2=(lx-u)**2+(ly-v)**2;if(d2>=r*r)continue;
     const cand=(1-d2/(r*r))*3.25;
     if(cand<=pow)continue;
     const hit=map[Math.floor((ly+v)*.5)]?.[Math.floor((lx+u)*.5)];
     if(hit&&'#12345D'.includes(hit))continue;
     pow=cand;pal=c;
   }
   const solid=(dx,dy)=>'#12345D'.includes(map[(v+dy)|0]?.[(u+dx)|0]||'#');
   const shade=(solid(-.22,0)||solid(.22,0)||solid(0,-.22)||solid(0,.22))?1:0;
   data[y*w+x]=(pal<<3)|(Math.max(0,Math.min(3,Math.round(pow)))&3)|(shade<<2);
 }
 return {w,h,data};
}
function lightAt(field,x,y){
 const u=Math.floor(x*4),v=Math.floor(y*4);
 return u<0||u>=field.w||v<0||v>=field.h?0:field.data[v*field.w+u];
}
const lightPals=[12,15,16,12];
export class Renderer{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});this.quality='auto';this.walk=0;this.run=0;this.clock=0;this.step=0;this.resScale=1;this.sampleTime=0;this.sampleFrames=0;this.slowRuns=0;this.fastRuns=0;this.resize();}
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
   this.dense=dense;this.rw=dense?8:CELLW;this.rh=dense?12:CELLH;if(dense)getFineAtlas();
   this.canvas.width=this.rw*cols;this.canvas.height=this.rh*rows;this.frame=this.ctx.createImageData(this.rw*cols,this.rh*rows);
   this.pixels=new Uint32Array(this.frame.data.buffer);this.tiles=new Uint16Array(cols*rows);
   this.depth=new Float32Array(cols);this.wallLo=new Int16Array(cols);this.wallHi=new Int16Array(cols);this.ctx.setTransform(this.rw*cols/w,0,0,this.rh*rows/h,0,0);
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
   const theme=THEMES[stage]||THEMES[1],map=state.map,lite=this.quality==='low'||this.resScale<.82;
   if(this.lightMap!==map||this.mapRevision!==state.mapRevision||this.lightStage!==stage){this.field=lightField(map,stage);this.lightMap=map;this.mapRevision=state.mapRevision;this.lightStage=stage;}
   const field=this.field,fog=fogTiles[stage-1]||fogTiles[0];
   this.run+=(+(!!p.sprinting)-this.run)*Math.min(1,dt*7.5);
   const c=Math.cos(p.angle),s=Math.sin(p.angle),focal=Math.min(W*.85,H*.97)*(1-this.run*.085)/(this.narrow?1.02:1),fx=focal/cw,fy=focal/ch;
   const disp=this.lastX===undefined?0:Math.hypot(p.x-this.lastX,p.y-this.lastY);
   this.lastX=p.x;this.lastY=p.y;this.walk+=(Math.min(1,p.moving??disp*15)-this.walk)*.22;
   const gait=p.stride??t*11,bob=Math.sin(gait)*this.walk*(.53+this.run*.38)+Math.sin(gait*.5)*this.run*.15,flash=clamp((+p.flash||0)/.24,0,1),hit=clamp((+p.hit||0)/.55,0,1);
   const hz=rows*.48+bob+(p.pitch||0)*rows*.54, hrow=clamp(Math.ceil(hz),0,rows),sky=panorama[stage-1]||panorama[0];
   const tick=t*12|0, sunA=stage===3?.32:-.23, sunx=cols/2+Math.tan(sunA-p.angle)*fx,suny=hz-rows*.28;
   const seesSun=Math.cos(sunA-p.angle)>.75, rr=rows*(stage===3?.117:.075);
   const tsky=stage===3?10:12,acc=theme.accent;
   for(let x=0;x<cols;x++){
     const side=(x+.5-cols/2)/fx,az=(Math.atan(side)+p.angle)/TAU;
     const k=((Math.floor(az*512)%512)+512)&511,sk=sky[k],skyH=hz-sk[0]*rows/150,farH=hz-sk[2]*rows/150,cloud=(wave[(k*2+tick/6|0)&255]+wave[(k*5+46)&255]);
     for(let y=0;y<hrow;y++){
       let id;const at=y*cols+x, v=hz-y,star=h32(k,y);
       if(stage===2){
         const dz=.94*fy/Math.max(.2,v),wx=p.x+dz*(c-s*side),wy=p.y+dz*(s+c*side),u=frac(wx),q=frac(wy);
         const beam=Math.min(u,1-u),rib=Math.min(q,1-q),lamp=beam<.058&&((Math.floor(wy)&3)===1);
         const shade=clamp(4-(dz*.35|0),1,4);
         if(lamp)id=idx(15,Math.min(6,shade+2),lid['=']);
         else if(beam<.11)id=idx(12,shade,lid['|']);
         else if(rib<.07)id=idx(14,Math.max(1,shade-1),lid['-']);
         else id=idx(13,Math.max(0,shade-2),lid[star>190?':':dz<3?'.':' ']);
       }else if(y>=skyH){
         const lamp=sk[1]&&Math.abs(y-skyH)<1;
         id=lamp?idx(3,5,lid['+']):((k&3)===0&&((y-(skyH|0))%3)===1)?idx(4,3,lid[':']):idx(tsky,2,y<skyH+1?lid['_']:(k%3===0?'|':' '));
       }else{
         const d=((x-sunx)*.75)**2+(y-suny)**2,fog=clamp((3-v*7/rows)|0,0,3);
         if(seesSun&&d<rr*rr*1.12&&d>rr*rr*.68)id=idx(stage===3?8:10,stage===3?6:5,lid[(y&1)?'=':'-']);
         else if(seesSun&&d<rr*rr*.68)id=stage===3?idx(8,4+(y&1),lid[(y&1)?'=':' ']):idx(10,1,0);
         else if(y>=farH)id=idx(stage===3?10:13,2,y<farH+1?lid['_']:lid[' ']);
         else if(star>251)id=idx(tsky,4,star===255?lid['+']:lid['.']);
         else if(Math.abs(v-rows*.23-cloud*.045)<1.1&&cloud>1)id=idx(stage===3?8:10,stage===3?2:1,lid[star>210?'-':' ']);
         else id=idx(stage===3?(fog>=2?16:10):12,fog,0);
       }
       tiles[at]=id;
     }
   }
   // Scanline perspective: two additions per sample; no transformed grid strokes.
   for(let y=hrow;y<rows;y++){
     const d=.50*fy/Math.max(.16,y+.5-hz),step=d/fx,du=-s*step,dv=c*step;
     let wx=p.x+d*c+du*(.5-cols/2),wy=p.y+d*s+dv*(.5-cols/2);
     const lit=clamp(5-(d*.48|0),0,5),at=y*cols,depthFog=lite?null:d>13?fog[1]:d>6.5?fog[0]:null;
     for(let x=0;x<cols;x++,wx+=du,wy+=dv){
       const tx=Math.floor(wx),ty=Math.floor(wy),u=wx-tx,v=wy-ty,kind=map[ty]?.[tx];
       let color=theme.floor,l=lit,g=lid['.'];
       const floorLuma=(stage===1?(tx%6===0?1:0):stage===2?(ty%4===0?1:0):(tx+ty)%5===0?1:0);
       if(kind==='='){
         if(stage===1){
           const rail=Math.min(Math.abs(v-.16),Math.abs(v-.84)),sleeper=u<.14||u>.92;
           if(rail<Math.min(.13,.044+step*.23)){color=12;l=Math.min(7,lit+(rail<.026?2:1));g=rail<.026?lid['=']:lid['-'];}
           else if(sleeper){color=16;l=Math.min(5,lit+1);g=lid[u<.045?'=':'#'];}
           else{color=13;const grain=((u*19|0)^(v*23|0))&7;l=Math.max(1,l-2+(grain===3?1:0));g=lid[grain===3?';':grain===5?':':'.'];}
         }else{color=15;const rim=u<.08||v<.08||u>.92||v>.92;g=rim?lid['=']:u*8%1<.30?lid['|']:lid[':'];if(rim){color=12;l=Math.min(6,l+2);}else if(g===lid['|'])l=Math.min(6,l+1);}
       }else if(kind==='~'){
         const w=wave[((wx*27+wy*18+tick*2)|0)&255]+wave[((wy*41-tick*3)|0)&255];
         color=w>14?15:13;g=w>13?lid['~']:w>3?lid['-']:lid['.'];l=clamp(l+(w>14?2:-1),1,6);
       }else if(u<Math.min(.12,.02+step*.14)||v<Math.min(.12,.02+step*.14)){l=Math.max(2,l);g=(u<v)?lid['|']:lid['-'];}
       else if(((tx+ty*3)&3)===0 && u>.25 && u<.75 && v>.33 && v<.7){color=5;l=Math.max(1,l-1);g=lid['='];}
       else{
         const grit=((u*31|0)^((v*29|0)*3)^tx*5^ty)&15,patch=((tx*13+ty*7)&3);
         const worn=patch===1&&Math.abs(u-.52)+Math.abs(v-.46)<.55;
         color=worn?14:theme.floor;
         l=Math.max(0,l-2+floorLuma-(worn?1:0)+(grit===1?1:0));
         g=d<3.0?lid[grit===1?'-':grit<5?';':grit<10?':':'.']:lid[grit<4?':':'.'];
       }
       const lux=kind?field.data[(ty*4+(v*4|0))*field.w+tx*4+(u*4|0)]||0:0,power=lux&3,shade=(lux&4)?1:0;
       if(power){const dither=((u*13|0)^(v*11|0))&1;l=clamp(l+(power+dither>>1)-shade,0,7);}
       else if(shade&&l>1)l--;
       if(lite&&d>8)l=Math.max(0,l-1);const tile=idx(color,l,g);tiles[at+x]=depthFog?depthFog[tile]:tile;
     }
   }
   for(let x=0;x<cols;x++){
     const offset=(x+.5-cols/2)/fx,r=cast(map,p.x,p.y,c-s*offset,s+c*offset),d=r.d;
     this.depth[x]=d;this.wallLo[x]=rows;this.wallHi[x]=0;if(d>=23.95||!r.type)continue;
     const dest=r.type==='5'?1.87:r.type==='4'?.93:r.type==='D'?1.08:r.type==='#'?.96:1.31;
     const bot=hz+.5*fy/d,top=bot-dest*fy/d,dh=bot-top;
     const lo=Math.max(0,Math.floor(top)),hi=Math.min(rows,Math.ceil(bot)),u=r.u,edge=Math.min(u,1-u);
     this.wallLo[x]=lo;this.wallHi[x]=hi;
     const varn=h32(r.x,r.y)%4,tex=materials[stage+r.type+varn]||materials[stage+'#'+varn];
     const dx=c-s*offset,dy=s+c*offset,lux=lightAt(field,p.x+dx*(d-.1),p.y+dy*(d-.1)),power=lux&3;
     const directional=r.side?(dy>0?0:1):(dx>0?1:-1),base=clamp((stage===2?4:5)-(d*.29|0)+directional+(power>>1)+Math.round(flash)-(edge<.065?1:0),1,7);
     const qu=clamp((u*TEXW)|0,0,TEXW-1),uv=base*TEXA+qu,depthFog=lite?null:d>13?fog[1]:d>6.5?fog[0]:null;
     for(let y=lo;y<hi;y++){
       const qv=clamp(((y+.5-top)/dh*TEXH)|0,0,TEXH-1);
       const tile=tex[uv+qv*TEXW];tiles[y*cols+x]=depthFog?depthFog[tile]:tile;
     }
   }
   wireGrid(this,(lite?liteLandmarks:landmarks)[stage-1]||[],p,c,s,fx,fy,hz);
   const list=this.sceneList;list.length=0;
   for(const e of state.entities||[]){if((!e.alive&&!(ACTORS[e.type]&&e.deadAt!=null&&(e.dissolve??1)<1)&&!(e.type==='carrier'&&e.flightState==='disabled'&&(e.flightProgress??1)<1))||!MODELS[e.type])continue;
     const rx=e.x-p.x,ry=e.y-p.y,d=rx*c+ry*s,q=-rx*s+ry*c;if(d>.13&&d<22)list.push({e,d,q});}
   list.sort((a,b)=>b.d-a.d);
   for(const {e,d,q} of list){
     const m=e.type==='weapon'?(MODELS[e.weaponId]||MODELS.weapon):MODELS[e.type],carrier=e.type==='carrier',a=ACTORS[e.type],f=carrier?carrierFrame(e,t):a?actorFrame(e,p,t):null,tw=f?f.w:m.bitmap[0].length,th=f?f.h:m.bitmap.length;
     const sh=(a?a.size:m.scale)*fy/d,sw=(a?a.aspect*a.size:m.width*m.scale)*fx/d;
     const mid=cols*.5+q/d*fx,x0=mid-sw*.5,bob2=a?(e.type==='drone'?Math.sin(t*4+(e.phase||0))*.09:0):Math.sin(t*3+(e.phase||0))*(e.type==='weapon'||e.type==='ammo'?.047:.017);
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
           if(dist<1)tiles[y*cols+x]=(pickup||carrier&&e.flightState==='drop')&&dist>.40?idx(carrier?4:tint,5,lid['-']):idx(theme.floor,1,dist<.55?0:lid['.']);
         }
       }
     }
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
         const bevel=f&&role<2?(xx<tw*.38&&yy<th*.68?1:xx>tw*.73?-1:0):0;
         const level=f?clamp(lit+bevel-(d>9&&role<2?1:0)+(e.flash>0&&e.alive?1:0),1,7):(e.flash>0?7:g===lid['O']||g===lid['@']?7:g===lid['#']?4:6);
         if(f&&a&&role===2&&e.type==='brute')col=4;
         if(role===4)col=e.weaponVariant==='needle'?7:e.weaponVariant==='burst'?8:11;
         if(carrier&&role<2)col=role===1?5:13;
         if(a&&role===1&&e.type!=='shade')col=e.type==='brute'?16:5;
         if(!a&&!carrier&&!pickup&&!target&&!e.active&&(e.type==='terminal'||e.type==='generator'||e.type==='crate'||e.type==='door'||e.type==='switch'||e.type==='beacon')){if(g===lid['#']||g===lid['%']||g===lid['|']||g===lid['-']||g===lid['='])col=e.type==='crate'?16:12;}
         if(carrier&&role===3)col=e.flightState==='drop'?4:e.flightState==='disabled'?3:(Math.floor(t*4)&1)?7:3;
         const tile=idx(col,level,g);tiles[y*cols+x]=lite?tile:d>13?fog[1][tile]:d>6.5?fog[0][tile]:tile;
       }
     }
     const xc=Math.floor(mid),yc=Math.floor(y0-1.7+(Math.sin(t*4)*.42));
     if(pickup&&xc>1&&xc<cols-1&&yc>=0&&yc<rows&&this.depth[xc]+.1>=d){tiles[yc*cols+xc]=idx(tint,6,lid[e.type==='ammo'?'A':e.weaponId==='pistol'?'P':e.weaponId==='scattergun'?'S':'C']);}
     if(target&&xc>1&&xc<cols-2&&yc>1&&yc<rows&&this.depth[xc]+.35>=d){
       tiles[yc*cols+xc]=idx(4,7,lid['!']);tiles[yc*cols+xc-1]=idx(4,6,lid['[']);tiles[yc*cols+xc+1]=idx(4,6,lid[']']);
     }
     if(carrier&&['alert','arrive','drop','depart'].includes(e.flightState)){
       const drop=e.flightState==='drop',count=drop?6:3,span=Math.max(2,sw*.22);
       for(let j=0;j<count;j++){
         const f=((t*.7+j/count)%1),xx=Math.floor(mid+(j%2?-1:1)*span*(1-f*.38)),yy=Math.floor(y0+sh+f*Math.max(1,ground-y0-sh));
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
         const angle=(j/count)*TAU+t*(charge?2.5:fade>0?.8:.4),x=Math.floor(mid+Math.cos(angle)*ring),y=Math.floor(py+Math.sin(angle)*ring*rise);
         if(x<0||x>=cols||y<0||y>=rows||this.depth[x]+.1<d||fade>0&&h32(j,Math.floor(fade*6))<fade*245)continue;
         tiles[y*cols+x]=idx(col,charge?6:fade>0?Math.max(2,6-(fade*5|0)):5,lid[charge?'+':fade>0?'.':'*']);
       }
       if(charge&&xc>=0&&xc<cols&&yc>=0&&yc<rows&&this.depth[xc]+.1>=d)tiles[yc*cols+xc]=idx(4,7,lid['!']);
     }
   }
   if(state.effects?.length)worldEffects(this,state.effects,p,c,s,fx,fy,hz,t);
   const pix=this.pixels,stride=cols*this.rw;
   if(this.dense){
     const fine=getFineAtlas();
     for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
       let si=tiles[y*cols+x]*96,j=y*12*stride+x*8;
       for(let yy=0;yy<12;yy++,j+=stride){
         pix[j]=fine[si++];pix[j+1]=fine[si++];pix[j+2]=fine[si++];pix[j+3]=fine[si++];
         pix[j+4]=fine[si++];pix[j+5]=fine[si++];pix[j+6]=fine[si++];pix[j+7]=fine[si++];
       }
     }
   }else for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
     let si=tiles[y*cols+x]*TILEPIX,j=y*CELLH*stride+x*CELLW;
     for(let yy=0;yy<CELLH;yy++,j+=stride){
       pix[j]=atlas[si++];pix[j+1]=atlas[si++];pix[j+2]=atlas[si++];pix[j+3]=atlas[si++];
     }
   }
   this.ctx.putImageData(this.frame,0,0);
 }
}

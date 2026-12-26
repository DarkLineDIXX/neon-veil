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
    if (!type || (type!=='.' && type!==' ')) break;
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

export class Renderer {
  constructor(canvas) {
    this.canvas=canvas;
    this.ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});
    this.clock=0;
    this.step=0;
    this.walk=0;
    this.resize();
  }

  resize() {
    const [ width,height ]=canvasSize(this.canvas);
    const narrow=width<640;
    const dpr=Math.min(1.65,globalThis.devicePixelRatio || 1);
    if (width===this.W && height===this.H && this.dpr===dpr) return;
    this.W=width; this.H=height; this.dpr=dpr;
    const size=narrow ? Math.max(7.8,width/57) : Math.max(8.8,width/114);
    this.cols=Math.round(width/size);
    this.rows=Math.max(10,Math.round(height/(size*1.27)));
    this.cw=width/this.cols; this.ch=height/this.rows;
    this.narrow=narrow;
    this.canvas.width=Math.max(1,Math.round(width*dpr));
    this.canvas.height=Math.max(1,Math.round(height*dpr));
    this.ctx.setTransform(dpr,0,0,dpr,0,0);
    this.depth=new Float32Array(this.cols);
    this.buildAtlas();
    this.overlay=this.ctx.createRadialGradient(width*.50,height*.44,height*.10,width*.50,height*.48,Math.hypot(width*.70,height*.68));
    this.overlay.addColorStop(.50,'rgba(5,1,12,0)');
    this.overlay.addColorStop(1,'rgba(4,1,10,.32)');
  }

  buildAtlas() {
    // Use pre-rasterized glyphs for consistent layouts and smooth text on low-power phones.
    const atlas=document.createElement('canvas');
    this.aw=Math.ceil(this.cw*this.dpr)+2;
    this.ah=Math.ceil(this.ch*this.dpr)+2;
    atlas.width=this.aw*GLYPHS.length;
    atlas.height=this.ah*8*PALETTES.length;
    const ctx=atlas.getContext('2d');
    ctx.font=`750 ${this.ch*this.dpr*1.04}px ui-monospace, "Courier New", monospace`;
    ctx.textAlign='center'; ctx.textBaseline='middle';
    for(let p=0;p<PALETTES.length;p++) {
      for(let v=0;v<8;v++) {
        ctx.fillStyle=PALETTES[p][v];
        for(let c=0;c<GLYPHS.length;c++) {
          ctx.fillText(GLYPHS[c],(c+.5)*this.aw,(p*8+v+.56)*this.ah,this.aw-1);
        }
      }
    }
    this.atlas=atlas;
  }

  glyph(x,y,char,power,palette) {
    if(char===' ' || power < .04) return;
    const ch=MARKS.get(char) ?? MARKS.get('#');
    const lit=clamp(Math.floor(power*8),0,7);
    this.ctx.drawImage(this.atlas,ch*this.aw,(palette*8+lit)*this.ah,this.aw,this.ah,
      x*this.cw,y*this.ch,this.cw,this.ch);
  }

  draw(state, dt=1/60) {
    if(!state?.map?.length || !state.player) return;
    // Periodic measurements also cover rotate/fullscreen/CSS layout changes without an observer.
    this.clock+=clamp(dt,0,.10);
    if (this.clock>this.step) {this.resize();this.step=this.clock+.38;}
    const {ctx,W,H,cols,rows,cw,ch}=this;
    const p=state.player;
    const t=Number.isFinite(state.time) ? state.time : this.clock;
    const theme=THEMES[state.stage] || THEMES[1];
    const c=Math.cos(p.angle),s=Math.sin(p.angle);
    const focal=Math.min(W*.85,H*.97)/(this.narrow?1.02:1);
    const displacement=this.lastX===undefined ? 0 : Math.hypot(p.x-this.lastX,p.y-this.lastY);
    this.lastX=p.x; this.lastY=p.y;
    this.walk+=(Math.min(1,p.moving ?? (displacement*15))-this.walk)*.22;
    const bob=Math.sin(t*11)*this.walk*.95;
    const flash=clamp((+p.flash || 0)/.24,0,1);
    const hit=clamp((+p.hit || 0)/.55,0,1);
    const aim=(p.pitch || 0)*rows*.54;
    const horizon=rows*.48+bob+aim+hit*Math.sin(t*55)*.55;
    ctx.fillStyle=theme.base;ctx.fillRect(0,0,W,H);
    const band=ctx.createLinearGradient(0,Math.max(0,(horizon-9)*ch),0,Math.min(H,(horizon+13)*ch));
    band.addColorStop(0,'transparent');band.addColorStop(.5,theme.ambient);band.addColorStop(1,'transparent');
    ctx.fillStyle=band;ctx.fillRect(0,0,W,H);

    for(let x=0;x<cols;x++) {
      const offset=((x+.5)*cw-W*.5)/focal;
      const dx=c-s*offset,dy=s+c*offset;
      const r=cast(state.map,p.x,p.y,dx,dy);
      this.depth[x]=r.d;
      const height=focal/(ch*r.d);
      const top=horizon-height*.5, bottom=horizon+height*.5;
      const falloff=1/(1+r.d*.19+r.d*r.d*.022);
      let tint=r.type==='1'?0:r.type==='2'?5:r.type==='3'?2:theme.surface;
      const section=(r.side?r.x:r.y);
      const neon=(section+ (r.side?r.y:r.x)*2) % 4===0;
      if (height>4 && r.u>.048 && r.u<.95 && falloff>.12) {
        ctx.globalAlpha=Math.min(.33,falloff*.41);
        ctx.fillStyle=PALETTES[tint][1];
        ctx.fillRect(x*cw,Math.max(0,top*ch),cw+.2,Math.max(0,Math.min(H,bottom*ch)-Math.max(0,top*ch)));
        ctx.globalAlpha=1;
      }
      for(let y=0;y<rows;y++) {
        const sample=y+.51;
        if(sample>=top && sample<=bottom) {
          const v=(sample-top)/height;
          const n=noise((r.x*17+Math.floor(r.u*18))+(r.y<<6),Math.floor(v*37));
          const seam=(r.u<.06 || r.u>.94);
          const edge=v<.09 || v>.895;
          const banding=(v<.19&&v>.15)||(v>.69&&v<.75);
          const stripe=neon && v>.21 && v<.28 && r.u>.12 && r.u<.87;
          const relay=neon && r.u>.60 && r.u<.79 && v>.41 && v<.58;
          const angle=r.side?.77:1.13;
          const localLight=1-Math.min(.30,Math.abs(offset)*.19);
          let tone=falloff*angle*localLight*(.54+n*.21)+.11;
          if(seam)tone=falloff*.71+.15;
          if(edge)tone=falloff*.79+.13;
          if(banding)tone=falloff*.64+.14;
          if(stripe||relay)tone=falloff*.82+.18;
          if(flash)tone+=flash*.15/(1+r.d*.17);
          let char=SHADE[clamp(Math.floor(tone*10+.7),1,9)];
          if(seam)char='|';
          else if(edge)char=v<.04||v>.966?'=':'-';
          else if(banding)char=n>.61 ? '+' : ':';
          else if(stripe)char=r.u<.22||r.u>.78?'[':'=';
          else if(relay)char=n>.62?'0':'#';
          else if(v>.39&&v<.66 && n>.91)char=n>.975?'X':'+';
          this.glyph(x,y,char,tone,stripe||relay?theme.accent:tint);
        } else {
          const vertical=sample-horizon;
          const depth=focal/(ch*2*Math.max(.18,Math.abs(vertical)));
          if(depth>20) continue;
          const wx=p.x+dx*depth,wy=p.y+dy*depth;
          const tx=frac(wx),ty=frac(wy);
          const ceiling=vertical<0;
          const ux=Math.floor(wx),uy=Math.floor(wy);
          const grit=noise(Math.floor(wx*13),Math.floor(wy*13));
          const lx=Math.min(tx,1-tx),ly=Math.min(ty,1-ty);
          const grid=lx<.043||ly<.043;
          const metallic=1/(1+depth*.30+depth*depth*.025);
          const conduit=ceiling && (ux%3===0 || uy%3===0) && (lx<.11 || ly<.11);
          const stripe=!ceiling && ((ux+uy+100)%5===0) && ((tx>.42 && tx<.54) || (ty>.42 && ty<.54));
          const checker=(ux+uy)&1;
          let power=.06+metallic*(ceiling?.34:.52)*(grit*.31+(checker?.57:.80));
          if(grid)power=metallic*(ceiling?.44:.67)+.15;
          if(conduit||stripe)power=metallic*.59+.17;
          const glyph=conduit?'=':stripe?'-':grid?(lx<.043&&ly<.043?'+':lx<.043?'|':'-'):(grit>.68?(ceiling?':':';'):checker?'.':'·');
          this.glyph(x,y,glyph,power,conduit||stripe?theme.accent:theme.floor);
        }
      }
    }

    const projections=[];
    for(const entity of (state.entities || [])) {
      if(entity.alive===false || !MODELS[entity.type]) continue;
      const rx=entity.x-p.x,ry=entity.y-p.y;
      const d=rx*c+ry*s,q=-rx*s+ry*c;
      if(d>.14 && d<20)projections.push({entity,d,q});
    }
    projections.sort((a,b)=>b.d-a.d);
    const locked=Number.isFinite(state.required) && state.cores<state.required;
    for(const item of projections)this.entity(item,focal,horizon,t,locked);

    ctx.fillStyle=this.overlay;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='rgba(4,2,12,.08)';
    for(let y=1;y<H;y+=4)ctx.fillRect(0,y,W,1);
    this.instrument(t,flash,hit,bob,p.energy,horizon*ch,p.dashing||0);
  }

  entity({entity:e,d,q},focal,horizon,t,locked) {
    const m=MODELS[e.type];
    const foe=e.type==='shade'||e.type==='warden';
    const stationary=e.type==='exit';
    const phase=e.phase??((e.x*19+e.y*9)%TAU);
    const z=(Math.sin(t*(foe?6:2.5)+phase)*(foe?.028:.057))*(stationary?0:1);
    const sh=m.scale*focal/(d*this.ch),sw=m.width*m.scale*focal/(d*this.cw);
    const cx=(this.W*.5+q/d*focal)/this.cw;
    const x0=cx-sw*.5;
    const bottom=horizon+(.5-m.lift-z)*focal/(d*this.ch);
    const top=bottom-sh;
    const rowCount=m.pose.length,colCount=m.pose[0].length;
    const visibility=foe ? clamp(1.19-d*.058,.25,1) : clamp(1.16-d*.047,.37,1);
    const shimmer=.90 + Math.sin(t*3+phase)*.09;
    const charging=foe && e.charge>0;
    const damaged=foe && e.flash>0;
    const tint=stationary && (locked || e.locked || e.active===false) ? 0 : charging?4:damaged?5:m.tint;
    for(let x=Math.max(0,Math.floor(x0));x<Math.min(this.cols,Math.ceil(x0+sw));x++) {
      if(this.depth[x]<d-.074)continue;
      const xx=clamp(Math.floor((x+.5-x0)/sw*colCount),0,colCount-1);
      for(let y=Math.max(0,Math.floor(top));y<Math.min(this.rows,Math.ceil(bottom));y++) {
        const yy=clamp(Math.floor((y+.5-top)/sh*rowCount),0,rowCount-1);
        let char=m.pose[yy][xx];
        if(char===' ')continue;
        const glow=char==='O' || (!foe && char==='@');
        if(foe && char==='@' && noise(xx+Math.floor(t*3),yy)>.81)char='#';
        if(!glow && !foe && noise(yy+Math.floor(t*16),xx)>.982)continue;
        const signal=charging ? .13+.16*Math.abs(Math.sin(t*18)) : damaged?.17:0;
        const lum=visibility*(glow?1:char==='@'?.72:char==='#'?.56:.49)*shimmer+signal;
        this.ctx.fillStyle='rgba(7,4,12,.85)';
        this.ctx.fillRect(x*this.cw,y*this.ch,this.cw+.15,this.ch+.15);
        this.glyph(x,y,char,lum,glow&&foe?(charging?4:3):tint);
      }
    }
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
    const halo=ctx.createRadialGradient(0,0,0,0,0,64+l);
    halo.addColorStop(0,red?'rgba(255,85,134,.20)':`rgba(136,115,255,${.15+flash*.37})`);
    halo.addColorStop(1,'transparent');
    ctx.fillStyle=halo;ctx.fillRect(-80,-80,160,160);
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

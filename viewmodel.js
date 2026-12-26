// NEON VEIL // fictional field instrument; original vector artwork.
// Static pieces rendered once to small cached canvases; seven composited sprites per frame.
const W=640,H=500,TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const ease=(a,b,t)=>a+(b-a)*(1-Math.exp(-Math.max(t,0)));
function polygon(c,points,fill,stroke='#15111e',lw=2){
  c.beginPath();c.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)c.lineTo(points[i][0],points[i][1]);
  c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.lineJoin='round';c.stroke()}
}
function seam(c,points,color='#6d577d',w=1.5){c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.strokeStyle=color;c.lineWidth=w;c.lineJoin='round';c.stroke()}
function grad(c,x0,y0,x1,y1,stops){const g=c.createLinearGradient(x0,y0,x1,y1);for(const [a,b]of stops)g.addColorStop(a,b);return g}
function bolt(c,x,y,r=4){c.fillStyle='#090b12';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();seam(c,[[x-r*.45,y-1],[x+r*.45,y+1]],'#977caf',1)}
function shade(c,x,y,w,h,alpha=.12){c.fillStyle='rgba(195,160,243,'+alpha+')';for(let iy=y;iy<y+h;iy+=5)for(let ix=x;ix<x+w;ix+=5)if(((ix+iy)%10)<5)c.fillRect(ix,iy,1,1)}
function microtex(c,p,bounds){
 c.save();c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath();c.clip();
 const [x,y,w,h]=bounds;
 for(let j=y;j<y+h;j+=8)for(let i=x;i<x+w;i+=8){const k=(i*31+j*17)%23;if(k<8){c.fillStyle='rgba(199,173,235,.15)';c.fillRect(i,j,2,1)}else if(k<17){c.fillStyle='rgba(19,13,29,.35)';c.fillRect(i,j,3,1)}}
 c.restore();
}
function sprite(draw){const a=document.createElement('canvas');a.width=W;a.height=H;const c=a.getContext('2d');draw(c);return a}
function facet(c,p,fill,edge='#665275'){polygon(c,p,fill,edge,1.8)}
function badge(c,x,y,name){c.fillStyle='#15101d';c.fillRect(x,y,67,22);c.strokeStyle='#58476b';c.strokeRect(x,y,67,22);c.fillStyle='#b9a3d6';c.font='bold 8px monospace';c.fillText(name,x+5,y+10);c.fillStyle='#7d6e96';c.fillText('V-037',x+5,y+18)}
function glove(c,side){
 const left=side==='left';
 // Wide layered gauntlet, then segmented padded palm and individually-articulated digits.
 const sleeve=left?[[0,500],[88,500],[181,329],[237,300],[207,242],[152,253],[64,362]]:[[640,500],[538,500],[455,371],[417,326],[443,278],[502,303],[580,391]];
 const leather=grad(c,0,250,180,480,[[0,'#796683'],[.25,'#40364f'],[.62,'#262132'],[1,'#16141e']]);
 polygon(c,sleeve,grad(c,0,270,0,500,[[0,'#3a314b'],[.5,'#211d2e'],[1,'#10101a']]),'#09070d',3);
 if(left){
   facet(c,[[28,474],[91,359],[133,320],[156,346],[77,480]],'#56465e','#6c5878');microtex(c,[[28,474],[91,359],[133,320],[156,346],[77,480]],[20,310,140,174]);
   polygon(c,[[73,370],[127,310],[173,344],[139,401],[115,421],[80,393]],'#2f293c','#887096',2);
   facet(c,[[88,370],[131,327],[155,349],[128,390]],'#695674');
   for(let i=0;i<4;i++)seam(c,[[85+i*11,385+i*3],[105+i*11,360+i*3]],'#ab93b1',1);
   polygon(c,[[131,320],[152,268],[191,232],[222,225],[248,247],[245,277],[216,316],[174,345]],leather,'#130e1c',3);
   facet(c,[[143,312],[165,275],[199,255],[219,279],[192,320],[174,332]],'#51445e');
   facet(c,[[158,299],[180,273],[191,268],[201,282],[181,310]],'#736281');
   for(let i=0;i<5;i++)seam(c,[[154+i*7,309-i*4],[178+i*7,324-i*4]],'#3e354b',1.5);
 }else{
   facet(c,[[611,475],[552,386],[497,335],[475,362],[559,478]],'#51415b','#6f5a7c');microtex(c,[[611,475],[552,386],[497,335],[475,362],[559,478]],[472,330,142,150]);
   polygon(c,[[540,393],[493,326],[449,350],[468,413],[498,432],[537,418]],'#322a41','#827195',2);
   facet(c,[[521,390],[490,342],[465,357],[481,399]],'#715e83');
   for(let i=0;i<4;i++)seam(c,[[516-i*11,403-i*4],[497-i*11,371-i*4]],'#a78daf',1);
   polygon(c,[[486,350],[477,297],[457,267],[433,265],[411,291],[413,321],[440,360],[467,373]],leather,'#150f1c',3);
   facet(c,[[474,345],[468,307],[446,285],[431,303],[445,343],[459,357]],'#534560');
   facet(c,[[465,336],[463,315],[446,298],[440,311],[454,339]],'#786486');
 }
}
function fingers(c,side){
 if(side==='left'){
  for(let i=0;i<3;i++){
    const x=185+i*17,y=232-i*7;
    polygon(c,[[x,y+16],[x+5,y-10],[x+20,y-15],[x+31,y-3],[x+29,y+12],[x+15,y+26]],grad(c,x,y-14,x+26,y+27,[[0,'#85718e'],[.38,'#53445f'],[1,'#231c2e']]),'#151121',2.5);
    facet(c,[[x+7,y-7],[x+18,y-10],[x+23,y-2],[x+17,y+4],[x+6,y+2]],'#695875','#97829d');
    seam(c,[[x+8,y+14],[x+21,y+10]],'#a18aab',1);
  }
  polygon(c,[[179,258],[216,248],[235,253],[240,264],[224,275],[196,279],[178,276]],'#493951','#19121f',3);
  facet(c,[[191,258],[218,251],[225,257],[212,265],[194,267]],'#87728f');
 }else{
  for(let i=0;i<3;i++){
    let x=444-i*12,y=279+i*17;
    polygon(c,[[x,y],[x-19,y-5],[x-31,y+8],[x-23,y+19],[x-5,y+21],[x+10,y+6]],grad(c,x-20,y,x+10,y+15,[[0,'#3e324f'],[.5,'#786987'],[1,'#3a3049']]),'#151121',2);
    seam(c,[[x-19,y+2],[x-11,y+13]],'#ac97b4',1.3);
  }
 }
}
function instrument(c){
 // Forward resonant frame with hollow optical aperture: no barrel, trigger or conventional firing mechanics.
 let steel=grad(c,240,60,400,380,[[0,'#b09acc'],[.18,'#695680'],[.5,'#393149'],[.85,'#615177'],[1,'#221c30']]);
 polygon(c,[[198,239],[206,140],[244,81],[268,67],[363,67],[401,90],[437,143],[447,249],[414,343],[433,473],[363,500],[260,500],[237,357]],'#1d1929','#0b0914',4);
 facet(c,[[207,141],[244,91],[274,78],[253,163],[257,242],[217,256]],steel);
 facet(c,[[363,78],[396,99],[430,145],[436,251],[401,237],[393,163]],'#483a5a');
 facet(c,[[217,256],[257,242],[280,315],[259,377],[239,350]],'#4f405f');
 facet(c,[[401,237],[436,251],[414,330],[402,358],[371,304]],'#392f47');
 for(let i=0;i<5;i++){
  let y=153+i*16;facet(c,[[217,y],[241,y-7],[242,y-1],[218,y+6]],i%2?'#9275ae':'#c2a7de','#40344e');
  facet(c,[[405,y-7],[425,y],[426,y+6],[405,y-1]],i%2?'#5f4879':'#9980b6','#40344e');
 }
 polygon(c,[[260,67],[276,49],[361,49],[379,68],[387,103],[364,123],[278,123],[255,103]],'#382d50','#0b0912',3);
 facet(c,[[264,71],[281,56],[353,56],[371,72],[366,95],[271,95]],'#76658f');
 polygon(c,[[278,68],[353,68],[367,85],[357,104],[278,104],[264,85]],'#101421','#594572',2.5);
 // Bevelled central bridge, regulator face and back manifold.
 polygon(c,[[253,154],[279,139],[361,139],[392,157],[392,236],[365,263],[280,263],[253,239]],steel,'#211b32',3);
 facet(c,[[264,165],[282,156],[360,156],[381,166],[381,225],[361,246],[282,246],[265,228]],'#322942','#8870a4');
 polygon(c,[[278,174],[366,174],[377,188],[368,225],[354,237],[286,237],[271,222],[268,189]],'#090e1c','#a58ac3',2.6);
 facet(c,[[253,243],[281,267],[284,307],[253,287]],'#83709c');
 facet(c,[[365,267],[392,243],[392,286],[369,307]],'#66517a');
 polygon(c,[[279,263],[365,263],[392,298],[391,345],[360,365],[283,365],[251,344],[250,298]],'#271e36','#a18ab9',2);
 facet(c,[[257,301],[282,275],[358,275],[383,301],[376,330],[360,339],[280,339],[266,330]],'#50415f');
 badge(c,271,294,'FIELD-ARC');
 for(let i=0;i<4;i++)bolt(c,372-i*9,310,2.8);
 facet(c,[[260,351],[281,365],[362,365],[392,345],[402,412],[363,455],[278,455],[248,410]],'#342a43');
 facet(c,[[272,383],[284,366],[360,366],[384,380],[367,415],[285,415]],'#554566');
 polygon(c,[[288,392],[352,392],[360,419],[343,439],[297,439],[280,419]],'#191927','#947bad',2);
 for(const p of [[212,248],[434,247],[261,281],[385,281],[274,359],[370,359],[280,418],[364,418]])bolt(c,...p);
 microtex(c,[[207,141],[244,91],[274,78],[253,163],[257,242],[217,256]],[203,76,73,179]);microtex(c,[[363,78],[396,99],[430,145],[436,251],[401,237],[393,163]],[360,77,80,178]);microtex(c,[[260,351],[281,365],[362,365],[392,345],[402,412],[363,455],[278,455],[248,410]],[246,345,158,113]);shade(c,288,278,58,12,.2);shade(c,282,370,85,17,.16);shade(c,211,150,19,78,.13);
}
// Separate vent wings pivot slightly as the emitter charges.
function wing(c,right){
 c.save();if(right){c.translate(W,0);c.scale(-1,1)}
 polygon(c,[[230,143],[198,147],[182,178],[183,229],[201,250],[231,237]],'#403351','#0b0913',3);
 facet(c,[[191,183],[204,158],[224,158],[224,229],[205,237],[193,223]],'#645479');
 facet(c,[[199,182],[211,168],[216,167],[216,218],[207,227],[201,217]],'#191724');
 for(let i=0;i<4;i++)seam(c,[[202,184+i*9],[215,180+i*9]],'#be9edb',1.7);
 bolt(c,202,234,3);c.restore();
}

// Fictional exterior silhouettes only. Shapes are screen-space artwork, not construction data.
function exterior(c,id){
 const pistol=id==='pistol',scatter=id==='scattergun';
 const metal=grad(c,260,100,450,410,[[0,'#d4dde7'],[.35,'#9294a6'],[.72,'#59596d'],[1,'#33323d']]);
 const top='#d8d1df',edge='#b4acbf',dark='#262833',mid='#72707e';
 // Angled view: closer to the viewer at right, disappearing toward the center.
 if(pistol){
   polygon(c,[[295,182],[344,174],[365,190],[430,276],[450,313],[446,351],[398,371],[348,340],[301,258],[288,213]],metal,'#0b0b13',4);
   facet(c,[[295,182],[344,174],[430,276],[447,311],[400,329],[345,242]],top,edge);
   facet(c,[[400,329],[447,311],[446,351],[398,371]],'#59596a',edge);
   facet(c,[[288,213],[295,182],[345,242],[400,329],[398,371],[348,340],[301,258]],mid,edge);
   facet(c,[[295,182],[344,174],[352,186],[305,197]],'#f1e8f4','#c1bed0');
   polygon(c,[[389,321],[450,315],[461,362],[436,443],[405,459],[367,431],[376,350]],'#292838','#090b13',4);
   facet(c,[[390,357],[432,348],[442,362],[420,423],[389,433],[380,403]],'#3d3c50',edge);
   facet(c,[[326,185],[337,176],[349,191],[338,201]],'#d3cce4',edge);
   seam(c,[[318,195],[389,304],[405,316]],'#c0aec9',4);
 } else if(scatter){
   polygon(c,[[278,110],[348,97],[376,130],[423,232],[495,350],[512,388],[473,452],[381,428],[345,378],[303,266],[260,153]],metal,'#090a12',4);
   facet(c,[[278,110],[348,97],[423,232],[455,277],[406,303],[350,255]],'#d1c2cd',edge);
   facet(c,[[275,153],[289,110],[366,255],[363,304],[322,265]],'#5a4c64',edge);
   polygon(c,[[319,230],[374,215],[439,293],[465,340],[436,384],[375,377],[333,315]],'#604c51','#201925',4);
   facet(c,[[329,246],[370,233],[422,297],[446,338],[428,365],[384,354]],'#af8877','#d2aaa0');
   for(let k=0;k<6;k++){let y=257+k*15,x=342+k*11;seam(c,[[x-8,y],[x+38,y-9]],'#523c45',7);seam(c,[[x-7,y-4],[x+39,y-13]],'#dac0aa',3)}
   polygon(c,[[433,298],[479,350],[491,394],[460,440],[397,409],[386,371]],'#36323d','#11101b',3);
   facet(c,[[443,322],[473,357],[477,385],[451,405],[412,392]],'#5b556b',edge);
   seam(c,[[306,118],[379,253],[406,293]],'#c0acbb',4);
   facet(c,[[300,112],[319,103],[332,119],[316,126]],'#d4c3c6',edge);
 }else{
   polygon(c,[[303,38],[333,35],[353,61],[379,134],[428,236],[474,335],[471,394],[443,441],[385,423],[353,346],[329,246],[291,123]],metal,'#080a12',4);
   facet(c,[[303,38],[333,35],[379,134],[428,236],[400,252],[353,150]],top,edge);
   facet(c,[[277,123],[295,66],[350,161],[410,272],[390,311],[344,246]],'#55546a',edge);
   polygon(c,[[329,155],[363,147],[430,246],[441,292],[409,329],[376,301],[343,241]],'#303142','#101018',3);
   facet(c,[[342,172],[363,168],[414,246],[424,284],[406,304],[376,280]],'#6e687e',edge);
   polygon(c,[[410,272],[453,248],[482,323],[478,381],[441,403],[397,356],[390,311]],'#403d50','#11101b',3);
   facet(c,[[426,283],[449,267],[470,326],[464,369],[438,379],[417,353]],'#565367',edge);
   polygon(c,[[403,353],[449,379],[461,438],[448,481],[411,492],[385,453]],'#28283b','#0c0b14',4);
   facet(c,[[415,374],[438,391],[449,435],[436,460],[410,455],[404,430]],'#454356',edge);
   // Detached visual badge integrated into exterior upper silhouette.
   polygon(c,[[329,119],[329,92],[349,74],[384,77],[405,109],[404,146],[384,171],[349,168]],'#353042','#0b0b15',4);
   facet(c,[[335,96],[350,82],[379,84],[396,111],[397,141],[381,159],[352,155]],'#8e809f',edge);
   facet(c,[[346,101],[357,91],[375,93],[387,111],[385,133],[374,145],[357,140]],'#0d252e','#c1d6d7');
   seam(c,[[355,107],[375,107],[375,130]],'#7df2d5',3);
   seam(c,[[305,78],[364,165],[416,254]],'#d1c7d4',4);
 }
 // Small fictional luminous registry accents, no functional interior details.
 const n=id==='pistol'?'NYX':id==='scattergun'?'ORCA':'RAVEN';
 c.fillStyle='#12121b';c.fillRect(414,pistol?301:346,36,14);c.strokeStyle='#877f9c';c.strokeRect(414,pistol?301:346,36,14);
 c.fillStyle=scatter?'#f1c595':'#85ffe7';c.font='bold 9px monospace';c.fillText(n,418,pistol?311:356);
}
function grasp(c,id,side){
 const pistol=id==='pistol',scatter=id==='scattergun',left=side==='left';
 const x=left?(pistol?363:scatter?345:355):447,y=left?(pistol?356:scatter?272:248):371;
 const arm=left?[[84,500],[190,500],[x+34,y+47],[x+34,y-10],[x-13,y-30],[x-47,y+17],[x-89,y+80]]:
 [[640,500],[555,500],[x-12,y+54],[x-42,y+30],[x-35,y-1],[x+8,y-30],[x+46,y+4],[x+65,y+51]];
 polygon(c,arm,grad(c,x-40,y-28,x+45,y+120,[[0,'#87717b'],[.24,'#6a5669'],[.6,'#413647'],[1,'#252331']]),'#100e17',4);
 const guard=left?[[x-95,y+78],[x-51,y+25],[x-13,y+43],[x-30,y+93],[x-75,y+119]]:
 [[x+55,y+41],[x+23,y+12],[x-10,y+34],[x+1,y+80],[x+50,y+105]];
 facet(c,guard,'#5a4b65','#947f91');
 const pal=left?[[x-40,y+16],[x-26,y-23],[x+11,y-34],[x+36,y-12],[x+32,y+17],[x+1,y+41]]:
 [[x-35,y+4],[x-26,y-29],[x+8,y-36],[x+35,y-10],[x+37,y+28],[x+2,y+52]];
 polygon(c,pal,'#6c586a','#18141f',3);
 facet(c,[[x-22,y-14],[x+4,y-23],[x+18,y-5],[x+8,y+20],[x-15,y+18]],'#9a7e8b','#9d8498');
 for(let i=0;i<4;i++){
  const ox=left?x+5+i*8:x-32+i*4,oy=left?y-15+i*11:y-13+i*11;
  polygon(c,[[ox,oy],[ox+18,oy-2],[ox+24,oy+7],[ox+13,oy+15],[ox-3,oy+9]],i%2?'#483c4e':'#655362','#1a151f',2);
  seam(c,[[ox+4,oy+4],[ox+15,oy+3]],'#b092a2',1);
 }
}
function asciiCached(draw){
 const raw=sprite(draw),out=document.createElement('canvas'),stride=5;
 out.width=W;out.height=H;const c=out.getContext('2d'),sample=raw.getContext('2d').getImageData(0,0,W,H).data;
 c.font='bold 6px monospace';c.textBaseline='top';
 const ramp='.:+=*#%@';
 for(let y=0;y<H;y+=stride)for(let x=0;x<W;x+=stride){
   let rr=0,gg=0,bb=0,a=0;
   for(let j=0;j<stride;j++)for(let i=0;i<stride;i++){let n=((y+j)*W+x+i)*4,k=sample[n+3]/255;a+=k;rr+=sample[n]*k;gg+=sample[n+1]*k;bb+=sample[n+2]*k;}
   if(a<6)continue;
   rr=rr/a;gg=gg/a;bb=bb/a;const lum=(rr+gg+bb)/3,alpha=clamp(a/25,.18,1);
   c.fillStyle='rgba('+Math.round(rr*.35)+','+Math.round(gg*.35)+','+Math.round(bb*.38)+','+(alpha*.94)+')';c.fillRect(x,y,stride,stride);
   let char=ramp[Math.min(7,Math.max(0,Math.floor((lum-18)/25)))];
   c.fillStyle='rgba('+Math.min(255,Math.round(rr*1.65))+','+Math.min(255,Math.round(gg*1.65))+','+Math.min(255,Math.round(bb*1.65))+','+alpha+')';
   c.fillText(char,x+.1,y-.7);
 }
 return out;
}
function gameSprite(id){
 return asciiCached(c=>{
   // Arms are layered behind the outer shape; hands are repeated in front at their contact points.
   grasp(c,id,'left');grasp(c,id,'right');exterior(c,id);
   c.save(); c.beginPath(); c.rect(250,220,150,280);c.rect(405,334,90,166);c.clip();grasp(c,id,'left');grasp(c,id,'right');c.restore();
 });
}
export class Viewmodel {
 constructor(canvas){
  this.canvas=canvas;this.ctx=canvas.getContext('2d');this.charge=0;this.kick=0;this.reach=0;this.brace=0;this.t=0;this.lastAngle=null;this.turn=0;this.lastPulse=0;this.flash=0;this.spark=0;this.lastDash=0;this.quality="auto";
  this.layers=[sprite(c=>glove(c,'left')),sprite(c=>glove(c,'right')),sprite(instrument),sprite(c=>wing(c,false)),sprite(c=>wing(c,true)),sprite(c=>fingers(c,'left')),sprite(c=>fingers(c,'right'))];this.neutral=sprite(c=>{for(let i=0;i<7;i++)c.drawImage(this.layers[i],i===3?-4:i===4?4:0,0)});this.weaponSprites={pistol:gameSprite("pistol"),scattergun:gameSprite("scattergun"),carbine:gameSprite("carbine")};this.selected="pulse";this.switchDip=0;this.reloadDip=0;this.resize();
 }
 setQuality(q){this.quality=q;this.resize()}
 resize(){const c=this.canvas,r=c.getBoundingClientRect(),dpr=Math.min(1.5,window.devicePixelRatio||1),cap=this.quality==='high'?360000:this.quality==='medium'?210000:120000;
  const w=Math.max(1,r.width*dpr),h=Math.max(1,r.height*dpr),s=Math.min(1,Math.sqrt(cap/(w*h)));
  this.w=Math.max(1,Math.round(w*s));this.h=Math.max(1,Math.round(h*s));if(c.width!==this.w)c.width=this.w;if(c.height!==this.h)c.height=this.h;
 }
 event(name){if(name==='weapon-switch'||name==='switch-weapon'){this.switchDip=1}if(name==='reload')this.reloadDip=1;if(name==='shot'||name==='fire'||name==='weapon-fire'||name==='pulse'){this.kick=.99;this.flash=1;this.spark=1;this.charge=0}if(name==='dash')this.brace=1;if(['interact','door','terminal','generator','switch','log','loot','beacon'].includes(name))this.reach=1}
 draw(game,dt=0.016){
  const c=this.ctx,p=game.player;if(!c||!p)return;dt=clamp(dt,0,.1);this.t+=dt;
  c.clearRect(0,0,this.w,this.h);if(game.status!=='playing'&&game.status!=='paused')return;
  const flash=p.flash||0,dash=p.dashing||0;if(flash>this.lastPulse+.04&&this.flash<.65)this.event('pulse');if(dash>this.lastDash+.04)this.event('dash');this.lastPulse=flash;this.lastDash=dash;
  const rot=this.lastAngle===null?0:Math.atan2(Math.sin(p.angle-this.lastAngle),Math.cos(p.angle-this.lastAngle));this.lastAngle=p.angle;this.turn=ease(this.turn,clamp(-rot*23,-24,24),dt*12);
  const tool=p.tool||{};this.charge=ease(this.charge,Number.isFinite(tool.charge)?tool.charge:clamp((p.energy||0)/100,0,1),dt*5);this.kick*=Math.exp(-dt*9);this.flash*=Math.exp(-dt*18);this.spark*=Math.exp(-dt*7);this.brace*=Math.exp(-dt*6);this.reach*=Math.exp(-dt*3.8);
  const m=clamp(p.moving||0,0,1),stride=Number.isFinite(p.stride)?p.stride:this.t*8.2,sway=Math.sin(stride)*m*5+(p.strafe||0)*6,bounce=Math.cos(stride*2)*m*3;
  if(tool.state==='interact')this.reach=Math.max(this.reach,Math.sin(clamp(tool.progress,0,1)*Math.PI));
  if(tool.state==='pulse')this.kick=Math.max(this.kick,tool.kick||0);
  const id=game.weaponId||p.weapon||'pulse';if(id!==this.selected){this.selected=id;this.switchDip=1}this.switchDip*=Math.exp(-dt*7);this.reloadDip*=Math.exp(-dt*4);
  const scale=Math.min(this.w*.95/W,this.h*.89/H),baseX=this.w*.52-W*scale/2,baseY=this.h-H*scale;
  c.save();c.translate(baseX+this.turn*scale+sway*scale+this.brace*18*scale,baseY+(this.kick*26+this.brace*36+bounce+5)*scale);c.scale(scale,scale);
  c.translate(320,480);c.rotate(this.turn*.0015-this.brace*.11+this.kick*.026);c.translate(-320,-480);
  if(this.weaponSprites[id]){
   const progress=clamp(tool.progress||0,0,1),reload=tool.state==='reload'?Math.sin(Math.PI*progress):this.reloadDip,drop=Math.max(this.switchDip,reload,this.reach*.6);
   c.translate(-drop*35,drop*146);c.rotate(drop*.16-this.kick*.04);
   c.translate(320,500);c.scale(1.13,1.10);c.transform(1,0,-.20,1,0,0);c.translate(-320,-500);
   c.translate(-37,0);c.drawImage(this.weaponSprites[id],0,0);
   if(this.flash>.06){
     const tip=id==='pistol'?[320,174]:id==='scattergun'?[310,97]:[318,35],r=(1-this.flash)*31+13;
     c.fillStyle='rgba(255,197,120,'+this.flash*.8+')';c.font='bold 14px monospace';c.fillText('*',tip[0]-5,tip[1]-8);
     for(let j=0;j<7;j++){const a=j*TAU/7+.2;c.fillText(j%2?'+':'.',tip[0]+Math.cos(a)*r,tip[1]+Math.sin(a)*r)}
   }
   c.restore();return;
  }
  // Hands behind the regulator; left gauntlet reaches briefly on interaction.
  if(this.reach<.045&&this.flash<.045&&this.kick<.045){c.drawImage(this.neutral,0,0)}
  else{
   c.drawImage(this.layers[0],-this.reach*58,-this.reach*75);c.drawImage(this.layers[1],0,0);
   c.drawImage(this.layers[2],0,0);
   const opening=4+this.flash*12+this.kick*4;
   c.drawImage(this.layers[3],-opening,0);c.drawImage(this.layers[4],opening,0);
   c.drawImage(this.layers[5],-this.reach*57,-this.reach*75);c.drawImage(this.layers[6],0,0);
  }
  // Segmented light-reactive display and sliding charge rings.
  const low=(p.energy||0)<24||tool.state==='empty',col=low?'#ff9baa':'#92ffe9',dim=low?'#6b3449':'#285f64';
  for(let i=0;i<12;i++){c.fillStyle=i/11<this.charge?col:dim;c.fillRect(286+i*5.9,211,4,8)}
  c.font='bold 11px monospace';c.fillStyle=col;c.fillText(low?'LOW ARC':tool.ready===false?'RECOVER':'ARC +'+String(Math.round(p.energy||0)).padStart(3,'0'),287,199);
  c.font='8px monospace';c.fillStyle='#a4aec9';c.fillText(tool.heat>.65?'COIL HOT':'RESONANCE COIL',282,186);
  for(let i=0;i<5;i++){const j=(i+Math.floor(this.t*(3+this.charge*3)))%5;c.fillStyle=j<2?col:dim;c.fillRect(282+i*16,84,12,4)}
  const pulse=this.flash;if(pulse>.025){
    const x=320,y=65,r=19+(1-pulse)*45;c.strokeStyle='rgba(156,255,229,'+pulse*.9+')';c.lineWidth=2.5;c.beginPath();c.ellipse(x,y,r,r*.4,0,0,TAU);c.stroke();c.fillStyle='rgba(212,255,244,'+pulse*.8+')';c.fillRect(300,82,39,6);
    for(let i=0;i<8;i++){const a=i*TAU/8+.47;const d=(1-this.spark)*74+18;const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.7;c.strokeStyle='rgba(173,254,231,'+this.spark+')';seam(c,[[px,py],[px+Math.cos(a)*14,py+Math.sin(a)*9]],c.strokeStyle,2)}
  }
  c.restore();
 }
}

/* Hand-built district and creature meshes. Coordinates: X/east, Y/up, Z/south.
   No assets or dependencies. Static scene uploaded only when the tilemap changes. */
const T=Math.PI*2, sin=Math.sin, cos=Math.cos;
export const palettes=[
  {wall:[.24,.39,.43], trim:[.12,.23,.27], str:[.48,.54,.53], lamp:[.28,1.12,1.09], sign:[1.28,.55,.21], fog:[.073,.115,.143], sky:[.028,.043,.081]},
  {wall:[.39,.32,.27], trim:[.23,.18,.22], str:[.60,.50,.39], lamp:[1.33,.67,.22], sign:[.43,1.23,.81], fog:[.18,.124,.129], sky:[.056,.039,.080]},
  {wall:[.31,.29,.42], trim:[.19,.16,.28], str:[.52,.48,.62], lamp:[.88,.36,1.24], sign:[.28,1.22,1.17], fog:[.136,.097,.192], sky:[.053,.035,.093]}
];
export const palette=s=>palettes[(Math.max(1,s||1)-1)%palettes.length];
const col=(v,k)=>[v[0]*k,v[1]*k,v[2]*k];
const lime=[.42,1.10,.78],white=[.90,.99,1.05],red=[1.34,.19,.27], gold=[1.30,.73,.20], aqua=[.19,1.25,1.18], black=[.058,.092,.12],steel=[.29,.36,.41];
function hash(x,z){ const n=Math.sin(x*127.1+z*311.7)*43758.545;return n-Math.floor(n); }
const unit=a=>{const n=Math.hypot(a[0],a[1],a[2])||1;return a.map(k=>k/n)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export class Mesh{
  constructor(n=4096){this.v=new Float32Array(n);this.n=0;this.identity();}
  identity(){this.set(0,0,0,0,1);return this;}
  set(x,y,z,a=0,s=1){this.x=x;this.y=y;this.z=z;this.ca=cos(a)*s;this.sa=sin(a)*s;this.s=s;return this;}
  reset(){this.n=0;return this.identity();}
  point(p,c,light,m){if(this.n+7>this.v.length){const v=new Float32Array(this.v.length*2);v.set(this.v);this.v=v;}
    let i=this.n;const v=this.v, x=p[0], y=p[1],z=p[2];v[i++]=this.x+x*this.ca-z*this.sa;v[i++]=this.y+y*this.s;v[i++]=this.z+x*this.sa+z*this.ca;
    v[i++]=c[0]*light;v[i++]=c[1]*light;v[i++]=c[2]*light;v[i++]=m;this.n=i;}
  face(a,b,c,d,color,m=0){const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ac=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const normal=unit(cross(ab,ac)), nx=(normal[0]*this.ca-normal[2]*this.sa)/this.s,nz=(normal[0]*this.sa+normal[2]*this.ca)/this.s;
    const lit=m===3?1:.76+.24*normal[1]-.16*nx+.15*nz;this.point(a,color,lit,m);this.point(b,color,lit,m);this.point(c,color,lit,m);
    if(d){this.point(a,color,lit,m);this.point(c,color,lit,m);this.point(d,color,lit,m);}}
  box(x,y,z,w,h,l,c,m=0){
    const a=x-w/2,b=x+w/2,d=z-l/2,e=z+l/2,f=y+h/2,g=y-h/2;
    const p=[a,g,d],q=[b,g,d],r=[b,g,e],s=[a,g,e],u=[a,f,d],v=[b,f,d],i=[b,f,e],j=[a,f,e];
    this.face(p,u,v,q,c,m);this.face(r,i,j,s,c,m);this.face(s,j,u,p,c,m);this.face(q,v,i,r,c,m);this.face(u,j,i,v,c,m);this.face(p,q,r,s,c,m);}
  crystal(x,y,z,rx,ry,rz,c,m=0,angle=0,n=5){const top=[x,y+ry,z],bot=[x,y-ry,z];
    for(let i=0;i<n;i++){let a=angle+i*T/n,b=a+T/n,p=[x+rx*cos(a),y,z+rz*sin(a)],q=[x+rx*cos(b),y,z+rz*sin(b)];
      this.face(q,p,top,null,c,m);this.face(p,q,bot,null,c,m);}}
  bar(a,b,r,c,m=0,r2=r,ns=4){const dir=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),vx=unit(cross(dir,Math.abs(dir[1])>.86?[1,0,0]:[0,1,0])),vy=cross(dir,vx);
    let p=[],q=[];for(let j=0;j<ns;j++){const t=j*T/ns, u=vx.map((k,i)=>k*cos(t)+vy[i]*sin(t));p.push(a.map((k,i)=>k+r*u[i]));q.push(b.map((k,i)=>k+r2*u[i]));}
    for(let j=0;j<ns;j++){const k=(j+1)%ns;this.face(p[j],p[k],q[k],q[j],c,m);} for(let j=1;j<ns-1;j++){this.face(p[0],p[j+1],p[j],null,c,m);this.face(q[0],q[j],q[j+1],null,c,m);}}
  ring(x,y,z,rx,ry,r,c,m=0,spin=0,n=10,tilt=0,span=T){let prev;
    for(let i=0;i<=n;i++){const a=spin+span*i/n, pt=[x+rx*cos(a),y+ry*sin(a),z+tilt*sin(a)];if(prev)this.bar(prev,pt,r,c,m);prev=pt;}}
}
const isWall=c=>!!c && '#12345D'.includes(c);
export function world(map,stage){
 const g=new Mesh(65536),p=palette(stage),H=map.length,W=map[0].length;
 const floors=col(p.str,.60), shaft=col(p.trim,.85);
 for(let z=0;z<H;z++)for(let x=0;x<W;x++){const ch=map[z][x],v=hash(x,z),solid=isWall(ch);
  if(!solid){const tile=ch==='~'?[.10,.31,.29]:ch==='='?[.40,.33,.25]:col(floors,.82+.24*v);
    g.face([x,0,z],[x,0,z+1],[x+1,0,z+1],[x+1,0,z],tile,ch==='~'?5:1);
    if(ch==='='&&stage===1){for(let k=0;k<2;k++){g.box(x+.25+k*.5,.016,z+.5,.09,.026,.86,shaft);}for(const k of [.17,.83])g.box(x+.50,.040,z+k,1.01,.034,.042,p.str);}
    else if(ch==='='){for(let j=0;j<4;j++){const k=j*.25;g.face([x+k,.006,z],[x+k,.006,z+1],[x+k+.035,.006,z+1],[x+k+.035,.006,z],shaft);}}
    if((x+3*z)%11===0){g.box(x+.50,.011,z+.50,.48,.012,.34,shaft);for(let k=0;k<4;k++)g.box(x+.34+k*.10,.021,z+.5,.037,.008,.28,floors);}
    continue;
  }
  const outside=x===0||z===0||x===W-1||z===H-1;
  let height=stage===3&&outside?.68:ch==='D'?1.48:ch==='1'?1.16:ch==='2'?1.84:ch==='3'?2.05:ch==='4'?1.06:ch==='5'?2.42:1.60+(outside?.58:0);
  const base=col(p.wall,(ch==='2'?.90:ch==='4'?1.18:1)*(.85+.22*v));
  const fc=[[0,-1,0],[1,0,Math.PI/2],[0,1,Math.PI],[-1,0,-Math.PI/2]];
  if(!outside||v>.80){g.face([x,height,z],[x,height,z+1],[x+1,height,z+1],[x+1,height,z],col(base,1.05),2);}
  for(let k=0;k<4;k++){
   const [dx,dz,a]=fc[k],other=map[z+dz]?.[x+dx];if(!other||isWall(other))continue;
   g.set(x+.5+dx*.5,0,z+.5+dz*.5,a);
   // Local façade normal is -Z; structural skin sits on the collision boundary.
   g.face([-.5,0,0],[-.5,height,0],[.5,height,0],[.5,0,0],base,2);
   if(stage===1&&ch==='4'){
    // The two grounded tram cars use existing collision boxes: punched window bands,
    // enameled side skirts and recessed wheels rather than extra invisible barriers.
    const paint=[.49,.26,.20];g.box(0,.39,-.011,.999,.47,.026,paint,2);
    g.box(0,.92,-.015,.99,.07,.035,col(p.str,.96));g.box(0,.51,-.033,1,.034,.037,p.sign,3);
    for(let j=0;j<2;j++){g.box(-.24+j*.49,.733,-.028,.403,.28,.038,black);
     g.box(-.24+j*.49,.749,-.048,.339,.205,.016,[.17,.40,.44]);g.box(-.24+j*.49,.786,-.06,.339,.019,.012,p.lamp,3);}
    if((x+z)%2===0){g.box(-.26,.115,-.025,.28,.185,.07,black);g.box(-.26,.11,-.062,.095,.083,.015,p.str);}
    continue;
   }
   if(ch==='D'){
    for(const side of [-1,1]){g.box(side*.26,.68,-.012,.46,1.33,.026,col(p.str,.8),2);g.box(side*.43,.78,-.039,.038,.95,.034,gold,3);}
    g.box(0,1.39,-.064,.95,.09,.11,shaft);g.box(0,1.40,-.127,.32,.031,.015,red,3);continue;}
   g.box(0,.10,-.025,1,.20,.05,shaft);g.box(-.45,height*.50,-.026,.055,height,.052,col(p.str,.83));
   if(v>.32){g.box(0,height*.82,-.036,1,.085,.072,col(p.trim,.82));g.box(0,height*.82+.01,-.076,v>.68?.71:.22,.037,.012,v>.68?p.lamp:p.sign,3);}
   const motif=(x*7+z*11+k*3+stage)%8;
   if(motif===0||motif===3){g.box(.08,.64,-.034,.57,.44,.06,shaft);
    for(let j=0;j<4;j++)g.box(.08,.48+j*.10,-.07,.49,.036,.025,col(p.str,.82));}
   if(motif===2){g.bar([-.36,.27,-.042],[.32,1.16,-.042],.057,p.str);g.box(-.24,.47,-.08,.083,.070,.035,p.sign,3);}
   if(motif===5){g.box(.05,.91,-.05,.51,.36,.09,black);
    for(let j=0;j<3;j++)g.box(-.04+j*.105,.91,-.11,.048,.19-j*.044,.012,p.sign,3);}
   if(motif===6){for(let j=0;j<2;j++)g.bar([.18+j*.13,0,-.07],[.18+j*.13,height,-.07],.053,p.str,0,.053,6);}
  }
  g.identity();
 }
 // Roof trusses high above walking space. Their profiles transform a flat grid into a nave.
 if(stage!==3)for(let z=2;z<H-1;z+=5){for(let x=1;x<W-1;x++){if(isWall(map[z][x]))continue;
   g.box(x+.5,2.02,z+.50,1.02,.075,.10,shaft);g.box(x+.5,2.30,z+.50,1.02,.060,.075,p.str);
   g.bar([x,2.04,z+.5],[x+.52,2.29,z+.5],.024,p.str);g.bar([x+.52,2.29,z+.5],[x+1,2.04,z+.5],.024,p.str);
   if(x%4===1){g.box(x+.49,1.965,z+.5,.60,.030,.10,p.lamp,3);}}}
 // Landmarks occupy roofs, existing solid footprints or overhead clearance.
 if(stage===1){
  for(let z=1;z<H-1;z++)for(let x=1;x<W-1;x++){
   if(map[z][x]!=='4'||map[z][x-1]==='4'||map[z-1][x]==='4')continue;
   let w=1,d=1;while(map[z][x+w]==='4')w++;while(map[z+d]&&map[z+d][x]==='4')d++;
   g.box(x+w/2,1.13,z+d/2,w+.035,.13,d+.035,p.str);
   g.box(x+w/2,1.24,z+d/2,w*.58,.13,d*.50,p.trim);
   const xx=x+w*.56,zz=z+d*.5;
   for(const off of [-.16,.16]){g.bar([xx-.37,1.31,zz+off],[xx+.15,1.68,zz+off],.035,p.str);g.bar([xx+.15,1.68,zz+off],[xx-.10,1.97,zz+off],.029,p.str);}
   g.bar([xx-.10,1.97,zz-.31],[xx-.10,1.97,zz+.31],.030,gold);
  }
  // Overhead traction wires and ceramic isolators aligned along the original route.
  for(let x=2;x<W-2;x+=4){for(const zz of [7.26,8.75]){
    g.bar([x,2.47,zz],[x+2,2.40,zz],.016,p.str);g.bar([x+2,2.40,zz],[x+4,2.47,zz],.016,p.str);}}
 }else if(stage===2){
  for(let z=1;z<H-1;z++)for(let x=1;x<W-1;x++){
   if(map[z][x]!=='2'||map[z][x-1]==='2'||map[z-1][x]==='2')continue;
   let w=1,d=1;while(map[z][x+w]==='2')w++;while(map[z+d]&&map[z+d][x]==='2')d++;
   if(w>4)continue;const cx=x+w/2,cz=z+d/2,r=Math.min(w,d)*.43;
   g.bar([cx,1.82,cz],[cx,2.77,cz],r,p.str,0,r*.91,9);g.bar([cx,2.75,cz],[cx,2.86,cz],r*.97,p.trim,0,r*.97,9);
   g.bar([cx,2.30,cz],[cx,2.37,cz],r+.01,p.lamp,3,r+.01,9);
   g.bar([cx,2.87,cz],[cx,3.13,cz],r*.24,p.trim,0,r*.24,7);
  }
  for(let j=0;j<2;j++){const z=5.5+j*.28;
   g.bar([1,2.37,z],[W-1,2.37,z],j?.08:.11,j?p.str:p.wall,0,j?.08:.11,8);
   for(let x=2;x<W-1;x+=3)g.bar([x,2.37,z],[x+.10,2.37,z],.14,p.trim,0,.14,8);}
 }else if(stage===3){
  for(let z=1;z<H-1;z++)for(let x=1;x<W-1;x++){
   if(map[z][x]!=='5'||map[z][x-1]==='5'||map[z-1][x]==='5')continue;
   const cx=x+.50,cz=z+.50;g.crystal(cx,2.65,cz,.43,.52,.43,p.str,0,.785,4);g.crystal(cx,3.10,cz,.18,.40,.18,p.lamp,3,.78,4);
   for(const zz of [-.32,.32])g.bar([cx-.35,2.4,cz+zz],[cx,3.30,cz+zz*.4],.033,p.trim);}
  // Antenna field surrounding the extraction cabin, with glowing cap lights.
  for(let j=0;j<3;j++){const x=W-2.3,z=H-2.1-j*1.21;g.bar([x,1.84,z],[x,3.7+j*.25,z],.032,p.str);
   g.box(x,3.7+j*.25,z,.10,.08,.10,p.sign,3);}
 }
 // Original skyline: vent towers, antenna masts and thin industrial windows. Exterior inaccessible.
 for(let side=0;side<4;side++){const N=side%2?H:W;
  for(let j=-2;j<N+3;j+=2){const h=hash(j+19,side+56), h2=hash(j+7,side);
   const x=side===1?W+2+h2*3:side===3?-3-h2*3:j+.5, z=side===0?-3-h2*3:side===2?H+2+h2*3:j+.5;
   const y=2+h*4.2,w=1.0+1.5*h2,d=.9+1.2*h;
   g.box(x,y/2,z,w,y,d,col(p.trim,.75+h*.55),2);g.box(x,y+.18,z,w*.67,.35,d*.72,col(p.str,.52));
   if(h>.35){g.bar([x,y+.2,z],[x,y+.8+h,z],.044,p.str);g.box(x,y+.8+h,z,.07,.10,.07,p.sign,3);}
   for(let row=0;row<3;row++){const yy=y-.42-row*.46;if(yy<1.9)continue;
    if(side%2===0)g.box(x,yy,z+(side===0?1:-1)*(d*.5+.005),w*.68,.045,.018,p.lamp,3);
    else g.box(x+(side===3?1:-1)*(w*.5+.005),yy,z,.018,.045,d*.72,p.lamp,3);}
  }}
 return g;
}
// Canonical meshes: small discrete poses share GPU buffers between all actors.
export function model(type,pose=0,mode=0,stage=1){
 const g=new Mesh(4096), p=palette(stage),step=pose*Math.PI/4, A=sin(step),C=cos(step);
 const hot=(mode&2)?white:(mode&4)?gold:red, armored=type==='warden'||type==='brute'||type==='boss';
 if(armored||type==='shade'){
  const boss=type==='boss',s=boss?1.72:armored?1.20:.96;g.set(0,0,0,0,s);
  const wide=armored?.21:.13,body=armored?[.36,.33,.42]:[.30,.21,.33],light=[.57,.46,.48],cw=armored?.093:.056;
  // Long forward-canted torso, scapulae, segmented limbs, a bright slit under the armored hood.
  g.crystal(0,.75,.015,wide,.29,.12,body,0,.52,5);g.crystal(0,.49,.018,wide*.78,.115,.11,light,0,.2,5);
  g.crystal(0,1.02,-.025,wide*.75,.165,.13,body,0,.785,4);g.box(0,1.025,-.13,wide*1.21,.033,.048,hot,3);
  g.crystal(0,.78,-.096,.067,.093,.035,hot,3,0,4);
  for(const k of [-1,1]){
   const swing=k*A, hip=[k*.087,.51,0],knee=[k*.13,.29,-.035-swing*.11],foot=[k*.147,.06,.028+swing*.105];
   g.bar(hip,knee,cw,body,0,cw*.78,5);g.bar(knee,foot,cw*.73,light,0,cw*.39);g.bar(foot,[foot[0],.024,foot[2]-.10],cw*.68,body,0,cw*.70);
   const sh=[k*(wide+.02),.87,.014],el=[k*(wide+.106),.64,.013+swing*.085],tip=[k*(wide+.17),.41,-.06+swing*.08];
   g.crystal(...sh,cw*1.24,cw*1.22,cw*1.20,light);g.bar(sh,el,cw*.70,body,0,cw*.56);g.bar(el,tip,cw*.68,light,0,cw*.23);
   g.bar(tip,[tip[0]+k*.019,tip[1]-.085,tip[2]-.07],.021,hot,3,.004);
   g.bar([k*wide*.70,.77,.09],[k*(wide+.10),1.13,.17],.064,body,0,.006);
   if(boss)g.bar([k*.10,1.08,.03],[k*.30,1.35,.12],.085,gold,0,.005);}
 }else if(type==='drone'){
  g.crystal(0,.80,0,.19,.14,.19,steel,0,.78,4);g.box(0,.81,-.15,.14,.045,.065,hot,3);
  for(let j=0;j<4;j++){const a=j*T/4+.78, x=.27*cos(a),z=.27*sin(a);
   g.bar([x*.28,.80,z*.28],[x,.81,z],.037,steel);g.bar([x-.105*cos(step+j),.82,z-.105*sin(step+j)],[x+.105*cos(step+j),.82,z+.105*sin(step+j)],.025,p.sign,3);}
 }else if(type==='core'||type==='beacon'||type==='generator'){
  const enabled=!!(mode&1),c=enabled?lime:p.sign;
  g.box(0,.07,0,.48,.14,.48,black);g.box(0,.17,0,.39,.08,.39,p.str);
  // A vertical induction cage, open at the centre, with a suspended asymmetric spindle.
  for(let j=0;j<3;j++){const a=j*T/3,x=.20*cos(a),z=.20*sin(a);
   g.bar([x,.16,z],[x*1.25,.50,z*1.25],.046,p.str);g.bar([x*1.25,.5,z*1.25],[x*.66,.72,z*.66],.030,p.str);
   g.bar([x*1.25,.49,z*1.25],[x*1.16,.55,z*1.16],.032,c,3);}
  g.crystal(0,.46+.022*A,0,.105,.21,.105,c,3,step*.25,5);
  if(type==='generator'){g.box(0,.16,.10,.60,.23,.42,p.wall,2);g.box(.23,.45,.06,.10,.64,.13,p.str);}
 }else if(type==='exit'||type==='door'){
  const c=(mode&1)?lime:gold;
  if(type==='door'&&!(mode&1)){for(const k of [-1,1]){g.box(k*.244,.61,0,.482,1.22,.20,p.wall,2);
   for(const side of [-1,1]){g.box(k*.39,.64,side*.109,.035,1.06,.015,c,3);
    for(let j=0;j<3;j++)g.bar([k*.057,.34+j*.22,side*.114],[k*.27,.48+j*.22,side*.114],.029,p.str);}}
   g.box(0,1.28,0,1.04,.16,.26,p.trim);g.box(0,1.28,-.137,.35,.035,.015,red,3);g.box(0,1.28,.137,.35,.035,.015,red,3);}
  for(const k of [-1,1]){g.box(k*.37,.60,0,.095,1.20,.14,p.str);g.box(k*.34,.61,-.079,.024,1.08,.013,c,3);}
  g.box(0,1.195,0,.83,.12,.15,black);g.box(0,1.20,-.083,.38,.038,.012,c,3);
  g.box(0,.027,0,.80,.054,.22,p.str);
 }else if(type==='terminal'||type==='switch'||type==='log'){
  const c=type==='log'?aqua:(mode&1)?lime:gold;
  g.box(0,.05,0,.31,.10,.29,black);g.bar([0,.08,.02],[0,.50,.04],.072,p.str);
  g.box(0,.55,-.01,.37,.28,.13,p.trim);g.box(0,.56,-.080,.306,.21,.018,black);
  // Small command-line and status graphic independent of screen language.
  for(let i=0;i<3;i++)g.box(-.085+(.085-i*.015),.615-i*.048,-.093,.170-i*.031,.019,.012,c,3);
  g.box(-.12,.56,-.093,.019,.11,.012,c,3);g.box(0,.415,-.086,.34,.036,.16,p.str);
 }else if(type==='crate'||type==='loot'){
  const c=(mode&1)?p.trim:p.sign;g.box(0,.21,0,.46,.38,.40,p.str,2);g.box(0,.42,0,.49,.06,.43,black);
  for(const k of [-1,1])g.box(k*.14,.237,0,.044,.41,.42,p.trim);g.box(0,.30,-.218,.16,.04,.018,c,3);
 }else if(type==='hazard'){
  for(let j=0;j<8;j++){const a=j*T/8, x=.24*cos(a),z=.24*sin(a);g.box(x,.035,z,.09,.045,.09,red,3);}
  g.crystal(0,.17+.025*A,0,.13,.20,.13,p.sign,3,step*.25,4);
 }else if(type==='med'){
  g.box(0,.18,0,.32,.19,.24,steel);g.box(0,.278,0,.13,.01,.034,lime,3);g.box(0,.28,0,.034,.012,.13,lime,3);
  g.box(0,.18,-.122,.14,.043,.012,lime,3);g.box(0,.18,-.124,.046,.13,.012,lime,3);
 }else if(type==='objective'){
  // Tiny open signal chevrons float above the real object. Depth-tested, never through walls.
  for(const k of [-1,1]){g.bar([k*.095,.105,0],[0,0,0],.017,gold,3);g.bar([k*.068,.145,0],[0,.075,0],.009,white,3);}
 }else if(type==='scanner'){
  // View-space tool: the fingers of a broken orrery hold a levitating lens.
  const beam=!!mode,clr=beam?white:aqua;
  g.bar([.15,-.20,.24],[.13,-.116,.39],.066,black,0,.055,7);
  g.bar([.15,-.188,.266],[.133,-.14,.35],.064,steel,0,.055,7);
  g.box(.134,-.131,.34,.058,.018,.059,p.trim);g.box(.134,-.12,.34,.038,.007,.036,clr,3);
  for(let j=0;j<3;j++){const a=j*T/3+.4,x=.137+.070*cos(a),y=-.084+.057*sin(a);
   g.bar([.140+.037*cos(a),-.145+.033*sin(a),.350],[x,y,.403],.016,steel,0,.011,5);
   g.bar([x,y,.403],[.135+.062*cos(a),-.080+.056*sin(a),.439],.011,white,0,.008,4);}
  g.ring(.135,-.080,.417,.072,.067,.007,[.53,.61,.65],0,.25,8,.018,2.5*Math.PI/2);
  g.bar([.117,-.187,.275],[.111,-.136,.352],.009,[.34,.72,.77],0,.007);
  g.bar([.170,-.184,.266],[.167,-.145,.329],.005,p.sign,3,.003);
  g.crystal(.135,-.080,.42,.025,.034,.024,clr,3,step*.5);
  if(beam){const end=[.024,-.005,1.1];g.bar([.135,-.08,.429],end,.012,aqua,3,.002,5);g.ring(end[0],end[1],end[2],.07,.07,.004,white,3,step,10);}
 }else{
  g.crystal(0,.32,0,.12,.22,.12,type==='cell'?gold:p.lamp,3,step*.25,4);
  g.box(0,.12,0,.18,.06,.18,steel);g.box(0,.51,0,.15,.04,.15,steel);
 }
 return g;
}

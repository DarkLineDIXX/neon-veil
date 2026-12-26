/* Hand-built district and creature meshes. Coordinates: X/east, Y/up, Z/south.
   No assets or dependencies. Static scene uploaded only when the tilemap changes. */
const T=Math.PI*2, sin=Math.sin, cos=Math.cos;
export const palettes=[
 {wall:[.40,.38,.344],trim:[.14,.13,.118],str:[.53,.50,.46],lamp:[1.18,.70,.31],sign:[.22,.87,.82],fog:[.063,.072,.079],sky:[.029,.04,.058]},
 {wall:[.36,.385,.357],trim:[.12,.153,.146],str:[.47,.53,.48],lamp:[1.12,.71,.34],sign:[.20,.94,.91],fog:[.069,.086,.082],sky:[.032,.047,.056]},
 {wall:[.37,.341,.310],trim:[.16,.14,.127],str:[.53,.50,.45],lamp:[1.13,.60,.23],sign:[.19,1.03,.93],fog:[.103,.108,.112],sky:[.045,.057,.074]}
];
const chapterPalettes={
 redline:{wall:[.34,.303,.273],trim:[.125,.105,.09],str:[.47,.43,.39],lamp:[1.28,.37,.19],sign:[.35,.91,.82],fog:[.083,.055,.048],sky:[.04,.029,.033]},
 echo:{wall:[.36,.39,.397],trim:[.13,.15,.16],str:[.48,.52,.53],lamp:[.60,.90,.94],sign:[.25,1.06,.83],fog:[.058,.09,.102],sky:[.025,.045,.062]},
 terminus:{wall:[.43,.38,.32],trim:[.16,.14,.12],str:[.58,.53,.46],lamp:[1.18,.73,.34],sign:[.20,.94,.90],fog:[.124,.10,.081],sky:[.082,.060,.055]}
};
export const palette=(s,tag='')=>chapterPalettes[tag]||palettes[(Math.max(1,s||1)-1)%palettes.length];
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
  point(p,c,light,m,nx,ny,nz){if(this.n+10>this.v.length){const v=new Float32Array(this.v.length*2);v.set(this.v);this.v=v;}
    let i=this.n;const v=this.v, x=p[0], y=p[1],z=p[2];v[i++]=this.x+x*this.ca-z*this.sa;v[i++]=this.y+y*this.s;v[i++]=this.z+x*this.sa+z*this.ca;
    v[i++]=c[0]*light;v[i++]=c[1]*light;v[i++]=c[2]*light;v[i++]=m;v[i++]=nx;v[i++]=ny;v[i++]=nz;this.n=i;}
  face(a,b,c,d,color,m=0){const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ac=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const normal=unit(cross(ab,ac)), nx=(normal[0]*this.ca-normal[2]*this.sa)/this.s,nz=(normal[0]*this.sa+normal[2]*this.ca)/this.s;
    const lit=m===3?1:.90+.11*normal[1]-.07*nx+.05*nz;this.point(a,color,lit,m,nx,normal[1],nz);this.point(b,color,lit,m,nx,normal[1],nz);this.point(c,color,lit,m,nx,normal[1],nz);
    if(d){this.point(a,color,lit,m,nx,normal[1],nz);this.point(c,color,lit,m,nx,normal[1],nz);this.point(d,color,lit,m,nx,normal[1],nz);}}
  box(x,y,z,w,h,l,c,m=0){
    const a=x-w/2,b=x+w/2,d=z-l/2,e=z+l/2,f=y+h/2,g=y-h/2;
    const p=[a,g,d],q=[b,g,d],r=[b,g,e],s=[a,g,e],u=[a,f,d],v=[b,f,d],i=[b,f,e],j=[a,f,e];
    this.face(p,u,v,q,c,m);this.face(r,i,j,s,c,m);this.face(s,j,u,p,c,m);this.face(q,v,i,r,c,m);this.face(u,j,i,v,c,m);this.face(p,q,r,s,c,m);}
  bevel(x,y,z,w,h,l,c,m=0,edge=.025){
    const e=Math.min(edge,w*.22,l*.22,h*.5),a=w*.5,b=l*.5;
    const points=[[-a+e,-b],[a-e,-b],[a,-b+e],[a,b-e],[a-e,b],[-a+e,b],[-a,b-e],[-a,-b+e]];
    const low=points.map(([u,v])=>[x+u,y-h*.5,z+v]),high=points.map(([u,v])=>[x+u,y+h*.5,z+v]);
    for(let i=0;i<8;i++){const j=(i+1)%8;
      this.face(low[i],high[i],high[j],low[j],i%2?col(c,.9):c,m);}
    for(let j=1;j<7;j++){this.face(high[0],high[j+1],high[j],null,col(c,1.10),m);this.face(low[0],low[j],low[j+1],null,col(c,.75),m);}
  }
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
export function world(map,stage,tag='',quality='high'){
 const low=quality==='low';
 const g=new Mesh(65536),p=palette(stage,tag),H=map.length,W=map[0].length;
 const floors=col(p.str,.72), shaft=col(p.trim,.85), overhead=[];
 for(let z=0;z<H;z++)for(let x=0;x<W;x++){const ch=map[z][x],v=hash(x,z),solid=isWall(ch);
  if(!solid){const tile=ch==='~'?[.072,.22,.19]:ch==='='?(stage===1?[.31,.285,.245]:stage===3?[.36,.34,.30]:[.35,.34,.30]):col(floors,.73+.34*v);
    g.face([x,0,z],[x,0,z+1],[x+1,0,z+1],[x+1,0,z],tile,ch==='~'?5:ch==='='&&stage===3?6:1);
    if(ch==='='&&stage===1){for(let k=0;k<2;k++){g.box(x+.25+k*.5,.016,z+.5,.075,.026,.86,shaft);g.box(x+.25+k*.5,.036,z+.5,.024,.015,.87,p.str,7);}for(const k of [.17,.83])g.box(x+.50,.040,z+k,1.01,.034,.042,p.str);}
    else if(ch==='='){for(let j=0;j<4;j++){const k=j*.25;g.face([x+k,.006,z],[x+k,.006,z+1],[x+k+.035,.006,z+1],[x+k+.035,.006,z],shaft);}}
    if((x+3*z)%11===0){
      g.bevel(x+.50,.011,z+.50,.55,.012,.38,shaft,7,.03);
      for(let k=0;k<5;k+=low?2:1){g.box(x+.31+k*.095,.021,z+.5,.044,.009,.29,col(floors,.87),7);}
      if(!low)for(const k of [-1,1])g.box(x+.5+k*.26,.023,z+.5,.018,.009,.31,p.str,7);
    }
    if(!low&&ch!== '~'&&v>.87&&((x^z)&1)===0){
      // Scuffed painted caution stencils remain flat on traversable floor.
      for(let j=0;j<3;j++){const u=.24+j*.17;g.face([x+u,.004,z+.28],[x+u+.08,.004,z+.28],[x+u+.22,.004,z+.43],[x+u+.14,.004,z+.43],col(p.sign,.28),7);}
    }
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
    const paint=[.30,.22,.145];g.box(0,.39,-.011,.999,.47,.026,paint,2);
    g.box(0,.205,-.04,.96,.055,.034,p.trim,7);g.box(0,.265,-.04,.965,.022,.034,col(p.str,.68),7);
    g.box(0,.92,-.015,.99,.07,.035,col(p.str,.96));g.box(0,.51,-.033,1,.034,.037,p.sign,3);
    for(let j=0;j<2;j++){g.box(-.24+j*.49,.733,-.028,.403,.28,.038,black);
     g.box(-.24+j*.49,.749,-.048,.339,.205,.016,[.15,.285,.34],8);g.box(-.24+j*.49,.62,-.062,.339,.014,.012,p.trim);g.box(-.24+j*.49,.786,-.06,.339,.019,.012,p.lamp,3);}
    if((x+z)%2===0){
      g.box(-.26,.115,-.025,.28,.185,.07,black);g.bar([-.26,.105,-.04],[-.26,.105,-.081],.088,p.trim,7,.088,8);
      g.bar([-.26,.105,-.078],[-.26,.105,-.093],.036,p.str,7,.036,6);
      g.bevel(.04,.64,-.070,.13,.43,.04,paint,7,.010);g.box(.04,.59,-.097,.055,.014,.012,p.str,7);
    }
    continue;
   }
   if(ch==='D'){
    for(const side of [-1,1]){g.box(side*.26,.68,-.012,.46,1.33,.026,col(p.str,.8),2);g.box(side*.43,.78,-.039,.038,.95,.034,gold,3);}
    g.box(0,1.39,-.064,.95,.09,.11,shaft);g.box(0,1.40,-.127,.32,.031,.015,red,3);continue;}
   g.box(0,.10,-.025,1,.20,.05,shaft);g.box(-.45,height*.50,-.026,.055,height,.052,col(p.str,.83));
   if(v>.52){g.bevel(0,height*.82,-.042,.69,.105,.085,col(p.trim,.82),7,.015);
   g.box(0,height*.82+.01,-.092,v>.75?.46:.16,.045,.012,v>.82?p.sign:p.lamp,3);
   for(const k of [-1,1])g.box(k*.27,height*.82,-.101,.035,.072,.019,p.str,7);
  }
   const motif=(x*7+z*11+k*3+stage)%8;
   if(motif===0||motif===3){
    g.bevel(.08,.64,-.034,.65,.49,.084,shaft,7,.018);g.box(.08,.64,-.078,.58,.409,.018,black,0);
    for(let j=0;j<5;j+=low?2:1)g.box(.08,.475+j*.081,-.092,.49,.036,.025,col(p.str,.85),7);
    if(!low)for(const u of [-.21,.37])g.box(u,.64,-.102,.014,.41,.014,p.str,7);
   }
   if(motif===2){g.bar([-.36,.27,-.042],[.32,1.16,-.042],.057,p.str);g.box(-.24,.47,-.08,.083,.070,.035,p.sign,3);}
   if(motif===5){
    g.bevel(.05,.91,-.05,.58,.42,.12,shaft,7,.02);g.box(.05,.91,-.119,.49,.33,.02,black,8);
    for(let j=0;j<3;j++){g.box(-.04+j*.105,.91,-.133,.048,.19-j*.044,.012,p.sign,3);g.box(-.04+j*.105,.80,-.133,.052,.016,.012,p.lamp,3);}
    g.box(.05,.72,-.131,.44,.024,.016,p.str,7);
   }
   if(motif===6){for(let j=0;j<2;j++){
     const u=.18+j*.13;
     g.bar([u,0,-.074],[u,height,-.074],.053,p.str,7,.053,8);
     if(!low)for(const yy of [.27,height-.17])g.bar([u,yy-.025,-.074],[u,yy+.025,-.074],.068,p.trim,7,.068,6);
    }
   }
   if(motif===4&&v>(low?.77:.56)){
    const y0=height*.45;
    g.bevel(.06,y0,-.036,.59,height*.57,.085,col(p.trim,.96),7,.019);
    g.box(.06,y0,-.086,.50,height*.46,.026,base,2);
    g.box(.06,height*.17,-.107,.53,.035,.024,p.str,7);
    g.box(.06,height*.73,-.108,.53,.024,.024,p.sign,3);
   }
  }
  g.identity();
 }
 // Roof trusses high above walking space. Their profiles transform a flat grid into a nave.
 if(stage!==3)for(let z=2;z<H-1;z+=low?6:5){for(let x=1;x<W-1;x++){if(isWall(map[z][x]))continue;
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
  for(let x=2;x<W-2;x+=4){for(const zz of [8.50,10.50]){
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
 // Suspended industrial infrastructure: underside of workshop roofs, bundled cables,
 // catwalk fascia and light fixtures. Geometry stays above head clearance.
 if(stage===1){
   for(let z=2;z<H-2;z+=H-5)for(let x=2;x<W-2;x+=3){
     if(!isWall(map[z][x]))continue;
     g.box(x+.5,2.03,z+.5,1.0,.10,.12,p.str);g.bar([x+.12,1.56,z+.5],[x+.12,2.24,z+.5],.045,p.trim);
     g.bar([x+.12,2.19,z+.5],[x+2.30,2.19,z+.5],.022,p.str);
   }
 }else if(stage===2){
   // Roof slabs cover only outer service wings, preserving the large pump-bay silhouette.
   for(let z=2;z<H-2;z+=4)for(let x=1;x<W-1;x+=3){
    if(x>5&&x<W-6)continue;
    g.box(x+1.4,2.84,z+1.,2.94,.085,3.70,p.trim,2);
    g.box(x+1.4,2.78,z+1.,2.94,.07,.095,p.str);
    g.box(x+1.4,2.72,z+1.,.57,.045,.12,p.sign,3);
   }
   for(let i=0;i<3;i++){const zz=5.15+i*.22;
     g.bar([1,2.56,zz],[W-1,2.56,zz],.034,p.str,0,.034,5);
   }
 }else{
   // Maintenance gantry silhouetted against the lower parapets of the exposed roof.
   for(const zz of [2.4,H-2.4]){
    g.bar([1,3.05,zz],[W-1,3.05,zz],.038,p.str);g.bar([1,3.21,zz],[W-1,3.21,zz],.025,p.trim);
    for(let x=1;x<W-2;x+=3){g.bar([x,3.05,zz],[x+.75,3.21,zz],.021,p.str);g.box(x,3.25,zz,.05,.06,.05,p.sign,3);}
   }
 }
 // A pair of soft crossed fog-light fans under occasional practicals. These
 // translucent surfaces are separated from opaque static sectors by the renderer.
 function practical(x,y,z,w=1.25){
   overhead.push([x,z]);
   const c=[.88,.59,.30],a=w*.5;
   g.face([x-.075,y,z],[x+.075,y,z],[x+a,.15,z],[x-a,.15,z],c,11);
   g.face([x,y,z-.075],[x,y,z+.075],[x,.15,z+a],[x,.15,z-a],c,11);
 }
 // Shelter: tunnel architecture, deep overhead canopy and broken practical lamps.
 // Nothing added inside the walking volume: supports align existing shell or sit above 2m.
 if(stage===1&&tag!=='redline'){
   const zc=Math.floor(H*.5)+.5;
   for(let x=1;x<W-1;x+=4){
      // Octagonal vault ribs, visually continuous, original design.
      const A=[[x,2.33,zc-4.2],[x,3.08,zc-2.9],[x,3.50,zc-1.2],[x,3.50,zc+1.2],[x,3.08,zc+2.9],[x,2.33,zc+4.2]];
      for(let k=0;k<A.length-1;k++){g.bar(A[k],A[k+1],.085,p.trim,7,.085,4);g.bar([A[k][0]+.075,A[k][1]-.035,A[k][2]], [A[k+1][0]+.075,A[k+1][1]-.035,A[k+1][2]],.024,p.str,7,.024,4);}
      if(x+4<W-1){for(const side of [-1,1]){
       const zz=zc+side*2.1;g.box(x+2,3.25,zz,3.89,.10,2.1,p.wall,2);
       g.box(x+2,3.12,zc+side*.95,3.8,.105,.12,p.trim,7);
      }}
      g.bevel(x,3.26,zc,.40,.16,.82,p.trim,7,.026);
      if(x%3!==1){g.box(x,3.164,zc,.30,.032,.65,p.lamp,3);practical(x,3.13,zc,2.2);}
      else g.box(x,3.164,zc,.25,.027,.49,p.str,8);
   }
   for(const side of [-1,1])for(let j=0;j<2;j++){
      const zz=zc+side*(3.7+j*.22),yy=2.53+j*.23;
      g.bar([1,yy,zz],[W-1,yy,zz],j?.067:.12,p.trim,7,j?.067:.12,9);
      for(let x=2;x<W-1;x+=4)g.bar([x-.045,yy,zz],[x+.045,yy,zz],j?.09:.15,p.str,7,j?.09:.15,8);
   }
 }else if(tag==='redline'){
   // The Red Line is a low, claustrophobic freight tunnel. Its rectangular
   // girders, cable ducts and amber-to-red signals contrast the airy shelter.
   const zc=9.5;
   for(let x=1;x<W-1;x+=3){
      g.box(x,2.43,zc,.17,.22,7.0,p.trim,7);
      g.box(x,2.59,zc,.12,.08,7.0,p.str,7);
      for(const side of [-1,1]){
        g.bar([x,2.32,zc+side*2.45],[x,2.03,zc+side*3.30],.068,p.str,7,.068,5);
        if(x+3<W-1)g.box(x+1.50,2.67,zc+side*1.60,2.96,.11,3.0,p.wall,2);
      }
      g.bevel(x,2.25,zc,.41,.12,.52,p.trim,7,.018);
      g.box(x,2.181,zc,.28,.025,.37,p.lamp,3);
      if(x%2===1)practical(x,2.16,zc,1.7);
   }
   // Three overhead route lamps correspond to the route console sequence.
   for(const xx of [12.5,15.5,18.5]){
      g.bevel(xx,2.15,8.5,.46,.22,.21,p.trim,7,.024);
      for(let j=0;j<3;j++)g.crystal(xx-.13+j*.13,2.15,8.38,.036,.041,.016,j===1?p.sign:p.lamp,3,0,5);
   }
   for(const k of [-1,1]){const zz=zc+k*3.15;
     g.bar([1,2.51,zz],[W-1,2.51,zz],.065,p.str,7,.065,8);
     for(let x=2;x<W-1;x+=6)g.bar([x-.07,2.51,zz],[x+.07,2.51,zz],.09,p.trim,7,.09,6);
   }
 }else if(stage===2&&tag!=='echo'){
   const y=2.9;
   for(let x=2;x<W-1;x+=4){
      g.box(x,y,8.5,.14,.19,8.5,p.trim,7);
      const zz=6.4+((x%3)*.35);
      g.bevel(x,y-.19,zz,.53,.17,.42,p.trim,7,.03);g.box(x,y-.282,zz,.41,.031,.31,p.lamp,3);if(x%3!==0)practical(x,y-.30,zz,1.9);
   }
   for(const z of [5.65,11.0]){
      for(let j=0;j<3;j++){
       const yy=2.58+j*.22;g.bar([1,yy,z],[W-1,yy,z],j===1?.13:.075,p.str,7,j===1?.13:.075,8);
       for(let x=3;x<W-1;x+=5)g.bar([x-.06,yy,z],[x+.06,yy,z],j===1?.17:.10,p.trim,7,j===1?.17:.10,8);
      }
   }
   // Containment bridge: overhead support lattice across the actual blue pool.
   for(const z of [6.4,10.6]){
     g.bar([9,3.2,z],[20.5,3.2,z],.058,p.trim,7);g.bar([9,3.46,z],[20.5,3.46,z],.032,p.str,7);
     for(let x=9;x<20;x+=2)g.bar([x,3.2,z],[x+.91,3.46,z],.022,p.str,7);
   }
 }else if(tag==='echo'){
   // Echo complex: original suspended containment crown around the stabilizer.
   // Located directly above the console, outside walking/collision volume.
   const xx=15.5,zz=10.5;
   for(let k=0;k<12;k++){const a=k*T/12,b=(k+1)*T/12,r=1.75;
    const A=[xx+r*cos(a),3.05,zz+r*sin(a)],B=[xx+r*cos(b),3.05,zz+r*sin(b)];
    g.bar(A,B,.066,p.trim,7,.066,5);
    g.bar([A[0],3.18,A[2]],[B[0],3.18,B[2]],.027,p.sign,3,.027,4);
    if(k%3===0){g.bar([A[0],3.1,A[2]],[xx,3.62,zz],.045,p.str,7,.045,5);}
   }
   g.crystal(xx,3.36,zz,.24,.32,.24,p.sign,3,.7,6);
   for(let x=3;x<W-2;x+=5)for(const side of [-1,1]){
    const z=zz+side*4.0;
    g.box(x,2.72,z,.17,.15,3.4,p.trim,7);
    g.bevel(x,2.57,z,.43,.13,.22,p.trim,7,.018);
    g.box(x,2.492,z,.29,.027,.13,p.lamp,3);
    if(x%2===0)practical(x,2.48,z,1.75);
   }
   // Suspended pale rails accent the two archived record wings; no fake blocks.
   for(const z of [5.5,16.5]){
    g.bar([2,2.38,z],[W-2,2.38,z],.04,p.str,7,.04,6);
    g.bar([2,2.48,z+.18],[W-2,2.48,z+.18],.025,p.sign,3,.025,4);
   }
 }else if(stage===3&&tag!=='terminus'){
   // Rooftop maintenance cable runs, distant exhausted stack silhouettes and old light rails.
   for(const z of [5.2,H-5.2]){
    g.bar([1,2.55,z],[W-1,2.55,z],.052,p.trim,7,.052,6);
    for(let x=2;x<W-1;x+=5){
      g.bevel(x,2.44,z,.38,.13,.19,p.trim,7,.018);g.box(x,2.36,z,.28,.028,.12,p.lamp,3);if(x%2===0)practical(x,2.32,z,1.55);
    }
   }
 }
 // Last Station: open extraction canopy and large silhouetted service arch.
 // The gate leaves the actual path beneath, with all framing above head level.
 if(tag==='terminus'){
   const zc=11.5;
   for(const xx of [12.5,18.5,24.5,28.5]){
     g.bar([xx,2.75,zc-4.15],[xx,3.52,zc-2.40],.085,p.trim,7,.085,5);
     g.bar([xx,3.52,zc-2.40],[xx,3.52,zc+2.40],.085,p.trim,7,.085,5);
     g.bar([xx,3.52,zc+2.40],[xx,2.75,zc+4.15],.085,p.trim,7,.085,5);
     g.box(xx,3.37,zc,.20,.11,4.60,p.str,7);
     for(const u of [-1,1])g.box(xx,3.298,zc+u*.80,.21,.035,.36,p.lamp,3);
     practical(xx,3.27,zc,2.4);
   }
   // Distinct rescue beacon ribs on the eastern horizon; pure ornamental architecture.
   for(let x=26;x<W-1;x++){g.box(x+.5,3.31,zc-1.55,1.0,.10,.75,p.wall,2);g.box(x+.5,3.31,zc+1.55,1.0,.10,.75,p.wall,2);}
   for(const side of [-1,1]){
     const xx=29.1,z=zc+side*1.82;
     g.bar([xx,3.27,z],[xx,4.44,z],.065,p.trim,7,.038,7);
     g.crystal(xx,4.44,z,.095,.11,.095,p.sign,3,.78,5);
   }
   g.bar([2,3.72,zc-2.35],[W-2,3.72,zc-2.35],.026,p.str,7);
   g.bar([2,3.72,zc+2.35],[W-2,3.72,zc+2.35],.026,p.str,7);
 }
 // Larger architectural accents: silhouette stair-stepped roofs, supports, safety bands.
 // Keep walking areas clear: these are placed only over solid floorplan footprints.
 for(let z=1;z<H-1;z++)for(let x=1;x<W-1;x++){
   const c=map[z][x];if(c==='1'&&stage===1&&map[z][x-1]!=='1'&&map[z-1][x]!=='1'){
     let w=1,d=1;while(map[z][x+w]==='1')w++;while(map[z+d]?.[x]==='1')d++;
     if(w>1&&d>1){
       g.box(x+w*.5,1.21,z+d*.5,w+.045,.15,d+.045,p.str);
       g.box(x+w*.5,1.38,z+d*.5,w*.65,.18,d*.50,p.trim);
       for(let j=0;j<Math.min(5,w);j++)g.box(x+.52+j,1.12,z-.018,.63,.069,.028,p.sign,3);
     }
   }
   if(c==='5'&&stage===3&&map[z][x-1]!=='5'&&map[z-1][x]!=='5'){
     let w=1,d=1;while(map[z][x+w]==='5')w++;while(map[z+d]?.[x]==='5')d++;
     if(w>1&&d>1){
       g.box(x+w*.50,2.42,z+d*.50,w*.94,.13,d*.94,p.str);
       const xx=x+w*.50,zz=z+d*.50;
       g.bar([xx,2.48,zz],[xx,3.21,zz],.19,p.trim,0,.11,7);
       g.bar([xx,3.24,zz],[xx,3.55,zz],.11,p.lamp,3,.045,7);
       for(const side of [-1,1]){
        g.bar([xx+side*w*.43,2.48,zz],[xx,3.21,zz],.035,p.str);
        g.bar([xx,3.21,zz],[xx,3.68,zz+side*.28],.016,p.sign,3);
       }
     }
   }
 }
 // District nameplates, maintenance grilles and cable bundles sit flush on collision surfaces.
 // Contrasting panels help orientation in peripheral vision, beyond uniform corridor tiles.
 for(let z=1;z<H-1;z++)for(let x=1;x<W-1;x++){
   const ch=map[z][x];if(!isWall(ch)||hash(x+13,z-9)<.85)continue;
   for(const [dx,dz,a] of [[0,-1,0],[1,0,Math.PI/2],[0,1,Math.PI],[-1,0,-Math.PI/2]]){
    const n=map[z+dz]?.[x+dx];if(!n||isWall(n))continue;
    const yy=stage===3?.86:1.06;
    g.set(x+.5+dx*.5,0,z+.5+dz*.5,a);
    g.box(0,yy,-.037,.53,.20,.055,black);g.box(0,yy+.10,-.071,.55,.012,.012,p.sign,3);
    // Simple graphic signage instead of a texture or proprietary font.
    for(let q=0;q<3;q++){const off=(q-1)*.14;g.bar([off-.042,yy-.037,-.071],[off+.042,yy+.037,-.071],.013,p.str,0);g.bar([off+.042,yy+.037,-.071],[off+.042,yy-.038,-.071],.013,p.str);}
    g.identity();break;
   }
 }
 // Original skyline: vent towers, antenna masts and thin industrial windows. Exterior inaccessible.
 for(let side=0;side<4;side++){const N=side%2?H:W;
  for(let j=-2;j<N+3;j+=2){const h=hash(j+19,side+56), h2=hash(j+7,side);
   const x=side===1?W+2+h2*3:side===3?-3-h2*3:j+.5, z=side===0?-3-h2*3:side===2?H+2+h2*3:j+.5;
   const y=2+h*4.2,w=1.0+1.5*h2,d=.9+1.2*h;
   g.box(x,y/2,z,w,y,d,col(p.trim,.75+h*.55),2);g.box(x,y+.18,z,w*.67,.35,d*.72,col(p.str,.52));
   if(h>.35){g.bar([x,y+.2,z],[x,y+.8+h,z],.044,p.str);g.box(x,y+.8+h,z,.07,.10,.07,p.sign,3);}
   for(let row=0;row<3;row+=low?2:1){const yy=y-.42-row*.46;if(yy<1.9)continue;
    if(side%2===0)g.box(x,yy,z+(side===0?1:-1)*(d*.5+.005),w*.68,.045,.018,p.lamp,3);
    else g.box(x+(side===3?1:-1)*(w*.5+.005),yy,z,.018,.045,d*.72,p.lamp,3);}
  }}
 // The distant city layer is eight inexpensive silhouettes per side, behind the
 // near skyline. Distinct stepped silhouettes and indus stacks create depth parallax.
 for(let side=0;side<4;side++){const N=side%2?H:W;
  for(let j=-1;j<N+1;j+=low?7:5){
    const a=hash(j+12,side+74),b=hash(j+2,side+34);
    const x=side===1?W+11+b*4:side===3?-11-b*4:j+1.4,z=side===0?-11-b*4:side===2?H+11+b*4:j+1.4;
    const h=4.5+a*5.8,w=1.9+b*1.8,d=2.2+a;
    const c=col(p.sky,1.35+a*.60);
    g.box(x,h*.5,z,w,h,d,c,2);g.box(x,h+.21,z,w*.64,.42,d*.75,col(c,1.3));
    if(a>.48){g.bar([x,h+.42,z],[x,h+1.17,z],.045,col(c,1.9));g.box(x,h+1.16,z,.066,.067,.066,p.sign,3);}
    for(let n=0;n<3;n+=low?2:1){
      const yy=h-.8-n*.63;
      if(side%2===0)g.box(x,yy,z+(side===0?1:-1)*(d*.5+.018),w*.56,.024,.02,col(p.str,.43),7);
      else g.box(x+(side===3?1:-1)*(w*.5+.018),yy,z,.02,.024,d*.56,col(p.str,.43),7);
    }
  }
 }
 // Static local lighting: distribute the colors of visible fixtures to nearby
 // open tiles, with falloff and simple wall stops. Baked once into vertex RGB.
 const gw=W+4,gh=H+4,field=new Float32Array(gw*gh*3);
 for(let z=0;z<H;z++)for(let x=0;x<W;x++){
   if(!isWall(map[z][x])||hash(x,z)<.55)continue;
   const color=hash(x,z)>.78?p.sign:p.lamp;
   for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
    const nx=x+dx,nz=z+dz;if(nx<0||nx>=W||nz<0||nz>=H||isWall(map[nz][nx]))continue;
    if(Math.abs(dx)>1&&isWall(map[z]?.[x+Math.sign(dx)]))continue;
    if(Math.abs(dz)>1&&isWall(map[z+Math.sign(dz)]?.[x]))continue;
    const power=.18/(1+dx*dx+dz*dz)*1.7,k=((nz+2)*gw+nx+2)*3;
    field[k]+=color[0]*power;field[k+1]+=color[1]*power;field[k+2]+=color[2]*power;
   }
 }
 for(const [lx,lz] of overhead){
   for(let z=Math.max(0,Math.floor(lz-2));z<=Math.min(H-1,Math.ceil(lz+2));z++)for(let x=Math.max(0,Math.floor(lx-2));x<=Math.min(W-1,Math.ceil(lx+2));x++){
    if(isWall(map[z][x]))continue;const d=(x+.5-lx)**2+(z+.5-lz)**2,k=((z+2)*gw+x+2)*3;
    const gain=.22/(1+d*.85);field[k]+=p.lamp[0]*gain;field[k+1]+=p.lamp[1]*gain;field[k+2]+=p.lamp[2]*gain;
   }
 }
 const sample=(x,z,c)=>field[((Math.max(0,Math.min(gh-1,z+2)))*gw+Math.max(0,Math.min(gw-1,x+2)))*3+c]||0;
 for(let i=0;i<g.n;i+=10){
   if(g.v[i+6]===3||g.v[i+6]>10.5)continue;
   const x=g.v[i]-.5,y=g.v[i+1],z=g.v[i+2]-.5,ix=Math.floor(x),iz=Math.floor(z),ax=x-ix,az=z-iz;
   const mx=Math.floor(g.v[i]),mz=Math.floor(g.v[i+2]),dx=g.v[i]-mx,dz=g.v[i+2]-mz;
   let oc=0;
   if(y<.26&&mx>=0&&mx<W&&mz>=0&&mz<H){
     if(isWall(map[mz]?.[mx-1]))oc=Math.max(oc,1-dx);
     if(isWall(map[mz]?.[mx+1]))oc=Math.max(oc,dx);
     if(isWall(map[mz-1]?.[mx]))oc=Math.max(oc,1-dz);
     if(isWall(map[mz+1]?.[mx]))oc=Math.max(oc,dz);
   }
   const lower=(.80+.20*Math.min(1,Math.max(0,y*1.55)))*(1-oc*.22),strength=1/(1+Math.max(0,y-.6)*.5);
   for(let c=0;c<3;c++){
    const pool=(sample(ix,iz,c)*(1-ax)+sample(ix+1,iz,c)*ax)*(1-az)+(sample(ix,iz+1,c)*(1-ax)+sample(ix+1,iz+1,c)*ax)*az;
    g.v[i+3+c]=g.v[i+3+c]*lower+Math.min(.27,pool)*strength;
   }
 }
 return g;
}
// Shared articulated keyframes. Every stance uses connected limb endpoints;
// cached 12-frame locomotion and 6-frame action poses keep the GPU draw count flat.
const profiles={
 shade:{s:.99,w:.131,r:.054,body:[.32,.24,.34],armor:[.63,.48,.63],eye:[1.35,.26,.64],leg:.49,stride:.24},
 warden:{s:1.19,w:.23,r:.080,body:[.23,.37,.43],armor:[.51,.68,.69],eye:aqua,leg:.49,stride:.17},
 brute:{s:1.24,w:.29,r:.112,body:[.40,.30,.22],armor:[.75,.47,.29],eye:gold,leg:.40,stride:.23},
 boss:{s:1.64,w:.25,r:.081,body:[.30,.24,.39],armor:[.73,.56,.83],eye:[1.28,.26,1.21],leg:.49,stride:.17}
};
const smooth=x=>x*x*(3-2*x);
const mix=(a,b,k)=>a+(b-a)*k;
const sat=x=>Math.max(0,Math.min(1,x));
function avatar(g,type,pose,anim,stage,mode,variant=''){
 const pr=profiles[type],phase=pose*T/12,progress=sat(pose/5),gait=anim==='walk'||anim==='alert',wind=anim==='charge'?smooth(progress):0,
   strike=anim==='attack'?Math.sin(progress*Math.PI*.94):0,recoil=anim==='hurt'?Math.sin(progress*Math.PI):0,
   recover=anim==='recover'?1-smooth(progress):0,death=anim==='dissolve'?smooth(progress):0;
 const brute=type==='brute',boss=type==='boss',shade=type==='shade',warden=type==='warden',alt=cos(phase),bob=gait?Math.abs(sin(phase))*.045:sin(phase)*.012;
 const hipY=pr.leg+bob-wind*.10-strike*.10-death*.36;
 const hipZ=.02+wind*.04+recoil*.08;
 const lean=.015+wind*.12-strike*.23+recoil*.20+recover*.06+death*.28;
 const tilt=(strike*.11+death*.21+recoil*.075)*-1;
 const w=pr.w,r=pr.r,body=pr.body,armor=pr.armor,inner=col(body,.63),optic=(mode&2)?white:wind>.1?gold:pr.eye;
 g.set(0,0,0,0,pr.s);
 const hipCenter=[0,hipY,hipZ],sternum=[tilt*.35,hipY+.29,hipZ+lean*.7],neck=[tilt,hipY+.43,hipZ+lean];
 g.crystal(...hipCenter,w*.78,.10,.095,armor,0,.785,4);
 g.bar(hipCenter,sternum,r*1.1,inner,0,r*.83,5);
 g.crystal(...sternum,w,.205,.145*(brute?1.4:1),body,0,.65,8);
 for(const k of [-1,1]){
  g.crystal(sternum[0]+k*w*.52,sternum[1]+.064,sternum[2]-.080,w*.47,.098,.057,armor,7,.76,5);
  g.bar([sternum[0]+k*w*.34,sternum[1]-.055,sternum[2]-.105],[sternum[0]+k*w*.72,sternum[1]-.016,sternum[2]-.057],r*.14,col(armor,1.17),7,r*.11,4);
 }
 g.bar([hipCenter[0]-.047,hipCenter[1]+.035,hipCenter[2]-.094],[hipCenter[0]+.047,hipCenter[1]+.035,hipCenter[2]-.094],.018,inner,7,.018,5);
 g.bar([sternum[0]-w*.55,sternum[1]+.035,sternum[2]-.08],[sternum[0]+w*.55,sternum[1]+.035,sternum[2]-.08],r*.55,armor);
 g.crystal(sternum[0],sternum[1]+.018,sternum[2]-.119,.047+wind*.042,.075+wind*.045,.044,optic,3,.78,4);
 const head=[neck[0]+tilt*.22,neck[1]+.12-death*.055,neck[2]-.045-death*.04];
 g.bar(sternum,neck,r*.47,inner);
 g.crystal(...head,w*(shade?.93:warden?.81:.76),brute?.125:.15,.134,armor,7,.79,6);
 for(const k of [-1,1]){
  g.crystal(head[0]+k*w*.60,head[1]-.035,head[2]-.02,.042+(brute?.02:0),.065,.057,body,7,.78,5);
  g.bar([head[0]+k*w*.23,head[1]+.10,head[2]-.07],[head[0]+k*w*.61,head[1]+.065,head[2]-.10],.016,armor,7,.013,5);
 }
 if(shade){g.bar([head[0]-.085,head[1]+.025,head[2]-.072],[head[0]-.016,head[1]-.017,head[2]-.136],.020,optic,3);
 g.bar([head[0]+.085,head[1]+.025,head[2]-.072],[head[0]+.016,head[1]-.017,head[2]-.136],.020,optic,3);}
 else {g.box(head[0],head[1]+.006,head[2]-.110,w*1.04,.035,.045,optic,3);g.box(head[0],head[1]-.051,head[2]-.104,w*.68,.042,.038,inner);}
 for(const k of [-1,1]){
   const fl=k*alt,stride=gait?pr.stride:0;
   const sole=[k*(w*.54+wind*.052+death*.13),.04+(gait?Math.max(0,k*sin(phase))*.10:0),fl*stride+wind*k*.085-strike*.07* Number(k===-1)+death*.12];
   const joint=[k*w*.41,hipY,hipZ];
   const knee=[mix(joint[0],sole[0],.5)+k*.023,mix(joint[1],sole[1],.49),mix(joint[2],sole[2],.50)-.055-wind*.078-strike*.06];
   g.bar(joint,knee,r,body,0,r*.75,5);g.crystal(...knee,r*.85,r*.84,r*.80,armor,0,.78,4);
   g.bar(knee,sole,r*.72,armor,7,r*.51,6);
   g.crystal(mix(knee[0],sole[0],.53),mix(knee[1],sole[1],.53),mix(knee[2],sole[2],.53)-r*.45,r*.78,.076,r*.36,body,7,.78,5);
   g.bevel(sole[0],sole[1]+.016,sole[2]-.052,r*1.46,.076,r*2.9,inner,7,.014);
   g.box(sole[0],sole[1]+.052,sole[2]-.074,r*1.18,.019,r*1.45,pr.eye,3);
   // Heavy Warden tower-armor, hunched Brute fists, thin Shade claws, spined Crown.
   const sh=[sternum[0]+k*w,sternum[1]+.09,sternum[2]+.012];
   const armOut=(wind*.24+strike*.12+death*.13);
   const elbow=[sh[0]+k*(r*.85+armOut*.54),sh[1]-.19+wind*.12+strike*.10-death*.03,sh[2]+fl*stride*.7-wind*.07-strike*.21];
   const palm=[elbow[0]+k*(.045+armOut*.66),elbow[1]-.18+wind*.36+strike*.15+recover*.04,elbow[2]+fl*stride*.5-wind*.15-strike*.28];
   g.crystal(...sh,r*(brute?1.6:warden?1.8:1.13),r*(warden?1.9:1.2),r*(brute?1.8:1.2),armor,7,.785,6);
   g.bar(sh,elbow,r*.82,body,0,r*.64,5);g.crystal(...elbow,r*.74,r*.74,r*.74,inner,0,.7,4);
   g.bar(elbow,palm,r*(brute?1.21:warden?1.0:.7),armor,0,r*(brute?1.20:.53),5);
   g.crystal(...palm,r*(brute?1.5:warden?1.05:.61),r*(brute?1.34:1.05),r*(brute?1.3:.72),body,0,.78,4);
   if(shade){for(let n=-1;n<=1;n++)g.bar([palm[0]+n*r*.45,palm[1],palm[2]],[palm[0]+n*r*.75,palm[1]-.095+strike*.08,palm[2]-.086],.013,optic,3,.003);}
   else{g.bar([palm[0]-.032,palm[1],palm[2]-.054],[palm[0]+.032,palm[1],palm[2]-.054],r*.29,optic,3);}
   // A distinct nonfunctional alien energy prop integrated into the arm silhouette.
   // Entirely decorative exterior geometry; no assembly or internal mechanisms.
   if(k===-1 && variant){
     const accent=variant==='needle'?[.63,1.24,.98]:variant==='burst'?[1.35,.49,.30]:[1.14,.33,1.30];
     const pp=[palm[0],palm[1]+.05,palm[2]-.08],front=[pp[0],pp[1]+.025,pp[2]-(variant==='needle'?.34:variant==='burst'?.21:.25)];
     const h=variant==='needle'?.066:variant==='burst'?.108:.093;
     g.bar([pp[0],pp[1]-.08,pp[2]+.035],pp,h*.69,inner,0,h*.78,5);
     g.bar(pp,front,h,armor,0,h*.75,6);
     g.crystal(...front,h*.94,h*.90,h*.70,accent,3,.78,5);
     if(variant==='burst'){for(const side of [-1,1])g.crystal(front[0]+side*.073,front[1],front[2]+.04,.038,.048,.035,accent,3,.7,4);}
     if(variant==='flare'){g.ring(front[0],front[1],front[2]-.024,.116,.105,.014,accent,3,phase,8);}
   }
   if(warden){g.box(sh[0]+k*.038,sh[1]+.036,sh[2]+.018,r*1.28,.24,r*2.4,body);g.box(sh[0]+k*.038,sh[1]+.040,sh[2]-.083,r*.88,.054,.015,optic,3);}
   if(boss||shade){g.bar([sh[0]*.65,sh[1],sh[2]+.07],[sh[0]+k*.08,sh[1]+(boss?.35:.20),sh[2]+.11+wind*.11],r*.70,armor,0,.003);}
   if(boss){g.bar([head[0]+k*.07,head[1]+.073,head[2]],[head[0]+k*.20,head[1]+.255,head[2]+.025],.043,armor,0,.004);
   g.bar([head[0]+k*.072,head[1]+.105,head[2]-.014],[head[0]+k*.15,head[1]+.219,head[2]-.003],.016,optic,3,.003);}
 }
 // Charge opens an actual chest iris; the attack passes through a distinct extended pose.
 if(wind>.02||strike>.05){
   const aperture=wind*.09+strike*.19;
   for(let j=0;j<5;j++){const a=j*T/5+phase*.2,x=sternum[0]+cos(a)*aperture,y=sternum[1]+sin(a)*aperture;
     g.crystal(x,y,sternum[2]-.195-.07*strike,.016,.029,.017,optic,3,a,4);}
 }
}
export function model(type,pose=0,mode=0,stage=1,anim='walk',tag=''){
 const g=new Mesh(4096), p=palette(stage,tag),step=pose*Math.PI/4, A=sin(step),C=cos(step);
 const [kind,variant='']=type.split(':');
 const hot=(mode&2)?white:(mode&4)?gold:red;
 if(profiles[kind]){
  avatar(g,kind,pose,anim,stage,mode,variant);
 }else if(kind==='carrier'){
  // Manta-like hovering transport entity. Alien cradle, not an aircraft schematic.
  const alerted=variant!=='patrol',drop=variant==='drop',depart=variant==='depart',swing=sin(pose*T/12),fold=drop?.26:depart?.18:0;
  const L=alerted?(pose%4<2?red:gold):p.lamp,outer=[.35,.46,.48],panel=[.59,.69,.71],joint=[.09,.14,.18];
  const coreY=.31;
  g.crystal(0,coreY,0,.43,.31,.77,outer,0,.65,6);
  g.crystal(0,.47,-.21,.32,.16,.42,panel,8,.78,5);
  g.crystal(0,.35,-.63,.30,.10,.16,joint,0,.78,4);
  g.box(0,.36,-.72,.39,.063,.065,L,3);
  g.bar([-.30,.37,-.41],[.30,.37,-.41],.032,p.lamp,3);
  g.crystal(0,.14,.15,.39,.13,.53,joint,0,.78,6);
  for(const k of [-1,1]){
    const root=[k*.33,.31,0],el=[k*.69,.34+fold+(.07*swing*k),.14],tip=[k*(1.02-fold),.41+fold+(.16*swing*k),.57];
    g.bar(root,el,.205,outer,0,.13,5);
    g.crystal(...el,.29,.11,.34,panel,0,.78,5);
    g.bar(el,tip,.12,outer,0,.028,5);
    // Luminous rib markings and glowing crest at the outer edge.
    g.bar([root[0],root[1]+.105,root[2]-.035],[el[0],el[1]+.095,el[2]-.025],.023,p.lamp,3);
    g.bar([el[0],el[1]+.06,el[2]+.03],[tip[0],tip[1],tip[2]-.015],.028,L,3,.009);
    g.bar([root[0],root[1]-.025,root[2]-.20],[el[0],el[1]-.025,el[2]-.21],.021,L,3,.008);
    g.crystal(k*.42,.13,.27,.18,.10,.27,drop?L:outer,drop?3:0,.78,5);
    const doorCenter=[k*(drop?.43:.17),drop?.065:.10,.22];
    g.box(doorCenter[0],doorCenter[1],doorCenter[2],.30,.075,.47,panel,7);
    g.box(doorCenter[0],doorCenter[1]-.047,doorCenter[2],.22,.014,.37,L,3);
    g.bar([k*.2,.47,.32],[k*.39,.66+fold,.59],.042,outer,0,.007);
  }
  g.crystal(0,.61,.04,.105,.14,.12,L,3,pose*.24,5);
  if(drop){
    // Open glowing transport crèche. An animated ring and descending light shards.
    g.ring(0,.025,.20,.25,.12,.021,L,3,step,10,.12);
    for(let j=0;j<5;j++){const a=j*T/5+step*.4;g.crystal(cos(a)*.16,-.11-swing*.05,.18+sin(a)*.16,.022,.13,.022,L,3,a,4);}
  }
 }else if(kind==='carrierGround'){
  const alarm=variant!=='patrol',drop=variant==='drop',c=alarm?gold:p.lamp;
  // Soft shadow rendered with alpha on the existing ground; two low-poly concentric rings.
  for(let j=0;j<12;j++){const a=j*T/12,b=(j+1)*T/12;g.face([0,.011,0],[cos(a)*.62,.011,sin(a)*.45],[cos(b)*.62,.011,sin(b)*.45],null,[.025,.034,.045],9);
   g.face([cos(a)*.62,.011,sin(a)*.45],[cos(b)*.62,.011,sin(b)*.45],[cos(b)*1.22,.011,sin(b)*.90],[cos(a)*1.22,.011,sin(a)*.9],[.05,.07,.08],10);}
  if(alarm){for(let j=0;j<12;j++){const a=j*T/12+step*.18,b=a+T/24, r=drop?.88:.70;
     g.bar([cos(a)*r,.028,sin(a)*r],[cos(b)*r,.028,sin(b)*r],drop?.022:.010,c,3);}}
 }else if(kind==='anomalyFX'){
  // Unstable spatial rift: luminous arcs, suspended flecks, dark interior.
  for(let j=0;j<12;j++){const a=j*T/12+step*.25,b=a+T/20,rad=.32+.05*sin(a*3+step);
   g.bar([cos(a)*rad,.68+sin(a)*rad,0],[cos(b)*rad,.68+sin(b)*rad,.045*sin(a*2)],.019,p.sign,3,.012);}
  for(let j=0;j<5;j++){const a=j*T/5+step;g.crystal(cos(a)*.19,.68+sin(a)*.20,sin(a*2)*.14,.023,.060,.024,p.sign,3,a,4);}
 }else if(kind==='warningFX'){
  // Visual warning only, matching the simulation's already-defined burst footprint.
  const radius=.81;
  for(let j=0;j<12;j++){const a=j*T/12+step*.17,b=a+T/18;
    g.bar([cos(a)*radius,.020,sin(a)*radius],[cos(b)*radius,.020,sin(b)*radius],.011+(pose/7)*.013,gold,3,.012);}
 }else if(kind==='carrierBeam'){
   for(let j=0;j<6;j++){const a=j*T/6+step*.20;g.bar([cos(a)*.54,.05,sin(a)*.54],[cos(a)*.23,1.1,sin(a)*.23],.010,p.lamp,3,.006);}
   for(let j=0;j<3;j++){const yy=.12+(j*.32+pose*.09)%1.0,r=.51-.22*yy;for(let k=0;k<6;k++){
    const a=k*T/6+step*.20,b=a+T/10;g.bar([cos(a)*r,yy,sin(a)*r],[cos(b)*r,yy,sin(b)*r],.010,gold,3,.010);}}
 }else if(kind==='drone'){
  const progress=sat(pose/5),wind=anim==='charge'?smooth(progress):0,strike=anim==='attack'?Math.sin(progress*Math.PI):0,
       hurt=anim==='hurt'?Math.sin(progress*Math.PI):0,death=anim==='dissolve'?smooth(progress):0;
  const hover=.73+.045*sin(pose*T/12)-death*.57,forward=wind*.09-strike*.14;
  g.crystal(0,hover,forward,.19,.14,.19,steel,0,.78,5);g.crystal(0,hover+.067,forward,.128,.105,.131,[.43,.59,.65],0,.78,4);
  g.box(0,hover+.009,forward-.15,.16,.050,.065,hot,3);
  if(variant){const c=variant==='needle'?aqua:variant==='burst'?gold:[1.14,.33,1.30];g.crystal(0,hover-.09,forward-.17,.08,.06,.13,c,3,.7,5);g.box(0,hover-.09,forward-.03,.146,.063,.18,steel);}
  for(let j=0;j<4;j++){const a=j*T/4+.78, x=(.26+.09*wind)*cos(a),z=(.26+.09*wind)*sin(a)+forward;
   const dy=.03*hurt*(j%2?1:-1)-death*.11;
   g.bar([x*.25,hover,forward],[x,hover+dy,z],.037,steel);
   g.crystal(x,hover+dy,z,.093,.039,.093,black,0,a,5);
   for(let k=0;k<2;k++){const aa=k*Math.PI+a+step*1.7;
   g.bar([x-.13*cos(aa),hover+dy+.040,z-.13*sin(aa)],[x+.13*cos(aa),hover+dy+.040,z+.13*sin(aa)],.016,p.sign,3);}
   g.crystal(x,hover+dy-.045,z,.041,.067+(wind+strike)*.065,.041,aqua,3,a,4);
  }
  if(wind>.05||strike>.05)g.ring(0,hover,forward-.14,.14+wind*.075,.12+strike*.07,.011,hot,3,step,8);
 }else if(type==='ammo'||type.indexOf('weapon:')===0){
  // Readable collectible silhouettes on illuminated stands.
  // These are nonfunctional stylized sci-fi exterior shells, never internal mechanisms.
  const id=type.slice(7),ammo=type==='ammo',compact=id==='pistol',scatter=id==='scattergun',carbine=id==='carbine',
        accent=ammo?gold:compact?aqua:scatter?[1.22,.49,.16]:carbine?[.71,.38,1.35]:lime;
  const h=.47+.022*sin(pose*T/8),shell=[.43,.50,.55],shade=[.17,.23,.30];
  g.box(0,.065,0,.53,.13,.42,black);g.box(0,.135,0,.48,.053,.37,steel);
  for(const k of [-1,1]){g.box(k*.245,.13,0,.018,.035,.34,accent,3);g.box(0,.13,k*.185,.48,.035,.015,accent,3);}
  if(ammo){
   g.box(0,.33+.014*sin(step),0,.35,.25,.24,shell);g.box(0,.456,0,.36,.035,.25,shade);
   for(let j=0;j<3;j++)g.box(-.108+j*.108,.32,-.125,.062,.142,.016,accent,3);
   g.box(0,.405,-.127,.31,.02,.016,[.90,.83,.54]);
  }else {
   const len=compact?.35:scatter?.63:carbine?.70:.38, tall=compact?.105:scatter?.14:.12;
   const lx=-len*.5,rx=len*.5;
   g.box(0,h,0,len,tall,.092,shell);g.box(lx+.06,h+.019,0,.11,tall+.042,.103,shade);
   if(compact){
    g.bar([lx+.11,h-.035,0],[lx+.048,h-.205,0],.068,shade,0,.053,4);
    g.box(-.037,h+.07,0,.23,.046,.100,shade);
   }else{
    g.bar([lx+.22,h-.028,0],[lx+.159,h-.182,0],.056,shade,0,.039,4);
    g.bar([lx-.080,h+.001,0],[lx+.055,h-.061,0],.052,shell,0,.061,4);
    g.box(rx-.16,h+.024,0,.23,tall+.045,.126,shade);
    if(scatter){g.box(rx-.145,h-.054,0,.30,.055,.14,shade);g.bar([rx-.08,h+.084,-.033],[rx+.04,h+.042,-.033],.025,accent,3);}
    if(carbine){g.box(0,h+.084,0,.19,.034,.085,shell);g.box(.03,h+.114,0,.09,.039,.070,shade);g.box(.03,h+.12,-.039,.050,.022,.012,accent,3);}
   }
   g.box(rx-.035,h,0,.073,tall*1.1,.118,shade);
   for(let k of [-1,1])g.box(0,h+.012,k*.052,len*.64,.025,.013,accent,3);
   g.crystal(rx+.015,h,0,.025,.045,.048,accent,3,.785,4);
  }
 }else if(type.slice(0,7)==='pulseFX'){
  // Energy disturbance: an abstract shard of refracted light, no physical projectile parts.
  const id=type.slice(8),accent=id==='scattergun'?[1.3,.51,.23]:id==='carbine'?[.78,.40,1.4]:id==='pistol'?[.32,1.31,.95]:aqua;
  const k=1-pose/8,rad=id==='scattergun'?.095:.045,length=id==='scattergun'?.27:id==='carbine'?.58:.39;
  g.crystal(0,0,0,rad*k,rad*k,length,accent,3,.78,4);
  for(let j=0;j<3;j++){
   const a=j*T/3+pose*.6;g.bar([cos(a)*.052,sin(a)*.052,.23],[cos(a)*.016,sin(a)*.016,-.52],.009,white,3,.002);
  }
 }else if(kind==='waveFX'||type==='impactFX'||type==='deathFX'){
  const t=pose/7;
  if(kind==='waveFX'){
   const rad=.075+t*.56;
   if(variant==='needle'){
      g.crystal(0,0,0,.036,.036,.27,[.78,1.21,.88],3,.78,4);
      g.crystal(0,0,.21,.024,.024,.13,aqua,3,.78,4);
   }else if(variant==='burst'){
      for(let k=-1;k<=1;k++)g.crystal(k*(.05+t*.07),0,-Math.abs(k)*.06,.047,.044,.15,gold,3,.78,4);
   }else if(variant==='flare'){
      g.crystal(0,0,0,.093,.093,.15,[1.1,.20,1.28],3,step,6);
      g.ring(0,0,.04,rad*.61,rad*.61,.013,gold,3,step,10);
   }else{
      g.ring(0,.0,0,rad,rad,.009+.013*(1-t),gold,3,t*.9,12);
      g.ring(0,.0,0,rad*.75,rad*.75,.009,aqua,3,-t,10,0,Math.PI*1.67);
   }
  }else{
   for(let j=0;j<7;j++){const a=j*T/7,jitter=.7+hash(j,stage)*.65,d=(.04+t*.48)*jitter;
    const x=cos(a)*d,y=sin(a)*d*.61,z=sin(a*2.)*d*.88,r=.028*(1-t)+.007;
    g.crystal(x,y,z,r*.55,r*1.6,r,type==='deathFX'?p.sign:aqua,3,a,4);}
  }
 }else if(type==='core'||type==='beacon'||type==='generator'){
  const enabled=!!(mode&1),c=enabled?lime:p.sign;
  g.bevel(0,.07,0,.48,.14,.48,black,7,.04);g.bevel(0,.17,0,.39,.08,.39,p.str,7,.028);g.bar([0,.12,0],[0,.22,0],.14,p.trim,7,.14,8);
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
  g.bevel(0,.55,-.01,.41,.32,.15,p.trim,7,.03);g.bevel(0,.56,-.090,.326,.23,.022,black,8,.01);
  // Small command-line and status graphic independent of screen language.
  for(let i=0;i<3;i++)g.box(-.085+(.085-i*.015),.615-i*.048,-.093,.170-i*.031,.019,.012,c,3);
  g.box(-.12,.56,-.093,.019,.11,.012,c,3);g.bevel(0,.415,-.086,.34,.049,.16,p.str,7,.012);
  for(const side of [-1,1])g.box(side*.116,.427,-.13,.029,.015,.026,c,3);
  for(let j=0;j<3;j++)g.box(-.057+j*.055,.442,-.14,.035,.012,.029,black,7);
 }else if(type==='crate'||type==='loot'){
  const c=(mode&1)?p.trim:p.sign;g.bevel(0,.21,0,.46,.38,.40,p.str,2,.036);g.bevel(0,.42,0,.49,.06,.43,black,7,.026);
  for(const k of [-1,1]){g.box(k*.14,.237,0,.044,.41,.42,p.trim,7);g.box(k*.14,.29,-.224,.067,.11,.021,black,7);g.box(k*.14,.32,-.236,.038,.026,.015,p.str,7);}
  g.box(0,.30,-.218,.16,.04,.018,c,3);g.box(0,.145,-.202,.26,.052,.014,black,7);g.box(0,.145,-.216,.17,.025,.012,p.str,7);
 }else if(type==='hazard'){
  for(let j=0;j<8;j++){const a=j*T/8, x=.24*cos(a),z=.24*sin(a);g.box(x,.035,z,.09,.045,.09,red,3);}
  g.crystal(0,.17+.025*A,0,.13,.20,.13,p.sign,3,step*.25,4);
 }else if(type==='med'){
  g.bevel(0,.18,0,.32,.19,.24,steel,7,.022);g.box(0,.278,0,.13,.01,.034,lime,3);g.box(0,.28,0,.034,.012,.13,lime,3);
  g.box(0,.18,-.122,.14,.043,.012,lime,3);g.box(0,.18,-.124,.046,.13,.012,lime,3);
 }else if(type==='objective'){
  // Tiny open signal chevrons float above the real object. Depth-tested, never through walls.
  for(const k of [-1,1]){g.bar([k*.095,.105,0],[0,0,0],.017,gold,3);g.bar([k*.068,.145,0],[0,.075,0],.009,white,3);}
 }else{
  g.crystal(0,.32,0,.12,.22,.12,type==='cell'?gold:p.lamp,3,step*.25,4);
  g.box(0,.12,0,.18,.06,.18,steel);g.box(0,.51,0,.15,.04,.15,steel);
 }
 return g;
}

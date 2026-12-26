/* NEON VEIL • phosphor renderer. Geometry -> small RGBA/depth FBO -> glyph screen.
   The atlas is an original hand-pixelled ramp, not a font or a downloaded texture.
   No per-glyph JS work. World sectors and model poses persist in GPU buffers. */
import {Renderer as SoftwareRenderer} from './render-fallback.js?v=0.6.0';
import {world,model,palette} from './render-mesh.js?v=0.6.0';
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),Q=['low','medium','high'];
const VSC=`attribute vec3 aPos,aColor;attribute float aMat;
 uniform vec4 uObj;uniform float uAngle;uniform vec4 uCam;uniform vec4 uView;uniform float uPitch;uniform float uDissolve;
 varying vec3 vCol,vPos;varying float vMat,vDepth,vFlash;varying float vDiscard;
 void main(){float c=cos(uAngle),s=sin(uAngle);vec2 pt=vec2(c*aPos.x-s*aPos.z,s*aPos.x+c*aPos.z)*uObj.w+uObj.xz;
 vec3 w=vec3(pt.x,aPos.y*uObj.w+uObj.y,pt.y);vec2 dd=pt-uCam.xz;
 float zz=dot(dd,uView.xy),xx=dot(dd,vec2(-uView.y,uView.x)),yy=w.y-uCam.y;
 float cp=cos(uPitch),sp=sin(uPitch);vec3 eye=vec3(xx,yy*cp-zz*sp,zz*cp+yy*sp);
 gl_Position=vec4(eye.x*uView.z,eye.y*uView.w,1.00117*eye.z-.07004,eye.z);
 vMat=aMat;vCol=aColor;vPos=w;vDepth=max(0.,eye.z);vFlash=uCam.w;vDiscard=uDissolve;}`;
const FSC=`precision mediump float;varying vec3 vCol,vPos;varying float vMat,vDepth,vFlash;varying float vDiscard;uniform vec3 uFog,uGlow;uniform float uTime;
 void main(){vec3 col=vCol;
 if(vDiscard>.001){
  vec3 q=fract(floor(vPos*29.0)*vec3(.316,.611,.819));
  float threshold=fract(q.x+q.y+q.z);
  if(threshold<vDiscard)discard;
  col=mix(col,uGlow,(1.-smoothstep(vDiscard,vDiscard+.19,threshold))*.78);
 }
 // Denser mist at ground level, softer city silhouettes above the horizon.
 float floorFog=1.-smoothstep(.0,3.5,vPos.y);
 float fade=1./(1.+vDepth*.038+vDepth*vDepth*(.0038+.0020*floorFog));
 if(vMat>8.5){
    gl_FragColor=vec4(mix(uFog,col,fade),vMat<9.5?.28:.12);return;
 }
 if(vMat>.5&&vMat<1.5){vec2 uv=fract(vPos.xz);float d=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
 float seam=smoothstep(.010,.032,d); col*=mix(.30,1.,seam);
 vec2 grain=floor(vPos.xz*33.);
 float pat=fract(grain.x*.618+grain.y*.371);
 float large=fract(floor(vPos.x*2.2)*.831+floor(vPos.z*3.1)*.352);
 col*=.87+.15*pat+.04*large;
 float skid=1.-smoothstep(.018,.071,abs(uv.x-.22-uv.y*.018));
 col*=1.-.12*skid;
 // Broad mineral sheen, stronger where baked local fixtures illuminate the tiles.
 float grazing=clamp(vDepth*.12,0.,1.);
 float wet=step(.61,fract(vPos.x*.27+vPos.z*.192));
 col+=col*wet*grazing*(.09+.14*pat);
 float line=1.-smoothstep(.012,.032,abs(uv.x-.18));float guide=step(.54,fract(vPos.z*.25));col+=uGlow*(line*guide*.11);
 }else if(vMat>1.5&&vMat<2.5){float s=fract(vPos.y*3.); col*=.80+.20*smoothstep(.00,.065,s);
  float stipple=fract(floor(vPos.x*31.)*.38+floor(vPos.y*47.)*.17+floor(vPos.z*31.)*.61);
  float weather=fract(floor(vPos.x*5.)*.392+floor(vPos.z*5.)*.688);
  float grime=1.-smoothstep(.04,.35,vPos.y);
  col*=.89+.13*stipple-.17*grime;
  col=mix(col,col*vec3(1.15,.86,.68),weather*.14*grime);
 }else if(vMat>7.5){
  // Glazing: a narrow moving horizontal sheen over a dark glass surface.
  float glint=.12*smoothstep(.91,.99,fract(vPos.y*4.+vPos.x*.07));
  float camShift=clamp(vDepth*.035,0.,.20);
  col=col*(.92+camShift)+uGlow*glint;
 }else if(vMat>6.5){
  // Machined edges and railway tops.
  float grain=fract((vPos.x+vPos.z)*50.);
  col*=1.03+.10*grain;col+=col*.18;
 }else if(vMat>5.5){float stagger=step(.5,fract(vPos.x*3.));
 float slat=step(.69,fract(vPos.z*6.+stagger*.5));col*=.68+.33*slat;
 }else if(vMat>4.5){float ripple=.5+.5*sin(vPos.x*14.+vPos.z*6.+uTime*2.2);col=mix(col,uGlow,.065+ripple*.22);}
 if(vMat>2.5&&vMat<3.5){col*=1.10;fade=max(.60,fade);} else{col+=vec3(.20,.56,.54)*vFlash/(1.+.45*vDepth*vDepth);}
 gl_FragColor=vec4(mix(uFog,col,fade),1.);}`;
const VP=`attribute vec2 aQuad;varying vec2 vUV;void main(){gl_Position=vec4(aQuad,0.,1.);vUV=.5+.5*aQuad;}`;
const FP=`precision mediump float;varying vec2 vUV;uniform sampler2D uScene,uAtlas;
 uniform vec2 uGrid;uniform vec3 uFog,uSky;uniform vec4 uFX;uniform float uAspect,uStage;
 float lum(vec3 c){return dot(c,vec3(.263,.611,.126));}
 vec3 sky(vec2 uv){
 float h=clamp((uv.y-uFX.z)*1.65,0.,1.);
 float az=fract((uv.x-.5)/(max(uAspect,.8)*1.95)+uFX.w+.5)-.5;
 float arc=abs(az);
 float haze=1.-smoothstep(0.,.37,abs(uv.y-uFX.z-.052));
 float band=1.-smoothstep(.028,.30,arc);
 vec3 dusk=mix(uFog*1.21,uSky,h);
 if(uStage>2.5){
   // Dawn in the rooftop sector; the low sun is world-aligned, not glued to the screen.
   float deltaY=uv.y-uFX.z-.123;
   float r=length(vec2(az*4.9,deltaY));
   float halo=1.-smoothstep(.035,.19,r);
   float disc=1.-smoothstep(.037,.043,r);
   dusk+=vec3(.47,.22,.10)*halo+vec3(.86,.61,.32)*disc+vec3(.18,.075,.043)*haze*band;
 }else if(uStage<1.5){
   // A pale moon through the cold urban haze.
   float d=length(vec2(az*4.9,uv.y-uFX.z-.255));
   float halo=1.-smoothstep(.029,.10,d),disc=1.-smoothstep(.025,.030,d);
   dusk+=vec3(.078,.17,.20)*halo+vec3(.38,.53,.57)*disc;
 }
 return dusk+uFog*(haze*.25+band*haze*.18);}
 vec3 scene(vec2 uv){vec4 tex=texture2D(uScene,uv);return mix(sky(uv),tex.rgb,tex.a);}
 void main(){vec2 uv=vUV;vec2 cell=uv*uGrid,unit=1./uGrid,mid=(floor(cell)+.5)*unit;
 vec3 base=scene(mid),fine=scene(uv);float L=lum(base);
 // Fixed atlas ramp and sub-cell shading retain model contours, even on narrow phone screens.
 float idx=clamp(floor(pow(max(0.,L),.70)*14.8),0.,14.);
 vec2 sub=fract(cell);vec2 maskUV=vec2((idx+(floor(sub.x*6.)+.5)/6.)/16.,(floor(sub.y*8.)+.5)/8.);
 float ink=texture2D(uAtlas,maskUV).r;
 float distanceToCenter=dot((uv-.5)*vec2(.78,1.),(uv-.5)*vec2(.78,1.));
 vec3 paint=mix(base,fine,.60)*(.80+ink*.60)+ink*.048*smoothstep(.038,.42,L);
 paint+=.38*paint*(1.-clamp(paint,0.,1.));
 float edge=smoothstep(.035,.20,abs(L-lum(fine)));
 paint+=ink*edge*base*.37;
 paint*=1.-.47*distanceToCenter;
 float pulse=uFX.x;if(pulse>.001){float d=length((uv-.5)*vec2(uAspect,1.));float ring=1.-smoothstep(.003,.011,abs(d-(1.-pulse)*.50));paint+=vec3(.16,.63,.60)*ring*pulse;}
 paint+=vec3(.52,.03,.10)*uFX.y*smoothstep(.04,.43,distanceToCenter);
 gl_FragColor=vec4(paint,1.);}`;
const glyphs=[
 ['00000','00000','00000','00000','00000','00000','00000'],
 ['00000','00000','00000','00000','00000','00100','00000'],
 ['00000','00100','00000','00000','00000','00100','00000'],
 ['00000','00000','00000','01110','00000','00000','00000'],
 ['00000','00000','00100','01000','00100','00000','00000'],
 ['00000','00100','00100','01110','00100','00100','00000'],
 ['00000','00000','01110','00000','01110','00000','00000'],
 ['00000','00100','01010','10001','01010','00100','00000'],
 ['10001','01010','00100','01110','00100','01010','10001'],
 ['01110','10001','10001','10001','10001','10001','01110'],
 ['01010','01010','11111','01010','11111','01010','01010'],
 ['11001','11010','00110','01100','01011','10011','00011'],
 ['11111','10001','10101','10101','10101','10001','11111'],
 ['01110','11011','11011','11011','11011','11011','01110'],
 ['11111','11011','11111','11011','11111','11011','11111']
];
function atlas(gl){const W=96,H=8,a=new Uint8Array(W*H);
 for(let i=0;i<glyphs.length;i++)for(let y=0;y<7;y++)for(let x=0;x<5;x++)
 a[(7-y)*W+i*6+x]=glyphs[i][y].charAt(x)==='1'?255:0;
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);params(gl,gl.NEAREST);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,W,H,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,a);return t;}
function params(gl,k){for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,k);
 for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);}
function program(gl,vs,fs,attributes,uni){
 const sh=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const p=gl.createProgram(),v=sh(gl.VERTEX_SHADER,vs),f=sh(gl.FRAGMENT_SHADER,fs);
 gl.attachShader(p,v);gl.attachShader(p,f);attributes.forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const u={};uni.split(' ').forEach(k=>u[k]=gl.getUniformLocation(p,k));return {p,u};}
function makeBuf(gl,arr){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);return {b,n:arr.length/7};}
function sectors(gl,map,stage){
 const mesh=world(map,stage),groups=new Map(),v=mesh.v,d=5;
 for(let i=0;i<mesh.n;i+=21){const x=Math.floor((v[i]+v[i+7]+v[i+14])/(3*d)),z=Math.floor((v[i+2]+v[i+9]+v[i+16])/(3*d));const key=x+':'+z;
 let group=groups.get(key);if(!group){group={x:(x+.5)*d,z:(z+.5)*d,v:[]};groups.set(key,group);}
 for(let j=0;j<21;j++)group.v.push(v[i+j]);}
 const result=[];groups.forEach(g=>{const buf=makeBuf(gl,new Float32Array(g.v));buf.x=g.x;buf.z=g.z;result.push(buf);});return result;
}
const dims=canvas=>{const r=canvas.getBoundingClientRect();return [Math.max(1,Math.round(r.width)),Math.max(1,Math.round(r.height))];};
export class Renderer{
 constructor(canvas){
 this.canvas=canvas;this.quality='auto';this.level=1;this.stats={backend:'',quality:'medium',fps:0,drawCalls:0};this.frames=0;this.elapsed=0;this.slow=0;this.fast=0;this.clock=0;
 const a={alpha:false,antialias:false,stencil:false,depth:true,preserveDrawingBuffer:false,powerPreference:'high-performance'};
 try{this.gl=canvas.getContext('webgl',a)||canvas.getContext('experimental-webgl',a);if(!this.gl)throw Error('WebGL unavailable');this.init();}catch(e){this.fallback(e);return;}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=true;});canvas.addEventListener('webglcontextrestored',()=>{try{this.lost=false;this.init();}catch(e){this.fallback(e);}});
 }
 fallback(e){let cv=this.canvas;if(this.gl){const other=document.createElement('canvas');other.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';cv.parentNode.insertBefore(other,cv.nextSibling);cv=other;}
 this.soft=new SoftwareRenderer(cv);this.gl=null;this.stats.backend='Canvas 2D';this.stats.quality='low';this.stats.drawCalls=0;this.stats.fallbackReason=String(e&&e.message||e);}
 init(){const gl=this.gl;this.sc=program(gl,VSC,FSC,['aPos','aColor','aMat'],'uObj uAngle uCam uView uPitch uDissolve uFog uGlow uTime');
 this.pp=program(gl,VP,FP,['aQuad'],'uScene uAtlas uGrid uFog uSky uFX uAspect uStage');
 this.fb=gl.createFramebuffer();this.rb=gl.createRenderbuffer();this.target=gl.createTexture();this.at=atlas(gl);
 this.quad=makeBuf(gl,new Float32Array([-1,-1,3,-1,-1,3]));this.cache=new Map();this.sections=[];this.sig=null;this.width=0;this.height=0;this.stats.backend='WebGL 1';this.resize();}
 setQuality(q){const target=String(q||'auto').toLowerCase();this.quality=Q.includes(target)?target:'auto';this.level=this.quality==='auto'?1:Q.indexOf(this.quality);
 this.fast=this.slow=0;if(this.soft && this.soft.setQuality)this.soft.setQuality(this.quality);this.resize();}
 resize(){if(this.soft){this.soft.resize();return;}if(!this.gl||this.lost)return;
 const [w,h]=dims(this.canvas),l=this.level,caps=[720,960,1280],maxH=[460,620,800],scale=Math.min(1,caps[l]/w,maxH[l]/h);
 const W=Math.max(2,Math.round(w*scale)),H=Math.max(2,Math.round(h*scale));
 if(W===this.width&&H===this.height&&this._l===l)return;this.width=W;this.height=H;this._l=l;
 this.canvas.width=W;this.canvas.height=H;this.cols=Math.max(32,Math.round(W/[6.9,6.2,5.9][l]));this.rows=Math.max(20,Math.round(H/[9.5,9.0,8.8][l]));
 this.tw=this.cols*[2,3,3][l];this.th=this.rows*[3,4,4][l];this.stats.quality=Q[l];this.stats.internal=this.tw+'×'+this.th;this.stats.output=W+'×'+H;
 const gl=this.gl;gl.bindTexture(gl.TEXTURE_2D,this.target);params(gl,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,this.tw,this.th,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.bindRenderbuffer(gl.RENDERBUFFER,this.rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,this.tw,this.th);
 gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.target,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,this.rb);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete framebuffer');gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
 collect(dt){if(dt>0&&dt<.3){this.elapsed+=dt;this.frames++;}if(this.elapsed>1.15){const fps=this.frames/this.elapsed;this.stats.fps=Math.round(fps);this.frames=this.elapsed=0;
 if(this.quality==='auto'&&!this.soft){this.slow=fps<34?this.slow+1:0;this.fast=fps>57?this.fast+1:0;
 if(this.slow>=2&&this.level>0){this.level--;this.fast=this.slow=0;this.resize();}else if(this.fast>=15&&this.level<1){this.level++;this.fast=this.slow=0;this.resize();}}}}
 bind(b){const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,b.b);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,12);gl.vertexAttribPointer(2,1,gl.FLOAT,false,28,24);gl.drawArrays(gl.TRIANGLES,0,b.n);this.calls++;}
 prop(type,pose,mode,stage,x,y,z,yaw,scale=1,anim='walk',dissolve=0){const key=[type,pose,mode,stage,anim].join('|');let rec=this.cache.get(key);if(!rec){
 // Bounded LRU, at most 192 small pose/prop buffers (~8 MB even at largest pose).
 if(this.cache.size>=192){const oldest=this.cache.keys().next().value;this.gl.deleteBuffer(this.cache.get(oldest).b);this.cache.delete(oldest);}
 const m=model(type,pose,mode,stage,anim);rec=makeBuf(this.gl,m.v.subarray(0,m.n));
 }else this.cache.delete(key);this.cache.set(key,rec);
 const g=this.gl,u=this.sc.u;g.uniform4f(u.uObj,x,y,z,scale);g.uniform1f(u.uAngle,yaw);g.uniform1f(u.uDissolve,dissolve);this.bind(rec);}
 draw(st,dt=1/60){this.collect(dt);if(this.soft){this.soft.draw(st,dt);this.stats.quality=this.soft.quality+(this.soft.resScale<.99?' · adaptive':'');this.stats.internal=this.soft.canvas.width+'×'+this.soft.canvas.height;return;}if(this.lost||!st||!st.player||!st.map)return;
 const gl=this.gl,p=st.player,stage=st.stage||1,theme=palette(stage),t=st.time||0,aspect=this.width/this.height, pitch=clamp(p.pitch||0,-.9,.9);
 this.clock+=Math.min(.1,dt||0);if(this.clock>=(this.check||0)||this.map!==st.map||this.revision!==st.mapRevision){this.revision=st.mapRevision;this.check=this.clock+.24;this.map=st.map;
 // Gates have their own model. Opening one must not rebuild an entire district.
 const sig=stage+':'+st.map.join('/').replace(/D/g,'.');if(sig!==this.sig){this.sig=sig;this.sections.forEach(b=>gl.deleteBuffer(b.b));this.sections=sectors(gl,st.map.map(r=>r.replace(/D/g,'.')),stage);
 if(this.stage!==stage){this.cache.forEach(b=>gl.deleteBuffer(b.b));this.cache.clear();this.stage=stage;}}}
 const ca=Math.cos(p.angle),sa=Math.sin(p.angle),fx=clamp((p.flash||0)/.24,0,1),hit=clamp((p.hit||0)/.55,0,1),bob=Math.sin(t*10.2)*(p.moving||0)*.012;
 const focal=1.55,xf=focal/aspect,eye=.67+bob;
 gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.viewport(0,0,this.tw,this.th);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.useProgram(this.sc.p);let u=this.sc.u;gl.uniform4f(u.uCam,p.x,eye,p.y,fx);gl.uniform4f(u.uView,ca,sa,xf,focal);gl.uniform1f(u.uPitch,pitch);gl.uniform3fv(u.uFog,theme.fog);gl.uniform3fv(u.uGlow,theme.lamp);gl.uniform1f(u.uTime,t%2048);
 gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.enableVertexAttribArray(2);gl.uniform4f(u.uObj,0,0,0,1);gl.uniform1f(u.uAngle,0);gl.uniform1f(u.uDissolve,0);gl.depthRange(.012,1);this.calls=0;
 const slope=(1/xf)*1.15+.20;
 for(const b of this.sections){const dx=b.x-p.x,dz=b.z-p.y,front=dx*ca+dz*sa,side=dz*ca-dx*sa;
 if(front< -4.5||front>38||Math.abs(side)>Math.max(0,front)*slope+5.8)continue;this.bind(b);}
 for(const e of st.entities||[]){const opening=e.type==='door'&&e.alive===false&&Number.isFinite(e.openedAt)&&t>=e.openedAt&&t-e.openedAt<.55;const dying=e.anim==='dissolve'&&(e.dissolve||0)<1;if((e.alive===false&&!opening&&!dying)||!e.type)continue;const dx=e.x-p.x,dz=e.y-p.y,dep=dx*ca+dz*sa;
 const carrier=e.type==='carrier';if(dep<(carrier?-1.8:-.85)||dep>30||Math.abs(dz*ca-dx*sa)>Math.max(0,dep)*slope+(carrier?2.1:.86))continue;
 const type=e.type,modelId=carrier?'carrier:'+(e.flightState||'patrol'):type==='weapon'?'weapon:'+(e.weaponId||'pulse'):e.weaponVariant?type+':'+e.weaponVariant:type,foe=['shade','warden','brute','boss','drone'].includes(type),osc=foe||carrier||['core','beacon','hazard','cell','generator','weapon','ammo'].includes(type);
 let mode=(e.active||e.used||e.open||(type==='exit'&&st.cores>=st.required))?1:0;if(foe&&e.flash>0)mode|=2;else if(foe&&e.charge>0)mode|=4;
 const phase=e.phase||0;let anim='walk',pose=osc?(Math.floor(t*3+phase*2)&7):0;
 if(foe){anim=e.anim||'idle';if(anim==='alert')anim=(e.moving||0)>.07?'walk':'idle';
   // Stationary foes breathe, mobile gait is driven by distance rather than wall clock.
   if(anim==='walk')pose=((Math.floor((e.stride||0)*12/TAU)%12)+12)%12;
   else if(anim==='idle')pose=Math.floor((t*.65+phase)*12/TAU)%12;
   else pose=Math.min(5,Math.max(0,Math.round((e.animProgress||0)*5)));
 }
 // Local model faces -Z: orient information panels to the player, physical actors turn toward them.
 let yaw=foe&&Number.isFinite(e.facing)?e.facing+Math.PI*.5:Math.atan2(-dx,dz);if(type==='door'){const r=st.map[e.y|0],x=e.x|0;yaw=('#12345'.includes(r[x-1]||'!')||'#12345'.includes(r[x+1]||'!'))?0:Math.PI*.5;}
 if(type==='weapon')yaw+=Math.sin(t*.8+phase)*.30;
 if(carrier){
   const state=e.flightState||'patrol',floorTile=st.map[e.y|0]?.[e.x|0],height=Math.max(0,e.altitude||0),
         face=Number.isFinite(e.facing)?e.facing+Math.PI*.5:yaw;
   // One cheap projected ground shadow; alarm/drop ring rides on the same mesh.
   // Restores blend state before further opaque geometry.
   if(floorTile&&!'#12345D'.includes(floorTile)){
      gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
      this.prop('carrierGround:'+state,Math.floor(t*6)%8,0,stage,e.x,.0,e.y,face,.68+height*.19,'walk',0);
      gl.depthMask(true);gl.disable(gl.BLEND);
   }
   if(state==='drop'&&height<2.2)this.prop('carrierBeam',Math.floor(t*8)%8,0,stage,e.x,0,e.y,face,Math.max(.42,height*.83),'walk',0);
   this.prop(modelId,Math.floor(t*7+phase)%12,0,stage,e.x,height,e.y,face,1,'walk',dying?clamp(e.dissolve||0,0,.999):0);
   continue;
 }
 const lift=opening?1.65*(1-Math.pow(1-clamp((t-e.openedAt)/.55,0,1),2)):type==='drone'?Math.sin(t*2.6+phase)*.057+(e.spawnHeight||0):(e.spawnHeight||0);this.prop(modelId,pose,opening?0:mode,stage,e.x,lift,e.y,yaw,1,anim,dying?clamp(e.dissolve||0,0,.999):0);
 if(st.waypoint===e){const my=type==='door'||type==='exit'?1.4:type==='generator'||type==='beacon'?.85:type==='crate'?.53:.81;this.prop('objective',0,0,stage,e.x,my+.033*Math.sin(t*2.8),e.y,yaw);}}
 // A separate transparent viewmodel canvas is shared by both rendering backends.
 // World impacts and expanding energy waves use real occlusion and a small pose atlas.
 for(const ef of (st.effects||[]).slice(-10)){
   const prog=clamp(ef.progress||0,0,1),pose=Math.round(prog*7),type=ef.type;
   if(type!=='pulse'&&type!=='wave'&&type!=='impact'&&type!=='dissolve'&&type!=='warning')continue;
   if(!Number.isFinite(ef.x)||!Number.isFinite(ef.y))continue;
   if(type==='warning'){this.prop('warningFX',pose,0,stage,ef.x,0,ef.y,0,Math.max(.35,(ef.radius||1)/.81),'walk',0);continue;}
   const kind=type==='pulse'?'pulseFX:'+(ef.weaponId||st.weaponId||'pulse'):type==='wave'?'waveFX:'+(ef.weaponVariant||'plain'):type==='dissolve'?'deathFX':'impactFX';
   const travel=type==='pulse'||type==='wave';
   const ax=(ef.tx??ef.x)-ef.x,az=(ef.ty??ef.y)-ef.y;
   const distance=Math.hypot(ax,az);
   // Start the world fragment beyond the near-camera overlay. The viewmodel owns the muzzle flash.
   if(type==='pulse'&&distance<1.3)continue;
   const begin=type==='pulse'?Math.min(.95,Math.max(.09,1.3/Math.max(.01,distance))):.08;
   const path=begin+(1.-begin)*prog;
   const xx=travel?ef.x+ax*path:ef.x,zz=travel?ef.y+az*path:ef.y;
   if(!Number.isFinite(xx)||!Number.isFinite(zz))continue;
   this.prop(kind,pose,0,stage,xx,type==='wave'?.57:type==='pulse'?.64:.60,zz,travel?Math.atan2(ax,-az):Math.atan2(-(xx-p.x),zz-p.y),type==='wave'?Math.max(.6,(ef.radius||1)*.8):1,'walk',prog*.25);
 }
 gl.uniform1f(u.uDissolve,0);gl.depthRange(0,1);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.width,this.height);gl.disable(gl.DEPTH_TEST);gl.useProgram(this.pp.p);u=this.pp.u;
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.target);gl.uniform1i(u.uScene,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.at);gl.uniform1i(u.uAtlas,1);
 gl.uniform2f(u.uGrid,this.cols,this.rows);gl.uniform3fv(u.uFog,theme.fog);gl.uniform3fv(u.uSky,theme.sky);gl.uniform4f(u.uFX,fx,hit,.50-.5*Math.tan(pitch)*focal,((p.angle/TAU)%1+1)%1);gl.uniform1f(u.uAspect,aspect);gl.uniform1f(u.uStage,stage);
 gl.disableVertexAttribArray(1);gl.disableVertexAttribArray(2);gl.bindBuffer(gl.ARRAY_BUFFER,this.quad.b);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);gl.activeTexture(gl.TEXTURE0);this.stats.drawCalls=this.calls+1;this.stats.poseBuffers=this.cache.size;
 }
}

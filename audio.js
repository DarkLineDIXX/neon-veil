/*
 * NEON VEIL — original procedural sound design, no downloads or music.
 * Three shared filtered beds plus strictly bounded one-shot voices. Nothing is
 * synthesised on the JS frame loop; Web Audio renders all audio-rate work.
 */
const MAX_VOICES = 24;
const TAU = Math.PI * 2;
const positive = (v, min = .0001) => Math.max(min, v);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
const HOSTILE = new Set(['shade', 'warden', 'drone', 'brute', 'boss']);
const MACHINERY = new Set(['generator', 'switch', 'terminal', 'beacon', 'core','pump','reactor','vent','crank']);
const ANOMALIES = new Set(['anomaly','rift','distortion','hazard','field','singularity']);
const AIR = [
  { rumble: 92,  air: 470, bed: .24, hiss: .078, incident: 2.4, cues:['creak','drip','creak','cable','radio','steam'] },
  { rumble: 72,  air: 870, bed: .21, hiss: .065, incident: 2.6, cues:['drip','drip','steam','cable','flicker','creak'] },
  { rumble: 152, air: 360, bed: .30, hiss: .086, incident: 1.8, cues:['rift','cable','pressure','flicker','reactor','creak'] },
];

function prng(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function sourcePosition(detail) {
  if (!detail) return null;
  // Game events can identify a point directly or carry the originating entity.
  for (const p of [detail, detail.entity, detail.position, detail.source, detail.target]) {
    if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) return p;
  }
  return null;
}
// White is filtered for dry transients. Coloured noise simulates air and
// mechanical resonance, with a short circular crossfade at its loop seam.
function makeNoise(ctx, seconds, colour, seed) {
  const rate = Math.min(32000, ctx.sampleRate || 32000);
  const n = Math.ceil(rate * seconds), loopSeam = Math.min(540, n >> 3);
  const b = ctx.createBuffer(1, n, rate), data = b.getChannelData(0);
  const rand = prng(seed), pole = colour ? .963 : 0;
  let low = 0;
  for (let i = 0; i < n; i++) {
    const v = rand() * 2 - 1;
    low = pole * low + (1 - pole) * v;
    data[i] = colour ? (v * .16 + low * 2.35) * .74 : v * .88;
  }
  if (colour) {
    const seam = (data[0] + data[n - 1]) * .5;
    for (let i = 0; i < loopSeam; i++) {
      const a = i / loopSeam;
      data[i] = seam * (1 - a) + data[i] * a;
      data[n - 1 - i] = seam * (1 - a) + data[n - 1 - i] * a;
    }
  }
  return b;
}

// One-shot recordings synthesized in memory: detuned damped resonators,
// mechanical impulses and broadband discharge. No external samples or music.
const CUE_LENGTH = {collapse:.69, servo:.32, heavy:.47, impact:.28, arc:.28, pistol:.17, scattergun:.70, carbine:.24, equip:.30, dry:.14, snap:.12, latch:.26, rattle:.33, heel:.23, grate:.29, splash:.32, needle:.21, enemyBurst:.42, flare:.77, alarm:.64, arrival:1.25, drop:.45, retreat:.92, creak:1.32, drip:.54, cable:.92, steam:1.53, flicker:.42, rift:1.28, pressure:1.16, reactor:1.93, radio:.84};
function makeTransient(ctx, kind, seed) {
  const rate = Math.min(28000, ctx.sampleRate || 28000);
  const dur = CUE_LENGTH[kind] || .28;
  const buf = ctx.createBuffer(1, Math.ceil(rate*dur), rate);
  const a = buf.getChannelData(0), rand = prng(seed);
  let lp=0, low=0, prev=0;
  const click = (t, start, d) => t < start ? 0 : Math.exp(-(t-start)/d);
  const ring = (t, start, f, decay) => t < start ? 0 :
    Math.sin(TAU*f*(t-start)) * Math.exp(-(t-start)/decay);
  for (let i=0; i<a.length; i++) {
    const t=i/rate, white=rand()*2-1;
    lp += .083*(white-lp); low += .012*(white-low);
    const grit=white-lp, body=lp*2.3, sub=low*5;
    const crack=(grit*.58+(white-prev)*.14); prev=white;
    let y=0;
    if (kind==='pistol') {
      // Short, dry, bright contact with almost no sustain.
      y+=click(t,0,.007)*(crack*1.24+body*.20);
      y+=ring(t,.0,205,.016)*.27+ring(t,.004,911,.008)*.13;
      y+=click(t,.004,.023)*body*.34;
      y+=click(t,.048,.013)*crack*.22;
    } else if (kind==='scattergun') {
      // Big low broad rumble, rough envelope and a long pressure tail.
      const rough=.71+.29*Math.sin(TAU*34*t+white*.8);
      y+=click(t,0,.024)*(crack*.20+body*.66);
      y+=click(t,.002,.15)*(sub*.93+body*.25)*rough;
      y+=ring(t,.001,51,.124)*.76+ring(t,.008,82,.093)*.44;
      y+=click(t,.018,.11)*grit*.11;
      y+=click(t,.104,.15)*sub*.34+ring(t,.17,101,.086)*.12;
      y+=click(t,.23,.12)*body*.16;
    } else if (kind==='carbine') {
      // Dark, emphatic rhythmic edge with a short clipped mid-body.
      y+=click(t,0,.008)*(crack*.55+body*.81);
      y+=ring(t,.002,111,.039)*.36+ring(t,.006,330,.017)*.29;
      y+=click(t,.011,.037)*body*.68;
      y+=click(t,.019,.023)*grit*.29;
      y+=ring(t,.058,175,.022)*.19+click(t,.055,.014)*body*.24;
    } else if (kind==='needle') {
      // Needle: a thin, high-energy glasslike fictional signal.
      y+=click(t,0,.011)*crack*.54+ring(t,0,1264,.022)*.35;
      y+=ring(t,.013,1880,.016)*.17+click(t,.04,.04)*grit*.12;
    } else if (kind==='enemyBurst') {
      // Burst: irregular short digital crackle, clearly unlike the player's cues.
      for(const k of [0,.073,.131]){
        y+=click(t,k,.019)*(crack*.36+body*.44);
        y+=ring(t,k,431+k*741,.027)*.18;
      }
      y+=click(t,.17,.085)*body*.15;
    } else if (kind==='flare') {
      // Flare: slow pressure swell followed by crackling fictional energy decay.
      const rise=Math.min(1,t/.043), tail=Math.exp(-t/.21);
      y+=rise*tail*(sub*.55+body*.42);
      y+=ring(t,.035,78,.18)*.32+ring(t,.057,192,.12)*.22;
      y+=click(t,.061,.18)*crack*.13+click(t,.25,.12)*grit*.11;
    } else if (kind==='creak') {
      // Slow corrugated-sheet deformation, irregular friction, distant metal ring.
      const swell=Math.min(1,t/.32)*Math.exp(-t/.65);
      const shudder=.52+.48*Math.sin(TAU*(8*t+2.3*t*t)+lp*2);
      y+=swell*shudder*(body*.23+sub*.22+grit*.07);
      y+=swell*(.20*Math.sin(TAU*(112*t-21*t*t))+.09*Math.sin(TAU*(297*t-49*t*t)));
      for(const k of [.21,.57,.83])y+=ring(t,k,156+k*76,.14)*.10+click(t,k,.024)*crack*.14;
    } else if(kind==='drip') {
      // Short hollow resonances over a watery scattering tail.
      for(const k of [0,.185,.317]){
        y+=click(t,k,.016)*grit*.19+ring(t,k,1180-k*960,.030)*.22;
        y+=ring(t,k+.008,477-k*220,.059)*.16+click(t,k+.015,.030)*body*.12;
      }
    } else if(kind==='cable') {
      const pulse=.55+.45*Math.sin(TAU*19*t+1.7*Math.sin(TAU*2.3*t));
      const env=Math.min(1,t/.15)*Math.exp(-t/.40);
      y+=env*pulse*(.17*Math.sin(TAU*96*t)+.13*Math.sin(TAU*194*t)+grit*.17+body*.15);
      for(const k of [.13,.32,.49])y+=click(t,k,.018)*crack*.14;
    } else if(kind==='steam') {
      const breath=Math.min(1,t/.18)*Math.exp(-t/.57);
      y+=breath*(body*.30+grit*.24)*(1+.16*Math.sin(TAU*6.3*t));
      y+=ring(t,.024,168,.091)*.18+click(t,.012,.046)*sub*.24;
    } else if(kind==='flicker') {
      for(const k of [0,.031,.102,.121,.235]){
        y+=click(t,k,.022)*(grit*.37+body*.18)+ring(t,k,617,.026)*.12;
      }
    } else if(kind==='rift') {
      // Entirely invented sonic anomaly: broken spectral grains and contrary sweeps.
      const env=Math.min(1,t/.28)*Math.exp(-t/.64), trem=.67+.33*Math.sin(TAU*(5*t+3*t*t));
      y+=env*trem*(.19*Math.sin(TAU*(97*t+54*t*t))+.12*Math.sin(TAU*(341*t-81*t*t))+sub*.34+body*.13);
      for(const k of [.20,.44,.51,.81])y+=click(t,k,.057)*crack*.21+ring(t,k,1090+k*310,.073)*.12;
    } else if(kind==='pressure'||kind==='reactor'){
      // Long nonmusical pressure movement; no notes or musical rhythm.
      const env=Math.min(1,t/.27)*Math.exp(-t/(kind==='reactor'?1.1:.54));
      y+=env*(.33*sub+.22*body+.25*Math.sin(TAU*(41*t+8*t*t))+
        .16*Math.sin(TAU*(73*t-7*t*t))+.07*grit);
      for(const k of [.19,.42,.72])y+=click(t,k,.038)*body*.24+ring(t,k,110,.15)*.15;
      if(kind==='reactor')y+=Math.min(1,Math.max(0,(t-.81)/.2))*Math.exp(-Math.max(0,t-.81)/.42)*(grit*.22+sub*.18);
    } else if(kind==='radio'){
      // Static only; no sampled speech or music.
      for(const [k,l] of [[0,.18],[.25,.12],[.42,.28]]){
        const q=t-k;if(q>=0&&q<l)y+=Math.min(1,q/.012)*Math.min(1,(l-q)/.03)*(grit*.28+body*.16);
      }
      y+=click(t,.02,.014)*crack*.32+click(t,.72,.025)*grit*.20;
    } else if (kind==='alarm') {
      // Three dry diagnostic buzzes, aperiodic grit rather than a tune.
      for(const k of [0,.19,.37]) {
        const q=t-k;
        if(q>=0&&q<.15) y+=(Math.sin(TAU*520*q)+.42*Math.sin(TAU*841*q))*
          Math.min(1,q/.018)*Math.min(1,(.15-q)/.022)*.27+grit*.055;
      }
    } else if (kind==='arrival'||kind==='retreat') {
      // Synthetic atmospheric pressure and unstable fictional thrumming.
      const envelope=kind==='arrival'?Math.min(1,t/.47)*Math.exp(-t/.67):
        Math.min(1,t/.034)*Math.exp(-t/.24);
      const shift=kind==='arrival'?1:-1;
      y+=envelope*(.35*sub+.22*body+.18*grit+
        .27*Math.sin(TAU*(69*t+shift*19*t*t))+.17*Math.sin(TAU*(113*t+shift*31*t*t)));
    } else if (kind==='drop') {
      y+=click(t,0,.028)*(body*.8+crack*.36)+ring(t,0,86,.082)*.4;
      y+=click(t,.044,.026)*grit*.35+ring(t,.062,291,.041)*.17;
      y+=click(t,.19,.034)*body*.21;
    } else if(kind==='heel'||kind==='grate'||kind==='splash'){
      y+=click(t,0,.040)*(body*.73+sub*.40);
      y+=ring(t,.001,kind==='grate'?150:88,.041)*.37;
      if(kind==='heel') y+=click(t,.022,.047)*grit*.31+click(t,.060,.033)*body*.23;
      if(kind==='grate') y+=ring(t,.006,461,.064)*.24+ring(t,.011,701,.052)*.10+click(t,.034,.03)*crack*.32;
      if(kind==='splash') y+=click(t,.009,.103)*grit*.32+click(t,.065,.04)*crack*.34+click(t,.14,.025)*grit*.13;
    } else if(kind==='snap'||kind==='latch'||kind==='rattle'){
      // Distinct abstract equipment confirmations, not a model of an actual mechanism.
      if(kind==='snap')y+=click(t,0,.008)*crack*.8+ring(t,0,620,.019)*.26;
      if(kind==='latch')y+=click(t,0,.039)*body*.66+ring(t,.013,137,.051)*.44+
        click(t,.083,.02)*crack*.36+ring(t,.09,418,.021)*.18;
      if(kind==='rattle')for(const k of [0,.03,.048,.081,.15])y+=click(t,k,.012)*crack*.38+ring(t,k,228,.033)*.12;
    } else if (kind==='equip' || kind==='dry') {
      // Abstract UI contact: haptic-feeling ticks and a resonant hard casing.
      y+=click(t,0,.007)*crack*.34+ring(t,0,219,.030)*.12;
      if (kind==='equip') y+=click(t,.078,.011)*body*.39+
        ring(t,.085,141,.04)*.16+click(t,.162,.014)*grit*.23;
    } else if (kind==='servo') {
      // Stepper mechanism, clack and rough motor clutch instead of a pitched chirp.
      const motor=.5+.5*Math.sin(TAU*31*t+1.1*Math.sin(TAU*7*t));
      const env=Math.min(1,t/.045)*Math.exp(-t/.12);
      y+=env*(body*.24+grit*.1)*motor;
      for (const k of [0,.047,.15]) y+=click(t,k,.009)*crack*.31;
      y+=ring(t,.17,117,.047)*.13+ring(t,.17,387,.023)*.093;
    } else if (kind==='impact' || kind==='heavy') {
      const h=kind==='heavy';
      y+=click(t,0,.018)*(crack*.54+body*.66);
      y+=click(t,.005,h?.13:.047)*sub*.43;
      y+=ring(t,0,h?49:101,h?.10:.052)*.29;
      y+=ring(t,.014,h?139:268,.065)*.12+ring(t,.016,423,.021)*.065;
      y+=click(t,.035,.027)*grit*.23+click(t,.11,.035)*body*.18;
    } else if (kind==='collapse') {
      for (const k of [0,.041,.096,.174,.31]) {
        y+=click(t,k,.031)*(grit*.18+body*.16);
        y+=ring(t,k,71+k*31,.06)*.12;
        y+=ring(t,k,290+k*173,.025)*.054;
      }
      y+=click(t,0,.20)*sub*.39+click(t,.08,.22)*body*.07;
    } else {
      // Buckling electric material, no melodic note.
      y+=click(t,0,.055)*(body*.38+crack*.51);
      y+=click(t,.056,.035)*grit*.19;
      y+=ring(t,.006,178,.033)*.17+ring(t,.02,97,.056)*.14;
    }
    a[i]=Math.tanh(y*1.7)*Math.min(1,(dur-t)/.016);
  }
  return buf;
}

function carrierBed(ctx) {
  const rate=Math.min(26000,ctx.sampleRate||26000), seconds=2, n=rate*seconds;
  const b=ctx.createBuffer(1,n,rate),a=b.getChannelData(0);
  const rand=prng(92173);let filtered=0;
  for(let i=0;i<n;i++){
    const t=i/rate;
    filtered+=.026*(rand()*2-1-filtered);
    const modulation=.78+.10*Math.sin(TAU*3.5*t)+.08*Math.sin(TAU*5*t);
    a[i]=modulation*(.24*Math.sin(TAU*72*t)+.14*Math.sin(TAU*107*t)+
      .09*Math.sin(TAU*171.5*t)+.19*filtered);
  }
  // Harmonic components are periodic over the two-second buffer.
  const seam=(a[0]+a[n-1])*.5;
  for(let i=0;i<240;i++){const mix=i/240;a[i]=a[i]*mix+seam*(1-mix);a[n-1-i]=a[n-1-i]*mix+seam*(1-mix);}
  return b;
}

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = .82;
    this.hidden = false;
    this.unavailable = false;
    this.voices = new Set();
    this.random = prng((Date.now() ^ 0x26fa371) >>> 0);
    this.steps = 0;
    this.lastStage = null;
    this.foot = 0;
    this.explicitSteps = false;
    this.firstInferredStep = true;
    this.lastPos = null;
    this.probeAt = 0;
    this.ambientAt = 0;
    this.creatureAt = 0;
    this.heartbeatAt = 0;
    this.gates = Object.create(null);
    this.lastIncident = '';
    this.anomalyAt=0;
    this.resumePending = false;
    this.pendingStart = null;
    this.hidden = typeof document !== 'undefined' && document.hidden;
    if (typeof document !== 'undefined' && document.addEventListener) {
      this.handleVisibility = () => {
        this.hidden = document.hidden;
        this.lastPos = null;
        this.refreshGain(.06);
      };
      document.addEventListener('visibilitychange', this.handleVisibility);
    }
  }

  // Must first be called in a click/tap/key gesture (browser autoplay rules).
  unlock() {
    if (this.unavailable || this.muted) return false;
    try {
      if (!this.ctx) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) { this.unavailable = true; return false; }
        this.init(new Audio());
      }
      if (!this.resumePending && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
        this.resumePending = true;
        Promise.resolve(this.ctx.resume()).then(() => {
          this.resumePending = false;
          const start = this.pendingStart;
          this.pendingStart = null;
          if (start && this.ctx && this.ctx.state === 'running') this.event(...start);
        }, () => { this.resumePending = false; this.pendingStart = null; });
      }
      return this.ctx.state !== 'closed';
    } catch {
      this.dispose();
      this.unavailable = true;
      return false;
    }
  }

  init(ctx) {
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.fx = ctx.createGain();
    this.ambience = ctx.createGain();
    this.master.gain.value = this.muted || this.hidden ? 0 : this.volume;
    this.fx.gain.value = .76;
    this.ambience.gain.value = 0;
    this.fx.connect(this.master);
    this.ambience.connect(this.master);
    if (ctx.createDynamicsCompressor) {
      this.limiter = ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -16;
      this.limiter.knee.value = 18;
      this.limiter.ratio.value = 9;
      this.limiter.attack.value = .004;
      this.limiter.release.value = .18;
      this.master.connect(this.limiter);
      this.limiter.connect(ctx.destination);
    } else this.master.connect(ctx.destination);
    this.noise = makeNoise(ctx, 1.2, false, 59271);
    this.bedNoise = makeNoise(ctx, 3.4, true, 370293);
    this.transients = Object.fromEntries(Object.keys(CUE_LENGTH).map((k,i) => [k,makeTransient(ctx,k,2837+i*671)]));
    this.low = this.loop('lowpass', 115, .92, .18, .71, -.1);
    this.high = this.loop('bandpass', 650, .62, .05, 1, .1);
    this.carrier = this.loop('lowpass', 620, .84, 0, 1, .06, carrierBed(ctx));
    this.ambientAt = ctx.currentTime + 2;
    this.creatureAt = ctx.currentTime + 1;
  }

  loop(type, freq, q, volume, rate, pan, buffer = this.bedNoise) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = buffer;
    src.loop = true;
    src.playbackRate.value = rate;
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    gain.gain.value = volume;
    src.connect(filter);
    filter.connect(gain);
    const panner = this.panner(pan);
    if (panner) { gain.connect(panner); panner.connect(this.ambience); }
    else gain.connect(this.ambience);
    src.start(ctx.currentTime, this.random() * Math.min(2.7, (buffer.duration || 2) * .90));
    return { src, filter, gain, panner };
  }

  dispose() {
    if (typeof document !== 'undefined' && this.handleVisibility) {
      document.removeEventListener('visibilitychange', this.handleVisibility);
      this.handleVisibility = null;
    }
    for (const v of this.voices) this.release(v);
    for (const b of [this.low, this.high, this.carrier]) {
      if (!b) continue;
      try { b.src.stop(); } catch {}
      for (const node of [b.src,b.filter,b.gain,b.panner]) if (node) node.disconnect();
    }
    if (this.ctx && this.ctx.close) {
      try { const result = this.ctx.close(); if (result && result.catch) result.catch(() => {}); } catch {}
    }
    this.ctx = null;
  }

  setMuted(value) {
    this.muted = Boolean(value);
    this.refreshGain(.035);
  }
  setVolume(value) {
    this.volume = clamp(finite(value, this.volume), 0, 1);
    this.refreshGain(.045);
  }
  refreshGain(ramp) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const p = this.master.gain;
    p.cancelScheduledValues(t);
    p.setTargetAtTime(this.hidden || this.muted ? 0 : this.volume, t, ramp);
  }
  panner(pan) {
    if (!this.ctx.createStereoPanner || Math.abs(pan) < .015) return null;
    const node = this.ctx.createStereoPanner();
    node.pan.value = clamp(pan, -.93, .93);
    return node;
  }

  spatial(detail, state, range = 16) {
    const pos = sourcePosition(detail), player = state && state.player;
    if (!pos || !player) return { gain: 1, pan: 0, occluded: false };
    const dx = pos.x - player.x, dy = pos.y - player.y;
    const d = Math.hypot(dx, dy);
    if (!Number.isFinite(d) || d > range) return { gain: 0, pan: 0, occluded: false };
    if (d < .1) return { gain: 1, pan: 0, occluded: false };
    // Rightward vector matches the renderer's (+x, +y map plane).
    const a = finite(player.angle);
    const pan = (-Math.sin(a) * dx + Math.cos(a) * dy) / d;
    let gain = 1 / (1 + d * .21 + d * d * .022);
    let occluded = false;
    // 2-wall cap and <=12 tiny map probes per spatial cue. Skip close or
    // non-gridded points instead of expensive per-channel convolution.
    const map = state.map;
    if (Array.isArray(map) && d > 2) {
      const n = Math.min(12, Math.ceil(d / .72));
      let wall = '';
      for (let i = 1; i < n; i++) {
        const x = Math.floor(player.x + dx * i / n), y = Math.floor(player.y + dy * i / n);
        const c = map[y] && map[y][x];
        const key = x + ',' + y;
        if (c && '#12345D'.includes(c) && wall !== key) {
          if (occluded) { gain *= .72; break; }
          gain *= .57; occluded = true; wall = key;
        }
      }
    }
    return { gain, pan: pan * Math.min(.92, d / 1.5), occluded };
  }

  release(voice) {
    this.voices.delete(voice);
    voice.src.onended = null;
    try { voice.src.stop(); } catch {}
    for (const node of voice.nodes) { try { node.disconnect(); } catch {} }
  }
  voice(spec, spatial = { gain: 1, pan: 0 }) {
    if (!this.ctx || this.ctx.state !== 'running' || this.hidden || this.muted ||
        this.volume <= .0001 || spatial.gain < .018) return;
    const priority = spec.priority || 1;
    if (this.voices.size >= MAX_VOICES) {
      let retire = null;
      for (const v of this.voices) {
        if (v.priority <= priority && (!retire || v.priority < retire.priority)) retire = v;
      }
      if (!retire) return;
      this.release(retire);
    }
    const ctx = this.ctx, t = ctx.currentTime + (spec.delay || 0);
    const dur = spec.dur || .16, end = t + dur;
    const amp = positive((spec.gain || .13) * spatial.gain);
    let src;
    if (spec.wave) {
      src = ctx.createOscillator();
      src.type = spec.wave;
      src.frequency.setValueAtTime(Math.max(17, spec.from || 140), t);
      src.frequency.exponentialRampToValueAtTime(Math.max(17, spec.to || spec.from || 140), end);
    } else {
      src = ctx.createBufferSource();
      src.buffer = spec.sample ? this.transients[spec.sample] : (spec.colour ? this.bedNoise : this.noise);
      src.loop = !spec.sample;
      src.playbackRate.value = spec.rate || 1;
    }
    const nodes = [src];
    let tail = src;
    if (spec.filter || spatial.occluded) {
      const biq = ctx.createBiquadFilter();
      biq.type = spatial.occluded ? 'lowpass' : (spec.filter || 'lowpass');
      const f = spatial.occluded ? Math.min(spec.from || 740, 760) : (spec.from || 500);
      biq.frequency.setValueAtTime(Math.max(25, f), t);
      if (!spatial.occluded && spec.to) biq.frequency.exponentialRampToValueAtTime(Math.max(25, spec.to), end);
      biq.Q.value = spec.q || .72;
      tail.connect(biq); tail = biq; nodes.push(biq);
    }
    const gain = ctx.createGain();
    const strike = t + Math.min(dur * .65, spec.attack || .008);
    gain.gain.setValueAtTime(.0001, t);
    gain.gain.linearRampToValueAtTime(amp, strike);
    if(spec.sample) gain.gain.setValueAtTime(amp, end - .02);
    gain.gain.exponentialRampToValueAtTime(.0001, end);
    tail.connect(gain); tail = gain; nodes.push(gain);
    const panner = this.panner(spatial.pan || 0);
    if (panner) { tail.connect(panner); tail = panner; nodes.push(panner); }
    tail.connect(this.fx);
    const voice = { src, nodes, priority };
    this.voices.add(voice);
    src.onended = () => {
      this.voices.delete(voice);
      for (const node of nodes) node.disconnect();
    };
    if (spec.wave) src.start(t);
    else src.start(t, spec.sample ? 0 : this.random() * .76);
    src.stop(end + .018);
  }

  // Envelope shorthand: strokes from/to refer to filter frequency for noise
  // and oscillator frequency for tones. Mixes are per-cue and non-musical.
  burst(sp, from, to, dur, gain, opts = {}) {
    this.voice({ from, to, dur, gain, filter: 'bandpass', ...opts }, sp);
  }
  tone(sp, from, to, dur, gain, opts = {}) {
    this.voice({ from, to, dur, gain, wave:'sine', ...opts }, sp);
  }
  contact(sp, kind, gain, opts={}) {
    const rate=opts.rate||(.93+this.random()*.14);
    const dur=this.transients[kind].duration || CUE_LENGTH[kind] || .28;
    this.voice({sample:kind, dur:dur/rate, gain, rate, attack:.001, ...opts},sp);
  }
  playStep(surface = '.', running = false) {
    const metal = surface === '=' || surface === 'metal' || surface === 'grate';
    const wet = surface === '~' || surface === 'wet' || surface === 'water';
    const gain = running ? 1 : .83, pan = this.foot ? -.17 : .17;
    this.foot ^= 1;
    this.contact({ gain, pan }, wet?'splash':metal?'grate':'heel',running?.41:.31,
      {rate:(running?1.08:1)*(.93+this.random()*.15),priority:1});
  }
  enclosed(state) {
    const p=state && state.player, map=state && state.map;
    if(!p || !Array.isArray(map))return state && state.stage===2;
    // Pump station is covered; elsewhere look for nearby three-sided shelter.
    if(state.stage===2)return true;
    let hits=0;
    for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]) {
      for(let d=.6;d<3.1;d+=.75) {
        const row=map[Math.floor(p.y+dy*d)], tile=row && row[Math.floor(p.x+dx*d)];
        if(tile && '#12345D'.includes(tile)){hits++;break;}
      }
    }
    return hits>=3 && state.stage!==3;
  }

  event(name, detail, state) {
    if (name && typeof name === 'object') {
      if (!detail) detail = name;
      name = name.type || name.event;
    }
    if (!name) return;
    if (name === 'start' || name === 'stage') {
      this.lastPos = null;
      this.steps = 0;
      this.lastStage = null;
    }
    if (!this.ctx || this.hidden || this.muted) return;
    if (this.ctx.state !== 'running') {
      // Click handlers invoke start() immediately after unlocking; the browser
      // may not have resumed the mix by that point. Preserve just that cue.
      if (name === 'start' && this.resumePending) this.pendingStart = [name, detail, state];
      return;
    }
    const t = this.ctx.currentTime, spatial = this.spatial(detail, state);
    const self = { gain:1, pan:0 };
    const priority = { priority:3 };
    const game = { priority:2 };
    const rare = n => {
      if (t < (this.gates[name] || 0)) return false;
      this.gates[name] = t + n; return true;
    };
    switch (name) {
      case 'step':
        this.explicitSteps = true;
        this.steps = 0;
        this.playStep(detail && (detail.surface || detail.tile), Boolean(detail && (detail.running || detail.sprint) || state && state.player && state.player.sprinting));
        break;
      case 'pulse': case 'fire': case 'discharge': {
        const id=detail && detail.weaponId || state && state.weaponId;
        const sample=['pistol','scattergun','carbine'].includes(id)?id:'pistol';
        const gain=sample==='scattergun'?1:sample==='carbine'?.69:.85;
        this.contact(self,sample,gain,{priority:4,rate:.98+this.random()*.04});
        // Cheap short stereo reflections only. Open roofs/streets get a much
        // weaker, less enclosed tail; no convolution, no additional buffers.
        const indoor=this.enclosed(state);
        this.contact({gain:1,pan:sample==='scattergun'?-.69:-.46},sample,
          indoor?.25:.085,{delay:indoor?.045:.105, rate:indoor?.86:.72, filter:'lowpass',from:indoor?1700:850,priority:2});
        if(indoor && sample==='scattergun')this.contact({gain:1,pan:.65},'heavy',.16,{delay:.123,priority:2});
        if(detail && !detail.hit && Number.isFinite(detail.tx) && Number.isFinite(detail.ty) &&
          Math.hypot(detail.tx-detail.x,detail.ty-detail.y)<7.5){
          this.contact(this.spatial({x:detail.tx,y:detail.ty},state),'arc',.25,{delay:.047,...game});
        }
        break;
      }
      case 'weapon-pickup':
        this.contact(spatial,'equip',.52,{...priority});
        this.burst(self,1180,2160,.12,.085,{delay:.073,...game});
        break;
      case 'weapon-switch':
        if(!rare(.09)) break;
        this.contact(self,'equip',.45,{rate:1.12,...priority});
        break;
      case 'reload': {
        if(!rare(.16)) break;
        const id=detail && detail.weaponId;
        // Abstract, characterful equipment UI sound sequences keyed to the
        // existing game event only; no representation of real operation.
        if(id==='scattergun') {
          this.contact(self,'latch',.67,{rate:.82,...priority});
          this.contact({gain:.81,pan:-.19},'rattle',.44,{delay:.28,...game});
        } else if(id==='carbine'){
          this.contact(self,'rattle',.47,{rate:1.16,...priority});
          this.contact({gain:.67,pan:.15},'latch',.43,{delay:.20,rate:1.2,...game});
        } else {
          this.contact(self,'snap',.55,{...priority});
          this.contact({gain:.86,pan:.13},'snap',.48,{delay:.23,rate:.83,...game});
        }
        break;
      }
      case 'reload-complete':
        this.contact(self,detail && detail.weaponId==='scattergun'?'latch':'snap',.48,{...priority});
        break;
      case 'dry':
        if(!rare(.12)) break;
        this.contact(self,'dry',.44,{rate:1.11,...priority});
        break;
      case 'sprint-start':
        this.burst(self,940,470,.27,.18,{colour:true,attack:.043,...game});
        break;
      case 'sprint-stop':
        this.burst(self,620,270,.23,detail && detail.exhausted?.27:.10,{colour:true,attack:.051,...game});
        break;
      case 'impact': case 'enemy-hit': case 'stagger': case 'enemy-stagger': 
        this.contact(spatial, detail && ['warden','boss','brute'].includes(detail.type)?'heavy':'impact',.82,priority);
        break;
      case 'dash':
        this.burst(self, 410, 210, .39, .21, { attack:.045, q:.9, colour:true, ...priority });
        this.contact(self,'servo',.31,{rate:.83,delay:.19,...game});
        break;
      case 'hit': case 'damage':
        if (!rare(.09)) break;
        this.contact(self,'heavy',.82,priority);
        this.burst(self, 2900, 541, .17, .12, {delay:.016,...priority});
        break;
      case 'banish': case 'enemy-death': case 'break':
        this.contact(spatial,'collapse',.76,{priority:3});
        break;
      case 'door': case 'gate': case 'airlock':
        this.burst(spatial, 260, 79, .54, .29, { colour:true, attack:.042, ...game });
        this.burst(spatial, 1650, 730, .7, .13, { q:.85, attack:.084, ...game });
        this.tone(spatial, 96, 54, .17, .14, { wave:'triangle', delay:.40, ...game });
        this.burst(spatial, 1000, 345, .13, .11, { delay:.40, ...game });
        break;
      case 'generator': case 'switch':
        this.burst(spatial, 3140, 670, .29, .23, { q:1.1, ...game });
        this.tone(spatial, 27, 127, .78, .19, { wave:'triangle', attack:.056, ...game });
        this.tone(spatial, 49, 62, .82, .16, { attack:.12, delay:.17, ...game });
        this.burst(spatial, 290, 131, .88, .17, { colour:true, attack:.21, ...game });
        break;
      case 'core': case 'terminal': case 'interact': case 'beacon':
        if (!rare(.11)) break;
        this.burst(spatial, 1848, 930, .09, .15, game);
        this.tone(spatial, 145, 252, .24, .13, { wave:'triangle', delay:.052, ...game });
        this.burst(spatial, 882, 2319, .26, .079, { delay:.072, ...game });
        break;
      case 'log':
        this.burst(self, 1540, 2400, .24, .15, { q:1.85, rate:.93, ...game });
        this.burst(self, 2700, 770, .095, .085, { delay:.26, ...game });
        break;
      case 'pickup': case 'loot': case 'heal':
        if(detail && detail.type==='ammo'){ this.contact(spatial,'equip',.39,{rate:1.26,...game});break; }
        this.burst(spatial, 2510, 980, .12, .14, game);
        this.tone(self, 295, name === 'heal' ? 432 : 698, .19, .10, { wave:'triangle', ...game });
        break;
      case 'blocked': case 'locked':
        if (!rare(.25)) break;
        this.burst(spatial, 670, 285, .105, .16, { q:1.4, ...game });
        this.tone(spatial, 162, 108, .096, .086, { wave:'triangle', ...game });
        break;
      case 'anomaly': case 'anomaly-trigger': case 'anomaly-activate':
      case 'anomaly-pulse': case 'rift':
        if(!rare(.24))break;
        this.contact(spatial,'rift',.72,{priority:3,rate:.87+this.random()*.26});
        this.contact(spatial,'flicker',.27,{delay:.17,...game});
        break;
      case 'anomaly-warning':
        if(!rare(.45))break;
        this.contact({gain:Math.max(.38,spatial.gain),pan:spatial.pan},'cable',.51,{priority:4,rate:.74});
        this.contact(spatial,'rift',.35,{delay:.24,...game,rate:1.19});
        break;
      case 'power-restore':
        this.contact(self,'cable',.40,{priority:3,rate:1.19});
        this.contact(self,'reactor',.48,{delay:.14,priority:2,rate:1.21});
        break;
      case 'machinery':
        if(!rare(.30))break;
        this.contact(spatial,'creak',.44,{priority:2,rate:.85});
        this.contact(spatial,'pressure',.33,{delay:.21,...game});
        break;
      case 'checkpoint':
        this.contact(self,'radio',.25,{priority:2,rate:1.36});
        this.contact(self,'snap',.31,{delay:.10,...game});
        break;
      case 'anomaly-clear': case 'anomaly-close': case 'anomaly-stabilized':
        this.contact(spatial,'pressure',.51,{priority:3,rate:1.16});
        this.contact(spatial,'flicker',.16,{delay:.28,...game});
        break;
      case 'reactor': case 'reactor-shift': case 'reactor-start':
      case 'pressure': case 'pressure-change':
        if(!rare(.45))break;
        this.contact({gain:Math.max(.32,spatial.gain),pan:spatial.pan},'reactor',.74,{priority:3});
        break;
      case 'blackout': case 'power-fail': case 'power-cut':
        this.contact(self,'flicker',.52,{priority:3});
        this.contact(self,'pressure',.35,{delay:.09,rate:.72, ...game});
        break;
      case 'radio': case 'radio-message': case 'transmission':
        if(!rare(.27))break;
        this.contact(self,'radio',.35,{priority:3});
        break;
      case 'vent': case 'steam': case 'steam-release':
        this.contact(spatial,'steam',.47,game);
        break;
      case 'creak': case 'structure': case 'collapse':
        this.contact(spatial,'creak',.59,{priority:2});
        break;
      case 'electrical': case 'flicker': case 'spark':
        if(!rare(.20))break;
        this.contact(spatial,'flicker',.47,game);
        break;
      case 'alarm': {
        if(!rare(.55))break;
        // Important gameplay warning even before the carrier comes into view.
        const cue={gain:Math.max(.48,spatial.gain),pan:spatial.pan||0};
        this.contact(cue,'alarm',.55,{priority:4});
        break;
      }
      case 'carrier-arrival':
        this.contact({gain:Math.max(.22,spatial.gain),pan:spatial.pan||0}, 'arrival',.67,priority);
        break;
      case 'reinforcement':
        this.contact(spatial, 'drop',.73,priority);
        this.contact(spatial,'enemyBurst',.26,{delay:.16,...game});
        break;
      case 'carrier-disabled': case 'carrier-retreat': case 'carrier-departure':
        this.contact(spatial,'retreat',.65,priority);
        if(name==='carrier-disabled')this.contact(spatial,'collapse',.53,{delay:.11,...game});
        break;
      case 'charge': {
        if (!rare(.13)) break;
        const kind=detail && detail.type, variant=detail && detail.weaponVariant;
        if(variant==='needle') {
          this.burst(spatial,1600,2950,.24,.24,{attack:.035,q:3.2,...priority});
        } else if(variant==='burst') {
          this.contact(spatial,'rattle',.43,{rate:1.34,...priority});
        } else if(variant==='flare') {
          this.burst(spatial,170,265,.54,.39,{attack:.21,colour:true,q:2.2,...priority});
          this.contact(spatial,'servo',.22,{delay:.18,...game});
        } else if(kind==='drone'){
          this.contact(spatial,'servo',.49,{rate:1.45,...priority});
          this.burst(spatial,1980,2710,.35,.21,{q:2.7,attack:.065, ...priority});
        } else if(kind==='brute'||kind==='shade'){
          this.burst(spatial,kind==='brute'?218:470,160,.42,.40,{colour:true,q:1.8,attack:.075,...priority});
          this.contact(spatial,'heavy',.29,{rate:.79,delay:.1,...game});
        } else {
          this.burst(spatial,213,310,.68,.35,{colour:true,q:2.5,attack:.19,...priority});
          this.contact(spatial,'servo',.31,{rate:.8,delay:.10,...game});
        }
        break;
      }
      case 'enemy-alert': case 'enemy-attack': case 'attack': {
        const kind=detail && (detail.type || (detail.entity && detail.entity.type));
        const alert = name === 'enemy-alert';
        if (!rare(alert ? .13 : .045)) break;
        const variant=detail && detail.weaponVariant;
        if(!alert && ['needle','burst','flare'].includes(variant)){
          this.contact(spatial,variant==='burst'?'enemyBurst':variant,
            variant==='flare'?.78:variant==='burst'?.61:.64,priority);
          // A separately positioned short material reaction, where provided.
          if(detail && Number.isFinite(detail.tx) && Number.isFinite(detail.ty)){
            const target=this.spatial({x:detail.tx,y:detail.ty},state,16);
            this.contact(target,variant==='flare'?'arc':'dry',.22,{delay:variant==='flare'?.13:.055,...game});
          }
          break;
        }
        if(kind==='shade') {
          this.burst(spatial, 715, 360, alert?.56:.26,.32,{colour:true,q:2.4,attack:.055,...priority});
          if (!alert) this.contact(spatial,'impact',.62,priority);
        } else if(kind==='drone') {
          this.contact(spatial,alert?'servo':'arc',.66,{rate:1.22,...priority});
          this.burst(spatial,1250,2360,.21,.17,{q:3,attack:.04,...game});
        } else if(kind==='brute') {
          this.contact(spatial,'heavy',alert?.38:.9,{rate:.84,...priority});
          this.burst(spatial,280,91,.39,.24,{colour:true, ...priority});
        } else {
          this.contact(spatial,alert?'servo':'heavy',alert?.47:.77,{rate:.83,...priority});
          if(kind==='boss')this.contact(spatial,'heavy',.41,{delay:.10,...game});
        }
        break;
      }
      case 'start': case 'stage':
        this.tone(self, 38, 118, .62, .18, { wave:'triangle', attack:.045, ...priority });
        this.burst(self, 224, 510, .7, .33, { colour:true, q:.95, attack:.086, ...priority });
        this.burst(self, 1820, 523, .32, .18, { delay:.37, ...priority });
        break;
      case 'dead':
        this.tone(self, 178, 24, .88, .26, { wave:'triangle', attack:.055, ...priority });
        this.burst(self, 1140, 95, .8, .19, { colour:true, attack:.08, ...priority });
        this.burst(self, 4160, 708, .18, .14, { q:1.4, ...priority });
        break;
      case 'victory':
        this.burst(self, 2210, 474, .45, .27, { q:1.2, ...priority });
        this.tone(self, 75, 173, .65, .18, { wave:'triangle', attack:.075, ...priority });
        this.burst(self, 722, 2820, .82, .13, { delay:.19, attack:.21, ...priority });
        break;
    }
  }

  update(state, dt = 0) {
    if (!this.ctx || this.ctx.state !== 'running' || !state) return;
    const t = this.ctx.currentTime;
    const playing = state.status === 'playing' && !this.hidden;
    const p = state.player;
    const stage = Math.max(1, finite(state.stage, 1));
    if (this.lastStage !== stage) {
      this.lastPos = null;
      this.steps = 0;
      this.lastStage = stage;
      this.probeAt = 0;
    }
    if (playing && p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
      if (this.lastPos) {
        const d = Math.hypot(p.x - this.lastPos.x, p.y - this.lastPos.y);
        // Ignore teleports, staircase scene transitions and dash bursts.
        if (d > .001 && d < .65 && !p.dashing && !p.dash && !this.explicitSteps) {
          const running = Boolean(p.sprint || p.sprinting || d / Math.max(.008, dt) > 4.75);
          this.steps += d;
          // Allow a step-event simulation to deliver its first normal stride
          // before inferring cadence. Never mix both sources after detection.
          const gap = this.firstInferredStep ? 1.24 : (running ? .86 : .69);
          if (this.steps >= gap) {
            this.firstInferredStep = false;
            const row = (state.map || [])[Math.floor(p.y)];
            this.playStep(row && row[Math.floor(p.x)], running);
            this.steps = 0;
          }
        }
        this.lastPos.x = p.x;
        this.lastPos.y = p.y;
      } else this.lastPos = { x:p.x, y:p.y };
    } else {
      this.lastPos = null;
      this.steps = 0;
    }
    // Probe world only six times a second; footsteps have a separate cheap path.
    if (t < this.probeAt) return;
    this.probeAt = t + .16;
    const scene=state.environment || {};
    const sceneIndex={shelter:0,annex:1,fracture:2}[scene.stageTag];
    const env=AIR[sceneIndex===undefined?(Math.floor(stage)-1)%AIR.length:sceneIndex];
    const listen = playing && !this.muted && this.volume > .001;
    const mutedBed = this.hidden || state.status === 'paused' ? 0 :
      state.status === 'menu' ? .20 : playing ? 1 : .055;
    this.ambience.gain.setTargetAtTime(mutedBed, t, .24);
    if (!listen || !p) {
      this.carrier.gain.gain.setTargetAtTime(0,t,.18);return;
    }
    let nearest = null, nearestD = 144, machine = null, machineD = 116, overhead=null, overheadD=484, anomaly=null, anomalyD=144;
    for (const e of (state.entities || [])) {
      if (!e || e.alive === false || !Number.isFinite(e.x) || !Number.isFinite(e.y)) continue;
      const dx = p.x - e.x, dy = p.y - e.y, d2 = dx * dx + dy * dy;
      if(ANOMALIES.has(e.type) && d2<anomalyD){anomaly=e;anomalyD=d2;}
      if(e.type==='carrier' && d2<overheadD){overhead=e;overheadD=d2;}
      if (MACHINERY.has(e.type) && d2 < machineD && (e.type !== 'generator' || e.active || e.used)) {
        machine = e; machineD = d2;
      }
      if (HOSTILE.has(e.type) && d2 < nearestD) {
        nearest = e; nearestD = d2;
      }
    }
    // Keep a single low-cost overhead sound, panned and distance-based.
    // Flight imagery is fictional; upward movement is only a sonic effect.
    const fly=overhead?this.spatial(overhead,state,22):{gain:0,pan:0};
    const departFade=overhead && overhead.flightState==='depart' ? 1-.78*clamp(finite(overhead.flightProgress),0,1) : 1;
    const overheadGain=overhead?Math.max(fly.gain,.20/(1+Math.sqrt(overheadD)*.17))*departFade:0;
    this.carrier.gain.gain.setTargetAtTime(overheadGain*.75,t,.20);
    this.carrier.filter.frequency.setTargetAtTime(240+overheadGain*920,t,.21);
    this.carrier.src.playbackRate.setTargetAtTime(1+overheadGain*.17,t,.35);
    if(this.carrier.panner)this.carrier.panner.pan.setTargetAtTime(fly.pan,t,.17);
    const pos = machine ? this.spatial(machine, state) : { gain: 0, pan:0 };
    const eerie=anomaly?this.spatial(anomaly,state,12):{gain:0,pan:0};
    const threat=nearest?clamp(1-Math.sqrt(nearestD)/12,0,1):0;
    const indoors=this.enclosed(state);
    const drift=Math.sin(t*.63+stage*2.1)*14;
    const power=scene.blackout?.04:clamp(finite(scene.power,1),0,1);
    const surge=scene.anomalyPhase==='active'?.23:scene.anomalyPhase==='warning'?.09:0;
    const shake=clamp(finite(scene.shake),0,1);
    const powered=.46+power*.54;
    this.low.filter.frequency.setTargetAtTime(env.rumble * (.65+power*.35) + pos.gain * 96*power + eerie.gain*68+drift+shake*32, t, .60);
    this.high.filter.frequency.setTargetAtTime(env.air * (.66+power*.34) + pos.gain * 302*power + eerie.gain*540+surge*730, t, .42);
    this.low.gain.gain.setTargetAtTime(env.bed * powered*(1+.17*threat) + pos.gain * .22*power+surge*.29+shake*.03, t, .50);
    this.high.gain.gain.setTargetAtTime(env.hiss * powered*(indoors?1.10:1.40) + pos.gain*.10*power+eerie.gain*.04+surge*.21, t, .42);
    if (this.high.panner) this.high.panner.pan.setTargetAtTime(pos.pan*.55+eerie.pan*.32+.10, t, .33);
    if(anomaly && t>=this.anomalyAt && eerie.gain>.045){
      this.anomalyAt=t+2.2+this.random()*3.2;
      this.contact(eerie,'rift',.37,{rate:.83+this.random()*.31,priority:1});
    }
    if (t >= this.ambientAt) {
      this.ambientAt = t + env.incident + this.random() * 6.8;
      // Vary angle and distance rather than a loop or repeated musical sting.
      // When a source is known anchor electrical/mechanical details to it.
      const a=this.random()*TAU, d=2.5+this.random()*6.5;
      const point={x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d};
      let air=this.spatial(point,state,12);
      let cue=env.cues[Math.floor(this.random()*env.cues.length)];
      if(scene.blackout && ['cable','flicker','reactor'].includes(cue))cue=this.random()<.5?'creak':'drip';
      if(cue===this.lastIncident)cue=env.cues[(env.cues.indexOf(cue)+1)%env.cues.length];
      this.lastIncident=cue;
      if(machine && ['cable','flicker','steam','reactor'].includes(cue))air=pos;
      // Atmospheric details remain perceptible but subordinate to gameplay cues.
      air={...air,gain:Math.max(.09,air.gain)*.93};
      const level={creak:.43,drip:.42,cable:.27,steam:.46,radio:.24,flicker:.38,rift:.34,pressure:.39,reactor:.31}[cue];
      this.contact(air,cue,level,{rate:.78+this.random()*.37,priority:1});
    }
    if (nearest && t >= this.creatureAt) {
      const enemy = this.spatial(nearest, state, 12);
      this.creatureAt = t + 1.4 + this.random() * 2.7;
      if (enemy.gain > .055) {
        const kind=nearest.type, moving=nearest.moving>.10 || nearest.anim==='move';
        if(kind==='drone'){
          this.burst(enemy,2150,1760,.30,.16,{q:2.9,attack:.065});
          this.contact(enemy,'servo',.21,{rate:1.47});
        } else if(kind==='brute'){
          this.contact(enemy,'heavy',moving?.40:.19,{rate:.83});
          this.burst(enemy,270,120,.39,.22,{colour:true,attack:.087});
        } else if(kind==='warden'||kind==='boss'){
          this.contact(enemy,'servo',.22,{rate:.70});
          this.burst(enemy,360,220,.38,.18,{colour:true,q:2.2,attack:.056});
        } else {
          this.burst(enemy,1050,300,.43,.22,{colour:true,q:2.8,attack:.11});
          if(moving)this.burst(enemy,1420,880,.12,.09,{delay:.08});
        }
      }
    }
    if (p.hp > 0 && p.hp < 31 && t >= this.heartbeatAt) {
      this.heartbeatAt = t + .59 + p.hp * .013;
      const air = { gain:.83 - p.hp*.012, pan:0 };
      this.tone(air, 55, 28, .16, .14, { attack:.022 });
      this.tone(air, 61, 29, .124, .10, { attack:.018, delay:.18 });
    }
  }
}

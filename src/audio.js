/* Paket audio: synthesised sound effects and a small generative soundtrack (Web Audio, no files) */
var AU=(function(){
  var C=null,OUT,SFX,MUS,MF,DL,NB,on={sfx:true,mus:true},tier=0,step=0,next=0,timer=0,playing=false,muffled=false;
  function ctx(){if(C)return C;var A=window.AudioContext||window.webkitAudioContext;if(!A)return null;
    try{if(navigator.audioSession)navigator.audioSession.type='ambient';}catch(e){}
    try{C=new A();}catch(e){return null;}
    var cp=C.createDynamicsCompressor();cp.threshold.value=-16;cp.ratio.value=4;cp.attack.value=.003;cp.release.value=.25;cp.connect(C.destination);
    OUT=C.createGain();OUT.gain.value=.9;OUT.connect(cp);
    SFX=C.createGain();SFX.gain.value=on.sfx?2.2:0;SFX.connect(OUT);
    MF=C.createBiquadFilter();MF.type='lowpass';MF.frequency.value=16000;MF.connect(OUT);
    MUS=C.createGain();MUS.gain.value=0;MUS.connect(MF);
    /* a dotted-eighth echo for the arpeggio */
    DL=C.createDelay(1);DL.delayTime.value=60/112*.75;var fb=C.createGain();fb.gain.value=.32;var dlf=C.createBiquadFilter();dlf.type='lowpass';dlf.frequency.value=2600;
    DL.connect(dlf);dlf.connect(fb);fb.connect(DL);dlf.connect(MUS);
    NB=C.createBuffer(1,C.sampleRate,C.sampleRate);var d=NB.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    return C;}
  function wake(){var c=ctx();if(c&&c.state==='suspended')try{var p=c.resume();if(p&&p.catch)p.catch(function(){});}catch(e){}return c;}
  function env(g,t,a,d,v,sus){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setTargetAtTime(sus||0,t+a,d/3);}
  function osc(dest,type,f,t,dur,o){o=o||{};var os=C.createOscillator(),g=C.createGain();os.type=type;os.frequency.setValueAtTime(f,t);if(o.to)os.frequency.exponentialRampToValueAtTime(o.to,t+(o.tt||dur));if(o.det)os.detune.value=o.det;
    var last=os;if(o.lp){var fl=C.createBiquadFilter();fl.type='lowpass';fl.frequency.setValueAtTime(o.lp,t);if(o.lpTo)fl.frequency.exponentialRampToValueAtTime(o.lpTo,t+dur);fl.Q.value=o.q||.7;os.connect(fl);last=fl;}
    env(g,t,o.a||.004,dur,o.v||.2);last.connect(g);g.connect(dest);if(o.pan&&C.createStereoPanner){var p=C.createStereoPanner();p.pan.value=o.pan;g.disconnect();g.connect(p);p.connect(dest);}
    os.start(t);os.stop(t+dur*2+.1);return g;}
  function noise(dest,t,dur,o){o=o||{};var s=C.createBufferSource(),f=C.createBiquadFilter(),g=C.createGain();s.buffer=NB;s.loop=true;f.type=o.ft||'bandpass';f.frequency.setValueAtTime(o.f||2000,t);if(o.fto)f.frequency.exponentialRampToValueAtTime(o.fto,t+dur);f.Q.value=o.q||1;
    env(g,t,o.a||.002,dur,o.v||.2);s.connect(f);f.connect(g);var last=g;if(o.pan!=null&&C.createStereoPanner){var p=C.createStereoPanner();p.pan.value=o.pan;g.connect(p);last=p;}last.connect(dest);s.start(t,Math.random()*.5);s.stop(t+dur*2+.1);}
  function hz(n){return 440*Math.pow(2,(n-69)/12);}
  var PENTA=[0,3,5,7,10];
  /* recorded sounds: Kenney's CC0 interface and starter-kit packs, trimmed to small MP3s */
  var BUF={},NAMES=['door','tele','act','key2','allkeys','checkpoint','lock','die','glitch','respawn','start','win','star','ui','near'],loading=false;
  function loadAll(base){if(loading||!ctx())return;loading=true;NAMES.forEach(function(n){fetch(base+'pk-'+n+'.mp3').then(function(r){if(!r.ok)throw 0;return r.arrayBuffer();})
      .then(function(a){return new Promise(function(ok,no){var p=C.decodeAudioData(a,ok,no);if(p&&p.then)p.then(ok,no);});}).then(function(b){BUF[n]=b;}).catch(function(){});});}
  function smp(n,o){var b=BUF[n];if(!b)return false;o=o||{};var t=C.currentTime+(o.at||0),s=C.createBufferSource(),g=C.createGain();s.buffer=b;
    s.playbackRate.value=(o.rate||1)*(1+(Math.random()-.5)*(o.vary==null?.04:o.vary));g.gain.value=(o.v==null?1:o.v)*.42;s.connect(g);var last=g;
    if(o.pan&&C.createStereoPanner){var p=C.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,o.pan));g.connect(p);last=p;}last.connect(SFX);s.start(t);return true;}
  var REC={
    key:function(n){return smp('key2',{rate:1+((n-1)%5)*.09,v:.9});},
    allkeys:function(){return smp('allkeys',{v:.6,at:.02});},
    die:function(){var a=smp('die',{v:.75,vary:.08});smp('glitch',{v:.8,at:.03,rate:.9});return a;},
    respawn:function(){return smp('respawn',{v:.5,rate:1.05});},
    checkpoint:function(){return smp('checkpoint',{v:.8});},
    start:function(){return smp('start',{v:.6});},
    win:function(){var a=smp('win',{v:.9});smp('allkeys',{v:.6,at:.18,rate:1.12});return a;},
    star:function(i){return smp('star',{v:1.9,rate:1+i*.12,vary:0});},
    near:function(pan){return smp('near',{v:.9,rate:1.25,pan:pan});},
    ui:function(){return smp('ui',{v:.5});},
    lock:function(){return smp('lock',{v:.7});},
    door:function(){return smp('door',{v:.75,rate:.8});},
    teleport:function(){var a=smp('tele',{v:.7,rate:1.1});S.shimmer();return a;},
    act:function(){return smp('act',{v:.9,rate:.75,vary:0});},
    zap:function(){var a=smp('glitch',{v:1,rate:.7});S.zapz();smp('die',{v:.45,rate:1.3});return a;},
    crush:function(){var a=smp('die',{v:.8,rate:.7});smp('door',{v:.9,rate:.6});return a;}};
  var S={
    key:function(n){var t=C.currentTime,b=76+PENTA[(n-1)%5]+12*Math.floor((n-1)/5);osc(SFX,'triangle',hz(b),t,.18,{v:.16});osc(SFX,'sine',hz(b+12),t+.05,.25,{v:.12});noise(SFX,t,.08,{ft:'highpass',f:6000,v:.05});},
    allkeys:function(){var t=C.currentTime;[72,76,79,84].forEach(function(n,i){osc(SFX,'triangle',hz(n),t+i*.06,.5,{v:.11,pan:(i-1.5)*.3});});},
    die:function(){var t=C.currentTime;osc(SFX,'square',900,t,.28,{to:55,v:.12,lp:3000,lpTo:300});
      for(var i=0;i<5;i++)noise(SFX,t+i*.035,.03,{ft:'bandpass',f:800+Math.random()*3000,q:3,v:.16,pan:(Math.random()-.5)*.8});osc(SFX,'sine',120,t,.3,{to:40,v:.35});},
    respawn:function(){var t=C.currentTime;osc(SFX,'sine',300,t,.14,{to:900,v:.14});},
    checkpoint:function(){var t=C.currentTime;osc(SFX,'triangle',hz(79),t,.2,{v:.14});osc(SFX,'triangle',hz(86),t+.1,.35,{v:.13});noise(SFX,t,.35,{ft:'bandpass',f:400,fto:3000,q:1.5,v:.05,a:.15});},
    start:function(){var t=C.currentTime;noise(SFX,t,.5,{ft:'bandpass',f:200,fto:2400,q:1.2,v:.07,a:.35});osc(SFX,'sine',hz(57),t+.4,.4,{v:.12});},
    win:function(){var t=C.currentTime;[72,76,79,84,88].forEach(function(n,i){osc(SFX,'triangle',hz(n),t+i*.07,.6,{v:.12,pan:(i-2)*.25});});osc(SFX,'sine',hz(48),t,.9,{v:.2});noise(SFX,t+.3,.6,{ft:'highpass',f:7000,v:.04});},
    star:function(i){var t=C.currentTime;osc(SFX,'sine',hz(84+i*4),t,.4,{v:.14});osc(SFX,'triangle',hz(96+i*4),t,.2,{v:.05});},
    near:function(pan){var t=C.currentTime;noise(SFX,t,.16,{ft:'bandpass',f:900,fto:2600,q:2,v:.2,a:.04,pan:pan});osc(SFX,'sine',1400,t,.08,{to:700,v:.03});},
    ui:function(){var t=C.currentTime;noise(SFX,t,.02,{ft:'highpass',f:3500,v:.08});osc(SFX,'sine',hz(88),t,.04,{v:.05});},
    laser:function(){var t=C.currentTime;osc(SFX,'sawtooth',110,t,.35,{v:.05,lp:1800,a:.02});osc(SFX,'sawtooth',220,t,.35,{v:.03,lp:2600,a:.02,det:7});noise(SFX,t,.3,{ft:'bandpass',f:3200,q:4,v:.05,a:.02});},
    zapz:function(){var t=C.currentTime;osc(SFX,'sawtooth',1800,t,.25,{to:90,v:.07,lp:6000});noise(SFX,t,.2,{ft:'highpass',f:2500,v:.12});},
    shimmer:function(){var t=C.currentTime;[84,88,91].forEach(function(n,i){osc(SFX,'sine',hz(n),t+i*.03,.25,{v:.04});});},
    door:function(){var t=C.currentTime;noise(SFX,t,.12,{ft:'lowpass',f:500,v:.3});osc(SFX,'square',70,t,.15,{v:.08,lp:400});},
    teleport:function(){S.shimmer();},act:function(){var t=C.currentTime;osc(SFX,'sine',hz(45),t,1.2,{v:.2});osc(SFX,'triangle',hz(57),t+.05,1,{v:.08});},
    zap:function(){S.zapz();},crush:function(){S.door();S.die();},
    lock:function(){var t=C.currentTime;osc(SFX,'square',220,t,.1,{v:.12,lp:900});osc(SFX,'square',165,t+.1,.12,{v:.1,lp:900});}};
  /* ---- generative soundtrack: Am F C G, layers added as the levels get harder ---- */
  var PROG=[[45,57,60,64],[41,53,57,60],[48,55,60,64],[43,55,59,62]],BPM=112,SIX=60/BPM/4;
  function sched(){while(next<C.currentTime+.15)sched3();}
  function sched3(){var t=next;var bar=(step>>4)%4,ch=PROG[bar],s=step%64;
      if(s%16===0){[0,1,2].forEach(function(k){osc(MUS,'sawtooth',hz(ch[k+1]),t,SIX*16,{v:.022,a:.6,lp:900,det:(k-1)*9});});}
      if(step%2===0){var bn=ch[0]+(step%8===6?12:0);osc(MUS,'sawtooth',hz(bn),t,SIX*1.6,{v:.07,lp:500+tier*250,lpTo:160,q:3});}
      if(tier>=1){var ar=ch[1+(step*3)%3]+12+((step>>2)%2?12:0);var g=osc(MUS,'triangle',hz(ar),t,SIX*.9,{v:.035});try{g.connect(DL);}catch(e){}}
      if(tier>=2&&step%4===2)noise(MUS,t,.03,{ft:'highpass',f:8000,v:.05});
      if(tier>=3&&step%4===0)osc(MUS,'sine',110,t,.18,{to:42,v:.16});
      step++;next+=SIX;}
  function startMusic(){if(!on.mus||playing||!wake())return;playing=true;next=C.currentTime+.08;MUS.gain.cancelScheduledValues(C.currentTime);MUS.gain.setTargetAtTime(.9,C.currentTime,.6);timer=setInterval(sched,30);}
  function stopMusic(){if(!playing||!C)return;playing=false;clearInterval(timer);MUS.gain.cancelScheduledValues(C.currentTime);MUS.gain.setTargetAtTime(0,C.currentTime,.15);}
  return {
    play:function(n,a){if(!on.sfx)return;if(!wake()||!S[n])return;try{if(!(REC[n]&&REC[n](a)))S[n](a);}catch(e){}},
    load:function(base){loadAll(base);},
    _ready:function(){return Object.keys(BUF).length;},
    music:function(v){if(v)startMusic();else stopMusic();},
    tier:function(t){tier=t;},
    muffle:function(v){if(!C||muffled===v)return;muffled=v;MF.frequency.setTargetAtTime(v?520:16000,C.currentTime,.12);},
    duck:function(){if(!C||!playing)return;var t=C.currentTime;MUS.gain.cancelScheduledValues(t);MUS.gain.setTargetAtTime(.25,t,.03);MUS.gain.setTargetAtTime(.9,t+.5,.4);},
    set:function(k,v){on[k]=!!v;if(k==='sfx'&&C)SFX.gain.setTargetAtTime(v?2.2:0,C.currentTime,.05);if(k==='mus'){if(v)startMusic();else stopMusic();}},
    get:function(k){return on[k];},
    unlock:function(){wake();},
    _reset:function(){C=null;playing=false;clearInterval(timer);},
    _musicTo:function(sec){if(!ctx())return;MUS.gain.value=.9;next=0;step=0;while(next<sec)sched3();},
    stopAll:function(){stopMusic();if(C&&C.suspend)setTimeout(function(){if(!playing)try{C.suspend();}catch(e){}},400);}};
})();

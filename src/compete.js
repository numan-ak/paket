/* ---------- competition: recorded runs, challenge links, live races, share cards ----------
   Lives inside the same closure as ui.js (build.js appends it), so it uses the game's own helpers.

   Every run records the packet's position ten times a second of scanner time (g.rec). A cleared run can be sent
   as a challenge link (#meydan=…): the level, the time, the deaths and the recording travel inside the link. The
   friend plays the same level with the challenger's run as an orange ghost beside them. The recording is checked
   before it is trusted: no step faster than the packet can move, never inside a wall or a scanner, every key
   passed, the exit reached. A live race (#yaris=…) connects two browsers directly (WebRTC through PeerJS's free
   broker); each side sends its position fifteen times a second and the first to the exit wins. */

var REC_DT=.1,REC_MAX=1800;
function recTick(g){if(!g.rec||g.won)return;if(g.recT===0&&!g.rec.length)g.recT=0;
  while(g.T>=g.recT&&g.rec.length<REC_MAX*2){g.rec.push(g.dead>0?255:Math.max(0,Math.min(254,Math.round(g.p[0]*8))),Math.max(0,Math.min(254,Math.round(g.p[1]*8))));g.recT+=REC_DT;}
  if(g.race&&g.T-(g.raceSent||-9)>=.066){g.raceSent=g.T;RACE.send({t:'p',T:+g.T.toFixed(3),x:+g.p[0].toFixed(3),y:+g.p[1].toFixed(3),d:g.dead>0?1:0,k:g.keys.filter(Boolean).length,dc:g.deaths});}}

/* ---- compact encoding: bytes → base64url */
function b64(bytes){var s='';for(var i=0;i<bytes.length;i++)s+=String.fromCharCode(bytes[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function unb64(t){var s=atob(t.replace(/-/g,'+').replace(/_/g,'/'));var a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a;}
function utf8(s){return unescape(encodeURIComponent(s));}
function deutf8(s){try{return decodeURIComponent(escape(s));}catch(e){return s;}}
/* payload: 'v1' ~ level name (English, stable across reorders) ~ time ×100 ~ deaths ~ flags ~ nick ~ recording */
function chalEncode(g){var f=(g.assist||g.aUsed?1:0)|(g.ghost?2:0);
  return ['1',b64(Array.from(utf8(DEF(g.i).name[1])).map(function(c){return c.charCodeAt(0);})),Math.round(g.time*100),g.deaths,f,b64(Array.from(utf8((SV.nick||'').slice(0,16))).map(function(c){return c.charCodeAt(0);})),b64(g.rec.length<=REC_MAX*2?g.rec:[])].join('.');}
function chalDecode(p){try{var a=p.split('.');if(a[0]!=='1'||a.length<7)return null;
    var name=deutf8(String.fromCharCode.apply(null,unb64(a[1]))),i=-1;for(var k=0;k<LV.length;k++)if(LV[k].name[1]===name)i=k;if(i<0)return null;
    var rec=unb64(a[6]);return {i:i,time:+a[2]/100,deaths:+a[3],flags:+a[4],nick:deutf8(String.fromCharCode.apply(null,unb64(a[5]))).slice(0,16),rec:rec};}catch(e){return null;}}
/* is the recording a run the packet could really make? */
function chalVerify(c){var why=chalVerify.why=[];var rec=c.rec,n=rec.length/2;if(n<3)return false;var lv=PK.load(LV[c.i]),held=lv.keys.map(function(){return 0;}),px=null,py=null,maxStep=PK.SPEED*REC_DT*1.35+.2;
  for(var j=0;j<n;j++){var t=j*REC_DT;if(rec[2*j]===255){px=null;continue;}var x=rec[2*j]/8,y=rec[2*j+1]/8;
    if(px!==null){var d=Math.hypot(x-px,y-py);if(d>maxStep&&!(lv.tp.length&&(PK.padAt(lv,px,py)||PK.padAt(lv,x,y)||d<12))){why.push('step '+j+' '+d.toFixed(2));return false;}}
    if(!PK.boxFree(lv,x,y,PK.HALF*.6,null)){why.push('wall '+j+' '+x+','+y);return false;}
    var hit=PK.hit(lv,x,y,t);if(hit&&!lv.zoneAt(x,y)){var nx=j+1<n&&rec[2*j+2]===255;if(!nx){why.push('hit '+j+' '+hit);return false;}}
    var ki;while((ki=PK.keyHere(lv,x,y,held,PK.KEY_R+.15))>=0)held[ki]=1;px=x;py=y;}
  var z=lv.zoneAt(px,py);why.push('end keys '+held.join('')+' zone '+(z&&z.t)+' n '+n+' t '+c.time);return held.every(Boolean)&&!!z&&z.t==='E'&&Math.abs(c.time-n*REC_DT)<n*REC_DT;}
function recGhost(rec,name,col){return {name:name,col:col,at:function(T){var q=T/REC_DT,i=Math.floor(q),n=rec.length/2;if(i>=n-1)return [rec[2*n-2]/8,rec[2*n-1]/8,0];if(i<0)i=0;
  if(rec[2*i]===255)return null;var f=q-i,x0=rec[2*i]/8,y0=rec[2*i+1]/8;if(rec[2*i+2]===255)return [x0,y0,0];var x1=rec[2*i+2]/8,y1=rec[2*i+3]/8;
  if(Math.hypot(x1-x0,y1-y0)>1)return [x0,y0,0];return [x0+(x1-x0)*f,y0+(y1-y0)*f,0];}};}
function chalUrl(g){return (STANDALONE_URL||location.origin+'/paket/')+'#meydan='+chalEncode(g);}

/* ---- share cards: 1200×630, drawn on a canvas, shared as a picture where the phone allows it */
function cardCanvas(o){var W=1200,H=630,cv=document.createElement('canvas');cv.width=W;cv.height=H;var x=cv.getContext('2d'),col=o.col||'46,245,154';
  var bg=x.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#03100a');bg.addColorStop(1,'#071a12');x.fillStyle=bg;x.fillRect(0,0,W,H);
  /* faint code rain */
  x.font='600 18px ui-monospace,Menlo,Consolas,monospace';for(var c=0;c<W/22;c++){var h=(c*37)%13+4,y0=((c*71)%20)*22;for(var r=0;r<h;r++){x.fillStyle='rgba('+col+','+(.02+.07*(r/h))+')';x.fillText((c*r+7)%3?'1':'0',c*22+6,y0+r*24);}}
  var glow=x.createRadialGradient(W*.78,H*.45,10,W*.78,H*.45,420);glow.addColorStop(0,'rgba('+col+',.18)');glow.addColorStop(1,'rgba('+col+',0)');x.fillStyle=glow;x.fillRect(0,0,W,H);
  /* the level, drawn small on the right */
  if(o.lv){var lv=o.lv,cs=24,ox=W-PK.W*cs-56,oy=(H-PK.H*cs)/2+10;x.save();x.shadowColor='rgba('+col+',.35)';x.shadowBlur=30;x.fillStyle='#06140d';x.fillRect(ox-8,oy-8,PK.W*cs+16,PK.H*cs+16);x.restore();
    for(var yy=0;yy<PK.H;yy++)for(var xx=0;xx<PK.W;xx++){var ch=lv.m[yy][xx];x.fillStyle=ch==='#'?'#0c2a1d':(xx+yy)%2?'#081b13':'#0a2017';x.fillRect(ox+xx*cs,oy+yy*cs,cs,cs);}
    lv.zones.forEach(function(z){x.fillStyle=z.t==='E'?'rgba(255,214,102,.22)':'rgba('+col+',.2)';z.cells.forEach(function(q){x.fillRect(ox+q[0]*cs,oy+q[1]*cs,cs,cs);});});
    lv.keys.forEach(function(k){x.fillStyle='#ffd666';x.beginPath();x.arc(ox+k[0]*cs,oy+k[1]*cs,6,0,7);x.fill();});
    lv.hz.forEach(function(h){var p=PK.pos(h,.7);x.fillStyle='#ff5c7a';x.beginPath();x.arc(ox+p[0]*cs,oy+p[1]*cs,7,0,7);x.fill();});
    x.strokeStyle='#ff5c7a';x.lineWidth=3;PK.laserSegs(lv,.7,0).forEach(function(s){x.beginPath();x.moveTo(ox+s[0]*cs,oy+s[1]*cs);x.lineTo(ox+s[2]*cs,oy+s[3]*cs);x.stroke();});
    if(o.path){x.strokeStyle='rgba('+col+',.85)';x.lineWidth=3;x.setLineDash([2,5]);x.beginPath();var first=1;for(var j=0;j<o.path.length/2;j+=3){var px=o.path[2*j],py=o.path[2*j+1];if(px===255){first=1;continue;}if(first){x.moveTo(ox+px/8*cs,oy+py/8*cs);first=0;}else x.lineTo(ox+px/8*cs,oy+py/8*cs);}x.stroke();x.setLineDash([]);}
    x.strokeStyle='rgba('+col+',.5)';x.lineWidth=2;x.strokeRect(ox-8,oy-8,PK.W*cs+16,PK.H*cs+16);}
  /* text */
  x.textBaseline='alphabetic';x.fillStyle='rgb('+col+')';x.font='800 30px ui-monospace,Menlo,Consolas,monospace';x.fillText('PAKET',64,84);
  x.fillStyle='rgba(207,233,220,.7)';x.font='600 20px ui-monospace,Menlo,Consolas,monospace';x.fillText(o.kicker||'',64,128);
  x.fillStyle='#f2fff8';x.font='800 50px system-ui,-apple-system,Segoe UI,Roboto,sans-serif';wrap(x,o.title||'',64,192,560,56);
  var yb=330;(o.stats||[]).forEach(function(s,k){var sx=64+k*190;x.fillStyle='#f2fff8';x.font='800 46px ui-monospace,Menlo,Consolas,monospace';x.fillText(s[0],sx,yb);x.fillStyle='rgba(207,233,220,.6)';x.font='600 18px ui-monospace,Menlo,Consolas,monospace';x.fillText(s[1],sx,yb+30);});
  if(o.stars!=null){x.font='900 40px system-ui,sans-serif';for(var k=0;k<3;k++){x.fillStyle=k<o.stars?'#ffd666':'rgba(255,214,102,.18)';x.fillText('★',64+k*46,420);}}
  if(o.line){x.fillStyle='rgb('+col+')';x.font='700 26px ui-monospace,Menlo,Consolas,monospace';wrap(x,o.line,64,o.stars!=null?480:440,560,34);}
  x.fillStyle='rgba(207,233,220,.55)';x.font='600 20px ui-monospace,Menlo,Consolas,monospace';x.fillText('numan-ak.github.io/paket',64,H-48);
  return cv;}
function wrap(x,t,X,Y,w,lh){var words=String(t).split(' '),line='';words.forEach(function(wd){var test=line?line+' '+wd:wd;if(x.measureText(test).width>w&&line){x.fillText(line,X,Y);Y+=lh;line=wd;}else line=test;});x.fillText(line,X,Y);}
function shareCard(cv,text,url,fname){var done=function(){};
  cv.toBlob(function(blob){var file=null;try{file=new File([blob],fname||'paket.png',{type:'image/png'});}catch(e){}
    var data={text:text+(url?'\n'+url:'')};
    if(file&&navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file],text:data.text}).catch(function(){});EV('paylas/kart');return;}
    if(navigator.share){navigator.share(data).catch(function(){});EV('paylas/metin');}
    else if(navigator.clipboard){navigator.clipboard.writeText(data.text).then(function(){flash(L2('Link kopyalandı','Link copied'),'🔗');});}
    /* also hand over the picture on computers */
    if(!navigator.share){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fname||'paket.png';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},2000);}},'image/png');}

/* ---- after a clear: the share screen with the card, a name box and the challenge link */
var LASTRUN=null;
function shareScreen(){var r=LASTRUN;if(!r)return;var s=$('[data-s="share"]'),th=ACT[actOf(r.i)];
  var cv=cardCanvas({col:th.c,lv:PK.load(LV[r.i]),path:r.rec,kicker:L2('BÖLÜM ','LEVEL ')+String(r.i+1).padStart(2,'0')+' · '+L2('PERDE ','ACT ')+(actOf(r.i)+1)+' · '+th.n[tr()?0:1].toUpperCase(),title:nm(r.i),
    stats:[[r.time.toFixed(2),L2('saniye','seconds')],[String(r.deaths),L2('ölüm','deaths')]],stars:r.stars,line:L2('Beni geçebilir misin?','Can you beat me?')+(r.flags?' '+L2('(yardımlı)','(assisted)'):'')});
  s.innerHTML='<div class="pk-card pk-share"><p class="pk-h"><small>'+L2('MEYDAN OKU','CHALLENGE')+'</small>'+L2('Arkadaşın seni geçebilir mi?','Can a friend beat you?')+'</p>'
   +'<img class="pk-cardimg" alt="" src="'+cv.toDataURL('image/png')+'">'
   +'<label class="pk-nick">'+L2('Kartta görünecek adın','Your name on the card')+'<input type="text" maxlength="16" autocomplete="nickname" value="'+esc(SV.nick||'')+'" placeholder="'+L2('takma ad','nickname')+'"></label>'
   +'<p class="pk-sub" style="margin:6px auto 12px">'+L2('Link açan, senin koşunu turuncu bir hayalet olarak yanında görerek aynı bölümü oynar.','Whoever opens the link plays the same level with your run beside them as an orange ghost.')+'</p>'
   +'<div class="pk-acts"><button class="pk-btn pri" data-act="chalsend" type="button">⚔ '+L2('Meydan oku','Send challenge')+'</button><button class="pk-btn" data-act="chalcopy" type="button">⧉ '+L2('Linki kopyala','Copy link')+'</button><button class="pk-btn" data-act="clearback" type="button">← '+L2('Geri','Back')+'</button></div></div>';
  show('share');}
function chalSend(){var r=LASTRUN;if(!r)return;var inp=$('.pk-nick input');if(inp){SV.nick=inp.value.trim().slice(0,16);save();}
  var url=r.url();var th=ACT[actOf(r.i)];
  var cv=cardCanvas({col:th.c,lv:PK.load(LV[r.i]),path:r.rec,kicker:(SV.nick?SV.nick.toUpperCase()+' · ':'')+L2('MEYDAN OKUYOR','CHALLENGES YOU'),title:nm(r.i),
    stats:[[r.time.toFixed(2),L2('saniye','seconds')],[String(r.deaths),L2('ölüm','deaths')]],stars:r.stars,line:L2('Beni geçebilir misin? Linke dokun.','Can you beat me? Tap the link.')});
  shareCard(cv,'⚔ Paket · '+nm(r.i)+' · '+r.time.toFixed(2)+' '+L2('sn','s')+' · '+r.deaths+' '+L2('ölüm','deaths')+'\n'+L2('Beni geçebilir misin?','Can you beat me?'),url,'paket-meydan.png');EV('meydan/gonder/'+(r.i+1));}

/* ---- opening a challenge */
var CHAL=null;
function openChallenge(p){var c=chalDecode(p);try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
  if(!c){flash(L2('Bu meydan okuma linki bozuk.','This challenge link is broken.'),'⚠');return;}c.ok=chalVerify(c);CHAL=c;var s=$('[data-s="chal"]'),who=c.nick||L2('Bir arkadaşın','A friend');
  s.innerHTML='<div class="pk-card"><p class="pk-h"><small>⚔ '+L2('MEYDAN OKUMA','CHALLENGE')+'</small>'+esc(who)+' '+L2('sana meydan okuyor','challenges you')+'</p>'
   +'<div class="pk-res"><div><b>'+tagOf(c.i)+'</b><span>'+esc(nm(c.i))+'</span></div><div><b>'+c.time.toFixed(2)+'</b><span>'+L2('saniye','seconds')+'</span></div><div><b>'+c.deaths+'</b><span>'+L2('ölüm','deaths')+'</span></div></div>'
   +'<p class="pk-sub" style="margin:10px auto 16px">'+(c.ok?L2('Koşusu turuncu hayalet olarak yanında olacak. Onu geç!','Their run will be beside you as an orange ghost. Beat it!'):L2('Bu kayıt doğrulanamadı; süre yine de hedefin.','This recording could not be verified; the time is still your target.'))+(c.flags?' '+L2('Not: rahat mod ya da ipucuyla yapılmış.','Note: made with relaxed mode or a hint.'):'')+'</p>'
   +'<div class="pk-acts"><button class="pk-btn pri" data-act="chalgo" type="button">▶ '+L2('Kabul et','Accept')+'</button><button class="pk-btn" data-act="title" type="button">'+L2('Sonra','Later')+'</button></div></div>';
  show('chal');EV('meydan/ac/'+(c.i+1));}
function chalGo(){var c=CHAL;if(!c)return;startLevel(c.i,true);var g=G;g.chal=c;g.ghost=null;g.rivals=c.ok&&c.rec.length?[recGhost(c.rec,c.nick||L2('rakip','rival'),'255,150,70')]:[];}

/* ---- live race
   The host picks a level (one of theirs or a proven workshop level) and the mode (normal or relaxed, fixed for the
   whole race). The guest must press "ready" before the host can start; after every race both are unready again. */
var RACE={conn:null,peer:null,role:null,lv:0,w:null,mode:'normal',nick:'',rival:null,rx:null,rReady:false,meReady:false,
  send:function(m){try{if(RACE.conn&&RACE.conn.open!==false)RACE.conn.send(m);}catch(e){}},rtt:0};
function loadPeer(cb){if(window.Peer)return cb();var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';s.onload=cb;s.onerror=function(){raceMsg(L2('Bağlantı aracı yüklenemedi. İnternetin açık mı?','Could not load the connection helper. Are you online?'),1);};document.head.appendChild(s);}
/* for tests and for two tabs on one machine: #yaris=…&yerel uses a BroadcastChannel instead of the network */
function localLink(code,role,on){var bc=new BroadcastChannel('paket-race-'+code),c={open:true,send:function(m){bc.postMessage({from:role,m:m});},close:function(){bc.close();}};
  bc.onmessage=function(e){if(e.data.from!==role)on.data(e.data.m);};setTimeout(function(){on.open(c);if(role==='guest')c.send({t:'join'});},50);return c;}
function raceCode(){var a='abcdefghjkmnpqrstuvwxyz23456789',s='';for(var i=0;i<6;i++)s+=a[Math.floor(Math.random()*a.length)];return s;}
function raceUrl(code){return (STANDALONE_URL||location.origin+'/paket/')+'#yaris='+code;}
function raceMsg(t,bad){var e=$('.pk-racemsg');if(e){e.textContent=t;e.style.color=bad?'#ff9aac':'';}}
function modeName(m){return m==='rahat'?L2('Rahat mod','Relaxed mode'):L2('Normal mod','Normal mode');}
function raceLvName(){return RACE.lv===CUS?(CUSTOM&&CUSTOM.name[0])||L2('Atölye bölümü','Workshop level'):nm(RACE.lv);}
function raceLvTag(){return RACE.lv===CUS?'✎':tagOf(RACE.lv);}
function lvOptions(sel){var opts='<optgroup label="'+L2('Bölümler','Levels')+'">',n=Math.min(LV.length,SV.open);sel=sel||'n:'+(n-1);
  for(var i=0;i<n;i++)opts+='<option value="n:'+i+'"'+(sel==='n:'+i?' selected':'')+'>'+tagOf(i)+' · '+esc(nm(i))+'</option>';opts+='</optgroup>';
  var my=(SV.my||[]).filter(function(E){return E.proof&&E.proof.ok;});
  if(my.length){opts+='<optgroup label="'+L2('Atölyem (kanıtlanmış)','My workshop (proven)')+'">';my.forEach(function(E){opts+='<option value="w:'+esc(E.id)+'"'+(sel==='w:'+E.id?' selected':'')+'>✎ '+esc(E.name)+'</option>';});opts+='</optgroup>';}
  return opts;}
function modeRadios(m){return '<div class="pk-nick pk-mode" role="radiogroup" aria-label="'+L2('Mod','Mode')+'">'+L2('Mod','Mode')
  +'<label><input type="radio" name="pkmode" value="normal"'+(m!=='rahat'?' checked':'')+'> ⚡ '+L2('Normal','Normal')+'</label><label><input type="radio" name="pkmode" value="rahat"'+(m==='rahat'?' checked':'')+'> 🐢 '+L2('Rahat','Relaxed')+'</label></div>';}
function raceScreen(){var s=$('[data-s="race"]');RACE.score={me:0,them:0};RACE.last=null;RACE.sel=null;
  s.innerHTML='<div class="pk-card"><p class="pk-h"><small>⚔ '+L2('YARIŞ','RACE')+'</small>'+L2('Arkadaşınla aynı anda oyna','Play a friend at the same time')+'</p>'
   +'<p class="pk-sub" style="margin:0 auto 12px">'+L2('Oda kur, linki gönder. Arkadaşın gelince bölümü ve modu odada istediğin kadar değiştirebilirsin; skor tutulur.','Open a room and send the link. Once your friend is in you can change the level and mode as often as you like; the score is kept.')+'</p>'
   +'<label class="pk-nick">'+L2('Bölüm','Level')+'<select class="pk-racelv">'+lvOptions()+'</select></label>'+modeRadios('normal')
   +'<label class="pk-nick">'+L2('Adın','Your name')+'<input type="text" class="pk-rnick" maxlength="16" value="'+esc(SV.nick||'')+'" placeholder="'+L2('takma ad','nickname')+'"></label>'
   +'<p class="pk-racemsg pk-sub" style="margin:8px auto 10px" aria-live="polite"></p>'
   +'<div class="pk-acts"><button class="pk-btn pri" data-act="racehost" type="button">'+L2('Oda kur','Open a room')+'</button><button class="pk-btn" data-act="racebye" type="button">← '+L2('Geri','Back')+'</button></div>'
   +'<p class="pk-sub" style="margin:14px auto 0;opacity:.75">'+L2('Canlı değil de: bir bölümü bitirince "Meydan oku" ile koşunu link olarak gönderebilirsin.','Not live? Clear a level and use "Challenge" to send your run as a link.')+'</p></div>';
  show('race');}
function raceSetup(c){RACE.conn=c;}
function cfgMsg(){return {lv:RACE.lv===CUS?null:LV[RACE.lv].name[1],w:RACE.w,mode:RACE.mode};}
function applyCfg(m){if(m.w){var E=decLevel(m.w);if(!E){raceMsg(L2('Atölye bölümü açılamadı.','Could not open the workshop level.'),1);return false;}CUSTOM=toDef(E);CUSTOM.from='race';CUSTOM.E=E;RACE.lv=CUS;RACE.w=m.w;}
  else{var i=-1;for(var k=0;k<LV.length;k++)if(LV[k].name[1]===m.lv)i=k;if(i<0){raceMsg(L2('Bu bölüm sende yok; oyunu yenile.','You do not have this level; reload the game.'),1);return false;}RACE.lv=i;RACE.w=null;}
  RACE.mode=m.mode==='rahat'?'rahat':'normal';return true;}
function raceOn(m){if(!m||!m.t)return;
  if(m.t==='join'&&RACE.role==='host'){if(RACE.busy)return;RACE.rReady=false;RACE.score={me:0,them:0};RACE.last=null;var c=cfgMsg();c.t='hello';c.nick=RACE.nick;RACE.send(c);}
  else if(m.t==='hello'&&RACE.role==='guest'){if(!applyCfg(m))return;RACE.rival=m.nick||L2('Rakip','Rival');RACE.meReady=false;RACE.score={me:0,them:0};RACE.last=null;RACE.send({t:'hi',nick:RACE.nick});raceLobby();}
  else if(m.t==='cfg'&&RACE.role==='guest'){if(!applyCfg(m))return;RACE.meReady=false;raceLobby();flash(L2('Oda sahibi bölümü ya da modu değiştirdi','The host changed the level or mode'),'⚙');}
  else if(m.t==='hi'&&RACE.role==='host'){RACE.rival=m.nick||L2('Rakip','Rival');raceLobby();}
  else if(m.t==='ready'&&RACE.role==='host'){RACE.rReady=!!m.on;raceLobbyState();if(m.on)AU.play('ui');}
  else if(m.t==='ping')RACE.send({t:'pong',at:m.at});
  else if(m.t==='pong'){RACE.rtt=Date.now()-m.at;var e=$('.pk-rconn');if(e)e.textContent=connText();}
  else if(m.t==='go'&&RACE.role==='guest'){if(!RACE.meReady)return;RACE.mode=m.mode==='rahat'?'rahat':RACE.mode;raceCount(Math.max(800,3000-RACE.rtt/2));}
  else if(m.t==='p'){RACE.rx=m;rchip();}
  else if(m.t==='emo'){var em=String(m.e||'').slice(0,4);if(EMOS.indexOf(em)>=0){flash(RACE.rival+': '+em,em);AU.play('ui');}}
  else if(m.t==='ff'){if(G&&G.race&&!G.won){flash(RACE.rival+' '+L2('pes etti!','gave up!'),'🏳');G.race=0;setTimeout(function(){G=null;raceResult(true,'ff');},900);}}
  else if(m.t==='win'){RACE.theirs=m;rchip();if(RACE.done&&RACE.last&&!RACE.last.b){RACE.last.b={time:m.time,deaths:m.deaths};if(scr==='race'&&$('.pk-last'))raceLobby();return;}raceCheck();}
  else if(m.t==='bye'){RACE.rReady=false;RACE.meReady=false;RACE.rx=null;rchip();
    if(G&&G.race){G.race=0;G.rivals=[];flash(L2('Rakip ayrıldı; yarış bitti.','Your rival left; the race is over.'),'⚠');setTimeout(function(){G=null;raceWaiting(L2('Rakip ayrıldı.','Your rival left.'));},1400);}
    else raceWaiting(L2('Rakip ayrıldı.','Your rival left.'));}}
var EMOS=['👏','😂','😤','🔥','🫡'];
function connText(){var c=RACE.conn,k=!c?'':c.kind==='relay'?L2('aktarma','relay'):c.peerConnection?L2('doğrudan','direct'):L2('yerel','local');return k?'● '+k+(RACE.rtt?' · '+RACE.rtt+' ms':''):'';}
/* the rival's live status, a small chip under the HUD during a race */
function rchip(){var e=$('.pk-rchip');if(!e)return;if(!G||!G.race){e.classList.remove('on');return;}var m=RACE.rx,t=RACE.theirs,nk=G.lv.keys.length;
  e.innerHTML='<b>'+esc(RACE.rival)+'</b>'+(t?' · 🏁 '+t.time.toFixed(2):(m?(nk?' · 🔑 '+(m.k||0)+'/'+nk:'')+' · ✕ '+(m.dc||0)+(m.d?' · 💥':''):' · …'));e.classList.add('on');}
/* host: back to waiting for someone to open the link */
function copyText(t,ok){var done=function(){flash(ok||L2('Link kopyalandı','Link copied'),'🔗');};
  if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(done,function(){fallback();});}else fallback();
  function fallback(){var ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');done();}catch(e){}ta.remove();}}
function linkBox(url){return '<div class="pk-linkbox"><input type="text" readonly value="'+esc(url)+'" aria-label="'+L2('Yarış linki','Race link')+'" onfocus="this.select()"><button class="pk-btn" data-act="racecopy" type="button">⧉ '+L2('Kopyala','Copy')+'</button></div>';}
function raceWaiting(msg){if(RACE.role!=='host'){var s0=$('[data-s="race"]');s0.innerHTML='<div class="pk-card"><p class="pk-h"><small>⚔ '+L2('YARIŞ','RACE')+'</small>'+esc(msg)+'</p><div class="pk-acts"><button class="pk-btn" data-act="racebye" type="button">⌂ '+L2('Ana menü','Main menu')+'</button></div></div>';show('race');return;}
  var s=$('[data-s="race"]');s.innerHTML='<div class="pk-card"><p class="pk-h"><small>⚔ '+L2('ODA AÇIK','ROOM OPEN')+'</small>'+esc(raceLvName())+'</p><p class="pk-sub" style="margin:6px auto">'+esc(modeName(RACE.mode))+'</p>'
   +linkBox(RACE.url)
   +'<p class="pk-racemsg pk-sub" style="margin:8px auto 12px" aria-live="polite">'+esc(msg||'')+' '+L2('Linki arkadaşına gönder; açınca burada görünecek.','Send the link to your friend; they appear here when they open it.')+'</p>'
   +'<div class="pk-acts"><button class="pk-btn" data-act="raceresend" type="button">↗ '+L2('Paylaş','Share')+'</button><button class="pk-btn" data-act="racebye" type="button">'+L2('Odayı kapat','Close the room')+'</button></div></div>';show('race');}
function raceSel(){return RACE.lv===CUS?'w:'+((CUSTOM&&CUSTOM.E&&CUSTOM.E.id)||''):'n:'+RACE.lv;}
function raceLobby(){var s=$('[data-s="race"]'),host=RACE.role==='host',L=RACE.last,sc=RACE.score||{me:0,them:0};RACE.mine=null;RACE.theirs=null;RACE.busy=false;if(RACE.conn&&!RACE.conn.peerConnection&&RACE.conn.kind!=='relay'){}RACE.send({t:'ping',at:Date.now()});
  s.innerHTML='<div class="pk-card pk-lobby"><p class="pk-h"><small>⚔ '+L2('YARIŞ ODASI','RACE ROOM')+' <span class="pk-rconn">'+connText()+'</span></small>'
     +'<span class="pk-score"><span>'+esc(RACE.nick||L2('Sen','You'))+'</span><b>'+sc.me+'</b><i>–</i><b>'+sc.them+'</b><span>'+esc(RACE.rival)+'</span></span></p>'
   +(L?'<div class="pk-last '+(L.won?'w':'l')+'"><b>'+(L.won?L2('Kazandın!','You won!'):esc(RACE.rival)+' '+L2('kazandı','won'))+(L.why==='ff'?' · '+(L.won?L2('rakip pes etti','rival gave up'):L2('pes ettin','you gave up')):'')+'</b>'+(L.why==='ff'?'':'<span>')+(L.why==='ff'?'':(L.a?L.a.time.toFixed(2)+' '+L2('sn','s')+' · '+L.a.deaths+' ✕':'—')+' &nbsp;vs&nbsp; '+(L.b?L.b.time.toFixed(2)+' '+L2('sn','s')+' · '+L.b.deaths+' ✕':'—')+'</span>')+'<button class="pk-btn pk-ico" data-act="racecard" type="button" title="'+L2('Kartı paylaş','Share card')+'" aria-label="'+L2('Kartı paylaş','Share card')+'">↗</button></div>':'')
   +(host?'<div class="pk-rcfg"><label class="pk-nick">'+L2('Bölüm','Level')+'<select class="pk-racelv" data-race="cfg">'+lvOptions(raceSel())+'</select><button class="pk-btn pk-ico" data-act="racerand" type="button" title="'+L2('Rastgele bölüm','Random level')+'" aria-label="'+L2('Rastgele bölüm','Random level')+'">🎲</button></label>'+modeRadios(RACE.mode)+'</div>'
         :'<div class="pk-res pk-rsum"><div><b>'+raceLvTag()+'</b><span>'+esc(raceLvName())+'</span></div><div><b>'+(RACE.mode==='rahat'?'🐢':'⚡')+'</b><span>'+esc(modeName(RACE.mode))+'</span></div></div>')
   +'<div class="pk-emos">'+EMOS.map(function(e){return '<button type="button" data-act="raceemo" data-i="'+e+'" aria-label="'+e+'">'+e+'</button>';}).join('')+'</div>'
   +'<p class="pk-racemsg pk-sub" style="margin:6px auto 10px" aria-live="polite"></p><div class="pk-acts pk-lobbyacts"></div></div>';
  show('race');raceLobbyState();var sel=s.querySelector('[data-race="cfg"]');if(sel){sel.addEventListener('change',raceCfgChange);s.querySelectorAll('input[name=pkmode]').forEach(function(r){r.addEventListener('change',raceCfgChange);});}}
function raceLobbyState(){var acts=$('.pk-lobbyacts');if(!acts)return;var again=!!RACE.last;
  if(RACE.role==='host'){acts.innerHTML='<button class="pk-btn pri" data-act="racego" type="button"'+(RACE.rReady?'':' disabled')+'>▶ '+(again?L2('Yeni tur','Next round'):L2('Başlat','Start'))+'</button><button class="pk-btn" data-act="racebye" type="button">'+L2('Odayı kapat','Close the room')+'</button>';
    raceMsg(RACE.rReady?RACE.rival+' '+L2('hazır. Başlatınca ikinizde de geri sayım başlar.','is ready. Start and the countdown runs on both screens.'):L2('Rakibin "Hazırım" demesini bekle. Bu arada bölümü ya da modu değiştirebilirsin.','Waiting for your rival to tap "Ready". You can change the level or mode meanwhile.'));}
  else{acts.innerHTML='<button class="pk-btn'+(RACE.meReady?'':' pri')+'" data-act="raceready" type="button">'+(RACE.meReady?'✓ '+L2('Hazırım (geri al)','Ready (undo)'):L2('Hazırım','Ready'))+'</button><button class="pk-btn" data-act="racebye" type="button">'+L2('Ayrıl','Leave')+'</button>';
    raceMsg(RACE.meReady?L2('Oda sahibinin başlatmasını bekle.','Waiting for the host to start.'):L2('Hazır olunca "Hazırım"a bas.','Tap "Ready" when you are.'));}}
/* host changed the level or mode in the room: tell the guest, who has to be ready again */
function raceCfgChange(){var sel=$('[data-race="cfg"]'),md=$('[data-s="race"] input[name=pkmode]:checked');if(!sel)return;
  if(!racePickFrom(sel.value,md&&md.value))return;RACE.rReady=false;var c=cfgMsg();c.t='cfg';RACE.send(c);raceLobbyState();}
function racePickFrom(v,mode){RACE.mode=mode==='rahat'?'rahat':'normal';
  if(v.slice(0,2)==='w:'){var id=v.slice(2),E=(SV.my||[]).filter(function(x){return x.id===id;})[0];if(!E)return false;CUSTOM=toDef(E);CUSTOM.from='race';CUSTOM.E=E;RACE.lv=CUS;RACE.w=encLevel(E);}
  else{RACE.lv=+v.slice(2);RACE.w=null;}return true;}
function racePick(){var sel=$('.pk-racelv'),inp=$('.pk-rnick'),md=$('[data-s="race"] input[name=pkmode]:checked');
  if(inp){SV.nick=inp.value.trim().slice(0,16);save();}RACE.nick=SV.nick||L2('Oyuncu','Player');return racePickFrom(sel?sel.value:'n:0',md&&md.value);}
function raceRand(){var sel=$('[data-race="cfg"]');if(!sel)return;var o=[].slice.call(sel.options).filter(function(x){return x.value!==sel.value;});if(!o.length)return;sel.value=o[Math.floor(Math.random()*o.length)].value;raceCfgChange();}
function raceForfeitAsk(){var b=$('.pk-offer');b.innerHTML='<b class="of-t">'+L2('Yarışı bırak?','Give up the race?')+'</b><button class="of-b" type="button" data-act="raceff">🏳 '+L2('Pes et','Give up')+'</button><button class="of-b pri" type="button" data-act="offno">'+L2('Devam','Keep going')+'</button>';
  requestAnimationFrame(function(){b.classList.add('on');});clearTimeout(offerHide.t);offerHide.t=setTimeout(offerHide,6000);}
function raceForfeit(){offerHide();if(!G||!G.race)return;RACE.send({t:'ff'});G.race=0;G=null;raceResult(false,'ff');}
function raceShareLink(){var url=RACE.url;shareCard(cardCanvas({col:'255,150,70',lv:PK.load(DEF(RACE.lv)),kicker:'⚔ '+L2('CANLI YARIŞ','LIVE RACE')+' · '+modeName(RACE.mode).toUpperCase(),title:raceLvName(),line:(RACE.nick?RACE.nick+' ':'')+L2('seni yarışa çağırıyor. Linke dokun, hazır ol, aynı anda başlayalım.','is calling you to a race. Tap the link, get ready, and we start together.')}),
  '⚔ Paket · '+L2('Canlı yarış: ','Live race: ')+raceLvName()+' · '+modeName(RACE.mode),url,'paket-yaris.png');}
/* ---- two ways to reach the other player, tried together:
   1. WebRTC through PeerJS: direct, fastest, but some networks (strict NAT, firewalls, VPNs) never let it open;
   2. a relay over a public MQTT broker (WebSocket, works wherever web pages work). Messages carry the room code
      in the topic and nothing personal beyond the nickname.
   The guest sends "join" on both; the host answers on whichever arrives first and sticks with it. */
try{addEventListener('pagehide',function(){if(RACE.conn)RACE.send({t:'bye'});});}catch(e){}
var BROKERS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
function mqttLink(code,role,onMsg,onUp){var dead=false,ws=null,bi=0,buf=new Uint8Array(0),ping=null,up=false,queue=[],me=Math.random().toString(36).slice(2,10);
  var sub='paketyaris/'+code+'/'+(role==='host'?'g':'h'),pub='paketyaris/'+code+'/'+(role==='host'?'h':'g');
  function str(t){var b=new TextEncoder().encode(t);return [b.length>>8,b.length&255].concat(Array.from(b));}
  function len(n){var o=[];do{var d=n%128;n=Math.floor(n/128);if(n>0)d|=128;o.push(d);}while(n>0);return o;}
  function pkt(h,body){return new Uint8Array([h].concat(len(body.length),body));}
  function sendRaw(u){if(ws&&ws.readyState===1)ws.send(u);}
  function connect(){if(dead)return;try{ws=new WebSocket(BROKERS[bi%BROKERS.length],'mqtt');}catch(e){bi++;return setTimeout(connect,800);}ws.binaryType='arraybuffer';
    var opened=false,t=setTimeout(function(){if(!opened){try{ws.close();}catch(e){}}},6000);
    ws.onopen=function(){opened=true;clearTimeout(t);sendRaw(pkt(0x10,str('MQTT').concat([4,2,0,60],str('pk'+me))));};
    ws.onmessage=function(e){var d=new Uint8Array(e.data),nb=new Uint8Array(buf.length+d.length);nb.set(buf);nb.set(d,buf.length);buf=nb;parse();};
    ws.onclose=function(){clearInterval(ping);up=false;if(dead)return;bi++;setTimeout(connect,opened?500:200);};
    ws.onerror=function(){};}
  function parse(){for(;;){if(buf.length<2)return;var m=1,v=0,i=1,b;do{if(i>=buf.length)return;b=buf[i++];v+=(b&127)*m;m*=128;}while(b&128);
    if(buf.length<i+v)return;var type=buf[0]>>4,body=buf.slice(i,i+v);buf=buf.slice(i+v);
    if(type===2){sendRaw(pkt(0x82,[0,1].concat(str(sub),[0])));}
    else if(type===9){up=true;ping=setInterval(function(){sendRaw(new Uint8Array([0xC0,0]));},25000);var q=queue;queue=[];q.forEach(publish);onUp&&onUp(link);}
    else if(type===3){var tl=(body[0]<<8)|body[1],off=2+tl;try{var o=JSON.parse(new TextDecoder().decode(body.slice(off)));if(o&&o.f!==me)onMsg(o.m,link);}catch(e){}}}}
  function publish(m){if(!up){queue.push(m);return;}sendRaw(pkt(0x30,str(pub).concat(Array.from(new TextEncoder().encode(JSON.stringify({f:me,m:m}))))));}
  var link={open:true,kind:'relay',send:publish,close:function(){dead=true;link.open=false;clearInterval(ping);try{sendRaw(new Uint8Array([0xE0,0]));ws&&ws.close();}catch(e){}}};
  connect();return link;}
function raceStatus(t){var h=$('[data-s="race"] .pk-h');if(h&&RACE.role==='guest'&&!RACE.conn)raceMsg(t);}
function raceHost(){if(!racePick())return;RACE.role='host';RACE.rReady=false;RACE.gid=null;RACE.links=[];
  var code=raceCode(),local=/yerel/.test(location.hash+location.search);RACE.url=raceUrl(code)+(local?'&yerel':'');
  raceMsg(L2('Oda açılıyor…','Opening a room…'));
  var shown=false,ready=function(){if(shown)return;shown=true;raceWaiting(L2('Oda açık.','Room open.'));if(touch&&navigator.share)raceShareLink();EV('yaris/kur/'+(RACE.lv===CUS?'atolye':'bolum')+'/'+RACE.mode);};
  var hostIn=function(m,link){if(!m||!m.t)return;
    if(m.t==='join'){if(RACE.conn&&RACE.gid&&m.g&&m.g!==RACE.gid){link.send({t:'full'});return;}
      if(RACE.conn&&RACE.gid===m.g)return;RACE.conn=link;RACE.gid=m.g||'x';}
    else if(link!==RACE.conn)return;
    if(m.t==='bye'){RACE.gid=null;RACE.conn=null;}
    raceOn(m);};
  if(local){var lc=localLink(code,'host',{open:function(){ready();},data:function(m){hostIn(m,lc);}});RACE.links.push(lc);return;}
  var relay=mqttLink(code,'host',hostIn,function(){ready();});RACE.links.push(relay);
  loadPeer(function(){try{var p=new Peer('paket-'+code);RACE.peer=p;p.on('open',ready);p.on('error',function(){});
    p.on('connection',function(c){c.on('data',function(m){hostIn(m,c);});c.on('close',function(){if(RACE.conn===c){RACE.conn=null;RACE.gid=null;raceOn({t:'bye'});}});});}catch(e){}});
  setTimeout(function(){if(!shown)raceMsg(L2('Oda açılamadı. İnternet bağlantını kontrol edip tekrar dene.','Could not open a room. Check your connection and try again.'),1);},12000);}
function raceJoin(code,local){RACE.role='guest';RACE.nick=SV.nick||L2('Oyuncu','Player');RACE.meReady=false;RACE.conn=null;RACE.links=[];var gid=Math.random().toString(36).slice(2,10),s=$('[data-s="race"]');
  s.innerHTML='<div class="pk-card"><p class="pk-h"><small>⚔ '+L2('YARIŞA KATIL','JOIN RACE')+'</small>'+L2('Bağlanıyor…','Connecting…')+'</p>'
   +'<label class="pk-nick">'+L2('Adın','Your name')+'<input type="text" class="pk-rnick" maxlength="16" value="'+esc(SV.nick||'')+'" placeholder="'+L2('takma ad','nickname')+'"></label>'
   +'<p class="pk-racemsg pk-sub" style="margin:8px auto 10px" aria-live="polite"></p><div class="pk-acts"><button class="pk-btn" data-act="racebye" type="button">'+L2('Vazgeç','Cancel')+'</button></div></div>';show('race');
  var inp=s.querySelector('input');if(inp)inp.addEventListener('change',function(){SV.nick=inp.value.trim().slice(0,16);RACE.nick=SV.nick||RACE.nick;save();RACE.send({t:'hi',nick:RACE.nick});});
  var guestIn=function(m,link){if(!m||!m.t)return;
    if(!RACE.conn){if(m.t!=='hello'&&m.t!=='full')return;RACE.conn=link;RACE.links.forEach(function(l){if(l!==link)try{l.close();}catch(e){}});}
    else if(link!==RACE.conn)return;
    if(m.t==='full'){raceMsg(L2('Bu odada zaten bir yarış var.','This room already has a race going.'),1);return;}
    if(m.t==='bye'&&RACE.conn===link){RACE.conn=null;}
    raceOn(m);};
  var join={t:'join',g:gid};
  if(local){var lc=localLink(code,'guest',{open:function(c){c.send(join);},data:function(m){guestIn(m,lc);}});RACE.links.push(lc);return;}
  raceStatus(L2('Oda aranıyor…','Looking for the room…'));
  var relay=mqttLink(code,'guest',guestIn,function(l){if(!RACE.conn)l.send(join);});RACE.links.push(relay);
  /* the relay may come up before the host's; say join again a few times until someone answers */
  var tries=0,again=setInterval(function(){if(RACE.conn||RACE.role!=='guest'||++tries>12){clearInterval(again);if(!RACE.conn&&RACE.role==='guest')raceMsg(L2('Oda bulunamadı. Link eski olabilir ya da oda kapanmış; oda sahibinden yeni link iste.','Room not found. The link may be old or the room closed; ask the host for a new link.'),1);return;}relay.send(join);},2500);
  loadPeer(function(){try{var p=new Peer();RACE.peer=p;p.on('error',function(){});p.on('open',function(){var c=p.connect('paket-'+code,{reliable:true});RACE.links.push(c);
      c.on('open',function(){if(!RACE.conn)c.send(join);});c.on('data',function(m){guestIn(m,c);});c.on('close',function(){if(RACE.conn===c){RACE.conn=null;raceOn({t:'bye'});}});});}catch(e){}});EV('yaris/katil');}
function raceBye(){RACE.send({t:'bye'});var c=RACE.conn;RACE.conn=null;try{c&&c.close();}catch(e){}(RACE.links||[]).forEach(function(l){try{l.close();}catch(e){}});RACE.links=[];try{RACE.peer&&RACE.peer.destroy();}catch(e){}RACE.peer=null;RACE.role=null;RACE.rReady=RACE.meReady=false;if(G&&G.race){G=null;}title();}
function raceReady(){RACE.meReady=!RACE.meReady;RACE.send({t:'ready',on:RACE.meReady});raceLobbyState();}
function raceGo(){if(!RACE.rReady){raceMsg(L2('Rakip henüz hazır değil.','Your rival is not ready yet.'),1);return;}RACE.busy=true;RACE.send({t:'go',mode:RACE.mode});raceCount(3000);}
function raceCount(ms){RACE.mine=null;RACE.theirs=null;RACE.rx=null;RACE.busy=true;RACE.done=false;var s=$('[data-s="race"]'),end=Date.now()+ms;
  s.innerHTML='<div class="pk-card"><p class="pk-h"><small>⚔ '+esc(RACE.nick)+' vs '+esc(RACE.rival)+' · '+esc(modeName(RACE.mode))+'</small>'+esc(raceLvName())+'</p><p class="pk-count">3</p></div>';show('race');
  (function tick(){var left=end-Date.now(),e=$('.pk-count');if(left<=0){startLevel(RACE.lv,true);var g=G;g.race=1;g.ghost=null;g.assist=g.aUsed=RACE.mode==='rahat';
      g.rivals=[{name:RACE.rival,col:'255,150,70',at:function(){var m=RACE.rx;return m?[m.x,m.y,m.d]:null;}}];rchip();AU.play('start');return;}
    if(e){var n=Math.ceil(left/1000);if(e.textContent!==String(n)){e.textContent=n;AU.play('ui');}}setTimeout(tick,50);})();}
function raceCheck(){var a=RACE.mine,b=RACE.theirs;if(!a&&!b)return;
  if(a&&b){raceResult(a.time<b.time||(a.time===b.time&&a.deaths<=b.deaths)?!RACE.firstThem:false);}
  else if(b&&!a&&G&&G.race){RACE.firstThem=true;flash(RACE.rival+' '+L2('çıkışa ulaştı!','reached the exit!'),'⚔');setTimeout(function(){if(G&&G.race&&!G.won){G=null;raceResult(false);}},1600);}
  else if(a&&!b){raceResult(true);}}
function raceResult(won,why){if(RACE.done){if(RACE.last&&RACE.theirs&&!RACE.last.b){RACE.last.b=RACE.theirs;if(scr==='race'&&$('.pk-last'))raceLobby();}return;}RACE.done=true;RACE.busy=false;RACE.rReady=false;RACE.meReady=false;RACE.firstThem=false;var sc=RACE.score=RACE.score||{me:0,them:0};if(won)sc.me++;else sc.them++;
  RACE.last={won:won,why:why,a:RACE.mine,b:RACE.theirs};RACE.lastWon=won;rchip();raceLobby();AU.play(won?'win':'die');EV('yaris/bitti/'+(won?'kazandi':'kaybetti'));}

/* ---- wins in a challenge or a race never touch progress */
function competeWin(g){AU.play('win');BUZ([20,40,20,40,60]);
  if(g.race){RACE.mine={time:+g.time.toFixed(2),deaths:g.deaths};RACE.send({t:'win',time:RACE.mine.time,deaths:g.deaths});var them=!!RACE.theirs;setTimeout(function(){G=null;raceResult(!them);},700);return;}
  var c=g.chal,mine=+g.time.toFixed(2),win=mine<c.time||(mine===c.time&&g.deaths<c.deaths);LASTRUN=runOf(g);
  setTimeout(function(){var s=$('[data-s="chal"]'),d=Math.abs(mine-c.time).toFixed(2);
    s.innerHTML='<div class="pk-card"><p class="pk-h"><small>⚔ '+esc(nm(c.i))+'</small>'+(win?L2('Geçtin! ','You won! ')+d+' '+L2('sn daha hızlı','s faster'):L2('Bu sefer olmadı: ','Not this time: ')+d+' '+L2('sn geride','s behind'))+'</p>'
     +'<div class="pk-res"><div><b>'+mine.toFixed(2)+'</b><span>'+L2('sen','you')+' · '+g.deaths+' '+L2('ölüm','deaths')+'</span></div><div><b>'+c.time.toFixed(2)+'</b><span>'+esc(c.nick||L2('rakip','rival'))+' · '+c.deaths+' '+L2('ölüm','deaths')+'</span></div></div>'
     +'<div class="pk-acts" style="margin-top:16px">'+(win?'<button class="pk-btn pri" data-act="chalback" type="button">⚔ '+L2('Ona geri meydan oku','Challenge them back')+'</button>':'<button class="pk-btn pri" data-act="chalgo" type="button">↻ '+L2('Tekrar dene','Try again')+'</button>')+'<button class="pk-btn" data-act="title" type="button">⌂ '+L2('Ana menü','Main menu')+'</button></div></div>';
    G=null;show('chal');EV('meydan/bitti/'+(win?'kazandi':'kaybetti'));},650);}
function runOf(g){var rec=g.rec.slice();if(rec.length<REC_MAX*2)rec.push(Math.round(g.p[0]*8),Math.round(g.p[1]*8));var i=g.i,time=+g.time.toFixed(2),deaths=g.deaths,flags=(g.assist||g.aUsed?1:0)|(g.ghost?2:0),st=i<LV.length?stars(i,g.time,g.deaths,!!flags):0;
  var snap={i:i,time:g.time,deaths:deaths,assist:g.assist,aUsed:g.aUsed,ghost:g.ghost,rec:rec};
  return {i:i,time:time,deaths:deaths,flags:flags,stars:st,rec:rec,url:function(){return (STANDALONE_URL||location.origin+'/paket/')+'#meydan='+chalEncode(snap);}};}

/* ---- daily packet card */
function dailyCard(){var dn=PKD.dayNo(),r=SV.daily[dn];if(!r)return;var stk=streak();
  var cv=cardCanvas({col:'255,198,92',lv:PK.load(DAILY),kicker:L2('GÜNÜN PAKETİ #','DAILY PACKET #')+dn+' · '+dateStr(),title:L2('Bugünün bölümünü geçtim','I cleared today\'s packet'),
    stats:[[r.f.t.toFixed(2),L2('saniye','seconds')],[String(r.f.d),L2('ölüm','deaths')]].concat(stk>1?[['🔥'+stk,L2('gün seri','day streak')]]:[]),line:(r.f.a?L2('(rahat mod) ','(relaxed) '):'')+L2('Sen kaçta geçeceksin?','How fast will you be?')});
  shareCard(cv,L2('Paket · Günün paketi #','Paket · Daily packet #')+dn+' · '+r.f.t.toFixed(2)+' '+L2('sn','s')+' · '+r.f.d+' '+L2('ölüm','deaths'),(STANDALONE_URL||location.origin+'/paket/')+'#gunluk','paket-gunluk-'+dn+'.png');}

/* ---- deep links and buttons */
function competeHash(h){var m=/[#&]meydan=([A-Za-z0-9_.-]+)/.exec(h);if(m){G=null;EDIT=null;openChallenge(m[1]);return true;}
  m=/[#&]yaris=([a-z0-9]+)/.exec(h);if(m){var local=/yerel/.test(h);G=null;EDIT=null;try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}raceJoin(m[1],local);return true;}return false;}
function competeAct(a,i){
  if(a==='chalmake'){shareScreen();return true;}
  if(a==='chalsend'){chalSend();return true;}
  if(a==='clearback'){show('clear');return true;}
  if(a==='chalgo'){chalGo();return true;}
  if(a==='chalback'){shareScreen();return true;}
  if(a==='race'){raceScreen();return true;}
  if(a==='racehost'){raceHost();return true;}
  if(a==='racego'){raceGo();return true;}
  if(a==='racebye'){raceBye();return true;}
  if(a==='raceready'){raceReady();return true;}
  if(a==='racerand'){raceRand();return true;}
  if(a==='raceemo'){if(EMOS.indexOf(i)>=0){RACE.send({t:'emo',e:i});flash(L2('Gönderildi ','Sent ')+i,i);}return true;}
  if(a==='raceff'){raceForfeit();return true;}
  if(a==='raceresend'){raceShareLink();return true;}
  if(a==='racecopy'){copyText(RACE.url);return true;}
  if(a==='chalcopy'){var r=LASTRUN;if(r){var inp=$('.pk-nick input');if(inp){SV.nick=inp.value.trim().slice(0,16);save();}copyText(r.url());}return true;}
  if(a==='racecard'){var a2=RACE.last&&RACE.last.a,b2=RACE.last&&RACE.last.b;shareCard(cardCanvas({col:'255,150,70',lv:PK.load(DEF(RACE.lv)),kicker:'⚔ '+L2('CANLI YARIŞ','LIVE RACE')+' · '+modeName(RACE.mode).toUpperCase(),title:raceLvName(),
      stats:[[a2?a2.time.toFixed(2):'—',RACE.nick||L2('sen','you')],[b2?b2.time.toFixed(2):'—',RACE.rival||L2('rakip','rival')],[(RACE.score?RACE.score.me+'–'+RACE.score.them:''),L2('skor','score')]],line:RACE.lastWon?L2('Bu turu ben kazandım.','I won this round.'):L2('Rövanş istiyorum.','I want a rematch.')}),'⚔ Paket · '+raceLvName(),null,'paket-yaris.png');return true;}
  if(a==='dailycard'){dailyCard();return true;}
  return false;}
try{window.__pkVerify=chalVerify;window.__pkDecode=chalDecode;window.__pkPaths=typeof PK_PATH!=='undefined'?PK_PATH:null;window.__pkMkGhost=mkGhost;}catch(e){}

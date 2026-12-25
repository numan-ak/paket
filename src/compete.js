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
  if(g.race&&g.T-(g.raceSent||-9)>=.066){g.raceSent=g.T;RACE.send({t:'p',T:+g.T.toFixed(3),x:+g.p[0].toFixed(3),y:+g.p[1].toFixed(3),d:g.dead>0?1:0,k:g.keys.filter(Boolean).length});}}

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
   +'<div class="pk-acts"><button class="pk-btn pri" data-act="chalsend" type="button">⚔ '+L2('Meydan oku','Send challenge')+'</button><button class="pk-btn" data-act="clearback" type="button">← '+L2('Geri','Back')+'</button></div></div>';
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
function chalGo(){var c=CHAL;if(!c)return;startLevel(c.i,true);var g=G;g.chal=c;g.rivals=c.ok&&c.rec.length?[recGhost(c.rec,c.nick||L2('rakip','rival'),'255,150,70')]:[];}

/* ---- live race */
var RACE={conn:null,peer:null,role:null,lv:0,nick:'',rival:null,rx:null,send:function(m){try{if(RACE.conn&&RACE.conn.open!==false)RACE.conn.send(m);}catch(e){}},rtt:0};
function loadPeer(cb){if(window.Peer)return cb();var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';s.onload=cb;s.onerror=function(){raceMsg(L2('Bağlantı aracı yüklenemedi. İnternetin açık mı?','Could not load the connection helper. Are you online?'),1);};document.head.appendChild(s);}
/* for tests and for two tabs on one machine: #yaris=…&yerel uses a BroadcastChannel instead of the network */
function localLink(code,role,on){var bc=new BroadcastChannel('paket-race-'+code),c={open:true,send:function(m){bc.postMessage({from:role,m:m});},close:function(){bc.close();}};
  bc.onmessage=function(e){if(e.data.from!==role)on.data(e.data.m);};setTimeout(function(){on.open(c);if(role==='guest')c.send({t:'join'});},50);return c;}
function raceCode(){var a='abcdefghjkmnpqrstuvwxyz23456789',s='';for(var i=0;i<6;i++)s+=a[Math.floor(Math.random()*a.length)];return s;}
function raceUrl(code){return (STANDALONE_URL||location.origin+'/paket/')+'#yaris='+code;}
function raceMsg(t,bad){var e=$('.pk-racemsg');if(e){e.textContent=t;e.style.color=bad?'#ff9aac':'';}}
function raceScreen(){var s=$('[data-s="race"]'),opts='';for(var i=0;i<Math.min(LV.length,SV.open);i++)opts+='<option value="'+i+'"'+(i===Math.min(LV.length,SV.open)-1?' selected':'')+'>'+tagOf(i)+' · '+esc(nm(i))+'</option>';
  s.innerHTML='<div class="pk-card"><p class="pk-h"><small>⚔ '+L2('YARIŞ','RACE')+'</small>'+L2('Arkadaşınla aynı anda oyna','Play a friend at the same time')+'</p>'
   +'<p class="pk-sub" style="margin:0 auto 12px">'+L2('Bir bölüm seç, linki gönder. Arkadaşın açınca ikiniz aynı bölümde, aynı anda başlarsınız; rakibin turuncu görünür. Çıkışa ilk ulaşan kazanır.','Pick a level and send the link. When your friend opens it you both start the same level at once; your rival shows in orange. First to the exit wins.')+'</p>'
   +'<label class="pk-nick">'+L2('Bölüm','Level')+'<select class="pk-racelv">'+opts+'</select></label>'
   +'<label class="pk-nick">'+L2('Adın','Your name')+'<input type="text" maxlength="16" value="'+esc(SV.nick||'')+'" placeholder="'+L2('takma ad','nickname')+'"></label>'
   +'<p class="pk-racemsg pk-sub" style="margin:8px auto 10px" aria-live="polite"></p>'
   +'<div class="pk-acts"><button class="pk-btn pri" data-act="racehost" type="button">'+L2('Oda kur ve linki gönder','Open a room and send the link')+'</button><button class="pk-btn" data-act="racebye" type="button">← '+L2('Geri','Back')+'</button></div>'
   +'<p class="pk-sub" style="margin:14px auto 0;opacity:.75">'+L2('Canlı yarış istemiyorsan: bir bölümü bitirince "Meydan oku" ile koşunu link olarak gönderebilirsin.','Not live? Clear a level and use "Challenge" to send your run as a link.')+'</p></div>';
  show('race');}
function raceSetup(c){RACE.conn=c;}
function raceOn(m){if(!m||!m.t)return;
  if(m.t==='join'&&RACE.role==='host'){RACE.send({t:'hello',lv:LV[RACE.lv].name[1],nick:RACE.nick});}
  else if(m.t==='hello'&&RACE.role==='guest'){var i=-1;for(var k=0;k<LV.length;k++)if(LV[k].name[1]===m.lv)i=k;if(i<0){raceMsg(L2('Bu bölüm sende yok; oyunu yenile.','You do not have this level; reload the game.'),1);return;}
    RACE.lv=i;RACE.rival=m.nick||L2('Rakip','Rival');RACE.send({t:'hi',nick:RACE.nick});RACE.send({t:'ping',at:Date.now()});raceLobby();}
  else if(m.t==='hi'&&RACE.role==='host'){RACE.rival=m.nick||L2('Rakip','Rival');raceLobby();}
  else if(m.t==='ping')RACE.send({t:'pong',at:m.at});
  else if(m.t==='pong')RACE.rtt=Date.now()-m.at;
  else if(m.t==='go'){raceCount(Math.max(800,3000-RACE.rtt/2));}
  else if(m.t==='p'){RACE.rx=m;}
  else if(m.t==='win'){RACE.theirs=m;raceCheck();}
  else if(m.t==='bye'){raceMsg(L2('Rakip ayrıldı.','Your rival left.'),1);if(G&&G.race)flash(L2('Rakip ayrıldı','Rival left'),'⚠');}}
function raceLobby(){var s=$('[data-s="race"]');RACE.mine=null;RACE.theirs=null;
  s.innerHTML='<div class="pk-card"><p class="pk-h"><small>⚔ '+L2('YARIŞ HAZIR','RACE READY')+'</small>'+esc(RACE.nick||L2('Sen','You'))+' vs '+esc(RACE.rival)+'</p>'
   +'<div class="pk-res"><div><b>'+tagOf(RACE.lv)+'</b><span>'+esc(nm(RACE.lv))+'</span></div></div>'
   +'<p class="pk-racemsg pk-sub" style="margin:10px auto 14px" aria-live="polite">'+(RACE.role==='host'?L2('Hazır olunca başlat; ikinizde de geri sayım başlar.','Start when ready; the countdown runs on both screens.'):L2('Oda sahibinin başlatmasını bekle.','Waiting for the host to start.'))+'</p>'
   +'<div class="pk-acts">'+(RACE.role==='host'?'<button class="pk-btn pri" data-act="racego" type="button">▶ '+L2('Başlat','Start')+'</button>':'')+'<button class="pk-btn" data-act="racebye" type="button">'+L2('Ayrıl','Leave')+'</button></div></div>';
  show('race');AU.play('ui');}
function raceHost(){var sel=$('.pk-racelv'),inp=$('[data-s="race"] input');RACE.lv=sel?+sel.value:0;if(inp){SV.nick=inp.value.trim().slice(0,16);save();}RACE.nick=SV.nick||L2('Oyuncu','Player');RACE.role='host';
  var code=raceCode(),url=raceUrl(code),local=/yerel/.test(location.hash+location.search);
  raceMsg(L2('Oda açılıyor…','Opening a room…'));
  var ready=function(){raceMsg(L2('Link hazır. Arkadaşın açınca burada görünecek.','Link ready. Your friend appears here when they open it.'));
    shareCard(cardCanvas({col:'255,150,70',lv:PK.load(LV[RACE.lv]),kicker:'⚔ '+L2('CANLI YARIŞ','LIVE RACE'),title:nm(RACE.lv),line:(RACE.nick?RACE.nick+' ':'')+L2('seni yarışa çağırıyor. Linke dokun, aynı anda başlayalım.','is calling you to a race. Tap the link and we start together.')}),
      '⚔ Paket · '+L2('Canlı yarış: ','Live race: ')+nm(RACE.lv),url+(local?'&yerel':''),'paket-yaris.png');EV('yaris/kur');};
  if(local){raceSetup(localLink(code,'host',{open:function(){ready();},data:raceOn}));return;}
  loadPeer(function(){try{var p=new Peer('paket-'+code);RACE.peer=p;p.on('open',ready);p.on('error',function(e){raceMsg(L2('Bağlantı kurulamadı: ','Could not connect: ')+(e&&e.type||''),1);});
    p.on('connection',function(c){if(RACE.conn){c.close();return;}c.on('open',function(){raceSetup(c);});c.on('data',raceOn);c.on('close',function(){raceOn({t:'bye'});RACE.conn=null;});});}catch(e){raceMsg(String(e),1);}});}
function raceJoin(code,local){RACE.role='guest';RACE.nick=SV.nick||L2('Oyuncu','Player');raceScreen();var s=$('[data-s="race"]');
  s.querySelector('.pk-acts').innerHTML='<button class="pk-btn" data-act="racebye" type="button">'+L2('Vazgeç','Cancel')+'</button>';s.querySelector('.pk-racelv').closest('label').remove();
  s.querySelector('.pk-h').innerHTML='<small>⚔ '+L2('YARIŞA KATIL','JOIN RACE')+'</small>'+L2('Bağlanıyor…','Connecting…');
  var inp=s.querySelector('input');if(inp)inp.addEventListener('change',function(){SV.nick=inp.value.trim().slice(0,16);RACE.nick=SV.nick||RACE.nick;save();RACE.send({t:'hi',nick:RACE.nick});});
  if(local){raceSetup(localLink(code,'guest',{open:function(c){raceSetup(c);},data:raceOn}));return;}
  loadPeer(function(){try{var p=new Peer();RACE.peer=p;p.on('open',function(){var c=p.connect('paket-'+code,{reliable:true});c.on('open',function(){raceSetup(c);c.send({t:'join'});});c.on('data',raceOn);c.on('close',function(){raceOn({t:'bye'});RACE.conn=null;});});
    p.on('error',function(e){raceMsg(e&&e.type==='peer-unavailable'?L2('Oda bulunamadı; link eski olabilir.','Room not found; the link may be old.'):L2('Bağlantı kurulamadı.','Could not connect.'),1);});}catch(e){raceMsg(String(e),1);}});EV('yaris/katil');}
function raceBye(){RACE.send({t:'bye'});try{RACE.conn&&RACE.conn.close();}catch(e){}try{RACE.peer&&RACE.peer.destroy();}catch(e){}RACE.conn=null;RACE.peer=null;RACE.role=null;if(G&&G.race){G=null;}title();}
function raceGo(){RACE.send({t:'go'});raceCount(3000);}
function raceCount(ms){RACE.mine=null;RACE.theirs=null;RACE.rx=null;var s=$('[data-s="race"]'),end=Date.now()+ms;
  s.innerHTML='<div class="pk-card"><p class="pk-h"><small>⚔ '+esc(RACE.nick)+' vs '+esc(RACE.rival)+'</small>'+esc(nm(RACE.lv))+'</p><p class="pk-count">3</p></div>';show('race');
  (function tick(){var left=end-Date.now(),e=$('.pk-count');if(left<=0){startLevel(RACE.lv,true);var g=G;g.race=1;g.rivals=[{name:RACE.rival,col:'255,150,70',at:function(){var m=RACE.rx;return m?[m.x,m.y,m.d]:null;}}];AU.play('start');return;}
    if(e){var n=Math.ceil(left/1000);if(e.textContent!==String(n)){e.textContent=n;AU.play('ui');}}setTimeout(tick,50);})();}
function raceCheck(){var a=RACE.mine,b=RACE.theirs;if(!a&&!b)return;
  if(a&&b){raceResult(a.time<=b.time);}else if(b&&!a&&G&&G.race){flash(RACE.rival+' '+L2('çıkışa ulaştı!','reached the exit!'),'⚔');setTimeout(function(){if(G&&G.race&&!G.won){G=null;raceResult(false);}},1600);}else if(a&&!b){raceResult(true);}}
function raceResult(won){var s=$('[data-s="race"]'),a=RACE.mine,b=RACE.theirs;
  s.innerHTML='<div class="pk-card"><p class="pk-h"><small>⚔ '+esc(nm(RACE.lv))+'</small>'+(won?L2('Kazandın!','You won!'):esc(RACE.rival)+' '+L2('kazandı','won'))+'</p>'
   +'<div class="pk-res"><div><b>'+(a?a.time.toFixed(2):'—')+'</b><span>'+esc(RACE.nick)+(a?' · '+a.deaths+' '+L2('ölüm','deaths'):'')+'</span></div><div><b>'+(b?b.time.toFixed(2):'…')+'</b><span>'+esc(RACE.rival)+(b?' · '+b.deaths+' '+L2('ölüm','deaths'):'')+'</span></div></div>'
   +'<p class="pk-racemsg pk-sub" style="margin:10px auto 14px"></p><div class="pk-acts">'+(RACE.role==='host'?'<button class="pk-btn pri" data-act="racego" type="button">↻ '+L2('Rövanş','Rematch')+'</button>':'<span class="pk-sub">'+L2('Rövanşı oda sahibi başlatır.','The host starts a rematch.')+'</span>')+'<button class="pk-btn" data-act="racecard" type="button">↗ '+L2('Kartı paylaş','Share card')+'</button><button class="pk-btn" data-act="racebye" type="button">'+L2('Ayrıl','Leave')+'</button></div></div>';
  show('race');AU.play(won?'win':'die');RACE.lastWon=won;EV('yaris/bitti/'+(won?'kazandi':'kaybetti'));}

/* ---- wins in a challenge or a race never touch progress */
function competeWin(g){AU.play('win');BUZ([20,40,20,40,60]);
  if(g.race){RACE.mine={time:+g.time.toFixed(2),deaths:g.deaths};RACE.send({t:'win',time:RACE.mine.time,deaths:g.deaths});setTimeout(function(){G=null;
      if(RACE.theirs)raceCheck();else{raceResult(true);}},700);return;}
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
  if(a==='racecard'){var a2=RACE.mine,b2=RACE.theirs;shareCard(cardCanvas({col:'255,150,70',lv:PK.load(LV[RACE.lv]),kicker:'⚔ '+L2('CANLI YARIŞ','LIVE RACE'),title:nm(RACE.lv),
      stats:[[a2?a2.time.toFixed(2):'—',RACE.nick||L2('sen','you')],[b2?b2.time.toFixed(2):'—',RACE.rival||L2('rakip','rival')]],line:RACE.lastWon?L2('Yarışı ben kazandım.','I won the race.'):L2('Rövanş istiyorum.','I want a rematch.')}),'⚔ Paket · '+nm(RACE.lv),null,'paket-yaris.png');return true;}
  if(a==='dailycard'){dailyCard();return true;}
  return false;}
try{window.__pkVerify=chalVerify;window.__pkDecode=chalDecode;window.__pkPaths=typeof PK_PATH!=='undefined'?PK_PATH:null;window.__pkMkGhost=mkGhost;}catch(e){}

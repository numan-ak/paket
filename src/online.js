/* ---------- online: public rooms, up to four players, matches over several rounds ----------
   There is no game server. Everything goes through a public MQTT broker over a WebSocket (HiveMQ, EMQX as
   backup), the same way a chat would:
     paketyaris/v2/lobi/<code>      the room's card in the room list (retained, cleared by the broker's
                                    "last will" if the host vanishes)
     paketyaris/v2/oda/<code>/s     the room's state, written only by the host (retained, so a newcomer sees it)
     paketyaris/v2/oda/<code>/h     host events: countdown, closed, kicked
     paketyaris/v2/oda/<code>/u     players to host: join, ready, finished, gave up, left, reaction
     paketyaris/v2/oda/<code>/p     everyone's position during a race, ten times a second
   The host's browser is the referee: it keeps the roster, starts rounds, decides placings and the match.
   Nothing personal travels except the nickname. */

var ONB='paketyaris/v2/',ONMAX=4,ROUND_GRACE=25,LOBBY_TTL=40000;
var ONL={bus:null,role:null,code:null,me:null,st:null,rooms:{},browse:null,joinTry:null,lastPos:0,fin:null,graceT:null};
var PCOL=['46,245,154','255,150,70','99,210,255','255,120,220'];

/* ---- the bus: a tiny MQTT 3.1.1 client (QoS 0, retained messages, last will), or a local stand-in for tests */
function mqttBus(opt){opt=opt||{};var me='pk'+Math.random().toString(36).slice(2,10),ws=null,bi=0,buf=new Uint8Array(0),ping=null,up=false,dead=false,pid=1,subs=[],queue=[],ups=[];
  var enc=new TextEncoder(),dec=new TextDecoder();
  function str(t){var b=enc.encode(t);return [b.length>>8,b.length&255].concat(Array.from(b));}
  function bytes(u){return [u.length>>8,u.length&255].concat(Array.from(u));}
  function len(n){var o=[];do{var d=n%128;n=Math.floor(n/128);if(n>0)d|=128;o.push(d);}while(n>0);return o;}
  function pkt(h,body){return new Uint8Array([h].concat(len(body.length),body));}
  function raw(u){if(ws&&ws.readyState===1)ws.send(u);}
  function match(f,t){var a=f.split('/'),b=t.split('/');if(a[a.length-1]==='#')return b.slice(0,a.length-1).join('/')===a.slice(0,-1).join('/');if(a.length!==b.length)return false;for(var i=0;i<a.length;i++)if(a[i]!=='+'&&a[i]!==b[i])return false;return true;}
  function subscribeAll(){subs.forEach(function(s){raw(pkt(0x82,[(pid>>8)&255,pid&255].concat(str(s.f),[0])));pid=(pid%65000)+1;});}
  function connect(){if(dead)return;try{ws=new WebSocket(BROKERS[bi%BROKERS.length],'mqtt');}catch(e){bi++;return setTimeout(connect,800);}ws.binaryType='arraybuffer';
    var opened=false,t=setTimeout(function(){if(!opened){try{ws.close();}catch(e){}}},6000);
    ws.onopen=function(){opened=true;clearTimeout(t);var flags=2,pay=str(me);
      if(opt.will){flags|=4|(opt.will.retain?32:0);pay=pay.concat(str(opt.will.topic),bytes(enc.encode(opt.will.msg||'')));}
      raw(pkt(0x10,str('MQTT').concat([4,flags,0,60],pay)));};
    ws.onmessage=function(e){var d=new Uint8Array(e.data),nb=new Uint8Array(buf.length+d.length);nb.set(buf);nb.set(d,buf.length);buf=nb;parse();};
    ws.onclose=function(){clearInterval(ping);up=false;if(dead)return;bi++;setTimeout(connect,opened?600:250);};
    ws.onerror=function(){};}
  function parse(){for(;;){if(buf.length<2)return;var m=1,v=0,i=1,b;do{if(i>=buf.length)return;b=buf[i++];v+=(b&127)*m;m*=128;}while(b&128);
    if(buf.length<i+v)return;var head=buf[0],type=head>>4,body=buf.slice(i,i+v);buf=buf.slice(i+v);
    if(type===2){up=true;subscribeAll();clearInterval(ping);ping=setInterval(function(){raw(new Uint8Array([0xC0,0]));},25000);var q=queue;queue=[];q.forEach(function(x){pub(x[0],x[1],x[2]);});ups.forEach(function(f){f();});}
    else if(type===3){var tl=(body[0]<<8)|body[1],topic=dec.decode(body.slice(2,2+tl)),off=2+tl+(((head>>1)&3)?2:0),txt=dec.decode(body.slice(off)),o=null;
      if(txt){try{o=JSON.parse(txt);}catch(e){continue;}}
      subs.forEach(function(s){if(match(s.f,topic))s.cb(o,topic);});}}}
  function pub(topic,obj,retain){if(!up){queue.push([topic,obj,retain]);return;}var p=obj==null?[]:Array.from(enc.encode(JSON.stringify(obj)));raw(pkt(0x30|(retain?1:0),str(topic).concat(p)));}
  var bus={sub:function(f,cb){subs.push({f:f,cb:cb});if(up)raw(pkt(0x82,[(pid>>8)&255,pid&255].concat(str(f),[0])));pid=(pid%65000)+1;},
    unsub:function(f){subs=subs.filter(function(s){return s.f!==f;});if(up)raw(pkt(0xA2,[(pid>>8)&255,pid&255].concat(str(f))));pid=(pid%65000)+1;},
    pub:pub,onUp:function(f){ups.push(f);if(up)f();},isUp:function(){return up;},kind:'relay',
    close:function(){dead=true;clearInterval(ping);try{raw(new Uint8Array([0xE0,0]));ws&&ws.close();}catch(e){}}};
  connect();return bus;}
/* local stand-in (#…&yerel): BroadcastChannel between tabs, retained messages kept in localStorage */
function localBus(opt){var bc=new BroadcastChannel('paket-onl'),subs=[],id=Math.random().toString(36).slice(2),KEY='paket.onl.ret';
  function rets(){try{return JSON.parse(localStorage.getItem(KEY)||'{}');}catch(e){return {};}}
  function match(f,t){var a=f.split('/'),b=t.split('/');if(a.length!==b.length)return false;for(var i=0;i<a.length;i++)if(a[i]!=='+'&&a[i]!==b[i])return false;return true;}
  function deliver(t,o){subs.forEach(function(s){if(match(s.f,t))s.cb(o,t);});}
  bc.onmessage=function(e){deliver(e.data.t,e.data.o);};
  var bus={sub:function(f,cb){subs.push({f:f,cb:cb});setTimeout(function(){var r=rets();Object.keys(r).forEach(function(t){if(match(f,t))cb(r[t],t);});},20);},
    unsub:function(f){subs=subs.filter(function(s){return s.f!==f;});},
    pub:function(t,o,retain){if(retain){var r=rets();if(o==null)delete r[t];else r[t]=o;localStorage.setItem(KEY,JSON.stringify(r));}bc.postMessage({t:t,o:o});deliver(t,o);},
    onUp:function(f){setTimeout(f,10);},isUp:function(){return true;},kind:'local',
    close:function(){if(opt&&opt.will)bus.pub(opt.will.topic,opt.will.obj===undefined?null:opt.will.obj,opt.will.retain);bc.close();}};
  return bus;}
function onlLocal(){return /yerel/.test(location.hash+location.search);}
function newBus(opt){return onlLocal()?localBus(opt):mqttBus(opt);}

/* ---- small helpers */
/* one id per tab, so two tabs (or two people on one computer) are two players */
function onTabId(){var k='paket.onid',v=null;try{v=sessionStorage.getItem(k);if(!v){v=onId();sessionStorage.setItem(k,v);}}catch(e){v=v||onId();}return v;}
function onId(){return Math.random().toString(36).slice(2,10);}
function onNick(){return (SV.nick||'').trim()||L2('Oyuncu','Player')+' '+(SV.pid||(SV.pid=Math.floor(Math.random()*900+100)));}
function lvRef(cfg){if(cfg.w){var E=decLevel(cfg.w);return E?{i:CUS,E:E,name:E.name}:null;}for(var k=0;k<LV.length;k++)if(LV[k].name[1]===cfg.lv)return {i:k,name:nm(k)};return null;}
function cfgName(cfg){if(cfg&&cfg.w===1)return '✎ '+L2('Atölye bölümü','Workshop level');var r=lvRef(cfg||{});return r?(r.i===CUS?'✎ '+r.name:r.name):'?';}
function roundsName(n){return n>1?L2(n+' tur · ilk '+Math.ceil(n/2),'Best of '+n):L2('Tek tur','Single round');}
function onTopic(x){return ONB+'oda/'+ONL.code+'/'+x;}
function onMsg(t,bad){var e=$('.pk-onmsg');if(e){e.textContent=t||'';e.style.color=bad?'#ff9aac':'';}}

/* ---- browsing: the room list, quick match, join by code */
function onlineScreen(){onlLeaveRoom(true);var s=$('[data-s="race"]');
  s.innerHTML='<div class="pk-card pk-onl"><p class="pk-h"><small>⚔ '+L2('ÇEVRİMİÇİ YARIŞ','ONLINE RACE')+' <span class="pk-rconn pk-onstat">'+L2('bağlanıyor…','connecting…')+'</span></small>'+L2('Odalar','Rooms')+'</p>'
   +'<div class="pk-onbar"><label class="pk-nick">'+L2('Adın','Name')+'<input type="text" class="pk-rnick" maxlength="16" value="'+esc(SV.nick||'')+'" placeholder="'+L2('takma ad','nickname')+'"></label>'
     +'<button class="pk-btn pri" data-act="onquick" type="button">⚡ '+L2('Hızlı maç','Quick match')+'</button><button class="pk-btn" data-act="oncreate" type="button">＋ '+L2('Oda kur','Create')+'</button></div>'
   +'<div class="pk-rooms" aria-live="polite"><p class="pk-sub">'+L2('Odalar yükleniyor…','Loading rooms…')+'</p></div>'
   +'<div class="pk-onbar"><label class="pk-nick">'+L2('Kodla katıl','Join by code')+'<input type="text" class="pk-oncode" maxlength="6" autocapitalize="off" placeholder="abc123"></label><button class="pk-btn" data-act="oncode" type="button">'+L2('Katıl','Join')+'</button></div>'
   +'<p class="pk-onmsg pk-sub" aria-live="polite"></p>'
   +'<div class="pk-acts"><button class="pk-btn" data-act="onback" type="button">← '+L2('Geri','Back')+'</button></div></div>';
  show('race');var inp=s.querySelector('.pk-rnick');inp.addEventListener('change',function(){SV.nick=inp.value.trim().slice(0,16);save();});
  ONL.rooms={};if(!ONL.browse){ONL.browse=newBus();ONL.browse.sub(ONB+'lobi/+',function(o,t){var c=t.split('/').pop();if(o&&o.code===c)ONL.rooms[c]=o;else delete ONL.rooms[c];roomList();});
    ONL.browse.onUp(function(){var e=$('.pk-onstat');if(e)e.textContent='● '+L2('bağlı','online');ONL.browse.pub(ONB+'ara',{t:'ara'});roomList();});}
  else{var e=$('.pk-onstat');if(e)e.textContent=ONL.browse.isUp()?'● '+L2('bağlı','online'):L2('bağlanıyor…','connecting…');if(ONL.browse.isUp())ONL.browse.pub(ONB+'ara',{t:'ara'});ONL.browse.unsub(ONB+'lobi/+');ONL.browse.sub(ONB+'lobi/+',function(o,t){var c=t.split('/').pop();if(o&&o.code===c)ONL.rooms[c]=o;else delete ONL.rooms[c];roomList();});}
  clearInterval(ONL.listT);var askN=0;ONL.listT=setInterval(function(){if(scr==='race'&&$('.pk-rooms')){if(ONL.browse&&ONL.browse.isUp()&&++askN%3===0)ONL.browse.pub(ONB+'ara',{t:'ara'});roomList();}else clearInterval(ONL.listT);},5000);
  setTimeout(roomList,1500);EV('online/ac');}
function liveRooms(){var now=Date.now();return Object.keys(ONL.rooms).map(function(k){return ONL.rooms[k];}).filter(function(r){return r&&r.ts&&now-r.ts<LOBBY_TTL&&r.pub;}).sort(function(a,b){return (a.st==='open'?0:1)-(b.st==='open'?0:1)||b.ts-a.ts;});}
function roomList(){var box=$('.pk-rooms');if(!box)return;var rs=liveRooms();
  if(!rs.length){box.innerHTML='<p class="pk-sub pk-empty">'+(ONL.browse&&ONL.browse.isUp()?L2('Şu an açık oda yok. İlk odayı sen kur, ya da "Hızlı maç"a bas: biri gelince başlarsınız.','No open rooms right now. Create the first one, or tap "Quick match": you start when someone joins.'):L2('Bağlanıyor…','Connecting…'))+'</p>';return;}
  box.innerHTML=rs.slice(0,12).map(function(r){var full=r.n>=r.max,open=r.st==='open'&&!full;
    return '<div class="pk-room'+(open?'':' busy')+'"><div class="pk-room-i"><b>'+esc(r.name)+'</b><span>'+esc(cfgName(r.cfg))+' · '+(r.cfg&&r.cfg.mode==='rahat'?'🐢':'⚡')+' · '+esc(roundsName(r.cfg&&r.cfg.rounds||1))+(r.cfg&&r.cfg.rand?' · 🎲':'')+'</span></div>'
      +'<span class="pk-room-n">'+'●'.repeat(r.n)+'○'.repeat(Math.max(0,r.max-r.n))+'</span>'
      +'<button class="pk-btn'+(open?' pri':'')+'" data-act="onjoin" data-i="'+esc(r.code)+'" type="button"'+(open?'':' disabled')+'>'+(full?L2('Dolu','Full'):r.st!=='open'?L2('Oyunda','Playing'):L2('Katıl','Join'))+'</button></div>';}).join('');}
function onNickSave(){var inp=$('.pk-rnick');if(inp){SV.nick=inp.value.trim().slice(0,16);save();}}
function onQuick(){onNickSave();var rs=liveRooms().filter(function(r){return r.st==='open'&&r.n<r.max;});if(rs.length){onJoin(rs[0].code);return;}
  onHost({name:onNick()+L2('\'in odası',"'s room"),cfg:{lv:LV[Math.max(0,Math.min(LV.length,SV.open)-1)].name[1],w:null,mode:'normal',rounds:3,rand:true},max:ONMAX,pub:true});}
/* ---- create: the room settings form (also used by the host to change settings later) */
function onCreateScreen(edit){var s=$('[data-s="race"]'),st=edit&&ONL.st,c=st?st.cfg:{mode:'normal',rounds:3,rand:false},sel=c.w?'w:'+((CUSTOM&&CUSTOM.E&&CUSTOM.E.id)||''):c.lv?'n:'+((lvRef(c)||{}).i):null;
  s.innerHTML='<div class="pk-card pk-onl"><p class="pk-h"><small>⚔ '+(edit?L2('ODA AYARLARI','ROOM SETTINGS'):L2('YENİ ODA','NEW ROOM'))+'</small>'+(edit?esc(st.name):L2('Oda kur','Create a room'))+'</p>'
   +(edit?'':'<label class="pk-nick">'+L2('Oda adı','Room name')+'<input type="text" class="pk-onname" maxlength="24" value="'+esc(onNick()+L2('\'in odası',"'s room"))+'"></label>')
   +'<label class="pk-nick">'+L2('Bölüm','Level')+'<select class="pk-racelv">'+lvOptions(sel)+'</select></label>'
   +'<label class="pk-nick pk-chk"><input type="checkbox" class="pk-onrand"'+(c.rand?' checked':'')+'> 🎲 '+L2('Her tur rastgele bölüm','A random level every round')+'</label>'
   +modeRadios(c.mode)
   +'<div class="pk-nick pk-mode">'+L2('Maç','Match')+[1,3,5].map(function(n){return '<label><input type="radio" name="pkrounds" value="'+n+'"'+((c.rounds||1)===n?' checked':'')+'> '+(n===1?L2('Tek tur','1 round'):n+' '+L2('tur','rounds'))+'</label>';}).join('')+'</div>'
   +(edit?'':'<div class="pk-nick pk-mode">'+L2('Oyuncu','Players')+[2,3,4].map(function(n){return '<label><input type="radio" name="pkmax" value="'+n+'"'+(n===ONMAX?' checked':'')+'> '+n+'</label>';}).join('')+'</div>'
     +'<div class="pk-nick pk-mode">'+L2('Görünürlük','Visibility')+'<label><input type="radio" name="pkpub" value="1" checked> 🌐 '+L2('Herkese açık','Public')+'</label><label><input type="radio" name="pkpub" value="0"> 🔗 '+L2('Sadece link','Link only')+'</label></div>')
   +'<p class="pk-onmsg pk-sub" aria-live="polite"></p>'
   +'<div class="pk-acts"><button class="pk-btn pri" data-act="'+(edit?'onsave':'onopen')+'" type="button">'+(edit?L2('Kaydet','Save'):L2('Odayı aç','Open the room'))+'</button><button class="pk-btn" data-act="'+(edit?'onroom':'online')+'" type="button">← '+L2('Geri','Back')+'</button></div></div>';
  show('race');}
function onReadForm(){var g=function(q){var e=$('[data-s="race"] '+q);return e?e.value:null;},sel=g('.pk-racelv')||'n:0',cfg={mode:g('input[name=pkmode]:checked')==='rahat'?'rahat':'normal',rounds:+(g('input[name=pkrounds]:checked')||1),rand:!!($('.pk-onrand')&&$('.pk-onrand').checked),lv:null,w:null};
  if(sel.slice(0,2)==='w:'){var E=(SV.my||[]).filter(function(x){return x.id===sel.slice(2);})[0];if(E)cfg.w=encLevel(E);}else cfg.lv=LV[+sel.slice(2)].name[1];
  return {name:(g('.pk-onname')||'').trim().slice(0,24)||onNick()+L2('\'in odası',"'s room"),cfg:cfg,max:+(g('input[name=pkmax]:checked')||ONMAX),pub:g('input[name=pkpub]:checked')!=='0'};}

/* ---- host: owns the state */
function onHost(o){onNickSave();onlLeaveRoom(true);var code=raceCode();ONL.role='host';ONL.code=code;ONL.me=onTabId();
  ONL.bus=newBus({will:{topic:ONB+'lobi/'+code,msg:'',obj:null,retain:true}});
  ONL.st={code:code,name:o.name,host:ONL.me,cfg:o.cfg,max:o.max,pub:o.pub,phase:'lobby',round:0,players:[{id:ONL.me,nick:onNick(),ready:true,wins:0,host:1}],res:null,champ:null,ts:Date.now()};
  ONL.chat=[];ONL.bus.sub(onTopic('u'),hostIn);ONL.bus.sub(onTopic('p'),posIn);ONL.bus.sub(onTopic('h'),evIn);ONL.bus.sub(onTopic('m'),chatIn);
  ONL.bus.sub(ONB+'ara',function(){if(ONL.role==='host'&&ONL.st&&ONL.st.pub)ONL.bus.pub(ONB+'lobi/'+ONL.st.code,lobbyCard(),true);});
  ONL.bus.onUp(function(){hostPush();});clearInterval(ONL.beat);ONL.beat=setInterval(function(){if(ONL.role==='host')hostPush(true);},10000);
  roomScreen();EV('online/kur/'+(o.pub?'acik':'ozel'));}
function lobbyCard(){var s=ONL.st;return {code:s.code,name:s.name,cfg:{lv:s.cfg.lv,w:s.cfg.w?1:0,mode:s.cfg.mode,rounds:s.cfg.rounds,rand:s.cfg.rand},n:s.players.length,max:s.max,pub:s.pub,st:s.phase==='lobby'||s.phase==='result'||s.phase==='final'?'open':'playing',ts:Date.now()};}
function hostPush(beatOnly){var s=ONL.st;if(!s||ONL.role!=='host')return;s.ts=Date.now();if(s.pub)ONL.bus.pub(ONB+'lobi/'+s.code,lobbyCard(),true);if(!beatOnly){ONL.bus.pub(onTopic('s'),s,true);stIn(s);}}
function hostIn(m){var s=ONL.st;if(!m||!m.id||!s)return;var p=s.players.filter(function(x){return x.id===m.id;})[0];
  if(m.t==='join'){if(p){if(m.nick)p.nick=String(m.nick).slice(0,16);hostPush();return;}
    if(s.players.length>=s.max){ONL.bus.pub(onTopic('h'),{t:'full',to:m.id});return;}if(s.phase==='count'||s.phase==='race'){ONL.bus.pub(onTopic('h'),{t:'busy',to:m.id});return;}
    s.players.push({id:m.id,nick:String(m.nick||L2('Oyuncu','Player')).slice(0,16),ready:false,wins:0});hostPush();AU.play('ui');return;}
  if(!p)return;
  if(m.t==='ready'){p.ready=!!m.on;hostPush();}
  else if(m.t==='nick'){p.nick=String(m.nick||p.nick).slice(0,16);hostPush();}
  else if(m.t==='win'||m.t==='ff'){if(s.phase!=='race'||!s.res)return;if(s.res.some(function(r){return r.id===p.id;}))return;
    s.res.push({id:p.id,nick:p.nick,time:m.t==='win'?+m.time:null,deaths:+m.deaths||0,ff:m.t==='ff'});
    if(m.t==='win'&&!s.res.some(function(r){return r.id!==p.id&&!r.ff;})){s.first=Date.now();clearTimeout(ONL.graceT);ONL.graceT=setTimeout(hostEndRound,ROUND_GRACE*1000);}
    hostPush();if(s.res.length>=s.players.length)hostEndRound();}
  else if(m.t==='bye'){s.players=s.players.filter(function(x){return x.id!==p.id;});if(s.phase==='race'&&s.res&&s.res.length>=s.players.length)hostEndRound();else hostPush();}
  else if(m.t==='emo'){ONL.bus.pub(onTopic('h'),{t:'emo',from:p.nick,e:m.e});}}
function hostStart(){var s=ONL.st;if(!s||s.players.length<2)return onMsg(L2('Başlamak için en az iki oyuncu gerek.','You need at least two players.'),1);
  if(s.players.some(function(p){return !p.ready;}))return onMsg(L2('Herkes hazır olmalı.','Everyone has to be ready.'),1);
  if(s.phase==='final'){s.players.forEach(function(p){p.wins=0;});s.round=0;s.champ=null;}
  if(s.cfg.rand&&s.round>0)hostRandomLevel();
  s.round++;s.phase='race';s.res=[];s.first=null;s.go=Date.now();hostPush();ONL.bus.pub(onTopic('h'),{t:'go',round:s.round,cfg:s.cfg});}
function hostRandomLevel(){var s=ONL.st,n=Math.min(LV.length,SV.open),opts=[];for(var i=0;i<n;i++)if(LV[i].name[1]!==s.cfg.lv)opts.push(LV[i].name[1]);if(opts.length){s.cfg.lv=opts[Math.floor(Math.random()*opts.length)];s.cfg.w=null;}}
function hostEndRound(){var s=ONL.st;clearTimeout(ONL.graceT);if(!s||s.phase!=='race')return;
  var done=s.res.filter(function(r){return !r.ff&&r.time!=null;}).sort(function(a,b){return a.time-b.time||a.deaths-b.deaths;});
  s.players.forEach(function(p){if(!s.res.some(function(r){return r.id===p.id;}))s.res.push({id:p.id,nick:p.nick,time:null,deaths:0,ff:true,dnf:true});});
  var order=done.concat(s.res.filter(function(r){return r.ff||r.time==null;}));s.res=order;
  var w=done[0];if(w){var wp=s.players.filter(function(p){return p.id===w.id;})[0];if(wp)wp.wins++;}
  var need=Math.ceil((s.cfg.rounds||1)/2),champ=s.players.filter(function(p){return p.wins>=need;})[0];
  s.phase=champ?'final':'result';s.champ=champ?champ.id:null;s.players.forEach(function(p){p.ready=!!p.host;});
  if(s.cfg.rand&&!champ)hostRandomLevel();hostPush();}

/* ---- everyone: state, events, positions */
function stIn(s){if(!s||s.code!==ONL.code)return;var prev=ONL.st;if(prev&&prev!==s&&s.ts&&prev.ts&&s.ts<prev.ts)return;ONL.st=s;var wasIn=prev&&prev.players.some(function(p){return p.id===ONL.me;}),isIn=s.players.some(function(p){return p.id===ONL.me;});
  if(ONL.role!=='host'){if(ONL.joinTry&&s.players.some(function(p){return p.id===ONL.me;})){clearInterval(ONL.joinTry);ONL.joinTry=null;}
    if(prev&&prev.players.some(function(p){return p.id===ONL.me;})&&!s.players.some(function(p){return p.id===ONL.me;})){onlLeaveRoom(true);onlineScreen();onMsg(L2('Odadan çıkarıldın.','You were removed from the room.'),1);return;}}
  if(G&&G.race){if(s.phase==='result'||s.phase==='final'){G.race=0;setTimeout(function(){G=null;roomScreen();},ONL.fin?200:900);if(!ONL.fin)flash(L2('Tur bitti','Round over'),'🏁');}else rchip();return;}
  if(s.phase==='race'&&(ONL.fin||$('.pk-owait'))){waitScreen();if(ONL.gaveUp){var hh=$('[data-s="race"] .pk-h');if(hh)hh.innerHTML='<small>🏳</small>'+L2('Pes ettin','You gave up');}return;}
  if(scr==='race'&&($('.pk-oroom')||($('.pk-owait')&&s.phase!=='race')||(isIn&&!wasIn)))roomScreen();}
function evIn(m){if(!m)return;
  if(m.to&&m.to!==ONL.me)return;
  if(m.t==='go'){if(!ONL.st||!ONL.st.players.some(function(p){return p.id===ONL.me;}))return;ONL.fin=null;ONL.gaveUp=false;onCount(m.cfg);}
  else if(m.t==='full'){onlLeaveRoom(true);onlineScreen();onMsg(L2('Oda dolu.','The room is full.'),1);}
  else if(m.t==='busy'){onMsg(L2('Odada yarış sürüyor; tur bitince tekrar dene.','A race is on; try again when the round ends.'),1);}
  else if(m.t==='closed'&&ONL.role!=='host'){var inRace=G&&G.race;onlLeaveRoom(true);if(inRace){G=null;}onlineScreen();onMsg(L2('Oda sahibi odayı kapattı.','The host closed the room.'),1);}
  else if(m.t==='kick'&&m.to===ONL.me){onlLeaveRoom(true);onlineScreen();onMsg(L2('Odadan çıkarıldın.','You were removed from the room.'),1);}
  else if(m.t==='emo'){var em=String(m.e||'');if(EMOS.indexOf(em)>=0){flash(String(m.from||'').slice(0,16)+': '+em,em);}}}
var POS={};
function posIn(m){if(!m||!m.id||m.id===ONL.me)return;POS[m.id]=m;rchip();}
function onSend(t,o){o=o||{};o.t=t;o.id=ONL.me;if(ONL.role==='host')hostIn(o);else if(ONL.bus)ONL.bus.pub(onTopic('u'),o);}
function onPos(g){if(!ONL.bus||!g.race)return;var now=Date.now();if(now-ONL.lastPos<100)return;ONL.lastPos=now;
  ONL.bus.pub(onTopic('p'),{id:ONL.me,x:+g.p[0].toFixed(2),y:+g.p[1].toFixed(2),d:g.dead>0?1:0,k:g.keys.filter(Boolean).length,dc:g.deaths});}

/* ---- joining */
function onJoin(code){onNickSave();code=String(code||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,6);if(code.length!==6)return onMsg(L2('Oda kodu 6 karakter.','A room code has 6 characters.'),1);
  onlLeaveRoom(true);ONL.role='guest';ONL.code=code;ONL.me=onTabId();
  ONL.bus=newBus({will:{topic:ONB+'oda/'+code+'/u',msg:JSON.stringify({t:'bye',id:ONL.me}),obj:{t:'bye',id:ONL.me},retain:false}});
  ONL.st=null;ONL.chat=[];ONL.bus.sub(onTopic('s'),stIn);ONL.bus.sub(onTopic('h'),evIn);ONL.bus.sub(onTopic('p'),posIn);ONL.bus.sub(onTopic('m'),chatIn);
  var s=$('[data-s="race"]');s.innerHTML='<div class="pk-card"><p class="pk-h"><small>⚔ '+L2('ODAYA KATIL','JOINING')+' · '+esc(code)+'</small>'+L2('Bağlanıyor…','Connecting…')+'</p><p class="pk-onmsg pk-sub"></p><div class="pk-acts"><button class="pk-btn" data-act="online" type="button">'+L2('Vazgeç','Cancel')+'</button></div></div>';show('race');
  var tries=0,say=function(){ONL.bus.pub(onTopic('u'),{t:'join',id:ONL.me,nick:onNick()});};
  ONL.bus.onUp(function(){say();clearInterval(ONL.joinTry);ONL.joinTry=setInterval(function(){if(++tries>8){clearInterval(ONL.joinTry);ONL.joinTry=null;if(!ONL.st||!ONL.st.players.some(function(p){return p.id===ONL.me;}))onMsg(L2('Oda bulunamadı ya da kapanmış.','Room not found or closed.'),1);return;}say();},2000);});
  EV('online/katil');}
function onlLeaveRoom(quiet){clearInterval(ONL.joinTry);ONL.joinTry=null;clearInterval(ONL.beat);clearTimeout(ONL.graceT);
  if(ONL.bus){if(ONL.role==='host'){try{ONL.bus.pub(ONB+'lobi/'+ONL.code,null,true);ONL.bus.pub(onTopic('s'),null,true);ONL.bus.pub(onTopic('h'),{t:'closed'});}catch(e){}}
    else if(ONL.role==='guest'){try{ONL.bus.pub(onTopic('u'),{t:'bye',id:ONL.me});}catch(e){}}
    var b=ONL.bus;setTimeout(function(){try{b.close();}catch(e){}},300);}
  ONL.bus=null;ONL.role=null;ONL.code=null;ONL.st=null;ONL.fin=null;POS={};}
try{addEventListener('pagehide',function(){if(ONL.bus)onlLeaveRoom(true);});}catch(e){}

/* ---- room chat: short text lines, everyone in the room sees them */
function chatIn(m){if(!m||!m.id||typeof m.x!=='string')return;var st=ONL.st;if(st&&!st.players.some(function(p){return p.id===m.id;}))return;
  var line={id:m.id,nick:String(m.n||'?').slice(0,16),x:m.x.slice(0,120),at:Date.now()};ONL.chat=(ONL.chat||[]).concat([line]).slice(-40);
  var box=$('.pk-chatlog');if(box){box.innerHTML=chatHtml();box.scrollTop=box.scrollHeight;}
  else if(m.id!==ONL.me&&!(G&&G.race))flash(line.nick+': '+line.x,'💬');if(m.id!==ONL.me)AU.play('ui');}
function chatHtml(){return (ONL.chat||[]).slice(-30).map(function(l){var st=ONL.st,i=st?st.players.map(function(p){return p.id;}).indexOf(l.id):-1;
  return '<p'+(l.id===ONL.me?' class="me"':'')+'><b style="color:rgb('+(i>=0?PCOL[i%4]:'207,233,220')+')">'+esc(l.nick)+'</b> '+esc(l.x)+'</p>';}).join('')||'<p class="pk-sub">'+L2('Henüz mesaj yok. Selam ver!','No messages yet. Say hi!')+'</p>';}
function chatSend(){var inp=$('.pk-chatin');if(!inp||!ONL.bus)return;var x=inp.value.replace(/\s+/g,' ').trim().slice(0,120);if(!x)return;var now=Date.now();if(now-(ONL.chatT||0)<900){onMsg(L2('Biraz yavaş: saniyede bir mesaj.','Slow down: one message a second.'),1);return;}
  ONL.chatT=now;inp.value='';ONL.bus.pub(onTopic('m'),{id:ONL.me,n:onNick(),x:x});inp.focus();}
/* ---- the room screen */
function roomUrl(){return (STANDALONE_URL||location.origin+'/paket/')+'#yaris='+ONL.code+(onlLocal()?'&yerel':'');}
function roomScreen(){var s=$('[data-s="race"]'),st=ONL.st;if(!st){return;}var host=ONL.role==='host',me=st.players.filter(function(p){return p.id===ONL.me;})[0]||{},need=Math.ceil((st.cfg.rounds||1)/2);
  var players=st.players.slice().sort(function(a,b){return b.wins-a.wins;});
  var res=st.res&&(st.phase==='result'||st.phase==='final')?st.res:null;
  var champ=st.champ&&st.players.filter(function(p){return p.id===st.champ;})[0];
  var h='<div class="pk-card pk-onl pk-oroom"><p class="pk-h"><small>⚔ '+esc(st.name)+' · <span class="pk-rconn">#'+esc(st.code)+' · '+(st.pub?'🌐':'🔗')+'</span></small>'
    +(st.phase==='final'&&champ?'🏆 '+esc(champ.nick)+' '+L2('maçı kazandı!','won the match!'):st.phase==='result'?L2('Tur ','Round ')+st.round+L2(' bitti',' over'):L2('Oda','Room'))+'</p>';
  if(res){h+='<ol class="pk-podium">'+res.map(function(r,k){return '<li class="'+(r.id===ONL.me?'me':'')+'"><span class="pl">'+(r.time!=null?['🥇','🥈','🥉','4.'][k]||(k+1)+'.':'—')+'</span><b>'+esc(r.nick)+'</b><span>'+(r.time!=null?r.time.toFixed(2)+' '+L2('sn','s')+' · '+r.deaths+' ✕':r.dnf?L2('bitiremedi','did not finish'):L2('pes etti','gave up'))+'</span></li>';}).join('')+'</ol>';}
  h+='<div class="pk-plist">'+players.map(function(p,k){return '<div class="pk-pl'+(p.id===ONL.me?' me':'')+'"><i style="background:rgb('+PCOL[st.players.indexOf(p)%4]+')"></i><b>'+(p.host?'👑 ':'')+esc(p.nick)+'</b>'
      +'<span class="pk-wins">'+(need>1?Array.apply(null,{length:need}).map(function(_,j){return j<p.wins?'★':'☆';}).join(''):p.wins?'★ '+p.wins:'')+'</span>'
      +'<span class="pk-rdy '+(p.ready?'on':'')+'">'+(p.ready?L2('hazır','ready'):L2('bekliyor','waiting'))+'</span>'
      +(host&&!p.host?'<button class="pk-x" data-act="onkick" data-i="'+esc(p.id)+'" type="button" aria-label="'+L2('Çıkar','Remove')+'" title="'+L2('Odadan çıkar','Remove from room')+'">✕</button>':'')+'</div>';}).join('')
    +(st.players.length<st.max?'<div class="pk-pl empty"><i></i><b>'+L2('Boş yer','Open seat')+' · '+(st.max-st.players.length)+'</b></div>':'')+'</div>';
  h+='<p class="pk-sub pk-oncfg">'+esc(st.cfg.rand&&st.phase!=='lobby'?L2('Sıradaki: ','Next: ')+cfgName(st.cfg):cfgName(st.cfg))+' · '+(st.cfg.mode==='rahat'?'🐢 '+L2('Rahat','Relaxed'):'⚡ Normal')+' · '+esc(roundsName(st.cfg.rounds||1))+(st.cfg.rand?' · 🎲':'')+(host?' <button class="pk-lnk" data-act="onedit" type="button">⚙ '+L2('değiştir','change')+'</button>':'')+'</p>';
  h+=(st.players.length<2?linkBox(roomUrl()):'<div class="pk-emos">'+EMOS.map(function(e){return '<button type="button" data-act="onemo" data-i="'+e+'" aria-label="'+e+'">'+e+'</button>';}).join('')+'</div>');
  h+='<div class="pk-chat"><div class="pk-chatlog" aria-live="polite">'+chatHtml()+'</div><form class="pk-chatf" data-act="onchat"><input type="text" class="pk-chatin" maxlength="120" enterkeyhint="send" placeholder="'+L2('Mesaj yaz…','Write a message…')+'" aria-label="'+L2('Mesaj','Message')+'"><button class="pk-btn" type="submit">'+L2('Gönder','Send')+'</button></form></div>';
  var allReady=st.players.length>=2&&st.players.every(function(p){return p.ready;});
  h+='<p class="pk-onmsg pk-sub" aria-live="polite">'+(host?(st.players.length<2?L2('Linki ya da kodu (#'+st.code+') arkadaşlarına gönder; odalar listesinde de görünüyor.','Send the link or code (#'+st.code+') to friends; the room is also in the room list.'):allReady?L2('Herkes hazır.','Everyone is ready.'):L2('Herkesin hazır olmasını bekle.','Waiting for everyone to be ready.')):(me.ready?L2('Oda sahibinin başlatmasını bekle.','Waiting for the host to start.'):L2('Hazır olunca "Hazırım"a bas.','Tap "Ready" when you are.')))+'</p>';
  h+='<div class="pk-acts">'+(host?'<button class="pk-btn pri" data-act="onstart" type="button"'+(allReady?'':' disabled')+'>▶ '+(st.phase==='final'?L2('Yeni maç','New match'):st.round?L2('Sonraki tur','Next round'):L2('Başlat','Start'))+'</button>'
      :'<button class="pk-btn'+(me.ready?'':' pri')+'" data-act="onready" type="button">'+(me.ready?'✓ '+L2('Hazırım','Ready'):L2('Hazırım','Ready'))+'</button>')
    +(res?'<button class="pk-btn pk-ico" data-act="oncard" type="button" title="'+L2('Kartı paylaş','Share card')+'" aria-label="'+L2('Kartı paylaş','Share card')+'">↗</button>':'')
    +'<button class="pk-btn pk-ico" data-act="oncopy" type="button" title="'+L2('Linki kopyala','Copy link')+'" aria-label="'+L2('Linki kopyala','Copy link')+'">⧉</button>'
    +'<button class="pk-btn" data-act="onleave" type="button">'+(host?L2('Kapat','Close'):L2('Ayrıl','Leave'))+'</button></div></div>';
  var old=$('.pk-chatin'),keep=old?old.value:'',foc=old&&document.activeElement===old;s.innerHTML=h;show('race');var ni=$('.pk-chatin'),lg=$('.pk-chatlog');if(lg)lg.scrollTop=lg.scrollHeight;if(ni){ni.value=keep;if(foc)ni.focus();ni.closest('form').addEventListener('submit',function(e){e.preventDefault();chatSend();});}}
function waitScreen(){var st=ONL.st,s=$('[data-s="race"]');if(!st)return;var left=st.first?Math.max(0,ROUND_GRACE-Math.round((Date.now()-st.first)/1000)):null;
  s.innerHTML='<div class="pk-card pk-onl pk-owait"><p class="pk-h"><small>⚔ '+L2('TUR ','ROUND ')+st.round+'</small>'+L2('Bitirdin!','You finished!')+(ONL.fin?' '+ONL.fin.time.toFixed(2)+' '+L2('sn','s'):'')+'</p>'
   +'<ol class="pk-podium">'+(st.res||[]).map(function(r,k){return '<li class="'+(r.id===ONL.me?'me':'')+'"><span class="pl">'+(r.time!=null?k+1+'.':'—')+'</span><b>'+esc(r.nick)+'</b><span>'+(r.time!=null?r.time.toFixed(2)+' '+L2('sn','s'):L2('pes etti','gave up'))+'</span></li>';}).join('')+'</ol>'
   +'<p class="pk-sub">'+L2('Diğerleri bekleniyor','Waiting for the others')+(left!=null?' · '+left+' '+L2('sn','s'):'')+'</p></div>';show('race');
  clearTimeout(waitScreen.t);waitScreen.t=setTimeout(function(){if(ONL.st&&ONL.st.phase==='race'&&ONL.fin&&scr==='race')waitScreen();},1000);}
function onCount(cfg){var r=lvRef(cfg);if(!r){onMsg(L2('Bu bölüm sende yok; oyunu yenile.','You do not have this level; reload the game.'),1);return;}
  if(r.i===CUS){CUSTOM=toDef(r.E);CUSTOM.from='race';CUSTOM.E=r.E;}
  var s=$('[data-s="race"]'),end=Date.now()+3000,st=ONL.st;POS={};
  s.innerHTML='<div class="pk-card"><p class="pk-h"><small>⚔ '+L2('TUR ','ROUND ')+(st?st.round:'')+' · '+(cfg.mode==='rahat'?'🐢':'⚡')+'</small>'+esc(r.i===CUS?r.name:nm(r.i))+'</p><p class="pk-count">3</p></div>';show('race');
  (function tick(){var left=end-Date.now(),e=$('.pk-count');if(left<=0){startLevel(r.i,true);var g=G;g.race=1;g.ghost=null;g.assist=g.aUsed=cfg.mode==='rahat';
      g.rivals=(ONL.st?ONL.st.players:[]).filter(function(p){return p.id!==ONL.me;}).map(function(p){var col=PCOL[ONL.st.players.indexOf(p)%4];return {name:p.nick,col:col,at:function(){var m=POS[p.id];return m?[m.x,m.y,m.d]:null;}};});rchip();AU.play('start');return;}
    if(e){var n=Math.ceil(left/1000);if(e.textContent!==String(n)){e.textContent=n;AU.play('ui');}}setTimeout(tick,50);})();}
/* the rivals during a race, in the chip under the HUD */
function rchip(){var e=$('.pk-rchip');if(!e)return;if(!G||!G.race||!ONL.st){e.classList.remove('on');return;}var st=ONL.st,nk=G.lv.keys.length;
  e.innerHTML=st.players.filter(function(p){return p.id!==ONL.me;}).map(function(p){var m=POS[p.id],r=(st.res||[]).filter(function(x){return x.id===p.id;})[0];
    return '<span><i style="background:rgb('+PCOL[st.players.indexOf(p)%4]+')"></i>'+esc(p.nick)+(r?(r.time!=null?' 🏁 '+r.time.toFixed(2):' 🏳'):m?(nk?' 🔑'+(m.k||0)+'/'+nk:'')+' ✕'+(m.dc||0):'')+'</span>';}).join('')
    +(st.first?'<span class="t">⏱ '+Math.max(0,ROUND_GRACE-Math.round((Date.now()-st.first)/1000))+'</span>':'');e.classList.add('on');}
function onlineWin(g){var t=+g.time.toFixed(2);ONL.fin={time:t,deaths:g.deaths};onSend('win',{time:t,deaths:g.deaths});AU.play('win');BUZ([20,40,20,40,60]);
  setTimeout(function(){G=null;if(ONL.st&&(ONL.st.phase==='result'||ONL.st.phase==='final'))roomScreen();else waitScreen();},700);}
function raceForfeitAsk(){var b=$('.pk-offer');b.innerHTML='<b class="of-t">'+L2('Turu bırak?','Give up the round?')+'</b><button class="of-b" type="button" data-act="onff">🏳 '+L2('Pes et','Give up')+'</button><button class="of-b pri" type="button" data-act="offno">'+L2('Devam','Keep going')+'</button>';
  requestAnimationFrame(function(){b.classList.add('on');});clearTimeout(offerHide.t);offerHide.t=setTimeout(offerHide,6000);}
function onCard(){var st=ONL.st;if(!st||!st.res)return;var top=st.res.slice(0,3),champ=st.champ&&st.players.filter(function(p){return p.id===st.champ;})[0],r=lvRef(st.cfg)||{i:0};
  shareCard(cardCanvas({col:'255,150,70',lv:PK.load(r.i===CUS?toDef(r.E):LV[r.i]),kicker:'⚔ '+L2('ÇEVRİMİÇİ YARIŞ','ONLINE RACE')+' · '+L2('TUR ','ROUND ')+st.round,title:champ?'🏆 '+champ.nick:(top[0]?top[0].nick+' '+L2('kazandı','won'):st.name),
    stats:top.filter(function(x){return x.time!=null;}).map(function(x){return [x.time.toFixed(2),x.nick];}),line:L2('Paket\'te yarışalım: odaya gel!','Race me in Paket: join the room!')}),'⚔ Paket · '+st.name,roomUrl(),'paket-yaris.png');}

/* ---- buttons */
function onlineAct(a,i){
  if(a==='race'||a==='online'){onlineScreen();return true;}
  if(a==='onback'){onlLeaveRoom(true);if(ONL.browse){try{ONL.browse.close();}catch(e){}ONL.browse=null;}title();return true;}
  if(a==='onquick'){onQuick();return true;}
  if(a==='oncreate'){onNickSave();onCreateScreen(false);return true;}
  if(a==='onopen'){onHost(onReadForm());return true;}
  if(a==='onedit'){onCreateScreen(true);return true;}
  if(a==='onsave'){var f=onReadForm();if(ONL.st&&ONL.role==='host'){ONL.st.cfg=f.cfg;ONL.st.players.forEach(function(p){if(!p.host)p.ready=false;});hostPush();}roomScreen();return true;}
  if(a==='onroom'){roomScreen();return true;}
  if(a==='onjoin'){onJoin(i);return true;}
  if(a==='oncode'){var c=$('.pk-oncode');onJoin(c&&c.value);return true;}
  if(a==='onready'){var me=ONL.st&&ONL.st.players.filter(function(p){return p.id===ONL.me;})[0];onSend('ready',{on:!(me&&me.ready)});return true;}
  if(a==='onstart'){hostStart();return true;}
  if(a==='onkick'){if(ONL.role==='host'&&ONL.st){ONL.st.players=ONL.st.players.filter(function(p){return p.id!==i||p.host;});ONL.bus.pub(onTopic('h'),{t:'kick',to:i});hostPush();}return true;}
  if(a==='onleave'){onlLeaveRoom();onlineScreen();return true;}
  if(a==='onemo'){if(EMOS.indexOf(i)>=0){onSend('emo',{e:i});if(ONL.role!=='host')flash(L2('Gönderildi ','Sent ')+i,i);}return true;}
  if(a==='onff'){offerHide();if(G&&G.race){onSend('ff',{});ONL.fin=null;ONL.gaveUp=true;G.race=0;G=null;waitScreen();var s=$('[data-s="race"] .pk-h');if(s)s.innerHTML='<small>🏳</small>'+L2('Pes ettin','You gave up');}return true;}
  if(a==='oncopy'){copyText(roomUrl());return true;}
  if(a==='racecopy'){copyText(roomUrl());return true;}
  if(a==='oncard'){onCard();return true;}
  return false;}

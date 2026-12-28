var NOBUS={pub:function(){}};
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

var ONB='paketyaris/v2/',ONMAX=4,LOBBY_TTL=25000,ROUND_CAP=360,OFF_KEEP=20000;
var ONL={bus:null,role:null,code:null,me:null,st:null,rooms:{},browse:null,joinTry:null,lastPos:0,fin:null,graceT:null};

/* ---- moderation: profanity filter, block (mute) and report. Everything typed by other players
   (chat, nicknames, room names) is filtered on the reader's own device, so a modified client cannot get round it. */
var BAN_URL='https://numan-ak.github.io/paket/ban.json',REPORT_TO='numanak42@gmail.com',RULES_URL='https://numan-ak.github.io/paket/kurallar.html',PRIV_URL='https://numan-ak.github.io/paket/gizlilik.html';
var BADW=('amk aq amq amina aminako aminakoyim amcik orospu orosbu oruspu oc pic yarak yaram dalyarak gavat kahpe kaltak ibne pezevenk pust yavsak kancik '
 +'siktir siktirgit sikerim sikeyim sikiyim sikik sikis sikim sokarim gotveren gotlek serefsiz '
 +'fuck fck fuk fucker motherfucker shit bitch cunt nigger nigga fag faggot retard whore slut dick cock pussy asshole bastard rape').split(' ');
var BADP=['siktir','sikeri','sikey','sikis','orosp','orusp','yarak','amcik','pezeven','gotver','fuck','motherf','nigg','faggo','whor','bitch','cunt','asshol','retard'];
function nrm(t){return String(t).toLocaleLowerCase('tr').replace(/[0134579@$!ışçğöüâî]/g,function(c){return {'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','9':'g','@':'a','$':'s','!':'i','ı':'i','ş':'s','ç':'c','ğ':'g','ö':'o','ü':'u','â':'a','î':'i'}[c];}).replace(/(.)\1+/g,'$1');}
var BADN=BADW.map(nrm);
function badTok(w){if(!w)return false;if(BADN.indexOf(w)>=0)return true;for(var k=0;k<BADP.length;k++)if(w.indexOf(BADP[k])===0)return true;return false;}
function clean(t){t=String(t==null?'':t).replace(/(^|\s)((?:[^\s.,*_\-]{1,2}[.,*_\-\s]+){2,}[^\s.,*_\-]{1,2})(?=\s|$)/g,function(m,a,b){var j=b.replace(/[.,*_\-\s]+/g,'');return badTok(nrm(j).replace(/[^a-z]/g,''))?a+j:m;});var hit=false,out=t.replace(/[^\s.,;:?'"()\-_\/]+/g,function(w){if(badTok(nrm(w).replace(/[^a-z]/g,''))){hit=true;return '★★★';}return w;});
  if(!hit){var j=nrm(t.replace(/[\s.,;:?'"()\-_\/*]+/g,'')).replace(/[^a-z]/g,'');for(var k=0;k<BADP.length;k++)if(BADP[k].length>=4&&j.indexOf(BADP[k])>=0)return '★★★';}return out;}
function muted(id,nick){var st=ONL.st,p=st&&byId(st,id);if(p&&banned(p.uid))return true;return !!((ONL.mute&&ONL.mute[id])||(nick&&SV.muteN&&SV.muteN.indexOf(nick)>=0));}
function muteToggle(id){var st=ONL.st,p=st&&byId(st,id);if(!p||id===ONL.me)return;ONL.mute=ONL.mute||{};SV.muteN=SV.muteN||[];
  if(muted(id,p.nick)){delete ONL.mute[id];SV.muteN=SV.muteN.filter(function(n){return n!==p.nick;});flash(L2('Engel kaldırıldı: ','Unblocked: ')+p.nick,'🔈');}
  else{ONL.mute[id]=1;SV.muteN=SV.muteN.concat([p.nick]).slice(-50);flash(L2('Engellendi: ','Blocked: ')+p.nick+L2(' · mesajlarını görmeyeceksin',' · you will not see their messages'),'🔇');}
  save();roomScreen();}
function report(id){var st=ONL.st,p=st&&byId(st,id);if(!p||id===ONL.me)return;
  var lines=(ONL.chat||[]).filter(function(l){return l.id===id;}).slice(-10).map(function(l){return new Date(l.at).toISOString().slice(11,19)+'  '+(l.raw||l.x);}).join('\n');
  var body=L2('Bildirilen oyuncu','Reported player')+': '+p.nick+'\nID: '+(p.uid||'?')+' / '+id+'\n'+L2('Oda','Room')+': #'+ONL.code+' · '+(st.name||'')+'\n'+L2('Zaman','Time')+': '+new Date().toISOString()+'\n\n'+L2('Son mesajları','Their last messages')+':\n'+(lines||'—')+'\n\n'+L2('Ne oldu? (isteğe bağlı)','What happened? (optional)')+':\n';
  ONL.mute=ONL.mute||{};ONL.mute[id]=1;SV.muteN=(SV.muteN||[]).filter(function(n){return n!==p.nick;}).concat([p.nick]).slice(-50);save();
  var u='mailto:'+REPORT_TO+'?subject='+encodeURIComponent('Paket · '+L2('şikâyet','report')+' · #'+ONL.code)+'&body='+encodeURIComponent(body);
  try{var a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove();}catch(e){}
  flash(L2('Bildirim e-postası hazırlandı, oyuncu engellendi. Bildirimler 24 saat içinde incelenir.','Report e-mail drafted and player blocked. Reports are reviewed within 24 hours.'),'🚩');roomScreen();}
function pmSheet(id,keep){var st=ONL.st,p=st&&byId(st,id);pmClose();if(!p||id===ONL.me)return;ONL.pmId=id;var host=ONL.role==='host',m=muted(id,p.nick);
  var d=document.createElement('div');d.className='pk-psheet';d.setAttribute('role','dialog');d.setAttribute('aria-label',p.nick);
  d.innerHTML='<div class="pk-pscard"><b>'+esc(p.nick)+'</b>'
   +'<button class="pk-btn" data-act="onmute" data-i="'+esc(id)+'" type="button">'+(m?'🔈 '+L2('Engeli kaldır','Unblock'):'🔇 '+L2('Engelle','Block'))+'</button>'
   +'<button class="pk-btn" data-act="onreport" data-i="'+esc(id)+'" type="button">🚩 '+L2('Bildir','Report')+'</button>'
   +(host&&!p.host?'<button class="pk-btn" data-act="onpromote" data-i="'+esc(id)+'" type="button">👑 '+L2('Odayı devret','Hand the room over')+'</button><button class="pk-btn" data-act="onkick" data-i="'+esc(id)+'" type="button">✕ '+L2('Odadan çıkar','Remove from room')+'</button>':'')
   +'<button class="pk-btn pri" data-act="onpmx" type="button">'+L2('Vazgeç','Cancel')+'</button></div>';
  d.addEventListener('click',function(e){if(e.target===d)pmClose();});
  var host$=$('[data-s="race"]');if(host$){host$.appendChild(d);var f=d.querySelector('button');if(f&&!touch&&!keep)f.focus();}}
function pmClose(){ONL.pmId=null;var d=$('.pk-psheet');if(d)d.remove();}
function rulesOk(){return !!SV.onRules;}
function rulesScreen(then){ONL.pend=then||null;var s=$('[data-s="race"]');
  s.innerHTML='<div class="pk-card pk-onl"><p class="pk-h"><small>⚔ '+L2('ÇEVRİMİÇİ YARIŞ','ONLINE RACE')+'</small>'+L2('Önce kurallar','House rules first')+'</p>'
   +'<ul class="pk-rules"><li>'+L2('Saygılı ol. Küfür, hakaret, nefret söylemi ve taciz yasak; bu tür içeriğe hiç tolerans yok.','Be respectful. Swearing, insults, hate speech and harassment are not allowed; there is zero tolerance for such content.')+'</li>'
   +'<li>'+L2('Kaba sözler otomatik olarak ★★★ ile gizlenir.','Offensive words are hidden automatically as ★★★.')+'</li>'
   +'<li>'+L2('Rahatsız eden birini 🔈 ile engelle, 🚩 ile bildir. Bildirimler 24 saat içinde incelenir; kuralı çiğneyenler uzaklaştırılır.','Block anyone with 🔈 and report them with 🚩. Reports are reviewed within 24 hours and offenders are removed.')+'</li>'
   +'<li>'+L2('Gerçek adını, adresini ya da iletişim bilgini paylaşma.','Do not share your real name, address or contact details.')+'</li>'
   +'<li>'+L2('Sohbeti Ayarlar\'dan tamamen kapatabilirsin.','You can turn chat off completely in Settings.')+'</li></ul>'
   +'<p class="pk-sub pk-rlinks"><a href="'+RULES_URL+(tr()?'':'#en')+'" target="_blank" rel="noopener">'+L2('Kullanım koşulları','Terms of use')+'</a> · <a href="'+PRIV_URL+(tr()?'':'#en')+'" target="_blank" rel="noopener">'+L2('Gizlilik','Privacy')+'</a> · <a href="mailto:'+REPORT_TO+'">'+REPORT_TO+'</a></p>'
   +'<div class="pk-acts"><button class="pk-btn pri" data-act="onrules" type="button">'+L2('Kabul ediyorum','I agree')+'</button><button class="pk-btn" data-act="title" type="button">'+L2('Vazgeç','Not now')+'</button></div></div>';
  show('race');}
function chatOn(){return SV.opt.chat!==false;}
/* a random id that stays with this device; reports carry it and the ban list (ban.json next to the game) names it */
function myUid(){if(!SV.uid||!/^[a-z0-9]{12}$/.test(SV.uid)){var a='abcdefghijkmnpqrstuvwxyz23456789',u='';for(var k=0;k<12;k++)u+=a[Math.floor(Math.random()*a.length)];SV.uid=u;save();}return SV.uid;}
var BAN={ids:[],at:0};
function banLoad(){if(Date.now()-BAN.at<10*60*1000)return;BAN.at=Date.now();
  try{var c=JSON.parse(localStorage.getItem('paket.ban')||'null');if(c&&c.ids)BAN.ids=c.ids;}catch(e){}
  try{fetch(BAN_URL+'?t='+Math.floor(Date.now()/600000),{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).then(function(j){if(j&&j.ids&&j.ids.length!=null){BAN.ids=j.ids.map(String).slice(0,5000);try{localStorage.setItem('paket.ban',JSON.stringify({ids:BAN.ids}));}catch(e){}}}).catch(function(){});}catch(e){}}
function banned(uid){return !!uid&&BAN.ids.indexOf(String(uid))>=0;}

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
      subs.forEach(function(s){if(match(s.f,topic))s.cb(o,topic,!!(head&1));});}}}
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
  var bus={sub:function(f,cb){subs.push({f:f,cb:cb});setTimeout(function(){var r=rets();Object.keys(r).forEach(function(t){if(match(f,t))cb(r[t],t,true);});},20);},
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
/* "Numan'ın odası", "Ali'nin odası", "Oyuncu 123'ün odası": the Turkish genitive follows the last vowel (or how the last number is read) */
function roomOf(n){if(!tr())return n+"'s room";var t=n.toLocaleLowerCase('tr'),m=/(\d)(0*)$/.exec(t),v,end=0;
  if(m){var u=m[2].length,d=+m[1];if(u===0){v='ıiiüüiıiiu'[d];end=[0,0,1,0,0,0,1,1,0,0][d];}else if(u===1){v='uuiuıiıiiı'[d];end=[0,0,1,0,0,1,0,0,0,0][d];}else v=u===2?'ü':'i';}
  else{var vs=t.replace(/[^a-zçğıöşüâîû]/g,'').match(/[aeıioöuüâîû]/g);if(!vs)return n+"'in odası";v={a:'ı',ı:'ı',â:'ı',e:'i',i:'i',î:'i',o:'u',u:'u',û:'u',ö:'ü',ü:'ü'}[vs[vs.length-1]];end=/[aeıioöuüâîû]$/.test(t)?1:0;}
  return n+"'"+(end?'n':'')+v+'n odası';}
function roundsName(n){return n>1?L2(n+' tur · puanlı',n+' rounds · points'):L2('Tek tur','Single round');}
function byId(s,id){for(var k=0;s&&k<s.players.length;k++)if(s.players[k].id===id)return s.players[k];return null;}
function pickOf(cfg){return cfg&&(cfg.pick||(cfg.rand?'rand':'fix'))||'fix';}
function onTopic(x){return ONB+'oda/'+ONL.code+'/'+x;}
function onMsg(t,bad){var e=$('.pk-onmsg');if(e){e.textContent=t||'';e.style.color=bad?'#ff9aac':'';}}

/* ---- points: a placing table per field size, the way Trackmania's cup and Mario Kart score rounds.
   Finishing always beats not finishing, winning a round gives a clear bonus, and with two players the
   table behaves like "first to two wins" in a three-round match. */
var PT={2:[4,1],3:[6,3,1],4:[8,5,3,1]};
function ptsFor(n,k){var t=PT[Math.max(2,Math.min(4,n))];return t[k]||0;}
function fieldN(s){return Math.max(2,Math.min(4,s.players.filter(function(p){return !p.off;}).length));}
function standings(s){return s.players.slice().sort(function(a,b){return (b.pts||0)-(a.pts||0)||(b.wins||0)-(a.wins||0)||s.players.indexOf(a)-s.players.indexOf(b);});}
/* the match is decided once nobody can catch the leader in the rounds that are left */
function clinch(s){var R=s.cfg.rounds||1,rem=R-s.round,st=standings(s);if(!st.length)return null;var L=st[0];
  if(rem>0){var w=ptsFor(fieldN(s),0);return st.every(function(o){return o===L||(L.pts||0)>(o.pts||0)+rem*w;})?L:null;}
  var tied=st.filter(function(o){return (o.pts||0)===(L.pts||0);});return tied.length===1?L:{tie:tied.map(function(o){return o.id;})};}
/* match point: winning the next round settles the match whatever the others do */
function matchPoint(s,p){if(s.players.length<2||s.phase==='final')return false;if(s.ot)return s.ot.indexOf(p.id)>=0;var rem=(s.cfg.rounds||1)-s.round;if(rem<=0)return false;
  var n=fieldN(s),w=ptsFor(n,0),sec=ptsFor(n,1);return s.players.every(function(o){return o===p||(p.pts||0)+w>(o.pts||0)+sec+(rem-1)*w;});}
function uniqNick(s,nick,id){var base=nick||L2('Oyuncu','Player'),n=base,k=2;while(s.players.some(function(p){return p.id!==id&&p.nick===n;}))n=base.slice(0,13)+' '+(k++);return n;}
/* the level pool for random rounds and votes: the host's opened levels, at least the first ten, no repeats in a match */
function lvPool(s){var n=Math.min(LV.length,Math.max(SV.open||1,10)),all=[],k;for(k=0;k<n;k++)all.push(LV[k].name[1]);
  var fresh=all.filter(function(x){return x!==s.cfg.lv&&(s.played||[]).indexOf(x)<0;});return fresh.length?fresh:all.filter(function(x){return x!==s.cfg.lv;});}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
function makeVote(s){var o=shuffle(lvPool(s)).slice(0,3);return o.length?{o:o,v:{}}:null;}
function nextLevel(s){var pk=pickOf(s.cfg);s.vote=null;if(pk==='rand'){var o=lvPool(s);if(o.length){s.cfg.lv=o[Math.floor(Math.random()*o.length)];s.cfg.w=null;}}else if(pk==='vote')s.vote=makeVote(s);}
function tallyVote(s){var v=s.vote;if(!v||!v.o.length)return;var c=v.o.map(function(){return 0;});Object.keys(v.v).forEach(function(id){if(byId(s,id)&&c[v.v[id]]!=null)c[v.v[id]]++;});
  var top=Math.max.apply(null,c),best=[];c.forEach(function(n,k){if(n===top)best.push(k);});s.cfg.lv=v.o[best[Math.floor(Math.random()*best.length)]];s.cfg.w=null;s.vote=null;}
var LVKEYS={};
function lvKeys(cfg){var key=cfg.w?String(cfg.w).slice(0,40):cfg.lv;if(LVKEYS[key]!=null)return LVKEYS[key];var r=lvRef(cfg),n=0;try{if(r)n=PK.load(r.i===CUS?toDef(r.E):LV[r.i]).keys.length;}catch(e){}return LVKEYS[key]=n;}

/* ---- browsing: the room list, quick match, join by code */
function onlineScreen(){banLoad();onlLeaveRoom(true);var s=$('[data-s="race"]');
  s.innerHTML='<div class="pk-card pk-onl"><p class="pk-h"><small>⚔ '+L2('ÇEVRİMİÇİ YARIŞ','ONLINE RACE')+' <span class="pk-rconn pk-onstat">'+L2('bağlanıyor…','connecting…')+'</span></small>'+L2('Odalar','Rooms')+'</p>'
   +'<div class="pk-onbar"><label class="pk-nick">'+L2('Adın','Name')+'<input type="text" class="pk-rnick" maxlength="16" value="'+esc(SV.nick||'')+'" placeholder="'+L2('takma ad','nickname')+'"></label>'
     +'<button class="pk-btn pri" data-act="onquick" type="button">⚡ '+L2('Hızlı maç','Quick match')+'</button><button class="pk-btn" data-act="oncreate" type="button">＋ '+L2('Oda kur','Create')+'</button></div>'
   +'<div class="pk-rooms" aria-live="polite"><p class="pk-sub">'+L2('Odalar yükleniyor…','Loading rooms…')+'</p></div>'
   +'<div class="pk-onbar"><label class="pk-nick">'+L2('Kodla katıl','Join by code')+'<input type="text" class="pk-oncode" maxlength="6" autocapitalize="off" placeholder="abc123"></label><button class="pk-btn" data-act="oncode" type="button">'+L2('Katıl','Join')+'</button></div>'
   +'<p class="pk-onmsg pk-sub" aria-live="polite"></p>'
   +'<div class="pk-acts"><button class="pk-btn" data-act="onback" type="button">← '+L2('Geri','Back')+'</button></div></div>';
  show('race');var inp=s.querySelector('.pk-rnick');inp.addEventListener('change',function(){SV.nick=inp.value.trim().slice(0,16);save();});
  var card=function(o,t,ret){var c=t.split('/').pop(),prev=ONL.rooms[c];if(!o||o.code!==c){delete ONL.rooms[c];roomList();return;}
    /* a retained card may be left over from a host that vanished; only cards that arrive live (heartbeat or an answer to "ara") count,
       and age is measured on this device's clock, never the host's */
    o.live=!ret||!!(prev&&prev.live);o.seen=ret?(prev?prev.seen:0):Date.now();ONL.rooms[c]=o;roomList();};
  ONL.rooms={};if(!ONL.browse){ONL.browse=newBus();ONL.browse.sub(ONB+'lobi/+',card);
    ONL.browse.onUp(function(){var e=$('.pk-onstat');if(e)e.textContent='● '+L2('bağlı','online');(ONL.browse||NOBUS).pub(ONB+'ara',{t:'ara'});roomList();});}
  else{var e=$('.pk-onstat');if(e)e.textContent=ONL.browse.isUp()?'● '+L2('bağlı','online'):L2('bağlanıyor…','connecting…');ONL.browse.unsub(ONB+'lobi/+');ONL.browse.sub(ONB+'lobi/+',card);if(ONL.browse.isUp())(ONL.browse||NOBUS).pub(ONB+'ara',{t:'ara'});}
  clearInterval(ONL.listT);var askN=0;ONL.listT=setInterval(function(){if(scr==='race'&&$('.pk-rooms')){if(ONL.browse&&ONL.browse.isUp()&&++askN%3===0)(ONL.browse||NOBUS).pub(ONB+'ara',{t:'ara'});roomList();}else clearInterval(ONL.listT);},5000);
  setTimeout(roomList,1500);EV('online/ac');}
function liveRooms(){var now=Date.now();return Object.keys(ONL.rooms).map(function(k){return ONL.rooms[k];}).filter(function(r){return r&&r.live&&now-r.seen<LOBBY_TTL&&r.pub;})
  .sort(function(a,b){return (a.st==='open'?0:1)-(b.st==='open'?0:1)||(b.n<b.max)-(a.n<a.max)||b.n-a.n||b.seen-a.seen;});}
function roomList(){var box=$('.pk-rooms');if(!box)return;var rs=liveRooms();
  if(!rs.length){box.innerHTML='<p class="pk-sub pk-empty">'+(ONL.browse&&ONL.browse.isUp()?L2('Şu an açık oda yok. İlk odayı sen kur, ya da "Hızlı maç"a bas: biri gelince başlarsınız.','No open rooms right now. Create the first one, or tap "Quick match": you start when someone joins.'):L2('Bağlanıyor…','Connecting…'))+'</p>';return;}
  box.innerHTML=rs.slice(0,12).map(function(r){var full=r.n>=r.max,pk=pickOf(r.cfg),R=r.cfg&&r.cfg.rounds||1,playing=r.st!=='open';
    return '<div class="pk-room'+(full?' busy':'')+'"><div class="pk-room-i"><b>'+esc(clean(r.name))+'</b><span>'+(pk==='vote'?'🗳 '+L2('Oylamalı','Voted'):pk==='rand'?'🎲 '+L2('Rastgele','Random'):esc(cfgName(r.cfg)))+' · '+(r.cfg&&r.cfg.mode==='rahat'?'🐢':'⚡')+' · '+esc(roundsName(R))+(r.round?' · '+L2('tur ','round ')+r.round+'/'+R:'')+'</span></div>'
      +'<span class="pk-room-n">'+'●'.repeat(Math.min(r.n,r.max))+'○'.repeat(Math.max(0,r.max-r.n))+'</span>'
      +'<button class="pk-btn'+(full?'':' pri')+'" data-act="onjoin" data-i="'+esc(r.code)+'" type="button"'+(full?' disabled':'')+(playing&&!full?' title="'+L2('Yarış sürüyor: izleyerek girersin, sonraki turda yarışırsın','A race is on: you watch and race from the next round')+'"':'')+'>'+(full?L2('Dolu','Full'):playing?'👁 '+L2('Katıl','Join'):L2('Katıl','Join'))+'</button></div>';}).join('');}
function onNickSave(){var inp=$('.pk-rnick');if(inp){SV.nick=inp.value.trim().slice(0,16);save();}}
/* quick match fills the fullest open room first, the way matchmaking keeps rooms lively */
function onQuick(){onNickSave();var rs=liveRooms().filter(function(r){return r.n<r.max;});if(rs.length){onJoin(rs[0].code);return;}
  onHost({name:roomOf(onNick()),cfg:{lv:LV[Math.max(0,Math.min(LV.length,SV.open)-1)].name[1],w:null,mode:'normal',rounds:3,pick:'vote'},max:ONMAX,pub:true});}
/* ---- create: the room settings form (also used by the host to change settings later) */
function midMatch(st){return !!(st&&st.round>0&&st.phase!=='final');}
function onCreateScreen(edit){var s=$('[data-s="race"]'),st=edit&&ONL.st,c=st?st.cfg:{mode:'normal',rounds:3,pick:'fix'},pk=pickOf(c),lock=edit&&midMatch(st),sel=null,cur='';
  if(edit&&c.w){var mine=(SV.my||[]).filter(function(E){return E.proof&&E.proof.ok&&encLevel(E)===c.w;})[0];if(mine)sel='w:'+mine.id;else{sel='c:';cur=cfgName(c);}}
  else if(c.lv){var ri=(lvRef(c)||{}).i;if(ri!=null&&ri<Math.min(LV.length,SV.open))sel='n:'+ri;else if(edit){sel='c:';cur=cfgName(c);}}
  var dis=lock?' disabled':'';
  s.innerHTML='<div class="pk-card pk-onl"><p class="pk-h"><small>⚔ '+(edit?L2('ODA AYARLARI','ROOM SETTINGS'):L2('YENİ ODA','NEW ROOM'))+'</small>'+(edit?esc(st.name):L2('Oda kur','Create a room'))+'</p>'
   +(edit?'':'<label class="pk-nick">'+L2('Oda adı','Room name')+'<input type="text" class="pk-onname" maxlength="24" value="'+esc(roomOf(onNick()))+'"></label>')
   +'<div class="pk-nick pk-mode">'+L2('Bölüm seçimi','Level pick')+[['fix','📍 '+L2('Seçtiğim','My pick')],['rand','🎲 '+L2('Her tur rastgele','Random each round')],['vote','🗳 '+L2('Her tur oylama','Vote each round')]].map(function(o){return '<label><input type="radio" name="pkpick" value="'+o[0]+'"'+(pk===o[0]?' checked':'')+'> '+o[1]+'</label>';}).join('')+'</div>'
   +'<label class="pk-nick pk-lvrow">'+L2('İlk bölüm','First level')+'<select class="pk-racelv">'+(cur?'<option value="c:" selected>'+esc(cur)+'</option>':'')+lvOptions(sel)+'</select></label>'
   +modeRadios(c.mode).replace(/<input /g,'<input'+dis+' ')
   +'<div class="pk-nick pk-mode">'+L2('Maç','Match')+[1,3,5].map(function(n){return '<label><input type="radio" name="pkrounds" value="'+n+'"'+((c.rounds||1)===n?' checked':'')+dis+'> '+(n===1?L2('Tek tur','1 round'):n+' '+L2('tur','rounds'))+'</label>';}).join('')+'</div>'
   +(lock?'<p class="pk-sub">'+L2('Maç sürerken tur sayısı ve mod değişmez; bölüm değişebilir.','During a match the rounds and the mode stay; the level can change.')+'</p>':'')
   +(edit?'':'<div class="pk-nick pk-mode">'+L2('Oyuncu','Players')+[2,3,4].map(function(n){return '<label><input type="radio" name="pkmax" value="'+n+'"'+(n===ONMAX?' checked':'')+'> '+n+'</label>';}).join('')+'</div>'
     +'<div class="pk-nick pk-mode">'+L2('Görünürlük','Visibility')+'<label><input type="radio" name="pkpub" value="1" checked> 🌐 '+L2('Herkese açık','Public')+'</label><label><input type="radio" name="pkpub" value="0"> 🔗 '+L2('Sadece link','Link only')+'</label></div>')
   +'<p class="pk-sub pk-fmt">'+L2('Puan: 1. 8 · 2. 5 · 3. 3 · 4. 1 (3 kişide 6·3·1, 2 kişide 4·1) · bitiremeyen 0. Kimse yetişemeyecekse maç erken biter; eşitlikte uzatma turu oynanır.','Points: 1st 8 · 2nd 5 · 3rd 3 · 4th 1 (3 players 6·3·1, 2 players 4·1) · no finish 0. The match ends early once nobody can catch up; a tie goes to a sudden-death round.')+'</p>'
   +'<p class="pk-onmsg pk-sub" aria-live="polite"></p>'
   +'<div class="pk-acts"><button class="pk-btn pri" data-act="'+(edit?'onsave':'onopen')+'" type="button">'+(edit?L2('Kaydet','Save'):L2('Odayı aç','Open the room'))+'</button><button class="pk-btn" data-act="'+(edit?'onroom':'online')+'" type="button">← '+L2('Geri','Back')+'</button></div></div>';
  show('race');var lvrow=s.querySelector('.pk-lvrow');var sync=function(){var v=(s.querySelector('input[name=pkpick]:checked')||{}).value;lvrow.style.display=v==='vote'?'none':'';lvrow.firstChild.textContent=v==='rand'?L2('İlk bölüm','First level'):L2('Bölüm','Level');};
  [].forEach.call(s.querySelectorAll('input[name=pkpick]'),function(x){x.addEventListener('change',sync);});sync();}
function onReadForm(){var g=function(q){var e=$('[data-s="race"] '+q);return e?e.value:null;},sel=g('.pk-racelv')||'n:0',pk=g('input[name=pkpick]:checked')||'fix',
    cfg={mode:g('input[name=pkmode]:checked')==='rahat'?'rahat':'normal',rounds:+(g('input[name=pkrounds]:checked')||1),pick:pk,rand:pk==='rand',lv:null,w:null};
  if(sel==='c:'&&ONL.st){cfg.lv=ONL.st.cfg.lv;cfg.w=ONL.st.cfg.w;}
  else if(sel.slice(0,2)==='w:'){var E=(SV.my||[]).filter(function(x){return x.id===sel.slice(2);})[0];if(E)cfg.w=encLevel(E);}else cfg.lv=LV[+sel.slice(2)].name[1];
  if(pk==='vote'&&cfg.w){cfg.w=null;cfg.lv=LV[0].name[1];}
  return {name:(g('.pk-onname')||'').trim().slice(0,24)||roomOf(onNick()),cfg:cfg,max:+(g('input[name=pkmax]:checked')||ONMAX),pub:g('input[name=pkpub]:checked')!=='0'};}

/* ---- host: owns the state. ep counts host changes, v counts updates; both only grow, so no clock is ever compared */
function pubH(o){o.by=ONL.me;if(ONL.bus)(ONL.bus||NOBUS).pub(onTopic('h'),o);}
function hostWill(code){return {will:{topic:ONB+'lobi/'+code,msg:'',obj:null,retain:true}};}
function guestWill(code,id){return {will:{topic:ONB+'oda/'+code+'/u',msg:JSON.stringify({t:'bye',id:id}),obj:{t:'bye',id:id},retain:false}};}
function hostSubs(){var b=ONL.bus;b.sub(onTopic('u'),hostIn);b.sub(onTopic('p'),posIn);b.sub(onTopic('h'),evIn);b.sub(onTopic('m'),chatIn);b.sub(onTopic('s'),hostStateIn);
  b.sub(ONB+'ara',function(){if(ONL.role==='host'&&ONL.st&&ONL.st.pub)(ONL.bus||NOBUS).pub(ONB+'lobi/'+ONL.st.code,lobbyCard(),true);});}
function guestSubs(){var b=ONL.bus;b.sub(onTopic('s'),stIn);b.sub(onTopic('h'),evIn);b.sub(onTopic('p'),posIn);b.sub(onTopic('m'),chatIn);}
function startBeat(){clearInterval(ONL.beat);var n=0;ONL.beat=setInterval(function(){if(ONL.role!=='host'||!ONL.st)return;var s=ONL.st,now=Date.now(),gone=false;
    pubH({t:'hb'});
    s.players=s.players.filter(function(p){var drop=p.off&&p.id!==ONL.me&&now-p.off>OFF_KEEP;if(drop)gone=true;return !drop;});
    if(gone){hostPush();endCheck(s);}else if(++n%3===0)hostPush(true);},4000);}
function onHost(o){if(!rulesOk()){rulesScreen(function(){onHost(o);});return;}banLoad();if(banned(myUid())){onMsg(L2('Bu cihaz kurallara aykırı davranış nedeniyle online yarıştan uzaklaştırıldı.','This device has been removed from online racing for breaking the rules.'),1);return;}onNickSave();onlLeaveRoom(true);var code=raceCode();ONL.role='host';ONL.code=code;ONL.me=onTabId();ONL.chat=[];
  ONL.bus=newBus(hostWill(code));
  ONL.st={code:code,name:o.name,host:ONL.me,ep:1,v:0,cfg:o.cfg,max:o.max,pub:o.pub,phase:'lobby',round:0,players:[{id:ONL.me,nick:onNick(),uid:myUid(),ready:true,pts:0,wins:0,host:1}],racers:[],res:null,champ:null,hist:[],played:[],ban:[],vote:null,ot:null};
  if(pickOf(o.cfg)==='vote')ONL.st.vote=makeVote(ONL.st);
  hostSubs();ONL.bus.onUp(function(){hostPush();});startBeat();
  roomScreen();EV('online/kur/'+(o.pub?'acik':'ozel'));}
function lobbyCard(){var s=ONL.st;return {code:s.code,name:s.name,cfg:{lv:s.cfg.lv,w:s.cfg.w?1:0,mode:s.cfg.mode,rounds:s.cfg.rounds,pick:pickOf(s.cfg)},n:s.players.filter(function(p){return !p.off;}).length,max:s.max,pub:s.pub,round:s.phase==='final'?0:s.round,st:s.phase==='race'?'playing':'open',ts:Date.now()};}
function readyNeed(s){var pool=s.players.filter(function(p){return !p.off&&(!s.ot||s.ot.indexOf(p.id)>=0);});return {ok:pool.length>=2&&pool.every(function(p){return p.ready;}),racers:pool.map(function(p){return p.id;}),n:pool.filter(function(p){return p.ready;}).length,of:pool.length};}
function hostPush(beatOnly){var s=ONL.st;if(!s||ONL.role!=='host'||!ONL.bus)return;s.ts=Date.now();
  if(!beatOnly){
    /* between rounds, once everyone is ready the next round starts by itself after three seconds */
    var go=s.phase==='result'&&readyNeed(s).ok;if(go&&!ONL.autoT){ONL.autoT=setTimeout(function(){ONL.autoT=null;var s2=ONL.st;if(ONL.role==='host'&&s2&&s2.phase==='result'&&readyNeed(s2).ok)hostStart();},3000);}
    if(!go&&ONL.autoT){clearTimeout(ONL.autoT);ONL.autoT=null;}s.auto=go?1:0;
    s.v=(s.v||0)+1;s.left=ONL.endAt?Math.max(0,ONL.endAt-Date.now()):null;s.why=ONL.endAt?ONL.endWhy:null;}
  if(s.pub)(ONL.bus||NOBUS).pub(ONB+'lobi/'+s.code,lobbyCard(),true);if(!beatOnly){(ONL.bus||NOBUS).pub(onTopic('s'),s,true);stIn(s);}}
function hostClearT(){clearTimeout(ONL.endT);ONL.endT=null;ONL.endAt=null;ONL.endWhy=null;}
function hostEndAt(ms,why){clearTimeout(ONL.endT);ONL.endAt=Date.now()+ms;ONL.endWhy=why;ONL.endT=setTimeout(hostEndRound,ms);}
function endCheck(s){if(!s||s.phase!=='race'||ONL.role!=='host')return;var ids=s.players.map(function(p){return p.id;}),left=s.racers.filter(function(id){return ids.indexOf(id)>=0&&!s.res.some(function(r){return r.id===id;});});
  if(!left.length)hostEndRound();}
function removeP(s,id){s.players=s.players.filter(function(p){return p.id!==id;});if(s.ot){s.ot=s.ot.filter(function(x){return x!==id;});}if(s.vote)delete s.vote.v[id];}
function hostIn(m){var s=ONL.st;if(!m||!m.id||!s||ONL.role!=='host')return;var p=byId(s,m.id);
  if(m.t==='join'){if((s.ban||[]).indexOf(m.id)>=0||banned(m.uid)){pubH({t:'kick',to:m.id});return;}
    if(p){p.off=0;if(m.uid&&!p.uid)p.uid=String(m.uid).slice(0,12);if(m.nick&&m.nick!==p.nick)p.nick=uniqNick(s,clean(String(m.nick).slice(0,16)),p.id);hostPush();return;}
    if(s.players.length>=s.max){pubH({t:'full',to:m.id});return;}
    s.players.push({id:m.id,uid:String(m.uid||'').slice(0,12),nick:uniqNick(s,clean(String(m.nick||'').slice(0,16)),m.id),ready:false,pts:0,wins:0});hostPush();AU.play('ui');return;}
  if(!p)return;
  if(m.t==='ready'){if(!(s.phase==='race'&&s.racers.indexOf(p.id)>=0)){p.ready=!!m.on;hostPush();}}
  else if(m.t==='nick'){p.nick=uniqNick(s,clean(String(m.nick||p.nick).slice(0,16)),p.id);hostPush();}
  else if(m.t==='vote'){var k=+m.k;if(s.vote&&s.phase!=='race'&&k>=0&&k<s.vote.o.length){s.vote.v[p.id]=k;hostPush();}}
  else if(m.t==='win'||m.t==='ff'){if(s.phase!=='race'||+m.round!==s.round||s.racers.indexOf(p.id)<0||s.res.some(function(r){return r.id===p.id;}))return;
    var t=null,adj=0;if(m.t==='win'){t=+m.time;if(!(t>0))return;
      /* the time is the player's own clock; the host's clock bounds it from below (a round can't be finished faster than it has been running) */
      if(s.go){var el=(Date.now()-s.go)/1000-3;if(t<el-3){t=+(el-3).toFixed(2);adj=1;}}}
    s.res.push({id:p.id,nick:p.nick,time:t,deaths:+m.deaths||0,ff:m.t==='ff',adj:adj});
    if(t!=null&&s.res.filter(function(r){return r.time!=null;}).length===1){s.first=1;var g=Math.max(20,Math.min(60,Math.round(t*0.6)+10))*1000;if(!ONL.endAt||ONL.endAt-Date.now()>g)hostEndAt(g,'grace');}
    hostPush();endCheck(s);}
  else if(m.t==='bye'){if(m.id===ONL.me)return;if(m.hard)removeP(s,p.id);else p.off=Date.now();hostPush();endCheck(s);}
  else if(m.t==='emo'){var now=Date.now();ONL.emoT=ONL.emoT||{};if(now-(ONL.emoT[p.id]||0)<800)return;ONL.emoT[p.id]=now;pubH({t:'emo',from:p.nick,id:p.id,e:m.e});}}
function hostStart(){var s=ONL.st;if(!s||ONL.role!=='host'||s.phase==='race')return;clearTimeout(ONL.autoT);ONL.autoT=null;var need=readyNeed(s);
  if(need.of<2)return onMsg(L2('Başlamak için en az iki oyuncu gerek.','You need at least two players.'),1);
  if(!need.ok)return onMsg(L2('Herkes hazır olmalı.','Everyone has to be ready.'),1);
  if(s.phase==='final'){s.players.forEach(function(p){p.pts=0;p.wins=0;p.last=null;p.mv=0;});s.round=0;s.champ=null;s.hist=[];s.played=[];s.awards=null;s.ot=null;need=readyNeed(s);}
  if(pickOf(s.cfg)==='vote'){if(!s.vote)s.vote=makeVote(s);tallyVote(s);}
  s.round++;s.phase='race';s.res=[];s.first=null;s.racers=need.racers;s.go=Date.now();
  hostEndAt(3000+ROUND_CAP*1000,'cap');hostPush();pubH({t:'go',round:s.round,cfg:s.cfg,racers:s.racers});}
function hostEndRound(){var s=ONL.st;hostClearT();if(!s||s.phase!=='race'||ONL.role!=='host')return;
  var ids=s.players.map(function(p){return p.id;});
  var done=s.res.filter(function(r){return !r.ff&&r.time!=null;}).sort(function(a,b){return a.time-b.time||a.deaths-b.deaths;});
  s.racers.forEach(function(id){var p=byId(s,id);if(p&&!s.res.some(function(r){return r.id===id;}))s.res.push({id:id,nick:p.nick,time:null,deaths:0,ff:true,dnf:true});});
  var rest=s.res.filter(function(r){return r.time==null;}),n=s.racers.length,before=standings(s).map(function(p){return p.id;});
  s.players.forEach(function(p){p.last=null;});
  done.forEach(function(r,k){r.pts=s.ot?0:ptsFor(n,k);var p=byId(s,r.id);if(p){p.pts=(p.pts||0)+r.pts;p.last=r.pts;if(k===0)p.wins=(p.wins||0)+1;}});
  rest.forEach(function(r){r.pts=0;var p=byId(s,r.id);if(p)p.last=0;});
  s.res=done.concat(rest);
  var after=standings(s).map(function(p){return p.id;});s.players.forEach(function(p){var a=before.indexOf(p.id),b=after.indexOf(p.id);p.mv=a<0||b<0?0:a-b;});
  s.hist.push({lv:s.cfg.lv,w:s.cfg.w?1:0,ot:s.ot?1:0,r:s.res.map(function(r){return {id:r.id,t:r.time,d:r.deaths,p:r.pts};})});
  if(s.cfg.lv&&!s.cfg.w)s.played.push(s.cfg.lv);
  var champ=null;
  if(s.ot){if(done[0])champ=byId(s,done[0].id);else{s.ot=s.ot.filter(function(id){return ids.indexOf(id)>=0;});if(s.ot.length===1)champ=byId(s,s.ot[0]);}}
  else{var c=clinch(s);if(c&&c.tie)s.ot=c.tie;else if(c)champ=c;}
  if(champ){s.phase='final';s.champ=champ.id;s.ot=null;s.awards=awards(s);}else{s.phase='result';s.champ=null;}
  s.players.forEach(function(p){p.ready=!!p.host;});nextLevel(s);hostPush();}
/* small honours at the end of a match, from the round history */
function awards(s){var H=s.hist.filter(function(h){return !h.ot;}),out=[];if(H.length<2)return out;
  var stat=s.players.map(function(p){var raced=0,fin=0,d=0,run=0,best=0;H.forEach(function(h){var r=h.r.filter(function(x){return x.id===p.id;})[0];if(!r){run=0;return;}raced++;if(r.t!=null){fin++;d+=r.d;}
      if(h.r[0]&&h.r[0].id===p.id&&h.r[0].t!=null){run++;best=Math.max(best,run);}else run=0;});return {p:p,raced:raced,fin:fin,d:d,streak:best};});
  var st=stat.slice().sort(function(a,b){return b.streak-a.streak;})[0];if(st&&st.streak>=2)out.push(['🔥',L2('Seri','Streak'),st.p.nick,st.streak+' '+L2('tur üst üste','in a row')]);
  var all=stat.filter(function(x){return x.raced>=2&&x.fin===x.raced;});
  if(all.length){var cl=all.slice().sort(function(a,b){return a.d-b.d;})[0];out.push(['🛡',L2('Temiz sürüş','Clean run'),cl.p.nick,cl.d+' '+L2('ölüm','deaths')]);
    var gr=all.slice().sort(function(a,b){return b.d-a.d;})[0];if(gr!==cl&&gr.d>=10)out.push(['🪨',L2('Pes etmeyen','Never quit'),gr.p.nick,gr.d+' '+L2('ölüm, yine de bitirdi','deaths, finished anyway')]);}
  return out;}
/* the host changes: by hand (👑), when the host leaves, or when the host goes silent */
function handOver(toId,leaving){var s=ONL.st,to=byId(s,toId);if(!s||ONL.role!=='host'||!to)return false;
  if(leaving)removeP(s,ONL.me);s.players.forEach(function(p){p.host=p.id===toId?1:0;});to.ready=true;to.off=0;s.host=toId;s.ep=(s.ep||0)+1;s.go=null;
  hostClearT();clearTimeout(ONL.autoT);ONL.autoT=null;hostPush();pubH({t:'host',to:toId});return true;}
function becomeHost(s,takeover){var old=ONL.bus;ONL.role='host';clearInterval(ONL.joinTry);ONL.joinTry=null;clearInterval(ONL.watch);
  if(takeover){var oldH=s.host;s.players.forEach(function(p){if(p.id===oldH)p.off=Date.now();p.host=p.id===ONL.me?1:0;});s.host=ONL.me;s.ep=(s.ep||0)+1;}
  var me=byId(s,ONL.me);if(me){me.host=1;me.ready=true;me.off=0;}s.go=null;s.ban=s.ban||[];ONL.st=s;
  ONL.bus=newBus(hostWill(s.code));hostSubs();
  if(s.phase==='race'){if(ONL.fin&&ONL.fin.round===s.round&&!s.res.some(function(r){return r.id===ONL.me;}))s.res.push({id:ONL.me,nick:me?me.nick:onNick(),time:ONL.fin.time,deaths:ONL.fin.deaths,ff:false});
    hostEndAt(Math.max(5000,s.left!=null?s.left:60000),s.why||'cap');}
  if(old)setTimeout(function(){try{old.close();}catch(e){}},400);
  ONL.bus.onUp(function(){hostPush();});setTimeout(function(){hostPush(true);},1500);startBeat();
  flash(L2('Oda artık sende','You run the room now'),'👑');endCheck(s);}
function demoteToGuest(){if(ONL.role!=='host')return;var old=ONL.bus;hostClearT();clearInterval(ONL.beat);clearTimeout(ONL.autoT);ONL.autoT=null;ONL.role='guest';
  ONL.bus=newBus(guestWill(ONL.code,ONL.me));guestSubs();ONL.hostSeen=Date.now();startWatch();
  ONL.bus.onUp(function(){(ONL.bus||NOBUS).pub(onTopic('u'),{t:'join',id:ONL.me,nick:onNick(),uid:myUid()});});
  setTimeout(function(){try{old.close();}catch(e){}},400);}
/* a host that hears a newer host (it was offline and someone took over) steps down */
function hostStateIn(s){if(!s||s.code!==ONL.code||!ONL.st||ONL.role!=='host'||s.host===ONL.me)return;var e1=s.ep||0,e0=ONL.st.ep||0;
  if((e1>e0||(e1===e0&&s.host<ONL.me))&&s.players.some(function(p){return p.id===s.host;})){ONL.st=s;demoteToGuest();if(scr==='race'&&$('.pk-oroom'))roomScreen();}}
/* guests watch the host's heartbeat; if it stops, the first player still here takes over (then the next, and so on) */
function startWatch(){clearInterval(ONL.watch);ONL.watch=setInterval(function(){var s=ONL.st;if(ONL.role!=='guest'||!s||!byId(s,ONL.me)||!ONL.bus||!ONL.bus.isUp())return;
  var gap=Date.now()-(ONL.hostSeen||Date.now());if(gap<12000)return;
  var el=s.players.filter(function(p){return p.id!==s.host&&!p.off;}),cand=el[Math.floor((gap-12000)/8000)];
  if(cand&&cand.id===ONL.me){becomeHost(JSON.parse(JSON.stringify(s)),true);if(scr==='race'&&($('.pk-oroom')||$('.pk-owait')))(s.phase==='race'?liveScreen:roomScreen)();}
  else if(gap>12000+8000*Math.max(1,el.length)+4000){onlLeaveRoom(true);onlineScreen();onMsg(L2('Oda sahibine ulaşılamadı; oda kapandı.','The host could not be reached; the room closed.'),1);}},2000);}

/* ---- everyone: state, events, positions */
function onRoomUI(){return scr==='race'&&!!($('.pk-oroom')||$('.pk-owait')||$('.pk-ojoin'));}
function stIn(s){if(!s||s.code!==ONL.code)return;if(s.players)s.players.forEach(function(p){p.nick=clean(p.nick);});if(s.name)s.name=clean(s.name);var prev=ONL.st,now=Date.now();
  if(prev&&prev!==s){var pe=prev.ep||0,se=s.ep||0;if(se<pe)return;if(se===pe&&(s.host!==prev.host||(s.v||0)<=(prev.v||0)))return;if(se>pe&&!prev.players.some(function(p){return p.id===s.host;}))return;}
  ONL.st=s;ONL.deadline=s.left!=null?now+s.left:null;
  var wasIn=!!(prev&&byId(prev,ONL.me)),isIn=!!byId(s,ONL.me);
  if(ONL.role==='guest'){ONL.hostSeen=now;
    if(ONL.joinTry&&isIn){clearInterval(ONL.joinTry);ONL.joinTry=null;}
    if(s.host===ONL.me){becomeHost(s,false);}
    /* dropped from the list without a kick (a lost connection): ask to come back */
    else if(wasIn&&!isIn){(ONL.bus||NOBUS).pub(onTopic('u'),{t:'join',id:ONL.me,nick:onNick(),uid:myUid()});return;}}
  var racer=s.phase==='race'&&(s.racers||[]).indexOf(ONL.me)>=0;
  resendRes();
  if(G&&G.race){if(s.phase!=='race'||s.round!==G.race){G.race=0;var fin=ONL.fin&&ONL.fin.round===s.round;setTimeout(function(){G=null;roomScreen();},fin?200:900);if(!fin)flash(L2('Tur bitti','Round over'),'🏁');}else rchip();return;}
  if(s.phase==='race'){
    /* the state, not the "go" message, starts a round: a lost message can't leave anyone behind */
    if(racer&&ONL.goRound!==s.round){ONL.goRound=s.round;ONL.fin=null;ONL.gaveUp=0;onCount(s.cfg);return;}
    if(onRoomUI())liveScreen();return;}
  if(onRoomUI())roomScreen();}
/* results travel with QoS 0: until the host lists ours, send it again */
function resendRes(){var s=ONL.st,now=Date.now();if(ONL.role!=='guest'||!s||s.phase!=='race'||(s.racers||[]).indexOf(ONL.me)<0||s.res.some(function(r){return r.id===ONL.me;})||now-(ONL.resT||0)<1500)return;
  if(ONL.fin&&ONL.fin.round===s.round){ONL.resT=now;onSend('win',{time:ONL.fin.time,deaths:ONL.fin.deaths,round:s.round});}
  else if(ONL.gaveUp===s.round){ONL.resT=now;onSend('ff',{round:s.round});}}
function evIn(m){if(!m)return;var st=ONL.st,fromHost=!!(st&&m.by===st.host);if(fromHost&&ONL.role==='guest')ONL.hostSeen=Date.now();
  if(m.t==='hb'||m.t==='host')return;
  if(m.to&&m.to!==ONL.me)return;
  if(m.t==='go'){if(!fromHost||ONL.goRound===m.round||(m.racers||[]).indexOf(ONL.me)<0||(st&&st.round>m.round))return;ONL.goRound=m.round;ONL.fin=null;ONL.gaveUp=0;onCount(m.cfg);}
  else if(m.t==='full'&&(!st||fromHost)){onlLeaveRoom(true);onlineScreen();onMsg(L2('Oda dolu.','The room is full.'),1);}
  else if(m.t==='closed'&&fromHost&&ONL.role!=='host'){if(G&&G.race){G.race=0;G=null;}onlLeaveRoom(true);onlineScreen();onMsg(L2('Oda kapandı.','The room closed.'),1);}
  else if(m.t==='kick'&&(!st||fromHost)){if(G&&G.race){G.race=0;G=null;}ONL.role='x';onlLeaveRoom(true);onlineScreen();onMsg(L2('Odadan çıkarıldın.','You were removed from the room.'),1);}
  else if(m.t==='emo'){var em=String(m.e||'');if(EMOS.indexOf(em)>=0&&!muted(m.id,m.from)){flash(clean(String(m.from||'').slice(0,16))+': '+em,em);}}}
var POS={};
function posIn(m){if(!m||!m.id||m.id===ONL.me)return;POS[m.id]=m;rchip();var now=Date.now();if(ONL.st&&ONL.st.phase==='race'&&$('.pk-owait')&&now-(ONL.ltT||0)>300){ONL.ltT=now;liveTick();}}
function onSend(t,o){o=o||{};o.t=t;o.id=ONL.me;if(ONL.role==='host')hostIn(o);else if(ONL.bus)(ONL.bus||NOBUS).pub(onTopic('u'),o);}
function onPos(g){if(!ONL.bus||!g.race)return;var now=Date.now();if(now-ONL.lastPos<100)return;ONL.lastPos=now;
  (ONL.bus||NOBUS).pub(onTopic('p'),{id:ONL.me,x:+g.p[0].toFixed(2),y:+g.p[1].toFixed(2),d:g.dead>0?1:0,k:g.keys.filter(Boolean).length,dc:g.deaths});}

/* ---- joining */
function onJoin(code){if(!rulesOk()){rulesScreen(function(){onJoin(code);});return;}banLoad();onNickSave();code=String(code||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,6);if(code.length!==6)return onMsg(L2('Oda kodu 6 karakter.','A room code has 6 characters.'),1);
  onlLeaveRoom(true);ONL.role='guest';ONL.code=code;ONL.me=onTabId();ONL.goRound=null;ONL.fin=null;ONL.gaveUp=0;
  ONL.bus=newBus(guestWill(code,ONL.me));ONL.st=null;ONL.chat=[];guestSubs();
  var s=$('[data-s="race"]');s.innerHTML='<div class="pk-card pk-ojoin"><p class="pk-h"><small>⚔ '+L2('ODAYA KATIL','JOINING')+' · '+esc(code)+'</small>'+L2('Bağlanıyor…','Connecting…')+'</p><p class="pk-onmsg pk-sub"></p><div class="pk-acts"><button class="pk-btn" data-act="online" type="button">'+L2('Vazgeç','Cancel')+'</button></div></div>';show('race');
  var tries=0,say=function(){if(ONL.bus)(ONL.bus||NOBUS).pub(onTopic('u'),{t:'join',id:ONL.me,nick:onNick(),uid:myUid()});};
  /* on every (re)connect: say hello again, so a dropped connection rejoins on its own */
  ONL.bus.onUp(function(){say();if(ONL.st&&byId(ONL.st,ONL.me))return;clearInterval(ONL.joinTry);tries=0;ONL.joinTry=setInterval(function(){if(++tries>8){clearInterval(ONL.joinTry);ONL.joinTry=null;if(!ONL.st||!byId(ONL.st,ONL.me))onMsg(L2('Oda bulunamadı ya da kapanmış.','Room not found or closed.'),1);return;}say();},2000);});
  ONL.hostSeen=Date.now();startWatch();EV('online/katil');}
function onlLeaveRoom(quiet){clearInterval(ONL.joinTry);ONL.joinTry=null;clearInterval(ONL.beat);clearInterval(ONL.watch);clearTimeout(ONL.autoT);ONL.autoT=null;hostClearT();
  if(ONL.bus){if(ONL.role==='host'){var s=ONL.st,heir=s&&s.players.filter(function(p){return p.id!==ONL.me&&!p.off;})[0];
      /* leaving with others still here hands the room over instead of closing it */
      if(!(heir&&handOver(heir.id,true))){try{(ONL.bus||NOBUS).pub(ONB+'lobi/'+ONL.code,null,true);(ONL.bus||NOBUS).pub(onTopic('s'),null,true);pubH({t:'closed'});}catch(e){}}}
    else if(ONL.role==='guest'){try{(ONL.bus||NOBUS).pub(onTopic('u'),{t:'bye',id:ONL.me,hard:1});}catch(e){}}
    var b=ONL.bus;setTimeout(function(){try{b.close();}catch(e){}},300);}
  ONL.bus=null;ONL.role=null;ONL.code=null;ONL.st=null;ONL.fin=null;ONL.goRound=null;ONL.deadline=null;POS={};}
try{addEventListener('pagehide',function(){if(ONL.bus)onlLeaveRoom(true);});}catch(e){}

/* ---- room chat: short text lines, everyone in the room sees them */
function chatIn(m){if(!m||!m.id||typeof m.x!=='string')return;var st=ONL.st;if(st&&!byId(st,m.id))return;
  if(!chatOn()||banned(m.u))return;var raw=m.x.slice(0,120),line={id:m.id,nick:clean(String(m.n||'?').slice(0,16)),x:clean(raw),raw:raw,at:Date.now()};ONL.chat=(ONL.chat||[]).concat([line]).slice(-40);
  var box=$('.pk-chatlog');if(box){box.innerHTML=chatHtml();box.scrollTop=box.scrollHeight;}
  else if(m.id!==ONL.me&&!(G&&G.race)&&!muted(m.id,line.nick))flash(line.nick+': '+line.x,'💬');if(m.id!==ONL.me&&!muted(m.id,line.nick))AU.play('ui');}
function pcol(st,id){var i=st?st.players.map(function(p){return p.id;}).indexOf(id):-1;return i>=0?PCOL[i%4]:'207,233,220';}
function chatHtml(){return (ONL.chat||[]).filter(function(l){return !muted(l.id,l.nick);}).slice(-30).map(function(l){return '<p'+(l.id===ONL.me?' class="me"':'')+'><b style="color:rgb('+pcol(ONL.st,l.id)+')">'+esc(l.nick)+'</b> '+esc(l.x)+'</p>';}).join('')||'<p class="pk-sub">'+L2('Henüz mesaj yok. Selam ver!','No messages yet. Say hi!')+'</p>';}
function chatBlock(emo){if(!chatOn())return '<div class="pk-chat off"><p class="pk-sub">💬 '+L2('Sohbet kapalı (Ayarlar)','Chat is off (Settings)')+'</p></div>';return '<div class="pk-chat"><div class="pk-chatlog" aria-live="polite">'+chatHtml()+'</div><form class="pk-chatf">'+(emo?'<span class="pk-emos">'+EMOS.slice(0,4).map(function(e){return '<button type="button" data-act="onemo" data-i="'+e+'" aria-label="'+e+'">'+e+'</button>';}).join('')+'</span>':'')+'<input type="text" class="pk-chatin" maxlength="120" enterkeyhint="send" placeholder="'+L2('Mesaj yaz…','Write a message…')+'" aria-label="'+L2('Mesaj','Message')+'"><button class="pk-btn" type="submit">'+L2('Gönder','Send')+'</button></form></div>';}
function chatSend(){var inp=$('.pk-chatin');if(!inp||!ONL.bus)return;var x=clean(inp.value.replace(/\s+/g,' ').trim().slice(0,120));if(!x)return;var now=Date.now();if(now-(ONL.chatT||0)<900){onMsg(L2('Biraz yavaş: saniyede bir mesaj.','Slow down: one message a second.'),1);return;}
  ONL.chatT=now;inp.value='';(ONL.bus||NOBUS).pub(onTopic('m'),{id:ONL.me,n:onNick(),u:myUid(),x:x});inp.focus();}
/* re-rendering keeps what you were typing and where the chat was scrolled */
function paint(h){var bn=$('.pk-banner');if(bn)bn.classList.remove('on');rchip();var s=$('[data-s="race"]'),old=$('.pk-chatin'),keep=old?old.value:'',foc=old&&document.activeElement===old;s.innerHTML=h;show('race');
  var ni=$('.pk-chatin'),lg=$('.pk-chatlog');if(lg)lg.scrollTop=lg.scrollHeight;if(ni){ni.value=keep;if(foc)ni.focus();ni.closest('form').addEventListener('submit',function(e){e.preventDefault();chatSend();});}
  if(ONL.pmId){if(ONL.st&&byId(ONL.st,ONL.pmId)&&$('.pk-oroom'))pmSheet(ONL.pmId,1);else ONL.pmId=null;}}

/* ---- the room screen: standings, round result, vote, settings, chat */
function roomUrl(){return (STANDALONE_URL||location.origin+'/paket/')+'#yaris='+ONL.code+(onlLocal()?'&yerel':'');}
function medal(k){return ['🥇','🥈','🥉','4.'][k]||(k+1)+'.';}
function resRow(r,k){return '<li class="'+(r.id===ONL.me?'me':'')+'"><span class="pl">'+(r.time!=null?medal(k):'—')+'</span><b>'+esc(r.nick)+'</b><span>'+(r.time!=null?r.time.toFixed(2)+' '+L2('sn','s')+(r.adj?' ≈':'')+' · '+r.deaths+' ✕':r.dnf?L2('bitiremedi','did not finish'):L2('pes etti','gave up'))+'</span>'+(r.pts!=null?'<em class="pk-gain'+(r.pts?'':' z')+'">+'+r.pts+'</em>':'')+'</li>';}
function roomScreen(){var st=ONL.st;if(!st)return;var host=ONL.role==='host',me=byId(st,ONL.me)||{},R=st.cfg.rounds||1,pk=pickOf(st.cfg),started=st.round>0;
  var res=st.res&&(st.phase==='result'||st.phase==='final')?st.res:null,champ=st.champ&&byId(st,st.champ),need=readyNeed(st);
  var title=st.phase==='final'?(champ?'🏆 '+esc(champ.nick)+' '+L2('maçı kazandı!','won the match!'):L2('Maç bitti','Match over')):st.phase==='result'?(st.ot?'⚔ '+L2('Uzatma!','Sudden death!'):L2('Tur ','Round ')+st.round+'/'+R+L2(' bitti',' over')):L2('Oda','Room');
  var h='<div class="pk-card pk-onl pk-oroom'+(st.phase==='final'?' fin':'')+'"><p class="pk-h"><small>⚔ '+esc(st.name)+' · <span class="pk-rconn">#'+esc(st.code)+' · '+(st.pub?'🌐':'🔗')+'</span></small>'+title+'</p>';
  h+='<div class="pk-ocols"><div class="pk-ocl">';
  if(res&&!(st.phase==='final'&&st.hist&&st.hist.length>1))h+='<ol class="pk-podium">'+res.map(resRow).join('')+'</ol>';
  if(st.phase==='result'&&st.ot)h+='<p class="pk-ot">'+L2('Puanlar eşit: ','Level on points: ')+st.ot.map(function(id){var p=byId(st,id);return p?esc(p.nick):'';}).join(' · ')+'. '+L2('Tek tur, ilk bitiren maçı alır; diğerleri izler.','One round, first to finish takes the match; the others watch.')+'</p>';
  if(st.phase==='final'&&st.awards&&st.awards.length)h+='<div class="pk-awards">'+st.awards.map(function(a){return '<span><i>'+a[0]+'</i><b>'+esc(a[1])+'</b>'+esc(a[2])+'<small>'+esc(a[3])+'</small></span>';}).join('')+'</div>';
  /* standings: points, the last round's gain, places moved, match point */
  var stand=standings(st);
  h+='<div class="pk-plist">'+stand.map(function(p,k){var mp=started&&matchPoint(st,p),col=pcol(st,p.id);
    return '<div class="pk-pl'+(p.id===ONL.me?' me':'')+(p.off?' off':'')+(st.champ===p.id?' champ':'')+'"><i style="background:rgb('+col+')"></i>'+(started?'<span class="pk-rk">'+(k+1)+'</span>':'')
      +'<b>'+(p.host?'👑 ':'')+esc(p.nick)+(p.off?' <small>📡 '+L2('bağlantı koptu','offline')+'</small>':'')+(mp?' <small class="pk-mp" title="'+L2('Bu turu kazanırsa maç onun','Wins the match by winning this round')+'">🔥 '+L2('maç topu','match point')+'</small>':'')+'</b>'
      +(p.mv>0?'<span class="pk-mv up">▲'+p.mv+'</span>':p.mv<0?'<span class="pk-mv dn">▼'+(-p.mv)+'</span>':'')
      +(started||R>1?'<span class="pk-pts">'+(p.pts||0)+'<small>'+L2('p','pt')+'</small></span>':'')
      +'<span class="pk-rdy '+(p.ready?'on':'')+'">'+(p.ready?L2('hazır','ready'):L2('bekliyor','waiting'))+'</span>'
      +(p.id!==ONL.me?(muted(p.id,p.nick)?'<small class="pk-mut" title="'+L2('Engellendi','Blocked')+'">🔇</small>':'')+'<button class="pk-x pk-pm" data-act="onpm" data-i="'+esc(p.id)+'" type="button" aria-label="'+L2('Oyuncu seçenekleri','Player options')+'" title="'+L2('Engelle, bildir'+(host?', devret, çıkar':''),'Block, report'+(host?', hand over, remove':''))+'">⋯</button>':'')+'</div>';}).join('')
    +(st.players.length<st.max?'<div class="pk-pl empty"><i></i><b>'+L2('Boş yer','Open seat')+' · '+(st.max-st.players.length)+'</b></div>':'')+'</div>';
  if(st.phase==='final'&&st.hist&&st.hist.length>1)h+=histGrid(st,stand);
  if(st.players.length>1)h+='<div class="pk-emos">'+EMOS.map(function(e){return '<button type="button" data-act="onemo" data-i="'+e+'" aria-label="'+e+'">'+e+'</button>';}).join('')+'</div>';
  h+='</div><div class="pk-ocr">@@MSG@@';
  /* the next level: a vote, or the level with what kind of pick it was */
  if(pk==='vote'&&st.vote&&st.phase!=='race'){var mine=st.vote.v[ONL.me];
    h+='<div class="pk-vote"><p class="pk-sub">🗳 '+L2('Sıradaki bölümü seç','Pick the next level')+'</p><div>'+st.vote.o.map(function(lv,k){var who=Object.keys(st.vote.v).filter(function(id){return st.vote.v[id]===k&&byId(st,id);});
      return '<button type="button" class="pk-vo'+(mine===k?' on':'')+'" data-act="onvote" data-i="'+k+'"><b>'+esc(cfgName({lv:lv}))+'</b><span>'+who.map(function(id){return '<i style="background:rgb('+pcol(st,id)+')"></i>';}).join('')+(who.length?'':'&nbsp;')+'</span></button>';}).join('')+'</div></div>';}
  h+='<p class="pk-sub pk-oncfg">'+(pk==='vote'?'🗳 '+L2('Oylamalı','Voted'):esc((started&&st.phase!=='final'?L2('Sıradaki: ','Next: '):'')+cfgName(st.cfg))+(pk==='rand'?' · 🎲':''))+' · '+(st.cfg.mode==='rahat'?'🐢 '+L2('Rahat','Relaxed'):'⚡ Normal')+' · '+esc(roundsName(R))+(started&&st.phase==='result'&&!st.ot?' · '+L2('tur ','round ')+(st.round+1)+'/'+R:'')+(host?' <button class="pk-lnk" data-act="onedit" type="button">⚙ '+L2('değiştir','change')+'</button>':'')+'</p>';
  if(st.players.length<2)h+=linkBox(roomUrl());
  h+=chatBlock(false);
  var msg=host?(st.players.length<2?L2('Linki ya da kodu (#'+st.code+') arkadaşlarına gönder; odalar listesinde de görünüyor.','Send the link or code (#'+st.code+') to friends; the room is also in the room list.')
      :st.auto?L2('Herkes hazır: tur 3 saniye içinde başlıyor.','Everyone is ready: the round starts in 3 seconds.'):need.ok?L2('Herkes hazır.','Everyone is ready.'):L2('Hazır: ','Ready: ')+need.n+'/'+need.of)
    :st.auto?L2('Herkes hazır: tur 3 saniye içinde başlıyor.','Everyone is ready: the round starts in 3 seconds.')
    :st.ot&&st.ot.indexOf(ONL.me)<0?L2('Uzatmayı izleyeceksin.','You will watch the sudden-death round.')
    :me.ready?L2('Diğerleri bekleniyor.','Waiting for the others.'):st.phase==='final'?L2('Rövanş için "Hazırım"a bas.','Tap "Ready" for a rematch.'):L2('Hazır olunca "Hazırım"a bas.','Tap "Ready" when you are.');
  h=h.replace('@@MSG@@','<p class="pk-onmsg pk-sub" aria-live="polite">'+esc(msg)+'</p>');h+='</div></div>';
  h+='<div class="pk-acts">'+(host?'<button class="pk-btn pri" data-act="onstart" type="button"'+(need.ok?'':' disabled')+'>▶ '+(st.phase==='final'?L2('Rövanş','Rematch'):st.ot?L2('Uzatmayı başlat','Start sudden death'):started?L2('Sonraki tur','Next round'):L2('Başlat','Start'))+'</button>'
      :'<button class="pk-btn'+(me.ready?'':' pri')+'" data-act="onready" type="button">'+(me.ready?'✓ ':'')+(st.phase==='final'?L2('Rövanş','Rematch'):L2('Hazırım','Ready'))+'</button>')
    +(res?'<button class="pk-btn pk-ico" data-act="oncard" type="button" title="'+L2('Kartı paylaş','Share card')+'" aria-label="'+L2('Kartı paylaş','Share card')+'">↗</button>':'')
    +'<button class="pk-btn pk-ico" data-act="oncopy" type="button" title="'+L2('Linki kopyala','Copy link')+'" aria-label="'+L2('Linki kopyala','Copy link')+'">⧉</button>'
    +'<button class="pk-btn" data-act="onleave" type="button">'+(host&&st.players.length<2?L2('Kapat','Close'):L2('Ayrıl','Leave'))+'</button></div></div>';
  paint(h);}
/* the match at a glance: one column per round */
function histGrid(st,stand){var H=st.hist;return '<div class="pk-hist"><table><tr><th></th>'+H.map(function(x,k){return '<th'+(x.ot?' title="'+L2('Uzatma','Sudden death')+'"':'')+'>'+(x.ot?L2('U','SD'):k+1)+'</th>';}).join('')+'<th>Σ</th></tr>'
  +stand.map(function(p){return '<tr'+(p.id===ONL.me?' class="me"':'')+'><td><i style="background:rgb('+pcol(st,p.id)+')"></i>'+esc(p.nick)+'</td>'+H.map(function(x){var k=-1;x.r.forEach(function(r,j){if(r.id===p.id)k=j;});var r=x.r[k];
      return '<td>'+(!r?'':r.t==null?'—':k===0?'🥇':k+1)+'</td>';}).join('')+'<td><b>'+(p.pts||0)+'</b></td></tr>';}).join('')+'</table></div>';}
/* while a round runs, for those who finished, gave up or watch: everyone's progress, live */
function liveBoard(st){var nk=lvKeys(st.cfg),ids=st.players.map(function(p){return p.id;});
  var rows=(st.racers||[]).filter(function(id){return ids.indexOf(id)>=0;}).map(function(id){var p=byId(st,id),r=st.res.filter(function(x){return x.id===id;})[0],m=POS[id];return {p:p,r:r,m:m};});
  rows.sort(function(a,b){var fa=a.r&&a.r.time!=null,fb=b.r&&b.r.time!=null;if(fa!==fb)return fa?-1:1;if(fa)return a.r.time-b.r.time;var ga=!!a.r,gb=!!b.r;if(ga!==gb)return ga?1:-1;
    return ((b.m&&b.m.k)||0)-((a.m&&a.m.k)||0)||((a.m&&a.m.dc)||0)-((b.m&&b.m.dc)||0);});
  var place=0;return '<div class="pk-board">'+rows.map(function(x){var fin=x.r&&x.r.time!=null,k=x.m?x.m.k||0:0,col=pcol(st,x.p.id);
    return '<div class="pk-lrow'+(x.p.id===ONL.me?' me':'')+'"><i style="background:rgb('+col+')"></i><b>'+esc(x.p.nick)+'</b>'
      +(fin?'<span>'+medal(place++)+' '+x.r.time.toFixed(2)+' '+L2('sn','s')+' · '+x.r.deaths+' ✕</span>':x.r?'<span>🏳 '+L2('pes etti','gave up')+'</span>'
        :'<span>'+(nk?'<u style="--w:'+Math.round(100*k/nk)+'%;--c:rgb('+col+')"></u>🔑'+k+'/'+nk+' ':'🏃 ')+'✕'+(x.m?x.m.dc||0:0)+(x.p.off?' 📡':x.m&&x.m.d?' 💥':'')+'</span>')+'</div>';}).join('')+'</div>';}
function liveLeft(){if(!ONL.deadline||!ONL.st)return '';var left=Math.max(0,Math.ceil((ONL.deadline-Date.now())/1000));if(ONL.st.why!=='grace'&&left>60)return '';return '⏱ '+left+' '+L2('sn','s');}
function liveScreen(){var st=ONL.st;if(!st)return;var fin=ONL.fin&&ONL.fin.round===st.round,gave=ONL.gaveUp===st.round,R=st.cfg.rounds||1;
  var head=fin?L2('Bitirdin!','You finished!')+' '+ONL.fin.time.toFixed(2)+' '+L2('sn','s'):gave?'🏳 '+L2('Pes ettin','You gave up'):'👁 '+L2('İzliyorsun','Watching');
  paint('<div class="pk-card pk-onl pk-owait"><p class="pk-h"><small>⚔ '+(st.ot?L2('UZATMA','SUDDEN DEATH'):L2('TUR ','ROUND ')+st.round+'/'+R)+' · '+esc(cfgName(st.cfg))+'</small>'+head+'</p>'
    +liveBoard(st)+'<p class="pk-sub pk-lt">'+(liveLeft()||L2('Diğerleri yarışıyor…','The others are racing…'))+'</p>'
    +(fin||gave?'':'<p class="pk-sub">'+L2('Sonraki turda sen de yarışırsın.','You race from the next round.')+'</p>')+chatBlock()
    +'<div class="pk-acts"><button class="pk-btn" data-act="onleave" type="button">'+L2('Ayrıl','Leave')+'</button></div></div>');
  clearInterval(liveScreen.t);liveScreen.t=setInterval(function(){if(!(ONL.st&&ONL.st.phase==='race'&&$('.pk-owait')))return clearInterval(liveScreen.t);liveTick();resendRes();},1000);}
function liveTick(){var st=ONL.st,b=$('.pk-board'),t=$('.pk-lt');if(!st)return;if(b)b.outerHTML=liveBoard(st);if(t)t.textContent=liveLeft()||L2('Diğerleri yarışıyor…','The others are racing…');}
function onCount(cfg){var r=lvRef(cfg);if(!r){onMsg(L2('Bu bölüm sende yok; oyunu yenile.','You do not have this level; reload the game.'),1);return;}
  if(r.i===CUS){CUSTOM=toDef(r.E);CUSTOM.from='race';CUSTOM.E=r.E;}
  var end=Date.now()+3000,st=ONL.st,R=st?st.cfg.rounds||1:1,round=st?st.round:1;POS={};
  var mp=st?st.players.filter(function(p){return matchPoint(st,p);}):[];
  paint('<div class="pk-card pk-ocount"><p class="pk-h"><small>⚔ '+(st&&st.ot?L2('UZATMA · ilk bitiren kazanır','SUDDEN DEATH · first to finish wins'):L2('TUR ','ROUND ')+round+'/'+R)+' · '+(cfg.mode==='rahat'?'🐢':'⚡')+'</small>'+esc(r.i===CUS?r.name:nm(r.i))+'</p><p class="pk-count">3</p>'
    +(mp.length&&!(st&&st.ot)?'<p class="pk-sub pk-mpl">🔥 '+mp.map(function(p){return esc(p.nick);}).join(', ')+' '+L2('maç topunda','on match point')+'</p>':'')+'</div>');
  (function tick(){var left=end-Date.now(),e=$('.pk-count');if(left<=0){if(!ONL.st||ONL.st.phase!=='race'||ONL.st.round!==round)return;startLevel(r.i,true);var g=G;g.race=round;g.ghost=null;g.assist=g.aUsed=cfg.mode==='rahat';
      g.rivals=ONL.st.players.filter(function(p){return p.id!==ONL.me&&ONL.st.racers.indexOf(p.id)>=0;}).map(function(p){var col=pcol(ONL.st,p.id);return {name:p.nick,col:col,at:function(){var m=POS[p.id];return m?[m.x,m.y,m.d]:null;}};});rchip();AU.play('start');return;}
    if(e){var n=Math.ceil(left/1000);if(e.textContent!==String(n)){e.textContent=n;AU.play('ui');}}setTimeout(tick,50);})();}
/* the rivals during a race, in the chip under the HUD */
function rchip(){var e=$('.pk-rchip');if(!e)return;if(!G||!G.race||!ONL.st){e.classList.remove('on');return;}var st=ONL.st,nk=G.lv.keys.length;
  e.innerHTML=st.players.filter(function(p){return p.id!==ONL.me&&(st.racers||[]).indexOf(p.id)>=0;}).map(function(p){var m=POS[p.id],r=(st.res||[]).filter(function(x){return x.id===p.id;})[0];
    return '<span><i style="background:rgb('+pcol(st,p.id)+')"></i>'+esc(p.nick)+(r?(r.time!=null?' 🏁 '+r.time.toFixed(2):' 🏳'):m?(nk?' 🔑'+(m.k||0)+'/'+nk:'')+' ✕'+(m.dc||0):'')+'</span>';}).join('')
    +(liveLeft()?'<span class="t">'+liveLeft()+'</span>':'');e.classList.add('on');}
function onlineWin(g){var t=+g.time.toFixed(2),round=ONL.st?ONL.st.round:0;ONL.fin={time:t,deaths:g.deaths,round:round};ONL.resT=Date.now();onSend('win',{time:t,deaths:g.deaths,round:round});AU.play('win');BUZ([20,40,20,40,60]);
  setTimeout(function(){G=null;if(ONL.st&&(ONL.st.phase==='result'||ONL.st.phase==='final'))roomScreen();else liveScreen();},700);}
function raceForfeitAsk(){var b=$('.pk-offer');b.innerHTML='<b class="of-t">'+L2('Turu bırak?','Give up the round?')+'</b><button class="of-b" type="button" data-act="onff">🏳 '+L2('Pes et','Give up')+'</button><button class="of-b pri" type="button" data-act="offno">'+L2('Devam','Keep going')+'</button>';
  requestAnimationFrame(function(){b.classList.add('on');});clearTimeout(offerHide.t);offerHide.t=setTimeout(offerHide,6000);}
function onCard(){var st=ONL.st;if(!st||!st.res)return;var champ=st.champ&&byId(st,st.champ),r=lvRef(st.hist&&st.hist.length?st.hist[st.hist.length-1]:st.cfg)||lvRef(st.cfg)||{i:0},fin=st.phase==='final';
  var stats=fin?standings(st).slice(0,3).map(function(p){return [(p.pts||0)+' '+L2('puan','pts'),p.nick];}):st.res.filter(function(x){return x.time!=null;}).slice(0,3).map(function(x){return [x.time.toFixed(2),x.nick];});
  shareCard(cardCanvas({col:'255,150,70',lv:PK.load(r.i===CUS?toDef(r.E):LV[r.i]),kicker:'⚔ '+L2('ÇEVRİMİÇİ YARIŞ','ONLINE RACE')+' · '+(fin?L2('MAÇ SONUCU','MATCH RESULT'):L2('TUR ','ROUND ')+st.round),title:champ?'🏆 '+champ.nick:(st.res[0]&&st.res[0].time!=null?st.res[0].nick+' '+L2('kazandı','won'):st.name),
    stats:stats,line:L2('Paket\'te yarışalım: odaya gel!','Race me in Paket: join the room!')}),'⚔ Paket · '+st.name,roomUrl(),'paket-yaris.png');}

/* ---- buttons */
function onlineAct(a,i){
  if(a==='race'||a==='online'){if(!rulesOk())rulesScreen();else onlineScreen();return true;}
  if(a==='onback'){onlLeaveRoom(true);if(ONL.browse){try{ONL.browse.close();}catch(e){}ONL.browse=null;}title();return true;}
  if(a==='onquick'){onQuick();return true;}
  if(a==='oncreate'){onNickSave();onCreateScreen(false);return true;}
  if(a==='onopen'){onHost(onReadForm());return true;}
  if(a==='onedit'){onCreateScreen(true);return true;}
  if(a==='onsave'){var f=onReadForm(),st=ONL.st;if(st&&ONL.role==='host'&&st.phase!=='race'){var lock=midMatch(st),old=st.cfg;
      st.cfg=f.cfg;if(lock){st.cfg.rounds=old.rounds;st.cfg.mode=old.mode;}
      if(pickOf(st.cfg)==='vote'){if(!st.vote)st.vote=makeVote(st);}else st.vote=null;
      st.players.forEach(function(p){if(!p.host)p.ready=false;});hostPush();}roomScreen();return true;}
  if(a==='onroom'){roomScreen();return true;}
  if(a==='onjoin'){onJoin(i);return true;}
  if(a==='oncode'){var c=$('.pk-oncode');onJoin(c&&c.value);return true;}
  if(a==='onready'){var me=ONL.st&&byId(ONL.st,ONL.me);onSend('ready',{on:!(me&&me.ready)});return true;}
  if(a==='onvote'){onSend('vote',{k:+i});return true;}
  if(a==='onstart'){hostStart();return true;}
  if(a==='onkick'){pmClose();var s=ONL.st;if(ONL.role==='host'&&s&&i!==ONL.me){s.ban=(s.ban||[]).concat([i]);removeP(s,i);pubH({t:'kick',to:i});hostPush();endCheck(s);}return true;}
  if(a==='onpromote'){pmClose();if(ONL.role==='host'&&ONL.st&&handOver(i,false)){demoteToGuest();roomScreen();flash(L2('Oda devredildi','Room handed over'),'👑');}return true;}
  if(a==='onleave'){onlLeaveRoom();onlineScreen();return true;}
  if(a==='onpm'){pmSheet(i);return true;}
  if(a==='onpmx'){pmClose();return true;}
  if(a==='onmute'){pmClose();muteToggle(i);return true;}
  if(a==='onreport'){pmClose();report(i);return true;}
  if(a==='onrules'){SV.onRules=1;save();var pf=ONL.pend;ONL.pend=null;if(pf)pf();else onlineScreen();return true;}
  if(a==='onemo'){if(EMOS.indexOf(i)>=0){onSend('emo',{e:i});if(ONL.role!=='host')flash(L2('Gönderildi ','Sent ')+i,i);}return true;}
  if(a==='onff'){offerHide();if(G&&G.race){var round=G.race;ONL.fin=null;ONL.gaveUp=round;ONL.resT=Date.now();onSend('ff',{round:round});G.race=0;G=null;liveScreen();}return true;}
  if(a==='oncopy'){copyText(roomUrl());return true;}
  if(a==='racecopy'){copyText(roomUrl());return true;}
  if(a==='oncard'){onCard();return true;}
  return false;}
try{window.__pkONL=function(){return ONL;};}catch(e){}

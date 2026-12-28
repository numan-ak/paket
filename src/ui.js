/* Paket: overlay, rendering, input, menus. Opened with window.Paket.open() */
(function(){
var SFXBASE=window.PAKET_URL?'./assets/':(/github\.io$/.test(location.hostname)||/^localhost|^127\./.test(location.hostname)?'/':'https://numan-ak.github.io/')+'assets/',LV=PK_LEVELS,PAR=PK_PAR,CELL=40,GW=PK.W*CELL,GH=PK.H*CELL,STEP=1/120;
var tr=function(){return (window.lang?window.lang():(document.documentElement.lang||'tr'))!=='en';};
function L2(a,b){return tr()?a:b;}
/* Turkish capitals: i → İ (String.toUpperCase gives a dotless I) */
function upTR(t){return (tr()?t.replace(/i/g,'İ'):t).toUpperCase();}
var DLY=99,DAILY=null;
/* set by the standalone page (numan-ak.github.io/paket/): the game owns the whole page there */
var STANDALONE_URL=window.PAKET_URL||null;
/* app-store builds set PAKET_APP and a PaketNative(event,data) hook: haptics, Game Center, native share */
var APP=!!window.PAKET_APP;function NAT(e,d){try{if(window.PaketNative)window.PaketNative(e,d||{});}catch(x){}}
function DEF(i){return i===DLY?DAILY:i===CUS?CUSTOM:LV[i];}
function tagOf(i){return i===DLY?'☀':i===CUS?'✎':String(i+1).padStart(2,'0');}
function nm(i){return DEF(i).name[tr()?0:1];}
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var SFX=function(n,a){try{if(window.sfx&&window.sfx[n])window.sfx[n](a);}catch(e){}};
var BUZ=function(p){try{if(window.fxBuzz)window.fxBuzz(p);}catch(e){}};
var EV=function(n){try{if(window.gcEvent)window.gcEvent('oyun/'+n);}catch(e){}};
/* play telemetry, counted by GoatCounter as event paths: no personal data, no ids, nothing stored server-side
   beyond a counter per path. Death spots are capped per level per visit so one stuck player can't flood the counts. */
var TEL={play:0,far:0,spots:{},sent:0};
function tbin(s){return s<30?'0-30sn':s<60?'30-60sn':s<180?'1-3dk':s<600?'3-10dk':s<1800?'10-30dk':'30dk+';}
try{addEventListener('pagehide',function(){telEnd();});document.addEventListener('visibilitychange',function(){if(document.hidden)telEnd();else if(TEL.sent){TEL={play:0,far:G&&G.i<LV.length?G.i+1:0,spots:TEL.spots,sent:0};}});}catch(e){}
function telEnd(){if(TEL.sent||TEL.play<5)return;TEL.sent=1;leaving();EV('oturum/sure/'+tbin(TEL.play));EV('oturum/en-uzak/'+TEL.far);EV('oturum/cihaz/'+(touch?'dokunmatik':'klavye'));}
/* ---------- saved progress ---------- */
/* a phone may keep an old copy of the game open for days: when it comes back to the front, look for a newer game.js
   and reload at the next safe moment (not in the middle of a level or an edit) */
var MYV=+((document.currentScript&&/[?&]v=(\d+)/.exec(document.currentScript.src))||[0,0])[1],UPD=false;
function checkUpdate(){if(!MYV||!STANDALONE_URL||APP||!window.fetch)return;fetch(location.pathname+'?u='+Date.now(),{cache:'no-store'}).then(function(r){return r.text();}).then(function(t){var m=/game\.js\?v=(\d+)/.exec(t);
  if(m&&+m[1]>MYV){UPD=true;if(!G&&!EDIT&&(!scr||scr==='title'))location.reload();}}).catch(function(){});}
try{document.addEventListener('visibilitychange',function(){if(!document.hidden)checkUpdate();});setTimeout(checkUpdate,4000);}catch(e){}
var KEY='paket.v5',SV;
/* v4 saves are kept: stars and times move to the same level by name, since the order changed when the game grew to 40 */
var V4ORDER=['Packet loss','Port scan','Turnstile','Handshake','Cage','Pillars','Firewall','Traffic','Zero-day','Port knocking','Laser grid','Crossfire','Wave','Radar','Vault','Snake','Orbit','Cipher','Tunnel','Clock','Privilege','Spiral','Blackout','Mirror','Root'];
/* level order history inside paket.v5: saves record which order their indices refer to, so a reorder moves stars by name */
var ORDV=3,ORDERS={2:['Handshake','Turnstile','Port scan','Laser maze','Relay','Laser grid','Wave','Cage','Firewall','Packet loss','Zero-day','Traffic','Port knocking','Pillars','Orbit','Gears','Clock tower','Crossfire','Symmetry','Black hole','Snake','Gatekeeper','Clock','Radar','Cipher','Meltdown','Spiral','Tunnel','Vault','Conveyor','Lockdown','Static','Root','Privilege','Blackout','Mirror','Shadow cipher','Echo','Kernel panic','Doomsday'],1:['Handshake','Port scan','Turnstile','Laser grid','Laser maze','Firewall','Relay','Wave','Cage','Packet loss','Zero-day','Port knocking','Traffic','Pillars','Orbit','Gears','Clock tower','Crossfire','Symmetry','Black hole','Snake','Gatekeeper','Clock','Radar','Cipher','Meltdown','Spiral','Tunnel','Vault','Conveyor','Lockdown','Static','Root','Privilege','Blackout','Mirror','Shadow cipher','Echo','Kernel panic','Doomsday']};
function reorder(sv){var v=sv.ordv||1;if(v===ORDV)return false;var old=ORDERS[v];if(!old){sv.ordv=ORDV;return true;}
  var best={},far=-1;Object.keys(sv.best||{}).forEach(function(k){var nm=old[+k];for(var i=0;i<LV.length;i++)if(LV[i].name[1]===nm){best[i]=sv.best[k];if(i>far)far=i;}});
  sv.best=best;sv.open=Math.max(sv.open||1,Math.min(LV.length,far+2));sv.ordv=ORDV;return true;}
function migrate(){var o;try{o=JSON.parse(localStorage.getItem('paket.v4')||'');}catch(e){o=null;}if(!o||!o.best)return null;
  var best={},far=-1;Object.keys(o.best).forEach(function(k){var nm=V4ORDER[+k];if(!nm)return;for(var i=0;i<LV.length;i++)if(LV[i].name[1]===nm){best[i]=o.best[k];if(i>far)far=i;}});
  o.best=best;o.open=Math.max(1,Math.min(LV.length,far+2));o.acts={};o.parHit=0;return o;}
/* eight acts: colour theme and the mechanic each one introduces */
var ACT=[{c:'46,245,154',f:['#081a13','#0b2219'],n:['DMZ','DMZ'],m:['Tarayıcılar, yörüngeler, kontrol noktaları. Isınma bitti.','Scanners, orbits and checkpoints. The warm-up is over.']},
 {c:'63,210,255',f:['#071722','#0a1d2b'],n:['İç ağ','Internal network'],m:['Güvenlik kapıları açılıp kapanır. Kapanırken içinde kalırsan ezilirsin.','Security gates open and shut. Be inside one as it closes and you are crushed.']},
 {c:'255,181,71',f:['#1a1408','#221a0b'],n:['Veri merkezi','Data centre'],m:['Lazerler: yanıp sönenler kesikli çizgiyle uyarır, dönenler hiç durmaz.','Lasers: blinking ones warn with a dashed line, rotating ones never stop.']},
 {c:'120,170,255',f:['#0b1022','#10162c'],n:['Bulut','Cloud'],m:['Işınlanma pedleri odaları bağlar; numaralı anahtarlar sırayla alınır.','Teleport pads link the rooms; numbered keys are taken in order.']},
 {c:'181,140,255',f:['#140d22','#1a1230'],n:['Çekirdek','Kernel'],m:['Mekanikler artık birbirine karışıyor. Her bölüm tek bir fikir.','The mechanics start to mix. Every level is one idea.']},
 {c:'255,120,220',f:['#1c0a19','#250e21'],n:['Karanlık ağ','Darknet'],m:['Işıklar sık sık söner. Haritayı ölerek öğrenirsin.','The lights go out more often. You learn the map by dying.']},
 {c:'255,92,122',f:['#1a0a0e','#230e13'],n:['Root','Root'],m:['Hata payı yok. Ritmi ezberle, sonra güven.','No margin left. Learn the rhythm, then trust it.']},
 {c:'255,236,160',f:['#1a1708','#221e0b'],n:['Sıfır noktası','Ground zero'],m:['Son beş bölüm. Neredeyse imkânsız; neredeyse.','The last five. Nearly impossible; nearly.']}];
function actOf(i){return DEF(i).act||0;}
function tierOf(i){return actOf(i);}
var TIERS=ACT.map(function(a){return a.n;});
var touch=matchMedia('(pointer:coarse)').matches;
function load(){try{SV=JSON.parse(localStorage.getItem(KEY)||'')||null;}catch(e){SV=null;}if(SV&&SV.best&&reorder(SV))try{localStorage.setItem(KEY,JSON.stringify(SV));}catch(e){}
  if(!SV||!SV.best){SV=migrate()||{open:1,best:{},deaths:0,ordv:ORDV};SV.ordv=ORDV;if(SV.best&&Object.keys(SV.best).length)try{localStorage.setItem(KEY,JSON.stringify(SV));}catch(e){}}
  var site=!window.sfx||window.sfx.enabled();SV.opt=SV.opt||{sfx:site,mus:site,assist:false};SV.acts=SV.acts||{};SV.daily=SV.daily||{};SV.near=SV.near||0;if(!SV.badges){SV.badges={};badges(true);}AU.set('sfx',SV.opt.sfx);}
/* the best-run ghost was removed; tidy up what older versions stored */
function dropGhosts(){try{for(var i=localStorage.length-1;i>=0;i--){var k=localStorage.key(i);if(k&&k.indexOf('paket.ghost.')===0)localStorage.removeItem(k);}}catch(e){}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(SV));}catch(e){}}
function stars(i,t,d,assist){var s=1;if(d<=3)s=2;if(d===0&&t<=PAR[i]*1.6+1.5)s=3;return assist?Math.min(s,2):s;}
function fmt(t){var m=Math.floor(t/60),s=t-m*60;return (m?m+':'+(s<10?'0':''):'')+s.toFixed(2)+(m?'':' sn').replace(' sn',tr()?' sn':' s');}
/* ---------- styles ---------- */
var CSS='.pk{container:pk/size;position:fixed;inset:0;-webkit-text-size-adjust:100%;text-size-adjust:100%;z-index:9000;background:#020604;color:#cfeee0;font:14px/1.5 "JetBrains Mono",ui-monospace,monospace;display:flex;flex-direction:column;touch-action:none;overscroll-behavior:contain;-webkit-user-select:none;user-select:none;opacity:0;transition:opacity .25s}'
+'.pk.pk-land{inset:auto;top:0;transform-origin:0 0;transform:rotate(90deg)}'
+'.pk{--sat:env(safe-area-inset-top,0px);--sar:env(safe-area-inset-right,0px);--sab:env(safe-area-inset-bottom,0px);--sal:env(safe-area-inset-left,0px)}.pk-scr{padding:max(16px,var(--sat)) max(16px,var(--sar)) max(16px,var(--sab)) max(16px,var(--sal))}.pk.pk-land .pk-scr{padding:16px max(16px,var(--sab)) 16px max(16px,var(--sat))}.pk.pk-land .pk-toast{top:10px}'
+'.pk.pk-land .pk-top{padding-top:8px;padding-left:max(14px,var(--sat));padding-right:max(14px,var(--sab))}.pk.pk-land .pk-ed{padding-left:max(10px,var(--sat));padding-right:max(10px,var(--sab));padding-bottom:8px}'
+'.pk.on{opacity:1}.pk *{box-sizing:border-box}'
+'.pk-top{display:flex;align-items:center;gap:10px;padding:10px 14px;padding-top:max(10px,var(--sat));border-bottom:1px solid rgba(46,245,154,.14);background:rgba(2,10,7,.9);flex-wrap:nowrap;min-height:52px}'
+'.pk-brand{font-weight:700;letter-spacing:.14em;color:#2ef59a;font-size:13px;white-space:nowrap}.pk-brand i{font-style:normal;color:#5f8f7a;letter-spacing:0;font-weight:500;margin-left:8px}'
+'.pk-stats{display:flex;gap:16px;margin-left:auto;font-size:12.5px;color:#8fb8a6;white-space:nowrap}.pk-stats b{color:#e8fff4;font-weight:600}.pk-stats .k b{color:#ffc65c}'
+'.pk-btn{appearance:none;border:1px solid rgba(46,245,154,.28);background:rgba(46,245,154,.06);color:#cfeee0;border-radius:10px;font:inherit;font-size:13px;padding:8px 14px;cursor:pointer;transition:background .15s,border-color .15s,transform .1s;min-height:38px}'
+'.pk-btn:hover{background:rgba(46,245,154,.14);border-color:rgba(46,245,154,.55)}.pk-btn:active{transform:scale(.97)}.pk-btn:focus-visible{outline:2px solid #2ef59a;outline-offset:2px}'
+'.pk-btn.pri{background:#2ef59a;color:#02150c;border-color:#2ef59a;font-weight:700}.pk-btn.pri:hover{background:#5dffb6}'
+'.pk-ic{width:38px;padding:0;display:inline-grid;place-items:center;font-size:15px}'
+'.pk-stage{flex:1;position:relative;overflow:hidden}.pk-top{position:absolute;left:0;right:0;top:0;z-index:5;border:0;background:linear-gradient(rgba(2,8,6,.85),rgba(2,8,6,0));padding-left:max(14px,var(--sal));padding-right:max(14px,var(--sar))}.pk-bot{display:none!important}'
+'.pk-cv{position:absolute;inset:0;width:100%;height:100%;display:block}'
+'.pk-bot{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 14px;padding-bottom:max(8px,var(--sab));font-size:12px;color:#6f9483;border-top:1px solid rgba(46,245,154,.1);min-height:38px}'
+'.pk-bot kbd{border:1px solid rgba(143,184,166,.35);border-radius:5px;padding:0 5px;font:inherit;font-size:11px;color:#b9dccb}'
+'.pk-scr{position:absolute;inset:0;display:grid;place-items:center;padding:max(20px,var(--sat)) max(20px,var(--sar)) max(20px,var(--sab)) max(20px,var(--sal));background:radial-gradient(ellipse at center,rgba(2,12,8,.82),rgba(1,5,3,.96));opacity:0;pointer-events:none;transition:opacity .25s}'
+'.pk-scr.on{opacity:1;pointer-events:auto;touch-action:pan-y}.pk-card{width:min(560px,100%);text-align:center;max-height:100%;overflow:auto}'
+'.pk-logo{font:800 clamp(46px,11vw,88px)/1 "Space Grotesk",system-ui,sans-serif;letter-spacing:-.03em;color:#e8fff4;text-shadow:0 0 30px rgba(46,245,154,.45),2px 0 rgba(255,59,92,.55),-2px 0 rgba(61,123,255,.45);margin:0}'
+'.pk-sub{color:#8fb8a6;margin:14px auto 24px;max-width:440px}.pk-acts{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}.pk-acts .pk-btn{min-width:140px;min-height:46px;font-size:14px}'
+'.pk-cred{margin-top:22px;font-size:11.5px;color:#4f7565}'
+'.pk-h{font:700 26px/1.2 "Space Grotesk",system-ui,sans-serif;color:#e8fff4;margin:0 0 6px}.pk-h small{display:block;font:500 12px/1.4 "JetBrains Mono",monospace;color:#2ef59a;letter-spacing:.14em;margin-bottom:6px}'
+'.pk-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:18px 0 20px}@container pk (max-width:520px){.pk-lv{min-height:62px;padding:8px 2px}.pk-lv span{display:none}.pk-lv b{font-size:17px}}'
+'.pk-lv{appearance:none;font:inherit;color:#cfeee0;border:1px solid rgba(46,245,154,.22);background:rgba(46,245,154,.05);border-radius:12px;padding:10px 6px 8px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px;min-height:74px;transition:background .15s,border-color .15s}'
+'.pk-lv:hover{background:rgba(46,245,154,.13);border-color:rgba(46,245,154,.55)}.pk-lv b{font:700 20px/1 "Space Grotesk",sans-serif;color:#e8fff4}.pk-lv span{font-size:10.5px;color:#8fb8a6;line-height:1.25;min-height:2.5em;display:flex;align-items:center}.pk-lv i{font-style:normal;color:#ffc65c;font-size:11px;letter-spacing:1px}'
+'.pk-lv[disabled]{opacity:.35;cursor:not-allowed}.pk-lv[disabled] b{color:#5f8f7a}'
+'.pk-res{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:18px 0 8px}.pk-res div{border:1px solid rgba(46,245,154,.18);border-radius:12px;padding:12px 6px;background:rgba(46,245,154,.04)}.pk-res b{display:block;font:700 22px/1.1 "Space Grotesk",sans-serif;color:#e8fff4}.pk-res span{font-size:11px;color:#8fb8a6}'
+'.pk-stars{font-size:30px;letter-spacing:6px;color:#ffc65c;margin:6px 0 2px;text-shadow:0 0 18px rgba(255,198,92,.45)}.pk-stars .off{color:#24382f;text-shadow:none}'
+'.pk-help{text-align:left;margin:16px 0 20px;display:grid;gap:10px}.pk-help div{display:flex;gap:12px;align-items:center;border:1px solid rgba(46,245,154,.14);border-radius:12px;padding:10px 12px;background:rgba(46,245,154,.03)}.pk-help svg{flex:0 0 auto}'
+'.pk-banner{position:absolute;left:50%;top:18%;transform:translate(-50%,-10px);text-align:center;pointer-events:none;opacity:0;transition:opacity .35s,transform .35s}.pk-banner.on{opacity:1;transform:translate(-50%,0)}'
+'.pk-banner small{display:block;color:#2ef59a;letter-spacing:.2em;font-size:12px}.pk-banner b{display:block;font:800 clamp(28px,6vw,46px)/1.1 "Space Grotesk",sans-serif;color:#fff;text-shadow:0 0 24px rgba(46,245,154,.5)}.pk-banner span{display:block;color:#a9d3c1;font-size:13px;margin-top:6px}'
+'.pk-joy{position:absolute;width:112px;height:112px;margin:-56px 0 0 -56px;border-radius:50%;border:1.5px solid rgba(46,245,154,.35);background:rgba(46,245,154,.05);pointer-events:none;opacity:0;transition:opacity .15s}.pk-joy.on{opacity:1}.pk-joy i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(46,245,154,.35);box-shadow:0 0 18px rgba(46,245,154,.4)}'
+'.pk-touchhint{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);font-size:12px;color:#8fb8a6;background:rgba(2,10,7,.8);border:1px solid rgba(46,245,154,.2);border-radius:99px;padding:6px 12px;pointer-events:none;transition:opacity .4s;opacity:0;white-space:nowrap}'
+'.pk-ic.fs svg{width:16px;height:16px}'
+'.pk-opts{display:grid;gap:10px;margin:18px 0 20px;text-align:left}.pk-opt{display:flex;align-items:center;justify-content:space-between;gap:14px;border:1px solid rgba(46,245,154,.16);border-radius:12px;padding:12px 14px;background:rgba(46,245,154,.03);cursor:pointer;font:inherit;color:inherit;width:100%;text-align:left}'
+'.pk-opt:hover{border-color:rgba(46,245,154,.45)}.pk-opt b{display:block;color:#e8fff4;font-weight:600;font-size:13.5px}.pk-opt small{display:block;color:#7fa596;font-size:11.5px;margin-top:2px}'
+'.pk-sw{flex:0 0 auto;width:44px;height:26px;border-radius:99px;background:#163126;position:relative;transition:background .2s}.pk-sw:after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#7fa596;transition:transform .2s,background .2s}'
+'.pk-opt[aria-checked="true"] .pk-sw{background:#2ef59a}.pk-opt[aria-checked="true"] .pk-sw:after{transform:translateX(18px);background:#02150c}'
+'.pk-seg{flex:0 0 auto;display:flex;border:1px solid rgba(46,245,154,.3);border-radius:9px;overflow:hidden}.pk-seg span{padding:6px 10px;font-size:12px;color:#8fb8a6}.pk-seg span.on{background:#2ef59a;color:#02150c;font-weight:700}'
+'.pk-tier{display:flex;align-items:center;gap:10px;margin:14px 0 8px;font-size:11px;letter-spacing:.16em;color:#7fa596;text-transform:uppercase}.pk-tier:after{content:"";flex:1;height:1px;background:rgba(46,245,154,.15)}.pk-tier i{font-style:normal;width:8px;height:8px;border-radius:50%}'
+'.pk-grid{grid-template-columns:repeat(5,1fr)!important;margin:0!important}.pk-sel{margin:6px 0 18px}.pk-selbar{position:sticky;top:0;z-index:3;display:flex;justify-content:flex-start;margin:0 0 6px;pointer-events:none}.pk-selbar .pk-back{pointer-events:auto;width:auto;min-width:0;padding:8px 14px;font-size:13px;background:rgba(3,16,10,.88);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}'
+'.pk-near{position:absolute;pointer-events:none;font-size:11px;font-weight:700;color:#ffd27a;letter-spacing:.08em;text-shadow:0 0 10px rgba(255,180,60,.6);transform:translate(-50%,-100%);animation:pkn .7s ease-out forwards}@keyframes pkn{from{opacity:1;margin-top:0}to{opacity:0;margin-top:-26px}}'
+'.pk-stars span.pop{display:inline-block;animation:pks .35s cubic-bezier(.2,1.6,.4,1)}@keyframes pks{from{transform:scale(.2);opacity:0}to{transform:scale(1);opacity:1}}'
+'.pk:fullscreen{background:#020604}'
+'@container pk (max-height:520px){.pk-top{position:absolute;left:0;right:0;top:0;z-index:5;min-height:0;padding:6px max(10px,var(--sar)) 6px max(10px,var(--sal));background:linear-gradient(rgba(2,8,6,.85),rgba(2,8,6,0));border:0}.pk-top .pk-btn{min-height:32px}.pk-top .pk-ic{width:34px}.pk-bot{display:none}.pk-banner{top:14%}.pk-brand{display:none}}'
+'.pk-act{width:min(520px,100%);text-align:center}.pk-act .n{font:800 clamp(34px,8vw,58px)/1.05 "Space Grotesk",sans-serif;margin:6px 0 10px}.pk-act .k{letter-spacing:.24em;font-size:12px}'
+'.pk-stats .tot b{color:#ff9aac}.pk-stats .rx[hidden]{display:none}'
+'.pk-edinfo{display:none;margin-left:auto;gap:12px;font-size:12px;color:#8fb8a6;white-space:nowrap}.pk-edinfo b{color:#e8fff4;font-weight:600}.pk-edinfo .full b{color:#ff9aac}.pk-editing .pk-edinfo{display:flex}'
+'.pk-eda .pk-btn.pk-un{min-width:40px;padding:4px 10px;font-size:16px}'
+'@container pk (max-width:640px){.pk-brand i,.pk-bot .kb{display:none}.pk-stats{gap:10px;font-size:12px}.pk-top{gap:8px;padding:8px 10px}}'
+'.pk-daily{display:flex;align-items:center;gap:12px;width:min(420px,100%);margin:12px auto 10px;appearance:none;font:inherit;text-align:left;color:#ffe6b0;border:1px solid rgba(255,198,92,.4);background:linear-gradient(90deg,rgba(255,198,92,.12),rgba(255,198,92,.03));border-radius:12px;padding:10px 14px;cursor:pointer;min-height:52px}'
+'.pk-daily:hover{border-color:rgba(255,198,92,.75);background:rgba(255,198,92,.16)}.pk-daily:focus-visible{outline:2px solid #ffc65c;outline-offset:2px}.pk-daily .sun{font-size:22px}.pk-daily b{display:block;font-size:14px}.pk-daily small{display:block;color:#c9a96a;font-size:11.5px;margin-top:2px}.pk-daily .stk{margin-left:auto;font-weight:700;color:#ffb45c;white-space:nowrap}'
+'.pk.pk-demo .pk-scr{background:radial-gradient(ellipse 60% 70% at center,rgba(2,10,7,.9),rgba(1,5,3,.45))}'
+'@container pk (max-height:520px){.pk-scr[data-s="title"] .pk-sub{display:none}.pk-daily{margin:8px auto}.pk-cred{margin-top:10px}}'
+'.pk-acts.sm .pk-btn{min-height:40px;min-width:120px;font-size:13px}'
+'.pk-inst{position:absolute;left:50%;bottom:max(16px,var(--sab));transform:translate(-50%,130%);width:min(440px,calc(100% - 32px));padding:14px 16px;border-radius:14px;background:rgba(6,22,15,.97);border:1px solid rgba(46,245,154,.45);box-shadow:0 14px 40px rgba(0,0,0,.55),0 0 26px rgba(46,245,154,.15);z-index:10;transition:transform .4s cubic-bezier(.2,1.2,.4,1),opacity .25s;opacity:0;pointer-events:none;color:#cfe9dc;font-size:13px;line-height:1.45}.pk-inst.on{transform:translate(-50%,0);opacity:1;pointer-events:auto}.pk-inst b{color:#e8fff4}.pk-inst .r{display:flex;gap:12px;align-items:flex-start}.pk-inst .ic{flex:0 0 40px;width:40px;height:40px;border-radius:10px;object-fit:cover;background:#04110b;border:1px solid rgba(46,245,154,.4);display:grid;place-items:center;color:#2ef59a;font:700 18px ui-monospace,Menlo,monospace}.pk-inst .bt{display:flex;gap:8px;justify-content:flex-end;margin-top:12px}.pk-inst .pk-btn{min-height:0;padding:8px 14px;font-size:13px;width:auto}.pk-inst kbd{display:inline-block;padding:0 5px;border:1px solid rgba(207,233,220,.35);border-radius:4px;font:inherit;color:#e8fff4}.pk.pk-land .pk-inst{bottom:12px}.pk.pk-land .pk-offer{bottom:auto}.pk-cardimg{display:block;width:min(520px,100%);margin:6px auto 12px;border-radius:12px;border:1px solid rgba(46,245,154,.3);box-shadow:0 12px 30px rgba(0,0,0,.45)}.pk-nick{display:flex;align-items:center;justify-content:center;gap:10px;font-size:13px;color:#9fc7b4;margin:8px auto}.pk-nick input,.pk-nick select{font:inherit;color:#e8fff4;background:#04110b;border:1px solid rgba(46,245,154,.35);border-radius:8px;padding:8px 10px;min-width:180px}.pk-icos{display:inline-flex;gap:6px}.pk-gain{font-style:normal;font:700 12px ui-monospace,Menlo,monospace;color:#04110b;background:#ffc65c;border-radius:999px;padding:1px 7px;margin-left:6px}.pk-gain.z{background:rgba(207,233,220,.15);color:#8fb8a6}.pk-ot{max-width:460px;margin:6px auto;padding:7px 10px;border-radius:10px;border:1px solid rgba(255,150,70,.5);background:rgba(255,150,70,.08);color:#ffd2b0;font-size:12.5px}.pk-awards{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:460px;margin:6px auto}.pk-awards span{display:flex;flex-direction:column;align-items:center;min-width:96px;padding:6px 10px;border-radius:12px;border:1px solid rgba(255,198,92,.35);background:rgba(255,198,92,.07);color:#e8fff4;font-size:12.5px}.pk-awards i{font-style:normal;font-size:18px}.pk-awards b{font:600 10.5px ui-monospace,Menlo,monospace;color:#ffc65c;text-transform:uppercase;letter-spacing:.06em}.pk-awards small{color:#8fb8a6;font-size:11px}.pk-rk{font:700 12px ui-monospace,Menlo,monospace;color:#8fb8a6;width:14px;text-align:center}.pk-pts{font:700 15px ui-monospace,Menlo,monospace;color:#e8fff4;min-width:38px;text-align:right}.pk-pts small{font-size:10px;color:#8fb8a6;margin-left:1px}.pk-mv{font:700 11px ui-monospace,Menlo,monospace}.pk-mv.up{color:#2ef59a}.pk-mv.dn{color:#ff9aac}.pk-pl b small{font-weight:400;font-size:11px;color:#8fb8a6}.pk-pl b small.pk-mp{color:#ff9646;font-weight:600}.pk-pl.off{opacity:.55}.pk-pl.champ{border-color:#ffc65c;background:rgba(255,198,92,.08);box-shadow:0 0 0 1px rgba(255,198,92,.25) inset}.pk-x.pk-cr{font-size:12px;opacity:.55;filter:grayscale(1)}.pk-x.pk-cr:hover{opacity:1;filter:none}.pk-vote{max-width:460px;margin:6px auto}.pk-vote p{margin:0 0 4px}.pk-vote>div{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.pk-vo{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 6px;border-radius:10px;border:1px solid rgba(46,245,154,.22);background:rgba(46,245,154,.04);color:#e8fff4;cursor:pointer;font:inherit}.pk-vo b{font-size:12.5px;line-height:1.2}.pk-vo span{display:flex;gap:3px;min-height:8px}.pk-vo span i{width:8px;height:8px;border-radius:2px}.pk-vo.on{border-color:#2ef59a;background:rgba(46,245,154,.14)}.pk-hist{max-width:460px;margin:6px auto;overflow:auto}.pk-hist table{width:100%;border-collapse:collapse;font:12px ui-monospace,Menlo,monospace;color:#cfe9dc}.pk-hist th{color:#8fb8a6;font-weight:600;padding:2px 4px}.pk-hist td{padding:3px 4px;text-align:center;border-top:1px solid rgba(46,245,154,.1)}.pk-hist td:first-child{text-align:left;white-space:nowrap;max-width:120px;overflow:hidden;text-overflow:ellipsis}.pk-hist td i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px}.pk-hist tr.me td{color:#e8fff4}.pk-board{display:grid;gap:5px;max-width:460px;margin:8px auto;text-align:left}.pk-lrow{display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:10px;border:1px solid rgba(46,245,154,.18);background:rgba(46,245,154,.03)}.pk-lrow.me{border-color:rgba(46,245,154,.55)}.pk-lrow i{width:10px;height:10px;border-radius:3px;flex:0 0 10px}.pk-lrow b{flex:1;min-width:0;color:#e8fff4;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pk-lrow span{display:flex;align-items:center;gap:6px;font:12px ui-monospace,Menlo,monospace;color:#cfe9dc}.pk-lrow u{display:inline-block;width:54px;height:5px;border-radius:3px;background:linear-gradient(var(--c),var(--c)) 0/var(--w) 100% no-repeat,rgba(207,233,220,.15)}.pk-mpl{color:#ff9646!important}.pk-fmt{font-size:11.5px;max-width:420px;margin:6px auto}.pk-short .pk-hist,.pk-short .pk-awards small{display:none}.pk-chatf .pk-emos{margin:0;gap:3px}.pk-chatf .pk-emos button{font-size:15px;padding:3px 5px}.pk-scr.on[data-s=race]{background:radial-gradient(ellipse at 50% 30%,rgba(4,17,11,.9),rgba(2,8,5,.96))}@container pk (min-width:600px){.pk-oroom{max-width:880px}.pk-ocols{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:4px 14px;align-items:start}.pk-ocols .pk-plist,.pk-ocols .pk-podium,.pk-ocols .pk-chat,.pk-ocols .pk-vote,.pk-ocols .pk-hist,.pk-ocols .pk-awards,.pk-ocols .pk-ot{max-width:none;margin-left:0;margin-right:0}.pk-ocr{position:sticky;top:0}.pk-ocr .pk-onmsg{margin:2px 0 6px;color:#e8fff4}.pk-ocl .pk-emos{justify-content:flex-start}.pk-ocr .pk-oncfg{margin-top:6px}.pk-ocr .pk-chatlog{max-height:120px}.pk-short .pk-ocr .pk-chatlog{max-height:70px}}.pk-chat{max-width:460px;margin:6px auto;text-align:left}.pk-chatlog{max-height:92px;overflow:auto;padding:6px 8px;border-radius:10px;background:rgba(0,0,0,.25);border:1px solid rgba(46,245,154,.15);font-size:12.5px;line-height:1.4}.pk-chatlog p{margin:0 0 2px;color:#cfe9dc;word-break:break-word}.pk-chatlog p.me{opacity:.85}.pk-chatlog .pk-sub{margin:0;font-size:12px}.pk-chatf{display:flex;gap:6px;margin-top:6px}.pk-chatf input{flex:1;min-width:0;font:13px inherit;color:#e8fff4;background:#04110b;border:1px solid rgba(46,245,154,.3);border-radius:8px;padding:7px 10px}.pk-chatf .pk-btn{padding:7px 12px;min-height:0}.pk-short .pk-chatlog{max-height:58px}.pk-onl{max-width:600px}.pk-onbar{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;margin:6px 0}.pk-onbar .pk-nick{margin:0}.pk-onbar .pk-nick input{min-width:140px;width:150px}.pk-rooms{display:grid;gap:6px;margin:8px 0;max-height:46cqh;overflow:auto;text-align:left}.pk-room{display:flex;align-items:center;gap:10px;padding:8px 8px 8px 12px;border:1px solid rgba(46,245,154,.22);border-radius:12px;background:rgba(46,245,154,.04)}.pk-room.busy{opacity:.6}.pk-room-i{flex:1;min-width:0;display:flex;flex-direction:column}.pk-room-i b{color:#e8fff4;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pk-room-i span{font-size:11.5px;color:#8fb8a6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pk-room-n{font-size:11px;letter-spacing:2px;color:#2ef59a}.pk-room .pk-btn{padding:7px 14px;min-height:0}.pk-empty{opacity:.85}.pk-plist{display:grid;gap:5px;margin:8px auto;max-width:460px;text-align:left}.pk-pl{display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:10px;border:1px solid rgba(46,245,154,.18);background:rgba(46,245,154,.03)}.pk-pl.me{border-color:rgba(46,245,154,.55)}.pk-pl.empty{opacity:.45;border-style:dashed}.pk-pl i{width:10px;height:10px;border-radius:3px;flex:0 0 10px;background:rgba(207,233,220,.2)}.pk-pl b{flex:1;min-width:0;color:#e8fff4;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pk-wins{color:#ffc65c;letter-spacing:2px;font-size:13px}.pk-rdy{font:11px ui-monospace,Menlo,monospace;color:#8fb8a6;padding:2px 8px;border-radius:999px;border:1px solid rgba(207,233,220,.2)}.pk-rdy.on{color:#04110b;background:#2ef59a;border-color:#2ef59a}.pk-x{border:0;background:none;color:#ff9aac;cursor:pointer;font-size:14px;padding:2px 6px}.pk-lnk{border:0;background:none;color:#2ef59a;cursor:pointer;font:inherit;text-decoration:underline;padding:0 0 0 6px}.pk-chk input{min-width:0!important;width:auto;accent-color:#2ef59a}.pk-podium{list-style:none;margin:6px auto;padding:0;max-width:460px;display:grid;gap:4px;text-align:left}.pk-podium li{display:flex;align-items:center;gap:10px;padding:6px 10px;border-radius:10px;background:rgba(255,198,92,.06);border:1px solid rgba(255,198,92,.2)}.pk-podium li.me{border-color:rgba(255,198,92,.6)}.pk-podium .pl{width:26px;text-align:center}.pk-podium b{flex:1;color:#e8fff4}.pk-podium li span:last-child{font:12px ui-monospace,Menlo,monospace;color:#cfe9dc}.pk-rchip span{display:inline-flex;align-items:center;gap:4px;margin:0 6px}.pk-rchip i{width:8px;height:8px;border-radius:2px}.pk-rchip .t{color:#ffc65c}.pk-short .pk-rooms{max-height:34cqh}.pk-short .pk-pl{padding:4px 8px}.pk-short .pk-podium li{padding:3px 8px}.pk-short .pk-onbar{margin:3px 0;gap:6px}.pk-rchip{position:absolute;left:50%;top:max(10px,var(--sat));transform:translate(-50%,-150%);padding:6px 12px;border-radius:999px;background:rgba(40,18,6,.9);border:1px solid rgba(255,150,70,.55);color:#ffd2b0;font:600 12px ui-monospace,Menlo,monospace;white-space:nowrap;transition:transform .3s;z-index:6;pointer-events:none}.pk-rchip:not(.on){visibility:hidden;opacity:0}.pk-cred a{display:inline-block;padding:8px 2px;margin:-8px 0}.pk.pk-land:fullscreen .pk-scr{padding:max(16px,var(--sat)) max(16px,var(--sar)) max(16px,var(--sab)) max(16px,var(--sal))}.pk.pk-land:fullscreen .pk-top{padding-top:max(8px,var(--sat));padding-left:max(14px,var(--sal));padding-right:max(14px,var(--sar))}.pk.pk-land:fullscreen .pk-ed{padding-left:max(10px,var(--sal));padding-right:max(10px,var(--sar));padding-bottom:max(8px,var(--sab))}.pk-rchip.on{transform:translate(-50%,0)}.pk-rchip b{color:#ff9646}.pk-score{display:flex;align-items:center;justify-content:center;gap:12px;font:700 22px "Space Grotesk",system-ui,sans-serif}.pk-score span{font-size:15px;color:#cfe9dc;max-width:9em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pk-score b{font-size:34px;color:#e8fff4;min-width:1ch}.pk-score i{color:#5f8f79;font-style:normal}.pk-rconn{color:#8fb8a6;letter-spacing:0;text-transform:none;margin-left:6px}.pk-last{display:flex;align-items:center;gap:10px;justify-content:center;margin:8px auto;padding:8px 12px;border-radius:12px;max-width:480px;border:1px solid rgba(46,245,154,.35);background:rgba(46,245,154,.06)}.pk-last.l{border-color:rgba(255,150,70,.45);background:rgba(255,150,70,.06)}.pk-last b{color:#e8fff4}.pk-last span{font:12px ui-monospace,Menlo,monospace;color:#9fc7b4}.pk-rcfg .pk-nick{margin:6px auto}.pk-rcfg select{max-width:250px}.pk-emos{display:flex;gap:6px;justify-content:center;margin:6px 0}.pk-emos button{font-size:20px;line-height:1;padding:6px 8px;border-radius:10px;border:1px solid rgba(46,245,154,.2);background:rgba(46,245,154,.04);cursor:pointer}.pk-emos button:active{transform:scale(.92)}.pk-short .pk-score b{font-size:26px}.pk-short .pk-score span{font-size:13px}.pk-short .pk-last{margin:4px auto;padding:5px 10px}.pk-short .pk-emos button{font-size:17px;padding:4px 7px}.pk-linkbox{display:flex;gap:8px;max-width:460px;margin:8px auto}.pk-linkbox input{flex:1;min-width:0;font:13px ui-monospace,Menlo,monospace;color:#e8fff4;background:#04110b;border:1px solid rgba(46,245,154,.35);border-radius:8px;padding:8px 10px}.pk-linkbox .pk-btn{white-space:nowrap}.pk-btn.pk-ico{min-width:44px;padding-left:0;padding-right:0;font-size:18px}.pk-short .pk-scr{padding-top:max(8px,var(--sat));padding-bottom:max(8px,var(--sab))}.pk.pk-short.pk-land .pk-scr{padding-top:8px;padding-bottom:8px}.pk-short .pk-h{font-size:20px;margin:0 0 4px}.pk-short .pk-h small{font-size:10px;margin-bottom:2px}.pk-short .pk-res{margin:6px 0 4px;gap:6px}.pk-short .pk-res div{padding:5px 6px;border-radius:10px}.pk-short .pk-res b{font-size:17px}.pk-short .pk-res span{font-size:10px}.pk-short .pk-btn{padding:8px 14px;font-size:13px;min-height:38px}.pk-short .pk-btn.pk-ico{min-width:38px;font-size:16px}.pk-short .pk-acts{gap:6px}.pk-short .pk-sub{font-size:12px;line-height:1.4;margin:4px auto 8px}.pk-short .pk-stars{margin:2px 0;font-size:22px}.pk-short .pk-opts{gap:6px;margin:8px 0 10px}.pk-short .pk-opt{padding:7px 12px}.pk-short .pk-help{gap:6px;margin:8px 0 10px}.pk-short .pk-help div{padding:6px 10px}.pk-short .pk-cardimg{max-height:36cqh;width:auto;max-width:100%;margin:4px auto 6px}.pk-short .pk-nick{margin:4px auto;gap:8px}.pk-short .pk-nick input,.pk-short .pk-nick select{padding:6px 8px}.pk-short .pk-count{font-size:64px;margin:4px 0}.pk-card>.pk-acts:last-child{position:sticky;bottom:0;padding:10px 0 2px;z-index:2}.pk-card.pk-ovf>.pk-acts:last-child{background:linear-gradient(rgba(2,10,6,0),rgba(2,10,6,.96) 35%)}.pk-scron .pk-stats{opacity:0;transition:opacity .2s}.pk-mode{flex-wrap:wrap}.pk-nick.pk-mode input[type=radio]{min-width:0;width:auto;padding:0;margin:0;border:0;background:none;accent-color:#2ef59a}.pk-mode label{display:inline-flex;gap:6px;align-items:center;cursor:pointer;padding:6px 10px;border:1px solid rgba(46,245,154,.25);border-radius:8px}.pk-mode label:has(input:checked){border-color:#2ef59a;color:#e8fff4;background:rgba(46,245,154,.1)}.pk-btn[disabled]{opacity:.45;cursor:not-allowed}.pk-count{font:800 96px ui-monospace,Menlo,monospace;color:#ff9646;text-align:center;margin:10px 0;text-shadow:0 0 30px rgba(255,150,70,.5)}.pk-btn.pk-chal{border-color:rgba(255,150,70,.6);color:#ffd2b0}.pk-offer{top:max(54px,var(--sat));bottom:auto;transform:translate(-50%,-200%);width:auto;max-width:calc(100% - 24px);display:flex;align-items:center;gap:6px;padding:4px 4px 4px 12px;border-radius:999px;font-size:12px}.pk-offer.on{transform:translate(-50%,0)}.pk-offer .of-t{font-size:12px;font-weight:600;white-space:nowrap;margin-right:2px}.pk-offer .of-b{min-height:34px;font:600 12px/1 inherit;color:#e8fff4;background:rgba(46,245,154,.08);border:1px solid rgba(46,245,154,.35);border-radius:999px;padding:7px 10px;cursor:pointer;white-space:nowrap;touch-action:manipulation}.pk-offer .of-b.pri{background:#2ef59a;color:#04110b;border-color:#2ef59a}.pk-offer .of-x{min-width:34px;padding:7px 9px;background:none;border-color:transparent;color:#9fc7b4}.pk-toast{position:absolute;left:50%;top:max(14px,var(--sat));transform:translate(-50%,-140%);display:flex;align-items:center;gap:12px;padding:10px 18px 10px 14px;border-radius:12px;background:rgba(8,26,19,.96);border:1px solid rgba(255,198,92,.55);box-shadow:0 10px 30px rgba(0,0,0,.5),0 0 24px rgba(255,198,92,.2);z-index:9;transition:transform .35s cubic-bezier(.2,1.3,.4,1),opacity .2s,visibility 0s .35s;pointer-events:none;opacity:0;visibility:hidden}.pk-toast.on{transform:translate(-50%,0);opacity:1;visibility:visible;transition:transform .35s cubic-bezier(.2,1.3,.4,1),opacity .2s}.pk-toast i{font-style:normal;font-size:24px}.pk-toast small{display:block;font-size:10px;letter-spacing:.14em;color:#ffc65c}.pk-toast b{color:#fff;font-size:14px}'
+'.pk-bds{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:16px 0 20px}@container pk (max-width:520px){.pk-bds{grid-template-columns:repeat(2,1fr)}}.pk-bd{border:1px solid rgba(46,245,154,.14);border-radius:12px;padding:12px 8px;background:rgba(46,245,154,.03);opacity:.5;display:flex;flex-direction:column;align-items:center;gap:4px}'
+'.pk-bd.on{opacity:1;border-color:rgba(255,198,92,.5);background:rgba(255,198,92,.07)}.pk-bd i{font-style:normal;font-size:24px;line-height:1.2}.pk-bd b{font-size:13px;color:#e8fff4}.pk-bd span{font-size:11px;color:#8fb8a6;line-height:1.3}'
+'.pk-ed{position:absolute;left:0;right:0;bottom:0;z-index:6;display:none;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:8px max(10px,var(--sar)) max(8px,var(--sab)) max(10px,var(--sal));background:linear-gradient(rgba(2,8,6,0),rgba(2,8,6,.92) 30%)}'
+'.pk.pk-editing .pk-ed,.pk.pk-editing .pk-edmsg{display:flex}.pk-edt{display:flex;gap:4px;overflow-x:auto;max-width:100%;scrollbar-width:none}.pk-eda{display:flex;gap:6px;flex-wrap:wrap}.pk-eda .pk-btn{min-height:40px;padding:6px 12px}.pk-eda .pk-btn[disabled]{opacity:.35;cursor:not-allowed}'
+'.pk-tl{appearance:none;font:inherit;flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:58px;padding:6px 4px;border-radius:10px;border:1px solid rgba(46,245,154,.18);background:rgba(2,14,9,.8);color:#a9d3c1;cursor:pointer}.pk-tl i{font-style:normal;font-size:16px;line-height:1.1}.pk-tl span{font-size:10.5px}.pk-tl.on{border-color:#ffc65c;color:#ffe6b0;background:rgba(255,198,92,.14)}.pk-tl.tg.on{border-color:#b58cff;color:#e6d8ff;background:rgba(181,140,255,.16)}.pk-edt.more-r{-webkit-mask-image:linear-gradient(90deg,#000 82%,transparent);mask-image:linear-gradient(90deg,#000 82%,transparent)}.pk-edt.more-l{-webkit-mask-image:linear-gradient(90deg,transparent,#000 18%);mask-image:linear-gradient(90deg,transparent,#000 18%)}.pk-edt.more-l.more-r{-webkit-mask-image:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent);mask-image:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent)}.pk-tlsep{flex:0 0 1px;align-self:stretch;margin:4px 3px;background:rgba(46,245,154,.2)}'
+'.pk-edmsg{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(var(--edh,64px) + 8px);z-index:6;display:none;max-width:min(680px,94%);text-align:center;font-size:12.5px;color:#cfeee0;background:rgba(2,12,8,.88);border:1px solid rgba(46,245,154,.25);border-radius:99px;padding:6px 14px;pointer-events:none}.pk-edmsg.warn{border-color:rgba(255,92,122,.6);color:#ffc2cd}'
+'.pk.pk-cus .pk-stats .dd,.pk-cus .pk-stats .tot,.pk-cus .pk-stats .tm{display:none!important}.pk-editing .pk-stats,.pk.pk-editing .pk-pause{visibility:hidden!important}'
+'@container pk (max-height:520px){.pk-ed{flex-wrap:nowrap;padding-top:4px}.pk-tl{min-width:40px;padding:5px 4px}.pk-tl span{display:none}.pk-tl i{font-size:17px}.pk-eda{flex-wrap:nowrap}.pk-eda .pk-btn{min-height:36px;padding:4px 9px;font-size:12px;white-space:nowrap}.pk-edmsg{font-size:11.5px;padding:4px 12px}}'
+'@container pk (max-width:600px) and (min-height:521px){.pk-edt{width:100%}.pk-eda{width:100%;flex-wrap:nowrap}.pk-eda .pk-btn{flex:1;padding:6px 3px;font-size:12px;white-space:nowrap}}'
+'.pk-card.wide{width:min(720px,100%)}.pk-wsl{display:grid;gap:8px;margin-top:16px;text-align:left}.pk-wsr{display:grid;grid-template-columns:1fr auto;gap:2px 12px;align-items:center;border:1px solid rgba(46,245,154,.16);border-radius:12px;padding:10px 12px;background:rgba(2,14,9,.7)}'
+'.pk-wsr small{grid-column:1;color:#7fa596;font-size:11.5px}.pk-wsb{grid-column:2;grid-row:1/3;display:flex;gap:6px}.pk-wsb .pk-btn{min-height:36px;padding:6px 10px;font-size:12px}.pk-wsn{font:600 14px/1.3 inherit;font-family:inherit;color:#e8fff4;background:transparent;border:0;border-bottom:1px dashed rgba(46,245,154,.25);padding:2px 0;width:100%;min-width:0;-webkit-user-select:text;user-select:text}.pk-wsn:focus{outline:none;border-bottom-color:#2ef59a}'
+'@container pk (max-width:560px){.pk-wsr{grid-template-columns:1fr}.pk-wsb{grid-column:1;grid-row:auto;margin-top:6px}}'
+'.pk-hub{width:min(1000px,100%);display:grid;grid-template-columns:1.05fr 1fr;gap:clamp(20px,4vw,60px);align-items:center;max-height:100%;overflow:auto;padding:4px 2px}'
+'.pk-hl{text-align:left}.pk-hl .pk-logo{font-size:clamp(60px,9vw,118px)}.pk-tag{font:600 clamp(16px,1.8vw,20px)/1.3 "Space Grotesk",sans-serif;color:#2ef59a;margin:10px 0 0}.pk-hl .pk-sub{margin:10px 0 18px;max-width:440px}'
+'.pk-chips{display:flex;gap:8px;flex-wrap:wrap}.pk-chips span{border:1px solid rgba(46,245,154,.2);border-radius:99px;padding:5px 12px;font-size:12px;color:#8fb8a6;background:rgba(2,12,8,.6)}.pk-chips b{color:#e8fff4}'
+'.pk-hr{display:flex;flex-direction:column;gap:10px}.pk-hr .pk-daily{width:100%;margin:0}'
+'.pk-go{position:relative;overflow:hidden;appearance:none;font:inherit;text-align:left;border:1px solid rgba(var(--ac),.75);background:linear-gradient(100deg,rgba(var(--ac),.3),rgba(var(--ac),.07));border-radius:14px;padding:16px 64px 18px 18px;color:#fff;cursor:pointer;box-shadow:0 0 34px rgba(var(--ac),.16);transition:transform .12s,box-shadow .2s}'
+'.pk-go:hover{box-shadow:0 0 44px rgba(var(--ac),.32)}.pk-go:active{transform:scale(.985)}.pk-go:focus-visible{outline:2px solid rgb(var(--ac));outline-offset:3px}.pk-go small{display:block;font-size:11px;letter-spacing:.16em;color:rgb(var(--ac))}.pk-go b{display:block;font:700 clamp(18px,2.2vw,24px)/1.2 "Space Grotesk",sans-serif;margin-top:4px}'
+'.pk-go i{position:absolute;left:0;bottom:0;height:3px;background:rgb(var(--ac));box-shadow:0 0 12px rgb(var(--ac))}.pk-go .pl{position:absolute;right:16px;top:50%;transform:translateY(-50%);width:38px;height:38px;border-radius:50%;background:rgb(var(--ac));color:#02150c;display:grid;place-items:center;font-size:14px}'
+'.pk-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.pk-tile{appearance:none;font:inherit;color:#cfeee0;border:1px solid rgba(46,245,154,.2);background:rgba(2,14,9,.72);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;align-items:flex-start;gap:1px;cursor:pointer;min-height:64px;text-align:left;transition:border-color .15s,background .15s}'
+'.pk-tile:hover{border-color:rgba(46,245,154,.55);background:rgba(46,245,154,.1)}.pk-tile:focus-visible{outline:2px solid #2ef59a;outline-offset:2px}.pk-tile i{font-style:normal;font-size:16px;color:#2ef59a;line-height:1.2}.pk-tile b{font-size:13px;color:#e8fff4;font-weight:600}.pk-tile small{font-size:11px;color:#7fa596}.pk-tile.new i{color:#ffc65c}.pk-tile.new{border-color:rgba(255,198,92,.4)}'
+'.pk-hub .pk-cred{grid-column:1/-1;text-align:center;margin:0}.pk-hub .pk-cred a{color:#6fa08a}'
+'@container pk (max-aspect-ratio:1/1){.pk-hub{grid-template-columns:1fr;gap:18px}.pk-hl{text-align:center}.pk-hl .pk-sub{display:none}.pk-chips{justify-content:center}.pk-tiles{grid-template-columns:repeat(2,1fr)}}'
+'@container pk (max-height:520px){.pk-hl .pk-sub,.pk-hub .pk-cred,.pk-tile small{display:none}.pk-hl .pk-logo{font-size:60px}.pk-tag{margin-top:4px}.pk-go{padding:10px 58px 12px 14px}.pk-tile{min-height:44px;padding:7px 10px}.pk-hub{gap:12px 28px}.pk-hr{gap:8px}.pk-daily{min-height:44px;padding:6px 12px}}'
+'.pk.pk-demo .pk-scr{background:radial-gradient(ellipse 85% 85% at center,rgba(2,10,7,.9),rgba(1,5,3,.55))}'
+'@container pk (max-width:380px){.pk-stats .tm{display:none}}'
/* touch: the small room controls (hand over, remove, reactions, settings link) get a finger-sized hit area without making the rows taller */
+'@media (pointer:coarse){.pk-x{min-width:34px;min-height:34px;margin:-7px 0}.pk-emos button{min-width:38px;min-height:34px}.pk-chatf .pk-emos button{min-width:34px;min-height:34px}.pk-lnk{display:inline-block;padding:9px 6px;margin:-9px 0}}'
/* the host's player rows (rank, moves, points, ready, hand over, remove) must fit the left column of the room */
+'.pk-plist>*,.pk-board>*,.pk-podium>*{min-width:0}.pk-ocols .pk-pl{gap:6px}.pk-ocols .pk-pts{min-width:30px}@media (pointer:coarse){.pk-ocols .pk-x{min-width:30px}}'
+'.pk-mu,.pk-rp{font-size:12px;opacity:.5;filter:grayscale(1)}.pk-mu:hover,.pk-rp:hover,.pk-mu.on{opacity:1;filter:none}.pk-pl .pk-x+.pk-x{margin-left:-4px}'
+'.pk-psheet{position:absolute;inset:0;z-index:12;display:grid;place-items:center;background:rgba(1,6,4,.72);padding:max(16px,var(--sat)) max(16px,var(--sar)) max(16px,var(--sab)) max(16px,var(--sal))}.pk-pscard{display:flex;flex-direction:column;gap:8px;min-width:240px;max-width:320px;padding:16px;border-radius:14px;background:#06160f;border:1px solid rgba(46,245,154,.35);box-shadow:0 14px 40px rgba(0,0,0,.6)}.pk-pscard>b{color:#e8fff4;font-size:15px;margin-bottom:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pk-pscard .pk-btn{width:100%;justify-content:flex-start;text-align:left}.pk-pm{font-size:17px;line-height:1;letter-spacing:.05em}.pk-mut{font-size:11px;opacity:.8}'
+'.pk-rules{margin:12px 0 10px;padding-left:20px;text-align:left;color:#cfe9dc;font-size:13.5px;line-height:1.5}.pk-rules li{margin:5px 0}.pk-rlinks a{color:#2ef59a}.pk-chat.off{opacity:.7}.pk-legal a{color:#6fa08a;display:inline-block;padding:8px 2px;margin:-8px 0}';
/* ---------- state ---------- */
var root,cv,cx,dpr=1,scale=1,raf=0,running=false,scr=null;
var G=null; /* current run */
var DEMO=null; /* a level playing by itself behind the menus */
var scale=1;
var input={x:0,y:0},keys={},joy=null,gp=false;
var bg=null,hzSprite=null,keySprite=null;
function el(h){var d=document.createElement('div');d.innerHTML=h.trim();return d.firstChild;}
function $(s){return root.querySelector(s);}
function build(){
  if(!document.getElementById('pk-css')){var st=document.createElement('style');st.id='pk-css';st.textContent=CSS;document.head.appendChild(st);}
  root=el('<div class="pk" role="dialog" aria-modal="true" aria-label="Paket"><div class="pk-top">'
   +'<div class="pk-brand">PAKET<i></i></div>'
   +'<div class="pk-stats" aria-live="polite"><span class="k">🔑 <b class="pk-k">0/0</b></span><span class="dd" title="'+L2('bu bölümde ölüm','deaths this level')+'">✕ <b class="pk-d">0</b></span><span class="tot" title="'+L2('toplam ölüm','total deaths')+'">Σ <b class="pk-dt">0</b></span><span class="tm">⏱ <b class="pk-t">0.00</b></span><span class="rx" hidden title="'+L2('Rahat mod','Relaxed mode')+'">🐢</span></div><div class="pk-edinfo" aria-live="polite"></div>'
   +'<button class="pk-btn pk-ic pk-pause" type="button" aria-label="'+L2('Duraklat','Pause')+'">❚❚</button><button class="pk-btn pk-ic fs pk-fs" type="button" aria-label="'+L2('Tam ekran','Fullscreen')+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button><button class="pk-btn pk-ic pk-x" type="button" aria-label="'+L2('Kapat','Close')+'">✕</button></div>'
   +'<div class="pk-stage"><canvas class="pk-cv"></canvas><div class="pk-banner"><small></small><b></b><span></span></div><div class="pk-joy"><i></i></div><div class="pk-touchhint"></div><div class="pk-rchip" aria-live="polite"></div>'
   +'<div class="pk-scr" data-s="act"></div><div class="pk-scr" data-s="opts"></div><div class="pk-scr" data-s="title"></div><div class="pk-scr" data-s="select"></div><div class="pk-scr" data-s="help"></div><div class="pk-scr" data-s="pause"></div><div class="pk-scr" data-s="clear"></div><div class="pk-scr" data-s="done"></div><div class="pk-scr" data-s="badges"></div><div class="pk-scr" data-s="daily"></div><div class="pk-scr" data-s="ws"></div><div class="pk-scr" data-s="shared"></div><div class="pk-scr" data-s="fsh"></div><div class="pk-scr" data-s="share"></div><div class="pk-scr" data-s="chal"></div><div class="pk-scr" data-s="race"></div><div class="pk-edmsg"></div><div class="pk-ed"></div><div class="pk-toast" aria-live="polite"></div><div class="pk-inst" role="dialog" aria-label="'+L2('Ana ekrana ekle','Add to home screen')+'"></div><div class="pk-inst pk-offer" role="dialog" aria-label="'+L2('Yardım','Help')+'"></div></div>'
   +'<div class="pk-bot"><span class="pk-tip"></span><span class="kb"><kbd>←↑↓→</kbd>/<kbd>WASD</kbd> · <kbd>R</kbd> '+L2('yeniden','restart')+' · <kbd>Esc</kbd> '+L2('duraklat','pause')+'</span></div></div>');
  document.body.appendChild(root);cv=$('.pk-cv');cx=cv.getContext('2d');
  $('.pk-x').addEventListener('click',close);$('.pk-pause').addEventListener('click',function(){if(scr)return;pause();});$('.pk-fs').addEventListener('click',toggleFs);
  if(!fsOk()||touch||APP)$('.pk-fs').style.display='none';if(STANDALONE_URL&&!window.PAKET_EMBED)$('.pk-x').style.display='none';
  cv.addEventListener('pointerdown',edDown);cv.addEventListener('pointermove',edMove);addEventListener('pointerup',edUp);addEventListener('pointercancel',edUp);
  document.addEventListener('fullscreenchange',function(){setTimeout(fit,60);});document.addEventListener('webkitfullscreenchange',function(){setTimeout(fit,60);});
  root.addEventListener('click',function(e){var b=e.target.closest('[data-act]');if(!b)return;AU.play('ui');act(b.dataset.act,b.dataset.i);});

  sprites();
}
function sprites(){
  function mk(s,f){var c=document.createElement('canvas');c.width=c.height=s;f(c.getContext('2d'),s);return c;}
  hzSprite=mk(64,function(x,s){var g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'rgba(255,90,110,.55)');g.addColorStop(.35,'rgba(255,40,70,.22)');g.addColorStop(1,'rgba(255,0,40,0)');x.fillStyle=g;x.fillRect(0,0,s,s);});
  keySprite=mk(64,function(x,s){var g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'rgba(255,205,100,.6)');g.addColorStop(1,'rgba(255,170,40,0)');x.fillStyle=g;x.fillRect(0,0,s,s);});
}
/* ---------- camera ----------
   the canvas always fills the whole stage; the camera fits the part of the grid a level uses and
   shows the void beyond it, and on a tall phone screen a wide level is turned 90° */
var cam={cx:PK.W/2,cy:PK.H/2,k:1,rot:false};
function fit(){var st=$('.pk-stage'),r={width:st.clientWidth,height:st.clientHeight};dpr=Math.min(window.devicePixelRatio||1,2);
  cv.width=Math.max(2,Math.floor(r.width*dpr));cv.height=Math.max(2,Math.floor(r.height*dpr));
  var g0=G||DEMO;if(g0){var v=g0.view,rot=r.height>r.width*1.15&&v.w>v.h*1.1,LW=v.w*CELL,LH=v.h*CELL,SW=rot?LH:LW,SH=rot?LW:LH,pad=r.width<640||r.height<520?6:28,
    top=g0.demo&&!g0.edit?0:Math.min(60,$('.pk-top').offsetHeight||0),bot=g0.edit?($('.pk-ed').offsetHeight||0)+(r.height>520?($('.pk-edmsg').offsetHeight||0)+6:0):0;
    scale=Math.min((r.width-pad*2)/SW,(r.height-top-bot-pad*2)/SH);scale=Math.max(.15,Math.min(scale,2.4));g0.rot=rot;
    cam={cx:v.x0+v.w/2,cy:v.y0+v.h/2,k:scale*dpr,rot:rot,oy:(top-bot)*dpr/2};bgLayer();}
  draw();}
function camSet(c,sx,sy){var k=cam.k,W=cv.width,H=cv.height,oy=cam.oy||0;
  if(cam.rot)c.setTransform(0,k,-k,0,W/2+cam.cy*CELL*k+sx,H/2+oy-cam.cx*CELL*k+sy);
  else c.setTransform(k,0,0,k,W/2-cam.cx*CELL*k+sx,H/2+oy-cam.cy*CELL*k+sy);}
function toScreen(x,y){var k=cam.k/dpr,W=cv.width/dpr,H=cv.height/dpr,oy=(cam.oy||0)/dpr;
  return cam.rot?[W/2-(y-cam.cy)*CELL*k,H/2+oy+(x-cam.cx)*CELL*k]:[W/2+(x-cam.cx)*CELL*k,H/2+oy+(y-cam.cy)*CELL*k];}
/* static layer: floor, walls, zones and the void, drawn once per level and size */
function bgLayer(){var G0=G||DEMO,lv=G0.lv,th=ACT[actOf(G0.i)],c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;var x=c.getContext('2d');
  x.fillStyle='#010403';x.fillRect(0,0,c.width,c.height);camSet(x,0,0);
  var span=Math.ceil(Math.max(c.width,c.height)/cam.k/CELL)+2,i0=Math.floor(cam.cx-span),i1=Math.ceil(cam.cx+span),j0=Math.floor(cam.cy-span),j1=Math.ceil(cam.cy+span);
  function wall(i,j){return i<0||j<0||i>=PK.W||j>=PK.H||lv.m[j][i]==='#';}
  /* faint code texture on the void */
  x.font='10px "JetBrains Mono",monospace';x.fillStyle='rgba('+th.c+',.07)';
  for(var j=j0;j<=j1;j++)for(var i=i0;i<=i1;i++){if(!wall(i,j))continue;var rnd=mulberry((i*73856093)^(j*19349663)^(G0.i*83492791));for(var q=0;q<3;q++)if(rnd()<.32)x.fillText(rnd()<.5?'0':'1',i*CELL+6+q*11,j*CELL+14+((rnd()*20)|0));}
  for(j=0;j<PK.H;j++)for(i=0;i<PK.W;i++){if(lv.m[j][i]==='#')continue;x.fillStyle=th.f[(i+j)%2];x.fillRect(i*CELL,j*CELL,CELL,CELL);}
  lv.zones.forEach(function(z){var col=z.t==='E'?'255,198,92':'46,245,154';z.cells.forEach(function(p){x.fillStyle='rgba('+col+','+(z.t==='S'?.16:.2)+')';x.fillRect(p[0]*CELL,p[1]*CELL,CELL,CELL);
      x.strokeStyle='rgba('+col+',.10)';x.lineWidth=1;for(var s=-CELL;s<CELL;s+=8){x.beginPath();x.moveTo(p[0]*CELL+Math.max(0,s),p[1]*CELL+Math.max(0,-s));x.lineTo(p[0]*CELL+Math.min(CELL,s+CELL),p[1]*CELL+Math.min(CELL,CELL-s));x.stroke();}});});
  x.lineCap='square';
  [[6,'rgba('+th.c+',.08)'],[2.5,'rgba('+th.c+',.3)'],[1,'rgba(225,255,240,.5)']].forEach(function(st){x.strokeStyle=st[1];x.lineWidth=st[0];x.beginPath();
    for(var j=0;j<PK.H;j++)for(var i=0;i<PK.W;i++){if(lv.m[j][i]==='#')continue;
      if(PK.solid(lv,i,j-1)){x.moveTo(i*CELL,j*CELL);x.lineTo(i*CELL+CELL,j*CELL);}if(PK.solid(lv,i,j+1)){x.moveTo(i*CELL,j*CELL+CELL);x.lineTo(i*CELL+CELL,j*CELL+CELL);}
      if(PK.solid(lv,i-1,j)){x.moveTo(i*CELL,j*CELL);x.lineTo(i*CELL,j*CELL+CELL);}if(PK.solid(lv,i+1,j)){x.moveTo(i*CELL+CELL,j*CELL);x.lineTo(i*CELL+CELL,j*CELL+CELL);}}
    x.stroke();});
  bg=c;}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
/* ---------- run ---------- */
function actCard(i){var a=ACT[actOf(i)],s=$('[data-s="act"]');SV.acts[i]=1;save();AU.play('act');
  s.innerHTML='<div class="pk-card pk-act"><p class="k" style="color:rgb('+a.c+')">'+L2('PERDE ','ACT ')+(actOf(i)+1)+' / '+ACT.length+'</p><p class="n" style="color:#fff;text-shadow:0 0 30px rgba('+a.c+',.55)">'+esc(a.n[tr()?0:1])+'</p>'
   +'<p class="pk-sub">'+a.m[tr()?0:1]+'</p><div class="pk-acts"><button class="pk-btn pri" data-act="lvgo" data-i="'+i+'" type="button" style="background:rgb('+a.c+');border-color:rgb('+a.c+')">'+L2('Başla','Begin')+' →</button></div></div>';
  G=null;show('act');}
function frameOf(lv){var x0=PK.W,y0=PK.H,x1=0,y1=0;for(var j=0;j<PK.H;j++)for(var i=0;i<PK.W;i++)if(lv.m[j][i]!=='#'){x0=Math.min(x0,i);y0=Math.min(y0,j);x1=Math.max(x1,i);y1=Math.max(y1,j);}
  x0=Math.max(0,x0-1);y0=Math.max(0,y0-1);x1=Math.min(PK.W-1,x1+1);y1=Math.min(PK.H-1,y1+1);return {x0:x0,y0:y0,w:x1-x0+1,h:y1-y0+1};}
function startLevel(i,skipAct){if(!skipAct&&i%5===0&&!SV.acts[i]){actCard(i);return;}leaving();root.classList.toggle('pk-cus',i===CUS&&!!CUSTOM&&CUSTOM.from==='edit');var lv=PK.load(DEF(i));
  G={i:i,lv:lv,p:lv.start.spawn.slice(),spawn:lv.start.spawn.slice(),T:0,time:0,deaths:0,keys:lv.keys.map(function(){return 0;}),saved:lv.keys.map(function(){return 0;}),
     dead:0,parts:[],marks:[],trail:[],shake:0,flash:0,won:0,moved:false,banner:2.2,cp:lv.start.id,pop:[],view:frameOf(lv),rot:false,lzOn:{},drShut:{},tpT:-9,near:0,nearT:{},lockT:0,assist:!!SV.opt.assist,aUsed:!!SV.opt.assist,ghost:(i<LV.length&&SV.hintLv&&SV.hintLv[i]&&hasPath(i))?mkGhost(PK_PATH[i]):null,gT0:0,rec:[],recT:0,rivals:null,chal:null,race:0};
  DEMO=null;show(null);fit();hud();
  ghostSync(G);var b=$('.pk-banner');b.querySelector('small').textContent=(i===CUS?(CUSTOM.from==='shared'?L2('PAYLAŞILAN BÖLÜM','SHARED LEVEL'):L2('ATÖLYE','WORKSHOP')):i===DLY?L2('GÜNÜN PAKETİ · ','DAILY PACKET · ')+dateUp():L2('PERDE ','ACT ')+(actOf(i)+1)+' · '+upTR(ACT[actOf(i)].n[tr()?0:1])+' · '+String(i+1).padStart(2,'0')+'/'+LV.length)+(G.assist?' · '+L2('RAHAT MOD','RELAXED'):'');b.querySelector('small').style.color='rgb('+ACT[actOf(i)].c+')';b.querySelector('b').textContent=nm(i);b.querySelector('span').textContent=DEF(i).tip[tr()?0:1];b.classList.add('on');
  $('.pk-tip').textContent=DEF(i).tip[tr()?0:1];$('.pk-brand i').textContent=tagOf(i)+' · '+nm(i);
  var th=$('.pk-touchhint');th.textContent=L2('Parmağını ekranda sürükle: paket o yöne gider','Drag anywhere on screen to steer');th.style.opacity=touch&&i<2?1:0;
  EV(i===DLY?'gunluk/basla':i===CUS?'atolye/oyna':'bolum-'+(i+1));if(i<LV.length)TEL.far=Math.max(TEL.far,i+1);G.intro=reduce?0:.55;AU.tier(Math.min(3,actOf(i)));AU.play('start');AU.muffle(false);AU.music(SV.opt.mus);}
function leaving(){var g=G;if(g&&!g.left&&!g.won&&g.time>3){g.left=1;EV((g.i===DLY?'birakti/gunluk':g.i===CUS?'birakti/atolye':'birakti/'+(g.i+1)));
  if(g.i<LV.length){EV('birakti-olum/'+(g.i+1)+'/'+bucket(g.deaths));EV('birakti-sure/'+(g.i+1)+'/'+tbin(g.time));}}}
function hud(){if(!G)return;$('.pk-k').textContent=G.keys.filter(Boolean).length+'/'+G.keys.length;$('.pk-d').textContent=G.deaths;$('.pk-dt').textContent=SV.deaths;$('.pk-t').textContent=G.time.toFixed(2);$('.pk-stats .rx').hidden=!G.assist;}
function update(dt){var g=G;if(!g)return;g.T+=g.won||g.dead>0?dt:dt*(g.assist?.7:1);recTick(g);
  if(g.banner>0){g.banner-=dt;if(g.banner<=0)$('.pk-banner').classList.remove('on');}
  g.parts=g.parts.filter(function(q){q.t-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=.985;q.vy*=.985;return q.t>0;});
  g.pop=g.pop.filter(function(q){q.t-=dt;return q.t>0;});
  if(g.shake>0)g.shake=Math.max(0,g.shake-dt*3);if(g.flash>0)g.flash=Math.max(0,g.flash-dt*2.5);
  if(g.won)return;
  if(g.dead>0){g.dead-=dt;if(g.dead<=0)respawn();return;}
  var ix=input.x,iy=input.y,m=Math.hypot(ix,iy);if(m>1){ix/=m;iy/=m;}if(g.rot){var tq=ix;ix=iy;iy=-tq;}
  if(m>0.01){if(!g.moved){g.moved=true;$('.pk-touchhint').style.opacity=0;}}
  if(g.moved||g.T>0){g.time+=dt;if(g.i!==CUS)TEL.play+=dt;}
  var v=PK.SPEED*dt,prev=[g.p[0],g.p[1]];PK.move(g.lv,g.p,ix*v,iy*v,g.T);
  if(PK.teleport(g.lv,prev,g.p)){g.tpT=g.T;g.trail=[];g.pop.push({x:prev[0],y:prev[1],t:.45,tp:1},{x:g.p[0],y:g.p[1],t:.45,tp:1});AU.play('teleport');BUZ(18);}
  if(m>0.01){g.trail.push([g.p[0],g.p[1]]);if(g.trail.length>7)g.trail.shift();}else if(g.trail.length)g.trail.shift();
  var hitBy=PK.hit(g.lv,g.p[0],g.p[1],g.T);if(hitBy){die(hitBy);return;}
  cues(g);
  /* near miss: a scanner brushed past within a hair of the packet */
  if(!g.lv.zoneAt(g.p[0],g.p[1]))g.lv.hz.forEach(function(h,j){var q=PK.pos(h,g.T),dx=Math.max(Math.abs(q[0]-g.p[0])-PK.HALF,0),dy=Math.max(Math.abs(q[1]-g.p[1])-PK.HALF,0),gap=Math.sqrt(dx*dx+dy*dy)-PK.HR;
    if(gap>0&&gap<.1&&g.T-(g.nearT[j]||-9)>.8){g.nearT[j]=g.T;g.near++;SV.near=(SV.near||0)+1;AU.play('near',Math.max(-1,Math.min(1,(q[0]-g.p[0])*(g.rot?0:1)+(g.rot?-(q[1]-g.p[1]):0))));BUZ(6);nearText();}});
  var ki=PK.keyHere(g.lv,g.p[0],g.p[1],g.keys);
  if(ki>=0){g.keys[ki]=1;var n=g.keys.filter(Boolean).length,k=g.lv.keys[ki];g.pop.push({x:k[0],y:k[1],t:.5});AU.play('key',n);BUZ(15);if(n===g.keys.length&&n)setTimeout(function(){AU.play('allkeys');},140);hud();}
  else if(g.lv.ordered&&g.T-(g.wrongT||-9)>1){for(var w=0;w<g.lv.keys.length;w++){if(g.keys[w])continue;var kk=g.lv.keys[w];if(Math.hypot(kk[0]-g.p[0],kk[1]-g.p[1])<PK.KEY_R){g.wrongT=g.T;AU.play('lock');break;}}}
  var z=g.lv.zoneAt(g.p[0],g.p[1]);
  if(z&&z.t==='C'&&g.cp!==z.id){g.cp=z.id;g.spawn=z.spawn.slice();g.saved=g.keys.slice();AU.play('checkpoint');BUZ(12);g.pop.push({x:g.p[0],y:g.p[1],t:.6,cp:1});}
  if(z&&z.t==='E'){if(g.keys.every(Boolean))win();else if(g.T-g.lockT>1.2){g.lockT=g.T;AU.play('lock');}}}
/* sound cues: a laser powering up or a gate slamming near the packet */
function cues(g){var lv=g.lv,t=g.T;
  lv.lz.forEach(function(z,j){if(z.k!=='Z')return;var on=PK.laserSegs({lz:[z]},t,0).length>0;if(on&&!g.lzOn[j]){var mx=(z.a[0]+z.b[0])/2,my=(z.a[1]+z.b[1])/2;if(Math.hypot(mx-g.p[0],my-g.p[1])<6)AU.play('laser');}g.lzOn[j]=on;});
  lv.dr.forEach(function(d,j){var sh=!PK.doorOpen(d,t);if(sh&&g.drShut[j]===false&&Math.hypot(d.x+d.w/2-g.p[0],d.y+d.h/2-g.p[1])<5)AU.play('door');g.drShut[j]=sh;});}
function nearText(){floatText(L2('KIL PAYI','CLOSE!'));}
function floatText(txt,col){var g=G,q=toScreen(g.p[0],g.p[1]-PK.HALF-.15),e=document.createElement('div');e.className='pk-near';e.textContent=txt;if(col){e.style.color=col;e.style.textShadow='0 0 10px rgba(255,60,90,.6)';}e.style.left=q[0]+'px';e.style.top=q[1]+'px';$('.pk-stage').appendChild(e);setTimeout(function(){e.remove();},750);}
function die(cause){var g=G;g.deaths++;NAT('die',{cause:cause});if(g.i!==CUS){SV.deaths++;save();}
  if(g.i<LV.length){var sk=g.i,n0=TEL.spots[sk]||0;if(n0<12){TEL.spots[sk]=n0+1;EV('olum-yer/'+(g.i+1)+'/'+Math.floor(g.p[0])+'-'+Math.floor(g.p[1])+'/'+(cause==='laser'?'lazer':cause==='door'?'kapi':'tarayici'));}}g.cause=cause;g.dead=.75;g.trail=[];g.marks.push([g.p[0],g.p[1]]);if(g.marks.length>60)g.marks.shift();
  var n=reduce?8:26;for(var i=0;i<n;i++){var a=Math.random()*Math.PI*2,s=1.5+Math.random()*4.5;g.parts.push({x:g.p[0],y:g.p[1],vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:.55+Math.random()*.4,c:Math.random()<.5?'0':'1'});}
  floatText(cause==='laser'?L2('LAZER','LASERED'):cause==='door'?L2('EZİLDİN','CRUSHED'):L2('YAKALANDIN','CAUGHT'),'#ff7088');g.shake=reduce?0:(cause==='door'?1.4:1);g.flash=1;AU.play(cause==='laser'?'zap':cause==='door'?'crush':'die');AU.duck();BUZ([30,40,70]);hud();badges();offerMaybe(g);}
function respawn(){var g=G;g.p=g.spawn.slice();g.keys=g.saved.slice();ghostSync(g);AU.play('respawn');hud();}
/* ---------- hints: one at the start, one more for every three levels cleared. A hint shows the solver's route as a
   ghost packet running in step with the scanners; the level then counts as helped (at most 2 stars) until cleared. */
var GDT=.25/PK.SPEED;
function hintsAvail(){var c=0;for(var k in SV.best)if(+k<LV.length)c++;return Math.max(0,1+Math.floor(c/3)-(SV.hUsed||0));}
function hintNext(){var c=0;for(var k in SV.best)if(+k<LV.length)c++;return 3-c%3;}
function hasPath(i){return typeof PK_PATH!=='undefined'&&PK_PATH[i]&&PK_PATH[i][2];}
function mkGhost(pp){var x=pp[0],y=pp[1],xs=[x/4],ys=[y/4],s=pp[2];for(var i=0;i<s.length;i++){var c=s[i];
    if(c==='r')x++;else if(c==='l')x--;else if(c==='d')y++;else if(c==='u')y--;else if(c==='T'){var e=s.indexOf(';',i),q=s.slice(i+1,e).split('.');x=+q[0];y=+q[1];i=e;}
    xs.push(x/4);ys.push(y/4);}return {xs:xs,ys:ys};}
/* where the route is at time t (seconds since it started): between steps it moves in a straight line, like the solver */
function ghostAt(gh,t){var q=t/GDT,n=gh.xs.length-1;if(q<=0)return [gh.xs[0],gh.ys[0],1];if(q>=n)return [gh.xs[n],gh.ys[n],0];
  var i=Math.floor(q),f=q-i,x0=gh.xs[i],y0=gh.ys[i],x1=gh.xs[i+1],y1=gh.ys[i+1];if(Math.abs(x1-x0)+Math.abs(y1-y0)>.3)return [x1,y1,0];return [x0+(x1-x0)*f,y0+(y1-y0)*f,0];}
window.__pkGhostAt=ghostAt;
function ghostSync(g){if(g.ghost){var P=g.lv.P;g.gT0=Math.ceil((g.T+1.2)/P)*P;}}
function useHint(){var g=G;if(!g||g.chal||g.race||g.i>=LV.length||!hasPath(g.i))return;if(!(SV.hintLv&&SV.hintLv[g.i])){if(hintsAvail()<1){flash(L2(hintNext()+' bölüm daha geçince yeni ipucu hakkı gelir.','Clear '+hintNext()+' more level'+(hintNext()>1?'s':'')+' for a new hint.'),'💡');return;}
    SV.hUsed=(SV.hUsed||0)+1;SV.hintLv=SV.hintLv||{};SV.hintLv[g.i]=1;save();EV('ipucu/'+(g.i+1));}
  offerHide();startLevel(g.i,true);flash(L2('Hayaleti izle: tarayıcılarla aynı anda koşuyor.','Follow the ghost: it runs in step with the scanners.'),'💡');}
/* ---------- a stuck player is offered help: relaxed mode and/or a hint, again a little later if they say no */
var OFFER_AT=[8,20,40,70,110];
try{document.addEventListener('touchend',function(e){var b=e.target&&e.target.closest&&e.target.closest('.pk-offer [data-act]');if(!b)return;e.preventDefault();act(b.dataset.act,b.dataset.i);},{passive:false});}catch(e){}
function offerHide(){var b=$('.pk-offer');if(b)b.classList.remove('on');clearTimeout(offerHide.t);}
function offerMaybe(g){if(g.i===CUS||g.race||g.chal||OFFER_AT.indexOf(g.deaths)<0)return;var canA=!g.assist,canH=g.i<LV.length&&hasPath(g.i)&&!g.ghost&&hintsAvail()>0;if(!canA&&!canH)return;
  var n=hintsAvail(),b=$('.pk-offer');
  b.innerHTML='<b class="of-t">'+L2('Zorlandın mı?','Stuck?')+'</b>'+(canA?'<button class="of-b pri" type="button" data-act="offrelax" title="'+L2('Rahat mod: tarayıcılar %30 yavaş, en fazla 2★','Relaxed: scanners 30% slower, 2★ at most')+'">🐢 '+L2('Rahat','Relaxed')+'</button>':'')+(canH&&n?'<button class="of-b" type="button" data-act="hint" title="'+L2('İpucu: yolu bir hayalet gösterir, en fazla 2★','Hint: a ghost shows the way, 2★ at most')+'">💡 '+n+'</button>':'')+'<button class="of-b of-x" type="button" data-act="offno" aria-label="'+L2('Kapat','Close')+'">✕</button>';
  requestAnimationFrame(function(){b.classList.add('on');});clearTimeout(offerHide.t);offerHide.t=setTimeout(offerHide,12000);EV('teklif/'+(g.i===DLY?'gunluk':g.i+1)+'/'+g.deaths);}
function ghostDraw(c,x,y,col,al,s,label){var px=x*CELL,py=y*CELL;c.save();c.globalAlpha=al;c.fillStyle='rgba('+col+',.25)';c.strokeStyle='rgb('+col+')';c.lineWidth=2;
  c.fillRect(px-s,py-s,s*2,s*2);c.setLineDash([4,3]);c.strokeRect(px-s+1,py-s+1,s*2-2,s*2-2);c.setLineDash([]);
  if(label){c.globalAlpha=Math.min(1,al+.3);c.fillStyle='rgb('+col+')';c.font='600 '+Math.round(CELL*.32)+'px ui-monospace,Menlo,monospace';c.textAlign='center';c.fillText(label,px,py-s-6);}c.restore();}
function bucket(d){return d===0?'0':d<=3?'1-3':d<=10?'4-10':d<=30?'11-30':'30+';}
function burst(g){var th=ACT[actOf(g.i)],n=reduce?10:46;for(var k=0;k<n;k++){var a=Math.random()*Math.PI*2,sp=2+Math.random()*6;g.parts.push({x:g.p[0],y:g.p[1],vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,t:.7+Math.random()*.6,c:Math.random()<.5?'0':'1',col:th.c});}
  g.pop.push({x:g.p[0],y:g.p[1],t:.6,cp:1},{x:g.p[0],y:g.p[1],t:.5});}
function win(){var g=G;g.won=1;NAT('win',{i:g.i});if(!g.chal&&!g.race&&g.i<LV.length)LASTRUN=runOf(g);g.banner=0;$('.pk-banner').classList.remove('on');burst(g);if(g.chal||g.race){competeWin(g);return;}if(g.i===DLY){winDaily(g);return;}if(g.i===CUS){winCustom(g);return;}var i=g.i,st=stars(i,g.time,g.deaths,g.assist||g.aUsed||!!g.ghost),b=SV.best[i];
  var rec=!b||g.time<b.t;SV.best[i]={t:rec?+g.time.toFixed(2):b.t,d:b?Math.min(b.d,g.deaths):g.deaths,s:Math.max(st,b?b.s:0)};SV.open=Math.max(SV.open,Math.min(LV.length,i+2));save();
  if(SV.hintLv&&SV.hintLv[i]){delete SV.hintLv[i];}if(g.time<=PAR[i]&&!g.assist&&!g.aUsed&&!g.ghost)SV.parHit=1;EV('gecti-mod/'+(i+1)+'/'+(g.aUsed?'rahat':'normal'));save();AU.play('win');BUZ([20,40,20,40,60]);EV('gecti-'+(i+1));EV('olum/'+(i+1)+'/'+bucket(g.deaths));EV('gecti-sure/'+(i+1)+'/'+tbin(g.time));badges();
  setTimeout(function(){if(G!==g)return;if(i===LV.length-1){done();return;}
    var s=$('[data-s="clear"]');s.innerHTML='<div class="pk-card"><p class="pk-h"><small>'+L2('BÖLÜM ','LEVEL ')+String(i+1).padStart(2,'0')+L2(' GEÇİLDİ',' CLEARED')+'</small>'+esc(nm(i))+'</p>'
      +'<div class="pk-stars pk-reveal" aria-label="'+st+' / 3"><span class="off">★</span><span class="off">★</span><span class="off">★</span></div>'
      +'<div class="pk-res"><div><b>'+fmt(g.time)+'</b><span>'+L2('süre','time')+(rec&&b?' · '+L2('rekor','best'):'')+'</span></div><div><b>'+g.deaths+'</b><span>'+L2('ölüm','deaths')+'</span></div><div><b>'+fmt(PAR[i]*1.6+1.5)+'</b><span>'+L2('3★ hedef','3★ target')+'</span></div></div>'+(g.near?'<p class="pk-sub" style="margin:8px 0 0;color:#ffd27a">'+g.near+' '+L2('kıl payı kaçış','near misses')+'</p>':'')
      +'<p class="pk-sub" style="margin:10px auto 18px">'+(g.ghost?L2('İpucuyla geçtin; bu bölüm en fazla 2 yıldız verir. Hayaletsiz tekrar dene!','Cleared with a hint, so 2 stars at most. Try again without it!'):g.assist||g.aUsed?L2('Bu denemede rahat mod açıldığı için en fazla 2 yıldız alınır.','Relaxed mode was on during this run, so it caps at 2 stars.'):st<3?L2('3 yıldız için ölmeden ve hedef sürenin altında bitir.','For 3 stars: no deaths and under the target time.'):L2('Kusursuz geçiş.','Flawless run.'))+'</p>'
      +'<div class="pk-acts"><button class="pk-btn pri" data-act="next" type="button">'+L2('Sonraki bölüm →','Next level →')+'</button><button class="pk-btn pk-chal" data-act="chalmake" type="button">⚔ '+L2('Meydan oku','Challenge')+'</button><span class="pk-icos"><button class="pk-btn pk-ico" data-act="retry" type="button" title="'+L2('Tekrar dene','Retry')+'" aria-label="'+L2('Tekrar dene','Retry')+'">↻</button><button class="pk-btn pk-ico" data-act="select" type="button" title="'+L2('Bölümler','Levels')+'" aria-label="'+L2('Bölümler','Levels')+'">⌗</button><button class="pk-btn pk-ico" data-act="opts" type="button" title="'+L2('Ayarlar','Settings')+'" aria-label="'+L2('Ayarlar','Settings')+'">⚙</button></span></div></div>';
    show('clear');var sp=s.querySelectorAll('.pk-reveal span');for(var q=0;q<st;q++)(function(q){setTimeout(function(){if(scr!=='clear'||!sp[q].isConnected)return;sp[q].className='pop';AU.play('star',q);},280+q*260);})(q);},650);}
function starHtml(n){var h='';for(var k=1;k<=3;k++)h+=k<=n?'★':'<span class="off">★</span>';return h;}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function done(){var tt=0,dd=0,ss=0;LV.forEach(function(_,i){var b=SV.best[i];if(b){tt+=b.t;dd+=b.d;ss+=b.s;}});AU.play('win');EV('bitti');
  var s=$('[data-s="done"]');s.innerHTML='<div class="pk-card"><p class="pk-h"><small>ROOT@FIREWALL:~#</small>'+L2('Güvenlik duvarını geçtin.','You got through the firewall.')+'</p>'
   +'<div class="pk-stars">'+ss+' / '+LV.length*3+' ★</div>'
   +'<div class="pk-res"><div><b>'+fmt(tt)+'</b><span>'+L2('en iyi süreler toplamı','sum of best times')+'</span></div><div><b>'+dd+'</b><span>'+L2('en az ölüm toplamı','fewest deaths')+'</span></div><div><b>'+SV.deaths+'</b><span>'+L2('toplam ölüm','all-time deaths')+'</span></div></div>'
   +'<p class="pk-sub">'+L2('Yıldızların hepsini toplamak isteyen için bölümler açık.','Every level stays open if you want all the stars.')+'</p>'
   +'<div class="pk-acts"><button class="pk-btn pri" data-act="share" type="button">'+L2('Sonucu paylaş','Share result')+'</button><button class="pk-btn" data-act="select" type="button">⌗ '+L2('Bölümler','Levels')+'</button>'+(STANDALONE_URL&&!window.PAKET_EMBED?'<button class="pk-btn" data-act="title" type="button">⌂ '+L2('Ana menü','Main menu')+'</button>':'<button class="pk-btn" data-act="close" type="button">'+L2('Siteye dön','Back to site')+'</button>')+'</div></div>';
  show('done');}
/* ---------- daily packet ---------- */
function dateUp(){return dateStr().toLocaleUpperCase(tr()?'tr-TR':'en-GB');}
function dateStr(){var d=new Date();return d.toLocaleDateString(tr()?'tr-TR':'en-GB',{day:'numeric',month:'long'});}
function streak(){var dn=PKD.dayNo(),k=SV.daily[dn]?dn:dn-1,n=0;while(k>0&&SV.daily[k]){n++;k--;}return n;}
function dailyReady(def){def.act=(def.daily-1)%4;DAILY=def;startLevel(DLY,true);}
function startDaily(){var dn=Math.max(1,PKD.dayNo());if(DAILY&&DAILY.daily===dn){startLevel(DLY,true);return;}
  /* days the build already checked come straight from the table; later days are made and checked here */
  var n=typeof PK_DAILY!=='undefined'?PK_DAILY[dn-1]:0;
  if(n){var def=PKD.pick(dn,n);if(def){dailyReady(def);return;}}
  var s=$('[data-s="daily"]');
  s.innerHTML='<div class="pk-card"><p class="pk-h"><small>'+L2('GÜNÜN PAKETİ #','DAILY PACKET #')+dn+'</small>'+L2('Bölüm derleniyor…','Compiling the level…')+'</p><p class="pk-sub">'+L2('Bugünün bölümü üretiliyor ve çözücü geçilebildiğini kanıtlıyor.','Building today\'s level and letting the solver prove it can be beaten.')+'</p><p class="pk-sub pk-prog">0</p><div class="pk-acts"><button class="pk-btn" data-act="title" type="button">← '+L2('Geri','Back')+'</button></div></div>';
  show('daily');if(startDaily.busy===dn)return;startDaily.busy=dn;
  setTimeout(function(){PKD.make(dn,function(k){var p=s.querySelector('.pk-prog');if(p)p.textContent=k+' '+L2('aday denendi','candidates tried');},function(def){startDaily.busy=0;
    if(scr!=='daily'){if(def){def.act=(def.daily-1)%4;DAILY=def;}return;}if(def){dailyReady(def);return;}
    s.innerHTML='<div class="pk-card"><p class="pk-h"><small>'+L2('GÜNÜN PAKETİ','DAILY PACKET')+'</small>'+L2('Bugün bölüm üretilemedi','No level could be made today')+'</p><div class="pk-acts"><button class="pk-btn pri" data-act="title" type="button">← '+L2('Geri','Back')+'</button></div></div>';});},60);}
function winDaily(g){var dn=g.lv.def.daily,b=SV.daily[dn],first=!b;
  SV.daily[dn]={t:b?Math.min(b.t,+g.time.toFixed(2)):+g.time.toFixed(2),d:b?Math.min(b.d,g.deaths):g.deaths,f:b?b.f:{t:+g.time.toFixed(2),d:g.deaths,a:g.aUsed?1:0}};save();
  AU.play('win');BUZ([20,40,20,40,60]);if(first){EV('gunluk/bitti');EV('gunluk/olum/'+bucket(g.deaths));}badges();
  var stk=streak();
  setTimeout(function(){if(G!==g)return;var s=$('[data-s="clear"]'),r=SV.daily[dn];
    s.innerHTML='<div class="pk-card"><p class="pk-h"><small>'+L2('GÜNÜN PAKETİ #','DAILY PACKET #')+dn+' · '+dateUp()+'</small>'+L2('Bugünü geçtin','Today\'s packet is through')+'</p>'
     +'<div class="pk-res"><div><b>'+fmt(r.f.t)+'</b><span>'+L2('ilk geçiş','first clear')+'</span></div><div><b>'+r.f.d+'</b><span>'+L2('ölüm','deaths')+'</span></div><div><b>🔥 '+stk+'</b><span>'+L2('gün seri','day streak')+'</span></div></div>'
     +(r.t<r.f.t?'<p class="pk-sub" style="margin:8px 0 0">'+L2('En iyi süren: ','Your best: ')+fmt(r.t)+'</p>':'')
     +'<p class="pk-sub" style="margin:10px auto 18px">'+L2('Paylaşılan sonuç ilk denemendir. Yarın yeni bir bölüm gelir.','The shared result is your first clear. A new level arrives tomorrow.')+'</p>'
     +'<div class="pk-acts"><button class="pk-btn pri" data-act="dailycard" type="button">↗ '+L2('Sonucu paylaş','Share result')+'</button><button class="pk-btn" data-act="retry" type="button">'+L2('Tekrar oyna','Play again')+'</button><button class="pk-btn" data-act="title" type="button">⌂ '+L2('Ana menü','Main menu')+'</button></div></div>';
    show('clear');},650);}
function shareDaily(){var dn=PKD.dayNo(),r=SV.daily[dn];if(!r)return;var stk=streak(),sq=r.f.d===0?'🟩🟩🟩':r.f.d<=3?'🟩🟩⬛':'🟩⬛⬛';
  var txt=L2('Paket · Günün paketi #','Paket · Daily packet #')+dn+'\n'+sq+' '+fmt(r.f.t)+' · '+r.f.d+' '+L2('ölüm','deaths')+(r.f.a?' · '+L2('rahat mod','relaxed'):'')+(stk>1?' · 🔥 '+stk:'')+'\n'+(STANDALONE_URL||location.origin+'/paket/');
  if(navigator.share)navigator.share({text:txt}).catch(function(){});else if(navigator.clipboard)navigator.clipboard.writeText(txt).then(function(){if(window.toast)window.toast(L2('Panoya kopyalandı','Copied to clipboard'));});}
/* ---------- badges ---------- */
function idx(en){for(var i=0;i<LV.length;i++)if(LV[i].name[1]===en)return i;return -1;}
function cleared(i){return !!SV.best[i];}
function starsAll(){var t=0;LV.forEach(function(_,i){if(SV.best[i])t+=SV.best[i].s;});return t;}
var BADGES=[
 ['ilk','🩸','İlk düşüş','First fall','Bir tarayıcıya yakalan.','Get caught by a scanner.',function(){return SV.deaths>=1;}],
 ['dmz','🛡','DMZ aşıldı','Past the DMZ','Perde 1\'i bitir.','Finish act 1.',function(){return cleared(4);}],
 ['root','#','root@firewall','root@firewall','Son bölümü geç.','Clear the final level.',function(){return cleared(LV.length-1);}],
 ['temiz','✨','Temiz perde','Clean act','Bir perdenin beş bölümünü de ölmeden geç.','Clear all five levels of an act without dying.',function(){for(var a=0;a<LV.length/5;a++){var ok=true;for(var i=a*5;i<a*5+5;i++)if(!SV.best[i]||SV.best[i].d!==0)ok=false;if(ok)return true;}return false;}],
 ['karanlik','🌑','Gece görüşü','Night vision','Blackout\'u ölmeden geç.','Clear Blackout without dying.',function(){var i=idx('Blackout');return i>=0&&SV.best[i]&&SV.best[i].d===0;}],
 ['par','⚡','Çözücüden hızlı','Faster than the solver','Bir bölümü çözücünün süresinde ya da altında bitir.','Match or beat the solver\'s time on a level.',function(){return !!SV.parHit;}],
 ['kil','😮‍💨','Kıl payı','By a hair','Toplam 50 kıl payı kaçış.','50 near misses in total.',function(){return SV.near>=50;}],
 ['yuz','💀','Yüz kere düş','A hundred falls','Toplam 100 ölüm.','100 deaths in total.',function(){return SV.deaths>=100;}],
 ['bes','🪨','Pes etmeyen','Never quits','Toplam 500 ölüm.','500 deaths in total.',function(){return SV.deaths>=500;}],
 ['yildiz','★','Kusursuz','Flawless','Bütün yıldızları topla.','Collect every star.',function(){return starsAll()>=LV.length*3;}],
 ['gunluk','☀','Günaydın','Good morning','Bir günün paketini geç.','Clear a daily packet.',function(){return Object.keys(SV.daily).length>0;}],
 ['seri','🔥','Üç gün üst üste','Three in a row','Günün paketini 3 gün art arda geç.','Clear the daily packet 3 days running.',function(){return streak()>=3;}]];
function nBadges(){return BADGES.filter(function(b){return SV.badges[b[0]];}).length;}
var toastQ=[],toastOn=false;
function badges(silent){NAT('progress',{stars:starsAll(),max:LV.length*3,badges:Object.keys(SV.badges||{}).filter(function(k){return SV.badges[k];})});var got=[];BADGES.forEach(function(b){if(!SV.badges[b[0]]&&b[6]()){SV.badges[b[0]]=Date.now();got.push(b);}});
  if(!got.length)return;save();NAT('badges',{ids:got.map(function(b){return b[0];})});if(silent)return;got.forEach(function(b){toastQ.push(b);EV('rozet/'+b[0]);});if(!toastOn)nextToast();}
function nextToast(){var b=toastQ.shift(),t=root&&$('.pk-toast');if(!b||!t){toastOn=false;return;}toastOn=true;
  t.innerHTML='<i>'+b[1]+'</i><span><small>'+L2('YENİ ROZET','NEW BADGE')+'</small><b>'+esc(tr()?b[2]:b[3])+'</b></span>';t.classList.add('on');AU.play('allkeys');BUZ([12,30,12]);
  setTimeout(function(){t.classList.remove('on');setTimeout(nextToast,350);},2600);}
function badgeScreen(){var s=$('[data-s="badges"]'),h='';
  BADGES.forEach(function(b){var on=!!SV.badges[b[0]];h+='<div class="pk-bd'+(on?' on':'')+'"><i>'+(on?b[1]:'🔒')+'</i><b>'+esc(tr()?b[2]:b[3])+'</b><span>'+esc(tr()?b[4]:b[5])+'</span></div>';});
  s.innerHTML='<div class="pk-card"><p class="pk-h"><small>'+L2('ROZETLER','BADGES')+' · '+nBadges()+' / '+BADGES.length+'</small>'+L2('Başarımlar','Achievements')+'</p><div class="pk-bds">'+h+'</div><div class="pk-acts"><button class="pk-btn pri" data-act="title" type="button">← '+L2('Geri','Back')+'</button>'+(window.PAKET_GC?'<button class="pk-btn" data-act="gc" type="button">🎮 Game Center</button>':'')+'</div></div>';
  show('badges');}
/* ---------- menu backdrop ---------- */
function demo(){var pool=[];for(var i=0;i<Math.min(SV.open,LV.length);i++)if(!LV[i].dark)pool.push(i);var i2=pool[(Math.random()*pool.length)|0]||0,lv=PK.load(LV[i2]);
  DEMO={demo:1,i:i2,lv:lv,T:Math.random()*20,p:[-9,-9],keys:lv.keys.map(function(){return 0;}),marks:[],pop:[],parts:[],trail:[],dead:0,won:0,shake:0,flash:0,view:frameOf(lv),rot:false,tpT:-9};fit();}
/* ---------- workshop ----------
   players draw their own level on the 20×12 grid, the solver has to prove it can be beaten before it
   can be shared, and the whole level travels inside the link (#e=…), so no server is needed */
var CUS=98,CUSTOM=null,EDIT=null,SHARED=null,MAXHZ=30,MAXK=6;
function tools(){return [['wall','▦',L2('Duvar','Wall')],['floor','▢',L2('Zemin','Floor')],['S','S',L2('Başlangıç','Start')],['E','E',L2('Çıkış','Exit')],['C','⚑',L2('Kontrol','Checkpoint')],['k','◆',L2('Anahtar','Key')],
  ['L','●',L2('Tarayıcı','Scanner')],['P','⟳',L2('Döngü','Loop')],['O','◌',L2('Yörünge','Orbit')],['N','✳',L2('Çark','Spinner')],['Z','⚡',L2('Lazer','Laser')],['Y','✺',L2('Dönen lazer','Laser arm')],['D','▥',L2('Kapı','Door')],['T','⊚',L2('Işınlanma','Teleport')],['ph','⏲',L2('Zamanlama','Timing')],['rv','⇆',L2('Geri dönüş','Swing')],['x','⌫',L2('Sil','Erase')],
  ['ord','①',L2('Sıralı','Ordered'),1],['dark','◐',L2('Karanlık','Dark'),1],['clear','⌧',L2('Temizle','Clear'),2]];}
/* hazards that take two taps: what the second tap means */
var TWO={L:1,P:1,Z:1,O:1,N:1,Y:1,D:1,T:1},MAXTP=4;
function isKey(c){return c==='k'||(c>='1'&&c<='9');}
function keyCount(E){var n=0;E.m.forEach(function(r){r.forEach(function(c){if(isKey(c))n++;});});return n;}
/* ordered keys are stored as digits 1..n; keep them gap-free after any edit */
function renum(E){var d=[];E.m.forEach(function(r,y){r.forEach(function(c,x){if(c>='1'&&c<='9')d.push([+c,x,y]);});});d.sort(function(a,b){return a[0]-b[0];});d.forEach(function(q,i){E.m[q[2]][q[1]]=String(i+1);});}
function setOrd(E,on){var n=0;E.ord=on;if(on){E.m.forEach(function(r){r.forEach(function(c,x){if(c==='k')r[x]=String(++n);});});}else E.m.forEach(function(r){r.forEach(function(c,x){if(c>='1'&&c<='9')r[x]='k';});});}
function dist(a,b){return Math.hypot(b[0]-a[0],b[1]-a[1]);}
/* drop pads and doors that a wall has been painted over */
function tidy(E){E.tp=(E.tp||[]).filter(function(q){return E.m[q[1]][q[0]]!=='#'&&E.m[q[3]][q[2]]!=='#';});
  E.hz=E.hz.filter(function(z){if(z.k!=='D')return true;for(var y=Math.min(z.a[1],z.b[1]);y<=Math.max(z.a[1],z.b[1]);y++)for(var x=Math.min(z.a[0],z.b[0]);x<=Math.max(z.a[0],z.b[0]);x++)if(E.m[y][x]==='#')return false;return true;});
  if(E.ord)renum(E);}
function blankLevel(){var m=[],x,y;for(y=0;y<PK.H;y++){m.push([]);for(x=0;x<PK.W;x++)m[y].push(x===0||y===0||x===PK.W-1||y===PK.H-1?'#':'.');}
  for(y=4;y<=7;y++){m[y][1]=m[y][2]='S';m[y][17]=m[y][18]='E';}m[2][9]='k';m[9][10]='k';
  return {id:Date.now().toString(36),name:L2('Bölümüm ','My level ')+((SV.my||[]).length+1),sp:1,m:m,tp:[],dark:false,ord:false,hz:[{k:'L',a:[6,1],b:[6,10],ph:0},{k:'L',a:[13,1],b:[13,10],ph:.5},{k:'P',a:[8,4],b:[11,7],ph:0}],proof:null};}
function toDef(E,preview){var hz=E.hz.map(function(z){var a=z.a,b=z.b,dir=z.dir||(z.ph?-1:1),r=Math.max(1,Math.round(dist(a,b)*2)/2);
    if(z.k==='L')return PK.L(a[0],a[1],b[0],b[1],2.5,z.ph);
    if(z.k==='P')return PK.R(Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1]),5,z.ph,dir);
    if(z.k==='O'){var o=PK.O(a[0],a[1],r,5,z.ph,dir);if(z.rev)o.rev=1;return o;}
    if(z.k==='N'){var rs=[];for(var q=1;q<=Math.floor(r);q++)rs.push(q);return PK.SP(a[0],a[1],rs,5,z.ph,2,dir,z.rev?1:0);}
    if(z.k==='Y')return PK.RZ(a[0],a[1],r,5,z.ph,dir,1,z.rev?1:0);
    if(z.k==='D'){var x0=Math.min(a[0],b[0]),y0=Math.min(a[1],b[1]);return PK.D(x0,y0,Math.abs(b[0]-a[0])+1,Math.abs(b[1]-a[1])+1,5,0,.5,z.ph);}
    return PK.Z(a[0],a[1],b[0],b[1],2.5,0,.45,z.ph);});
  return {name:[E.name,E.name],tip:[L2('Atölye bölümü','Workshop level'),'Workshop level'],P:5,sp:E.sp,map:E.m.map(function(r){return r.join('');}),hz:hz,tp:(E.tp||[]).map(function(q){return q.slice();}),dark:!!E.dark&&!preview,act:1,custom:1};}
/* the link format: version~speed~run-length map~hazards~name, as url-safe base64 */
function encLevel(E){var m=E.m.map(function(r){return r.join('');}).join('').replace(/[1-9]/g,function(d){return 'abcdefghi'[d-1];}),r='',i=0;while(i<m.length){var c=m[i],n=1;while(m[i+n]===c)n++;r+=c+(n>1?n:'');i+=n;}
  var v2=(E.tp&&E.tp.length)||E.dark||E.ord||E.hz.some(function(z){return z.dir||z.rev||'LPZ'.indexOf(z.k)<0||(z.ph*4)%1;});
  var h=E.hz.map(function(z){var n=[z.a[0],z.a[1],z.b[0],z.b[1],Math.round(z.ph*4)];if(z.dir||z.rev)n.push(((z.dir||(z.ph?-1:1))>0?1:0)+(z.rev?2:0));return z.k+n.join('.');}).join('_');
  var tp=(E.tp||[]).map(function(q){return q.join('.');}).join('_'),fl=(E.dark?'d':'')+(E.ord?'o':'');
  var s=v2?['2',Math.round(E.sp*16),r,h,fl,tp,E.name.replace(/~/g,'-')].join('~'):['1',Math.round(E.sp*16),r,h,E.name.replace(/~/g,'-')].join('~');
  return btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function decLevel(code){try{var s=decodeURIComponent(escape(atob(code.replace(/-/g,'+').replace(/_/g,'/')))),p=s.split('~'),v2=p[0]==='2';if(!(p[0]==='1'&&p.length>=5)&&!(v2&&p.length>=7))return null;
    var sp=+p[1]/16;if([.75,1,1.25].indexOf(sp)<0)return null;
    var flat='',re=v2?/([#.SECka-i])(\d*)/g:/([#.SEk])(\d*)/g,mm;while((mm=re.exec(p[2]))){flat+=new Array((+mm[2]||1)+1).join(mm[1]);if(flat.length>PK.W*PK.H)return null;}
    if(flat.length!==PK.W*PK.H)return null;flat=flat.replace(/[a-i]/g,function(c){return String(c.charCodeAt(0)-96);});var m=[];for(var y=0;y<PK.H;y++)m.push(flat.slice(y*PK.W,(y+1)*PK.W).split(''));
    var hz=p[3]?p[3].split('_').map(function(t){var k=t[0],n=t.slice(1).split('.').map(Number);if((v2?'LPZONYD':'LPZ').indexOf(k)<0||!(n.length===5||(v2&&n.length===6))||n.some(function(v,j){return !(v>=0&&v<PK.W)||(j===5&&v>3);}))throw 0;
      if(n[1]>=PK.H||n[3]>=PK.H)throw 0;var z={k:k,a:[n[0],n[1]],b:[n[2],n[3]],ph:(n[4]%4)/4};if(n.length===6){z.dir=n[5]&1?1:-1;if(n[5]&2)z.rev=1;}return z;}):[];
    if(hz.length>MAXHZ)return null;
    var fl=v2?p[4]:'',tp=v2&&p[5]?p[5].split('_').map(function(t){var n=t.split('.').map(Number);if(n.length!==4||n.some(function(v,j){return !(v>=0&&v<(j%2?PK.H:PK.W));}))throw 0;return n;}):[];
    if(tp.length>MAXTP)return null;
    return {id:Date.now().toString(36),name:p.slice(v2?6:4).join('-').slice(0,24)||'Paket',sp:sp,m:m,hz:hz,tp:tp,dark:fl.indexOf('d')>=0,ord:fl.indexOf('o')>=0,proof:null};}catch(e){return null;}}
function shareUrl(E){return (STANDALONE_URL||location.origin+'/paket/')+'#e='+encLevel(E);}
function count(E,ch){var n=0;E.m.forEach(function(r){r.forEach(function(c){if(c===ch)n++;});});return n;}
/* the solver proves the level can be beaten; the human model says how hard it feels */
function prove(E){var d=toDef(E);try{var a=PKS.solve(d,0.06);if(!a.ok)return {ok:false};var m=PKS.deaths(d,{eps:.15,runs:60});return {ok:true,t:a.time,dm:m.ok?+(m.deaths*(E.dark?2:1)).toFixed(1):null};}catch(e){return {ok:false};}}
function diffName(dm){return dm==null?'':dm<1?L2('kolay','easy'):dm<3?L2('orta','medium'):dm<8?L2('zor','hard'):L2('çok zor','brutal');}
function proofTxt(p){return p&&p.ok?'✓ '+L2('Kanıtlandı','Proven')+' · '+L2('çözücü ','solver ')+fmt(p.t)+(p.dm!=null?' · '+diffName(p.dm):''):'';}
/* the workshop holds 12 levels; a 13th would silently push the oldest out, so say so instead */
function myFull(){if((SV.my||[]).length<12)return false;flash(L2('Atölye dolu (12 bölüm): yenisi için birini sil.','Workshop full (12 levels): delete one first.'),'✎');return true;}
function saveMy(E){SV.my=SV.my||[];var k=SV.my.findIndex(function(x){return x.id===E.id;});if(k<0)SV.my.unshift(E);else SV.my[k]=E;SV.my=SV.my.slice(0,12);save();}
/* --- the workshop list --- */
function workshop(){leaving();EDIT=null;G=null;var s=$('[data-s="ws"]'),my=SV.my||[],h='';
  my.forEach(function(E,i){h+='<div class="pk-wsr"><input class="pk-wsn" data-i="'+i+'" maxlength="24" value="'+esc(E.name)+'" aria-label="'+L2('Bölüm adı','Level name')+'"><small>'+(E.proof&&E.proof.ok?proofTxt(E.proof):L2('Henüz kanıtlanmadı','Not proven yet'))+'</small>'
    +'<div class="pk-wsb"><button class="pk-btn" data-act="wsed" data-i="'+i+'" type="button">✎ '+L2('Düzenle','Edit')+'</button><button class="pk-btn" data-act="wsplay" data-i="'+i+'" type="button">▶ '+L2('Oyna','Play')+'</button>'
    +(E.proof&&E.proof.ok?'<button class="pk-btn" data-act="wsshare" data-i="'+i+'" type="button">↗ '+L2('Paylaş','Share')+'</button>':'')+'<button class="pk-btn" data-act="wsdel" data-i="'+i+'" type="button" aria-label="'+L2('Sil','Delete')+'">🗑</button></div></div>';});
  s.innerHTML='<div class="pk-card wide"><p class="pk-h"><small>'+L2('ATÖLYE','WORKSHOP')+'</small>'+L2('Kendi bölümünü yap','Build your own level')+'</p>'
   +'<p class="pk-sub">'+L2('Duvarları çiz; tarayıcı, çark, lazer, kapı, ışınlanma pedi koy, istersen karanlığa göm. Çözücü bölümün geçilebildiğini kanıtlayınca bir link alırsın; linki açan herkes senin bölümünü oynar.','Draw the walls; place scanners, spinners, lasers, doors and teleport pads, or plunge it into darkness. Once the solver proves the level can be beaten you get a link, and anyone who opens it plays your level.')+'</p>'
   +'<div class="pk-acts"><button class="pk-btn pri" data-act="wsnew" type="button">+ '+L2('Yeni bölüm','New level')+'</button></div>'
   +(h?'<div class="pk-wsl">'+h+'</div>':'')+'<div class="pk-acts" style="margin-top:16px"><button class="pk-btn" data-act="title" type="button">← '+L2('Geri','Back')+'</button></div></div>';
  s.querySelectorAll('.pk-wsn').forEach(function(inp){inp.addEventListener('keydown',function(e){e.stopPropagation();if(e.key==='Enter')inp.blur();},true);
    inp.addEventListener('change',function(){var E=SV.my[+inp.dataset.i];E.name=inp.value.replace(/~/g,'-').trim().slice(0,24)||E.name;inp.value=E.name;save();});});
  show('ws');}
/* --- the editor --- */
/* undo / redo: whole-level snapshots (a level is a few KB at most); one drag stroke is one step */
function snap(E){return JSON.stringify({m:E.m,hz:E.hz,tp:E.tp||[],dark:!!E.dark,ord:!!E.ord,sp:E.sp});}
function unsnap(E,t){var o=JSON.parse(t);E.m=o.m;E.hz=o.hz;E.tp=o.tp;E.dark=o.dark;E.ord=o.ord;E.sp=o.sp;}
function edHist(dir){var H=dir<0?EDIT.undo:EDIT.redo,O=dir<0?EDIT.redo:EDIT.undo;if(!H.length){edMsg(dir<0?L2('Geri alınacak bir şey yok.','Nothing to undo.'):L2('İleri alınacak bir şey yok.','Nothing to redo.'),1);return;}
  O.push(EDIT.cur);EDIT.cur=H.pop();EDIT.pa=null;unsnap(EDIT.E,EDIT.cur);EDIT.E.proof=null;edRebuild();edBar();saveMy(EDIT.E);AU.play('ui');
  edMsg((dir<0?L2('Geri alındı','Undone'):L2('İleri alındı','Redone'))+' · '+L2('geri ','undo ')+EDIT.undo.length+' · '+L2('ileri ','redo ')+EDIT.redo.length);}
function edInfo(){var E=EDIT&&EDIT.E,b=$('.pk-edinfo');if(!E||!b)return;var nk=keyCount(E),nh=E.hz.length,nt=(E.tp||[]).length;
  function it(lbl,n,max){return '<span'+(n>=max?' class="full"':'')+'>'+lbl+' <b>'+n+'/'+max+'</b></span>';}
  b.innerHTML=it('◆',nk,MAXK)+it('●',nh,MAXHZ)+it('⊚',nt,MAXTP)+(E.proof&&E.proof.ok?'<span style="color:#2ef59a">✓ '+diffName(E.proof.dm)+'</span>':'');}
function edit(E){EDIT={E:E,tool:'wall',pa:null,drag:false,last:'',undo:[],redo:[],cur:snap(E),hov:null};edRebuild();show(null);edBar();edMsg(L2('Duvar: sürükleyerek çiz. Araçlar aşağıda.','Wall: drag to draw. Tools are below.'));EV('atolye/duzenle');}
function edRebuild(){var E=EDIT.E;E.tp=E.tp||[];CUSTOM=toDef(E,true);var lv;try{lv=PK.load(CUSTOM);}catch(e){return;}
  DEMO={demo:1,edit:1,i:CUS,lv:lv,T:DEMO&&DEMO.edit?DEMO.T:0,p:[-9,-9],keys:lv.keys.map(function(){return 0;}),marks:[],pop:[],parts:[],trail:[],dead:0,won:0,shake:0,flash:0,view:{x0:0,y0:0,w:PK.W,h:PK.H},rot:false,tpT:-9,lzOn:{},drShut:{}};
  fit();}
function edBar(){var b=$('.pk-ed'),E=EDIT.E,old=b.querySelector('.pk-edt'),sl=old?old.scrollLeft:0,h='<div class="pk-edt">';
  tools().forEach(function(t){var on=t[3]===1?!!E[t[0]]:t[3]?false:EDIT.tool===t[0];h+=(t[3]&&t[0]==='ord'?'<span class="pk-tlsep" aria-hidden="true"></span>':'')+'<button type="button" class="pk-tl'+(t[3]?' tg':'')+(on?' on':'')+'" data-act="edtool" data-i="'+t[0]+'" aria-pressed="'+on+'" title="'+t[2]+'"><i>'+t[1]+'</i><span>'+t[2]+'</span></button>';});
  var spn=E.sp<1?L2('Hızlı','Fast'):E.sp>1?L2('Yavaş','Slow'):L2('Orta','Medium');
  h+='</div><div class="pk-eda"><button type="button" class="pk-btn pk-un" data-act="edundo" aria-label="'+L2('Geri al','Undo')+'" title="'+L2('Geri al (Ctrl+Z)','Undo (Ctrl+Z)')+'"'+(EDIT.undo.length?'':' disabled')+'>↶</button><button type="button" class="pk-btn pk-un" data-act="edredo" aria-label="'+L2('İleri al','Redo')+'" title="'+L2('İleri al (Ctrl+Shift+Z)','Redo (Ctrl+Shift+Z)')+'"'+(EDIT.redo.length?'':' disabled')+'>↷</button><button type="button" class="pk-btn" data-act="edspeed">⏱ '+spn+'</button><button type="button" class="pk-btn pri" data-act="edproof">✓ '+L2('Kanıtla','Prove')+'</button><button type="button" class="pk-btn" data-act="edplay">▶ '+L2('Dene','Try')+'</button>'
   +'<button type="button" class="pk-btn" data-act="edshare"'+(E.proof&&E.proof.ok?'':' disabled')+'>↗ '+L2('Paylaş','Share')+'</button><button type="button" class="pk-btn" data-act="edexit">'+L2('Bitti','Done')+'</button></div>';
  b.innerHTML=h;var t=b.querySelector('.pk-edt');t.scrollLeft=sl;
  /* the strip scrolls on small screens: fade the edge that has more tools behind it */
  function edge(){t.classList.toggle('more-r',t.scrollLeft+t.clientWidth<t.scrollWidth-2);t.classList.toggle('more-l',t.scrollLeft>2);}
  t.addEventListener('scroll',edge,{passive:true});edge();requestAnimationFrame(edge);edInfo();}
function edMsg(t,warn){var m=$('.pk-edmsg');m.textContent=t;m.classList.toggle('warn',!!warn);}
function fromScreen(sx,sy){var k=cam.k/dpr*CELL,W=cv.width/dpr,H=cv.height/dpr,oy=(cam.oy||0)/dpr;
  return cam.rot?[cam.cx+(sy-H/2-oy)/k,cam.cy-(sx-W/2)/k]:[cam.cx+(sx-W/2)/k,cam.cy+(sy-H/2-oy)/k];}
function edCell(e){var q=lp(e),p=fromScreen(q[0],q[1]),x=Math.floor(p[0]),y=Math.floor(p[1]);return x>=0&&y>=0&&x<PK.W&&y<PK.H?[x,y]:null;}
function edPaint(c){var E=EDIT.E,t=EDIT.tool,x=c[0],y=c[1],cur=E.m[y][x],edge=x===0||y===0||x===PK.W-1||y===PK.H-1;
  if(t==='wall'){if(cur==='#')return false;if((cur==='S'||cur==='E')&&count(E,cur)<2){edMsg(L2('En az bir başlangıç ve bir çıkış hücresi kalmalı.','Keep at least one start and one exit cell.'),1);return false;}E.m[y][x]='#';return true;}
  if(edge){edMsg(L2('Kenarlar duvar kalır.','The border stays a wall.'),1);return false;}
  if(t==='floor'){if(cur==='.')return false;if((cur==='S'||cur==='E')&&count(E,cur)<2){edMsg(L2('En az bir başlangıç ve bir çıkış hücresi kalmalı.','Keep at least one start and one exit cell.'),1);return false;}E.m[y][x]='.';return true;}
  if(t==='C'){if(cur==='C')return false;if((cur==='S'||cur==='E')&&count(E,cur)<2)return false;E.m[y][x]='C';return true;}
  if(t==='S'||t==='E'){if(cur===t)return false;var other=t==='S'?'E':'S';if(cur===other&&count(E,other)<2)return false;E.m[y][x]=t;return true;}
  return false;}
function edDown(e){if(!EDIT||scr||G)return;var c=edCell(e);if(!c)return;e.preventDefault();var E=EDIT.E,t=EDIT.tool,x=c[0],y=c[1];
  if(t==='k'){var cur=E.m[y][x];
    if(isKey(cur)){E.m[y][x]='.';edChanged();return;}
    if(cur!=='.'){edMsg(L2('Anahtar boş zemine konur.','Keys go on empty floor.'),1);return;}
    if(padIdx(E,x,y)>=0){edMsg(L2('Pedin üstüne anahtar konmaz.','Not on a teleport pad.'),1);return;}
    if(keyCount(E)>=MAXK){edMsg(L2('En fazla '+MAXK+' anahtar.','At most '+MAXK+' keys.'),1);return;}
    E.m[y][x]=E.ord?String(keyCount(E)+1):'k';edChanged();if(E.ord)edMsg(L2('Anahtar '+keyCount(E)+': sırayla toplanacak.','Key '+keyCount(E)+': collected in order.'));return;}
  if(TWO[t]){var floor=E.m[y][x]!=='#';
    if(!floor){edMsg(L2('Duvarın içine konmaz, zemine dokun.','Not inside a wall: tap the floor.'),1);return;}
    if(t==='T'&&(E.m[y][x]!=='.'||padIdx(E,x,y)>=0)){edMsg(L2('Ped boş zemine konur, başka pedin üstüne değil.','A pad goes on empty floor, not on another pad.'),1);return;}
    if(!EDIT.pa){if(t==='T'?E.tp.length>=MAXTP:E.hz.length>=MAXHZ){edMsg(t==='T'?L2('En fazla '+MAXTP+' ped çifti.','At most '+MAXTP+' pad pairs.'):L2('En fazla '+MAXHZ+' tehlike.','At most '+MAXHZ+' hazards.'),1);return;}EDIT.pa=c;AU.play('ui');
      edMsg({P:L2('Döngünün karşı köşesine dokun.','Tap the opposite corner of the loop.'),O:L2('Merkez seçildi. Yarıçap için bir noktaya dokun.','Centre set. Tap a point to set the radius.'),N:L2('Merkez seçildi. Çarkın kolu nereye kadar uzansın?','Centre set. Tap where the arms should reach.'),Y:L2('Merkez seçildi. Lazer kolunun ucuna dokun.','Centre set. Tap the tip of the laser arm.'),D:L2('Kapının karşı köşesine dokun.','Tap the opposite corner of the door.'),T:L2('İkinci pedi koyacağın yere dokun.','Tap where the second pad goes.')}[t]||L2('Bitiş noktasına dokun.','Tap the end point.'));return;}
    var a=EDIT.pa;EDIT.pa=null;if(a[0]===x&&a[1]===y&&t!=='D'){edMsg(L2('İptal edildi.','Cancelled.'));return;}
    if(t==='P'&&(a[0]===x||a[1]===y)){edMsg(L2('Döngü için çapraz köşeye dokun.','For a loop, tap the diagonal corner.'),1);return;}
    if(t==='T'){E.tp.push([a[0],a[1],x,y]);edChanged();edMsg(L2('Ped çifti eklendi: birine giren öbüründen çıkar.','Pad pair added: step on one, come out of the other.'));return;}
    if(t==='D'){for(var yy=Math.min(a[1],y);yy<=Math.max(a[1],y);yy++)for(var xx=Math.min(a[0],x);xx<=Math.max(a[0],x);xx++)if(E.m[yy][xx]==='#'){edMsg(L2('Kapı yalnızca zemine konur; arada duvar var.','A door goes on floor only; there is a wall in the way.'),1);return;}}
    var same=E.hz.filter(function(z){return z.k===t;}).length;E.hz.push({k:t,a:a,b:c,ph:(same%2)*.5});edChanged();
    edMsg(t==='D'?L2('Kapı eklendi: periyodun yarısında açık, yarısında kapalı.','Door added: open half the time, shut the other half.'):L2('Eklendi. Bir tane daha koymak için yine iki noktaya dokun.','Added. Tap two more points to place another.'));return;}
  if(t==='ph'){var hit=E.hz.filter(function(z){return onPath(z,x+.5,y+.5);});
    if(!hit.length){edMsg(L2('Zamanlamasını değiştirmek istediğin tehlikeye dokun.','Tap the hazard whose timing you want to change.'),1);return;}
    var z=hit[hit.length-1];if(!z.dir)z.dir=z.ph?-1:1;z.ph=(Math.round(z.ph*4)+1)%4/4;
    if(z.ph===0&&'ONYP'.indexOf(z.k)>=0)z.dir=-z.dir;edChanged();
    edMsg(L2('Faz ','Phase ')+(z.ph*4+1)+'/4'+('ONYP'.indexOf(z.k)>=0?' · '+(z.dir>0?L2('saat yönü','clockwise'):L2('saat yönünün tersi','counter-clockwise')):'')+' · '+L2('dört dokunuşta bir yön değişir','direction flips every fourth tap'));return;}
  if(t==='rv'){var hit2=E.hz.filter(function(z){return 'ONY'.indexOf(z.k)>=0&&onPath(z,x+.5,y+.5);});
    if(!hit2.length){edMsg(L2('Geri dönüş yalnızca yörünge, çark ve dönen lazerde olur: birine dokun.','Swing works on orbits, spinners and laser arms: tap one.'),1);return;}
    var z2=hit2[hit2.length-1];z2.rev=z2.rev?0:1;if(!z2.dir)z2.dir=z2.ph?-1:1;edChanged();
    edMsg(z2.rev?L2('Geri dönüş açık: yarım tur döner, sonra aniden geri döner.','Swing on: turns half a circle, then suddenly back.'):L2('Geri dönüş kapalı: tek yöne döner.','Swing off: turns one way.'));return;}
  if(t==='x'){var pi=padIdx(E,x,y);if(pi>=0){E.tp.splice(pi,1);edChanged();return;}var n=E.hz.length;E.hz=E.hz.filter(function(z){return !onPath(z,x+.5,y+.5);});if(E.hz.length<n)edChanged();else edMsg(L2('Burada tehlike ya da ped yok.','No hazard or pad here.'),1);return;}
  EDIT.drag=true;EDIT.grouped=0;EDIT.last='';if(edPaint(c))edChanged();EDIT.last=c.join();}
function edMove(e){if(!EDIT)return;var c=edCell(e);if(!EDIT.drag){EDIT.hov=e.pointerType==='mouse'?c:null;return;}if(!c||c.join()===EDIT.last)return;EDIT.last=c.join();if(edPaint(c))edChanged();}
function edUp(){if(EDIT){EDIT.drag=false;EDIT.grouped=0;}}
function padIdx(E,x,y){var t=E.tp||[];for(var i=0;i<t.length;i++)if((t[i][0]===x&&t[i][1]===y)||(t[i][2]===x&&t[i][3]===y))return i;return -1;}
function onPath(z,px,py){var a=[z.a[0]+.5,z.a[1]+.5],b=[z.b[0]+.5,z.b[1]+.5],r=Math.max(1,Math.round(dist(z.a,z.b)*2)/2),dc=dist(a,[px,py]);
  if(z.k==='O')return Math.abs(dc-r)<.7||dc<.7;if(z.k==='N'||z.k==='Y')return dc<=r+.5;
  if(z.k==='D')return px>=Math.min(a[0],b[0])-.5&&px<=Math.max(a[0],b[0])+.5&&py>=Math.min(a[1],b[1])-.5&&py<=Math.max(a[1],b[1])+.5;
  function seg(p,q){var dx=q[0]-p[0],dy=q[1]-p[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((px-p[0])*dx+(py-p[1])*dy)/l)):0,ex=p[0]+t*dx-px,ey=p[1]+t*dy-py;return ex*ex+ey*ey<.36;}
  if(z.k!=='P')return seg(a,b);var c=[b[0],a[1]],d=[a[0],b[1]];return seg(a,c)||seg(c,b)||seg(b,d)||seg(d,a);}
function edChanged(){var E=EDIT.E;E.proof=null;tidy(E);var now=snap(E);
  if(now!==EDIT.cur){if(!(EDIT.drag&&EDIT.grouped)){EDIT.undo.push(EDIT.cur);if(EDIT.undo.length>150)EDIT.undo.shift();}if(EDIT.drag)EDIT.grouped=1;EDIT.redo=[];EDIT.cur=now;}
  edRebuild();edBar();saveMy(E);}
function edProof(){var E=EDIT.E;edMsg(L2('Çözücü çalışıyor…','The solver is working…'));
  setTimeout(function(){var p=prove(E);E.proof=p;saveMy(E);edBar();
    if(p.ok){edMsg(proofTxt(p)+' · '+L2('paylaşım açıldı','sharing unlocked'));AU.play('allkeys');EV('atolye/kanit');}
    else{edMsg(L2('Çözücü çıkışa giden bir yol bulamadı: yol duvarla kapalı ya da tehlikeler fazla sıkı.','The solver found no way out: the path is walled off or the hazards are too tight.'),1);AU.play('lock');}},40);}
function shareLevel(E){var url=shareUrl(E),txt=L2('Paket\'te bir bölüm yaptım: ','I built a level in Paket: ')+E.name+(E.proof&&E.proof.ok?' ('+diffName(E.proof.dm)+')':'')+'\n'+url;EV('atolye/paylas');
  if(navigator.share)navigator.share({text:txt}).catch(function(){});else if(navigator.clipboard)navigator.clipboard.writeText(url).then(function(){if(EDIT)edMsg(L2('Link panoya kopyalandı.','Link copied to clipboard.'));else flash(L2('Link panoya kopyalandı','Link copied'));});}
function flash(t,ic){var x=$('.pk-toast');x.innerHTML='<i>'+(ic||'↗')+'</i><span><b>'+esc(t)+'</b></span>';x.classList.add('on');setTimeout(function(){x.classList.remove('on');},1800);}
function playCustom(E,from){var ed=from==='edit'&&EDIT&&EDIT.E===E?EDIT:null;CUSTOM=toDef(E);CUSTOM.from=from;CUSTOM.E=E;CUSTOM.ed=ed;EDIT=null;startLevel(CUS,true);}
function winCustom(g){AU.play('win');BUZ([20,40,20,40,60]);var E=CUSTOM.E,from=CUSTOM.from;
  setTimeout(function(){var s=$('[data-s="clear"]');
    s.innerHTML='<div class="pk-card"><p class="pk-h"><small>'+(from==='shared'?L2('PAYLAŞILAN BÖLÜM','SHARED LEVEL'):L2('ATÖLYE','WORKSHOP'))+'</small>'+esc(E.name)+'</p>'
     +'<div class="pk-res"><div><b>'+fmt(g.time)+'</b><span>'+L2('süre','time')+'</span></div><div><b>'+g.deaths+'</b><span>'+L2('ölüm','deaths')+'</span></div><div><b>'+(E.proof&&E.proof.ok?fmt(E.proof.t):'–')+'</b><span>'+L2('çözücü','solver')+'</span></div></div>'
     +'<div class="pk-acts" style="margin-top:18px">'+(from==='edit'?'<button class="pk-btn pri" data-act="edback" type="button">✎ '+L2('Editöre dön','Back to editor')+'</button>':from==='ws'?'<button class="pk-btn pri" data-act="edback" type="button">✎ '+L2('Düzenle','Edit')+'</button>':'<button class="pk-btn pri" data-act="shcopy" type="button">✎ '+L2('Atölyeme kopyala','Copy to my workshop')+'</button>')
     +'<button class="pk-btn" data-act="retry" type="button">'+L2('Tekrar','Again')+'</button><button class="pk-btn" data-act="title" type="button">'+L2('Ana menü','Menu')+'</button></div></div>';show('clear');},600);}
/* --- a level that arrived in a link --- */
function openShared(code){var E=decLevel(code),s=$('[data-s="shared"]');SHARED=E;EV('atolye/link');
  if(!E){s.innerHTML='<div class="pk-card"><p class="pk-h"><small>'+L2('PAYLAŞILAN BÖLÜM','SHARED LEVEL')+'</small>'+L2('Bu link okunamadı','This link could not be read')+'</p><div class="pk-acts"><button class="pk-btn pri" data-act="title" type="button">'+L2('Ana menü','Menu')+'</button></div></div>';show('shared');return;}
  s.innerHTML='<div class="pk-card"><p class="pk-h"><small>'+L2('PAYLAŞILAN BÖLÜM','SHARED LEVEL')+'</small>'+esc(E.name)+'</p><p class="pk-sub pk-shp">'+L2('Çözücü kontrol ediyor…','The solver is checking it…')+'</p><div class="pk-acts pk-sha"></div></div>';show('shared');
  setTimeout(function(){var p=prove(E);E.proof=p;var q=s.querySelector('.pk-shp'),a=s.querySelector('.pk-sha');if(!q)return;
    q.textContent=p.ok?L2('Bir arkadaşın bu bölümü atölyede yaptı. ','A friend built this in the workshop. ')+proofTxt(p)+'.':L2('Çözücü bu bölümde çıkışa yol bulamadı; link bozulmuş olabilir.','The solver found no way out in this level; the link may be damaged.');
    a.innerHTML=(p.ok?'<button class="pk-btn pri" data-act="shplay" type="button">▶ '+L2('Oyna','Play')+'</button><button class="pk-btn" data-act="shcopy" type="button">✎ '+L2('Atölyeme kopyala','Copy to my workshop')+'</button>':'')+'<button class="pk-btn" data-act="title" type="button">'+L2('Ana menü','Menu')+'</button>';},60);}
/* ---------- drawing ---------- */
function draw(){if(!cx)return;if(!G&&!DEMO){cx.setTransform(1,0,0,1,0,0);cx.fillStyle='#020604';cx.fillRect(0,0,cv.width,cv.height);return;}
  var g=G||DEMO,lv=g.lv,t=g.T,c=cx,th=ACT[actOf(g.i)];c.setTransform(1,0,0,1,0,0);c.fillStyle='#010403';c.fillRect(0,0,cv.width,cv.height);
  var sx=0,sy=0;if(g.shake>0){sx=(Math.random()-.5)*10*g.shake*dpr;sy=(Math.random()-.5)*10*g.shake*dpr;}
  c.drawImage(bg,sx,sy);camSet(c,sx,sy);
  /* gates */
  lv.dr.forEach(function(d){var open=PK.doorOpen(d,t),u=PK.untilChange(d,t),warn=open&&u<.45,x=d.x*CELL,y=d.y*CELL,w=d.w*CELL,h=d.h*CELL;
    if(open){c.strokeStyle='rgba(255,140,70,'+(warn?(Math.sin(t*40)>0?.9:.25):.22)+')';c.lineWidth=2;c.setLineDash([5,5]);c.strokeRect(x+3,y+3,w-6,h-6);c.setLineDash([]);
      if(warn){c.fillStyle='rgba(255,120,60,'+(.12+.1*Math.sin(t*40))+')';c.fillRect(x,y,w,h);}}
    else{var gr=c.createLinearGradient(x,y,x+w,y);gr.addColorStop(0,'#5a1d08');gr.addColorStop(.5,'#ff7a3d');gr.addColorStop(1,'#5a1d08');c.fillStyle=gr;c.fillRect(x+2,y,w-4,h);
      c.fillStyle='rgba(0,0,0,.35)';for(var yy=y+((t*60)%10);yy<y+h;yy+=10)c.fillRect(x+2,yy,w-4,3);c.strokeStyle='#ffd2b0';c.lineWidth=1;c.strokeRect(x+2.5,y+.5,w-5,h-1);}});
  /* teleport pads */
  lv.tp.forEach(function(q,n){var hue=275+n*28;[q.a,q.b].forEach(function(p){var x=(p[0]+.5)*CELL,y=(p[1]+.5)*CELL;
      c.fillStyle='hsla('+hue+',90%,60%,.16)';c.beginPath();c.arc(x,y,CELL*.42,0,7);c.fill();
      c.strokeStyle='hsla('+hue+',95%,72%,.9)';c.lineWidth=2;c.setLineDash([6,4]);c.lineDashOffset=-t*30;c.beginPath();c.arc(x,y,CELL*.36,0,7);c.stroke();c.setLineDash([]);
      c.strokeStyle='hsla('+hue+',95%,80%,.5)';c.beginPath();c.arc(x,y,CELL*.2+Math.sin(t*4+n)*2,0,7);c.stroke();});});
  /* exit state */
  var open=g.keys.every(Boolean),pulse=.5+.5*Math.sin(t*4);
  lv.zones.forEach(function(z){if(z.t!=='E')return;z.cells.forEach(function(p){c.fillStyle=open?'rgba(46,245,154,'+(.18+.22*pulse)+')':'rgba(255,198,92,.05)';c.fillRect(p[0]*CELL,p[1]*CELL,CELL,CELL);});
    var q=z.spawn;c.font='bold 18px "JetBrains Mono",monospace';c.textAlign='center';c.textBaseline='middle';c.fillStyle=open?'#bfffe0':'rgba(255,198,92,.8)';c.save();c.translate(q[0]*CELL,q[1]*CELL);if(g.rot)c.rotate(-Math.PI/2);c.fillText(open?'⇥':'🔒',0,0);c.restore();});
  c.strokeStyle='rgba(255,70,90,.28)';c.lineWidth=2;g.marks.forEach(function(m){var x=m[0]*CELL,y=m[1]*CELL;c.beginPath();c.moveTo(x-5,y-5);c.lineTo(x+5,y+5);c.moveTo(x+5,y-5);c.lineTo(x-5,y+5);c.stroke();});
  drawKeys(c,g,t,1);
  g.pop.forEach(function(q){var f=1-q.t/(q.cp?.6:q.tp?.45:.5),col=q.cp?'46,245,154':q.tp?'190,140,255':'255,198,92';c.strokeStyle='rgba('+col+','+(1-f)+')';c.lineWidth=3*(1-f)+1;c.beginPath();c.arc(q.x*CELL,q.y*CELL,8+f*(q.tp?22:30),0,7);c.stroke();});
  drawHazards(c,g,t,1);drawLasers(c,g,t,1);
  var s=PK.HALF*CELL;
  /* darkness: only a pool of light round the packet; the radar ring flashes the scanners */
  if(lv.dark){var pc=toScreen(g.p[0],g.p[1]),px=pc[0]*dpr,py=pc[1]*dpr,R1=2*CELL*cam.k,R2=3.3*CELL*cam.k;c.setTransform(1,0,0,1,0,0);
    var dg=c.createRadialGradient(px,py,R1,px,py,R2);dg.addColorStop(0,'rgba(1,3,2,0)');dg.addColorStop(1,'rgba(1,3,2,.985)');c.fillStyle=dg;c.fillRect(0,0,cv.width,cv.height);
    c.globalAlpha=.16;c.drawImage(bg,sx,sy);c.globalAlpha=1;camSet(c,sx,sy);
    var ping=(t%1.6)/1.6,rr=ping*9;c.strokeStyle='rgba('+th.c+','+(.5*(1-ping))+')';c.lineWidth=2/ (cam.k/ (dpr||1))*dpr;c.beginPath();c.arc(g.p[0]*CELL,g.p[1]*CELL,rr*CELL,0,7);c.stroke();
    drawHazards(c,g,t,Math.max(0,.55*(1-ping)));drawLasers(c,g,t,.5);drawKeys(c,g,t,.6);}
  /* ghosts: the hint route, a challenger's recorded run, a live rival */
  if(!g.demo){if(g.ghost){var gq=ghostAt(g.ghost,g.T-g.gT0);ghostDraw(c,gq[0],gq[1],'255,214,102',gq[2]?.35+.25*Math.sin(t*8):.55,s,'💡');}
    (g.rivals||[]).forEach(function(r){var q=r.at(g.T);if(q)ghostDraw(c,q[0],q[1],r.col,q[2]?.2:.6,s,r.name);});}
  /* player */
  if(!g.demo&&(g.dead<=0&&!g.won||g.won)){
    g.trail.forEach(function(q,i){var a=(i+1)/(g.trail.length+1)*.25;c.fillStyle='rgba(46,245,154,'+a+')';c.fillRect(q[0]*CELL-s,q[1]*CELL-s,s*2,s*2);});
    var px2=g.p[0]*CELL,py2=g.p[1]*CELL;if(g.won){var f2=Math.min(1,(g.won+=.016)/1);c.globalAlpha=Math.max(0,1-f2*1.4);}
    if(g.T-g.tpT<.25){c.globalAlpha=Math.min(c.globalAlpha,(g.T-g.tpT)/.25);}
    c.shadowColor='rgba(46,245,154,.8)';c.shadowBlur=reduce?0:14;c.fillStyle='#2ef59a';c.fillRect(px2-s,py2-s,s*2,s*2);c.shadowBlur=0;
    c.fillStyle='#03140c';c.fillRect(px2-s+4,py2-s+4,s*2-8,s*2-8);c.fillStyle='#2ef59a';c.fillRect(px2-s+7,py2-3,s*2-14,2);c.fillRect(px2-s+7,py2+1,(s*2-14)*.6,2);
    c.strokeStyle='#cffff0';c.lineWidth=1.2;c.strokeRect(px2-s+.5,py2-s+.5,s*2-1,s*2-1);c.globalAlpha=1;}
  c.font='bold 11px "JetBrains Mono",monospace';c.textAlign='center';c.textBaseline='middle';
  g.parts.forEach(function(q){c.fillStyle=(q.col?'rgba('+q.col+',':g.cause==='laser'?'rgba(255,200,120,':g.cause==='door'?'rgba(255,150,90,':'rgba(46,245,154,')+Math.min(1,q.t*1.8)+')';c.fillText(q.c,q.x*CELL,q.y*CELL);});
  if(g.flash>0){c.setTransform(1,0,0,1,0,0);var gr=c.createRadialGradient(cv.width/2,cv.height/2,cv.height*.2,cv.width/2,cv.height/2,cv.width*.7);gr.addColorStop(0,'rgba(255,40,70,0)');gr.addColorStop(1,'rgba(255,40,70,'+(.35*g.flash)+')');c.fillStyle=gr;c.fillRect(0,0,cv.width,cv.height);}
  if(g.edit)drawEdit(c,g);else if(g.demo){c.setTransform(1,0,0,1,0,0);c.fillStyle='rgba(1,4,3,.3)';c.fillRect(0,0,cv.width,cv.height);}
  if(g.intro>0)wipe(c,g);
}
/* level start: the old frame tears into glitching bands while a scan line sweeps the new level in */
function wipe(c,g){var f=g.intro/.55,W=cv.width,H=cv.height,th=ACT[actOf(g.i)],n=16,bh=Math.ceil(H/n),x=W*(1-f);c.setTransform(1,0,0,1,0,0);
  for(var k=0;k<n;k++){if(Math.random()<f*.7){var dx=(Math.random()-.5)*70*f*dpr;try{c.drawImage(cv,0,k*bh,W,bh,dx,k*bh,W,bh);}catch(e){}}}
  c.fillStyle='#010403';c.fillRect(x,0,W-x,H);c.fillStyle='rgba('+th.c+',.9)';c.fillRect(x-2*dpr,0,2*dpr,H);c.fillStyle='rgba('+th.c+',.12)';c.fillRect(x-40*dpr,0,38*dpr,H);}
function drawEdit(c,g){camSet(c,0,0);var k=cam.k;c.lineWidth=1/k;c.strokeStyle='rgba(46,245,154,.10)';c.beginPath();
  for(var x=0;x<=PK.W;x++){c.moveTo(x*CELL,0);c.lineTo(x*CELL,PK.H*CELL);}for(var y=0;y<=PK.H;y++){c.moveTo(0,y*CELL);c.lineTo(PK.W*CELL,y*CELL);}c.stroke();
  if(!EDIT)return;c.setLineDash([6,6]);c.lineWidth=2/k*dpr;EDIT.E.hz.forEach(function(z){var a=[(z.a[0]+.5)*CELL,(z.a[1]+.5)*CELL],b=[(z.b[0]+.5)*CELL,(z.b[1]+.5)*CELL];
    var r=Math.max(1,Math.round(dist(z.a,z.b)*2)/2)*CELL;
    c.strokeStyle=z.k==='Z'||z.k==='Y'?'rgba(255,92,122,.45)':z.k==='D'?'rgba(255,198,92,.5)':'rgba(255,120,140,.3)';c.beginPath();
    if(z.k==='P'){c.rect(Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]));}
    else if(z.k==='O'||z.k==='N'||z.k==='Y'){c.arc(a[0],a[1],r,0,Math.PI*2);}
    else if(z.k==='D'){c.rect(Math.min(a[0],b[0])-CELL/2+2,Math.min(a[1],b[1])-CELL/2+2,Math.abs(b[0]-a[0])+CELL-4,Math.abs(b[1]-a[1])+CELL-4);}
    else{c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);}c.stroke();});
  c.strokeStyle='rgba(190,140,255,.45)';(EDIT.E.tp||[]).forEach(function(q){c.beginPath();c.moveTo((q[0]+.5)*CELL,(q[1]+.5)*CELL);c.lineTo((q[2]+.5)*CELL,(q[3]+.5)*CELL);c.stroke();});
  if(EDIT.E.dark){c.setLineDash([]);c.strokeStyle='rgba(181,140,255,.55)';c.lineWidth=4/k*dpr;c.strokeRect(2,2,PK.W*CELL-4,PK.H*CELL-4);c.setLineDash([6,6]);}
  c.setLineDash([]);if(EDIT.pa){var q=EDIT.pa,pul=.5+.5*Math.sin(performance.now()/160);c.strokeStyle='rgba(255,198,92,'+(.5+.5*pul)+')';c.lineWidth=3/k*dpr;c.strokeRect(q[0]*CELL+3,q[1]*CELL+3,CELL-6,CELL-6);
    /* mouse: a ghost of what the second click would place */
    var hv=EDIT.hov,t=EDIT.tool;if(hv&&(hv[0]!==q[0]||hv[1]!==q[1])){var A=[(q[0]+.5)*CELL,(q[1]+.5)*CELL],B=[(hv[0]+.5)*CELL,(hv[1]+.5)*CELL],rr=Math.max(1,Math.round(dist(q,hv)*2)/2)*CELL;
      c.setLineDash([4,6]);c.lineWidth=2/k*dpr;c.strokeStyle='rgba(255,198,92,.55)';c.beginPath();
      if(t==='P')c.rect(Math.min(A[0],B[0]),Math.min(A[1],B[1]),Math.abs(B[0]-A[0]),Math.abs(B[1]-A[1]));
      else if(t==='D')c.rect(Math.min(A[0],B[0])-CELL/2+2,Math.min(A[1],B[1])-CELL/2+2,Math.abs(B[0]-A[0])+CELL-4,Math.abs(B[1]-A[1])+CELL-4);
      else if(t==='O'||t==='N'||t==='Y'){c.arc(A[0],A[1],rr,0,Math.PI*2);c.moveTo(A[0],A[1]);c.lineTo(B[0],B[1]);}
      else{c.moveTo(A[0],A[1]);c.lineTo(B[0],B[1]);}c.stroke();c.setLineDash([]);}}}
function drawKeys(c,g,t,a){var lv=g.lv;c.save();c.globalAlpha=a;
  lv.keys.forEach(function(q,i){if(g.keys[i])return;var next=!lv.ordered||i===0||g.keys[i-1],x=q[0]*CELL,y=q[1]*CELL,b=Math.sin(t*3+i)*2;
    c.globalAlpha=a*(next?1:.35);if(next)c.drawImage(keySprite,x-26,y-26+b,52,52);
    c.save();c.translate(x,y+b);c.rotate(t*1.6+i);c.fillStyle='#ffc65c';c.strokeStyle='#fff3cf';c.lineWidth=1.5;c.beginPath();c.moveTo(0,-9);c.lineTo(9,0);c.lineTo(0,9);c.lineTo(-9,0);c.closePath();c.fill();c.stroke();c.restore();
    if(lv.ordered){c.save();c.translate(x,y+b);if(g.rot)c.rotate(-Math.PI/2);c.fillStyle='#3a2600';c.font='bold 11px "JetBrains Mono",monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(String(i+1),0,.5);c.restore();}
    else{c.fillStyle='#5a3a00';c.fillRect(x-2,y+b-2,4,4);}});
  c.restore();}
function drawHazards(c,g,t,a){if(a<=0)return;c.save();c.globalAlpha=a;
  g.lv.hz.forEach(function(h){var q=PK.pos(h,t),x=q[0]*CELL,y=q[1]*CELL;
    if(!reduce){var q2=PK.pos(h,t-.05);c.fillStyle='rgba(255,60,90,.18)';c.beginPath();c.arc(q2[0]*CELL,q2[1]*CELL,PK.HR*CELL*.85,0,7);c.fill();}
    c.drawImage(hzSprite,x-24,y-24,48,48);c.fillStyle='#ff3b5c';c.beginPath();c.arc(x,y,PK.HR*CELL,0,7);c.fill();
    c.strokeStyle='#ffd0d8';c.lineWidth=1.6;c.beginPath();c.arc(x,y,PK.HR*CELL-2.5,t*5,t*5+3.6);c.stroke();c.fillStyle='#fff';c.beginPath();c.arc(x,y,2.2,0,7);c.fill();});
  c.restore();}
function drawLasers(c,g,t,a){var lv=g.lv;if(!lv.lz.length)return;c.save();c.globalAlpha=a;c.lineCap='round';
  lv.lz.forEach(function(z){if(z.k==='Z'){[z.a,z.b].forEach(function(p){c.fillStyle='#3a1a10';c.strokeStyle='#ff9a6a';c.lineWidth=1.5;c.fillRect(p[0]*CELL-5,p[1]*CELL-5,10,10);c.strokeRect(p[0]*CELL-5,p[1]*CELL-5,10,10);});}
    else{c.fillStyle='#3a1a10';c.strokeStyle='#ff9a6a';c.lineWidth=2;c.beginPath();c.arc(z.c[0]*CELL,z.c[1]*CELL,7,0,7);c.fill();c.stroke();}});
  PK.laserSegs(lv,t,.45).forEach(function(q){var x1=q[0]*CELL,y1=q[1]*CELL,x2=q[2]*CELL,y2=q[3]*CELL;
    if(q[4]){c.strokeStyle='rgba(255,60,70,.28)';c.lineWidth=9+Math.sin(t*50)*1.5;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
      c.strokeStyle='rgba(255,120,110,.9)';c.lineWidth=3.2;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
      c.strokeStyle='#fff1ec';c.lineWidth=1.2;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
    else{c.strokeStyle='rgba(255,90,90,'+(.35+.35*Math.sin(t*30))+')';c.lineWidth=1.2;c.setLineDash([4,6]);c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.setLineDash([]);}});
  c.restore();}
/* ---------- loop ---------- */
var last=0,acc=0;
function frame(ts){raf=requestAnimationFrame(frame);var dt=Math.min(.1,(ts-(last||ts))/1000);last=ts;pollPad();
  if(!G&&DEMO&&!document.hidden)DEMO.T+=dt*(reduce?.4:1);if(G&&G.intro>0&&!scr)G.intro=Math.max(0,G.intro-dt);
  if(G&&!scr&&!document.hidden){acc+=dt;while(acc>=STEP){update(STEP);acc-=STEP;}if(G&&!G.won)$('.pk-t').textContent=G.time.toFixed(2);}
  else if(G&&scr==='clear'){acc=0;}else acc=0;
  draw();}
/* ---------- input ---------- */
function keyVec(){input.x=(keys.r?1:0)-(keys.l?1:0);input.y=(keys.d?1:0)-(keys.u?1:0);}
var KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d'};
function kd(e){if(!running)return;if(EDIT&&!scr&&!G){if(e.target&&e.target.tagName==='INPUT')return;
    if(e.key==='Escape'){e.preventDefault();if(EDIT.pa){EDIT.pa=null;edMsg(L2('İptal edildi.','Cancelled.'));}else workshop();}
    else if((e.ctrlKey||e.metaKey)&&(e.key==='z'||e.key==='Z')){e.preventDefault();edHist(e.shiftKey?1:-1);}
    else if((e.ctrlKey||e.metaKey)&&(e.key==='y'||e.key==='Y')){e.preventDefault();edHist(1);}e.stopPropagation();return;}if(e.target&&e.target.tagName==='INPUT'){e.stopPropagation();return;}var k=KM[e.code];
  if(k&&scr&&e.key.indexOf('Arrow')===0&&/^(title|select|opts|help|badges|fsh)$/.test(scr)){e.preventDefault();e.stopPropagation();if(!e.repeat)navMove(e.key);return;}
  if(k){keys[k]=1;keyVec();e.preventDefault();e.stopPropagation();return;}
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(scr==='pause')resume();else if(scr==='race'&&$('.pk-psheet'))pmClose();else if(scr==='race'){var bk=root.querySelector('.pk-scr.on [data-act=onback],.pk-scr.on [data-act=online],.pk-scr.on [data-act=onroom]');if(bk&&!$('.pk-oroom')&&!$('.pk-owait'))bk.click();}
    else if(scr==='clear'&&G&&G.i===CUS&&CUSTOM){if(CUSTOM.from==='edit')act('edback');else if(CUSTOM.from==='ws')workshop();else title();}else if(!scr&&G){if(!G.won)pause();}else if(scr==='title'){if($('.pk-x').style.display!=='none')close();}else if(scr==='opts')act('optback');else if(scr==='share')act('clearback');else if(scr==='select'||scr==='help'||scr==='badges'||scr==='act'||scr==='daily'||(!G&&(scr==='ws'||scr==='shared')))title();else if(scr){if(G&&!G.won)show(null);else title();}return;}
  if((e.key==='p'||e.key==='P')&&G&&!scr&&!G.won){pause();e.preventDefault();return;}
  if((e.key==='r'||e.key==='R')&&G&&!scr&&!G.won){if(G.chal)chalGo();else startLevel(G.i);e.preventDefault();return;}
  if((e.key==='Enter'||e.key===' ')&&scr){var p=root.querySelector('.pk-scr.on .pk-btn.pri')||(scr==='title'&&!$('.pk-inst.on')?root.querySelector('.pk-scr.on .pk-go'):null);if(p&&document.activeElement===document.body){p.click();e.preventDefault();}}
  e.stopPropagation();}
/* arrow keys in the menus move the focus to the nearest button that way */
function navMove(key){var bs=[].slice.call(root.querySelectorAll('.pk-scr.on button:not([disabled]),.pk-scr.on a[href],.pk-inst.on button')).filter(function(b){return b.offsetWidth>0;});if(!bs.length)return;
  var cur=document.activeElement;if(bs.indexOf(cur)<0){var f=root.querySelector('.pk-scr.on .pk-go,.pk-scr.on .pk-btn.pri')||bs[0];f.focus();return;}
  var r=cur.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=key==='ArrowRight'?1:key==='ArrowLeft'?-1:0,dy=key==='ArrowDown'?1:key==='ArrowUp'?-1:0,best=null,bd=1e9;
  bs.forEach(function(b){if(b===cur)return;var q=b.getBoundingClientRect(),x=q.left+q.width/2-cx,y=q.top+q.height/2-cy,along=x*dx+y*dy,across=Math.abs(x*dy-y*dx);if(along<4)return;var d=along+across*2;if(d<bd){bd=d;best=b;}});
  if(best)best.focus();}
function ku(e){if(!running)return;var k=KM[e.code];if(k){keys[k]=0;keyVec();e.preventDefault();e.stopPropagation();}}
function blur(){keys={};keyVec();if(G&&!scr&&running)pause();}
/* in landscape mode on a phone held upright the whole game is turned 90°, so screen points are turned back */
function lp(t){if(LAND)return [t.clientY,innerWidth-t.clientX];var r=$('.pk-stage').getBoundingClientRect();return [t.clientX-r.left,t.clientY-r.top];}
function td(e){if(scr||!G)return;var t=e.changedTouches?e.changedTouches[0]:e;if(e.target.closest('.pk-top,.pk-bot,.pk-inst'))return;
  var q=lp(t);joy={id:t.identifier,ox:q[0],oy:q[1]};var j=$('.pk-joy');j.style.left=q[0]+'px';j.style.top=q[1]+'px';j.classList.add('on');$('.pk-joy i').style.transform='';e.preventDefault();}
function tm(e){if(!joy)return;var t=null;for(var i=0;i<e.changedTouches.length;i++)if(e.changedTouches[i].identifier===joy.id)t=e.changedTouches[i];if(!t)return;
  var q=lp(t),dx=q[0]-joy.ox,dy=q[1]-joy.oy,d=Math.hypot(dx,dy),max=44;
  if(d>max){joy.ox=q[0]-dx/d*max;joy.oy=q[1]-dy/d*max;var j=$('.pk-joy');j.style.left=joy.ox+'px';j.style.top=joy.oy+'px';dx=dx/d*max;dy=dy/d*max;d=max;}
  var m=d<6?0:Math.min(1,(d-6)/(max-16));input.x=d?dx/d*m:0;input.y=d?dy/d*m:0;$('.pk-joy i').style.transform='translate('+dx+'px,'+dy+'px)';e.preventDefault();}
function te(e){if(!joy)return;for(var i=0;i<e.changedTouches.length;i++)if(e.changedTouches[i].identifier===joy.id){joy=null;input.x=input.y=0;$('.pk-joy').classList.remove('on');keyVec();}}
function pollPad(){if(!navigator.getGamepads)return;var ps=navigator.getGamepads(),p=null;for(var i=0;i<ps.length;i++)if(ps[i]){p=ps[i];break;}if(!p){if(gp){gp=false;keyVec();}return;}
  var x=p.axes[0]||0,y=p.axes[1]||0;if(p.buttons[14]&&p.buttons[14].pressed)x=-1;if(p.buttons[15]&&p.buttons[15].pressed)x=1;if(p.buttons[12]&&p.buttons[12].pressed)y=-1;if(p.buttons[13]&&p.buttons[13].pressed)y=1;
  if(Math.hypot(x,y)>.2){gp=true;input.x=x;input.y=y;}else if(gp){gp=false;input.x=input.y=0;keyVec();}
  var st=p.buttons[9]&&p.buttons[9].pressed;if(st&&!pollPad.st){if(scr==='pause')resume();else if(!scr&&G)pause();}pollPad.st=st;}
/* ---------- screens ---------- */
function ovfMark(){var c=root.querySelector('.pk-scr.on .pk-card');if(c)c.classList.toggle('pk-ovf',c.scrollHeight>c.clientHeight+2);}
function show(name){scr=name;requestAnimationFrame(ovfMark);root.classList.toggle('pk-scron',!!name);if(name!=='title')instHide();if(name)offerHide();if(!G&&!DEMO&&name)demo();root.classList.toggle('pk-demo',!G&&!!DEMO&&!DEMO.edit);root.classList.toggle('pk-editing',!!EDIT&&!name&&!G);if(EDIT&&!name)requestAnimationFrame(function(){root.style.setProperty('--edh',$('.pk-ed').offsetHeight+'px');fit();});root.querySelectorAll('.pk-scr').forEach(function(s){s.classList.toggle('on',s.dataset.s===name);});var ae=document.activeElement;if(ae&&ae.closest&&ae.closest('.pk-scr')&&!ae.closest('.pk-scr.on'))ae.blur();
  $('.pk-pause').style.visibility=name?'hidden':'visible';$('.pk-stats').style.visibility=G?'visible':'hidden';if(!G){$('.pk-brand i').textContent='';$('.pk-tip').textContent='';}
  AU.muffle(!!name);if(name){var b=root.querySelector('.pk-scr.on .pk-btn.pri')||root.querySelector('.pk-scr.on .pk-btn');if(b&&!touch)setTimeout(function(){var f=document.activeElement;if(f&&f.tagName==='INPUT'&&root.contains(f))return;try{b.focus({preventScroll:true});}catch(e){}},60);}}
function tile(a,ic,t,sub,cls){return '<button class="pk-tile'+(cls?' '+cls:'')+'" data-act="'+a+'" type="button"><i>'+ic+'</i><b>'+t+'</b>'+(sub?'<small>'+sub+'</small>':'<small>&nbsp;</small>')+'</button>';}
function title(){if(UPD){location.reload();return;}leaving();EDIT=null;setTimeout(function(){if(scr==='title')instAsk();},1400);if(DEMO&&DEMO.edit)DEMO=null;var s=$('[data-s="title"]'),dn=PKD.dayNo(),dd=SV.daily[dn],stk=streak(),nx=Math.min(LV.length,SV.open)-1,ac=ACT[actOf(nx)],fin=SV.open>LV.length,
    nb=0;LV.forEach(function(_,i){if(SV.best[i])nb++;});var pct=Math.round(nb/LV.length*100),fsT=false;
  s.innerHTML='<div class="pk-hub"><div class="pk-hl"><p class="pk-logo">PAKET</p><p class="pk-tag">'+L2('Güvenlik duvarından kaç.','Escape the firewall.')+'</p>'
   +'<p class="pk-sub">'+L2('Bir veri paketisin. Kırmızı tarayıcılara değmeden anahtarları topla ve çıkışa ulaş. '+LV.length+' bölüm, '+ACT.length+' perde; her biri çözücüyle kanıtlandı, son perde neredeyse imkânsız.','You are a data packet. Grab every key without touching a red scanner and reach the exit. '+LV.length+' levels in '+ACT.length+' acts, each proven beatable by a solver; the last act is close to impossible.')+'</p>'
   +'<div class="pk-chips"><span>★ <b>'+starsAll()+'</b>/'+LV.length*3+'</span><span>Σ <b>'+SV.deaths+'</b> '+L2('ölüm','deaths')+'</span><span>🏅 <b>'+nBadges()+'</b>/'+BADGES.length+'</span></div></div>'
   +'<div class="pk-hr"><button class="pk-go" data-act="play" type="button" style="--ac:'+ac.c+'"><small>'+(fin?L2('HEPSİ BİTTİ · SON BÖLÜM','ALL CLEAR · FINAL LEVEL'):(SV.open>1?L2('DEVAM ET','CONTINUE'):L2('BAŞLA','START'))+' · '+L2('PERDE ','ACT ')+(actOf(nx)+1)+' · '+upTR(ac.n[tr()?0:1]))+'</small><b>'+String(nx+1).padStart(2,'0')+' · '+esc(nm(nx))+'</b><i style="width:'+pct+'%"></i><span class="pl" aria-hidden="true">▶</span></button>'
   +'<button class="pk-daily" data-act="daily" type="button"><span class="sun">☀</span><span><b>'+L2('Günün paketi','Daily packet')+' #'+dn+'</b><small>'+(dd?L2('Bugün geçildi · ','Cleared today · ')+fmt(dd.t)+' · '+dd.d+' '+L2('ölüm','deaths'):L2('Herkese aynı, her gün yeni bir bölüm','Same level for everyone, new every day'))+'</small></span>'+(stk?'<span class="stk">🔥 '+stk+'</span>':'')+'</button>'
   +'<div class="pk-tiles">'+tile('select','⌗',L2('Bölümler','Levels'),L2('%'+pct+' tamam',pct+'% done'))+tile('ws','✎',L2('Atölye','Workshop'),L2('Kendi bölümün','Your own levels'),'new')+tile('badges','🏅',L2('Rozetler','Badges'),nBadges()+' / '+BADGES.length)
   +tile('help','?',L2('Nasıl oynanır','How to play'),touch?L2('sürükle ve kaç','drag to move'):L2('ok tuşları · WASD','arrows · WASD'))+tile('opts','⚙',L2('Ayarlar','Settings'),L2('ses, müzik, rahat mod','sound, music, relaxed'))
   +(fsT?(fsOk()?tile('fs','⛶',L2('Tam ekran','Fullscreen'),L2('yatay oyna','play sideways')):tile('fs','⟳',L2('Yatay mod','Landscape'),SV.opt.land?L2('açık','on'):L2('kapalı','off'))):tile('race','⚔',L2('Yarış','Race'),L2('canlı · meydan oku','live · challenge'),'new'))+'</div></div>'
   +'<p class="pk-cred">'+L2('The World\'s Hardest Game\'den esinlenildi · tasarım ve kod: ','Inspired by The World\'s Hardest Game · design and code by ')+'<a href="https://numan-ak.github.io/" target="_blank" rel="noopener">Numan AK</a> · '+L2('ses kayıtları: Kenney (CC0)','recorded sounds: Kenney (CC0)')+'</p></div>';
  G=null;show('title');}
function about(){var s=$('[data-s="fsh"]');
  s.innerHTML='<div class="pk-card"><p class="pk-h"><small>'+L2('HAKKINDA','ABOUT')+'</small>'+L2('Paket nasıl yapıldı','How Paket was made')+'</p><div class="pk-help">'
   +'<div><b>🧠</b><span>'+L2('Her bölüm, oyuncunun hitbox\'ından büyük bir kutuyla çalışan bir BFS çözücüden geçer; çözücü geçemezse bölüm oyuna girmez.','Every level goes through a BFS solver that plays with a larger hitbox than yours; if it cannot win, the level does not ship.')+'</span></div>'
   +'<div><b>🎲</b><span>'+L2('Zorluk, tereddüt eden ve fazla kayan bir insan modeliyle yüzlerce kez oynatılarak ölçüldü; bölümler bu sayıya göre sıralandı.','Difficulty was measured by letting a human model that hesitates and overshoots play each level hundreds of times; the order follows that number.')+'</span></div>'
   +'<div><b>☀</b><span>'+L2('Günün paketi tarihten üretilir, aynı çözücüyle doğrulanır; herkes aynı bölümü oynar.','The daily packet is generated from the date and checked by the same solver; everyone gets the same level.')+'</span></div>'
   +'<div><b>✎</b><span>'+L2('Atölyede yaptığın bölüm linkin içinde taşınır; sunucu yok, veri toplanmaz.','A workshop level travels inside its link: no server, no accounts.')+'</span></div></div>'
   +'<p class="pk-sub pk-legal"><a href="https://numan-ak.github.io/paket/gizlilik.html'+(tr()?'':'#en')+'" target="_blank" rel="noopener">'+L2('Gizlilik','Privacy')+'</a> · <a href="https://numan-ak.github.io/paket/kurallar.html'+(tr()?'':'#en')+'" target="_blank" rel="noopener">'+L2('Kullanım koşulları','Terms of use')+'</a> · <a href="mailto:numanak42@gmail.com">'+L2('Destek','Support')+'</a></p>'
   +'<div class="pk-acts"><a class="pk-btn" href="https://github.com/numan-ak/paket" target="_blank" rel="noopener" style="text-decoration:none;display:inline-grid;place-items:center">GitHub</a><button class="pk-btn pri" data-act="title" type="button">← '+L2('Geri','Back')+'</button></div></div>';show('fsh');}
function select(){leaving();var s=$('[data-s="select"]'),h='';
  var TC=ACT.map(function(a){return 'rgb('+a.c+')';}),tot=0;
  LV.forEach(function(d,i){var b=SV.best[i],lock=i+1>SV.open;if(b)tot+=b.s;if(i%5===0)h+=(i?'</div>':'')+'<div class="pk-tier"><i style="background:'+TC[actOf(i)]+'"></i>'+L2('Perde ','Act ')+(actOf(i)+1)+' · '+ACT[actOf(i)].n[tr()?0:1]+'</div><div class="pk-grid">';
    h+='<button class="pk-lv" type="button" data-act="lv" data-i="'+i+'"'+(lock?' disabled aria-label="'+L2('Kilitli','Locked')+'"':' aria-label="'+(i+1)+' · '+esc(nm(i))+'"')+'><b>'+(lock?'🔒':String(i+1).padStart(2,'0'))+'</b><span>'+esc(nm(i))+'</span><i>'+(b?starHtml(b.s).replace(/<span class="off">★<\/span>/g,'☆'):'&nbsp;')+'</i></button>';});
  s.innerHTML='<div class="pk-card"><div class="pk-selbar"><button class="pk-btn pk-back" data-act="title" type="button">← '+L2('Geri','Back')+'</button></div><p class="pk-h"><small>'+L2('BÖLÜM SEÇ','SELECT LEVEL')+' · '+tot+' / '+LV.length*3+' ★ · Σ '+SV.deaths+' '+L2('ölüm','deaths')+'</small>'+L2('Güvenlik duvarı','The firewall')+'</p><div class="pk-sel">'+h+'</div></div></div>';
  show('select');var n=Math.min(LV.length,SV.open)-1,c=s.querySelector('.pk-card'),el=s.querySelector('.pk-lv[data-i="'+n+'"]'),y=0;if(n>=5&&c&&el){var t=el.closest('.pk-grid').previousElementSibling||el;for(;t;t=t.offsetParent)y+=t.offsetTop;for(t=c;t;t=t.offsetParent)y-=t.offsetTop;c.scrollTop=Math.max(0,y-60);}}
function help(){var s=$('[data-s="help"]');
  var sq='<svg width="30" height="30" viewBox="0 0 30 30"><rect x="6" y="6" width="18" height="18" fill="#2ef59a" stroke="#cffff0"/><rect x="10" y="10" width="10" height="10" fill="#03140c"/></svg>',
      dot='<svg width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="9" fill="#ff3b5c"/><circle cx="15" cy="15" r="2.5" fill="#fff"/></svg>',
      key='<svg width="30" height="30" viewBox="0 0 30 30"><path d="M15 5l10 10-10 10L5 15z" fill="#ffc65c" stroke="#fff3cf"/></svg>',
      zone='<svg width="30" height="30" viewBox="0 0 30 30"><rect x="3" y="3" width="24" height="24" rx="3" fill="rgba(46,245,154,.25)" stroke="#2ef59a"/></svg>';
  s.innerHTML='<div class="pk-card"><p class="pk-h"><small>'+L2('NASIL OYNANIR','HOW TO PLAY')+'</small>'+L2('Kurallar basit','The rules are simple')+'</p><div class="pk-help">'
   +'<div>'+sq+'<span>'+L2('Sen bu paketsin. Klavyede ok tuşları veya WASD, telefonda ekranda parmağını sürükle. Oyun kolu da çalışır.','This is you. Arrow keys or WASD on a keyboard; on a phone, drag anywhere. Gamepads work too.')+'</span></div>'
   +'<div>'+dot+'<span>'+L2('Tarayıcılara değersen paket düşer ve son güvenli noktadan başlarsın.','Touch a scanner and you drop back to the last safe spot.')+'</span></div>'
   +'<div>'+key+'<span>'+L2('Bütün anahtarları topla; çıkış kilidi ancak o zaman açılır.','Collect every key; the exit only unlocks then.')+'</span></div>'
   +'<div>'+zone+'<span>'+L2('Yeşil alanlar güvenli. Ortadakiler kontrol noktasıdır, o ana kadarki anahtarları da kaydeder.','Green zones are safe. Middle ones are checkpoints and keep the keys you hold.')+'</span></div>'
   +'<div><svg width="30" height="30" viewBox="0 0 30 30"><rect x="11" y="3" width="8" height="24" fill="#ff7a3d" stroke="#ffd2b0"/></svg><span>'+L2('Turuncu kapılar zamanla açılıp kapanır; kapanırken içinde kalma.','Orange gates open and close on a timer; don\'t be inside when they shut.')+'</span></div>'
   +'<div><svg width="30" height="30" viewBox="0 0 30 30"><line x1="3" y1="15" x2="27" y2="15" stroke="#ff6e6e" stroke-width="3"/><line x1="3" y1="22" x2="27" y2="22" stroke="#ff6e6e" stroke-width="1" stroke-dasharray="3 4"/></svg><span>'+L2('Lazerler: kesikli çizgi, ateşlenmek üzere demek.','Lasers: a dashed line means one is about to fire.')+'</span></div>'
   +'<div><svg width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="10" fill="rgba(190,140,255,.2)" stroke="#c9a6ff" stroke-width="2" stroke-dasharray="5 3"/></svg><span>'+L2('Mor pedler ışınlar; numaralı anahtarlar sırayla alınır.','Purple pads teleport you; numbered keys go in order.')+'</span></div>'
   +'</div><div class="pk-acts"><button class="pk-btn pri" data-act="play" type="button">'+L2('Anladım, başla','Got it, play')+'</button><button class="pk-btn" data-act="about" type="button">ⓘ '+L2('Nasıl yapıldı','How it was made')+'</button><button class="pk-btn" data-act="title" type="button">← '+L2('Geri','Back')+'</button></div></div>';
  show('help');}
function pause(){if(!G||G.won)return;if(G.race){raceForfeitAsk();return;}var s=$('[data-s="pause"]');
  s.innerHTML='<div class="pk-card"><p class="pk-h"><small>'+L2('DURAKLATILDI','PAUSED')+'</small>'+tagOf(G.i)+' · '+esc(nm(G.i))+'</p><p class="pk-sub">'+DEF(G.i).tip[tr()?0:1]+'</p>'
   +'<div class="pk-acts"><button class="pk-btn pri" data-act="resume" type="button">'+L2('Devam','Resume')+'</button>'+(G.i<LV.length&&hasPath(G.i)&&!G.ghost&&!G.chal?'<button class="pk-btn" data-act="hint" type="button">💡 '+L2('İpucu','Hint')+' · '+(hintsAvail()?hintsAvail()+' '+L2('hak','left'):L2(hintNext()+' bölüm sonra','in '+hintNext()+' levels'))+'</button>':'')+'<button class="pk-btn" data-act="retry" type="button">'+L2('Baştan başla','Restart level')+'</button>'+(G.i===CUS&&CUSTOM.from==='edit'?'<button class="pk-btn" data-act="edback" type="button">✎ '+L2('Editöre dön','Editor')+'</button>':G.i===CUS&&CUSTOM.from==='ws'?'<button class="pk-btn" data-act="ws" type="button">✎ '+L2('Atölye','Workshop')+'</button>':(G.i<LV.length?'<button class="pk-btn" data-act="select" type="button">⌗ '+L2('Bölümler','Levels')+'</button>':''))+'<button class="pk-btn" data-act="title" type="button">⌂ '+L2('Ana menü','Main menu')+'</button><button class="pk-btn" data-act="opts" type="button">⚙ '+L2('Ayarlar','Settings')+'</button></div></div>';
  if(G){G.banner=0;$('.pk-banner').classList.remove('on');}keys={};keyVec();show('pause');}
function resume(){show(null);last=0;}
var optBack='title';
function opts(back){if(back)optBack=back;var s=$('[data-s="opts"]'),o=SV.opt;
  function sw(k,t,d){return '<button class="pk-opt" type="button" role="switch" data-act="opt" data-i="'+k+'" aria-checked="'+!!o[k]+'"><span><b>'+t+'</b><small>'+d+'</small></span><span class="pk-sw"></span></button>';}
  s.innerHTML='<div class="pk-card"><p class="pk-h"><small>'+L2('AYARLAR','SETTINGS')+'</small>'+L2('Oyunu kendine göre ayarla','Make it yours')+'</p><div class="pk-opts">'
   +sw('sfx',L2('Efekt sesleri','Sound effects'),L2('Anahtar, ölüm, kontrol noktası, kıl payı…','Keys, deaths, checkpoints, near misses…'))
   +sw('mus',L2('Müzik','Music'),L2('Bölümler zorlaştıkça katman eklenir','Layers build up as the levels get harder'))
   +sw('assist',L2('Rahat mod','Relaxed mode'),L2('Tarayıcılar %30 daha yavaş; bölüm başına en fazla 2 yıldız','Scanners 30% slower; at most 2 stars per level'))
   +'<button class="pk-opt" type="button" role="switch" data-act="opt" data-i="chat" aria-checked="'+(o.chat!==false)+'"><span><b>'+L2('Online sohbet','Online chat')+'</b><small>'+L2('Kapalıyken yarış odalarında mesaj görmez ve yazamazsın','When off you neither see nor send messages in race rooms')+'</small></span><span class="pk-sw"></span></button>'
   +(fsOk()&&!touch&&!APP?'<button class="pk-opt" type="button" data-act="fs" role="switch" aria-checked="'+!!fsEl()+'"><span><b>'+L2('Tam ekran','Fullscreen')+'</b><small>'+L2('Telefonda oyuna başlarken otomatik açılır','Turns on by itself when you start on a phone')+'</small></span><span class="pk-sw"></span></button>':'')
   +'</div><div class="pk-acts"><button class="pk-btn pri" data-act="optback" type="button">'+L2('Tamam','Done')+'</button></div></div>';
  show('opts');}
/* ---------- fullscreen ---------- */
function fsOk(){var r=root||document.documentElement;return !!(r.requestFullscreen||r.webkitRequestFullscreen);}
function fsEl(){return document.fullscreenElement||document.webkitFullscreenElement;}
var LAND=false;
/* landscape mode: iPhone cannot lock the screen to landscape, so when the phone is held upright the game
   turns itself 90°; turning the phone sideways for real switches back to the normal layout */
/* phones and tablets always play sideways: held upright, the whole game turns 90° */
function landApply(){var want=touch&&innerHeight>innerWidth;if(want!==LAND){LAND=want;root.classList.toggle('pk-land',LAND);if(LAND&&!landApply.told&&running){landApply.told=1;setTimeout(function(){flash(L2('Telefonu sola yatır','Turn your phone left'),'⟳');},600);}}
  if(LAND){root.style.width=innerHeight+'px';root.style.height=innerWidth+'px';root.style.left=innerWidth+'px';}else{root.style.width=root.style.height=root.style.left='';}}
var STANDALONE=matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches||navigator.standalone===true;
/* "add to home screen": the browser's own install dialog where there is one (Chrome, Edge, Android), written steps where
   there isn't (iPhone/iPad, Safari on a Mac). Only on the game's own page, never inside the installed app; asked at most
   once a day and never again after two "not now"s or an install. */
var INST={ev:null,shown:0};
var UA=navigator.userAgent,IOS=/iPhone|iPad|iPod/.test(UA)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),MACSAFARI=!IOS&&/Macintosh/.test(UA)&&/Safari\//.test(UA)&&!/Chrome|Chromium|Edg|Firefox/.test(UA);
try{addEventListener('beforeinstallprompt',function(e){e.preventDefault();INST.ev=e;if(scr==='title')setTimeout(instAsk,600);});
  addEventListener('appinstalled',function(){SV.inst={done:1};save();instHide();EV('kurulum/kuruldu');});}catch(e){}
function instHide(){var b=$('.pk-inst');if(b)b.classList.remove('on');}
function instAsk(){if(APP)return;try{if(localStorage.getItem('welcome.paket')||document.getElementById('install-welcome'))return;}catch(e){} /* the welcome screen already asked */
  if(!STANDALONE_URL||STANDALONE||INST.shown||G||EDIT)return;var st=SV.inst||{};if(st.done||(st.no||0)>=2)return;
  var today=new Date().toDateString();if(st.last===today)return;
  var how=INST.ev?'native':IOS?'ios':MACSAFARI?'mac':null;if(!how)return;
  INST.shown=1;SV.inst={no:st.no||0,last:today};save();
  var txt=how==='native'?L2('Tam ekran açılır, internet olmadan da oynanır.','Opens full screen and plays offline.')
    :how==='ios'?L2('Safari\'de <kbd>Paylaş ⬆</kbd> (ya da <kbd>•••</kbd>) menüsünden <b>Ana Ekrana Ekle</b>\'ye dokun. Tam ekran açılır, internet olmadan da oynanır.','In Safari open <kbd>Share ⬆</kbd> (or <kbd>•••</kbd>) and tap <b>Add to Home Screen</b>. Opens full screen and plays offline.')
    :L2('Menüden <b>Dosya → Dock\'a Ekle</b>. Ayrı bir uygulama gibi açılır, internet olmadan da oynanır.','Choose <b>File → Add to Dock</b>. Opens like its own app and plays offline.');
  var b=$('.pk-inst');b.innerHTML='<div class="r"><img class="ic" src="icon-192.png" alt="" width="40" height="40"><div><b>'+(touch?L2('Paket\'i ana ekrana ekle','Add Paket to your home screen'):L2('Paket\'i bilgisayarına yükle','Install Paket on this computer'))+'</b><br>'+txt+'</div></div>'
   +'<div class="bt"><button class="pk-btn" type="button" data-act="instno">'+L2('Şimdi değil','Not now')+'</button>'+(how==='native'?'<button class="pk-btn pri" type="button" data-act="instyes">'+L2('Yükle','Install')+'</button>':'<button class="pk-btn pri" type="button" data-act="instok">'+L2('Tamam','Got it')+'</button>')+'</div>';
  requestAnimationFrame(function(){b.classList.add('on');});EV('kurulum/soruldu/'+how);}
function lockLand(){try{if(screen.orientation&&screen.orientation.lock)screen.orientation.lock('landscape').catch(function(){});}catch(e){}}
/* fullscreen on a phone also turns the game sideways; where the browser has no fullscreen (iPhone Safari) it explains the home-screen app instead */
function toggleFs(){if(!fsOk())return;try{if(fsEl()){try{screen.orientation.unlock();}catch(e){}(document.exitFullscreen||document.webkitExitFullscreen).call(document);}
  else{var p=(root.requestFullscreen||root.webkitRequestFullscreen).call(root,{navigationUI:'hide'});if(p&&p.then)p.then(function(){if(touch)lockLand();}).catch(function(){});else if(touch)setTimeout(lockLand,200);}}catch(e){}}
function autoFs(){if(touch&&fsOk()&&!fsEl())toggleFs();}
function fsHint(){var s=$('[data-s="fsh"]'),back=G&&!G.won?'resume':'title';s.innerHTML='<div class="pk-card"><p class="pk-h"><small>'+L2('TAM EKRAN','FULLSCREEN')+'</small>'+L2('Paket\'i uygulama olarak kur','Install Paket as an app')+'</p>'
   +'<p class="pk-sub">'+L2('iPhone\'da Safari oyunları tam ekrana almaz. Alttaki Paylaş düğmesine dokun, sonra <b>Ana Ekrana Ekle</b>\'yi seç: Paket ana ekranında kendi simgesiyle açılır, adres çubuğu olmadan ve yatay oynanır. Telefonunu yan çevirmen yeterli.','On iPhone, Safari does not let games go fullscreen. Tap the Share button, then <b>Add to Home Screen</b>: Paket opens from its own icon with no address bar and plays sideways. Just turn your phone.')+'</p>'
   +'<div class="pk-acts"><button class="pk-btn pri" data-act="'+back+'" type="button">'+L2('Tamam','OK')+'</button></div></div>';show('fsh');}
function act(a,i){if(competeAct(a,i))return;
  if(a==='play'){autoFs();startLevel(Math.min(LV.length,SV.open)-1);EV('basla');}
  else if(a==='select')select();else if(a==='help')help();else if(a==='title')title();
  else if(a==='lv'){autoFs();startLevel(+i);}
  else if(a==='lvgo'){startLevel(+i,true);}
  else if(a==='opts')opts(scr&&scr!=='pause'&&scr!=='title'?scr:G?'pause':'title');else if(a==='optback'){if(optBack==='pause'&&G)pause();else if(optBack&&optBack!=='title'&&optBack!=='pause')show(optBack);else title();}
  else if(a==='opt'){SV.opt[i]=i==='chat'?SV.opt.chat===false:!SV.opt[i];save();if(i==='sfx')AU.set('sfx',SV.opt.sfx);if(i==='mus')AU.set('mus',SV.opt.mus);if(i==='assist'&&G&&G.race){SV.opt.assist=!SV.opt.assist;save();flash(L2('Yarışın modu yarış bitene kadar değişmez.','The race mode stays until the race ends.'),'⚔');}else if(i==='assist'&&G){G.assist=SV.opt.assist;if(G.assist)G.aUsed=true;hud();}if(i==='land'){landApply();setTimeout(fit,60);}opts();var fo=root.querySelector('.pk-scr.on [data-i="'+i+'"]');if(fo&&!touch)setTimeout(function(){try{fo.focus({preventScroll:true});}catch(e){}},80);}
  else if(a==='fs'){var wasOpts=scr==='opts';toggleFs();if(wasOpts&&fsOk())setTimeout(opts,250);else if(fsOk())setTimeout(title,300);}
  else if(a==='resume')resume();else if(a==='retry'){if(G&&G.chal)chalGo();else startLevel(G.i);}
  else if(a==='next')startLevel(Math.min(LV.length-1,G.i+1));

  else if(a==='daily'){autoFs();startDaily();}else if(a==='badges')badgeScreen();else if(a==='gc')NAT('gc');else if(a==='dshare')shareDaily();
  else if(a==='ws')workshop();else if(a==='wsnew'){if(myFull())return;var E0=blankLevel();saveMy(E0);edit(E0);}else if(a==='wsed')edit(SV.my[+i]);else if(a==='wsplay'){autoFs();playCustom(SV.my[+i],'ws');}
  else if(a==='wsshare')shareLevel(SV.my[+i]);else if(a==='wsdel'){var bt=root.querySelector('[data-act="wsdel"][data-i="'+i+'"]');if(bt&&bt.dataset.sure){SV.my.splice(+i,1);save();workshop();}else if(bt){bt.dataset.sure=1;bt.textContent=L2('Emin misin?','Sure?');}}
  else if(a==='edtool'&&i==='clear'){var E4=EDIT.E,b4=blankLevel();EDIT.pa=null;E4.m=b4.m.map(function(r){return r.map(function(c){return c==='k'?'.':c;});});E4.hz=[];E4.tp=[];E4.ord=false;E4.dark=false;edChanged();
    edMsg(L2('Bölüm temizlendi. Vazgeçtiysen ↶ ile geri al.','Level cleared. Changed your mind? ↶ undoes it.'));}
  else if(a==='hint')useHint();
  else if(a==='offno'){offerHide();EV('teklif/hayir');}
  else if(a==='offrelax'){offerHide();SV.opt.assist=true;save();if(G){G.assist=true;G.aUsed=true;hud();}flash(L2('Rahat mod açık. Ayarlardan kapatabilirsin.','Relaxed mode on. Turn it off in Settings.'),'🐢');EV('teklif/rahat');}
  else if(a==='instno'){var st=SV.inst||{};st.no=(st.no||0)+1;SV.inst=st;save();instHide();EV('kurulum/hayir');}
  else if(a==='instok'){var st2=SV.inst||{};st2.no=(st2.no||0)+1;SV.inst=st2;save();instHide();EV('kurulum/tamam');}
  else if(a==='instyes'){instHide();var ev=INST.ev;INST.ev=null;if(ev){ev.prompt();if(ev.userChoice)ev.userChoice.then(function(c){EV('kurulum/secim/'+(c&&c.outcome==='accepted'?'evet':'hayir'));if(c&&c.outcome==='accepted'){SV.inst={done:1};save();}});}}
  else if(a==='edundo')edHist(-1);else if(a==='edredo')edHist(1);
  else if(a==='edtool'&&(i==='dark'||i==='ord')){var E3=EDIT.E;EDIT.pa=null;if(i==='dark'){E3.dark=!E3.dark;edMsg(E3.dark?L2('Karanlık açık: oyuncu yalnızca çevresini görür. Düzenlerken her şey görünür kalır.','Dark on: the player only sees around itself. Everything stays visible while you edit.'):L2('Karanlık kapalı.','Dark off.'));}
    else{setOrd(E3,!E3.ord);edMsg(E3.ord?L2('Sıralı anahtarlar: numara sırasıyla toplanır. Numaralar koyduğun sırayla verilir.','Ordered keys: collected by number, numbered in the order you place them.'):L2('Anahtarlar istenen sırayla toplanabilir.','Keys can be collected in any order.'));}
    edChanged();}
  else if(a==='edtool'){EDIT.tool=i;EDIT.pa=null;edBar();var hint={wall:L2('Duvar: sürükleyerek çiz.','Wall: drag to draw.'),floor:L2('Zemin: duvarları sürükleyerek sil.','Floor: drag to clear walls.'),S:L2('Başlangıç bölgesini boya.','Paint the start zone.'),E:L2('Çıkış bölgesini boya.','Paint the exit zone.'),C:L2('Kontrol noktası: güvenli bölge boya, ölünce buradan devam edilir.','Checkpoint: paint a safe zone; after a death you respawn here.'),k:L2('Anahtar koy ya da kaldır (en fazla '+MAXK+'). Sıralı için ① düğmesi.','Place or remove a key (max '+MAXK+'). ① makes them ordered.'),O:L2('Yörünge: önce merkeze, sonra yarıçap için bir noktaya dokun.','Orbit: tap the centre, then a point for the radius.'),N:L2('Çark: merkeze ve kolların uzanacağı yere dokun; iki kol halkalar halinde döner.','Spinner: tap the centre and the arm length; two arms of dots turn.'),Y:L2('Dönen lazer: merkeze ve kolun ucuna dokun.','Laser arm: tap the centre and the tip.'),D:L2('Kapı: iki köşeye dokun; açılıp kapanan bir blok.','Door: tap two corners; a block that opens and shuts.'),T:L2('Işınlanma: iki boş hücreye dokun, birbirine bağlanır.','Teleport: tap two empty cells to link them.'),rv:L2('Geri dönüş: bir yörünge, çark ya da dönen lazere dokun; yarım tur dönüp aniden geri döner.','Swing: tap an orbit, spinner or laser arm; it turns half a circle and suddenly swings back.'),ph:L2('Zamanlama: bir tehlikeye dokun, çeyrek periyot kayar. Aynı ritimdeki tehlikeleri böyle ayır.','Timing: tap a hazard to shift it by a quarter period. Use it to break up hazards that move in step.'),L:L2('Tarayıcı: iki noktaya dokun, arasında gidip gelir.','Scanner: tap two points; it moves back and forth.'),P:L2('Döngü: iki çapraz köşeye dokun, etrafında döner.','Loop: tap two opposite corners; it circles the box.'),Z:L2('Lazer: iki noktaya dokun, aralıklarla yanar.','Laser: tap two points; it fires in bursts.'),x:L2('Silmek istediğin tehlikeye ya da pede dokun.','Tap a hazard or pad to delete it.')};edMsg(hint[i]||'');}
  else if(a==='edspeed'){var E1=EDIT.E;E1.sp=E1.sp===1?.75:E1.sp<1?1.25:1;edChanged();}else if(a==='edproof')edProof();else if(a==='edplay'){autoFs();playCustom(EDIT.E,'edit');}
  else if(a==='edshare'){if(EDIT.E.proof&&EDIT.E.proof.ok)shareLevel(EDIT.E);}else if(a==='edexit')workshop();else if(a==='edback'){var E2=CUSTOM.E,ed=CUSTOM.ed;leaving();G=null;edit(E2);
    /* back from a test run: the undo history and the chosen tool are still there */
    if(ed&&ed.E===E2){EDIT.undo=ed.undo;EDIT.redo=ed.redo;EDIT.cur=snap(E2);act('edtool',ed.tool);}}
  else if(a==='shplay'){autoFs();playCustom(SHARED,'shared');}else if(a==='shcopy'){if(myFull())return;var E3=JSON.parse(JSON.stringify(scr!=='shared'&&CUSTOM&&CUSTOM.E||SHARED));E3.id=Date.now().toString(36);saveMy(E3);G=null;edit(E3);}
  else if(a==='about')about();
  else if(a==='close')close();
  else if(a==='share'){var tt=0,dd=0,ss=0;LV.forEach(function(_,k){var b=SV.best[k];if(b){tt+=b.t;dd+=b.d;ss+=b.s;}});
    var txt=L2('Paket\'i bitirdim: '+ss+'/'+LV.length*3+' ★, '+dd+' ölüm, '+fmt(tt)+'. Sen de dene: ','I beat Paket: '+ss+'/'+LV.length*3+' ★, '+dd+' deaths, '+fmt(tt)+'. Your turn: ')+(STANDALONE_URL||location.origin+'/paket/');
    if(navigator.share)navigator.share({text:txt}).catch(function(){});else if(navigator.clipboard)navigator.clipboard.writeText(txt).then(function(){if(window.toast)window.toast(L2('Panoya kopyalandı','Copied to clipboard'));});}}
/* ---------- open / close ---------- */
var prevFocus=null,prevOverflow='';
function open(opt){if(running)return;opt=opt||{};load();dropGhosts();if(!root)build();prevFocus=document.activeElement;prevOverflow=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';
  root.style.display='flex';shortApply();requestAnimationFrame(function(){shortApply();root.classList.add('on');});running=true;
  addEventListener('keydown',kd,true);addEventListener('keyup',ku,true);addEventListener('blur',blur);addEventListener('resize',function(){refit();requestAnimationFrame(ovfMark);});
  document.addEventListener('visibilitychange',vis);
  var st=$('.pk-stage');st.addEventListener('touchstart',td,{passive:false});st.addEventListener('touchmove',tm,{passive:false});st.addEventListener('touchend',te);st.addEventListener('touchcancel',te);
  AU.unlock();AU.load(SFXBASE);AU.tier(0);AU.music(SV.opt.mus);
  if(!open.ro){open.ro=1;if(window.ResizeObserver)new ResizeObserver(function(){if(running)fit();}).observe($('.pk-stage'));addEventListener('orientationchange',function(){if(running)refit();});if(window.visualViewport)visualViewport.addEventListener('resize',function(){if(running)refit();});
    document.addEventListener('gesturestart',function(e){if(running)e.preventDefault();});document.addEventListener('dblclick',function(e){if(running)e.preventDefault();});}
  landApply();fit();title();last=0;raf=requestAnimationFrame(frame);EV('acildi');
  var mh=/[#&]e=([A-Za-z0-9_-]+)/.exec(location.hash);if(competeHash(location.hash)){}else if(mh)openShared(mh[1]);
  /* deep links from the portfolio card: #gunluk opens today's packet, #atolye the workshop */
  else if(/^#(gunluk|daily)$/.test(location.hash)){startDaily();try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}}
  else if(/^#(atolye|workshop)$/.test(location.hash)){workshop();try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}}
  if(!open.hc){open.hc=1;addEventListener('hashchange',function(){if(!running)return;if(competeHash(location.hash))return;var m=/[#&]e=([A-Za-z0-9_-]+)/.exec(location.hash),h=location.hash;if(m){G=null;EDIT=null;openShared(m[1]);}
    else if(/^#(gunluk|daily)$/.test(h)){leaving();G=null;EDIT=null;startDaily();}else if(/^#(atolye|workshop)$/.test(h)){workshop();}});}
  addEventListener('pointerdown',function f(){AU.unlock();AU.music(SV.opt.mus);removeEventListener('pointerdown',f,true);},true);
  if(!STANDALONE_URL&&location.hash!=='#paket')try{history.replaceState(null,'',location.pathname+location.search+'#paket');}catch(e){}}
function shortApply(){root.classList.toggle('pk-short',root.offsetHeight<480);}
function refit(){landApply();shortApply();fit();clearTimeout(refit.t1);clearTimeout(refit.t2);refit.t1=setTimeout(function(){landApply();fit();},180);refit.t2=setTimeout(function(){landApply();fit();},600);}
function vis(){if(!running)return;if(document.hidden){AU.music(false);if(G&&!scr)pause();}else AU.music(SV.opt.mus);}
function close(){if(!running)return;telEnd();document.removeEventListener('visibilitychange',vis);running=false;cancelAnimationFrame(raf);root.classList.remove('on');setTimeout(function(){if(!running)root.style.display='none';},260);
  removeEventListener('keydown',kd,true);removeEventListener('keyup',ku,true);removeEventListener('blur',blur);removeEventListener('resize',refit);
  leaving();document.documentElement.style.overflow=prevOverflow;G=null;scr=null;keys={};input.x=input.y=0;AU.stopAll();if(fsEl())toggleFs();
  if(location.hash==='#paket')try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
  if(prevFocus&&prevFocus.focus)try{prevFocus.focus({preventScroll:true});}catch(e){}}
window.Paket={open:open,close:close,_win:function(){if(G&&!G.won)win();},_state:function(){return G;},_scr:function(x,y){return toScreen(x,y);},_edit:function(){return EDIT;},_levels:LV,_au:AU};
if(window.__paketQueued){window.__paketQueued=0;open();}
})();

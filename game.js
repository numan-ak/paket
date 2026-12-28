/* Paket · a firewall-escape game by Numan AK · inspired by The World's Hardest Game */
(function(){
/* Paket: shared game rules (used by the game and by the offline tools that prove and measure every level) */
var PK=(function(){
  var W=20,H=12,HALF=0.3,HR=0.22,KEY_R=0.45,SPEED=3.2,LASER_W=0.07;
  function tri(x){x-=Math.floor(x);return x<.5?x*2:2-x*2;}
  function frac(x){return x-Math.floor(x);}
  function inWin(f,w){return w[0]<=w[1]?(f>=w[0]&&f<w[1]):(f>=w[0]||f<w[1]);}
  /* ---- constructors (tile coordinates; .5 is added so (6,3) means the centre of tile 6,3) ---- */
  function L(ax,ay,bx,by,p,ph){return {k:'L',a:[ax+.5,ay+.5],b:[bx+.5,by+.5],p:p,ph:ph||0};}
  function O(cx,cy,r,p,ph,dir){return {k:'O',c:[cx+.5,cy+.5],r:r,p:p,ph:ph||0,dir:dir||1};}
  function R(x0,y0,x1,y1,p,ph,dir){var pts=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];if(dir===-1)pts.reverse();return {k:'P',pts:pts.map(function(q){return [q[0]+.5,q[1]+.5];}),p:p,ph:ph||0};}
  function SP(cx,cy,radii,p,ph,arms,dir,rev){var out=[];arms=arms||1;for(var a=0;a<arms;a++)radii.forEach(function(r){var o=O(cx,cy,r,p,ph||0,dir);o.ao=a/arms;if(rev)o.rev=1;out.push(o);});return out;}
  /* door: a block of wall tiles that is open only while the phase is inside the window [a,b) */
  function D(x,y,w,h,p,a,b,ph){return {k:'D',x:x,y:y,w:w,h:h,p:p,win:[a,b],ph:ph||0};}
  /* laser between two points (tile centres), live while the phase is inside [a,b) */
  function Z(ax,ay,bx,by,p,a,b,ph){return {k:'Z',a:[ax+.5,ay+.5],b:[bx+.5,by+.5],p:p,win:[a,b],ph:ph||0};}
  /* rotating beam(s) from a hub; len in tiles */
  function RZ(cx,cy,len,p,ph,dir,arms,rev){var z={k:'RZ',c:[cx+.5,cy+.5],len:len,p:p,ph:ph||0,dir:dir||1,arms:arms||1};if(rev)z.rev=1;return z;}
  /* rev: turns half a circle one way, then half a circle back, over one period, so the spin flips without warning */
  function swing(u){var f=u-Math.floor(u);return f<.5?f:1-f;}
  function turn(h,u){return h.rev?swing(u):u;}
  function prep(h){if(h.k==='P'){h.seg=[];h.len=0;for(var i=0;i<h.pts.length;i++){var a=h.pts[i],b=h.pts[(i+1)%h.pts.length],d=Math.hypot(b[0]-a[0],b[1]-a[1]);h.seg.push(d);h.len+=d;}}return h;}
  function pos(h,t){var u=t/h.p+h.ph;
    if(h.k==='L'){var f=tri(u);return [h.a[0]+(h.b[0]-h.a[0])*f,h.a[1]+(h.b[1]-h.a[1])*f];}
    if(h.k==='O'){var an=2*Math.PI*(turn(h,u)+(h.ao||0))*h.dir;return [h.c[0]+Math.cos(an)*h.r,h.c[1]+Math.sin(an)*h.r];}
    var d=(u-Math.floor(u))*h.len,i=0;while(d>h.seg[i]&&i<h.seg.length-1){d-=h.seg[i];i++;}
    var a=h.pts[i],b=h.pts[(i+1)%h.pts.length],f=h.seg[i]?d/h.seg[i]:0;return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];}
  function doorOpen(d,t){return inWin(frac(t/d.p+d.ph),d.win);}
  /* seconds until a door closes / a laser fires (for warnings), or -1 */
  function untilChange(o,t){var f=frac(t/o.p+o.ph),edge=(o.k==='D')?o.win[1]:o.win[0],d=frac(edge-f);return d*o.p;}
  function laserSegs(lv,t,warn){var out=[];lv.lz.forEach(function(z){
      if(z.k==='Z'){var on=inWin(frac(t/z.p+z.ph),z.win);if(on||(warn&&untilChange(z,t)<warn))out.push([z.a[0],z.a[1],z.b[0],z.b[1],on?1:0]);}
      else{for(var k=0;k<z.arms;k++){var an=2*Math.PI*(turn(z,t/z.p+z.ph)+k/z.arms)*z.dir;out.push([z.c[0],z.c[1],z.c[0]+Math.cos(an)*z.len,z.c[1]+Math.sin(an)*z.len,1]);}}});return out;}
  function load(def){
    var m=def.map.map(function(r){return (r+'####################').slice(0,W);});
    var sp=def.sp||1,lv={def:def,m:m,hz:[],lz:[],dr:[],keys:[],zones:[],P:def.P*sp,ordered:false,dark:!!def.dark,tp:[]};
    (function add(h){if(Array.isArray(h))h.forEach(add);else{var c=prep(JSON.parse(JSON.stringify(h)));c.p*=sp;(c.k==='D'?lv.dr:(c.k==='Z'||c.k==='RZ')?lv.lz:lv.hz).push(c);}})(def.hz);
    var digits=[];
    for(var y=0;y<H;y++)for(var x=0;x<W;x++){var c=m[y][x];if(c==='k')lv.keys.push([x+.5,y+.5]);else if(/[1-9]/.test(c))digits.push([+c,x+.5,y+.5]);}
    if(digits.length){lv.ordered=true;digits.sort(function(a,b){return a[0]-b[0];});lv.keys=digits.map(function(d){return [d[1],d[2]];});}
    (def.tp||[]).forEach(function(q){lv.tp.push({a:[q[0],q[1]],b:[q[2],q[3]]});});
    /* safe zones: connected groups of S / C / E tiles, each with a spawn point */
    var seen={};
    for(y=0;y<H;y++)for(x=0;x<W;x++){c=m[y][x];if('SCE'.indexOf(c)<0||seen[x+','+y])continue;
      var q=[[x,y]],cells=[],sx=0,sy=0;seen[x+','+y]=1;
      while(q.length){var p=q.pop();cells.push(p);sx+=p[0];sy+=p[1];[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var nx=p[0]+d[0],ny=p[1]+d[1];if(nx<0||ny<0||nx>=W||ny>=H)return;if(m[ny][nx]===c&&!seen[nx+','+ny]){seen[nx+','+ny]=1;q.push([nx,ny]);}});}
      var cx=sx/cells.length,cy=sy/cells.length,best=cells[0],bd=1e9;cells.forEach(function(p){var d=(p[0]-cx)*(p[0]-cx)+(p[1]-cy)*(p[1]-cy);if(d<bd){bd=d;best=p;}});
      var z={t:c,cells:cells,spawn:[best[0]+.5,best[1]+.5],id:lv.zones.length};lv.zones.push(z);cells.forEach(function(p){seen[p[0]+','+p[1]]=z;});}
    lv.zoneAt=function(px,py){var v=seen[Math.floor(px)+','+Math.floor(py)];return v&&v!==1?v:null;};
    lv.start=lv.zones.filter(function(z){return z.t==='S';})[0];
    return lv;}
  function solid(lv,x,y){if(x<0||y<0||x>=W||y>=H)return true;return lv.m[y][x]==='#';}
  function doorAt(lv,x,y,t){for(var i=0;i<lv.dr.length;i++){var d=lv.dr[i];if(x>=d.x&&x<d.x+d.w&&y>=d.y&&y<d.y+d.h&&!doorOpen(d,t))return true;}return false;}
  function boxFree(lv,px,py,s,t){s=s||HALF;var x0=Math.floor(px-s+1e-6),x1=Math.floor(px+s-1e-6),y0=Math.floor(py-s+1e-6),y1=Math.floor(py+s-1e-6);
    for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++){if(solid(lv,x,y))return false;if(t!=null&&lv.dr.length&&doorAt(lv,x,y,t))return false;}return true;}
  /* move with wall sliding: x then y (closed doors block like walls) */
  function move(lv,p,dx,dy,t){var nx=p[0]+dx,lo,hi,mid,i;if(boxFree(lv,nx,p[1],HALF,t))p[0]=nx;else if(dx){lo=p[0];hi=nx;for(i=0;i<12;i++){mid=(lo+hi)/2;if(boxFree(lv,mid,p[1],HALF,t))lo=mid;else hi=mid;}p[0]=lo;}
    var ny=p[1]+dy;if(boxFree(lv,p[0],ny,HALF,t))p[1]=ny;else if(dy){lo=p[1];hi=ny;for(i=0;i<12;i++){mid=(lo+hi)/2;if(boxFree(lv,p[0],mid,HALF,t))lo=mid;else hi=mid;}p[1]=lo;}}
  /* segment vs axis-aligned box (Liang–Barsky) */
  function segBox(x1,y1,x2,y2,bx0,by0,bx1,by1){var t0=0,t1=1,dx=x2-x1,dy=y2-y1,p=[-dx,dx,-dy,dy],q=[x1-bx0,bx1-x1,y1-by0,by1-y1];
    for(var i=0;i<4;i++){if(p[i]===0){if(q[i]<0)return false;}else{var r=q[i]/p[i];if(p[i]<0){if(r>t1)return false;if(r>t0)t0=r;}else{if(r<t0)return false;if(r<t1)t1=r;}}}return true;}
  /* what kills you at (px,py) at time t: 'dot' | 'laser' | 'door' | null */
  function hit(lv,px,py,t,s,r){s=s||HALF;r=r||HR;
    if(lv.dr.length&&!boxFree(lv,px,py,HALF*.9,t)&&boxFree(lv,px,py,HALF*.9,null))return 'door';
    if(lv.zoneAt(px,py))return null;
    for(var i=0;i<lv.hz.length;i++){var q=pos(lv.hz[i],t),dx=Math.max(Math.abs(q[0]-px)-s,0),dy=Math.max(Math.abs(q[1]-py)-s,0);if(dx*dx+dy*dy<r*r)return 'dot';}
    if(lv.lz.length){var w=LASER_W+(r-HR),seg=laserSegs(lv,t,0);for(i=0;i<seg.length;i++){var g=seg[i];if(segBox(g[0],g[1],g[2],g[3],px-s-w,py-s-w,px+s+w,py+s+w))return 'laser';}}
    return null;}
  /* teleport pads: entering a pad's tile from outside it puts you on its partner */
  function padAt(lv,px,py){var x=Math.floor(px),y=Math.floor(py);for(var i=0;i<lv.tp.length;i++){var q=lv.tp[i];if(q.a[0]===x&&q.a[1]===y)return [q.b[0]+.5,q.b[1]+.5];if(q.b[0]===x&&q.b[1]===y)return [q.a[0]+.5,q.a[1]+.5];}return null;}
  function teleport(lv,prev,p){if(!lv.tp.length)return false;if(Math.floor(prev[0])===Math.floor(p[0])&&Math.floor(prev[1])===Math.floor(p[1]))return false;var to=padAt(lv,p[0],p[1]);if(!to)return false;p[0]=to[0];p[1]=to[1];return true;}
  /* which key (index) can be picked up at (px,py) given the ones already held */
  function keyHere(lv,px,py,held,rad){rad=rad||KEY_R;for(var i=0;i<lv.keys.length;i++){if(held[i])continue;if(lv.ordered&&i>0&&!held[i-1])continue;var k=lv.keys[i];if(Math.hypot(k[0]-px,k[1]-py)<rad)return i;}return -1;}
  return {W:W,H:H,HALF:HALF,HR:HR,KEY_R:KEY_R,SPEED:SPEED,LASER_W:LASER_W,L:L,O:O,R:R,SP:SP,D:D,Z:Z,RZ:RZ,pos:pos,load:load,solid:solid,boxFree:boxFree,move:move,hit:hit,
    doorOpen:doorOpen,untilChange:untilChange,laserSegs:laserSegs,teleport:teleport,padAt:padAt,keyHere:keyHere,frac:frac};
})();
if(typeof module!=='undefined')module.exports=PK;

/* the seven new levels, built on the new mechanics; merged into levels.js */
var NEW=(function(){var L=PK.L,O=PK.O,R=PK.R,SP=PK.SP,D=PK.D,Z=PK.Z,RZ=PK.RZ;
function cols(xs,y0,y1,p,alt){return xs.map(function(x,i){return L(x,y0,x,y1,p,alt?(i%2?.5:0):i/xs.length);});}
function rows(ys,x0,x1,p,alt){return ys.map(function(y,i){return L(x0,y,x1,y,p,alt?(i%2?.5:0):i/ys.length);});}
return [
{name:['Güvenlik duvarı','Firewall'],tip:['Kapılar sırayla açılır. Kapanırken içinde kalırsan ezilirsin.','The gates open in turn. Be inside one as it shuts and you are crushed.'],P:2.5,
 map:[
 '####################',
 '####################',
 '##SS..#..#..#..#EE##',
 '##SS..#..#.k#..#EE##',
 '##SS..........#.EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS..........#.EE##',
 '##SS..#k.#..#..#EE##',
 '##SS..#..#..#..#EE##',
 '####################',
 '####################'],
 hz:[D(6,4,1,4,2.5,0,.42,0),D(9,4,1,4,2.5,0,.42,.25),D(12,4,1,4,2.5,0,.42,.5),D(15,4,1,4,2.5,0,.42,.75),
     L(7,2,7,9,2.5,.5),L(10,9,10,2,2.5,.5),L(13,2,13,9,2.5,0)]},

{name:['Port çalma','Port knocking'],tip:['Kapılar dalga gibi açılır. Dalgayla birlikte yürü.','The gates open like a wave. Walk with it.'],P:3.75,
 map:[
 '####################',
 '####################',
 '####################',
 '#SS..............EE#',
 '#SS......k.......EE#',
 '#SS..............EE#',
 '#SS.........k....EE#',
 '####################',
 '####################',
 '####################',
 '####################',
 '####################'],
 hz:[D(5,3,1,4,3.75,0,.5,0),D(8,3,1,4,3.75,0,.5,.2),D(11,3,1,4,3.75,0,.5,.4),D(14,3,1,4,3.75,0,.5,.6),
     L(6,3,6,6,1.875,0),L(10,6,10,3,1.875,0),L(13,3,13,6,1.875,.5),L(16,6,16,3,1.875,.5)]},

{name:['Lazer ızgara','Laser grid'],tip:['Satırlar ve sütunlar sırayla ateşlenir. Kesikli çizgi = hazırlanan lazer.','Rows and columns fire in turn. A dashed line means a laser is about to fire.'],P:5,
 map:[
 '####################',
 '####################',
 '##SS............EE##',
 '##SS.k..........EE##',
 '##SS............EE##',
 '##SS........k...EE##',
 '##SS............EE##',
 '##SS....k.......EE##',
 '##SS............EE##',
 '##SS..........k.EE##',
 '####################',
 '####################'],
 hz:[[3,5,7,9].map(function(y,i){return Z(4,y-.5,15,y-.5,2.5,0,.5,i%2?.5:0);}),[6,9,12].map(function(x,i){return Z(x+.5,2,x+.5,9,2.5,.5,1,i%2?.5:0);}),L(4,6,15,6,5,0),L(15,4,4,4,5,0)]},

{name:['Radar','Radar'],tip:['Işınlar dönüyor. Arkalarında kal.','The beams sweep round. Stay right behind them.'],P:5,
 map:[
 '####################',
 '####............####',
 '####.k........k.####',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '####.k........k.####',
 '####............####',
 '####################',
 '####################'],
 hz:[RZ(9.5,5,5.2,5,0,1,2),SP(9.5,5,[1.3],2.5,.25,2,-1)]},

{name:['Tünel','Tunnel'],tip:['Mor pedler birbirine bağlı. Odalar arasında ışınlan.','Purple pads are linked. Teleport between rooms.'],P:5,
 map:[
 '####################',
 '#SS...#......#....k#',
 '#SS...#..k...#.....#',
 '#SS...#......#.....#',
 '#SS...#......#.....#',
 '#######......#######',
 '#.....##########...#',
 '#..k..#........#...#',
 '#.....#..k.....#...#',
 '#EE...#........#...#',
 '####################',
 '####################'],
 tp:[[5,4,7,1],[12,4,14,4],[18,3,17,6],[17,9,14,8],[7,9,5,8]],
 hz:[rows([1,2,3,4,5],8,12,2.5,true),cols([15,16,17],1,4,2.5,true),L(7,7,14,7,2.5,0),L(14,9,7,9,2.5,0),L(7,8,14,8,5,.5),O(3,7.5,1.2,2.5,0,1),O(3,7.5,1.2,2.5,.5,1),L(16,6,18,6,1.25,0),L(18,9,16,9,1.25,0),O(3,2.5,1,2.5,0,-1)]},

{name:['Şifre','Cipher'],tip:['Anahtarları numara sırasıyla al. Sıradaki dışındakiler kilitli.','Take the keys in numbered order. Only the next one counts.'],P:5,
 map:[
 '####################',
 '#SS..............3E#',
 '#SS...............E#',
 '#SS.1.............E#',
 '#SS...............E#',
 '#SS.......4.......E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS..............2E#',
 '#SS...............E#',
 '####################',
 '####################'],
 hz:[rows([1,2,3,4,5,6,7,8,9],4,17,5,true),cols([7,10,13],1,9,2.5,true)]},

{name:['Karartma','Blackout'],tip:['Işıklar söndü. Radar her saniye tarayıcıları kısaca gösterir.','The lights are out. The radar briefly shows the scanners every second.'],P:5,dark:true,
 map:[
 '####################',
 '#SS.......k.......E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS.......k.......E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS.......k.......E#',
 '####################',
 '####################'],
 hz:[cols([4,5,6,7,8,9,10,11,12,13,14,15,16],1,9,2.5,true),O(10,5,2.2,5,0,1),O(10,5,2.2,5,.5,1)]}
];})();
if(typeof module!=='undefined')module.exports=NEW;

/* fifteen more, for the hard half of the game. Each one mixes the mechanics the earlier acts taught
   (ordered keys, pads, darkness, gates, lasers) into a single idea, in the spirit of Cipher, Tunnel,
   Blackout and Root. All are checked by the solver when the game is built. */
var NEW2=(function(){var L=PK.L,O=PK.O,R=PK.R,SP=PK.SP,D=PK.D,Z=PK.Z,RZ=PK.RZ;
function cols(xs,y0,y1,p,alt,ph0){return xs.map(function(x,i){return L(x,y0,x,y1,p,(ph0||0)+(alt?(i%2?.5:0):i/xs.length));});}
function rows(ys,x0,x1,p,alt,ph0){return ys.map(function(y,i){return L(x0,y,x1,y,p,(ph0||0)+(alt?(i%2?.5:0):i/ys.length));});}
return [

/* 1 · Echo: six rooms joined only by pads; the numbered keys send you back and forth between them */
{name:['Yankı','Echo'],tip:['Odalar sadece pedlerle bağlı. Anahtarlar sırayla, odalar arasında gidip gelerek.','The rooms are joined only by pads. Keys in order, hopping back and forth.'],P:5,
 map:[
 '####################',
 '#SS...#....#.......#',
 '#SS...#.2..#....1..#',
 '#SS...#....#.......#',
 '#SS...#....#.......#',
 '####################',
 '#.....#....#.....EE#',
 '#..3..#....#.....EE#',
 '#.....#..4.#.....EE#',
 '#.....#....#.....EE#',
 '####################',
 '####################'],
 tp:[[5,4,7,1],[10,4,12,1],[18,4,1,9],[5,9,7,9],[10,9,12,9]],
 hz:[cols([8,10],1,4,2.5,true),rows([2,3],13,18,2.5,true),O(15.5,2.5,1.6,2.5,0,1),cols([2,4],6,9,1.25,true),rows([6,8],7,10,2.5,true),cols([13,15],6,9,1.25,true,.25)]},

/* 2 · Shadow cipher: the numbered keys of Cipher, in the dark */
{name:['Gölge şifre','Shadow cipher'],tip:['Karanlıkta sıralı anahtarlar. Radar her saniye tarayıcıları gösterir.','Ordered keys in the dark. The radar shows the scanners every second.'],P:5,dark:true,
 map:[
 '####################',
 '#SS.............1.E#',
 '#SS...............E#',
 '#SS.......3.......E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS.......2.......E#',
 '#SS...............E#',
 '#SS.4.............E#',
 '####################',
 '####################'],
 hz:[cols([5,7,9,11,13,15,17],1,9,2.5,true),O(10,5,2.4,5,0,1),O(10,5,2.4,5,.5,1)]},

/* 3 · Gatekeeper: a corridor of crushing gates with a scanner pacing every chamber, World's-Hardest style */
{name:['Bekçi','Gatekeeper'],tip:['Her odada bir bekçi, her odanın kapısı ayrı ritimde. Odada bekle, kapı açılınca geç.','A guard in every room, every gate on its own beat. Wait in the room, cross when the gate opens.'],P:5,
 map:[
 '####################',
 '####################',
 '####################',
 '#SS..............EE#',
 '#SS....k.......k.EE#',
 '#SS..............EE#',
 '#SS........k.....EE#',
 '#SS..............EE#',
 '####################',
 '####################',
 '####################',
 '####################'],
 hz:[D(5,3,1,5,2.5,0,.4,0),D(9,3,1,5,2.5,0,.4,.3),D(13,3,1,5,2.5,0,.4,.6),
     L(6,3,8,3,1.25,0),L(8,7,6,7,1.25,0),L(10,3,10,7,1.25,0),L(12,7,12,3,1.25,.5),L(14,3,16,7,2.5,0),L(16,3,14,7,2.5,.5)]},

/* 4 · Laser maze: four turning lasers, one per quarter; the safe slices keep moving */
{name:['Lazer labirenti','Laser maze'],tip:['Dört dönen lazer. Güvenli dilim sürekli yer değiştirir.','Four turning lasers. The safe slice keeps moving.'],P:5,
 map:[
 '####################',
 '#SS...............E#',
 '#SS...k...........E#',
 '#SS...............E#',
 '#SS.........k.....E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS.....k.........E#',
 '#SS...............E#',
 '#SS.............k.E#',
 '####################',
 '####################'],
 hz:[RZ(6.5,3,2.4,5,0,1,2),RZ(13.5,3,2.4,5,.25,-1,2),RZ(6.5,7,2.4,5,.5,-1,2),RZ(13.5,7,2.4,5,.75,1,2)]},

/* 5 · Gears: three rings of scanners turning against each other around the keys */
{name:['Çark','Gears'],tip:['Üç çark birbirine ters döner. Dişlerin arasından geç.','Three gears turn against each other. Slip between the teeth.'],P:5,
 map:[
 '####################',
 '#SS...............E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS....k....k....kE#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS...............E#',
 '####################',
 '####################'],
 hz:[SP(7,4,[1.2,2.4],5,0,3,1),SP(12,4,[1.2,2.4],5,.17,3,-1,1),SP(17,4,[1.2],5,0,2,1),rows([7,8],3,18,2.5,true)]},

/* 6 · Conveyor: a long gauntlet of close columns in a travelling wave, one checkpoint halfway */
{name:['Konveyör','Conveyor'],tip:['Sütunlar dalga gibi akar. Ortadaki yeşil bölge kontrol noktası.','The columns move like a wave. The green strip halfway is a checkpoint.'],P:5,
 map:[
 '####################',
 '####################',
 '####################',
 '#SS.......CC......E#',
 '#SS.......CC......E#',
 '#SS...k...CC...k..E#',
 '#SS.......CC......E#',
 '#SS.......CC......E#',
 '####################',
 '####################',
 '####################',
 '####################'],
 hz:[[3,4,5,6,7,8,9].map(function(x,i){return L(x,3,x,7,2.5,i*.25);}),[12,13,14,15,16,17].map(function(x,i){return L(x,7,x,3,2.5,i*.25);})]},

/* 7 · Black hole: a spiral in the dark, the key at its centre */
{name:['Kara delik','Black hole'],tip:['Karanlıkta bir sarmal. Anahtar tam merkezde, kollar ters yönde.','A spiral in the dark. The key sits at its heart; the arms turn both ways.'],P:5,dark:true,
 map:[
 '####################',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS.....k......EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '####################',
 '####################'],
 hz:[SP(9,5,[1,2,3,4],5,0,2,1),SP(9,5,[1.5,2.5,3.5],5,.25,1,-1,1)]},

/* 8 · Static: blinking laser rows in the dark; only the warning lines and the radar tell you when */
{name:['Parazit','Static'],tip:['Karanlıkta yanıp sönen lazer satırları. Kesikli çizgi: ateşlenmek üzere.','Blinking laser rows in the dark. A dashed line: about to fire.'],P:5,dark:true,
 map:[
 '####################',
 '####################',
 '#SS..............EE#',
 '#SS..k...........EE#',
 '#SS..............EE#',
 '#SS.........k....EE#',
 '#SS..............EE#',
 '#SS.....k........EE#',
 '#SS..............EE#',
 '#SS...........k..EE#',
 '####################',
 '####################'],
 hz:[[2,3,4,5,6,7,8,9].map(function(y,i){return Z(3,y,16,y,2.5,0,.32,i*.25);}),[6,10,14].map(function(x,i){return L(x,2,x,9,2.5,i%2?.5:0);})]},

/* 9 · Relay: pads drop you into moving lanes; the landing is the hard part */
{name:['Röle','Relay'],tip:['Pedler seni şeritlerin ortasına bırakır. İnmeden önce zamanla.','The pads drop you in the middle of the lanes. Time it before you step on.'],P:5,
 map:[
 '####################',
 '#SS..#.....#......E#',
 '#SS..#..k..#......E#',
 '#SS..#.....#......E#',
 '#SS..#.....#..k...E#',
 '#SS..#.....#......E#',
 '#SS..#.....#......E#',
 '#SS..#..k..#......E#',
 '#SS..#.....#......E#',
 '#SS..#.....#......E#',
 '####################',
 '####################'],
 tp:[[4,2,6,5],[10,8,12,1],[4,8,6,9],[10,2,12,9]],
 hz:[rows([2,4,6,8],6,10,1.25,true),cols([13,15,17],1,9,2.5,true),L(12,5,18,5,2.5,0)]},

/* 10 · Lockdown: ordered keys behind gates; each gate is open only while the next key is reachable */
{name:['Karantina','Lockdown'],tip:['Sıralı anahtarlar kapıların ardında. Kapılar sırayla açılır, sıra senden beklemez.','Ordered keys behind gates. The gates open in turn and will not wait for you.'],P:5,
 map:[
 '####################',
 '#SS..............1.#',
 '#SS................#',
 '#SS..3.....2.......#',
 '#SS................#',
 '#SS................#',
 '#SS................#',
 '#SS........4.......#',
 '#SS..............EE#',
 '#SS..............EE#',
 '####################',
 '####################'],
 hz:[D(8,1,1,9,5,0,.45,0),D(14,1,1,9,5,0,.45,.5),cols([4,6],1,9,2.5,true),O(11,5,2,2.5,0,1),O(11,5,2,2.5,.5,1),rows([3,6],15,18,1.25,true)]},

/* 11 · Clock tower: three laser hands of different speeds over a field of patrols */
{name:['Saat kulesi','Clock tower'],tip:['Üç ibre farklı hızda döner. Hepsinin dışında kalan anı bul.','Three hands turn at different speeds. Find the moment you are clear of all of them.'],P:5,
 map:[
 '####################',
 '#SS...............E#',
 '#SS.k.....k.......E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS.............k.E#',
 '####################',
 '####################'],
 hz:[RZ(10,5,4.2,5,0,1,1),RZ(10,5,3,2.5,.5,-1,1,1),RZ(10,5,1.6,1.25,0,1,1),cols([4,16],1,9,2.5,true)]},

/* 12 · Symmetry: two mirrored halves; every scanner has a twin running the other way */
{name:['Simetri','Symmetry'],tip:['İki yarı birbirinin aynası, tarayıcılar ters yönde. Ortada buluşma.','Two halves mirror each other, the scanners run opposite ways. Meet in the middle.'],P:5,
 map:[
 '####################',
 '#SS......##......CC#',
 '#........##........#',
 '#..k.....##.....k..#',
 '#........##........#',
 '#..................#',
 '#..................#',
 '#........##........#',
 '#..k.....##.....k..#',
 '#........##........#',
 '#........EE........#',
 '####################'],
 hz:[rows([2,4,7,9],1,8,2.5,true),rows([2,4,7,9],11,18,2.5,true,.5),L(9,5,10,5,1.25,0),L(10,6,9,6,1.25,0),cols([4,15],1,10,2.5,true)]},

/* 13 · Meltdown: everything at once; two checkpoints and nowhere to rest between them */
{name:['Erime','Meltdown'],tip:['Her şey bir arada. İki kontrol noktası, aralarında nefes yok.','Everything at once. Two checkpoints and no breath between them.'],P:5,
 map:[
 '####################',
 '#SS....#.....CC....#',
 '#SS....#..k..CC..k.#',
 '#SS....#.....CC....#',
 '#SS..........CC....#',
 '#######......#######',
 '#..CC..#..........E#',
 '#.kCC..#....k.....E#',
 '#..CC.............E#',
 '#..CC..#..........E#',
 '####################',
 '####################'],
 tp:[[18,4,1,9]],
 hz:[cols([3,5],1,4,1.25,true),D(7,4,1,1,2.5,0,.45,0),rows([1,2,3,4],8,12,2.5,true),O(16.5,2.5,1.3,2.5,0,1),O(16.5,2.5,1.3,2.5,.5,1),
     cols([1,5],6,9,1.25,true),D(7,8,1,1,2.5,0,.45,.5),Z(8,6,17,6,2.5,0,.35,0),Z(8,9,17,9,2.5,0,.35,.5),SP(13,7.5,[1.2],2.5,0,2,-1),cols([9,16],6,9,1.25,true)]},

/* 14 · Kernel panic: dark, pads and ordered keys together; the map is learned by dying */
{name:['Çekirdek paniği','Kernel panic'],tip:['Karanlık, pedler ve sıralı anahtarlar. Harita ölerek öğrenilir.','Dark, pads and ordered keys. You learn the map by dying.'],P:5,dark:true,
 map:[
 '####################',
 '#SS...#....#......E#',
 '#SS...#..2.#......E#',
 '#SS...#....#......E#',
 '#SS...#....#..3...E#',
 '########..##########',
 '#.....#....#.......#',
 '#..1..#....#...4...#',
 '#.....#....#.......#',
 '#.....#....#.......#',
 '####################',
 '####################'],
 tp:[[5,4,1,6],[5,9,7,6],[10,9,12,9],[18,9,12,1]],
 hz:[cols([3,5],6,9,1.25,true),rows([1,3],7,10,1.25,true),L(8,6,10,9,2.5,0),O(15,7.5,1.5,2.5,0,1),O(15,7.5,1.5,2.5,.5,1),cols([13,15,17],1,4,1.25,true)]},

/* 15 · Doomsday: the last level. A ring of turning lasers around ordered keys, scanners in every gap, a dark exit lane */
{name:['Kıyamet','Doomsday'],tip:['Son bölüm. Sıralı anahtarlar, dönen lazerler, her boşlukta bir tarayıcı.','The last level. Ordered keys, turning lasers, a scanner in every gap.'],P:5,
 map:[
 '####################',
 '#SS...............E#',
 '#SS..1.........2..E#',
 '#SS.......5.......E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS...............E#',
 '#SS..4.........3..E#',
 '#SS...............E#',
 '####################',
 '####################'],
 hz:[RZ(10,5,3.6,5,0,1,3),RZ(10,5,1.6,2.5,0,-1,2,1),SP(5,2,[1],2.5,0,2,1),SP(15,2,[1],2.5,.25,2,-1),SP(5,8,[1],2.5,.5,2,-1),SP(15,8,[1],2.5,.75,2,1),cols([3,17],1,9,1.25,true)]}

];})();
if(typeof module!=='undefined')module.exports=NEW2;

/* Paket levels. Map: # wall, . floor, S start, C checkpoint, E exit, k key. 20 x 12 tiles.
   Every hazard period must divide the level period P, and P must be a multiple of 0.078125 s (solver grid). */
var PK_LEVELS=(function(){
var L=PK.L,O=PK.O,R=PK.R,SP=PK.SP,D=PK.D,Z=PK.Z,RZ=PK.RZ;
function cols(xs,y0,y1,p,alt){return xs.map(function(x,i){return L(x,y0,x,y1,p,alt?(i%2?.5:0):i/xs.length);});}
function rows(ys,x0,x1,p,alt){return ys.map(function(y,i){return L(x0,y,x1,y,p,alt?(i%2?.5:0):i/ys.length);});}
var NEWL=(typeof NEW!=='undefined')?NEW:require('./newlevels.js');
var NEWL2=(typeof NEW2!=='undefined')?NEW2:require('./newlevels2.js');
var ALL=[
{name:['El sıkışma','Handshake'],tip:['Her sütun kendi ritminde. Anahtar en üstte.','Every column keeps its own beat. The key is at the top.'],P:2.5,
 map:[
 '####################',
 '####################',
 '##SS......k.....EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '####################',
 '####################'],
 hz:[cols([5,6,7,8,9,10,11,12,13,14],2,9,2.5,true)]},

{name:['Paket kaybı','Packet loss'],tip:['Çıkış, bütün anahtarları toplayınca açılır.','The exit opens once you hold every key.'],P:5,
 map:[
 '####################',
 '####################',
 '##SS............EE##',
 '##SS......k.....EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS......k.....EE##',
 '##SS............EE##',
 '####################',
 '####################',
 '####################'],
 hz:[rows([2,4,6,8],4,15,5,true),rows([3,5,7],15,4,5,true)]},

{name:['Port taraması','Port scan'],tip:['Yeşil ara bölge kontrol noktasıdır; ölürsen oradan başlarsın.','The green strip in the middle is a checkpoint.'],P:3.75,
 map:[
 '####################',
 '#SS.k.....CC.....EE#',
 '#SS.......CC.....EE#',
 '#SS.......CC.....EE#',
 '#SS.......CC.....EE#',
 '#SS.......CC.....EE#',
 '#SS.......CC.....EE#',
 '#SS.......CC.....EE#',
 '#SS.......CC.....EE#',
 '#SS.......CC..k..EE#',
 '####################',
 '####################'],
 hz:[cols([4,5,6,7,8,9],1,9,3.75,true),cols([12,13,14,15,16],1,9,3.75,false)]},

{name:['Yörünge','Orbit'],tip:['Anahtar halkaların tam ortasında.','The key sits right in the middle of the rings.'],P:5,
 map:[
 '####################',
 '####################',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS.....k......EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '####################',
 '####################',
 '####################'],
 hz:[SP(9,5,[1.2],5,0,4,1),SP(9,5,[2.1],5,.125,6,-1),SP(9,5,[3],5,0,8,1)]},

{name:['Turnike','Turnstile'],tip:['Kollar dönerken arkalarından gir.','Slip in behind the arms as they turn.'],P:6.25,
 map:[
 '####################',
 '#SS.k..........k.EE#',
 '#SS..............EE#',
 '#SS..............EE#',
 '#SS..............EE#',
 '#SS..............EE#',
 '#SS..............EE#',
 '#SS..............EE#',
 '#SS..............EE#',
 '#SS.k..........k.EE#',
 '####################',
 '####################'],
 hz:[SP(9.5,5,[1,2,3,4],6.25,0,3,1),SP(5.5,5,[1.2,2.2],3.125,.25,2,-1),SP(13.5,5,[1.2,2.2],3.125,.75,2,-1)]},

{name:['Yılan','Snake'],tip:['Uzun yol. Kontrol noktalarını kullan.','A long way round. Use the checkpoints.'],P:5,
 map:[
 '####################',
 '#SSS.............###',
 '#SSS.............###',
 '#SSS.............###',
 '###############CC###',
 '###..............###',
 '###..............###',
 '###..............###',
 '###CC################',
 '###............EEE##',
 '###............EEE##',
 '###............EEE##'],
 hz:[rows([1,2,3],5,15,2.5,false),rows([5,6,7],15,4,5,false),L(10,5,10,7,1.25,0),cols([6,9,12],9,11,2.5,true)]},

{name:['Dalga','Wave'],tip:['Boşluk dalgayla birlikte ilerler.','The gap rides along with the wave.'],P:5,
 map:[
 '####################',
 '##SS...........EE###',
 '##SS...........EE###',
 '##SS...........EE###',
 '##SS...........EE###',
 '##SS...k.......EE###',
 '##SS...........EE###',
 '##SS...........EE###',
 '##SS...........EE###',
 '##SS...........EE###',
 '####################',
 '####################'],
 hz:[cols([5,6,7,8,9,10,11,12,13,14],1,9,5,false),[5,6,7,8,9,10,11,12,13,14].map(function(x,i){return L(x,1,x,9,5,i/10+.5);})]},

{name:['Çapraz ateş','Crossfire'],tip:['Satırlar, sütunlar ve anahtar bekçileri aynı anda.','Rows, columns and key guards, all at once.'],P:5,
 map:[
 '####################',
 '#SS..............###',
 '#SS..............###',
 '#SS.......k......###',
 '#SS..............###',
 '#SS.....k...k....###',
 '#SS..............###',
 '#SS.......k......###',
 '#SS..............EE#',
 '#SS..............EE#',
 '####################',
 '####################'],
 hz:[rows([2,5,8],4,16,2.5,true),cols([6,10,14],1,9,2.5,true),O(10,3,.9,2.5,0,1),O(8,5,.9,2.5,.5,-1),O(12,5,.9,2.5,.25,1),O(10,7,.9,2.5,.75,-1)]},

{name:['Kasa','Vault'],tip:['Her anahtarın kendi bekçisi var.','Every key has its own guard.'],P:5,
 map:[
 '####################',
 '#SS.......#.......E#',
 '#SS.......#.......E#',
 '#SS...k...#...k...E#',
 '#SS.......#.......E#',
 '#SS.......#.......E#',
 '#SS...............E#',
 '#SS...k.......k...E#',
 '#SS...............E#',
 '#SS.......#.......E#',
 '#SS.......#.......E#',
 '####################'],
 hz:[R(5,2,7,4,2.5,0,1),R(5,2,7,4,2.5,.5,1),R(13,2,15,4,2.5,.25,-1),R(13,2,15,4,2.5,.75,-1),
     R(5,6,7,8,2.5,0,-1),R(5,6,7,8,2.5,.5,-1),R(13,6,15,8,2.5,.25,1),R(13,6,15,8,2.5,.75,1),Z(10,5.5,10,8.5,2.5,0,.5,0)]},

{name:['Sıfırıncı gün','Zero-day'],tip:['Hızlı. Ritmi yakala.','Fast. Catch the rhythm.'],P:3.75,
 map:[
 '####################',
 '####################',
 '#SS...............E#',
 '#SS...............E#',
 '#SS.....CC........E#',
 '#SS.....CC....k...E#',
 '#SS..k..CC........E#',
 '#SS.....CC........E#',
 '#SS...............E#',
 '#SS...............E#',
 '####################',
 '####################'],
 hz:[SP(5,6,[1.1,2.1,3.1],3.75,0,2,1),SP(14,5,[1.1,2.1],3.75,.25,2,-1),L(11,2,11,9,3.75,0),L(16,9,16,2,3.75,0),L(17,2,17,9,1.875,.5)]},

{name:['Ayna','Mirror'],tip:['İki yarı, iki anahtar, tek çıkış.','Two halves, two keys, one exit.'],P:5,
 map:[
 '####################',
 '#k.......SS.......k#',
 '#........SS........#',
 '#........SS........#',
 '#####.########.#####',
 '#####.########.#####',
 '#.....##EEEE##.....#',
 '#.....##EEEE##.....#',
 '#.....##....##.....#',
 '#..................#',
 '####################',
 '####################'],
 hz:[rows([1,2,3],2,7,2.5,true),rows([1,2,3],17,12,2.5,true),
     rows([6,7,8,9],1,5,2.5,true),rows([6,7,8,9],18,14,2.5,true),L(6,9,13,9,5,0)]},

{name:['Ayrıcalık','Privilege'],tip:['Root\'a bir basamak kaldı. Sabır, sonra hız.','One step short of root. Patience, then speed.'],P:7.5,
 map:[
 '####################',
 '#SS........CC....k.#',
 '#SS........CC......#',
 '#SS..k.....CC......#',
 '#SS........CC......#',
 '##############..####',
 '#EE.........CC.....#',
 '#EE.........CC.....#',
 '#EE..k......CC..k..#',
 '#EE.........CC.....#',
 '####################',
 '####################'],
 hz:[cols([3,4,5,6,7,8,9,10],1,4,2.5,true),SP(15.5,2.5,[1,1.75],3.75,0,3,1),
     SP(16,7.5,[1,1.85],2.5,0,2,-1),rows([6,7,8,9],3,11,3.75,true),cols([5,8],6,9,1.875,true)]},
{name:['Ping','Ping'],tip:['Satırlar karşılıklı tarıyor. Köşelerdeki anahtarlar için boşluğu bekle.','Rows sweep against each other. Wait for the gap to reach the corner keys.'],P:3.75,
 map:[
 '####################',
 '####################',
 '##SSk..........kEE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SSk..........kEE##',
 '####################',
 '####################'],
 hz:[rows([2,3,4,5,6,7,8,9],5,14,3.75,true)]},

{name:['Kapı','Gate'],tip:['Duvardaki boşluğu bir bekçi koruyor.','One guard watches the gap in the wall.'],P:5,
 map:[
 '####################',
 '####################',
 '##SS.....#......EE##',
 '##SS.....#..k...EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS.....#......EE##',
 '##SS.....#..k...EE##',
 '##SS.....#......EE##',
 '####################',
 '####################'],
 hz:[L(9,4,9,6,2.5,0),L(14,2,14,9,5,.5)]},

{name:['Trafik','Traffic'],tip:['Şeritler farklı hızda akıyor.','Each lane runs at its own speed.'],P:5,
 map:[
 '####################',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS.....k......EE##',
 '##SS............EE##',
 '####################'],
 hz:[[5,7,9,11,13].map(function(x,i){return [L(x,1,x,10,i%2?2.5:5,0),L(x,1,x,10,i%2?2.5:5,.5)];}),[6,8,10,12,14].map(function(x,i){return L(x,10,x,1,i%2?5:2.5,.25);})]},

{name:['Saat','Clock'],tip:['Akrep ve yelkovan artık lazer. Köşeler güvenli.','The clock hands are lasers now. The corners are safe.'],P:6.25,
 map:[
 '####################',
 '####k..........k####',
 '####............####',
 '####............####',
 '##SS............EE##',
 '##SS.....k......EE##',
 '##SS............EE##',
 '##SS............EE##',
 '####............####',
 '####............####',
 '####k..........k####',
 '####################'],
 hz:[RZ(9.5,5.5,4.6,6.25,0,1,1),RZ(9.5,5.5,3.4,3.125,.5,-1,1),O(9.5,5.5,1.6,3.125,0,1)]},

{name:['Kafes','Cage'],tip:['Kırmızı tarayıcılara değme. Anahtarları topla; çıkış ancak o zaman açılır.','Don\'t touch the red scanners. Grab the keys; only then does the exit open.'],P:5,
 map:[
 '####################',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS......k.....EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS......k.....EE##',
 '##SS............EE##',
 '##SS............EE##',
 '##SS............EE##',
 '####################'],
 hz:[[2,5,8].map(function(y,j){return [6,9,12].map(function(x,i){return [O(x,y,1.3,2.5,(i+j)/4,(i+j)%2?1:-1),O(x,y,1.3,2.5,(i+j)/4+.5,(i+j)%2?1:-1)];});}),rows([3.5,6.5],4,15,2.5,true)]},

{name:['Sarmal','Spiral'],tip:['Halkalar ters yönlere dönüyor.','The rings turn against each other.'],P:7.5,
 map:[
 '####################',
 '####............####',
 '####............####',
 '##SS............EE##',
 '##SS............EE##',
 '##SS.....k......EE##',
 '##SS............EE##',
 '##SS............EE##',
 '####............####',
 '####............####',
 '####################',
 '####################'],
 hz:[SP(9.5,5,[1.2],3.75,0,3,1),SP(9.5,5,[2.2],3.75,0,5,-1),SP(9.5,5,[3.2],7.5,.1,7,1)]},

{name:['Sütunlar','Pillars'],tip:['Bekçiler sütunların etrafında dolaşıyor.','The guards circle the pillars.'],P:5,
 map:[
 '####################',
 '#SS...............E#',
 '#SS...............E#',
 '#SS..##..##..##...E#',
 '#SS..##..##..##...E#',
 '#SS.......k.......E#',
 '#SS...k......k....E#',
 '#SS..##..##..##...E#',
 '#SS..##..##..##...E#',
 '#SS...............E#',
 '#SS...............E#',
 '####################'],
 hz:[[3,7].map(function(y,j){return [5,9,13].map(function(x,i){return [R(x-1,y-1,x+2,y+2,5,(i+j)%2?.5:0,(i+j)%2?1:-1),R(x-1,y-1,x+2,y+2,5,(i+j)%2?0:.5,(i+j)%2?1:-1)];});})]},

{name:['Root','Root'],tip:['Son kapı, karanlıkta. Üç bölge, dört anahtar, tek nefes.','The last gate, in the dark. Three zones, four keys, one breath.'],P:7.5,dark:true,
 map:[
 '####################',
 '#SS......k...CC....#',
 '#SS..........CC....#',
 '#SS..........CC..k.#',
 '###############..###',
 '#.......CC.........#',
 '#..k....CC.........#',
 '#.......CC......k..#',
 '#..#################',
 '#..................#',
 '#...............EEE#',
 '####################'],
 hz:[cols([4,5,6,7,8,9,10,11],1,3,1.875,true),O(16.5,2,1,3.75,0,1),O(16.5,2,1,3.75,.5,1),
     SP(13,6,[.7,1.35],3.75,0,2,-1),rows([5,6,7],1,7,2.5,true),
     [4,6,8,10,12,14].map(function(x,i){return L(x,9,x,10,1.875,i%2?.5:0);}),Z(2.5,8.5,18.5,8.5,3.75,0,.25,.5)]}

];
/* easiest → hardest, ranked by the solver: how much extra hitbox a level tolerates and how slow a packet can still clear it */
ALL=ALL.concat(NEWL).concat(NEWL2);
/* five acts of five; each act brings in a mechanic. sp = scanner speed in 16ths (lower = faster), tuned with the human model */
var ACTS=[['DMZ','DMZ'],['İç ağ','Internal network'],['Veri merkezi','Data centre'],['Bulut','Cloud'],['Çekirdek','Kernel'],['Karanlık ağ','Darknet'],['Root','Root'],['Sıfır noktası','Ground zero']];
/* 40 levels, eight acts of five, ordered by the human model's expected deaths (dark levels count double):
   1.8 at the start, about 80 at the end, never easier than the level before. sp = scanner speed in 16ths (lower = faster). */
/* first revision from real play (GoatCounter, 19–25 Dec): new players quit at Laser grid (8 of 9 quit, deaths at the
   laser rows) and died most at Firewall's doors and Port knocking. Lasers are now taught by Laser maze first, the laser
   and door levels are slower or later, and Port scan is slower. */
/* second revision, from Numan's own full run (mobile, relaxed mode): Vault, Root, Lockdown and Echo were far too easy
   for where they stood, Cipher and Privilege were walls. Vault and Root move earlier, Lockdown and Echo are faster,
   Cipher is a little slower and Privilege moves to the end. Static (all lasers) keeps its speed: lasers are harder
   with a thumb than with a keyboard. Gears, Black hole, Clock tower and Doomsday each gain a spinner that turns back. */
var ORDER=[['Handshake',9],['Turnstile',9],['Port scan',7],['Laser maze',10],['Relay',7],
  ['Laser grid',8],['Wave',8],['Cage',10],['Firewall',9],['Packet loss',8],
  ['Zero-day',8],['Traffic',6],['Port knocking',8],['Pillars',10],['Orbit',14],
  ['Gears',10],['Clock tower',6],['Crossfire',7],['Symmetry',6],['Black hole',10],
  ['Snake',9],['Gatekeeper',10],['Clock',10],['Radar',12],['Vault',7],
  ['Cipher',9],['Conveyor',7],['Tunnel',11],['Root',10],['Meltdown',8],
  ['Spiral',10],['Lockdown',4],['Static',7],['Echo',8],['Shadow cipher',5],
  ['Blackout',10],['Mirror',11],['Privilege',10],['Kernel panic',6],['Doomsday',11]];
return ORDER.map(function(o,i){var d=ALL.filter(function(x){return x.name[1]===o[0];})[0];if(!d)throw new Error('missing '+o[0]);return Object.assign({},d,{sp:o[1]/16,act:Math.floor(i/5),actName:ACTS[Math.floor(i/5)]});});
})();
if(typeof module!=='undefined')module.exports=PK_LEVELS;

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

/* Paket level analysis.
   The packet moves on a quarter-tile grid in steps of dt = 0.25 tile / speed, orthogonally or not at all,
   with an inflated hitbox. Hazards are periodic, so a state is (x, y, phase step, keys held).
   - solve(def): breadth-first search from the start; proves a level is beatable and gives the fastest time.
   - deaths(def): plays the level hundreds of times with a model of a human who knows the safe route
     but now and then presses the wrong thing; returns the average number of deaths before finishing. */
var PKS=(function(PK){
var Q=4,DT=0.25/PK.SPEED,SUB=4,GX=PK.W*Q,GY=PK.H*Q;
function setup(def,ex,spd){ex=ex==null?0.06:ex;spd=spd||16;
  var lv=PK.load(def),N=Math.round(lv.P/DT);
  if(Math.abs(N*DT-lv.P)>1e-6)throw new Error('P not a multiple of dt '+lv.P);
  lv.hz.concat(lv.lz,lv.dr).forEach(function(h){var k=lv.P/h.p;if(Math.abs(k-Math.round(k))>1e-6)throw new Error('period '+h.p+' does not divide P '+lv.P);});
  var S_IN=PK.HALF+ex,R_IN=PK.HR+ex*.8,K=lv.keys.length,M=1<<K;
  var free=new Uint8Array(GX*GY);for(var y=0;y<GY;y++)for(var x=0;x<GX;x++)free[y*GX+x]=PK.boxFree(lv,x/Q,y/Q)?1:0;
  var HP=[],LZ=[];for(var n=0;n<N*SUB;n++){var t=n*DT/SUB;HP.push(lv.hz.map(function(h){return PK.pos(h,t);}));LZ.push(lv.lz.length?PK.laserSegs(lv,t,0):[]);}
  var lw=PK.LASER_W+ex*.8;
  function bad(px,py,sub){sub%=N*SUB;var t=sub*DT/SUB;
    if(lv.dr.length&&!PK.boxFree(lv,px,py,PK.HALF*.9,t)&&PK.boxFree(lv,px,py,PK.HALF*.9,null))return true;
    if(lv.zoneAt(px,py))return false;var hp=HP[sub];
    for(var i=0;i<hp.length;i++){var dx=Math.max(Math.abs(hp[i][0]-px)-S_IN,0),dy=Math.max(Math.abs(hp[i][1]-py)-S_IN,0);if(dx*dx+dy*dy<R_IN*R_IN)return true;}
    var lz=LZ[sub];for(i=0;i<lz.length;i++){var g=lz[i];if(segBox(g[0],g[1],g[2],g[3],px-S_IN-lw,py-S_IN-lw,px+S_IN+lw,py+S_IN+lw))return true;}return false;}
  var keyAt=[];for(y=0;y<GY;y++)for(x=0;x<GX;x++){var hits=[];lv.keys.forEach(function(k,i){if(Math.hypot(k[0]-x/Q,k[1]-y/Q)<PK.KEY_R-0.05)hits.push(i);});keyAt.push(hits);}
  var D5=[[0,0],[1,0],[-1,0],[0,1],[0,-1]];
  /* next state for move d from (x,y,n,m): -1 = blocked (treated as staying), -2 = death */
  function step(x,y,n,m,d){var nx=x+D5[d][0],ny=y+D5[d][1];
    var canMove=Math.floor((n+1)*spd/16)>Math.floor(n*spd/16);if(d&&!canMove){nx=x;ny=y;}
    if(nx<0||ny<0||nx>=GX||ny>=GY||!free[ny*GX+nx]){nx=x;ny=y;}
    if((nx!==x||ny!==y)&&lv.dr.length&&!PK.boxFree(lv,nx/Q,ny/Q,PK.HALF,(n+1)*DT)){nx=x;ny=y;}
    for(var k=1;k<=SUB;k++){var f=k/SUB;if(bad((x+(nx-x)*f)/Q,(y+(ny-y)*f)/Q,n*SUB+k))return -2;}
    if(lv.tp.length){var pr=[x/Q,y/Q],p=[nx/Q,ny/Q];if(PK.teleport(lv,pr,p)){nx=Math.round(p[0]*Q);ny=Math.round(p[1]*Q);if(bad(nx/Q,ny/Q,(n+1)*SUB))return -2;}}
    var m1=m,ks=keyAt[ny*GX+nx];for(var i=0;i<ks.length;i++){var ki=ks[i];if(lv.ordered){if(ki===0||(m1>>(ki-1))&1)m1|=1<<ki;}else m1|=1<<ki;}
    return ((m1*N+(n+1)%N)*GY+ny)*GX+nx;}
  function isGoal(s){var x=s%GX,r=(s-x)/GX,y=r%GY,r2=(r-y)/GY,m=(r2-r2%N)/N;var z=lv.zoneAt(x/Q,y/Q);return z&&z.t==='E'&&m===M-1;}
  function dec(s){var x=s%GX,r=(s-x)/GX,y=r%GY,r2=(r-y)/GY,n=r2%N,m=(r2-n)/N;return [x,y,n,m];}
  var sx=Math.round(lv.start.spawn[0]*Q),sy=Math.round(lv.start.spawn[1]*Q);
  return {lv:lv,N:N,M:M,K:K,step:step,isGoal:isGoal,dec:dec,start:(0*GY+sy)*GX+sx,total:GX*GY*N*M,
    enc:function(x,y,n,m){return ((m*N+n)*GY+y)*GX+x;}};}
function segBox(x1,y1,x2,y2,bx0,by0,bx1,by1){var t0=0,t1=1,dx=x2-x1,dy=y2-y1,p=[-dx,dx,-dy,dy],q=[x1-bx0,bx1-x1,y1-by0,by1-y1];
  for(var i=0;i<4;i++){if(p[i]===0){if(q[i]<0)return false;}else{var r=q[i]/p[i];if(p[i]<0){if(r>t1)return false;if(r>t0)t0=r;}else{if(r<t0)return false;if(r<t1)t1=r;}}}return true;}
/* wantPath: also return the route as a string, one character per step of DT:
   '0' stay, 'r' 'l' 'd' 'u' one quarter-tile, or 'T' x '.' y ';' for a jump (teleport pad), in quarter tiles */
function solve(def,ex,spd,wantPath){var G=setup(def,ex,spd),dist=new Int32Array(G.total).fill(-1),q=new Int32Array(G.total),qh=0,qt=0,prev=wantPath?new Int32Array(G.total):null;
  dist[G.start]=0;q[qt++]=G.start;
  while(qh<qt){var s=q[qh++];if(G.isGoal(s)){var c=G.dec(s),r={ok:true,time:+(dist[s]*DT).toFixed(2),keys:G.K,states:qt};
      if(wantPath){var ch=[],cur=s;while(cur!==G.start){ch.push(cur);cur=prev[cur];}ch.push(G.start);ch.reverse();var out='';
        for(var i=1;i<ch.length;i++){var a=G.dec(ch[i-1]),b=G.dec(ch[i]),dx=b[0]-a[0],dy=b[1]-a[1];
          out+=dx===0&&dy===0?'0':dx===1&&!dy?'r':dx===-1&&!dy?'l':dy===1&&!dx?'d':dy===-1&&!dx?'u':'T'+b[0]+'.'+b[1]+';';}
        r.path=out;r.sx=G.dec(G.start)[0];r.sy=G.dec(G.start)[1];}
      return r;}
    var c=G.dec(s);for(var d=0;d<5;d++){var t=G.step(c[0],c[1],c[2],c[3],d);if(t>=0&&dist[t]<0){dist[t]=dist[s]+1;if(prev)prev[t]=s;q[qt++]=t;}}}
  return {ok:false,states:qt};}
/* ---- human model ---- */
function deaths(def,o){o=o||{};var eps=o.eps==null?0.05:o.eps,runs=o.runs||200,G=setup(def,o.ex==null?0.03:o.ex,o.spd);
  /* 1. every reachable state (from the start or any checkpoint, at any phase) and its 5 outcomes */
  var id=new Int32Array(G.total).fill(-1),list=[],succ=[];
  function add(s){if(id[s]<0){id[s]=list.length;list.push(s);}}
  add(G.start);for(var h=0;h<list.length;h++){var c=G.dec(list[h]);for(var d=0;d<5;d++){var t=G.step(c[0],c[1],c[2],c[3],d);succ.push(t);if(t>=0)add(t);}}
  var n=list.length;
  /* 2. distance to the goal, backwards over the same edges */
  var indeg=new Int32Array(n+1);for(var i=0;i<n;i++)for(d=0;d<5;d++){var t=succ[i*5+d];if(t>=0)indeg[id[t]+1]++;}
  for(i=0;i<n;i++)indeg[i+1]+=indeg[i];var pred=new Int32Array(indeg[n]),fill=indeg.slice(0,n);
  for(i=0;i<n;i++)for(d=0;d<5;d++){t=succ[i*5+d];if(t>=0)pred[fill[id[t]]++]=i;}
  var dist=new Int32Array(n).fill(-1),q=new Int32Array(n),qh=0,qt=0;
  for(i=0;i<n;i++)if(G.isGoal(list[i])){dist[i]=0;q[qt++]=i;}
  if(!qt)return {ok:false};
  while(qh<qt){var u=q[qh++];for(var k=indeg[u];k<indeg[u+1];k++){var v=pred[k];if(dist[v]<0){dist[v]=dist[u]+1;q[qt++]=v;}}}
  if(dist[0]<0)return {ok:false};
  /* robustness of a state: how many of its 5 moves keep the run alive */
  function rob(i){var r=0;for(var d=0;d<5;d++){var t=succ[i*5+d];if(t>=0&&dist[id[t]]>=0)r++;}return r;}
  var lv=G.lv,rnd=mulberry(12345),tot=0,capped=0,stepsTot=0;
  for(var run=0;run<runs;run++){var s=0,cp={x:null},deathsN=0,steps=0,prev=0;
    while(true){if(G.isGoal(list[s]))break;if(++steps>20000||deathsN>400){capped++;break;}
      var c=G.dec(list[s]),z=lv.zoneAt(c[0]/Q,c[1]/Q);if(z&&z.t==='C'&&cp.z!==z.id)cp={z:z.id,x:Math.round(z.spawn[0]*Q),y:Math.round(z.spawn[1]*Q),m:c[3]};
      var best=-1,br=-1,cand=[];for(d=0;d<5;d++){t=succ[s*5+d];if(t<0)continue;var dd=dist[id[t]];if(dd===dist[s]-1){var r=rob(id[t]);if(r>br){br=r;cand=[d];}else if(r===br)cand.push(d);}}
      var choice=cand.length?cand[(rnd()*cand.length)|0]:0;
      /* human slips: hesitate (stay a beat too long) or overshoot (keep the last direction one beat too long) */
      if(rnd()<eps){choice=rnd()<.5?0:prev;}
      prev=choice;
      t=succ[s*5+choice];
      if(t<0||dist[id[t]]<0){deathsN++;var sx,sy,sm;if(cp.x!=null){sx=cp.x;sy=cp.y;sm=cp.m;}else{var st=G.dec(list[0]);sx=st[0];sy=st[1];sm=0;}
        var nt=(c[2]+Math.round(.75/DT))%G.N,ns=G.enc(sx,sy,nt,sm);if(id[ns]<0){/* spawn state never reached in the search: walk the clock until it is */var tries=0;while(id[ns]<0&&tries<G.N){nt=(nt+1)%G.N;ns=G.enc(sx,sy,nt,sm);tries++;}if(id[ns]<0){ns=list[0];}}
        s=id[ns];continue;}
      s=id[t];}
    tot+=deathsN;stepsTot+=steps;}
  return {ok:true,deaths:+(tot/runs).toFixed(2),capped:capped,states:n,opt:+(dist[0]*DT).toFixed(2)};}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
return {setup:setup,solve:solve,deaths:deaths};
})(typeof PK!=='undefined'?PK:(global.PK=require('./core.js')));
if(typeof module!=='undefined'){var solve=PKS.solve,deaths=PKS.deaths;
if(require.main===module){var LEVELS=require('./levels.js'),mode=process.argv[2]||'solve',only=process.argv[3];
  LEVELS.forEach(function(def,i){if(only!=null&&only.split(',').map(Number).indexOf(i)<0)return;var t0=Date.now(),r;
    try{r=mode==='deaths'?deaths(def,{eps:+(process.argv[4]||0.05)}):solve(def);}catch(e){r={err:e.message};}
    console.log(String(i+1).padStart(2),def.name[0].padEnd(16),JSON.stringify(r),(Date.now()-t0)+'ms');});}
module.exports=PKS.solve;module.exports.deaths=PKS.deaths;module.exports.setup=PKS.setup;}

/* Paket: the daily level. The date picks a seed; candidates are generated from it in a fixed order and the
   first one the solver accepts becomes the level, so every player gets the same one. Only straight-line
   movers, rectangular loops, blinking lasers and gates are used (no trigonometry), which keeps the maths
   identical in every browser. A candidate must be beatable with the solver's safety margin, yet not with
   a much bigger hitbox: that second check throws away levels that are too easy. */
var PKD=(function(){
  var EPOCH=Date.UTC(2026,11,14);
  function dayNo(d){d=d||new Date();return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-EPOCH)/864e5)+1;}
  function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
  function candidate(rnd){
    var W=20,H=12,g=[],x,y,i;for(y=0;y<H;y++){g.push([]);for(x=0;x<W;x++)g[y].push('#');}
    var tall=rnd()<.5,y0=tall?1:2,y1=tall?10:9;
    for(y=y0;y<=y1;y++)for(x=1;x<=18;x++)g[y][x]=x<=2?'S':x>=17?'E':'.';
    var tpl=['open','pillars','wall','pillars','wall'][(rnd()*5)|0],pillars=[],wallX=-1,gaps=[];
    if(tpl==='pillars'){var n=2+((rnd()*3)|0);for(var tries=0;tries<40&&pillars.length<n;tries++){var px=5+((rnd()*9)|0),py=y0+1+((rnd()*(y1-y0-2))|0);
        if(pillars.some(function(p){return Math.abs(p[0]-px)<4&&Math.abs(p[1]-py)<4;}))continue;pillars.push([px,py]);g[py][px]=g[py][px+1]=g[py+1][px]=g[py+1][px+1]='#';}}
    if(tpl==='wall'){wallX=8+((rnd()*4)|0);for(y=y0;y<=y1;y++)g[y][wallX]='#';var gy=y0+1+((rnd()*(y1-y0-2))|0);gaps.push(gy);g[gy][wallX]=g[gy+1][wallX]='.';
      if(rnd()<.6){var gy2=y0+((rnd()*(y1-y0))|0);if(Math.abs(gy2-gy)>2){gaps.push(gy2);g[gy2][wallX]='.';}}}
    function floor(x,y){return x>=0&&y>=0&&x<W&&y<H&&g[y][x]!=='#';}
    var keys=[],nk=1+((rnd()*3)|0);for(tries=0;tries<60&&keys.length<nk;tries++){var kx=4+((rnd()*12)|0),ky=y0+((rnd()*(y1-y0+1))|0);
      if(g[ky][kx]!=='.'||keys.some(function(k){return Math.abs(k[0]-kx)+Math.abs(k[1]-ky)<4;}))continue;keys.push([kx,ky]);}
    var L=PK.L,R=PK.R,D=PK.D,Z=PK.Z,hz=[],P=5,PER=[2.5,5,5,1.25];
    function run(x,y,dx,dy,lo,hi){var a=0,b=0;while(floor(x-(a+1)*dx,y-(a+1)*dy)&&(dx?x-(a+1)>=lo:y-(a+1)>=lo))a++;while(floor(x+(b+1)*dx,y+(b+1)*dy)&&(dx?x+(b+1)<=hi:y+(b+1)<=hi))b++;return [a,b];}
    var kinds=['cols','rows','loops','lasers','cols','rows'],pick=[kinds[(rnd()*kinds.length)|0]];var k2=kinds[(rnd()*kinds.length)|0];if(k2!==pick[0])pick.push(k2);if(tpl==='wall')pick.push('gates');
    pick.forEach(function(kind){var p=PER[(rnd()*PER.length)|0],alt=rnd()<.5,step=rnd()<.5?1:2;
      if(kind==='cols'){var xa=4+((rnd()*3)|0),xb=12+((rnd()*4)|0),j=0;for(x=xa;x<=xb;x+=step){if(x===wallX)continue;var ry=y0+((y1-y0)>>1);if(!floor(x,ry))continue;var r=run(x,ry,0,1,y0,y1);if(r[0]+r[1]<3)continue;
          hz.push(L(x,ry-r[0],x,ry+r[1],p,alt?(j%2?.5:0):j/((xb-xa)/step+1)));j++;}}
      if(kind==='rows'){var ya=y0+((rnd()*2)|0),j2=0;for(y=ya;y<=y1;y+=step+1){var rx=4+((rnd()*10)|0);if(!floor(rx,y))continue;var r2=run(rx,y,1,0,3,16);if(r2[0]+r2[1]<4)continue;
          hz.push(L(rx-r2[0],y,rx+r2[1],y,p*2>5?5:p*2,alt?(j2%2?.5:0):j2/5));j2++;}}
      if(kind==='loops'){var anchors=pillars.map(function(q){return [q[0],q[1],q[0]+1,q[1]+1];}).concat(keys.map(function(k){return [k[0],k[1],k[0],k[1]];}));
        anchors.forEach(function(a,n){var lx0=a[0]-1,ly0=a[1]-1,lx1=a[2]+1,ly1=a[3]+1,ok=true;
          for(var xx=lx0;xx<=lx1;xx++){if(!floor(xx,ly0)||!floor(xx,ly1))ok=false;}for(var yy=ly0;yy<=ly1;yy++){if(!floor(lx0,yy)||!floor(lx1,yy))ok=false;}
          if(ok&&lx0>=3&&lx1<=16){hz.push(R(lx0,ly0,lx1,ly1,2.5,n*.25,n%2?1:-1));if(rnd()<.5)hz.push(R(lx0,ly0,lx1,ly1,2.5,n*.25+.5,n%2?1:-1));}});}
      if(kind==='lasers'){var j3=0;for(y=y0+1;y<=y1;y+=2){var ok2=true;for(x=4;x<=15;x++)if(!floor(x,y)||!floor(x,y-1))ok2=false;if(!ok2)continue;hz.push(Z(4,y-.5,15,y-.5,2.5,0,.45,j3%2?.5:0));j3++;}}
      if(kind==='gates'&&wallX>0){gaps.forEach(function(gy,n){var h=(g[gy+1]&&g[gy+1][wallX]==='.')?2:1;hz.push(D(wallX,gy,1,h,2.5,0,.45,n*.5));});}});
    if(hz.length<3)return null;
    var map=g.map(function(r){return r.join('');});keys.forEach(function(k){map[k[1]]=map[k[1]].slice(0,k[0])+'k'+map[k[1]].slice(k[0]+1);});
    return {map:map,hz:hz,P:P,tpl:tpl,kinds:pick};}
  /* builds the day's level; calls back as each candidate is tried so the screen can show progress */
  function make(day,progress,done){var rnd=mulberry(day*2654435761>>>0),n=0;
    (function next(){var t0=Date.now();
      while(Date.now()-t0<60){n++;var c=candidate(rnd);if(!c)continue;
        var def=defOf(c,day);
        var ok=false;try{var a=PKS.solve(def,0.06);if(a.ok&&a.time<=24&&!PKS.solve(def,0.2).ok){var m=PKS.deaths(def,{eps:.15,runs:60});
          ok=m.ok&&m.deaths>=0.6&&m.deaths<=6;def.par=a.time;def.model=m.deaths;}}catch(e){}
        if(ok){done(def,n);return;}if(n>=120){done(null,n);return;}if(Date.now()-t0>=60)break;}
      if(progress)progress(n);setTimeout(next,0);})();}
  function defOf(c,day){return {name:['Günün paketi #'+day,'Daily packet #'+day],tip:['Bugün herkes bu bölümü oynuyor.','Everyone gets this level today.'],P:c.P,map:c.map,hz:c.hz,daily:day};}
  /* table entry n = which candidate won offline; rebuilding it costs only the generator */
  function pick(day,n){var rnd=mulberry(day*2654435761>>>0),c=null;for(var i=0;i<n;i++)c=candidate(rnd);return c?defOf(c,day):null;}
  return {dayNo:dayNo,make:make,pick:pick,candidate:candidate};
})();
if(typeof module!=='undefined')module.exports=PKD;

var PK_DAILY=[2,7,4,10,9,16,20,5,16,7,14,3,33,41,17,30,42,11,24,1,1,48,16,11,21,8,30,21,6,22,9,19,6,18,40,25,27,9,7,29,28,8,32,12,1,34,18,27,17,12,3,3,34,7,19,1,24,32,62,5,1,1,19,28,19,27,2,15,8,4,28,9,1,2,1,27,37,36,8,3,12,1,26,5,4,11,8,2,3,3];
var PK_PAR=[8.52,13.2,9.77,10.78,9.45,8.52,5.39,7.66,9.22,7.03,8.13,7.97,7.97,13.2,7.73,8.52,9.14,9.69,14.77,7.97,16.41,8.44,15.47,9.69,10.94,16.33,10.86,14.14,21.8,17.97,10.94,19.14,9.3,20,20.55,16.64,18.44,22.03,21.02,20.7];var PK_PATH=[[10,22,"000000000000000rrrrrrrrrrrrruuurr00000rrrr00000rrrr00000rrrr0000rrrrrruuuuuuuurr00000rrrr00000rrrrrrrrrrrrrrr"],[6,22,"000000000000rrrrrrrrrrddddddddddrdddddllllluuuuuuuuuuuuuuuuuurrruuuuuurrrruuuuuurrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrddddddddddddldddddddddlllldddddddddrrrrr"],[6,22,"00000000000rrrrrrrrruuuuurrrruuuuuuuuuurrrrrrrrdddddddddrrrrrrrrrrrrr0000rrrrrrrdddddddddddrrrrrrrrdddddddddrr00rrdrrrrdrrrrr"],[6,22,"000000000rrrrrrrrrrrrrrrrruuuuuuuuruurrrurrrrrrrrrrrddddddddddddlllddddddrrrrrrrrrruuuuuuuuuurrrrrrrrrrrrrrrrrrrrrrddddddddddddddddddrrrrr"],[6,22,"0rrrrrrrrrruuuuuuuuuuT26.22;rruuuuuuurrrrrrruuuudd0000rrrrrrrdddddddd00ddddddddlllllllrrrrrddT50.6;rrrrrrrrrdddddddddddrrrrrrrrrrrrr"],[10,22,"000000rrrrrrrrrrrrruuuuuuurrrdddrrrrddddddddddddrrrrrrrrrrrruuuu00000ruuurrrrrrrrrrrrrrrrdddddddddddddddrrrrr"],[10,22,"0rrrrrrrrrrrrrrrrrrr00rrrrrrrrddllddddddrrrrdrrrrrrrrurr0rrrr0rrrrrrr"],[10,22,"0000000000rrrrrrrrrrrrrr0rrrrrrdddddddrrrrrdrdrrrd0lrrurruuuuu0uluuul00rruuurrrrrrrrrrrrrrrrrrrrrr"],[10,22,"00000rrrrrrrrrrrrrrrrrdrrr00rrrddddddddllddrrruuurrrrrrrrrrr000000000000000ruuuuuuuuuuuuuuudddddddrrrrrdrrr0rrrrrrrrrr"],[10,22,"000rrrrrrrrrrrrrrrrrrrrruuurrrrrruuuuuuuurrrrrrddddddddddddddddddrruurrrrddrrrrrrrrrrrrrrr"],[6,22,"00000000000000000rrrrrdddrrrrrrrrrrrrrrrrrrrrr0rrrrrrrrrrrrrrrrrddllrrrrrrrrrrrrruuuu0ul0ddrrrrrrrrrrrrr"],[10,22,"0000000000rrrrrrrrrrrrrdrrrrrr0llrrrrrr00rrrrdddllddddddddddddrrrrdddrr00000rrrrrrrr0rrrr00rrrrrrrrrrr"],[6,18,"0000000000000rrrrrrrrrrrrrrrrrdddrrrrrr000000rrrrrrrrrruudddddrrrrrrrrrrrrduuuuuurrrrrrrrrrrruuuurrrrr"],[6,22,"000000000rrrrrrrrrddrrrrrrrrrrrrdrrrrrrruuuuuuuuuuuuuuurrrrruuurrrrrrrdddddddddddddddllllllllllllddddddddddddddddrrrrrrrrrrrrrrdddrruuuuuuuuuuuuuuurrrrrrrrrrrrrrrrrrrrrr"],[10,22,"000000000000000000rrrrrrrrrrrrrruuuuuuurrrrrrrddldddddddrrrurrurrrrruurrrrruuuururrrrrrrrrrrrrrrrrr"],[6,22,"000000000000000000rrrrrrrrrrruuuuurrrrrrrrrrr0rrruurrrrrrrrrrrrrrrrrr00r0rlddddddrdrrrrrrrrrrrrdrrrrrrruuuurr"],[6,22,"000rrrrrrrrruuuuuuuuuuuuurrrrrrrrrrrrrurrrrrrrrrrrrrrrdurrrrrrrrrrrr000rrrrrrrrdddddddddddddddddddddddddddddrrrrrrrrr"],[6,22,"000000rrrrrrrrrrrrdddrrrrrrrrrrr00rrrrrruuuuuurruuurrrrruurrr00rrrrrrddddddddddddddd00llllllllrrrrrrrrrrrrdrrrrrrrrrrrddddrr"],[6,6,"000000rrrrrrrddddddddddddddd00rrddddddddddddrrrrrrrrrrrrrrrrrrrdddddddddrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrruuuuuuuuuuuuuuu000000uuuuuuuuuuuu0000lllllllddddddlllllddddddddddddddddddddllllllldlll"],[10,22,"00000000000rrrrrrrrrurrrrrrrrrrrrrrrrurr000r0r0rdllluururrrrrrrdddddddrrrdddddddddddddrrrrrrrrrrrrrrrr"],[10,10,"000000000rrrrrrrrrrrrrrrrruuurrrddrrrrrrrruurrrddruurrddddddrrruurrrrrrdd0rrrrrrrrrddd0000ddddddlllllldddllllllllllluuulllllllllldddlllllllllllddddlllllldddddddddrrrrrrrrrrrrrrrrrrrrrrrrrrrrrdddddrrrrdrrrrrrrrr"],[6,22,"000000000rrrrrrrrrrrrrrrrrrrr00000rrrrruuurrrddddddddrrrrrrrrrrr00000rruuuuuuuuuurrruuurrrrrrrrrrrrrdddrrrrr"],[10,22,"0rrrrrrrrruuuuuuuuuuuuuuurrrrrrrrrrrrrrrrrrddddddddddddddllllll0llllllllllll0000000000ddddddddddddddddddddrrrrrrrrrrdrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrruuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuudddddddddddrr"],[10,22,"000000rrrrrrrrddddddddrrrdddluuuuuuuuuuuuuuuuuuuuuuurrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrldddddddddddddddddddddddrrruuurr"],[6,22,"000000000rrrrrrrrrrrrrrrrrrrruuuuuuu0dddddd000000dddddddd0000rrrrrrr00000rrrrrrrrrrr00rrrrrrrurrrrrr0rd0uuuuuu000000uuuuuuuurddrrrrrrrrrrrrr"],[6,22,"0000000000000000rrrrrrrrrrruuuuuuudd00rrrrrrrrrddddrrrrrrr0rrrruurrrrrrrrrrrddddddrrrrrrrrrrrrrrrrrrrrrdddddddduuuuuuuuuuuuuu0uuuuuuuuuuuullllllllllllllllddllllddddddddddddllllllrrrrrrrrrrrrruurrrrrrrrrrrrrrrr"],[6,22,"000000rrrrrrrrrrr0lldrr0rrrrull0rrrrrr0lldrr0rrrrull0rrrrrr0lldrr0rrrrull0rrrrr00rrrrrrrrrrrrr0lldrr0rrrrull0rrrrrr0lldrr0rrrrull0rrrrrrrrr"],[6,10,"00000000rrrrrrrrddddrdrrrrrT30.6;rrrrrrrrdddrrrrrruurrrdd000000rrrddddddT58.18;rrrrrrr000rrrruuuulluuuuurr000rrrruuddddT70.26;ddd00ddddddT58.34;llluuulllllllllddlluu0lllllddlllddddllllT22.34;uuullllllllllddlddd"],[6,10,"000000000rrrrrrrrruurrrrurr0000rrrr000rrrr0000rrrr000rrrr0000rrrr000rrrr0000rrrr0rrrrrrrrrrrrrrrrdrrrdrddddl0llllllddrrrddddddddddddddllllllluuuullulllllllllllllllllllllllllllllullllllddllllluulddllllldddddddddddddrrrrrddddrrrrrr0rruuuurrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrdd"],[6,10,"0000000000rrrrrddddddrrrrrr0000rrrrrrrr00000rddrrrrrddddrrrrrrrrrrrrrruuuuuuu0000uuuu00llrrdd0000rrrruurrrrrrrrrrrrrrrrr0r0000rrrrrddddT6.38;rrr0uuuuuuudddlldT74.18;llllllllllll000llllllllllllldddddddddd0dllldddrrrrrrrrrrrrrrrrruuuurrrrrrrrr"],[10,22,"0000000000000000000000rrrrrrrrrrrrrrddddrrddddrrdddruuuuuuurrrrrrr0uuuruur0rdllluuuulllllll0uuuuuuuu0rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrddddrr"],[6,22,"0000000000rrrrrrrrruuuuuurrrrrr000rrurrrrrrruuurrrrrrrrrrrrrrurrrrrrrrrrrrrrrrrr000000rrrrrrruuuulllllllllllllll0000000llllllldddddduu0lllllllllllllllll00000000lddddllllllddddddddddddddrrrrrrrrrrrrrrr00d00000rddrrrdrrruuddrrrrrrrrrrrrrrrrrrrrrrr"],[6,22,"0rrrrrrurrrrrrrruuuuurud000rrdrrdddrrrr00dddd00rrrrrddddrdrrrruuuuurrrrrr0rrrruddddd0rrrrrddddrrrrrrrdddd0lldrrrrrurrrr"],[6,10,"rrrrrrrrrrrrrrdddddT30.6;rrrrrrrrrddddddddrdT50.6;rrrrrrrrrrrrrrrrrrrrrr00ddddddd0llluull0000dd00lddddlllllllllll000000lllluuuuuuuuuT42.18;llllluuuuuullurr00000rrdddrdT50.6;rrrrrrrrrrrrrrrrrrrrrr00ddddddd00ddT6.38;rrrrrrrrruuuuuuudddddrrrrT30.38;000000rrrrrrrrruuurT50.38;rrrrrrr0000rrrrrrrrrrr"],[6,22,"0000000rrrrrrrrrrrrruurrrrrrrruuuuuurrrrrurrruuuuuurrrrrrrrrrrrrr0000rrrrrrrrrrrrrrrr0000llllllllddddllllllllddddddddlllllllldddddddddduuuuuuuuuuuuuudddllllllrddl000llllllll0llddddddddddlllllldddddddrrrrrr0000rrrrrrrrrrrrrrrr0000rrrrrrrrrrrrrrrr000rrrrrrrrrrrrrrr"],[6,22,"0rrrrrrrrruuuuuuuuuuuurrrruuuurrrrrrrrrr00rrrrrrdddrrrrdddddddddrrrrddduuurruuuuuulluuuuuurrrrrrrrrr0000rrrrrrrrrrrrrrrrddddddddddddddddllllddddll00lldddlllldddddllllddddllllllllllrrrrrrrrrr0000rrrrrrrrrrrrrrrrrrr"],[38,10,"lllllllllllllldddlllllluulldd000000llllllllluuuuuurrrrrrrrrddrrrrrruurrdd0000000rrrrruurrrrrrrrrrrrrrrrrrrrrrrrrrrddrrrrrruurrdd00000000rruurrrrrrrllllddllllluullllllddlluurddddddluurrdddddd000000dddddddddddddddddddddlllllllllllluuuuuuu"],[6,10,"0000000000rrrrrddrrrrdddrr000000rrrr000000rrrr000000rrrr000000rrrr000000rrrr000000rrrr000000rrr000000rrrrrrrrrruuuuururrrrrrrrrrurrrrrrrrullrrdddddddddddlllllllllllllllddd00000dddddllddddddddrrrrrrrrr0rru0luululllllllll00llllllllllllldddlllllldlldddllll0lllluullddlllluuddllllllllll"],[6,10,"00000000000rrrrrrrrrrrrrrdddddT6.26;rrrrrrrrrrr0000dddllrr0rrdddddrdT30.26;0rrrruuu0000rrrruuuuurrrruuuuuuulllrrrddddddlllldddddddddrrrdddddddddT50.38;rrruuuuuuurrrrrrrrrrrrrrrrrr00rddddT50.6;rddddddddddddrrrrrrllllll00uuuuuuuuuuT74.38;llluuuuulllllllluurrrrrrrr00000rddddT50.6;rrrrrrr0rrrrrrrr0rrrrrrr"],[6,22,"000000000000000000000000000000000000rrrrruuuuurrrrrrrrruuuuuururruurrrrrrrrrrrrrrrrrrrrrrrrrrrrr00000rrrrrrrrdrrdddddddd00000ddddddddddddddddlllllll000dlllllllllllllllllllllllll0lllllll0000000rrruuuuuuuuuuuuuuuuuuuurrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrddrdrrrrrrrurrrrr"]];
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
  if(g.race)onPos(g);}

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
var LASTRUN=null,SHAREBACK='clear';
/* the share screen opens from a level's clear screen or from a won challenge; Back returns to that screen */
function shareScreen(){var r=LASTRUN;if(!r)return;if(scr==='clear'||scr==='chal')SHAREBACK=scr;var s=$('[data-s="share"]'),th=ACT[actOf(r.i)];
  var cv=cardCanvas({col:th.c,lv:PK.load(LV[r.i]),path:r.rec,kicker:L2('BÖLÜM ','LEVEL ')+String(r.i+1).padStart(2,'0')+' · '+L2('PERDE ','ACT ')+(actOf(r.i)+1)+' · '+upTR(th.n[tr()?0:1]),title:nm(r.i),
    stats:[[r.time.toFixed(2),L2('saniye','seconds')],[String(r.deaths),L2('ölüm','deaths')]],stars:r.stars,line:L2('Beni geçebilir misin?','Can you beat me?')+(r.flags?' '+L2('(yardımlı)','(assisted)'):'')});
  s.innerHTML='<div class="pk-card pk-share"><p class="pk-h"><small>'+L2('MEYDAN OKU','CHALLENGE')+'</small>'+L2('Arkadaşın seni geçebilir mi?','Can a friend beat you?')+'</p>'
   +'<img class="pk-cardimg" alt="" src="'+cv.toDataURL('image/png')+'">'
   +'<label class="pk-nick">'+L2('Kartta görünecek adın','Your name on the card')+'<input type="text" maxlength="16" autocomplete="nickname" value="'+esc(SV.nick||'')+'" placeholder="'+L2('takma ad','nickname')+'"></label>'
   +'<p class="pk-sub" style="margin:6px auto 12px">'+L2('Link açan, senin koşunu turuncu bir hayalet olarak yanında görerek aynı bölümü oynar.','Whoever opens the link plays the same level with your run beside them as an orange ghost.')+'</p>'
   +'<div class="pk-acts"><button class="pk-btn pri" data-act="chalsend" type="button">⚔ '+L2('Meydan oku','Send challenge')+'</button><button class="pk-btn" data-act="chalcopy" type="button">⧉ '+L2('Linki kopyala','Copy link')+'</button><button class="pk-btn" data-act="clearback" type="button">← '+L2('Geri','Back')+'</button></div></div>';
  show('share');}
function chalSend(){var r=LASTRUN;if(!r)return;var inp=$('.pk-nick input');if(inp){SV.nick=inp.value.trim().slice(0,16);save();}
  var url=r.url();var th=ACT[actOf(r.i)];
  var cv=cardCanvas({col:th.c,lv:PK.load(LV[r.i]),path:r.rec,kicker:(SV.nick?upTR(SV.nick)+' · ':'')+L2('MEYDAN OKUYOR','CHALLENGES YOU'),title:nm(r.i),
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

/* ---- helpers shared with online.js */
/* HiveMQ first: its public broker keeps retained messages and last wills; EMQX's public one does not */
var BROKERS=['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt'];
function raceCode(){var a='abcdefghjkmnpqrstuvwxyz23456789',s='';for(var i=0;i<6;i++)s+=a[Math.floor(Math.random()*a.length)];return s;}
function copyText(t,ok){var done=function(){flash(ok||L2('Link kopyalandı','Link copied'),'🔗');};
  if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(done,function(){fallback();});}else fallback();
  function fallback(){var ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');done();}catch(e){}ta.remove();}}
function linkBox(url){return '<div class="pk-linkbox"><input type="text" readonly value="'+esc(url)+'" aria-label="'+L2('Yarış linki','Race link')+'" onfocus="this.select()"><button class="pk-btn" data-act="racecopy" type="button">⧉ '+L2('Kopyala','Copy')+'</button></div>';}
var EMOS=['👏','😂','😤','🔥','🫡'];
function lvOptions(sel){var opts='<optgroup label="'+L2('Bölümler','Levels')+'">',n=Math.min(LV.length,SV.open);sel=sel||'n:'+(n-1);
  for(var i=0;i<n;i++)opts+='<option value="n:'+i+'"'+(sel==='n:'+i?' selected':'')+'>'+tagOf(i)+' · '+esc(nm(i))+'</option>';opts+='</optgroup>';
  var my=(SV.my||[]).filter(function(E){return E.proof&&E.proof.ok;});
  if(my.length){opts+='<optgroup label="'+L2('Atölyem (kanıtlanmış)','My workshop (proven)')+'">';my.forEach(function(E){opts+='<option value="w:'+esc(E.id)+'"'+(sel==='w:'+E.id?' selected':'')+'>✎ '+esc(E.name)+'</option>';});opts+='</optgroup>';}
  return opts;}
function modeRadios(m){return '<div class="pk-nick pk-mode" role="radiogroup" aria-label="'+L2('Mod','Mode')+'">'+L2('Mod','Mode')
  +'<label><input type="radio" name="pkmode" value="normal"'+(m!=='rahat'?' checked':'')+'> ⚡ '+L2('Normal','Normal')+'</label><label><input type="radio" name="pkmode" value="rahat"'+(m==='rahat'?' checked':'')+'> 🐢 '+L2('Rahat','Relaxed')+'</label></div>';}
function modeName(m){return m==='rahat'?L2('Rahat mod','Relaxed mode'):L2('Normal mod','Normal mode');}

/* ---- wins in a challenge or a race never touch progress */
function competeWin(g){AU.play('win');BUZ([20,40,20,40,60]);
  if(g.race){onlineWin(g);return;}
  var c=g.chal,mine=+g.time.toFixed(2),win=mine<c.time||(mine===c.time&&g.deaths<c.deaths);LASTRUN=runOf(g);
  setTimeout(function(){if(G!==g)return;var s=$('[data-s="chal"]'),d=Math.abs(mine-c.time).toFixed(2);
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
  m=/[#&]yaris=([a-z0-9]+)/.exec(h);if(m){G=null;EDIT=null;var code=m[1];try{history.replaceState(null,'',location.pathname+location.search+(/yerel/.test(h)?'#yerel':''));}catch(e){}onJoin(code);return true;}return false;}
function competeAct(a,i){
  if(a==='chalmake'){shareScreen();return true;}
  if(a==='chalsend'){chalSend();return true;}
  if(a==='clearback'){show(SHAREBACK);return true;}
  if(a==='chalgo'){chalGo();return true;}
  if(a==='chalback'){shareScreen();return true;}
  if(a==='chalcopy'){var r=LASTRUN;if(r){var inp=$('.pk-nick input');if(inp){SV.nick=inp.value.trim().slice(0,16);save();}copyText(r.url());}return true;}
  if(onlineAct(a,i))return true;
  if(a==='dailycard'){dailyCard();return true;}
  return false;}
try{window.__pkVerify=chalVerify;window.__pkDecode=chalDecode;window.__pkPaths=typeof PK_PATH!=='undefined'?PK_PATH:null;window.__pkMkGhost=mkGhost;}catch(e){}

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

window.Paket={open:open,close:close,_win:function(){if(G&&!G.won)win();},_state:function(){return G;},_scr:function(x,y){return toScreen(x,y);},_edit:function(){return EDIT;},_levels:LV,_au:AU};
if(window.__paketQueued){window.__paketQueued=0;open();}
})();

})();

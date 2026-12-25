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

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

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

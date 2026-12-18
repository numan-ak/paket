global.PK=require('./core.js');var S=require('./solver.js');global.PKS={solve:S,deaths:S.deaths};var D=require('./daily.js'),fs=require('fs');
var a=+process.argv[2],b=+process.argv[3],out=process.argv[4],day=a;
(function go(){if(day>b)return;var d=day;D.make(d,null,function(def,n){fs.appendFileSync(out,d+' '+(def?n:0)+' '+(def?def.par:0)+' '+(def?def.model:0)+'\n');day++;go();});})();

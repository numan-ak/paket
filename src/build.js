// game.js = rules + levels + par times proven by the solver + interface, in one closure
/* daily table: the winning candidate per day, found offline by pre.js */
function dailyTable(){var fs=require('fs'),t=[];try{JSON.parse(fs.readFileSync('daily_table.json','utf8')).forEach(function(n,i){t[i]=n;});}catch(e){}return t;}
var fs=require('fs'),solve=require('./solver.js'),LV=require('./levels.js');
var paths=[];var par=(process.env.FAST?LV.map(function(){return 10;}):null)||LV.map(function(d,i){var r=solve(d,undefined,undefined,true);if(!r.ok)throw new Error('level '+(i+1)+' is not solvable');paths[i]=[r.sx,r.sy,r.path];return r.time;});
var out='/* Paket · a firewall-escape game by Numan AK · inspired by The World\'s Hardest Game */\n(function(){\n'
 +fs.readFileSync('core.js','utf8')+'\n'+fs.readFileSync('newlevels.js','utf8')+'\n'+fs.readFileSync('newlevels2.js','utf8')+'\n'+fs.readFileSync('levels.js','utf8')+'\n'+fs.readFileSync('audio.js','utf8')+'\n'+fs.readFileSync('solver.js','utf8')+'\n'+fs.readFileSync('daily.js','utf8')+'\nvar PK_DAILY='+JSON.stringify(dailyTable())+';\nvar PK_PAR='+JSON.stringify(par)+';var PK_PATH='+JSON.stringify(paths)+';\n'+fs.readFileSync('ui.js','utf8').replace('window.Paket={open:open,',function(){return fs.readFileSync('compete.js','utf8')+'\n'+fs.readFileSync('online.js','utf8')+'\nwindow.Paket={open:open,';})+'\n})();\n';
fs.writeFileSync('game.js',out);console.log('game.js',out.length,'bytes · par',par.join(' '));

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

const fs=require('node:fs');
const assert=require('node:assert/strict');
const engine=fs.readFileSync(__dirname+'/../docs/engine.js','utf8');
const run=new Function('assert',engine+'\n'+fs.readFileSync(__dirname+'/../docs/story.js','utf8')+`
function invariant(){
 assert(game.coins>=0&&Number.isInteger(game.coins));
 assert.equal(game.coins,2500+game.earnings-game.spending);
 for(const s of game.ships){
  assert(cargo(s)>=0&&cargo(s)<=limit(s));
  assert(s.hull>=0&&s.hull<=100);
  assert(s.hold.every(n=>n>=0));
  assert(s.cost.every(n=>n>=0));
  assert(!s.voyage||s.voyage.end>game.day);
 }
 for(const stock of game.stock)assert(stock.every(v=>Number.isInteger(v)&&v>=0));
}
let s=vessel();
assert(!deal(s,0,-1,true));
assert(!deal(s,0,41,true));
assert(!deal(s,0,1,false));
assert(!deal(s,4,40,true));
assert(!depart(s,0));
let c=acceptOrder(s,board(0)[0].id);
assert(!acceptOrder(s,c.id));
assert.equal(c.pay,915);
assert.equal(deal(s,6,10,true),440);
assert.equal(cargo(s),10);
assert(beginVoyage(s,1));
assert(!deal(s,6,2,true));
nextDay();assert(s.voyage);
nextDay();assert.equal(s.voyage,null);
assert.equal(game.coins,2975);
assert.equal(game.rep,9);
assert.equal(cargo(s),0);
assert.equal(s.hull,96);
assert.equal(game.done,1);
invariant();
for(let p=0;p<8;p++)for(let g=0;g<goods.length;g++){
 game=initial();s=vessel();s.p=p;
 const m=purchasable(s,g);
 assert(m>0);assert(!deal(s,g,m+1,true));
 const offer=quote(s.p,g,m,true);
 const portion=Math.floor(m/2);
 const total=deal(s,g,portion,true)+deal(s,g,m-portion,true);
 assert.equal(offer,total);
 assert(deal(s,g,m,false)<offer);
 assert.equal(s.cost[g],0);invariant();
}
game=initial();s=vessel();c=acceptOrder(s,board(0)[0].id);
for(let i=0;i<10;i++)nextDay();
assert.equal(game.orders.length,1);nextDay();assert.equal(game.orders.length,0);
while(game.day<14)nextDay();assert.equal(board(0).length,3);
assert(game.event);

const seen=new Set(), newsSeen=new Set();
for(let seed=1;seed<=200;seed++)for(let choice=0;choice<2;choice++){
 game=initial();game.seed=seed;s=vessel();game.crossings=2;game.calm=2;s.hull=75;
 const incident=hazard(s,5);seen.add(incident);
 const daysBefore=days(s,5);
 assert.equal(incident,hazard(s,5));assert(incident);
 assert(!beginVoyage(s,5));assert(beginVoyage(s,5,choice));
 assert.equal(s.voyage.end,daysBefore+(incident.options[choice].delay||0));
 while(s.voyage){nextDay();invariant()}
 newsSeen.add(game.event.id);
}
assert.equal(seen.size,incidents.length);assert.equal(newsSeen.size,bulletins.length);
console.log('Verified',seen.size,'voyage events and',newsSeen.size,'market changes');
const outcomes=new Set();
for(let path=0;path<16;path++){
 game=initial();game.seed=path+1;s=vessel();
 for(let step=0;step<4;step++){
  const c=chapter();
  if(c.place!==s.p){
   assert(!advanceCase(s,0,step));
   if(c.n)assert(deal(s,c.g,c.n,true));
   assert(beginVoyage(s,c.place,1));while(s.voyage)nextDay();
  }
  assert(readyForChapter(s));assert(advanceCase(s,(path>>step)&1,step));
  assert(!advanceCase(s,1,step));invariant();
  game=migrate(JSON.parse(JSON.stringify(game)));s=vessel();
 }
 assert.equal(game.story.journal.length,4);assert(!readyForChapter(s));
 outcomes.add(game.story.end);
 const income=dailyIncome();const pre=game.coins;nextDay();assert.equal(game.coins,pre+income);
}
assert.equal(outcomes.size,4);console.log('All 16 branches finished.',...outcomes);
const legacy=initial();legacy.version=2;delete legacy.story;delete legacy.seed;
legacy.stock=legacy.stock.map(a=>a.slice(0,7));legacy.ships[0].cost.length=7;legacy.ships[0].hold.length=7;
legacy.ships[0].hold[2]=6;legacy.ships[0].cost[2]=240;
game=migrate(legacy);assert.equal(cargo(vessel()),6);assert.equal(room(vessel()),34);
assert.equal(game.stock[0].length,goods.length);assert.equal(game.story.step,0);
game=initial();game.day=98;assert(seasonPrice(2,6)>1);assert(seasonPrice(2,1)<1);
let summerDuration=days(vessel(),5);game.day=245;assert.equal(days(vessel(),5),summerDuration+2);
game=initial();s=vessel();game.seed=1;const auto=newVessel(1,0,1);
game.ships.push(auto);auto.route=[0,1];captain(auto);assert(auto.voyage);assert(game.coins>=750);
for(let i=0;i<140;i++){nextDay();invariant()}
assert(game.sales>5);console.log('Captain trading ·',game.sales,'loads sold,',game.coins,'shillings.');
game=initial();s=vessel();game.seed=190;
for(let i=0;i<120&&game.rank<3;i++){
 const offer=board(s.p).find(o=>o.n<=purchasable(s,o.g)&&o.due>=game.day+days(s,o.to));
 const t=offer||bestTrade(s);
 if(!t.n){nextDay();continue}
 if(offer)acceptOrder(s,offer.id);
 assert(deal(s,t.g,t.n,true));
 if(s.hull<45&&game.coins>=hullCost(s)){credit(-hullCost(s),'repair');s.hull=100}
 assert(beginVoyage(s,t.to,0)||beginVoyage(s,t.to,1));
 while(s.voyage){nextDay();invariant()}
 if(s.hold[t.g])deal(s,t.g,s.hold[t.g],false);
 promote();invariant();
}
assert.equal(game.rank,3);
console.log('Won in',game.day,'days.',game.done,'contracts,',game.rep,'reputation, worth',netWorth());
console.log('All economy checks passed.');
`);
run(assert);

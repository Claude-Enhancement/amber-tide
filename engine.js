'use strict';
// Port supplies include goods brought in for redistribution.
// Positions are on the simplified Baltic chart, in chart units.
const goods = ['Grain','Herring','Timber','Iron','Cloth','Beer','Salt','Wax','Furs'];
const base = [23,34,48,92,115,43,59,76,108];
const ports = [
  {name:'Lübeck',     x:107,y:627, out:[6,5,4], needs:[2,3,7,8], art:'home'},
  {name:'Rostock',    x:268,y:584, out:[0,5], needs:[6,4], art:'rostock'},
  {name:'Copenhagen', x:208,y:400, out:[1,0], needs:[5,6,2], art:'copenhagen'},
  {name:'Danzig',     x:608,y:579, out:[0,2], needs:[1,4,8], art:'danzig'},
  {name:'Visby',      x:537,y:319, out:[4,7], needs:[0,5,3], art:'visby'},
  {name:'Stockholm',  x:470,y:131, out:[3,1], needs:[6,0], art:'stockholm'},
  {name:'Riga',       x:875,y:391, out:[2,7], needs:[4,6], art:'riga'},
  {name:'Reval',      x:843,y:176, out:[8,7], needs:[3,5,6], art:'reval'}
];
const designs = [
  {type:'Cog',capacity:40,rate:1,cost:3000},
  {type:'Snaikka',capacity:28,rate:1.55,cost:2450},
  {type:'Hulk',capacity:75,rate:.86,cost:5650}
];
const ranks=[['Merchant',0,0],['Guild Merchant',25,5000],['Alderman',65,11000],['Council Master',120,20000]];
const shipNames=['Kestrel','Sea Rose','Windward','North Star'];
const gIcons=[9,10,11,12,13,14,15,16,17];
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
const numeral=v=>v.toLocaleString('en-US');
const dateStr=(day,yr=true)=>{
  const d=new Date(Date.UTC(1372,4,1+day));
  return d.getUTCDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getUTCMonth()]+(yr?' '+d.getUTCFullYear():'');
};
const portName=p=>ports[p].name;
const newVessel=(id,p,type=0)=>({name:shipNames[id],p,type,hull:100,deck:false,rig:false,
  hold:goods.map(()=>0),cost:goods.map(()=>0),voyage:null,route:null});
const replenish=(p,g)=>ports[p].out.includes(g)?82:ports[p].needs.includes(g)?19:47;
const initial=()=>({version:3,seed:Math.floor(Math.random()*2147483646)+1,calm:0,story:{step:0,journal:[]},nextNews:3,day:0,coins:2500,rep:0,rank:0,ships:[newVessel(0,0)],active:0,
  stock:ports.map((p,i)=>goods.map((g,j)=>replenish(i,j)+((i*3+j*7)%11-5))),
  event:null,visited:[0],orders:[],taken:[],done:0,properties:[],sales:0,spending:0,earnings:0,
  logs:[{day:0,line:'Your merchant charter and the Kestrel are ready in Lübeck.',amount:2500}]});
let game=initial();
const vessel=()=>game.ships[game.active];
const cargo=s=>s.hold.reduce((x,y)=>x+y,0);
const limit=s=>designs[s.type].capacity+(s.deck?15:0);
const room=s=>limit(s)-cargo(s);
const avg=(s,g)=>s.hold[g]?s.cost[g]/s.hold[g]:0;
const hullCost=s=>(100-s.hull)*5;
const days=(s,to)=>{
  const a=ports[s.p],b=ports[to];
  return (s.p!==to&&winterPassage(s.p,to)?2:0)+Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/(95*designs[s.type].rate*(s.rig?1.35:1)*(s.hull<35?.68:1)));
};
function logEntry(line,amount=0){
  game.logs.unshift({day:game.day,line,amount});
  game.logs.length=Math.min(120,game.logs.length);
}
function credit(amount,line){
  game.coins+=amount;
  if(amount>0) game.earnings+=amount;
  else game.spending-=amount;
  logEntry(line,amount);
}
function unit(p,g,buy,offset=0){
  const supply=game.stock[p][g]+offset;
  const swing=.06*Math.sin((game.day+7*p+3*g)*.36);
  const event=game.event?.p===p&&game.event.g===g?game.event.factor:1;
  const mid=seasonPrice(p,g)*base[g]*clamp(1.48-.0096*supply+swing,.47,1.66)*event;
  return Math.max(1,buy?Math.ceil(mid*1.04):Math.floor(mid*.96));
}
// Walk the order book one unit at a time, so that splitting a trade never changes its price.
function quote(p,g,qty,buy){
  let cost=0;
  for(let i=0;i<qty;i++) cost+=unit(p,g,buy,buy?-i:i);
  return cost;
}
function purchasable(s,g,funds=game.coins){
  let n=0;
  const cap=Math.min(room(s),game.stock[s.p][g]);
  while(n<cap&&(funds-=unit(s.p,g,true,-n))>=0)n++;
  return n;
}
function unload(s,g,n){
  s.cost[g]=Math.round(avg(s,g)*(s.hold[g]-n));
  s.hold[g]-=n;
  game.stock[s.p][g]+=n;
}
function deal(s,g,n,buy){
  if(s.voyage||s.route||!Number.isInteger(n)||n<1||n>(buy?purchasable(s,g):s.hold[g]))return false;
  const amount=quote(s.p,g,n,buy);
  if(buy){
    game.stock[s.p][g]-=n;
    s.hold[g]+=n;
    s.cost[g]+=amount;
  }else{
    const gain=amount-avg(s,g)*n;
    if(gain>0)game.rep+=Math.min(5,Math.floor(gain/95));
    game.sales+=n;
    unload(s,g,n);
  }
  credit(buy?-amount:amount,(buy?'Bought ':'Sold ')+n+' '+goods[g].toLowerCase()+' in '+portName(s.p)+' · '+s.name);
  return amount;
}
function board(p){
  const era=Math.floor(game.day/14);
  return [0,1,2].map((k)=>{
    const g=ports[p].out[(k+era)%2];
    let wants=ports.map((v,i)=>i).filter(i=>i!==p&&ports[i].needs.includes(g));
    if(!wants.length)wants=ports.map((v,i)=>i).filter(i=>i!==p&&!ports[i].out.includes(g));
    wants.sort((a,b)=>days({p,type:0,hull:100},a)-days({p,type:0,hull:100},b));
    const to=wants[(era+Math.floor(k/2))%wants.length];
    const n=[10,16,24][k]+2*((p+era)%3);
    const duration=days({p,type:0,hull:100},to)+[8,7,5][k];
    return {id:era+'-'+p+'-'+k,p,to,g,n,pay:Math.round(base[g]*n*(1.55+.05*k)),rep:[6,9,13][k],due:game.day+duration};
  }).filter(c=>!game.taken.includes(c.id));
}
function acceptOrder(s,id){
  const c=board(s.p).find(c=>c.id===id);
  if(!c||s.voyage||s.route||game.orders.length>=3)return false;
  game.orders.push(c);
  game.taken.push(c.id);
  logEntry('Signed for '+c.n+' '+goods[c.g].toLowerCase()+' to '+portName(c.to)+'.');
  return c;
}
function fulfill(s,c){
  if(s.voyage||s.route||s.p!==c.to||s.hold[c.g]<c.n||!game.orders.includes(c))return false;
  unload(s,c.g,c.n);
  credit(c.pay,'Delivered '+c.n+' '+goods[c.g].toLowerCase()+' to '+portName(c.to)+'.');
  game.rep+=c.rep;
  game.orders.splice(game.orders.indexOf(c),1);
  game.sales+=c.n;
  game.done++;
  return true;
}
function depart(s,to){
  if(s.voyage||to===s.p||!ports[to])return false;
  const duration=days(s,to);
  s.voyage={to,start:game.day,end:game.day+duration};
  logEntry(s.name+' set sail for '+portName(to)+'.');
  return true;
}
function bestTrade(s,to=null,budget=game.coins){
  let best={profit:0};
  ports.forEach((v,i)=>{
    if(i===s.p||(to!==null&&to!==i))return;
    goods.forEach((name,g)=>{
      const cap=purchasable(s,g,budget);
      let profit=0;
      for(let j=0;j<cap;j++){
        const margin=unit(i,g,false,j)-unit(s.p,g,true,-j);
        if(margin<=0) break;
        profit+=margin;
        if(profit>best.profit)best={profit,g,n:j+1,to:i};
      }
    });
  });
  return best;
}
// A hired captain buys a single profitable load per leg, keeping a cash reserve.
function captain(s){
  const route=s.route;
  if(!route||s.voyage)return;
  s.route=null;
  for(let i=0;i<goods.length;i++)if(s.hold[i])deal(s,i,s.hold[i],false);
  if(s.hull<35&&game.coins>=hullCost(s)){
    credit(-hullCost(s),s.name+' · captain ordered repairs');
    s.hull=100;
  }
  const to=route.find(i=>i!==s.p);
  const order=bestTrade(s,to,Math.min(game.coins-750,1750));
  if(!order.profit){logEntry(s.name+' ended its route. No profitable cargo within budget.');return;}
  deal(s,order.g,order.n,true);
  s.route=route;
  depart(s,to);
}
function dailyIncome(){return game.properties.reduce((total,t)=>total+t.yield,0)+(game.story.annuity||0)}
function netWorth(){
  let sum=game.coins+game.properties.length*1200;
  for(const s of game.ships){
    sum+=Math.round(designs[s.type].cost*.5*s.hull/100)+(s.deck?500:0)+(s.rig?400:0);
    sum+=s.cost.reduce((a,b)=>a+b,0);
  }
  return sum;
}
function promote(){
  const target=ranks[game.rank+1];
  if(!target||game.rep<target[1]||netWorth()<target[2])return false;
  game.rank++;
  logEntry('The guild appointed you '+target[0]+'.');
  return target[0];
}
function nextDay(){
  const events=[];
  game.day++;
  if(game.day%14===0)game.taken=[];
  if(game.day>=game.nextNews){
    changeMarket();
    logEntry(marketNews());
    if(!vessel().voyage)events.push(marketNews());
  }
  game.stock.forEach((arr,p)=>arr.forEach((v,g)=>{
    const diff=replenish(p,g)-v;
    const move=Math.sign(diff)*Math.min(Math.abs(diff),Math.ceil(Math.abs(diff)*.13));
    arr[g]=clamp(v+move+Math.round(1.7*Math.sin((game.day+g*4+p*7)*1.4)),0,5000);
  }));
  const rent=dailyIncome();
  if(rent)credit(rent,'Trading and partnership income');
  for(const c of game.orders.slice()){
    if(c.due<game.day){
      game.orders.splice(game.orders.indexOf(c),1);
      const note=portName(c.to)+' contract expired.';
      events.push(note);
      logEntry(note);
    }
  }
  for(const s of game.ships){
    const v=s.voyage;
    if(!v)continue;
    s.hull=Math.max(0,s.hull-2);
    if(v.end>game.day)continue;
    s.p=v.to;
    s.voyage=null;
    if(!game.visited.includes(s.p)){game.rep+=3;game.visited.push(s.p)}
    let line=s.name+' arrived in '+portName(s.p)+'.';
    logEntry(line);
    if(s.route) {
      captain(s);
      if(!s.route) events.push(s.name+' ended its route in '+portName(s.p)+'.');
    }else{
      const delivered=game.orders.slice().filter(c=>fulfill(s,c));
      if(delivered.length)line+=' Delivered cargo for '+numeral(delivered.reduce((m,c)=>m+c.pay,0))+' shillings.';
      events.push(line);
    }
  }
  return events;
}


// Warnings on the chart let the player choose how to handle a risky crossing.
const incidents=[
 {title:'Corsairs sighted',pic:3,story:'A pilot spotted two raiders on your course. A convoy will pass this way in two days, or you can hire an escort and leave now.',
  options:[{label:'Hire an escort',fee:125},{label:'Join the convoy',delay:2}]},
 {title:'Pilgrims on the quay',pic:4,story:'Stranded travelers need passage to a monastery on the way. A stop there will earn the gratitude of the guild.',
  options:[{label:'Give them passage',delay:1,rep:4},{label:'Keep your course'}]},
 {title:'Storm on the horizon',pic:6,story:'Gale winds are sweeping across the channel. The crew can press on through the storm or take a sheltered route along the coast.',
  options:[{label:'Weather the gale',damage:15},{label:'Sail the coast',delay:2}]},
 {title:'The shoals',pic:5,story:'A local pilot knows a shortcut through a chain of rocky shallows. She will take the helm for a fee.',
  options:[{label:'Hire the pilot',fee:85,delay:-1},{label:'Stay in deep water'}]}
];

function beginVoyage(s,to,choice){
  const warning=hazard(s,to);
  const option=warning?warning.options[choice]:{};
  if(!option||game.coins<(option.fee||0)||s.hull<=(option.damage||-1)||!depart(s,to))return false;
  game.crossings=(game.crossings||0)+1;
  game.calm=warning?0:(game.calm||0)+1;
  if(warning)game.lastEvent=incidents.indexOf(warning);
  if(warning){
    s.voyage.end+=option.delay||0;
    s.hull=Math.min(100,s.hull-(option.damage||0));
    game.rep+=option.rep||0;
    credit(-(option.fee||0),warning.title+' · '+option.label+(option.rep?' · +'+option.rep+' reputation':''));
  }
  return true;
}

// A single saved campaign seed keeps warnings stable when a player reopens a chart.
function chance(seed,tag){
  let x=(seed^Math.imul(tag+1,0x9e3779b1))>>>0;
  x=Math.imul(x^(x>>>16),0x45d9f3b);
  x=Math.imul(x^(x>>>16),0x45d9f3b);
  return ((x^(x>>>16))>>>0)/4294967296;
}
function migrate(old){
  if(!old||![2,3].includes(old.version)||!old.ships?.[old.active]||old.stock?.length!==8)return null;
  if(old.version===3)return old;
  const fresh=initial();
  old.stock=old.stock.map((row,p)=>goods.map((_,g)=>row[g]??fresh.stock[p][g]));
  for(const s of old.ships){
    s.hold=goods.map((_,g)=>s.hold[g]||0);
    s.cost=goods.map((_,g)=>s.cost[g]||0);
  }
  return {...fresh,...old,version:3,event:null,nextNews:old.day+3};
}
const month=()=>new Date(Date.UTC(1372,4,1+game.day)).getUTCMonth()+1;
const fairSeason=()=>month()>=8&&month()<=10;
const winterPassage=(a,b)=>[12,1,2].includes(month())&&Math.max(a,b)>=5;
function seasonPrice(p,g){
  if(fairSeason()&&p===2)return g===6?1.26:g===1?.79:1;
  if([9,10].includes(month())&&g===0&&(p===1||p===3))return .84;
  if([12,1,2].includes(month())&&p>=5&&g===0)return 1.17;
  return 1;
}
function seasonNote(){
  if(fairSeason())return 'Scania fairs · Copenhagen salt +26%, herring −21%.'+([9,10].includes(month())?' Harvest grain −16% in Rostock and Danzig.':'');
  if([12,1,2].includes(month()))return 'Winter · Stockholm, Riga and Reval add two sailing days. Grain there costs 17% more.';
  return 'Open sailing season · The herring fairs start in August.';
}
const bulletins=[
  ['Salt spoiled by rain',6,1.34,'The cooper found brine in the bottom of the storehouse.'],
  ['A rich catch',1,.67,'Boats came in so full that even the ferrymen helped unload.'],
  ['A brewer buys the harvest',0,1.29,'The maltsters have bought up most of the grain on the quay.'],
  ['A new church roof',2,1.37,'The carpenters are paying a premium for straight timbers.'],
  ['Iron from the north',3,.74,'A convoy has landed more iron than the smiths can take.'],
  ['Cloth fair',4,1.31,'Tailors are cutting new gowns for a council wedding.'],
  ['Sour casks',5,1.35,'Three brewers have tipped their last batch into the gutter.'],
  ['Candle orders',7,1.33,'The churches are laying in stores of beeswax.'],
  ['Pelts on the quay',8,.72,'Fur traders have arrived together from the east.'],
  ['The guild feast',1,1.28,'A feast day menu has emptied the fish stalls.'],
  ['Fresh barrels',5,.7,'A brewer needs his cellar cleared before the next batch.'],
  ['Grain ships arrive',0,.76,'Every loft along the quay is full of sacks.']
];
function changeMarket(){
  const roll=k=>chance(game.seed,game.day*19+20000+k);
  let id=Math.floor(roll(0)*bulletins.length);
  if(id===game.event?.id)id=(id+1)%bulletins.length;
  const [title,g,factor]=bulletins[id];
  const p=Math.floor(roll(1)*ports.length);
  game.nextNews=game.day+5+Math.floor(roll(2)*6);
  game.event={p,g,factor,title,id,end:game.nextNews};
}
function marketNews(){
  const e=game.event;
  if(!e)return 'Markets are steady. Look for goods produced locally.';
  return portName(e.p)+' · '+goods[e.g]+(e.factor>1?' +':' −')+Math.round(Math.abs(e.factor-1)*100)+'% until '+dateStr(e.end,false)+'.';
}
incidents.push(
  {title:'The drifting lighter',pic:3,story:'A rope has snapped. A lighter laden with flour is drifting towards the shoals. Its crew have only one oar between them.',
   options:[{label:'Tow them home',delay:1,rep:5},{label:'Signal the watch'}]},
  {title:'A letter under seal',pic:18,story:'A messenger has missed the tide. He offers silver to carry a sealed letter to a factor a day’s sail off your course.',
   options:[{label:'Carry the letter',delay:1,fee:-112},{label:'Keep to the channel'}]},
  {title:'Oakum and pitch',pic:11,story:'At low tide a shipwright offers to recaulk your leaky seams. She can finish the job by tomorrow if you lend her two hands.',
   options:[{label:'Help the shipwright',delay:1,damage:-24},{label:'Leave at high water'}]},
  {title:'The missing bell',pic:12,story:'A village lost its chapel bell to the sea. The parish will pay you to collect a smaller one along the coast. Its weight will strain the deck.',
   options:[{label:'Take the charter',damage:7,fee:-94,rep:2},{label:'Leave the deck clear'}]},
  {title:'Fog in the narrows',pic:5,story:'The lead line comes back streaked with clay. The skipper expected sand. A local boat can lead you past the shoal before the fog clears.',
   options:[{label:'Pay the boatman',fee:52},{label:'Wait for daylight',delay:1}]}
);
function hazard(s,to){
  if(to===s.p||s.voyage||s.route||!game.crossings)return null;
  const k=game.crossings*37;
  if(game.calm<2&&chance(game.seed,k)>.45)return null;
  const pool=incidents.filter((item,index)=>index!==game.lastEvent&&
    (index!==3||days(s,to)>1)&&(index!==6||s.hull<84));
  return pool[Math.floor(chance(game.seed,k+1+to*3+s.p)*pool.length)];
}

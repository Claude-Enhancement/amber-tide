'use strict';
const $=q=>document.querySelector(q);
const music=new Audio('art/harbor.mp3');
music.loop=true;
music.volume=.38;
const panel=$('#window');
let page='',selected=6,qty=1,destination=1,speed=0,mode='buy',routeMode=false,clock,notifier;
const num=n=>numeral(Math.round(n));
const money=(n,size=21)=>'<span class="money">'+sprite(0,size)+num(n)+'</span>';
const textbtn=(a,label,cls='',off=false,tip='')=>'<button type="button" data-do="'+a+'" class="'+cls+'" '+(off?'disabled ':'')+(tip?'title="'+tip+'" aria-label="'+tip+'"':'')+'>'+label+'</button>';
const stat=(a,label,tip)=>textbtn(a,label,'stat',false,tip);
const titleNames={story:storyTitle,journal:'Case journal',news:'Market news',history:'Port history',sources:'Historical records',gallery:'Art gallery',enlarge:'Art gallery',hall:'Town Hall',guild:'Guild Hall',market:'Market',tavern:'Tavern',yard:'Shipyard',chart:'Sea Chart',fleet:'Fleet',orders:'Contracts',ledger:'Ledger',help:'Merchant’s Guide',settings:'Game Menu',risk:'Captain’s Decision',win:'Council Master',route:'Trade Route',load:'Load Game'};
const allPlaces=['yard','hall','market','guild','tavern'];
const counts=()=>game.orders.length||(vessel().voyage?0:board(vessel().p).length);
const flag=()=>counts()?'<b class="badge">'+counts()+'</b>':'';
const progress=v=>'<span class="progress"><i style="width:'+clamp(v,0,100)+'%"></i></span>';
function toast(t){
  const n=$('#notices');
  const parts=Array.isArray(t)?t:[t];
  n.textContent=(language==='pl'?parts.map(plText):parts).join(' ');
  (panel.open?panel:document.body).append(n);
  n.classList.add('visible');
  clearTimeout(notifier);
  notifier=setTimeout(()=>n.classList.remove('visible'),3800);
}
function render(){
  const s=vessel(),v=s.voyage,p=s.p;
  const timeButtons=['pause','play','fast'].map((ic,i)=>textbtn('speed:'+i,icon(ic,19),speed===i?'on':'',false,['Pause','Play','Fast forward'][i])).join('');
  $('#hud').innerHTML=`
    <div class="brand"><img src="art/crest.svg" alt=""><div class="brandText"><h1>Amber Tide</h1><span translate="no">${game.captain||''}</span></div></div>
    <div class="stats">
      ${stat('ledger',sprite(0,34)+'<strong>'+num(game.coins)+'</strong>','Lübeck shillings · Open ledger')}
      ${stat('market',sprite(2,32)+'<span>'+cargo(s)+'<em> / </em>'+limit(s)+'</span>','Cargo · Inspect hold')}
      ${stat('hall',sprite(1,36)+game.rep,'Reputation · '+ranks[game.rank][0])}
    </div>
    <div class="time">${icon('sun',25)}<span>${dateStr(game.day)}</span></div>
    <div class="speed">${timeButtons}</div>
    <div class="menu">${languageButton()}${textbtn('help',icon('help',24),'',false,'How to play')}${textbtn('settings',icon('settings',25),'',false,'Game menu')}</div>`;
  const src='art/'+(v?'sea':ports[p].art)+'.webp';
  if($('#landscape').dataset.src!==src){
    $('#landscape').style.backgroundImage='url("'+src+'")';
    $('#landscape').dataset.src=src;
  }
  $('#view').classList.toggle('atSea',!!v);
  $('#location').innerHTML='<div>'+scrollwork+'<span>'+(v?'Baltic Sea':portName(p))+'</span>'+scrollwork+'</div>';
  if(v){
    $('#places').innerHTML=`<div class="voyage frame"><div class="between"><strong>To ${portName(v.to)}</strong><span>${v.end-game.day} ${v.end-game.day===1?'day':'days'} left</span></div>
    ${progress(100*(game.day-v.start)/(v.end-v.start))}
    <div class="between"><span>${s.name} · ${s.route?'Trade route':'At sea'}</span><span>Due ${dateStr(v.end,false)}</span></div></div>`;
  }else{
    $('#places').innerHTML=allPlaces.map(k=>textbtn(k,icon(k,22)+'<span>'+titleNames[k]+'</span><i></i>','marker '+k)).join('')+
      textbtn('fleet','','ship-area',false,s.name+' · Inspect ship');
  }
  $('#dispatch').innerHTML=storyBadge()+newsRibbon();
  const commands=[['history',4,'History'],['chart',5,'Sea Chart'],['fleet',6,'Fleet'],['orders',7,'Contracts'],['ledger',8,'Ledger']];
  $('#dock').innerHTML=`
    ${textbtn('fleet',sprite(3,77)+
      '<span class="vesselInfo"><span><strong translate="no">'+s.name+'</strong><em>'+designs[s.type].type+'</em></span><span class="hull">Hull '+progress(s.hull)+s.hull+'%</span></span>','frame vessel '+(s.hull<35?'damaged':''),false,'Manage '+s.name)}
    <div class="nav frame">${commands.map(([id,i,name])=>textbtn(id,sprite(i,42)+'<span>'+name+'</span>'+(id==='orders'?flag():''),(!page&&id==='close')||page===id?'active':'')).join('')}</div>
    ${textbtn(v?'skip':'chart',icon(v?'fast':'sail',31)+'<span>'+(v?'Arrive now':'Set Sail')+'</span>','sailButton')}`;
  for(const id of ['hud','location','places','dispatch','dock'])localize(document.getElementById(id));
}
function time(val){
  clearInterval(clock);
  speed=val;
  if(val)clock=setInterval(()=>{
    if(page||document.hidden)return;
    const entries=nextDay();
    if(entries.length){if(entries.some(e=>e!==marketNews()))time(0);toast(entries)}
    save();render();
  },val===2?390:1400);
  render();
}
function dismiss(){
  page='';routeMode=false;
  if(panel.querySelector('#notices'))document.body.append($('#notices'));
  if(panel.open)panel.close();
  if(!$('#start').hidden)return;
  render();
}
function show(k,keep=false){
  const s=vessel();
  if(!keep){
    routeMode=k==='route';
    if(k==='market'&&(s.voyage||s.route)) k='fleet';
    if(k==='market'){
      const loaded=s.hold.findIndex(n=>n>0);
      selected=loaded>=0?loaded:ports[s.p].out[0];mode=loaded>=0?'sell':'buy';qty=1;
    }
    if(k==='orders'&&!game.orders.length&&!s.voyage)k='guild';
    if(k==='chart'||k==='route'){
      const target=game.orders.find(o=>s.hold[o.g]>=o.n&&o.to!==s.p);
      const c=chapter(),casePort=game.story.step>0&&c.place!==undefined&&c.place!==s.p&&(!c.n||s.hold[c.g]>=c.n)?c.place:null;
      destination=s.voyage?.to??target?.to??casePort??bestPort(s)??(s.p===0?1:0);
    }
  }
  if(k==='history'&&!keep&&page!=='history')portIndex=s.p;
  const previous=page;
  page=k;render();
  const priorScroll=panel.querySelector('.content')?.scrollTop||0;
  panel.className=k;
  const contents={story:storyView,journal:journalView,history:historyView,news:newsView,sources:sourcesView,gallery:galleryView,enlarge:largeView,market:marketView,hall:hallView,chart:chartView,route:chartView,yard:yardView,tavern:tavernView,fleet:fleetView,guild:ordersView,orders:ordersView,ledger:ledgerView,help:helpView,settings:settingsView,load:loadView,win:winView,risk:riskView};
  const small=['yard','tavern','market','hall','guild'].includes(k)?portName(s.p)+'  ·  ':'';
  if(panel.querySelector('#notices')){
    $('#notices').classList.remove('visible');
    document.body.append($('#notices'));
  }
  panel.innerHTML=`<div class="modalHead"><div><h2 id="pagetitle">${titleNames[k]}</h2><p>${small}${dateStr(game.day)}</p></div><div class="balance">${money(game.coins,28)}</div>${languageButton()}${textbtn('close',icon('close',21),'x',false,'Close')}</div>
    <div class="content">${contents[k](s)}</div>`;
  localize(panel);
  if(!panel.open)panel.showModal();
  if(previous===page)panel.querySelector('.content').scrollTop=priorScroll;
}
function bestPort(s){
  if(!cargo(s))return null;
  let best=-1,choice=null;
  ports.forEach((v,i)=>{
    const price=s.hold.reduce((sum,n,g)=>sum+quote(i,g,n,false),0);
    if(i!==s.p&&price>best){best=price;choice=i}
  });
  return choice;
}
function marketView(s){
  const p=s.p;
  return `<div class="between portInfo"><span>${icon('anchor',19)} ${s.name} · ${designs[s.type].type}</span><span>${sprite(2,24)} Cargo <b>${cargo(s)} / ${limit(s)}</b></span></div>
  <div class="marketGrid">
    <div class="prices"><div class="item heading"><span>Goods</span><span>Stock</span><span>Buy</span><span>Sell</span><span>Hold</span></div>
    ${goods.map((g,i)=>textbtn('good:'+i,`<span>${sprite(gIcons[i],36)}${g}</span><span>${game.stock[p][i]}</span><span class="${ports[p].out.includes(i)?'mint':''}">${game.stock[p][i]?unit(p,i,true):'–'}</span><span class="${s.hold[i]&&unit(p,i,false)>avg(s,i)?'mint':''}">${unit(p,i,false)}</span><b>${s.hold[i]||'–'}</b>`,'item '+(selected===i?'selected':''))).join('')}
    <p class="note">Shillings per load. Larger orders move the market.</p></div>
    <div class="order inset" id="orderBox">${orderBox(s)}</div>
  </div>
  <div class="footer">${(game.story.step>0&&game.story.step<4?textbtn('story','Story'):'')+textbtn('guild','Contracts')}${textbtn('chart',icon('sail')+' Plan voyage')}</div>`;
}
function orderBox(s){
  const p=s.p,g=selected,buy=mode==='buy',cap=buy?purchasable(s,g):s.hold[g];
  const request=chapter();
  const wants=game.orders.find(c=>c.g===g&&c.to!==p);
  const target=ports.map((p,i)=>i).filter(i=>i!==p).sort((a,b)=>unit(b,g,false)-unit(a,g,false))[0];
  const stat=ports[p].out.includes(g)?'Local export':ports[p].needs.includes(g)?'In demand':'Regular supply';
  const reason=buy?!room(s)?'Hold full':!game.stock[p][g]?'Out of stock':'Not enough silver':'None aboard';
  const quoteValue=quote(p,g,qty,buy);
  const diff=quoteValue-Math.round(qty*avg(s,g));
  return `<div class="product">${sprite(gIcons[g],55)}<div><h3>${goods[g]}</h3><span>${stat}</span></div></div>
    <div class="tabs">${textbtn('mode:buy','Buy',buy?'chosen':'')}${textbtn('mode:sell','Sell',!buy?'chosen':'')}</div>
    <div class="between"><label for="quantity">Loads</label><span>${cap} available</span></div>
    <div class="counter">${textbtn('minus','−','',qty<=1)}<input id="quantity" type="number" min="1" max="${cap||1}" value="${qty}" inputmode="numeric" aria-label="Quantity">${textbtn('plus','+','',qty>=cap)}${textbtn('max',buy?'Max':'All','',!cap)}</div>
    <div id="cost"><div class="between"><b>Total</b>${money(cap?quoteValue:0,26)}</div>
    <div class="small">${!buy&&cap?`<span class="${diff>=0?'mint':'loss'}">${diff>=0?'Profit':'Loss'} · ${num(Math.abs(diff))} shillings</span>`:'Average cost · '+(s.hold[g]?num(avg(s,g))+' shillings':'–')}</div>
    ${textbtn('deal',cap?(buy?'Buy ':'Sell ')+qty+' '+goods[g].toLowerCase():reason,'gold full',!cap||qty>cap)}</div>
    <p class="tip">${request.g===g?'Story · '+request.request:wants?'Contract · '+wants.n+' for '+portName(wants.to)+' by '+dateStr(wants.due,false):'Best offer · '+portName(target)+' pays '+unit(target,g,false)+' shillings per load.'}</p>`;
}
function ordersView(s){
  const available=page==='guild', atSea=s.voyage||s.route;
  const orders=available?atSea?[]:board(s.p):game.orders;
  return `<div class="tabs">${textbtn('guild','Local offers',available?'chosen':'',!!atSea)}${textbtn('active','Signed ('+game.orders.length+'/3)',available?'':'chosen')}</div>
    <p>${available?'Supply your own cargo. The guild pays on arrival. New offers on '+dateStr(game.day+14-game.day%14,false)+'.':'Deliver the full order in one ship by the due date. Delivery is automatic on arrival.'}</p>
    ${orders.map(c=>{
      const here=s.p===c.to&&!atSea, enough=s.hold[c.g]>=c.n;
      const action=available?textbtn('accept:'+c.id,game.orders.length===3?'Book full':'Accept','gold',game.orders.length===3):
          atSea?textbtn('fleet','Fleet'):here&&enough?textbtn('deliver:'+c.id,'Deliver','gold'):
          !enough?textbtn('supply:'+c.id,'Buy cargo','gold'):textbtn('plan:'+c.to,'Set course','gold');
      return `<div class="row contract">${sprite(gIcons[c.g],46)}<div class="expand"><h3>${c.n} ${goods[c.g].toLowerCase()} to ${portName(c.to)}</h3><p>Due ${dateStr(c.due,false)} · ${c.due-game.day} days left${!available?' · '+s.hold[c.g]+' aboard':''}</p></div>
      <div class="rewards">${money(c.pay,24)}<span>${sprite(1,21)} +${c.rep}</span></div><div class="actions">${action}${!available?textbtn('drop:'+c.id,'Cancel','plain'):''}</div></div>`;
    }).join('')||'<div class="empty">No '+(available?'more offers in '+portName(s.p):'active contracts')+'.</div>'}
    <div class="footer"><span class="muted">${game.done} completed</span>${!atSea?textbtn('market','Open market'):''}</div>`;
}
function chartView(s){
  const target=ports[destination],sailing=s.voyage,orig=s.p,here=orig===destination,n=days(s,destination);
  const orders=game.orders.filter(c=>c.to===destination);
  const value=s.hold.reduce((a,m,i)=>a+quote(destination,i,m,false),0);
  const delta=value-s.cost.reduce((a,m)=>a+m,0);
  const trade=bestTrade(s,destination,routeMode?Math.min(game.coins-750,1750):game.coins);
  const startBlocked=here||!!sailing||(routeMode&&!trade.profit);
  const incident=routeMode?null:hazard(s,destination);
  const body=sailing?`<p>${s.name} is sailing to ${portName(sailing.to)}. Due ${dateStr(sailing.end,false)}.</p>`:here?'<p>Choose another port on the chart.</p>':
    `<p>${s.name} · ${n} ${n===1?'day':'days'} from ${portName(orig)}<br>Arrival on ${dateStr(game.day+n,false)}</p>`;
  const task=chapter();
  const taskNote=!routeMode&&game.story.step>0&&task.place===destination?'<p class="storyAlert">✦ '+task.request+'</p>':'';
  const info=routeMode?`<p>${trade.profit?'First load · '+trade.n+' '+goods[trade.g].toLowerCase():'No profitable cargo within budget.'}</p>`:
    orders.length?orders.map(c=>'<p class="mint">Contract · '+c.n+' '+goods[c.g].toLowerCase()+' by '+dateStr(c.due,false)+(s.hold[c.g]<c.n?' · short '+(c.n-s.hold[c.g]):' · ready')+'</p>').join(''):
    cargo(s)?`<p class="${delta<0?'loss':'mint'}">Current resale · ${num(value)} shillings (${delta>=0?'+':''}${num(delta)})</p>`:'<p>Empty hold · '+(trade.profit?'Try buying '+trade.n+' '+goods[trade.g].toLowerCase()+'.':'No cargo aboard.')+'</p>';
  return `<div class="chartGrid"><div><div class="chartArt">${seaChart(orig,destination)}
    ${ports.map((p,i)=>textbtn('dest:'+i,'<i></i><span>'+p.name+'</span>'+(game.orders.some(c=>c.to===i)?'<b class="badge">!</b>':game.story.step>0&&i===chapter().place?'<b class="badge quest">✦</b>':''),'pin '+(i===orig?'origin ':'')+(i===destination?'chosen':'')).replace('<button','<button style="left:'+p.x/10+'%;top:'+p.y/7.4+'%"')).join('')}</div>
    <div class="mapLegend"><span><i></i>Departure</span><span><i></i>Destination</span><span>! &nbsp;Contract</span>${game.story.step>0&&game.story.step<4?'<span>✦ Story</span>':''}</div></div>
    <div class="destination"><h3>${target.name}</h3>${body}
      <div class="sheet"><div class="heading"><span>Goods</span><span>Buy</span><span>Sell</span></div>
      ${goods.map((g,i)=>`<div><span>${sprite(gIcons[i],23)}${g}</span><span class="${target.out.includes(i)?'mint':''}">${game.stock[destination][i]?unit(destination,i,true):'–'}</span><span class="${target.needs.includes(i)?'mint':''}">${unit(destination,i,false)}</span></div>`).join('')}</div>
      ${info}${taskNote}
      ${game.event?.p===destination?'<p class="storyAlert">'+marketNews()+'</p>':''}
      ${incident?'<div class="warning">'+incident.title+' · Choose before sailing</div>':''}
      ${sailing?textbtn('skip','Arrive now','gold full'):textbtn(routeMode?'assign':'sail',routeMode?'Start trade route':'Sail to '+target.name,'gold full',startBlocked)}
    </div></div>
    <div class="footer"><span class="muted">${routeMode?'The captain buys and sells on each leg. Keeps 750 shillings in reserve.':seasonNote()}</span>${sailing||routeMode?textbtn('fleet','Fleet'):textbtn('market','Market')}</div>`;
}
function yardView(s){
  const repairs=hullCost(s),full=game.ships.length>=4;
  const item=(id,label,pic,desc,cost,done='')=>`<div class="row">${sprite(pic,41)}<div class="expand"><h3>${label}</h3><p>${desc}</p></div>${textbtn(id,done||money(cost),'buyBtn',!!done||game.coins<cost)}</div>`;
  return `<h4>${s.name} · ${designs[s.type].type}</h4>
    ${item('fix','Repair hull',11,'Hull at '+s.hull+'%. Below 35% the ship sails slower.',repairs,!repairs?'Full hull':'')}
    ${item('deck','Extend the hold',2,'Add space for 15 loads.',950,s.deck?'Fitted':'')}
    ${item('rig','Improve rigging',13,'Sail 35% faster.',800,s.rig?'Fitted':'')}
    <h4>Buy a ship · ${game.ships.length} of 4</h4>
    ${designs.map((d,i)=>item('purchase:'+i,d.type,3,d.capacity+' loads · '+Math.round(d.rate*100)+'% speed',d.cost,full?'Fleet full':'')).join('')}
    <div class="footer">${textbtn('fleet','Manage fleet')}</div>`;
}
function fleetView(s){
  const manual=s.route?textbtn('stop','End trade route','gold'):s.voyage?textbtn('skip','Arrive now','gold'):textbtn('chart','Set sail','gold');
  const onBoard=s.hold.map((n,g)=>n?textbtn('cargo:'+g,sprite(gIcons[g],28)+n+' '+goods[g].toLowerCase(),'chip',!!s.voyage):'').join('');
  return game.ships.map((t,i)=>{
    const sub=t.voyage?'To '+portName(t.voyage.to)+' · '+(t.voyage.end-game.day)+'d':portName(t.p);
    return `<div class="row fleetRow ${s===t?'current':''}">${sprite(3,59)}<div class="expand"><h3>${t.name} · ${designs[t.type].type}</h3>
      <p>${sub}${t.route?' · Auto':''} &nbsp;·&nbsp; Hull ${t.hull}% &nbsp;·&nbsp; Cargo ${cargo(t)}/${limit(t)}</p></div>
      ${t===s?'<span class="mint">Selected</span>':textbtn('use:'+i,'Select')}</div>`;
  }).join('')+`
    <h4>${s.name} · Cargo hold</h4>
    <div class="chips">${onBoard||'<span class="muted">No goods aboard.</span>'}</div>
    ${s.route?'<p>Captain trading between '+s.route.map(portName).join(' and ')+'. End the route to take command on arrival.</p>':
    game.ships.length===1?'<p>Buy a second vessel at the shipyard to unlock automatic trade routes.</p>':
    !s.voyage?'<p>Assign an empty ship to a route and its captain will trade automatically. Keep one ship under your command.</p>':''}
    <div class="footer">${!s.voyage?textbtn('yard','Shipyard')+(game.ships.length>1?textbtn('route','Trade route','',cargo(s)>0||game.ships.filter(t=>!t.route).length<2):'')+textbtn('market','Market'):textbtn('chart','Sea chart')}${manual}</div>`;
}
function hallView(s){
  const rank=ranks[game.rank],next=ranks[game.rank+1],worth=netWorth();
  const owned=game.properties.some(o=>o.p===s.p);
  return `<div class="rank">${sprite(1,76)}<div><h3>${rank[0]}</h3><p>${game.visited.length} of 8 ports visited · ${game.done} contracts completed</p></div></div>
    ${next?`<h4>Next rank · ${next[0]}</h4><div class="row bars"><div>Reputation <strong>${game.rep} / ${next[1]}</strong>${progress(game.rep*100/next[1])}</div><div>Net worth <strong>${num(worth)} / ${num(next[2])}</strong>${progress(worth*100/next[2])}</div></div>
    <p>Gain reputation from contracts, first visits to new ports, and profitable sales. Reach Council Master at 120 reputation and 20,000 net worth.</p>
    ${textbtn('promote','Claim promotion','gold',game.rep<next[1]||worth<next[2])}`:'<p class="mint">You lead the merchants’ council. The ports remain open for trade.</p>'}
    <h4>Trading offices · ${game.properties.length} of 8</h4>
    <div class="row">${sprite(4,51)}<div class="expand"><h3>${portName(s.p)} office</h3><p>Earn 24 shillings per day from local brokerage fees.</p></div>
    ${textbtn('office',owned?'Owned':'Open · 1,200','',owned||game.coins<1200||s.voyage)}</div>
    <div class="footer">${textbtn('orders','Contracts')}${textbtn('ledger','Ledger')}</div>`;
}
function tavernView(s){
  const best=bestTrade(s);
  return `<div class="rank">${sprite(14,65)}<div><h3>News from the docks</h3><p>${marketNews()}</p></div></div>
    <p>${seasonNote()}</p>
    <h4>The harbor master’s tip</h4>
    ${best.profit?`<div class="row">${sprite(gIcons[best.g],49)}<div class="expand"><h3>${best.n} ${goods[best.g].toLowerCase()} to ${portName(best.to)}</h3><p>Estimated profit at current prices · ${num(best.profit)} shillings</p></div>${textbtn('tip','Buy at market','gold')}</div>`:'<p>No promising deals with the space and silver you have. Sell some cargo or wait a few days.</p>'}
    <h4>Pass time</h4><p>Local supplies recover each day. Ships at sea keep sailing and contract deadlines still apply.</p>
    <div class="footer">${textbtn('wait:1','Wait one day')}${textbtn('wait:5','Wait five days')}</div>
    ${game.coins<150&&!game.ships.some(t=>cargo(t))?'<h4>Dock work</h4><p>Earn 175 shillings loading cargo for a day.</p>'+textbtn('work','Work one day','gold'):''}`;
}
function ledgerView(){
  return `<div class="summary">${[['Net worth',netWorth()],['Revenue',game.earnings],['Expenses',game.spending],['Income / day',dailyIncome()]].map(a=>'<div>'+a[0]+money(a[1],22)+'</div>').join('')}</div>
    <p>Balance · ${num(Math.floor(game.coins/16))} marks and ${game.coins%16} Lübeck shillings. Net worth includes cash, cargo at cost, ships at resale value, upgrades and offices.</p>
    <h4>Ship’s log · ${game.sales} loads sold</h4>
    ${game.logs.map(a=>`<div class="log"><span>${dateStr(a.day,false)}</span><span>${a.line}</span><b class="${a.amount>0?'mint':'loss'}">${a.amount?(a.amount>0?'+':'')+num(a.amount):''}</b></div>`).join('')}`;
}
function helpView(){
  return `<div class="guide"><h3>Become Council Master</h3>
    <p>Earn 120 reputation and build a net worth of 20,000 shillings. Visit the Town Hall to claim each promotion.</p>
    <h4>The Salt Ledger</h4><p>Open the letter in the harbor or press J to follow Grete’s case. Use the story buttons to turn in cargo. Guild contracts are delivered first, so carry extra if both need the same goods. The story is optional and has no deadline.</p><h4>Your first voyage</h4>
    <ol><li>On your first day in Lübeck, open the Guild Hall. Accept the contract for 10 salt to Rostock.</li><li>Select <b>Buy cargo</b> in your signed contracts. Confirm the purchase at the market.</li><li>Open the sea chart with <b>Set Sail</b>. Choose Rostock, then sail. Time advances at sea. Use <b>Arrive now</b> to skip the crossing.</li><li>The guild pays you on arrival. Sell any other cargo at the market and look for another shipment.</li></ol>
    <h4>Running a trading house</h4>
    <p>The tavern suggests trades. Buy local exports and sell in ports with shortages. Each load changes the price. Cargo stays aboard until you sell or deliver it.</p>
    <p>On some voyages your skipper will ask you to make a decision. Read the cost and time before choosing. Ships lose two hull points per sailing day. Repair and improve them at the shipyard. When you own two ships, select an empty one in Fleet to start a trade route. Press play to keep your captains moving.</p>
    <p>The clock stops while a window is open. Use Space to pause or play, M for market, S for chart, F for fleet, H for history and Esc to close. Progress saves in this browser.</p></div>
    <div class="footer">${textbtn('story','The Salt Ledger')}${textbtn('history','History')}${!vessel().voyage?textbtn('guild','Guild Hall','gold'):''}</div>`;
}
function riskView(s){
  const problem=hazard(s,destination);
  const options=problem.options.map((o,i)=>{
    const label=[(days(s,destination)+(o.delay||0))+'d',o.fee?(o.fee<0?'Earn ':'Pay ')+num(Math.abs(o.fee))+' shillings':'',o.damage?(o.damage>0?'−':'+')+Math.min(Math.abs(o.damage),o.damage<0?100-s.hull:100)+'% hull':'',o.rep?'+'+o.rep+' reputation':''].filter(Boolean).join(' · ');
    return textbtn('choice:'+i,'<b>'+o.label+'</b><span>'+label+'</span>','riskOption',o.fee>game.coins||o.damage>=s.hull);
  }).join('');
  return '<div class="rank">'+sprite(problem.pic,56)+'<div><h3>'+problem.title+'</h3><p>'+s.name+' to '+portName(destination)+'</p></div></div><p>'+problem.story+'</p><div class="stack">'+options+'</div><div class="footer">'+textbtn('plan:'+destination,'Back to chart')+'</div>';
}
function settingsView(){
  const slot=getSave(key+'-manual');
  const message=!stored?'Browser storage is unavailable. Progress lasts until you close this tab.':saveMedium.get(key)==='local'?'Saved in browser storage instead of cookies.':'This browser keeps one autosave and one manual save in cookies. Clearing site data removes them.';
  return `<h3><span>Captain</span> <bdi translate="no">${game.captain||'Jakob Adler'}</bdi></h3><p>${message}</p>
    <div class="languageRow"><span>Language</span><div class="tabs">${textbtn('lang:en','English',language==='en'?'chosen':'')}${textbtn('lang:pl','Polski',language==='pl'?'chosen':'')}</div></div>
    <div class="stack">${textbtn('close','Resume game','gold')}${textbtn('help','How to play')}${textbtn('music',music.paused?'Music · Off':'Music · On')}${textbtn('save',slot?'Overwrite manual save':'Save game','',!stored)}
    ${textbtn('load',slot?'Load game · '+dateStr(slot.day)+' · '+num(slot.coins)+' shillings':'No manual save','',!slot)}
    ${textbtn('title','Captain & ship')}${textbtn('restart','New game')}</div>`;
}
const loadView=()=>'<p>Replace your current progress with the manual save?</p><div class="footer">'+textbtn(typeof startScreen!=='undefined'&&!startScreen.hidden?'close':'settings','Cancel')+textbtn('restore','Load game','gold')+'</div>';
const winView=()=>`<div class="victory">${sprite(1,98)}<h3>The council is yours</h3><p>You rose from a single cog to Council Master in ${game.day} days. Your fleet sold ${game.sales} loads and fulfilled ${game.done} contracts. Your trading house is worth ${num(netWorth())} shillings.</p>${textbtn('close','Continue trading','gold')}</div>`;
function advance(n){
  let lines=[];
  for(let i=0;i<n;i++)lines.push(...nextDay());
  time(0);dismiss();save();
  toast(lines.length?lines:dateStr(game.day)+' · '+marketNews());
}
function purchaseCargo(g,n,selling=false){
  selected=g;
  mode=selling?'sell':'buy';
  qty=Math.max(1,Math.min(n,selling?vessel().hold[g]:purchasable(vessel(),g)));
  show('market',true);
}
function action(raw){
  const [a,b,step]=raw.split(':'),i=Number(b),s=vessel(),buy=mode==='buy';
  const refresh=(message)=>{save();show(page,true);if(message)toast(message)};
  const back=(message)=>{save();dismiss();if(message)toast(message)};
  const atSea=!!s.voyage;
  if(['fix','deck','rig','purchase','deal','accept','wait','work','office','route','yard','tavern','sail','assign'].includes(a)&&atSea)return;
  switch(a){
    case 'title':openStart('continue',true);return;
    case 'restart':openStart('replace',true);return;
    case 'language':case 'lang':{
      const next=a==='lang'?b:(language==='en'?'pl':'en');
      setLocale(next);
      if(!startScreen.hidden)titleLabels();
      $('#notices').classList.remove('visible');
      if(page)show(page,true);else render();
      const scope=page?panel:$('#hud');
      scope.querySelector(a==='lang'?'[data-do="lang:'+next+'"]':'.switchLang')?.focus({preventScroll:true});
      return;
    }
    case 'close': dismiss();return;
    case 'storyChoice':
      if(advanceCase(s,i,Number(step))){save();show('story',true);panel.querySelector('.content').scrollTop=0}
      return;
    case 'storyBuy':{
      const c=chapter();
      if(c.n&&s.hold[c.g]<c.n&&!s.voyage)purchaseCargo(c.g,c.n-s.hold[c.g]);return;
    }
    case 'plate':artIndex=i;show('gallery',true);return;
    case 'inspect':portIndex=i;show('history',true);return;
    case 'speed': time(i);return;
    case 'active': show('orders',true);return;
    case 'good': selected=i;qty=1;mode=s.hold[i]?'sell':'buy';show('market',true);return;
    case 'mode': mode=b;qty=1;show('market',true);return;
    case 'minus':case 'plus':case 'max':{
      const cap=buy?purchasable(s,selected):s.hold[selected];
      qty=clamp(a==='max'?cap:qty+(a==='plus'?1:-1),1,Math.max(cap,1));
      $('#orderBox').innerHTML=orderBox(s);localize($('#orderBox'));return;
    }
    case 'deal':{
      const amount=deal(s,selected,qty,buy);
      if(!amount)return;
      const msg=(buy?'Bought ':'Sold ')+qty+' '+goods[selected].toLowerCase()+' for '+num(amount)+' shillings.';
      qty=1;
      if(!buy&&!s.hold[selected])mode='buy';
      refresh(msg);return;
    }
    case 'accept':{
      const c=acceptOrder(s,b);
      if(c){save();show('orders',true);toast('Contract signed for '+portName(c.to)+'.')}
      return;
    }
    case 'drop':{
      const idx=game.orders.findIndex(c=>c.id===b);
      if(idx>=0)game.orders.splice(idx,1);
      refresh('Contract canceled. Cargo stays aboard.');return;
    }
    case 'deliver':{
      const c=game.orders.find(c=>c.id===b);
      if(c&&fulfill(s,c))refresh('Delivered for '+num(c.pay)+' shillings.');
      return;
    }
    case 'supply':{
      const c=game.orders.find(c=>c.id===b);
      if(c)purchaseCargo(c.g,c.n-s.hold[c.g]);return;
    }
    case 'cargo':purchaseCargo(i,s.hold[i],true);return;
    case 'tip':{
      const t=bestTrade(s);if(t.profit)purchaseCargo(t.g,t.n);return;
    }
    case 'plan':destination=i;show('chart',true);return;
    case 'dest':destination=i;show(page,true);return;
    case 'assign':
      if(game.ships.filter(t=>!t.route).length<2||cargo(s)>0||s.p===destination)return;
      s.route=[s.p,destination];captain(s);
      if(!s.route){refresh('No profitable trade for this route.');return}
      game.active=game.ships.findIndex(t=>!t.route);
      back(s.name+' is trading automatically.');time(1);return;
    case 'music':{
      if(!music.paused){music.pause();show('settings');return}
      music.play().then(()=>{if(page==='settings')show('settings')}).catch(()=>toast('Music could not start in this browser.'));
      return;
    }
    case 'sail':case 'choice':
      if(a==='sail'&&hazard(s,destination)){show('risk',true);return}
      if(beginVoyage(s,destination,i)){back();time(1)}
      return;
    case 'stop':
      s.route=null;refresh('Captain dismissed. Take command on arrival.');return;
    case 'skip': if(atSea)advance(s.voyage.end-game.day);return;
    case 'wait':advance(i);return;
    case 'work':
      if(game.coins<150&&!game.ships.some(t=>cargo(t))){credit(175,'Dock wages');advance(1)}
      return;
    case 'use':if(game.ships[i]){game.active=i;save();show('fleet',true)}return;
    case 'fix':case 'rig':case 'deck':{
      const cost=a==='fix'?hullCost(s):a==='rig'?800:950;
      if(!s[a]&&cost&&game.coins>=cost){
        if(a==='fix')s.hull=100;else s[a]=true;
        credit(-cost,s.name+' · '+({fix:'Hull repairs',rig:'New rigging',deck:'Hold expansion'}[a]));
        refresh('Work completed on '+s.name+'.');
      }
      return;
    }
    case 'purchase':{
      const d=designs[i];
      if(game.ships.length>=4||d.cost>game.coins)return;
      const t=newVessel(game.ships.length,s.p,i);
      if(game.ships.some(ship=>ship.name.toLowerCase()===t.name.toLowerCase()))t.name+=' II';
      game.ships.push(t);credit(-d.cost,'Purchased '+t.name+' · '+d.type);
      save();show('fleet');toast(t.name+' joined your fleet.');return;
    }
    case 'office':
      if(game.coins<1200||game.properties.some(o=>o.p===s.p))return;
      game.properties.push({p:s.p,yield:24});credit(-1200,portName(s.p)+' trading office');
      refresh('Office opened. Income +24 shillings per day.');return;
    case 'promote':{
      const rank=promote();
      if(rank){save();if(game.rank===3)show('win');else refresh('Promoted to '+rank+'!')}
      return;
    }
    case 'save':{
      save(key+'-manual').then(ok=>{
        if(page==='settings')show('settings',true);
        toast(!ok?'Unable to save in this browser.':saveMedium.get(key+'-manual')==='cookie'?'Manual save stored in a cookie.':'Saved in browser storage instead of cookies.');
      });return;
    }
    case 'restore':{
      const saved=getSave(key+'-manual');if(saved){game=saved;game.captain||='Jakob Adler';dismiss();enterHarbor();save();toast('Saved game loaded.')}return;
    }
    default:if(Object.hasOwn(titleNames,a))show(a);
  }
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-do]');
  if(btn&&!btn.disabled)action(btn.dataset.do);
  else if(e.target===panel){
    const r=panel.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();
  }
});
panel.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
panel.addEventListener('input',e=>{
  if(e.target.id!=='quantity')return;
  const s=vessel(),cap=mode==='buy'?purchasable(s,selected):s.hold[selected];
  qty=clamp(Math.floor(Number(e.target.value)||1),1,Math.max(1,cap));
  const box=document.createElement('div');box.innerHTML=orderBox(s);localize(box);
  for(const id of ['#cost','[data-do=minus]','[data-do=plus]'])$('#orderBox '+id).replaceWith(box.querySelector(id));
  if(e.target.value!==''&&Number(e.target.value)!==qty)e.target.value=qty;
});
panel.addEventListener('change',e=>{if(e.target.id==='quantity')e.target.value=qty});
document.addEventListener('keydown',e=>{
  if(!startScreen.hidden||e.altKey||e.ctrlKey||e.metaKey||page||e.repeat)return;
  if(e.code==='Space'){e.preventDefault();time(speed?0:1);return}
  const dest={j:'story',h:'history',m:'market',s:'chart',f:'fleet',l:'ledger',c:'orders','?':'help',Escape:'settings'}[e.key];
  if(dest)show(dest);
});
function ambient(){
  const c=$('#life'),ctx=c.getContext('2d');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  function fit(){c.width=c.clientWidth;c.height=c.clientHeight}
  fit();window.addEventListener('resize',fit);
  let last=0;
  function draw(ms){
    requestAnimationFrame(draw);
    if(ms-last<50||page||!startScreen.hidden)return;
    last=ms;
    const t=ms/1000,w=c.width,h=c.height;
    ctx.clearRect(0,0,w,h);
    const sea=vessel().voyage;
    for(let i=0;i<135;i++){
      const u=(i*.618034)%1,v=(i*.117714)%1;
      const x=u*w,y=(sea?.85+v*.15:.63+v*.37)*h;
      if(!sea&&((vessel().p===0&&(u>.53||y<.88*h))||(vessel().p!==0&&(u>.38||y<.93*h))))continue;
      const flash=Math.pow(Math.max(0,Math.sin(t*2.7+i*72)),8);
      ctx.fillStyle='rgba(236,255,255,'+.60*flash+')';
      ctx.fillRect(Math.floor(x+4*Math.sin(t+i)),Math.floor(y),3+i%7,1.5);
      if(flash>.83&&i%3===0)ctx.fillRect(Math.floor(x+4*Math.sin(t+i))+2,Math.floor(y)-2,1.5,6);
    }
    const bx=((t*.027+.52)%1)*1.3-.16;
    ctx.strokeStyle='#fff9ead0';ctx.lineWidth=1.5;
    for(let i=0;i<4;i++){
      const x=bx*w-i*29,y=(.104+.019*Math.sin(.53*t+i*.3))*h+[0,13,-8,3][i],dy=4*Math.sin(t*4+i)-2;
      ctx.beginPath();ctx.moveTo(x-9,y+dy);ctx.quadraticCurveTo(x-4,y-4,x,y);ctx.quadraticCurveTo(x+4,y-4,x+9,y+dy);ctx.stroke();
    }
  }
  requestAnimationFrame(draw);
}

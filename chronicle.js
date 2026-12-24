'use strict';
let artIndex=0,portIndex=0;
function storyBadge(){
  const c=chapter();
  return textbtn('story',sprite(18,54)+'<span><small>'+storyTitle+'</small><b>'+(game.story.step===4?'Epilogue':readyForChapter(vessel())?c.title:c.request)+'</b></span>','missive');
}
const sourceLink=(text,url)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+text+'</a>';
function newsRibbon(){
  const e=game.event;
  if(!e)return '';
  return textbtn('news',sprite(gIcons[e.g],26)+'<span>'+portName(e.p)+' · '+goods[e.g]+' '+(e.factor>1?'+':'−')+Math.round(100*Math.abs(e.factor-1))+'%</span>','newsRibbon');
}
function foil(k){
  return '<div class="tabs archiveTabs">'+[['history','Ports'],['gallery','Art'],['sources','Records'],['news','News']].map(([id,name])=>textbtn(id,name,id===k?'chosen':'')).join('')+'</div>';
}
function newsView(){
  const e=game.event;
  const hero=e?`<div class="rank">${sprite(gIcons[e.g],64)}<div><h3>${e.title}</h3><p>${marketNews()}</p></div></div><p>${bulletins[e.id][3]}</p>`:'<h3>Quiet markets</h3><p>Ships bring fresh reports as the days pass. Market reports appear in the harbor and the ledger.</p>';
  return foil('news')+hero+'<h4>The trading year</h4><p>'+seasonNote()+'</p><p>In August, September and October the Scania herring fairs lower the price of herring in Copenhagen and raise demand for salt. The grain harvest follows in September. From December through February, allow extra time to the northern ports.</p><div class="footer">'+(e&&!vessel().voyage?textbtn('plan:'+e.p,'View '+portName(e.p),'gold'):textbtn('chart','Sea chart'))+'</div>';
}
function storyView(s){
  const c=chapter(),z=game.story,done=z.step===4,away=s.p!==c.place||s.voyage||s.route;
  const variant=done?'Epilogue':'Chapter '+['I','II','III','IV'][z.step]+' · '+portName(c.place);
  const reveal=done||!away||z.step===0;
  let actions='';
  if(done){
    actions=textbtn('close','Continue trading','gold');
  }else if(!readyForChapter(s,c)){
    const missing=c.n?Math.max(0,c.n-s.hold[c.g]):0;
    const goal=missing?'Take '+c.n+' loads of '+goods[c.g].toLowerCase()+' to '+portName(c.place)+'. You have '+s.hold[c.g]+' aboard.':'Meet your contact in '+portName(c.place)+'.';
    const orders=game.orders.filter(o=>o.to===c.place&&o.g===c.g);
    const warning=orders.length?'<p class="storyAlert">Signed deliveries take priority on arrival. Reserve '+orders.reduce((sum,o)=>sum+o.n,0)+' extra loads or buy more at the destination.</p>':'';
    actions='<p class="goal">'+goal+'</p>'+warning+'<div class="storyActions">'+(s.voyage?
      (s.route?textbtn('fleet','Manage fleet'):textbtn('skip','Arrive now','gold')):
      (missing?textbtn('storyBuy','Buy '+missing+' '+goods[c.g].toLowerCase(),'gold'):'')+
      (away?textbtn('plan:'+c.place,'Chart to '+portName(c.place),missing?'':'gold'):''))+'</div>';
  }else{
    actions=c.buttons.map(([label,info,o],idx)=>textbtn('storyChoice:'+idx+':'+z.step,'<b>'+label+'</b><span>'+info+'</span>','riskOption',(o.fee||0)>game.coins)).join('');
  }
  const lines=reveal?c.words:[z.journal.at(-1)?.note||'Grete has left a letter at the quay.'];
  const pic=reveal?'story/'+c.art:ports[c.place].art;
  return `<div class="caseLayout"><section class="caseArt"><img src="art/${pic}.webp" alt="${reveal?c.title:portName(c.place)}"><div><small>${variant}</small><h3>${c.title}</h3></div></section>
  <div class="caseText">${lines.map(t=>'<p>'+t+'</p>').join('')}<div class="caseChoices">${actions}</div></div></div>
  <div class="footer"><span class="muted">Historical fiction</span>${z.journal.length?textbtn('journal','Your choices'):''}${textbtn('sources','Historical records')}</div>`;
}
function journalView(){
  return '<h3>'+storyTitle+'</h3>'+game.story.journal.map((item,k)=>`<div class="row"><div><small>${dateStr(item.date)} · ${portName(item.place)}</small><h3>${item.label}</h3><p>${item.note}</p></div></div>`).join('')+'<div class="footer">'+textbtn('story','Return to story','gold')+'</div>';
}
function historyView(){
  const p=portIndex,[headline,info,trade,ref,url,index]=portArchive[p];
  return foil('history')+`<div class="archiveHero"><img src="art/${ports[p].art}.webp" alt="Imagined view of ${portName(p)} in 1372"><div><small>Harbor reconstruction</small><h3>${portName(p)}</h3></div></div>
    <div class="portIndex">${ports.map((v,k)=>textbtn('inspect:'+k,v.name,p===k?'chosen':'')).join('')}</div>
    <h3>${headline}</h3><p>${info}</p><p class="tradeNote">${trade}</p>
    <div class="footer">${sourceLink(ref,url)}${textbtn('plate:'+index,'Related artwork','gold')}</div>`;
}
function galleryView(){
  const [pic,name,attr,info,credit,url]=paintings[artIndex];
  return foil('gallery')+`<div class="galleryThumbs">${paintings.map(([id,n],i)=>textbtn('plate:'+i,'<img alt="'+n+'" src="art/archive/'+id+'.jpg">',i===artIndex?'chosen':'')).join('')}</div>
    <div class="artFocus"><button type="button" class="painting" data-do="enlarge" title="Enlarge artwork"><img alt="${name}" src="art/archive/${pic}.jpg"></button>
    <div><small>Historical artwork · ${artIndex+1} of 6</small><h3>${name}</h3><p class="credit">${attr}</p><p>${info}</p>${sourceLink(credit,url)}
    <div class="footer">${textbtn('enlarge','Enlarge')}${textbtn('plate:'+((artIndex+1)%paintings.length),'Next work','gold')}</div></div></div>`;
}
function largeView(){
  const [pic,name,attr]=paintings[artIndex];
  return '<img src="art/archive/'+pic+'.jpg" alt="'+name+'"><div class="footer"><span class="muted">'+name+' · '+attr+'</span>'+textbtn('gallery','Gallery')+'</div>';
}
function sourcesView(){
  return foil('sources')+records.map(([title,copy,ref,url])=>'<section class="record"><h3>'+title+'</h3><p>'+copy+'</p>'+sourceLink(ref,url)+'</section>').join('')+'<div class="footer">'+textbtn('story','Read the story','gold')+'</div>';
}

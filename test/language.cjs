const fs=require('node:fs');
const assert=require('node:assert/strict');
const read=f=>fs.readFileSync(__dirname+'/../docs/'+f+'.js','utf8');
const source=['engine','archive','story','polish','saves','locale','art','chronicle'].map(read).join('\n');
const screens=read('game').split("document.addEventListener('click'")[0];
const run=new Function('assert','Audio','document', source+'\n'+screens+`
const gaps=new Set, src=new Set();
function check(msg) {
  const clean=msg.replace(/&nbsp;/g,' ').replace(/\\s+/g,' ').trim();
  if(!clean||src.has(clean))return;
  src.add(clean);
  if(Object.hasOwn(polish,clean)||shipNames.includes(clean)||['Jakob Adler','EN','PL','English','Polski','Przełącz na polski','Switch to English'].includes(clean))return;
  if(clean.includes(' · ')){clean.split(' · ').forEach(check);return}
  const out=plText(clean);
  if((clean===out&&/[a-zA-Z]/.test(clean))||out.includes('undefined'))gaps.add(clean);
}
function visit(html){
  for(const [,text] of html.matchAll(/>([^<>]+)</g)) check(text);
  for(const [,text] of html.matchAll(/(?:alt|title|aria-label)="([^"]+)"/g)) check(text);
}
Object.values(titleNames).forEach(check);
for(const p of ports.keys()){
  const s=vessel();portIndex=p;s.p=p;
  for(const fn of [historyView,settingsView,marketView,tavernView,yardView,fleetView,hallView,ledgerView,loadView,winView,sourcesView,newsView,helpView])visit(fn(s));
  page='guild';visit(ordersView(s));page='orders';visit(ordersView(s));
  for(artIndex=0;artIndex<paintings.length;artIndex++){visit(galleryView());visit(largeView())}
  for(destination=0;destination<8;destination++){visit(chartView(s));routeMode=true;visit(chartView(s));routeMode=false}
}
for(const incident of incidents){
 check(incident.title);check(incident.story);incident.options.forEach(o=>check(o.label));
}
for(const [title,g,k,line] of bulletins){check(title);check(line)}
for(let path=0;path<16;path++){
 game=initial();game.seed=path+1;
 const s=vessel();
 for(let step=0;step<4;step++){
  let c=chapter();
  visit(storyView(s));visit(storyBadge());check(c.request);
  if(s.p!==c.place){
    destination=c.place;
    if(c.n){selected=c.g;visit(marketView(s));deal(s,c.g,c.n,true)}
    if(hazard(s,destination))visit(riskView(s));
    visit(chartView(s));beginVoyage(s,c.place,1);visit(fleetView(s));
    while(s.voyage)nextDay().forEach(check);
  }
  visit(storyView(s));advanceCase(s,(path>>step)&1,step);visit(journalView());
 }
 visit(storyView(s));visit(newsView());visit(ledgerView());
}
for(const m of [1,5,8,9,10,12]){game.day=Math.floor((Date.UTC(1372,m-1,12)-Date.UTC(1372,4,1))/86400000);check(seasonNote())}
assert.equal(plText("Sail to Danzig"),"Płyń do Gdańska");
assert.equal(plText("Buy 6 salt"),"Kup sól × 6");
assert.equal(plText("Kestrel arrived in Riga."),"Kestrel cumuje w Rydze.");
assert.equal(plText("15 Oct 1372"),"15 paź 1372");
assert.equal(plText("1,234"),"1\\u00a0234");
assert.equal(plText("Switch to English"),"Switch to English");
assert.equal(plText("Kestrel to Lübeck"),"Kestrel do Lubeki");
assert.equal(plText("Danzig trading office"),"Kantor w Gdańsku");
assert.equal(plText("1 May 1372"),"1 maja 1372");
assert.deepEqual([...gaps],[]);
console.log('Verified Polish localization for '+src.size+' unique messages.');
`);
run(assert,class {},{querySelector(){return null}});

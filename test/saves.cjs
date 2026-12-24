'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const read=f=>fs.readFileSync(__dirname+'/../docs/'+f+'.js','utf8');
const code=['engine','story','saves'].map(read).join('\n');
const jar=new Map(),storage=new Map(),headers=[];
let blocked=false,disabled=false;
const document={
  get cookie(){return [...jar.entries()].map(([key,v])=>key+'='+v).join('; ')},
  set cookie(header){
    if(blocked)return;
    const [pair]=header.split(';'),equals=pair.indexOf('=');
    headers.push(header);
    jar.set(pair.slice(0,equals),pair.slice(equals+1));
  }
};
const localStorage={
  getItem(key){return storage.get(key)??null},
  setItem(key,value){if(disabled)throw Error('Storage disabled');storage.set(key,value)},
  removeItem(key){storage.delete(key)}
};
const runtime=()=>new Function('document','location','localStorage',code+`
  return {
    key, languageKey, storeLanguage, preferredLanguage, save, persist, parseSave, validName,
    readSlot, getSave, getGame:()=>game, slots:saveMedium, setGame:x=>game=x,
    buildCampaign(){
      game.seed=1234;game.captain="Żaneta D'Arc";vessel().name='Łódź Północy';
      const s=vessel();
      for(let j=0;j<4;j++){
        const c=chapter();
        if(c.place!==s.p){
          if(c.n)deal(s,c.g,c.n,true);
          beginVoyage(s,c.place,1);while(s.voyage)nextDay();
        }
        advanceCase(s,0,j);
      }
      for(let i=1;i<4;i++)game.ships.push(newVessel(i,i,1));
      game.ships.slice(1).forEach(t=>{t.route=[t.p,0];captain(t)});
      for(let i=0;i<350;i++)nextDay();
      for(const order of board(s.p))acceptOrder(s,order.id);
      beginVoyage(s,1,1);
      return game;
    }
  }`)(document,{protocol:'https:',href:'https://example.github.io/amber-tide/'},localStorage);
(async()=>{
  const a=runtime(),k=a.key,m=k+'-manual';
  const original=a.getGame();
  storage.set(k,JSON.stringify(original));
  storage.set(m,JSON.stringify({...original,day:5}));
  storage.set(a.languageKey,'pl');
  assert.equal(a.preferredLanguage(),'pl');
  a.storeLanguage('pl');
  assert.equal(jar.get('amber_language'),'pl');
  assert.deepEqual(await a.readSlot(k),original);
  assert.equal((await a.readSlot(m)).day,5);
  assert.equal(storage.size,0);
  assert.equal(jar.size,3);
  assert(a.validName('Žofia Łódź'));assert(!a.validName('"><img>'));assert(!a.validName(' '));
  const later=a.buildCampaign();
  assert.equal(later.story.step,4);
  assert.equal(later.logs.length,120);
  assert(later.ships[0].voyage);
  assert(await a.save());
  assert.equal(a.slots.get(k),'cookie');
  assert.deepEqual(await runtime().readSlot(k),later);
  assert.equal((await runtime().readSlot(m)).day,5);
  assert(await a.save(m));
  assert.deepEqual(await runtime().readSlot(m),later);
  assert.equal(storage.size,0);
  for(const s of headers){
    assert(s.includes('; Path=/amber-tide/; SameSite=Lax; Secure'));
    assert(s.includes('Max-Age=31536000'));
    assert(s.length<4096);
  }
  assert(document.cookie.length<7200);
  console.log('Full fleet, four chapters, 120 log entries, three orders, voyage and manual save round-tripped.',document.cookie.length,'cookie bytes combined.');
  const p1=a.persist(k,{...later,day:101});
  const p2=a.persist(k,{...later,day:102});
  assert.equal(JSON.parse(storage.get(k)).day,102);
  await Promise.all([p1,p2]);assert.equal((await runtime().readSlot(k)).day,102);
  const p3=a.persist(k,{...later,day:103});
  const instant=runtime().readSlot(k);
  assert.equal((await instant).day,103);await p3;
  assert.equal((await runtime().readSlot(k)).day,103);
  blocked=true;
  assert(await a.persist(k,{...later,day:104}));
  assert.equal(a.slots.get(k),'local');
  assert.equal((await runtime().readSlot(k)).day,104);
  blocked=false;
  assert.equal((await runtime().readSlot(k)).day,104);
  assert.equal(storage.size,0);
  const {randomBytes}=require('node:crypto');
  const oversized={...later,day:105,logs:later.logs.map(row=>({...row,line:randomBytes(42).toString('hex')}))};
  assert(await a.persist(k,oversized));
  assert.equal(a.slots.get(k),'local');
  assert.deepEqual(await runtime().readSlot(k),oversized);
  assert(await a.save());
  assert.equal(storage.size,0);
  assert.deepEqual(await runtime().readSlot(k),later);
  jar.set('amber_auto','z.not-data');
  assert.equal(await runtime().readSlot(k),null);
  assert.deepEqual(await runtime().readSlot(m),later);
  assert.equal(a.parseSave(JSON.stringify({...later,captain:'<b>unsafe</b>'})),null);
  disabled=true;blocked=true;
  assert.equal(await a.save(),false);
  assert.equal(a.slots.get(k),'memory');
  console.log('Migration, rapid saves, refresh recovery, oversized saves, corrupted cookies and blocked storage passed.');
})().catch(err=>{console.error(err);process.exitCode=1});

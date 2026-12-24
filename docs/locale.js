'use strict';
// Keep the simulation and its save format language-neutral. Re-render only the
// visible controls when the player switches language, even in a pending choice.
const languageKey='amberTide-language';
let language='en';
try {
  const preferred=localStorage.getItem(languageKey);
  language=preferred==='pl'||(!preferred&&navigator.language?.startsWith('pl'))?'pl':'en';
} catch {}
const plMonths=['sty','lut','mar','kwi','maja','cze','lip','sie','wrz','paź','lis','gru'];
const enMonths='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const plPorts=['Lubeki','Rostocku','Kopenhagi','Gdańska','Visby','Sztokholmu','Rygi','Rewla'];
const plPlaces=['Lubece','Rostocku','Kopenhadze','Gdańsku','Visby','Sztokholmie','Rydze','Rewlu'];
const portAt=p=>ports.findIndex(entry=>entry.name===p);
const portOf=p=>plPorts[portAt(p)]||p;
const inPort=p=>plPlaces[portAt(p)]||p;
const plNumber=v=>String(v).replace(/,(?=\d{3}\b)/g,'\u00a0');
const plDate=v=>v.replace(/\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g,(_,n,m)=>n+' '+plMonths[enMonths.indexOf(m)]);
const plDays=n=>n+(+n===1?' dzień':' dni');
const plCargo=(n,g)=>polish[g[0].toUpperCase()+g.slice(1)]+' × '+n;
const plShip=s=>shipNames.includes(s)?s:polish[s]||s;
// Whole phrases come first so that declensions depend on context.
const rulesPL=[
  [/^Chapter ([IV]+)$/,n=>'Rozdział '+n],
  [/^Imagined view of (.+) in 1372$/,p=>'Wyobrażenie portu w '+inPort(p)+' w 1372 roku'],
  [/^(\d+) of (\d+)$/,(n,m)=>n+' z '+m],
  [/^(\d+) (?:day|days) left$/,n=>'Pozostało '+plDays(n)],
  [/^(\d+) days? from (.+)$/,(n,p)=>plDays(n)+' z '+portOf(p)],
  [/^Arrival on (.+)$/,d=>'Przybycie '+plDate(d)],
  [/^Due (.+)$/,d=>'Termin '+plDate(d)],
  [/^To (.+)$/,p=>'Do '+portOf(p)],
  [/^Manage (.+)$/,s=>'Zarządzaj statkiem '+s],
  [/^Chart to (.+)$/,p=>'Kurs do '+portOf(p)],
  [/^Sail to (.+)$/,p=>'Płyń do '+portOf(p)],
  [/^View (.+)$/,p=>'Zobacz port '+plShip(p)],
  [/^Take (\d+) loads of (\w+) to (.+?)\. You have (\d+) aboard\.$/,(n,g,p,b)=>plCargo(n,g)+' do '+portOf(p)+'. W ładowni masz '+b+'.'],
  [/^Meet your contact in (.+)\.$/,p=>'Spotkaj się z informatorem w '+inPort(p)+'.'],
  [/^Signed deliveries take priority on arrival\. Reserve (\d+) extra loads or buy more at the destination\.$/,n=>'Umowy mają pierwszeństwo. Zabierz dodatkowy zapas ('+n+') lub dokup towar na miejscu.'],
  [/^(\d+) available$/,n=>'Dostępne '+n],
  [/^(Buy|Sell) (\d+) (\w+)$/,(verb,n,g)=>polish[verb]+' '+plCargo(n,g).toLowerCase()],
  [/^(\d+) for (.+) by (.+)$/,(n,p,d)=>n+' do '+portOf(p)+' na '+plDate(d)],
  [/^(.+) pays (\d+) shillings per load\.$/,(p,n)=>plShip(p)+' płaci '+n+' szyl. za jednostkę.'],
  [/^Signed \((\d+)\/3\)$/,n=>'Podpisane ('+n+'/3)'],
  [/^Supply your own cargo\. The guild pays on arrival\. New offers on (.+)\.$/,d=>'Zapewnij własny towar. Gildia zapłaci po przybyciu. Nowe oferty od '+plDate(d)+'.'],
  [/^(\d+) (\w+) to (.+)$/,(n,g,p)=>plCargo(n,g)+' do '+portOf(p)],
  [/^(\d+) aboard$/,n=>'Na pokładzie '+n],
  [/^No more offers in (.+)\.$/,p=>'W '+inPort(p)+' nie ma więcej ofert.'],
  [/^(\d+) completed$/,n=>'Ukończono '+n],
  [/^(.+) is sailing to (.+)\. Due (.+)\.$/,(s,p,d)=>s+' płynie do '+portOf(p)+'. Przybycie '+plDate(d)+'.'],
  [/^(\d+) (\w+) by (.+)$/,(n,g,d)=>plCargo(n,g)+' na '+plDate(d)],
  [/^short (\d+)$/,n=>'brakuje '+n],
  [/^Try buying (\d+) (\w+)\.$/,(n,g)=>'Warto kupić '+plCargo(n,g).toLowerCase()+'.'],
  [/^Hull at (\d+)%\. Below 35% the ship sails slower\.$/,n=>'Stan kadłuba '+n+'%. Poniżej 35% statek płynie wolniej.'],
  [/^(\d+) loads$/,n=>'Pojemność '+n],
  [/^(\d+)% speed$/,n=>'Prędkość '+n+'%'],
  [/^Hull (\d+)%$/,n=>'Kadłub '+n+'%'],
  [/^Cargo (\d+\/\d+)$/,n=>'Ładunek '+n],
  [/^Captain trading between (.+) and (.+)\. End the route to take command on arrival\.$/,(a,b)=>'Kapitan handluje na szlaku '+plShip(a)+' – '+plShip(b)+'. Zakończ szlak, aby po przybyciu przejąć dowodzenie.'],
  [/^(\d+) of 8 ports visited$/,n=>'Odwiedzone porty '+n+'/8'],
  [/^(\d+) contracts completed$/,n=>'Wykonane umowy '+n],
  [/^(.+?)(?: trading)? office$/,p=>'Kantor w '+inPort(p)],
  [/^Balance$/,()=>'Saldo'],
  [/^([\d,]+) marks and (\d+) Lübeck shillings\. Net worth includes cash, cargo at cost, ships at resale value, upgrades and offices\.$/,(m,s)=>plNumber(m)+' grz. i '+s+' szyl. lubeckich. Majątek obejmuje gotówkę, towar w cenach zakupu, wartość odsprzedaży statków, ulepszenia i kantory.'],
  [/^(\d+) loads sold$/,n=>'Sprzedane jednostki '+n],
  [/^(\d+)d$/,n=>plDays(n)],
  [/^(Pay|Earn) ([\d,]+) shillings$/,(v,n)=>(v==='Pay'?'Zapłać ':'Zarób ')+plNumber(n)+' szyl.'],
  [/^([+−]\d+)% hull$/,n=>'Kadłub '+n+'%'],
  [/^\+(\d+) reputation$/,n=>'Reputacja +'+n],
  [/^You rose from a single cog to Council Master in (\d+) days\. Your fleet sold (\d+) loads and fulfilled (\d+) contracts\. Your trading house is worth ([\d,]+) shillings\.$/,(d,s,c,n)=>'Od jednej kogi do przewodnictwa w radzie w '+plDays(d)+'! Sprzedane jednostki towaru – '+s+'. Wykonane umowy – '+c+'. Wartość domu kupieckiego wynosi '+plNumber(n)+' szyl.'],
  [/^(Bought|Sold) (\d+) (\w+) for ([\d,]+) shillings\.$/,(v,n,g,m)=>(v==='Bought'?'Kupiono ':'Sprzedano ')+plCargo(n,g).toLowerCase()+' za '+plNumber(m)+' szyl.'],
  [/^Contract signed for (.+)\.$/,p=>'Podpisano umowę na dostawę do '+portOf(p)+'.'],
  [/^Delivered for ([\d,]+) shillings\.$/,m=>'Dostarczono towar za '+plNumber(m)+' szyl.'],
  [/^(.+) is trading automatically\.$/,s=>s+' prowadzi handel automatycznie.'],
  [/^Work completed on (.+)\.$/,s=>'Zakończono prace na statku '+s+'.'],
  [/^(.+) joined your fleet\.$/,s=>s+' dołącza do twojej floty.'],
  [/^Promoted to (.+)!$/,r=>'Nowa ranga – '+plShip(r)+'!'],
  [/^(Bought|Sold) (\d+) (\w+) in (.+)$/,(v,n,g,p)=>(v==='Bought'?'Kupiono ':'Sprzedano ')+plCargo(n,g).toLowerCase()+' w '+inPort(p)],
  [/^(Signed for|Delivered) (\d+) (\w+) to (.+)\.$/,(v,n,g,p)=>(v==='Signed for'?'Przyjęto zlecenie – ':'Dostarczono ')+plCargo(n,g).toLowerCase()+' do '+portOf(p)+'.'],
  [/^(.+) set sail for (.+)\.$/,(s,p)=>s+' wypływa do '+portOf(p)+'.'],
  [/^(.+) ended its route\. No profitable cargo within budget\.$/,s=>s+' kończy szlak. Brak opłacalnego ładunku w tym budżecie.'],
  [/^The guild appointed you (.+)\.$/,r=>'Gildia przyznaje ci rangę „'+plShip(r)+'”.'],
  [/^(.+) contract expired\.$/,p=>'Upłynął termin dostawy do '+portOf(p)+'.'],
  [/^(.+) arrived in (.+?)\.(?: Delivered (\d+) cargo\.)?$/,(s,p,n)=>s+' cumuje w '+inPort(p)+'.'+(n?' Liczba dostaw – '+n+'.':'')],
  [/^(.+) ended its route\.$/,s=>s+' kończy szlak handlowy.'],
  [/^Purchased (.+)$/,s=>'Zakupiono statek '+s],
  [/^(\w+) ([+−]\d+%)(?: until (.+)\.)?$/,(g,n,d)=>plShip(g)+' '+n+(d?' do '+plDate(d)+'.':'')],
  [/^(Kestrel|Sea Rose|Windward|North Star) to (.+)$/,(s,p)=>s+' do '+portOf(p)],
  [/^([\d,]+) shillings(.*)$/,(n,s)=>plNumber(n)+' szyl.'+plNumber(s)],
  [/^(\d+) (grain|herring|timber|iron|cloth|beer|salt|wax|furs)$/,(n,g)=>plCargo(n,g)]
];
function plText(input){
  const value=input.trim().replace(/\s+/g,' ');
  if(Object.hasOwn(polish,value))return polish[value];
  if(value.startsWith('✦ '))return '✦ '+plText(value.slice(2));
  if(value.includes(' · '))return value.split(' · ').map(plText).join(' · ');
  for(const [re,format] of rulesPL){
    const match=value.match(re);
    if(match)return format(...match.slice(1));
  }
  return plNumber(plDate(value));
}
function localize(root){
  if(language!=='pl')return;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  for(let n=walker.nextNode();n;n=walker.nextNode()){
    const src=n.nodeValue;
    if(src.trim())n.nodeValue=src.replace(/\S(?:[\s\S]*\S)?/,v=>plText(v));
  }
  for(const el of root.querySelectorAll('[title],[aria-label],[alt]')){
    for(const attr of ['title','aria-label','alt']){
      const value=el.getAttribute(attr);
      if(value)el.setAttribute(attr,plText(value));
    }
  }
}
function setLocale(lang){
  language=lang==='pl'?'pl':'en';
  document.documentElement.lang=language;
  document.title=language==='pl'?'Amber Tide · Kupiec bałtycki':'Amber Tide · Baltic Merchant';
  for(const [id,t] of [['view','Harbor'],['dispatch','Story and trade news'],['dock','Game controls']]){
    document.getElementById(id).setAttribute('aria-label',language==='pl'?polish[t]:t);
  }
  const meta=document.querySelector('meta[name="description"]');
  meta.dataset.en ||= meta.content;
  meta.content=language==='pl'?polish[meta.dataset.en]:meta.dataset.en;
  try{localStorage.setItem(languageKey,language)}catch{}
}
function languageButton(){
  return textbtn('language',language==='pl'?'EN':'PL','switchLang',false,language==='pl'?'Switch to English':'Przełącz na polski');
}

'use strict';
// Autosaves and manual saves are independent. The former localStorage keys
// double as write-ahead copies while the browser compresses the new snapshot.
const key='amberTide-v2';
const languageKey='amberTide-language';
const saveNames={[key]:'amber_auto',[key+'-manual']:'amber_manual',[languageKey]:'amber_language'};
const cookieBudget=3500;
const saveCache=new Map();
const saveMedium=new Map();
const pendingWrites=new Map();
let stored=true;
function readLocal(id){
  try{return localStorage.getItem(id)}catch{return null}
}
function putLocal(id,value){
  try{localStorage.setItem(id,value);return true}catch{return false}
}
function clearLocal(id,value){
  try{if(readLocal(id)===value)localStorage.removeItem(id)}catch{}
}
function readCookie(id){
  try{
    const prefix=saveNames[id]+'=';
    const entry=document.cookie.split(/;\s*/).find(item=>item.startsWith(prefix));
    return entry?entry.slice(prefix.length):null;
  }catch{return null}
}
function putCookie(id,value){
  try{
    if(!['http:','https:'].includes(location.protocol)||value.length>cookieBudget)return false;
    const directory=new URL('.',location.href).pathname;
    const secure=location.protocol==='https:'?'; Secure':'';
    document.cookie=saveNames[id]+'='+value+'; Max-Age=31536000; Path='+directory+'; SameSite=Lax'+secure;
    return readCookie(id)===value;
  }catch{return false}
}
function preferredLanguage(){
  const local=readLocal(languageKey);
  const preference=local||readCookie(languageKey);
  return preference==='pl'||(!preference&&globalThis.navigator?.language?.startsWith('pl'))?'pl':'en';
}
function storeLanguage(value){
  if(putCookie(languageKey,value))clearLocal(languageKey,readLocal(languageKey));
  else putLocal(languageKey,value);
}
const validName=name=>typeof name==='string'&&name.length<=24&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N} .’'\-]*$/u.test(name);
function parseSave(json){
  if(!json||json.length>64000)return null;
  try{
    const data=JSON.parse(json,(_,value)=>{
      if(typeof value==='string'&&/[<>"&]/.test(value))throw Error('Invalid text');
      return value;
    });
    const x=migrate(data);
    const port=n=>Number.isInteger(n)&&!!ports[n];
    const validRow=row=>Array.isArray(row)&&row.length===goods.length&&row.every(n=>Number.isSafeInteger(n)&&n>=0);
    if(!x||!Number.isSafeInteger(x.day)||x.day<0||!Number.isSafeInteger(x.coins)||!ranks[x.rank]||
       !Array.isArray(x.ships)||x.ships.length>4||!x.stock.every(validRow)||
       !['properties','orders','taken','logs','visited'].every(k=>Array.isArray(x[k]))||
       !Array.isArray(x.story?.journal)||![0,1,2,3,4].includes(x.story.step)||
       (x.story.step===4&&!['inquiry','cleared','pledge','silver'].includes(x.story.end))||
       (x.story.step===2&&![2,4].includes(x.story.witness))||
       (x.captain!==undefined&&!validName(x.captain))||
       x.ships.some(s=>!validName(s.name)||!port(s.p)||!designs[s.type]||!validRow(s.hold)||!validRow(s.cost)||
         (s.voyage&&!port(s.voyage.to))||(s.route&&(!Array.isArray(s.route)||!s.route.every(port))))||
       x.orders.some(o=>!port(o.to)||!goods[o.g])||
       (x.event&&(!port(x.event.p)||!goods[x.event.g]||!bulletins[x.event.id])))return null;
    return x;
  }catch{return null}
}
async function encodeSave(json){
  if(!globalThis.CompressionStream||!globalThis.DecompressionStream)return 'j.'+encodeURIComponent(json);
  const input=new Blob([json]).stream().pipeThrough(new CompressionStream('deflate'));
  const bytes=new Uint8Array(await new Response(input).arrayBuffer());
  return 'z.'+btoa(String.fromCharCode(...bytes));
}
async function decodeSave(value){
  if(!value||value.length>cookieBudget)return null;
  try{
    if(value.startsWith('j.'))return parseSave(decodeURIComponent(value.slice(2)));
    if(!value.startsWith('z.'))return null;
    const bytes=Uint8Array.from(atob(value.slice(2)),c=>c.charCodeAt(0));
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
    const reader=stream.getReader(),decoder=new TextDecoder();
    let json='';
    while(true){
      const chunk=await reader.read();
      if(chunk.done)break;
      json+=decoder.decode(chunk.value,{stream:true});
      if(json.length>64000){await reader.cancel();return null}
    }
    return parseSave(json+decoder.decode());
  }catch{return null}
}
function getSave(id=key){
  return parseSave(saveCache.get(id));
}
async function persist(id,snapshot){
  const copy=JSON.stringify(snapshot);
  const ticket={};
  pendingWrites.set(id,ticket);
  saveCache.set(id,copy);
  const staged=putLocal(id,copy);
  let cookie=false;
  try{
    const encoded=await encodeSave(copy);
    if(pendingWrites.get(id)!==ticket)return false;
    // A second tab may have staged another save while this one compressed.
    if(staged&&readLocal(id)!==copy)return false;
    cookie=putCookie(id,encoded);
    if(cookie)clearLocal(id,copy);
  }catch{/* Leave the complete staged copy available for recovery. */}
  if(pendingWrites.get(id)!==ticket)return false;
  pendingWrites.delete(id);
  const medium=cookie?'cookie':staged?'local':'memory';
  const previous=saveMedium.get(id);
  saveMedium.set(id,medium);
  if(id===key){
    stored=cookie||staged;
    if(previous!==medium&&medium!=='cookie'&&typeof toast==='function'&&document.querySelector('#start')?.hidden){
      toast(stored?'Saved in browser storage instead of cookies.':'Progress lasts only in this tab.');
    }
  }
  return cookie||staged;
}
function save(id=key){return persist(id,game)}
async function readSlot(id){
  const pending=parseSave(readLocal(id));
  if(pending){
    await persist(id,pending);
    return pending;
  }
  const cookie=await decodeSave(readCookie(id));
  if(cookie){
    saveCache.set(id,JSON.stringify(cookie));
    saveMedium.set(id,'cookie');
  }
  return cookie;
}

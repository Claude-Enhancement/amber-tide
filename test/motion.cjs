'use strict';
// Exercise the decorative layer in isolation from the simulation and its saves.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const frames=new Map(),lights=[],motion={matches:true},document={hidden:false};
const panel={open:false},startScreen={hidden:false};
const listeners=(type,fn)=>{listeners[type]=fn};
const ctx=new Proxy({
  createRadialGradient(x,y){lights.push([x,y]);return {addColorStop(){}}},
  ellipse(...args){assert(args.every(Number.isFinite))}
},{get:(target,key)=>target[key]||(()=>{})});
const layer={getContext:()=>ctx};
const title={clientWidth:390,clientHeight:464,append(){layer.parentElement=this},
  backgroundPositionX:'0%, 94%',backgroundPositionY:'0%, 24%'};
const land={...title,clientWidth:1200,clientHeight:700,
  backgroundPositionX:'50%',backgroundPositionY:'55%',dataset:{src:'art/home.webp'}};
let id=0,refresh;
motion.addEventListener=listeners;
document.addEventListener=listeners;
const sandbox={startScreen,panel,document,window:{addEventListener:listeners},devicePixelRatio:2,
  $:q=>({'#life':layer,'.titleArt':title,'#landscape':land})[q],
  getComputedStyle:art=>art,matchMedia:q=>q.includes('reduced-motion')?motion:{matches:false},
  MutationObserver:class{constructor(f){refresh=f} observe(){}},
  performance:{now:()=>1000},cancelAnimationFrame:n=>frames.delete(n),
  requestAnimationFrame:f=>{frames.set(++id,f);return id}
};
const step=()=>{
  assert.equal(frames.size,1);
  const fn=frames.get(id);
  frames.delete(id);fn(1040);
  assert.equal(frames.size,1);
};
vm.runInNewContext(fs.readFileSync(__dirname+'/../docs/motion.js','utf8')+'\nambient()',sandbox);
assert.equal(frames.size,0);
motion.matches=false;listeners.change();step();
assert.equal(layer.parentElement,title);
// On this crop the painted sun is just inside the left edge.
assert(Math.abs(lights[0][0]-14.6)<2);
assert(Math.abs(lights[0][1]-264.5)<2);
startScreen.hidden=true;refresh();step();
assert.equal(layer.parentElement,land);
for(const port of ['home','rostock','danzig','copenhagen','visby','stockholm','riga','reval','sea']){
  land.dataset.src='art/'+port+'.webp';refresh();step();
}
panel.open=true;refresh();assert.equal(frames.size,0);
panel.open=false;refresh();step();
document.hidden=true;listeners.visibilitychange();assert.equal(frames.size,0);
document.hidden=false;listeners.visibilitychange();step();
motion.matches=true;listeners.change();listeners.resize();assert.equal(frames.size,0);
console.log('Verified mobile crop, harbor and sea effects, pause, resume and reduced motion.');

'use strict';
const paths={
  pause:'<path fill="currentColor" stroke="none" d="M5 4h5v16H5zM14 4h5v16h-5z"/>',
  play:'<path d="M7 4l12 8-12 8z" fill="currentColor"/>',
  fast:'<path d="M2 5l9 7-9 7zM13 5l9 7-9 7z" fill="currentColor"/>',
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4.5 2.6C12 12.5 12 13 12 14M12 17v.2"/>',
  settings:'<path d="m9.5 4 .6-2h3.8l.6 2 2 .9 2-.9L21 6.7l-.9 2 .9 2.1 2 .6v3.2l-2 .6-.9 1.9.9 2-2.5 2.5-2-.9-2 .8-.6 2h-3.8l-.6-2-2-.8-2 .9L3 19.1l.9-2-.9-2-2-.5v-3.2l2-.6.9-2.1-.9-2L5.5 4l2 .9Z" transform="translate(1 0) scale(.92)"/><circle cx="12" cy="12" r="3.7"/>',
  close:'<path d="M5 5l14 14M5 19 19 5"/>',
  hall:'<path d="m2 8 10-6 10 6v1H2zM3 19h18M1.5 22h21M5 11v6M10 11v6M14 11v6M19 11v6"/><circle cx="12" cy="6" r=".65" fill="currentColor"/>',
  market:'<path d="M4 3h16l2.5 6H1.5L4 3ZM2 9a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0M4 12v9h16v-9M8 3 7 9m5-6v6m4-6 1 6M4 16h16"/><path d="M7 16h5v5" fill="currentColor"/>',
  yard:'<path d="M3 20 15 8M2 19l3 3L17 10l-3-3zM11 5l4-3 7 7-3 4zM14 14l7 7M3 3l2 5 3-3zM6 6l4 4"/>',
  tavern:'<path d="M4 8v12q0 1 2 1h9q2 0 2-1V8m0 1h3q2 0 2 2v3q0 3-5 3M8 11v6m5-6v6M6 8a3 3 0 0 1 0-6q1.5 0 2 1a3 3 0 0 1 5 0 3 3 0 1 1 2 5Z"/>',
  guild:'<path d="M12 2l9 3v6q0 6-9 11-9-5-9-11V5z"/><path fill="currentColor" stroke-width="1" d="M12 6l1.5 3.5 4 .4-3 2.7.7 3.9-3.2-2-3.2 2 .7-3.9-3-2.7 4-.4z"/>',
  sail:'<path d="M12 2v15M4 14q4-3 6-9v9zM15 5l6 9h-6zM2 17l3 4h14l3-4z" fill="currentColor" stroke-width="1.5"/>',
  anchor:'<circle cx="12" cy="5" r="3"/><path d="M12 8v13M7 10h10M2 14q3 7 10 7t10-7m0 4v-4l-4 1M2 18v-4l4 1"/>',
  sun:'<g fill="currentColor" stroke="none"><circle cx="12" cy="12" r="6"/>'+Array.from({length:12},(_,i)=>'<path d="M10.5 4.5 12 0l1.5 4.5Z" transform="rotate('+30*i+' 12 12)"/>').join('')+'</g>',
  check:'<path d="M3 12l6 6L21 6"/>',
  cargo:'<path d="m2 7 10-5 10 5v10l-10 5-10-5zM2 7l10 5 10-5M12 12v10M7 4.5l10 5V13"/>'
};
function icon(name,size=21){
  return '<svg class="icon" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
}
function sprite(i,size=32){
  return '<i class="sprite" aria-hidden="true" style="--s:'+size+'px;background-position:'+((i%4)*100/3)+'% '+(Math.floor(i/4)*25)+'%"></i>';
}
const scrollwork='<svg class="scrollwork" width="47" height="22" viewBox="0 0 47 22" fill="none" aria-hidden="true"><path d="M2 11Q12 11 22 6T37 6Q45 13 36 15T32 9M6 11Q18 11 26 16T42 16M14 11H25" stroke="currentColor" stroke-width="1.5"/><path fill="currentColor" d="M0 11l5-3 6 3-6 3zM34 9l-3 3-2-3 2-2z"/></svg>';

// Hand-drawn coastline with wave hatching and a compass rose.
function seaChart(from,to){
  let seed=217;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const shore=[
    'M-10-20H474L502 43 480 64 493 85 451 91 487 108 462 128 483 148 446 166 432 199 407 207 414 234 386 242 376 280 339 365 318 359 323 400 305 421 266 410 242 421 226 388 235 354 225 345 243 326 236 300 210 272 213 233 181 213 188 188 148 141 131 166 127 203 86 237 55 232 24 199-10 200Z',
    'M-10 289L40 294 81 322 71 348 86 371 69 406 90 417 72 445 84 461 62 483 86 509 75 531 98 543 91 565 114 579 94 595 110 628 143 605 172 610 187 586 208 606 225 599 239 604 266 582 285 586 308 561 334 563 349 543 376 559 378 573 424 550 459 539 481 545 515 528 561 546 576 572 612 582 627 567 645 538 673 540 713 503 724 459 714 403 722 368 739 344 773 327 801 363 856 393 874 388 887 358 862 334 842 292 860 284 836 246 851 210 831 181 848 168 888 180 926 165 954 173 1010 154V750H-10Z',
    'M1008-10H662L621 44 639 81 662 95 719 87 750 94 758 108 843 84 893 96 964 77 1010 88Z',
    'M188 358L200 367 198 380 213 404 193 422 212 452 195 468 163 454 141 466 136 440 150 412 140 400 160 382 177 393Z',
    'M103 403L134 417 123 451 112 464 93 462 88 429Z',
    'M155 482L183 477 204 498 170 507 145 501Z',
    'M537 317L563 291 569 306 554 329 557 350 537 382 530 349Z',
    'M411 264L412 290 357 390 362 354Z',
    'M762 277L786 259 815 267 814 281 778 296 758 292Z',
    'M786 228L801 219 815 243 789 246Z',
    'M328 465L352 471 355 488 335 486Z'
  ].join(' ');
  let trees='',rose='',islets='';
  for(let i=0;i<195;i++){
    const x=rand()*1000,y=rand()*740;
    for(let k=0;k<4;k++)trees+='<path transform="translate('+(x+rand()*36)+' '+(y+rand()*20)+') scale('+(rand()*.45+.55)+')" d="M0 0l8-21 8 21-7-2v5H7v-5Z"/>';
  }
  for(let i=0;i<8;i++)rose+='<g transform="rotate('+(i*45)+') scale('+(i%2?.65:1)+')"><path d="M-9 0 0-63 9 0Z" fill="#f3e7ae"/><path d="M0 0V-63L9 0Z" fill="#67462f"/></g>';
  for(let i=0;i<43;i++)islets+='<ellipse cx="'+(492+rand()*94)+'" cy="'+(55+rand()*113)+'" rx="'+(rand()*5+2)+'" ry="'+(rand()*6+1)+'"/>';
  const fromPort=ports[from],target=ports[to];
  const waypoints=[[142,555],[279,550],[235,462],[600,513],[505,329],[531,177],[837,366],[805,179]];
  let marks=[];
  if(target&&from!==to){
    // Route via open water around the islands and the two eastern peninsulas.
    const wp=i=>i===6?[[837,366],[794,314],[703,320]]:i===7?[[805,179],[690,217]]:i===2?[[235,462],[272,497]]:i===0?[[142,555],[254,526]]:[waypoints[i]];
    marks=[[fromPort.x,fromPort.y],...wp(from)];
    if([from,to].some(i=>i<3)&&[from,to].some(i=>i>=4))marks.push([448,444]);
    if([from,to].includes(3)&&[from,to].some(i=>i===6||i===7))marks.push([654,408]);
    if([from,to].includes(4)&&[from,to].some(i=>i>=6))marks.push([567,264]);
    marks.push(...wp(to).reverse(),[target.x,target.y]);
  }
  return `<svg viewBox="0 0 1000 740" preserveAspectRatio="none" aria-hidden="true">
  <defs>
   <pattern id="waves" width="66" height="36" patternUnits="userSpaceOnUse"><path d="M3 9q6 5 12 0 6 5 12 0M38 27q6 5 12 0 6 5 12 0" fill="none" stroke="#174354" stroke-width="1.8" opacity=".2"/></pattern>
   <linearGradient id="ocean" x2="1" y2="1"><stop stop-color="#86c6bc"/><stop offset="1" stop-color="#398798"/></linearGradient>
   <pattern id="land" width="90" height="42" patternUnits="userSpaceOnUse"><rect width="90" height="42" fill="#e9c585"/><path d="M3 16l7-1m27 6h4m19 11 12-1m-4-25h10" stroke="#cc9f66" stroke-width="2"/></pattern>
   <path id="coast" d="${shore}"/><clipPath id="woods"><use href="#coast"/></clipPath>
  </defs>
  <rect width="1000" height="740" fill="url(#ocean)"/><rect width="1000" height="740" fill="url(#waves)"/>
  <g fill="url(#land)" stroke-linejoin="round"><use href="#coast" stroke="#bce1c4" stroke-width="26" opacity=".38"/><use href="#coast" stroke="#e1e4b7" stroke-width="12" opacity=".6"/><use href="#coast" stroke="#926436" stroke-width="4"/><g stroke="#926436" stroke-width="1.5">${islets}</g></g>
  <g clip-path="url(#woods)" fill="#777342" stroke="#836037" opacity=".61">${trees}</g>
  <g transform="translate(110 113)" stroke="#835d3c" stroke-width="2"><circle r="49" fill="#f9d991"/><circle r="42" fill="none" stroke-dasharray="3 4"/>${rose}<circle r="7" fill="#bd5c36"/><text y="-70" font-size="21" font-family="Lora" fill="#67462f" text-anchor="middle">N</text></g>
  ${marks.length?`<polyline points="${marks.join(' ')}" fill="none" stroke="#4b3935" stroke-width="6" stroke-dasharray="6 14" stroke-linecap="round"/><polyline points="${marks.join(' ')}" fill="none" stroke="#fff3ac" stroke-width="3.75" stroke-dasharray="6 14" stroke-linecap="round"/>`:''}
  </svg>`;
}

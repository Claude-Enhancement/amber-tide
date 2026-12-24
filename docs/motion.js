'use strict';

// The paintings share one transparent canvas. Use the same crop as the CSS
// background, so a glint on the water stays there even on a narrow phone.
function ambient(){
  const layer=$('#life'),ctx=layer.getContext('2d');
  if(!ctx)return;
  const title=$('.titleArt'),land=$('#landscape');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,last=0,t=0,w,h,aw,ah,left,top,scene;
  const X=u=>left+aw*u,Y=v=>top+ah*v;
  const {sin,cos,PI}=Math;

  function fit(){
    const cover=!startScreen.hidden;
    const art=cover?title:land;
    if(layer.parentElement!==art)art.append(layer);
    w=art.clientWidth;h=art.clientHeight;
    const scale=Math.min(devicePixelRatio,1.5);
    layer.width=Math.round(w*scale);layer.height=Math.round(h*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    scene=cover?'arrival':land.dataset.src.slice(4,-5);
    const style=getComputedStyle(art);
    aw=w;ah=h;
    if(cover||style.backgroundSize==='cover'){
      const aspect=cover?1672/941:832/466;
      aw=Math.max(w,h*aspect);ah=aw/aspect;
    }else if(matchMedia('(max-aspect-ratio:4/5)').matches&&scene==='home'){
      scene='portrait';
    }else if(matchMedia('(max-aspect-ratio:6/5)').matches){
      aw=Math.max(w,(h-1)*1.24);
    }else if(matchMedia('(min-aspect-ratio:19/10)').matches){
      ah=Math.max(h,.44*w);
    }
    // On the title the first layer is a gradient. The last is the painting.
    const fraction=positions=>parseFloat(positions.split(',').at(-1))/100;
    left=(w-aw)*fraction(style.backgroundPositionX);
    top=(h-ah)*fraction(style.backgroundPositionY);
  }

  // Each patch lies inside a stretch of open water in the illustration.
  function ripples(x0,y0,x1,y1,count,color){
    ctx.fillStyle=color;
    for(let i=1;i<=count;i++){
      const u=i*.754878%1,v=i*.56984%1;
      const phase=t*(1.9+u)+i*17.4;
      const light=Math.max(0,sin(phase))**5;
      if(light<.03)continue;
      const x=X(x0+u*(x1-x0))+3*sin(phase*.54);
      const y=Y(y0+v*(y1-y0))+1.6*cos(phase*.87);
      const length=(1+v*2.35)*(1+light)*Math.min(1.2,aw/1000);
      ctx.globalAlpha=light*.64;
      ctx.beginPath();
      ctx.ellipse(x,y,length,.5+.55*v,.17*sin(i),0,2*PI);
      ctx.ellipse(x+length*.65,y+2,length*.32,.5,-.1,0,2*PI);
      ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  function glow(u,v,radius,opacity){
    const x=X(u),y=Y(v),r=radius*aw;
    const glow=ctx.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,'#fff5b4');glow.addColorStop(.35,'#ffc34a88');glow.addColorStop(1,'#ff912000');
    ctx.fillStyle=glow;ctx.globalAlpha=opacity;
    ctx.fillRect(x-r,y-r,2*r,2*r);
    ctx.globalAlpha=1;
  }
  // Fine droplets from the painted bow wave arc out and fall back into it.
  function spray(u,v,dir,phase){
    const swell=(.5+.5*sin(2.4*t+phase))**2;
    ctx.fillStyle='#fffae5';
    for(let i=1;i<=45;i++){
      const age=(t*1.6+i*.618)%1,spread=i*.3127%1;
      const x=X(u+dir*((i*.732%1-.5)*.043+age*spread*.022));
      const y=Y(v-age*(1-age)*(.05+.106*spread)*swell+.01*age);
      ctx.globalAlpha=.78*swell*sin(PI*age);
      ctx.beginPath();ctx.arc(x,y,.4+.95*(i*.41%1),0,2*PI);ctx.fill();
    }
    ctx.globalAlpha=1;
  }

  function gulls(){
    const dusk=scene==='arrival'||scene==='riga';
    ctx.fillStyle=dusk?'#332b25bd':'#fffbede6';
    ctx.strokeStyle=dusk?'#fbd98a88':'#43302277';
    // Short, staggered wingbeats alternate with longer stretches of gliding.
    const lead=((t*.029+(scene==='arrival' ? .53 : .23))%1)*1.45-.18;
    const size=Math.max(7,Math.min(14,w*.0105));
    for(let i=0;i<3;i++){
      const x=w*lead-[0,2.9,5.1][i]*size;
      const y=h*(.12+.036*sin(t*.39+i*.34))+[0,-.96,.6][i]*size;
      const beat=sin(t*11+i*2)*Math.max(0,cos(t*1.55+i));
      const tip=beat*.61-.28;
      const scale=size*(1-.14*i);
      ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
      ctx.rotate(.17*sin(t*.85+i));ctx.lineWidth=.045;
      ctx.beginPath();ctx.moveTo(-1,tip);
      ctx.quadraticCurveTo(-.45,tip*.38-.28,0,-.05);
      ctx.quadraticCurveTo(.39,tip*.38-.28,.93,tip);
      ctx.quadraticCurveTo(.36,tip*.41-.13,0,.115);
      ctx.quadraticCurveTo(-.42,tip*.41-.13,-1,tip);
      ctx.fill();ctx.stroke();ctx.restore();
    }
  }

  // Warm light in the tavern windows. Positions are fractions of the painting.
  const windows={
    home:[.977,.49],rostock:[.89,.565],copenhagen:[.91,.512],
    danzig:[.943,.52],visby:[.88,.553],stockholm:[.91,.51],
    riga:[.891,.55],reval:[.915,.592]
  };
  function draw(now){
    frame=requestAnimationFrame(draw);
    const elapsed=now-last;
    if(elapsed<1000/30-1)return;
    t+=Math.min(elapsed,80)/1000;last=now;
    ctx.clearRect(0,0,w,h);
    gulls();
    if(scene==='arrival'){
      glow(.513,.57,.095,.20+.105*sin(t*1.1));
      ripples(.445,.735,.52,.99,72,'#ffe9a3');
      ripples(.59,.925,.99,.995,42,'#fff7dd');
      spray(.54,.87,-1,0);spray(.633,.845,1,1.4);
    }else if(scene==='sea'){
      ripples(.01,.726,.16,.99,37,'#e2f9ff');
      ripples(.73,.743,.995,.99,52,'#e2f9ff');
      ripples(.15,.915,.73,.996,58,'#fffae3');
      spray(.676,.853,1,0);spray(.337,.887,-1,2);
    }else{
      const lamp=windows[scene];
      if(lamp)glow(...lamp,.036,.23+.06*sin(t*3.1)+.055*sin(t*6.8));
      const warm=scene==='riga'||scene==='rostock';
      ripples(.01,.54,scene==='home' ? .024 : .048,.96,27,warm?'#ffdb84':'#fffae3');
      if(scene==='home')ripples(.015,.892,.535,.99,64,'#fffae3');
      else if(scene==='portrait')ripples(.02,.85,.39,.99,45,'#ffeebe');
      else ripples(.014,.941,.235,.995,38,warm?'#ffe199':'#fff4d5');
    }
  }
  function sync(){
    cancelAnimationFrame(frame);
    if(reduced.matches)ctx.clearRect(0,0,w||0,h||0);
    if(reduced.matches||document.hidden||panel.open)return;
    fit();
    last=performance.now()-40;
    frame=requestAnimationFrame(draw);
  }
  const watcher=new MutationObserver(sync);
  for(const [element,attribute] of [[startScreen,'hidden'],[panel,'open'],[land,'data-src']]){
    watcher.observe(element,{attributeFilter:[attribute]});
  }
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('resize',sync);
  sync();
}

'use strict';
const startScreen=document.getElementById('start');
const charter=document.getElementById('charter');
const nameFields=[document.getElementById('captainName'),document.getElementById('shipName')];
const suggested=[
  ['Jakob Adler','Greta Voss','Jan Borkowski','Katarzyna Morska','Mikołaj Falck','Clara Brandt','Erik Holm','Anna Krüger','Marta Żuraw','Olaf Lind'],
  ['Kestrel','Bursztyn','Północna Gwiazda','Albatros','Amber Rose','Bryza','Złoty Gryf','White Gull','Jaskółka','Aurora']
];
const firstLabel=(english,polski)=>language==='pl'?polski:english;
let titleMode='loading',hasCareer=false,returnToGame=false;
function titleLabels(){
  const label=firstLabel;
  const resume=titleMode==='continue',replace=titleMode==='replace';
  const date=resume?dateStr(game.day):dateStr(0);
  const here=resume?(vessel().voyage?'Baltic Sea':portName(vessel().p)):'Lübeck';
  const heading=here+' · '+date;
  $('#startPlace').textContent=language==='pl'?plText(heading):heading;
  $('#captainLabel').textContent=label('Captain’s name','Imię kapitana');
  $('#shipLabel').textContent=label('Ship name','Nazwa statku');
  $('#startLanguage').textContent=label('Language','Język');
  for(const button of charter.querySelectorAll('[data-locale]')){
    button.setAttribute('aria-pressed',String(button.dataset.locale===language));
  }
  const dice=charter.querySelectorAll('[data-suggest]');
  dice[0].title=label('Suggest a captain’s name','Wylosuj imię kapitana');
  dice[1].title=label('Suggest a ship name','Wylosuj nazwę statku');
  dice.forEach(b=>b.setAttribute('aria-label',b.title));
  $('#embarkText').textContent=resume?label('Continue game','Kontynuuj grę'):
    replace?label('Start new game','Rozpocznij nową grę'):label('Begin voyage','Rozpocznij rejs');
  $('#another').hidden=!hasCareer;
  $('#another').textContent=replace?label('Back to saved game','Wróć do zapisu'):label('New game','Nowa gra');
  const manual=getSave(key+'-manual');
  $('#fromManual').hidden=!manual||replace;
  if(manual){
    const stamp=dateStr(manual.day);
    $('#fromManual').textContent=label('Load manual save · '+stamp,'Wczytaj zapis ręczny · '+plDate(stamp));
  }
  $('#replaceNote').hidden=!replace;
  $('#replaceNote').textContent=label('Starting over replaces your autosave. Your manual save stays intact.','Nowa gra zastąpi zapis automatyczny. Zapis ręczny pozostanie bez zmian.');
  const medium=saveMedium.get(key);
  $('#storageHint').textContent=medium==='memory'?label('Progress lasts only in this tab.','Postępy tylko do zamknięcia karty.'):
    medium==='local'?label('Saved in browser storage on this device.','Zapis w pamięci tej przeglądarki.'):
    label('Progress saves in cookies on this device.','Gra zapisuje postępy w plikach cookie na tym urządzeniu.');
  $('#nameError').textContent='';
}
function openStart(mode,fromGame=false){
  if(panel.open)dismiss();
  clearInterval(clock);speed=0;
  $('#notices').classList.remove('visible');
  titleMode=mode;
  returnToGame=fromGame;
  $('#world').hidden=true;
  startScreen.hidden=false;
  startScreen.scrollTop=0;
  nameFields[0].value=mode==='continue'&&game.captain?game.captain:suggested[0][0];
  nameFields[1].value=mode==='continue'?vessel().name:suggested[1][0];
  titleLabels();
  charter.hidden=false;
}
function enterHarbor(){
  hasCareer=true;
  startScreen.hidden=true;
  $('#world').hidden=false;
  titleMode='playing';
  time(0);
  $('#world').focus({preventScroll:true});
  window.dispatchEvent(new Event('resize'));
}
function cleanName(value){
  return value.normalize('NFC').trim().replace(/\s+/gu,' ');
}
function signCharter(event){
  event.preventDefault();
  if(startScreen.hidden||titleMode==='loading')return;
  const names=nameFields.map(field=>cleanName(field.value));
  for(let i=0;i<names.length;i++){
    if(!validName(names[i])){
      $('#nameError').textContent=firstLabel('Enter a name of up to 24 characters. Use letters, numbers, spaces, apostrophes, dots or hyphens.','Podaj nazwę do 24 znaków. Użyj liter, cyfr, spacji, apostrofów, kropek lub łączników.');
      nameFields[i].focus();return;
    }
  }
  const fresh=titleMode!=='continue';
  if(!fresh&&game.ships.some(s=>s!==vessel()&&s.name.toLowerCase()===names[1].toLowerCase())){
    $('#nameError').textContent=firstLabel('Another ship in your fleet has that name.','Inny statek w twojej flocie nosi już tę nazwę.');
    nameFields[1].focus();return;
  }
  if(fresh)game=initial();
  game.captain=names[0];
  vessel().name=names[1];
  if(fresh||(!game.day&&game.logs.length===1&&game.logs[0].line==='Your merchant charter and the Kestrel are ready in Lübeck.')){
    game.logs.at(-1).line='Captain '+names[0]+' takes command of '+names[1]+' in Lübeck.';
  }
  enterHarbor();
  save();
}
charter.addEventListener('submit',signCharter);
charter.addEventListener('input',()=>$('#nameError').textContent='');
charter.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button)return;
  if(button.dataset.locale){
    setLocale(button.dataset.locale);titleLabels();
  }else if(button.dataset.suggest!==undefined){
    const index=Number(button.dataset.suggest),field=nameFields[index];
    const choices=suggested[index].filter(x=>x!==field.value);
    field.value=choices[Math.floor(Math.random()*choices.length)];
    $('#nameError').textContent='';
  }else if(button.id==='another'){
    openStart(titleMode==='replace'?'continue':'replace',returnToGame);
  }else if(button.id==='fromManual'){
    const saved=getSave(key+'-manual');
    if(saved){
      // Use the ordinary restore confirmation, with a way back to this screen.
      show('load');
    }
  }
});
document.addEventListener('keydown',e=>{
  if(startScreen.hidden||panel.open||e.key!=='Escape')return;
  if(titleMode==='replace')openStart('continue',returnToGame);
  else if(returnToGame)enterHarbor();
});
async function boot(){
  setLocale(language);
  const [active]=await Promise.all([readSlot(key),readSlot(key+'-manual')]);
  if(active)game=active;
  hasCareer=!!active&&!!(active.captain||active.day||active.logs.length>1||active.coins!==2500||active.story.step||active.ships.some(s=>s.voyage));
  if(!active)saveMedium.set(key,readCookie(languageKey)===language?'cookie':readLocal(languageKey)===language?'local':'memory');
  openStart(hasCareer?'continue':'new');
  ambient();
}
boot();

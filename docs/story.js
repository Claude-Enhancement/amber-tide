'use strict';
// The archive supplies context. The people and every case in this campaign are fictional.
const storyTitle='The Salt Ledger';
function chapter(){
  const z=game.story;
  const visby=z.witness===4;
  if(z.step===0)return {
    title:'The widow’s tally',place:0,art:0,request:'Read Grete’s letter',
    words:[
      'Grete Bruns lays half a hazel stick beside your cup. Six notches cross the grain.',
      '“My husband carried six loads of salt for Hinrik Wulf in the war. Now Hinrik says he never got them. He wants my house.”',
      'The levy book of 1369 lists the shipment. The cooper who marked the casks lives in Rostock. He will talk if you bring six loads for his curing shed.'
    ],
    buttons:[
      ['Pay for a sealed copy','80 shillings · stronger case',{fee:80,seal:true,note:'A clerk sealed the tax entry. The black wax bears the town’s arms.'}],
      ['Copy the entry yourself','Keep your silver',{seal:false,note:'You copied the tax entry in your own hand. It carries no official seal.'}]
    ]
  };
  if(z.step===1)return {
    title:'The cooper’s mark',place:1,art:1,g:6,n:6,request:'6 salt to Rostock',
    words:[
      'Klaas the cooper turns a stave in the light. Beneath the tar you see a forked mark, with one prong cut twice.',
      '“That second stroke is mine. Hinrik had me scrape the names off six casks. They went out again before the tide turned.”',
      'A fish seller in Visby bought the salt. A clerk in Copenhagen recorded its sale. Either can identify the man who took the money.'
    ],
    buttons:[
      ['Follow the buyer','Hand over 6 salt · next, Visby',{witness:4,rep:3,note:'Klaas took the salt and gave you the buyer’s name. Find Ragna in Visby.'}],
      ['Trace the payment','Hand over 6 salt · next, Copenhagen',{witness:2,rep:3,note:'Klaas took the salt and named the clerk. Find Jens in Copenhagen.'}]
    ]
  };
  if(z.step===2)return {
    title:visby?'The price of a name':'A line in the margin',
    place:z.witness,art:visby?2:3,g:visby?4:5,n:visby?2:4,
    request:visby?'2 cloth to Visby':'4 beer to Copenhagen',
    words:visby?[
      'Ragna reads the letter twice. “I remember that cargo. One cask leaked. I paid Wulf himself for the other five and made him sign for all six.”',
      'Her receipt still bears a pale ring of salt. She will part with it for two loads of cloth to see her household through winter.',
      '“Use my name if you must. But he supplies my neighbours too.”'
    ]:[
      'Jens is setting out a fresh sheet. “Look beside the sixth cask. The small hand is mine. The large signature is Wulf’s.”',
      'A copy will cost four loads of beer for his master’s feast. Jens offers to swear to the entry, though his master may dismiss him.',
      '“Will they read my name aloud in Lübeck?”'
    ],
    buttons:[
      ['Ask for sworn testimony','Trade the cargo · stronger case',{sworn:true,note:(visby?'Ragna':'Jens')+' agreed to testify. Wulf’s signature ties him to the sale.'}],
      ['Keep the witness unnamed','Trade the cargo · +6 reputation',{sworn:false,rep:6,note:'You took proof of payment but promised to protect '+(visby?'Ragna':'Jens')+'.'}]
    ]
  };
  if(z.step===3){
    const backing=Number(z.seal)+Number(z.sworn);
    return {title:'The offer',art:4,place:0,request:'Face Wulf in Lübeck',
      words:[
        'Wulf has laid out two stacks of silver before you sit down. “One for the widow. One for the trouble of finding that scrap of paper.”',
        'Grete pushes her stack back. “How many doors have you marked for seizure, Hinrik?”',
        (z.seal?'The town seal is intact. ':'Your copy has no seal. ')+(z.sworn?(visby?'Ragna':'Jens')+' will testify.':'You promised to shield the witness.')+' '+['The case is too thin to convict Wulf, but you can still challenge the debt.','You have enough to clear Grete’s debt.','With both proofs the council can examine every debt in the book.'][backing]
      ],
      buttons:[
        ['Take the case to court',backing===2?'Full inquiry · +24 reputation':backing?'Clear the debt · +15 reputation':'Challenge the debt · +8 reputation',{end:backing===2?'inquiry':backing?'cleared':'pledge',rep:[8,15,24][backing],annuity:[0,5,12][backing],note:'You put Grete’s tally before the aldermen.'}],
        ['Accept a private settlement','Debt forgiven · +780 shillings',{end:'silver',fee:-780,note:'Wulf signed a release and paid for your silence.'}]
      ]};
  }
  const ends={
    inquiry:['A book laid open','Grete fits her tally against the one seized from Wulf. The grain runs straight across the join. The aldermen send for the other widows. By dusk the line stretches into the square.','The new weighhouse retains you for 12 shillings a day.'],
    cleared:['The key returned','The aldermen strike out the debt. Wulf keeps his other books shut. Outside, Grete presses the key of her warehouse into your palm. “I need someone who can count to six.”','Grete makes you a partner for 5 shillings a day.'],
    pledge:['The price of a promise','The aldermen refuse to accept an unsigned copy. You put your ledger on the table and offer to stand surety. Wulf sees the merchants watching and tears out Grete’s page.','Her house is safe. You kept your promise to the witness.'],
    silver:['Two stacks of silver','Grete keeps her house. Wulf takes back the paper and drops it into the fire. On your way out, a cooper’s daughter is waiting with a tally stick of her own.','You received 780 shillings. Wulf’s books remain closed.']
  };
  const end=ends[z.end];
  return {title:end[0],art:z.end==='silver'?4:5,request:'Read the ending',words:[end[1],end[2],'The case is closed. Your trading career continues.']};
}
function readyForChapter(s,c=chapter()){
  return c.place!==undefined&&s.p===c.place&&!s.voyage&&!s.route&&(!c.n||s.hold[c.g]>=c.n);
}
function advanceCase(s,idx,step){
  const z=game.story,c=chapter();
  if(step!==z.step||!readyForChapter(s,c)||!c.buttons?.[idx])return false;
  const [label,,option]=c.buttons[idx];
  if(game.coins<(option.fee||0))return false;
  if(c.n)unload(s,c.g,c.n);
  for(const key of ['witness','seal','sworn','end','annuity'])if(key in option)z[key]=option[key];
  game.rep+=option.rep||0;
  credit(-(option.fee||0),storyTitle+' · '+label+(option.rep?' · +'+option.rep+' reputation':''));
  z.journal.push({date:game.day,place:c.place,label,note:option.note});
  z.step++;
  return true;
}

from pathlib import Path
p=Path('work/time-pact-turnbased/dist')
f=p/'engine.js';s=f.read_text(encoding='utf-8');at='const OPENING_DEMO_ACTIONS='
addition=r'''
// Presentation receipts have their own sequence: never consume game IDs or RNG.
Game.prototype.feedback=function(type,data={}){this.feedbackSeq=(this.feedbackSeq||0)+1;(this.feedbackEvents??=[]).push({id:this.feedbackSeq,type,time:this.now,...data});if(this.feedbackEvents.length>128)this.feedbackEvents.shift();};
function feedbackWrap(name,after){const original=Game.prototype[name];Game.prototype[name]=function(...args){const result=original.apply(this,args);after.call(this,args,result);return result;};}
feedbackWrap('play',function([o,id],ok){if(ok)this.feedback('place',{owner:o,cardId:id});});
feedbackWrap('draw',function([o],ok){if(ok)this.feedback('draw',{owner:o});});
feedbackWrap('addGenerated',function([o]){this.feedback('draw',{owner:o});});
feedbackWrap('search',function([o],r){if(r.outcome==='hand')this.feedback('search',{owner:o});});
feedbackWrap('activate',function([u]){this.feedback('activate',{owner:u.owner});});
feedbackWrap('attack',function([o],ok){if(ok)this.feedback('attack',{owner:o});});
feedbackWrap('endTurn',function(){this.feedback('turn');});
feedbackWrap('bounce',function([u],ok){if(ok)this.feedback('return',{owner:u.owner});});
for(const [method,type] of [['delayControl','delay'],['postpone','delay'],['redeploy','delay'],['recoverControl','return']])feedbackWrap(method,function(args,ok){if(ok)this.feedback(type);});
for(const [method,type,state] of [['sendGrave','grave','grave'],['banish','banish','exiled'],['resolve','arrive','ready']]){
 const original=Game.prototype[method];Game.prototype[method]=function(u,...rest){const previous=u?.state;const result=original.call(this,u,...rest);if(u&&previous!==state&&u.state===state)this.feedback(type,{owner:u.owner,cardId:u.id});return result;};
}
const feedbackDamage=Game.prototype.damage;
Game.prototype.damage=function(t,n){const hp=t?.hp;const result=feedbackDamage.call(this,t,n);if(t&&hp>t.hp)this.feedback('damage',{power:hp-t.hp,target:{owner:t.owner,id:t.id??'hero'},battle:!!this.feedbackBattle});return result;};
const feedbackBattle=Game.prototype.battleDamage;
Game.prototype.battleDamage=function(...args){this.feedbackBattle=true;try{return feedbackBattle.apply(this,args);}finally{this.feedbackBattle=false;}};
const feedbackResolve=Game.prototype.resolveEffect;
Game.prototype.resolveEffect=function(e){const before=[...this.p,...this.field()].map(u=>({u,hp:u.hp,readyAt:u.readyAt}));const end=this.turnEndsAt;const result=feedbackResolve.call(this,e);this.feedback('resolve');for(const b of before){if(b.u.hp>b.hp)this.feedback('heal',{power:b.u.hp-b.hp});if(b.u.readyAt!==b.readyAt&&Number.isFinite(b.u.readyAt)&&Number.isFinite(b.readyAt))this.feedback(b.u.readyAt>b.readyAt?'delay':'haste');}if(end!==this.turnEndsAt)this.feedback(this.turnEndsAt>end?'delay':'haste');return result;};
const feedbackFinish=Game.prototype.finish;
Game.prototype.finish=function(...args){const was=this.ended;const result=feedbackFinish.apply(this,args);if(!was&&this.ended)this.feedback('finish',{win:this.p[0].hp>this.p[1].hp});return result;};

'''
assert at in s;s=s.replace(at,addition+at,1);f.write_text(s,encoding='utf-8')
f=p/'combat-fx.js';s=f.read_text(encoding='utf-8')
s=s.replace('this.audio=null;this.lastSound=-10;','this.audio=null;this.lastSound=-10;this.soundTimes=new Map();this.feedbackCursor=0;this.promptState=false;')
s=s.replace(' before(game){if(this.game!==game){',' before(game){if(this.game!==game){this.feedbackCursor=game.feedbackSeq||0;this.promptState=false;')
s=s.replace('if(document.hidden)return;','if(document.hidden)return;\n  this.consumeFeedback(game);',1)
s=s.replace('this.hitSound(hit.damage);','if(!game.feedbackEvents)this.hitSound(hit.damage);')
at=' clear(){'
addition=r'''
 tone(notes,type='sine',level=.12,duration=.13){const a=this.audio;if(!this.sound||!a||a.state!=='running')return;const t=a.currentTime;
  notes.forEach((hz,i)=>{const start=t+i*.065,osc=a.createOscillator(),gain=a.createGain();osc.type=type;osc.frequency.setValueAtTime(hz,start);osc.frequency.exponentialRampToValueAtTime(Math.max(30,hz*.8),start+duration);gain.gain.setValueAtTime(.001,start);gain.gain.exponentialRampToValueAtTime(level,start+.008);gain.gain.exponentialRampToValueAtTime(.001,start+duration);osc.connect(gain);gain.connect(this.master);osc.start(start);osc.stop(start+duration+.01);osc.onended=()=>{osc.disconnect();gain.disconnect();};});
 }
 eventSound(e){const a=this.audio;if(!this.sound||!a||a.state!=='running')return;
  const type=e.type,last=this.soundTimes.get(type)??-10,interval=type==='damage'?.055:type==='activate'||type==='resolve'?.16:.10;
  if(a.currentTime-last<interval)return;this.soundTimes.set(type,a.currentTime);
  if(type==='damage'){this.hitSound(e.power);return;}
  const cues={place:[[260,180],'triangle',.12,.09],arrive:[[330,495,660],'triangle',.14,.18],draw:[[950,650],'sine',.065,.055],search:[[600,900,1200],'sine',.09,.1],activate:[[420,630],'triangle',.08,.09],resolve:[[780],'sine',.055,.07],grave:[[200,110],'triangle',.10,.14],banish:[[700,350,175],'sine',.10,.16],return:[[400,600],'sine',.08,.1],heal:[[520,660,880],'sine',.12,.2],attack:[[210,310],'triangle',.11,.09],delay:[[800,600,400],'sine',.08,.13],haste:[[400,600,800],'sine',.08,.13],turn:[[330,440,660],'triangle',.12,.2],prompt:[[880,660],'sine',.1,.12],pause:[[440,330],'sine',.07,.1],resume:[[330,440],'sine',.07,.1],finish:[e.win?[523,659,784,1047]:[392,330,262,196],'triangle',.15,.3]};
  if(cues[type])this.tone(...cues[type]);
 }
 consumeFeedback(game){
  const pending=(game.feedbackEvents||[]).filter(e=>e.id>this.feedbackCursor);this.feedbackCursor=game.feedbackSeq||0;
  const grouped=new Map();for(const e of pending){const old=grouped.get(e.type);if(!old||e.type!=='damage'||e.power>old.power)grouped.set(e.type,e);}
  // Four cues at most per frame; resolve ticks yield to more meaningful events.
  const priority=['damage','finish','arrive','heal','banish','place','attack','search','turn','delay','haste','grave','return','draw','activate','resolve'];
  const selected=priority.filter(k=>grouped.has(k)).slice(0,4);for(const k of selected)this.eventSound(grouped.get(k));
  for(const e of pending)if(e.type==='damage'&&!e.battle){const b=this.anchor(e.target);if(b)this.impacts.push({x:b.x,y:b.y,born:this.clock,power:e.power,id:e.id});}
  const prompt=!!(game.triggerRequest||game.orderRequest);if(prompt&&!this.promptState)this.eventSound({type:'prompt'});this.promptState=prompt;
  if(this.previousRunning!==undefined&&this.previousRunning!==game.running&&!game.ended&&!prompt)this.eventSound({type:game.running?'resume':'pause'});this.previousRunning=game.running;
 }
'''
assert at in s;s=s.replace(at,addition+at,1);f.write_text(s,encoding='utf-8')

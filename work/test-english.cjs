const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const zh=require('./time-pact-simple-turnbased/dist/engine.js');
const en=require('./time-pact-simple-turnbased-en/dist/engine.js');
const root='work/time-pact-simple-turnbased-en/dist/';
for(const f of ['engine.js','app.js','tutorial.js','combat-fx.js','index.html'])assert(!/[\u3400-\u9fff]/u.test(fs.readFileSync(root+f,'utf8')),f+' contains Chinese');
for(const key of Object.keys(zh.CARDS))for(const prop of Object.keys(zh.CARDS[key]))if(!['name','short','text','lore','legacyName'].includes(prop))assert.deepEqual(en.CARDS[key][prop],zh.CARDS[key][prop],key+'.'+prop);
function numericState(g){return JSON.parse(JSON.stringify({now:g.now,turn:g.turn,active:g.active,end:g.ended,metrics:g.metrics,p:g.p,events:g.events,effects:g.effects,choices:g.choices,exiled:g.exiled,used:[...g.used],grave:g.graveCount,rng:g.rng},(k,v)=>['name','label','reason','text','lore'].includes(k)?undefined:v));}
for(const decks of [['time','beat'],['beat','spellcontrol'],['spellcontrol','time']]){
 const a=new zh.Game({aiVsAi:true,deckTypes:decks,seed:42}),b=new en.Game({aiVsAi:true,deckTypes:decks,seed:42});a.running=b.running=true;
 for(let i=0;i<4000&&!a.ended;i++){a.tick(.05);b.tick(.05);assert.deepEqual(numericState(b),numericState(a),'state mismatch '+decks+' tick '+i);}
 console.log('PASS identical Chinese/English mechanics',decks.join(' vs '));
}
const a=new zh.OpeningDemo(),b=new en.OpeningDemo();for(let i=0;i<2000&&!a.done;i++){a.advance(.05);b.advance(.05);}assert.equal(b.damage,a.damage);assert.equal(b.damage,53);assert(!b.error);console.log('PASS seed 42 demo: 53 damage');
// Lightweight DOM smoke test, not visual browser verification.
const elements=new Map();class El{constructor(id){this.id=id;this.textContent='';this.value='';this.dataset={};this.style={setProperty(){}};this.classList={toggle(){},add(){}};this.listeners={};}set innerHTML(v){this.html=v;for(const m of v.matchAll(/id="([^"]+)"/g))if(!elements.has(m[1]))elements.set(m[1],new El(m[1]));}get innerHTML(){return this.html||''}addEventListener(k,f){this.listeners[k]=f}showModal(){this.open=true}close(){this.open=false}click(){}}
for(const m of fs.readFileSync(root+'index.html','utf8').matchAll(/id="([^"]+)"/g))elements.set(m[1],new El(m[1]));
const arena=new El('arena'),doc={body:new El('body'),getElementById(id){assert(elements.has(id),id);return elements.get(id)},querySelector(s){return s==='.arena'?arena:null},querySelectorAll(){return[]},addEventListener(){},documentElement:new El('root'),hidden:false};
const ctx=vm.createContext({document:doc,window:{addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},performance:{now:()=>0},requestAnimationFrame(){},setTimeout(){},console,Date,URL,Blob});
const run=s=>vm.runInContext(s,ctx);run(fs.readFileSync(root+'engine.js','utf8'));run(fs.readFileSync(root+'tutorial.js','utf8'));run(fs.readFileSync(root+'app.js','utf8')); 
assert(elements.get('hand').innerHTML.includes('Kindling Apprentice'));assert.equal(elements.get('handTitle').textContent,'Your Hand');
elements.get('pause').onclick();assert(run('!!planning'));run("const f=game.p[0].hand.find(u=>u.key==='furnace');issue('play',0,f.id,null,0);render()");assert(elements.get('planList').innerHTML.includes('Echo Furnace'));elements.get('planResume').onclick();assert(run('game.running&&!planning&&game.p[0].board[0].key===\'furnace\''));
elements.get('openSettings').onclick();elements.get('apply').onclick();assert(run('!!planning&&game.now===0'));assert(!elements.get('settingsDialog').open);
elements.get('editDeck0').onclick();elements.get('deckCatalogue').onclick({target:{closest:()=>({dataset:{deckPreview:'guard'}})}});assert(elements.get('deckCardDetail').textContent.includes('Greyshield'));assert(!elements.get('deckCardDetail').textContent.includes('undefined'));
elements.get('closeDeckEditor').onclick();elements.get('openingDemo').onclick();run('for(let i=0;i<2000&&!demo.done;i++){demo.advance(.05);render()}');assert(elements.get('demoStatus').textContent.includes('Demo Complete'));
for(const e of elements.values())assert(!/[\u3400-\u9fff]/u.test(e.textContent+e.innerHTML),'Chinese UI: '+e.id);
fs.writeFileSync('work/english-ui-inspection.json',JSON.stringify(Object.fromEntries([...elements].filter(([k,v])=>v.textContent||v.innerHTML).map(([k,v])=>[k,v.textContent||v.innerHTML])),null,2));
console.log('PASS English UI startup, planning, apply/restart, deck details and demo');
// Complete the guided lesson through player actions and real engine ticks.
elements.get('demoExit').onclick();
run('var beforeLesson=game;var beforeLessonState=JSON.stringify(game.export());startTutorial()');
assert.equal(run('tutorial.step'),0);assert.equal(elements.get('tutorialPanel').hidden,false);
elements.get('tutorialNext').onclick();
assert.equal(run("issue('useAbility',0,game.p[0].hand[0].id,1)"),false);
assert.equal(run("issue('play',0,game.p[0].hand.find(u=>u.key==='demon').id,null,0)"),false);
run("selected={type:'card',id:game.p[0].hand.find(u=>u.key==='sacrifice').id,key:'sacrifice'};action({dataset:{owner:'0',slot:'2'}})");assert.equal(run('tutorial.step'),2);
assert.equal(run('game.now'),0);assert.equal(run('game.p[0].board[2].state'),'deploying');
elements.get('tutorialNext').onclick();
run("selected={type:'card',id:game.p[0].hand.find(u=>u.key==='rebirth').id,key:'rebirth'};action({dataset:{owner:'0',slot:'4'}})");
assert.equal(run('tutorial.step'),4);elements.get('tutorialNext').onclick();
run('advanceTutorial(.25);game.running=false;render()');assert.equal(elements.get('tutorialNext').textContent,'Resume countdown');
elements.get('tutorialNext').onclick();run('for(let i=0;i<30;i++)advanceTutorial(.25)');
assert.equal(run('tutorial.step'),6);assert.equal(run('game.now'),5);assert.equal(run("game.p[0].board.filter(u=>u?.state==='ready').length"),2);
elements.get('tutorialNext').onclick();run("selected={type:'card',id:game.p[0].hand.find(u=>u.key==='demon').id,key:'demon'};action({dataset:{owner:'0',slot:'0'}})");
assert.equal(run('tutorial.step'),8);assert.equal(run('game.p[1].board[0].readyAt-game.now'),40);
elements.get('tutorialNext').onclick();run('for(let i=0;i<40;i++)advanceTutorial(.25)');
assert.equal(run('tutorial.step'),10);assert.equal(run('game.turn'),2);assert.equal(run('game.exiled.length'),2);assert.equal(run('game.p[0].grave.length+game.p[1].grave.length'),0);assert.equal(run('game.p[0].board.filter(Boolean).length'),2);
elements.get('tutorialNext').onclick();assert(run('game===beforeLesson&&!tutorial&&!game.running'));assert.equal(run('JSON.stringify(game.export())'),run('beforeLessonState'));
// Restart and early exit must preserve an existing tactical plan as well.
run('game=new Game({bot:false});side=0;toggleTacticalPause();var savedPlan=planning;var savedPreview=game;startTutorial();tutorialNext();startTutorial()');
assert.equal(run('tutorial.step'),0);elements.get('tutorialExit').onclick();assert(run('planning===savedPlan&&game===savedPreview'));
assert.equal(elements.get('tutorialPanel').hidden,true);assert.equal(elements.get('learnToPlay').disabled,false);
console.log('PASS tutorial: input guards, parallel arrival, both-side banishment, timer resume, replay, early exit and plan restoration');

// Runs in each localized UI harness, using the real TacticalPlan implementation.
run('startTutorial()');elements.get('pause').onclick();assert(run('tutorial.step===1&&!!planning'));
run("issue('play',0,game.p[0].hand.find(u=>u.key==='sacrifice').id,null,1);render()");
assert(run('planning.actions.length===1&&planning.live.p[0].board.every(u=>!u)&&planning.live.p[0].hand.length===3&&game.now===0'));
elements.get('planUndo').onclick();assert(run('tutorial.step===1&&planning.actions.length===0&&game.p[0].hand.length===3'));
run("issue('play',0,game.p[0].hand.find(u=>u.key==='sacrifice').id,null,1);render()");elements.get('tutorialNext').onclick();
run("issue('play',0,game.p[0].hand.find(u=>u.key==='rebirth').id,null,3);render()");
assert(run('tutorial.step===4&&planning.actions.length===2&&planning.live.p[0].board.every(u=>!u)'));
elements.get('planClear').onclick();assert(run('tutorial.step===1&&planning.actions.length===0&&game.p[0].hand.length===3'));
run("issue('play',0,game.p[0].hand.find(u=>u.key==='sacrifice').id,null,1)");elements.get('tutorialNext').onclick();run("issue('play',0,game.p[0].hand.find(u=>u.key==='rebirth').id,null,3);render()");
elements.get('planResume').onclick();assert(run('!planning&&tutorial.step===5&&game.running&&game.p[0].hand.length===1&&game.p[0].board[1].readyAt===game.p[0].board[3].readyAt'));
run('advanceTutorial(.25);var pausedAt=game.now');elements.get('pause').onclick();assert(run('!!planning&&!game.running'));run('advanceTutorial(.25)');assert(run('game.now===pausedAt'));
elements.get('planResume').onclick();run('advanceTutorial(.25)');assert(run('!planning&&game.now>pausedAt'));
elements.get('tutorialExit').onclick();assert(run('!tutorial&&planning===savedPlan'));
console.log('PASS tactical pause lesson: live field untouched, undo/clear, simultaneous commit, manual pause/resume and original plan restored');

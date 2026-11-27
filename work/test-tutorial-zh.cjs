const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root='work/time-pact-simple-turnbased/dist/';
const elements=new Map();class El{constructor(id){this.id=id;this.textContent='';this.value='';this.dataset={};this.style={setProperty(){}};this.classList={toggle(){},add(){}};this.listeners={};}set innerHTML(v){this.html=v;for(const m of v.matchAll(/id="([^"]+)"/g))if(!elements.has(m[1]))elements.set(m[1],new El(m[1]));}get innerHTML(){return this.html||''}addEventListener(k,f){this.listeners[k]=f}showModal(){this.open=true}close(){this.open=false}click(){}}
for(const m of fs.readFileSync(root+'index.html','utf8').matchAll(/id="([^"]+)"/g))elements.set(m[1],new El(m[1]));
const arena=new El('arena'),doc={body:new El('body'),getElementById(id){assert(elements.has(id),id);return elements.get(id)},querySelector(s){return s==='.arena'?arena:null},querySelectorAll(){return[]},addEventListener(){},documentElement:new El('root'),hidden:false};
const ctx=vm.createContext({document:doc,window:{addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},performance:{now:()=>0},requestAnimationFrame(){},setTimeout(){},console,Date,URL,Blob});
const run=s=>vm.runInContext(s,ctx);run(fs.readFileSync(root+'engine.js','utf8'));run(fs.readFileSync(root+'tutorial.js','utf8'));run(fs.readFileSync(root+'app.js','utf8')); 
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
run('advanceTutorial(.25);game.running=false;render()');assert.equal(elements.get('tutorialNext').textContent,'继续倒计时');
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

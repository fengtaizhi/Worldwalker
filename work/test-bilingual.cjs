const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
function view(lang){
 const html=fs.readFileSync('work/time-pact-bilingual/'+lang+'.html','utf8'),elements=new Map();
 class El{constructor(id){this.id=id;this.textContent='';this.value='';this.dataset={};this.style={setProperty(){}};this.classList={toggle(){},add(){},remove(){}};this.listeners={};}set innerHTML(v){this.html=v;for(const m of v.matchAll(/id="([^"]+)"/g))if(!elements.has(m[1]))elements.set(m[1],new El(m[1]));}get innerHTML(){return this.html||''}addEventListener(k,f){this.listeners[k]=f}showModal(){this.open=true}close(){this.open=false}click(){}}
 for(const m of html.matchAll(/id="([^"]+)"/g))elements.set(m[1],new El(m[1]));
 const draft=new El('');draft.dataset.setting='turnSeconds';draft.value='33';draft.type='number';
 const arena=new El('arena'),doc={body:new El('body'),getElementById(id){assert(elements.has(id),id);return elements.get(id)},querySelector(s){return s==='.arena'?arena:null},querySelectorAll(s){if(s==='input,select,textarea')return [draft,elements.get('languageSelect')];if(s==='dialog[open]')return [...elements.values()].filter(e=>e.open);return[]},addEventListener(){},documentElement:new El('root'),hidden:false};
 let ready=false;const ctx=vm.createContext({document:doc,window:{addEventListener(){}},parent:{WorldwalkerLocale:{ready(){ready=true},change(){}}},structuredClone,localStorage:{getItem(){return null},setItem(){}},performance:{now:()=>0},requestAnimationFrame(){},setTimeout(){},console,Date,URL,Blob});
 const run=s=>vm.runInContext(s,ctx);let index=0;for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)){new vm.Script(m[1]);if(index++!==1&&!m[1].includes('root.CardUX=api')&&!m[1].includes('Visual selection is presentation only'))run(m[1]);}assert(ready);return{ctx,run,elements,draft};
}
function transfer(a,b){b.ctx.payload=a.run('captureLocaleState()');b.run('restoreLocaleState(payload)');}
const zh=view('zh'),en=view('en');
zh.run("game=new Game({bot:false});side=0;toggleTacticalPause();issue('play',0,game.p[0].hand.find(x=>x.key==='furnace').id,null,2);render();$('settingsDialog').showModal();orderDraft=[91,92];chosenSearch.set(7,9);recycleDraft.set(8,new Set([1,2]));deckLibrary={'saved:test':{name:'我的卡组',counts:{imp:3}}}");
transfer(zh,en);
assert(en.run('game instanceof Game&&planning instanceof TacticalPlan&&game===planning.preview&&planning.live instanceof Game'));
assert(en.run('planning.actions.length===1&&planning.live.p[0].board.every(x=>!x)&&game.p[0].board[2].key===\'furnace\''));
assert.equal(en.run('game.c.cards.furnace.short'),'Echo Furnace');assert.equal(en.draft.value,'33');assert(en.elements.get('settingsDialog').open);assert(en.run('chosenSearch.get(7)===9&&recycleDraft.get(8).has(2)'));assert.equal(en.run("deckLibrary['saved:test'].name"),'我的卡组');
en.run('toggleTacticalPause()');assert(en.run('!planning&&game.running&&game.p[0].board[2].key===\'furnace\''));
transfer(en,zh);assert.equal(zh.run('game.c.cards.furnace.short'),'残响熔炉');assert(zh.run('game.running&&game.now===0&&game.p[0].board[2].key===\'furnace\''));
// Tutorial holds its own live game and the saved original plan; both must survive.
zh.run('toggleTacticalPause();startTutorial();tutorialNext();issue(\'play\',0,game.p[0].hand.find(x=>x.key===\'sacrifice\').id,null,0);render()');transfer(zh,en);
assert(en.run('tutorial.step===2&&planning instanceof TacticalPlan&&tutorialReturn.planning instanceof TacticalPlan'));
en.run('tutorialNext();issue(\'play\',0,game.p[0].hand.find(x=>x.key===\'rebirth\').id,null,1);tutorialNext();for(let i=0;i<25;i++)advanceTutorial(.25)');assert.equal(en.run('tutorial.step'),6);en.run('exitTutorial()');assert(en.run('planning instanceof TacticalPlan&&planning.live.p[0].board[2].key===\'furnace\''));
// Pending trigger dialogs and remaining timer values are not reset.
en.run("planning=null;game=new Game({bot:false,deckTypes:['beat','beat']});game.running=true;game.interactiveTriggers=true;game.interactiveOrdering=true;game.play(0,game.p[0].hand.find(x=>x.key==='vanguard').id);game.tick(.05);render()");const request=en.run('JSON.stringify(game.triggerRequest)');assert.notEqual(request,'null');transfer(en,zh);assert.equal(zh.run('JSON.stringify(game.triggerRequest)'),request);assert(zh.elements.get('triggerDialog').open);
// Demo prototype and references remain executable after the language changes.
zh.run('game.triggerRequest=null;startOpeningDemo();demo.advance(.25)');transfer(zh,en);assert(en.run('demo instanceof OpeningDemo&&demo.game===game'));en.run('for(let i=0;i<2000&&!demo.done;i++)demo.advance(.05)');assert.equal(en.run('demo.damage'),53);
const packed=fs.readFileSync('outputs/行走异度-简化回合版-中英双语.html','utf8');const scripts=[...packed.matchAll(/<script>([\s\S]*?)<\/script>/g)];assert.equal(scripts.length,1);new vm.Script(scripts[0][1]);assert(!/<script[^>]+src=/.test(packed));
// Neutral cargo and mandatory bottom-deck selection survive language changes.
zh.run("planning=null;demo=null;game=new Game({bot:false});game.running=true;game.p[0].hand=[];const courier=game.card(0,'courier'),cargo=game.card(0,'traveler');game.p[0].hand.push(courier,cargo);game.play(0,courier.id);game.choose(0,game.choices.find(c=>c.code==='courier1').id,cargo.id);game.now=1.1;game.drain();render()");transfer(zh,en);assert(en.run("game.field().find(c=>c.key==='courier').courierCargo[0].key==='traveler'"));assert.equal(en.run('game.c.cards.courier.name'),'Overdue Courier');
en.run("game=new Game({bot:false});game.running=true;game.p[0].hand=[];game.p[0].deck=[game.card(0,'traveler'),game.card(0,'courier')];const contract=game.card(0,'contract');game.p[0].hand.push(contract);game.play(0,contract.id);game.resolve(contract);game.now=1.1;game.drain();game.interactiveTriggers=true;game.prepareTriggerChoice();render()");transfer(en,zh);assert(zh.elements.get('triggerCards').innerHTML.includes('checked disabled'));assert(zh.run("game.choices.some(c=>c.code==='contract3'&&c.data.required)"));
zh.run("const required=game.choices.find(c=>c.data.required);$('triggerTarget'+required.id).value=String(game.choiceOptions(required)[0].value);$('triggerSkip').onclick()");assert.equal(zh.run('game.p[0].hand.length'),1);assert.equal(zh.run('game.p[0].deck.length'),1);
console.log('PASS bilingual: localized cards, editable settings, saved names, live game, tactical plan commit, tutorial/restore, pending triggers, 53-damage demo, neutral cargo/required selection and offline package');

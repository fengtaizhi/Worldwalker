const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
let checks=0;function test(name,f){f();console.log('PASS '+name);checks++;}
for(const mode of ['realtime','turnbased']){
 const {Game}=require('./time-pact-'+mode+'/dist/engine.js');
 function game(){const g=new Game({bot:false,startHand:1,turnSeconds:60});g.running=true;g.turn=2;return g;}
 function unit(g,o,key){const u=g.p[o].deck.find(x=>x.key===key)||g.p[o].hand.find(x=>x.key===key);g.detach(u);Object.assign(u,{state:'ready',atk:5,hp:6,charges:1,rechargeAt:999});g.p[o].board[0]=u;return u;}
 test(mode+' hit receipt records resolved damage and redirected target before death',()=>{const g=game(),u=unit(g,0,'guard'),v=unit(g,1,'imp');v.hp=1;assert(g.attack(0,u.id,g.ref(1,v)));g.tick(1.5);assert.equal(g.combatHits.length,1);assert.equal(g.combatHits[0].damage,5);assert.equal(g.combatHits[0].target.id,v.id);assert.equal(g.locate(v.id).zone,'grave');});
 test(mode+' blocked or cancelled attack produces no hit receipt',()=>{const g=game(),u=unit(g,0,'guard');assert(g.attack(0,u.id,g.ref(1)));unit(g,1,'imp');g.tick(1.5);assert.equal(g.combatHits.length,0);});
 test(mode+' redirect receipt uses new target',()=>{const g=game(),u=unit(g,0,'guard'),v=unit(g,1,'imp'),w=g.p[1].deck.find(x=>x.key==='guard');g.detach(w);Object.assign(w,{state:'ready',hp:6,atk:1});g.p[1].board[1]=w;assert(g.attack(0,u.id,g.ref(1,v)));assert(g.useAbility(1,w.id,1,g.events[0].id));g.tick(1.5);assert.equal(g.combatHits[0].target.id,w.id);});
}
const draws=[],ctx=new Proxy({}, {get:(o,k)=>o[k]||((...a)=>draws.push([k,...a])),set:(o,k,v)=>(o[k]=v,true)}),nodes=new Map();
class El{constructor(){this.style={};this.classList={add(){}};this.attrs={};this.children=[];}setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){delete this.attrs[k];}append(el){this.children.push(el);}remove(){this.removed=true;}cloneNode(){return new El();}getBoundingClientRect(){return this.rect||{left:100,top:300,width:100,height:130};}getContext(){return ctx;}}
for(const key of ['hero0','hero1','fxSound','fxMotion','fxVolume','unit1','unit2','unit3','mat'])nodes.set(key,new El());nodes.get('unit2').rect={left:400,top:100,width:100,height:130};nodes.get('unit3').rect={left:600,top:100,width:100,height:130};
const document={body:new El(),hidden:false,createElement:()=>new El(),getElementById:id=>nodes.get(id),addEventListener(){},querySelector:s=>s==='.duelmat'?nodes.get('mat'):nodes.get('unit'+s.match(/\d+/)?.[0])};
const window={innerWidth:1000,innerHeight:800,devicePixelRatio:1,matchMedia:()=>({matches:false,addEventListener(){}})};
const context=vm.createContext({window,document,localStorage:{getItem:()=>null,setItem(){}},console});vm.runInContext(fs.readFileSync('work/time-pact-turnbased/dist/combat-fx.js','utf8'),context);
const fx=new window.TimePactFX(),g={running:true,ended:false,now:0,p:[{board:[{id:1}]},{board:[{id:2},{id:3}]}],events:[{id:7,source:{owner:0,id:1},target:{owner:1,id:2},at:.2}],combatHits:[]};
test('pre-hit flight hides source without recording a hit',()=>{fx.before(g);g.now=.1;fx.frame(g,100);assert.equal(fx.sprites.size,1);assert.equal(nodes.get('unit1').style.visibility,'hidden');assert.equal(fx.impacts.length,0);});
test('flight tracks a changed target',()=>{fx.before(g);g.events[0].target.id=3;g.now=.15;fx.frame(g,150);assert.equal(fx.sprites.get(7).b.x,650);});
test('cancelled flight cleans up without impact',()=>{fx.before(g);g.events=[];fx.frame(g,200);assert.equal(fx.sprites.size,0);assert.equal(fx.impacts.length,0);assert.equal(nodes.get('unit1').style.visibility,'');});
test('actual hit draws damage and heavy impact once',()=>{fx.before(g);g.combatHits=[{id:8,source:{owner:0,id:1},target:{owner:1,id:2},damage:5}];fx.frame(g,250);fx.frame(g,260);assert.equal(fx.impacts.length,1);assert(draws.some(x=>x[0]==='fillText'&&x[1]==='−5'));assert(draws.some(x=>x[0]==='ellipse'));});
test('paused feedback freezes; new game clears sprites and cues',()=>{g.running=false;const t=fx.clock;fx.before(g);fx.frame(g,600);assert.equal(fx.clock,t);fx.before({...g,combatHits:[]});assert.equal(fx.impacts.length,0);assert.equal(fx.sprites.size,0);});
test('simple mode preserves damage numbers without flight or shake',()=>{fx.motion=false;fx.before(g);g.running=true;g.combatHits=[{id:9,source:{owner:0,id:1},target:{owner:1,id:2},damage:8}];fx.frame(g,700);assert.equal(fx.sprites.size,0);assert.equal(nodes.get('mat').style.transform,'');assert(draws.some(x=>x[0]==='fillText'&&x[1]==='−8'));});
test('controls toggle mute and save volume',()=>{nodes.get('fxSound').onclick();assert.equal(fx.sound,false);nodes.get('fxVolume').value=20;nodes.get('fxVolume').oninput();assert.equal(fx.volume,.2);});
console.log(checks+' combat feedback checks passed (simulated DOM, no visual/audio QA)');

const cues=[];fx.eventSound=e=>cues.push(e.type);g.feedbackEvents=[];g.feedbackSeq=0;fx.before(g);
test('spell damage sounds and renders once without a combat attack',()=>{g.feedbackEvents.push({id:1,type:'damage',power:3,target:{owner:1,id:'hero'},battle:false});g.feedbackSeq=1;fx.frame(g,800);fx.frame(g,810);assert.equal(cues.filter(x=>x==='damage').length,1);assert(draws.some(x=>x[0]==='fillText'&&x[1]==='−3'));});
test('dense chains coalesce cues and retain damage priority',()=>{for(const type of ['activate','activate','resolve','draw','place','banish','damage'])g.feedbackEvents.push({id:++g.feedbackSeq,type,power:1,target:{owner:1,id:'hero'},battle:true});const n=cues.length;fx.frame(g,820);assert(cues.slice(n).includes('damage'));assert(cues.length-n<=4);});
test('trigger prompt sounds once and does not repeat while waiting',()=>{g.triggerRequest={ids:[1]};const n=cues.length;fx.frame(g,830);fx.frame(g,840);assert.deepEqual(cues.slice(n),['prompt']);});
const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}});let voices=0;
const node=()=>({connect(){},disconnect(){},start(){voices++},stop(){},frequency:param(),gain:param()});
fx.audio={state:'running',currentTime:10,sampleRate:8000,createOscillator:node,createGain:node,createBuffer:(c,n)=>({getChannelData:()=>new Float32Array(n)}),createBufferSource:node,createBiquadFilter:node};fx.master=node();fx.sound=true;
test('WebAudio cues create voices, throttle repeated events and honor mute',()=>{for(const type of ['place','arrive','damage','heal','finish'])window.TimePactFX.prototype.eventSound.call(fx,{type,power:9,win:true});assert(voices>5);const n=voices;window.TimePactFX.prototype.eventSound.call(fx,{type:'place'});assert.equal(voices,n);fx.sound=false;window.TimePactFX.prototype.eventSound.call(fx,{type:'search'});assert.equal(voices,n);});

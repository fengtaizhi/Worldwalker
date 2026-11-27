const fs=require('node:fs'),vm=require('node:vm');
for(const mode of ['turnbased','current-realtime']){
 let harness=fs.readFileSync('work/time-pact-turnbased/ui-smoke.cjs','utf8').split("vm.runInContext('var originalDemoGame=game',context);")[0].replaceAll("'dist/","'work/time-pact-"+mode+"/dist/");
 harness+=`
 vm.runInContext("planning=null;game=new Game({bot:false,deckTypes:['time','beat']});game.running=true;game.turn=2;side=0;render();game.endTurn();render();",context);
 assert(vm.runInContext('!!planning&&!game.running&&game.turn===3',context));
 elements.get('planResume').onclick();assert(vm.runInContext('!planning&&game.running',context));vm.runInContext('render()',context);assert(vm.runInContext('!planning',context));
 vm.runInContext("game.active=0;var r=game.card(0,'reignite');r.state='grave';game.p[0].grave.push(r);for(const k of ['ember','echo','hell','amulet']){const u=game.card(0,k);game.p[0].hand.push(u);game.banish(u);}render();",context);
 assert(elements.get('handActions').innerHTML.includes('余火再燃②'));
 const source=vm.runInContext('r.id',context),ids=vm.runInContext('game.reigniteOptions(0,r.id).map(u=>u.id)',context);
 for(const id of ids)elements.get('handActions').onclick({target:{closest:()=>({dataset:{recycleSource:String(source),recyclePick:String(id)}})}});
 assert(elements.get('handActions').innerHTML.includes('已选 5/5'));
 elements.get('handActions').onclick({target:{closest:()=>({dataset:{recycleActivate:String(source)}})}});
 assert(vm.runInContext("game.effects.some(e=>e.code==='reignite2')",context));
 elements.get('editDeck0').onclick();assert(elements.get('deckCatalogue').innerHTML.includes('余火再燃'));assert(elements.get('deckCatalogue').innerHTML.includes('前线指挥中心'));
 console.log('PASS auto round planning/resume, five-card picker and activation, both new cards in editor');`;
 vm.runInNewContext(harness,{require,console,URL,Blob});
}

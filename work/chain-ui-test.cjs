const fs=require('node:fs'),vm=require('node:vm');
for(const mode of ['turnbased','current-realtime']){
 let harness=fs.readFileSync('work/time-pact-turnbased/ui-smoke.cjs','utf8').split("vm.runInContext('var originalDemoGame=game',context);")[0].replaceAll("'dist/","'work/time-pact-"+mode+"/dist/");
 if(mode==='current-realtime')harness+="elements.get('autoPauseEffects').checked=true;";
 harness+=`
 vm.runInContext("planning=null;game=new Game({bot:false,deckTypes:['beat','beat']});game.running=true;game.turn=2;side=0;render();game.play(0,game.p[0].hand.find(u=>u.key==='vanguard').id);game.tick(.05);render();",context);
 const scout=vm.runInContext("game.choices.find(c=>c.code==='vanguard1')",context);
 elements.get('triggerUse'+scout.id).checked=true;elements.get('triggerTarget'+scout.id).value=vm.runInContext('game.choiceOptions(game.choices.find(c=>c.id==='+scout.id+'))[0].value',context);
 elements.get('triggerConfirm').onclick();assert(elements.get('effectOrderDialog').open);assert(elements.get('orderOwner').textContent.includes('回合玩家优先'));assert(!elements.get('triggerDialog').open);
 elements.get('orderConfirm').onclick();assert(elements.get('triggerDialog').open);assert(elements.get('triggerPriority').textContent.includes('对方已经排好'));assert(elements.get('triggerCards').innerHTML.includes('持盾卫士'));
 const shield=vm.runInContext("game.choices.find(c=>c.code==='bulwark1')",context);elements.get('triggerUse'+shield.id).checked=true;elements.get('triggerTarget'+shield.id).value=shield.sourceId;
 elements.get('triggerConfirm').onclick();assert(elements.get('effectOrderDialog').open);assert(elements.get('orderResolution').textContent.indexOf('持盾卫士')<elements.get('orderResolution').textContent.indexOf('踏雪斥候'));
 elements.get('orderConfirm').onclick();assert(vm.runInContext('game.running&&!game.chainWindow',context));
 console.log('PASS UI: priority player chooses/orders, opponent responds/orders, global stack preview and resume');`;
 vm.runInNewContext(harness,{require,console,URL,Blob});
}

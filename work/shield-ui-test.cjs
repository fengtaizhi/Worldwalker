const fs=require('node:fs'),vm=require('node:vm');
for(const mode of ['turnbased','current-realtime']){
let harness=fs.readFileSync('work/time-pact-turnbased/ui-smoke.cjs','utf8').split("vm.runInContext('var originalDemoGame=game',context);")[0].replaceAll("'dist/","'work/time-pact-"+mode+"/dist/");
harness+=`
vm.runInContext("planning=null;game=new Game({bot:false,deckTypes:['beat','beat']});game.active=1;game.turn=2;game.running=true;side=0;var shield=game.p[0].hand.find(u=>u.key==='bulwark');previewKey=shield.key;previewId=shield.id;render();",context);
assert(elements.get('cardPreview').innerHTML.includes('data-shield-hand'));
assert(!elements.get('cardPreview').innerHTML.match(/data-shield-hand=\"[^\"]+\" disabled/));
elements.get('cardPreview').onclick({target:{closest:()=>({dataset:{shieldHand:vm.runInContext('shield.id',context)}})}});
assert(vm.runInContext("game.p[0].grave.some(u=>u.id===shield.id)&&game.effects.some(e=>e.code==='bulwark1')",context));
console.log('PASS shield direct preview button, opposing turn, hand discard and effect queue');`;
vm.runInNewContext(harness,{require,console,URL,Blob});
}

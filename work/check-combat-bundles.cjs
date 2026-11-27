const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const file of ['outputs/时契实时版.html','outputs/时契交替回合版.html']){
 const text=fs.readFileSync(file,'utf8');assert(!text.includes('src="combat-fx.js"'));assert(text.includes('class CombatFX'));assert(text.includes('id="fxVolume"'));
 const scripts=[...text.matchAll(/<script>([\s\S]*?)<\/script>/g)];assert.equal(scripts.length,3);for(const m of scripts)new vm.Script(m[1]);console.log('PASS standalone bundle syntax and feedback controls '+file);
}

const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const R=require('./relics.js'),C=require('../adventure/campaign.js'),Enemies=require('../adventure/enemies.js');R.installCampaign(C);
let checks=0;function eq(a,b,msg){assert.deepEqual(a,b,msg);checks++;}
for(const locale of ['','-en']){
const {Game,TacticalPlan}=require('../time-pact-simple-turnbased'+locale+'/dist/engine.js');R.install(Game);
function fresh(ids=[]){const g=new Game({bot:false,fixedOpening:false});g.campaignId='test';g.running=true;for(const p of g.p){p.hand=[];p.deck=[];p.grave=[];p.board.fill(null);}R.attach(g,ids);return g;}
function put(g,k='spark',owner=0,state='deploying'){const u=g.card(owner,k),d=g.c.cards[k];Object.assign(u,{state,hp:d.hp,maxHp:d.hp,atk:d.atk,readyAt:10});g.p[owner].board[g.p[owner].board.indexOf(null)]=u;return u;}
{
 const g=fresh(['ember']);let hp=g.p[1].hp;g.sendGrave(put(g));eq(g.p[1].hp,hp-1);g.sendGrave(put(g));eq(g.p[1].hp,hp-1);g.turn++;g.sendGrave(put(g,'spark',1));eq(g.p[1].hp,hp-1);g.sendGrave(put(g));eq(g.p[1].hp,hp-2);
}
{
 const g=fresh(['dream']);const hp=g.p[0].hp;g.damage(g.p[0],0);g.p[0].guardUntilTurn=2;g.damage(g.p[0],5);eq(g.p[0].hp,hp);g.p[0].guardUntilTurn=0;g.damage(g.p[0],5);eq(g.p[0].hp,hp-3);g.damage(g.p[0],5);eq(g.p[0].hp,hp-8);g.turn++;g.damage(g.p[0],1);eq(g.p[0].hp,hp-8);
}
{
 const g=fresh(['exile']);g.p[0].hp=20;const u=put(g);g.banish(u);eq(g.p[0].hp,22);g.banish(put(g));eq(g.p[0].hp,22);g.turn++;g.banish(put(g,'spark',1));eq(g.p[0].hp,22);g.banish(put(g));eq(g.p[0].hp,24);
}
{
 const g=fresh(['return']);g.p[0].deck.push(g.card(0,'spark'),g.card(0,'spark'));g.bounce(put(g,'spark',0,'ready'));eq(g.p[0].hand.length,2);g.bounce(put(g,'spark',0,'ready'));eq(g.p[0].hand.length,3);eq(g.p[0].deck.length,1);g.turn++;g.bounce(put(g,'spark',0,'ready'));eq(g.p[0].deck.length,0);
}
{
 const g=fresh(['banner']);let u=put(g);const hp=u.hp;g.resolve(u);eq(u.hp,hp+2);let v=put(g);g.resolve(v);eq(v.hp,hp);g.bounce(u);eq(u.hp,hp);g.active=1;g.turn++;v=put(g);g.resolve(v);eq(v.hp,hp);
}
{
 const g=fresh(['sketch']);const u=g.card(0,'pulse');g.p[0].hand.push(u);eq(g.play(0,u.id),true);eq(g.remaining(u),g.c.cards.pulse.deploy-1);const v=g.card(0,'pulse');g.p[0].hand.push(v);g.play(0,v.id);eq(g.remaining(v),g.c.cards.pulse.deploy);
}
{
 const g=fresh(['clock']);eq(g.turnEndsAt,g.c.turnSeconds+2);g.endTurn();eq(g.turnEndsAt,g.c.turnSeconds);g.endTurn();eq(g.turnEndsAt,g.c.turnSeconds+2);eq(g.c.matchSeconds,180);
}
{
 const g=fresh(['ember']);delete g.campaignId;g.sendGrave(put(g));eq(g.p[1].hp,30,'duel must not receive relic bonuses');
}
{
 const g=fresh(['sketch']),u=g.card(0,'pulse');g.p[0].hand.push(u);const plan=new TacticalPlan(g);eq(plan.add('play',[0,u.id]),true);eq(g.relicUsed.sketch,undefined,'preview must not spend live relic');eq(plan.preview.relicUsed.sketch,1);plan.undo();eq(plan.preview.relicUsed.sketch,undefined);plan.add('play',[0,u.id]);eq(plan.commit().ok,true);eq(g.remaining(u),g.c.cards.pulse.deploy-1);eq(g.relicUsed.sketch,1);
}
}
let r=C.create(42);eq(r.relics,['core']);C.enter(r,r.frontier[0]);C.result(r,true,20);eq(r.hp,23);C.claim(r,0);eq(r.phase,'relic');eq(r.relicOffer.length,3);const offer=[...r.relicOffer];r=JSON.parse(JSON.stringify(r));eq(r.relicOffer,offer);C.claimRelic(r,offer[0]);eq(r.phase,'map');eq(r.relics.length,2);assert.throws(()=>C.claimRelic(r,offer[1]));checks++;
r.phase='shop';r.current=r.nodes.find(n=>n.type==='shop')?.id||r.nodes[1].id;r.gold=100;const stock=C.relicStock(r);eq(C.relicStock(r),stock);const id=stock[0].id;C.buyRelic(r,id);eq(r.gold,40);assert.throws(()=>C.buyRelic(r,id));checks++;eq(r.relics.filter(k=>k===id).length,1);
let old=C.create(7);delete old.relics;R.migrate(old);R.migrate(old);eq(old.relics,['core']);
// Legal full routes, no duplicate relics, deterministic rewards and transitions.
for(let seed=1;seed<=50;seed++){let a=C.create(seed),steps=0;while(!['won','lost'].includes(a.phase)&&steps++<80){if(a.phase==='map')C.enter(a,a.frontier[0]);else if(a.phase==='battle')C.result(a,true,a.hp-1);else if(a.phase==='reward')C.claim(a,0);else if(a.phase==='relic')C.claimRelic(a,a.relicOffer[0]);else if(a.phase==='rest')C.rest(a);else if(a.phase==='camp')C.edit(a,a.deck,a.collection);else if(a.phase==='chest')C.chest(a);else if(a.phase==='shop'){C.relicStock(a);C.complete(a);}a=JSON.parse(JSON.stringify(a));}eq(a.phase,'won');eq(a.relics.length,new Set(a.relics).size);assert(a.hp<=a.maxHp);}
// Compile every nested generated page without executing browser UI.
function extract(h,key){const i=h.indexOf(key)+key.length;const s=h.slice(i);let quote=false,escape=false,depth=0,end=0;for(;end<s.length;end++){const c=s[end];if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c==='"')quote=false;}else{if(c==='"'){quote=true;if(end===0)depth=1;}else if(c==='{')depth++;else if(c==='}')depth--;if(depth===0&&end>0)break;}if(end>0&&s[0]==='"'&&!quote)break;}return JSON.parse(s.slice(0,end+1));}
const html=fs.readFileSync('outputs/行走异度-电脑开发版.html','utf8');
const main=extract(html,'const MAIN_HTML='),campaign=extract(html,'const CAMPAIGN_HTML='),battle=extract(campaign,'const BATTLE_HTML=');
const pages=[html,main,campaign,battle,...Object.values(extract(main,'const LOCALIZED_PAGES=')),...Object.values(extract(battle,'const LOCALIZED_PAGES='))];for(const h of pages)for(const [,s] of h.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)){new vm.Script(s);checks++;}
for(const h of Object.values(extract(main,'const LOCALIZED_PAGES='))){assert(h.includes('tutorialSteps.push'));assert(h.includes('data-deck-preview'));assert(h.includes('Visual selection is presentation only'));checks+=3;const s=[...h.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].find(x=>x[1].includes('const CARDS='))[1],ctx={module:{exports:{}},console};vm.runInNewContext(s,ctx);const c=ctx.module.exports.config();eq(c.turnSeconds,30);eq(c.matchSeconds,300);eq(c.cards.breaker.deploy,25);}
console.log('PASS',checks,'assertions / compiled scripts; 50 complete reward routes.');

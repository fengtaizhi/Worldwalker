(function(root){
'use strict';
const CARDS={
 scout:{name:'刻时斥候',type:'monster',time:4,atk:2,hp:2,icon:'◇',text:'快速部署的基础怪物。'},
 sentinel:{name:'砂钟守卫',type:'monster',time:9,atk:2,hp:5,icon:'♜',text:'以更长的部署时间换取生存能力。'},
 brute:{name:'裂隙猎手',type:'monster',time:14,atk:4,hp:3,icon:'⋈',text:'高攻击力，适合在守卫之后部署。'},
 imp:{name:'引燃小鬼',type:'monster',time:5,atk:1,hp:1,icon:'♧',text:'部署完成：生成一张余烬刻印（加速 3 秒）。'},
 martyr:{name:'献祭魔',type:'monster',time:6,atk:2,hp:3,icon:'♟',text:'已部署时可牺牲自己：对敌方角色造成 2 点伤害。'},
 demon:{name:'终焉魔神',type:'monster',time:35,atk:6,hp:6,icon:'♛',text:'需要提前安排的终结者。部署完成：对敌方角色造成 3 点伤害。'},
 haste:{name:'余烬刻印',type:'spell',time:1,target:'ownPending',effect:'haste',icon:'»',text:'部署完成：使选定的己方部署中卡牌加速 3 秒。'},
 delay:{name:'回响刻印',type:'spell',time:1,target:'pending',effect:'delay',icon:'«',text:'部署完成：使任意一张部署中的卡牌延迟 5 秒。'},
 bolt:{name:'失落狱火',type:'spell',time:11,effect:'bolt',icon:'♨',text:'部署完成：对敌方角色造成 4 点伤害。'},
 heal:{name:'回溯微光',type:'spell',time:5,effect:'heal',icon:'✧',text:'部署完成：恢复己方 4 点生命，最多 30 点。'},
 furnace:{name:'焚炉引擎',type:'engine',time:10,icon:'⚙',text:'持续法术。己方怪物进入墓地时，对敌方角色造成 1 点伤害。场上限一张。'},
 ward:{name:'瞬时屏障',type:'response',time:0,icon:'⬡',text:'仅在响应攻击时使用：取消这次攻击，攻击次数仍消耗。无需场地格。'}
};
class Game{
 constructor(random=Math.random){this.random=random;this.reset();}
 reset(){this.id=0;this.active=0;this.turn=1;this.time=60;this.paused=true;this.winner=null;this.response=null;this.log=[];
 this.players=[0,1].map(()=>({hp:30,hand:[],board:Array(7).fill(null),grave:[],exile:[],fatigue:0,deck:[]}));
 this.players.forEach((p,i)=>{p.deck=Object.keys(CARDS).flatMap(k=>[k,k]).concat(['scout','sentinel','imp','haste','delay','bolt']);
 ['imp','scout','haste','delay','ward'].forEach(k=>{p.deck.splice(p.deck.indexOf(k),1);p.hand.push(this.make(k));});
 for(let j=p.deck.length-1;j>0;j--){let k=Math.floor(this.random()*(j+1));[p.deck[j],p.deck[k]]=[p.deck[k],p.deck[j]];}});
 this.note('新对局：青方先手。点击开始，或在暂停状态逐秒推进。');}
 make(key,token=false){return {id:++this.id,key,token,remaining:CARDS[key].time,ready:false,atk:CARDS[key].atk||0,hp:CARDS[key].hp||0,born:0,attacked:false};}
 note(s){this.log.unshift(`第 ${this.turn} 回合 · ${s}`);this.log=this.log.slice(0,160);}
 name(i){return i===0?'青方':'绯方';}
 locate(id){for(let p=0;p<2;p++){let slot=this.players[p].board.findIndex(c=>c&&c.id===id);if(slot>=0)return {p,slot,card:this.players[p].board[slot]};}return null;}
 validTarget(key,id,owner=this.active){let t=this.locate(id);return !!t&&!t.card.ready&&(CARDS[key].target==='pending'||t.p===owner);}
 canPlay(id){let p=this.players[this.active],c=p.hand.find(c=>c.id===id);return !!c&&this.winner===null&&!this.response&&CARDS[c.key].type!=='response'&&p.board.includes(null)&&!(c.key==='furnace'&&p.board.some(c=>c&&c.key==='furnace'));}
 play(id,target=null,slot=null){if(!this.canPlay(id))return false;let p=this.players[this.active],i=p.hand.findIndex(c=>c.id===id),c=p.hand[i];if(CARDS[c.key].target&&!this.validTarget(c.key,target))return false;
 if(slot!==null&&(!Number.isInteger(slot)||slot<0||slot>6||p.board[slot]!==null))return false;
 p.hand.splice(i,1);c.target=target;p.board[slot===null?p.board.indexOf(null):slot]=c;this.note(`${this.name(this.active)}放置「${CARDS[c.key].name}」，部署 ${c.remaining} 秒。`);return true;}
 draw(owner){let p=this.players[owner];if(!p.deck.length){p.hp-=++p.fatigue;this.note(`${this.name(owner)}承受 ${p.fatigue} 点疲劳伤害。`);this.checkWin();return;}
 let c=this.make(p.deck.shift());if(p.hand.length>=10){p.grave.push(c);this.note('手牌已满，抽到的卡牌进入墓地。');}else p.hand.push(c);}
 remove(id,exile=false){let t=this.locate(id);if(!t)return;let c=t.card,p=this.players[t.p];p.board[t.slot]=null;let ban=exile||c.token;(ban?p.exile:p.grave).push(c);
 if(!ban&&CARDS[c.key].type==='monster'){let n=p.board.filter(c=>c&&c.key==='furnace'&&c.ready).length;this.players[1-t.p].hp-=n;if(n)this.note(`焚炉引擎触发，造成 ${n} 点伤害。`);}}
 resolve(){let loops=0;while(this.winner===null&&loops++<30){let c=this.players[this.active].board.find(c=>c&&!c.ready&&c.remaining<=0);if(!c)break;let d=CARDS[c.key],owner=this.active,p=this.players[owner];c.ready=true;c.born=this.turn;this.note(`「${d.name}」部署完成。`);
 if(c.key==='imp'){let token=this.make('haste',true);if(p.hand.length<10)p.hand.push(token);else p.exile.push(token);}
 if(c.key==='demon')this.players[1-owner].hp-=3;
 if(d.type==='spell'){
 let t=this.locate(c.target);
 if(d.effect==='haste'||d.effect==='delay'){if(t&&!t.card.ready){t.card.remaining=Math.max(0,t.card.remaining+(d.effect==='haste'?-3:5));this.note(`「${CARDS[t.card.key].name}」剩余部署 ${t.card.remaining.toFixed(1)} 秒。`);}else this.note('目标已失效，法术未改变任何卡牌。');}
 if(d.effect==='bolt')this.players[1-owner].hp-=4;
 if(d.effect==='heal')p.hp=Math.min(30,p.hp+4);
 this.remove(c.id);
 }
 this.checkWin();}}
 tick(dt,force=false){if(this.winner!==null||this.response||(!force&&this.paused))return;dt=Math.max(0,Math.min(dt,this.time));this.time=Math.max(0,this.time-dt);
 this.players[this.active].board.forEach(c=>{if(c&&!c.ready)c.remaining=Math.max(0,c.remaining-dt);});this.resolve();if(this.time<=0&&this.winner===null)this.endTurn();}
 endTurn(){if(this.winner!==null||this.response)return false;let p=this.players[this.active];for(let c of [...p.board])if(c&&!c.ready){this.note(`「${CARDS[c.key].name}」未完成部署，被除外。`);this.remove(c.id,true);}
 this.active=1-this.active;this.turn++;this.time=60;this.players[this.active].board.forEach(c=>{if(c)c.attacked=false;});this.draw(this.active);this.note(`${this.name(this.active)}回合开始。`);return true;}
 canAttack(id){let t=this.locate(id);return !!t&&t.p===this.active&&t.card.ready&&CARDS[t.card.key].type==='monster'&&t.card.born<this.turn&&!t.card.attacked&&this.winner===null&&!this.response;}
 attack(id,target=null){if(!this.canAttack(id))return false;let blockers=this.players[1-this.active].board.filter(c=>c&&c.ready&&CARDS[c.key].type==='monster');let t=this.locate(target);if(blockers.length&&(!t||t.p===this.active||!blockers.includes(t.card)))return false;if(!blockers.length&&target!==null)return false;
 this.locate(id).card.attacked=true;this.response={attacker:id,target,defender:1-this.active};this.note(`${this.name(this.active)}宣告攻击，等待对方响应。`);return true;}
 respond(wardId=null){if(!this.response||this.winner!==null)return false;let r=this.response,p=this.players[r.defender];if(wardId!==null){let i=p.hand.findIndex(c=>c.id===wardId&&c.key==='ward');if(i<0)return false;p.grave.push(p.hand.splice(i,1)[0]);this.response=null;this.note('瞬时屏障取消攻击。');return true;}
 this.response=null;let a=this.locate(r.attacker),t=this.locate(r.target);if(a){if(r.target===null){p.hp-=a.card.atk;this.note(`角色受到 ${a.card.atk} 点伤害。`);}else if(t){a.card.hp-=t.card.atk;t.card.hp-=a.card.atk;let deaths=[a,t].filter(x=>x.card.hp<=0).map(x=>x.card.id);deaths.forEach(id=>this.remove(id));this.note('双方怪物同时造成战斗伤害。');}}
 this.checkWin();return true;}
 sacrifice(id){let t=this.locate(id);if(!t||t.p!==this.active||!t.card.ready||t.card.key!=='martyr'||this.response||this.winner!==null)return false;this.remove(id);this.players[1-this.active].hp-=2;this.note('献祭魔被牺牲，造成 2 点伤害。');this.checkWin();return true;}
 checkWin(){let dead=this.players.map(p=>p.hp<=0);if(dead.some(Boolean)){this.winner=dead.every(Boolean)?'draw':(dead[0]?1:0);this.paused=true;this.note(this.winner==='draw'?'双方同时倒下，平局。':`${this.name(this.winner)}获胜！`);}}
}
root.TimePact={Game,CARDS};if(typeof module!=='undefined')module.exports={Game,CARDS};
})(typeof window!=='undefined'?window:globalThis);

from pathlib import Path
p=Path('work/time-pact-realtime')
f=p/'dist/engine.js'
s=f.read_text(encoding='utf-8')
s=s.replace("const SCHEMA=[", "const SCHEMA=[\n ['turnSeconds','每回合时长（秒）',20,2,120,1,'回合'],['startingPlayer','首回合玩家（0 我方 / 1 对手）',0,0,1,1,'回合'],")
s=s.replace('this.now=0;this.acc=0;', 'this.now=0;this.acc=0;this.turn=1;this.active=this.c.startingPlayer;this.turnEndsAt=this.c.turnSeconds;this.exiled=[];')
s=s.replace('burnedDraws:[0,0]', 'burnedDraws:[0,0],exiled:[0,0]')
start=s.index(' finish(){')
end=s.index(' tick(dt)',start)
s=s[:start]+''' finish(checkTime=true){if(this.p.some(p=>p.hp<=0)||(checkTime&&this.now>=this.c.matchSeconds-1e-8)){this.ended=true;this.running=false;const [a,b]=this.p;this.result=a.hp<=0&&b.hp<=0?'平局':a.hp<=0?'对手获胜':b.hp<=0?'我方获胜':a.hp===b.hp?'时间到 · 平局':a.hp>b.hp?'时间到 · 我方获胜':'时间到 · 对手获胜';this.log(this.result);}}
 endTurn(){const counts=[0,0];for(const p of this.p)for(let i=0;i<p.board.length;i++){const u=p.board[i];if(u?.state==='deploying'){this.exiled.push({id:u.id,key:u.key,owner:p.owner,turn:this.turn,time:this.now});counts[p.owner]++;this.metrics.exiled[p.owner]++;p.board[i]=null;this.log(p.name+'「'+this.c.cards[u.key].name+'」未完成部署 → 除外');}}this.clean();this.log('第 '+this.turn+' 回合结束 · 双方除外 '+counts.join(' / ')+' 张');this.turn++;this.active=1-this.active;this.turnEndsAt+=this.c.turnSeconds;this.log('第 '+this.turn+' 回合 · '+this.p[this.active].name+'优先结算');}
 step(){this.now=+(this.now+0.05).toFixed(6);for(const p of this.p){for(const t of [p,...p.board.filter(Boolean)])if(t.shieldUntil<=this.now)t.shield=0;if(this.now+1e-8>=p.nextDraw){this.draw(p.owner);p.nextDraw+=this.c.drawInterval;}}
 // Resolve one event at a time. Equal simulation timestamps use active-player priority.
 // Rebuild after each event so interrupts, deaths, haste and delays affect the queue.
 while(!this.ended){const queue=[...this.p.flatMap(p=>p.board).filter(u=>u?.state==='deploying'&&u.readyAt<=this.now+1e-8).map(u=>({type:'deploy',at:u.readyAt,owner:u.owner,id:u.id,u})),...this.events.filter(e=>e.at<=this.now+1e-8).map(e=>({type:'attack',at:e.at,owner:e.source.owner,id:e.id,e}))];
 queue.sort((a,b)=>(Math.ceil((a.at-1e-8)*20)-Math.ceil((b.at-1e-8)*20))||Number(b.owner===this.active)-Number(a.owner===this.active)||a.id-b.id);const next=queue[0];if(!next)break;
 if(next.type==='deploy')this.resolve(next.u);else {const e=next.e;this.events=this.events.filter(x=>x.id!==e.id);const source=this.get(e.source),target=this.get(e.target);if(source&&target){this.damage(target,this.c.cards[source.key].atk);if(this.c.retaliation&&target.key)this.damage(source,this.c.cards[target.key].atk);this.metrics.hits[source.owner]++;this.log(this.p[source.owner].name+'「'+this.c.cards[source.key].name+'」攻击命中');}}
 this.clean();this.finish(false);}
 if(this.ended)return;
 for(const p of this.p)for(const u of p.board.filter(Boolean))if(u.state==='ready'&&u.kind==='unit'&&u.charges===0&&u.rechargeAt<=this.now+1e-8)u.charges=this.c.attacksPerRecharge;
 // Exact-deadline effects resolve before both players' unfinished deployments are exiled.
 if(this.now>=this.turnEndsAt-1e-8)this.endTurn();this.finish();if(!this.ended&&this.c.bot&&this.now>=this.p[1].nextBot){this.p[1].nextBot=this.now+this.c.botInterval;this.bot(1);}}
''' +s[end:]
s=s.replace("version:'realtime-1'", "version:'realtime-turns-2',turn:this.turn,active:this.active,turnEndsAt:this.turnEndsAt,exiled:this.exiled")
f.write_text(s,encoding='utf-8')
f=p/'dist/index.html';s=f.read_text(encoding='utf-8').replace('PROTOTYPE 02','PROTOTYPE 03 / TURN PRIORITY')
s=s.replace('<div class="side"><div class="sidehead">','<div class="turnbar"><strong id="turnInfo"></strong><span id="turnWarning"></span></div><details class="exile"><summary id="exileSummary">除外区</summary><div id="exileList"></div></details>\n<div class="side"><div class="sidehead">',1)
s=s.replace('这是一个双方同时行动的实时原型。','这是一个双方同时行动、回合优先权交替的实时原型。每回合默认 20 秒，回合到时自动切换，双方尚未完成部署的牌全部除外；已完成部署的单位和攻击预告保留。')
s=s.replace('同一时刻先按卡牌编号结算部署和法术，再同时结算攻击。单位死亡后移除。','同一时刻的部署、法术和攻击统一排序：当前回合玩家先处理，同一方按事件编号处理。每个效果之后立即清理死亡并判断胜负。恰好在回合截止时完成的效果先结算，再除外双方未完成的部署。单位死亡后移除。')
f.write_text(s,encoding='utf-8')
f=p/'dist/app.js';s=f.read_text(encoding='utf-8')
s=s.replace("const refs=targetRefs();", "const refs=targetRefs();$('turnInfo').textContent='第 '+game.turn+' 回合 · '+game.p[game.active].name+'优先 · 剩余 '+seconds(game.turnEndsAt-game.now);const atRisk=game.p.flatMap(p=>p.board).filter(u=>u?.state==='deploying'&&u.readyAt>game.turnEndsAt+1e-8).length;$('turnWarning').textContent=atRisk?'⚠ '+atRisk+' 张牌按当前进度将被除外':'回合结束：双方未完成部署的牌全部除外';$('exileSummary').textContent='除外区 · 我方 '+game.metrics.exiled[0]+' / 对手 '+game.metrics.exiled[1];$('exileList').textContent=game.exiled.length?game.exiled.map(u=>'第 '+u.turn+' 回合 · '+game.p[u.owner].name+' '+game.c.cards[u.key].name).join('　｜　'):'暂无除外卡牌';")
s=s.replace("pending?'部署 '+seconds(u.readyAt-game.now)", "pending?(u.readyAt>game.turnEndsAt+1e-8?'⚠ 将除外 · ':'部署 ')+seconds(u.readyAt-game.now)")
f.write_text(s,encoding='utf-8')
f=p/'dist/style.css';s=f.read_text(encoding='utf-8')+'\n.turnbar{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;background:#2c3531;border:1px solid #817452;border-radius:8px;padding:10px 13px;color:var(--gold);font-size:13px}.turnbar span{font-size:11px}.exile{margin:4px 0 10px}.exile div{font-size:11px;color:var(--muted);max-height:90px;overflow:auto}';f.write_text(s,encoding='utf-8')
f=p/'README.md';s=f.read_text(encoding='utf-8').replace('实时连段实验室 v1','实时连段实验室 v2 · 回合优先权')
s=s.replace('- 双方同时行动；','- 回合默认 20 秒，自动交替，首回合玩家可设置。每次回合结束，双方所有未部署完成的单位牌和法术牌全部除外，已完成单位与攻击预告保留。恰好截止时到期的效果先结算，再除外剩余部署。除外区与导出记录保留卡牌明细。\n- 双方同时行动；')
s=s.replace('下一个 0.05 秒模拟步结算','同一模拟步重新排序后结算')
s=s.replace('- 同一模拟步先到期护盾/补牌，再按卡牌 id 结算到期部署和法术，清理死亡，再恢复攻击次数，最后同时结算到期攻击。边界时序精度 0.05 秒。','- 同一模拟步先处理到期护盾和补牌。部署、法术、攻击进入统一队列，先按到期时间（0.05 秒精度），同时间当前回合玩家优先，同一方按事件 id 排序。每个效果后立即清理死亡并判断生命胜负，重新检查队列，因此先手击杀或打断可取消后手效果。然后恢复攻击次数、处理回合结束除外与优先权交替，最后判断对局超时。')
s=s.replace('生命为零立即在该模拟步结束判负','生命为零立即在该效果结束判负').replace('开放对局时长、','开放回合时长、首回合玩家、对局时长、').replace('15 组规则测试','回合优先权、双边除外和原有规则测试').replace('满手跳过次数和事件日志','满手跳过次数、除外记录、当前回合及事件日志')
s+='\n无回合实时版另外保存在 outputs/无回合实时版归档，方便与本版比较。\n'
f.write_text(s,encoding='utf-8')

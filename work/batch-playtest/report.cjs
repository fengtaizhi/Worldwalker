const { counters } = require('./telemetry.cjs');
const { observedTheme, themes } = require('./draft.cjs');

function collect(CARDS) {
  const policies = new Map(), encounters = new Map(), cards = new Map(), combos = new Map(), offers = new Map(), draftStats = new Map();
  const metrics = Object.keys(counters());
  function get(map, keys, fields) {
    const key = JSON.stringify(keys);
    if (!map.has(key)) map.set(key, fields());
    return map.get(key);
  }
  const tag = key => CARDS[key]?.short || key;
  const draft = policy => get(draftStats, [policy], () => ({
    policy, rewards: 0, weavePacks: 0, bossBattles: 0, bossWins: 0, deckSize: 0,
    weave: 0, ember: 0, snowline: 0, shadow: 0, neutral: 0,
    emberCombos: 0, snowlineCombos: 0, shadowCombos: 0
  }));
  return {
    add(data) {
      const battleResults = new Map(data.battles.map(b => [b.battleId, b.result]));
      for (const r of data.runs) {
        const x = get(policies, [r.policy], () => ({ policy: r.policy, runs: 0, clears: 0, reachedBoss: 0, battles: 0, battleWins: 0, averageClearHp: 0 }));
        x.runs++;
        x.battles += r.battles;
        x.battleWins += r.wins;
        x.reachedBoss += Number(r.reachedBoss);
        if (r.outcome === 'won') {
          x.clears++;
          x.averageClearHp += r.hp;
        }
      }
      for (const r of data.battles) {
        if (r.stage === 'boss') {
          const d = draft(r.policy);
          d.bossBattles++;
          d.bossWins += Number(r.result === 'win');
          d.deckSize += r.deckSize;
          for (const [name, copies] of Object.entries(r.deckFactions)) d[name] += copies;
        }
        const x = get(encounters, [r.policy, r.faction, r.stage, r.encounter], () => ({
          policy: r.policy, faction: r.faction, stage: r.stage, encounter: r.encounter, attempts: 0,
          wins: 0, draws: 0, timeout: 0, averageSeconds: 0, averageHpChange: 0
        }));
        x.attempts++;
        x.wins += Number(r.result === 'win');
        x.draws += Number(r.result === 'draw');
        x.timeout += Number(r.finish === 'timeout');
        x.averageSeconds += r.seconds;
        x.averageHpChange += r.hpEnd - r.hpStart;
      }
      for (const r of data.cards) {
        for (const stage of ['all', r.stage]) {
          const x = get(cards, [r.policy, r.side, r.card, stage], () => ({
            policy: r.policy, side: r.side, card: r.card, name: tag(r.card), stage, ...counters(),
            inDeckBattles: 0, inDeckWins: 0, seenBattles: 0, seenWins: 0, playedBattles: 0, playedWins: 0,
            deckUnseenBattles: 0, deckUnseenWins: 0
          }));
          const win = Number(battleResults.get(r.battleId) === (r.side === 0 ? 'win' : 'loss'));
          for (const key of metrics) x[key] += r[key];
          const seen = r.opening + r.draws + r.searched + r.recovered + r.generated > 0;
          if (r.copies) {
            x.inDeckBattles++;
            x.inDeckWins += win;
            if (!seen) {
              x.deckUnseenBattles++;
              x.deckUnseenWins += win;
            }
          }
          if (seen) {
            x.seenBattles++;
            x.seenWins += win;
          }
          if (r.plays) {
            x.playedBattles++;
            x.playedWins += win;
          }
        }
      }
      for (const r of data.combos) {
        const theme = r.side === 0 && observedTheme(r.source, r.target, r.type);
        if (theme) draft(r.policy)[theme + 'Combos'] += r.count;
        const x = get(combos, [r.policy, r.side, r.source, r.target, r.type], () => ({
          policy: r.policy, side: r.side, source: r.source, sourceName: tag(r.source),
          target: r.target, targetName: tag(r.target), type: r.type, count: 0, battles: 0, wins: 0
        }));
        x.count += r.count;
        x.battles++;
        x.wins += Number(battleResults.get(r.battleId) === (r.side === 0 ? 'win' : 'loss'));
      }
      for (const r of data.choices) {
        if (r.kind !== 'reward' && r.kind !== 'shop') continue;
        if (r.kind === 'reward') {
          const d = draft(r.policy);
          d.rewards++;
          d.weavePacks += Number(r.selected.index % 3 === 2);
        }
        const available = r.kind === 'reward' ? r.offered : r.offered.packs;
        const selected = r.kind === 'reward' ? [r.selected] : r.selected;
        const acquired = selected.flatMap(x => x.cards || []);
        for (const key of new Set(available.flatMap(p => p.cards))) {
          const x = get(offers, [r.policy, r.kind, key], () => ({ policy: r.policy, kind: r.kind, card: key, name: tag(key),
            offered: 0, selected: 0, copiesAcquired: 0 }));
          const picked = acquired.filter(k => k === key).length;
          x.offered++;
          x.selected += Number(picked > 0);
          x.copiesAcquired += picked;
        }
      }
    },
    finish(info) {
      const ratio = (a, b) => b ? a / b : null;
      const summary = {
        info,
        policies: [...policies.values()].map(x => ({ ...x, clearRate: ratio(x.clears, x.runs),
          reachRate: ratio(x.reachedBoss, x.runs), battleWinRate: ratio(x.battleWins, x.battles), averageClearHp: ratio(x.averageClearHp, x.clears) })),
        encounters: [...encounters.values()].map(x => ({ ...x, winRate: ratio(x.wins, x.attempts),
          averageSeconds: ratio(x.averageSeconds, x.attempts), averageHpChange: ratio(x.averageHpChange, x.attempts) })),
        cards: [...cards.values()].map(x => ({ ...x, inDeckWinRate: ratio(x.inDeckWins, x.inDeckBattles),
          seenWinRate: ratio(x.seenWins, x.seenBattles), playedWinRate: ratio(x.playedWins, x.playedBattles),
          deckUnseenWinRate: ratio(x.deckUnseenWins, x.deckUnseenBattles), deployedPerPlay: ratio(x.deployed, x.plays) })),
        combos: [...combos.values()].map(x => ({ ...x, winRate: ratio(x.wins, x.battles) })),
        offers: [...offers.values()].map(x => ({ ...x, selectionRate: ratio(x.selected, x.offered) })),
        drafts: [...draftStats.values()].map(x => ({
          ...x,
          weavePackRate: ratio(x.weavePacks, x.rewards),
          bossWinRate: ratio(x.bossWins, x.bossBattles),
          ...Object.fromEntries(['deckSize', 'weave', ...Object.keys(themes), 'neutral'].map(key =>
            [key, ratio(x[key], x.bossBattles)]))
        }))
      };
      return { summary, html: reportHTML(summary) };
    }
  };
}

function reportHTML(summary) {
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>行走异度 · 第一章对战报告</title><style>
*{box-sizing:border-box}body{margin:0;background:#131d20;color:#f1e7d2;font:15px/1.5 system-ui,sans-serif}
main{max-width:1350px;margin:auto;padding:28px 24px}h1,h2{line-height:1.2}h2{margin-top:34px}
p,small{color:#b9c6c1}label{display:inline-grid;gap:5px;margin:0 14px 12px 0}select,input{font:inherit;color:#f1e7d2;background:#223435;border:1px solid #5d7772;padding:7px;border-radius:4px}
.scroll{overflow:auto;border:1px solid #405452;border-radius:6px;margin:10px 0 22px}table{border-collapse:collapse;width:100%;white-space:nowrap}
th,td{padding:8px 12px;text-align:right;border-bottom:1px solid #405452}th{background:#263a39}td:first-child,th:first-child{text-align:left}td:nth-child(even):not(.heat){background:#19272a}
th button{border:0;background:transparent;color:inherit;font:inherit;cursor:pointer;padding:0}th button:hover{text-decoration:underline}
.hint{max-width:1000px}.heat{font-variant-numeric:tabular-nums}.empty{text-align:left}
</style><main><h1>行走异度 · 第一章对战报告</h1><p id="config"></p>
<div id="overview"></div>
<h2>构筑对比</h2><p>牌组列为进入首领战时的平均张数。配合列统计整章中实际观测到的指定流派卡之间的互动次数。</p><div id="drafts"></div>
<h2>遭遇战</h2><div id="encounters"></div>
<h2>单卡热力表</h2>
<p class="hint">胜率括号内是对局样本数，少于 10 局的格子降色。见牌包含起手、抽牌、检索、回收和生成。打出指从手牌部署。胜率受对手、路线、抽牌与操作影响，仅用于找值得复测的卡。</p>
<label>策略<select id="policy"></select></label><label>阵营<select id="side"><option value="0">我方</option><option value="1">敌方</option></select></label>
<label>场次<select id="stage"><option value="all">全部</option><option value="battle">普通战</option><option value="elite">精英战</option><option value="boss">首领战</option></select></label>
<label>搜索卡名或 ID<input id="query" type="search"></label><div id="cards"></div>
<h2>卡牌配合</h2><p class="hint">只计规则引擎中观测到的同侧交互，例如减时、强化、回收和触发其他卡牌效果。效果抽到哪张牌也可查看，属于随机结果。</p>
<label>类型<select id="type"><option value="all">全部</option></select></label><div id="combos"></div>
<h2>选牌</h2><p>按出现过这张卡的奖励或商店次数计算。选中整组计一次，取得张数单列。</p><div id="offers"></div>
<p>详细数据在同目录的 runs.csv、battles.csv、cards.csv、combos.csv、choices.csv。</p></main>
<script>
const data=${JSON.stringify(summary).replaceAll('<','\\u003c')};
const names={baseline:'原战斗 AI · 固定选择',smart:'原选牌 · 魔网为主',mixed:'跨势力混搭',ember:'烬契 · 送墓与除外',snowline:'雪线 · 回手与轮换',shadow:'树影 · 术式与延时',battle:'普通战',elite:'精英战',boss:'首领战',time:'烬契',beat:'雪线',spellcontrol:'树影',
 deployment_haste:'部署减时',buff:'强化或加快攻击',recovered:'回收',returned:'回手',triggers:'触发另一张牌',draws:'抽到',searched:'检索到',generated:'生成',sentToGrave:'送墓',exiled:'除外'};
const $=id=>document.getElementById(id);
const label=x=>names[x]||x;
const pct=v=>v==null?'—':(v*100).toFixed(1)+'%';
const fixed=v=>v==null?'—':v.toFixed(1);
const column=(title,key,fmt)=>({title,key,fmt});
const heat=(title,key,n)=>({title,key,n,fmt:(v,r)=>v==null?'—':pct(v)+' ('+r[n]+')'});
const sorts={overview:['policy',1],drafts:['bossBattles',-1],encounters:['attempts',-1],cards:['inDeckBattles',-1],combos:['count',-1],offers:['selected',-1]};
function table(id,rows,cols){
 const [key,dir]=sorts[id];
 const ordered=[...rows].sort((a,b)=>(a[key]==null)-(b[key]==null)||dir*(typeof a[key]==='string'?a[key].localeCompare(b[key]):(a[key]??0)-(b[key]??0)));
 const shell=document.createElement('div'),t=document.createElement('table'),top=t.createTHead().insertRow(),body=t.createTBody();
 shell.className='scroll';shell.append(t);
 for(const c of cols){
  const th=document.createElement('th'),button=document.createElement('button');button.textContent=c.title+(c.key===key?(dir<0?' ↓':' ↑'):'');
  button.onclick=()=>{sorts[id]=[c.key,c.key===key?-dir:-1];render();};th.append(button);top.append(th);
 }
 if(!ordered.length){const td=body.insertRow().insertCell();td.colSpan=cols.length;td.textContent='当前筛选没有样本';td.className='empty';}
 for(const r of ordered){
  const tr=body.insertRow();
  for(const c of cols){
   const td=tr.insertCell(),v=r[c.key];td.textContent=c.fmt?c.fmt(v,r):v??'—';
   if(c.n&&v!=null){td.className='heat';td.style.backgroundColor='hsl('+(v*135)+' '+(r[c.n]<10?17:43)+'% 28%)';}
  }
 }
 $(id).replaceChildren(shell);
}
function option(id,key){const op=document.createElement('option');op.value=key;op.textContent=label(key);$(id).append(op);}
for(const p of [...data.info.policies].reverse())option('policy',p);
for(const t of [...new Set(data.combos.map(c=>c.type))])option('type',t);
const rules=data.info.rules;
const combatAI={both:'双方连招 AI（原版基线除外）',enemy:'仅敌方连招 AI',player:'仅智能玩家连招 AI',legacy:'旧战斗 AI'};
$('config').textContent=data.info.source+' · 种子 '+data.info.seed+'–'+(data.info.seed+data.info.seeds-1)+' · '+rules.turnSeconds+' 秒回合 / '+rules.matchSeconds+' 秒对局 / 每 '+rules.drawInterval+' 秒抽牌 · 魔剑士 '+rules.breakerDeploy+' 秒部署'+(data.info.combatAI?' · '+combatAI[data.info.combatAI]:'');
function render(){
 const policy=$('policy').value,side=+$('side').value,stage=$('stage').value,query=$('query').value.trim().toLowerCase(),type=$('type').value;
 table('overview',data.policies,[column('策略','policy',label),column('旅程','runs'),heat('到达首领','reachRate','runs'),heat('通关','clearRate','runs'),heat('单场胜率','battleWinRate','battles'),column('平均通关血量','averageClearHp',fixed)]);
 table('drafts',data.drafts,[column('策略','policy',label),heat('魔网奖励选择率','weavePackRate','rewards'),heat('首领胜率','bossWinRate','bossBattles'),
  column('总张数','deckSize',fixed),column('魔网','weave',fixed),column('烬契','ember',fixed),column('雪线','snowline',fixed),column('树影','shadow',fixed),
  column('无字段','neutral',fixed),column('烬契配合','emberCombos'),column('雪线配合','snowlineCombos'),column('树影配合','shadowCombos')]);
 table('encounters',data.encounters.filter(x=>x.policy===policy),[column('遭遇','encounter'),column('势力','faction',label),column('类型','stage',label),heat('胜率','winRate','attempts'),column('平局','draws'),column('超时','timeout'),column('平均秒数','averageSeconds',fixed),column('平均血量变化','averageHpChange',fixed)]);
 table('cards',data.cards.filter(x=>x.policy===policy&&x.side===side&&x.stage===stage&&[x.name,x.card].some(s=>s.toLowerCase().includes(query))),[
  column('卡牌','name'),heat('入组胜率','inDeckWinRate','inDeckBattles'),heat('见牌胜率','seenWinRate','seenBattles'),
  heat('打出胜率','playedWinRate','playedBattles'),heat('入组未见胜率','deckUnseenWinRate','deckUnseenBattles'),
  column('打出次数','plays'),column('部署完成','deployed'),column('部署超时','expiredDeploys'),column('角色伤害','heroDamage'),
  column('怪物伤害','unitDamage'),column('击杀','kills'),column('角色治疗','heroHealing'),column('部署减秒','deploySecondsSaved',fixed),column('终局留手','handAtEnd')]);
 table('combos',data.combos.filter(x=>x.policy===policy&&x.side===side&&(type==='all'||type===x.type)),[
  column('来源卡','sourceName'),column('配合卡','targetName'),column('类型','type',label),column('触发次数','count'),heat('触发对局胜率','winRate','battles')]);
 table('offers',data.offers.filter(x=>x.policy===policy&&[x.name,x.card].some(s=>s.toLowerCase().includes(query))),[
  column('卡牌','name'),column('来源','kind',k=>k==='reward'?'奖励':'商店'),column('出现次数','offered'),column('选中次数','selected'),
  heat('选择率','selectionRate','offered'),column('取得张数','copiesAcquired')]);
}
for(const id of ['policy','side','stage','type','query'])$(id).addEventListener('input',render);
render();
</script></html>`;
}

module.exports = { collect };

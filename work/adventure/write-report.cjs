const fs=require('fs'),C=require('./campaign'),{CARDS}=require('./engine-zh'),exp=require('./expansion-data.cjs');
const dir='outputs/balance-20261023',load=n=>JSON.parse(fs.readFileSync(dir+'/'+n+'.json','utf8')),safe=load('final-safe'),random=load('final-random'),baseline=load('baseline'),matrix=load('enemy-matrix'),pct=(a,b)=>(100*a/b).toFixed(1)+'%';
const sample=safe.runs.slice(0,60),firstFights=sample.flatMap(r=>r.fights);const count=a=>Object.entries(a.reduce((o,k)=>(o[k]=(o[k]||0)+1,o),{}));
const wins=safe.runs.filter(r=>r.won);const example=wins.find(r=>r.seed===42)||wins[0];fs.writeFileSync(dir+'/默认配置-示例旅程.json',JSON.stringify(C.create(example.seed),null,2));
const lines=[
'# 行走异度：首章构筑与难度测试（2026-10-23）','',
'默认配置可以通关。最终版本在300个固定种子、两种选路策略下完成600次自动旅程。保守选路通关'+safe.summary.wins+'/300，随机选路通关'+random.summary.wins+'/300。当前难度更接近“有明显路线和构筑风险的原型”，还不能用自动玩家的成绩推断真人感受。','',
'## 如何体验','',
'打开 outputs/行走异度-对战与战役.html。主界面仍是原来的简化回合对战，保留自选卡组、双AI、编辑卡组、语言切换和调试。魔网现在也是可直接选择的30张预设卡组。进入PvE后先到地图，点击敌人可查看其构筑。','',
'测试默认版本时，在主界面载入默认预设并点击“应用并重开”，再在战役调试中“恢复默认参数”。开始新旅程才能获得新的魔网起始牌组。恢复参数不会把已经受伤的当前旅程自动回满，也不会重置已有奖励或卡组。旧旅程保留玩家已有的卡牌。','',
'同目录的“默认配置-示例旅程.json”是种子'+example.seed+'的全新旅程，可用地图上的导入旅程功能载入。它在本次保守AI策略下通关；不同操作不保证相同结果。','',
'## 最终测试结果','',
'| 选路策略 | 旅程通关 | 战斗胜利 | 达到180秒时限 | 平均战斗时间 |','|---|---:|---:|---:|---:|',
...[[safe,'优先休息、织点，避开精英'],[random,'随机选择可达分支']].map(([x,n])=>`| ${n} | ${x.summary.wins}/300（${pct(x.summary.wins,300)}） | ${x.summary.battleWins}/${x.summary.battles} | ${x.summary.timeouts}/${x.summary.battles} | ${x.summary.meanSeconds.toFixed(1)}秒 |`),'',
'共计2028场最终版本战役战斗。另做18种敌人各60场固定起始牌对战（1080场），以及烬契首领100个独立种子的复测。没有发现模拟卡死。','',
'相同前60个种子的整体版本对比：旧版通关'+baseline.summary.wins+'/60，新版通关'+sample.filter(r=>r.won).length+'/60；旧版限时结束'+baseline.summary.timeouts+'/'+baseline.summary.battles+'，新版'+firstFights.filter(f=>f.timeout).length+'/'+firstFights.length+'。这里同时改变了起始牌、敌人、奖励和AI，不是单一变量实验。','',
'### 测试方法与边界','',
'- 使用真实游戏规则引擎，固定步长0.05秒，双方由同一套AI控制。配置从默认值创建，不加载本地保存的调试修改。','- 默认回合20秒、抽牌间隔4秒、全局时限180秒、玩家36生命、卡组30–60张。双方起手数量遵守设置，敌人使用各自的30张构筑。','- 300个种子在两种选路策略中重复使用，因此是600次旅程、300个不同地图种子。奖励按固定卡牌评分选择，织点按评分整理到下限，不购物。该策略没有真人的完整联动判断，也不使用战术暂停预操作。','- 随机选路只随机路线，战斗和奖励策略与保守路线相同。阵营胜率受经过的路线、前面损血和获得奖励影响，不能直接比较为卡组强度排名。','- 时限结算沿用现有规则：比较剩余绝对生命值，平局不算通关。没有改动疲劳或加入敌方隐藏加成。回血与防守构筑会受这一结算方式影响。','- 规则、界面事件和打包产物使用自动测试与模拟DOM检查；本环境未完成真实浏览器的视觉验收。','',
'## 这次设计的方向','',
'- 魔网：从原来的六种占位牌扩为十种。围绕并行部署互相减时、完成部署成长、失败除外补偿和墓地回收。定位为能继续同化其他阵营的基础骨架。','- 烬契：新增拾灰祭徒、藏烬容器、余魂窑、归灰收割者，连起“卡组送墓→除外作为代价→回收／加速”的循环。','- 雪线：新增接力骑手、雪线整备官、断后卫兵、轮换调令，分别补回手资源、下次部署减时、伤员回收与墓地接续。','- 无字段：新增六张，覆盖大怪终结、伤害解场、抽换手牌、低攻怪回收、部署辅助和防守。','',
'本次新设计并实装18种牌，图鉴另外补录原有6种魔网占位牌，总数64种。新卡提供中英文文本，加入游戏图鉴／编辑器及战役奖励池。未改变原来的四套阵营预设张数。','',
'### 魔网初始30张','',
...count(C.create(42).deck).map(([k,n])=>'- '+CARDS[k].short+' ×'+n),'',
'### 新卡全文','',
...exp.flatMap(d=>['**'+d.zh+'** · '+(d.kind==='unit'?`怪物 ${d.atk}/${d.hp}`:'魔法')+' · '+d.deploy+'秒',d.textZh,'']),
'## 敌人差异与单独测试','',
'每个名字对应固定构筑，随机地图可在不同位置遇见同一种敌人。普通、精英和首领均有不同配比。下表以满血魔网初始30张为玩家卡组，没有战役中途奖励；因此不能把这些胜率直接当作实际章节首领胜率。','',
'| 敌人 | 构筑 | 玩家胜局 / 60 | 玩家结束时平均生命 |','|---|---|---:|---:|',
...matrix.map(r=>`| ${r.enemy} | ${r.archetype} | ${r.wins} | ${r.hp.toFixed(1)} |`),'',
'烬契首领采用混合组件构筑，独立种子601–700复测，玩家获胜'+load('boss-holdout').playerWins+'/100。没有直接采用训练样本中堆叠同名烧血牌的方案，因为同名每回合限制使多张同类牌在手里失去价值。','',
'### 全部敌方构筑','',
...Object.values(C.enemies.profiles).flatMap(ps=>ps.flatMap(p=>['**'+p[0]+' · '+p[1]+'**',p[2],Object.entries(p[3]).map(([k,n])=>CARDS[k].short+' ×'+n).join('；'),''])),
'## 仍需真人测试的部分','',
'1. 雪线统领与重装队仍是最强的场面检验；流动补给队偏弱，主要作为资源轮换展示。','2. 烬契的压力更多体现为跨战斗损血。只看胜负会低估它，但局内重复回复可能抵消部分消耗。','3. 约五分之一的最终战役战斗到达时限，防守与回血仍可能成为拖时间策略。暂时保留原规则，避免同时改变太多变量。','4. 树影加入无字段解场与终结牌后不再几乎白送，但有些旧版控制怪物仍承担了前排职责。后续可用新树影设计逐步替代旧版卡，而不是立即删除既有内容。','5. 最值得记录的真人数据是：每回合暂停次数、选效果耗时、是否看懂敌方意图、输局前是否有可识别的应对办法。自动对战不能衡量思考负担。','',
'## 验证与复现','',
'新卡检查覆盖效果代价先支付、同名次数、己方统计、普通魔法跳过后送墓、回手触发、回合末除外、交互确认与AI检索。原有英文版、语言切换、战术暂停教程、53伤害演示、旧无字段卡、攻击与回手回归也通过。地图150种子测试覆盖所有分支可达、无死路、每条路线有织点和回复点。','',
'源码中可运行：','```text','node work/adventure/check-release.cjs','node work/adventure/simulate.cjs 300 final-safe','node work/adventure/simulate.cjs 300 final-random random','node work/adventure/test-enemy-matrix.cjs','node work/adventure/test-boss-holdout.cjs','```','',
'原始逐局结果保存在 final-safe.json、final-random.json、enemy-matrix.json、boss-holdout.json；旧版本基线另存 baseline.json。'
];fs.writeFileSync(dir+'/测试与卡组设计记录.md',lines.join('\n'));
console.log('Report generated; example seed '+example.seed+'; final paired first60 wins '+sample.filter(r=>r.won).length);

(function(root){'use strict';
const CARDS={
hell:{name:'时契·焚·失落狱火',short:'失落狱火',kind:'spell',deploy:11,text:'同名①②③各回合一次。①剩余＜5秒：从卡组送一只怪物入墓。②送墓：己方本回合入墓怪物数×3伤害。③响应敌方效果：自身部署+5秒。'},
imp:{name:'时契·祭·引燃小鬼',short:'引燃小鬼',kind:'unit',deploy:5,hp:1,atk:1,text:'单卡①②各回合一次。①入场获得余烬刻印。②登场可从卡组送一只怪物入墓。③送墓可除外自身，获得回响刻印。'},
echo:{name:'时契·延·回响刻印',short:'回响刻印',kind:'spell',deploy:1,target:'ownPending',text:'入场：选择己方一张部署中的牌，剩余部署时间+3秒。'},
ember:{name:'时契·焚·余烬刻印',short:'余烬刻印',kind:'spell',deploy:1,target:'ownPending',text:'入场：选择己方一张部署中的牌，剩余部署时间−3秒。'},
furnace:{name:'时契核心·焚炉引擎',short:'焚炉引擎',kind:'spell',deploy:10,unique:true,text:'己方场上限一张。①自身剩余部署−2秒作为代价，破坏己方一张未登场牌。②每有己方怪物入墓，对敌方角色造成1点伤害。'},
amulet:{name:'时契核心·延时护符',short:'延时护符',kind:'spell',deploy:5,unique:true,text:'己方场上限一张。①破坏己方一张未登场牌作为代价，自身剩余部署+3秒。②己方怪物除外时，己方当前或下个回合+3秒。'},
ritual:{name:'时契仪式·双相调律',short:'双相调律',kind:'spell',deploy:6,text:'倒计时结束：从卡组各检索一张余烬刻印和回响刻印，然后送墓。'},
sacrifice:{name:'时契·祭·献祭魔',short:'献祭魔',kind:'unit',deploy:5,hp:2,atk:1,text:'①登场后送墓自身作为代价，使己方另一只怪物攻击+2。②送墓可除外自身，检索一张魔法；同名②每回合一次。'},
rebirth:{name:'时契·祭·转生魔',short:'转生魔',kind:'unit',deploy:5,hp:1,atk:2,text:'①登场后送墓自身作为代价，使己方另一只怪物生命+2。②送墓可除外自身，检索一只怪物；同名②每回合一次。'},
demon:{name:'时契·焚·终焉魔神',short:'终焉魔神',kind:'unit',deploy:40,hp:5,atk:5,text:'①登场后送墓自身，造成自身当前攻击与生命之和的伤害，单卡每回合一次。②送墓可除外自身，当前回合±10秒；同名每回合一次。'}};
CARDS.guard={name:'时契·卫·缄火守卫',short:'缄火守卫',kind:'unit',deploy:6,atk:1,hp:6,text:'同名①②各回合一次。①登场后，可将对己方另一只怪物的攻击预告改为攻击自身。②从场上送墓时，直到己方下回合开始，己方角色受到的伤害为0。'};
CARDS.recall={name:'时契仪式·归炉召还',short:'归炉召还',kind:'spell',deploy:4,text:'同名每回合仅可部署一次。部署时支付手牌刻印并选定怪物：1张回收己方墓地怪物；2张回收己方除外怪物（此模式每方每局一次）。倒计时结束后回手，再送墓；代价不返还。'};
CARDS.ember.text+=' ②自己的回合，可从手牌将此卡送墓，对敌方角色造成1点伤害；同名②每回合一次。';
CARDS.echo.text+=' ②自己的回合，可从手牌将此卡送墓，己方角色回复2点生命；同名②每回合一次。';

CARDS.vanguard={"name": "驻阵·先遣兵", "short": "先遣兵", "kind": "unit", "faction": "garrison", "deploy": 3, "atk": 2, "hp": 2, "text": "同名①②③各回合一次。①入场可检索紧急接防。②登场可使另一只己方部署中的驻阵怪物剩余部署−2s。③从场上回手可使一只己方部署中的驻阵怪物剩余部署−2s；发动后本回合不能部署此牌。"};
CARDS.bulwark={"name": "驻阵·盾卫", "short": "盾卫", "kind": "unit", "faction": "garrison", "deploy": 5, "atk": 1, "hp": 5, "text": "同名①②③各回合一次。①登场后可替另一只己方怪物承受攻击；同一攻击只能被此效果改向一次。②受到攻击伤害且存活，可从手牌在空位部署一只基础部署≤5s的驻阵怪物。③从场上回手，可使一只己方已登场驻阵怪物本回合下一次攻击受伤−2，最低0。"};
CARDS.medic={"name": "驻阵·阵地医师", "short": "阵地医师", "kind": "unit", "faction": "garrison", "deploy": 4, "atk": 1, "hp": 3, "text": "同名①②③各回合一次。①登场可回收墓地一只基础部署≤5s的驻阵怪物。②登场后将另一只己方已登场驻阵怪物回手，使一只己方已登场怪物回复3点生命，不超过上限。③登场后另一只己方驻阵怪物从场上回手，可使一只己方部署中的驻阵怪物剩余部署−2s。"};
CARDS.veteran={"name": "驻阵·老兵", "short": "老兵", "kind": "unit", "faction": "garrison", "deploy": 6, "atk": 2, "hp": 4, "text": "①登场后，每当另一只己方驻阵怪物登场或从场上回手，获得1战意，最多3；每个战意攻击+1。②消耗2战意，使自身攻击冷却归零；攻击预告中不可用。③至少持有2战意时，可移除全部战意，代替被攻击伤害破坏，血量变为1。同名②③各回合一次，离场清空战意。"};
CARDS.breaker={"name": "驻阵·破阵手", "short": "破阵手", "kind": "unit", "faction": "garrison", "deploy": 7, "atk": 3, "hp": 3, "text": "同名①②③各回合一次。①入场可将另一只己方已登场驻阵怪物回手，自身剩余部署−3s。②登场可使一只敌方怪物本回合攻击−2，最低0。③攻击破坏怪物，可选：另一只己方已登场且无攻击预告的驻阵怪物攻击冷却−2s；或自身回手并检索一只基础部署≤5s的驻阵怪物。"};
CARDS.relief={"name": "驻阵战术·紧急接防", "short": "紧急接防", "kind": "spell", "faction": "garrison", "deploy": 2, "text": "同名①②各回合一次。①倒计时结束，可使一只己方已登场驻阵怪物回手，从手牌选另一只驻阵怪物在原位部署，部署−2s，最低1s。②墓地：己方已登场驻阵怪物将被攻击伤害破坏时，可除外此牌，使该怪物回手代替破坏；本回合不能部署该怪物。回手重置属性和强化。"};
CARDS.patrol={"name": "刻律·巡时官", "short": "巡时官", "kind": "unit", "faction": "chronicle", "deploy": 4, "text": "同名①②③各回合一次。①登场可检索延误通知。②登场后，敌方怪物入场时，可使其剩余部署+2s。③从场上除外，可使一只敌方未登场怪物剩余部署+2s。", "atk": 1, "hp": 3};
CARDS.scribe={"name": "刻律·缓行书记", "short": "缓行书记", "kind": "unit", "faction": "chronicle", "deploy": 5, "text": "同名①②③各回合一次。①登场可使一只敌方未登场怪物剩余部署+3s。②登场后，己方效果增加敌方怪物部署时间时，可使己方角色回复2点生命。③登场后，敌方怪物因回合结束除外时，可回收墓地一张刻律魔法。", "atk": 1, "hp": 4};
CARDS.rewinder={"name": "刻律·逆行执事", "short": "逆行执事", "kind": "unit", "faction": "chronicle", "deploy": 8, "text": "同名①②各回合一次。①登场后除外另一张己方场上刻律卡为代价，使一只敌方已登场怪物以4s重新部署；同一目标本回合不能再受此效果。②登场时，若敌方有剩余部署≥6s的怪物，可回收除外区一张刻律魔法。", "atk": 2, "hp": 4};
CARDS.edict={"name": "刻律令·延误通知", "short": "延误通知", "kind": "spell", "faction": "chronicle", "deploy": 2, "text": "同名①②各回合一次。①入场可使一只敌方未登场怪物剩余部署+3s；若本回合已被己方刻律效果延迟，改为+5s。②墓地：敌方发动减少怪物剩余部署时间的效果时，可除外此牌，使该目标剩余部署+2s。"};
CARDS.reprieve={"name": "刻律令·暂缓执行", "short": "暂缓执行", "kind": "spell", "faction": "chronicle", "deploy": 3, "text": "同名①②各回合一次。①入场可使一只己方已登场刻律怪物以3s重新部署，并选择敌方怪物：未登场则部署+4s；已登场则取消其攻击预告、清空攻击次数、进入完整攻击冷却。②因回合结束除外，可回收除外区一只己方刻律怪物。"};
CARDS.arbiter={"name": "刻律·终刻裁定者", "short": "终刻裁定者", "kind": "unit", "faction": "chronicle", "deploy": 10, "text": "同名①②③各回合一次。①登场可使最多两只敌方未登场怪物剩余部署各+2s。②登场后，敌方怪物因回合结束除外时，可使自身攻击+1，此效果的当前攻击加成最多+3。③登场后移除自身通过②获得的2点攻击为代价，回收除外区一只部署≤5s的刻律怪物。离场失去此效果加攻。", "atk": 3, "hp": 5};
CARDS.delaynote={"name": "刻律令·延误通知", "short": "延误通知", "kind": "spell", "faction": "spellchronicle", "deploy": 3, "text": "同名①②各回合一次。①倒计时结束：选择敌方怪物；未登场则剩余部署+4s，已登场则延后攻击3s。②墓地：敌方怪物入场时，可除外此牌，使其剩余部署+2s。"};
CARDS.ceasefire={"name": "刻律令·停战通告", "short": "停战通告", "kind": "spell", "faction": "spellchronicle", "deploy": 5, "text": "同名①②各回合一次。①倒计时结束：选择最多两只敌方已登场怪物，各延后攻击3s。②墓地：敌方发动攻击时，可除外此牌和另一张己方墓地刻律魔法，取消此次攻击；需在命中前结算。"};
CARDS.borrowed={"name": "刻律术·借来的三秒", "short": "借来的三秒", "kind": "spell", "faction": "spellchronicle", "deploy": 2, "text": "同名①②各回合一次。①入场：选择另一张己方部署中的刻律魔法，使其剩余部署+3s；再选择敌方怪物，未登场则部署+3s，已登场则延后攻击3s。②从场上送墓：可使一张己方部署中的刻律魔法剩余部署−2s。"};
CARDS.archive={"name": "刻律术·档案回拨", "short": "档案回拨", "kind": "spell", "faction": "spellchronicle", "deploy": 4, "text": "同名①②各回合一次。①倒计时结束：回收墓地一张非档案回拨的刻律魔法。②墓地：另一张己方刻律魔法因回合结束除外时，可除外此牌，回收除外区一张非档案回拨的刻律魔法；本回合不能部署回收的牌。"};
CARDS.seal={"name": "刻律令·终刻封缄", "short": "终刻封缄", "kind": "spell", "faction": "spellchronicle", "deploy": 9, "text": "同名①②各回合一次。①倒计时结束：选择最多两只敌方怪物，未登场则剩余部署+5s，已登场则延后攻击5s。②因回合结束除外：选择一只敌方已登场怪物，延后攻击2s，并抽一张牌。"};
CARDS.recorder={"name": "刻律使·终刻记录者", "short": "终刻记录者", "kind": "unit", "faction": "spellchronicle", "deploy": 6, "text": "同名①③各回合一次。①登场：检索一张刻律魔法。②登场后，己方刻律魔法从场上送墓或除外时，获得1刻度，最多4；每个刻度攻击+1。③己方刻律魔法将因回合结束除外时，可消耗2刻度，使其回手代替除外。离场清空刻度。", "atk": 2, "hp": 5};
for(const key of ['patrol','scribe','rewinder','edict','reprieve','arbiter'])CARDS[key].name+='（旧版）';
// World-inspired naming pass. Mechanics use stable IDs; saved decks remain compatible.
const WORLD_CARD_NAMES={"hell": {"name": "烬契·失控余火", "short": "失控余火", "lore": "仪式已经终止，未被御制的余火仍在寻找出口。", "legacyName": "时契·焚·失落狱火"}, "imp": {"name": "烬契·引火学徒", "short": "引火学徒", "lore": "他学会的第一件事，是给每一簇火留下退路。", "legacyName": "时契·祭·引燃小鬼"}, "echo": {"name": "烬契术·迟燃铭文", "short": "迟燃铭文", "lore": "把崩溃推迟一刻，并不等于免除代价。", "legacyName": "时契·延·回响刻印"}, "ember": {"name": "烬契术·速燃铭文", "short": "速燃铭文", "lore": "刻痕亮起时，尚未写完的仪式也必须作答。", "legacyName": "时契·焚·余烬刻印"}, "furnace": {"name": "烬契仪器·残响熔炉", "short": "残响熔炉", "lore": "每一次失败的仪式，都留下了能够再次点燃的残响。", "legacyName": "时契核心·焚炉引擎"}, "amulet": {"name": "烬契仪器·余时锚", "short": "余时锚", "lore": "它锚住的不是生命，只是生命尚未消散的片刻。", "legacyName": "时契核心·延时护符"}, "ritual": {"name": "烬契术·双轨刻写", "short": "双轨刻写", "lore": "同一道纹路，一端催燃，一端缓熄。", "legacyName": "时契仪式·双相调律"}, "sacrifice": {"name": "烬契·献焰剑士", "short": "献焰剑士", "lore": "剑上的火焰尚未熄灭，握剑的人已经倒下。", "legacyName": "时契·祭·献祭魔"}, "rebirth": {"name": "烬契·续脉医者", "short": "续脉医者", "lore": "他把最后一道稳定结构，留在了别人的胸口。", "legacyName": "时契·祭·转生魔"}, "demon": {"name": "烬契·焚身执仪者", "short": "焚身执仪者", "lore": "当仪式兵器无法承受最后一次释放，他便成为了容器。", "legacyName": "时契·焚·终焉魔神"}, "guard": {"name": "烬契·灰盾守誓者", "short": "灰盾守誓者", "lore": "盾面早已烧白，誓言却还没有。", "legacyName": "时契·卫·缄火守卫"}, "recall": {"name": "烬契术·余烬招还", "short": "余烬招还", "lore": "归来的是尚能重新刻写的余烬，而非完好无损的昨日。", "legacyName": "时契仪式·归炉召还"}, "vanguard": {"name": "联邦雪线·踏雪斥候", "short": "踏雪斥候", "lore": "雪先掩住脚印，后来才掩住道路。", "legacyName": "驻阵·先遣兵"}, "bulwark": {"name": "联邦雪线·持盾卫士", "short": "持盾卫士", "lore": "换防的号角响起以前，盾后的人不会被交给风雪。", "legacyName": "驻阵·盾卫"}, "medic": {"name": "联邦雪线·随军医师", "short": "随军医师", "lore": "他先问伤者还能不能走，再问伤口有多深。", "legacyName": "驻阵·阵地医师"}, "veteran": {"name": "联邦雪线·久战剑士", "short": "久战剑士", "lore": "新兵记住的是进攻的号角，他记住的是归队的人。", "legacyName": "驻阵·老兵"}, "breaker": {"name": "联邦雪线·破阵魔剑士", "short": "破阵魔剑士", "lore": "仪式兵器划开一道缺口，身后的队伍便有了道路。", "legacyName": "驻阵·破阵手"}, "relief": {"name": "联邦雪线军令·换防号角", "short": "换防号角", "lore": "撤下来的不是败兵，而是下一次推进的预备队。", "legacyName": "驻阵战术·紧急接防"}, "patrol": {"name": "树影·巡痕使（旧版）", "short": "巡痕使", "lore": "尚未成形的术式，也会在空气里留下痕迹。", "legacyName": "刻律·巡时官（旧版）"}, "scribe": {"name": "树影·校律书记（旧版）", "short": "校律书记", "lore": "他不与施术者争辩，只在结构里添上一笔。", "legacyName": "刻律·缓行书记（旧版）"}, "rewinder": {"name": "树影·返式执行官（旧版）", "short": "返式执行官", "lore": "让已经完成的结构，再次面对它最脆弱的时刻。", "legacyName": "刻律·逆行执事（旧版）"}, "edict": {"name": "树影令·迟滞裁定（旧版）", "short": "迟滞裁定", "lore": "准许施行。但不是现在。", "legacyName": "刻律令·延误通知（旧版）"}, "reprieve": {"name": "树影令·暂缓裁决（旧版）", "short": "暂缓裁决", "lore": "裁决尚未撤销，执行的次序却已被改写。", "legacyName": "刻律令·暂缓执行（旧版）"}, "arbiter": {"name": "树影·终刻裁定官（旧版）", "short": "终刻裁定官", "lore": "他记下的不是消失的人，而是未能完成的仪式。", "legacyName": "刻律·终刻裁定者（旧版）"}, "delaynote": {"name": "树影术·迟滞封条", "short": "迟滞封条", "lore": "封条不必阻止一切，只需让那一步晚于最后的钟声。", "legacyName": "刻律令·延误通知"}, "ceasefire": {"name": "树影术·止戈界幕", "short": "止戈界幕", "lore": "刃锋仍在向前，抵达的时刻却被留在了界幕之外。", "legacyName": "刻律令·停战通告"}, "borrowed": {"name": "树影术·三息挪借", "short": "三息挪借", "lore": "挪来的三息，迟早要由另一道术式偿还。", "legacyName": "刻律术·借来的三秒"}, "archive": {"name": "树影术·残式回录", "short": "残式回录", "lore": "失败的术式不会进入战报，但会进入他的记录。", "legacyName": "刻律术·档案回拨"}, "seal": {"name": "树影禁式·终刻封缄", "short": "终刻封缄", "lore": "封缄完成，行动被延后；封缄破裂，残式仍能留下束缚。", "legacyName": "刻律令·终刻封缄"}, "recorder": {"name": "树影·影尺执录者", "short": "影尺执录者", "lore": "尺身没有刻下岁月，只刻下那些差一点完成的事。", "legacyName": "刻律使·终刻记录者"}};
Object.assign(CARDS["hell"],WORLD_CARD_NAMES["hell"],{text:"同名①②③各回合一次。①剩余＜5秒：从卡组送一只怪物入墓。②送墓：己方本回合入墓怪物数×3伤害。③响应敌方效果：自身部署+5秒。"});
Object.assign(CARDS["imp"],WORLD_CARD_NAMES["imp"],{text:"单卡①②各回合一次。①入场获得速燃铭文。②登场可从卡组送一只怪物入墓。③送墓可除外自身，获得迟燃铭文。"});
Object.assign(CARDS["echo"],WORLD_CARD_NAMES["echo"],{text:"入场：选择己方一张部署中的牌，剩余部署时间+3秒。 ②自己的回合，可从手牌将此卡送墓，己方角色回复2点生命；同名②每回合一次。"});
Object.assign(CARDS["ember"],WORLD_CARD_NAMES["ember"],{text:"入场：选择己方一张部署中的牌，剩余部署时间−3秒。 ②自己的回合，可从手牌将此卡送墓，对敌方角色造成1点伤害；同名②每回合一次。"});
Object.assign(CARDS["furnace"],WORLD_CARD_NAMES["furnace"],{text:"己方场上限一张。①自身剩余部署−2秒作为代价，破坏己方一张未登场牌。②每有己方怪物入墓，对敌方角色造成1点伤害。"});
Object.assign(CARDS["amulet"],WORLD_CARD_NAMES["amulet"],{text:"己方场上限一张。①破坏己方一张未登场牌作为代价，自身剩余部署+3秒。②己方怪物除外时，己方当前或下个回合+3秒。"});
Object.assign(CARDS["ritual"],WORLD_CARD_NAMES["ritual"],{text:"倒计时结束：从卡组各检索一张速燃铭文和迟燃铭文，然后送墓。"});
Object.assign(CARDS["sacrifice"],WORLD_CARD_NAMES["sacrifice"],{text:"①登场后送墓自身作为代价，使己方另一只怪物攻击+2。②送墓可除外自身，检索一张魔法；同名②每回合一次。"});
Object.assign(CARDS["rebirth"],WORLD_CARD_NAMES["rebirth"],{text:"①登场后送墓自身作为代价，使己方另一只怪物生命+2。②送墓可除外自身，检索一只怪物；同名②每回合一次。"});
Object.assign(CARDS["demon"],WORLD_CARD_NAMES["demon"],{text:"①登场后送墓自身，造成自身当前攻击与生命之和的伤害，单卡每回合一次。②送墓可除外自身，当前回合±10秒；同名每回合一次。"});
Object.assign(CARDS["guard"],WORLD_CARD_NAMES["guard"],{text:"同名①②各回合一次。①登场后，可将对己方另一只怪物的攻击预告改为攻击自身。②从场上送墓时，直到己方下回合开始，己方角色受到的伤害为0。"});
Object.assign(CARDS["recall"],WORLD_CARD_NAMES["recall"],{text:"同名每回合仅可部署一次。部署时支付手牌铭文并选定怪物：1张回收己方墓地怪物；2张回收己方除外怪物（此模式每方每局一次）。倒计时结束后回手，再送墓；代价不返还。"});
Object.assign(CARDS["vanguard"],WORLD_CARD_NAMES["vanguard"],{text:"同名①②③各回合一次。①入场可检索换防号角。②登场可使另一只己方部署中的雪线怪物剩余部署−2s。③从场上回手可使一只己方部署中的雪线怪物剩余部署−2s；发动后本回合不能部署此牌。"});
Object.assign(CARDS["bulwark"],WORLD_CARD_NAMES["bulwark"],{text:"同名①②③各回合一次。①登场后可替另一只己方怪物承受攻击；同一攻击只能被此效果改向一次。②受到攻击伤害且存活，可从手牌在空位部署一只基础部署≤5s的雪线怪物。③从场上回手，可使一只己方已登场雪线怪物本回合下一次攻击受伤−2，最低0。"});
Object.assign(CARDS["medic"],WORLD_CARD_NAMES["medic"],{text:"同名①②③各回合一次。①登场可回收墓地一只基础部署≤5s的雪线怪物。②登场后将另一只己方已登场雪线怪物回手，使一只己方已登场怪物回复3点生命，不超过上限。③登场后另一只己方雪线怪物从场上回手，可使一只己方部署中的雪线怪物剩余部署−2s。"});
Object.assign(CARDS["veteran"],WORLD_CARD_NAMES["veteran"],{text:"①登场后，每当另一只己方雪线怪物登场或从场上回手，获得1战意，最多3；每个战意攻击+1。②消耗2战意，使自身攻击冷却归零；攻击预告中不可用。③至少持有2战意时，可移除全部战意，代替被攻击伤害破坏，血量变为1。同名②③各回合一次，离场清空战意。"});
Object.assign(CARDS["breaker"],WORLD_CARD_NAMES["breaker"],{text:"同名①②③各回合一次。①入场可将另一只己方已登场雪线怪物回手，自身剩余部署−3s。②登场可使一只敌方怪物本回合攻击−2，最低0。③攻击破坏怪物，可选：另一只己方已登场且无攻击预告的雪线怪物攻击冷却−2s；或自身回手并检索一只基础部署≤5s的雪线怪物。"});
Object.assign(CARDS["relief"],WORLD_CARD_NAMES["relief"],{text:"同名①②各回合一次。①倒计时结束，可使一只己方已登场雪线怪物回手，从手牌选另一只雪线怪物在原位部署，部署−2s，最低1s。②墓地：己方已登场雪线怪物将被攻击伤害破坏时，可除外此牌，使该怪物回手代替破坏；本回合不能部署该怪物。回手重置属性和强化。"});
Object.assign(CARDS["patrol"],WORLD_CARD_NAMES["patrol"],{text:"同名①②③各回合一次。①登场可检索迟滞裁定。②登场后，敌方怪物入场时，可使其剩余部署+2s。③从场上除外，可使一只敌方未登场怪物剩余部署+2s。"});
Object.assign(CARDS["scribe"],WORLD_CARD_NAMES["scribe"],{text:"同名①②③各回合一次。①登场可使一只敌方未登场怪物剩余部署+3s。②登场后，己方效果增加敌方怪物部署时间时，可使己方角色回复2点生命。③登场后，敌方怪物因回合结束除外时，可回收墓地一张树影魔法。"});
Object.assign(CARDS["rewinder"],WORLD_CARD_NAMES["rewinder"],{text:"同名①②各回合一次。①登场后除外另一张己方场上树影卡为代价，使一只敌方已登场怪物以4s重新部署；同一目标本回合不能再受此效果。②登场时，若敌方有剩余部署≥6s的怪物，可回收除外区一张树影魔法。"});
Object.assign(CARDS["edict"],WORLD_CARD_NAMES["edict"],{text:"同名①②各回合一次。①入场可使一只敌方未登场怪物剩余部署+3s；若本回合已被己方树影效果延迟，改为+5s。②墓地：敌方发动减少怪物剩余部署时间的效果时，可除外此牌，使该目标剩余部署+2s。"});
Object.assign(CARDS["reprieve"],WORLD_CARD_NAMES["reprieve"],{text:"同名①②各回合一次。①入场可使一只己方已登场树影怪物以3s重新部署，并选择敌方怪物：未登场则部署+4s；已登场则取消其攻击预告、清空攻击次数、进入完整攻击冷却。②因回合结束除外，可回收除外区一只己方树影怪物。"});
Object.assign(CARDS["arbiter"],WORLD_CARD_NAMES["arbiter"],{text:"同名①②③各回合一次。①登场可使最多两只敌方未登场怪物剩余部署各+2s。②登场后，敌方怪物因回合结束除外时，可使自身攻击+1，此效果的当前攻击加成最多+3。③登场后移除自身通过②获得的2点攻击为代价，回收除外区一只部署≤5s的树影怪物。离场失去此效果加攻。"});
Object.assign(CARDS["delaynote"],WORLD_CARD_NAMES["delaynote"],{text:"同名①②各回合一次。①倒计时结束：选择敌方怪物；未登场则剩余部署+4s，已登场则延后攻击3s。②墓地：敌方怪物入场时，可除外此牌，使其剩余部署+2s。"});
Object.assign(CARDS["ceasefire"],WORLD_CARD_NAMES["ceasefire"],{text:"同名①②各回合一次。①倒计时结束：选择最多两只敌方已登场怪物，各延后攻击3s。②墓地：敌方发动攻击时，可除外此牌和另一张己方墓地树影魔法，取消此次攻击；需在命中前结算。"});
Object.assign(CARDS["borrowed"],WORLD_CARD_NAMES["borrowed"],{text:"同名①②各回合一次。①入场：选择另一张己方部署中的树影魔法，使其剩余部署+3s；再选择敌方怪物，未登场则部署+3s，已登场则延后攻击3s。②从场上送墓：可使一张己方部署中的树影魔法剩余部署−2s。"});
Object.assign(CARDS["archive"],WORLD_CARD_NAMES["archive"],{text:"同名①②各回合一次。①倒计时结束：回收墓地一张非残式回录的树影魔法。②墓地：另一张己方树影魔法因回合结束除外时，可除外此牌，回收除外区一张非残式回录的树影魔法；本回合不能部署回收的牌。"});
Object.assign(CARDS["seal"],WORLD_CARD_NAMES["seal"],{text:"同名①②各回合一次。①倒计时结束：选择最多两只敌方怪物，未登场则剩余部署+5s，已登场则延后攻击5s。②因回合结束除外：选择一只敌方已登场怪物，延后攻击2s，并抽一张牌。"});
Object.assign(CARDS["recorder"],WORLD_CARD_NAMES["recorder"],{text:"同名①③各回合一次。①登场：检索一张树影魔法。②登场后，己方树影魔法从场上送墓或除外时，获得1刻度，最多4；每个刻度攻击+1。③己方树影魔法将因回合结束除外时，可消耗2刻度，使其回手代替除外。离场清空刻度。"});

// Revised from the user-edited card catalogue.
for(const [key,data] of Object.entries({"vanguard": {"deploy": 3, "atk": 2, "hp": 2, "text": "同名①②③各回合一次。①入场可检索换防号角。②回到手牌时，从卡组中选择一张雪线怪物卡加入手牌③选择场上一张已登场的怪兽，使其回到手牌"}, "bulwark": {"deploy": 5, "atk": 1, "hp": 5, "text": "同名①②③各回合一次。①对方回合将此卡从手牌中丢弃至墓地才能发动，此回合双方无法发动攻击宣言②回到手牌时，从卡组中选择一张雪线魔法牌加入手牌"}, "medic": {"deploy": 4, "atk": 1, "hp": 3, "text": "同名①②③各回合一次。①登场可回收墓地一只基础部署≤5s的雪线怪物。②回到手牌时可以，将另一只己方已登场雪线怪物回手，使一只己方角色回复3点生命"}, "veteran": {"deploy": 15, "atk": 2, "hp": 4, "text": "①登场后，每当另一只己方雪线怪物登场或从场上回手，获得1战意，最多3；每个战意攻击+1。②一回合一次，消耗全部战意，选择自己场上的一只怪兽牌，使其增加消耗战意值的攻击③至少持有2战意时，可移除2点战意，代替被攻击伤害破坏，血量变为1。"}}))Object.assign(CARDS[key],data);
for(const [key,data] of Object.entries({"breaker": {"deploy": 25, "text": "同名①②各回合一次。①入场时，使自身以外双方场上全部卡牌回到各自手牌（含部署中与魔法）。②登场后，选择敌方场上一张牌，将其破坏。③登场后，卡牌效果发动时可发动，使该效果无效；每次在场期间一次，重新入场重置。", "atk": 3, "hp": 6}, "relief": {"deploy": 2, "text": "同名①②各回合一次。①倒计时结束，可使一只己方已登场雪线怪物回手，从手牌选另一只雪线怪物在原位部署，部署−2s，最低1s。②墓地：己方已登场雪线怪物将被攻击伤害破坏时，可除外此牌，使该怪物回手代替破坏。回手后可在本回合重新部署。"}}))Object.assign(CARDS[key],data);
CARDS.reignite={name:'烬契·余火再燃',short:'余火再燃',kind:'spell',deploy:15,text:'同名①②各回合一次。①在场期间，当己方烬契卡被除外时，抽一张牌。②从墓地除外此牌才能发动，选择己方除外区五张烬契卡洗回卡组，抽两张牌（可包括作为代价除外的此牌）。'};
CARDS.command={name:'前线指挥中心',short:'前线指挥中心',kind:'spell',faction:'garrison',deploy:30,unique:true,text:'己方场上同时只能存在一张。①在场期间，每当己方卡牌回到手牌，获得1指挥点。②消耗2指挥点才能发动，从己方卡组或墓地将一张换防号角加入手牌。离场清空指挥点。'};
for(const c of Object.values(CARDS))c.name=c.short;
Object.assign(CARDS,{"traveler": {"kind": "unit", "deploy": 6, "atk": 2, "hp": 3, "name": "逆流旅人", "short": "逆流旅人", "text": "此牌名的①②效果每回合各只能使用一次。①此牌入场时可发动，选择自己场上另一张部署中的卡牌，使其剩余部署时间减少3s，使此牌剩余部署时间增加3s。②此牌因回合结束被除外时可发动，将此牌加入手牌。本回合不能部署此牌。", "faction": "neutral"}, "understudy": {"kind": "unit", "deploy": 8, "atk": 1, "hp": 5, "name": "候场替身", "short": "候场替身", "text": "此牌名的①效果每回合只能使用一次。①此牌部署期间，对方发动攻击宣言时可发动，使该次攻击目标变为此牌，并使此牌剩余部署时间减少2s。②此牌登场时，若当前生命低于最大生命的一半，使此牌攻击力增加3。", "faction": "neutral"}, "courier": {"kind": "unit", "deploy": 12, "atk": 2, "hp": 2, "name": "失约信使", "short": "失约信使", "text": "此牌名的①②效果每回合各只能使用一次。①此牌入场时可发动，将一张手牌盖放于此牌下方。该牌不视为在场上。②此牌登场时，将其下方的牌加入手牌，然后抽一张牌。③此牌离场时，将其下方仍存在的牌送入墓地。", "faction": "neutral"}, "tomorrow": {"kind": "spell", "deploy": 1, "name": "借来的明天", "short": "借来的明天", "text": "此牌名的①效果每回合只能使用一次。①此牌倒计时结束时可发动，使当前回合剩余时间增加5s，并使当前回合玩家的下一个回合基础时长减少5s，最低为2s。", "faction": "neutral"}, "contract": {"kind": "spell", "deploy": 15, "name": "未完成的契约", "short": "未完成的契约", "text": "此牌名的①②效果每回合各只能使用一次。①此牌倒计时结束时，抽两张牌，再将一张手牌放回卡组底。②此牌因回合结束被除外时可发动，抽一张牌，再将一张手牌放回卡组底。", "faction": "neutral"}, "evacuate": {"kind": "spell", "deploy": 2, "name": "紧急撤离", "short": "紧急撤离", "text": "此牌名的①②效果每回合各只能使用一次。①此牌入场时可发动，选择自己场上一张部署中的卡牌，使其回到手牌。本回合不能再次部署该牌。②此牌倒计时结束时，若①选择的牌仍在自己手牌中，使其下一次部署所需时间减少2s，最低为1s。该减免在下次部署时消耗。", "faction": "neutral"}, "offbeat": {"kind": "spell", "deploy": 1, "name": "断拍", "short": "断拍", "text": "此牌名的①效果每回合只能使用一次。①此牌倒计时结束时可发动，选择一张部署中的卡牌，使其剩余部署时间变为3s。", "faction": "neutral"}, "monument": {"kind": "spell", "deploy": 10, "name": "无名碑", "short": "无名碑", "text": "此牌名的①②效果每回合各只能使用一次。①此牌部署期间，有己方怪物被除外时可发动，使此牌剩余部署时间减少3s。②此牌倒计时结束时可发动，选择己方除外区的一只怪物，将其放回卡组底，并使己方角色回复等同于该怪物基础生命值的生命，最多回复5点。", "faction": "neutral"}});
// BEGIN EXPANSION_CARDS
Object.assign(CARDS,{"spark":{"name":"游离火花","kind":"unit","deploy":3,"atk":2,"hp":2,"text":"①此牌登场时，给予敌方角色1点伤害。","short":"游离火花","faction":"weave"},"filament":{"name":"牵丝微灵","kind":"unit","deploy":5,"atk":2,"hp":4,"text":"①此牌登场时，使自己场上另一张剩余部署时间最长的牌剩余部署时间减少2s。","short":"牵丝微灵","faction":"weave"},"shell":{"name":"空壳载体","kind":"unit","deploy":7,"atk":2,"hp":7,"text":"①此牌登场时，使己方角色回复2点生命。","short":"空壳载体","faction":"weave"},"pulse":{"name":"断网脉冲","kind":"spell","deploy":3,"text":"①此牌倒计时结束时，对敌方当前生命最低的怪物造成3点伤害；若敌方没有怪物，给予敌方角色2点伤害。","short":"断网脉冲","faction":"weave"},"mend":{"name":"回流缝合","kind":"spell","deploy":4,"text":"①此牌倒计时结束时，使己方角色回复3点生命，然后抽一张牌。","short":"回流缝合","faction":"weave"},"knot":{"name":"初生结点","kind":"unit","deploy":9,"atk":4,"hp":5,"text":"①此牌登场时，抽一张牌。","short":"初生结点","faction":"weave"},"siegewalker":{"name":"负钟破城者","short":"负钟破城者","kind":"unit","faction":"neutral","deploy":11,"atk":5,"hp":7,"text":"此牌名的②效果每回合只能使用一次。①登场时，若本回合有己方怪物进入墓地，获得2点护盾。②因回合结束被除外时，给予敌方角色2点伤害。"},"fracture":{"name":"断章冲击","short":"断章冲击","kind":"spell","faction":"neutral","deploy":4,"text":"①倒计时结束时可发动，选择一只敌方怪物，对其造成4点伤害；若其仍存活且正在部署，使其剩余部署时间增加2s。"},"meshling":{"name":"织线幼灵","short":"织线幼灵","kind":"unit","faction":"weave","deploy":4,"atk":1,"hp":3,"text":"此牌名的①②效果每回合各只能使用一次。①登场时可发动，选择另一张己方部署中的牌，使其剩余部署时间减少2s。②此牌登场后，另一张己方牌完成部署时，使此牌当前与最大生命增加1。"},"weaveanchor":{"name":"锚定构体","short":"锚定构体","kind":"unit","faction":"weave","deploy":7,"atk":2,"hp":5,"text":"此牌名的②效果每回合只能使用一次。①登场时，获得2点护盾。②此牌登场后，另一张己方怪物被除外时，使己方角色回复2点生命。"},"weaveloom":{"name":"残网重织","short":"残网重织","kind":"spell","faction":"weave","deploy":5,"text":"此牌名的①②效果每回合各只能使用一次。①倒计时结束时，抽一张牌，并使己方剩余部署时间最长的另一张牌剩余部署时间减少2s。②因回合结束被除外时，使己方角色回复2点生命。"},"weaveseed":{"name":"记忆结种","short":"记忆结种","kind":"unit","faction":"weave","deploy":10,"atk":3,"hp":5,"text":"此牌名的①②效果每回合各只能使用一次。①登场时可发动，将己方墓地一只基础部署时间不超过7s的魔网怪物加入手牌。②此牌被除外时，抽一张牌。"},"lantern":{"name":"持灯者","short":"持灯者","kind":"unit","faction":"neutral","deploy":4,"atk":1,"hp":4,"text":"①登场时，抽一张牌。②己方回合开始时，若此牌已登场，获得1点护盾。"},"broker":{"name":"记忆易货","short":"记忆易货","kind":"spell","faction":"neutral","deploy":3,"text":"此牌名的①效果每回合只能使用一次。①倒计时结束时可发动，将一张手牌送入墓地作为代价，抽两张牌。"},"wayfarer":{"name":"拾遗行者","short":"拾遗行者","kind":"unit","faction":"neutral","deploy":6,"atk":2,"hp":4,"text":"此牌名的①②效果每回合各只能使用一次。①登场时可发动，选择己方墓地一只基础攻击不超过2的怪物，将其放回卡组底，并使己方角色回复2点生命。②此牌从场上送入墓地时，抽一张牌。"},"sundial":{"name":"裂纹日晷","short":"裂纹日晷","kind":"spell","faction":"neutral","deploy":8,"text":"此牌名的①②效果每回合各只能使用一次。①倒计时结束时，使其他己方部署中的牌剩余部署时间各减少1s，然后抽一张牌。②因回合结束被除外时，抽一张牌。"},"cinderkeeper":{"name":"拾灰祭徒","short":"拾灰祭徒","kind":"unit","deploy":4,"atk":1,"hp":3,"text":"此牌名的①②效果每回合各只能使用一次。①登场时可发动，从卡组将一只烬契怪物送入墓地。②此牌进入墓地时，使己方角色回复1点生命。"},"ashvessel":{"name":"藏烬容器","short":"藏烬容器","kind":"unit","deploy":6,"atk":2,"hp":4,"text":"此牌名的①②效果每回合各只能使用一次。①此牌进入墓地时可发动，将此牌除外作为代价，将己方墓地一张烬契魔法加入手牌。②此牌被除外时，使己方剩余部署时间最长的一张牌剩余部署时间减少2s。"},"soulkiln":{"name":"余魂窑","short":"余魂窑","kind":"spell","deploy":8,"text":"此牌名的①②效果每回合各只能使用一次。①此牌部署期间，有己方怪物进入墓地时，给予敌方角色1点伤害。②倒计时结束时可发动，从卡组将一只烬契怪物送入墓地。"},"ashharvester":{"name":"归灰收割者","short":"归灰收割者","kind":"unit","deploy":9,"atk":3,"hp":5,"text":"此牌名的①②效果每回合各只能使用一次。①登场时可发动，将己方除外区一张烬契牌放回卡组底；此牌攻击、当前与最大生命各增加1，己方角色回复2点生命。②此牌登场后，有己方怪物进入墓地时，此牌攻击增加1。"},"relayrider":{"name":"接力骑手","short":"接力骑手","kind":"unit","faction":"garrison","deploy":4,"atk":2,"hp":2,"text":"此牌名的①②效果每回合各只能使用一次。①登场时可发动，使另一只己方已登场怪物回到手牌。②此牌从场上回到手牌时，抽一张牌。"},"quartermaster":{"name":"雪线整备官","short":"雪线整备官","kind":"unit","faction":"garrison","deploy":6,"atk":1,"hp":5,"text":"此牌名的①②效果每回合各只能使用一次。①登场时可发动，选择手牌一只雪线怪物，使其下一次部署时间减少2s，最低1s。②此牌在场上时，另一张己方牌从场上回手，使己方场上所有怪物各获得1点护盾。"},"rearguard":{"name":"断后卫兵","short":"断后卫兵","kind":"unit","faction":"garrison","deploy":7,"atk":2,"hp":6,"text":"此牌名的②效果每回合只能使用一次。①登场时，获得2点护盾。②此牌从场上回到手牌时，使己方角色回复3点生命。"},"snowdispatch":{"name":"轮换调令","short":"轮换调令","kind":"spell","faction":"garrison","deploy":3,"text":"此牌名的①②效果每回合各只能使用一次。①倒计时结束时可发动，使一只己方已登场怪物回到手牌，再使己方剩余部署时间最长的一张牌剩余部署时间减少3s。②此牌在墓地时，己方怪物从场上回手，可将此牌除外作为代价，将己方墓地一只雪线怪物加入手牌。"}});
// END EXPANSION_CARDS
const DECK_COUNTS={reignite:0,command:0,imp:3,sacrifice:3,rebirth:2,guard:3,demon:1,hell:3,furnace:2,amulet:2,ritual:2,recall:3,ember:3,echo:3,vanguard:0,bulwark:0,medic:0,veteran:0,breaker:0,relief:0,patrol:0,scribe:0,rewinder:0,edict:0,reprieve:0,arbiter:0,delaynote:0,ceasefire:0,borrowed:0,archive:0,seal:0,recorder:0};
Object.assign(DECK_COUNTS,{"traveler": 0, "understudy": 0, "courier": 0, "tomorrow": 0, "contract": 0, "evacuate": 0, "offbeat": 0, "monument": 0});
// BEGIN EXPANSION_COUNTS
Object.assign(DECK_COUNTS,{"spark":0,"filament":0,"shell":0,"pulse":0,"mend":0,"knot":0,"siegewalker":0,"fracture":0,"meshling":0,"weaveanchor":0,"weaveloom":0,"weaveseed":0,"lantern":0,"broker":0,"wayfarer":0,"sundial":0,"cinderkeeper":0,"ashvessel":0,"soulkiln":0,"ashharvester":0,"relayrider":0,"quartermaster":0,"rearguard":0,"snowdispatch":0});
// END EXPANSION_COUNTS
const SCHEMA=[['turnSeconds','基础回合时长（秒）',20,2,120,1,'回合'],['startingPlayer','首回合玩家（0 我方 / 1 对手）',0,0,1,1,'回合'],['matchSeconds','对局总时长（秒）',180,30,600,10,'全局'],['startHealth','英雄初始生命',30,5,100,1,'全局'],['boardSlots','每方场地格数',6,3,10,1,'全局'],['handLimit','手牌上限',10,3,20,1,'卡组'],['startHand','初始手牌数',6,1,15,1,'卡组'],['drawInterval','己方回合补牌间隔（秒）',4,.5,30,.5,'卡组'],['deployScale','部署时间倍率',1,.25,3,.05,'部署'],['responseWindow','效果响应窗口（秒）',1,.25,5,.25,'效果'],['choiceWindow','可选触发选择时间（秒）',6,1,20,1,'效果'],['firstAttackDelay','登场后首次攻击等待（秒）',1,0,10,.25,'攻击'],['attackCooldown','己方回合攻击冷却（秒）',4,.5,15,.5,'攻击'],['attacksPerRecharge','冷却恢复的攻击次数',1,1,5,1,'攻击'],['attackWindup','攻击预告时间（秒）',1.5,.25,6,.25,'攻击'],['botInterval','电脑决策间隔（秒）',1,.25,5,.25,'实验'],['seed','随机种子',42,0,4294967295,1,'实验']];
const DEFAULT={...Object.fromEntries(SCHEMA.map(x=>[x[0],x[2]])),blockers:true,retaliation:true,bot:true,aiVsAi:false,fixedOpening:true,deckCounts:DECK_COUNTS,cards:CARDS};
function config(raw={}){const old=raw.cards?.breaker;
if(old?.text&&old.deploy===30&&old.atk===3&&old.hp===6&&!raw.cards?.command?.spellType)raw={...raw,cards:{...raw.cards,breaker:{...old,deploy:25}}};
const c=JSON.parse(JSON.stringify(DEFAULT));
c.savedDecks={};
for(const [id,entry]of Object.entries(raw.savedDecks||{})){if(!/^saved:[a-zA-Z0-9_-]+$/.test(id))throw Error('卡组编号无效');
const counts={};
for(const k of Object.keys(CARDS)){const n=Number(entry.counts?.[k]??0);
if(!Number.isInteger(n)||n<0||n>6)throw Error('每种卡须为0至6张');
counts[k]=n;}if(!Object.values(counts).some(Boolean))throw Error('卡组不能为空');
c.savedDecks[id]={name:String(entry.name||'未命名卡组').slice(0,60),counts};}c.deckTypes=[0,1].map(o=>['custom','time','beat','control','spellcontrol','weave','warband'].includes(raw.deckTypes?.[o])||Object.hasOwn(c.savedDecks,raw.deckTypes?.[o])?raw.deckTypes[o]:'custom');
for(const[k,,d,min,max,step]of SCHEMA){const n=Number(raw[k]??d);
if(!Number.isFinite(n))throw Error(k+' 数值无效');
c[k]=Math.max(min,Math.min(max,step===1?Math.round(n):n));}for(const k of['bot','aiVsAi','fixedOpening'])if(typeof raw[k]==='boolean')c[k]=raw[k];
if(c.aiVsAi)c.bot=true;
c.startHand=Math.min(c.startHand,c.handLimit);
for(const[id,d]of Object.entries(CARDS))for(const k of['deploy','atk','hp'])if(k in d){const n=Number(raw.cards?.[id]?.[k]??d[k]);
if(!Number.isFinite(n))throw Error('卡牌数值无效');
c.cards[id][k]=Math.max(k==='deploy'?.1:k==='hp'?1:0,Math.min(60,n));}for(const k of Object.keys(CARDS)){const n=Number(raw.deckCounts?.[k]??DECK_COUNTS[k]);
if(!Number.isInteger(n)||n<0||n>6)throw Error("卡组张数应为0至6的整数");
c.deckCounts[k]=n;}return c;}
class Game{
constructor(raw){this.c=config(raw);
this.now=0;
this.acc=0;
this.turn=1;
this.active=this.c.startingPlayer;
this.turnEndsAt=this.c.turnSeconds;
this.running=false;
this.ended=false;
this.result='';
this.seq=0;
this.rng=this.c.seed;
this.events=[];
this.combatHits=[];
this.effects=[];
this.interactiveOrdering=false;
this.orderRequest=null;
this.triggerRequest=null;
this.interactiveTriggers=false;
this.searchResults=[];
this.choices=[];
this.exiled=[];
this.recallExileUsed=[false,false];
this.history=[];
this.used=new Set();
this.graveCount=[0,0];
this.graveLedger={1:this.graveCount};
this.closing=false;
this.metrics={played:[0,0],attacks:[0,0],hits:[0,0],effects:[0,0],burnedDraws:[0,0],exiled:[0,0]};
this.p=[0,1].map(owner=>({owner,name:owner?'对手':'我方',hp:this.c.startHealth,maxHp:this.c.startHealth,hand:[],deck:[],grave:[],board:Array(this.c.boardSlots).fill(null),nextDraw:this.c.drawInterval,nextBot:this.c.botInterval,bank:0}));
for(const p of this.p){for(const key of Object.keys(CARDS))for(let i=0;
i<this.deckCountsFor(p.owner)[key];
i++)p.deck.push(this.card(p.owner,key));
for(let i=p.deck.length-1;
i>0;
i--){const j=Math.floor(this.random()*(i+1));[p.deck[i],p.deck[j]]=[p.deck[j],p.deck[i]];}const opening=this.c.deckTypes[p.owner]==='spellcontrol'?['recorder','delaynote','ceasefire','borrowed','archive','seal']:this.c.deckTypes[p.owner]==='control'?['patrol','scribe','rewinder','edict','reprieve','arbiter']:this.c.deckTypes[p.owner]==='beat'?['vanguard','bulwark','medic','veteran','breaker','relief']:['imp','furnace','hell','amulet','ritual','sacrifice'];
for(let i=0;
i<this.c.startHand;
i++)(this.draw(p.owner,this.c.fixedOpening?opening[i]:null)||this.draw(p.owner));}this.log('烬契 / 雪线 · 己方入墓/除外统计 · 交替回合 · 仅当前玩家主动行动');
this.setSelectedOpening(raw?.selectedDeckLimit??60);}
id(){return ++this.seq;} random(){this.rng=(Math.imul(this.rng,1664525)+1013904223)>>>0;
return this.rng/4294967296;} card(owner,key){return{id:this.id(),owner,key,kind:this.c.cards[key].kind};} log(text){this.history.push({time:+this.now.toFixed(2),text});}
ref(o,u){return{owner:o,id:u?.id??'hero'};} get(r){if(!r||!this.p[r.owner])return null;
return r.id==='hero'?this.p[r.owner]:this.p[r.owner].board.find(u=>u?.id===r.id)||null;} locate(id){for(const p of this.p)for(const zone of['board','hand','deck','grave']){const u=p[zone].find(x=>x?.id===id);
if(u)return{u,zone,p};}return null;} field(){return this.p.flatMap(p=>p.board.filter(Boolean));} remaining(u){return Math.max(0,u.readyAt-this.now);}
draw(o,key){const p=this.p[o];
if(p.hand.length>=this.c.handLimit){this.metrics.burnedDraws[o]++;
return false;}const i=key?p.deck.findIndex(u=>u.key===key):0;
if(i<0||!p.deck.length)return false;
p.hand.push(p.deck.splice(i,1)[0]);
return true;}
addGenerated(o,key){const u=this.card(o,key);
if(this.p[o].hand.length<this.c.handLimit){this.p[o].hand.push(u);
this.log(this.p[o].name+'获得「'+this.c.cards[key].short+'」');}else{this.log('手牌已满，生成卡送墓');
this.sendGrave(u);}}
search(o,key,source='双轨刻写',preferredId){const p=this.p[o];
let i=preferredId===undefined?-1:p.deck.findIndex(u=>u.id===preferredId);
if(i<0)i=p.deck.findIndex(u=>u.key===key);
const result={time:this.now,owner:o,source,key,id:null,outcome:'missing'};
if(i<0){this.log(p.name+'「'+source+'」检索失败：卡组没有「'+this.c.cards[key].short+'」');}else{const u=p.deck.splice(i,1)[0];
result.id=u.id;
if(p.hand.length<this.c.handLimit){p.hand.push(u);
result.outcome='hand';
this.log(p.name+'「'+source+'」检索成功：「'+this.c.cards[u.key].short+'」加入手牌');}else{result.outcome='overflow';
this.log(p.name+'「'+source+'」检索「'+this.c.cards[u.key].short+'」，手牌已满，送入墓地');
this.sendGrave(u);}}this.searchResults.push(result);
return result;}

usage(u,n,scope='card'){return this.turn+':'+u.owner+':'+(scope==='name'?u.key:u.id)+':'+n;} canUse(u,n,scope){return !this.used.has(this.usage(u,n,scope));} spend(u,n,scope){this.used.add(this.usage(u,n,scope));}
targets(o,key){return this.c.cards[key].target?this.p[o].board.filter(u=>u?.state==='deploying').map(u=>this.ref(o,u)):[];}
play(o,id,target,slot){if(o!==this.active||!this.running||this.ended)return false;
const p=this.p[o],i=p.hand.findIndex(u=>u.id===id);
if(i<0)return false;
const u=p.hand[i],d=this.c.cards[u.key];
slot=slot??this.selectedFirstSlot(o);
if(!this.selectedSlotOpen(o,slot))return false;
if(d.unique&&p.board.some(x=>x?.key===u.key))return false;
if(d.target&&!this.targets(o,u.key).some(r=>r.id===target?.id&&r.owner===target?.owner))return false;
if(u.key==='recall'&&!this.validRecall(u,target))return false;
p.hand.splice(i,1);
if(u.key==='recall'){this.spend(u,1,'name');
u.recallTarget={zone:target.zone,id:target.id};
if(target.zone==='exiled')this.recallExileUsed[o]=true;
for(const id of target.costIds)this.sendGrave(p.hand.find(x=>x.id===id));}Object.assign(u,{state:'deploying',readyAt:this.now+d.deploy*this.c.deployScale,atk:d.atk,hp:d.hp,maxHp:d.hp,charges:0});
p.board[slot]=u;
this.metrics.played[o]++;
this.log(p.name+'入场「'+d.short+'」');
if(u.key==='imp'&&this.canUse(u,1)){this.spend(u,1);
this.activate(u,'imp1');}if(d.target)this.activate(u,u.key,{target});
return true;}
activate(u,code,data={}){const e={id:this.id(),owner:u.owner,sourceId:u.id,key:u.key,code,data,createdAt:this.now,at:this.now+this.c.responseWindow,turn:this.turn};
this.effects.push(e);
this.metrics.effects[u.owner]++;
this.log(this.p[u.owner].name+'发动「'+this.c.cards[u.key].short+'」'+code.replace(/\D/g,''));
return e;}
offer(u,code){const c={id:this.id(),owner:u.owner,sourceId:u.id,key:u.key,code,until:this.now+this.c.choiceWindow,turn:this.turn};
this.choices.push(c);
return c;} sourceOnField(id){return this.field().find(u=>u.id===id);}
canAbility(u,n){if(!u||!this.sourceOnField(u.id))return false;
if(u.owner!==this.active&&!(u.key==='hell'&&n===3)&&!(u.key==='guard'&&n===1))return false;
if(u.key==='guard')return n===1&&u.state==='ready'&&this.canUse(u,1,'name')&&this.guardTargets(u).length>0;
const pending=u.state==='deploying'&&this.remaining(u)>0;
if(u.key==='hell'&&n===1)return pending&&this.remaining(u)<5&&this.canUse(u,1,'name')&&this.p[u.owner].deck.some(x=>x.kind==='unit');
if(u.key==='hell'&&n===3)return pending&&this.canUse(u,3,'name')&&this.effects.some(e=>e.owner!==u.owner&&e.at>this.now);
if(u.key==='furnace')return n===1&&pending&&this.remaining(u)>=2&&this.p[u.owner].board.some(x=>x?.state==='deploying');
if(u.key==='amulet')return n===1&&pending&&this.p[u.owner].board.some(x=>x?.state==='deploying');
if(['sacrifice','rebirth'].includes(u.key))return n===1&&u.state==='ready'&&this.p[u.owner].board.some(x=>this.isDeployedMonster(x)&&x.id!==u.id);
if(u.key==='demon')return n===1&&u.state==='ready'&&this.canUse(u,1);
return false;}
abilityTargets(u,n){if(!u)return[];
if(u.key==='guard')return this.guardTargets(u);
if(u.key==='hell'&&n===1)return this.p[u.owner].deck.filter(x=>x.kind==='unit');
if(['furnace','amulet'].includes(u.key))return this.p[u.owner].board.filter(x=>x?.state==='deploying');
if(['sacrifice','rebirth'].includes(u.key))return this.p[u.owner].board.filter(x=>this.isDeployedMonster(x)&&x.id!==u.id);
return[];}
useAbility(o,id,n,targetId){if(!this.running||this.ended)return false;
const u=this.sourceOnField(id);
if(u?.owner!==o||!this.canAbility(u,n))return false;
const targets=this.abilityTargets(u,n);
if(targets.length&&!targets.some(x=>x.id===targetId))return false;
if(u.key==='guard'){this.spend(u,1,'name');
this.activate(u,'guard1',{eventId:targetId});}if(u.key==='hell'){this.spend(u,n,'name');
this.activate(u,'hell'+n,n===1?{deckId:targetId}:{});}if(u.key==='furnace'){u.readyAt-=2;
this.activate(u,'furnace1',{target:{owner:o,id:targetId}});}if(u.key==='amulet'){this.sendGrave(targets.find(x=>x.id===targetId));
this.activate(u,'amulet1');}if(['sacrifice','rebirth','demon'].includes(u.key)){if(u.key==='demon')this.spend(u,1);
const data=u.key==='demon'?{damage:u.atk+u.hp}:{target:{owner:o,id:targetId}};
this.sendGrave(u);
this.activate(u,u.key+'1',data);}this.drain();
return true;}
choiceOptions(c){const loc=this.locate(c.sourceId),u=loc?.u;
if(!u||c.turn!==this.turn||c.until<this.now)return[];
if(c.code==='imp2')return loc.zone==='board'&&u.state==='ready'&&this.canUse(u,2)?this.p[c.owner].deck.filter(x=>x.kind==='unit').map(x=>({value:x.id,label:this.c.cards[x.key].short})):[];
if(loc.zone!=='grave')return[];
if(c.code!=='imp3'&&!this.canUse(u,2,'name'))return[];
if(c.code==='imp3')return[{value:1,label:'除外学徒，获得迟燃铭文'}];
if(c.code==='demon2')return[{value:10,label:'当前回合 +10秒'},{value:-10,label:'当前回合 −10秒'}];
const kind=c.code==='sacrifice2'?'spell':'unit';
return this.p[c.owner].deck.filter(x=>x.kind===kind).map(x=>({value:x.id,label:this.c.cards[x.key].short}));}
choose(o,id,value){if(!this.running||this.ended)return false;
const c=this.choices.find(x=>x.id===id&&x.owner===o);
if(!c||!this.choiceOptions(c).some(x=>x.value===value))return false;
const u=this.locate(c.sourceId).u;
this.choices=this.choices.filter(x=>x.id!==id);
if(c.code==='imp2'){this.spend(u,2);
this.activate(u,'imp2',{deckId:value});}else{if(c.code!=='imp3')this.spend(u,2,'name');
this.banish(u);
this.activate(u,c.code,{value,deckId:value,deckKey:this.p[o].deck.find(x=>x.id===value)?.key});}this.drain();
return true;} skip(o,id){this.choices=this.choices.filter(c=>c.id!==id||c.owner!==o);}
detach(u){delete u.redeployProtectedTurn;
const loc=this.locate(u.id);
if(!loc)return;
const i=loc.p[loc.zone].findIndex(x=>x?.id===u.id);
if(loc.zone==='board')loc.p.board[i]=null;
else loc.p[loc.zone].splice(i,1);
this.events=this.events.filter(e=>e.source.id!==u.id&&e.target.id!==u.id);}
sendGrave(u){if(!u||this.locate(u.id)?.zone==='grave')return;
const fromField=this.locate(u.id)?.zone==='board';
const listeners=this.field().filter(x=>x.key==='furnace'&&x.owner===u.owner&&x.id!==u.id);
this.detach(u);
u.state='grave';
this.p[u.owner].grave.push(u);
this.log(this.p[u.owner].name+'「'+this.c.cards[u.key].short+'」送墓');
if(u.key==='guard'&&fromField&&this.canUse(u,2,'name')){this.spend(u,2,'name');
this.activate(u,'guard2');}if(u.kind==='unit'){this.graveCount[u.owner]++;
for(const f of listeners)this.activate(f,'furnace2');
if(u.key==='imp')this.offer(u,'imp3');
if(['sacrifice','rebirth','demon'].includes(u.key)&&this.canUse(u,2,'name'))this.offer(u,u.key+'2');}if(u.key==='hell'&&this.canUse(u,2,'name')){this.spend(u,2,'name');
this.activate(u,'hell2',{countTurn:this.turn});}}
banish(u,listeners){const ls=listeners??this.field().filter(x=>x.key==='amulet'&&x.owner===u.owner);
this.detach(u);
u.state='exiled';
this.exiled.push({...u,turn:this.turn,time:this.now});
this.metrics.exiled[u.owner]++;
this.log(this.p[u.owner].name+'「'+this.c.cards[u.key].short+'」除外');
if(u.kind==='unit')for(const a of ls.filter(x=>x.owner===u.owner))this.activate(a,'amulet2',{targetTurn:this.turn+(u.owner===this.active?(this.closing?2:0):1)});}
damage(t,n){if(!t)return;
if(t===this.p[t.owner]&&this.turn<(t.guardUntilTurn||0)){this.log(this.p[t.owner].name+'灰盾护誓：角色伤害降为0');
return;}t.hp-=n;} moveDeckGrave(o,id){const u=this.p[o].deck.find(x=>x.id===id&&x.kind==='unit');
if(u)this.sendGrave(u);
else this.log('所选卡已不在卡组，效果落空');}
resolveEffect(e){const{owner:o,code,data:d}=e,u=this.sourceOnField(e.sourceId);
this.log('结算「'+this.c.cards[e.key].short+'」'+code.replace(/\D/g,''));
switch(code){case'ember2':this.damage(this.p[1-o],1);
break;
case'echo2':this.p[o].hp=Math.min(this.p[o].maxHp,this.p[o].hp+2);
break;
case'guard2':this.p[o].guardUntilTurn=this.turn+(this.active===o?2:1);
this.log(this.p[o].name+'获得灰盾护誓：直到己方下回合开始，角色受到的伤害为0');
break;
case'guard1':{const a=this.events.find(x=>x.id===d.eventId);
if(u?.state==='ready'&&a&&a.target.owner===o&&a.target.id!==u.id&&this.get(a.target)?.kind==='unit'){a.target=this.ref(o,u);
this.log('灰盾守誓者接替攻击目标');}else this.log('守卫拦截落空：攻击已结束或守卫已离场');
break;}
case'recall':{const t=d.target,zone=t?.zone==='grave'?this.p[o].grave:this.exiled;
const i=zone.findIndex(x=>x.id===t?.id&&x.owner===o&&x.kind==='unit');
if(i<0)this.log('余烬招还落空：目标已离开原区域');
else if(this.p[o].hand.length>=this.c.handLimit)this.log('余烬招还失败：手牌已满，目标留在原区域');
else{const card=zone.splice(i,1)[0];
card.state='hand';
this.p[o].hand.push(card);
this.onCardReturned(card);
this.log('余烬招还：'+this.c.cards[card.key].short+'回到手牌，需重新部署');}if(u)this.sendGrave(u);
break;}
case'imp1':this.addGenerated(o,'ember');
break;
case'ember':case'echo':{const t=this.get(d.target);
if(t?.state==='deploying')t.readyAt=Math.max(this.now,t.readyAt+(code==='echo'?3:-3));
break;}case'imp2':case'hell1':this.moveDeckGrave(o,d.deckId);
break;
case'hell2':this.damage(this.p[1-o],(this.graveLedger[d.countTurn]?.[o]||0)*3);
break;
case'hell3':if(u?.state==='deploying')u.readyAt+=5;
break;
case'furnace1':{const t=this.get(d.target);
if(t?.state==='deploying')this.sendGrave(t);
break;}case'furnace2':this.damage(this.p[1-o],1);
break;
case'amulet1':if(u?.state==='deploying')u.readyAt+=3;
break;
case'amulet2':if(this.active===o&&this.turn>=d.targetTurn)this.turnEndsAt+=3;
else this.p[o].bank+=3;
break;
case'ritual':this.search(o,'ember');
this.search(o,'echo');
if(u)this.sendGrave(u);
break;
case'imp3':this.addGenerated(o,'echo');
break;
case'sacrifice1':case'rebirth1':{const t=this.get(d.target);
if(this.isDeployedMonster(t)){if(code==='sacrifice1')t.atk+=2;
else{t.hp+=2;
t.maxHp+=2;}}break;}case'sacrifice2':case'rebirth2':{const key=d.deckKey||this.p[o].deck.find(x=>x.id===d.deckId)?.key;
if(key)this.search(o,key,this.c.cards[e.key].short,d.deckId);
break;}case'demon1':this.damage(this.p[1-o],d.damage);
break;
case'demon2':this.turnEndsAt=Math.max(this.now,this.turnEndsAt+d.value);
break;}}
resolve(u){if(u.kind==='unit'){delete u.redeployProtectedTurn;
u.state='ready';
u.rechargeAt=this.now+this.c.firstAttackDelay;
this.log(this.p[u.owner].name+'「'+this.c.cards[u.key].short+'」登场');
if(u.key==='imp'&&this.canUse(u,2))this.offer(u,'imp2');}else if(['ritual','recall'].includes(u.key)){u.state='resolving';
this.activate(u,u.key,u.key==='recall'?{target:u.recallTarget}:{});}else this.sendGrave(u);}
attackTargets(o){if(this.turn===1)return [];
const units=this.p[1-o].board.filter(this.isDeployedMonster);
return[...(!units.length?[this.ref(1-o)]:[]),...units.map(u=>this.ref(1-o,u))];}
attack(o,id,target){const u=this.get({owner:o,id});
if(this.turn===1||o!==this.active||!this.running||this.ended||u?.state!=='ready'||u.kind!=='unit'||u.charges<1||this.events.some(e=>e.source.id===id)||!this.attackTargets(o).some(r=>r.id===target?.id&&r.owner===target?.owner))return false;
u.charges--;
if(!u.charges)u.rechargeAt=this.now+this.attackInterval(u);
this.events.push({id:this.id(),owner:o,source:this.ref(o,u),target,at:this.now+this.c.attackWindup});
this.metrics.attacks[o]++;
return true;}
clean(){const dead=this.field().filter(u=>u.kind==='unit'&&u.hp<=0).sort((a,b)=>Number(b.owner===this.active)-Number(a.owner===this.active)||a.id-b.id);
for(const u of dead)this.sendGrave(u);
this.events=this.events.filter(e=>this.get(e.source)&&this.get(e.target));
this.choices=this.choices.filter(c=>c.turn===this.turn&&c.until>=this.now&&this.choiceOptions(c).length);}
finish(checkTime=true){if(this.ended)return;
if(this.p.some(p=>p.hp<=0)||(checkTime&&this.now>=this.matchDeadline()-1e-8)){this.ended=true;
this.running=false;
const[a,b]=this.p;
this.result=a.hp<=0&&b.hp<=0?'平局':a.hp<=0?'对手获胜':b.hp<=0?'我方获胜':a.hp===b.hp?'终刻裁决 · 平局':a.hp>b.hp?'终刻裁决 · 我方获胜':'终刻裁决 · 对手获胜';
this.log(this.result);}}
prepareTriggerChoice(){
 if(!this.interactiveTriggers||this.confirmingTriggers||this.ended)return false;
 if(this.triggerRequest)return true;
 for(const owner of [this.active,1-this.active]){if(owner===0?this.c.aiVsAi:this.c.bot)continue;
 const choices=this.choices.filter(c=>c.owner===owner&&this.choiceOptions(c).length);
 if(choices.length){this.triggerRequest={owner,ids:choices.map(c=>c.id)};
this.running=false;
this.acc=0;
return true;}}
 return false;
}
confirmTriggers(owner,selections){
 const r=this.triggerRequest;
if(!r||r.owner!==owner||!Array.isArray(selections)||new Set(selections.map(s=>s.id)).size!==selections.length||selections.some(s=>!r.ids.includes(s.id)))return false;
 const trial=Object.assign(Object.create(Game.prototype),JSON.parse(JSON.stringify(this)));
trial.used=new Set(this.used);
trial.graveLedger[trial.turn]=trial.graveCount;
trial.confirmingTriggers=true;
trial.running=true;
trial.triggerRequest=null;
 for(const s of selections)if(!trial.choose(owner,s.id,s.value))return false;
 for(const id of r.ids)trial.skip(owner,id);
 trial.confirmingTriggers=false;
trial.acc=0;
Object.assign(this,trial);
this.prepareEffectOrder();
return true;
}
prepareEffectOrder(){
 if(this.prepareTriggerChoice())return true;
if(!this.interactiveOrdering||this.ended)return false;
if(this.orderRequest)return true;
 const groups=new Map();
for(const e of this.effects){if(e.orderConfirmed)continue;
const key=e.owner+':'+e.createdAt;
const list=groups.get(key)||[];
list.push(e);
groups.set(key,list);}
 const batches=[...groups.values()].filter(x=>x.length>1||(this.interactiveTriggers&&['breaker1','imp1','ember','echo','ritual','recall','hell2','furnace2','amulet2','guard2','veteran1','recorder2','courier2','understudy2','contract1','evacuate2','spark1','filament1','shell1','pulse1','mend1','knot1','meshling2','weaveanchor1','weaveanchor2','weaveloom1','weaveloom2','weaveseed2','lantern1','lantern2','wayfarer2','sundial1','sundial2','cinderkeeper2','ashvessel2','soulkiln1','ashharvester2','relayrider2','quartermaster2','rearguard1','rearguard2','siegewalker1','siegewalker2'].includes(x[0].code))).sort((a,b)=>a[0].at-b[0].at||Number(b[0].owner===this.active)-Number(a[0].owner===this.active)||a[0].id-b[0].id);
 for(const batch of batches){const owner=batch[0].owner,ids=batch.map(e=>e.id).sort((a,b)=>a-b);
if(owner===0?this.c.aiVsAi:this.c.bot){this.applyEffectOrder(owner,ids);
continue;}
 this.orderRequest={owner,ids,createdAt:batch[0].createdAt};
this.running=false;
this.acc=0;
this.log(this.p[owner].name+'选择同一时点效果的发动顺序（后发动先结算）');
return true;}
 return false;
}
applyEffectOrder(owner,ids){const slots=[...ids].sort((a,b)=>a-b);
ids.forEach((id,i)=>{const e=this.effects.find(x=>x.id===id);
e.orderConfirmed=true;
e.sortId=slots[slots.length-1-i];
e.chainLink=i+1;});
this.log(this.p[owner].name+'发动顺序：'+ids.map((id,i)=>{const e=this.effects.find(x=>x.id===id);
return (i+1)+'.'+this.c.cards[e.key].short+e.code.replace(/\D/g,'');}).join(' → ')+'；逆序结算');}
confirmEffectOrder(owner,ids){const r=this.orderRequest;
if(!r||r.owner!==owner||!Array.isArray(ids)||ids.length!==r.ids.length||new Set(ids).size!==ids.length||ids.some(id=>!r.ids.includes(id)||!this.effects.some(e=>e.id===id)))return false;
 this.applyEffectOrder(owner,ids);
this.orderRequest=null;
this.acc=0;
this.running=true;
this.prepareEffectOrder();
return true;
}

drain(){if(this.confirmingTriggers)return;
while(!this.ended){const queue=[...[...this.field(),...this.snowlineTimedCards()].filter(u=>u.state==='deploying'&&u.readyAt<=this.now+1e-8).map(u=>({type:'deploy',at:u.readyAt,owner:u.owner,id:u.id,u})),...this.selectedCrossings(),...this.events.filter(e=>e.at<=this.now+1e-8).map(e=>({...e,type:'attack',e})),...this.effects.filter(e=>e.at<=this.now+1e-8).map(e=>({...e,type:'effect',e}))];
queue.sort((a,b)=>Math.ceil((a.at-1e-8)*20)-Math.ceil((b.at-1e-8)*20)||Number(b.owner===this.active)-Number(a.owner===this.active)||(a.sortId??a.id)-(b.sortId??b.id));
const n=queue[0];
if(!n)break;
if(n.type!=='deploy'&&this.prepareTriggerChoice())break;
if(n.type==='deploy')this.resolve(n.u);
else if(n.type==='selectedCross')this.resolveSelectedCrossing(n.e);
else if(n.type==='effect'){this.effects=this.effects.filter(e=>e.id!==n.id);
this.resolveEffect(n.e);}else{this.events=this.events.filter(e=>e.id!==n.id);
const a=this.get(n.source),b=this.get(n.target);
if(this.isDeployedMonster(a)&&b&&(n.target.id==='hero'||this.isDeployedMonster(b))){if(n.target.id==='hero'&&this.p[n.target.owner].board.some(this.isDeployedMonster)){this.relicBlockedDirect?.(a);
this.log('直接攻击取消：对方场上出现怪物，已消耗次数不返还');
continue;}const [attackPower,defendPower]=this.relicCombatPowers?.(a,b,this.attackDamage(a,b),b.kind==='unit'?b.atk:0)??[this.attackDamage(a,b),b.kind==='unit'?b.atk:0];
this.combatHits.push({id:n.id,time:this.now,source:{...n.source},target:{...n.target},damage:attackPower});
if(this.combatHits.length>64)this.combatHits.shift();
const attackerHp=a.hp,targetHp=b.hp;
this.battleDamage(b,attackPower,a);
if(b.kind==='unit')this.battleDamage(a,defendPower,b);
this.relicCombatResolved?.(a,b,attackerHp,targetHp);
this.afterPrimaryAttack(a,b,targetHp);
this.combatHits.at(-1).counterDamage=Math.max(0,attackerHp-a.hp);
this.metrics.hits[a.owner]++;}}this.clean();
this.finish(false);}}
keepsRedeployment(u){return u?.state==='deploying'&&u.owner!==this.active&&u.redeployProtectedTurn===this.turn;}
banishesAtTurnEnd(u){return u?.state==='deploying'&&!this.keepsRedeployment(u);}
risksTurnEndBanishment(u){return this.banishesAtTurnEnd(u)&&(u.owner!==this.active||u.readyAt>this.turnEndsAt+1e-8);}
endTurn(){if(this.events.length){this.log('回合结束，尚未命中的攻击取消，不返还次数');
this.events=[];}this.closing=true;
const pending=this.field().filter(u=>this.banishesAtTurnEnd(u)),listeners=this.field().filter(u=>u.key==='amulet');
for(const u of pending)this.banish(u,listeners);
this.closing=false;
this.log('第 '+this.turn+' 回合结束 · 结算未完成部署');
this.turn++;
this.active=1-this.active;
this.turnEndsAt=this.now+this.c.turnSeconds+this.p[this.active].bank;
this.p[this.active].bank=0;
this.graveCount=[0,0];
this.graveLedger[this.turn]=this.graveCount;
this.used.clear();
this.choices=[];
this.log('第 '+this.turn+' 回合 · '+this.p[this.active].name+'优先');
if(this.autoRoundPause&&!this.c.aiVsAi){this.roundPausePending=this.turn;
this.running=false;
this.acc=0;}}
requestEndTurn(o){if(!this.running||this.ended||o!==this.active)return false;
if(this.events.length||this.effects.length)return false;
this.endTurn();
this.clean();
return true;}
step(){this.now=+(this.now+.05).toFixed(6);
const other=this.p[1-this.active];
other.nextDraw+=.05;
for(const u of other.board.filter(Boolean)){if(u.state==='deploying')u.readyAt+=.05;
if(u.state==='ready'&&Number.isFinite(u.rechargeAt))u.rechargeAt+=.05;}for(const p of this.p)if(p.owner===this.active&&this.now+1e-8>=p.nextDraw){this.drawSelectedScheduled(p.owner);
p.nextDraw+=this.c.drawInterval;}this.drain();
if(this.ended||this.prepareEffectOrder())return;
for(const u of this.field())if(u.owner===this.active&&u.state==='ready'&&u.charges===0&&u.rechargeAt<=this.now+1e-8)u.charges=this.c.attacksPerRecharge;
if(this.now>=this.turnEndsAt-1e-8)this.endTurn();
this.clean();
this.finish();
for(const o of [this.active,1-this.active])if(!this.ended&&(o===0?this.c.aiVsAi:this.c.bot)&&this.now+1e-8>=this.p[o].nextBot){this.p[o].nextBot=this.now+this.c.botInterval;
this.bot(o);}}
tick(dt){if(this.roundPausePending){this.running=false;
return;}if(!this.running||this.ended)return;
if(this.prepareEffectOrder())return;
this.acc+=Math.max(0,dt);
while(this.acc+1e-9>=.05&&this.running){if(this.prepareEffectOrder())break;
this.acc-=.05;
this.step();}if(this.running)this.prepareEffectOrder();}
aiPick(items,score){return items.map(x=>({x,score:score(x)})).filter(x=>Number.isFinite(x.score)).sort((a,b)=>b.score-a.score||(a.x.id??a.x.value??0)-(b.x.id??b.x.value??0))[0];}
aiView(o){const p=this.p[o],field=p.board.filter(Boolean);
return {p,field,ready:field.filter(u=>u.kind==='unit'&&u.state==='ready'),pending:field.filter(u=>u.state==='deploying'),budget:Math.max(0,Math.min(this.turnEndsAt,this.matchDeadline())-this.now),r:this.c.responseWindow};}
aiReason(o,text){this.log(this.p[o].name+' AI：'+text);}

handAbility(o,id){const u=this.p[o].hand.find(x=>x.id===id);
if(!this.running||this.ended||o!==this.active||!u||!['ember','echo'].includes(u.key)||!this.canUse(u,2,'name'))return false;
this.spend(u,2,'name');
this.sendGrave(u);
this.activate(u,u.key+'2');
return true;}
guardTargets(u){return this.events.filter(e=>e.owner!==u.owner&&e.target.owner===u.owner&&e.target.id!==u.id&&this.get(e.target)?.kind==='unit'&&e.at>this.now).map(e=>({id:e.id,key:this.get(e.target).key}));}
recallOptions(o){const marks=this.p[o].hand.filter(x=>['ember','echo'].includes(x.key));
const result=[];
if(marks.length)for(const u of this.p[o].grave.filter(x=>x.kind==='unit'))result.push({zone:'grave',id:u.id,key:u.key,costIds:marks.slice(0,1).map(x=>x.id)});
if(marks.length>=2&&!this.recallExileUsed[o])for(const u of this.exiled.filter(x=>x.owner===o&&x.kind==='unit'))result.push({zone:'exiled',id:u.id,key:u.key,costIds:marks.slice(0,2).map(x=>x.id)});
return result;}
validRecall(u,t){if(!t||!this.canUse(u,1,'name')||!['grave','exiled'].includes(t.zone))return false;
const n=t.zone==='grave'?1:2;
if(t.zone==='exiled'&&this.recallExileUsed[u.owner])return false;
const cards=t.zone==='grave'?this.p[u.owner].grave:this.exiled;
if(!cards.some(x=>x.id===t.id&&x.owner===u.owner&&x.kind==='unit'))return false;
return Array.isArray(t.costIds)&&t.costIds.length===n&&new Set(t.costIds).size===n&&t.costIds.every(id=>this.p[u.owner].hand.some(x=>x.id===id&&['ember','echo'].includes(x.key)));}
expansionBot(o){
 for(const u of this.p[o].board.filter(x=>x?.key==='guard'))if(this.canAbility(u,1)){const e=this.events.find(e=>this.guardTargets(u).some(t=>t.id===e.id)&&e.at>this.now+this.c.responseWindow&&((this.get(e.source)?.atk||0)>=this.get(e.target).hp||this.get(e.target).atk>u.atk));
if(e&&this.useAbility(o,u.id,1,e.id))this.aiReason(o,'守卫拦截攻击，保护主力');}
 if(o!==this.active)return false;
 const recall=this.p[o].hand.find(x=>x.key==='recall'&&this.canUse(x,1,'name'));
 if(recall&&this.p[o].board.includes(null)&&this.turnEndsAt-this.now>this.c.cards.recall.deploy*this.c.deployScale+this.c.responseWindow){const choices=this.recallOptions(o).filter(x=>x.key!=='demon'||this.turnEndsAt-this.now>45);
const pick=this.aiPick(choices,x=>({guard:9,imp:8,sacrifice:7,rebirth:7,demon:5}[x.key]||0)-(x.zone==='exiled'?3:0));
if(pick&&this.p[o].board.filter(x=>x?.kind==='unit').length<3&&this.play(o,recall.id,pick.x)){this.aiReason(o,'消耗多余铭文，回收怪物重新部署');
return true;}}
 for(const u of this.p[o].hand){if(!['ember','echo'].includes(u.key)||!this.canUse(u,2,'name'))continue;
const lethal=u.key==='ember'&&this.p[1-o].hp<=1;
const excess=this.p[o].hand.filter(x=>x.key===u.key).length>=2;
const unneeded=this.aiPlan(o,u.key).score<=0;
if((lethal||((excess||unneeded)&&(u.key==='ember'||this.p[o].hp<=this.p[o].maxHp-2)))&&this.handAbility(o,u.id)){this.aiReason(o,u.key==='ember'?'余烬转化为伤害':'回响转化为生命');
return true;}}
 return false;
}

aiPlan(o,key){const v=this.aiView(o),d=this.c.cards[key],duration=d.deploy*this.c.deployScale,free=v.p.hand.length<this.c.handLimit;
 if(key==='recall')return {score:-100};
if(d.unique&&v.field.some(u=>u.key===key))return {score:-100};
 if(d.target){const best=this.aiPick(v.pending,t=>{const rem=this.remaining(t);
if(rem<=v.r+.05)return -100;
 if(key==='ember'){if(t.kind==='unit')return 7+(rem>v.budget&&rem-3<=v.budget?8:0)+(t.key==='demon'?3:0);
if(t.key==='hell')return this.graveCount[o]>0?6+this.graveCount[o]:-10;
if(t.key==='ritual')return free?4:-10;
return -10;}
 if(key==='echo'){if(!['furnace','amulet','hell'].includes(t.key)||rem+3>v.budget)return -10;
if(t.key==='hell')return this.graveCount[o]*3>=this.p[1-o].hp?-20:(rem<4&&v.pending.some(x=>x.kind==='unit')?4:-5);
return rem<5&&v.pending.some(x=>x.kind==='unit')?7:-5;}return -100;});
return best?{score:best.score,target:this.ref(o,best.x)}:{score:-100};}
 if(duration>v.budget){const core=v.pending.find(u=>['furnace','amulet'].includes(u.key)&&this.remaining(u)>v.r+2);
const noFodder=!v.pending.some(u=>u.kind==='unit');
return {score:d.kind==='unit'&&core&&noFodder&&v.budget>2*v.r+2?2:-100};}
 if(d.kind==='unit')return {score:({imp:9,sacrifice:7,rebirth:7,demon:13,guard:10}[key]||5)+(v.ready.length===0?5:0)};
 if(key==='ritual'){const found=['ember','echo'].filter(k=>v.p.deck.some(x=>x.key===k)).length;
if(!found||v.p.hand.length-1+found>this.c.handLimit)return {score:-20};
return {score:found*2+(v.pending.length?2:0)};}
 if(key==='hell')return {score:this.graveCount[o]>0?7+Math.min(12,this.graveCount[o]*2):(v.p.deck.some(x=>x.kind==='unit')?5:-10)};
 if(key==='furnace')return {score:v.pending.some(x=>x.kind==='unit')?8:v.p.hand.some(x=>x.kind==='unit')?4:-10};
 if(key==='amulet')return {score:v.pending.some(x=>x.kind==='unit')?5:v.p.hand.some(x=>x.kind==='unit')?2:-10};
return {score:-10};}
aiMillScore(o,u){const v=this.aiView(o);
if(u.key==='demon'){const need=v.pending.some(x=>this.remaining(x)>v.budget);
return this.canUse(u,2,'name')?(need?15:3):-3;}
 if(u.key==='sacrifice')return this.canUse(u,2,'name')&&v.p.hand.length<this.c.handLimit&&v.p.deck.some(x=>x.kind==='spell')?9:1;
 if(u.key==='rebirth')return this.canUse(u,2,'name')&&v.p.hand.length<this.c.handLimit&&v.p.deck.some(x=>x.kind==='unit'&&x.id!==u.id)?8:1;
 if(u.key==='imp')return v.p.hand.length<this.c.handLimit?6:0;
return 0;}
aiTimeChoice(o){const v=this.aiView(o),ending=this.active===o;
 const lethalThreat=this.events.some(e=>e.target.owner===o&&e.target.id==='hero'&&(this.get(e.source)?.atk||0)>=this.p[o].hp);
 if(!ending&&typeof this.requestEndTurn==='function')return -10;
 if(lethalThreat&&v.budget<=10)return -10;
 const needs=v.pending.filter(u=>this.remaining(u)>v.budget&&this.remaining(u)<=v.budget+10).length;
 if(needs>0||ending)return 10;
 return -10;}
bot(o){if(!this.running||this.ended)return;
const expansionActed=this.expansionBot(o);
 // Trigger choices are evaluated before ordinary actions, without reading the enemy hand/deck.
 for(const c of [...this.choices].filter(c=>c.owner===o&&!['garrison','chronicle','spellchronicle','neutral'].includes(this.c.cards[c.key]?.faction))){const opts=this.choiceOptions(c);
if(!opts.length)continue;
let pick;
 if(c.code==='demon2')pick=opts.find(x=>x.value===this.aiTimeChoice(o));
 else if(c.code==='imp3'){if(this.p[o].hand.length<this.c.handLimit)pick=opts[0];}
 else if(c.code==='imp2'){pick=this.aiPick(opts,x=>this.aiMillScore(o,this.p[o].deck.find(u=>u.id===x.value)))?.x;}
 else if(this.p[o].hand.length<this.c.handLimit){const ranked=this.aiPick(opts,x=>{const u=this.p[o].deck.find(u=>u.id===x.value);
return this.aiPlan(o,u.key).score+(u.kind==='unit'&&this.aiView(o).ready.length===0?4:0);});
if(ranked&&ranked.score>0)pick=ranked.x;}
 if(pick&&this.choose(o,c.id,pick.value))this.aiReason(o,'选择 '+pick.label+'（'+this.c.cards[c.key].short+'）');}
 // Explicit responses remain available outside the controller's turn.
 for(const u of [...this.p[o].board].filter(Boolean))if(this.canAbility(u,3)){const v=this.aiView(o),rem=this.remaining(u);
if(rem>v.r&&rem<5&&rem+5<=v.budget&&this.graveCount[o]*3<this.p[1-o].hp&&v.pending.some(x=>x.kind==='unit'))if(this.useAbility(o,u.id,3))this.aiReason(o,'延长余火，等待己方怪物送墓');}
 if(typeof this.requestEndTurn==='function'&&this.active!==o)return;
 // At most one ordinary active effect per decision, avoiding mass sacrifices in one tick.
 let used=false;
 for(const u of [...this.p[o].board].filter(Boolean)){if(used||!this.canAbility(u,1))continue;
const v=this.aiView(o);
let target,reason='';
 if(u.key==='hell'){target=this.aiPick(this.abilityTargets(u,1),x=>this.aiMillScore(o,x))?.x;
reason='余火送墓，积累伤害并触发墓地效果';}
 if(['furnace','amulet'].includes(u.key)){const rem=this.remaining(u);
const candidates=this.abilityTargets(u,1).filter(t=>t.id!==u.id&&t.kind==='unit'&&!this.effects.some(e=>e.code==='furnace1'&&e.data.target?.id===t.id));
const ranked=this.aiPick(candidates,t=>{const left=this.remaining(t),doomed=left>v.budget;
const trigger=t.key==='imp'||(['sacrifice','rebirth','demon'].includes(t.key)&&this.canUse(t,2,'name'));
return (doomed?8:0)+(trigger?5:0)-(left<=v.r+1?8:0);});
if(ranked&&ranked.score>3&&(u.key==='furnace'?rem>2+v.r:rem>v.r&&rem<5&&rem+3<=v.budget)){target=ranked.x;
reason='用部署中的怪物支付代价，保留核心并获取墓地收益';}}
 if(['sacrifice','rebirth'].includes(u.key)){const threatened=this.events.filter(e=>e.target.id===u.id).reduce((n,e)=>n+(this.get(e.source)?.atk||0),0)>=u.hp;
const ranked=this.aiPick(this.abilityTargets(u,1),t=>t.state==='ready'?t.atk+(u.key==='rebirth'&&t.hp<t.maxHp?4:0):this.remaining(t)<=2?1:-10);
if(ranked&&ranked.score>0&&v.ready.length>=2&&(threatened||u.charges===0)){target=ranked.x;
reason='保留场面，用已攻击或受威胁的怪物强化主力';}}
 if(u.key==='demon'){const damage=u.atk+u.hp,threatened=this.events.filter(e=>e.target.id===u.id).reduce((n,e)=>n+(this.get(e.source)?.atk||0),0)>=u.hp;
if(damage>=this.p[1-o].hp||threatened){used=this.useAbility(o,u.id,1);
if(used)this.aiReason(o,damage>=this.p[1-o].hp?'魔神献祭可直接斩杀':'魔神即将被击杀，先转化为伤害');}continue;}
 if(target){used=this.useAbility(o,u.id,1,target.id);
if(used)this.aiReason(o,reason);}}

 if(this.p[o].aiGuardWaitTurn!==this.turn&&this.turn<(this.p[1-o].guardUntilTurn||0)&&this.attackTargets(o).some(r=>r.id==='hero')&&this.p[o].board.some(u=>u?.kind==='unit'&&u.state==='ready'&&u.charges>0&&!this.events.some(e=>e.source.id===u.id)&&!this.effects.some(e=>e.owner===o&&e.code==='relief1'&&e.data.targetId===u.id))){this.p[o].aiGuardWaitTurn=this.turn;
this.aiReason(o,"对方角色受灰盾保护，伤害为0，暂不直接攻击；保护将在对方下回合开始时结束。");}
 // Assign attacks without stacking needless damage onto a target already covered by incoming attacks.
 for(const u of [...this.p[o].board].filter(Boolean)){if(u.state!=='ready'||u.kind!=='unit'||u.charges<1||this.effects.some(e=>e.owner===o&&e.code==='relief1'&&e.data.targetId===u.id))continue;
const ranked=this.aiPick(this.attackTargets(o),ref=>this.aiAttackScore(o,u,ref));
if(ranked&&ranked.score>0)this.attack(o,u.id,ranked.x);}
 if(expansionActed||!this.p[o].board.includes(null))return;
 const ranked=this.aiPick(this.p[o].hand.filter(h=>h.noDeployTurn!==this.turn&&!this.effects.some(e=>e.owner===o&&e.code==='relief1'&&e.data.handId===h.id)),h=>this.aiPlan(o,h.key).score);
if(ranked&&ranked.score>0){const h=ranked.x,plan=this.aiPlan(o,h.key);
if(this.play(o,h.id,plan.target))this.aiReason(o,'部署 '+this.c.cards[h.key].short+'，按当前回合余时与场面收益选择');}
}
export(){return{version:'turnbased-pve-chain-4',mode:'alternating-turns',aiPolicy:'relief-rotation-v3',interactiveOrdering:this.interactiveOrdering,orderRequest:this.orderRequest,triggerRequest:this.triggerRequest,effects:this.effects,config:this.c,time:this.now,turn:this.turn,active:this.active,turnEndsAt:this.turnEndsAt,result:this.result||'未结束',players:this.p,graveCount:this.graveCount,recallExileUsed:this.recallExileUsed,exiled:this.exiled,metrics:this.metrics,searchResults:this.searchResults,log:this.history};}}
// Garrison expansion: rotating units, battle replacement and shared trigger choices.
const baseGarrison={};
for(const name of ['play','resolve','choiceOptions','choose','canAbility','abilityTargets','useAbility','resolveEffect','clean','sendGrave','endTurn','bot','aiPlan','skip','confirmTriggers'])baseGarrison[name]=Game.prototype[name];
Object.assign(Game.prototype,{
 isGarrison(u){return u&&this.c.cards[u.key]?.faction==='garrison'&&u.kind==='unit';},
 readyGarrison(o){return this.p[o].board.filter(u=>this.isGarrison(u)&&u.state==='ready'&&u.hp>0);},
 pendingGarrison(o){return this.p[o].board.filter(u=>this.isGarrison(u)&&u.state==='deploying');},
 canBounce(u){return u&&this.sourceOnField(u.id)&&this.p[u.owner].hand.length<this.c.handLimit;},
 beatOffer(u,code,data={}){const n=+code.slice(-1);
if(u.key==='breaker'&&n===3){if(u.negationUsed)return;}else if(!(u.key==='veteran'&&n===3)&&!this.canUse(u,n,u.key==='veteran'?'card':'name'))return;
const c={id:this.id(),owner:u.owner,sourceId:u.id,key:u.key,code,data,until:this.now+this.c.choiceWindow,turn:this.turn};
if(this.choiceOptions(c).length)this.choices.push(c);
return c;},
 warChange(u,n){const old=u.war||0;
u.war=Math.max(0,Math.min(3,old+n));
u.atk+=u.war-old;},
 warEvent(o,except){for(const v of this.readyGarrison(o).filter(v=>v.key==='vet'+'eran'&&v.id!==except))this.activate(v,'veteran1');},
 bounce(u,lock=false,forced=false){if(!u||!this.sourceOnField(u.id)||(!forced&&!this.canBounce(u)))return false;
const o=u.owner,key=u.key;
this.detach(u);
const d=this.c.cards[key];
Object.assign(u,{state:'hand',atk:d.atk,hp:d.hp,maxHp:d.hp,war:0,charges:0,shield:0,debuff:0,battleDeath:false,rescueOffered:false,noDeployTurn:lock?this.turn:undefined});
this.p[o].hand.push(u);
this.onCardReturned(u);
this.log(this.p[o].name+'「'+d.short+'」返回手牌');
if(this.isGarrison(u))this.warEvent(o,u.id);
if(key==='vanguard')this.beatOffer(u,'vanguard2');
if(key==='bulwark')this.beatOffer(u,'bulwark2');
if(key==='medic')this.beatOffer(u,'medic2');
return true;},
 play(o,id,target,slot){const u=this.p[o].hand.find(u=>u.id===id);
if(u?.noDeployTurn===this.turn)return false;
const ok=baseGarrison.play.call(this,o,id,target,slot);
if(ok){if(u.key==='vanguard')this.beatOffer(u,'vanguard1');}return ok;},
 deployBeat(o,id,slot,reduction=0){const u=this.p[o].hand.find(u=>u.id===id);
if(!this.isGarrison(u)||u.noDeployTurn===this.turn||!this.p[o].board.includes(null))return false;
const active=this.active,running=this.running;
this.active=o;
this.running=true;
let ok;
try{ok=this.play(o,id,undefined,slot);}finally{this.active=active;
this.running=running;}if(ok)u.readyAt=this.now+Math.max(1,this.c.cards[u.key].deploy*this.c.deployScale-reduction);
return ok;},
 resolve(u){if(u.key==='relief'){u.state='resolving';
this.beatOffer(u,'relief1');
if(!this.choices.some(c=>c.sourceId===u.id&&c.code==='relief1'))this.sendGrave(u);
return;}baseGarrison.resolve.call(this,u);
if(this.isGarrison(u)&&u.state==='ready'){this.warEvent(u.owner,u.id);
if(u.key==='medic')this.beatOffer(u,'medic1');}},
 choiceOptions(c){if(this.c.cards[c.key]?.faction!=='garrison')return baseGarrison.choiceOptions.call(this,c);
const u=this.locate(c.sourceId)?.u;
if(!u||c.turn!==this.turn||c.until<this.now||(c.code==='breaker3'?u.negationUsed:(!(u.key==='veteran'&&c.code==='veteran3')&&!this.canUse(u,+c.code.slice(-1),u.key==='veteran'?'card':'name'))))return[];
const o=c.owner,p=this.p[o],ready=this.readyGarrison(o),pending=this.pendingGarrison(o),label=x=>this.c.cards[x.key].short+' #'+x.id,opts=xs=>xs.map(x=>({value:x.id,label:label(x),targetId:x.id}));
 switch(c.code){
 case'vanguard1':return opts(p.deck.filter(x=>x.key==='relief'));
 case'vanguard2':return opts(p.deck.filter(x=>this.isGarrison(x)));
 case'medic2':return opts(ready.filter(x=>x.id!==u.id&&this.canBounce(x)));
 case'bulwark1':return u.state!=='grave'&&p.hand.includes(u)&&o!==this.active?[{value:u.id,targetId:u.id,label:'弃置持盾卫士，本回合双方不能宣言攻击'}]:[];
 case'bulwark2':return opts(p.deck.filter(x=>this.c.cards[x.key].faction==='garrison'&&x.kind==='spell'));
 case'bulwark3':return opts(ready);
 case'medic1':return opts(p.grave.filter(x=>this.isGarrison(x)&&this.c.cards[x.key].deploy<=5));
 case'breaker1':return u.state==='deploying'?opts(ready.filter(x=>x.id!==u.id&&this.canBounce(x))):[];
 case'breaker2':return opts(this.p[1-o].board.filter(x=>x?.kind==='unit'&&x.hp>0));
 case'breaker3':return u.state==='ready'&&!u.negationUsed?this.effects.filter(e=>e.id===c.data.eventId).map(e=>({value:e.id,targetId:e.id,label:this.p[e.owner].name+' '+this.c.cards[e.key].short+' '+e.code+'（无效）'})):[];
 case'relief1':{if(u.state!=='resolving')return[];
return ready.filter(x=>this.canBounce(x)).flatMap(x=>p.hand.filter(h=>this.isGarrison(h)&&h.noDeployTurn!==this.turn).map(h=>({value:x.id*1000000+h.id,targetId:x.id,handId:h.id,label:label(x)+'回手 → 部署'+label(h)})));}
 case'veteran3':return u.hp<=0&&u.battleDeath&&(u.war||0)>=2?[{value:u.id,targetId:u.id,label:'移除2点战意，保留1点生命'}]:[];
 case'relief2':{const t=this.sourceOnField(c.data.victim);
return u.state==='grave'&&t?.hp<=0&&t.battleDeath&&t.state==='ready'&&this.canBounce(t)?[{value:t.id,targetId:t.id,label:'除外接防，'+label(t)+'回手'}]:[];}
 }return[];},
 choose(o,id,value){const c=this.choices.find(c=>c.id===id&&c.owner===o);
if(!c||this.c.cards[c.key]?.faction!=='garrison')return baseGarrison.choose.call(this,o,id,value);
if(!this.running||this.ended)return false;
const option=this.choiceOptions(c).find(x=>x.value===value);
if(!option)return false;
const u=this.locate(c.sourceId)?.u;
if(!['veteran3','breaker3'].includes(c.code))this.spend(u,+c.code.slice(-1),u.key==='veteran'?'card':'name');
this.choices=this.choices.filter(x=>x.id!==id);
 if(c.code==='veteran3'){this.warChange(u,-2);
u.hp=1;
u.battleDeath=false;
u.rescueOffered=false;
this.log('久战剑士移除2战意，代替攻击破坏');}
 else if(c.code==='relief2'){this.banish(u);
this.bounce(this.sourceOnField(option.targetId));
this.log('换防号角代替攻击破坏');}
 else if(c.code==='breaker3')this.negateWithBreaker(u,option.targetId);
else {if(c.code==='bulwark1')this.sendGrave(u);
this.activate(u,c.code,{...option});}
 this.drain();
return true;},
 canAbility(u,n){if(u&&this.c.cards[u.key]?.faction==='garrison'){if(!this.sourceOnField(u.id)||u.state!=='ready'||u.hp<=0)return false;
if(u.key==='breaker'&&n===3)return !u.negationUsed&&this.abilityTargets(u,n).length>0;
if(!this.canUse(u,n,u.key==='veteran'?'card':'name'))return false;
if(u.owner!==this.active)return false;
if(u.key==='breaker'&&n===2)return this.abilityTargets(u,n).length>0;
if(u.key==='vanguard'&&n===3)return this.abilityTargets(u,n).length>0;
if(u.key==='veteran'&&n===2)return (u.war||0)>0&&this.abilityTargets(u,n).length>0;
return false;}return baseGarrison.canAbility.call(this,u,n);},
 abilityTargets(u,n){if(u?.key==='breaker'&&n===2)return this.p[1-u.owner].board.filter(Boolean).map(t=>({id:t.id,key:t.key}));
if(u?.key==='breaker'&&n===3)return this.effects.filter(e=>e.sourceId!==u.id||e.code!=='breaker3').map(e=>({id:e.id,key:e.key,label:this.p[e.owner].name+' '+this.c.cards[e.key].short+' '+e.code+'（无效）'}));
if(u?.key==='vanguard'&&n===3)return this.field().filter(x=>x.kind==='unit'&&x.state==='ready'&&x.hp>0&&this.canBounce(x)).map(x=>({id:x.id,key:x.key,label:this.p[x.owner].name+' '+this.c.cards[x.key].short+' #'+x.id}));
if(u?.key==='veteran'&&n===2)return this.p[u.owner].board.filter(this.isDeployedMonster).map(x=>({id:x.id,key:x.key}));
return baseGarrison.abilityTargets.call(this,u,n);},
 useAbility(o,id,n,targetId){const u=this.sourceOnField(id);
if(!u||this.c.cards[u.key]?.faction!=='garrison')return baseGarrison.useAbility.call(this,o,id,n,targetId);
if(!this.running||this.ended||u.owner!==o||!this.canAbility(u,n))return false;
if(!this.abilityTargets(u,n).some(t=>t.id===targetId))return false;
if(u.key==='breaker'&&n===3){this.negateWithBreaker(u,targetId);
this.drain();
return true;}this.spend(u,n,u.key==='veteran'?'card':'name');
const data={targetId};
if(u.key==='veteran'){data.amount=u.war;
this.warChange(u,-u.war);}this.activate(u,u.key+n,data);
this.drain();
return true;},
 resolveEffect(e){if(this.c.cards[e.key]?.faction!=='garrison')return baseGarrison.resolveEffect.call(this,e);
const o=e.owner,u=this.sourceOnField(e.sourceId),d=e.data,t=this.locate(d.targetId)?.u;
this.log('结算「'+this.c.cards[e.key].short+'」'+e.code.slice(-1));
 switch(e.code){
 case'vanguard1':if(t?.key==='relief'&&this.p[o].deck.includes(t))this.search(o,'relief','踏雪斥候',t.id);
break;
 case'vanguard2':case'bulwark2':if(t&&this.p[o].deck.includes(t))this.search(o,t.key,this.c.cards[e.key].short,t.id);
break;
 case'vanguard3':if(t?.kind==='unit'&&t.state==='ready'&&t.hp>0)this.bounce(t);
break;
 case'bulwark1':if(e.turn===this.turn){this.attackLockTurn=this.turn;
this.log('持盾卫士：本回合双方不能发动攻击宣言，已宣言的攻击继续结算');}break;
 case'bulwark3':if(t?.state==='ready'&&this.sourceOnField(t.id)){t.shield=2;
t.shieldTurn=this.turn;}break;
 case'medic1':if(t&&this.p[o].grave.includes(t)&&this.p[o].hand.length<this.c.handLimit){this.detach(t);
t.state='hand';
this.p[o].hand.push(t);
this.onCardReturned(t);}break;
 case'medic2':if(t?.state==='ready'&&this.isGarrison(t)&&t.owner===o&&this.bounce(t))this.p[o].hp=Math.min(this.p[o].maxHp,this.p[o].hp+3);
break;
 case'veteran1':if(u?.state==='ready')this.warChange(u,1);
break;
 case'veteran2':if(this.isDeployedMonster(t)&&t.owner===o)t.atk+=d.amount;
break;
 case'breaker1':{const targets=this.field().filter(x=>x.id!==e.sourceId);
let count=0;
for(const x of targets)if(this.bounce(x,false,true))count++;
this.log('破阵魔剑士①结算：'+count+'张牌回手（强制回手可暂时超过手牌上限）');
break;}
 case'breaker2':if(t&&t.owner!==o&&this.sourceOnField(t.id))this.sendGrave(t);
break;
 case'breaker3':{const effect=this.effects.find(x=>x.id===d.targetId);
if(effect){this.effects=this.effects.filter(x=>x.id!==effect.id);
this.log(this.c.cards[effect.key].short+'的效果被破阵魔剑士无效');
const source=this.sourceOnField(effect.sourceId);
if(source?.state==='resolving'&&!this.effects.some(x=>x.sourceId===source.id)&&!this.choices.some(x=>x.sourceId===source.id))this.sendGrave(source);}break;}
 case'relief1':{const h=this.p[o].hand.find(x=>x.id===d.handId),slot=this.p[o].board.findIndex(x=>x?.id===d.targetId);
if(slot>=0&&t?.state==='ready'&&h&&this.bounce(t))this.deployBeat(o,h.id,slot,2);
if(u)this.sendGrave(u);
break;}
 }},
 battleDamage(t,n,attacker){if(!t)return;
const reduction=t.shieldTurn===this.turn?(t.shield||0):0;
if(reduction)t.shield=0;
const damage=Math.max(0,n-reduction);
this.damage(t,damage);
if(t.kind==='unit'&&damage>0){if(t.hp<=0){t.battleDeath=true;
t.battleKiller=attacker?.id;}}},
 clean(){for(const t of this.field().filter(u=>u.hp<=0&&u.battleDeath&&!u.rescueOffered)){t.rescueOffered=true;
if(t.key==='veteran')this.beatOffer(t,'veteran3');
if(this.isGarrison(t)&&t.state==='ready')for(const r of this.p[t.owner].grave.filter(x=>x.key==='relief'))this.beatOffer(r,'relief2',{victim:t.id});}
 this.choices=this.choices.filter(c=>this.choiceOptions(c).length);
 const held=this.field().filter(u=>u.hp<=0&&this.choices.some(c=>(c.code==='veteran3'&&c.sourceId===u.id)||(c.code==='relief2'&&c.data.victim===u.id))).map(u=>[u,u.hp]);
for(const [u]of held)u.hp=1;
 // Keep replacement choices valid while the ordinary death cleanup runs.
 const choices=this.choices;
this.choices=[];
baseGarrison.clean.call(this);
this.choices=[...choices,...this.choices];
for(const [u,hp]of held)u.hp=hp;
 this.choices=this.choices.filter(c=>this.choiceOptions(c).length);
for(const u of this.field().filter(u=>u.key==='relief'&&u.state==='resolving'))if(!this.choices.some(c=>c.sourceId===u.id)&&!this.effects.some(e=>e.sourceId===u.id))this.sendGrave(u);},
 sendGrave(u){const killer=u?.battleDeath&&u.hp<=0?this.sourceOnField(u.battleKiller):null;
const result=baseGarrison.sendGrave.call(this,u);
return result;},
 skip(o,id){const c=this.choices.find(c=>c.id===id&&c.owner===o);
baseGarrison.skip.call(this,o,id);
if(c?.code==='relief1'){const u=this.sourceOnField(c.sourceId);
if(u)this.sendGrave(u);}},
 confirmTriggers(o,selections){const ok=baseGarrison.confirmTriggers.call(this,o,selections);
if(ok){this.clean();
if(!this.orderRequest)this.prepareEffectOrder();}return ok;},
 endTurn(){for(const u of this.field()){if(u.debuffTurn===this.turn){u.atk+=u.debuff||0;
u.debuff=0;}u.shield=0;}return baseGarrison.endTurn.call(this);},
 aiPlan(o,key){if(key==='breaker'){const enemy=this.p[1-o].board.filter(Boolean),own=this.p[o].board.filter(Boolean);
return {score:enemy.length?Math.max(1,enemy.length*5-own.length*2):this.turnEndsAt-this.now>=this.c.cards.breaker.deploy*this.c.deployScale?6:-100};}if(key==='relief')return this.aiReliefPlan(o);
if(this.c.cards[key]?.faction==='garrison'){const v=this.aiView(o);
if(this.c.cards[key].deploy*this.c.deployScale>v.budget)return{score:-100};
return{score:({vanguard:9,bulwark:8,medic:6,veteran:10,breaker:8}[key]||0)+(v.ready.length===0?4:0)-(key==='medic'&&!v.field.length?4:0)};}return baseGarrison.aiPlan.call(this,o,key);},
 bot(o){if(!this.running||this.ended)return;
 for(const c of [...this.choices].filter(c=>c.owner===o&&this.c.cards[c.key]?.faction==='garrison')){const options=this.choiceOptions(c);
let pick=c.code==='relief1'?this.aiReliefChoice(c):options[0];
if(c.code==='breaker3'){pick=options.find(x=>this.effects.find(e=>e.id===x.value)?.owner!==o);}if(pick)this.choose(o,c.id,pick.value);
else this.skip(o,c.id);}
 this.clean();
 const shield=this.p[o].hand.find(u=>u.key==='bulwark'&&this.canUse(u,1,'name'));
if(shield&&o!==this.active&&this.attackLockTurn!==this.turn&&this.p[1-o].board.some(u=>u?.state==='ready'&&u.charges>0))this.handAbility(o,shield.id);
 for(const u of this.readyGarrison(o)){if(this.effects.some(e=>e.owner===o&&e.code==='relief1'&&e.data.targetId===u.id))continue;
if(u.key==='breaker'&&this.canAbility(u,2)){const ts=this.abilityTargets(u,2);
if(ts[0])this.useAbility(o,u.id,2,ts[0].id);}if(this.canAbility(u,2)&&u.key==='veteran'){const targets=this.abilityTargets(u,2).filter(t=>t.id!==u.id).sort((a,b)=>this.sourceOnField(b.id).atk-this.sourceOnField(a.id).atk);
if((u.war||0)>=2&&targets[0])this.useAbility(o,u.id,2,targets[0].id);}if(this.canAbility(u,3)&&u.key==='vanguard'){const ts=this.abilityTargets(u,3);
const pick=ts.find(t=>this.sourceOnField(t.id).owner!==o)||ts.find(t=>t.id!==u.id&&['medic','bulwark'].includes(t.key));
if(pick)this.useAbility(o,u.id,3,pick.id);}}

 return baseGarrison.bot.call(this,o);
}
});

// Hold the selected effect until its negation response has resolved.
Game.prototype.negateWithBreaker=function(u,targetId){const target=this.effects.find(e=>e.id===targetId);
if(!target||u.negationUsed)return false;
u.negationUsed=true;
const counter=this.activate(u,'breaker3',{targetId});
target.at=Math.max(target.at,counter.at+.05);
return true;};


// Opposing-round hand response and round-scoped attack declaration lock.
const snowAttack=Game.prototype.attack,snowHand=Game.prototype.handAbility,snowTargets=Game.prototype.attackTargets;
Game.prototype.attackTargets=function(o){return this.attackLockTurn===this.turn?[]:snowTargets.call(this,o);};
Game.prototype.attack=function(o,id,target){if(this.attackLockTurn===this.turn)return false;
return snowAttack.call(this,o,id,target);};
Game.prototype.handAbility=function(o,id){const u=this.p[o].hand.find(x=>x.id===id);
if(u?.key!=='bulwark')return snowHand.call(this,o,id);
if(!this.running||this.ended||o===this.active||!this.canUse(u,1,'name'))return false;
this.spend(u,1,'name');
this.sendGrave(u);
this.activate(u,'bulwark1');
return true;};

// Chronicle control deck. Timing choices share the existing paused trigger UI.
const baseControl={};
for(const name of ['play','resolve','choiceOptions','choose','canAbility','abilityTargets','useAbility','resolveEffect','activate','banish','endTurn','bot','aiPlan','bounce','sendGrave'])baseControl[name]=Game.prototype[name];
Object.assign(Game.prototype,{
 isControl(u){return u&&this.c.cards[u.key]?.faction==='chronicle';},
 controlSource(id){return this.locate(id)?.u||this.exiled.find(x=>x.id===id);},
 controlReady(o){return this.p[o].board.filter(u=>this.isControl(u)&&u.kind==='unit'&&u.state==='ready'&&u.hp>0);},
 enemyPending(o){return this.p[1-o].board.filter(u=>u?.kind==='unit'&&u.state==='deploying'&&u.hp>0);},
 controlUsage(c){return (c.usageTurn??this.turn)+':'+c.owner+':'+c.key+':'+c.code.slice(-1);},
 controlOffer(u,code,data={},usageTurn=this.turn){if(this.closing){(this.controlEndOffers??=[]).push({id:u.id,code,data,usageTurn});
return;}
 const c={id:this.id(),owner:u.owner,sourceId:u.id,key:u.key,code,data,usageTurn,until:this.now+this.c.choiceWindow,turn:this.turn};
if(this.choiceOptions(c).length)this.choices.push(c);
return c;},
 redeploy(u,seconds){if(!u||u.kind!=='unit'||u.state!=='ready'||u.hp<=0||!this.sourceOnField(u.id))return false;
if(u.owner!==this.active)u.redeployProtectedTurn=this.turn;
u.state='deploying';
u.readyAt=this.now+seconds;
u.charges=0;
u.rechargeAt=Infinity;
this.events=this.events.filter(e=>e.source.id!==u.id);
this.log(this.c.cards[u.key].short+'重新部署 '+seconds+'s（保留属性）');
return true;},
 delayControl(o,u,seconds){if(!u||!this.sourceOnField(u.id)||u.kind!=='unit'||u.state!=='deploying')return false;
u.readyAt+=seconds;
u.controlDelayed??={};
u.controlDelayed[o]=this.turn;
this.log(this.c.cards[u.key].short+'剩余部署 +'+seconds+'s');
for(const s of this.controlReady(o).filter(x=>x.key==='scribe'))this.controlOffer(s,'scribe2');
return true;},
 recoverControl(o,id,zone){const list=zone==='exiled'?this.exiled:this.p[o].grave,i=list.findIndex(u=>u.id===id&&u.owner===o);
if(i<0||this.p[o].hand.length>=this.c.handLimit)return false;
const u=list.splice(i,1)[0];
u.state='hand';
this.p[o].hand.push(u);
this.onCardReturned(u);
this.log(this.c.cards[u.key].short+'回到手牌');
return true;},
 play(o,id,target,slot){const ok=baseControl.play.call(this,o,id,target,slot);
if(!ok)return false;
const u=this.sourceOnField(id);
if(['edict','reprieve'].includes(u.key))this.controlOffer(u,u.key+'1');
if(u.kind==='unit')for(const p of this.controlReady(1-o).filter(x=>x.key==='patrol'))this.controlOffer(p,'patrol2',{targetId:u.id});
return true;},
 resolve(u){baseControl.resolve.call(this,u);
if(this.isControl(u)&&u.kind==='unit'&&u.state==='ready'){if(['patrol','scribe','arbiter'].includes(u.key))this.controlOffer(u,u.key+'1');
if(u.key==='rewinder'&&this.enemyPending(u.owner).some(x=>this.remaining(x)>=6))this.controlOffer(u,'rewinder2');}},
 choiceOptions(c){if(!this.isControl({key:c.key}))return baseControl.choiceOptions.call(this,c);
const u=this.controlSource(c.sourceId);
if(!u||c.turn!==this.turn||c.until<this.now||this.used.has(this.controlUsage(c)))return[];
const o=c.owner,p=this.p[o],label=x=>this.c.cards[x.key].short+' #'+x.id,opts=xs=>xs.map(x=>({value:x.id,targetId:x.id,label:label(x)})),pending=this.enemyPending(o),ready=this.controlReady(o);
 switch(c.code){
 case'patrol1':return opts(p.deck.filter(x=>x.key==='edict'));
 case'patrol2':return opts(pending.filter(x=>x.id===c.data.targetId));
 case'patrol3':case'edict1':return opts(pending);
 case'scribe1':return opts(this.p[1-o].board.filter(x=>x?.kind==='unit'&&x.state==='ready'&&x.hp>0));
 case'scribe2':return [{value:1,label:'己方角色回复2点生命'}];
 case'scribe3':return opts(p.grave.filter(x=>this.isControl(x)&&x.kind==='spell'));
 case'rewinder2':return opts(this.exiled.filter(x=>x.owner===o&&this.isControl(x)&&x.kind==='spell'));
 case'edict2':{const t=this.sourceOnField(c.data.targetId);
return p.grave.includes(u)&&t?.kind==='unit'&&t.state==='deploying'&&this.effects.some(e=>e.id===c.data.effectId)?[{value:t.id,targetId:t.id,label:label(t)+'部署+2s'}]:[];}
 case'reprieve1':return ready.flatMap(a=>this.p[1-o].board.filter(b=>b?.kind==='unit'&&b.hp>0).map(b=>({value:a.id*1000000+b.id,ownId:a.id,targetId:b.id,label:label(a)+'重新部署 → 控制 '+label(b)})));
 case'reprieve2':return opts(this.exiled.filter(x=>x.owner===o&&this.isControl(x)&&x.kind==='unit'));
 case'arbiter1':return opts(pending).concat(pending.flatMap((a,i)=>pending.slice(i+1).map(b=>({value:a.id*1000000+b.id,targetId:a.id,secondId:b.id,label:label(a)+' ＋ '+label(b)}))));
 case'arbiter2':return u.state==='ready'&&this.sourceOnField(u.id)&&(u.controlBonus||0)<3?[{value:1,label:'自身攻击+1'}]:[];
 }return[];},
 choose(o,id,value){const c=this.choices.find(x=>x.id===id&&x.owner===o);
if(!c||!this.isControl({key:c.key}))return baseControl.choose.call(this,o,id,value);
if(!this.running||this.ended)return false;
const option=this.choiceOptions(c).find(x=>x.value===value),u=this.controlSource(c.sourceId);
if(!option)return false;
this.used.add(this.controlUsage(c));
this.choices=this.choices.filter(x=>x.id!==id);
if(c.code==='edict2')this.banish(u);
this.activate(u,c.code,{...option});
this.drain();
return true;},
 canAbility(u,n){if(!this.isControl(u))return baseControl.canAbility.call(this,u,n);
if(!this.sourceOnField(u.id)||u.state!=='ready'||u.hp<=0||u.owner!==this.active||!this.canUse(u,n,'name'))return false;
if(u.key==='rewinder'&&n===1)return this.abilityTargets(u,n).length>0;
if(u.key==='arbiter'&&n===3)return (u.controlBonus||0)>=2&&this.abilityTargets(u,n).length>0;
return false;},
 abilityTargets(u,n){if(u?.key==='rewinder'&&n===1){const own=this.p[u.owner].board.filter(x=>x&&x.id!==u.id&&this.isControl(x));
return own.flatMap(a=>this.p[1-u.owner].board.filter(b=>b?.kind==='unit'&&b.state==='ready'&&b.hp>0&&b.rewoundTurn!==this.turn).map(b=>({id:a.id*1000000+b.id,key:b.key,costId:a.id,targetId:b.id,label:'除外 '+this.c.cards[a.key].short+' → '+this.c.cards[b.key].short+'重新部署'})));}if(u?.key==='arbiter'&&n===3)return this.exiled.filter(x=>x.owner===u.owner&&this.isControl(x)&&x.kind==='unit'&&this.c.cards[x.key].deploy<=5).map(x=>({id:x.id,key:x.key}));
return baseControl.abilityTargets.call(this,u,n);},
 useAbility(o,id,n,targetId){const u=this.sourceOnField(id);
if(!this.isControl(u))return baseControl.useAbility.call(this,o,id,n,targetId);
if(!this.running||this.ended||u.owner!==o||!this.canAbility(u,n))return false;
const t=this.abilityTargets(u,n).find(x=>x.id===targetId);
if(!t)return false;
this.spend(u,n,'name');
if(u.key==='rewinder'){this.banish(this.sourceOnField(t.costId));
this.sourceOnField(t.targetId).rewoundTurn=this.turn;
this.activate(u,'rewinder1',{targetId:t.targetId});}else{u.controlBonus-=2;
u.atk-=2;
this.activate(u,'arbiter3',{targetId:t.id});}this.drain();
return true;},
 activate(u,code,data={}){const e=baseControl.activate.call(this,u,code,data);
let id;
if(code==='ember')id=data.target?.id;
const t=this.sourceOnField(id);
if(t?.kind==='unit'&&t.state==='deploying')for(const r of this.p[1-u.owner].grave.filter(x=>x.key==='edict'))this.controlOffer(r,'edict2',{effectId:e.id,targetId:id});
return e;},
 resolveEffect(e){if(!this.isControl({key:e.key}))return baseControl.resolveEffect.call(this,e);
const o=e.owner,u=this.sourceOnField(e.sourceId),d=e.data,t=this.controlSource(d.targetId);
this.log('结算「'+this.c.cards[e.key].short+'」'+e.code.slice(-1));
switch(e.code){
 case'patrol1':if(t&&this.p[o].deck.includes(t))this.search(o,t.key,'巡痕使',t.id);
break;
 case'patrol2':case'patrol3':this.delayControl(o,t,5);
break;
 case'edict2':this.delayControl(o,t,2);
break;
 case'scribe1':if(t)this.redeploy(t,this.c.cards[t.key].deploy);
break;
 case'scribe2':this.p[o].hp=Math.min(this.p[o].maxHp,this.p[o].hp+2);
break;
 case'scribe3':this.recoverControl(o,d.targetId,'grave');
break;
 case'rewinder1':this.redeploy(t,15);
break;
 case'rewinder2':case'reprieve2':case'arbiter3':this.recoverControl(o,d.targetId,'exiled');
break;
 case'edict1':this.delayControl(o,t,t?.controlDelayed?.[o]===this.turn?5:3);
break;
 case'reprieve1':{const own=this.sourceOnField(d.ownId);
if(this.redeploy(own,3)&&t&&this.sourceOnField(t.id)){if(t.state==='deploying')this.delayControl(o,t,4);
else if(t.state==='ready'){this.events=this.events.filter(a=>a.source.id!==t.id);
t.charges=0;
t.rechargeAt=this.now+this.attackInterval(t);}}break;}
 case'arbiter1':this.delayControl(o,t,2);
if(d.secondId)this.delayControl(o,this.sourceOnField(d.secondId),2);
break;
 case'arbiter2':if(u?.state==='ready'&&(u.controlBonus||0)<3){u.controlBonus=(u.controlBonus||0)+1;
u.atk++;}break;
 }},
 banish(u,listeners){if(!u)return;
const fromField=!!this.sourceOnField(u.id),closing=this.closing,ready=this.controlReady(1-u.owner);
if(u.key==='arbiter'&&fromField){u.atk-=u.controlBonus||0;
u.controlBonus=0;}baseControl.banish.call(this,u,listeners);
if(closing&&fromField){if(u.key==='reprieve')this.controlOffer(ex,'reprieve2');
if(u.kind==='unit')for(const x of ready){if(x.key==='scribe')this.controlOffer(x,'scribe3');
if(x.key==='arbiter')this.controlOffer(x,'arbiter2');}}},
 endTurn(){const used=[...this.used];
this.controlEndOffers=[];
baseControl.endTurn.call(this);
for(const key of used)this.used.add(key);
const offers=this.controlEndOffers;
this.controlEndOffers=[];
for(const x of offers){const u=this.controlSource(x.id);
if(u)this.controlOffer(u,x.code,x.data,x.usageTurn);}},
 bounce(u,lock=false,forced=false){const ok=baseControl.bounce.call(this,u,lock,forced);
if(ok){u.controlBonus=0;
u.controlDelayed={};}return ok;},
 sendGrave(u){if(u?.key==='arbiter'&&this.sourceOnField(u.id)){u.atk-=u.controlBonus||0;
u.controlBonus=0;}return baseControl.sendGrave.call(this,u);},
 aiPlan(o,key){if(!this.isControl({key}))return baseControl.aiPlan.call(this,o,key);
const d=this.c.cards[key],budget=this.turnEndsAt-this.now;
if(d.kind==='unit')return{score:d.deploy*this.c.deployScale<=budget?({patrol:10,scribe:8,rewinder:7,arbiter:6}[key]||0):-100};
if(key==='edict')return{score:this.enemyPending(o).length?10:-100};
return{score:this.controlReady(o).length&&this.p[1-o].board.some(u=>u?.kind==='unit')&&budget>4?7:-100};},
 bot(o){if(!this.running||this.ended)return;
for(const c of [...this.choices].filter(c=>c.owner===o&&this.c.cards[c.key]?.faction==='chronicle')){const options=this.choiceOptions(c);
let pick=options[0];
if(c.code==='arbiter1')pick=options.find(x=>x.secondId)||pick;
if(c.code==='reprieve1')pick=options.find(x=>this.sourceOnField(x.ownId)?.key==='patrol')||pick;
if(pick)this.choose(o,c.id,pick.value);
else this.skip(o,c.id);}
 if(o===this.active)for(const u of this.controlReady(o)){if(u.key==='rewinder'&&this.canAbility(u,1)){const options=this.abilityTargets(u,1),pick=options.find(x=>this.sourceOnField(x.costId)?.kind==='spell')||options.find(x=>this.sourceOnField(x.costId)?.key==='patrol')||options[0];
if(pick)this.useAbility(o,u.id,1,pick.id);}if(u.key==='arbiter'&&this.canAbility(u,3)&&this.p[o].hand.length<3)this.useAbility(o,u.id,3,this.abilityTargets(u,3)[0].id);}
 return baseControl.bot.call(this,o);
}
});

// Spell-focused Chronicle revision. The earlier control list remains available.
const baseSpell={};
for(const name of ['play','resolve','choiceOptions','choose','resolveEffect','clean','skip','attack','sendGrave','banish','endTurn','confirmTriggers','tick','bot','aiPlan','bounce','isControl'])baseSpell[name]=Game.prototype[name];
Object.assign(Game.prototype,{
 deckCountsFor(o){const type=this.c.deckTypes[o];
if(this.c.savedDecks[type])return this.c.savedDecks[type].counts;
return Object.fromEntries(Object.keys(CARDS).map(k=>[k,type==='weave'?({spark:3,filament:3,shell:4,pulse:3,mend:3,knot:3,meshling:3,weaveanchor:3,weaveloom:3,weaveseed:2}[k]||0):type==='spellcontrol'?(CARDS[k].faction==='spellchronicle'?5:0):type==='control'?(CARDS[k].faction==='chronicle'?5:0):type==='beat'?(k==='command'?2:['vanguard','bulwark'].includes(k)?4:['medic','veteran','breaker','relief'].includes(k)?5:0):type==='time'?(k==='reignite'?2:['echo','recall'].includes(k)?DECK_COUNTS[k]-1:DECK_COUNTS[k]):this.c.deckCounts[k]]));},
 isControl(u){return baseSpell.isControl.call(this,u)||this.c.cards[u?.key]?.faction==='spellchronicle';},
 isTimeSpell(u){return this.isControl(u)&&u.kind==='spell';},
 pendingTimeSpells(o){return this.p[o].board.filter(u=>this.isTimeSpell(u)&&u.state==='deploying');},
 recorders(o){return this.p[o].board.filter(u=>u?.key==='recorder'&&u.state==='ready'&&u.hp>0);},
 changeTicks(u,n){const old=u.ticks||0;
u.ticks=Math.max(0,Math.min(4,old+n));
u.atk+=u.ticks-old;},
 postpone(u,n){if(!u||!this.sourceOnField(u.id)||u.kind!=='unit'||u.state!=='ready')return false;
const cooling=u.charges===0&&Number.isFinite(u.rechargeAt)&&u.rechargeAt>this.now;
const until=(cooling?u.rechargeAt:this.now)+n;
this.events=this.events.filter(e=>e.source.id!==u.id);
u.charges=0;
u.rechargeAt=until;
this.log(this.c.cards[u.key].short+'延后攻击 '+n+'s');
return true;},
 spellControlTarget(o,id,n){const t=this.sourceOnField(id);
if(!t||t.owner===o)return;
if(t.state==='deploying')this.delayControl(o,t,n);
else this.postpone(t,n);},
 play(o,id,target,slot){const ok=baseSpell.play.call(this,o,id,target,slot);
if(ok){const u=this.sourceOnField(id);
if(u.key==='borrowed')this.controlOffer(u,'borrowed1');
if(u.kind==='unit')for(const s of this.p[1-o].grave.filter(x=>x.key==='delaynote'))this.controlOffer(s,'delaynote2',{targetId:id});}return ok;},
 resolve(u){if(['delaynote','ceasefire','archive','seal'].includes(u.key)){u.state='resolving';
this.controlOffer(u,u.key+'1');
if(!this.choices.some(c=>c.sourceId===u.id))this.sendGrave(u);
return;}baseSpell.resolve.call(this,u);
if(u.key==='recorder'&&u.state==='ready')this.controlOffer(u,'recorder1');},
 choiceOptions(c){if(this.c.cards[c.key]?.faction!=='spellchronicle')return baseSpell.choiceOptions.call(this,c);
const u=this.controlSource(c.sourceId);
if(!u||c.turn!==this.turn||c.until<this.now||this.used.has(this.controlUsage(c)))return[];
const o=c.owner,p=this.p[o],label=x=>this.c.cards[x.key].short+' #'+x.id,opts=xs=>xs.map(x=>({value:x.id,targetId:x.id,label:label(x)})),enemy=this.p[1-o].board.filter(x=>x?.kind==='unit'&&x.hp>0),pairs=xs=>opts(xs).concat(xs.flatMap((a,i)=>xs.slice(i+1).map(b=>({value:a.id*1000000+b.id,targetId:a.id,secondId:b.id,label:label(a)+' ＋ '+label(b)}))));
 switch(c.code){
 case'delaynote1':return opts(enemy);
 case'delaynote2':return p.grave.includes(u)?opts(enemy.filter(x=>x.id===c.data.targetId&&x.state==='deploying')):[];
 case'ceasefire1':return pairs(enemy.filter(x=>x.state==='ready'));
 case'ceasefire2':return p.grave.includes(u)&&this.events.some(e=>e.id===c.data.eventId)?p.grave.filter(x=>this.isTimeSpell(x)&&x.id!==u.id).map(x=>({value:x.id,costId:x.id,eventId:c.data.eventId,label:'另除外 '+label(x)+'，取消攻击'})):[];
 case'borrowed1':return this.pendingTimeSpells(o).filter(x=>x.id!==u.id).flatMap(a=>enemy.map(b=>({value:a.id*1000000+b.id,ownId:a.id,targetId:b.id,label:label(a)+'部署+3s → '+label(b)})));
 case'borrowed2':return opts(this.pendingTimeSpells(o));
 case'archive1':return opts(p.grave.filter(x=>this.isTimeSpell(x)&&x.key!=='archive'));
 case'archive2':return p.grave.includes(u)?opts(this.exiled.filter(x=>x.owner===o&&this.isTimeSpell(x)&&x.key!=='archive')):[];
 case'seal1':return pairs(enemy);
 case'seal2':return opts(enemy.filter(x=>x.state==='ready'));
 case'recorder1':return opts(p.deck.filter(x=>this.isTimeSpell(x)));
 case'recorder3':return this.spellEndPending&&this.sourceOnField(u.id)&&u.state==='ready'&&(u.ticks||0)>=2&&p.hand.length<this.c.handLimit?opts(this.pendingTimeSpells(o).filter(x=>this.banishesAtTurnEnd(x))):[];
 }return[];},
 choose(o,id,value){const c=this.choices.find(x=>x.id===id&&x.owner===o);
if(!c||this.c.cards[c.key]?.faction!=='spellchronicle')return baseSpell.choose.call(this,o,id,value);
if(!this.running||this.ended)return false;
const option=this.choiceOptions(c).find(x=>x.value===value),u=this.controlSource(c.sourceId);
if(!option)return false;
this.used.add(this.controlUsage(c));
this.choices=this.choices.filter(x=>x.id!==id);
 if(c.code==='recorder3'){const t=this.sourceOnField(option.targetId);
this.changeTicks(u,-2);
this.detach(t);
t.state='hand';
this.p[o].hand.push(t);
this.onCardReturned(t);
this.log('记录者保护「'+this.c.cards[t.key].short+'」回手，代替回合结束除外');}
 else {if(['delaynote2','archive2','ceasefire2'].includes(c.code))this.banish(u);
if(c.code==='ceasefire2')this.banish(this.controlSource(option.costId));
this.activate(u,c.code,option);}this.drain();
return true;},
 resolveEffect(e){if(this.c.cards[e.key]?.faction!=='spellchronicle')return baseSpell.resolveEffect.call(this,e);
const o=e.owner,u=this.sourceOnField(e.sourceId),d=e.data,t=this.sourceOnField(d.targetId);
this.log('结算「'+this.c.cards[e.key].short+'」'+e.code.slice(-1));
switch(e.code){
 case'delaynote1':if(t?.state==='deploying')this.delayControl(o,t,4);
else this.postpone(t,3);
break;
 case'delaynote2':this.delayControl(o,t,2);
break;
 case'ceasefire1':this.postpone(t,3);
if(d.secondId)this.postpone(this.sourceOnField(d.secondId),3);
break;
 case'ceasefire2':this.events=this.events.filter(a=>a.id!==d.eventId);
break;
 case'borrowed1':{const own=this.sourceOnField(d.ownId);
if(own?.state==='deploying'&&this.isTimeSpell(own)){own.readyAt+=3;
this.spellControlTarget(o,d.targetId,3);}break;}
 case'borrowed2':if(t?.state==='deploying'&&this.isTimeSpell(t))t.readyAt=Math.max(this.now,t.readyAt-2);
break;
 case'archive1':this.recoverControl(o,d.targetId,'grave');
break;
 case'archive2':if(this.recoverControl(o,d.targetId,'exiled'))this.p[o].hand.find(x=>x.id===d.targetId).noDeployTurn=this.turn;
break;
 case'seal1':this.spellControlTarget(o,d.targetId,5);
if(d.secondId)this.spellControlTarget(o,d.secondId,5);
break;
 case'seal2':this.postpone(t,2);
this.draw(o);
break;
 case'recorder1':{const card=this.p[o].deck.find(x=>x.id===d.targetId);
if(card)this.search(o,card.key,'影尺执录者',card.id);
break;}
 case'recorder2':if(u?.state==='ready')this.changeTicks(u,1);
break;
 }if(['delaynote1','ceasefire1','archive1','seal1'].includes(e.code)&&u)this.sendGrave(u);},
 clean(){baseSpell.clean.call(this);
for(const u of this.field().filter(x=>['delaynote','ceasefire','archive','seal'].includes(x.key)&&x.state==='resolving'))if(!this.choices.some(c=>c.sourceId===u.id)&&!this.effects.some(e=>e.sourceId===u.id))this.sendGrave(u);},
 skip(o,id){const c=this.choices.find(c=>c.owner===o&&c.id===id);
baseSpell.skip.call(this,o,id);
if(c&&['delaynote1','ceasefire1','archive1','seal1'].includes(c.code)){const u=this.sourceOnField(c.sourceId);
if(u)this.sendGrave(u);}},
 attack(o,id,target){const ok=baseSpell.attack.call(this,o,id,target);
if(ok){const e=this.events[this.events.length-1];
for(const s of this.p[1-o].grave.filter(x=>x.key==='ceasefire'))this.controlOffer(s,'ceasefire2',{eventId:e.id});}return ok;},
 sendGrave(u){const from=!!u&&!!this.sourceOnField(u.id),listeners=from&&this.isTimeSpell(u)?this.recorders(u.owner):[];
if(u?.key==='recorder'&&from)this.changeTicks(u,-4);
baseSpell.sendGrave.call(this,u);
if(from&&u.key==='borrowed')this.controlOffer(u,'borrowed2');
for(const r of listeners)this.activate(r,'recorder2');},
 banish(u,listeners){const from=!!u&&!!this.sourceOnField(u.id),closing=this.closing,rs=from&&this.isTimeSpell(u)?this.recorders(u.owner):[];
if(u?.key==='recorder'&&from)this.changeTicks(u,-4);
baseSpell.banish.call(this,u,listeners);
if(!u)return;
for(const r of rs)this.activate(r,'recorder2');
if(from&&closing){if(u.key==='seal')this.controlOffer(this.controlSource(u.id),'seal2');
if(this.isTimeSpell(u))for(const a of this.p[u.owner].grave.filter(x=>x.key==='archive'))this.controlOffer(a,'archive2');}},
 endTurn(){if(!this.spellEndPending){this.spellEndPending=true;
for(const o of [this.active,1-this.active])for(const r of this.recorders(o))this.controlOffer(r,'recorder3');}
 for(const c of [...this.choices].filter(x=>x.code==='recorder3'&&(x.owner===0?this.c.aiVsAi:this.c.bot))){const opt=this.choiceOptions(c)[0];
if(opt)this.choose(c.owner,c.id,opt.value);
else this.skip(c.owner,c.id);}
 if(this.choices.some(c=>c.code==='recorder3'&&this.choiceOptions(c).length)){this.prepareTriggerChoice();
return;}
 this.spellEndPending=false;
baseSpell.endTurn.call(this);
 },
 confirmTriggers(o,selections){const ok=baseSpell.confirmTriggers.call(this,o,selections);
if(ok&&this.spellEndPending&&!this.choices.some(c=>c.code==='recorder3')){this.endTurn();
this.prepareEffectOrder();}return ok;},
 tick(dt){if(this.spellEndPending&&this.running){this.endTurn();
if(this.spellEndPending||this.prepareEffectOrder())return;}return baseSpell.tick.call(this,dt);},
 bounce(u,lock=false,forced=false){const ok=baseSpell.bounce.call(this,u,lock,forced);
if(ok&&u.key==='recorder')u.ticks=0;
return ok;},
 aiPlan(o,key){if(this.c.cards[key]?.faction!=='spellchronicle')return baseSpell.aiPlan.call(this,o,key);
const budget=this.turnEndsAt-this.now,enemy=this.p[1-o].board.filter(x=>x?.kind==='unit'),ready=enemy.filter(x=>x.state==='ready');
if(key==='recorder')return{score:budget>=6*this.c.deployScale?12:-100};
if(key==='borrowed')return{score:this.pendingTimeSpells(o).length&&enemy.length?8:-100};
if(key==='archive')return{score:this.p[o].grave.some(x=>this.isTimeSpell(x)&&x.key!=='archive')?8:-100};
if(key==='ceasefire')return{score:ready.length?7:-20};
return{score:enemy.length?8:-10};},
 bot(o){if(!this.running||this.ended)return;
for(const c of [...this.choices].filter(x=>x.owner===o&&this.c.cards[x.key]?.faction==='spellchronicle')){const options=this.choiceOptions(c),pick=options.find(x=>x.secondId)||options[0];
if(pick)this.choose(o,c.id,pick.value);
else this.skip(o,c.id);}return baseSpell.bot.call(this,o);}
});

// Reignite and Command Center: field spell effects are active during deployment.
const supportBase={};
for(const name of ['play','banish','endTurn','canAbility','abilityTargets','useAbility','resolveEffect','bot','aiPlan','detach'])supportBase[name]=Game.prototype[name];
Object.assign(Game.prototype,{
 isEmberCard(u){return !!u&&!this.c.cards[u.key].faction;},
 onCardReturned(){},
 play(o,id,target,slot){const ok=supportBase.play.call(this,o,id,target,slot);
if(ok){const u=this.sourceOnField(id);
if(u?.key==='command')u.commandPoints=0;}return ok;},
 detach(u){if(u?.key==='command')u.commandPoints=0;
return supportBase.detach.call(this,u);},
 banish(u,listeners){const sources=this.roundReigniteSources??this.field().filter(x=>x.key==='reignite');
const eligible=sources.filter(x=>x.owner===u?.owner&&this.isEmberCard(u));
const result=supportBase.banish.call(this,u,listeners);
for(const r of eligible)if(this.canUse(r,1,'name')){this.spend(r,1,'name');
this.activate(r,'reignite1');}return result;},
 endTurn(){this.roundReigniteSources=this.field().filter(x=>x.key==='reignite');
try{return supportBase.endTurn.call(this);}finally{this.roundReigniteSources=null;}},
 reigniteOptions(o,id){const u=this.p[o].grave.find(x=>x.id===id&&x.key==='reignite');
if(!u||!this.canUse(u,2,'name'))return[];
return [...this.exiled.filter(x=>x.owner===o&&this.isEmberCard(x)),u];},
 graveAbility(o,id,n,ids){const u=this.p[o].grave.find(x=>x.id===id&&x.key==='reignite'),options=this.reigniteOptions(o,id);
if(!this.running||this.ended||!u||n!==2||!Array.isArray(ids)||ids.length!==5||new Set(ids).size!==5||!ids.every(id=>options.some(x=>x.id===id)))return false;
this.spend(u,2,'name');
this.banish(u);
this.activate(u,'reignite2',{ids:[...ids]});
return true;},
 canAbility(u,n){if(u?.key!=='command')return supportBase.canAbility.call(this,u,n);
return n===2&&u.state==='deploying'&&!!this.sourceOnField(u.id)&&this.remaining(u)>0&&(u.commandPoints||0)>=2&&this.abilityTargets(u,2).length>0;},
 abilityTargets(u,n){if(u?.key!=='command')return supportBase.abilityTargets.call(this,u,n);
if(n!==2)return[];
return ['deck','grave'].flatMap(zone=>this.p[u.owner][zone].filter(x=>x.key==='relief').map(x=>({id:x.id,key:x.key,zone,label:(zone==='deck'?'卡组':'墓地')+' · 换防号角 #'+x.id})));},
 useAbility(o,id,n,targetId){const u=this.sourceOnField(id);
if(u?.key!=='command')return supportBase.useAbility.call(this,o,id,n,targetId);
if(!this.running||this.ended||u.owner!==o||!this.canAbility(u,n))return false;
const t=this.abilityTargets(u,n).find(x=>x.id===targetId);
if(!t)return false;
u.commandPoints-=2;
this.activate(u,'command2',{targetId:t.id,zone:t.zone});
return true;},
 resolveEffect(e){const o=e.owner,d=e.data,u=this.sourceOnField(e.sourceId);
if(!['reignite1','reignite2','command1','command2'].includes(e.code))return supportBase.resolveEffect.call(this,e);
this.log('结算「'+this.c.cards[e.key].short+'」'+e.code.slice(-1));
  if(e.code==='reignite1'){this.draw(o);
return;}
  if(e.code==='command1'){if(u?.state==='deploying')u.commandPoints=(u.commandPoints||0)+1;
return;}
  if(e.code==='command2'){const t=this.p[o][d.zone]?.find(x=>x.id===d.targetId&&x.key==='relief');
if(!t){this.log('指挥中心：目标已离开原区域，效果落空');
return;}if(d.zone==='deck')this.search(o,'relief','前线指挥中心',t.id);
else this.recoverControl(o,t.id,'grave');
return;}
  const targets=d.ids.map(id=>this.exiled.find(x=>x.id===id&&x.owner===o&&this.isEmberCard(x)));
  if(targets.some(x=>!x)){this.log('余火再燃：目标不足五张，回收与抽牌落空');
return;}
  for(const t of targets){this.exiled=this.exiled.filter(x=>x.id!==t.id);
const card={id:t.id,owner:o,key:t.key,kind:t.kind,state:'deck'};
this.p[o].deck.push(card);}
  const deck=this.p[o].deck;
for(let i=deck.length-1;
i>0;
i--){const j=Math.floor(this.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
  this.log('余火再燃：五张烬契卡洗回卡组');
this.draw(o);
this.draw(o);
 },
 aiPlan(o,key){if(key==='command')return{score:this.p[o].board.some(x=>x?.key==='command')?-100:7};
if(key==='reignite')return{score:this.field().some(x=>x.owner===o&&x.key==='reignite')?1:7};
return supportBase.aiPlan.call(this,o,key);},
 bot(o){if(!this.running||this.ended)return;
for(const u of this.p[o].board.filter(x=>x?.key==='command'))if(this.canAbility(u,2)&&this.p[o].hand.length<this.c.handLimit){const t=this.abilityTargets(u,2).sort((a,b)=>Number(b.zone==='grave')-Number(a.zone==='grave'))[0];
if(t)this.useAbility(o,u.id,2,t.id);}
  for(const u of [...this.p[o].grave].filter(x=>x.key==='reignite')){const cards=this.reigniteOptions(o,u.id);
if(cards.length>=5&&this.p[o].hand.length<=this.c.handLimit-2){this.graveAbility(o,u.id,2,cards.slice(0,5).map(x=>x.id));
break;}}
  return supportBase.bot.call(this,o);
 }
});


// Evaluate the actual replacement pair instead of requiring an injured unit.
Game.prototype.aiReliefScore=function(o,out,incoming,lead=0){
 if(!out||!incoming||!this.isGarrison(out)||!this.isGarrison(incoming)||out.id===incoming.id||!this.canBounce(out)||incoming.noDeployTurn===this.turn)return -100;
 const remaining=this.turnEndsAt-this.now,delay=Math.max(1,this.c.cards[incoming.key].deploy*this.c.deployScale-2);
 if(lead+delay+.05>remaining)return -100;
 const p=this.p[o],own=this.field().filter(x=>x.owner===o),enemy=this.p[1-o].board.filter(Boolean),card=this.c.cards[incoming.key];
 let score=(out.maxHp-out.hp)*2+(card.atk-out.atk)*1.5+(card.hp-out.hp)*.4-delay*.35;
 if(out.state==='deploying'&&this.remaining(out)>lead)return -100;
 if(this.events.some(e=>e.source.id===out.id))score-=15;
 if(out.charges>0&&out.state==='ready')score-=3;
 score-=Math.max(0,out.atk-this.c.cards[out.key].atk)*2+(out.war||0)*2;
 if(out.key==='vanguard'&&this.canUse(out,2,'name')&&p.deck.some(x=>this.isGarrison(x)))score+=7;
 if(out.key==='bulwark'&&this.canUse(out,2,'name')&&p.deck.some(x=>this.c.cards[x.key].faction==='garrison'&&x.kind==='spell'))score+=7;
 if(out.key==='medic'&&this.canUse(out,2,'name')&&own.some(x=>x.id!==out.id&&this.isGarrison(x)&&x.state==='ready'))score+=Math.min(3,p.maxHp-p.hp)*2;
 if(own.some(x=>x.key==='command'&&this.remaining(x)>lead))score+=3;
 if(own.some(x=>x.key==='veteran'&&x.id!==out.id&&x.state==='ready'&&(x.war||0)<3))score+=2;
 if(incoming.key==='vanguard'&&this.canUse(incoming,1,'name')&&p.deck.some(x=>x.key==='relief'))score+=5;
 if(incoming.key==='medic'&&p.grave.some(x=>this.isGarrison(x)&&this.c.cards[x.key].deploy<=5))score+=5;
 if(incoming.key==='breaker')score+=enemy.length?5:0;
 if(own.filter(x=>x.kind==='unit').length===1&&enemy.some(x=>x.kind==='unit'&&x.state==='ready')&&delay>3)score-=8;
 return score;
};
Game.prototype.aiReliefChoice=function(c){const ranked=this.aiPick(this.choiceOptions(c),x=>this.aiReliefScore(c.owner,this.sourceOnField(x.targetId),this.p[c.owner].hand.find(u=>u.id===x.handId),this.c.responseWindow));
return ranked&&ranked.score>0?ranked.x:null;};
Game.prototype.aiReliefPlan=function(o){
 const p=this.p[o],spell=p.hand.find(x=>x.key==='relief');
if(!spell||!this.canUse(spell,1,'name')||!p.board.includes(null)||p.board.some(x=>x?.key==='relief')||this.effects.some(e=>e.owner===o&&e.code==='relief1'))return {score:-100};
 const lead=this.c.cards.relief.deploy*this.c.deployScale+this.c.responseWindow;
 const pairs=p.board.filter(x=>this.isGarrison(x)&&(x.state==='ready'||x.state==='deploying'&&this.remaining(x)<=lead)).flatMap(out=>p.deck.filter(x=>this.isGarrison(x)).map(incoming=>({out,incoming})));
 const best=this.aiPick(pairs,x=>this.aiReliefScore(o,x.out,x.incoming,lead));
return {score:best&&best.score>0?best.score+6:-100};
};


// A frozen rehearsal uses the same rules as real play, without ticking clocks or AI.
class TacticalPlan{
 constructor(live,owner=0){if(live.ended||live.c.aiVsAi||live.orderRequest||live.triggerRequest)throw Error('当前对局不能预操作');
this.live=live;
this.owner=owner;
this.actions=[];
live.running=false;
this.preview=this.copy(live);}
 copy(g){const x=Object.assign(Object.create(Game.prototype),JSON.parse(JSON.stringify(g)));
x.used=new Set(g.used);
x.graveLedger[x.turn]=x.graveCount;
x.running=false;
x.interactiveTriggers=false;
return x;}
 invoke(g,method,args){if(!['play','attack','useAbility','handAbility','graveAbility','choose','skip','useRelic'].includes(method)||args[0]!==this.owner)return false;
const triggers=g.interactiveTriggers;
g.interactiveTriggers=false;
g.running=true;
try{const r=g[method](...args);
return method==='skip'?true:r===true;}finally{g.running=false;
g.interactiveTriggers=triggers;}}
 add(method,args){const trial=this.copy(this.preview),safe=JSON.parse(JSON.stringify(args));
if(!this.invoke(trial,method,safe))return false;
const u=this.preview.locate(args[1])?.u||this.preview.sourceOnField(args[1]);
this.actions.push({method,args:safe,label:(u?this.live.c.cards[u.key].short+' · ':'')+({play:'部署',attack:'攻击',useAbility:'场上效果',handAbility:'手牌效果',useRelic:'Relic',graveAbility:'墓地效果',choose:'触发选择',skip:'放弃触发'}[method])});
this.preview=trial;
return true;}
 undo(){this.actions.pop();
this.preview=this.copy(this.live);
for(const a of this.actions)this.invoke(this.preview,a.method,a.args);
return this.preview;}
 clear(){this.actions=[];
this.preview=this.copy(this.live);
return this.preview;}
 commit(){const trial=this.copy(this.live);
for(let i=0;
i<this.actions.length;
i++)if(!this.invoke(trial,this.actions[i].method,this.actions[i].args))return{ok:false,index:i,error:'第'+(i+1)+'项不再满足条件，请撤销或清空后重新安排。'};
  for(const a of this.actions)this.invoke(this.live,a.method,a.args);
this.live.log('战术暂停恢复：执行 '+this.actions.length+' 项预操作');
this.live.running=true;
return{ok:true,count:this.actions.length,game:this.live};}
}


// Presentation receipts have their own sequence: never consume game IDs or RNG.
Game.prototype.feedback=function(type,data={}){this.feedbackSeq=(this.feedbackSeq||0)+1;(this.feedbackEvents??=[]).push({id:this.feedbackSeq,type,time:this.now,...data});
if(this.feedbackEvents.length>128)this.feedbackEvents.shift();};
function feedbackWrap(name,after){const original=Game.prototype[name];
Game.prototype[name]=function(...args){const result=original.apply(this,args);
after.call(this,args,result);
return result;};}
feedbackWrap('play',function([o,id],ok){if(ok)this.feedback('place',{owner:o,cardId:id});});
feedbackWrap('draw',function([o],ok){if(ok)this.feedback('draw',{owner:o});});
feedbackWrap('addGenerated',function([o]){this.feedback('draw',{owner:o});});
feedbackWrap('search',function([o],r){if(r.outcome==='hand')this.feedback('search',{owner:o});});
feedbackWrap('activate',function([u]){this.feedback('activate',{owner:u.owner});});
feedbackWrap('attack',function([o],ok){if(ok)this.feedback('attack',{owner:o});});
feedbackWrap('endTurn',function(){this.feedback('turn');});
feedbackWrap('bounce',function([u],ok){if(ok)this.feedback('return',{owner:u.owner});});
for(const [method,type] of [['delayControl','delay'],['postpone','delay'],['redeploy','delay'],['recoverControl','return']])feedbackWrap(method,function(args,ok){if(ok)this.feedback(type);});
for(const [method,type,state] of [['sendGrave','grave','grave'],['banish','banish','exiled'],['resolve','arrive','ready']]){
 const original=Game.prototype[method];
Game.prototype[method]=function(u,...rest){const previous=u?.state;
const result=original.call(this,u,...rest);
if(u&&previous!==state&&u.state===state)this.feedback(type,{owner:u.owner,cardId:u.id});
return result;};
}
const feedbackDamage=Game.prototype.damage;
Game.prototype.damage=function(t,n){const hp=t?.hp;
const result=feedbackDamage.call(this,t,n);
if(t&&hp>t.hp)this.feedback('damage',{power:hp-t.hp,target:{owner:t.owner,id:t.id??'hero'},battle:!!this.feedbackBattle});
return result;};
const feedbackBattle=Game.prototype.battleDamage;
Game.prototype.battleDamage=function(...args){this.feedbackBattle=true;
try{return feedbackBattle.apply(this,args);}finally{this.feedbackBattle=false;}};
const feedbackResolve=Game.prototype.resolveEffect;
Game.prototype.resolveEffect=function(e){const before=[...this.p,...this.field()].map(u=>({u,hp:u.hp,readyAt:u.readyAt}));
const end=this.turnEndsAt;
const result=feedbackResolve.call(this,e);
this.feedback('resolve');
for(const b of before){if(b.u.hp>b.hp)this.feedback('heal',{power:b.u.hp-b.hp});
if(b.u.readyAt!==b.readyAt&&Number.isFinite(b.u.readyAt)&&Number.isFinite(b.readyAt))this.feedback(b.u.readyAt>b.readyAt?'delay':'haste');}if(end!==this.turnEndsAt)this.feedback(this.turnEndsAt>end?'delay':'haste');
return result;};
const feedbackFinish=Game.prototype.finish;
Game.prototype.finish=function(...args){const was=this.ended;
const result=feedbackFinish.apply(this,args);
if(!was&&this.ended)this.feedback('finish',{win:this.p[0].hp>this.p[1].hp});
return result;};

const OPENING_DEMO_ACTIONS=[{"time": 0, "method": "play", "args": [0, 18, null], "key": "ritual"}, {"time": 0.1, "method": "play", "args": [0, 4, null], "key": "imp"}, {"time": 0.2, "method": "play", "args": [0, 16, null], "key": "amulet"}, {"time": 0.3, "method": "play", "args": [0, 14, null], "key": "furnace"}, {"time": 0.4, "method": "play", "args": [0, 19, null], "key": "sacrifice"}, {"time": 1.8, "method": "useAbility", "args": [0, 16, 1, 19]}, {"time": 1.9, "method": "choose", "args": [0, 65, 30], "choiceCode": "sacrifice2", "sourceId": 19}, {"time": 2, "method": "useAbility", "args": [0, 16, 1, 4]}, {"time": 2.1, "method": "choose", "args": [0, 70, 1], "choiceCode": "imp3", "sourceId": 4}, {"time": 4, "method": "play", "args": [0, 27, null], "key": "guard"}, {"time": 4.1, "method": "useAbility", "args": [0, 16, 1, 27]}, {"time": 4.1, "method": "play", "args": [0, 30, {"zone": "exiled", "id": 4, "key": "guard", "costIds": [74]}], "key": "recall", "costKeys": ["ember", "echo"]}, {"time": 7, "method": "play", "args": [0, 9, {"owner": 0, "id": 14}], "key": "echo"}, {"time": 8, "method": "play", "args": [0, 23, null], "key": "rebirth"}, {"time": 8.6, "method": "useAbility", "args": [0, 16, 1, 23]}, {"time": 8.7, "method": "choose", "args": [0, 82, 21], "choiceCode": "rebirth2", "sourceId": 23}, {"time": 8.9, "method": "handAbility", "args": [0, 12]}, {"time": 9.1, "method": "play", "args": [0, 4, null], "key": "imp"}, {"time": 9.7, "method": "play", "args": [0, 21, null], "key": "sacrifice"}, {"time": 9.9, "method": "useAbility", "args": [0, 16, 1, 21]}, {"time": 10, "method": "useAbility", "args": [0, 16, 1, 4]}, {"time": 10.1, "method": "choose", "choiceCode": "imp3", "sourceId": 4, "args": [0, null, 1]}, {"time": 11.2, "method": "play", "key": "echo", "args": [0, -1, {"owner": 0, "id": 14}]}, {"time": 12, "method": "play", "args": [0, 25, null], "key": "guard"}, {"time": 12.4, "method": "useAbility", "args": [0, 16, 1, 25]}, {"time": 16.1, "method": "play", "args": [0, 24, null], "key": "demon"}, {"time": 16.2, "method": "useAbility", "args": [0, 16, 1, 24]}, {"time": 16.3, "method": "choose", "choiceCode": "demon2", "sourceId": 24, "args": [0, null, 10]}, {"time": 36.1, "method": "play", "key": "furnace", "args": [0, 15, null]}, {"time": 36.2, "method": "play", "args": [0, 5, null], "key": "imp"}, {"time": 36.3, "method": "useAbility", "args": [0, 13, 1, 5]}, {"time": 36.4, "method": "play", "args": [0, 6, null], "key": "imp"}, {"time": 36.5, "method": "useAbility", "args": [0, 13, 1, 6]}, {"time": 38.2, "method": "play", "args": [0, 2, null], "key": "hell"}, {"time": 40, "method": "play", "key": "amulet", "args": [0, 17, null]}, {"time": 40, "method": "choose", "args": [0, 95, 1], "choiceCode": "imp3", "sourceId": 5}, {"time": 40.05, "method": "choose", "args": [0, 104, 1], "choiceCode": "imp3", "sourceId": 6}, {"time": 41, "method": "play", "args": [0, 101, {"owner": 0, "id": 13}], "key": "echo"}, {"time": 41.05, "method": "play", "args": [0, 110, {"owner": 0, "id": 13}], "key": "echo"}, {"time": 42.2, "method": "play", "args": [0, 22, null], "key": "rebirth"}, {"time": 42.3, "method": "useAbility", "args": [0, 13, 1, 22]}, {"time": 44.1, "method": "play", "key": "guard", "args": [0, 26, null]}, {"time": 44.2, "method": "useAbility", "args": [0, 15, 1, 26]}, {"time": 44.3, "method": "useAbility", "args": [0, 2, 1, 20]}];

// Recorded engine commands, not scripted HP changes. All actions retain legality checks.
class OpeningDemo {
 constructor(){this.game=new Game({bot:false,aiVsAi:false,startHealth:30,seed:42});
this.game.running=true;
this.game.interactiveOrdering=true;
this.game.interactiveTriggers=false;
this.index=0;
this.accumulator=0;
this.done=false;
this.error='';
this.label='固定教学起手 · 等待第一步';
this.trace=[];}
 settleOrder(){let limit=100;
while(this.game.orderRequest&&limit-->0){const r=this.game.orderRequest;
this.game.confirmEffectOrder(r.owner,[...r.ids].reverse());}if(limit<=0)throw Error('效果排序未能完成');}
 advance(dt){const g=this.game;
if(this.done||!g.running)return;
this.accumulator+=dt;
  try{while(this.accumulator>=.05-1e-9&&!this.done&&g.running){this.settleOrder();
   while(this.index<OPENING_DEMO_ACTIONS.length&&OPENING_DEMO_ACTIONS[this.index].time<=g.now+1e-7){
    const a=JSON.parse(JSON.stringify(OPENING_DEMO_ACTIONS[this.index])),args=a.args;
    if(a.method==='choose'){const c=g.choices.find(c=>c.code===a.choiceCode&&c.sourceId===a.sourceId);
if(!c)throw Error('触发效果不存在：'+a.choiceCode);
args[1]=c.id;}
    if(a.method==='play'){const u=g.p[0].hand.find(u=>u.id===args[1]&&u.key===a.key)||g.p[0].hand.find(u=>u.key===a.key);
if(!u)throw Error('手牌不存在：'+a.key);
args[1]=u.id;
if(a.costKeys){const pool=[...g.p[0].hand];
args[2].costIds=a.costKeys.map(k=>{const i=pool.findIndex(u=>u.key===k);
if(i<0)throw Error('缺少铭文代价');
return pool.splice(i,1)[0].id;});}}
    const source=g.sourceOnField(args[1])||g.p[0].hand.find(u=>u.id===args[1]);
const key=a.key||source?.key||a.choiceCode?.replace(/[123]$/,'');
    if(!g[a.method](...args))throw Error('操作被引擎拒绝：'+a.method);
    this.label=g.now.toFixed(2)+'s · '+({play:'部署',choose:'选择触发',useAbility:'发动场上效果',handAbility:'发动手牌效果'}[a.method])+' · '+(g.c.cards[key]?.short||a.choiceCode);
    this.lastKey=key;
this.trace.push({time:g.now,method:a.method,args,label:this.label});
this.index++;
this.settleOrder();
   }
   g.tick(.05);
this.accumulator-=.05;
this.settleOrder();
   if(g.ended||g.turn!==1){this.done=true;
g.running=false;}
  }}catch(e){this.error='第 '+(this.index+1)+' 步：'+e.message;
g.running=false;
this.done=true;}
 }
 get damage(){return 30-this.game.p[1].hp;}
 get total(){return OPENING_DEMO_ACTIONS.length;}
 get nextTime(){return OPENING_DEMO_ACTIONS[this.index]?.time;}
}

const NEUTRAL_TEXT={"intercept": "接替此次攻击", "borrow": "本回合+5s，下个己方回合基础时长−5s", "cycle": "抽一张，再放回一张", "accelerate": "剩余部署−3s"};
// Factionless cards share the existing trigger/order UI and timing engine.
const neutralBase={};
for(const name of ['play','resolve','choiceOptions','choose','skip','clean','detach','banish','attack','endTurn','bot','aiPlan','resolveEffect','confirmTriggers'])neutralBase[name]=Game.prototype[name];
Object.assign(Game.prototype,{
 isNeutral(u){return !!u&&this.c.cards[u.key]?.faction==='neutral';},
 neutralOffer(u,code,data={}){const c=this.controlOffer(u,code,data);
if(c&&data.required)c.until=Number.MAX_SAFE_INTEGER;
return c;},
 play(o,id,target,slot){const card=this.p[o].hand.find(u=>u.id===id),discount=card?.nextDeployDiscount||0;
const ok=neutralBase.play.call(this,o,id,target,slot);
if(!ok)return false;
const u=this.sourceOnField(id);
if(discount&&u){u.readyAt=this.now+Math.max(1,this.c.cards[u.key].deploy*this.c.deployScale-discount);
delete u.nextDeployDiscount;}if(['traveler','courier','evacuate'].includes(u?.key))this.neutralOffer(u,u.key+'1');
return true;},
 choiceOptions(c){if(!this.isNeutral({key:c.key}))return neutralBase.choiceOptions.call(this,c);
const u=this.controlSource(c.sourceId),o=c.owner,p=this.p[o];
if(!u||c.turn!==this.turn||c.until<this.now||(!c.data.required&&this.used.has(this.controlUsage(c))))return[];
const opts=xs=>xs.map(x=>({value:x.id,targetId:x.id,label:this.c.cards[x.key].short+' #'+x.id})),pending=this.field().filter(x=>x.state==='deploying');
 switch(c.code){
 case'traveler1':return this.sourceOnField(u.id)&&u.state==='deploying'?opts(pending.filter(x=>x.owner===o&&x.id!==u.id)):[];
 case'traveler2':return this.exiled.some(x=>x.id===u.id)&&p.hand.length<this.c.handLimit?[{value:u.id,label:this.c.cards[u.key].short}]:[];
 case'understudy1':return this.sourceOnField(u.id)&&u.state==='deploying'&&this.events.some(e=>e.id===c.data.eventId)?[{value:c.data.eventId,label:NEUTRAL_TEXT.intercept}]:[];
 case'courier1':return this.sourceOnField(u.id)&&!u.courierCargo?.length?opts(p.hand):[];
 case'tomorrow1':return [{value:1,label:NEUTRAL_TEXT.borrow}];
 case'contract2':return [{value:1,label:NEUTRAL_TEXT.cycle}];
 case'contract3':return opts(p.hand);
 case'evacuate1':return this.sourceOnField(u.id)?opts(pending.filter(x=>x.owner===o&&this.canBounce(x))):[];
 case'offbeat1':return opts(pending);
 case'monument1':return this.sourceOnField(u.id)&&u.state==='deploying'?[{value:1,label:NEUTRAL_TEXT.accelerate}]:[];
 case'monument2':return opts(this.exiled.filter(x=>x.owner===o&&x.kind==='unit'));
 }return[];},
 choose(o,id,value){const c=this.choices.find(x=>x.id===id&&x.owner===o);
if(!c||!this.isNeutral({key:c.key}))return neutralBase.choose.call(this,o,id,value);
if(!this.running||this.ended)return false;
const option=this.choiceOptions(c).find(x=>x.value===value),u=this.controlSource(c.sourceId);
if(!option||!u)return false;
this.choices=this.choices.filter(x=>x.id!==id);
if(c.data.required){const t=this.p[o].hand.find(x=>x.id===value);
if(t){this.detach(t);
t.state='deck';
this.p[o].deck.push(t);}if(this.sourceOnField(u.id)&&u.state==='resolving')this.sendGrave(u);
return true;}this.used.add(this.controlUsage(c));
this.activate(u,c.code,{...c.data,...option});
this.drain();
return true;},
 confirmTriggers(o,selections){const r=this.triggerRequest;
if(r&&r.owner===o&&this.choices.some(c=>r.ids.includes(c.id)&&c.data?.required&&!selections.some(s=>s.id===c.id)))return false;
return neutralBase.confirmTriggers.call(this,o,selections);},
 skip(o,id){const c=this.choices.find(x=>x.id===id&&x.owner===o);
if(c?.data?.required){const opt=this.choiceOptions(c)[0];
if(opt){this.choose(o,id,opt.value);
return;}}return neutralBase.skip.call(this,o,id);},
 resolve(u){if(!this.isNeutral(u))return neutralBase.resolve.call(this,u);
if(u.kind==='unit'){neutralBase.resolve.call(this,u);
if(u.key==='courier'&&this.canUse(u,2,'name')){this.spend(u,2,'name');
this.activate(u,'courier2');}if(u.key==='understudy'&&u.hp<u.maxHp/2)this.activate(u,'understudy2');
return;}
 u.state='resolving';
const code={tomorrow:'tomorrow1',contract:'contract1',evacuate:'evacuate2',offbeat:'offbeat1',monument:'monument2'}[u.key];
if(!this.canUse(u,+code.slice(-1),'name')){this.sendGrave(u);
return;}
 if(['contract','evacuate'].includes(u.key)){this.spend(u,+code.slice(-1),'name');
this.activate(u,code);}else this.neutralOffer(u,code);
 if(!this.choices.some(c=>c.sourceId===u.id)&&!this.effects.some(e=>e.sourceId===u.id))this.sendGrave(u);
 },
 resolveEffect(e){if(!this.isNeutral({key:e.key}))return neutralBase.resolveEffect.call(this,e);
const o=e.owner,p=this.p[o],u=this.sourceOnField(e.sourceId),d=e.data,t=this.controlSource(d.targetId);
this.log(this.c.cards[e.key].short+' '+e.code.slice(-1));
 switch(e.code){
 case'traveler1':if(u?.state==='deploying'&&t?.state==='deploying'&&this.sourceOnField(t.id)&&t.owner===o){t.readyAt=Math.max(this.now,t.readyAt-3);
u.readyAt+=3;}break;
 case'traveler2':if(this.recoverControl(o,e.sourceId,'exiled'))this.p[o].hand.find(x=>x.id===e.sourceId).noDeployTurn=this.turn;
break;
 case'understudy1':{const event=this.events.find(x=>x.id===d.eventId);
if(u?.state==='deploying'&&event){event.target=this.ref(o,u);
u.readyAt=Math.max(this.now,u.readyAt-2);}break;}
 case'understudy2':if(u?.state==='ready')u.atk+=3;
break;
 case'courier1':{const card=p.hand.find(x=>x.id===d.targetId);
if(u&&card&&!u.courierCargo?.length){this.detach(card);
card.state='tucked';
u.courierCargo=[card];}break;}
 case'courier2':{const cargo=u?.courierCargo||[];
if(u)u.courierCargo=[];
for(const card of cargo){if(p.hand.length<this.c.handLimit){card.state='hand';
p.hand.push(card);
this.onCardReturned(card);}else this.sendGrave(card);}this.draw(o);
break;}
 case'tomorrow1':this.turnEndsAt+=5;
this.p[this.active].futureTurnDebt=(this.p[this.active].futureTurnDebt||0)+5;
break;
 case'contract1':case'contract2':{this.draw(o);
if(e.code==='contract1'){this.draw(o);
this.draw(o);}const source=this.controlSource(e.sourceId);
if(source&&p.hand.length)this.neutralOffer(source,'contract3',{required:true});
break;}
 case'evacuate1':if(t?.state==='deploying'&&this.sourceOnField(t.id)&&t.owner===o&&this.bounce(t,true)){if(u)u.evacuateTargetId=t.id;}break;
 case'evacuate2':{const card=p.hand.find(x=>x.id===u?.evacuateTargetId);
if(card)card.nextDeployDiscount=(card.nextDeployDiscount||0)+2;
break;}
 case'offbeat1':if(t?.state==='deploying'&&this.sourceOnField(t.id))t.readyAt=this.now+3;
break;
 case'monument1':if(u?.state==='deploying')u.readyAt=Math.max(this.now,u.readyAt-3);
break;
 case'monument2':{const card=this.exiled.find(x=>x.id===d.targetId&&x.owner===o&&x.kind==='unit');
if(card){this.exiled=this.exiled.filter(x=>x.id!==card.id);
p.deck.push({id:card.id,owner:o,key:card.key,kind:card.kind,state:'deck'});
p.hp=Math.min(p.maxHp,p.hp+Math.min(5,this.c.cards[card.key].hp));}break;}
 }
 if(u?.kind==='spell'&&u.state==='resolving'&&!this.choices.some(c=>c.sourceId===u.id&&c.data?.required))this.sendGrave(u);
 },
 detach(u){const cargo=this.sourceOnField(u?.id)?.courierCargo||[];
if(cargo.length)u.courierCargo=[];
const result=neutralBase.detach.call(this,u);
for(const card of cargo)this.sendGrave(card);
return result;},
 banish(u,listeners){const from=!!this.sourceOnField(u?.id),closing=this.closing,monuments=this.field().filter(x=>x.key==='monument'&&x.owner===u?.owner&&x.state==='deploying');
const result=neutralBase.banish.call(this,u,listeners);
if(from&&closing&&['traveler','contract'].includes(u.key))this.neutralOffer(this.controlSource(u.id),u.key+'2');
if(u?.kind==='unit'&&!closing)for(const m of monuments)if(this.sourceOnField(m.id))this.neutralOffer(m,'monument1');
return result;},
 attack(o,id,target){const ok=neutralBase.attack.call(this,o,id,target);
if(ok){const event=this.events.at(-1);
for(const u of this.p[1-o].board.filter(x=>x?.key==='understudy'&&x.state==='deploying'))this.neutralOffer(u,'understudy1',{eventId:event.id});}return ok;},
 endTurn(){for(const c of [...this.choices].filter(c=>c.data?.required)){if(this.interactiveTriggers&&!(c.owner===0?this.c.aiVsAi:this.c.bot)){this.prepareTriggerChoice();
return;}const option=this.choiceOptions(c)[0];
if(option)this.choose(c.owner,c.id,option.value);}const turn=this.turn;
const result=neutralBase.endTurn.call(this);
if(this.turn!==turn){const p=this.p[this.active],debt=p.futureTurnDebt||0;
this.turnEndsAt-=Math.min(debt,Math.max(0,this.c.turnSeconds-2));
p.futureTurnDebt=0;}return result;},
 clean(){neutralBase.clean.call(this);
for(const u of this.field().filter(x=>this.isNeutral(x)&&x.kind==='spell'&&x.state==='resolving'))if(!this.choices.some(c=>c.sourceId===u.id)&&!this.effects.some(e=>e.sourceId===u.id))this.sendGrave(u);},
 bot(o){if(!this.running||this.ended)return;
for(const c of [...this.choices].filter(x=>x.owner===o&&this.isNeutral({key:x.key}))){let opts=this.choiceOptions(c);
if(c.code==='offbeat1')opts=opts.filter(x=>{const t=this.sourceOnField(x.targetId);
return t.owner===o?this.remaining(t)>3:this.remaining(t)<3;});
if(c.code==='traveler1')opts=opts.filter(x=>this.remaining(this.sourceOnField(x.targetId))>3);
if(c.code==='evacuate1')opts=opts.filter(x=>{const t=this.sourceOnField(x.targetId);
return t.id!==c.sourceId&&this.remaining(t)>this.turnEndsAt-this.now;});
if(opts.length)this.choose(o,c.id,opts[0].value);
else this.skip(o,c.id);}return neutralBase.bot.call(this,o);},
 aiPlan(o,key){if(this.c.cards[key]?.faction!=='neutral')return neutralBase.aiPlan.call(this,o,key);
const time=this.turnEndsAt-this.now;
return {score:key==='offbeat'?(this.field().some(x=>x.state==='deploying'&&(x.owner===o?this.remaining(x)>4:this.remaining(x)<3))?7:-100):key==='evacuate'?(this.p[o].board.some(x=>x?.state==='deploying'&&this.remaining(x)>time)?7:-100):key==='monument'?(this.exiled.some(x=>x.owner===o&&x.kind==='unit')?6:-2):key==='contract'?5:this.c.cards[key].deploy<=time?6:1};}
});

// BEGIN EXPANSION_RULES
const weaveResolve=Game.prototype.resolve,weaveEffect=Game.prototype.resolveEffect,weaveAI=Game.prototype.aiPlan;
Game.prototype.resolve=function(u){if(!['spark','filament','shell','pulse','mend','knot'].includes(u.key))return weaveResolve.call(this,u);
if(u.kind==='unit')weaveResolve.call(this,u);
else u.state='resolving';
this.activate(u,u.key+'1');};
Game.prototype.resolveEffect=function(e){if(!['spark','filament','shell','pulse','mend','knot'].includes(e.key))return weaveEffect.call(this,e);
const p=this.p[e.owner],enemy=this.p[1-e.owner],u=this.sourceOnField(e.sourceId);
switch(e.key){case'spark':this.damage(enemy,1);
break;
case'filament':{const t=p.board.filter(x=>x?.state==='deploying'&&x.id!==e.sourceId).sort((a,b)=>b.readyAt-a.readyAt)[0];
if(t)t.readyAt=Math.max(this.now,t.readyAt-2);
break;}case'shell':p.hp=Math.min(p.maxHp,p.hp+2);
break;
case'pulse':{const t=enemy.board.filter(this.isDeployedMonster).sort((a,b)=>a.hp-b.hp||a.id-b.id)[0];
this.damage(t||enemy,t?3:2);
break;}case'mend':p.hp=Math.min(p.maxHp,p.hp+3);
this.draw(e.owner);
break;
case'knot':this.draw(e.owner);
break;}if(u?.kind==='spell')this.sendGrave(u);};
Game.prototype.aiPlan=function(o,key){if(!['spark','filament','shell','pulse','mend','knot'].includes(key))return weaveAI.call(this,o,key);
return{score:key==='mend'?(this.p[o].hp<this.p[o].maxHp-2?8:2):key==='pulse'?8:6};};

const expBase={};
for(const k of ['resolve','resolveEffect','choiceOptions','choose','sendGrave','banish','bounce','onCardReturned','endTurn','bot','aiPlan','aiMillScore','clean'])expBase[k]=Game.prototype[k];
const EXP_IDS=new Set(['siegewalker','fracture','meshling','weaveanchor','weaveloom','weaveseed','lantern','broker','wayfarer','sundial','cinderkeeper','ashvessel','soulkiln','ashharvester','relayrider','quartermaster','rearguard','snowdispatch']);
Object.assign(Game.prototype,{
 clean(){expBase.clean.call(this);
for(const u of this.field().filter(x=>EXP_IDS.has(x.key)&&x.kind==='spell'&&x.state==='resolving'))if(!this.choices.some(c=>c.sourceId===u.id)&&!this.effects.some(e=>e.sourceId===u.id))this.sendGrave(u);},
 aiMillScore(o,u){if(u.key==='ashvessel')return this.canUse(u,1,'name')&&this.p[o].grave.some(x=>x.kind==='spell'&&this.isEmberCard(x))&&this.p[o].hand.length<this.c.handLimit?11:1;
if(u.key==='cinderkeeper')return this.canUse(u,2,'name')&&this.p[o].hp<this.p[o].maxHp?4:0;
if(u.key==='ashharvester')return -3;
return expBase.aiMillScore.call(this,o,u);},
 expAuto(u,n,data={}){if(n===1&&['weaveanchor','rearguard','lantern','siegewalker'].includes(u.key)||u.key==='lantern'&&n===2){this.activate(u,u.key+n,data);
return;}if(!this.canUse(u,n,'name'))return;
this.spend(u,n,'name');
this.activate(u,u.key+n,data);},
 expOffer(u,n){return this.controlOffer(u,u.key+n,{oncePerName:u.key!=='fracture'});},
 expLongest(o,amount,except){const t=this.p[o].board.filter(x=>x?.state==='deploying'&&x.id!==except).sort((a,b)=>b.readyAt-a.readyAt||a.id-b.id)[0];
if(t)t.readyAt=Math.max(this.now,t.readyAt-amount);},
 resolve(u){const observers=this.p[u.owner].board.filter(x=>x?.key==='meshling'&&x.id!==u.id&&x.state==='ready');
if(!EXP_IDS.has(u.key))expBase.resolve.call(this,u);
else if(u.kind==='unit'){expBase.resolve.call(this,u);
if(['meshling','weaveseed','wayfarer','cinderkeeper','ashharvester','relayrider','quartermaster'].includes(u.key))this.expOffer(u,1);
else this.expAuto(u,1);}else{u.state='resolving';
if(['broker','snowdispatch','fracture'].includes(u.key))this.expOffer(u,1);
else if(u.key==='soulkiln')this.expOffer(u,2);
else this.expAuto(u,1);
if(!this.choices.some(c=>c.sourceId===u.id)&&!this.effects.some(e=>e.sourceId===u.id))this.sendGrave(u);}for(const m of observers)if(this.sourceOnField(m.id))this.expAuto(m,2);},
 choiceOptions(c){if(!EXP_IDS.has(c.key))return expBase.choiceOptions.call(this,c);
const u=this.controlSource(c.sourceId),p=this.p[c.owner];
if(!u||c.turn!==this.turn||c.until<this.now||(c.data?.oncePerName!==false&&this.used.has(this.controlUsage(c))))return[];
const opts=a=>a.map(t=>({value:t.id,targetId:t.id,label:this.c.cards[t.key].short+' #'+t.id}));
switch(c.code){
 case'fracture1':return opts(this.p[1-c.owner].board.filter(x=>x?.kind==='unit'));
 case'meshling1':return opts(p.board.filter(x=>x?.state==='deploying'&&x.id!==u.id));
 case'weaveseed1':return p.hand.length<this.c.handLimit?opts(p.grave.filter(x=>x.kind==='unit'&&this.c.cards[x.key].faction==='weave'&&this.c.cards[x.key].deploy<=7)):[];
 case'broker1':return opts(p.hand);
 case'wayfarer1':return opts(p.grave.filter(x=>x.kind==='unit'&&this.c.cards[x.key].atk<=2));
 case'cinderkeeper1':case'soulkiln2':return opts(p.deck.filter(x=>x.kind==='unit'&&this.isEmberCard(x)));
 case'ashvessel1':return p.grave.includes(u)&&p.hand.length<this.c.handLimit?opts(p.grave.filter(x=>x.kind==='spell'&&this.isEmberCard(x))):[];
 case'ashharvester1':return opts(this.exiled.filter(x=>x.owner===c.owner&&this.isEmberCard(x)));
 case'relayrider1':case'snowdispatch1':return opts(p.board.filter(x=>x?.kind==='unit'&&x.state==='ready'&&x.id!==u.id&&this.canBounce(x)));
 case'quartermaster1':return opts(p.hand.filter(x=>x.kind==='unit'&&this.c.cards[x.key].faction==='garrison'));
 case'snowdispatch2':return p.grave.includes(u)&&p.hand.length<this.c.handLimit?opts(p.grave.filter(x=>x.kind==='unit'&&this.c.cards[x.key].faction==='garrison')):[];
 }return[];},
 choose(o,id,value){const c=this.choices.find(x=>x.id===id&&x.owner===o);
if(!c||!EXP_IDS.has(c.key))return expBase.choose.call(this,o,id,value);
if(!this.running||this.ended)return false;
const option=this.choiceOptions(c).find(x=>x.value===value),u=this.controlSource(c.sourceId);
if(!option||!u)return false;
if(c.data?.oncePerName!==false)this.used.add(this.controlUsage(c));
this.choices=this.choices.filter(x=>x.id!==id);
if(c.code==='broker1')this.sendGrave(this.p[o].hand.find(x=>x.id===value));
if(['ashvessel1','snowdispatch2'].includes(c.code))this.banish(u);
this.activate(u,c.code,option);
this.drain();
return true;},
 resolveEffect(e){if(!EXP_IDS.has(e.key))return expBase.resolveEffect.call(this,e);
const o=e.owner,p=this.p[o],u=this.sourceOnField(e.sourceId),t=this.controlSource(e.data.targetId);
this.log(this.c.cards[e.key].short+' '+e.code.slice(-1));
switch(e.code){
 case'siegewalker1':if(u&&this.graveCount[o]>0)u.shield=(u.shield||0)+2;
break;
 case'siegewalker2':this.damage(this.p[1-o],2);
break;
 case'fracture1':if(t?.owner===1-o&&this.sourceOnField(t.id)&&t.kind==='unit'){this.damage(t,7);
if(t.hp>0&&t.state==='deploying')t.readyAt+=2;}break;
 case'meshling1':if(t?.owner===o&&this.sourceOnField(t.id)&&t.state==='deploying')t.readyAt=Math.max(this.now,t.readyAt-2);
break;
 case'meshling2':if(u){u.hp++;
u.maxHp++;}break;
 case'weaveanchor1':case'rearguard1':if(u)u.shield=(u.shield||0)+2;
break;
 case'weaveanchor2':case'weaveloom2':p.hp=Math.min(p.maxHp,p.hp+2);
break;
 case'weaveloom1':this.draw(o);
this.expLongest(o,2,e.sourceId);
break;
 case'weaveseed1':case'ashvessel1':case'snowdispatch2':this.recoverControl(o,e.data.targetId,'grave');
break;
 case'weaveseed2':case'lantern1':case'wayfarer2':case'sundial2':case'relayrider2':this.draw(o);
break;
 case'lantern2':if(u?.state==='ready')u.shield=(u.shield||0)+1;
break;
 case'broker1':this.draw(o);
this.draw(o);
break;
 case'wayfarer1':if(t?.owner===o&&this.locate(t.id)?.zone==='grave'){this.detach(t);
p.deck.push({id:t.id,owner:o,key:t.key,kind:t.kind,state:'deck'});
p.hp=Math.min(p.maxHp,p.hp+2);}break;
 case'sundial1':for(const x of p.board.filter(x=>x?.state==='deploying'&&x.id!==e.sourceId))x.readyAt=Math.max(this.now,x.readyAt-1);
this.draw(o);
this.draw(o);
break;
 case'cinderkeeper1':case'soulkiln2':this.moveDeckGrave(o,e.data.targetId);
break;
 case'cinderkeeper2':p.hp=Math.min(p.maxHp,p.hp+1);
break;
 case'ashvessel2':this.expLongest(o,2);
break;
 case'soulkiln1':this.damage(this.p[1-o],1);
break;
 case'ashharvester1':if(t?.owner===o&&this.exiled.some(x=>x.id===t.id)){this.exiled=this.exiled.filter(x=>x.id!==t.id);
p.deck.push({id:t.id,owner:o,key:t.key,kind:t.kind,state:'deck'});
if(u){u.atk++;
u.hp++;
u.maxHp++;}p.hp=Math.min(p.maxHp,p.hp+2);}break;
 case'ashharvester2':if(u)u.atk++;
break;
 case'relayrider1':if(t?.owner===o&&t.state==='ready'&&this.sourceOnField(t.id))this.bounce(t);
break;
 case'quartermaster1':if(t&&p.hand.includes(t))t.nextDeployDiscount=(t.nextDeployDiscount||0)+2;
break;
 case'quartermaster2':for(const x of p.board.filter(this.isDeployedMonster))x.shield=(x.shield||0)+1;
break;
 case'rearguard2':p.hp=Math.min(p.maxHp,p.hp+3);
break;
 case'snowdispatch1':if(t?.owner===o&&t.state==='ready'&&this.sourceOnField(t.id)&&this.bounce(t))this.expLongest(o,3);
break;
 }if(u?.kind==='spell'&&u.state==='resolving'&&!this.choices.some(c=>c.sourceId===u.id))this.sendGrave(u);},
 sendGrave(u){if(!u)return;
const already=this.locate(u.id)?.zone==='grave',from=!!this.sourceOnField(u.id),watch=this.p[u.owner].board.filter(x=>x&&x.id!==u.id&&((x.key==='soulkiln'&&x.state==='deploying')||(x.key==='ashharvester'&&x.state==='ready')));
const result=expBase.sendGrave.call(this,u);
if(already||this.locate(u.id)?.zone!=='grave')return result;
if(u.key==='cinderkeeper')this.expAuto(u,2);
if(u.key==='ashvessel')this.expOffer(u,1);
if(u.key==='wayfarer'&&from)this.expAuto(u,2);
if(u.kind==='unit')for(const x of watch)if(this.sourceOnField(x.id))this.expAuto(x,x.key==='soulkiln'?1:2);
return result;},
 banish(u,listeners){if(!u)return;
const closing=this.closing,watch=this.p[u.owner].board.filter(x=>x?.key==='weaveanchor'&&x.id!==u.id&&x.state==='ready');
const result=expBase.banish.call(this,u,listeners);
if(u.key==='ashvessel'||u.key==='weaveseed'||closing&&['weaveloom','sundial','siegewalker'].includes(u.key))this.expAuto(u,2);
if(u.kind==='unit')for(const x of watch)if(this.sourceOnField(x.id))this.expAuto(x,2);
return result;},
 bounce(u,...args){const prev=this.expReturning;
this.expReturning=u?.id;
try{return expBase.bounce.call(this,u,...args);}finally{this.expReturning=prev;}},
 onCardReturned(u){expBase.onCardReturned.call(this,u);
if(this.expReturning!==u.id)return;
if(['relayrider','rearguard'].includes(u.key))this.expAuto(u,2);
for(const x of this.p[u.owner].board.filter(x=>x?.key==='quartermaster'&&x.id!==u.id))this.expAuto(x,2);
if(u.kind==='unit')for(const x of this.p[u.owner].grave.filter(x=>x.key==='snowdispatch'))this.expOffer(x,2);},
 endTurn(){const before=this.turn,result=expBase.endTurn.call(this);
if(this.turn!==before)for(const x of this.p[this.active].board.filter(x=>x?.key==='lantern'&&x.state==='ready'))this.expAuto(x,2);
return result;},
 bot(o){if(!this.running||this.ended)return;
for(const c of [...this.choices].filter(c=>c.owner===o&&EXP_IDS.has(c.key))){let opts=this.choiceOptions(c);
if(['relayrider1','snowdispatch1'].includes(c.code))opts=opts.filter(x=>{const t=this.sourceOnField(x.targetId);
return t&&(t.hp<t.maxHp||['vanguard','medic','bulwark'].includes(t.key)||t.key==='rearguard'&&this.p[o].hp<=this.p[o].maxHp-3||t.key==='relayrider'&&this.p[o].hand.length<this.c.handLimit-1&&this.p[o].deck.length>0);});
if(opts.length){opts.sort((a,b)=>{const val=x=>{const t=this.controlSource(x.targetId);
if(['ashvessel1','snowdispatch2','weaveseed1'].includes(c.code))return this.aiPlan(o,t.key).score; if(c.code==='meshling1'){const left=this.remaining(t),budget=this.turnEndsAt-this.now;
return(left>budget&&left-2<=budget?20:0)+left;}if(c.code==='fracture1')return (t.hp<=4?20:0)+t.atk; if(['cinderkeeper1','soulkiln2'].includes(c.code))return this.aiMillScore(o,t);
if(c.code==='broker1')return ['ashvessel','cinderkeeper','sacrifice','rebirth'].includes(t.key)?20:-this.c.cards[t.key].deploy;
return this.c.cards[t.key].atk||this.c.cards[t.key].deploy;};
return val(b)-val(a);});
this.choose(o,c.id,opts[0].value);}else this.skip(o,c.id);}return expBase.bot.call(this,o);},
 aiPlan(o,key){if(!EXP_IDS.has(key))return expBase.aiPlan.call(this,o,key);
const d=this.c.cards[key],p=this.p[o],budget=this.turnEndsAt-this.now,fit=d.deploy*this.c.deployScale<=budget;
if(!fit&&!['weaveseed','weaveloom','sundial','siegewalker'].includes(key))return{score:-100};
return{score:d.kind==='unit'?(fit?7+d.atk*.7:1):key==='fracture'?(this.p[1-o].board.some(x=>x?.kind==='unit')?12:-100):key==='broker'?(p.hand.length>2?5:-100):key==='snowdispatch'?(p.board.some(x=>x?.state==='ready'&&x.kind==='unit')?6:-100):6};}
});

// END EXPANSION_RULES
function installSnowlineRevision(Game, cards, english, inscriptions, deckCounts) {
 const p=Game.prototype;
 const tr=(zh,en)=>english?en:zh;
 const wrap=(name,fn)=>{const original=p[name];
p[name]=function(...args){return fn.call(this,original,args);};};
 const zone=(player,name)=>player[name]??=([]);
 const hidden=(game,owner)=>zone(game.p[owner],'coveredSpells');
 const instant=(game,u)=>u?.kind==='spell'&&game.c.cards[u.key].spellType!=='persistent';
 const label=(game,u)=>game.c.cards[u.key].short+' #'+u.id;
 const options=(game,units)=>units.map(u=>({value:u.id,targetId:u.id,label:label(game,u)}));
 const coverOptions=(game,u)=>u&&!hidden(game,u.owner).some(x=>x.coverHost===u.id)?
  game.p[u.owner].deck.filter(x=>instant(game,x)):[];
 const offer=(game,u,code,data={})=>{
  const choice=game.offer(u,code,data);
  choice.data=data;
  if(!game.choiceOptions(choice).length)game.choices=game.choices.filter(x=>x!==choice);
 };
 const texts={
  relief:tr('即时魔法。①倒计时结束，可令一只己方已登场雪线怪物回手，从卡组选择另一只雪线怪物在原位部署，部署−2秒，最低1秒。②己方已登场雪线怪物将被攻击破坏时，可从墓地除外此牌，使其回手。①②同名各回合一次。','Instant spell. ① When deployment ends, you may return a deployed friendly Snowline monster to hand, then deploy a different Snowline monster from your deck in its slot with 2s less deployment time (minimum 1s). ② Banish this from your graveyard to return a deployed friendly Snowline monster to hand instead of letting an attack destroy it. Each effect is once per turn per name.'),
  breaker:tr('①登场时，选择敌方场上一张牌，将其破坏。②此牌已登场且下方没有魔法时，可从卡组盖放一张即时魔法。对方回合也可发动，每回合不限次数。','① On arrival, choose and destroy one enemy field card. ② While deployed, if this card has no covered spell, you may cover an instant spell from your deck. You can use this effect on either turn, with no per-turn limit.'),
  patrol:tr('同名①②③各回合一次。①登场时，可从卡组检索迟滞裁定。②登场后，敌方怪物入场时，可使其剩余部署时间增加5秒。③离开场上时，可使一只正在部署的敌方怪物剩余部署时间增加5秒。','Each effect is once per turn per name. ① On arrival, you may search your deck for Delaying Edict. ② While deployed, when an enemy monster is placed, you may add 5s to its remaining deployment time. ③ When this leaves the field, you may add 5s to a deploying enemy monster’s remaining deployment time.'),
  scribe:tr('同名①②③各回合一次。①登场时，可选择一只已登场的敌方怪物，使其按自身基础部署时间重新部署。②登场后，己方效果增加敌方怪物部署时间时，可回复己方角色2点生命。③登场后，敌方怪物因回合结束被除外时，可回收己方墓地一张树影魔法。','Each effect is once per turn per name. ① On arrival, you may redeploy an enemy deployed monster using its base deployment time. ② While deployed, when a friendly effect increases an enemy monster’s deployment time, you may restore 2 HP to your hero. ③ While deployed, when an enemy monster is banished at turn end, you may recover a Tree Shadow spell from your graveyard.'),
  rewinder:tr('同名①②各回合一次。①登场后，可除外另一张己方场上的树影卡，使一只已登场的敌方怪物以15秒重新部署。同一目标本回合只能受此效果一次。②登场时，若敌方有剩余部署至少6秒的怪物，可回收己方除外区一张树影魔法。','Each effect is once per turn per name. ① While deployed, you may banish another friendly Tree Shadow field card to redeploy a deployed enemy monster for 15s. A monster can be affected by this effect only once per turn. ② On arrival, if an enemy monster has at least 6s of deployment remaining, you may recover a banished Tree Shadow spell.'),
  command:tr('持续魔法，持续15秒。己方场上同名限一张。①己方卡牌每次回手，此卡剩余部署时间减少5秒。②登场后每过5秒，可从卡组选择一只雪线怪物加入手牌。持续时间结束后送墓。','Persistent spell, lasts 15s. One copy on your field. ① Each time a friendly card returns to hand, shorten this card’s remaining deployment by 5s. ② Every 5s after arrival, you may add a Snowline monster from your deck to hand. Goes to the graveyard when its duration ends.')
 };
 for(const [key,text] of Object.entries(texts))cards[key].text=text;
 Object.assign(cards.relief,{deploy:2});
 Object.assign(cards.breaker,{deploy:25,atk:3,hp:6});
 Object.assign(cards.command,{deploy:30,duration:15,unique:true});
 for(const [id,spec] of Object.entries(inscriptions)){
  const index=english?1:0;
  cards[id]={name:spec.names[index],short:spec.names[index],kind:'spell',faction:'neutral',deploy:5,text:spec.texts[index]};
  deckCounts[id]=0;
 }
 const aurora='auroraimpact';
 const auroraName=tr('极光冲击','Aurora Impact');
 cards[aurora]={
  name:auroraName,short:auroraName,kind:'spell',faction:'neutral',deploy:15,
  text:tr('①倒计时结束时发动，对所有敌方怪物造成3点伤害。','① When deployment ends, deal 3 damage to all enemy monsters.')
 };
 deckCounts[aurora]=0;
 for(const card of Object.values(cards))if(card.kind==='spell')card.spellType=card.duration?'persistent':'instant';
 const isInscription=key=>Object.hasOwn(inscriptions,key);
 const readyMonster=u=>u?.kind==='unit'&&u.state==='ready'&&u.hp>0;
 const courier='snowlinecourier',mandate='snowlinemandate';
 const comboChoices=new Set([courier+'1',courier+'2',mandate+'1']);
 const addSnowline=(key,name,deploy,text,stats)=> {
  cards[key]={name,short:name,deploy,faction:'garrison',text,...stats};
  deckCounts[key]=0;
 };
 addSnowline(courier,tr('折返传令兵','Relay Courier'),4,tr(
  '①登场时，可将己方墓地一张基础部署时间不超过3秒的雪线即时魔法洗回卡组。②从己方场上回手时，可使一张己方部署中的雪线卡剩余部署时间减少2秒。①②同名各回合一次。',
  '① On arrival, you may shuffle a Snowline instant spell with a base deployment of 3s or less from your graveyard into your deck. ② When returned from your field to hand, you may shorten a deploying friendly Snowline card by 2s. Each effect is once per turn per name.'
 ),{kind:'unit',atk:1,hp:3});
 addSnowline(mandate,tr('接阵密令','Relief Orders'),3,tr(
  '即时魔法。①倒计时结束时，可将一只己方已登场的雪线怪物回手，再从手牌选择一只不同名的雪线怪物，在原格开始部署。若此牌是从魔剑士下方结算的，新怪物部署时间减少2秒，最低1秒。①同名每回合一次。',
  'Instant spell. ① When deployment ends, you may return a deployed friendly Snowline monster to hand and deploy a different-name Snowline monster from hand in the same slot. If this spell resolves from under a Spellblade Breaker, reduce the new deployment by 2s, to a minimum of 1s. Once per turn per name.'
 ),{kind:'spell',spellType:'instant'});
 const snowlineCard=(game,u)=>u&&game.c.cards[u.key].faction==='garrison';
 const recyclable=(game,u)=>snowlineCard(game,u)&&instant(game,u)&&game.c.cards[u.key].deploy<=3;
 const swaps=(game,owner)=>{
  const player=game.p[owner];
  const incoming=player.hand.filter(u=>game.isGarrison(u)&&u.noDeployTurn!==game.turn);
  return game.readyGarrison(owner).filter(u=>readyMonster(u)&&game.canBounce(u))
   .flatMap(out=>incoming.filter(next=>next.key!==out.key).map(next=>({
    value:out.id*1000000+next.id,targetId:out.id,handId:next.id,
    label:label(game,out)+tr('回手 → 部署 ',' to hand → deploy ')+label(game,next)
   })));
 };
 p.aiSnowlineMandate=function(owner,lead,covered){
  const player=this.p[owner],budget=Math.min(this.turnEndsAt,this.matchDeadline())-this.now;
  return this.aiPick(swaps(this,owner),pair=>{
   const outgoing=this.sourceOnField(pair.targetId),incoming=player.hand.find(u=>u.id===pair.handId);
   const delay=Math.max(1,this.c.cards[incoming.key].deploy*this.c.deployScale-(covered?2:0));
   if(delay+lead>budget||outgoing.key==='breaker')return -100;
   const recover=incoming.key===courier&&this.canUse(incoming,1,'name')&&player.grave.some(u=>recyclable(this,u));
   const haste=outgoing.key===courier&&this.canUse(outgoing,2,'name')&&this.pendingGarrison(owner).length>0;
   return this.aiReliefScore(owner,outgoing,incoming,lead)+(recover?12:0)+(haste?5:0);
  });
 };
 p.attackInterval=function(u){return Math.max(.25,this.c.attackCooldown-(u.attackIntervalReduction||0));};
 wrap('detach',function(base,[u]){
  const onBoard=u&&this.locate(u.id)?.zone==='board';
  const out=base.call(this,u);
  if(onBoard)delete u.attackIntervalReduction;
  return out;
 });
 for(const method of ['sendGrave','banish','bounce']){
  wrap(method,function(base,args){
   const [u]=args;
   const wasOnBoard=(u?.key==='patrol'||u?.key===courier)&&this.locate(u.id)?.zone==='board';
   const patrolLeaving=u?.key==='patrol'&&wasOnBoard;
   const out=base.apply(this,args);
   if(patrolLeaving&&this.locate(u.id)?.zone!=='board')this.controlOffer(this.controlSource(u.id),'patrol3');
   if(method==='bounce'&&u?.key===courier&&wasOnBoard&&this.locate(u.id)?.zone==='hand')offer(this,u,courier+'2');
   return out;
  });
 }

 wrap('locate',function(base,[id]){
  const normal=base.call(this,id);
  if(normal)return normal;
  for(const player of this.p)for(const name of ['coveredSpells','resolvingSpells']){
   const u=player[name]?.find(x=>x.id===id);
   if(u)return{u,zone:name,p:player};
  }
  return null;
 });
 wrap('sourceOnField',function(base,[id]){
  return base.call(this,id)||this.p.flatMap(player=>player.resolvingSpells||[]).find(u=>u.id===id);
 });
 p.snowlineTimedCards=function(){
  return this.p.flatMap(player=>[
   ...(player.coveredSpells||[]),
   ...player.board.filter(u=>u?.state==='ready'&&u.durationEndsAt!==undefined)
    .map(u=>({...u,readyAt:Math.min(u.nextPulse??Infinity,u.durationEndsAt),state:'deploying',durationTick:true}))
  ]);
 };
 p.coveredBy=function(u){return this.p[u.owner].coveredSpells?.find(x=>x.coverHost===u.id);};

 const enemyCards=(game,owner)=>game.p[1-owner].board.filter(u=>u&&(u.kind!=='unit'||readyMonster(u)));
 wrap('resolve',function(base,[u]){
  if(u.durationTick){
   const live=this.get({owner:u.owner,id:u.id});
   if(!live)return;
   if(live.nextPulse!==undefined&&live.nextPulse<=this.now+1e-8){
    live.nextPulse+=5;
    offer(this,live,'command2',{pulse:true});
   }
   if(live.durationEndsAt<=this.now+1e-8)this.sendGrave(live);
   return;
  }
  if(this.locate(u.id)?.zone==='coveredSpells'){
   this.detach(u);
   zone(this.p[u.owner],'resolvingSpells').push(u);
   if(this.c.cards[u.key].target||u.key==='recall'){
    u.state='resolving';
    offer(this,u,'coveredTarget');
    if(!this.choices.some(c=>c.sourceId===u.id))this.sendGrave(u);
    return;
   }
  }
  if(u.key===mandate){
   u.state='resolving';
   offer(this,u,mandate+'1',{covered:this.locate(u.id)?.zone==='resolvingSpells'});
   if(!this.choices.some(c=>c.sourceId===u.id))this.sendGrave(u);
   return;
  }
  if(isInscription(u.key)){
   u.state='resolving';
   offer(this,u,'inscription1');
   if(!this.choices.some(c=>c.sourceId===u.id))this.sendGrave(u);
   return;
  }
  if(u.key===aurora){
   u.state='resolving';
   this.activate(u,'auroraimpact1');
   return;
  }
  if(u.kind==='spell'&&this.c.cards[u.key].duration){
   u.state='ready';
   u.durationEndsAt=this.now+this.c.cards[u.key].duration;
   if(u.key==='command')u.nextPulse=this.now+5;
   return;
  }
  const out=base.call(this,u);
  if(u.key==='breaker'&&u.state==='ready')offer(this,u,'breaker1',{required:true});
  if(u.key===courier&&readyMonster(u))offer(this,u,courier+'1');
  return out;
 });
 wrap('choiceOptions',function(base,[c]){
  if(comboChoices.has(c.code)){
   const loc=this.locate(c.sourceId),source=loc?.u,player=this.p[c.owner];
   if(!source||c.turn!==this.turn||c.until<this.now||!this.canUse(source,+c.code.slice(-1),'name'))return[];
   if(c.code===courier+'1')return loc.zone==='board'&&readyMonster(source)?options(this,player.grave.filter(u=>recyclable(this,u))):[];
   if(c.code===courier+'2')return loc.zone==='hand'?options(this,player.board.filter(u=>snowlineCard(this,u)&&u.state==='deploying')):[];
   return source.state==='resolving'?swaps(this,c.owner):[];
  }
  if(!['breaker1','breaker3','relief1','command2','coveredTarget','inscription1'].includes(c.code))return base.call(this,c);
  const player=this.p[c.owner],loc=this.locate(c.sourceId),u=loc?.u;
  if(!u||c.turn!==this.turn||c.until<this.now)return[];
  if(c.code==='inscription1')return u.state==='resolving'?options(this,this.field().filter(readyMonster)):[];
  if(c.code==='breaker1')return loc.zone==='board'&&u.state==='ready'?options(this,enemyCards(this,c.owner)):[];
  if(c.code==='breaker3')return[];
  if(c.code==='command2')return c.data?.pulse?options(this,player.deck.filter(x=>this.isGarrison(x))):[];
  if(c.code==='coveredTarget'){
   if(loc.zone!=='resolvingSpells')return[];
   if(u.key==='recall')return this.recallOptions(c.owner).filter(x=>this.validRecall(u,x))
    .map(x=>({...x,value:x.id,targetId:x.id,label:label(this,x)+' · '+tr('支付铭文','Pay inscription')}));
   return this.targets(c.owner,u.key).map(ref=>({value:ref.id,targetId:ref.id,ref,label:label(this,this.get(ref))}));
  }
  if(u.state!=='resolving'||!this.canUse(u,1,'name'))return[];
  return this.readyGarrison(c.owner).filter(x=>this.canBounce(x)).flatMap(x=>player.deck.filter(h=>this.isGarrison(h)).map(h=>({
   value:x.id*1000000+h.id,targetId:x.id,handId:h.id,label:label(this,x)+tr('回手 → 卡组部署 ',' to hand → deploy from deck ')+label(this,h)
  })));
 });
 wrap('choose',function(base,[owner,id,value]){
  const c=this.choices.find(c=>c.id===id&&c.owner===owner);
  if(c&&comboChoices.has(c.code)){
   if(!this.running||this.ended)return false;
   const pick=this.choiceOptions(c).find(x=>x.value===value);
   if(!pick)return false;
   const source=this.locate(c.sourceId).u;
   this.choices=this.choices.filter(choice=>choice!==c);
   this.spend(source,+c.code.slice(-1),'name');
   this.activate(source,c.code,{...c.data,targetId:pick.targetId,handId:pick.handId});
   this.drain();
   return true;
  }
  if(!c||!['breaker1','command2','coveredTarget','inscription1'].includes(c.code))return base.call(this,owner,id,value);
  if(!this.running||this.ended)return false;
  const option=this.choiceOptions(c).find(x=>x.value===value),u=this.locate(c.sourceId)?.u;
  if(!u||!option)return false;
  this.choices=this.choices.filter(x=>x!==c);
  if(c.code!=='coveredTarget')this.activate(u,c.code,{targetId:value});
  else if(u.key==='recall'){
   this.spend(u,1,'name');
   if(option.zone==='exiled')this.recallExileUsed[owner]=true;
   for(const cost of option.costIds)this.sendGrave(this.locate(cost)?.u);
   this.activate(u,'recall',{target:{zone:option.zone,id:option.id}});
  }else this.activate(u,u.key,{target:option.ref});
  this.drain();
  return true;
 });
 wrap('canAbility',function(base,[u,n]){
  if(u?.kind==='unit'&&!readyMonster(u))return false;
  if(u?.key==='command')return false;
  if(u?.key!=='breaker')return base.call(this,u,n);
  return n===2&&this.locate(u.id)?.zone==='board'&&
   !this.effects.some(e=>e.sourceId===u.id&&e.code==='breaker2')&&coverOptions(this,u).length>0;
 });
 wrap('abilityTargets',function(base,[u,n]){
  return u?.key==='breaker'?(n===2&&readyMonster(u)?coverOptions(this,u):[]):u?.key==='command'?[]:base.call(this,u,n);
 });
 wrap('useAbility',function(base,[owner,id,n,target]){
  const u=this.get({owner,id});
  if(u?.key!=='breaker')return base.call(this,owner,id,n,target);
  if(!this.running||this.ended||!this.canAbility(u,n)||!coverOptions(this,u).some(x=>x.id===target))return false;
  this.activate(u,'breaker2',{targetId:target});
  this.drain();
  return true;
 });
 wrap('resolveEffect',function(base,[e]){
  const player=this.p[e.owner],source=this.locate(e.sourceId)?.u;
  switch(e.code){
   case courier+'1': {
    const spell=player.grave.find(u=>u.id===e.data.targetId);
    if(!recyclable(this,spell))return;
    this.detach(spell);
    spell.state='deck';
    player.deck.push(spell);
    for(let i=player.deck.length-1;
i>0;
i--){
     const j=Math.floor(this.random()*(i+1));
     [player.deck[i],player.deck[j]]=[player.deck[j],player.deck[i]];
    }
    this.log(cards[spell.key].short+tr('洗回卡组。',' shuffled into the deck.'));
    return;
   }
   case courier+'2': {
    const target=player.board.find(u=>u?.id===e.data.targetId);
    if(snowlineCard(this,target)&&target.state==='deploying')target.readyAt=Math.max(this.now,target.readyAt-2);
    return;
   }
   case mandate+'1': {
    const slot=player.board.findIndex(u=>u?.id===e.data.targetId),out=player.board[slot];
    const next=player.hand.find(u=>u.id===e.data.handId);
    if(readyMonster(out)&&this.isGarrison(out)&&this.isGarrison(next)&&next.key!==out.key&&
       next.noDeployTurn!==this.turn&&this.bounce(out)){
     this.deployBeat(e.owner,next.id,slot,e.data.covered?2:0);
    }
    if(source?.state==='resolving')this.sendGrave(source);
    return;
   }
   case 'auroraimpact1':
    for(const target of enemyCards(this,e.owner))if(target.kind==='unit')this.damage(target,4);
    if(source?.state==='resolving')this.sendGrave(source);
    return;
   case 'inscription1': {
    const target=this.field().find(u=>u.id===e.data.targetId);
    const spec=inscriptions[e.key];
    if(spec&&readyMonster(target)){
     target.atk+=spec.atk||0;
     target.hp+=spec.hp||0;
     target.maxHp+=spec.hp||0;
     if(spec.haste){
      const before=this.attackInterval(target);
      target.attackIntervalReduction=Math.min(this.c.attackCooldown-.25,(target.attackIntervalReduction||0)+spec.haste);
      const saved=before-this.attackInterval(target);
      if(Number.isFinite(target.rechargeAt)&&target.rechargeAt>this.now)target.rechargeAt=Math.max(this.now,target.rechargeAt-saved);
     }
    }
    if(source?.state==='resolving')this.sendGrave(source);
    return;
   }
   case 'breaker1': {
    const target=enemyCards(this,e.owner).find(u=>u.id===e.data.targetId);
    if(target)this.sendGrave(target);
    return;
   }
   case 'breaker2': {
    const spell=source&&this.locate(source.id)?.zone==='board'&&coverOptions(this,source).find(x=>x.id===e.data.targetId);
    if(spell){
     this.detach(spell);
     Object.assign(spell,{state:'deploying',coverHost:source.id,readyAt:this.now+this.c.cards[spell.key].deploy*this.c.deployScale});
     hidden(this,e.owner).push(spell);
     this.log(tr('盖放即时魔法。','An instant spell was covered.'));
    }
    return;
   }
   case 'command2': {
    const monster=player.deck.find(u=>u.id===e.data.targetId&&this.isGarrison(u));
    if(monster)this.search(e.owner,monster.key,cards.command.short,monster.id);
    return;
   }
   case 'relief1': {
    const slot=player.board.findIndex(x=>x?.id===e.data.targetId);
    const target=player.board[slot],next=player.deck.find(u=>u.id===e.data.handId&&this.isGarrison(u));
    if(target?.state==='ready'&&this.isGarrison(target)&&next&&this.bounce(target)){
     this.detach(next);
     player.hand.push(next);
     if(!this.deployBeat(e.owner,next.id,slot,2)){
      this.detach(next);
      player.deck.push(next);
     }
    }
    if(source?.state==='resolving')this.sendGrave(source);
    return;
   }
   default:return base.call(this,e);
  }
 });
 wrap('onCardReturned',function(base,[u]){
  for(const center of this.p[u.owner].board)if(center?.key==='command'&&center.state==='deploying'){
   center.readyAt=Math.max(this.now,center.readyAt-5);
  }
  return base.call(this,u);
 });
 wrap('clean',function(base,args){
  const out=base.apply(this,args);
  for(const u of this.p.flatMap(player=>[...(player.resolvingSpells||[]),
   ...player.board.filter(unit=>unit?.key===mandate&&unit.state==='resolving')])){
   if(!this.choices.some(c=>c.sourceId===u.id)&&!this.effects.some(e=>e.sourceId===u.id))this.sendGrave(u);
  }
  return out;
 });
 wrap('aiReliefChoice',function(_base,[c]){
  const player=this.p[c.owner];
  return this.aiPick(this.choiceOptions(c),x=>this.aiReliefScore(c.owner,this.sourceOnField(x.targetId),
   player.deck.find(u=>u.id===x.handId),this.c.responseWindow))?.x||null;
 });
 wrap('aiPlan',function(base,[owner,key]){
  const remaining=this.turnEndsAt-this.now,deploy=this.c.cards[key]?.deploy*this.c.deployScale;
  if(key===courier)return{score:remaining>=deploy?(this.p[owner].grave.some(u=>recyclable(this,u))?12:7):-100};
  if(key===mandate){
   const pick=this.aiSnowlineMandate(owner,deploy+this.c.responseWindow,false);
   return{score:pick?.score>0&&this.canUse({owner,key},1,'name')?pick.score+5:-100};
  }
  if(isInscription(key))return{score:remaining>=deploy+this.c.responseWindow&&this.p[owner].board.some(readyMonster)?9:-100};
  if(key===aurora){
   const targets=enemyCards(this,owner).filter(u=>u.kind==='unit'&&u.state==='ready');
   return{score:remaining>=deploy&&targets.length?6+targets.length*3+targets.filter(u=>u.hp<=3).length*3:-100};
  }
  if(key==='breaker'){
   const enemy=enemyCards(this,owner).length;
   const canFinish=remaining>=deploy;
   if(canFinish)return{score:enemy?15:9};
   return{score:-100};
  }
  if(key==='command'&&remaining<deploy&&this.readyGarrison(owner).length<2)return{score:-100};
  return base.call(this,owner,key);
 });
 wrap('bot',function(base,[owner]){
  if(owner===1?this.c.bot:this.c.aiVsAi){
   for(const c of [...this.choices])if(c.owner===owner&&comboChoices.has(c.code)){
    const pick=c.code===mandate+'1'?this.aiSnowlineMandate(owner,this.c.responseWindow,c.data.covered)
     :this.aiPick(this.choiceOptions(c),option=>{
      const target=this.locate(option.targetId)?.u;
      return c.code===courier+'1'?(target?.key==='relief'?10:5)
       :(target?.key==='command'?12:5)+(target?this.remaining(target):0);
     });
    if(pick?.score>0)this.choose(owner,c.id,pick.x.value);
else this.skip(owner,c.id);
   }
   for(const c of [...this.choices])if(c.owner===owner&&c.code==='breaker1'){
    const best=this.aiPick(this.choiceOptions(c),x=>{
     const u=this.sourceOnField(x.targetId);
     return u.kind==='unit'?u.atk+u.hp+(u.state==='ready'?5:0):2;
    });
    if(best)this.choose(owner,c.id,best.x.value);
   }
   for(const c of [...this.choices])if(c.owner===owner&&c.code==='inscription1'){
    const best=this.aiPick(this.choiceOptions(c).filter(x=>this.get({owner,id:x.targetId})),x=>{
     const u=this.get({owner,id:x.targetId});
     return u.atk+u.hp+(u.charges>0?2:0);
    });
    if(best)this.choose(owner,c.id,best.x.value);
else this.skip(owner,c.id);
   }
   for(const c of [...this.choices])if(c.owner===owner&&c.code==='coveredTarget'){
    const option=this.choiceOptions(c)[0];
    if(option)this.choose(owner,c.id,option.value);
   }
  }
  return base.call(this,owner);
 });
}

installSnowlineRevision(Game,CARDS,false,{"balanceinscription": {"names": ["双衡刻印", "Inscription of Balance"], "texts": ["①倒计时结束时可发动，选择任一只已登场的怪物，使其攻击和生命各增加3点。", "① When deployment ends, you may give any deployed monster +3 ATK and +3 HP."], "atk": 3, "hp": 3}, "hasteinscription": {"names": ["迅击刻印", "Inscription of Haste"], "texts": ["①倒计时结束时可发动，选择任一只已登场的怪物，使其攻击和生命各增加2点，攻击间隔和当前剩余冷却缩短1秒。攻击间隔最低0.25秒。", "① When deployment ends, you may give any deployed monster +2 ATK and +2 HP and shorten its attack interval and remaining cooldown by 1s. Minimum attack interval: 0.25s."], "haste": 1, "atk": 2, "hp": 2}, "vigorinscription": {"names": ["铁脉刻印", "Inscription of Vigor"], "texts": ["①倒计时结束时可发动，选择任一只已登场的怪物，使其攻击增加1点、生命增加5点。", "① When deployment ends, you may give any deployed monster +1 ATK and +5 HP."], "hp": 5, "atk": 1}, "edgeinscription": {"names": ["锐锋刻印", "Inscription of the Edge"], "texts": ["①倒计时结束时可发动，选择任一只已登场的怪物，使其攻击增加5点、生命增加2点。", "① When deployment ends, you may give any deployed monster +5 ATK and +2 HP."], "atk": 5, "hp": 2}},DECK_COUNTS);
function installArmsAndWarband(Game, cards, english, deckCounts) {
 const p=Game.prototype;
 const tr=(zh,en)=>english?en:zh;
 const blade='temperedsteelblade', shield='temperedsteelshield';
 const siphon='siphonblade', banner='challengebanner', insignia='tacticalinsignia', champion='armschampion';
 const vanguard='bloodkindlevanguard', guard='brokencragguard';
 const equipment=new Set([blade,shield,siphon,banner,insignia]);
 const burn={[vanguard]:[6,3],[guard]:[3,2]};
 const ready=u=>u?.kind==='unit'&&u.state==='ready'&&u.hp>0;
 p.isDeployedMonster=ready;
 const wrap=(method,run)=>{
  const previous=p[method];
  p[method]=function(...args){return run.call(this,previous,args);};
 };
 const equipText=(zh,en)=>tr(
  '持续魔法，持续时间无限。①倒计时结束时可发动，选择1只攻击力至少为5的已登场怪物。'+zh+'未成功绑定则将此牌送墓。②所选怪物离场或开始重新部署时，将此牌送墓。',
  'Persistent spell with no time limit. ① When deployment ends, you may choose a deployed monster with at least 5 ATK. '+en+' If no monster is bound, send this spell to the graveyard. ② When the bound monster leaves the field or begins redeploying, send this spell to the graveyard.'
 );
 const burnText=(cost,attack)=>tr(
  '此牌的①②效果每回合各只能使用一次。①此牌已登场时，可支付己方角色'+cost+'点生命发动。此牌的攻击力增加'+attack+'点。',
  'Each effect is once per turn for this card. ① While deployed, you may pay '+cost+' hero HP to give this card +'+attack+' ATK.'
 );
 const add=(key,zh,en,spec)=>{
  const name=tr(zh,en);
  cards[key]={name,short:name,...spec};
  deckCounts[key]=0;
 };
 add(blade,'百炼钢剑','Tempered Steel Sword',{kind:'spell',faction:'arms',deploy:5,spellType:'persistent',indefinite:true,
  text:equipText('只要此牌留场，该怪物主动攻击造成伤害时，额外造成2点伤害。','While this spell remains on the field, the monster deals 2 extra damage when its own attack deals damage.')});
 add(shield,'百炼钢盾','Tempered Steel Shield',{kind:'spell',faction:'arms',deploy:5,spellType:'persistent',indefinite:true,
  text:equipText('只要此牌留场，该怪物作为攻击目标受到的攻击伤害减少1点，最低为0。','While this spell remains on the field, the monster takes 1 less damage when attacked, to a minimum of 0.')});
 add(siphon,'汲生刃','Lifedrinker Blade',{kind:'spell',faction:'arms',deploy:5,spellType:'persistent',indefinite:true,
  text:tr('持续魔法，持续时间无限。①倒计时结束时可发动，绑定1只已登场怪物。该怪物主动攻击结算后，己方角色回复等同于主目标实际损失生命的数值。未成功绑定则送墓。②所选怪物离场、开始重新部署，或己方角色生命超过15点时，将此牌送墓。',
   'Persistent spell with no time limit. ① When deployment ends, you may bind any deployed monster. After it attacks, heal your hero equal to the HP actually lost by the primary target. If no monster is bound, send this spell to the graveyard. ② Send this spell to the graveyard if the bound monster leaves, starts redeploying or your hero has more than 15 HP.')});
 add(banner,'决斗战旗','Duel Banner',{kind:'spell',faction:'arms',deploy:5,spellType:'persistent',indefinite:true,
  text:equipText('此牌留场期间，敌方宣告攻击时，只能选择受此效果约束的怪物。','While this spell remains on the field, enemies can only declare attacks against monsters protected by effects of this kind.')});
 add(insignia,'战策军徽','Tactical Insignia',{kind:'spell',faction:'arms',deploy:5,spellType:'persistent',indefinite:true,
  text:equipText('此牌留场期间，该怪物每次主动攻击结算后，己方抽2张牌。','While this spell remains on the field, draw 2 cards after each attack made by the bound monster resolves.')});
 add(champion,'武装冠军','Arms Champion',{kind:'unit',faction:'arms',deploy:20,atk:5,hp:6,
  text:tr('①有「武装」持续魔法成功绑定此牌时，可从己方卡组选择1张「武装」持续魔法，在己方空余场格开始部署。②此牌将因致命伤害离场时，可将己方场上1张已完成部署的「武装」持续魔法送入墓地作为代价，使此牌留场并将生命恢复至1点。',
   '① When an Arms persistent spell binds this card, you may deploy an Arms persistent spell from your deck into an empty friendly slot. ② If lethal damage would make this card leave the field, you may send a deployed Arms persistent spell from your field to the graveyard to keep this card on the field with 1 HP.')});
 add(vanguard,'燃脉先锋','Bloodkindle Vanguard',{kind:'unit',faction:'warband',deploy:5,atk:2,hp:3,
  text:burnText(...burn[vanguard])+tr('②此牌实际受到伤害后，若仍在场，可支付己方角色1点生命发动。此牌的攻击力增加2点。',' ② After this card takes damage and survives, you may pay 1 hero HP to give it +2 ATK.')});
 add(guard,'断岩护卫','Broken Crag Guard',{kind:'unit',faction:'warband',deploy:7,atk:3,hp:5,
  text:burnText(...burn[guard])+tr('②己方「武装」持续魔法成功绑定此牌时，此牌获得2点护盾，持续至本回合结束。',' ② When a friendly Arms persistent spell binds this card, it gains 2 shield for the current turn.')});

 const attached=(game,u)=>game.field().filter(spell=>equipment.has(spell.key)&&spell.state==='ready'&&spell.boundId===u?.id);
 const onBoard=(game,u)=>u&&game.get({owner:u.owner,id:u.id})===u;
 const canBind=(key,u)=>ready(u)&&(key===siphon||u.atk>=5);
 const rescueCosts=(game,owner)=>game.p[owner].board.filter(u=>u?.state==='ready'&&equipment.has(u.key));
 const choiceCodes=new Set([vanguard+'2',champion+'1',champion+'2',...[...equipment].map(key=>key+'1')]);
 const options=(game,units)=>units.map(t=>({value:t.id,targetId:t.id,label:game.c.cards[t.key].short+' #'+t.id}));
 const hasChoice=(game,u,code)=>game.choices.some(c=>c.sourceId===u.id&&c.code===code);
 function sinkSiphons(game){
  for(const spell of game.field().filter(u=>u.key===siphon&&u.state==='ready')){
   const monster=game.sourceOnField(spell.boundId);
   if(!monster||game.p[spell.owner].hp>15)game.sendGrave(spell);
  }
 }
 const canPay=(game,o,cost)=>game.p[o].hp>cost;
 function pay(game,u,n,cost){
  game.spend(u,n);
  game.p[u.owner].hp-=cost;
  game.feedback('damage',{power:cost,target:{owner:u.owner,id:'hero'},battle:false});
 }
 function sendAttachments(game,u){
  for(const spell of attached(game,u))game.sendGrave(spell);
 }

 wrap('detach',function(base,[u]){
  const wasOnBoard=onBoard(this,u);
  const result=base.call(this,u);
  if(wasOnBoard&&u.kind==='unit')sendAttachments(this,u);
  if(wasOnBoard&&u.key===champion)delete u.championRescue;
  if(wasOnBoard&&equipment.has(u.key))delete u.boundId;
  return result;
 });
 wrap('redeploy',function(base,[u,seconds]){
  const result=base.call(this,u,seconds);
  if(result)sendAttachments(this,u);
  return result;
 });

 wrap('resolve',function(base,[u]){
  if(!equipment.has(u.key))return base.call(this,u);
  u.state='resolving';
  const choice=this.offer(u,u.key+'1');
  if(!this.choiceOptions(choice).length)this.sendGrave(u);
 });
 wrap('choiceOptions',function(base,[choice]){
  if(!choiceCodes.has(choice.code))return base.call(this,choice);
  const u=this.sourceOnField(choice.sourceId);
  if(!onBoard(this,u)||choice.turn!==this.turn||choice.until<this.now)return [];
  if(choice.code===champion+'1')return ready(u)&&(this.selectedFirstSlot?.(u.owner)??this.p[u.owner].board.indexOf(null))>=0?
   options(this,this.p[u.owner].deck.filter(t=>equipment.has(t.key))):[];
  if(choice.code===champion+'2')return u.championRescue?options(this,rescueCosts(this,u.owner)):[];
  if(choice.code===vanguard+'2')return ready(u)&&this.canUse(u,2)&&canPay(this,u.owner,1)?
   [{value:1,label:tr('支付1点生命，攻击力+2','Pay 1 hero HP for +2 ATK')}]:[];
  if(u.state!=='resolving')return [];
  return options(this,this.field().filter(t=>canBind(u.key,t)));
 });
 wrap('choose',function(base,[owner,id,value]){
  const choice=this.choices.find(c=>c.id===id&&c.owner===owner);
  if(!choice||!choiceCodes.has(choice.code))return base.call(this,owner,id,value);
  if(!this.running||this.ended||!this.choiceOptions(choice).some(t=>t.value===value))return false;
  const u=this.sourceOnField(choice.sourceId);
  this.choices=this.choices.filter(c=>c!==choice);
  if(choice.code===champion+'2'){
   const cost=this.get({owner,id:value});
   this.sendGrave(cost);
   u.hp=1;
   delete u.championRescue;
   delete u.battleDeath;
   delete u.battleKiller;
   delete u.rescueOffered;
   this.feedback('activate',{owner});
   this.feedback('heal',{power:1});
   this.log(tr('武装冠军将武装送墓，以1点生命留场。','Arms Champion sends an Arms spell to the graveyard and survives with 1 HP.'));
   return true;
  }
  if(choice.code===vanguard+'2')pay(this,u,2,1);
  this.activate(u,choice.code,{targetId:value});
  this.drain();
  return true;
 });
 wrap('skip',function(base,[owner,id]){
  const choice=this.choices.find(c=>c.id===id&&c.owner===owner);
  const result=base.call(this,owner,id);
  if(choice&&equipment.has(choice.key)){
   const spell=this.sourceOnField(choice.sourceId);
   if(spell?.state==='resolving')this.sendGrave(spell);
  }
  return result;
 });
 wrap('clean',function(base,args){
  sinkSiphons(this);
  const held=[];
  for(const u of this.field().filter(t=>t.key===champion&&t.state==='ready'&&t.hp<=0)){
   if(!u.championRescue&&rescueCosts(this,u.owner).length){
    u.championRescue=true;
    this.offer(u,champion+'2');
   }
   if(this.choices.some(c=>c.sourceId===u.id&&c.code===champion+'2'&&this.choiceOptions(c).length)){
    held.push([u,u.hp]);
    u.hp=1;
   }
  }
  const result=base.apply(this,args);
  for(const [u,hp] of held)u.hp=hp;
  for(const spell of this.field().filter(u=>equipment.has(u.key)&&u.state==='resolving'))
   if(!this.choices.some(c=>c.sourceId===spell.id)&&!this.effects.some(e=>e.sourceId===spell.id))this.sendGrave(spell);
  return result;
 });
 wrap('canAbility',function(base,[u,n]){
  if(!burn[u?.key])return base.call(this,u,n);
  return n===1&&ready(u)&&onBoard(this,u)&&u.owner===this.active&&this.canUse(u,1)&&canPay(this,u.owner,burn[u.key][0]);
 });
 wrap('useAbility',function(base,[owner,id,n,target]){
  const u=this.get({owner,id});
  if(!burn[u?.key])return base.call(this,owner,id,n,target);
  if(!this.running||this.ended||!this.canAbility(u,n))return false;
  pay(this,u,n,burn[u.key][0]);
  this.activate(u,u.key+'1');
  this.drain();
  return true;
 });
 wrap('damage',function(base,[u,n]){
  const oldHp=u?.hp;
  const result=base.call(this,u,n);
  if(u?.key===vanguard&&oldHp>u.hp&&ready(u)&&onBoard(this,u)&&this.canUse(u,2)&&canPay(this,u.owner,1)&&
    !this.choices.some(c=>c.sourceId===u.id&&c.code===vanguard+'2')){
   this.offer(u,vanguard+'2');
  }
  return result;
 });
 wrap('resolveEffect',function(base,[effect]){
  const u=this.sourceOnField(effect.sourceId);
  if(equipment.has(effect.key)){
   if(!onBoard(this,u)||u.state!=='resolving')return;
   const target=this.sourceOnField(effect.data.targetId);
   if(!canBind(effect.key,target)||!onBoard(this,target)){this.sendGrave(u);
return;}
   u.state='ready';
   u.boundId=target.id;
   this.feedback('arrive',{owner:u.owner,cardId:u.id});
   if(target.owner===u.owner&&target.key===guard&&this.canUse(target,2)){
    this.spend(target,2);
    this.activate(target,guard+'2');
   }
   if(target.key===champion){
    const c=this.offer(target,champion+'1');
    if(!this.choiceOptions(c).length)this.skip(target.owner,c.id);
   }
   return;
  }
  if(effect.code===champion+'1'){
   const player=this.p[effect.owner];
   const spell=player.deck.find(t=>t.id===effect.data.targetId&&equipment.has(t.key));
   const slot=this.selectedFirstSlot?.(effect.owner)??player.board.indexOf(null);
   if(!ready(u)||!spell||slot<0)return;
   this.detach(spell);
   Object.assign(spell,{state:'deploying',readyAt:this.now+this.c.cards[spell.key].deploy*this.c.deployScale});
   player.board[slot]=spell;
   this.metrics.played[spell.owner]++;
   this.log(tr('武装冠军从卡组部署「','Arms Champion deploys 「')+this.c.cards[spell.key].short+'」');
   this.feedback('place',{owner:spell.owner,cardId:spell.id});
   return;
  }
  if(!burn[effect.key])return base.call(this,effect);
  if(!ready(u)||!onBoard(this,u))return;
  if(effect.code===guard+'2'){
   u.shield=(u.shield||0)+2;
   u.shieldTurn=this.turn;
  }else u.atk+=effect.code===vanguard+'2'?2:burn[u.key][1];
 });

 p.attackDamage=function(attacker,target){
  const sword=attached(this,attacker).filter(spell=>spell.key===blade).length;
  const shields=attached(this,target).filter(spell=>spell.key===shield).length;
  const damage=Math.max(0,attacker.atk-shields);
  const temporaryShield=target.shieldTurn===this.turn?(target.shield||0):0;
  return damage+(damage>temporaryShield?2*sword:0);
 };
 wrap('attackTargets',function(base,[owner]){
  const targets=base.call(this,owner);
  const challenged=targets.filter(ref=>ref.id!=='hero'&&attached(this,this.get(ref)).some(spell=>spell.key===banner));
  return challenged.length?challenged:targets;
 });
 p.afterPrimaryAttack=function(attacker,target,startHp){
  const gear=attached(this,attacker);
  for(const spell of gear)if(spell.key===insignia){
   this.draw(spell.owner);
   this.draw(spell.owner);
  }
  const lost=Math.max(0,startHp-Math.max(0,target.hp));
  if(!lost)return;
  for(const spell of gear.filter(u=>u.key===siphon)){
   const hero=this.p[spell.owner];
   if(!onBoard(this,spell)||hero.hp>15)continue;
   const heal=Math.min(lost,hero.maxHp-hero.hp);
   if(heal<=0)continue;
   hero.hp+=heal;
   this.feedback('heal',{power:heal});
   sinkSiphons(this);
  }
 };
 wrap('aiPlan',function(base,[owner,key]){
  if(!equipment.has(key))return base.call(this,owner,key);
  const {p:player,budget}=this.aiView(owner);
  if(key===siphon&&player.hp>15)return {score:-100};
  if(key===insignia&&(!player.deck.length||player.hand.length>=this.c.handLimit))return {score:-100};
  const deploy=this.c.cards[key].deploy*this.c.deployScale;
  const suitable=player.board.filter(u=>canBind(key,u)||(ready(u)&&this.canAbility(u,1)&&
    u.atk+(burn[u.key]?.[1]||0)>=5)||(u?.kind==='unit'&&u.state==='deploying'&&
    this.remaining(u)<=deploy&&(key===siphon||u.atk>=5)));
  if(!suitable.length||budget<=deploy+this.c.responseWindow)return {score:-100};
  const reserve=player.board.filter(u=>!u).length===1&&player.hand.some(u=>u.kind==='unit')&&
   player.board.filter(u=>u?.kind==='unit').length<2;
  return {score:reserve?2:suitable.some(u=>u.key===champion)?12:key===siphon||key===insignia?11:8};
 });
 wrap('bot',function(base,[owner]){
  if(!this.running||this.ended)return;
  for(const choice of [...this.choices])if(choice.owner===owner&&choiceCodes.has(choice.code)){
   const opts=this.choiceOptions(choice);
   const bestTarget=opt=>{
    const u=this.get({owner,id:opt.value});
    if(!u)return -Infinity;
    const extra=u.key===champion&&this.p[owner].board.includes(null)&&this.p[owner].deck.some(t=>equipment.has(t.key))?7:0;
    return extra+(choice.key===banner||choice.key===shield?u.hp*2+u.atk:u.atk*2+u.hp);
   };
   const player=this.p[owner];
   const priority={[blade]:6,[shield]:5,[banner]:4,[siphon]:player.hp<=15?7:-2,
    [insignia]:player.deck.length>2&&player.hand.length<=this.c.handLimit-2?8:3};
   const pick=equipment.has(choice.key)?this.aiPick(opts,bestTarget)?.x:
    choice.code===champion+'1'?this.aiPick(opts,o=>priority[this.locate(o.value).u.key])?.x:
    choice.code===champion+'2'?this.aiPick(opts,o=>-priority[this.locate(o.value).u.key])?.x:
    this.p[owner].hp>=6?opts[0]:null;
   if(pick)this.choose(owner,choice.id,pick.value);
   else this.skip(owner,choice.id);
  }
  if(this.active===owner)for(const u of this.p[owner].board)if(burn[u?.key]&&this.canAbility(u,1)){
   const player=this.p[owner],[cost,gain]=burn[u.key];
   const threshold=u.atk<5&&u.atk+gain>=5&&[...player.hand,...player.board].some(t=>equipment.has(t?.key)&&t.key!==siphon&&t.state!=='ready');
   const enoughTime=this.aiView(owner).budget>this.c.responseWindow+this.c.attackWindup;
   const targets=this.attackTargets(owner);
   const betterHit=targets.some(ref=>{
    const t=this.get(ref);
    if(ref.id==='hero')return this.turn>=(t.guardUntilTurn||0)&&(t.hp<=u.atk+gain||player.hp>=cost+19);
    const life=t.hp+(t.shieldTurn===this.turn?(t.shield||0):0),damage=this.attackDamage(u,t);
    return life>damage&&life<=damage+gain;
   });
   if(player.hp>=cost+8&&(threshold||u.charges>0&&enoughTime&&betterHit)&&this.useAbility(owner,u.id,1))break;
  }
  return base.call(this,owner);
 });
}

installArmsAndWarband(Game,CARDS,false,DECK_COUNTS);
function installWebCombatAI(Game,presets){
 const p=Game.prototype;
 const baseCounts=p.deckCountsFor;
 p.deckCountsFor=function(owner){
  const counts=presets[this.c.deckTypes[owner]];
  if(!counts)return baseCounts.call(this,owner);
  return {...Object.fromEntries(Object.keys(this.c.cards).map(k=>[k,0])),...counts};
 };
 const shield=(game,u)=>u.shieldTurn===game.turn?(u.shield||0):0;
 const isAI=(game,o)=>o===0?game.c.aiVsAi:game.c.bot;
 const fodder=new Set(['imp','cinderkeeper','sacrifice','rebirth','ashvessel']);
 const finishWindow=game=>Math.min(game.turnEndsAt,game.matchDeadline())-game.now;
 const timeOf=(game,key)=>game.c.cards[key].deploy*game.c.deployScale;
 const offbeatUseful=(game,u,owner,lead)=>u?.owner===owner&&u.state==='deploying'&&
  game.remaining(u)>lead+3&&!(u.kind==='spell'&&['hell','reignite','furnace','amulet'].includes(u.key));
 const canShorten=(game,u,owner,lead,budget)=>offbeatUseful(game,u,owner,lead)&&lead+3<=budget;
 const hasToolbox=(game,u)=>game.p[u.owner].deck.some(card=>card.kind==='spell'&&game.c.cards[card.key].spellType==='instant');

 function fractureScore(game,owner,target,lead){
  const time=game.now+lead;
  const assigned=game.events.filter(e=>e.target.id===target.id&&e.at<=time).reduce((total,e)=>{
   const source=game.get(e.source);
   return total+(source?game.attackDamage(source,target):0);
  },0)+4*game.effects.filter(e=>e.code==='fracture1'&&e.owner===owner&&e.data.targetId===target.id&&e.at<=time).length;
  const hp=target.hp+shield(game,target)-assigned;
  const pending=target.state==='deploying',left=game.remaining(target);
  if(hp<=0||pending&&left>finishWindow(game)&&lead<finishWindow(game))return 0;
  return 7+target.atk+(hp<=4?11:0)+(pending&&left<=lead+2?4:0);
 }

 function coverScore(game,host,key){
  const o=host.owner,own=game.p[o],enemy=game.p[1-o],active=game.active===o;
  const budget=finishWindow(game),response=game.c.responseWindow,lead=timeOf(game,key)+response*2;
  const foes=enemy.board.filter(u=>game.isDeployedMonster(u));
  const upcoming=enemy.board.filter(u=>u?.kind==='unit'&&(game.isDeployedMonster(u)||
   u.state==='deploying'&&!active&&game.remaining(u)<=lead+2));
  const spells=[...(own.coveredSpells||[]),...own.board.filter(u=>u?.kind==='spell')];
  if(key==='offbeat'&&active&&budget>lead+3&&game.canUse({owner:o,key},1,'name')&&!spells.some(u=>u.key===key)){
   const options=own.board.filter(u=>canShorten(game,u,o,lead,budget));
   return Math.max(-100,...options.map(u=>(u.key==='breaker'?15:6)+
    (game.remaining(u)>budget?15:0)+Math.min(12,game.remaining(u)-lead-3)));
  }
  if(key==='fracture'){
   const targets=enemy.board.filter(u=>u?.kind==='unit'&&u.hp>0);
   const best=Math.max(0,...targets.map(t=>fractureScore(game,o,t,lead)));
   return best-(spells.some(u=>u.key===key)?3:0);
  }
  if(key==='auroraimpact')return upcoming.length>=2?3+upcoming.length*4+foes.filter(u=>u.hp<=3).length*4-
   (lead>budget?3:0)-(spells.some(u=>u.key===key)?7:0):0;
  if(key==='relief'){
   const partners=own.deck.filter(u=>game.isGarrison(u));
   const options=own.board.filter(u=>game.isDeployedMonster(u)&&game.isGarrison(u)&&u.id!==host.id);
   const score=Math.max(-100,...options.flatMap(out=>partners.map(incoming=>game.aiReliefScore(o,out,incoming,lead))));
   return score>0?8+score:0;
  }
  if(key==='snowlinemandate'&&game.canUse({owner:o,key},1,'name')){
   const pair=game.aiSnowlineMandate(o,lead,true);
   return pair?.score>0?8+pair.score:0;
  }
  if(key==='snowdispatch'){
   const canReturn=own.board.some(u=>game.isDeployedMonster(u)&&u.id!==host.id&&game.canBounce(u)&&
    (u.hp<u.maxHp||['vanguard','medic','bulwark'].includes(u.key)));
   return canReturn&&budget>lead&&game.canUse({owner:o,key},1,'name')?active?11:8:0;
  }
  if(key==='balanceinscription')return own.board.some(u=>game.isDeployedMonster(u))?10:0;
  if(key==='pulse')return foes.some(t=>t.hp<=3)||!foes.length?12:6;
  if(key==='mend')return own.hp<=own.maxHp-3&&own.hand.length<game.c.handLimit?12:0;
  return 0;
 }
 function bestCover(game,host){
  const scores=new Map();
  return game.aiPick(game.abilityTargets(host,2),u=>{
   if(!scores.has(u.key))scores.set(u.key,coverScore(game,host,u.key));
   return scores.get(u.key);
  });
 }
 p.aiAttackScore=function(owner,unit,ref){
  const target=this.get(ref);
  if(!target)return -100;
  const remaining=this.aiView(owner).budget;
  if(remaining+1e-8<this.c.attackWindup)return -100;
  const damage=Math.max(0,this.attackDamage(unit,target)-shield(this,target));
  if(ref.id==='hero')return this.turn>=(target.guardUntilTurn||0)&&damage>0?100+damage:-100;
  const assigned=this.events.filter(e=>e.target.id===target.id).reduce((total,e)=>{
   const attacker=this.get(e.source);
   return total+(attacker?this.attackDamage(attacker,target):0);
  },0);
  const targetLife=target.hp+shield(this,target)-assigned;
  if(targetLife<=0)return -100;
  const lethal=this.attackDamage(unit,target)>=targetLife;
  const counter=Math.max(0,target.atk-shield(this,unit));
  const dies=counter>=unit.hp;
  const hero=this.p[1-owner];
  const burn=this.p[owner].board.some(spell=>spell?.key==='hell'&&spell.state==='deploying'&&
   this.canUse(spell,2,'name')&&this.remaining(spell)>this.c.attackWindup&&
   this.remaining(spell)+this.c.responseWindow<remaining&&this.turn>=(hero.guardUntilTurn||0));
  const wantDeath=burn&&fodder.has(unit.key)&&dies;
  const exposedEngine=unit.key==='breaker'&&dies&&hasToolbox(this,unit);
  return (lethal?20:0)+target.atk*1.1+Math.min(targetLife,damage)*2
   -(dies?lethal?unit.atk*1.5:20:counter*.65)+(wantDeath?23:0)
   +(target.key==='patrol'||target.key==='scribe'?3:0)-(exposedEngine?8:0);
 };
 const basePlan=p.aiPlan;
 p.aiPlan=function(owner,key){
  const plan=basePlan.call(this,owner,key);
  const {p:player,ready,budget,field}=this.aiView(owner);
  const d=this.c.cards[key],time=d.deploy*this.c.deployScale,delay=this.c.responseWindow;
  const enemy=this.p[1-owner],enemies=enemy.board.filter(this.isDeployedMonster);
  const scores=value=>({...plan,score:value});
  const inHand=k=>player.hand.some(u=>u.key===k);
  if(time>budget&&key!=='breaker'&&key!=='command')return plan;
  if(key==='hell'){
   if(time+delay>budget||!this.canUse({owner,key},2,'name')||field.some(u=>u.key===key))return scores(-100);
   if(this.turn<(enemy.guardUntilTurn||0))return scores(1);
   const sources=['imp','cinderkeeper','soulkiln'].filter(k=>inHand(k)||field.some(u=>u.key===k));
   return scores(7+sources.length*4+Math.min(3,this.graveCount[owner])*3);
  }
  if(fodder.has(key)&&time+delay<budget&&field.some(u=>u.key==='hell'&&u.state==='deploying'))
   return scores(Math.max(plan.score,15));
  if(key==='reignite'){
   const available=this.exiled.filter(u=>u.owner===owner&&this.isEmberCard(u)).length;
   return scores(available>=4?18:available>=2?11:Math.max(4,plan.score));
  }
  if(key==='command'){
   const canUseRelief=inHand('relief')||inHand('snowdispatch');
   const canReturn=ready.some(u=>this.isGarrison(u))&&canUseRelief;
   const saved=canReturn?5:0;
   return scores(time-saved+delay+5<=budget&&ready.length>=2?12:-100);
  }
  const shortBeatInHand=inHand('offbeat')&&this.canUse({owner,key:'offbeat'},1,'name')&&
   !field.some(u=>u.key==='offbeat')&&budget>this.c.cards.offbeat.deploy*this.c.deployScale+
   this.c.botInterval*2+delay+3;
  if(key==='breaker'){
   const worthwhile=enemies.some(u=>u.atk>=4)||enemy.board.some(u=>u?.state==='ready'&&u.kind==='spell');
   const coveredShorten=ready.some(u=>u.key===key&&this.canAbility(u,2))&&player.deck.some(u=>u.key==='offbeat')&&this.canUse({owner,key:'offbeat'},1,'name')&&
    budget>timeOf(this,'offbeat')+this.c.botInterval+delay*2+3;
   if(!field.some(u=>u.key===key&&u.state==='deploying')&&(coveredShorten||shortBeatInHand&&player.board.filter(u=>!u).length>=2))
    return scores(worthwhile?23:17);
   if(time<=budget){
    const tools=player.deck.some(u=>['fracture','auroraimpact','relief','offbeat'].includes(u.key));
    return scores(Math.max(worthwhile?16:tools?12:8,plan.score));
   }
  }
  if(key==='offbeat'){
   const targets=field.filter(u=>canShorten(this,u,owner,time+delay,budget));
   if(!this.canUse({owner,key},1,'name')||[...field,...(player.coveredSpells||[])].some(u=>u.key===key))return scores(-100);
   if(targets.some(u=>u.key==='breaker'||this.remaining(u)>budget))return scores(19);
   return scores(plan.score);
  }
  if(key==='pulse'){
   const target=[...enemies].sort((a,b)=>a.hp-b.hp||a.id-b.id)[0];
   return scores(target?.hp<=3?16:target?7:enemy.hp<=2?22:6);
  }
  if(key==='mend')return scores(player.hp<=player.maxHp-3&&player.hand.length<this.c.handLimit?13:plan.score);
  if(d.faction==='weave'&&d.kind==='unit'&&!ready.length&&!field.some(u=>u.kind==='unit')&&time<=budget)
   return scores(Math.max(plan.score,13+(d.hp||0)*.2-time*.25));
  return plan;
 };
 const originalUse=p.useAbility;
 p.useAbility=function(owner,id,n,target){
  const unit=this.get({owner,id});
  if(n===2&&unit?.key==='breaker'&&isAI(this,owner)){
   if(!this.canAbility(unit,n))return false;
   const best=bestCover(this,unit);
   if(!best||best.score<=0)return false;
   target=best.x.id;
  }
  return originalUse.call(this,owner,id,n,target);
 };
 const originalReliefScore=p.aiReliefScore;
 p.aiReliefScore=function(owner,out,incoming,lead){
  const score=originalReliefScore.call(this,owner,out,incoming,lead);
  if(out?.key==='snowlinecourier'&&incoming&&this.canUse(out,2,'name')&&
   this.p[owner].board.some(u=>u?.state==='deploying'&&this.c.cards[u.key].faction==='garrison'))return score+5;
  if(score<=0||!out||!incoming)return score;
  return score-(out.key==='breaker'&&hasToolbox(this,out)?10:0);
 };
 p.aiReliefPlan=function(owner){
  const player=this.p[owner];
  const horn=player.hand.find(u=>u.key==='relief');
  if(!horn||!this.canUse(horn,1,'name')||!player.board.includes(null)||
    player.board.some(u=>u?.key==='relief')||this.effects.some(e=>e.owner===owner&&e.code==='relief1'))
   return {score:-100};
  const lead=timeOf(this,'relief')+this.c.responseWindow;
  const outgoing=player.board.filter(u=>this.isGarrison(u)&&(this.isDeployedMonster(u)||u.state==='deploying'&&this.remaining(u)<=lead));
  const incoming=player.deck.filter(u=>this.isGarrison(u));
  const score=Math.max(-100,...outgoing.flatMap(out=>incoming.map(next=>this.aiReliefScore(owner,out,next,lead))));
  return {score:score>0?6+score:-100};
 };
 const originalReigniteOptions=p.reigniteOptions;
 p.reigniteOptions=function(owner,id){
  const options=originalReigniteOptions.call(this,owner,id);
  if(!isAI(this,owner))return options;
  const priority={reignite:15,hell:13,imp:11,cinderkeeper:10,ashvessel:9,ashharvester:8,sacrifice:7,rebirth:7};
  return options.sort((a,b)=>(priority[b.key]||0)-(priority[a.key]||0)||a.id-b.id);
 };
 const baseChoose=p.choose;
 p.choose=function(owner,id,value){
  const c=isAI(this,owner)&&this.choices.find(x=>x.id===id&&x.owner===owner);
  if(c&&['delaynote1','borrowed1','seal1','ceasefire1','fracture1','breaker1','ashvessel1','offbeat1'].includes(c.code)){
   const remaining=this.aiView(owner).budget;
   const score=id=>{
    const t=c.code==='ashvessel1'?this.locate(id)?.u:this.sourceOnField(id);
    if(!t)return 0;
    if(c.code==='ashvessel1')return ({hell:20,reignite:15,soulkiln:10,furnace:9})[t.key]||0;
    if(c.code==='breaker1')return (t.kind==='spell'?t.key==='command'?12:5:t.atk*2+t.hp);
    const pending=t.state==='deploying';
    const attack=this.events.some(e=>e.source.id===t.id);
    if(c.code==='fracture1')return fractureScore(this,owner,t,this.c.responseWindow);
    if(c.code==='offbeat1')return offbeatUseful(this,t,owner,this.c.responseWindow)?
     (t.key==='breaker'?20:0)+(this.remaining(t)>remaining?17:0)+this.remaining(t):
     t.owner!==owner&&pending&&this.remaining(t)<3?3-this.remaining(t):-100;
    if(pending){
     const extra=c.code==='seal1'?5:c.code==='delaynote1'?4:3;
     const left=this.remaining(t);
     return 3+t.atk+(left<=remaining&&left+extra>remaining?12:0);
    }
    return t.atk*2+(attack?12:0)+(t.charges>0?5:0);
   };
   const best=this.aiPick(this.choiceOptions(c),option=>score(option.targetId)+score(option.secondId));
   if(best)value=best.x.value;
  }
  return baseChoose.call(this,owner,id,value);
 };
}

installWebCombatAI(Game,{"warband": {"bloodkindlevanguard": 4, "brokencragguard": 5, "armschampion": 4, "temperedsteelblade": 4, "temperedsteelshield": 3, "challengebanner": 2, "siphonblade": 2, "siegewalker": 3, "fracture": 3}, "time": {"imp": 4, "cinderkeeper": 4, "sacrifice": 3, "rebirth": 2, "guard": 2, "hell": 3, "furnace": 2, "soulkiln": 2, "ashvessel": 2, "ashharvester": 2, "reignite": 2, "ember": 2}, "beat": {"breaker": 4, "vanguard": 3, "relayrider": 3, "bulwark": 3, "veteran": 1, "medic": 1, "relief": 3, "offbeat": 3, "fracture": 3, "snowdispatch": 2, "auroraimpact": 2, "snowlinecourier": 1, "snowlinemandate": 1}, "spellcontrol": {"patrol": 3, "recorder": 3, "scribe": 3, "siegewalker": 5, "delaynote": 3, "seal": 3, "ceasefire": 2, "archive": 1, "fracture": 4, "borrowed": 1, "auroraimpact": 2}, "control": {"patrol": 4, "scribe": 4, "rewinder": 3, "arbiter": 4, "edict": 4, "reprieve": 3, "delaynote": 2, "fracture": 3, "siegewalker": 3}, "weave": {"spark": 3, "filament": 3, "shell": 4, "pulse": 3, "mend": 3, "knot": 4, "meshling": 3, "weaveanchor": 3, "weaveloom": 2, "weaveseed": 2}});
function installSelectedCards(Game, cards, english, deckCounts) {
 const p=Game.prototype, tr=(zh,en)=>english?en:zh;
 const specs={
  gale:['狂风','Gale','neutral',5,'①倒计时结束时，对所有已登场的敌方怪物造成1点伤害。','① On completion, deal 1 damage to all deployed enemy monsters.'],
  winter:['寒冬','Harsh Winter','garrison',10,'①倒计时结束后，直到己方下个行动回合开始，双方怪物共享攻击计数。本次效果内第1次攻击的预告时间增加5秒，此后每次再多增加5秒。','① On completion, monsters on both sides share an attack count until the start of your next turn. The first attack gets +5s windup, and each later attack gets an additional +5s.'],
  warhunt:['战后追捕','Post-Battle Pursuit','neutral',5,'①倒计时结束时，可将一只自上次登场以来完成过攻击的敌方已登场怪物置于其拥有者牌组底。','① On completion, you may put a deployed enemy monster that has completed an attack since it last arrived on the bottom of its owner’s deck.'],
  sinkline:['共沉线','Shared Ruin','neutral',7,'①倒计时结束时，同时破坏双方所有当前生命低于各自最大生命的已登场怪物。','① On completion, simultaneously destroy all deployed monsters on both sides whose current HP is below their maximum HP.'],
  nailedroad:['钉路','Spiked Road','neutral',4,'①倒计时结束后，直到敌方下个行动回合结束，敌方每有怪物在攻击中越过中轴线，对该怪物造成1点伤害。若攻击者失去合法性，按正常流程取消攻击。','① Until the end of the enemy’s next action turn, deal 1 damage to each enemy monster each time it crosses the center line during an attack. If its attack is no longer legal, cancel it as usual.'],
  fullsupport:['满编后勤','Full-Strength Logistics','neutral',8,'①登场时，若本场开局牌组达到上限，查看牌组顶4张，选1张加入手牌，其余按原相对顺序置于牌组底。②持续期间可再手动发动①一次。','① On arrival, if your opening deck was at its cap, look at its top 4 cards. Add one to your hand and put the rest on the bottom in their original order. ② While in play, you may manually use ① once more.',15],
  leafcourier:['留页的信差','Pagekeeper Courier','weave',7,'①登场时，看牌组顶2张，选择一张置顶，另一张置底。','① On arrival, look at your top 2 cards. Put one on the top and the other on the bottom.',[1,2]],
  fullsortie:['满编紧急出库','Full-Strength Emergency Sortie','neutral',5,'①倒计时结束时，若本战开局牌组达到上限，查看牌组顶6张。在其中选择至多两张名称不同且基础部署不超过8秒的怪物，分别在己方空格以3秒开始部署。','① On completion, if your opening deck was at its cap, look at its top 6 cards. Choose up to two monsters with different names and base deployment of 8s or less and deploy each in an empty friendly slot with 3s remaining.'],
  leaveposition:['立刻放弃阵地','Abandon the Position Now','neutral',5,'①倒计时结束时，可将己方一只已登场怪物回手，再将敌方场上与这只怪物原格正对的已登场怪物回手。','① On completion, you may return a deployed friendly monster to hand, then return the deployed enemy monster directly opposite its former slot to hand.'],
  namescribe:['抄名侍祭','Name-Copying Acolyte','',4,'①登场时，可从牌组将一张烬契魔法加入手牌。①同名每回合一次。','① On arrival, you may add an Emberpact spell from your deck to hand. Once per turn per name.',[1,3]],
  emptyinvitation:['发至空席的请柬','Invitation to Empty Seats','',3,'①倒计时结束时，可从牌组将至多两只不同名、基础部署不超过7秒的烬契怪兽同时送墓。①同名每回合一次。','① On completion, you may simultaneously send up to two differently named Emberpact monsters with base deployment of 7s or less from deck to graveyard. Once per turn per name.'],
  unansweredseat:['无应的席位','The Unanswered Seat','',5,'①当此牌从牌组送墓时，可除外此牌，从牌组将一张「逆序归席」加入手牌。①同名每回合一次。','① If sent from deck to graveyard, you may banish this card to add Reverse Seating from deck to hand. Once per turn per name.',[2,2]],
  misnamedwitness:['误记的见证人','Misnamed Witness','',7,'①当此牌从牌组送墓时，可除外此牌，从牌组将一张「无人应答的终句」加入手牌。①同名每回合一次。','① If sent from deck to graveyard, you may banish this card to add Unanswered Final Verse from deck to hand. Once per turn per name.',[2,4]],
  reverseseating:['逆序归席','Reverse Seating','',3,'①倒计时结束时，可选择己方除外区至多两只不同名、基础部署不超过7秒的烬契怪兽，分别在己方空格按基础时间部署。①同名每回合一次。','① On completion, deploy up to two differently named banished Emberpact monsters with base deployment of 7s or less in separate empty friendly slots at base time. Once per turn per name.'],
  finalverse:['无人应答的终句','Unanswered Final Verse','',5,'①倒计时结束时，可将至多两只己方已登场烬契怪兽同时送墓。至少成功送墓一只后，本回合每种进入己方墓地的烬契怪兽卡名对敌方角色造成3点伤害，最多12点。计入此次送墓。①同名每场战斗一次。','① On completion, you may simultaneously send up to two deployed friendly Emberpact monsters to the graveyard. If at least one was sent, deal 3 damage to the enemy hero per distinct Emberpact monster name sent to your graveyard this turn, including these monsters, up to 12. Once per battle per name.'],
  lingeringchant:['仍在同诵的人','Those Still Chanting','',4,'①留场期间，本回合前三种首次进入己方墓地的烬契怪兽各使敌方角色受到4点伤害。所有同名卡共享每回合前三种的限制。②自然到期时，若①至少造成过一次伤害，可将己方一张除外的烬契魔法置于牌组顶。','① While in play, deal 4 damage to the enemy hero for each of the first three distinct Emberpact monster names sent to your graveyard this turn. Copies share this limit. ② On natural expiry, if this copy dealt damage with ①, you may put a banished friendly Emberpact spell on top of your deck.',22],
  thresholdkeeper:['横在门槛的人','The One at the Threshold','',6,'①登场后，己方回合可除外一张己方墓地烬契魔法，再指定另一只己方已登场烬契怪兽。双方保持登场期间，该怪兽受到的伤害由此牌代为承受。每张此牌同时只保护一只怪兽。','① On your turn while deployed, you may banish a friendly Emberpact spell from your graveyard and designate another deployed friendly Emberpact monster. While both remain deployed, this card takes its damage instead. Each copy protects one monster at a time.',[1,6]],
  lastchair:['撤去最后一把椅子','Remove the Last Chair','',3,'①倒计时结束时，选择己方一个空格，封存至回合结束。若己方除外区至少有三种不同名烬契牌，可使一只已登场敌怪回手。①同名每回合一次。','① On completion, seal an empty friendly slot until turn end. If you have at least three differently named banished Emberpact cards, you may return a deployed enemy monster to hand. Once per turn per name.'],
  keepbreath:['留一口活气','Spare a Breath','',5,'①倒计时结束时，可将己方一只已登场烬契怪兽回手，再将己方除外区至多五张不同名烬契牌洗回牌组，之后抽两张。结算后直到本回合结束，己方烬契效果不能对敌方角色造成伤害。①同名每回合一次。','① On completion, you may return a deployed friendly Emberpact monster to hand, then shuffle up to five differently named banished friendly Emberpact cards into the deck and draw two. Your Emberpact effects cannot damage the enemy hero for the rest of the turn. Once per turn per name.'],
  avalanche:['雪崩','Avalanche','garrison',12,'①倒计时结束时，同时使双方所有已登场怪兽回到各自拥有者手牌。此次强制回手可暂时超过手牌上限。','① On completion, simultaneously return all deployed monsters on both sides to their owners’ hands. This forced return can exceed the hand limit.'],
  slopesurveyor:['识坡侦骑','Slope Survey Rider','garrison',5,'①登场时，可从牌组将「雪崩」加入手牌。②从场上回手时，可使一张己方部署中的「雪崩」剩余时间减少5秒。①②同名各每回合一次。','① On arrival, you may add Avalanche from deck to hand. ② When returned from the field to hand, you may shorten a friendly deploying Avalanche by 5s. Once per turn per name for each effect.',[2,2]],
  rallyhorn:['雪线集结号','Snowline Rally Horn','garrison',6,'①倒计时结束时，若至少有三个己方空格，可从牌组同时部署至多三只不同名雪线怪兽，部署各减少4秒，最低1秒。①同名每场战斗一次。','① On completion, if you have at least three empty slots, deploy up to three differently named Snowline monsters from the deck with 4s less deployment each, minimum 1s. Once per battle per name.'],
  casualtyroll:['前沿伤员册','Frontline Casualty Roll','garrison',5,'①留场期间，每回合第一次有当前生命不满的己方雪线怪兽从场上回手时，可标记该实体。若它在己方下个行动回合结束前再次登场，抽一张并回复己方角色2点生命。①同名每回合一次。','① While in play, you may mark the first injured friendly Snowline monster returned from the field to hand each turn. If that card arrives again by the end of your next action turn, draw one card and heal your hero for 2. Once per turn per name.',15],
  fate:['命运','Fate','neutral',6,'①登场时，若开局满编，可公开选择牌组内一张牌。己方下次定时抽牌改为抽这张，然后额外抽牌组顶一张。若指定牌已不在牌组，照常抽一张。此牌离场则失效。①同名每场战斗一次。','① On arrival, if your opening deck was at its cap, publicly choose a card in your deck. Your next scheduled draw takes that card and draws the top card as well. If the chosen card is gone, draw normally. Ends when Fate leaves play. Once per battle per name.',20],
  deckindex:['索引','Index','neutral',5,'①登场时，选择一张手牌洗入牌组，然后从牌组顶连续翻开，直到翻到该实体。将它加入手牌，其余翻开的牌送墓。','① On arrival, choose a hand card and shuffle it into your deck. Reveal cards from the top until that exact card is revealed. Add it to hand and send the other revealed cards to the graveyard.',15],
  lastsupply:['最后一辆补给车','The Last Supply Wagon','garrison',9,'①登场时，可查看牌组顶5张，选择一张与任何己方已登场怪兽不同名的牌加入手牌，其余原序置底。①同名每回合一次。','① On arrival, you may look at the top 5 cards and add one whose name differs from every deployed friendly monster to hand. Put the rest on the bottom in their original order. Once per turn per name.',[2,5]],
  borrowedshape:['借得的形体','Borrowed Form','weave',6,'①登场时，可将一只己方正在部署的怪兽剩余时间置为1秒。此牌离场时若该怪兽已登场且仍是此次部署的实体，将它回手。它照常等待首次攻击。','① On arrival, you may set a friendly deploying monster’s remaining deployment to 1s. When this spell leaves, return that monster to hand if it has arrived from that deployment and is still in play. It waits for its first attack as usual.',14],
 };
 for(const [key,[zh,en,faction,deploy,cn,eng,shape]] of Object.entries(specs)){
  const name=tr(zh,en), unit=Array.isArray(shape);
  cards[key]={name,short:name,faction,deploy,text:tr(cn,eng),kind:unit?'unit':'spell',
   ...(unit?{atk:shape[0],hp:shape[1]}:{spellType:shape?'persistent':'instant',...(shape?{duration:shape}:{})})};
  deckCounts[key]=0;
 }
 const wrap=(name,run)=>{const base=p[name];
p[name]=function(...args){return run.call(this,base,args);};};
 const done=-1, board=(g,o)=>g.p[o].board;
 const ready=(g,o)=>board(g,o).filter(g.isDeployedMonster);
 const ember=(g,u)=>g.isEmberCard(u);
 const garrison=(g,u)=>g.isGarrison(u);
 const small=(g,u,max)=>u.kind==='unit'&&g.c.cards[u.key].deploy<=max;
 const ownedExiles=(g,o)=>g.exiled.filter(x=>x.owner===o);
 const locate=(g,id)=>g.locate(id)?.u||g.exiled.find(x=>x.id===id);
 function leaveZone(g,u){
  const pos=g.exiled.indexOf(u);
  if(pos>=0)g.exiled.splice(pos,1);
else g.detach(u);
 }
 const cap=(g,o)=>g.selectedOpeningCounts?.[o]===g.selectedDeckLimit;
 const lastsThroughNext=(g,o)=>g.turn+(g.active===o?2:1);
 const endOpponent=(g,o)=>g.turn+(g.active===o?1:2);
 const stamp=(key,n)=>key+n;
 const battleOnce=new Set(['finalverse1','rallyhorn1','fate1']);
 const eachTurn=new Set(['namescribe1','emptyinvitation1','unansweredseat1','misnamedwitness1','reverseseating1','lastchair1','keepbreath1','slopesurveyor1','slopesurveyor2','casualtyroll1','lastsupply1']);
 const instantAutomatic=new Set(['sinkline','nailedroad','avalanche','gale','winter']);
 const arrival=new Set(['fullsupport','leafcourier','namescribe','slopesurveyor','fate','deckindex','lastsupply','borrowedshape']);
 const isOurChoice=c=>!!c?.data?.selectedDraft;
 const legal=(g,u,n)=>battleOnce.has(stamp(u.key,n))?!g.selectedBattleUse?.[u.owner]?.includes(stamp(u.key,n)):
  !eachTurn.has(stamp(u.key,n))||g.canUse(u,n,'name');
 const spend=(g,u,n)=>{
  const key=stamp(u.key,n);
  if(battleOnce.has(key)){g.selectedBattleUse??=[[],[]];
g.selectedBattleUse[u.owner].push(key);}
  if(eachTurn.has(key))g.spend(u,n,'name');
 };
 p.setSelectedOpening=function(limit=60,counts=this.p.map(x=>x.deck.length+x.hand.length)){
  this.selectedDeckLimit=limit;
  this.selectedOpeningCounts=[...counts];
 };
 p.selectedSlotOpen=function(o,i){return i>=0&&i<board(this,o).length&&!board(this,o)[i]&&this.selectedSeals?.[o]?.[i]!==this.turn;};
 p.selectedFirstSlot=function(o){return board(this,o).findIndex((_,i)=>this.selectedSlotOpen(o,i));};
 const slots=(g,o)=>board(g,o).flatMap((_,i)=>g.selectedSlotOpen(o,i)?[i]:[]);
 const deploy=(g,u,time,slot=g.selectedFirstSlot(u.owner))=>{
  if(!g.selectedSlotOpen(u.owner,slot))return false;
  const d=g.c.cards[u.key];
  leaveZone(g,u);
  Object.assign(u,{state:'deploying',readyAt:g.now+time,atk:d.atk,hp:d.hp,maxHp:d.hp,
   charges:0,shield:0,war:0,debuff:0,battleDeath:false,rescueOffered:false});
  delete u.selectedAttacked;
  board(g,u.owner)[slot]=u;
  g.metrics.played[u.owner]++;
  g.log(g.p[u.owner].name+' · '+d.short+tr('开始部署',' starts deploying'));
  g.feedback('place',{owner:u.owner,cardId:u.id});
  if(u.key==='vanguard')g.beatOffer(u,'vanguard1');
  for(const watcher of g.controlReady(1-u.owner).filter(x=>x.key==='patrol'))g.controlOffer(watcher,'patrol2',{targetId:u.id});
  for(const note of g.p[1-u.owner].grave.filter(x=>x.key==='delaynote'))g.controlOffer(note,'delaynote2',{targetId:u.id});
  return true;
 };
 const moveDeck=(g,u,top)=>{
  leaveZone(g,u);
  u.state='deck';
  if(top)g.p[u.owner].deck.unshift(u);
else g.p[u.owner].deck.push(u);
 };
 const shuffle=g=>list=>{for(let i=list.length-1;
i>0;
i--){const j=Math.floor(g.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}};
 const options=(g,list)=>list.map(x=>({value:x.id,label:g.c.cards[x.key].short+' #'+x.id}));
 const slotOptions=values=>values.map(i=>({value:-100-i,label:tr('封存第 '+(i+1)+' 格','Seal slot '+(i+1))}));
 const finishOption={value:done,label:tr('完成选择','Finish selection')};
 const slotRoom=(g,u)=>slots(g,u.owner).length;
 const enemyBounce=(g,o)=>ready(g,1-o).filter(x=>g.canBounce(x));
 const look=(g,u,n)=>({top:g.p[u.owner].deck.slice(0,n).map(x=>x.id)});
 const viewed=(g,c)=>c.data.top.map(id=>g.p[c.owner].deck.find(x=>x.id===id)).filter(Boolean);
 const offer=(g,u,n,data={})=>{
  if(!legal(g,u,n))return null;
  const c=g.offer(u,stamp(u.key,n));
  c.data={selectedDraft:true,n,...data};
  if(g.choiceOptions(c).length)return c;
  g.choices=g.choices.filter(x=>x.id!==c.id);
  return null;
 };
 function begin(g,u,n=1){
  const topCount={fullsupport:4,leafcourier:2,fullsortie:6,lastsupply:5}[u.key];
  const data=topCount?look(g,u,topCount):{};
  if(n===1&&['fullsupport','leafcourier','lastchair','deckindex'].includes(u.key))data.required=true;
  return offer(g,u,n,data);
 }
 function choices(g,c,u){
  const o=c.owner, player=g.p[o], data=c.data, kept=data.picks||[];
  const ids=new Set(kept), kinds=new Set(kept.map(id=>locate(g,id)?.key));
  const distinct=list=>list.filter(x=>!ids.has(x.id)&&!kinds.has(x.key));
  const optional=(list,max,afterFirst=false)=>[...options(g,kept.length<max?distinct(list):[]),
   ...(afterFirst||kept.length?[finishOption]:[])];
  switch(c.code){
   case 'warhunt1':return options(g,ready(g,1-o).filter(x=>x.selectedAttacked));
   case 'fullsupport1':case 'fullsupport2':return cap(g,o)&&player.hand.length<g.c.handLimit?options(g,viewed(g,c)):[];
   case 'leafcourier1':return options(g,viewed(g,c));
   case 'fullsortie1':return cap(g,o)&&slotRoom(g,u)>0?optional(viewed(g,c).filter(x=>small(g,x,8)),Math.min(2,slotRoom(g,u))):[];
   case 'leaveposition1':return options(g,ready(g,o).filter(x=>g.canBounce(x)));
   case 'namescribe1':return options(g,player.deck.filter(x=>x.kind==='spell'&&ember(g,x)));
   case 'emptyinvitation1':return optional(player.deck.filter(x=>small(g,x,7)&&ember(g,x)),2);
   case 'unansweredseat1':case 'misnamedwitness1':return options(g,player.deck.filter(x=>x.key===(u.key==='unansweredseat'?'reverseseating':'finalverse')));
   case 'reverseseating1':return slotRoom(g,u)>0?optional(ownedExiles(g,o).filter(x=>small(g,x,7)&&ember(g,x)),Math.min(2,slotRoom(g,u))):[];
   case 'finalverse1':return optional(ready(g,o).filter(x=>ember(g,x)),2);
   case 'lingeringchant2':return options(g,ownedExiles(g,o).filter(x=>x.kind==='spell'&&ember(g,x)));
   case 'thresholdkeeper1':return data.costId?
    options(g,ready(g,o).filter(x=>x.id!==u.id&&ember(g,x))):
    options(g,player.grave.filter(x=>x.kind==='spell'&&ember(g,x)));
   case 'lastchair1':return data.slot===undefined?slotOptions(slots(g,o)):[...options(g,enemyBounce(g,o)),finishOption];
   case 'keepbreath1':return data.hostId?
    optional(ownedExiles(g,o).filter(x=>ember(g,x)),5,true):
    options(g,ready(g,o).filter(x=>ember(g,x)&&g.canBounce(x)));
   case 'slopesurveyor1':return options(g,player.deck.filter(x=>x.key==='avalanche'));
   case 'slopesurveyor2':return options(g,board(g,o).filter(x=>x?.key==='avalanche'&&x.state==='deploying'));
   case 'rallyhorn1':return slotRoom(g,u)>=3?optional(player.deck.filter(x=>x.kind==='unit'&&garrison(g,x)),3):[];
   case 'casualtyroll1':return player.hand.some(x=>x.id===data.victim)?options(g,player.hand.filter(x=>x.id===data.victim)):[];
   case 'fate1':return cap(g,o)?options(g,player.deck):[];
   case 'deckindex1':return options(g,player.hand);
   case 'lastsupply1':return player.hand.length<g.c.handLimit?options(g,viewed(g,c).filter(x=>!ready(g,o).some(y=>y.key===x.key))):[];
   case 'borrowedshape1':return options(g,board(g,o).filter(x=>x?.kind==='unit'&&x.state==='deploying'));
   default:return [];
  }
 }
 wrap('choiceOptions',function(base,[c]){
  if(!isOurChoice(c))return base.call(this,c);
  const u=this.locate(c.sourceId)?.u;
  return u&&c.turn===this.turn&&c.until>=this.now&&legal(this,u,c.data.n)?choices(this,c,u):[];
 });
 const multi=new Set(['fullsortie1','emptyinvitation1','reverseseating1','finalverse1','keepbreath1','rallyhorn1']);
 function nextChoice(g,c,u,value){
  const d={...c.data};
  if(c.code==='thresholdkeeper1'&&!d.costId)return {...d,costId:value,required:true};
  if(c.code==='lastchair1'&&d.slot===undefined){
   d.slot=-100-value;
   const keyCount=new Set(ownedExiles(g,c.owner).filter(x=>ember(g,x)).map(x=>x.key)).size;
   return keyCount>=3&&enemyBounce(g,c.owner).length?{...d,required:true}:null;
  }
  if(c.code==='keepbreath1'&&!d.hostId)return {...d,hostId:value,required:true};
  if(!multi.has(c.code)||value===done)return null;
  d.picks=[...(d.picks||[]),value];
  const next={...c,data:d};
  return choices(g,next,u).some(x=>x.value!==done)?{...d,required:true}:null;
 }
 function finalData(c,value){
  const d={...c.data};
  if(c.code==='lastchair1'&&d.slot===undefined)d.slot=-100-value;
  else if(c.code==='keepbreath1'&&!d.hostId)d.hostId=value;
  else if(multi.has(c.code)&&value!==done)d.picks=[...(d.picks||[]),value];
  return {...d,value};
 }
 wrap('choose',function(base,[o,id,value]){
  const c=this.choices.find(x=>x.id===id&&x.owner===o);
  if(!isOurChoice(c))return base.call(this,o,id,value);
  if(!this.running||this.ended||!this.choiceOptions(c).some(x=>x.value===value))return false;
  const u=this.locate(c.sourceId).u;
  const next=nextChoice(this,c,u,value);
  this.choices=this.choices.filter(x=>x.id!==id);
  if(next&&offer(this,u,c.data.n,next))return true;
  const data=finalData(c,value);
  if(c.code==='unansweredseat1'||c.code==='misnamedwitness1')this.banish(u);
  spend(this,u,c.data.n);
  if(c.code==='fullsupport2')u.selectedSupportUsed=true;
  this.activate(u,c.code,data);
  this.drain();
  return true;
 });
 wrap('skip',function(base,[o,id]){
  const c=this.choices.find(x=>x.id===id&&x.owner===o);
  const u=isOurChoice(c)?this.locate(c.sourceId)?.u:null;
  const res=base.call(this,o,id);
  if(u?.state==='resolving'&&!this.effects.some(e=>e.sourceId===u.id)&&!this.choices.some(e=>e.sourceId===u.id))this.sendGrave(u);
  return res;
 });
 wrap('resolve',function(base,[u]){
  if(u.durationTick){
   const live=this.get({owner:u.owner,id:u.id});
   if(live?.key==='lingeringchant'&&live.selectedChantDealt&&live.durationEndsAt<=this.now+1e-8){
    base.call(this,u);
offer(this,live,2);
return;
   }
   return base.call(this,u);
  }
  if(specs[u.key]&&cards[u.key].spellType==='instant'){
   if(this.locate(u.id)?.zone==='coveredSpells'){
    this.detach(u);
    (this.p[u.owner].resolvingSpells??=[]).push(u);
   }
   u.state='resolving';
   if(instantAutomatic.has(u.key))this.activate(u,stamp(u.key,1));
   else if(!begin(this,u))this.sendGrave(u);
   return;
  }
  const out=base.call(this,u);
  if(u.kind==='unit'&&u.state==='ready'){
   const mark=u.selectedRescue;
   delete u.selectedRescue;
   if(mark>=this.turn){
    this.draw(u.owner);
    const player=this.p[u.owner];
    player.hp=Math.min(player.maxHp,player.hp+2);
   }
  }
  if(arrival.has(u.key)&&u.state==='ready')begin(this,u);
  return out;
 });
 wrap('clean',function(base,args){
  const out=base.apply(this,args);
  for(const u of this.field().filter(x=>specs[x.key]&&x.state==='resolving')){
   if(!this.choices.some(c=>c.sourceId===u.id)&&!this.effects.some(e=>e.sourceId===u.id))this.sendGrave(u);
  }
  return out;
 });
 const selectByIds=(pool,ids)=>ids.map(id=>pool.find(x=>x.id===id)).filter(Boolean);
 function takeTop(g,o,e,u){
  const top=viewed(g,e),target=top.find(x=>x.id===e.data.value);
  if(!target||g.p[o].hand.length>=g.c.handLimit)return;
  g.search(o,target.key,g.c.cards[u.key].short,target.id);
  for(const x of top)if(x!==target)moveDeck(g,x,false);
 }
 function stickyDamage(g,u,target,n){
  const hp=target.hp;
  g.damage(target,n);
  if(target.hp<hp&&u)u.selectedChantDealt=true;
 }
 function effect(g,e,u){
  const {owner:o,code,data}=e, player=g.p[o], enemy=g.p[1-o],target=locate(g,data.value);
  const picks=data.picks||[];
  const sourceName=g.c.cards[e.key].short;
  function search(card){if(card&&player.deck.includes(card))g.search(o,card.key,sourceName,card.id);}
  switch(code){
   case 'gale1':for(const enemy of ready(g,1-o))g.damage(enemy,3);
break;
   case 'winter1':{
    const end=lastsThroughNext(g,o);
    if(g.selectedWinter?.end>g.turn)g.selectedWinter.end=Math.max(end,g.selectedWinter.end);
    else g.selectedWinter={end,count:0};
    break;
   }
   case 'warhunt1':if(target?.owner===1-o&&ready(g,1-o).includes(target)&&target.selectedAttacked)moveDeck(g,target,false);
break;
   case 'sinkline1':for(const x of [...ready(g,o),...ready(g,1-o)].filter(x=>x.hp<x.maxHp))g.sendGrave(x);
break;
   case 'nailedroad1':(g.selectedRoads??=[]).push({owner:o,end:endOpponent(g,o)});
break;
   case 'fullsupport1':case 'fullsupport2':case 'lastsupply1':takeTop(g,o,e,u);
break;
   case 'leafcourier1':{
    const top=viewed(g,e);
    if(top.some(x=>x.id===data.value))for(const x of top)if(x.id!==data.value)moveDeck(g,x,false);
    break;
   }
   case 'fullsortie1':
    for(const x of selectByIds(viewed(g,e),picks))deploy(g,x,3);
    break;
   case 'leaveposition1':{
    const i=board(g,o).indexOf(target);
    if(i>=0&&g.isDeployedMonster(target)&&g.bounce(target)){
     const foe=board(g,1-o)[i];
     if(g.isDeployedMonster(foe))g.bounce(foe);
    }
    break;
   }
   case 'namescribe1':case 'slopesurveyor1':case 'unansweredseat1':case 'misnamedwitness1':search(target);
break;
   case 'emptyinvitation1':for(const x of selectByIds(player.deck,picks))g.sendGrave(x);
break;
   case 'reverseseating1':
    for(const x of selectByIds(ownedExiles(g,o),picks))deploy(g,x,g.c.cards[x.key].deploy*g.c.deployScale);
    break;
   case 'finalverse1':{
    const targets=selectByIds(ready(g,o),picks);
    for(const x of targets)g.sendGrave(x);
    if(targets.length)g.damage(enemy,Math.min(12,3*(g.selectedGraves?.[o]?.length||0)));
    break;
   }
   case 'lingeringchant1':stickyDamage(g,u,enemy,4);
break;
   case 'lingeringchant2':if(ownedExiles(g,o).includes(target))moveDeck(g,target,true);
break;
   case 'thresholdkeeper1':{
    const cost=player.grave.find(x=>x.id===data.costId&&x.kind==='spell'&&ember(g,x));
    if(cost&&ready(g,o).includes(u)&&ready(g,o).includes(target)&&target!==u&&ember(g,target)){
     g.banish(cost);
     for(const keeper of ready(g,o).filter(x=>x.selectedWard===target.id))delete keeper.selectedWard;
     u.selectedWard=target.id;
    }
    break;
   }
   case 'lastchair1':
    if(g.selectedSlotOpen(o,data.slot)){
     g.selectedSeals??=[{},{}];
g.selectedSeals[o][data.slot]=g.turn;
     if(enemyBounce(g,o).includes(target))g.bounce(target);
    }
    break;
   case 'keepbreath1':{
    const host=ready(g,o).find(x=>x.id===data.hostId);
    if(!host||!g.bounce(host))break;
    g.selectedNoBurn??=[0,0];
g.selectedNoBurn[o]=g.turn;
    for(const x of selectByIds(ownedExiles(g,o),picks))moveDeck(g,x,false);
    if(picks.length)shuffle(g)(player.deck);
    g.draw(o);
g.draw(o);
    break;
   }
   case 'avalanche1':
    for(const x of [...ready(g,o),...ready(g,1-o)])g.bounce(x,false,true);
    break;
   case 'slopesurveyor2':
    if(target?.owner===o&&target.key==='avalanche'&&target.state==='deploying'&&board(g,o).includes(target))target.readyAt=Math.max(g.now,target.readyAt-5);
    break;
   case 'rallyhorn1':
    if(slotRoom(g,u)>=3)for(const x of selectByIds(player.deck,picks))deploy(g,x,Math.max(1,g.c.cards[x.key].deploy*g.c.deployScale-4));
    break;
   case 'casualtyroll1':if(player.hand.includes(target))target.selectedRescue=lastsThroughNext(g,o);
break;
   case 'fate1':
    if(readySpell(g,u)&&player.deck.includes(target)){
     u.selectedFate=target.id;
     g.log(sourceName+' · '+g.c.cards[target.key].short+tr('（公开）',' (revealed)'));
    }
    break;
   case 'deckindex1':{
    if(player.hand.includes(target)){
     g.detach(target);
target.state='deck';
player.deck.push(target);
     shuffle(g)(player.deck);
     const preceding=player.deck.slice(0,player.deck.indexOf(target));
     g.detach(target);
target.state='hand';
player.hand.push(target);
     for(const x of preceding)g.sendGrave(x);
    }
    break;
   }
   case 'borrowedshape1':
    if(board(g,o).includes(target)&&target?.kind==='unit'&&target.state==='deploying'&&readySpell(g,u)){
     for(const form of g.field().filter(x=>x.selectedForm===target.id))delete form.selectedForm;
     target.readyAt=g.now+1;
     u.selectedForm=target.id;
    }
    break;
  }
 }
 const readySpell=(g,u)=>u?.kind==='spell'&&u.state==='ready'&&board(g,u.owner).includes(u);
 wrap('resolveEffect',function(base,[e]){
  const previous=this.selectedEffectSource;
  this.selectedEffectSource={owner:e.owner,key:e.key};
  try{
   if(!specs[e.key])return base.call(this,e);
   const u=locate(this,e.sourceId);
   if(u)effect(this,e,u);
   if(u?.state==='resolving')this.sendGrave(u);
  }finally{this.selectedEffectSource=previous;}
 });
 const ward=(g,target,n)=>n>0&&g.isDeployedMonster(target)&&ready(g,target.owner).find(u=>u.selectedWard===target.id);
 wrap('damage',function(base,[target,n]){
  const source=this.selectedEffectSource;
  if(source&&target===this.p[1-source.owner]&&this.selectedNoBurn?.[source.owner]===this.turn&&ember(this,source))return;
  return base.call(this,(this.selectedRedirecting?null:ward(this,target,n))||target,n);
 });
 wrap('battleDamage',function(base,[target,n,attacker]){
  const keeper=ward(this,target,n);
  if(!keeper)return base.call(this,target,n,attacker);
  this.selectedRedirecting=true;
  try{return base.call(this,keeper,n,attacker);}
  finally{delete this.selectedRedirecting;}
 });
 function clearWard(g,u){
  delete u.selectedWard;
  for(const keeper of board(g,u.owner))if(keeper?.selectedWard===u.id)delete keeper.selectedWard;
 }
 wrap('sendGrave',function(base,[u]){
  if(!u)return base.call(this,u);
  const from=this.locate(u.id)?.zone;
  const already=this.p[u.owner].grave.includes(u);
  const res=base.call(this,u);
  if(already||!this.p[u.owner].grave.includes(u)||u.kind!=='unit'||!ember(this,u))return res;
  this.selectedGraves??=[[],[]];
  const names=this.selectedGraves[u.owner];
  if(!names.includes(u.key)){
   names.push(u.key);
   if(names.length<=3){
    const chant=board(this,u.owner).find(x=>x?.key==='lingeringchant'&&readySpell(this,x));
    if(chant)this.activate(chant,'lingeringchant1');
   }
  }
  if(from==='deck'&&['unansweredseat','misnamedwitness'].includes(u.key))offer(this,u,1);
  return res;
 });
 wrap('bounce',function(base,[u,...args]){
  const injured=this.isDeployedMonster(u)&&u.hp<u.maxHp;
  const res=base.call(this,u,...args);
  if(!res)return res;
  delete u.selectedAttacked;
  if(u.key==='slopesurveyor')offer(this,u,2);
  if(injured&&garrison(this,u)){
   const roll=board(this,u.owner).find(x=>x?.key==='casualtyroll'&&readySpell(this,x));
   this.selectedFirstCasualty??=[0,0];
   if(roll&&this.selectedFirstCasualty[u.owner]!==this.turn){
    this.selectedFirstCasualty[u.owner]=this.turn;
    offer(this,roll,1,{victim:u.id});
   }
  }
  return res;
 });
 wrap('detach',function(base,[u]){
  if(!u)return base.call(this,u);
  const targetId=u.selectedForm, onBoard=board(this,u.owner).includes(u);
  const res=base.call(this,u);
  if(onBoard){
   for(const form of this.field().filter(x=>x.selectedForm===u.id))delete form.selectedForm;
   delete u.selectedAttacked;
delete u.selectedFate;
clearWard(this,u);
   delete u.selectedSupportUsed;
delete u.selectedChantDealt;
delete u.selectedForm;
   const target=this.sourceOnField(targetId);
   if(targetId&&this.isDeployedMonster(target))this.bounce(target,false,true);
  }
  return res;
 });
 wrap('redeploy',function(base,[u,...args]){
  const res=base.call(this,u,...args);
  if(res){delete u.selectedAttacked;
clearWard(this,u);
for(const shape of this.field().filter(x=>x.selectedForm===u.id))delete shape.selectedForm;}
  return res;
 });
 wrap('afterPrimaryAttack',function(base,[attacker,...args]){
  const res=base.call(this,attacker,...args);
  attacker.selectedAttacked=true;
  return res;
 });
 wrap('attack',function(base,[o,id,target]){
  const winter=this.selectedWinter?.end>this.turn?this.selectedWinter:null;
  const extra=winter?5*(winter.count+1):0;
  this.c.attackWindup+=extra;
  let ok;
  try{ok=base.call(this,o,id,target);}
  finally{this.c.attackWindup-=extra;}
  if(ok){
   if(winter)winter.count++;
   const ev=this.events.find(e=>e.source.id===id);
   if(ev){ev.crossAt=(ev.at+this.now)/2;
ev.selectedCrossed=false;}
  }
  return ok;
 });
 p.selectedCrossings=function(){
  return this.events.filter(e=>!e.selectedCrossed&&e.crossAt<=this.now+1e-8)
   .map(e=>({...e,type:'selectedCross',at:e.crossAt,e}));
 };
 p.resolveSelectedCrossing=function(e){
  e.selectedCrossed=true;
  const attacker=this.get(e.source),target=this.get(e.target);
  if(!this.isDeployedMonster(attacker)||!(e.target.id==='hero'?target&&!ready(this,e.target.owner).length:this.isDeployedMonster(target)))return;
  const amount=(this.selectedRoads||[]).filter(r=>r.owner!==attacker.owner&&r.end>=this.turn).length;
  if(amount)this.damage(attacker,2*amount);
 };
 wrap('endTurn',function(base,args){
  const before=this.turn,res=base.apply(this,args);
  if(this.turn!==before){
   if(this.selectedWinter?.end<=this.turn)delete this.selectedWinter;
   this.selectedGraves=[[],[]];
   this.selectedSeals=[{},{}];
   if(this.selectedRoads)this.selectedRoads=this.selectedRoads.filter(r=>r.end>=this.turn);
  }
  return res;
 });
 wrap('canAbility',function(base,[u,n]){
  if(u?.key==='fullsupport'&&n===2)return u.owner===this.active&&readySpell(this,u)&&cap(this,u.owner)&&!u.selectedSupportUsed&&
   this.p[u.owner].deck.length>0&&this.p[u.owner].hand.length<this.c.handLimit&&!this.choices.some(c=>c.sourceId===u.id&&c.code==='fullsupport2');
  if(u?.key==='thresholdkeeper'&&n===1)return u.owner===this.active&&this.isDeployedMonster(u)&&board(this,u.owner).includes(u)&&legal(this,u,n)&&
   this.p[u.owner].grave.some(x=>x.kind==='spell'&&ember(this,x))&&ready(this,u.owner).some(x=>x.id!==u.id&&ember(this,x))&&
   !this.choices.some(c=>c.sourceId===u.id&&c.code==='thresholdkeeper1');
  return base.call(this,u,n);
 });
 wrap('useAbility',function(base,[o,id,n,...args]){
  const u=this.sourceOnField(id);
  if(!(u?.key==='fullsupport'&&n===2)&&!(u?.key==='thresholdkeeper'&&n===1))return base.call(this,o,id,n,...args);
  return Boolean(u.owner===o&&this.running&&!this.ended&&this.canAbility(u,n)&&begin(this,u,n));
 });
 p.drawSelectedScheduled=function(o){
  const player=this.p[o];
  const spells=board(this,o).filter(x=>readySpell(this,x)&&x.key==='fate'&&x.selectedFate);
  const target=player.deck.find(x=>x.id===spells[0]?.selectedFate);
  spells.forEach(u=>delete u.selectedFate);
  if(!target||player.hand.length>=this.c.handLimit)return this.draw(o);
  this.search(o,target.key,cards.fate.short,target.id);
  this.draw(o);
return true;
 };
 wrap('aiPlan',function(base,[o,key]){
  if(!specs[key])return base.call(this,o,key);
  const d=this.c.cards[key], me=this.p[o], foe=ready(this,1-o), own=ready(this,o);
  const gap=this.turnEndsAt-this.now-d.deploy*this.c.deployScale;
  if(gap<0||!slots(this,o).length)return {score:-100};
  if(d.kind==='unit')return {score:7+d.atk*.6+d.hp*.3};
  const good=x=>({score:x?9:-100});
  switch(key){
   case 'gale':return good(foe.length>=2||foe.some(x=>x.hp===1));
   case 'winter':return good(foe.length>own.length);
   case 'warhunt':return good(foe.some(x=>x.selectedAttacked));
   case 'sinkline':return good(foe.filter(x=>x.hp<x.maxHp).length>own.filter(x=>x.hp<x.maxHp).length);
   case 'nailedroad':return good(foe.length>0);
   case 'avalanche':return good(foe.length>own.length+1||foe.some(x=>x.hp+x.atk>=11)&&own.length<=1);
   case 'fullsupport':case 'fate':return good(cap(this,o)&&me.deck.length>0);
   case 'fullsortie':return good(cap(this,o)&&me.deck.length>0&&slots(this,o).length>=2&&gap>=3);
   case 'leaveposition':return good(own.some(x=>this.canBounce(x)&&foe.some(y=>board(this,o).indexOf(x)===board(this,1-o).indexOf(y)&&y.atk+y.hp>x.atk+x.hp)));
   case 'emptyinvitation':return good(me.deck.some(x=>small(this,x,7)&&ember(this,x)));
   case 'reverseseating':return good(slots(this,o).length>=2&&ownedExiles(this,o).some(x=>small(this,x,7)&&ember(this,x)));
   case 'finalverse':return good(!this.selectedBattleUse?.[o]?.includes('finalverse1')&&own.some(x=>ember(this,x))&&(this.selectedGraves?.[o]?.length||0)>=1);
   case 'lingeringchant':return good(me.hand.some(x=>x.key==='emptyinvitation')||own.some(x=>ember(this,x)));
   case 'lastchair':return good(slots(this,o).length>=2&&enemyBounce(this,o).length>0&&new Set(ownedExiles(this,o).filter(x=>ember(this,x)).map(x=>x.key)).size>=3);
   case 'keepbreath':return good(own.some(x=>ember(this,x)&&this.canBounce(x))&&ownedExiles(this,o).filter(x=>ember(this,x)).length>=3);
   case 'rallyhorn':return good(!this.selectedBattleUse?.[o]?.includes('rallyhorn1')&&slots(this,o).length>=4&&gap>=3&&me.deck.some(x=>x.kind==='unit'&&garrison(this,x)));
   case 'casualtyroll':return good(own.some(x=>garrison(this,x)));
   case 'deckindex':return good(me.deck.length>=10&&me.hand.length>=2&&!board(this,o).some(x=>x?.key==='deckindex'));
   case 'borrowedshape':return good(board(this,o).some(x=>x?.kind==='unit'&&x.state==='deploying'&&this.remaining(x)>d.deploy+2));
   default:return {score:5};
  }
 });
 wrap('bot',function(base,[o]){
  if(this.running&&!this.ended){
   for(const u of board(this,o)){
    if(u?.key==='fullsupport'&&this.canAbility(u,2))this.useAbility(o,u.id,2);
    if(u?.key==='thresholdkeeper'&&!u.selectedWard&&this.canAbility(u,1))this.useAbility(o,u.id,1);
   }
   for(let i=0;
i<30;
i++){
    const c=this.choices.find(x=>x.owner===o&&isOurChoice(x));
    if(!c)break;
    const opts=this.choiceOptions(c);
    if(!opts.length){this.skip(o,c.id);
continue;}
    const pick=this.aiPick(opts,x=>{
     if(x.value===done)return c.code==='finalverse1'&&c.data.picks?.length?20:0;
     const u=locate(this,x.value),d=this.c.cards[u?.key];
     if(!d)return 1;
     if(c.code==='finalverse1'||c.code==='keepbreath1'&&!c.data.hostId)return 15-u.atk-u.hp+(u.hp===1?4:0);
     if(c.code==='emptyinvitation1')return ['unansweredseat','misnamedwitness'].includes(u.key)?12:2;
     return d.kind==='unit'?d.atk+d.hp-d.deploy*.25:3;
    });
    if(!pick||!this.choose(o,c.id,pick.x.value)){this.skip(o,c.id);
break;}
   }
  }
  return base.call(this,o);
 });
}


installSelectedCards(Game,CARDS,false,DECK_COUNTS);
function installBatchCards(Game, cards, english, deckCounts) {
 'use strict';
 const p = Game.prototype;
 const tr = (zh, en) => english ? en : zh;
 const specs = {
  ashdraw: ['灰中取火', 'Fire from Ashes', '', 3,
   '①从己方墓地除外一张烬契牌作为代价，抽两张；若除外的牌是怪物，对敌方角色造成1点伤害。此牌名的①效果每回合一次。',
   '① As a cost, banish an Emberpact card from your graveyard, then draw two. If the banished card was a monster, deal 1 damage to the enemy hero. Once per turn per name.'],
  lineweaver: ['并线工', 'Line Weaver', 'weave', 4,
   '①登场时，若己方有两张以上部署中的牌，抽一张。②此牌登场后，每个己方回合第一次有己方部署中的牌完成部署时，此牌获得1点护盾。',
   '① On arrival, if you have two or more deploying cards, draw a card. ② After this arrives, the first time a friendly deploying card completes deployment each turn, this gains 1 shield.', [1, 4]],
  frozenline: ['冻线', 'Frozen Line', 'garrison', 3,
   '持续魔法，持续12秒。①留场期间，敌方对己方角色的攻击预告延长1秒。②己方雪线怪物从场上回手时，此牌剩余时间减少2秒。',
   'Persistent spell, 12s. ① While in play, enemy attacks against your hero have their windup extended by 1s. ② When a friendly Snowline monster is returned from the field to hand, this loses 2s of duration.', 12],
  rollcall: ['归队点名', 'Roll Call', 'garrison', 3,
   '①倒计时结束时，抽等同于本回合己方卡牌从场上回到手牌次数的牌；若本回合没有回手，抽一张。此牌名的①效果每回合一次。',
   '① On completion, draw cards equal to the number of friendly cards returned from the field to hand this turn; if none, draw one. Once per turn per name.'],
  unquenchedblade: ['未淬的胚刃', 'Unquenched Blank', 'arms', 4,
   '①登场时，可从牌组将一张「武装」持续魔法加入手牌；若如此做，此牌当前生命减少1（最低1）。此牌名的①效果每回合一次。',
   '① On arrival, you may add an Armament persistent spell from your deck to hand; if you do, this loses 1 current HP (minimum 1). Once per turn per name.', [5, 2]],
  bloodtax: ['血税官', 'Blood Tax Collector', 'warband', 4,
   '①己方回合一次，支付3点生命：使另一只己方已登场怪物攻击+2，直到回合结束。②此牌登场时，若己方角色生命不高于15，抽一张。',
   '① Once per turn on your turn, pay 3 HP: another deployed friendly monster gains +2 ATK until end of turn. ② On arrival, if your hero has 15 HP or less, draw a card.', [2, 4]],
  emptyboard: ['空场协议', 'Empty Board Protocol', 'neutral', 3,
   '①倒计时结束时，若己方场上没有已登场怪物，抽两张；否则抽一张。',
   '① On completion, if you have no deployed monsters, draw two; otherwise draw one.']
 };
 const lore = {
  ashdraw: '火烧过的地方，名字比灰更轻。',
  lineweaver: '她不催任何一条线，只让它们别断。',
  frozenline: '线没有断，只是把抵达推迟了一息。',
  rollcall: '名字点到最后，总有人要应声。',
  unquenchedblade: '还没开刃，就已经知道要往哪儿砍。',
  bloodtax: '血要先流出去，才知道该收谁的税。',
  emptyboard: '清空不是退让，是把选择留到下一息。'
 };
 for (const [key, [zh, en, faction, deploy, cn, eng, shape]] of Object.entries(specs)) {
  const name = tr(zh, en), unit = Array.isArray(shape);
  cards[key] = {
   name, short: name, faction, deploy, text: tr(cn, eng), lore: lore[key],
   kind: unit ? 'unit' : 'spell',
   ...(unit ? { atk: shape[0], hp: shape[1] } : { spellType: shape ? 'persistent' : 'instant', ...(shape ? { duration: shape } : {}) })
  };
  deckCounts[key] = 0;
 }

 const board = (g, o = 0) => g.p[o].board;
 const ready = (g, o = 0) => board(g, o).filter(u => g.isDeployedMonster(u));
 const pending = (g, o = 0) => board(g, o).filter(u => u?.state === 'deploying');
 const ember = (g, u) => g.isEmberCard(u);
 const faction = (g, u) => g.c.cards[u.key]?.faction;
 const isBatch = c => !!(c && c.data && c.data.batch);
 const opts = (g, list) => list.map(x => ({ value: x.id, label: g.c.cards[x.key].short + ' #' + x.id }));
 const finish = { value: -1, label: tr('完成选择', 'Finish selection') };

 function open(g, u, code) {
  const c = g.offer(u, code);
  c.data = { batch: true };
  return c;
 }

 function batchOptions(g, c) {
  const o = c.owner;
  if (c.code === 'batchAshdraw') return opts(g, g.p[o].grave.filter(x => ember(g, x)));
  if (c.code === 'batchUnquenched') {
   const list = g.p[o].deck.filter(x => x.kind === 'spell' && g.c.cards[x.key].faction === 'arms' && g.c.cards[x.key].spellType === 'persistent');
   return list.length ? [...opts(g, list), finish] : [];
  }
  return [];
 }

 function batchChoose(g, o, c, value) {
  const u = g.locate(c.sourceId)?.u || (g.p[o].resolvingSpells || []).find(x => x.id === c.sourceId);
  if (!u) return false;
  if (c.code === 'batchAshdraw') {
   const cost = g.p[o].grave.find(x => x.id === value);
   if (!cost || !ember(g, cost)) return false;
   g.choices = g.choices.filter(x => x.id !== c.id);
   const wasUnit = cost.kind === 'unit';
   g.banish(cost);
   g.draw(o); g.draw(o);
   if (wasUnit) g.damage(g.p[1 - o], 1);
   g.sendGrave(u);
   g.drain();
   return true;
  }
  if (c.code === 'batchUnquenched') {
   g.choices = g.choices.filter(x => x.id !== c.id);
   if (value !== -1) {
    const card = g.p[o].deck.find(x => x.id === value);
    if (!card) return false;
    g.search(o, card.key, g.c.cards[u.key].short, card.id);
    if (g.p[o].hand.includes(card)) u.hp = Math.max(1, u.hp - 1);
   }
   g.drain();
   return true;
  }
  return false;
 }

 function batchSkip(g, o, c) {
  if (c.code === 'batchUnquenched') {
   g.choices = g.choices.filter(x => x.id !== c.id);
   g.drain();
   return true;
  }
  return false;
 }

 const baseChoiceOptions = p.choiceOptions;
 p.choiceOptions = function (c) {
  if (isBatch(c)) return batchOptions(this, c);
  return baseChoiceOptions.call(this, c);
 };
 const baseChoose = p.choose;
 p.choose = function (o, id, value) {
  const c = this.choices.find(x => x.id === id && x.owner === o);
  if (isBatch(c)) return batchChoose(this, o, c, value);
  return baseChoose.call(this, o, id, value);
 };
 const baseSkip = p.skip;
 p.skip = function (o, id) {
  const c = this.choices.find(x => x.id === id && x.owner === o);
  if (isBatch(c)) return batchSkip(this, o, c);
  return baseSkip.call(this, o, id);
 };

 const baseResolve = p.resolve;
 p.resolve = function (u) {
  if (!u) return baseResolve.call(this, u);
  if ((u.key === 'ashdraw' || u.key === 'rollcall' || u.key === 'emptyboard') && u.state === 'deploying' && !u.durationTick) {
   if (this.locate(u.id)?.zone === 'coveredSpells') {
    this.detach(u);
    (this.p[u.owner].resolvingSpells ??= []).push(u);
   }
   u.state = 'resolving';
   if (u.key === 'ashdraw') {
    const grave = this.p[u.owner].grave.filter(x => ember(this, x));
    if (!grave.length) this.sendGrave(u);
    else open(this, u, 'batchAshdraw');
   } else if (u.key === 'rollcall') {
    const o = u.owner, n = this.batchBounceCount?.[o] || 0;
    this.batchRollcallTurn ??= [0, 0];
    if (this.batchRollcallTurn[o] !== this.turn) {
     this.batchRollcallTurn[o] = this.turn;
     for (let i = 0; i < Math.max(1, n); i++) this.draw(o);
    }
    this.sendGrave(u);
   } else {
    const o = u.owner;
    this.draw(o);
    if (!ready(this, o).length) this.draw(o);
    this.sendGrave(u);
   }
   return;
  }
  const wasDeploying = u.state === 'deploying';
  const out = baseResolve.call(this, u);
  if (wasDeploying && u.owner === 0 && u.state !== 'deploying' && this.active === 0) {
   const lw = board(this, 0).find(x => x?.key === 'lineweaver' && this.isDeployedMonster(x) && x.id !== u.id);
   if (lw && this.batchLineweaverTurn !== this.turn) {
    lw.shield = (lw.shield || 0) + 1;
    this.batchLineweaverTurn = this.turn;
   }
  }
  if (u.owner === 0 && u.state === 'ready' && this.active === 0) {
   if (u.key === 'lineweaver' && !u.batchArrivalDone) {
    u.batchArrivalDone = true;
    if (pending(this, 0).length >= 2) this.draw(0);
   }
   if (u.key === 'bloodtax' && !u.batchArrivalDone) {
    u.batchArrivalDone = true;
    if (this.p[0].hp <= 15) this.draw(0);
   }
   if (u.key === 'unquenchedblade' && !u.batchArrivalDone) {
    u.batchArrivalDone = true;
    const list = this.p[0].deck.filter(x => x.kind === 'spell' && this.c.cards[x.key].faction === 'arms' && this.c.cards[x.key].spellType === 'persistent');
    if (list.length) open(this, u, 'batchUnquenched');
   }
  }
  return out;
 };

 const baseBounce = p.bounce;
 p.bounce = function (u, ...args) {
  const wasBoard = this.locate(u.id)?.zone === 'board';
  const res = baseBounce.call(this, u, ...args);
  if (res && wasBoard && u.owner === 0) {
   this.batchBounceCount ??= [0, 0];
   this.batchBounceCount[0]++;
   if (u.kind === 'unit' && faction(this, u) === 'garrison') {
    for (const f of board(this, 0).filter(x => x?.key === 'frozenline' && x.state === 'ready' && this.locate(x.id)?.zone === 'board')) {
     f.durationEndsAt = Math.max(this.now, f.durationEndsAt - 2);
    }
   }
   delete u.batchBloodtaxBuff;
  }
  return res;
 };

 const baseAttack = p.attack;
 p.attack = function (o, id, target) {
  const frozen = o === 1 && target?.id === 'hero'
   ? board(this, 0).filter(x => x?.key === 'frozenline' && x.state === 'ready' && this.locate(x.id)?.zone === 'board').length
   : 0;
  if (frozen) this.c.attackWindup += frozen;
  try {
   return baseAttack.call(this, o, id, target);
  } finally {
   if (frozen) this.c.attackWindup -= frozen;
  }
 };

 const baseEndTurn = p.endTurn;
 p.endTurn = function (...args) {
  for (const x of board(this, 0).filter(x => x?.batchBloodtaxBuff?.turn === this.turn)) {
   x.atk = Math.max(0, x.atk - x.batchBloodtaxBuff.amount);
   delete x.batchBloodtaxBuff;
  }
  const out = baseEndTurn.apply(this, args);
  this.batchBounceCount = [0, 0];
  this.batchRollcallTurn = [0, 0];
  this.batchLineweaverTurn = 0;
  return out;
 };

 const baseCanAbility = p.canAbility;
 p.canAbility = function (u, n) {
  if (u?.key === 'bloodtax' && n === 1) {
   return u.owner === this.active && this.isDeployedMonster(u) && this.p[u.owner].hp > 3 &&
    u.batchBloodtaxTurn !== this.turn && ready(this, u.owner).some(x => x.id !== u.id);
  }
  return baseCanAbility.call(this, u, n);
 };
 const baseAbilityTargets = p.abilityTargets;
 p.abilityTargets = function (u, n) {
  if (u?.key === 'bloodtax' && n === 1) return ready(this, u.owner).filter(x => x.id !== u.id);
  return baseAbilityTargets.call(this, u, n);
 };
 const baseUseAbility = p.useAbility;
 p.useAbility = function (o, id, n, targetId) {
  const u = this.sourceOnField(id);
  if (u?.key === 'bloodtax' && n === 1) {
   if (!this.canAbility(u, 1) || !this.abilityTargets(u, 1).some(x => x.id === targetId)) return false;
   const target = this.sourceOnField(targetId);
   u.batchBloodtaxTurn = this.turn;
   this.p[o].hp -= 3;
   this.relicBloodPayment?.(u, 3);
   target.atk += 2;
   const prev = target.batchBloodtaxBuff?.turn === this.turn ? target.batchBloodtaxBuff.amount : 0;
   target.batchBloodtaxBuff = { turn: this.turn, amount: prev + 2 };
   this.drain();
   return true;
  }
  return baseUseAbility.call(this, o, id, n, targetId);
 };

 const baseAiPlan = p.aiPlan;
 p.aiPlan = function (o, key) {
  if (!specs[key]) return baseAiPlan.call(this, o, key);
  const d = this.c.cards[key], me = this.p[o], foe = ready(this, 1 - o);
  const gap = this.turnEndsAt - this.now - d.deploy * this.c.deployScale;
  if (gap < 0 || !board(this, o).some(x => !x)) return { score: -100 };
  if (d.kind === 'unit') return { score: 7 + d.atk * .6 + d.hp * .3 + (key === 'bloodtax' && me.hp <= 15 ? 2 : 0) };
  switch (key) {
   case 'ashdraw': return { score: me.grave.some(x => this.isEmberCard(x)) ? 9 : 2 };
   case 'frozenline': return { score: foe.length ? 8 : 4 };
   case 'rollcall': return { score: (this.batchBounceCount?.[o] || 0) > 0 ? 9 : 6 };
   case 'emptyboard': return { score: ready(this, o).length ? 5 : 9 };
   default: return { score: 5 };
  }
 };

 const baseBot = p.bot;
 p.bot = function (o) {
  const runBatch = () => {
   if (!this.running || this.ended) return;
   for (let guard = 0; guard < 10; guard++) {
    const c = this.choices.find(x => isBatch(x) && x.owner === o);
    if (!c) break;
    const list = this.choiceOptions(c);
    if (!list.length) { this.skip(o, c.id); continue; }
    const pick = list.find(x => x.value !== -1) || list[0];
    if (!this.choose(o, c.id, pick.value)) this.skip(o, c.id);
   }
  };
  runBatch();
  const out = baseBot.call(this, o);
  runBatch();
  if (this.running && !this.ended) {
   for (const u of board(this, o).filter(x => x?.key === 'bloodtax' && this.canAbility(x, 1))) {
    const target = this.abilityTargets(u, 1).sort((a, b) => b.atk - a.atk)[0];
    if (target) this.useAbility(o, u.id, 1, target.id);
   }
  }
  return out;
 };
}

installBatchCards(Game,CARDS,false,DECK_COUNTS);
function installOrbitCards(Game, cards, english, deckCounts) {
 'use strict';
 // 星轨 · Star Orbit. 轨期 timers count effective game time in both players' turns.
 // 巡轨 resolves immediately (no response delay) and always targets automatically.
 const p = Game.prototype;
 const tr = (zh, en) => english ? en : zh;
 const FACTION = 'orbit';
 const EPS = 1e-8;
 const remind = n => tr('轨期' + n + '（登场后每' + n + '秒巡轨一次，双方回合都计时）。', 'Orbit ' + n + ' (pulses every ' + n + 's after arrival, on both turns). ');
 const specs = {
  orbitapprentice: ['测轨学徒', 'Orbit Apprentice', 4, [1, 3], 6,
   '①巡轨时，若为己方回合，使己方剩余部署时间最长的一张牌剩余部署时间减少1秒；若为敌方回合，此牌获得1点护盾。',
   '① On pulse: on your turn, your deploying card with the most time left loses 1s; on the enemy turn, this gains 1 shield.'],
  orbitwatch: ['轨钟守望', 'Orbit Clockwatch', 6, [2, 5], 6,
   '①巡轨时，对当前生命最低的一只敌方已登场怪物造成1点伤害。',
   '① On pulse: deal 1 damage to the deployed enemy monster with the lowest current HP.'],
  offsetbeacon: ['时差信标', 'Offset Beacon', 5, [2, 3], 7,
   '①登场时可发动，选择另一张己方轨期牌，使其下次巡轨与此牌下次巡轨同时发生。②巡轨时，己方角色回复1点生命。',
   '① On arrival, you may choose another friendly Orbit card; its next pulse happens together with this card’s next pulse. ② On pulse: your hero recovers 1 HP.'],
  conjunctionofficer: ['合轨星官', 'Conjunction Officer', 9, [3, 5], 0,
   '①此牌登场后，每回合第一次发生己方合轨（两张己方轨期牌的巡轨间隔不超过1秒）时，抽一张牌，并对敌方角色造成1点伤害。',
   '① After this arrives, the first time each turn two friendly Orbit cards pulse within 1s of each other (a conjunction), draw a card and deal 1 damage to the enemy hero.'],
  longcyclecolossus: ['长周期巨像', 'Long-Cycle Colossus', 14, [5, 7], 10,
   '①巡轨时，对所有敌方已登场怪物各造成1点伤害。',
   '① On pulse: deal 1 damage to each deployed enemy monster.'],
  orbitscribe: ['轨迹抄手', 'Orbit Scribe', 4, [1, 3], 0,
   '①登场时可发动，从牌组将一张星轨魔法加入手牌。此牌名的①效果每回合一次。',
   '① On arrival, you may add a Star Orbit spell from your deck to hand. Once per turn per name.'],
  companionstar: ['伴星', 'Companion Star', 3, [1, 2], 0,
   '①登场时可发动，选择一张己方轨期牌，此牌的轨期与下次巡轨时点和它相同；此牌巡轨没有效果。②此牌离场时，①选择的牌立即巡轨一次。',
   '① On arrival, you may choose a friendly Orbit card. This copies its orbit and next pulse time; this card’s pulses have no effect. ② When this leaves the field, the chosen card pulses at once.'],
  perihelionsentry: ['近日点哨兵', 'Perihelion Sentry', 7, [2, 6], 8,
   '①巡轨时，若为敌方回合，且有敌方攻击预告以己方角色为目标，使其中最早宣告的一次攻击目标变为此牌。',
   '① On pulse during the enemy turn, if an enemy attack is winding up against your hero, the earliest such attack targets this instead.'],
  ephemeriskeeper: ['星历编纂官', 'Ephemeris Keeper', 10, [3, 6], 0,
   '①此牌登场后，己方每有一次巡轨，此牌获得1星位，最多4个；每个星位使此牌攻击增加1。②己方回合一次，可移除3个星位，使一张己方部署中的牌剩余部署时间减少3秒。此牌离场时清空星位。',
   '① After this arrives, each friendly pulse gives this 1 star (max 4); each star gives +1 ATK. ② Once on your turn, remove 3 stars: a friendly deploying card loses 3s. Stars clear when this leaves the field.'],
  armillary: ['天穹仪', 'Armillary Sphere', 18, [4, 8], 12,
   '①登场时，己方所有其他轨期牌立即巡轨一次。②巡轨时，使剩余部署时间最短的一只敌方部署中怪物剩余部署时间增加3秒。',
   '① On arrival, every other friendly Orbit card pulses at once. ② On pulse: the deploying enemy monster with the least time left gains 3s.'],
  eccentricring: ['偏心环', 'Eccentric Ring', 2, null, 0,
   '①倒计时结束时可发动，选择一张己方轨期牌，使其立即巡轨，并从此时重新计算轨期。此牌名的①效果每回合一次。',
   '① On completion, you may choose a friendly Orbit card. It pulses at once and its orbit restarts from now. Once per turn per name.'],
  stalledastrolabe: ['停摆星盘', 'Stalled Astrolabe', 3, null, 0,
   '①倒计时结束时，选择一只敌方已登场怪物，其攻击间隔增加2秒，直到离场或重新部署。同一目标不能叠加。',
   '① On completion, choose a deployed enemy monster. Its attack interval is 2s longer until it leaves the field or is redeployed. Does not stack.'],
  derail: ['断轨', 'Derail', 3, null, 0,
   '①倒计时结束时，直到敌方下个行动回合结束，敌方定时补牌所需的行动时间从10秒变为15秒。此牌名的①效果每场战斗一次。',
   '① On completion, until the end of the enemy’s next turn, their timed draws need 15s of action time instead of 10s. Once per battle per name.'],
  retrogradecomet: ['逆行彗芒', 'Retrograde Comet', 5, null, 0,
   '①倒计时结束时，选择一只敌方怪物：已登场则造成3点伤害；部署中则使其剩余部署时间增加2秒。②此牌在墓地时，己方轨期牌在敌方回合巡轨后，将此牌除外，使该牌下一次轨期减少2秒。',
   '① On completion, choose an enemy monster: if deployed, deal 3 damage; if deploying, it gains 2s. ② While this is in your graveyard, after a friendly Orbit card pulses on the enemy turn, banish this; that card’s next orbit is 2s shorter.'],
  observatory: ['观星塔', 'Observatory', 8, 18, 6,
   '轨期6，从此牌完成部署后开始计时。①巡轨时，查看己方牌组顶1张；若不是星轨牌，将其置于牌组底。②留场期间，己方轨期怪物登场时，使其首次巡轨提前2秒。',
   'Orbit 6, counted from when this finishes deploying. ① On pulse: look at the top card of your deck; if it is not a Star Orbit card, put it on the bottom. ② While in play, friendly Orbit monsters make their first pulse 2s earlier.'],
  aphelion: ['远日点', 'Aphelion', 4, null, 0,
   '①倒计时结束时可发动，选择一张己方轨期牌，其下次巡轨推迟4秒，该次巡轨效果结算两次。',
   '① On completion, you may choose a friendly Orbit card. Its next pulse is 4s later and resolves its effect twice.'],
  dephase: ['失相', 'Dephase', 2, null, 0,
   '①入场时，选择一只敌方已登场怪物：若其在攻击冷却中，冷却增加2秒；若其有攻击预告，预告增加1秒。此牌名的①效果每回合一次。',
   '① When played, choose a deployed enemy monster: if its attack is recharging, add 2s; if it is winding up an attack, add 1s. Once per turn per name.'],
  orbitaltide: ['轨道潮汐', 'Orbital Tide', 6, 20, 0,
   '①留场期间，己方轨期牌在敌方回合巡轨时，敌方当前回合剩余时间减少1秒，每个敌方回合最多3次。',
   '① While in play, when a friendly Orbit card pulses on the enemy turn, the enemy’s current turn loses 1s, up to 3 times per enemy turn.'],
  fixedchart: ['锚定星图', 'Fixed Star Chart', 3, null, 0,
   '①倒计时结束时，选择一只己方轨期怪物。本场战斗中，它下一次因敌方效果回手或重新部署时，再次登场后保留原相位。',
   '① On completion, choose a friendly Orbit monster. This battle, the next time an enemy effect returns or redeploys it, it keeps its pulse phase when it arrives again.'],
  fallingstar: ['坠星', 'Falling Star', 10, null, 0,
   '①倒计时结束时，对敌方角色造成X点伤害，X为从上一个己方回合开始到现在，己方巡轨的次数。',
   '① On completion, deal X damage to the enemy hero, where X is the number of friendly pulses since the start of your previous turn.']
 };
 const lore = {
  orbitapprentice: '先学会等，再学会算。',
  orbitwatch: '钟不催人，只在该响的时候响。',
  offsetbeacon: '两束光走了不同的路，却约在同一刻抵达。',
  conjunctionofficer: '她只记录重合的那一瞬。',
  longcyclecolossus: '它转得很慢，所以每一次都不会落空。',
  orbitscribe: '轨迹写下来，才能被下一个人接住。',
  companionstar: '它没有自己的光，只陪着另一颗走。',
  perihelionsentry: '离得最近的时候，也是挡得最准的时候。',
  ephemeriskeeper: '每一次经过，都记成一个刻度。',
  armillary: '所有的环同时转动时，天穹才算对准。',
  eccentricring: '偏一点，就能提前抵达。',
  stalledastrolabe: '指针停住，时间并没有停。',
  derail: '把对方的下一步，推远半拍。',
  retrogradecomet: '逆着走的光，会把路程还给同伴。',
  observatory: '塔顶的人不看今晚，只看下一轮。',
  aphelion: '走得最远的那次，带回的也最多。',
  dephase: '错开一拍，对方的刀就落在空处。',
  orbitaltide: '潮水不急，只是一点点收走对岸。',
  fixedchart: '图钉钉住的不是星，是你和星之间的约定。',
  fallingstar: '每一圈都记着账，最后一次结清。'
 };
 for (const [key, [zh, en, deploy, shape, orbit, cn, eng]] of Object.entries(specs)) {
  const name = tr(zh, en), unit = Array.isArray(shape), persistent = typeof shape === 'number';
  const head = orbit && key !== 'observatory' ? remind(orbit) : '';
  const lead = persistent ? tr('持续魔法，持续' + shape + '秒。', 'Persistent spell, ' + shape + 's. ') : '';
  cards[key] = {
   name, short: name, faction: FACTION, deploy, lore: lore[key],
   text: lead + head + tr(cn, eng),
   kind: unit ? 'unit' : 'spell',
   ...(orbit ? { orbit } : {}),
   ...(unit ? { atk: shape[0], hp: shape[1] } : { spellType: persistent ? 'persistent' : 'instant', ...(persistent ? { duration: shape } : {}) })
  };
  deckCounts[key] = 0;
 }
 const KEYS = Object.keys(specs);
 const INSTANT = new Set(['eccentricring', 'stalledastrolabe', 'derail', 'retrogradecomet', 'aphelion', 'dephase', 'fixedchart', 'fallingstar']);
 // Pulse value used by the AI when it has to pick which Orbit card to accelerate or double.
 const PULSE_VALUE = { longcyclecolossus: 9, orbitwatch: 7, armillary: 6, perihelionsentry: 4, orbitapprentice: 4, offsetbeacon: 3, observatory: 2, companionstar: 1 };

 const board = (g, o) => g.p[o].board;
 const onBoard = (g, u) => !!u && g.locate(u.id)?.zone === 'board';
 const period = (g, u) => u?.orbitPeriod ?? g.c.cards[u?.key]?.orbit ?? 0;
 const hasOrbit = (g, u) => period(g, u) > 0;
 const live = (g, u) => onBoard(g, u) && u.state === 'ready' && (u.kind !== 'unit' || u.hp > 0);
 const orbiting = (g, o) => board(g, o).filter(u => u && live(g, u) && hasOrbit(g, u) && Number.isFinite(u.orbitAt));
 const deployedUnits = (g, o) => board(g, o).filter(u => g.isDeployedMonster(u) && onBoard(g, u));
 const deploying = (g, o) => board(g, o).filter(u => u?.state === 'deploying');
 const isOrbitCard = key => cards[key]?.faction === FACTION;
 const enemyTurn = (g, o) => g.active !== o;
 const label = (g, u) => {
  const d = g.c.cards[u.key];
  const next = Number.isFinite(u.orbitAt) ? ' · ' + tr('巡轨 ', 'pulse ') + Math.max(0, u.orbitAt - g.now).toFixed(1) + 's' : '';
  const time = u.state === 'deploying' ? ' · ' + tr('部署 ', 'deploying ') + Math.max(0, u.readyAt - g.now).toFixed(1) + 's' : '';
  return d.short + ' #' + u.id + next + time;
 };
 const opts = (g, list) => list.map(u => ({ value: u.id, label: label(g, u) }));
 const ledger = (g, o) => {
  g.orbitLedger ??= {};
  return (g.orbitLedger[g.turn] ??= [0, 0]);
 };

 // ---------- Pulses ----------
 function startOrbit(g, u) {
  const n = period(g, u);
  if (!n) return;
  let at = g.now + n;
  if (Number.isFinite(u.orbitSaved)) { at = g.now + u.orbitSaved; delete u.orbitSaved; }
  else if (u.kind === 'unit') {
   const towers = board(g, u.owner).filter(x => x?.key === 'observatory' && live(g, x)).length;
   at = Math.max(g.now + .05, at - 2 * towers);
  }
  u.orbitAt = +at.toFixed(6);
  delete u.orbitDouble;
 }
 function stopOrbit(u) {
  delete u.orbitAt; delete u.orbitDouble; delete u.orbitStall;
 }
 function conjunction(g, u, at) {
  const o = u.owner;
  g.orbitRecent ??= [[], []];
  const recent = g.orbitRecent[o] = g.orbitRecent[o].filter(x => at - x.at <= 1 + EPS && x.at <= at + EPS);
  const hit = recent.some(x => x.id !== u.id && Math.abs(at - x.at) <= 1 + EPS);
  recent.push({ id: u.id, at });
  if (!hit) return;
  g.log(g.p[o].name + tr('合轨', ' conjunction'));
  for (const officer of deployedUnits(g, o).filter(x => x.key === 'conjunctionofficer')) {
   if (officer.orbitConjTurn === g.turn) continue;
   officer.orbitConjTurn = g.turn;
   g.draw(o);
   g.damage(g.p[1 - o], 1);
  }
 }
 function pulseEffect(g, u) {
  const o = u.owner, foe = 1 - o;
  switch (u.key) {
   case 'orbitapprentice':
    if (!enemyTurn(g, o)) {
     const t = deploying(g, o).sort((a, b) => b.readyAt - a.readyAt || a.id - b.id)[0];
     if (t) t.readyAt = Math.max(g.now, t.readyAt - 1);
    } else {
     u.shield = (u.shieldTurn === g.turn ? u.shield || 0 : 0) + 1;
     u.shieldTurn = g.turn;
    }
    break;
   case 'orbitwatch': {
    const t = deployedUnits(g, foe).sort((a, b) => a.hp - b.hp || b.atk - a.atk || a.id - b.id)[0];
    if (t) g.damage(t, 1);
    break;
   }
   case 'offsetbeacon':
    g.p[o].hp = Math.min(g.p[o].maxHp, g.p[o].hp + 1);
    break;
   case 'longcyclecolossus':
    for (const t of deployedUnits(g, foe)) g.damage(t, 1);
    break;
   case 'perihelionsentry': {
    if (!enemyTurn(g, o) || !g.isDeployedMonster(u)) break;
    const a = g.events.filter(e => e.owner === foe && e.target.owner === o && e.target.id === 'hero').sort((x, y) => x.id - y.id)[0];
    if (a) { a.target = g.ref(o, u); g.log(tr('近日点哨兵接下攻击', 'Perihelion Sentry intercepts the attack')); }
    break;
   }
   case 'armillary': {
    const t = deploying(g, foe).filter(x => x.kind === 'unit').sort((a, b) => a.readyAt - b.readyAt || a.id - b.id)[0];
    if (t) t.readyAt += 3;
    break;
   }
   case 'observatory': {
    const deck = g.p[o].deck;
    if (deck.length > 1 && !isOrbitCard(deck[0].key)) deck.push(deck.shift());
    break;
   }
  }
 }
 function pulse(g, u, at) {
  const o = u.owner;
  const times = u.orbitDouble ? 2 : 1;
  delete u.orbitDouble;
  g.log(g.p[o].name + '「' + g.c.cards[u.key].short + '」' + tr('巡轨', ' pulses') + (times > 1 ? ' ×2' : ''));
  if (u.key !== 'companionstar') for (let i = 0; i < times; i++) pulseEffect(g, u);
  ledger(g, o)[o]++;
  conjunction(g, u, at);
  for (const keeper of deployedUnits(g, o).filter(x => x.key === 'ephemeriskeeper')) {
   if ((keeper.orbitStars || 0) >= 4) continue;
   keeper.orbitStars = (keeper.orbitStars || 0) + 1;
   keeper.atk += 1;
  }
  if (enemyTurn(g, o)) {
   const comet = g.p[o].grave.find(x => x.key === 'retrogradecomet');
   if (comet && live(g, u) && Number.isFinite(u.orbitAt)) {
    g.banish(comet);
    u.orbitAt = Math.max(g.now + .05, u.orbitAt - 2);
    g.log(tr('逆行彗芒：下一次轨期减少2秒', 'Retrograde Comet: next orbit 2s shorter'));
   }
   for (const tide of board(g, o).filter(x => x?.key === 'orbitaltide' && live(g, x))) {
    if (tide.orbitTideTurn !== g.turn) { tide.orbitTideTurn = g.turn; tide.orbitTideCount = 0; }
    if (tide.orbitTideCount >= 3) continue;
    tide.orbitTideCount++;
    g.turnEndsAt = Math.max(g.now, g.turnEndsAt - 1);
   }
  }
 }
 // Immediate pulses (偏心环, 天穹仪, 伴星②) never move the regular cycle unless the card says so.
 function pulseNow(g, u) {
  if (!live(g, u) || !hasOrbit(g, u)) return false;
  pulse(g, u, g.now);
  return true;
 }
 function runOrbits(g) {
  if (g.orbitBusy || g.ended || g.confirmingTriggers) return false;
  g.orbitBusy = true;
  let fired = false;
  try {
   for (let guard = 0; guard < 200 && !g.ended; guard++) {
    const queued = (g.orbitQueue ||= []).shift();
    if (queued !== undefined) {
     const u = g.sourceOnField(queued);
     if (u && pulseNow(g, u)) fired = true;
     continue;
    }
    const due = [0, 1].flatMap(o => orbiting(g, o)).filter(u => u.orbitAt <= g.now + EPS)
     .sort((a, b) => a.orbitAt - b.orbitAt || Number(b.owner === g.active) - Number(a.owner === g.active) || a.id - b.id);
    const u = due[0];
    if (!u) break;
    const at = u.orbitAt;
    u.orbitAt = +(at + period(g, u)).toFixed(6);
    pulse(g, u, at);
    fired = true;
   }
  } finally { g.orbitBusy = false; }
  if (fired) { g.clean(); g.finish(false); }
  return fired;
 }

 // ---------- Who caused a return or redeploy (for 锚定星图) ----------
 function acting(g, owner, run) {
  const prev = g.orbitActor;
  g.orbitActor = owner;
  try { return run(); } finally { g.orbitActor = prev; }
 }
 const enemyCaused = (g, u) => (g.orbitActor ?? g.active) !== u.owner;
 const anchoredRemaining = (g, u) => u?.orbitAnchor && onBoard(g, u) && Number.isFinite(u.orbitAt) && enemyCaused(g, u)
  ? Math.max(.05, u.orbitAt - g.now) : null;

 // ---------- Choices ----------
 const CHOICES = {
  orbitBeacon: { optional: true, options: (g, c, u) => orbiting(g, u.owner).filter(x => x.id !== u.id && !(x.key === 'companionstar' && x.orbitPartner === u.id)),
   apply: (g, c, u, t) => { if (Number.isFinite(u.orbitAt)) t.orbitAt = u.orbitAt; } },
  orbitScribe: { optional: true, options: (g, c, u) => g.p[u.owner].deck.filter(x => x.kind === 'spell' && isOrbitCard(x.key)),
   apply: (g, c, u, t) => g.search(u.owner, t.key, g.c.cards[u.key].short, t.id) },
  orbitCompanion: { optional: true, options: (g, c, u) => orbiting(g, u.owner).filter(x => x.id !== u.id),
   apply: (g, c, u, t) => { u.orbitPeriod = period(g, t); u.orbitAt = t.orbitAt; u.orbitPartner = t.id; } },
  orbitRing: { optional: true, options: (g, c, u) => orbiting(g, u.owner),
   apply: (g, c, u, t) => { g.spend(u, 1, 'name'); pulseNow(g, t); if (live(g, t)) t.orbitAt = +(g.now + period(g, t)).toFixed(6); } },
  orbitAstrolabe: { options: (g, c, u) => deployedUnits(g, 1 - u.owner).filter(x => !x.orbitStall),
   apply: (g, c, u, t) => {
    t.orbitStall = true;
    if (Number.isFinite(t.rechargeAt) && t.rechargeAt > g.now) t.rechargeAt += 2;
   } },
  orbitComet: { options: (g, c, u) => board(g, 1 - u.owner).filter(x => x?.kind === 'unit' && (g.isDeployedMonster(x) || x.state === 'deploying')),
   apply: (g, c, u, t) => { if (t.state === 'deploying') t.readyAt += 2; else g.damage(t, 3); } },
  orbitAphelion: { optional: true, options: (g, c, u) => orbiting(g, u.owner),
   apply: (g, c, u, t) => { t.orbitAt += 4; t.orbitDouble = true; } },
  orbitDephase: { options: (g, c, u) => deployedUnits(g, 1 - u.owner),
   apply: (g, c, u, t) => {
    if (t.charges === 0 && Number.isFinite(t.rechargeAt) && t.rechargeAt > g.now) t.rechargeAt += 2;
    for (const e of g.events.filter(e => e.source.id === t.id && e.source.owner === t.owner)) e.at += 1;
   } },
  orbitChart: { options: (g, c, u) => deployedUnits(g, u.owner).filter(x => hasOrbit(g, x)),
   apply: (g, c, u, t) => { t.orbitAnchor = true; } }
 };
 const isOrbitChoice = c => !!(c && CHOICES[c.code] && c.data?.orbit);
 const sourceOf = (g, c) => g.locate(c.sourceId)?.u || (g.p[c.owner].resolvingSpells || []).find(x => x.id === c.sourceId);
 function sourceValid(g, c, u) {
  if (!u) return false;
  if (c.code === 'orbitDephase') return onBoard(g, u);
  if (INSTANT.has(u.key)) return u.state === 'resolving';
  return live(g, u);
 }
 function orbitOptions(g, c) {
  const u = sourceOf(g, c);
  if (!sourceValid(g, c, u)) return [];
  return opts(g, CHOICES[c.code].options(g, c, u));
 }
 function offer(g, u, code) {
  const c = g.offer(u, code);
  c.data = { orbit: true, ...(CHOICES[code].optional ? {} : { required: true }) };
  if (!orbitOptions(g, c).length) { g.choices = g.choices.filter(x => x !== c); return null; }
  return c;
 }
 const findTarget = (g, c, u, value) => CHOICES[c.code].options(g, c, u).find(x => x.id === value);
 function finishSource(g, u) {
  if (u && INSTANT.has(u.key) && u.state === 'resolving') g.sendGrave(u);
 }

 // AI and fallback picks for each choice.
 function aiPick(g, c, u) {
  const list = CHOICES[c.code].options(g, c, u);
  if (!list.length) return null;
  const o = u.owner;
  const best = score => [...list].sort((a, b) => score(b) - score(a) || a.id - b.id)[0];
  switch (c.code) {
   case 'orbitBeacon': case 'orbitCompanion': case 'orbitAphelion':
    return best(x => PULSE_VALUE[x.key] || 1);
   case 'orbitRing': return best(x => (PULSE_VALUE[x.key] || 1) + Math.min(6, x.orbitAt - g.now));
   case 'orbitScribe': {
    const count = (g.orbitLedger?.[g.turn]?.[o] || 0) + (g.orbitLedger?.[g.turn - 1]?.[o] || 0);
    const want = { fallingstar: count >= 4 ? 9 : 3, eccentricring: 6, orbitaltide: 5, aphelion: 4, dephase: 4, retrogradecomet: 5, stalledastrolabe: 4, observatory: 3, fixedchart: 2, derail: 3 };
    return best(x => want[x.key] || 1);
   }
   case 'orbitAstrolabe': case 'orbitDephase':
    return best(x => x.atk * 2 + (g.events.some(e => e.source.id === x.id) ? 4 : 0));
   case 'orbitComet':
    return best(x => g.isDeployedMonster(x) ? (x.hp <= 3 ? 10 + x.atk : x.atk) : 5 - Math.max(0, x.readyAt - g.now) * .2);
   case 'orbitChart': return best(x => period(g, x) + (PULSE_VALUE[x.key] || 0));
  }
  return list[0];
 }

 const baseChoiceOptions = p.choiceOptions;
 p.choiceOptions = function (c) {
  if (isOrbitChoice(c)) return orbitOptions(this, c);
  return baseChoiceOptions.call(this, c);
 };
 const baseChoose = p.choose;
 p.choose = function (o, id, value) {
  const c = this.choices.find(x => x.id === id && x.owner === o);
  if (!isOrbitChoice(c)) return acting(this, o, () => baseChoose.call(this, o, id, value));
  if (!this.running || this.ended) return false;
  const u = sourceOf(this, c);
  if (!sourceValid(this, c, u)) return false;
  const t = findTarget(this, c, u, value);
  if (!t) return false;
  this.choices = this.choices.filter(x => x.id !== c.id);
  acting(this, o, () => CHOICES[c.code].apply(this, c, u, t));
  finishSource(this, u);
  this.drain();
  return true;
 };
 const baseSkip = p.skip;
 p.skip = function (o, id) {
  const c = this.choices.find(x => x.id === id && x.owner === o);
  if (!isOrbitChoice(c)) return baseSkip.call(this, o, id);
  this.choices = this.choices.filter(x => x.id !== c.id);
  const u = sourceOf(this, c);
  if (sourceValid(this, c, u) && !CHOICES[c.code].optional) {
   const t = aiPick(this, c, u);
   if (t) acting(this, o, () => CHOICES[c.code].apply(this, c, u, t));
  }
  finishSource(this, u);
  this.drain();
  return true;
 };

 // ---------- Arrival, resolution and leaving ----------
 const baseResolve = p.resolve;
 p.resolve = function (u) {
  if (!u || u.durationTick || !specs[u.key]) return baseResolve.call(this, u);
  const o = u.owner;
  if (INSTANT.has(u.key) && u.state === 'deploying') {
   if (this.locate(u.id)?.zone === 'coveredSpells') {
    this.detach(u);
    (this.p[o].resolvingSpells ??= []).push(u);
   }
   u.state = 'resolving';
   let pending = null;
   switch (u.key) {
    case 'eccentricring': if (this.canUse(u, 1, 'name')) pending = offer(this, u, 'orbitRing'); break;
    case 'stalledastrolabe': pending = offer(this, u, 'orbitAstrolabe'); break;
    case 'retrogradecomet': pending = offer(this, u, 'orbitComet'); break;
    case 'aphelion': pending = offer(this, u, 'orbitAphelion'); break;
    case 'fixedchart': pending = offer(this, u, 'orbitChart'); break;
    case 'derail': {
     this.orbitDerailUsed ??= [false, false];
     if (!this.orbitDerailUsed[o]) {
      this.orbitDerailUsed[o] = true;
      const foe = 1 - o;
      (this.orbitDerail ??= [null, null])[foe] = { until: this.turn + (this.active === o ? 1 : 2), extra: true };
      this.p[foe].nextDraw += 5;
      this.log(tr('断轨：敌方定时补牌放慢到15秒', 'Derail: enemy timed draws slow to 15s'));
     }
     break;
    }
    case 'fallingstar': {
     const span = this.active === o ? 2 : 1;
     let x = 0;
     for (let t = this.turn - span; t <= this.turn; t++) x += this.orbitLedger?.[t]?.[o] || 0;
     this.log(tr('坠星：X = ', 'Falling Star: X = ') + x);
     if (x > 0) this.damage(this.p[1 - o], x);
     break;
    }
   }
   if (!pending) this.sendGrave(u);
   return;
  }
  const wasDeploying = u.state === 'deploying';
  const out = baseResolve.call(this, u);
  if (!wasDeploying || u.state !== 'ready' || !onBoard(this, u)) return out;
  u.orbitStars = 0;
  startOrbit(this, u);
  if (u.kind === 'unit') {
   if (u.key === 'offsetbeacon') offer(this, u, 'orbitBeacon');
   if (u.key === 'companionstar') offer(this, u, 'orbitCompanion');
   if (u.key === 'orbitscribe' && this.canUse(u, 1, 'name')) {
    if (offer(this, u, 'orbitScribe')) this.spend(u, 1, 'name');
   }
   if (u.key === 'armillary') {
    for (const other of orbiting(this, o).filter(x => x.id !== u.id)) (this.orbitQueue ||= []).push(other.id);
   }
  }
  return out;
 };

 const baseDetach = p.detach;
 p.detach = function (u, ...args) {
  const wasBoard = onBoard(this, u);
  const out = baseDetach.call(this, u, ...args);
  if (wasBoard) {
   if (u.key === 'companionstar' && u.orbitPartner != null) (this.orbitQueue ||= []).push(u.orbitPartner);
   stopOrbit(u);
   delete u.orbitPartner; delete u.orbitPeriod; delete u.orbitConjTurn;
   if (u.orbitStars) { u.atk = Math.max(0, u.atk - u.orbitStars); u.orbitStars = 0; }
  }
  return out;
 };
 const baseBounce = p.bounce;
 p.bounce = function (u, ...args) {
  const keep = anchoredRemaining(this, u);
  const out = baseBounce.call(this, u, ...args);
  if (out && keep != null) { u.orbitSaved = keep; u.orbitAnchor = false; }
  return out;
 };
 const baseRedeploy = p.redeploy;
 if (baseRedeploy) p.redeploy = function (u, ...args) {
  const keep = anchoredRemaining(this, u);
  const out = baseRedeploy.call(this, u, ...args);
  if (out) {
   stopOrbit(u);
   if (keep != null) { u.orbitSaved = keep; u.orbitAnchor = false; }
  }
  return out;
 };

 const basePlay = p.play;
 p.play = function (o, id, ...args) {
  const out = acting(this, o, () => basePlay.call(this, o, id, ...args));
  if (out) {
   const u = this.p[o].board.find(x => x?.id === id);
   if (u?.key === 'dephase' && this.canUse(u, 1, 'name') && offer(this, u, 'orbitDephase')) this.spend(u, 1, 'name');
  }
  return out;
 };
 const baseResolveEffect = p.resolveEffect;
 p.resolveEffect = function (e) { return acting(this, e?.owner, () => baseResolveEffect.call(this, e)); };

 const baseAttackInterval = p.attackInterval;
 p.attackInterval = function (u) {
  const base = baseAttackInterval ? baseAttackInterval.call(this, u) : this.c.attackCooldown;
  return base + (u?.orbitStall ? 2 : 0);
 };

 const baseDrain = p.drain;
 p.drain = function (...args) {
  const out = baseDrain.apply(this, args);
  for (let i = 0; i < 20 && runOrbits(this); i++) baseDrain.apply(this, args);
  return out;
 };
 const baseClean = p.clean;
 p.clean = function (...args) {
  const out = baseClean.apply(this, args);
  if (this.orbitCleaning) return out;
  this.orbitCleaning = true;
  try {
   // A resolving Star Orbit spell whose choice expired or was cleared at turn end resolves on its default target.
   for (const pl of this.p) for (const u of [...pl.board.filter(Boolean), ...(pl.resolvingSpells || [])]) {
    if (!INSTANT.has(u.key) || u.state !== 'resolving' || this.choices.some(c => c.sourceId === u.id)) continue;
    const code = { stalledastrolabe: 'orbitAstrolabe', retrogradecomet: 'orbitComet', fixedchart: 'orbitChart' }[u.key];
    if (code) {
     const c = { code, owner: u.owner, sourceId: u.id, data: { orbit: true } };
     const t = aiPick(this, c, u);
     if (t) acting(this, u.owner, () => CHOICES[code].apply(this, c, u, t));
    }
    this.sendGrave(u);
   }
  } finally { this.orbitCleaning = false; }
  if ((this.orbitQueue || []).length && !this.orbitBusy) runOrbits(this);
  return out;
 };

 const baseDrawScheduled = p.drawSelectedScheduled;
 if (baseDrawScheduled) p.drawSelectedScheduled = function (o, ...args) {
  const out = baseDrawScheduled.call(this, o, ...args);
  const slow = this.orbitDerail?.[o];
  if (slow && this.turn <= slow.until) this.p[o].nextDraw += 5;
  return out;
 };
 const baseEndTurn = p.endTurn;
 p.endTurn = function (...args) {
  for (const o of [0, 1]) {
   const slow = this.orbitDerail?.[o];
   if (slow && this.turn >= slow.until) {
    // Restore the normal interval for the draw that was already pushed back.
    if (slow.extra) this.p[o].nextDraw = Math.max(this.now, this.p[o].nextDraw - 5);
    this.orbitDerail[o] = null;
   }
  }
  const out = baseEndTurn.apply(this, args);
  if (this.orbitLedger) for (const t of Object.keys(this.orbitLedger)) if (+t < this.turn - 3) delete this.orbitLedger[t];
  return out;
 };

 // ---------- Abilities: 星历编纂官② ----------
 const baseCanAbility = p.canAbility;
 p.canAbility = function (u, n) {
  if (u?.key === 'ephemeriskeeper' && n === 2) {
   return u.owner === this.active && this.running && this.isDeployedMonster(u) && onBoard(this, u) && (u.orbitStars || 0) >= 3 &&
    u.orbitAbilityTurn !== this.turn && deploying(this, u.owner).some(x => x.readyAt > this.now + EPS);
  }
  return baseCanAbility.call(this, u, n);
 };
 const baseAbilityTargets = p.abilityTargets;
 p.abilityTargets = function (u, n) {
  if (u?.key === 'ephemeriskeeper' && n === 2) return deploying(this, u.owner).filter(x => x.readyAt > this.now + EPS);
  return baseAbilityTargets.call(this, u, n);
 };
 const baseUseAbility = p.useAbility;
 p.useAbility = function (o, id, n, targetId, ...rest) {
  const u = this.sourceOnField(id);
  if (u?.key === 'ephemeriskeeper' && n === 2) {
   if (u.owner !== o || !this.canAbility(u, 2)) return false;
   const t = this.abilityTargets(u, 2).find(x => x.id === targetId);
   if (!t) return false;
   u.orbitAbilityTurn = this.turn;
   u.orbitStars -= 3;
   u.atk = Math.max(0, u.atk - 3);
   t.readyAt = Math.max(this.now, t.readyAt - 3);
   this.drain();
   return true;
  }
  return acting(this, o, () => baseUseAbility.call(this, o, id, n, targetId, ...rest));
 };

 // ---------- AI ----------
 const baseAiPlan = p.aiPlan;
 p.aiPlan = function (o, key) {
  if (!specs[key]) return baseAiPlan.call(this, o, key);
  const d = this.c.cards[key], foe = 1 - o;
  const gap = this.turnEndsAt - this.now - d.deploy * this.c.deployScale;
  if (gap < 0 || !board(this, o).some(x => !x)) return { score: -100 };
  const mine = orbiting(this, o), enemies = deployedUnits(this, foe);
  if (d.kind === 'unit') {
   let score = 7 + d.atk * .6 + d.hp * .3 + (d.orbit ? 2 : 0);
   if (key === 'armillary') score += mine.length * 2;
   if (key === 'conjunctionofficer') score += mine.length >= 2 ? 3 : -2;
   if (key === 'ephemeriskeeper') score += mine.length;
   if (key === 'companionstar') score += mine.length ? 2 : -3;
   if (key === 'offsetbeacon') score += mine.length ? 1 : 0;
   if (key === 'orbitscribe') score += this.p[o].deck.some(x => x.kind === 'spell' && isOrbitCard(x.key)) ? 2 : -2;
   if (key === 'orbitwatch' || key === 'longcyclecolossus') score += Math.min(3, enemies.length);
   return { score };
  }
  switch (key) {
   case 'eccentricring': return { score: mine.length && this.canUse({ owner: o, key, id: 0 }, 1, 'name') ? 8 : -5 };
   case 'stalledastrolabe': return { score: enemies.some(x => !x.orbitStall) ? 5 + Math.max(...enemies.map(x => x.atk)) : -5 };
   case 'derail': return { score: this.orbitDerailUsed?.[o] ? -5 : 6 };
   case 'retrogradecomet': return { score: board(this, foe).some(x => x?.kind === 'unit') ? 8 : -5 };
   case 'observatory': return { score: 5 + Math.min(3, this.p[o].hand.filter(x => isOrbitCard(x.key) && cards[x.key].kind === 'unit').length) };
   case 'aphelion': return { score: mine.some(x => PULSE_VALUE[x.key] >= 4) ? 6 : -5 };
   case 'dephase': return { score: enemies.length && this.canUse({ owner: o, key, id: 0 }, 1, 'name') ? 6 : -5 };
   case 'orbitaltide': return { score: mine.length ? 7 : 2 };
   case 'fixedchart': return { score: mine.some(x => x.kind === 'unit') ? 4 : -5 };
   case 'fallingstar': {
    let x = 0;
    for (let t = this.turn - 2; t <= this.turn; t++) x += this.orbitLedger?.[t]?.[o] || 0;
    const coming = mine.reduce((n, u) => n + Math.floor(Math.max(0, d.deploy * this.c.deployScale - (u.orbitAt - this.now)) / period(this, u) + (u.orbitAt - this.now <= d.deploy * this.c.deployScale ? 1 : 0)), 0);
    const expected = x + coming;
    return { score: expected >= 3 ? 6 + Math.min(10, expected) : expected ? 2 : -3 };
   }
  }
  return { score: 4 };
 };

 const baseBot = p.bot;
 p.bot = function (o) {
  const runChoices = () => {
   if (!this.running || this.ended) return;
   for (let guard = 0; guard < 12; guard++) {
    const c = this.choices.find(x => isOrbitChoice(x) && x.owner === o);
    if (!c) break;
    const u = sourceOf(this, c);
    const t = sourceValid(this, c, u) ? aiPick(this, c, u) : null;
    if (!t || !this.choose(o, c.id, t.id)) this.skip(o, c.id);
   }
  };
  runChoices();
  const out = baseBot.call(this, o);
  runChoices();
  if (this.running && !this.ended && this.active === o) {
   for (const u of board(this, o).filter(x => x?.key === 'ephemeriskeeper' && this.canAbility(x, 2))) {
    const list = this.abilityTargets(u, 2);
    const risky = list.filter(x => x.readyAt > this.turnEndsAt - EPS);
    const t = (risky.length ? risky : list).sort((a, b) => b.readyAt - a.readyAt)[0];
    if (t && (risky.length || u.orbitStars >= 4)) this.useAbility(o, u.id, 2, t.id);
   }
  }
  return out;
 };
}

installOrbitCards(Game,CARDS,false,DECK_COUNTS);
function installTideCards(Game, cards, english, deckCounts) {
 'use strict';
 const p = Game.prototype;
 const tr = (zh, en) => english ? en : zh;
 const FACTION = 'tide';
 const EPS = 1e-8;
 const specs = {
  tidepicker: ['拾潮人', 'Tidepicker', 3, [1, 3],
   '①登场时，涨潮：抽一张；落潮：获得1点护盾。此牌名的①效果每回合一次。',
   '① On arrival, flow: draw a card; ebb: gain 1 shield. Once per turn per name.'],
  backtiderule: ['逆流尺', 'Backtide Rule', 2, null,
   '①结算时，涨潮：选择一张己方部署中的牌，其剩余部署−2秒；落潮：选择一只己方已登场怪物，获得2点护盾。此牌名的①效果每回合一次。',
   '① On completion, flow: choose a friendly deploying card; it loses 2s. Ebb: choose an enemy deploying card; it gains 2s. Once per turn per name.'],
  ebbwarden: ['落潮守望', 'Ebb Warden', 6, [2, 5],
   '①登场时，涨潮：使己方下一张从手牌部署的潮位牌部署−2秒，最低1秒；落潮：获得2点护盾。此牌名的①效果每回合一次。',
   '① On arrival, flow: your next Tide card deployed from hand costs 2s less (minimum 1s); ebb: gain 2 shields. Once per turn per name.'],
  flowcall: ['涨潮号', 'Flow Call', 4, null,
   '①结算时，涨潮：从牌组将一张潮位怪物加入手牌；落潮：抽一张。此牌名的①效果每回合一次。',
   '① On completion, flow: add a Tide monster from your deck to hand; ebb: draw a card. Once per turn per name.'],
  tidecut: ['潮线切口', 'Tide Cut', 4, null,
   '①结算时，选择一只敌方已登场怪物；涨潮：造成2点伤害；落潮：造成4点伤害。此牌名的①效果每回合一次。',
   '① On completion, choose a deployed enemy monster; flow: deal 2 damage; ebb: deal 4. Once per turn per name.'],
  doubletide: ['双潮', 'Double Tide', 5, 15,
   '持续魔法，持续15秒。①留场期间，己方回合一次，选择一张己方部署中的潮位牌；它本次结算视为另一种潮位。',
   'Persistent spell, 15s. ① Once on your turn while this is in play, choose a friendly deploying Tide card; its next resolution uses the other phase.'],
  ebbhaul: ['退潮搬运', 'Ebb Haul', 4, null,
   '①结算时，落潮：将一张己方墓地潮位牌加入手牌；涨潮：将一张己方除外潮位牌置于牌组底。此牌名的①效果每回合一次。',
   '① On completion, ebb: add a Tide card from your graveyard to hand; flow: put a banished Tide card on the bottom of your deck. Once per turn per name.'],
  tidemark: ['潮位标记', 'Tide Mark', 3, null,
   '①结算时，选择一只己方已登场怪物；本回合它下次攻击时，涨潮：攻击+2；落潮：攻击预告−0.5秒，最低0.5秒。此牌名的①效果每回合一次。',
   '① On completion, choose a deployed friendly monster. Its next attack this turn: flow: +2 ATK; ebb: −0.5s windup (minimum 0.5s). Once per turn per name.'],
  sunkentider: ['沉潮者', 'Sunken Tider', 7, [3, 6],
   '①登场时，落潮：对敌方角色造成2点伤害；涨潮：获得1点护盾。此牌名的①效果每回合一次。',
   '① On arrival, ebb: deal 2 damage to the enemy hero; flow: gain 1 shield. Once per turn per name.'],
  tidetable: ['潮汐表', 'Tide Table', 4, 12,
   '持续魔法，持续12秒。①留场期间，己方潮位牌判断潮位时，涨潮阈值改为剩余超过10秒。',
   'Persistent spell, 12s. ① While in play, your Tide cards treat more than 10s remaining as flow.'],
  tidewatch: ['观汐学徒', 'Tidewatch Apprentice', 3, [1, 3],
   '①登场时，涨潮：看牌组顶2张，选1张置顶，另1张置底；落潮：抽1张。此牌名的①效果每回合一次。',
   '① On arrival, flow: look at the top 2 cards, put one on top and the other on the bottom; ebb: draw a card. Once per turn per name.'],
  flowrule: ['涨潮尺', 'Flow Rule', 2, null,
   '①结算时，涨潮：选择一张手牌中的潮位怪物，其下一次部署−3秒；落潮：选择一只己方已登场潮位怪物，其攻击+1直到回合结束。此牌名的①效果每回合一次。',
   '① On completion, flow: choose a Tide monster in hand; its next deployment is 3s shorter; ebb: choose a deployed friendly Tide monster; it gains +1 ATK until end of turn. Once per turn per name.'],
  ebbcache: ['落潮匣', 'Ebb Cache', 3, null,
   '①结算时，涨潮：将一张手牌置于牌组底，抽1张；落潮：将一张己方墓地潮位牌加入手牌。此牌名的①效果每回合一次。',
   '① On completion, flow: put a hand card on the bottom of your deck, draw a card; ebb: add a Tide card from your graveyard to hand. Once per turn per name.'],
  tidegate: ['潮门', 'Tide Gate', 4, 12,
   '持续魔法，持续12秒。①结算时确定潮位。留场期间，涨潮：敌方对己方角色的攻击预告+1秒；落潮：己方潮位怪物登场时获得1点护盾。',
   'Persistent spell, 12s. ① Its phase is fixed on completion. While in play, flow: enemy attacks against your hero have +1s windup; ebb: friendly Tide monsters gain 1 shield on arrival.'],
  ebbguard: ['退潮守卫', 'Ebb Guard', 5, [2, 5],
   '①登场时，涨潮：获得1点护盾；落潮：本回合它被攻击时，对攻击者造成1点伤害。此牌名的①效果每回合一次。',
   '① On arrival, flow: gain 1 shield; ebb: this turn, when it is attacked, deal 1 damage to the attacker. Once per turn per name.'],
  fulltidecall: ['满潮号', 'Full Tide Call', 6, [3, 6],
   '①登场时，涨潮：己方所有部署中的潮位牌剩余−2秒；落潮：己方所有已登场潮位怪物攻击+1直到回合结束。此牌名的①效果每回合一次。',
   '① On arrival, flow: all friendly deploying Tide cards lose 2s; ebb: all deployed friendly Tide monsters gain +1 ATK until end of turn. Once per turn per name.'],
  tidecutline: ['潮线切断', 'Tide Cutline', 3, null,
   '①结算时，选择一只敌方已登场怪物；涨潮：其下次攻击预告+3秒；落潮：其下次攻击预告+2秒。若敌方没有已登场怪物，改为使己方下一张从手牌部署的潮位牌部署−2秒。此牌名的①效果每回合一次。',
   '① On completion, flow: choose an enemy deploying card; it gains 3s; ebb: choose a deployed enemy monster; its next attack windup gains 2s. Once per turn per name.'],
  dualtidemark: ['双相潮标', 'Dual Tide Mark', 4, null,
   '①结算时，选择一只己方已登场怪物；涨潮：它下次攻击+2；落潮：它下次攻击的预告−0.5秒，且命中后抽1张。此牌名的①效果每回合一次。',
   '① On completion, choose a deployed friendly monster; flow: its next attack gains +2 ATK; ebb: its next attack windup is 0.5s shorter and it draws a card if it hits. Once per turn per name.'],
  undertowdiver: ['潮下潜者', 'Undertow Diver', 5, [2, 4],
   '①登场时，涨潮：将一张己方墓地潮位牌置于牌组顶；落潮：将一张己方除外潮位牌加入手牌。此牌名的①效果每回合一次。',
   '① On arrival, flow: put a Tide card from your graveyard on top of your deck; ebb: add a banished Tide card to hand. Once per turn per name.'],
  tidecolossus: ['涨落巨像', 'Tide Colossus', 8, [4, 7],
   '①登场时，涨潮：获得2点护盾；落潮：对敌方角色造成2点伤害。此牌名的①效果每回合一次。',
   '① On arrival, flow: gain 2 shields; ebb: deal 2 damage to the enemy hero. Once per turn per name.'],
  fulltideverdict: ['满潮裁决', 'Full Tide Verdict', 5, null,
   '①结算时，落潮：本回合每有一张己方潮位牌在落潮结算，对敌方角色造成2点伤害；涨潮：选择一只己方已登场怪物，本回合每有一张己方潮位牌在涨潮结算，其攻击+2，直到回合结束。计入此次结算。此牌名的①效果每场战斗一次。',
   '① On completion, ebb: deal 2 damage to the enemy hero for each friendly Tide card that has resolved in ebb this turn. Flow: choose a deployed friendly monster. It gains 2 ATK until the turn ends for each friendly Tide card that has resolved in flow this turn. Include this resolution. Once per battle per name.'],
  tidescribe: ['抄潮录事', 'Tide Scribe', 4, [3, 5],
   '①登场时，从牌组将一张潮位魔法加入手牌。此牌名的①效果每回合一次。',
   '① On arrival, add a Tide spell from your deck to hand. Once per turn per name.'],
  flowchronicle: ['涨潮编年录', 'Flow Chronicle', 3, 40,
   '①留场期间，己方其他潮位牌每在涨潮结算一次，抽1张。此效果每回合最多抽2张。',
   '① While in play, whenever another friendly Tide card resolves in flow, draw a card (at most 2 per turn).'],
  ebbreaper: ['落潮收割者', 'Ebb Reaper', 6, [3, 6],
   '①在场期间，己方潮位牌每在落潮结算一次（包括此牌），对敌方角色造成1点伤害，此牌攻击+1直到回合结束。',
   '① While deployed, whenever a friendly Tide card resolves in ebb (including this), deal 1 damage to the enemy hero and this gains +1 ATK until end of turn.'],
  tidechorus: ['潮信齐鸣', 'Tide Chorus', 3, null,
   '①结算时，己方所有部署中的潮位牌剩余部署时间减至至多1秒。此牌名的①效果每回合一次。',
   '① On completion, every friendly deploying Tide card has at most 1s remaining. Once per turn per name.'],
  tideoath: ['潮岸守誓者', 'Tideshore Oathkeeper', 6, [2, 7],
   '①登场时，落潮：获得2点护盾。②从场上进入墓地时，直到己方下回合开始，己方角色受到的伤害为0。此牌名的②效果每回合一次。',
   '① On arrival, ebb: gain 2 shields. ② When this goes from the field to the graveyard, your hero takes no damage until your next turn starts. ② once per turn per name.']
 };
 const lore = {
  tidepicker: '潮水退下时，最先露出来的是还能用的东西。',
  backtiderule: '顺流和逆流，量的都是同一把尺。',
  ebbwarden: '落潮不是退让，是把防线留在原地。',
  flowcall: '涨潮时喊一声，整条线都会应。',
  tidecut: '早切口浅，晚切口深。',
  doubletide: '两次潮汐之间，她替你做一次选择。',
  ebbhaul: '退潮把东西留在岸上，也把东西带走。',
  tidemark: '标记不是终点，是下一次涨落的约定。',
  sunkentider: '沉下去的人，最后才浮上来。',
  tidetable: '表上写的不是时间，是下一次机会。',
  tidewatch: '先看清水位，再决定伸不伸手。',
  flowrule: '尺子量的是潮，不是人。',
  ebbcache: '退潮时藏起来的东西，涨潮时还在。',
  tidegate: '门开在潮位合适的那一侧。',
  ebbguard: '退到线后的人，才看得见谁追上来。',
  fulltidecall: '满潮时，整条防线一起向前。',
  tidecutline: '切断的不是线，是对面抵达的时点。',
  dualtidemark: '同一道标记，涨潮看伤害，落潮看时机。',
  undertowdiver: '水面之下，另一条路还在。',
  tidecolossus: '它只在潮水最高或最低时起身。',
  fulltideverdict: '所有落潮都记在账上，最后一次结清。',
  tidescribe: '她抄下的不是潮汐，是下一次该出手的那一页。',
  flowchronicle: '每一次涨潮，都在册子上多添一行。',
  ebbreaper: '退下去的每一道浪，都替它磨一次刀。',
  tidechorus: '岸上的钟一齐响起，所有人同时松开缆绳。',
  tideoath: '它倒下的地方，潮水替它守到天亮。'
 };
 for (const [key, [zh, en, deploy, shape, cn, eng]] of Object.entries(specs)) {
  const name = tr(zh, en), unit = Array.isArray(shape), persistent = typeof shape === 'number';
  cards[key] = {
   name, short: name, faction: FACTION, deploy, lore: lore[key],
   text: (persistent ? tr('持续魔法，持续' + shape + '秒。', 'Persistent spell, ' + shape + 's. ') : '') + tr(cn, eng),
   kind: unit ? 'unit' : 'spell',
   ...(unit ? { atk: shape[0], hp: shape[1] } : { spellType: persistent ? 'persistent' : 'instant', ...(persistent ? { duration: shape } : {}) })
  };
  deckCounts[key] = 0;
 }
 const KEYS = Object.keys(specs);
 const INSTANT = new Set(['backtiderule', 'flowcall', 'tidecut', 'ebbhaul', 'tidemark', 'flowrule', 'ebbcache', 'tidecutline', 'dualtidemark', 'fulltideverdict', 'tidechorus']);
 const REPEATABLE = new Set(['tidegate', 'doubletide', 'tidetable', 'flowchronicle']);
 const board = (g, o) => g.p[o].board;
 const onBoard = (g, u) => !!u && g.locate(u.id)?.zone === 'board';
 const live = (g, u) => onBoard(g, u) && u.state === 'ready' && (u.kind !== 'unit' || u.hp > 0);
 const deployed = (g, o) => board(g, o).filter(u => g.isDeployedMonster(u) && onBoard(g, u));
 const deploying = (g, o) => board(g, o).filter(u => u?.state === 'deploying');
 const isTide = (g, u) => !!u && g.c.cards[u.key]?.faction === FACTION;
 const tideCards = (g, o, zone) => g.p[o][zone].filter(x => isTide(g, x));
 const exiledTide = (g, o) => g.exiled.filter(x => x.owner === o && g.c.cards[x.key]?.faction === FACTION);
 const opts = (g, list) => list.map(u => ({ value: u.id, label: g.c.cards[u.key].short + ' #' + u.id }));
 const threshold = (g, o) => board(g, o).some(x => x?.key === 'tidetable' && live(g, x)) ? 10 : 15;
 function phase(g, u) {
  if (!u || g.active !== u.owner) return null;
  const p = g.turnEndsAt - g.now > threshold(g, u.owner) + EPS ? 'flow' : 'ebb';
  if (u.tideFlip) { u.tideFlip = false; return p === 'flow' ? 'ebb' : 'flow'; }
  return p;
 }
 function markTide(g, u, mode) {
  const field = mode === 'ebb' ? 'tideEbb' : 'tideFlow';
  g[field] ??= {};
  const row = (g[field][g.turn] ??= [0, 0]);
  row[u.owner]++;
  tideEngines(g, u, mode);
 }
 function tideEngines(g, u, mode) {
  const o = u.owner;
  if (mode === 'flow') {
   for (const x of board(g, o)) {
    if (x?.key !== 'flowchronicle' || x === u || !live(g, x)) continue;
    g.tideChronicle ??= {};
    const row = (g.tideChronicle[g.turn] ??= [0, 0]);
    if (row[o] >= 2) break;
    row[o]++; g.draw(o);
   }
  } else {
   for (const x of deployed(g, o)) if (x.key === 'ebbreaper') { g.damage(g.p[1 - o], 1); buffAtk(g, x, 1); }
  }
 }
 function once(g, u) {
  if (!g.canUse(u, 1, 'name')) return false;
  g.spend(u, 1, 'name');
  return true;
 }
 function addShield(g, u, n) {
  u.shield = (u.shieldTurn === g.turn ? u.shield || 0 : 0) + n;
  u.shieldTurn = g.turn;
 }
 function buffAtk(g, u, n) {
  u.atk += n;
  u.tideAtkBuff = (u.tideAtkBuff || 0) + n;
 }
 function moveToHand(g, u) {
  const o = u.owner, p = g.p[o];
  for (const zone of ['board', 'grave', 'deck']) {
   const i = p[zone].indexOf(u);
   if (i >= 0) p[zone].splice(i, 1);
  }
  const xi = g.exiled.indexOf(u);
  if (xi >= 0) g.exiled.splice(xi, 1);
  u.state = 'hand';
  p.hand.push(u);
 }
 function exiledToHand(g, u) {
  const o = u.owner, i = g.exiled.indexOf(u);
  if (i < 0) return;
  g.exiled.splice(i, 1);
  const nu = g.card(o, u.key);
  nu.state = 'hand';
  g.p[o].hand.push(nu);
 }
 function exiledToDeckBottom(g, u) {
  const o = u.owner, i = g.exiled.indexOf(u);
  if (i < 0) return;
  g.exiled.splice(i, 1);
  const nu = g.card(o, u.key);
  nu.state = 'deck';
  g.p[o].deck.push(nu);
 }
 function handToBottom(g, u, draw) {
  const o = u.owner, p = g.p[o], i = p.hand.indexOf(u);
  if (i < 0) return;
  p.hand.splice(i, 1);
  u.state = 'deck';
  p.deck.push(u);
  if (draw) g.draw(o);
 }
 function topToBottom(g, u) {
  const o = u.owner, p = g.p[o], i = p.deck.indexOf(u);
  if (i < 0) return;
  p.deck.splice(i, 1);
  p.deck.push(u);
 }

 // ---------- Choices ----------
 const CHOICES = {
  tideTop: {
   options: (g, c, u) => g.p[u.owner].deck.slice(0, 2),
   apply: (g, c, u, t) => {
    const p = g.p[u.owner], i = p.deck.indexOf(t);
    if (i < 0) return;
    const other = p.deck.find(x => x !== t && p.deck.indexOf(x) < 2);
    if (other) topToBottom(g, other);
    p.deck.splice(p.deck.indexOf(t), 1);
    p.deck.unshift(t);
   }
  },
  tideShift: {
   options: (g, c, u) => c.data.mode === 'flow' ? deploying(g, u.owner) : deployed(g, u.owner),
   apply: (g, c, u, t) => { if (c.data.mode === 'flow') t.readyAt = Math.max(g.now, t.readyAt - 2); else addShield(g, t, 2); }
  },
  tideTutor: {
   options: (g, c, u) => g.p[u.owner].deck.filter(x => x.kind === 'unit' && isTide(g, x)),
   apply: (g, c, u, t) => g.search(u.owner, t.key, g.c.cards[u.key].short, t.id)
  },
  tideCut: {
   options: (g, c, u) => deployed(g, 1 - u.owner),
   apply: (g, c, u, t) => g.damage(t, c.data.mode === 'flow' ? 2 : 4)
  },
  tideHaul: {
   options: (g, c, u) => c.data.mode === 'ebb' ? tideCards(g, u.owner, 'grave') : exiledTide(g, u.owner),
   apply: (g, c, u, t) => {
    if (c.data.mode === 'ebb') moveToHand(g, t);
    else exiledToDeckBottom(g, t);
   }
  },
  tideDiver: {
   options: (g, c, u) => c.data.mode === 'flow' ? tideCards(g, u.owner, 'grave') : exiledTide(g, u.owner),
   apply: (g, c, u, t) => {
    if (c.data.mode === 'ebb') return exiledToHand(g, t);
    g.detach(t);
    t.state = 'deck';
    g.p[u.owner].deck.unshift(t);
   }
  },
  tideMark: {
   options: (g, c, u) => deployed(g, u.owner),
   apply: (g, c, u, t) => {
    if (c.data.mode === 'flow') buffAtk(g, t, 2);
    else t.tideWindup = (t.tideWindup || 0) + 0.5;
   }
  },
  tideHandDown: {
   options: (g, c, u) => g.p[u.owner].hand,
   apply: (g, c, u, t) => handToBottom(g, t, true)
  },
  tideGrave: {
   options: (g, c, u) => tideCards(g, u.owner, 'grave'),
   apply: (g, c, u, t) => moveToHand(g, t)
  },
  tideDelay: {
   options: (g, c, u) => deployed(g, 1 - u.owner),
   apply: (g, c, u, t) => {
    if (c.data.mode === 'flow') t.tideWindupPenalty = (t.tideWindupPenalty || 0) + 3;
    else t.tideWindupPenalty = (t.tideWindupPenalty || 0) + 2;
   }
  },
  tideHandShift: {
   options: (g, c, u) => g.p[u.owner].hand.filter(x => x.kind === 'unit' && isTide(g, x)),
   apply: (g, c, u, t) => { t.tideNextDiscount = (t.tideNextDiscount || 0) + 3; }
  },
  tideDual: {
   options: (g, c, u) => deployed(g, u.owner),
   apply: (g, c, u, t) => {
    if (c.data.mode === 'flow') buffAtk(g, t, 2);
    else { t.tideWindup = (t.tideWindup || 0) + 0.5; t.tideDrawOnHit = 1; }
   }
  },
  tideBuff: {
   options: (g, c, u) => deployed(g, u.owner).filter(x => c.data.anyMonster || isTide(g, x)),
   apply: (g, c, u, t) => buffAtk(g, t, c.data.amount ?? 1)
  }
 };
 const isTideChoice = c => !!(c && c.data && c.data.tide && CHOICES[c.code]);
 const sourceOf = (g, c) => g.locate(c.sourceId)?.u || (g.p[c.owner].resolvingSpells || []).find(x => x.id === c.sourceId);
 function choiceOptions(g, c) {
  const u = sourceOf(g, c);
  if (!u) return [];
  return opts(g, CHOICES[c.code].options(g, c, u));
 }
 function offer(g, u, code, data = {}) {
  const c = g.offer(u, code);
  c.data = { tide: true, ...data };
  if (!choiceOptions(g, c).length) { g.choices = g.choices.filter(x => x !== c); return null; }
  return c;
 }
 const findTarget = (g, c, u, value) => CHOICES[c.code].options(g, c, u).find(x => x.id === value);
 function finishSource(g, u) { if (u && INSTANT.has(u.key) && u.state === 'resolving') g.sendGrave(u); }
 function aiPick(g, c, u) {
  const list = CHOICES[c.code].options(g, c, u);
  if (!list.length) return null;
  const best = score => [...list].sort((a, b) => score(b) - score(a) || a.id - b.id)[0];
  switch (c.code) {
   case 'tideShift': return c.data.mode === 'flow' ? best(x => x.readyAt) : best(x => (x.shieldTurn === g.turn ? -(x.shield || 0) : 0) + x.atk + x.hp / 3);
   case 'tideCut': {
    const damage = c.data.mode === 'flow' ? 2 : 4;
    return best(x => {
     const life = x.hp + (x.shieldTurn === g.turn ? x.shield || 0 : 0);
     const lethal = life <= damage;
     const attacking = g.events.some(e => e.source.id === x.id);
     return (lethal ? 12 : 0) + x.atk + (lethal && attacking ? 8 : 0) + Math.min(damage, life);
    });
   }
   case 'tideMark': case 'tideDual': return best(x => x.atk || 0);
   case 'tideBuff': return best(x => (canAttackAfter(g, x, g.now) ? 100 : 0) + x.atk);
   case 'tideDelay': return best(x => x.atk || 0);
   default: return list[0];
  }
 }
 const baseChoiceOptions = p.choiceOptions;
 p.choiceOptions = function (c) { return isTideChoice(c) ? choiceOptions(this, c) : baseChoiceOptions.call(this, c); };
 const baseChoose = p.choose;
 p.choose = function (o, id, value) {
  const c = this.choices.find(x => x.id === id && x.owner === o);
  if (!isTideChoice(c)) return baseChoose.call(this, o, id, value);
  const u = sourceOf(this, c);
  if (!u || !this.running || this.ended) return false;
  const t = findTarget(this, c, u, value);
  if (!t) return false;
  this.choices = this.choices.filter(x => x.id !== c.id);
  CHOICES[c.code].apply(this, c, u, t);
  finishSource(this, u);
  this.drain();
  return true;
 };
 const baseSkip = p.skip;
 p.skip = function (o, id) {
  const c = this.choices.find(x => x.id === id && x.owner === o);
  if (!isTideChoice(c)) return baseSkip.call(this, o, id);
  const u = sourceOf(this, c);
  this.choices = this.choices.filter(x => x.id !== c.id);
  if (u) { const t = aiPick(this, c, u); if (t) CHOICES[c.code].apply(this, c, u, t); }
  finishSource(this, u);
  this.drain();
  return true;
 };

 // ---------- Core effects ----------
 function instantEffect(g, u, mode) {
  const o = u.owner;
  switch (u.key) {
   case 'backtiderule': return offer(g, u, 'tideShift', { mode });
   case 'flowcall':
    if (mode === 'flow') return offer(g, u, 'tideTutor');
    g.draw(o); return null;
   case 'tidecut': return offer(g, u, 'tideCut', { mode });
   case 'ebbhaul': return offer(g, u, 'tideHaul', { mode });
   case 'tidemark': return offer(g, u, 'tideMark', { mode });
   case 'flowrule':
    if (mode === 'flow') return offer(g, u, 'tideHandShift');
    return offer(g, u, 'tideBuff', { amount: 1 });
   case 'ebbcache':
    if (mode === 'flow') return offer(g, u, 'tideHandDown');
    return offer(g, u, 'tideGrave');
   case 'tidecutline': {
    const c = offer(g, u, 'tideDelay', { mode });
    if (!c) g.tideNextDiscount = { ...(g.tideNextDiscount || {}), [o]: Math.max(2, g.tideNextDiscount?.[o] || 0) };
    return c;
   }
   case 'dualtidemark': return offer(g, u, 'tideDual', { mode });
   case 'tidechorus':
    for (const x of deploying(g, o)) if (isTide(g, x) && x !== u) x.readyAt = Math.min(x.readyAt, g.now + 1);
    return null;
   case 'fulltideverdict':
    if (mode === 'flow') {
     const count = g.tideFlow[g.turn][o];
     return offer(g, u, 'tideBuff', { amount: 2 * count, anyMonster: true });
    }
    {
     const row = g.tideEbb?.[g.turn] || [0, 0];
     const x = row[o] || 0;
     if (x > 0) { g.log(tr('满潮裁决：X = ', 'Full Tide Verdict: X = ') + x); g.damage(g.p[1 - o], 2 * x); }
    }
    return null;
  }
  return null;
 }
 function arrivalEffect(g, u, mode) {
  const o = u.owner;
  switch (u.key) {
   case 'tidepicker':
    if (mode === 'flow') g.draw(o); else addShield(g, u, 1);
    break;
   case 'ebbwarden':
    if (mode === 'flow') g.tideNextDiscount = { ...(g.tideNextDiscount || {}), [o]: 2 };
    else addShield(g, u, 2);
    break;
   case 'sunkentider':
    if (mode === 'ebb') g.damage(g.p[1 - o], 2); else addShield(g, u, 1);
    break;
   case 'tidewatch':
    if (mode === 'flow') offer(g, u, 'tideTop'); else g.draw(o);
    break;
   case 'ebbguard':
    if (mode === 'flow') addShield(g, u, 1); else u.tideRetaliate = g.turn;
    break;
   case 'fulltidecall':
    if (mode === 'flow') for (const x of deploying(g, o).filter(x => isTide(g, x))) x.readyAt = Math.max(g.now, x.readyAt - 2);
    else for (const x of deployed(g, o).filter(x => isTide(g, x))) buffAtk(g, x, 1);
    break;
   case 'undertowdiver':
    offer(g, u, 'tideDiver', { mode });
    break;
   case 'tidescribe': {
    const want = ['tidechorus', 'flowcall', 'flowchronicle', 'fulltideverdict', 'tidecut', 'ebbcache', 'ebbhaul', 'dualtidemark'];
    const pool = g.p[o].deck.filter(x => x.kind !== 'unit' && isTide(g, x));
    const t = pool.sort((a, b) => (want.indexOf(a.key) + 1 || 99) - (want.indexOf(b.key) + 1 || 99))[0];
    if (t) g.search(o, t.key, g.c.cards[u.key].short, t.id);
    break;
   }
   case 'tideoath':
    if (mode === 'ebb') addShield(g, u, 2);
    break;
   case 'tidecolossus':
    if (mode === 'flow') addShield(g, u, 2); else g.damage(g.p[1 - o], 2);
    break;
  }
  // 潮门落潮光环
  if (u.kind === 'unit' && isTide(g, u) && board(g, o).some(x => x?.key === 'tidegate' && live(g, x) && x.tideMode === 'ebb')) addShield(g, u, 1);
 }
 const baseResolve = p.resolve;
 p.resolve = function (u) {
  if (!u || u.durationTick || !specs[u.key]) return baseResolve.call(this, u);
  const o = u.owner;
  if (INSTANT.has(u.key) && u.state === 'deploying') {
   if (this.locate(u.id)?.zone === 'coveredSpells') {
    this.detach(u);
    (this.p[o].resolvingSpells ??= []).push(u);
   }
   u.state = 'resolving';
   const mode = phase(this, u);
   if (!mode) { this.sendGrave(u); return; }
   if (u.key === 'fulltideverdict') {
    this.tideVerdictUsed ??= [false, false];
    if (this.tideVerdictUsed[u.owner]) { this.sendGrave(u); return; }
    this.tideVerdictUsed[u.owner] = true;
   } else if (!once(this, u)) {
    this.sendGrave(u); return;
   }
   markTide(this, u, mode);
   const pending = instantEffect(this, u, mode);
   if (!pending) this.sendGrave(u);
   return;
  }
  const was = u.state === 'deploying';
  const out = baseResolve.call(this, u);
  if (!was || u.state !== 'ready' || !onBoard(this, u)) return out;
  const mode = phase(this, u);
  if (!mode) return out;
  if (!REPEATABLE.has(u.key) && !once(this, u)) return out;
  markTide(this, u, mode);
  if (u.key === 'tidegate') { u.tideMode = mode; return out; }
  if (specs[u.key] && u.kind === 'unit') arrivalEffect(this, u, mode);
  return out;
 };

 // ---------- Combat / turn hooks ----------
 const baseAttack = p.attack;
 p.attack = function (o, id, target) {
  const u = this.get({ owner: o, id });
  let add = 0;
  if (u?.tideWindup) add -= u.tideWindup;
  if (u?.tideWindupPenalty) add += u.tideWindupPenalty;
  if (target?.id === 'hero') {
   add += board(this, 1 - o).filter(x => x?.key === 'tidegate' && live(this, x) && x.tideMode === 'flow').length;
  }
  if (add) this.c.attackWindup += add;
  try { return baseAttack.call(this, o, id, target); }
  finally {
   if (add) this.c.attackWindup -= add;
   if (u) { delete u.tideWindup; delete u.tideWindupPenalty; }
  }
 };
 const baseAfterPrimary = p.afterPrimaryAttack;
 p.afterPrimaryAttack = function (a, b, ...rest) {
  const out = baseAfterPrimary.call(this, a, b, ...rest);
  if (a?.tideDrawOnHit) { delete a.tideDrawOnHit; this.draw(a.owner); }
  return out;
 };
 const baseBattleDamage = p.battleDamage;
 p.battleDamage = function (t, n, attacker, ...rest) {
  const out = baseBattleDamage.call(this, t, n, attacker, ...rest);
  if (t?.tideRetaliate === this.turn && attacker && attacker.owner !== t.owner) this.damage(attacker, 1);
  return out;
 };
 const basePlay = p.play;
 p.play = function (o, id, ...args) {
  const out = basePlay.call(this, o, id, ...args);
  const u = this.p[o].board.find(x => x?.id === id);
  if (out && u && isTide(this, u) && this.tideNextDiscount?.[o]) {
   u.readyAt = Math.max(this.now + 1, u.readyAt - this.tideNextDiscount[o]);
   delete this.tideNextDiscount[o];
  }
  if (out && u && u.tideNextDiscount) {
   u.readyAt = Math.max(this.now + 1, u.readyAt - u.tideNextDiscount);
   delete u.tideNextDiscount;
  }
  return out;
 };
 const baseSendGrave = p.sendGrave;
 p.sendGrave = function (u, ...rest) {
  const fromField = u?.key === 'tideoath' && u.kind === 'unit' && this.locate(u.id)?.zone === 'board';
  const out = baseSendGrave.call(this, u, ...rest);
  if (fromField && this.canUse(u, 2, 'name')) {
   this.spend(u, 2, 'name');
   const o = u.owner;
   this.p[o].guardUntilTurn = Math.max(this.p[o].guardUntilTurn || 0, this.turn + (this.active === o ? 2 : 1));
   this.log(tr('潮岸守誓者：直到己方下回合开始，己方角色受到的伤害为0', 'Tideshore Oathkeeper: your hero takes no damage until your next turn'));
  }
  return out;
 };
 const baseEndTurn = p.endTurn;
 function clearAttackBuff(u) {
  if (!u?.tideAtkBuff) return;
  u.atk = Math.max(0, u.atk - u.tideAtkBuff);
  delete u.tideAtkBuff;
 }
 const baseDetach = p.detach;
 p.detach = function (u) {
  clearAttackBuff(u);
  return baseDetach.call(this, u);
 };
 p.endTurn = function (...args) {
  for (const u of this.field()) clearAttackBuff(u);
  const out = baseEndTurn.apply(this, args);
  this.tideEbb = {};
  this.tideFlow = {};
  this.tideNextDiscount = {};
  return out;
 };

 // ---------- 双潮：主动改写下一张的潮位 ----------
 p.canAbility = (base => function (u, n) {
  if (u?.key === 'doubletide' && n === 1) {
   return u.owner === this.active && live(this, u) && u.tideAbilityTurn !== this.turn &&
    deploying(this, u.owner).some(x => isTide(this, x));
  }
  return base.call(this, u, n);
 })(p.canAbility);
 p.abilityTargets = (base => function (u, n) {
  if (u?.key === 'doubletide' && n === 1) return deploying(this, u.owner).filter(x => isTide(this, x));
  return base.call(this, u, n);
 })(p.abilityTargets);
 p.useAbility = (base => function (o, id, n, targetId, ...rest) {
  const u = this.sourceOnField(id);
  if (u?.key === 'doubletide' && n === 1) {
   if (!this.canAbility(u, 1) || !this.abilityTargets(u, 1).some(x => x.id === targetId)) return false;
   u.tideAbilityTurn = this.turn;
   this.sourceOnField(targetId).tideFlip = true;
   this.drain();
   return true;
  }
  return base.call(this, o, id, n, targetId, ...rest);
 })(p.useAbility);

 // ---------- AI ----------
 const VERDICT = 'fulltideverdict';
 function projectedArrival(g, o, key, u, useDiscount = true) {
  let seconds = g.c.cards[key].deploy * g.c.deployScale;
  const shared = useDiscount && g.tideNextDiscount?.[o];
  if (shared) seconds = Math.max(1, seconds - shared);
  if (u?.tideNextDiscount) seconds = Math.max(1, seconds - u.tideNextDiscount);
  return g.now + seconds;
 }
 function projectedEbb(g, o, at) {
  const table = board(g, o).some(u => u?.key === 'tidetable' && u.state === 'ready' && u.durationEndsAt > at + EPS);
  return g.turnEndsAt - at <= (table ? 10 : 15) + EPS;
 }
 function ebbBefore(g, o, at) {
  const keys = new Set();
  for (const u of deploying(g, o)) {
   if (!isTide(g, u) || u.key === VERDICT || u.readyAt >= at - EPS ||
    projectedEbb(g, o, u.readyAt) === !!u.tideFlip) continue;
   if (REPEATABLE.has(u.key)) keys.add(u.id);
   else if (g.canUse(u, 1, 'name')) keys.add(u.key);
  }
  return keys.size;
 }
 const baseAiPlan = p.aiPlan;
 p.aiPlan = function (o, key) {
  if (!specs[key]) return baseAiPlan.call(this, o, key);
  const d = this.c.cards[key], foe = 1 - o;
   const hand = this.p[o].hand, unit = hand.find(u => u.key === key && u.noDeployTurn !== this.turn);
   const pending = deploying(this, o), slots = board(this, o).filter(u => !u).length;
   const at = projectedArrival(this, o, key, unit), gap = this.turnEndsAt - at;
   if (gap < -EPS || !slots) return { score: -100 };
   const verdictDeck = this.tideVerdictUsed?.[o] || hand.some(u => u.key === VERDICT) ||
    pending.some(u => u.key === VERDICT) || this.p[o].deck.some(u => u.key === VERDICT);
   if (verdictDeck && unit && INSTANT.has(key) && key !== VERDICT &&
    (!this.canUse(unit, 1, 'name') || pending.some(u => u.key === key))) return { score: -100 };
   const mode = projectedEbb(this, o, at) ? 'ebb' : 'flow';
  const mineUnits = deployed(this, o).filter(x => isTide(this, x));
   const rival = this.p[foe], protectedHero = this.turn < (rival.guardUntilTurn || 0);
   const accumulated = this.tideEbb?.[this.turn]?.[o] || 0;
   const verdict = !this.tideVerdictUsed?.[o] && !protectedHero &&
    !pending.some(u => u.key === VERDICT) && hand.find(u => u.key === VERDICT && u.noDeployTurn !== this.turn);
   if (key === VERDICT) {
    if (this.tideVerdictUsed?.[o] || pending.some(u => u.key === VERDICT)) return { score: -100 };
    if (!unit) return { score: 5 };
    if (mode === 'flow') {
     const bonus = 2 * ((this.tideFlow?.[this.turn]?.[o] || 0) + 1);
     const allies = deployed(this, o).filter(u => canAttackAfter(this, u, at));
     const enemies = deployed(this, foe);
     const lethal = !protectedHero && !enemies.length && allies.some(u => u.atk + bonus >= rival.hp);
     return { score: lethal ? 40 : bonus >= 6 && enemies.some(e =>
      allies.some(u => u.atk < e.hp && u.atk + bonus >= e.hp)) ? 18 : -100 };
    }
    if (protectedHero) return { score: -100 };
    const damage = 2 * (accumulated + ebbBefore(this, o, at) + 1);
    if (damage >= rival.hp) return { score: 40 };
    const wait = Math.max(1.5, this.c.botInterval * 2);
    return { score: damage >= 6 && gap <= wait ? 24 : -100 };
   }
   let setup = 0;
   if (unit && verdict) {
    const latest = this.turnEndsAt - (projectedArrival(this, o, VERDICT, verdict, false) - this.now);
    const beforeDeadline = at + this.c.botInterval < latest - EPS;
    const plannedDamage = 2 * (accumulated + ebbBefore(this, o, this.turnEndsAt + EPS) + 1);
    if (slots === 1 && plannedDamage >= Math.min(6, rival.hp) && latest >= this.now &&
     (!INSTANT.has(key) || !beforeDeadline)) return { score: -100 };
    const alreadyScheduled = !REPEATABLE.has(key) && pending.some(u => u.key === key && u.readyAt < at);
    if (beforeDeadline && !alreadyScheduled && (REPEATABLE.has(key) || this.canUse(unit, 1, 'name'))) {
     if (mode === 'ebb') setup = 4;
     // Only hold damage payoffs briefly, and only while another monster can protect the hero.
     else if (mineUnits.length && ['sunkentider', 'tidecolossus'].includes(key) &&
      projectedEbb(this, o, at + 2) && at + 2 + this.c.botInterval < latest) return { score: -100 };
    }
   }
   const plan = (score, ordinary = score) => ({ score: verdictDeck ? (score > 0 ? score + setup : score) : ordinary });
   if (d.kind === 'unit') {
    let score = 7 + d.atk * .6 + d.hp * .3 + (mode === 'flow' ? .5 : 1);
    if (verdictDeck && !mineUnits.length && !pending.some(u => u.kind === 'unit')) score += 4;
    if (key === 'fulltidecall') score += !verdictDeck || mode === 'ebb' ? mineUnits.length :
     pending.filter(u => isTide(this, u) && u.readyAt > at).length;
    if (key === 'tidecolossus') score += mode === 'ebb' ? 3 : 1;
    if (key === 'ebbwarden' || key === 'ebbguard') score += mode === 'ebb' ? 2 : 1;
    return plan(score);
   }
   switch (key) {
   case 'backtiderule': {
    const other = deployed(this, o);
    const targets = mode === 'flow' ? pending.filter(u => u.readyAt > at) : other;
    return plan(targets.length ? 7 : -5, pending.length || other.length ? 7 : 3);
   }
   case 'flowcall': return plan(mode === 'flow' && this.p[o].deck.some(x => x.kind === 'unit' && isTide(this, x)) ? 8 : 4);
   case 'tidecut': {
    const targets = deployed(this, foe);
    const damage = mode === 'ebb' ? 4 : 2;
    const kill = targets.some(u => u.hp + (u.shieldTurn === this.turn ? u.shield || 0 : 0) <= damage);
    return plan(kill ? 17 : targets.length ? 8 : -5, targets.length ? 8 : -5);
   }
   case 'ebbhaul': {
    const grave = tideCards(this, o, 'grave'), exiled = exiledTide(this, o);
    return plan((mode === 'ebb' ? grave : exiled).length ? 6 : -5, grave.length || exiled.length ? 6 : 2);
   }
   case 'tidemark':
   case 'dualtidemark': {
    const targets = deployed(this, o);
    return plan(targets.some(u => canAttackAfter(this, u, at)) ? 9 : -5, targets.length ? key === 'tidemark' ? 6 : 7 : 2);
   }
   case 'flowrule': {
    const target = mode === 'flow' ? hand.some(x => x.kind === 'unit' && isTide(this, x)) : mineUnits.some(u => canAttackAfter(this, u, at));
    return plan(target ? 7 : -5, mode === 'flow' ? target ? 7 : 3 : mineUnits.length ? 6 : 2);
   }
   case 'ebbcache': {
    const grave = tideCards(this, o, 'grave');
    return plan((mode === 'flow' ? hand.length > 1 : grave.length) ? 7 : -5, mode === 'flow' ? hand.length ? 6 : 3 : grave.length ? 7 : 2);
   }
   case 'tidecutline': {
    const enemies = deployed(this, foe);
    return plan(enemies.length ? 7 : 5, 6);
   }
   case 'tidechorus': {
    const tide = pending.filter(u => isTide(this, u) && u.readyAt > at + 2);
    const reaper = deployed(this, o).some(u => u.key === 'ebbreaper') && mode === 'ebb';
    return plan(tide.length ? 6 + 2 * tide.length + (reaper ? 3 : 0) : -5);
   }
   case 'flowchronicle':
    return plan(mode === 'flow' && slots >= 2 && !board(this, o).some(u => u?.key === key) ? 8 : -5);
   case 'doubletide': return plan(pending.some(u => isTide(this, u)) && slots >= 2 ? 6 : -5, pending.some(u => isTide(this, u)) ? 5 : 1);
   case 'tidetable': return plan(verdict ? -5 : mineUnits.length ? 6 : -5, mineUnits.length ? 6 : 2);
   }
   return plan(4);
 };
 function canAttackAfter(g, u, at) {
  return Math.max(at, u.charges > 0 ? at : u.rechargeAt) + g.c.attackWindup <= g.turnEndsAt + EPS;
 }
 const baseBot = p.bot;
 p.bot = function (o) {
  const runChoices = () => {
   if (!this.running || this.ended) return;
   for (let guard = 0; guard < 12; guard++) {
    const c = this.choices.find(x => isTideChoice(x) && x.owner === o);
    if (!c) break;
    const u = sourceOf(this, c);
    const t = u && aiPick(this, c, u);
    if (!t || !this.choose(o, c.id, t.id)) this.skip(o, c.id);
   }
  };
  runChoices();
  const out = baseBot.call(this, o);
  runChoices();
  if (this.running && !this.ended && this.active === o) {
   for (const u of board(this, o).filter(x => x?.key === 'doubletide' && this.canAbility(x, 1))) {
    const t = this.abilityTargets(u, 1).filter(x => !x.tideFlip && x.readyAt <= this.turnEndsAt + EPS &&
     !projectedEbb(this, o, x.readyAt) && ['sunkentider', 'tidecolossus', 'tidecut', 'fulltideverdict'].includes(x.key))
     .sort((a, b) => Number(b.key === VERDICT) - Number(a.key === VERDICT) || a.readyAt - b.readyAt)[0];
    if (t) this.useAbility(o, u.id, 1, t.id);
   }
  }
  return out;
 };
}

installTideCards(Game,CARDS,false,DECK_COUNTS);
// 2026-11-29 树影 revision for alternating turns.
// Measured problem: our spells only resolve on our turn, and the enemy almost never has a deploying monster then
// (it places monsters early in its own turn, median 20s before its turn ends). Effects that pick "an enemy monster
// that has not arrived" had no target, and added seconds (tested up to +12s) did not change win rates.
// Fix: 伏期 (Ambush). The effect is queued and hits the enemy's next monster to enter before the end of the enemy's
// next turn: that monster cannot finish deploying this turn and times out at turn end (a one-for-one denial).
// Each listed card keeps its original ① and queues one Ambush only when that ① has no legal choice. (An 'always'
// variant that added Ambush on every resolution made enemy Shadow decks much stronger and helped players less.)
// Installed after every other card module, so these wrappers are outermost.
function installShadowRevision(Game, cards, english) {
 'use strict';
 const p = Game.prototype;
 const tr = (zh, en) => english ? en : zh;
 const MODE = { edict: 'fallback', delaynote: 'fallback', seal: 'fallback', reprieve: 'fallback', borrowed: 'fallback', arbiter: 'fallback' };
 const AMBUSH_ZH = '伏期：直到敌方下一个回合结束，敌方下一只入场的怪物本回合无法完成部署（回合结束时按超时除外）。';
 const AMBUSH_EN = 'Ambush: until the end of the enemy\'s next turn, the next enemy monster to enter cannot finish deploying this turn (it times out at turn end).';
 const TEXT = {
  edict: ['同名①②各回合一次。①入场可使一只敌方未登场怪物剩余部署+3s；若本回合已被己方树影效果延迟，改为+5s。若敌方没有未登场怪物，改为伏期。②墓地：敌方发动减少怪物剩余部署时间的效果时，可除外此牌，使该目标剩余部署+2s。',
   'Once per turn per name for ① and ②. ① On entry, an enemy monster that has not arrived gets +3s remaining deployment, or +5s if your Shadow effects already delayed it this turn. If none, Ambush instead. ② Graveyard: when the enemy reduces a monster\'s remaining deployment, you may banish this to give that target +2s.'],
  delaynote: ['同名①②各回合一次。①倒计时结束：选择敌方怪物；未登场则剩余部署+4s，已登场则延后攻击3s。敌方场上没有怪物时，改为伏期。②墓地：敌方怪物入场时，可除外此牌，使其剩余部署+2s。',
   'Once per turn per name for ① and ②. ① On completion, choose an enemy monster: if it has not arrived, +4s remaining deployment; if it has, delay its attack by 3s. If the enemy has no monster, Ambush instead. ② Graveyard: when an enemy monster enters, you may banish this to give it +2s.'],
  seal: ['同名①②各回合一次。①倒计时结束：选择最多两只敌方怪物，未登场则剩余部署+5s，已登场则延后攻击5s。敌方场上没有怪物时，改为伏期。②因回合结束除外：选择一只敌方已登场怪物，延后攻击2s，并抽一张牌。',
   'Once per turn per name for ① and ②. ① On completion, choose up to two enemy monsters: if one has not arrived, +5s remaining deployment; if it has, delay its attack by 5s. If the enemy has no monster, Ambush instead. ② When banished at turn end, delay an enemy deployed monster\'s attack by 2s and draw a card.'],
  reprieve: ['同名①②各回合一次。①入场可使一只己方已登场树影怪物以3s重新部署，并选择敌方怪物：未登场则部署+4s；已登场则取消其攻击预告、清空攻击次数、进入完整攻击冷却。无法选择时，改为伏期。②因回合结束除外，可回收除外区一只己方树影怪物。',
   'Once per turn per name for ① and ②. ① On entry, redeploy one of your deployed Shadow monsters at 3s and choose an enemy monster: if it has not arrived, +4s; if it has, cancel its attack, clear its attacks and start a full cooldown. If you cannot choose, Ambush instead. ② When banished at turn end, return a banished Shadow monster of yours to hand.'],
  borrowed: ['同名①②各回合一次。①入场：选择另一张己方部署中的树影魔法，使其剩余部署+3s；再选择敌方怪物，未登场则部署+3s，已登场则延后攻击3s。无法选择时，改为伏期。②从场上送墓：可使一张己方部署中的树影魔法剩余部署−2s。',
   'Once per turn per name for ① and ②. ① On entry, give another of your deploying Shadow spells +3s, then choose an enemy monster: if it has not arrived, +3s; if it has, delay its attack by 3s. If you cannot choose, Ambush instead. ② When sent from the field to the graveyard, one of your deploying Shadow spells gets −2s.'],
  arbiter: ['同名①②③各回合一次。①登场可使最多两只敌方未登场怪物剩余部署各+2s；若敌方没有未登场怪物，改为伏期。②登场后，敌方怪物因回合结束除外时，可使自身攻击+1，此效果的当前攻击加成最多+3。③登场后移除自身通过②获得的2点攻击为代价，回收除外区一只部署≤5s的树影怪物。离场失去此效果加攻。',
   'Once per turn per name for ①②③. ① On arrival, up to two enemy monsters that have not arrived get +2s each; if there are none, Ambush instead. ② While deployed, when an enemy monster is banished at turn end, this may gain +1 ATK (up to +3 from this effect). ③ Remove 2 ATK gained by ② to return a banished Shadow monster with deployment 5s or less to hand. Leaving the field loses these bonuses.']
 };
 for (const [key, [zh, en]] of Object.entries(TEXT)) if (cards[key]) { cards[key].text = tr(zh, en); cards[key].rule = tr(AMBUSH_ZH, AMBUSH_EN); }
 if (cards.seal) cards.seal.deploy = 6; // was 9s: too slow to matter on the turn it is played

 const firstOffer = (g, u) => g.choices.some(c => c.sourceId === u.id && c.code === u.key + '1');
 function queueAmbush(g, u) {
  g.shadowAmbush ??= [[], []];
  g.shadowAmbush[u.owner].push({ expires: g.turn + 1, key: u.key });
  g.log(tr(g.c.cards[u.key].short + '：伏期', g.c.cards[u.key].short + ': Ambush'));
 }
 // Fires when an enemy monster enters: push its arrival past the end of the current turn.
 function springAmbush(g, foe, u) {
  const list = g.shadowAmbush?.[foe];
  if (!list) return;
  while (list.length && list[0].expires < g.turn) list.shift();
  if (!list.length || g.active === foe) return;
  list.shift();
  if (g.delayControl(foe, u, Math.max(1, g.turnEndsAt - u.readyAt + 1))) g.log(tr('伏期触发：', 'Ambush: ') + g.c.cards[u.key].short + tr('本回合无法完成部署', ' cannot finish deploying this turn'));
 }
 const basePlay = p.play;
 p.play = function (o, id, ...rest) {
  const ok = basePlay.call(this, o, id, ...rest);
  if (!ok) return ok;
  const u = this.sourceOnField(id);
  if (!u) return ok;
  if (['edict', 'reprieve', 'borrowed'].includes(u.key) && !firstOffer(this, u)) queueAmbush(this, u);
  if (u.kind === 'unit' && u.state === 'deploying') springAmbush(this, 1 - o, u);
  return ok;
 };
 const baseResolve = p.resolve;
 p.resolve = function (u) {
  const spell = u && (u.key === 'delaynote' || u.key === 'seal') && u.state === 'deploying' && !this.p[1 - u.owner].board.some(x => x?.kind === 'unit' && x.hp > 0);
  const arbiter = u && u.key === 'arbiter' && u.state === 'deploying';
  const out = baseResolve.call(this, u);
  if (spell && this.active === u.owner) queueAmbush(this, u);
  if (arbiter && u.state === 'ready' && !firstOffer(this, u)) queueAmbush(this, u);
  return out;
 };
 const baseAiPlan = p.aiPlan;
 p.aiPlan = function (o, key) {
  const plan = baseAiPlan.call(this, o, key);
  if (!MODE[key] || cards[key].kind === 'unit') return plan;
  // These spells now always do something; keep the original score when it is higher.
  const budget = this.turnEndsAt - this.now, deploy = cards[key].deploy * this.c.deployScale;
  if (deploy > budget) return plan;
  return { ...plan, score: Math.max(plan?.score ?? -100, 8) };
 };
}

installShadowRevision(Game,CARDS,false);
// 2026-11-29 neutral revision: 断章冲击 may also target the enemy hero (removal and finisher in one card, owner's idea).
// The base AI scores only monster targets, so this module adds the hero option and decides it in two cases:
// the hit is lethal, or the enemy has no monster on the field. Otherwise the original monster scoring decides.
// Installed after every other card module.
function installNeutralRevision(Game, cards, english) {
 'use strict';
 const p = Game.prototype;
 const tr = (zh, en) => english ? en : zh;
 const DAMAGE = 7, HERO = 'hero';
 if (cards.fracture) cards.fracture.text = tr(
  '①倒计时结束时可发动，选择一只敌方怪物或敌方角色，对其造成7点伤害；若为怪物且仍存活、正在部署，使其剩余部署时间增加2s。',
  '① At countdown end: you may deal 7 damage to an enemy monster or the enemy hero. If a monster survives and is deploying, increase its remaining deployment by 2s.');
 const heroOpen = (g, o) => g.turn >= (g.p[1 - o].guardUntilTurn || 0);
 const monsters = (g, o) => g.p[1 - o].board.filter(x => x?.kind === 'unit' && x.hp > 0);
 const baseOptions = p.choiceOptions;
 p.choiceOptions = function (c) {
  const list = baseOptions.call(this, c);
  if (c?.code !== 'fracture1') return list;
  // The base list is empty when the choice is stale or used; only add the hero to a live choice.
  const live = list.length || (this.controlSource(c.sourceId) && c.turn === this.turn && c.until >= this.now);
  return live ? [...list, { value: HERO, targetId: HERO, label: tr('敌方角色', 'Enemy hero') }] : list;
 };
 // Other AI paths sort choice options by looking each one up with controlSource(); give the hero option a stand-in with
 // the fields those sorters read (hp, atk), so no path can fail on it.
 const baseControlSource = p.controlSource;
 p.controlSource = function (id) {
  if (id !== HERO) return baseControlSource.call(this, id);
  const foe = this.p[1 - this.active];
  return { id: HERO, hero: true, hp: foe?.hp ?? 0, maxHp: foe?.maxHp ?? 0, atk: 0, owner: 1 - this.active, kind: 'hero' };
 };
 const baseResolveEffect = p.resolveEffect;
 p.resolveEffect = function (e) {
  if (e?.code === 'fracture1' && e.data?.targetId === HERO) {
   const o = e.owner;
   this.log(tr('断章冲击 → 敌方角色 ' + DAMAGE, 'Fracture → enemy hero ' + DAMAGE));
   this.damage(this.p[1 - o], DAMAGE);
   const u = this.sourceOnField(e.sourceId);
   if (u?.kind === 'spell' && u.state === 'resolving' && !this.choices.some(c => c.sourceId === u.id)) this.sendGrave(u);
   return;
  }
  return baseResolveEffect.call(this, e);
 };
 // The AI's 断章冲击 choice is decided here in full, so the base sorter (which expects every option to be a card)
 // never sees the hero option: lethal or no monster -> hero; otherwise the monster it kills, then the highest ATK.
 const baseBot = p.bot;
 p.bot = function (o) {
  if (this.running && !this.ended) for (const c of this.choices.filter(x => x.owner === o && x.code === 'fracture1')) {
   const options = this.choiceOptions(c);
   if (!options.length) continue;
   const lethal = heroOpen(this, o) && this.p[1 - o].hp <= DAMAGE;
   const foes = options.filter(x => x.value !== HERO).map(x => this.controlSource(x.targetId)).filter(Boolean);
   let pick = null;
   if ((lethal || !foes.length) && options.some(x => x.value === HERO)) pick = HERO;
   else if (foes.length) pick = [...foes].sort((a, b) => ((b.hp <= DAMAGE ? 20 : 0) + b.atk) - ((a.hp <= DAMAGE ? 20 : 0) + a.atk))[0].id;
   if (pick === null || !this.choose(o, c.id, pick)) this.skip(o, c.id);
  }
  return baseBot.call(this, o);
 };
 const baseAiPlan = p.aiPlan;
 p.aiPlan = function (o, key) {
  const plan = baseAiPlan.call(this, o, key);
  if (key !== 'fracture' || !heroOpen(this, o)) return plan;
  const lethal = this.p[1 - o].hp <= DAMAGE;
  return { ...plan, score: Math.max(plan?.score ?? -100, lethal ? 30 : 8) };
 };
}

installNeutralRevision(Game,CARDS,false);
// 2026-11-28 full-buff balance pass (Claude Code).
// Applies the measured stat buffs from full-buff-20261128.json on top of every earlier card module.
// Only generic fields are changed here: atk, hp, deploy and duration. Effect amounts that live in card code
// are changed in the card's own module and listed in the work log.
// The starter deck cards are never in the table.
function installFullBuff(CARDS, en, table) {
  const durationText = (text, from, to) => {
    if (!text || from === to) return text;
    return en
      ? text.replace(new RegExp('(Persistent spell, (?:lasts )?)' + from + 's', 'g'), '$1' + to + 's')
      : text.replace(new RegExp('持续' + from + '秒', 'g'), '持续' + to + '秒');
  };
  for (const [key, change] of Object.entries(table)) {
    const d = CARDS[key];
    if (!d) throw Error('full buff: unknown card ' + key);
    for (const field of ['atk', 'hp', 'deploy', 'duration']) {
      if (change[field] === undefined) continue;
      if (typeof d[field] !== 'number') throw Error('full buff: ' + key + ' has no ' + field);
      if (field === 'duration') d.text = durationText(d.text, d.duration, change.duration);
      d[field] = change[field];
    }
  }
}
// No module.exports here: this file is inlined into the engine script, whose module.exports carries CARDS.

installFullBuff(CARDS,false,{"companionstar": {"atk": 3, "hp": 5, "deploy": 2}, "leafcourier": {"atk": 3, "hp": 5}, "namescribe": {"atk": 3, "hp": 5}, "orbitscribe": {"atk": 3, "hp": 5}, "imp": {"atk": 4, "hp": 4, "deploy": 4}, "tidewatch": {"atk": 3, "hp": 5}, "cinderkeeper": {"atk": 3, "hp": 5}, "unansweredseat": {"atk": 4, "hp": 4}, "scribe": {"atk": 2, "hp": 6}, "patrol": {"atk": 3, "hp": 5}, "understudy": {"atk": 3, "hp": 7}, "orbitapprentice": {"atk": 2, "hp": 5}, "thresholdkeeper": {"atk": 2, "hp": 8}, "offsetbeacon": {"atk": 3, "hp": 5}, "bloodtax": {"atk": 3, "hp": 5}, "traveler": {"atk": 3, "hp": 5}, "undertowdiver": {"atk": 3, "hp": 5}, "rewinder": {"atk": 3, "hp": 5}, "tidepicker": {"atk": 2, "hp": 5}, "bloodkindlevanguard": {"atk": 3, "hp": 5}, "misnamedwitness": {"atk": 3, "hp": 5}, "lineweaver": {"atk": 2, "hp": 5}, "courier": {"atk": 3, "hp": 4}, "rebirth": {"atk": 5, "hp": 5, "deploy": 3}, "ashvessel": {"atk": 3, "hp": 5}, "recorder": {"atk": 3}, "ebbwarden": {"atk": 3}, "ebbguard": {"atk": 3}, "guard": {"atk": 2}, "unquenchedblade": {"hp": 3}, "perihelionsentry": {"atk": 3}, "sacrifice": {"atk": 3, "hp": 5}, "vanguard": {"atk": 3, "hp": 3}, "bulwark": {"atk": 2, "hp": 6}, "medic": {"atk": 2, "hp": 4}, "quartermaster": {"atk": 2, "hp": 6}, "relayrider": {"hp": 3}, "slopesurveyor": {"atk": 3, "hp": 3}, "snowlinecourier": {"atk": 2, "hp": 4}});
for(const [k,s] of Object.entries({"auroraimpact": 8, "contract": 6, "sundial": 5, "sinkline": 4, "warhunt": 3, "leaveposition": 3, "monument": 5, "fracture": 3, "gale": 4, "nailedroad": 3, "broker": 2}))if(CARDS[k])CARDS[k].deploy=s;
for(const [k,t] of Object.entries({"gale": "①倒计时结束时，对所有已登场的敌方怪物造成3点伤害。", "auroraimpact": "①倒计时结束时发动，对所有敌方怪物造成4点伤害。", "nailedroad": "①倒计时结束后，直到敌方下个行动回合结束，敌方每有怪物在攻击中越过中轴线，对该怪物造成2点伤害。若攻击者失去合法性，按正常流程取消攻击。", "contract": "此牌名的①②效果每回合各只能使用一次。①此牌倒计时结束时，抽三张牌，再将一张手牌放回卡组底。②此牌因回合结束被除外时可发动，抽一张牌，再将一张手牌放回卡组底。", "sundial": "此牌名的①②效果每回合各只能使用一次。①倒计时结束时，使其他己方部署中的牌剩余部署时间各减少1s，然后抽两张牌。②因回合结束被除外时，抽一张牌。"}))if(CARDS[k])CARDS[k].text=t;
for(const row of SCHEMA){if(row[0]==='turnSeconds')row[2]=30;
if(row[0]==='matchSeconds')row[2]=300;
if(row[0]==='drawInterval')row[2]=10;}DEFAULT.turnSeconds=30;
DEFAULT.matchSeconds=300;
DEFAULT.drawInterval=10;
function installFinalVerdict(Game, cards, english, deckCounts) {
 const p=Game.prototype, tr=(zh,en)=>english?en:zh;
 const name=tr('终刻裁决','Final Verdict');
 cards.finalverdict={name,short:name,faction:'neutral',kind:'spell',spellType:'instant',deploy:5,
  text:tr('①结算后，在本场战斗累计时间达到5分钟时，角色当前生命值较高的一方获胜，相同则平局。若结算时已满5分钟，立即判定。重复结算不重置时间。',
   '① After resolution, when this battle reaches 5 minutes of elapsed battle time, the hero with more current HP wins; equal HP is a draw. If 5 minutes have already elapsed, judge immediately. Repeated resolutions do not reset the deadline.')};
 deckCounts.finalverdict=0;
 p.matchDeadline=function(){return this.finalVerdictActive?300:Infinity;};
 const resolve=p.resolve;
 p.resolve=function(u){
  if(u.key!=='finalverdict'||u.durationTick)return resolve.call(this,u);
  if(this.locate(u.id)?.zone==='coveredSpells'){
   this.detach(u);(this.p[u.owner].resolvingSpells??=[]).push(u);
  }
  u.state='resolving';
this.activate(u,'finalverdict1');
 };
 const effect=p.resolveEffect;
 p.resolveEffect=function(e){
  if(e.code!=='finalverdict1')return effect.call(this,e);
  this.finalVerdictActive=true;
  this.log(tr('终刻裁决生效：本场累计5分钟时比较双方角色生命。','Final Verdict: compare hero HP at 5 minutes of battle time.'));
  const u=this.sourceOnField(e.sourceId);
if(u)this.sendGrave(u);
  this.finish();
 };
 const plan=p.aiPlan;
 p.aiPlan=function(o,key){
  if(key!=='finalverdict')return plan.call(this,o,key);
  const duration=this.c.cards[key].deploy*this.c.deployScale+this.c.responseWindow;
  const lead=this.p[o].hp-this.p[1-o].hp;
  return {score:this.finalVerdictActive||duration>this.turnEndsAt-this.now||lead<=0?-100:(this.now>=240?14:3)};
 };
}

installFinalVerdict(Game,CARDS,false,DECK_COUNTS);
function installRouteBattleEffects(Game,english){
 const p=Game.prototype,key='routePromissoryNote';
 const tr=(zh,en)=>english?en:zh;
 function startTurn(game){
  const effects=game.routeBattleEffects;
  if(game.active===0&&effects.sundown){
   const seconds=5*effects.sundown;
   delete effects.sundown;
   game.turnEndsAt=Math.max(game.now+2,game.turnEndsAt-seconds);
   game.log(tr(`路边事件：己方首回合缩短 ${seconds} 秒（最低 2 秒）。`,`Route events: your first turn is shortened by ${seconds}s (minimum 2s).`));
  }
  if(game.active===1&&effects.patrol){
   delete effects.patrol;
   game.draw(1);
   game.log(tr('巡逻队的补给：敌方首回合额外补牌。','Patrol supplies: an extra enemy draw on their first turn.'));
  }
 }
 p.applyRouteBattleEffects=function(effects){
  if(!effects?.length||this.routeBattleEffects)return;
  this.routeBattleEffects={};
  for(const kind of effects)this.routeBattleEffects[kind]=(this.routeBattleEffects[kind]||0)+1;
  if(this.routeBattleEffects.debt&&this.p[0].hand.length){
   const player=this.p[0];
   const short=tr('借据','Promissory Note');
   this.c.cards={...this.c.cards,[key]:{name:short,short,kind:'routeDebt',deploy:0,
    text:tr('不能部署。己方首回合结束时消失。','Cannot be deployed. Disappears after your first turn.')}};
   const count=Math.min(player.hand.length,this.routeBattleEffects.debt);
   player.deck.unshift(...player.hand.splice(-count,count));
   this.routeBattleEffects.noteIds=Array.from({length:count},()=>{
    const note=this.card(0,key);
player.hand.push(note);
return note.id;
   });
  }
  startTurn(this);
 };
 const play=p.play;
 p.play=function(owner,id,...args){
  if(this.p[owner]?.hand.some(card=>card.id===id&&card.key===key))return false;
  return play.call(this,owner,id,...args);
 };
 const endTurn=p.endTurn;
 p.endTurn=function(...args){
  const before=this.turn,owner=this.active;
  const out=endTurn.apply(this,args);
  const effects=this.routeBattleEffects;
  if(!effects||this.turn===before)return out;
  if(owner===0&&effects.noteIds){
   for(const id of effects.noteIds){
    const note=this.locate(id)?.u;
    if(note)this.detach(note);
   }
   this.exiled=this.exiled.filter(card=>!effects.noteIds.includes(card.id));
   delete effects.noteIds;
  }
  startTurn(this);
  return out;
 };
}

installRouteBattleEffects(Game,false);
SCHEMA.splice(SCHEMA.findIndex(row=>row[0]==='matchSeconds'),1);
const api={Game,TacticalPlan,OpeningDemo,CARDS,SCHEMA,DEFAULT,config};
if(typeof module!=='undefined')module.exports=api;
else root.TimePact=api;
})(typeof globalThis!=='undefined'?globalThis:this);



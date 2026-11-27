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
const DECK_COUNTS={reignite:0,command:0,imp:3,sacrifice:3,rebirth:2,guard:3,demon:1,hell:3,furnace:2,amulet:2,ritual:2,recall:3,ember:3,echo:3,vanguard:0,bulwark:0,medic:0,veteran:0,breaker:0,relief:0,patrol:0,scribe:0,rewinder:0,edict:0,reprieve:0,arbiter:0,delaynote:0,ceasefire:0,borrowed:0,archive:0,seal:0,recorder:0};
const SCHEMA=[['turnSeconds','基础回合时长（秒）',20,2,120,1,'回合'],['startingPlayer','首回合玩家（0 我方 / 1 对手）',0,0,1,1,'回合'],['matchSeconds','对局总时长（秒）',180,30,600,10,'全局'],['startHealth','英雄初始生命',30,5,100,1,'全局'],['boardSlots','每方场地格数',6,3,10,1,'全局'],['handLimit','手牌上限',10,3,20,1,'卡组'],['startHand','初始手牌数',6,1,15,1,'卡组'],['drawInterval','己方回合补牌间隔（秒）',4,.5,30,.5,'卡组'],['deployScale','部署时间倍率',1,.25,3,.05,'部署'],['responseWindow','效果响应窗口（秒）',1,.25,5,.25,'效果'],['choiceWindow','可选触发选择时间（秒）',6,1,20,1,'效果'],['firstAttackDelay','登场后首次攻击等待（秒）',1,0,10,.25,'攻击'],['attackCooldown','己方回合攻击冷却（秒）',4,.5,15,.5,'攻击'],['attacksPerRecharge','冷却恢复的攻击次数',1,1,5,1,'攻击'],['attackWindup','攻击预告时间（秒）',1.5,.25,6,.25,'攻击'],['botInterval','电脑决策间隔（秒）',1,.25,5,.25,'实验'],['seed','随机种子',42,1,999999,1,'实验']];
const DEFAULT={...Object.fromEntries(SCHEMA.map(x=>[x[0],x[2]])),blockers:true,retaliation:true,bot:true,aiVsAi:false,fixedOpening:true,deckCounts:DECK_COUNTS,cards:CARDS};
function config(raw={}){const c=JSON.parse(JSON.stringify(DEFAULT));c.savedDecks={};for(const [id,entry]of Object.entries(raw.savedDecks||{})){if(!/^saved:[a-zA-Z0-9_-]+$/.test(id))throw Error('卡组编号无效');const counts={};for(const k of Object.keys(CARDS)){const n=Number(entry.counts?.[k]??0);if(!Number.isInteger(n)||n<0||n>6)throw Error('每种卡须为0至6张');counts[k]=n;}if(!Object.values(counts).some(Boolean))throw Error('卡组不能为空');c.savedDecks[id]={name:String(entry.name||'未命名卡组').slice(0,60),counts};}c.deckTypes=[0,1].map(o=>['custom','time','beat','control','spellcontrol'].includes(raw.deckTypes?.[o])||Object.hasOwn(c.savedDecks,raw.deckTypes?.[o])?raw.deckTypes[o]:'custom');for(const[k,,d,min,max,step]of SCHEMA){const n=Number(raw[k]??d);if(!Number.isFinite(n))throw Error(k+' 数值无效');c[k]=Math.max(min,Math.min(max,step===1?Math.round(n):n));}for(const k of['bot','aiVsAi','fixedOpening'])if(typeof raw[k]==='boolean')c[k]=raw[k];if(c.aiVsAi)c.bot=true;c.startHand=Math.min(c.startHand,c.handLimit);for(const[id,d]of Object.entries(CARDS))for(const k of['deploy','atk','hp'])if(k in d){const n=Number(raw.cards?.[id]?.[k]??d[k]);if(!Number.isFinite(n))throw Error('卡牌数值无效');c.cards[id][k]=Math.max(k==='deploy'?.1:k==='hp'?1:0,Math.min(60,n));}for(const k of Object.keys(CARDS)){const n=Number(raw.deckCounts?.[k]??DECK_COUNTS[k]);if(!Number.isInteger(n)||n<0||n>6)throw Error("卡组张数应为0至6的整数");c.deckCounts[k]=n;}return c;}
class Game{
constructor(raw){this.c=config(raw);this.now=0;this.acc=0;this.turn=1;this.active=this.c.startingPlayer;this.turnEndsAt=this.c.turnSeconds;this.running=false;this.ended=false;this.result='';this.seq=0;this.rng=this.c.seed;this.events=[];this.combatHits=[];this.effects=[];this.interactiveOrdering=false;this.orderRequest=null;this.triggerRequest=null;this.interactiveTriggers=false;this.searchResults=[];this.choices=[];this.exiled=[];this.recallExileUsed=[false,false];this.history=[];this.used=new Set();this.graveCount=[0,0];this.graveLedger={1:this.graveCount};this.closing=false;this.metrics={played:[0,0],attacks:[0,0],hits:[0,0],effects:[0,0],burnedDraws:[0,0],exiled:[0,0]};this.p=[0,1].map(owner=>({owner,name:owner?'对手':'我方',hp:this.c.startHealth,maxHp:this.c.startHealth,hand:[],deck:[],grave:[],board:Array(this.c.boardSlots).fill(null),nextDraw:this.c.drawInterval,nextBot:this.c.botInterval,bank:0}));for(const p of this.p){for(const key of Object.keys(CARDS))for(let i=0;i<this.deckCountsFor(p.owner)[key];i++)p.deck.push(this.card(p.owner,key));for(let i=p.deck.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[p.deck[i],p.deck[j]]=[p.deck[j],p.deck[i]];}const opening=this.c.deckTypes[p.owner]==='spellcontrol'?['recorder','delaynote','ceasefire','borrowed','archive','seal']:this.c.deckTypes[p.owner]==='control'?['patrol','scribe','rewinder','edict','reprieve','arbiter']:this.c.deckTypes[p.owner]==='beat'?['vanguard','bulwark','medic','veteran','breaker','relief']:['imp','furnace','hell','amulet','ritual','sacrifice'];for(let i=0;i<this.c.startHand;i++)(this.draw(p.owner,this.c.fixedOpening?opening[i]:null)||this.draw(p.owner));}this.log('烬契 / 雪线 · 己方入墓/除外统计 · 交替回合 · 仅当前玩家主动行动');}
id(){return ++this.seq;} random(){this.rng=(Math.imul(this.rng,1664525)+1013904223)>>>0;return this.rng/4294967296;} card(owner,key){return{id:this.id(),owner,key,kind:this.c.cards[key].kind};} log(text){this.history.push({time:+this.now.toFixed(2),text});}
ref(o,u){return{owner:o,id:u?.id??'hero'};} get(r){if(!r||!this.p[r.owner])return null;return r.id==='hero'?this.p[r.owner]:this.p[r.owner].board.find(u=>u?.id===r.id)||null;} locate(id){for(const p of this.p)for(const zone of['board','hand','deck','grave']){const u=p[zone].find(x=>x?.id===id);if(u)return{u,zone,p};}return null;} field(){return this.p.flatMap(p=>p.board.filter(Boolean));} remaining(u){return Math.max(0,u.readyAt-this.now);}
draw(o,key){const p=this.p[o];if(p.hand.length>=this.c.handLimit){this.metrics.burnedDraws[o]++;return false;}const i=key?p.deck.findIndex(u=>u.key===key):0;if(i<0||!p.deck.length)return false;p.hand.push(p.deck.splice(i,1)[0]);return true;}
addGenerated(o,key){const u=this.card(o,key);if(this.p[o].hand.length<this.c.handLimit){this.p[o].hand.push(u);this.log(this.p[o].name+'获得「'+this.c.cards[key].short+'」');}else{this.log('手牌已满，生成卡送墓');this.sendGrave(u);}}
search(o,key,source='双轨刻写',preferredId){const p=this.p[o];let i=preferredId===undefined?-1:p.deck.findIndex(u=>u.id===preferredId);if(i<0)i=p.deck.findIndex(u=>u.key===key);const result={time:this.now,owner:o,source,key,id:null,outcome:'missing'};if(i<0){this.log(p.name+'「'+source+'」检索失败：卡组没有「'+this.c.cards[key].short+'」');}else{const u=p.deck.splice(i,1)[0];result.id=u.id;if(p.hand.length<this.c.handLimit){p.hand.push(u);result.outcome='hand';this.log(p.name+'「'+source+'」检索成功：「'+this.c.cards[u.key].short+'」加入手牌');}else{result.outcome='overflow';this.log(p.name+'「'+source+'」检索「'+this.c.cards[u.key].short+'」，手牌已满，送入墓地');this.sendGrave(u);}}this.searchResults.push(result);return result;}

usage(u,n,scope='card'){return this.turn+':'+u.owner+':'+(scope==='name'?u.key:u.id)+':'+n;} canUse(u,n,scope){return !this.used.has(this.usage(u,n,scope));} spend(u,n,scope){this.used.add(this.usage(u,n,scope));}
targets(o,key){return this.c.cards[key].target?this.p[o].board.filter(u=>u?.state==='deploying').map(u=>this.ref(o,u)):[];}
play(o,id,target,slot){if(o!==this.active||!this.running||this.ended)return false;const p=this.p[o],i=p.hand.findIndex(u=>u.id===id);if(i<0)return false;const u=p.hand[i],d=this.c.cards[u.key];slot=slot??p.board.indexOf(null);if(slot<0||slot>=p.board.length||p.board[slot])return false;if(d.unique&&p.board.some(x=>x?.key===u.key))return false;if(d.target&&!this.targets(o,u.key).some(r=>r.id===target?.id&&r.owner===target?.owner))return false;if(u.key==='recall'&&!this.validRecall(u,target))return false;p.hand.splice(i,1);if(u.key==='recall'){this.spend(u,1,'name');u.recallTarget={zone:target.zone,id:target.id};if(target.zone==='exiled')this.recallExileUsed[o]=true;for(const id of target.costIds)this.sendGrave(p.hand.find(x=>x.id===id));}Object.assign(u,{state:'deploying',readyAt:this.now+d.deploy*this.c.deployScale,atk:d.atk,hp:d.hp,maxHp:d.hp,charges:0});p.board[slot]=u;this.metrics.played[o]++;this.log(p.name+'入场「'+d.short+'」');if(u.key==='imp'&&this.canUse(u,1)){this.spend(u,1);this.activate(u,'imp1');}if(d.target)this.activate(u,u.key,{target});return true;}
activate(u,code,data={}){const e={id:this.id(),owner:u.owner,sourceId:u.id,key:u.key,code,data,createdAt:this.now,at:this.now+this.c.responseWindow,turn:this.turn};this.effects.push(e);this.metrics.effects[u.owner]++;this.log(this.p[u.owner].name+'发动「'+this.c.cards[u.key].short+'」'+code.replace(/\D/g,''));return e;}
offer(u,code){const c={id:this.id(),owner:u.owner,sourceId:u.id,key:u.key,code,until:this.now+this.c.choiceWindow,turn:this.turn};this.choices.push(c);return c;} sourceOnField(id){return this.field().find(u=>u.id===id);}
canAbility(u,n){if(!u||!this.sourceOnField(u.id))return false;if(u.owner!==this.active&&!(u.key==='hell'&&n===3)&&!(u.key==='guard'&&n===1))return false;if(u.key==='guard')return n===1&&u.state==='ready'&&this.canUse(u,1,'name')&&this.guardTargets(u).length>0;const pending=u.state==='deploying'&&this.remaining(u)>0;if(u.key==='hell'&&n===1)return pending&&this.remaining(u)<5&&this.canUse(u,1,'name')&&this.p[u.owner].deck.some(x=>x.kind==='unit');if(u.key==='hell'&&n===3)return pending&&this.canUse(u,3,'name')&&this.effects.some(e=>e.owner!==u.owner&&e.at>this.now);if(u.key==='furnace')return n===1&&pending&&this.remaining(u)>=2&&this.p[u.owner].board.some(x=>x?.state==='deploying');if(u.key==='amulet')return n===1&&pending&&this.p[u.owner].board.some(x=>x?.state==='deploying');if(['sacrifice','rebirth'].includes(u.key))return n===1&&u.state==='ready'&&this.p[u.owner].board.some(x=>x?.kind==='unit'&&x.id!==u.id);if(u.key==='demon')return n===1&&u.state==='ready'&&this.canUse(u,1);return false;}
abilityTargets(u,n){if(!u)return[];if(u.key==='guard')return this.guardTargets(u);if(u.key==='hell'&&n===1)return this.p[u.owner].deck.filter(x=>x.kind==='unit');if(['furnace','amulet'].includes(u.key))return this.p[u.owner].board.filter(x=>x?.state==='deploying');if(['sacrifice','rebirth'].includes(u.key))return this.p[u.owner].board.filter(x=>x?.kind==='unit'&&x.id!==u.id);return[];}
useAbility(o,id,n,targetId){if(!this.running||this.ended)return false;const u=this.sourceOnField(id);if(u?.owner!==o||!this.canAbility(u,n))return false;const targets=this.abilityTargets(u,n);if(targets.length&&!targets.some(x=>x.id===targetId))return false;if(u.key==='guard'){this.spend(u,1,'name');this.activate(u,'guard1',{eventId:targetId});}if(u.key==='hell'){this.spend(u,n,'name');this.activate(u,'hell'+n,n===1?{deckId:targetId}:{});}if(u.key==='furnace'){u.readyAt-=2;this.activate(u,'furnace1',{target:{owner:o,id:targetId}});}if(u.key==='amulet'){this.sendGrave(targets.find(x=>x.id===targetId));this.activate(u,'amulet1');}if(['sacrifice','rebirth','demon'].includes(u.key)){if(u.key==='demon')this.spend(u,1);const data=u.key==='demon'?{damage:u.atk+u.hp}:{target:{owner:o,id:targetId}};this.sendGrave(u);this.activate(u,u.key+'1',data);}this.drain();return true;}
choiceOptions(c){const loc=this.locate(c.sourceId),u=loc?.u;if(!u||c.turn!==this.turn||c.until<this.now)return[];if(c.code==='imp2')return loc.zone==='board'&&u.state==='ready'&&this.canUse(u,2)?this.p[c.owner].deck.filter(x=>x.kind==='unit').map(x=>({value:x.id,label:this.c.cards[x.key].short})):[];if(loc.zone!=='grave')return[];if(c.code!=='imp3'&&!this.canUse(u,2,'name'))return[];if(c.code==='imp3')return[{value:1,label:'除外学徒，获得迟燃铭文'}];if(c.code==='demon2')return[{value:10,label:'当前回合 +10秒'},{value:-10,label:'当前回合 −10秒'}];const kind=c.code==='sacrifice2'?'spell':'unit';return this.p[c.owner].deck.filter(x=>x.kind===kind).map(x=>({value:x.id,label:this.c.cards[x.key].short}));}
choose(o,id,value){if(!this.running||this.ended)return false;const c=this.choices.find(x=>x.id===id&&x.owner===o);if(!c||!this.choiceOptions(c).some(x=>x.value===value))return false;const u=this.locate(c.sourceId).u;this.choices=this.choices.filter(x=>x.id!==id);if(c.code==='imp2'){this.spend(u,2);this.activate(u,'imp2',{deckId:value});}else{if(c.code!=='imp3')this.spend(u,2,'name');this.banish(u);this.activate(u,c.code,{value,deckId:value,deckKey:this.p[o].deck.find(x=>x.id===value)?.key});}this.drain();return true;} skip(o,id){this.choices=this.choices.filter(c=>c.id!==id||c.owner!==o);}
detach(u){const loc=this.locate(u.id);if(!loc)return;const i=loc.p[loc.zone].findIndex(x=>x?.id===u.id);if(loc.zone==='board')loc.p.board[i]=null;else loc.p[loc.zone].splice(i,1);this.events=this.events.filter(e=>e.source.id!==u.id&&e.target.id!==u.id);}
sendGrave(u){if(!u||this.locate(u.id)?.zone==='grave')return;const fromField=this.locate(u.id)?.zone==='board';const listeners=this.field().filter(x=>x.key==='furnace'&&x.owner===u.owner&&x.id!==u.id);this.detach(u);u.state='grave';this.p[u.owner].grave.push(u);this.log(this.p[u.owner].name+'「'+this.c.cards[u.key].short+'」送墓');if(u.key==='guard'&&fromField&&this.canUse(u,2,'name')){this.spend(u,2,'name');this.activate(u,'guard2');}if(u.kind==='unit'){this.graveCount[u.owner]++;for(const f of listeners)this.activate(f,'furnace2');if(u.key==='imp')this.offer(u,'imp3');if(['sacrifice','rebirth','demon'].includes(u.key)&&this.canUse(u,2,'name'))this.offer(u,u.key+'2');}if(u.key==='hell'&&this.canUse(u,2,'name')){this.spend(u,2,'name');this.activate(u,'hell2',{countTurn:this.turn});}}
banish(u,listeners){const ls=listeners??this.field().filter(x=>x.key==='amulet'&&x.owner===u.owner);this.detach(u);u.state='exiled';this.exiled.push({...u,turn:this.turn,time:this.now});this.metrics.exiled[u.owner]++;this.log(this.p[u.owner].name+'「'+this.c.cards[u.key].short+'」除外');if(u.kind==='unit')for(const a of ls.filter(x=>x.owner===u.owner))this.activate(a,'amulet2',{targetTurn:this.turn+(u.owner===this.active?(this.closing?2:0):1)});}
damage(t,n){if(!t)return;if(t===this.p[t.owner]&&this.turn<(t.guardUntilTurn||0)){this.log(this.p[t.owner].name+'灰盾护誓：角色伤害降为0');return;}t.hp-=n;} moveDeckGrave(o,id){const u=this.p[o].deck.find(x=>x.id===id&&x.kind==='unit');if(u)this.sendGrave(u);else this.log('所选卡已不在卡组，效果落空');}
resolveEffect(e){const{owner:o,code,data:d}=e,u=this.sourceOnField(e.sourceId);this.log('结算「'+this.c.cards[e.key].short+'」'+code.replace(/\D/g,''));switch(code){case'ember2':this.damage(this.p[1-o],1);break;case'echo2':this.p[o].hp=Math.min(this.p[o].maxHp,this.p[o].hp+2);break;case'guard2':this.p[o].guardUntilTurn=this.turn+(this.active===o?2:1);this.log(this.p[o].name+'获得灰盾护誓：直到己方下回合开始，角色受到的伤害为0');break;
case'guard1':{const a=this.events.find(x=>x.id===d.eventId);if(u?.state==='ready'&&a&&a.target.owner===o&&a.target.id!==u.id&&this.get(a.target)?.kind==='unit'){a.target=this.ref(o,u);this.log('灰盾守誓者接替攻击目标');}else this.log('守卫拦截落空：攻击已结束或守卫已离场');break;}
case'recall':{const t=d.target,zone=t?.zone==='grave'?this.p[o].grave:this.exiled;const i=zone.findIndex(x=>x.id===t?.id&&x.owner===o&&x.kind==='unit');if(i<0)this.log('余烬招还落空：目标已离开原区域');else if(this.p[o].hand.length>=this.c.handLimit)this.log('余烬招还失败：手牌已满，目标留在原区域');else{const card=zone.splice(i,1)[0];card.state='hand';this.p[o].hand.push(card);this.onCardReturned(card);this.log('余烬招还：'+this.c.cards[card.key].short+'回到手牌，需重新部署');}if(u)this.sendGrave(u);break;}
case'imp1':this.addGenerated(o,'ember');break;case'ember':case'echo':{const t=this.get(d.target);if(t?.state==='deploying')t.readyAt=Math.max(this.now,t.readyAt+(code==='echo'?3:-3));break;}case'imp2':case'hell1':this.moveDeckGrave(o,d.deckId);break;case'hell2':this.damage(this.p[1-o],(this.graveLedger[d.countTurn]?.[o]||0)*3);break;case'hell3':if(u?.state==='deploying')u.readyAt+=5;break;case'furnace1':{const t=this.get(d.target);if(t?.state==='deploying')this.sendGrave(t);break;}case'furnace2':this.damage(this.p[1-o],1);break;case'amulet1':if(u?.state==='deploying')u.readyAt+=3;break;case'amulet2':if(this.active===o&&this.turn>=d.targetTurn)this.turnEndsAt+=3;else this.p[o].bank+=3;break;case'ritual':this.search(o,'ember');this.search(o,'echo');if(u)this.sendGrave(u);break;case'imp3':this.addGenerated(o,'echo');break;case'sacrifice1':case'rebirth1':{const t=this.get(d.target);if(t?.kind==='unit'){if(code==='sacrifice1')t.atk+=2;else{t.hp+=2;t.maxHp+=2;}}break;}case'sacrifice2':case'rebirth2':{const key=d.deckKey||this.p[o].deck.find(x=>x.id===d.deckId)?.key;if(key)this.search(o,key,this.c.cards[e.key].short,d.deckId);break;}case'demon1':this.damage(this.p[1-o],d.damage);break;case'demon2':this.turnEndsAt=Math.max(this.now,this.turnEndsAt+d.value);break;}}
resolve(u){if(u.kind==='unit'){u.state='ready';u.rechargeAt=this.now+this.c.firstAttackDelay;this.log(this.p[u.owner].name+'「'+this.c.cards[u.key].short+'」登场');if(u.key==='imp'&&this.canUse(u,2))this.offer(u,'imp2');}else if(['ritual','recall'].includes(u.key)){u.state='resolving';this.activate(u,u.key,u.key==='recall'?{target:u.recallTarget}:{});}else this.sendGrave(u);}
attackTargets(o){if(this.turn===1)return [];const units=this.p[1-o].board.filter(u=>u?.kind==='unit');return[...(!units.length?[this.ref(1-o)]:[]),...units.map(u=>this.ref(1-o,u))];}
attack(o,id,target){const u=this.get({owner:o,id});if(this.turn===1||o!==this.active||!this.running||this.ended||u?.state!=='ready'||u.kind!=='unit'||u.charges<1||this.events.some(e=>e.source.id===id)||!this.attackTargets(o).some(r=>r.id===target?.id&&r.owner===target?.owner))return false;u.charges--;if(!u.charges)u.rechargeAt=this.now+this.c.attackCooldown;this.events.push({id:this.id(),owner:o,source:this.ref(o,u),target,at:this.now+this.c.attackWindup});this.metrics.attacks[o]++;return true;}
clean(){const dead=this.field().filter(u=>u.kind==='unit'&&u.hp<=0).sort((a,b)=>Number(b.owner===this.active)-Number(a.owner===this.active)||a.id-b.id);for(const u of dead)this.sendGrave(u);this.events=this.events.filter(e=>this.get(e.source)&&this.get(e.target));this.choices=this.choices.filter(c=>c.turn===this.turn&&c.until>=this.now&&this.choiceOptions(c).length);}
finish(checkTime=true){if(this.ended)return;if(this.p.some(p=>p.hp<=0)||(checkTime&&this.now>=this.c.matchSeconds-1e-8)){this.ended=true;this.running=false;const[a,b]=this.p;this.result=a.hp<=0&&b.hp<=0?'平局':a.hp<=0?'对手获胜':b.hp<=0?'我方获胜':a.hp===b.hp?'时间到 · 平局':a.hp>b.hp?'时间到 · 我方获胜':'时间到 · 对手获胜';this.log(this.result);}}
prepareTriggerChoice(){
 if(!this.interactiveTriggers||this.confirmingTriggers||this.ended)return false;
 if(this.triggerRequest)return true;
 for(const owner of [this.active,1-this.active]){if(owner===0?this.c.aiVsAi:this.c.bot)continue;
 const choices=this.choices.filter(c=>c.owner===owner&&this.choiceOptions(c).length);
 if(choices.length){this.triggerRequest={owner,ids:choices.map(c=>c.id)};this.running=false;this.acc=0;return true;}}
 return false;
}
confirmTriggers(owner,selections){
 const r=this.triggerRequest;if(!r||r.owner!==owner||!Array.isArray(selections)||new Set(selections.map(s=>s.id)).size!==selections.length||selections.some(s=>!r.ids.includes(s.id)))return false;
 const trial=Object.assign(Object.create(Game.prototype),JSON.parse(JSON.stringify(this)));trial.used=new Set(this.used);trial.graveLedger[trial.turn]=trial.graveCount;trial.confirmingTriggers=true;trial.running=true;trial.triggerRequest=null;
 for(const s of selections)if(!trial.choose(owner,s.id,s.value))return false;
 for(const id of r.ids)trial.skip(owner,id);
 trial.confirmingTriggers=false;trial.acc=0;Object.assign(this,trial);this.prepareEffectOrder();return true;
}
prepareEffectOrder(){
 if(this.prepareTriggerChoice())return true;if(!this.interactiveOrdering||this.ended)return false;if(this.orderRequest)return true;
 const groups=new Map();for(const e of this.effects){if(e.orderConfirmed)continue;const key=e.owner+':'+e.createdAt;const list=groups.get(key)||[];list.push(e);groups.set(key,list);}
 const batches=[...groups.values()].filter(x=>x.length>1||(this.interactiveTriggers&&['breaker1','imp1','ember','echo','ritual','recall','hell2','furnace2','amulet2','guard2','veteran1','recorder2'].includes(x[0].code))).sort((a,b)=>a[0].at-b[0].at||Number(b[0].owner===this.active)-Number(a[0].owner===this.active)||a[0].id-b[0].id);
 for(const batch of batches){const owner=batch[0].owner,ids=batch.map(e=>e.id).sort((a,b)=>a-b);if(owner===0?this.c.aiVsAi:this.c.bot){this.applyEffectOrder(owner,ids);continue;}
 this.orderRequest={owner,ids,createdAt:batch[0].createdAt};this.running=false;this.acc=0;this.log(this.p[owner].name+'选择同一时点效果的发动顺序（后发动先结算）');return true;}
 return false;
}
applyEffectOrder(owner,ids){const slots=[...ids].sort((a,b)=>a-b);ids.forEach((id,i)=>{const e=this.effects.find(x=>x.id===id);e.orderConfirmed=true;e.sortId=slots[slots.length-1-i];e.chainLink=i+1;});this.log(this.p[owner].name+'发动顺序：'+ids.map((id,i)=>{const e=this.effects.find(x=>x.id===id);return (i+1)+'.'+this.c.cards[e.key].short+e.code.replace(/\D/g,'');}).join(' → ')+'；逆序结算');}
confirmEffectOrder(owner,ids){const r=this.orderRequest;if(!r||r.owner!==owner||!Array.isArray(ids)||ids.length!==r.ids.length||new Set(ids).size!==ids.length||ids.some(id=>!r.ids.includes(id)||!this.effects.some(e=>e.id===id)))return false;
 this.applyEffectOrder(owner,ids);this.orderRequest=null;this.acc=0;this.running=true;this.prepareEffectOrder();return true;
}

drain(){if(this.confirmingTriggers)return;while(!this.ended){const queue=[...this.field().filter(u=>u.state==='deploying'&&u.readyAt<=this.now+1e-8).map(u=>({type:'deploy',at:u.readyAt,owner:u.owner,id:u.id,u})),...this.events.filter(e=>e.at<=this.now+1e-8).map(e=>({...e,type:'attack',e})),...this.effects.filter(e=>e.at<=this.now+1e-8).map(e=>({...e,type:'effect',e}))];queue.sort((a,b)=>Math.ceil((a.at-1e-8)*20)-Math.ceil((b.at-1e-8)*20)||((a.e?.chainId&&a.e.chainId===b.e?.chainId)?a.e.chainRank-b.e.chainRank:Number(b.owner===this.active)-Number(a.owner===this.active))||(a.sortId??a.id)-(b.sortId??b.id));const n=queue[0];if(!n)break;if(n.type!=='deploy'&&this.prepareTriggerChoice())break;if(n.e&&n.e.at>this.now+1e-8)continue;if(n.type==='deploy')this.resolve(n.u);else if(n.type==='effect'){this.effects=this.effects.filter(e=>e.id!==n.id);this.resolveEffect(n.e);}else{this.events=this.events.filter(e=>e.id!==n.id);const a=this.get(n.source),b=this.get(n.target);if(a&&b){if(n.target.id==='hero'&&this.p[n.target.owner].board.some(u=>u?.kind==='unit')){this.log('直接攻击取消：对方场上出现怪物，已消耗次数不返还');continue;}this.combatHits.push({id:n.id,time:this.now,source:{...n.source},target:{...n.target},damage:a.atk});if(this.combatHits.length>64)this.combatHits.shift();const attackPower=a.atk,defendPower=b.kind==='unit'?b.atk:0,attackerHp=a.hp;this.battleDamage(b,attackPower,a);if(b.kind==='unit')this.battleDamage(a,defendPower,b);this.combatHits.at(-1).counterDamage=Math.max(0,attackerHp-a.hp);this.metrics.hits[a.owner]++;}}this.clean();this.finish(false);}}
endTurn(){if(this.events.length){this.log('回合结束，尚未命中的攻击取消，不返还次数');this.events=[];}this.closing=true;const pending=this.field().filter(u=>u.state==='deploying'),listeners=this.field().filter(u=>u.key==='amulet');for(const u of pending)this.banish(u,listeners);this.closing=false;this.log('第 '+this.turn+' 回合结束 · 双方未完成部署全部除外');this.turn++;this.active=1-this.active;this.turnEndsAt=this.now+this.c.turnSeconds+this.p[this.active].bank;this.p[this.active].bank=0;this.graveCount=[0,0];this.graveLedger[this.turn]=this.graveCount;this.used.clear();this.choices=[];this.log('第 '+this.turn+' 回合 · '+this.p[this.active].name+'优先');if(this.autoRoundPause&&!this.c.aiVsAi){this.roundPausePending=this.turn;this.running=false;this.acc=0;}}
requestEndTurn(o){if(!this.running||this.ended||o!==this.active)return false;if(this.events.length||this.effects.length)return false;this.endTurn();this.clean();return true;}
step(){this.now=+(this.now+.05).toFixed(6);const other=this.p[1-this.active];other.nextDraw+=.05;for(const u of other.board.filter(Boolean)){if(u.state==='deploying')u.readyAt+=.05;if(u.state==='ready'&&Number.isFinite(u.rechargeAt))u.rechargeAt+=.05;}for(const p of this.p)if(p.owner===this.active&&this.now+1e-8>=p.nextDraw){this.draw(p.owner);p.nextDraw+=this.c.drawInterval;}this.drain();if(this.ended||this.prepareEffectOrder())return;for(const u of this.field())if(u.owner===this.active&&u.state==='ready'&&u.charges===0&&u.rechargeAt<=this.now+1e-8)u.charges=this.c.attacksPerRecharge;if(this.now>=this.turnEndsAt-1e-8)this.endTurn();this.clean();this.finish();for(const o of [this.active,1-this.active])if(!this.ended&&(o===0?this.c.aiVsAi:this.c.bot)&&this.now+1e-8>=this.p[o].nextBot){this.p[o].nextBot=this.now+this.c.botInterval;this.bot(o);}}
tick(dt){if(this.roundPausePending){this.running=false;return;}if(!this.running||this.ended)return;if(this.prepareEffectOrder())return;this.acc+=Math.max(0,dt);while(this.acc+1e-9>=.05&&this.running){if(this.prepareEffectOrder())break;this.acc-=.05;this.step();}if(this.running)this.prepareEffectOrder();}
aiPick(items,score){return items.map(x=>({x,score:score(x)})).filter(x=>Number.isFinite(x.score)).sort((a,b)=>b.score-a.score||(a.x.id??a.x.value??0)-(b.x.id??b.x.value??0))[0];}
aiView(o){const p=this.p[o],field=p.board.filter(Boolean);return {p,field,ready:field.filter(u=>u.kind==='unit'&&u.state==='ready'),pending:field.filter(u=>u.state==='deploying'),budget:Math.max(0,Math.min(this.turnEndsAt,this.c.matchSeconds)-this.now),r:this.c.responseWindow};}
aiReason(o,text){this.log(this.p[o].name+' AI：'+text);}

handAbility(o,id){const u=this.p[o].hand.find(x=>x.id===id);if(!this.running||this.ended||o!==this.active||!u||!['ember','echo'].includes(u.key)||!this.canUse(u,2,'name'))return false;this.spend(u,2,'name');this.sendGrave(u);this.activate(u,u.key+'2');return true;}
guardTargets(u){return this.events.filter(e=>e.owner!==u.owner&&e.target.owner===u.owner&&e.target.id!==u.id&&this.get(e.target)?.kind==='unit'&&e.at>this.now).map(e=>({id:e.id,key:this.get(e.target).key}));}
recallOptions(o){const marks=this.p[o].hand.filter(x=>['ember','echo'].includes(x.key));const result=[];if(marks.length)for(const u of this.p[o].grave.filter(x=>x.kind==='unit'))result.push({zone:'grave',id:u.id,key:u.key,costIds:marks.slice(0,1).map(x=>x.id)});if(marks.length>=2&&!this.recallExileUsed[o])for(const u of this.exiled.filter(x=>x.owner===o&&x.kind==='unit'))result.push({zone:'exiled',id:u.id,key:u.key,costIds:marks.slice(0,2).map(x=>x.id)});return result;}
validRecall(u,t){if(!t||!this.canUse(u,1,'name')||!['grave','exiled'].includes(t.zone))return false;const n=t.zone==='grave'?1:2;if(t.zone==='exiled'&&this.recallExileUsed[u.owner])return false;const cards=t.zone==='grave'?this.p[u.owner].grave:this.exiled;if(!cards.some(x=>x.id===t.id&&x.owner===u.owner&&x.kind==='unit'))return false;return Array.isArray(t.costIds)&&t.costIds.length===n&&new Set(t.costIds).size===n&&t.costIds.every(id=>this.p[u.owner].hand.some(x=>x.id===id&&['ember','echo'].includes(x.key)));}
expansionBot(o){
 for(const u of this.p[o].board.filter(x=>x?.key==='guard'))if(this.canAbility(u,1)){const e=this.events.find(e=>this.guardTargets(u).some(t=>t.id===e.id)&&e.at>this.now+this.c.responseWindow&&((this.get(e.source)?.atk||0)>=this.get(e.target).hp||this.get(e.target).atk>u.atk));if(e&&this.useAbility(o,u.id,1,e.id))this.aiReason(o,'守卫拦截攻击，保护主力');}
 if(o!==this.active)return false;
 const recall=this.p[o].hand.find(x=>x.key==='recall'&&this.canUse(x,1,'name'));
 if(recall&&this.p[o].board.includes(null)&&this.turnEndsAt-this.now>this.c.cards.recall.deploy*this.c.deployScale+this.c.responseWindow){const choices=this.recallOptions(o).filter(x=>x.key!=='demon'||this.turnEndsAt-this.now>45);const pick=this.aiPick(choices,x=>({guard:9,imp:8,sacrifice:7,rebirth:7,demon:5}[x.key]||0)-(x.zone==='exiled'?3:0));if(pick&&this.p[o].board.filter(x=>x?.kind==='unit').length<3&&this.play(o,recall.id,pick.x)){this.aiReason(o,'消耗多余铭文，回收怪物重新部署');return true;}}
 for(const u of this.p[o].hand){if(!['ember','echo'].includes(u.key)||!this.canUse(u,2,'name'))continue;const lethal=u.key==='ember'&&this.p[1-o].hp<=1;const excess=this.p[o].hand.filter(x=>x.key===u.key).length>=2;const unneeded=this.aiPlan(o,u.key).score<=0;if((lethal||((excess||unneeded)&&(u.key==='ember'||this.p[o].hp<=this.p[o].maxHp-2)))&&this.handAbility(o,u.id)){this.aiReason(o,u.key==='ember'?'余烬转化为伤害':'回响转化为生命');return true;}}
 return false;
}

aiPlan(o,key){const v=this.aiView(o),d=this.c.cards[key],duration=d.deploy*this.c.deployScale,free=v.p.hand.length<this.c.handLimit;
 if(key==='recall')return {score:-100};if(d.unique&&v.field.some(u=>u.key===key))return {score:-100};
 if(d.target){const best=this.aiPick(v.pending,t=>{const rem=this.remaining(t);if(rem<=v.r+.05)return -100;
 if(key==='ember'){if(t.kind==='unit')return 7+(rem>v.budget&&rem-3<=v.budget?8:0)+(t.key==='demon'?3:0);if(t.key==='hell')return this.graveCount[o]>0?6+this.graveCount[o]:-10;if(t.key==='ritual')return free?4:-10;return -10;}
 if(key==='echo'){if(!['furnace','amulet','hell'].includes(t.key)||rem+3>v.budget)return -10;if(t.key==='hell')return this.graveCount[o]*3>=this.p[1-o].hp?-20:(rem<4&&v.pending.some(x=>x.kind==='unit')?4:-5);return rem<5&&v.pending.some(x=>x.kind==='unit')?7:-5;}return -100;});return best?{score:best.score,target:this.ref(o,best.x)}:{score:-100};}
 if(duration>v.budget){const core=v.pending.find(u=>['furnace','amulet'].includes(u.key)&&this.remaining(u)>v.r+2);const noFodder=!v.pending.some(u=>u.kind==='unit');return {score:d.kind==='unit'&&core&&noFodder&&v.budget>2*v.r+2?2:-100};}
 if(d.kind==='unit')return {score:({imp:9,sacrifice:7,rebirth:7,demon:13,guard:10}[key]||5)+(v.ready.length===0?5:0)};
 if(key==='ritual'){const found=['ember','echo'].filter(k=>v.p.deck.some(x=>x.key===k)).length;if(!found||v.p.hand.length-1+found>this.c.handLimit)return {score:-20};return {score:found*2+(v.pending.length?2:0)};}
 if(key==='hell')return {score:this.graveCount[o]>0?7+Math.min(12,this.graveCount[o]*2):(v.p.deck.some(x=>x.kind==='unit')?5:-10)};
 if(key==='furnace')return {score:v.pending.some(x=>x.kind==='unit')?8:v.p.hand.some(x=>x.kind==='unit')?4:-10};
 if(key==='amulet')return {score:v.pending.some(x=>x.kind==='unit')?5:v.p.hand.some(x=>x.kind==='unit')?2:-10};return {score:-10};}
aiMillScore(o,u){const v=this.aiView(o);if(u.key==='demon'){const need=v.pending.some(x=>this.remaining(x)>v.budget);return this.canUse(u,2,'name')?(need?15:3):-3;}
 if(u.key==='sacrifice')return this.canUse(u,2,'name')&&v.p.hand.length<this.c.handLimit&&v.p.deck.some(x=>x.kind==='spell')?9:1;
 if(u.key==='rebirth')return this.canUse(u,2,'name')&&v.p.hand.length<this.c.handLimit&&v.p.deck.some(x=>x.kind==='unit'&&x.id!==u.id)?8:1;
 if(u.key==='imp')return v.p.hand.length<this.c.handLimit?6:0;return 0;}
aiTimeChoice(o){const v=this.aiView(o),ending=this.active===o;
 const lethalThreat=this.events.some(e=>e.target.owner===o&&e.target.id==='hero'&&(this.get(e.source)?.atk||0)>=this.p[o].hp);
 if(!ending&&typeof this.requestEndTurn==='function')return -10;
 if(lethalThreat&&v.budget<=10)return -10;
 const needs=v.pending.filter(u=>this.remaining(u)>v.budget&&this.remaining(u)<=v.budget+10).length;
 if(needs>0||ending)return 10;
 return -10;}
bot(o){if(!this.running||this.ended)return;const expansionActed=this.expansionBot(o);
 // Trigger choices are evaluated before ordinary actions, without reading the enemy hand/deck.
 for(const c of [...this.choices].filter(c=>c.owner===o&&!['garrison','chronicle','spellchronicle'].includes(this.c.cards[c.key]?.faction))){const opts=this.choiceOptions(c);if(!opts.length)continue;let pick;
 if(c.code==='demon2')pick=opts.find(x=>x.value===this.aiTimeChoice(o));
 else if(c.code==='imp3'){if(this.p[o].hand.length<this.c.handLimit)pick=opts[0];}
 else if(c.code==='imp2'){pick=this.aiPick(opts,x=>this.aiMillScore(o,this.p[o].deck.find(u=>u.id===x.value)))?.x;}
 else if(this.p[o].hand.length<this.c.handLimit){const ranked=this.aiPick(opts,x=>{const u=this.p[o].deck.find(u=>u.id===x.value);return this.aiPlan(o,u.key).score+(u.kind==='unit'&&this.aiView(o).ready.length===0?4:0);});if(ranked&&ranked.score>0)pick=ranked.x;}
 if(pick&&this.choose(o,c.id,pick.value))this.aiReason(o,'选择 '+pick.label+'（'+this.c.cards[c.key].short+'）');}
 // Explicit responses remain available outside the controller's turn.
 for(const u of [...this.p[o].board].filter(Boolean))if(this.canAbility(u,3)){const v=this.aiView(o),rem=this.remaining(u);if(rem>v.r&&rem<5&&rem+5<=v.budget&&this.graveCount[o]*3<this.p[1-o].hp&&v.pending.some(x=>x.kind==='unit'))if(this.useAbility(o,u.id,3))this.aiReason(o,'延长余火，等待己方怪物送墓');}
 if(typeof this.requestEndTurn==='function'&&this.active!==o)return;
 // At most one ordinary active effect per decision, avoiding mass sacrifices in one tick.
 let used=false;
 for(const u of [...this.p[o].board].filter(Boolean)){if(used||!this.canAbility(u,1))continue;const v=this.aiView(o);let target,reason='';
 if(u.key==='hell'){target=this.aiPick(this.abilityTargets(u,1),x=>this.aiMillScore(o,x))?.x;reason='余火送墓，积累伤害并触发墓地效果';}
 if(['furnace','amulet'].includes(u.key)){const rem=this.remaining(u);const candidates=this.abilityTargets(u,1).filter(t=>t.id!==u.id&&t.kind==='unit'&&!this.effects.some(e=>e.code==='furnace1'&&e.data.target?.id===t.id));const ranked=this.aiPick(candidates,t=>{const left=this.remaining(t),doomed=left>v.budget;const trigger=t.key==='imp'||(['sacrifice','rebirth','demon'].includes(t.key)&&this.canUse(t,2,'name'));return (doomed?8:0)+(trigger?5:0)-(left<=v.r+1?8:0);});if(ranked&&ranked.score>3&&(u.key==='furnace'?rem>2+v.r:rem>v.r&&rem<5&&rem+3<=v.budget)){target=ranked.x;reason='用部署中的怪物支付代价，保留核心并获取墓地收益';}}
 if(['sacrifice','rebirth'].includes(u.key)){const threatened=this.events.filter(e=>e.target.id===u.id).reduce((n,e)=>n+(this.get(e.source)?.atk||0),0)>=u.hp;const ranked=this.aiPick(this.abilityTargets(u,1),t=>t.state==='ready'?t.atk+(u.key==='rebirth'&&t.hp<t.maxHp?4:0):this.remaining(t)<=2?1:-10);if(ranked&&ranked.score>0&&v.ready.length>=2&&(threatened||u.charges===0)){target=ranked.x;reason='保留场面，用已攻击或受威胁的怪物强化主力';}}
 if(u.key==='demon'){const damage=u.atk+u.hp,threatened=this.events.filter(e=>e.target.id===u.id).reduce((n,e)=>n+(this.get(e.source)?.atk||0),0)>=u.hp;if(damage>=this.p[1-o].hp||threatened){used=this.useAbility(o,u.id,1);if(used)this.aiReason(o,damage>=this.p[1-o].hp?'魔神献祭可直接斩杀':'魔神即将被击杀，先转化为伤害');}continue;}
 if(target){used=this.useAbility(o,u.id,1,target.id);if(used)this.aiReason(o,reason);}}
 // Assign attacks without stacking needless damage onto a target already covered by incoming attacks.
 for(const u of [...this.p[o].board].filter(Boolean)){if(u.state!=='ready'||u.kind!=='unit'||u.charges<1||this.effects.some(e=>e.owner===o&&e.code==='relief1'&&e.data.targetId===u.id))continue;const ranked=this.aiPick(this.attackTargets(o),ref=>{const t=this.get(ref);if(ref.id==='hero')return this.turn<(t.guardUntilTurn||0)?-100:100;const incoming=this.events.filter(e=>e.target.id===t.id).reduce((n,e)=>n+(this.get(e.source)?.atk||0),0);if(incoming>=t.hp)return -100;const kill=u.atk>=t.hp-incoming;const revenge=t.atk>=u.hp;return (kill?25:0)+t.atk*2+(t.state==='ready'?4:0)-(revenge&&!kill?20:0)-(t.hp-incoming)*.1;});if(ranked&&ranked.score>0)this.attack(o,u.id,ranked.x);}
 if(expansionActed||!this.p[o].board.includes(null))return;
 const ranked=this.aiPick(this.p[o].hand.filter(h=>h.noDeployTurn!==this.turn&&!this.effects.some(e=>e.owner===o&&e.code==='relief1'&&e.data.handId===h.id)),h=>this.aiPlan(o,h.key).score);if(ranked&&ranked.score>0){const h=ranked.x,plan=this.aiPlan(o,h.key);if(this.play(o,h.id,plan.target))this.aiReason(o,'部署 '+this.c.cards[h.key].short+'，按当前回合余时与场面收益选择');}
}
export(){return{version:'turnbased-pve-chain-4',mode:'alternating-turns',variant:'priority-chain',chainWindow:this.chainWindow,aiPolicy:'relief-rotation-v3',interactiveOrdering:this.interactiveOrdering,orderRequest:this.orderRequest,triggerRequest:this.triggerRequest,effects:this.effects,config:this.c,time:this.now,turn:this.turn,active:this.active,turnEndsAt:this.turnEndsAt,result:this.result||'未结束',players:this.p,graveCount:this.graveCount,recallExileUsed:this.recallExileUsed,exiled:this.exiled,metrics:this.metrics,searchResults:this.searchResults,log:this.history};}}
// Garrison expansion: rotating units, battle replacement and shared trigger choices.
const baseGarrison={};for(const name of ['play','resolve','choiceOptions','choose','canAbility','abilityTargets','useAbility','resolveEffect','clean','sendGrave','endTurn','bot','aiPlan','skip','confirmTriggers'])baseGarrison[name]=Game.prototype[name];
Object.assign(Game.prototype,{
 isGarrison(u){return u&&this.c.cards[u.key]?.faction==='garrison'&&u.kind==='unit';},
 readyGarrison(o){return this.p[o].board.filter(u=>this.isGarrison(u)&&u.state==='ready'&&u.hp>0);},
 pendingGarrison(o){return this.p[o].board.filter(u=>this.isGarrison(u)&&u.state==='deploying');},
 canBounce(u){return u&&this.sourceOnField(u.id)&&this.p[u.owner].hand.length<this.c.handLimit;},
 beatOffer(u,code,data={}){const n=+code.slice(-1);if(u.key==='breaker'&&n===3){if(u.negationUsed)return;}else if(!(u.key==='veteran'&&n===3)&&!this.canUse(u,n,u.key==='veteran'?'card':'name'))return;const c={id:this.id(),owner:u.owner,sourceId:u.id,key:u.key,code,data,until:this.now+this.c.choiceWindow,turn:this.turn};if(this.choiceOptions(c).length)this.choices.push(c);return c;},
 warChange(u,n){const old=u.war||0;u.war=Math.max(0,Math.min(3,old+n));u.atk+=u.war-old;},
 warEvent(o,except){for(const v of this.readyGarrison(o).filter(v=>v.key==='vet'+'eran'&&v.id!==except))this.activate(v,'veteran1');},
 bounce(u,lock=false,forced=false){if(!u||!this.sourceOnField(u.id)||(!forced&&!this.canBounce(u)))return false;const o=u.owner,key=u.key;this.detach(u);const d=this.c.cards[key];Object.assign(u,{state:'hand',atk:d.atk,hp:d.hp,maxHp:d.hp,war:0,charges:0,shield:0,debuff:0,battleDeath:false,rescueOffered:false,noDeployTurn:lock?this.turn:undefined});this.p[o].hand.push(u);this.onCardReturned(u);this.log(this.p[o].name+'「'+d.short+'」返回手牌');if(this.isGarrison(u))this.warEvent(o,u.id);if(key==='vanguard')this.beatOffer(u,'vanguard2');if(key==='bulwark')this.beatOffer(u,'bulwark2');if(key==='medic')this.beatOffer(u,'medic2');return true;},
 play(o,id,target,slot){const u=this.p[o].hand.find(u=>u.id===id);if(u?.noDeployTurn===this.turn)return false;const ok=baseGarrison.play.call(this,o,id,target,slot);if(ok){if(u.key==='vanguard')this.beatOffer(u,'vanguard1');if(u.key==='breaker'){u.negationUsed=false;if(this.canUse(u,1,'name')){this.spend(u,1,'name');this.activate(u,'breaker1');}}}return ok;},
 deployBeat(o,id,slot,reduction=0){const u=this.p[o].hand.find(u=>u.id===id);if(!this.isGarrison(u)||u.noDeployTurn===this.turn||!this.p[o].board.includes(null))return false;const active=this.active,running=this.running;this.active=o;this.running=true;let ok;try{ok=this.play(o,id,undefined,slot);}finally{this.active=active;this.running=running;}if(ok)u.readyAt=this.now+Math.max(1,this.c.cards[u.key].deploy*this.c.deployScale-reduction);return ok;},
 resolve(u){if(u.key==='relief'){u.state='resolving';this.beatOffer(u,'relief1');if(!this.choices.some(c=>c.sourceId===u.id&&c.code==='relief1'))this.sendGrave(u);return;}baseGarrison.resolve.call(this,u);if(this.isGarrison(u)&&u.state==='ready'){this.warEvent(u.owner,u.id);if(u.key==='medic')this.beatOffer(u,'medic1');}},
 choiceOptions(c){if(this.c.cards[c.key]?.faction!=='garrison')return baseGarrison.choiceOptions.call(this,c);const u=this.locate(c.sourceId)?.u;if(!u||c.turn!==this.turn||c.until<this.now||(c.code==='breaker3'?u.negationUsed:(!(u.key==='veteran'&&c.code==='veteran3')&&!this.canUse(u,+c.code.slice(-1),u.key==='veteran'?'card':'name'))))return[];const o=c.owner,p=this.p[o],ready=this.readyGarrison(o),pending=this.pendingGarrison(o),label=x=>this.c.cards[x.key].short+' #'+x.id,opts=xs=>xs.map(x=>({value:x.id,label:label(x),targetId:x.id}));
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
 case'relief1':{if(u.state!=='resolving')return[];return ready.filter(x=>this.canBounce(x)).flatMap(x=>p.hand.filter(h=>this.isGarrison(h)&&h.noDeployTurn!==this.turn).map(h=>({value:x.id*1000000+h.id,targetId:x.id,handId:h.id,label:label(x)+'回手 → 部署'+label(h)})));}
 case'veteran3':return u.hp<=0&&u.battleDeath&&(u.war||0)>=2?[{value:u.id,targetId:u.id,label:'移除2点战意，保留1点生命'}]:[];
 case'relief2':{const t=this.sourceOnField(c.data.victim);return u.state==='grave'&&t?.hp<=0&&t.battleDeath&&t.state==='ready'&&this.canBounce(t)?[{value:t.id,targetId:t.id,label:'除外接防，'+label(t)+'回手'}]:[];}
 }return[];},
 choose(o,id,value){const c=this.choices.find(c=>c.id===id&&c.owner===o);if(!c||this.c.cards[c.key]?.faction!=='garrison')return baseGarrison.choose.call(this,o,id,value);if(!this.running||this.ended)return false;const option=this.choiceOptions(c).find(x=>x.value===value);if(!option)return false;const u=this.locate(c.sourceId)?.u;if(!['veteran3','breaker3'].includes(c.code))this.spend(u,+c.code.slice(-1),u.key==='veteran'?'card':'name');this.choices=this.choices.filter(x=>x.id!==id);
 if(c.code==='veteran3'){this.warChange(u,-2);u.hp=1;u.battleDeath=false;u.rescueOffered=false;this.log('久战剑士移除2战意，代替攻击破坏');}
 else if(c.code==='relief2'){this.banish(u);this.bounce(this.sourceOnField(option.targetId));this.log('换防号角代替攻击破坏');}
 else if(c.code==='breaker3')this.negateWithBreaker(u,option.targetId);else {if(c.code==='bulwark1')this.sendGrave(u);this.activate(u,c.code,{...option});}
 this.drain();return true;},
 canAbility(u,n){if(u&&this.c.cards[u.key]?.faction==='garrison'){if(!this.sourceOnField(u.id)||u.state!=='ready'||u.hp<=0)return false;if(u.key==='breaker'&&n===3)return !u.negationUsed&&this.abilityTargets(u,n).length>0;if(!this.canUse(u,n,u.key==='veteran'?'card':'name'))return false;if(u.owner!==this.active)return false;if(u.key==='breaker'&&n===2)return this.abilityTargets(u,n).length>0;if(u.key==='vanguard'&&n===3)return this.abilityTargets(u,n).length>0;if(u.key==='veteran'&&n===2)return (u.war||0)>0&&this.abilityTargets(u,n).length>0;return false;}return baseGarrison.canAbility.call(this,u,n);},
 abilityTargets(u,n){if(u?.key==='breaker'&&n===2)return this.p[1-u.owner].board.filter(Boolean).map(t=>({id:t.id,key:t.key}));if(u?.key==='breaker'&&n===3)return this.effects.filter(e=>e.sourceId!==u.id||e.code!=='breaker3').map(e=>({id:e.id,key:e.key,label:this.p[e.owner].name+' '+this.c.cards[e.key].short+' '+e.code+'（无效）'}));if(u?.key==='vanguard'&&n===3)return this.field().filter(x=>x.kind==='unit'&&x.state==='ready'&&x.hp>0&&this.canBounce(x)).map(x=>({id:x.id,key:x.key,label:this.p[x.owner].name+' '+this.c.cards[x.key].short+' #'+x.id}));if(u?.key==='veteran'&&n===2)return this.p[u.owner].board.filter(x=>x?.kind==='unit'&&x.hp>0).map(x=>({id:x.id,key:x.key}));return baseGarrison.abilityTargets.call(this,u,n);},
 useAbility(o,id,n,targetId){const u=this.sourceOnField(id);if(!u||this.c.cards[u.key]?.faction!=='garrison')return baseGarrison.useAbility.call(this,o,id,n,targetId);if(!this.running||this.ended||u.owner!==o||!this.canAbility(u,n))return false;if(!this.abilityTargets(u,n).some(t=>t.id===targetId))return false;if(u.key==='breaker'&&n===3){this.negateWithBreaker(u,targetId);this.drain();return true;}this.spend(u,n,u.key==='veteran'?'card':'name');const data={targetId};if(u.key==='veteran'){data.amount=u.war;this.warChange(u,-u.war);}this.activate(u,u.key+n,data);this.drain();return true;},
 resolveEffect(e){if(this.c.cards[e.key]?.faction!=='garrison')return baseGarrison.resolveEffect.call(this,e);const o=e.owner,u=this.sourceOnField(e.sourceId),d=e.data,t=this.locate(d.targetId)?.u;this.log('结算「'+this.c.cards[e.key].short+'」'+e.code.slice(-1));
 switch(e.code){
 case'vanguard1':if(t?.key==='relief'&&this.p[o].deck.includes(t))this.search(o,'relief','踏雪斥候',t.id);break;
 case'vanguard2':case'bulwark2':if(t&&this.p[o].deck.includes(t))this.search(o,t.key,this.c.cards[e.key].short,t.id);break;
 case'vanguard3':if(t?.kind==='unit'&&t.state==='ready'&&t.hp>0)this.bounce(t);break;
 case'bulwark1':if(e.turn===this.turn){this.attackLockTurn=this.turn;this.log('持盾卫士：本回合双方不能发动攻击宣言，已宣言的攻击继续结算');}break;
 case'bulwark3':if(t?.state==='ready'&&this.sourceOnField(t.id)){t.shield=2;t.shieldTurn=this.turn;}break;
 case'medic1':if(t&&this.p[o].grave.includes(t)&&this.p[o].hand.length<this.c.handLimit){this.detach(t);t.state='hand';this.p[o].hand.push(t);this.onCardReturned(t);}break;
 case'medic2':if(t?.state==='ready'&&this.isGarrison(t)&&t.owner===o&&this.bounce(t))this.p[o].hp=Math.min(this.p[o].maxHp,this.p[o].hp+3);break;
 case'veteran1':if(u?.state==='ready')this.warChange(u,1);break;
 case'veteran2':if(t?.kind==='unit'&&t.owner===o&&this.sourceOnField(t.id))t.atk+=d.amount;break;
 case'breaker1':{const targets=this.field().filter(x=>x.id!==e.sourceId);let count=0;for(const x of targets)if(this.bounce(x,false,true))count++;this.log('破阵魔剑士①结算：'+count+'张牌回手（强制回手可暂时超过手牌上限）');break;}
 case'breaker2':if(t&&t.owner!==o&&this.sourceOnField(t.id))this.sendGrave(t);break;
 case'breaker3':{const effect=this.effects.find(x=>x.id===d.targetId);if(effect){this.effects=this.effects.filter(x=>x.id!==effect.id);this.log(this.c.cards[effect.key].short+'的效果被破阵魔剑士无效');const source=this.sourceOnField(effect.sourceId);if(source?.state==='resolving'&&!this.effects.some(x=>x.sourceId===source.id)&&!this.choices.some(x=>x.sourceId===source.id))this.sendGrave(source);}break;}
 case'relief1':{const h=this.p[o].hand.find(x=>x.id===d.handId),slot=this.p[o].board.findIndex(x=>x?.id===d.targetId);if(slot>=0&&t?.state==='ready'&&h&&this.bounce(t))this.deployBeat(o,h.id,slot,2);if(u)this.sendGrave(u);break;}
 }},
 battleDamage(t,n,attacker){if(!t)return;const reduction=t.shieldTurn===this.turn?(t.shield||0):0;if(reduction)t.shield=0;const damage=Math.max(0,n-reduction);this.damage(t,damage);if(t.kind==='unit'&&damage>0){if(t.hp<=0){t.battleDeath=true;t.battleKiller=attacker?.id;}}},
 clean(){for(const t of this.field().filter(u=>u.hp<=0&&u.battleDeath&&!u.rescueOffered)){t.rescueOffered=true;if(t.key==='veteran')this.beatOffer(t,'veteran3');if(this.isGarrison(t)&&t.state==='ready')for(const r of this.p[t.owner].grave.filter(x=>x.key==='relief'))this.beatOffer(r,'relief2',{victim:t.id});}
 this.choices=this.choices.filter(c=>this.choiceOptions(c).length);
 const held=this.field().filter(u=>u.hp<=0&&this.choices.some(c=>(c.code==='veteran3'&&c.sourceId===u.id)||(c.code==='relief2'&&c.data.victim===u.id))).map(u=>[u,u.hp]);for(const [u]of held)u.hp=1;
 // Keep replacement choices valid while the ordinary death cleanup runs.
 const choices=this.choices;this.choices=[];baseGarrison.clean.call(this);this.choices=[...choices,...this.choices];for(const [u,hp]of held)u.hp=hp;
 this.choices=this.choices.filter(c=>this.choiceOptions(c).length);for(const u of this.field().filter(u=>u.key==='relief'&&u.state==='resolving'))if(!this.choices.some(c=>c.sourceId===u.id)&&!this.effects.some(e=>e.sourceId===u.id))this.sendGrave(u);},
 sendGrave(u){const killer=u?.battleDeath&&u.hp<=0?this.sourceOnField(u.battleKiller):null;const result=baseGarrison.sendGrave.call(this,u);return result;},
 skip(o,id){const c=this.choices.find(c=>c.id===id&&c.owner===o);baseGarrison.skip.call(this,o,id);if(c?.code==='relief1'){const u=this.sourceOnField(c.sourceId);if(u)this.sendGrave(u);}},
 confirmTriggers(o,selections){const ok=baseGarrison.confirmTriggers.call(this,o,selections);if(ok){this.clean();if(!this.orderRequest)this.prepareEffectOrder();}return ok;},
 endTurn(){for(const u of this.field()){if(u.debuffTurn===this.turn){u.atk+=u.debuff||0;u.debuff=0;}u.shield=0;}return baseGarrison.endTurn.call(this);},
 aiPlan(o,key){if(key==='breaker'){const enemy=this.p[1-o].board.filter(Boolean),own=this.p[o].board.filter(Boolean);return {score:enemy.length?Math.max(1,enemy.length*5-own.length*2):this.turnEndsAt-this.now>=this.c.cards.breaker.deploy*this.c.deployScale?6:-100};}if(key==='relief')return this.aiReliefPlan(o);if(this.c.cards[key]?.faction==='garrison'){const v=this.aiView(o);if(this.c.cards[key].deploy*this.c.deployScale>v.budget)return{score:-100};return{score:({vanguard:9,bulwark:8,medic:6,veteran:10,breaker:8}[key]||0)+(v.ready.length===0?4:0)-(key==='medic'&&!v.field.length?4:0)};}return baseGarrison.aiPlan.call(this,o,key);},
 bot(o){if(!this.running||this.ended)return;
 for(const c of [...this.choices].filter(c=>c.owner===o&&this.c.cards[c.key]?.faction==='garrison')){const options=this.choiceOptions(c);let pick=c.code==='relief1'?this.aiReliefChoice(c):options[0];if(c.code==='breaker3'){pick=options.find(x=>this.effects.find(e=>e.id===x.value)?.owner!==o);}if(pick)this.choose(o,c.id,pick.value);else this.skip(o,c.id);}
 this.clean();
 const shield=this.p[o].hand.find(u=>u.key==='bulwark'&&this.canUse(u,1,'name'));if(shield&&o!==this.active&&this.attackLockTurn!==this.turn&&this.p[1-o].board.some(u=>u?.state==='ready'&&u.charges>0))this.handAbility(o,shield.id);
 for(const u of this.readyGarrison(o)){if(this.effects.some(e=>e.owner===o&&e.code==='relief1'&&e.data.targetId===u.id))continue;if(u.key==='breaker'&&this.canAbility(u,2)){const ts=this.abilityTargets(u,2).sort((a,b)=>(this.sourceOnField(b.id).atk||0)-(this.sourceOnField(a.id).atk||0));if(ts[0])this.useAbility(o,u.id,2,ts[0].id);}if(this.canAbility(u,2)&&u.key==='veteran'){const targets=this.abilityTargets(u,2).filter(t=>t.id!==u.id).sort((a,b)=>this.sourceOnField(b.id).atk-this.sourceOnField(a.id).atk);if((u.war||0)>=2&&targets[0])this.useAbility(o,u.id,2,targets[0].id);}if(this.canAbility(u,3)&&u.key==='vanguard'){const ts=this.abilityTargets(u,3);const pick=ts.find(t=>this.sourceOnField(t.id).owner!==o)||ts.find(t=>t.id!==u.id&&['medic','bulwark'].includes(t.key));if(pick)this.useAbility(o,u.id,3,pick.id);}}

 return baseGarrison.bot.call(this,o);
}
});

// Hold the selected effect until its negation response has resolved.
Game.prototype.negateWithBreaker=function(u,targetId){const target=this.effects.find(e=>e.id===targetId);if(!target||u.negationUsed)return false;u.negationUsed=true;const counter=this.activate(u,'breaker3',{targetId});target.at=Math.max(target.at,counter.at+.05);return true;};
const snowActivate=Game.prototype.activate;
Game.prototype.activate=function(u,code,data={}){const effect=snowActivate.call(this,u,code,data);for(const b of this.field().filter(x=>x.key==='breaker'&&x.state==='ready'&&x.hp>0&&!x.negationUsed))if(b.id!==u.id||code!=='breaker3')this.beatOffer(b,'breaker3',{eventId:effect.id});return effect;};

// Opposing-round hand response and round-scoped attack declaration lock.
const snowAttack=Game.prototype.attack,snowHand=Game.prototype.handAbility,snowTargets=Game.prototype.attackTargets;
Game.prototype.attackTargets=function(o){return this.attackLockTurn===this.turn?[]:snowTargets.call(this,o);};
Game.prototype.attack=function(o,id,target){if(this.attackLockTurn===this.turn)return false;return snowAttack.call(this,o,id,target);};
Game.prototype.handAbility=function(o,id){const u=this.p[o].hand.find(x=>x.id===id);if(u?.key!=='bulwark')return snowHand.call(this,o,id);if(!this.running||this.ended||o===this.active||!this.canUse(u,1,'name'))return false;this.spend(u,1,'name');this.sendGrave(u);this.activate(u,'bulwark1');return true;};

// Chronicle control deck. Timing choices share the existing paused trigger UI.
const baseControl={};for(const name of ['play','resolve','choiceOptions','choose','canAbility','abilityTargets','useAbility','resolveEffect','activate','banish','endTurn','bot','aiPlan','bounce','sendGrave'])baseControl[name]=Game.prototype[name];
Object.assign(Game.prototype,{
 isControl(u){return u&&this.c.cards[u.key]?.faction==='chronicle';},
 controlSource(id){return this.locate(id)?.u||this.exiled.find(x=>x.id===id);},
 controlReady(o){return this.p[o].board.filter(u=>this.isControl(u)&&u.kind==='unit'&&u.state==='ready'&&u.hp>0);},
 enemyPending(o){return this.p[1-o].board.filter(u=>u?.kind==='unit'&&u.state==='deploying'&&u.hp>0);},
 controlUsage(c){return (c.usageTurn??this.turn)+':'+c.owner+':'+c.key+':'+c.code.slice(-1);},
 controlOffer(u,code,data={},usageTurn=this.turn){if(this.closing){(this.controlEndOffers??=[]).push({id:u.id,code,data,usageTurn});return;}
 const c={id:this.id(),owner:u.owner,sourceId:u.id,key:u.key,code,data,usageTurn,until:this.now+this.c.choiceWindow,turn:this.turn};if(this.choiceOptions(c).length)this.choices.push(c);return c;},
 redeploy(u,seconds){if(!u||u.kind!=='unit'||u.state!=='ready'||u.hp<=0||!this.sourceOnField(u.id))return false;u.state='deploying';u.readyAt=this.now+seconds;u.charges=0;u.rechargeAt=Infinity;this.events=this.events.filter(e=>e.source.id!==u.id);this.log(this.c.cards[u.key].short+'重新部署 '+seconds+'s（保留属性）');return true;},
 delayControl(o,u,seconds){if(!u||!this.sourceOnField(u.id)||u.kind!=='unit'||u.state!=='deploying')return false;u.readyAt+=seconds;u.controlDelayed??={};u.controlDelayed[o]=this.turn;this.log(this.c.cards[u.key].short+'剩余部署 +'+seconds+'s');for(const s of this.controlReady(o).filter(x=>x.key==='scribe'))this.controlOffer(s,'scribe2');return true;},
 recoverControl(o,id,zone){const list=zone==='exiled'?this.exiled:this.p[o].grave,i=list.findIndex(u=>u.id===id&&u.owner===o);if(i<0||this.p[o].hand.length>=this.c.handLimit)return false;const u=list.splice(i,1)[0];u.state='hand';this.p[o].hand.push(u);this.onCardReturned(u);this.log(this.c.cards[u.key].short+'回到手牌');return true;},
 play(o,id,target,slot){const ok=baseControl.play.call(this,o,id,target,slot);if(!ok)return false;const u=this.sourceOnField(id);if(['edict','reprieve'].includes(u.key))this.controlOffer(u,u.key+'1');if(u.kind==='unit')for(const p of this.controlReady(1-o).filter(x=>x.key==='patrol'))this.controlOffer(p,'patrol2',{targetId:u.id});return true;},
 resolve(u){baseControl.resolve.call(this,u);if(this.isControl(u)&&u.kind==='unit'&&u.state==='ready'){if(['patrol','scribe','arbiter'].includes(u.key))this.controlOffer(u,u.key+'1');if(u.key==='rewinder'&&this.enemyPending(u.owner).some(x=>this.remaining(x)>=6))this.controlOffer(u,'rewinder2');}},
 choiceOptions(c){if(!this.isControl({key:c.key}))return baseControl.choiceOptions.call(this,c);const u=this.controlSource(c.sourceId);if(!u||c.turn!==this.turn||c.until<this.now||this.used.has(this.controlUsage(c)))return[];const o=c.owner,p=this.p[o],label=x=>this.c.cards[x.key].short+' #'+x.id,opts=xs=>xs.map(x=>({value:x.id,targetId:x.id,label:label(x)})),pending=this.enemyPending(o),ready=this.controlReady(o);
 switch(c.code){
 case'patrol1':return opts(p.deck.filter(x=>x.key==='edict'));
 case'patrol2':return opts(pending.filter(x=>x.id===c.data.targetId));
 case'patrol3':case'scribe1':case'edict1':return opts(pending);
 case'scribe2':return [{value:1,label:'己方角色回复2点生命'}];
 case'scribe3':return opts(p.grave.filter(x=>this.isControl(x)&&x.kind==='spell'));
 case'rewinder2':return opts(this.exiled.filter(x=>x.owner===o&&this.isControl(x)&&x.kind==='spell'));
 case'edict2':{const t=this.sourceOnField(c.data.targetId);return p.grave.includes(u)&&t?.kind==='unit'&&t.state==='deploying'&&this.effects.some(e=>e.id===c.data.effectId)?[{value:t.id,targetId:t.id,label:label(t)+'部署+2s'}]:[];}
 case'reprieve1':return ready.flatMap(a=>this.p[1-o].board.filter(b=>b?.kind==='unit'&&b.hp>0).map(b=>({value:a.id*1000000+b.id,ownId:a.id,targetId:b.id,label:label(a)+'重新部署 → 控制 '+label(b)})));
 case'reprieve2':return opts(this.exiled.filter(x=>x.owner===o&&this.isControl(x)&&x.kind==='unit'));
 case'arbiter1':return opts(pending).concat(pending.flatMap((a,i)=>pending.slice(i+1).map(b=>({value:a.id*1000000+b.id,targetId:a.id,secondId:b.id,label:label(a)+' ＋ '+label(b)}))));
 case'arbiter2':return u.state==='ready'&&this.sourceOnField(u.id)&&(u.controlBonus||0)<3?[{value:1,label:'自身攻击+1'}]:[];
 }return[];},
 choose(o,id,value){const c=this.choices.find(x=>x.id===id&&x.owner===o);if(!c||!this.isControl({key:c.key}))return baseControl.choose.call(this,o,id,value);if(!this.running||this.ended)return false;const option=this.choiceOptions(c).find(x=>x.value===value),u=this.controlSource(c.sourceId);if(!option)return false;this.used.add(this.controlUsage(c));this.choices=this.choices.filter(x=>x.id!==id);if(c.code==='edict2')this.banish(u);this.activate(u,c.code,{...option});this.drain();return true;},
 canAbility(u,n){if(!this.isControl(u))return baseControl.canAbility.call(this,u,n);if(!this.sourceOnField(u.id)||u.state!=='ready'||u.hp<=0||u.owner!==this.active||!this.canUse(u,n,'name'))return false;if(u.key==='rewinder'&&n===1)return this.abilityTargets(u,n).length>0;if(u.key==='arbiter'&&n===3)return (u.controlBonus||0)>=2&&this.abilityTargets(u,n).length>0;return false;},
 abilityTargets(u,n){if(u?.key==='rewinder'&&n===1){const own=this.p[u.owner].board.filter(x=>x&&x.id!==u.id&&this.isControl(x));return own.flatMap(a=>this.p[1-u.owner].board.filter(b=>b?.kind==='unit'&&b.state==='ready'&&b.hp>0&&b.rewoundTurn!==this.turn).map(b=>({id:a.id*1000000+b.id,key:b.key,costId:a.id,targetId:b.id,label:'除外 '+this.c.cards[a.key].short+' → '+this.c.cards[b.key].short+'重新部署'})));}if(u?.key==='arbiter'&&n===3)return this.exiled.filter(x=>x.owner===u.owner&&this.isControl(x)&&x.kind==='unit'&&this.c.cards[x.key].deploy<=5).map(x=>({id:x.id,key:x.key}));return baseControl.abilityTargets.call(this,u,n);},
 useAbility(o,id,n,targetId){const u=this.sourceOnField(id);if(!this.isControl(u))return baseControl.useAbility.call(this,o,id,n,targetId);if(!this.running||this.ended||u.owner!==o||!this.canAbility(u,n))return false;const t=this.abilityTargets(u,n).find(x=>x.id===targetId);if(!t)return false;this.spend(u,n,'name');if(u.key==='rewinder'){this.banish(this.sourceOnField(t.costId));this.sourceOnField(t.targetId).rewoundTurn=this.turn;this.activate(u,'rewinder1',{targetId:t.targetId});}else{u.controlBonus-=2;u.atk-=2;this.activate(u,'arbiter3',{targetId:t.id});}this.drain();return true;},
 activate(u,code,data={}){const e=baseControl.activate.call(this,u,code,data);let id;if(code==='ember')id=data.target?.id;const t=this.sourceOnField(id);if(t?.kind==='unit'&&t.state==='deploying')for(const r of this.p[1-u.owner].grave.filter(x=>x.key==='edict'))this.controlOffer(r,'edict2',{effectId:e.id,targetId:id});return e;},
 resolveEffect(e){if(!this.isControl({key:e.key}))return baseControl.resolveEffect.call(this,e);const o=e.owner,u=this.sourceOnField(e.sourceId),d=e.data,t=this.controlSource(d.targetId);this.log('结算「'+this.c.cards[e.key].short+'」'+e.code.slice(-1));switch(e.code){
 case'patrol1':if(t&&this.p[o].deck.includes(t))this.search(o,t.key,'巡痕使',t.id);break;
 case'patrol2':case'patrol3':case'edict2':this.delayControl(o,t,2);break;
 case'scribe1':this.delayControl(o,t,3);break;
 case'scribe2':this.p[o].hp=Math.min(this.p[o].maxHp,this.p[o].hp+2);break;
 case'scribe3':this.recoverControl(o,d.targetId,'grave');break;
 case'rewinder1':this.redeploy(t,4);break;
 case'rewinder2':case'reprieve2':case'arbiter3':this.recoverControl(o,d.targetId,'exiled');break;
 case'edict1':this.delayControl(o,t,t?.controlDelayed?.[o]===this.turn?5:3);break;
 case'reprieve1':{const own=this.sourceOnField(d.ownId);if(this.redeploy(own,3)&&t&&this.sourceOnField(t.id)){if(t.state==='deploying')this.delayControl(o,t,4);else if(t.state==='ready'){this.events=this.events.filter(a=>a.source.id!==t.id);t.charges=0;t.rechargeAt=this.now+this.c.attackCooldown;}}break;}
 case'arbiter1':this.delayControl(o,t,2);if(d.secondId)this.delayControl(o,this.sourceOnField(d.secondId),2);break;
 case'arbiter2':if(u?.state==='ready'&&(u.controlBonus||0)<3){u.controlBonus=(u.controlBonus||0)+1;u.atk++;}break;
 }},
 banish(u,listeners){if(!u)return;const fromField=!!this.sourceOnField(u.id),closing=this.closing,ready=this.controlReady(1-u.owner);if(u.key==='arbiter'&&fromField){u.atk-=u.controlBonus||0;u.controlBonus=0;}baseControl.banish.call(this,u,listeners);const ex=this.exiled.find(x=>x.id===u.id);if(fromField&&u.key==='patrol')this.controlOffer(ex,'patrol3');if(closing&&fromField){if(u.key==='reprieve')this.controlOffer(ex,'reprieve2');if(u.kind==='unit')for(const x of ready){if(x.key==='scribe')this.controlOffer(x,'scribe3');if(x.key==='arbiter')this.controlOffer(x,'arbiter2');}}},
 endTurn(){const used=[...this.used];this.controlEndOffers=[];baseControl.endTurn.call(this);for(const key of used)this.used.add(key);const offers=this.controlEndOffers;this.controlEndOffers=[];for(const x of offers){const u=this.controlSource(x.id);if(u)this.controlOffer(u,x.code,x.data,x.usageTurn);}},
 bounce(u,lock=false,forced=false){const ok=baseControl.bounce.call(this,u,lock,forced);if(ok){u.controlBonus=0;u.controlDelayed={};}return ok;},
 sendGrave(u){if(u?.key==='arbiter'&&this.sourceOnField(u.id)){u.atk-=u.controlBonus||0;u.controlBonus=0;}return baseControl.sendGrave.call(this,u);},
 aiPlan(o,key){if(!this.isControl({key}))return baseControl.aiPlan.call(this,o,key);const d=this.c.cards[key],budget=this.turnEndsAt-this.now;if(d.kind==='unit')return{score:d.deploy*this.c.deployScale<=budget?({patrol:10,scribe:8,rewinder:7,arbiter:6}[key]||0):-100};if(key==='edict')return{score:this.enemyPending(o).length?10:-100};return{score:this.controlReady(o).length&&this.p[1-o].board.some(u=>u?.kind==='unit')&&budget>4?7:-100};},
 bot(o){if(!this.running||this.ended)return;for(const c of [...this.choices].filter(c=>c.owner===o&&this.c.cards[c.key]?.faction==='chronicle')){const options=this.choiceOptions(c);let pick=options[0];if(c.code==='arbiter1')pick=options.find(x=>x.secondId)||pick;if(c.code==='reprieve1')pick=options.find(x=>this.sourceOnField(x.ownId)?.key==='patrol')||pick;if(pick)this.choose(o,c.id,pick.value);else this.skip(o,c.id);}
 if(o===this.active)for(const u of this.controlReady(o)){if(u.key==='rewinder'&&this.canAbility(u,1)){const options=this.abilityTargets(u,1),pick=options.find(x=>this.sourceOnField(x.costId)?.kind==='spell')||options.find(x=>this.sourceOnField(x.costId)?.key==='patrol')||options[0];if(pick)this.useAbility(o,u.id,1,pick.id);}if(u.key==='arbiter'&&this.canAbility(u,3)&&this.p[o].hand.length<3)this.useAbility(o,u.id,3,this.abilityTargets(u,3)[0].id);}
 return baseControl.bot.call(this,o);
}
});

// Spell-focused Chronicle revision. The earlier control list remains available.
const baseSpell={};for(const name of ['play','resolve','choiceOptions','choose','resolveEffect','clean','skip','attack','sendGrave','banish','endTurn','confirmTriggers','tick','bot','aiPlan','bounce','isControl'])baseSpell[name]=Game.prototype[name];
Object.assign(Game.prototype,{
 deckCountsFor(o){const type=this.c.deckTypes[o];if(this.c.savedDecks[type])return this.c.savedDecks[type].counts;return Object.fromEntries(Object.keys(CARDS).map(k=>[k,type==='spellcontrol'?(CARDS[k].faction==='spellchronicle'?5:0):type==='control'?(CARDS[k].faction==='chronicle'?5:0):type==='beat'?(k==='command'?2:['vanguard','bulwark'].includes(k)?4:CARDS[k].faction==='garrison'?5:0):type==='time'?(k==='reignite'?2:['echo','recall'].includes(k)?DECK_COUNTS[k]-1:DECK_COUNTS[k]):this.c.deckCounts[k]]));},
 isControl(u){return baseSpell.isControl.call(this,u)||this.c.cards[u?.key]?.faction==='spellchronicle';},
 isTimeSpell(u){return this.isControl(u)&&u.kind==='spell';},
 pendingTimeSpells(o){return this.p[o].board.filter(u=>this.isTimeSpell(u)&&u.state==='deploying');},
 recorders(o){return this.p[o].board.filter(u=>u?.key==='recorder'&&u.state==='ready'&&u.hp>0);},
 changeTicks(u,n){const old=u.ticks||0;u.ticks=Math.max(0,Math.min(4,old+n));u.atk+=u.ticks-old;},
 postpone(u,n){if(!u||!this.sourceOnField(u.id)||u.kind!=='unit'||u.state!=='ready')return false;const cooling=u.charges===0&&Number.isFinite(u.rechargeAt)&&u.rechargeAt>this.now;const until=(cooling?u.rechargeAt:this.now)+n;this.events=this.events.filter(e=>e.source.id!==u.id);u.charges=0;u.rechargeAt=until;this.log(this.c.cards[u.key].short+'延后攻击 '+n+'s');return true;},
 spellControlTarget(o,id,n){const t=this.sourceOnField(id);if(!t||t.owner===o)return;if(t.state==='deploying')this.delayControl(o,t,n);else this.postpone(t,n);},
 play(o,id,target,slot){const ok=baseSpell.play.call(this,o,id,target,slot);if(ok){const u=this.sourceOnField(id);if(u.key==='borrowed')this.controlOffer(u,'borrowed1');if(u.kind==='unit')for(const s of this.p[1-o].grave.filter(x=>x.key==='delaynote'))this.controlOffer(s,'delaynote2',{targetId:id});}return ok;},
 resolve(u){if(['delaynote','ceasefire','archive','seal'].includes(u.key)){u.state='resolving';this.controlOffer(u,u.key+'1');if(!this.choices.some(c=>c.sourceId===u.id))this.sendGrave(u);return;}baseSpell.resolve.call(this,u);if(u.key==='recorder'&&u.state==='ready')this.controlOffer(u,'recorder1');},
 choiceOptions(c){if(this.c.cards[c.key]?.faction!=='spellchronicle')return baseSpell.choiceOptions.call(this,c);const u=this.controlSource(c.sourceId);if(!u||c.turn!==this.turn||c.until<this.now||this.used.has(this.controlUsage(c)))return[];const o=c.owner,p=this.p[o],label=x=>this.c.cards[x.key].short+' #'+x.id,opts=xs=>xs.map(x=>({value:x.id,targetId:x.id,label:label(x)})),enemy=this.p[1-o].board.filter(x=>x?.kind==='unit'&&x.hp>0),pairs=xs=>opts(xs).concat(xs.flatMap((a,i)=>xs.slice(i+1).map(b=>({value:a.id*1000000+b.id,targetId:a.id,secondId:b.id,label:label(a)+' ＋ '+label(b)}))));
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
 case'recorder3':return this.spellEndPending&&this.sourceOnField(u.id)&&u.state==='ready'&&(u.ticks||0)>=2&&p.hand.length<this.c.handLimit?opts(this.pendingTimeSpells(o)):[];
 }return[];},
 choose(o,id,value){const c=this.choices.find(x=>x.id===id&&x.owner===o);if(!c||this.c.cards[c.key]?.faction!=='spellchronicle')return baseSpell.choose.call(this,o,id,value);if(!this.running||this.ended)return false;const option=this.choiceOptions(c).find(x=>x.value===value),u=this.controlSource(c.sourceId);if(!option)return false;this.used.add(this.controlUsage(c));this.choices=this.choices.filter(x=>x.id!==id);
 if(c.code==='recorder3'){const t=this.sourceOnField(option.targetId);this.changeTicks(u,-2);this.detach(t);t.state='hand';this.p[o].hand.push(t);this.onCardReturned(t);this.log('记录者保护「'+this.c.cards[t.key].short+'」回手，代替回合结束除外');}
 else {if(['delaynote2','archive2','ceasefire2'].includes(c.code))this.banish(u);if(c.code==='ceasefire2')this.banish(this.controlSource(option.costId));this.activate(u,c.code,option);}this.drain();return true;},
 resolveEffect(e){if(this.c.cards[e.key]?.faction!=='spellchronicle')return baseSpell.resolveEffect.call(this,e);const o=e.owner,u=this.sourceOnField(e.sourceId),d=e.data,t=this.sourceOnField(d.targetId);this.log('结算「'+this.c.cards[e.key].short+'」'+e.code.slice(-1));switch(e.code){
 case'delaynote1':if(t?.state==='deploying')this.delayControl(o,t,4);else this.postpone(t,3);break;
 case'delaynote2':this.delayControl(o,t,2);break;
 case'ceasefire1':this.postpone(t,3);if(d.secondId)this.postpone(this.sourceOnField(d.secondId),3);break;
 case'ceasefire2':this.events=this.events.filter(a=>a.id!==d.eventId);break;
 case'borrowed1':{const own=this.sourceOnField(d.ownId);if(own?.state==='deploying'&&this.isTimeSpell(own)){own.readyAt+=3;this.spellControlTarget(o,d.targetId,3);}break;}
 case'borrowed2':if(t?.state==='deploying'&&this.isTimeSpell(t))t.readyAt=Math.max(this.now,t.readyAt-2);break;
 case'archive1':this.recoverControl(o,d.targetId,'grave');break;
 case'archive2':if(this.recoverControl(o,d.targetId,'exiled'))this.p[o].hand.find(x=>x.id===d.targetId).noDeployTurn=this.turn;break;
 case'seal1':this.spellControlTarget(o,d.targetId,5);if(d.secondId)this.spellControlTarget(o,d.secondId,5);break;
 case'seal2':this.postpone(t,2);this.draw(o);break;
 case'recorder1':{const card=this.p[o].deck.find(x=>x.id===d.targetId);if(card)this.search(o,card.key,'影尺执录者',card.id);break;}
 case'recorder2':if(u?.state==='ready')this.changeTicks(u,1);break;
 }if(['delaynote1','ceasefire1','archive1','seal1'].includes(e.code)&&u)this.sendGrave(u);},
 clean(){baseSpell.clean.call(this);for(const u of this.field().filter(x=>['delaynote','ceasefire','archive','seal'].includes(x.key)&&x.state==='resolving'))if(!this.choices.some(c=>c.sourceId===u.id)&&!this.effects.some(e=>e.sourceId===u.id))this.sendGrave(u);},
 skip(o,id){const c=this.choices.find(c=>c.owner===o&&c.id===id);baseSpell.skip.call(this,o,id);if(c&&['delaynote1','ceasefire1','archive1','seal1'].includes(c.code)){const u=this.sourceOnField(c.sourceId);if(u)this.sendGrave(u);}},
 attack(o,id,target){const ok=baseSpell.attack.call(this,o,id,target);if(ok){const e=this.events[this.events.length-1];for(const s of this.p[1-o].grave.filter(x=>x.key==='ceasefire'))this.controlOffer(s,'ceasefire2',{eventId:e.id});}return ok;},
 sendGrave(u){const from=!!u&&!!this.sourceOnField(u.id),listeners=from&&this.isTimeSpell(u)?this.recorders(u.owner):[];if(u?.key==='recorder'&&from)this.changeTicks(u,-4);baseSpell.sendGrave.call(this,u);if(from&&u.key==='borrowed')this.controlOffer(u,'borrowed2');for(const r of listeners)this.activate(r,'recorder2');},
 banish(u,listeners){const from=!!u&&!!this.sourceOnField(u.id),closing=this.closing,rs=from&&this.isTimeSpell(u)?this.recorders(u.owner):[];if(u?.key==='recorder'&&from)this.changeTicks(u,-4);baseSpell.banish.call(this,u,listeners);if(!u)return;for(const r of rs)this.activate(r,'recorder2');if(from&&closing){if(u.key==='seal')this.controlOffer(this.controlSource(u.id),'seal2');if(this.isTimeSpell(u))for(const a of this.p[u.owner].grave.filter(x=>x.key==='archive'))this.controlOffer(a,'archive2');}},
 endTurn(){if(!this.spellEndPending){this.spellEndPending=true;for(const o of [this.active,1-this.active])for(const r of this.recorders(o))this.controlOffer(r,'recorder3');}
 for(const c of [...this.choices].filter(x=>x.code==='recorder3'&&(x.owner===0?this.c.aiVsAi:this.c.bot))){const opt=this.choiceOptions(c)[0];if(opt)this.choose(c.owner,c.id,opt.value);else this.skip(c.owner,c.id);}
 if(this.choices.some(c=>c.code==='recorder3'&&this.choiceOptions(c).length)){this.prepareTriggerChoice();return;}
 this.spellEndPending=false;baseSpell.endTurn.call(this);
 },
 confirmTriggers(o,selections){const ok=baseSpell.confirmTriggers.call(this,o,selections);if(ok&&this.spellEndPending&&!this.choices.some(c=>c.code==='recorder3')){this.endTurn();this.prepareEffectOrder();}return ok;},
 tick(dt){if(this.spellEndPending&&this.running){this.endTurn();if(this.spellEndPending||this.prepareEffectOrder())return;}return baseSpell.tick.call(this,dt);},
 bounce(u,lock=false,forced=false){const ok=baseSpell.bounce.call(this,u,lock,forced);if(ok&&u.key==='recorder')u.ticks=0;return ok;},
 aiPlan(o,key){if(this.c.cards[key]?.faction!=='spellchronicle')return baseSpell.aiPlan.call(this,o,key);const budget=this.turnEndsAt-this.now,enemy=this.p[1-o].board.filter(x=>x?.kind==='unit'),ready=enemy.filter(x=>x.state==='ready');if(key==='recorder')return{score:budget>=6*this.c.deployScale?12:-100};if(key==='borrowed')return{score:this.pendingTimeSpells(o).length&&enemy.length?8:-100};if(key==='archive')return{score:this.p[o].grave.some(x=>this.isTimeSpell(x)&&x.key!=='archive')?8:-100};if(key==='ceasefire')return{score:ready.length?7:-20};return{score:enemy.length?8:-10};},
 bot(o){if(!this.running||this.ended)return;for(const c of [...this.choices].filter(x=>x.owner===o&&this.c.cards[x.key]?.faction==='spellchronicle')){const options=this.choiceOptions(c),pick=options.find(x=>x.secondId)||options[0];if(pick)this.choose(o,c.id,pick.value);else this.skip(o,c.id);}return baseSpell.bot.call(this,o);}
});

// Reignite and Command Center: field spell effects are active during deployment.
const supportBase={};for(const name of ['play','banish','endTurn','canAbility','abilityTargets','useAbility','resolveEffect','bot','aiPlan','detach'])supportBase[name]=Game.prototype[name];
Object.assign(Game.prototype,{
 isEmberCard(u){return !!u&&!this.c.cards[u.key].faction;},
 onCardReturned(card){for(const center of this.field().filter(u=>u.key==='command'&&u.owner===card.owner&&u.state==='deploying'))this.activate(center,'command1');},
 play(o,id,target,slot){const ok=supportBase.play.call(this,o,id,target,slot);if(ok){const u=this.sourceOnField(id);if(u?.key==='command')u.commandPoints=0;}return ok;},
 detach(u){if(u?.key==='command')u.commandPoints=0;return supportBase.detach.call(this,u);},
 banish(u,listeners){const sources=this.roundReigniteSources??this.field().filter(x=>x.key==='reignite');const eligible=sources.filter(x=>x.owner===u?.owner&&this.isEmberCard(u));const result=supportBase.banish.call(this,u,listeners);for(const r of eligible)if(this.canUse(r,1,'name')){this.spend(r,1,'name');this.activate(r,'reignite1');}return result;},
 endTurn(){this.roundReigniteSources=this.field().filter(x=>x.key==='reignite');try{return supportBase.endTurn.call(this);}finally{this.roundReigniteSources=null;}},
 reigniteOptions(o,id){const u=this.p[o].grave.find(x=>x.id===id&&x.key==='reignite');if(!u||!this.canUse(u,2,'name'))return[];return [...this.exiled.filter(x=>x.owner===o&&this.isEmberCard(x)),u];},
 graveAbility(o,id,n,ids){const u=this.p[o].grave.find(x=>x.id===id&&x.key==='reignite'),options=this.reigniteOptions(o,id);if(!this.running||this.ended||!u||n!==2||!Array.isArray(ids)||ids.length!==5||new Set(ids).size!==5||!ids.every(id=>options.some(x=>x.id===id)))return false;this.spend(u,2,'name');this.banish(u);this.activate(u,'reignite2',{ids:[...ids]});return true;},
 canAbility(u,n){if(u?.key!=='command')return supportBase.canAbility.call(this,u,n);return n===2&&u.state==='deploying'&&!!this.sourceOnField(u.id)&&this.remaining(u)>0&&(u.commandPoints||0)>=2&&this.abilityTargets(u,2).length>0;},
 abilityTargets(u,n){if(u?.key!=='command')return supportBase.abilityTargets.call(this,u,n);if(n!==2)return[];return ['deck','grave'].flatMap(zone=>this.p[u.owner][zone].filter(x=>x.key==='relief').map(x=>({id:x.id,key:x.key,zone,label:(zone==='deck'?'卡组':'墓地')+' · 换防号角 #'+x.id})));},
 useAbility(o,id,n,targetId){const u=this.sourceOnField(id);if(u?.key!=='command')return supportBase.useAbility.call(this,o,id,n,targetId);if(!this.running||this.ended||u.owner!==o||!this.canAbility(u,n))return false;const t=this.abilityTargets(u,n).find(x=>x.id===targetId);if(!t)return false;u.commandPoints-=2;this.activate(u,'command2',{targetId:t.id,zone:t.zone});return true;},
 resolveEffect(e){const o=e.owner,d=e.data,u=this.sourceOnField(e.sourceId);if(!['reignite1','reignite2','command1','command2'].includes(e.code))return supportBase.resolveEffect.call(this,e);this.log('结算「'+this.c.cards[e.key].short+'」'+e.code.slice(-1));
  if(e.code==='reignite1'){this.draw(o);return;}
  if(e.code==='command1'){if(u?.state==='deploying')u.commandPoints=(u.commandPoints||0)+1;return;}
  if(e.code==='command2'){const t=this.p[o][d.zone]?.find(x=>x.id===d.targetId&&x.key==='relief');if(!t){this.log('指挥中心：目标已离开原区域，效果落空');return;}if(d.zone==='deck')this.search(o,'relief','前线指挥中心',t.id);else this.recoverControl(o,t.id,'grave');return;}
  const targets=d.ids.map(id=>this.exiled.find(x=>x.id===id&&x.owner===o&&this.isEmberCard(x)));
  if(targets.some(x=>!x)){this.log('余火再燃：目标不足五张，回收与抽牌落空');return;}
  for(const t of targets){this.exiled=this.exiled.filter(x=>x.id!==t.id);const card={id:t.id,owner:o,key:t.key,kind:t.kind,state:'deck'};this.p[o].deck.push(card);}
  const deck=this.p[o].deck;for(let i=deck.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
  this.log('余火再燃：五张烬契卡洗回卡组');this.draw(o);this.draw(o);
 },
 aiPlan(o,key){if(key==='command')return{score:this.p[o].board.some(x=>x?.key==='command')?-100:7};if(key==='reignite')return{score:this.field().some(x=>x.owner===o&&x.key==='reignite')?1:7};return supportBase.aiPlan.call(this,o,key);},
 bot(o){if(!this.running||this.ended)return;for(const u of this.p[o].board.filter(x=>x?.key==='command'))if(this.canAbility(u,2)&&this.p[o].hand.length<this.c.handLimit){const t=this.abilityTargets(u,2).sort((a,b)=>Number(b.zone==='grave')-Number(a.zone==='grave'))[0];if(t)this.useAbility(o,u.id,2,t.id);}
  for(const u of [...this.p[o].grave].filter(x=>x.key==='reignite')){const cards=this.reigniteOptions(o,u.id);if(cards.length>=5&&this.p[o].hand.length<=this.c.handLimit-2){this.graveAbility(o,u.id,2,cards.slice(0,5).map(x=>x.id));break;}}
  return supportBase.bot.call(this,o);
 }
});


// An interactive chain is selected and ordered by the turn player, then the opponent.
const chainBase={};for(const k of ['prepareTriggerChoice','prepareEffectOrder','confirmTriggers','confirmEffectOrder','choiceOptions','choose'])chainBase[k]=Game.prototype[k];
Object.assign(Game.prototype,{
 chainRevision(){return Math.max(0,...this.effects.map(e=>e.id));},
 chainFreeOffers(owner){
  const add=(u,n,method)=>{if(this.choices.some(c=>c.owner===owner&&c.sourceId===u.id&&c.code===u.key+n))return;const c={id:this.id(),owner,sourceId:u.id,key:u.key,code:u.key+n,turn:this.turn,until:this.now+this.c.choiceWindow,freeResponse:{method,n},multiSelect:method==='graveAbility'?5:0};if(this.choiceOptions(c).length)this.choices.push(c);};
  for(const u of this.p[owner].hand){if(u.key==='bulwark'&&owner!==this.active&&this.canUse(u,1,'name'))add(u,1,'handAbility');if(['ember','echo'].includes(u.key)&&owner===this.active&&this.canUse(u,2,'name'))add(u,2,'handAbility');}
  for(const u of this.p[owner].board.filter(Boolean))for(const n of [1,2,3])if(this.canAbility(u,n))add(u,n,'useAbility');
  const r=this.p[owner].grave.find(u=>u.key==='reignite'&&this.reigniteOptions(owner,u.id).length>=5);if(r)add(r,2,'graveAbility');
 },
 choiceOptions(c){if(!c.freeResponse)return chainBase.choiceOptions.call(this,c);if(c.turn!==this.turn||c.until<this.now)return[];const u=this.locate(c.sourceId)?.u,o=c.owner,n=c.freeResponse.n;if(!u||u.owner!==o)return[];
  if(c.freeResponse.method==='graveAbility')return this.reigniteOptions(o,u.id).map(t=>({value:t.id,label:this.c.cards[t.key].short+' #'+t.id+(t.id===u.id?'（发动时除外）':'')}));
  if(c.freeResponse.method==='handAbility')return this.p[o].hand.includes(u)&&this.canUse(u,n,'name')&&(u.key==='bulwark'?o!==this.active:o===this.active)?[{value:u.id,label:'送入墓地，发动'+this.c.cards[u.key].short+n}]:[];
  if(!this.canAbility(u,n))return[];const ts=this.abilityTargets(u,n);return ts.length?ts.map(t=>({value:t.id,label:t.label||this.c.cards[t.key]?.short+' #'+t.id})):[{value:0,label:'发动此效果'}];
 },
 choose(o,id,value){const c=this.choices.find(c=>c.id===id&&c.owner===o);if(!c?.freeResponse)return chainBase.choose.call(this,o,id,value);if(!this.running||this.ended)return false;const opts=this.choiceOptions(c);if(c.multiSelect){if(!Array.isArray(value)||value.length!==c.multiSelect||new Set(value).size!==value.length||!value.every(id=>opts.some(x=>x.value===id)))return false;}else if(!opts.some(x=>x.value===value))return false;
  const f=c.freeResponse,ok=f.method==='handAbility'?this.handAbility(o,c.sourceId):f.method==='graveAbility'?this.graveAbility(o,c.sourceId,f.n,value):this.useAbility(o,c.sourceId,f.n,value||undefined);if(ok)this.choices=this.choices.filter(x=>x.id!==id);return ok;
 },
 prepareTriggerChoice(){if(this.confirmingTriggers||this.ended)return false;if(this.interactiveTriggers||this.chainWindow)return this.advanceChain();return chainBase.prepareTriggerChoice.call(this);},
 prepareEffectOrder(){if(this.confirmingTriggers||this.ended)return false;if(this.interactiveTriggers||this.chainWindow)return this.advanceChain();return chainBase.prepareEffectOrder.call(this);},
 advanceChain(){
  if(this.confirmingTriggers||this.ended)return false;if(this.triggerRequest||this.orderRequest)return true;
  if(!this.chainWindow){if(!this.effects.some(e=>!e.responseSealed)&&!this.choices.some(c=>!c.freeResponse&&this.choiceOptions(c).length))return false;this.chainWindow={id:this.id(),owners:[this.active,1-this.active],index:0,stage:'offer',order:[],seen:{},offered:false};}
  const w=this.chainWindow;
  for(let guard=0;guard<100;guard++){
   const owner=w.owners[w.index],ai=owner===0?this.c.aiVsAi:this.c.bot;
   if(w.stage==='offer'){
    if(!w.offered){if(this.effects.some(e=>!e.responseSealed)&&(w.seen[owner]??-1)<this.chainRevision())this.chainFreeOffers(owner);w.offered=true;}
    const choices=this.choices.filter(c=>c.owner===owner&&this.choiceOptions(c).length);
    if(choices.length){
     if(!ai){this.triggerRequest={owner,ids:choices.map(c=>c.id),chain:true};this.running=false;this.acc=0;return true;}
     this.confirmingTriggers=true;this.running=true;
     try{for(const c of choices){const opts=this.choiceOptions(c);let pick=c.code==='relief1'?this.aiReliefChoice(c):opts[0];if(c.code==='breaker3')pick=opts.find(x=>this.effects.find(e=>e.id===x.value)?.owner!==owner);if(c.freeResponse&&c.code!=='bulwark1')pick=null;if(c.code==='bulwark1'&&!this.p[1-owner].board.some(u=>u?.kind==='unit'&&u.state==='ready'))pick=null;if(pick)this.choose(owner,c.id,c.multiSelect?opts.slice(0,c.multiSelect).map(x=>x.value):pick.value);this.skip(owner,c.id);}}finally{this.confirmingTriggers=false;}
     continue;
    }
    w.stage='order';
   }
   const effects=this.effects.filter(e=>!e.responseSealed&&e.owner===owner&&!w.order.includes(e.id));
   if(effects.length){const ids=effects.map(e=>e.id);if(!ai){this.orderRequest={owner,ids,chain:true,createdAt:this.now};this.running=false;this.acc=0;return true;}w.order.push(...ids);}
   w.seen[owner]=this.chainRevision();w.index++;w.stage='offer';w.offered=false;
   if(w.index<2)continue;
   const unseen=w.owners.some(o=>(w.seen[o]??-1)<this.chainRevision()||this.choices.some(c=>c.owner===o&&this.choiceOptions(c).length));
   if(unseen){w.index=0;continue;}
   const ordered=w.order.map(id=>this.effects.find(e=>e.id===id)).filter(Boolean),at=Math.max(this.now+this.c.responseWindow,...ordered.map(e=>e.at));
   ordered.forEach((e,i)=>Object.assign(e,{at,orderConfirmed:true,responseSealed:true,chainId:w.id,chainRank:ordered.length-1-i,chainLink:i+1}));
   this.choices=this.choices.filter(c=>!c.freeResponse);this.chainWindow=null;this.running=!this.roundPausePending;this.acc=0;
   if(ordered.length)this.log('完整连锁（后发动先结算）：'+[...ordered].reverse().map(e=>this.p[e.owner].name+' '+this.c.cards[e.key].short+' '+e.code).join(' → '));
   return false;
  }
  throw Error('连锁选择未能收敛');
 },
 confirmTriggers(owner,selections){if(!this.triggerRequest?.chain)return chainBase.confirmTriggers.call(this,owner,selections);const r=this.triggerRequest;
  if(owner!==r.owner||!Array.isArray(selections)||new Set(selections.map(s=>s.id)).size!==selections.length||selections.some(s=>!r.ids.includes(s.id)))return false;
  const hadEffects=this.effects.some(e=>!e.responseSealed);const trial=Object.assign(Object.create(Game.prototype),JSON.parse(JSON.stringify(this)));trial.used=new Set(this.used);trial.graveLedger[trial.turn]=trial.graveCount;trial.confirmingTriggers=true;trial.running=true;trial.triggerRequest=null;
  for(const s of selections)if(!trial.choose(owner,s.id,s.value))return false;for(const id of r.ids)trial.skip(owner,id);
  trial.confirmingTriggers=false;trial.acc=0;if(!hadEffects&&trial.effects.some(e=>!e.responseSealed))trial.chainWindow.offered=false;Object.assign(this,trial);this.clean();this.advanceChain();return true;
 },
 confirmEffectOrder(owner,ids){if(!this.orderRequest?.chain)return chainBase.confirmEffectOrder.call(this,owner,ids);const r=this.orderRequest;
  if(owner!==r.owner||!Array.isArray(ids)||ids.length!==r.ids.length||new Set(ids).size!==ids.length||ids.some(id=>!r.ids.includes(id)||!this.effects.some(e=>e.id===id)))return false;
  this.chainWindow.order.push(...ids);this.orderRequest=null;this.acc=0;this.advanceChain();return true;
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
 if(incoming.key==='breaker')score+=enemy.length*3-own.filter(x=>x.id!==out.id).length*4;
 if(own.filter(x=>x.kind==='unit').length===1&&enemy.some(x=>x.kind==='unit'&&x.state==='ready')&&delay>3)score-=8;
 return score;
};
Game.prototype.aiReliefChoice=function(c){const ranked=this.aiPick(this.choiceOptions(c),x=>this.aiReliefScore(c.owner,this.sourceOnField(x.targetId),this.p[c.owner].hand.find(u=>u.id===x.handId),this.c.responseWindow));return ranked&&ranked.score>0?ranked.x:null;};
Game.prototype.aiReliefPlan=function(o){
 const p=this.p[o],spell=p.hand.find(x=>x.key==='relief');if(!spell||!this.canUse(spell,1,'name')||!p.board.includes(null)||p.board.some(x=>x?.key==='relief')||this.effects.some(e=>e.owner===o&&e.code==='relief1'))return {score:-100};
 const lead=this.c.cards.relief.deploy*this.c.deployScale+this.c.responseWindow;
 const pairs=p.board.filter(x=>this.isGarrison(x)&&(x.state==='ready'||x.state==='deploying'&&this.remaining(x)<=lead)).flatMap(out=>p.hand.filter(x=>this.isGarrison(x)).map(incoming=>({out,incoming})));
 const best=this.aiPick(pairs,x=>this.aiReliefScore(o,x.out,x.incoming,lead));return {score:best&&best.score>0?best.score+6:-100};
};


// A frozen rehearsal uses the same rules as real play, without ticking clocks or AI.
class TacticalPlan{
 constructor(live,owner=0){if(live.ended||live.c.aiVsAi||live.orderRequest||live.triggerRequest)throw Error('当前对局不能预操作');this.live=live;this.owner=owner;this.actions=[];live.running=false;this.preview=this.copy(live);}
 copy(g){const x=Object.assign(Object.create(Game.prototype),JSON.parse(JSON.stringify(g)));x.used=new Set(g.used);x.graveLedger[x.turn]=x.graveCount;x.running=false;x.interactiveTriggers=false;return x;}
 invoke(g,method,args){if(!['play','attack','useAbility','handAbility','graveAbility','choose','skip'].includes(method)||args[0]!==this.owner)return false;const triggers=g.interactiveTriggers;g.interactiveTriggers=false;g.running=true;try{const r=g[method](...args);return method==='skip'?true:r===true;}finally{g.running=false;g.interactiveTriggers=triggers;}}
 add(method,args){const trial=this.copy(this.preview),safe=JSON.parse(JSON.stringify(args));if(!this.invoke(trial,method,safe))return false;const u=this.preview.locate(args[1])?.u||this.preview.sourceOnField(args[1]);this.actions.push({method,args:safe,label:(u?this.live.c.cards[u.key].short+' · ':'')+({play:'部署',attack:'攻击',useAbility:'场上效果',handAbility:'手牌效果',graveAbility:'墓地效果',choose:'触发选择',skip:'放弃触发'}[method])});this.preview=trial;return true;}
 undo(){this.actions.pop();this.preview=this.copy(this.live);for(const a of this.actions)this.invoke(this.preview,a.method,a.args);return this.preview;}
 clear(){this.actions=[];this.preview=this.copy(this.live);return this.preview;}
 commit(){const trial=this.copy(this.live);for(let i=0;i<this.actions.length;i++)if(!this.invoke(trial,this.actions[i].method,this.actions[i].args))return{ok:false,index:i,error:'第'+(i+1)+'项不再满足条件，请撤销或清空后重新安排。'};
  for(const a of this.actions)this.invoke(this.live,a.method,a.args);this.live.log('战术暂停恢复：执行 '+this.actions.length+' 项预操作');this.live.running=true;return{ok:true,count:this.actions.length,game:this.live};}
}


// Presentation receipts have their own sequence: never consume game IDs or RNG.
Game.prototype.feedback=function(type,data={}){this.feedbackSeq=(this.feedbackSeq||0)+1;(this.feedbackEvents??=[]).push({id:this.feedbackSeq,type,time:this.now,...data});if(this.feedbackEvents.length>128)this.feedbackEvents.shift();};
function feedbackWrap(name,after){const original=Game.prototype[name];Game.prototype[name]=function(...args){const result=original.apply(this,args);after.call(this,args,result);return result;};}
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
 const original=Game.prototype[method];Game.prototype[method]=function(u,...rest){const previous=u?.state;const result=original.call(this,u,...rest);if(u&&previous!==state&&u.state===state)this.feedback(type,{owner:u.owner,cardId:u.id});return result;};
}
const feedbackDamage=Game.prototype.damage;
Game.prototype.damage=function(t,n){const hp=t?.hp;const result=feedbackDamage.call(this,t,n);if(t&&hp>t.hp)this.feedback('damage',{power:hp-t.hp,target:{owner:t.owner,id:t.id??'hero'},battle:!!this.feedbackBattle});return result;};
const feedbackBattle=Game.prototype.battleDamage;
Game.prototype.battleDamage=function(...args){this.feedbackBattle=true;try{return feedbackBattle.apply(this,args);}finally{this.feedbackBattle=false;}};
const feedbackResolve=Game.prototype.resolveEffect;
Game.prototype.resolveEffect=function(e){const before=[...this.p,...this.field()].map(u=>({u,hp:u.hp,readyAt:u.readyAt}));const end=this.turnEndsAt;const result=feedbackResolve.call(this,e);this.feedback('resolve');for(const b of before){if(b.u.hp>b.hp)this.feedback('heal',{power:b.u.hp-b.hp});if(b.u.readyAt!==b.readyAt&&Number.isFinite(b.u.readyAt)&&Number.isFinite(b.readyAt))this.feedback(b.u.readyAt>b.readyAt?'delay':'haste');}if(end!==this.turnEndsAt)this.feedback(this.turnEndsAt>end?'delay':'haste');return result;};
const feedbackFinish=Game.prototype.finish;
Game.prototype.finish=function(...args){const was=this.ended;const result=feedbackFinish.apply(this,args);if(!was&&this.ended)this.feedback('finish',{win:this.p[0].hp>this.p[1].hp});return result;};

const OPENING_DEMO_ACTIONS=[{"time": 0, "method": "play", "args": [0, 18, null], "key": "ritual"}, {"time": 0.1, "method": "play", "args": [0, 4, null], "key": "imp"}, {"time": 0.2, "method": "play", "args": [0, 16, null], "key": "amulet"}, {"time": 0.3, "method": "play", "args": [0, 14, null], "key": "furnace"}, {"time": 0.4, "method": "play", "args": [0, 19, null], "key": "sacrifice"}, {"time": 1.8, "method": "useAbility", "args": [0, 16, 1, 19]}, {"time": 1.9, "method": "choose", "args": [0, 65, 30], "choiceCode": "sacrifice2", "sourceId": 19}, {"time": 2, "method": "useAbility", "args": [0, 16, 1, 4]}, {"time": 2.1, "method": "choose", "args": [0, 70, 1], "choiceCode": "imp3", "sourceId": 4}, {"time": 4, "method": "play", "args": [0, 27, null], "key": "guard"}, {"time": 4.1, "method": "useAbility", "args": [0, 16, 1, 27]}, {"time": 4.1, "method": "play", "args": [0, 30, {"zone": "exiled", "id": 4, "key": "guard", "costIds": [74]}], "key": "recall", "costKeys": ["ember", "echo"]}, {"time": 7, "method": "play", "args": [0, 9, {"owner": 0, "id": 14}], "key": "echo"}, {"time": 8, "method": "play", "args": [0, 23, null], "key": "rebirth"}, {"time": 8.6, "method": "useAbility", "args": [0, 16, 1, 23]}, {"time": 8.7, "method": "choose", "args": [0, 82, 21], "choiceCode": "rebirth2", "sourceId": 23}, {"time": 8.9, "method": "handAbility", "args": [0, 12]}, {"time": 9.1, "method": "play", "args": [0, 4, null], "key": "imp"}, {"time": 9.7, "method": "play", "args": [0, 21, null], "key": "sacrifice"}, {"time": 9.9, "method": "useAbility", "args": [0, 16, 1, 21]}, {"time": 10, "method": "useAbility", "args": [0, 16, 1, 4]}, {"time": 10.1, "method": "choose", "choiceCode": "imp3", "sourceId": 4, "args": [0, null, 1]}, {"time": 11.2, "method": "play", "key": "echo", "args": [0, -1, {"owner": 0, "id": 14}]}, {"time": 12, "method": "play", "args": [0, 25, null], "key": "guard"}, {"time": 12.4, "method": "useAbility", "args": [0, 16, 1, 25]}, {"time": 16.1, "method": "play", "args": [0, 24, null], "key": "demon"}, {"time": 16.2, "method": "useAbility", "args": [0, 16, 1, 24]}, {"time": 16.3, "method": "choose", "choiceCode": "demon2", "sourceId": 24, "args": [0, null, 10]}, {"time": 36.1, "method": "play", "key": "furnace", "args": [0, 15, null]}, {"time": 36.2, "method": "play", "args": [0, 5, null], "key": "imp"}, {"time": 36.3, "method": "useAbility", "args": [0, 13, 1, 5]}, {"time": 36.4, "method": "play", "args": [0, 6, null], "key": "imp"}, {"time": 36.5, "method": "useAbility", "args": [0, 13, 1, 6]}, {"time": 38.2, "method": "play", "args": [0, 2, null], "key": "hell"}, {"time": 40, "method": "play", "key": "amulet", "args": [0, 17, null]}, {"time": 40, "method": "choose", "args": [0, 95, 1], "choiceCode": "imp3", "sourceId": 5}, {"time": 40.05, "method": "choose", "args": [0, 104, 1], "choiceCode": "imp3", "sourceId": 6}, {"time": 41, "method": "play", "args": [0, 101, {"owner": 0, "id": 13}], "key": "echo"}, {"time": 41.05, "method": "play", "args": [0, 110, {"owner": 0, "id": 13}], "key": "echo"}, {"time": 42.2, "method": "play", "args": [0, 22, null], "key": "rebirth"}, {"time": 42.3, "method": "useAbility", "args": [0, 13, 1, 22]}, {"time": 44.1, "method": "play", "key": "guard", "args": [0, 26, null]}, {"time": 44.2, "method": "useAbility", "args": [0, 15, 1, 26]}, {"time": 44.3, "method": "useAbility", "args": [0, 2, 1, 20]}];

// Recorded engine commands, not scripted HP changes. All actions retain legality checks.
class OpeningDemo {
 constructor(){this.game=new Game({bot:false,aiVsAi:false,startHealth:30,seed:42});this.game.running=true;this.game.interactiveOrdering=true;this.game.interactiveTriggers=false;this.index=0;this.accumulator=0;this.done=false;this.error='';this.label='固定教学起手 · 等待第一步';this.trace=[];}
 settleOrder(){let limit=100;while(this.game.orderRequest&&limit-->0){const r=this.game.orderRequest;this.game.confirmEffectOrder(r.owner,[...r.ids].reverse());}if(limit<=0)throw Error('效果排序未能完成');}
 advance(dt){const g=this.game;if(this.done||!g.running)return;this.accumulator+=dt;
  try{while(this.accumulator>=.05-1e-9&&!this.done&&g.running){this.settleOrder();
   while(this.index<OPENING_DEMO_ACTIONS.length&&OPENING_DEMO_ACTIONS[this.index].time<=g.now+1e-7){
    const a=JSON.parse(JSON.stringify(OPENING_DEMO_ACTIONS[this.index])),args=a.args;
    if(a.method==='choose'){const c=g.choices.find(c=>c.code===a.choiceCode&&c.sourceId===a.sourceId);if(!c)throw Error('触发效果不存在：'+a.choiceCode);args[1]=c.id;}
    if(a.method==='play'){const u=g.p[0].hand.find(u=>u.id===args[1]&&u.key===a.key)||g.p[0].hand.find(u=>u.key===a.key);if(!u)throw Error('手牌不存在：'+a.key);args[1]=u.id;if(a.costKeys){const pool=[...g.p[0].hand];args[2].costIds=a.costKeys.map(k=>{const i=pool.findIndex(u=>u.key===k);if(i<0)throw Error('缺少铭文代价');return pool.splice(i,1)[0].id;});}}
    const source=g.sourceOnField(args[1])||g.p[0].hand.find(u=>u.id===args[1]);const key=a.key||source?.key||a.choiceCode?.replace(/[123]$/,'');
    if(!g[a.method](...args))throw Error('操作被引擎拒绝：'+a.method);
    this.label=g.now.toFixed(2)+'s · '+({play:'部署',choose:'选择触发',useAbility:'发动场上效果',handAbility:'发动手牌效果'}[a.method])+' · '+(g.c.cards[key]?.short||a.choiceCode);
    this.lastKey=key;this.trace.push({time:g.now,method:a.method,args,label:this.label});this.index++;this.settleOrder();
   }
   g.tick(.05);this.accumulator-=.05;this.settleOrder();
   if(g.ended||g.turn!==1){this.done=true;g.running=false;}
  }}catch(e){this.error='第 '+(this.index+1)+' 步：'+e.message;g.running=false;this.done=true;}
 }
 get damage(){return 30-this.game.p[1].hp;}
 get total(){return OPENING_DEMO_ACTIONS.length;}
 get nextTime(){return OPENING_DEMO_ACTIONS[this.index]?.time;}
}

const api={Game,TacticalPlan,OpeningDemo,CARDS,SCHEMA,DEFAULT,config};if(typeof module!=='undefined')module.exports=api;else root.TimePact=api;
})(typeof globalThis!=='undefined'?globalThis:this);



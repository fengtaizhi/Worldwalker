# 《行走异度》第二章「针对性构筑」设计提案

## 1. 总体思路

第二章 13 个遭遇按四组题意分布，避免都考同一件事：

- **雪线回手内战**：N02、N06、N09，考「循环检索是否值得继续滚」。
- **树影部署税**：shadow-blackbox、N04、shadow-seal，考「怪物铺场与减部署链是否被延迟拖死」。
- **潮位/星轨对抗**：tide-ebbwatch、tide-verdict、orbit-survey、orbit-conjunction，考「攻击节奏、直伤与回合计时」。
- **烬契墓地镜像/自伤快攻**：failed-echo、ember-buyers、gray-crate，考「墓地连锁、自费成长与强制攻击」。
- 张数也是题面：30–36 张为尖刀组合；40 张为中速消耗；60 张只在 boss，承担资源战。
- 所有敌方构筑都只用资料内卡牌代号，不写新卡；缺的敌方格后文单列。

---

## 2. 逐个遭遇

### c2-N02｜拦截命令｜雪线

- **题目**：克制雪线循环检索/回手赚资源。  
  依靠 `rearguard` 回手回血、`quartermaster` 回手全员护盾、`veteran` 在雪线怪进出时攒战意、`casualtyroll` 把伤员回手再登场变成持续收益。  
  这套不是单纯比攻击，而是「你越滚，对面越愿意接长盘」。

- **一眼可读**：  
  `rearguard×4`、`veteran×3`、`quartermaster×2`、`casualtyroll×2`、`medic×2`。  
  玩家看到这些牌会意识到：继续用踏雪斥候/换防号角滚回手，很难打穿。

- **所有者的卡组不改直接打，为什么会吃力**：  
  所有者原卡组靠 `vanguard + relief + rearguard + quartermaster` 的雪线回手链赚卡差和护盾，但这套 N02 也在做同样的事，而且更偏向「受伤回手再部署」的奖励。  
  原卡组爆发依赖 `fracture`、`auroraimpact` 和烬契直伤，但 N02 的 `rearguard` 回血与 `quartermaster` 全员护盾会显著抵消 AoE 和碎皮伤害。  
  若玩家还试图用 `vanguard` 弹敌方雪线怪，会触发敌方 `veteran` 战意成长，等于帮对面养刀。

- **收藏里的答案**：
  - `leaveposition｜立刻放弃阵地`：把敌方正对关键怪回手，破坏其 `veteran/casualtyroll` 站位。
  - `warhunt｜战后追捕`：敌方完成攻击的关键怪直接置底，不打回手，绕过 `rearguard` 回血。
  - `stalledastrolabe｜停摆星盘`：星轨牌，拉长敌方攻击间隔，让回手链不再高频进攻。

- **风险**：  
  若玩家完全没有弹敌方怪，`veteran` 的成长主要靠敌方自身循环；需确保 `rearguard` 数量足够维持场面。  
  直伤太多会误伤这套慢速题，因此不应再加过量 `fracture`。

- **张数**：36 张。  
  足够支撑回手收益，又不至于像 60 张那样稀释关键雪线牌；敌方要在前期让玩家看到稳定回手机制，同时保留一定厚度。

- **构筑**：
```json
{"id":"c2-N02","deck":{"fracture":4,"vanguard":3,"relief":4,"rearguard":4,"relayrider":3,"quartermaster":2,"snowdispatch":3,"medic":2,"veteran":3,"snowlinecourier":1,"casualtyroll":2,"snowlinemandate":2,"leaveposition":1,"siegewalker":2}}
```

---

### c2-tide-ebbwatch｜落潮观测点｜潮位

- **题目**：克制初生结点铺场和攻击频率。  
  通过 `ebbguard` 落潮时反伤攻击者、`sunkentider` 落潮直伤、`ebbwarden` 涨落潮分别压部署或给盾、`tidecutline` 延后攻击预告，让玩家不能无脑铺场点脸。

- **一眼可读**：  
  `ebbguard×4`、`sunkentider×4`、`ebbwarden×3`、`tidecutline×3`。  
  玩家看到后立刻明白：攻击会被反伤，攻击预告会被拖慢，应该换成不吃攻击反伤的解法。

- **所有者的卡组不改直接打，为什么会吃力**：  
  原卡组里有 `knot×6`、`vanguard`、`imp` 等中小型怪物，很多时候靠攻击频率与回手链去蹭血。  
  落潮时，每次攻击 `ebbguard` 都会被反 1 点，且 `sunkentider` 不断对角色造成 2 点直伤。  
  若不回头改牌，原卡组的 50 血会在一两轮内被低潮小直伤和反伤耗掉一大截。

- **收藏里的答案**：
  - `longcyclecolossus｜长周期巨像`：星轨牌，巡轨时对所有敌方已登场怪物各 1 点伤害，不吃反伤，适合清理低血潮位怪。
  - `pulse｜断网脉冲`：直接对敌方当前生命最低怪物造成 3 点伤害，绕过攻击反伤。
  - `dephase｜失相`：星轨牌，增加敌方攻击冷却或攻击预告，让低潮反伤怪更慢出手。

- **风险**：  
  潮位怪普遍攻击不高，若玩家大量使用 `fracture`、`gale` 等直伤，可能太快清场。  
  需要靠 `ebbwarden` 的护盾和 `tidecutline` 拖住玩家，避免该题变成纯拼直伤。

- **张数**：30 张。  
  偏快题，谜面要清晰；30 张足够让潮位联动频繁，也不会让玩家打太久。

- **构筑**：
```json
{"id":"c2-tide-ebbwatch","deck":{"tidepicker":3,"tidewatch":3,"ebbwarden":3,"ebbguard":4,"sunkentider":4,"fulltidecall":2,"tidecutline":3,"backtiderule":2,"dualtidemark":1,"ebbcache":1,"ebbhaul":1,"tidecolossus":1,"fracture":2}}
```

---

### ch2-shadow-blackbox｜黑箱转运组｜树影

- **题目**：克制初生结点铺场和减部署链。  
  `patrol` 在敌方怪物入场时增加剩余部署 5 秒，`delaynote`、`seal`、`arbiter` 不断给部署中的怪物加秒，`edict` 还能从墓地反制减部署效果。  
  这道题考玩家：是否还要带大量 9 秒部署的 `knot`，或者继续依赖 `relief` 减部署？

- **一眼可读**：  
  `patrol×3`、`delaynote×3`、`seal×2`、`edict×2`、`arbiter×2`。  
  看到这些牌，玩家会意识到「部署时间」是敌方主要武器，应该减少低效铺场。

- **所有者的卡组不改直接打，为什么会吃力**：  
  原卡组有 `knot×6`，基础部署 9 秒；`vanguard` 回手后换防部署虽然能减 2 秒，但面对 `patrol` 的 +5 秒和 `edict` 墓地反制，实际部署很难压下来。  
  原卡组又依赖怪物回手链维持节奏，一旦场上怪物入场变慢，后续检索、回血、护盾链都会卡住。

- **收藏里的答案**：
  - `pulse｜断网脉冲`：直接清掉低血 `patrol/recorder`，不需等怪物入场。
  - `armillary｜天穹仪`：星轨牌，自己巡轨时增加敌方部署中怪物剩余部署，反制敌方节奏。
  - `traveler｜逆流旅人`：减少己方另一张部署牌 3 秒，帮关键怪抢回速度。

- **风险**：  
  部署税过重会让玩家只能靠魔法直伤，可能把题目变成「无解感」。  
  需要保留 `shell/siegewalker` 这类中慢速怪，避免敌方自己被玩家镜像延迟。

- **张数**：30 张。  
  黑箱题偏压制，30 张保证树影延迟牌上手密度，同时不拖延战局。

- **构筑**：
```json
{"id":"ch2-shadow-blackbox","deck":{"recorder":4,"patrol":3,"arbiter":2,"delaynote":3,"seal":2,"borrowed":2,"edict":2,"scribe":2,"ceasefire":1,"shell":3,"siegewalker":3,"fracture":3}}
```

---

### c2-tide-verdict｜满潮裁决庭｜潮位

- **题目**：克制慢速资源打法，惩罚拖长盘。  
  核心是 `fulltidecall` 让多张潮位怪结算涨落潮，`tidecolossus` 落潮打 2，`sunkentider` 落潮打 2，`fulltideverdict` 把一回合内所有落潮结算乘以 2 点直伤。  
  题目不是单卡强，而是「让对面潮位结算次数堆起来」。

- **一眼可读**：  
  `fulltideverdict×1`、`fulltidecall×4`、`tidecolossus×4`、`sunkentider×4`。  
  玩家看到这套会明白：不能慢慢打，必须打断其落潮结算节奏，或者用更快的直伤终结。

- **所有者的卡组不改直接打，为什么会吃力**：  
  原卡组虽然有三回合左右结束能力，但它是 60 张大卡组，检索到全部关键牌需要一点节奏。  
  若没有及时清掉 `tidecolossus` 和 `sunkentider`，敌方会在一回合内多次落潮，触发 `fulltideverdict` 后单回合直伤有可能致命。  
  原卡组的 `auroraimpact` 和 `gale` 能清一次，但敌方潮位怪血多是 6/7，且有 `ebbguard` 干扰攻击。

- **收藏里的答案**：
  - `fulltideverdict｜满潮裁决`：潮位牌，拿出收藏中的潮位小引擎与敌方对灌落潮伤害。
  - `longcyclecolossus｜长周期巨像`：星轨牌，每巡轨一次扫 1 点，逐步磨掉多只潮位怪。
  - `warhunt｜战后追捕`：将完成攻击的 `tidecolossus/sunkentider` 置底，减少后续落潮源。

- **风险**：  
  若玩家带太多直伤，敌方潮位联动可能来不及展开。  
  此遭遇不能给太多生命值，否则会显得只能靠满潮裁决内卷。

- **张数**：30 张。  
  潮位组合技需要高浓度；30 张能最快让玩家看懂题意，也避免敌方卡组过厚导致组合不快。

- **构筑**：
```json
{"id":"c2-tide-verdict","deck":{"fulltidecall":4,"tidecolossus":4,"sunkentider":4,"tidewatch":3,"tidepicker":2,"ebbguard":2,"ebbcache":2,"flowcall":2,"undertowdiver":2,"tidecutline":2,"fulltideverdict":1,"backtiderule":2}}
```

---

### c2-optional-failed-echo｜废仪名册的余响｜烬契

- **题目**：镜像克制烬契墓地连锁。  
  敌方用 `emptyinvitation` 精准堆墓，`ashharvester` 回收除外区，`namescribe` 检索烬契魔法，`lingeringchant` 与 `finalverse` 把烬契入墓转为直伤。  
  若玩家继续依赖自己的烬契送墓链，会发现对面烧得比你更顺。

- **一眼可读**：  
  `emptyinvitation×4`、`ashharvester×4`、`lingeringchant×2`、`finalverse×1`、`misnamedwitness×2`。  
  看到这些牌后，玩家会明白这不是普通堆墓，而是入墓即伤的连锁。

- **所有者的卡组不改直接打，为什么会吃力**：  
  所有者原卡组的烬契部分依赖 `emptyinvitation` 送两张、`sacrifice/rebirth` 检索、`finalverse` 结算。  
  问题在于 60 张卡组里这些牌数量不多，而敌方是 33 张紧凑堆墓链。  
  如果玩家不调整，自家烬契组件还没展开，敌方可能已经通过 `ashharvester` 回收资源并开始 `lingeringchant` 烧血。

- **收藏里的答案**：
  - `warhunt｜战后追捕`：把完成攻击的 `ashharvester` 置底，遏制敌方回收轴。
  - `longcyclecolossus｜长周期巨像`：星轨牌，反复扫清敌方低血烬契怪，减少入墓触发源。
  - `recall｜余烬招还`：利用收藏中的烬契回收，调整自己墓地节奏。

- **风险**：  
  敌方直伤组合若过顺，容易变成无交互。需控制 `finalverse` 只有 1 张，且 `lingeringchant` 不要超过 2 张。

- **张数**：33 张。  
  烬契连锁需要紧凑度，但又不希望像 30 张那样极致；33 张保留一点容错和场面厚度。

- **构筑**：
```json
{"id":"c2-optional-failed-echo","deck":{"ashharvester":4,"emptyinvitation":4,"cinderkeeper":2,"guard":3,"namescribe":3,"ashvessel":2,"finalverse":1,"misnamedwitness":2,"reverseseating":2,"unansweredseat":2,"lingeringchant":2,"fracture":3,"lantern":3}}
```

---

### c2-orbit-survey｜星轨测轨队｜星轨

- **题目**：克制快攻点脸与高频攻击。  
  `perihelionsentry` 可把指向角色的攻击预告改为攻击自己，`stalledastrolabe` 拉长攻击间隔，`dephase` 增加攻击冷却或预告，`orbitaltide` 在敌方回合巡轨时偷敌方当前回合时间。  
  题目是：快攻打点脸会被哨兵吸走，攻击节奏会被星轨拖慢。

- **一眼可读**：  
  `perihelionsentry×3`、`stalledastrolabe×2`、`dephase×2`、`orbitaltide×2`。  
  玩家看到这些牌就知道不能继续无脑走脸，需要换成非攻击直伤或星轨/潮位体系。

- **所有者的卡组不改直接打，为什么会吃力**：  
  原卡组的雪线回手链需要靠怪物攻击完成最后一击，`knot` 铺场也以攻击为主。  
  `perihelionsentry` 会吸掉指向角色的关键攻击，`stalledastrolabe` 让攻击间隔变长，`dephase` 让已预告的攻击更慢。  
  原卡组若不调整，三回合快攻会被明显拖慢，给敌方更多巡轨价值。

- **收藏里的答案**：
  - `longcyclecolossus｜长周期巨像`：星轨牌，巡轨扫全敌人，不受攻击预告影响。
  - `ebbguard｜退潮守卫`：潮位牌，落潮时被攻击反伤攻击者，让敌方哨兵和怪物打人时付出代价。
  - `dephase｜失相`：星轨牌，镜像反制敌方攻击节奏。

- **风险**：  
  如果玩家完全转向法术直伤，星轨的巡轨值可能来不及体现。  
  需靠 `orbitwatch` 和 `longcyclecolossus` 给敌方场面压力，避免题目空转。

- **张数**：30 张。  
  测轨队应是轻快干扰型，30 张足够展开星轨轴，也不让题面太迟。

- **构筑**：
```json
{"id":"c2-orbit-survey","deck":{"orbitwatch":4,"orbitapprentice":2,"perihelionsentry":3,"retrogradecomet":2,"companionstar":2,"eccentricring":2,"offsetbeacon":2,"longcyclecolossus":1,"dephase":2,"stalledastrolabe":2,"orbitaltide":2,"fallingstar":1,"armillary":1,"fixedchart":1,"derail":1,"siegewalker":2}}
```

---

### c2-optional-ember-buyers｜山口交易点｜烬契

- **题目**：克制魔法依赖和资源消耗。  
  这套利用 `soulkiln` 在怪物入墓时烧 1 点，`imp/cinderkeeper/sacrifice` 反复堆墓，`ashvessel` 回收魔法，`broker` 弃牌抽 2。  
  打法是资源交易式：你越靠魔法拖，对面越靠入墓回收和直伤磨空你。

- **一眼可读**：  
  `cinderkeeper×4`、`imp×3`、`soulkiln×2`、`ashvessel×2`、`broker×2`。  
  玩家看到这些牌会明白：对面会在自己回合不断堆墓、抽牌、回收魔法，并伴随小额直伤。

- **所有者的卡组不改直接打，为什么会吃力**：  
  原卡组依赖 `emptyinvitation` 和 `finalverse` 等烬契魔法，但这些组件的数量较少，且容易在长盘里被敌方 `soulkiln` 的持续 1 点伤害和 `ashvessel` 的资源回收压住。  
  原卡组 60 张偏大，检索到关键魔法需要时间；敌方 31 张的小卡组会更快把墓地交易链转起来。

- **收藏里的答案**：
  - `recall｜余烬招还`：收藏中的烬契回收，可参与自己的堆墓回收竞赛。
  - `stalledastrolabe｜停摆星盘`：星轨牌，放慢敌方 `imp`、`cinderkeeper` 等怪的攻击节奏。
  - `fulltideverdict｜满潮裁决`：潮位牌，用直伤抢在敌方交易链完成前结束战斗。

- **风险**：  
  若敌方直伤太多，会变成无脑烧血。`soulkiln` 只放 2 张，避免过于稳定的磨血。

- **张数**：31 张。  
  交易点题需要小卡组快转，31 张比 30 多一张 `fracture` 作为场面破点。

- **构筑**：
```json
{"id":"c2-optional-ember-buyers","deck":{"ashharvester":3,"cinderkeeper":4,"imp":3,"sacrifice":2,"ashvessel":2,"emptyinvitation":2,"guard":2,"namescribe":2,"soulkiln":2,"broker":2,"mend":2,"lingeringchant":1,"reverseseating":1,"unansweredseat":1,"fracture":2}}
```

---

### c2-N06｜山侧伤员接替队｜雪线

- **题目**：克制快攻与碎片伤害，惩罚无法拆循环的卡组。  
  `rearguard` 回手回血，`medic` 回收墓地小雪线，`veteran` 在雪线怪进出时攒战意，`casualtyroll` 伤员回手再登场给抽牌和回血。  
  这套是「伤员接替」，打长期资源比打瞬时输出更合适。

- **一眼可读**：  
  `rearguard×4`、`medic×3`、`veteran×2`、`casualtyroll×2`、`bulwark×2`。  
  看到这些牌，玩家知道必须优先拆掉伤员链，而不是继续铺一圈打脸。

- **所有者的卡组不改直接打，为什么会吃力**：  
  原卡组的优势是循环检索和中小型怪物蹭血，但面对 N06 的 `rearguard` 回血与 `quartermaster` 护盾，伤害会被长期抵消。  
  `medic` 还能回收墓地中的雪线小怪，使敌方场面更难清空。  
  原卡组的 AoE 只有 `auroraimpact` 和 `gale`，不足以持续清掉反复回手又回血的雪线队列。

- **收藏里的答案**：
  - `warhunt｜战后追捕`：将完成攻击的 `rearguard/veteran` 置底，直接切断回手收益。
  - `stalledastrolabe｜停摆星盘`：星轨牌，减慢敌方攻击频率，让雪线循环不能反复得利。
  - `longcyclecolossus｜长周期巨像`：星轨牌，巡轨扫场，逐步磨掉低攻但高回复的雪线怪。

- **风险**：  
  若回血过多，玩家可能完全打不穿。  
  需要避免敌方再带更多 `mend` 或 `shell`，否则 N06 会从「伤员接替」变成「无解奶阵」。

- **张数**：40 张。  
  这套是精英级消耗战，40 张厚度可支撑回手链，但不至于像 boss 一样 60 张。

- **构筑**：
```json
{"id":"c2-N06","deck":{"rearguard":4,"vanguard":4,"relief":4,"medic":3,"relayrider":3,"snowdispatch":2,"quartermaster":2,"veteran":2,"casualtyroll":2,"snowlinemandate":2,"snowlinecourier":2,"bulwark":2,"fracture":2,"siegewalker":3,"wayfarer":1,"lastsupply":1,"winter":1}}
```

---

### c2-N04｜树影试探｜树影

- **题目**：克制检索链和减部署。  
  `patrol` 在敌方怪物入场时 +5 秒，`recorder` 检索树影魔法并随树影魔法离场加攻，`delaynote`、`seal`、`edict` 从场上和墓地双向拖延。  
  玩家铺得越快，敌方获得越多的延迟窗口。

- **一眼可读**：  
  `patrol×4`、`recorder×4`、`delaynote×3`、`edict×2`、`seal×2`。  
  这套的题面非常直白：只要带大量怪物和减部署，就会撞上部署税。

- **所有者的卡组不改直接打，为什么会吃力**：  
  原卡组有 6 张 `knot` 和大量雪线回手链，几乎所有动作都围绕怪物登场和减部署。  
  `patrol` 会让每一只新怪都变慢，`edict` 专门反制 `relief` 这类减部署效果。  
  一旦部署速度起不来，原卡组的 60 张厚度反而成了拖累。

- **收藏里的答案**：
  - `pulse｜断网脉冲`：直伤清掉 `patrol/recorder`，不等怪物入场。
  - `orbitwatch｜轨钟守望`：星轨牌，每 6 秒巡轨点 1 点伤害，不受部署税影响。
  - `traveler｜逆流旅人`：减少己方部署牌 3 秒，用来突破延迟。

- **风险**：  
  树影部署税对纯怪物卡组压制很强，但对纯魔法直伤卡组可能无效。  
  因此这套不能太肉，否则会变成「不得不全换魔法」。

- **张数**：30 张。  
  偏压制题，30 张保证延迟牌浓度，但不拖长。

- **构筑**：
```json
{"id":"c2-N04","deck":{"patrol":4,"recorder":4,"delaynote":3,"edict":2,"arbiter":2,"seal":2,"ceasefire":2,"borrowed":2,"fracture":3,"shell":2,"siegewalker":2,"scribe":1,"rewinder":1}}
```

---

### c2-orbit-conjunction｜合轨观测站｜星轨

- **题目**：克制长盘资源与无干扰铺场。  
  `ephemeriskeeper` 每次巡轨攒星位，`conjunctionofficer` 合轨时抽牌并打 1，`armillary` 让其他轨期牌立即巡轨，`fallingstar` 根据巡轨次数打脸，`orbitaltide` 偷敌方回合时间。  
  这套打法是「观测站成型后，时间越久对面越亏」。

- **一眼可读**：  
  `ephemeriskeeper×3`、`armillary×1`、`fallingstar×1`、`orbitaltide×2`、`conjunctionofficer×2`。  
  玩家看到这些牌会意识到：不能陪观测站慢慢转，应该要么抢死，要么用反制星轨的牌。

- **所有者的卡组不改直接打，为什么会吃力**：  
  原卡组的爆发需要一定回合展开，尤其在 60 张卡组中搜齐关键牌。  
  敌方观测站会随着双方回合不断巡轨，`ephemeriskeeper` 越攒越大，`fallingstar` 会成为隐藏斩杀点。  
  若玩家无视敌方轨道，进入中盘后会发现敌方角色没被碰到，但自己血线被巡轨结算压得很低。

- **收藏里的答案**：
  - `longcyclecolossus｜长周期巨像`：星轨牌，加入己方轨期轴，配合敌方巡轨节奏反扫场。
  - `fulltideverdict｜满潮裁决`：潮位牌，用落潮直伤抢在观测站成型前结束。
  - `warhunt｜战后追捕`：把完成攻击的长周期巨像或哨兵置底，打断敌方轨期怪续场。

- **风险**：  
  观测站若被玩家用快攻轻易抢断，会失去题意。  
  需保留 `siegewalker/fracture` 作为中期反抢手段。

- **张数**：36 张。  
  精英星轨题需要足够轨期牌支撑合轨，36 张比 30 张更稳定，也不会稀释到 60 张。

- **构筑**：
```json
{"id":"c2-orbit-conjunction","deck":{"ephemeriskeeper":3,"longcyclecolossus":3,"orbitapprentice":3,"orbitwatch":4,"aphelion":2,"armillary":1,"companionstar":2,"conjunctionofficer":2,"offsetbeacon":2,"orbitaltide":2,"fixedchart":1,"fallingstar":1,"derail":1,"dephase":1,"stalledastrolabe":1,"eccentricring":2,"siegewalker":3,"fracture":2}}
```

---

### c2-optional-gray-crate｜灰箱押运队｜赤脉战团

- **题目**：克制攻击点脸与无脑大怪。  
  `bloodkindlevanguard` 自扣 6 血换 +3 攻，受伤后再 +2 攻；`brokencragguard` 自扣 3 血换 +2 攻，并可被武装绑定获得护盾。  
  搭配 `warhunt` 把玩家完成攻击的怪置底、`leaveposition` 弹走正对怪，惩罚玩家依赖攻击频率。

- **一眼可读**：  
  `bloodkindlevanguard×4`、`brokencragguard×4`、`warhunt×2`、`leaveposition×2`。  
  玩家一看就懂：对面会用自伤高攻逼你进入不好打的交换。

- **所有者的卡组不改直接打，为什么会吃力**：  
  原卡组以中小雪线和 `knot` 为主，血量不高，容易被赤脉自伤怪的高攻击换掉。  
  `warhunt` 会直接把完成攻击的关键怪置底，断掉玩家的回手链。  
  原卡组若继续用攻击交换，很容易被赤脉的自费成长拖着走。

- **收藏里的答案**：
  - `fulltideverdict｜满潮裁决`：潮位牌，用直伤绕过赤脉的高攻击交换。
  - `stalledastrolabe｜停摆星盘`：星轨牌，增加敌方赤脉怪物攻击间隔，降低自伤高攻压迫。
  - `ceasefire｜止戈界幕`：树影牌，从墓地取消敌方一次攻击，处理赤脉高攻威胁。

- **风险**：  
  赤脉可用牌很少，本题只能依靠少量赤脉怪 + 大量中立牌。  
  如果玩家带太多 `fracture`，赤脉自伤怪会被轻易点掉，需要靠 `siegewalker/lantern` 保底场面。

- **张数**：30 张。  
  这套题核心是自伤高攻小卡组，30 张最利落；若加厚反而削弱自费成长浓度。

- **构筑**：
```json
{"id":"c2-optional-gray-crate","deck":{"bloodkindlevanguard":4,"brokencragguard":4,"fracture":3,"siegewalker":4,"lantern":4,"traveler":2,"warhunt":2,"leaveposition":2,"wayfarer":1,"balanceinscription":2,"hasteinscription":2}}
```

---

### ch2-shadow-seal｜封缄复核点｜树影

- **题目**：克制怪物铺场与减部署魔法依赖。  
  `seal` 对未登场怪 +5 秒，`delaynote` +4 秒，`arbiter` 也会给未登场怪 +2 秒，`patrol` 再追加怪物入场税。  
  `recorder` 检索树影魔法并累积刻度，`ceasefire` 还能取消一次攻击。  
  这套题逼玩家不要依赖怪物连续登场，否则会被封死。

- **一眼可读**：  
  `seal×3`、`delaynote×4`、`arbiter×4`、`patrol×2`、`recorder×4`。  
  玩家看到这些牌会意识到：这是比黑箱更重的封缄型延迟阵。

- **所有者的卡组不改直接打，为什么会吃力**：  
  原卡组的 `knot×6` 基础部署 9 秒，雪线换防链也需要连续部署。  
  面对 `seal + delaynote + patrol` 的叠加，怪物会出现长时间空等，导致 `knot` 抽牌、`vanguard` 检索、`rearguard` 回血全部迟滞。  
  原卡组若不加入足够直伤或反延迟手段，很容易被树影拖入慢性死亡。

- **收藏里的答案**：
  - `orbitwatch｜轨钟守望`：星轨牌，巡轨点杀低血树影怪，不等怪物入场。
  - `pulse｜断网脉冲`：直接清掉 `recorder/patrol`。
  - `traveler｜逆流旅人`：给自己的关键部署牌减 3 秒，对抗延迟税。
  - `ebbguard｜退潮守卫`：潮位牌，落潮时反伤攻击者，阻止敌方清场后反打。

- **风险**：  
  如果延迟叠加过多，玩家可能完全不想铺怪，导致体验变糟。  
  需要限制 `seal` 为 3 张，并避免同时加入太多 `edict`。

- **张数**：30 张。  
  封缄题讲究浓度，30 张可让玩家立刻读懂，并在几回合内决定是否换牌。

- **构筑**：
```json
{"id":"ch2-shadow-seal","deck":{"recorder":4,"arbiter":4,"delaynote":4,"seal":3,"patrol":2,"ceasefire":1,"borrowed":2,"edict":2,"scribe":1,"rewinder":1,"shell":2,"siegewalker":2,"fracture":2}}
```

---

### c2-N09｜扣留线｜雪线 boss

- **题目**：克制资源型卡组最终战，惩罚试图用同一套循环从头打到尾的玩法。  
  这套是雪线回手 boss 完成体：`breaker` 登场即破坏敌方场上一张牌，并可从卡组盖放即时魔法；`relief`/`snowlinemandate` 做连续换防；`veteran` 稳定攒战意；`command` 唯一牌持续从卡组调度雪线怪；`fracture` 提供单点直伤。  
  boss 的题目不是「杀得快」，而是「你是否有拆掉指挥中心的能力」。

- **一眼可读**：  
  `breaker×3`、`command×1`、`rearguard×4`、`relief×4`、`veteran×4`、`fracture×4`。  
  玩家看到 `command` 和 `breaker` 会明白：这是资源调度+破坏型 boss，必须换入能拆雪线轴的牌。

- **所有者的卡组不改直接打，为什么会吃力**：  
  原卡组本身也是雪线回手链，但 boss 60 张的厚度和 `command` 持续检索让敌方雪线资源不断。  
  `breaker` 登场可以直接拆掉玩家的 `knot/vanguard/command` 等关键牌。  
  `fracture×4` 可点杀血薄检索核心，导致玩家回手链频繁断轴。  
  若玩家不改卡组，容易在 boss 战中进入「虽然死不了，但怎么也压不过去」的资源对耗。

- **收藏里的答案**：
  - `warhunt｜战后追捕`：将完成攻击的 `breaker/veteran` 置底，避免其持续发挥。
  - `stalledastrolabe｜停摆星盘`：星轨牌，拖慢 boss 的 `breaker` 与大型怪攻击。
  - `fulltideverdict｜满潮裁决`：潮位牌，直伤突破雪线回手回复。
  - `ceasefire｜止戈界幕`：从墓地取消一次关键攻击，打断 boss 的高压回合。

- **风险**：  
  boss 不应靠堆数值压人，否则会让玩家误以为只能继续刷大。  
  `command` 唯一牌只放 1 张，并避免放入过多 `fracture/offbeat`，否则玩家没机会拆问题。

- **张数**：60 张。  
  boss 是资源战，60 张可与所有者的 60 张卡组持平，防止被玩家轻易耗空。  
  同时也是本章唯一需要真正考虑卡组厚度的遭遇。

- **构筑**：
```json
{"id":"c2-N09","deck":{"fracture":4,"breaker":3,"rearguard":4,"relief":4,"vanguard":4,"veteran":4,"relayrider":4,"snowlinemandate":4,"offbeat":3,"auroraimpact":2,"quartermaster":3,"bulwark":3,"siegewalker":3,"medic":3,"snowdispatch":2,"snowlinecourier":2,"casualtyroll":2,"hasteinscription":1,"balanceinscription":2,"winter":1,"command":1,"lastsupply":1}}
```

---

## 3. 改编门槛与节奏建议

- **查看敌方构筑**应放在接敌前，既包括普通战也包括精英/boss。玩家必须先看构筑，再决定是否改卡。
- **织点免费编组**仍作为常规门槛。前几场战斗后，玩家会形成「看构筑 → 回织点 → 换 3–5 张 → 打」的循环。
- **第一章存档**进入第二章时，建议给 3 枚初始碎片，让玩家在遇到第一场不适配的精英战时可以立刻远程编组一次。
- **普通战**胜利给 1 碎片，**精英战**胜利给 2 碎片。第一次使用「远程编组」时可减免为 1 碎片，用于引导。
- **精英战和 boss 前的首领战备**应当免费；但远程编组不建议免费，否则会失去规划感。
- 建议把 `ch2-shadow-blackbox`、`c2-tide-verdict`、`ch2-shadow-seal` 前设置可回头到达的织点。  
  这样玩家可以先查看敌方构筑，再步行回去免费改卡，不必过早消耗碎片。
- 不要让每场都强制远程编组。  
  多数普通战应该靠织点免费编组解决；碎片主要用于隐藏精英和 boss 前的临时调整。

---

## 4. 现有牌出不了的题

以下题目无法用现有牌完全写进构筑，因此单列，不放进上述 13 套牌。

1. **直接惩罚敌方回手/检索链**  
   现有雪线牌只有 `veteran`、`frontline command` 等间接收益，没有「敌方怪物回手时造成伤害/增加部署」的敌方规则。  
   若后续想更明确针对玩家雪线循环，可新增一张雪线敌方魔法或怪物，例如：
   > 「每有一次敌方怪物从场上回手，对其拥有者造成 2 点伤害，并使该怪下一次部署 +2 秒。」

2. **封锁敌方墓地而不是只做镜像堆墓**  
   现有多数烬契牌都在经营己方墓地，没有「除外敌方墓地或让敌方墓地牌失效」的牌。  
   若想真正破解玩家的烬契连锁，可新增一张烬契敌方魔法：
   > 「选择敌方墓地最多两张烬契牌除外；本回合其同名牌不能触发入墓效果。」

3. **明确反制魔法依赖的牌**  
   树影现有牌主要增加怪物部署时间或取消攻击，不能直接阻止玩家大量使用魔法。  
   若希望更直接考「魔法依赖」，可新增树影敌方魔法：
   > 「本回合内敌方下一张从手牌部署的非魔法牌部署 +3 秒；若敌方本回合已部署过魔法，则改为其对敌方角色造成 2 点伤害。」

这些概念不进入现有构筑，只作为后续补充方向。

---

## 5. 验证计划

用所有者第一章结束时的存档重打第二章，重点观察以下指标：

1. **不改卡通关不再轻松**  
   如果原 60 张卡组不换牌仍能像现在这样只掉 2 血、平均 3 回合，说明题意失败。  
   目标：不改卡时，部分精英和 boss 应出现明显掉血或败北，普通战也应从 3 回合升到 5 回合以上。

2. **每次换牌是否有明确理由**  
   记录玩家在每场前换入的牌。  
   判断标准：换入牌应集中在 `warhunt`、`leaveposition`、`pulse`、`stalledastrolabe`、`longcyclecolossus`、`fulltideverdict`、`ebbguard` 等解牌，而不是随便换。

3. **收藏利用率上升**  
   之前星轨/潮位牌 0 使用。  
   验证时统计第二章通关后，是否有至少 10 张原本在收藏中的牌被编入过卡组。

4. **读懂题面与胜率关系**  
   设计玩家日志：先看敌方构筑，写下「这套在针对什么」。  
   如果玩家判断正确，应该能在 1–2 次换牌内打赢；判断错误则应有明显失败风险。  
   若玩家判断正确但仍稳输，说明题太难。

5. **不要误伤别的打法**  
   用同一套改动分别打其他遭遇，确认不会因为加入星轨/潮位引擎就自动碾压多数战斗。  
   若某张解牌出场率超过 7/13，需要重新检查是否过于泛用。

6. **时间与碎片经济**  
   记录每场是否都需要远程编组。  
   如果玩家不买碎片也能靠织点完成绝大部分调整，且精英前有合理免费战备，说明节奏成立。
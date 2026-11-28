# 行走异度 AI 通关赛本地验证

正式赛制和接口见 [裁判规则](../../../outputs/行走异度-AI通关赛-规则-20261128.md)。这里用于本地验证。战役运行到第二章结束，双方都通关时以最终主卡组进行两场换座测试，确认策略可以控制任一侧。战役达到 1200 游戏秒仍未结束时，本地验证记为未决。

## 本地运行器接口

独立 CommonJS 文件仅导出自己的策略。可以只实现其中部分函数，缺省时使用中性的比赛默认行为。

- `route(ctx)` 返回当前合法候选地点的 id。
- `pack(ctx)` 返回奖励卡包的索引。
- `relic(ctx)` 返回宝箱遗物的 id。
- `shop(ctx)` 每次返回单笔动作 `{type:'card',index}` 或 `{type:'relic',id}`，返回 null 时离开。
- `rebuild(ctx)` 返回 `{deck,collection}`。卡牌总库存必须保持不变，不能超出规则上下限。上下文的 `phase` 是 camp 或 map。map 时只接受有足够重组碎片且发生变动的方案。
- `event(ctx)` 返回候选项索引，也可返回 `{index,out,incoming,trimmed}`。out 和 incoming 均为卡 ID，trimmed 是移除卡的列表。
- `story(ctx)` 返回当前叙事选择。
- `deploy(ctx)` 返回部署评分增量。引擎排除的行动仍不可执行。
- `attack(ctx)` 返回攻击目标评分增量。
- `choose(ctx)` 返回可选效果的合法目标 value，或 undefined 采用引擎选择。

战役 ctx 包含 `phase,run,node,nodes,settings,cards,options`。options 对应当前候选项，商店为 `{cards,relics}`；事件为合法的 `{index,choice}`。战斗 ctx 包含 `owner,active,turn,now,budget,mine,enemy,cards`，每侧可见 `hp,maxHp,handCount,deckCount,board,grave`，仅 mine 含手牌列表。部署另含 `key,score`；攻击另含 `unit,target,score`；效果选择另含 `choice,options,value`。

请仅依据提供的局面做决策。勿读取或改动对手、运行器、引擎、战役数据、结果、系统配置或种子未来的随机结果。比赛进程按可信本地代码运行，策略接口限制可见状态，但不提供系统级安全隔离。

```powershell
node work/batch-playtest/competition/verify-gpt.cjs 1,2,3,4,5
node work/batch-playtest/competition/verify-gpt.cjs 2 --mirror
node work/batch-playtest/competition/benchmark.cjs --runs 112 --start 90001 --workers 3
```

`benchmark.cjs` 默认对照参赛获胜版和 V2。两版使用相同种子，双方都通关时运行 30 生命换座决斗。用 `--out` 保存逐种子结果。

单方验证支持环境变量 `WORLDWALKER_CONTEST_ENTRY`、`WORLDWALKER_CONTEST_HTML` 和 `WORLDWALKER_CONTEST_REPORT`，分别指定参赛脚本、游戏 HTML 和报告路径。加 `--shops` 启用自动购物。

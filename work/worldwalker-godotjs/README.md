# 行走异度 · Godot 正式版（GodotJS）

目标：用 Godot 原生界面复刻玩家网页版（`outputs/行走异度-玩家网页版-20261127-长地图.html`），导出 Windows 和安卓。

## 架构

- **规则层**：直接复用网页版的 JS，不翻译，放在 `rules/`。
  - 由 `tools/sync-rules.cjs` 从玩家版 HTML 生成，不要手改。
  - 对战引擎按语言分 `battle_zh.js` 和 `battle_en.js`，都已装好敌人构筑、遗物、扩展遗物和成就钩子。
  - `campaign.js` 包含战役、第二章、无尽、固定卡包、路边事件、商店、扩展遗物和卡牌数据。
- **桥接**：`bridge/rules.js` 是全局节点 `Rules`，用 JS 写。GDScript 通过它调用规则，跨语言的数据一律用 JSON 字符串或简单数值。
  - JS 对象不能直接作为 Godot Dictionary 返回，会报 "failed to translate returned value"。
  - JS 类名不能和全局节点同名：类叫 `RulesBridge`，全局节点叫 `Rules`。
  - 模块路径用相对路径，例如 `require("../rules/campaign")`，并且不写 `./`。
- **界面**：GDScript，放在 `scenes/` 和 `scripts/`。

## 工具

- **编辑器**：GodotJS v1.1.0 beta1，基于 Godot 4.6.1，JS 引擎 QuickJS-ng，位置 `work/godotjs-tools/editor/`。不能用官方 4.7 打开本项目。
- **技术验证记录**：`work/godotjs-poc/README.md`。

## 命令（在本目录执行）

```powershell
$gd = (Resolve-Path '..\godotjs-tools\editor\windows-editor-4.6.1-qjs-ng\godot.windows.editor.x86_64.exe').Path
node tools/sync-rules.cjs                         # 在仓库根执行：node work/worldwalker-godotjs/tools/sync-rules.cjs
& $gd --headless --path . --import                # 新增或修改资源后先导入
& $gd --headless --path . -- --smoke              # 规则冒烟测试，结果写入 user://smoke.json
& $gd --headless --path . -- --controller-test    # 对战控制器脚本测试（与 Node 下 tools/controller-test.js 对照）
& $gd --path . -- --shot                          # 对战画面截图到 user://battle-*.png
& $gd --path . -- --input-test                    # 真实鼠标事件：上拖出牌、横滑浏览手牌
& $gd --path . -- --fx-test                       # 攻击动效、命中效果、触发窗、场上选目标（真实点击）并截图
node tools/compare-controller.cjs "$env:APPDATA\Godot\app_userdata\行走异度\controller.json"   # 对照 Godot 与 Node 的控制器结果
& $gd --path .                                    # 打开战役（默认）
& $gd --path . -- --practice                      # 打开练习战
& $gd --headless --path . -- --campaign-test-logic # 战役控制器连续走 12 个地点（含存档重载）
& $gd --path . -- --campaign-test                 # 战役画面截图：地图、全图、开战、战后选包
& $gd --path . -- --chapter-two-test              # 第二章场景、路边事件（真实点击）截图
```

`user://` 在 Windows 上对应 `%APPDATA%\Godot\app_userdata\行走异度\`。

## 验证状态（2026-11-27，第 1 阶段）

- `--smoke` 的结果与 Node 下运行 `tools/smoke.js` 逐字节一致。流程是新建战役、第一章首战、领包，再走第二章预览并打星轨测轨队，耗时约 0.9 秒。
- 对战原型每帧推进、取局面、刷新界面平均约 1.3 毫秒。
- 截图确认中文正常显示，对局实时推进。

## 进度

1. **骨架**：已完成。包括规则层抽取、桥接、对战原型。
2. **对战界面**：进行中。见下方「第 2 阶段」。
3. **战役界面**：已完成（复活暂缓）。见下方「第 3 阶段」。
4. **其余**：待做。主菜单、设置、教程、卡组编辑、图鉴、中英文、存档、音效动效。
5. **导出**：待做。Windows 和安卓，安卓需要 JDK、Android SDK 和 GodotJS 安卓模板。

## 第 2 阶段：对战界面

**对照标准**：`reference/` 下玩家网页版的手机（844×390）和电脑（1280×720）截图，用 `tools/capture-reference.cjs` 重新截。页面脚本拆在 `reference/ui-*.js`，CSS 在 `reference/battle-css.txt`。

**结构**：
- `bridge/battle_controller.js`：页面交互逻辑的无 DOM 移植。按原函数名移植了选择、行动、拖放落点、战术暂停预演、回合自动暂停、结束回合、排序窗、触发窗、可选触发、主动效果、手牌效果、卡牌详情和全部提示文案，`view()` 输出整份视图数据。
- `scripts/battle/battle_screen.gd`：手机布局，按 `mobile-battle.css` 的尺寸和配色还原。还原了手机交互：横滑浏览、上拖出牌、再点一下打开详情抽屉。
- `scripts/battle/slot_view.gd`、`hero_view.gd`、`hand_card.gd`：场地格、角色、手牌三种控件。
- `scripts/ui/`：
  - `box.gd` 配合 `shaders/panel.gdshader`：画 CSS 风格的渐变、圆角和边框。
  - `card_art.gd`：按网页 CSS 规则选择和裁切卡图。
  - `ui_kit.gd`：字体、按钮样式。

- `scripts/battle/fx_layer.gd`、`sfx.gd`：战斗动效和合成音效，照搬 `reference/ui-combat-fx.js`。包括攻击冲刺、命中光环和碎屑、伤害数字、反伤、重击冲击圈、棋盘震动，以及各类提示音。
- 场上选目标：控制器移植了 `ui-visual-picker.js` 的会话逻辑，GDScript 负责发光格、底部选择条和卡片托盘。主动效果、可选触发、触发窗、余烬招还、余火再燃都走这套流程，和玩家版一样不显示下拉框。

**已验证**：
- 控制器测试在 Godot 和 Node 下逐行一致，包括断章冲击选目标的用例。
- 用真实鼠标事件测试：上拖出牌成功；横滑只浏览，不会出牌。
- `--fx-test`：
  - 久战剑士攻击空壳载体，冲刺、命中、−6 和反伤 −2 都正确显示。
  - 断章冲击的触发窗勾选后进入选目标，敌怪格发光。
  - 真实点击后效果结算，目标从 7 降到 3。
  - 旅程遗物按钮显示"· 1"，打开时暂停，关闭后恢复；双刻盘两步选目标，一张部署 5.8→8.8s，另一张 3.8→0.8s。
- 截图与网页版手机布局对照一致。

- 旅程遗物：控制器移植了 `battle-relic-ui.js` 和 `relic-expansion-battle-ui.js`。内容包括：
  - 携带遗物列表、"现在可用"的主动遗物及其分步选目标。
  - 秘密标记。
  - 间隙哨、锁匣这类反应遗物会自动弹出。
  - 打开面板时暂停，关闭后恢复。

**未做**：
- 设置齿轮（音效开关、音量、动效简化）
- 牌组、墓地、除外区浏览（玩家版手机布局本身隐藏，电脑布局才有）
- 英文
- 教程

## 第 3 阶段：战役界面

**对照材料**：在仓库根执行 `node work/worldwalker-godotjs/tools/split-campaign.cjs`，从玩家版 HTML 拆出三份文件：
- `reference/campaign-ui.js`：最终的战役界面脚本。内容是 adventure.js 打完补丁后，再拼上地图、商店、遗物、成就、第二章、路边事件、编组等界面脚本。
- `reference/campaign-page.html`：页面结构。
- `reference/campaign-css.txt`：样式。

**规则来源**：`tools/sync-rules.cjs` 的所有模块都从玩家版 HTML 切出，不读当前源文件。源文件可能已领先于产物，比如别的智能体正在加的潮位卡。

**做法**：和对战一样。新增 `bridge/campaign_controller.js`，按原函数名移植界面逻辑并输出视图数据，GDScript 负责画面。存档写到 `user://campaign.json`，结构和网页存档相同（`run` 对象）。

**分批**：
1. **3a 主流程**：
   - 读档或新建
   - 地图总览（`drawCampaignOverview`、`spreadCampaignWaypoints`），含节点状态和线路样式
   - 地点面板（`render`）
   - 前往（`action("enter")`）
   - 战斗：开战、继续、结束，结束后接 `C.result`
   - 战后选包（`packs`、`C.claim`）
   - 回复、宝箱遗物（`relicChoices`）、商店单卡（`C.stock`、`C.buy`）
   - 织点编组（`editor`、`commitCampaignDeck`）
   - 查看敌方构筑、胜负结局、重新开始、提示条
   - **3a 已完成**：
     - `bridge/campaign_controller.js` 和 `scripts/campaign/`（地图画布、战役画面）已实现上述全部内容。
     - 启动默认进入战役，`-- --practice` 进入练习战。
     - 验证：`-- --campaign-test-logic` 在 Godot 内连续走 12 个地点，存档重载一致；与 Node 下 `tools/campaign-test.js` 的流程相同。`-- --campaign-test` 截图覆盖地图近景、全图、开战、战后选包。
2. **3b 地图操作**：
   - 缩放档位、拖动平移
   - 自动定位下一站
   - 编组机会提示（`campPreviewIds`、`campHint`）
3. **3c 战役附加**：
   - **已完成**：
     - 第二章剧情：第一章首领胜利后自动进入第二章；第一章回顾按线索显示；N01–N10 的场景与选择；第二章结局。
     - 战后选包里的"跳过同化奖励"和"查看运输记录"。
     - 路边事件：选项可附带卡组牌、收藏牌或多张移除，付不起时走兜底；待兑现事件。
     - 旅途余响。
     - 验证：`-- --campaign-test-logic` 从第一章首领胜利打到第二章结局（共享副本或封存，含路边事件）；`-- --chapter-two-test` 截图并真实点击路边事件选项。
     - 成就：规则模块从玩家版切出（`WorldwalkerAchievements`），档案存 `user://achievements.json`；战斗结束把 `WorldwalkerBattleAchievements.report` 交给战役；左上角达成提示依次弹出；遗物栏旁"成就 n/58"按钮打开图鉴。
     - 编组：碎片远程编组、烧牌重组（`showBurnPicker` 选代价→预览→保存）、跳过织点。
     - 扩展遗物：暮色路标标记路线、启程便笺重抽卡包。
     - 地点面板和编组提示里的"地图定位"。
     - 验证：`-- --campaign-test-logic` 增加成就与烧牌行；`-- --campaign-test` 截图达成提示、成就图鉴、编组面板（每次从空存档开始）。
   - **暂缓**：复活预览。

## 已知事项

- 中文目前用的是系统字体回退。安卓需要随包附带中日韩字体。
- 卡图已导入（`assets/art/`）。地图图片尚未导入。






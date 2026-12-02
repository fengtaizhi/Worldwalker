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
node tools/trigger-usage-test.js                  # 触发窗同名限次：勾一个后其余变灰，不能同时发动的组合不进入选目标
& $gd --path .                                    # 打开标题画面（默认）
& $gd --path . -- --practice                      # 打开练习战
& $gd --headless --path . -- --campaign-test-logic # 战役控制器连续走 12 个地点（含存档重载）
& $gd --path . -- --campaign-test                 # 战役画面截图：地图、全图、开战、战后选包
& $gd --path . -- --chapter-two-test              # 第二章场景、路边事件（真实点击）截图
& $gd --headless --path . -- --tutorial-test-logic # 教程 16 步与中途切换语言（与 Node 下 tools/tutorial-test.js 对照）
& $gd --path . -- --tutorial-test                 # 教程：真实点击和拖牌走完并截图
& $gd --path . -- --menu-test                     # 标题画面、设置、隐私政策、切换语言
& $gd --path . -- --campaign                      # 跳过标题直接进战役（任一测试参数后加 --lang=en 看英文）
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
4. **玩家外壳**：已完成。见下方「第 4 阶段」。
5. **导出**：Windows 正式版已导出并通过测试；安卓调试版 APK 已签名，但还没在真机上跑过。见下方「第 5 阶段」。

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

## 第 4 阶段：玩家外壳

**对照材料**：`reference/player-shell.js` 是玩家版 HTML 外壳的脚本（大段内嵌页面已折叠，隐私政策正文省略），外壳 CSS 见玩家版 HTML 开头的 `<style>`。

**流程**：启动进入标题画面。「开始」在首次完成教程前进入交互教程，完成最后一步「进入战役」后记下完成状态并进入战役；之后「开始」直接进入战役。「退出」关闭程序。

**内容**：
- **标题画面** `scripts/menu/menu_screen.gd`：封面图（`assets/menu-cover.png`，由 sync-rules 从玩家版切出）、WORLDWALKER、标题与花饰、标语、三块木纹按钮、AI 图片说明。按触屏横屏的 CSS 数值排版。
- **设置** `scripts/ui/settings_dialog.gd`：语言、音效、音量、动态效果，改动立即生效；隐私政策；主菜单、全屏。标题画面、战役、对战右上角的齿轮都打开它，对战中打开会暂停、关闭后恢复。
- **偏好** `scripts/prefs.gd`（全局节点 `Prefs`）：存 `user://preferences.json`，首次默认英文，与玩家版相同。测试参数下固定中文且不写盘，`-- --lang=en` 可切英文。
- **教程**：`battle_controller.js` 移植了 `ui-tutorial.js` 的 16 步（含攻击练习）和玩家版的手机短句；对战画面在回合条下显示教程条，点标题展开全文，引导目标加金色描边。
- **英文**：
  - 战役：与网页相同，用 `CAMPAIGN_EN` 对渲染文字做最长优先替换（`bridge/locale.js`）。
  - 对战：英文规则模块提供卡名和卡文；界面文字用 `rules/battle_ui_en.json`，由 `tools/extract-locale.cjs` 把网页中、英两版对战页的字符串按代码位置配对得到；少数词序不同的句子在控制器里直接写中英两版，或补在 `bridge/locale.js` 的 `BATTLE_EXTRA`。
  - 对战中切换语言不重开对局：对局对象改用英文规则模块的原型并换上英文卡牌文字，与网页 `restoreLocaleState` 相同。
- **音效与动效**：设置直接作用于 `sfx.gd` 和 `fx_layer.gd`。

**验证**：
- `-- --tutorial-test-logic`：Godot 与 Node 下 `tools/tutorial-test.js` 结果一致。16 步走完后得到 `finished`；中途切英文，步骤和手牌保持不变。
- `-- --tutorial-test`：真实点击、拖牌走完整个教程并截图。
- `-- --menu-test`：标题、设置、隐私政策，以及切换语言后的重新标注。
- `-- --campaign-test --lang=en` 和 `-- --chapter-two-test --lang=en`：英文截图。

**字体**：随包附带两款 SIL OFL 字体，原样未改，许可证放在同目录 `assets/fonts/` 并随导出打包。
- 思源黑体：Noto Sans SC Regular（简中子集），用于正文，对应网页的微软雅黑。粗体由引擎合成。
- 霞鹜文楷 Lite Regular v1.530，用于标题画面，对应网页的楷体。
- 英文界面把系统拉丁字体放在最前，Windows 为 Segoe UI，安卓为 Roboto，以 Noto 补中文。
- ⚔ ♨ ✥ 等符号由系统表情和符号字体补齐。
- 与网页版的差别：思源黑体的「·」是全角，「遭遇战 · 雪线」比微软雅黑下略宽。

## 第 5 阶段：导出

**模板**：GodotJS v1.1.0 beta1（4.6.1，QuickJS-ng）的导出模板，从 github.com/godotjs/GodotJS/releases 下载到 `work/godotjs-tools/download/`，解压到 `work/godotjs-tools/template/`。再按标准文件名复制到 `%APPDATA%\Godot\export_templates\4.6.1.stable\`，这样 `export_presets.cfg` 里不用写本机路径。

| 文件 | SHA-256 |
| --- | --- |
| `android-template_debug-4.6.1-qjs-ng.zip` | `433d8b79704be9fe32e705e64f211b407d768642263fdca0a9f23cc684083ac5` |
| `android-template_release-4.6.1-qjs-ng.zip` | `490ab7852d0b8fbbe60476d3a9aeeb1bb9aadb0bb4a48c5659a5e24957022b45` |
| `windows-template_release-4.6.1-qjs-ng.zip` | `1c814b942a1971a8919dfa57e3bbcfddd0bed9ebc4dc81a87d6ee1ad88c00a20` |
| `NotoSansSC-Regular.otf`（notofonts/noto-cjk） | `faa6c9df652116dde789d351359f3d7e5d2285a2b2a1f04a2d7244df706d5ea9` |
| `LXGWWenKaiLite-Regular.ttf`（lxgw/LxgwWenKai-Lite v1.530） | `f799a538a3355877e597a0ae04050e897932c9ae7689eb9227c2953c5dd549ea` |

Windows 正式版模板的压缩包里有两个 exe。`godot.windows.template_release.x86_64.exe` 才是正式模板；另一个 292 KB 的是控制台包装程序，误用时导出会报「pck 区未找到」。

**安卓工具链**：沿用 `work/android-tools/` 里已有的 JDK 17 和 Android SDK（build-tools 35.0.1）。这两个路径写在本机 Godot 4.6 的编辑器设置里。调试签名用 `%APPDATA%\Godot\keystores\debug.keystore`，是标准的 Android 调试密钥。

**导出命令**（在本目录执行，产物在 `build/`，不进 git）：

```powershell
& $gd --headless --path . --export-release Windows build/windows/Worldwalker.exe
& $gd --headless --path . --export-debug Android build/android/Worldwalker-debug.apk
& build\windows\Worldwalker.exe -- --campaign-test --lang=en   # 导出的程序同样接受测试参数
```

**导出设置**：
- JSON 和 JS 在运行时按路径读取，所以 `include_filter` 显式写了 `*.json, *.js`。
- 安卓只打 arm64-v8a，不申请联网权限，屏幕横向。
- 包名暂定 `com.worldwalker.godot`，与旧的网页套壳安卓版（`com.worldwalker.mobile`）分开，两者可以同时安装。
- 图标沿用旧安卓版的 `icon.svg`。

**已验证**：
- 导出的 Windows 正式版是单个 exe，约 113 MB。跑通了冒烟、教程逻辑、标题画面和英文战役截图。
- APK 签名校验通过；包名 com.worldwalker.godot，最低 Android 7.0（SDK 24），目标 SDK 35。

**待做**：
- 安卓真机测试。
- exe 图标。
- 安卓正式签名。

## 修复记录

- **2026-11-29 触发窗循环**：触发窗里同时出现两个同名限次效果（如两只拾灰祭徒同时登场）时，两个都勾选会先进入选目标，选完后 `confirmTriggers` 拒绝，又回到触发窗，形成循环。网页版的 `updateTriggerUsage`（勾一个后同名的变灰）没有移植过来，而且它只认 `oncePerName`。
  - `battle_controller.js`：`triggerFeasible` 在游戏副本上试算与 `confirmTriggers` 相同的流程，覆盖所有限次（同名每回合、每场等）；`triggerBlocked` 给出与已勾选项不能同时发动的行；`triggerPick` 在进入选目标前拒绝不能同时发动的组合。
  - `battle_screen.gd`：勾选变化时调用 `trigger_blocked`，把不能同时发动的行变灰并显示原因；取消勾选后恢复。
  - 回归测试 `tools/trigger-usage-test.js`；`--controller-test` 结果仍与 Node 一致；Windows 版已重新导出。

## 已知事项

- 卡图已导入（`assets/art/`）。地图图片尚未导入。






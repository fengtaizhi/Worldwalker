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
& $gd --headless --path . -- --board-perf         # 对战画面性能测试
& $gd --path . -- --ai --shot                     # 开窗口跑 AI 对战并截图到 user://battle_view.png
& $gd --path .                                    # 打开对战原型（玩家操作）
```

`user://` 在 Windows 上对应 `%APPDATA%\Godot\app_userdata\行走异度\`。

## 验证状态（2026-11-27，第 1 阶段）

- `--smoke` 的结果与 Node 下运行 `tools/smoke.js` 逐字节一致。流程是新建战役、第一章首战、领包，再走第二章预览并打星轨测轨队，耗时约 0.9 秒。
- 对战原型每帧推进、取局面、刷新界面平均约 1.3 毫秒。
- 截图确认中文正常显示，对局实时推进。

## 进度

1. **骨架**：已完成。包括规则层抽取、桥接、对战原型。
2. **对战界面**：待做。按玩家版复刻拖动部署、攻击、选择窗口、战术暂停、卡牌详情和状态显示。
3. **战役界面**：待做。长地图、奖励、商店、宝箱、路边事件、遗物、第二章剧情。
4. **其余**：待做。主菜单、设置、教程、卡组编辑、图鉴、中英文、存档、音效动效。
5. **导出**：待做。Windows 和安卓，安卓需要 JDK、Android SDK 和 GodotJS 安卓模板。

## 已知事项

- 中文目前用的是系统字体回退。安卓需要随包附带中日韩字体。
- 卡图、地图图片尚未导入。

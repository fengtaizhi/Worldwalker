# GodotJS 技术验证（2026-11-27）

验证目标：在 Godot 里直接运行现有 JS 规则引擎，结果要和 Node 完全一致，并且能导出 Windows exe。

## 环境

- **GodotJS** v1.1.0 beta1，基于 Godot 4.6.1，JS 引擎用 QuickJS-ng。来源：github.com/godotjs/GodotJS/releases。
- **下载位置**：`work/godotjs-tools/`，已被 git 忽略。

| 文件 | SHA-256 |
| --- | --- |
| `windows-editor-4.6.1-qjs-ng.zip` | `041b761a945b6a34d40f508dbd1accca462d943d2941c3a1a4568f84dd29c1d4` |
| `windows-template_debug-4.6.1-qjs-ng.zip` | `6d2bb3e37065fc955983a7dfc1408af910e8cfd75d1ee0de008971dafa83fcdc` |

## 文件

| 文件 | 内容 |
| --- | --- |
| `engine.js` | 从 `work/desktop-dev/pages/zh.html` 抽出的规则引擎，用 `node ../godotjs-tools/extract.cjs engine.js` 重新生成 |
| `scenario.js` | 9 局固定种子的 AI 对战，Node 和 Godot 共用 |
| `node-ref.cjs` | Node 参考运行，输出 `reference.json` |
| `main.js` | Godot 场景脚本，用 CommonJS 写法：`require("godot")`、`exports.default = class extends godot.Node` |

## 结果

1. **编辑器内运行**（`--headless --path .`）：9 局的胜负、时间、双方生命、出牌数、攻击数、日志行数，与 Node 逐字节一致。
2. **导出的 Windows exe**：同样逐字节一致。`export_presets.cfg` 用 `include_filter="*.js"` 把非脚本 JS 打进 pck。
3. **性能**：
   - 载入引擎约 21 毫秒。
   - 9 局 AI 对战在 QuickJS 下约 3.0 秒，Node 下 0.43 秒，慢约 7 倍。
   - 实时对局每秒只需 20 步规则推进，余量很大。

## 踩过的坑

- **模块路径**：`require("./engine.js")` 会解析成 `res:/engine.js` 并失败。要用模块 ID，例如 `require("engine")`，对应 `res://engine.js`。
- **导出后的写入**：导出后 `res://` 只读，结果要写到 `user://`。

## 尚未验证

- 战役层脚本（Campaign、chapter-two 等依赖 `window` 的脚本）。
- GDScript 与 JS 之间互相调用。
- 安卓导出。

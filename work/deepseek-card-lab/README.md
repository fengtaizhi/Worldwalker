# Worldwalker 与 DeepSeek 的资料交接

从项目根目录运行 `work/deepseek-card-lab.py sync-project`，把资料库中指定的现行 Markdown 和 Excel 上传到现有的 DeepSeek API 账号。脚本比对资料空间清单里的哈希，恢复相同内容的远程文件，并把有效文件 ID 写入 `project-files.json`。同一份内容重复运行不会再上传。资料变更后先完成资料空间同步，再更新 DeepSeek 文件索引。

使用 `verify-project` 可以让 DeepSeek Flash 引用全部文件回答一次简短的版本核对。核对结果和用量记录保存在 `project-files-check.json`。只有需要复核时才运行该命令。

批处理任务可以用 `project_sources` 选择附件。Flash 默认仅附项目须知，选卡或验算时按需指定其他资料。任务显式使用 Pro 时用文字简报，文件引用任务使用 Flash。

| 键 | 资料 |
| --- | --- |
| `project` | 项目须知，含世界观档案入口 |
| `rules` | 现行规则书 |
| `cards` | 卡牌图鉴 |
| `relics` | 遗物图鉴 |
| `packs` | 固定卡包配方 |
| `pack_sop` | 固定卡包生成 SOP |
| `enemies` | 已实装敌人构筑 |
| `chapter_two_decks` | 第二章敌人构筑与难度测试 |
| `all` | 完整现行资料，用于跨模块审核 |

例如，给卡包策划任务使用 `"project_sources": ["project", "cards", "packs", "pack_sop"]`。本索引排除历史版本、旧稿和已有同内容的其他文件格式。

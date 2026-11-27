# 行走异度：简化回合对战与断网余响战役

2026-10-23 版本：64种卡牌，10种魔网牌组成30张起始卡组，18种敌人构筑。

## 运行

直接打开 `outputs/行走异度-对战与战役.html`。默认进入原对战界面，保留卡组选择、双AI、编辑卡组、语言切换和调试。PvE按钮进入地图。地图上的敌人可以查看构筑。

新版魔网起始牌只应用于新旅程；已有旅程的卡牌不被替换。先载入主界面的默认预设并应用，再在战役调试里恢复默认参数，开始新旅程，可复现默认规则。

地图仍为暖色羊皮纸与单色墨线。新旅程生成10段随机路线，三个阵营交错分布，每条完整路线至少经过一处织点和一处回复地点。未到达的后续路线保持隐藏；旧存档保留原来的地图。

## 维护位置

- `work/time-pact-simple-turnbased/dist/` 与 `work/time-pact-simple-turnbased-en/dist/`：中英文简化回合版。
- `work/adventure/expansion-data.cjs`：本批18种新卡中英文定义。
- `work/adventure/expansion-engine.js`：新卡规则与AI。
- `work/adventure/weave-engine.js`：原6种魔网占位牌。
- `work/adventure/install-expansion.cjs`：把上述定义和规则同步到两份维护引擎，可重复运行。
- `work/adventure/enemies.js`：18种30张敌方构筑、统一战斗初始化。模拟与网页共用此初始化。
- `work/adventure/campaign.js`：地图、起始卡组、奖励池与旅程状态；地图生成器以此文件内实现为准。
- `work/adventure/config.js`：战役默认数值。单个节点血量覆盖仍优先于阵营默认。
- `work/adventure/adventure.js`：地图、敌人构筑预览和战斗衔接。

旧阵营预设仍保持30张，不会因为往图鉴加新卡自动增大。魔网30张预设与战役起始牌有一致性测试。

## 重建

在解压目录根部，用 Node.js 和 Python 运行：

```text
node work/adventure/install-expansion.cjs
python work/time-pact-bilingual/build.py
node work/adventure/build.cjs
node work/adventure/build-hub.cjs
```

顺序不能颠倒：hub最后生成统一入口与旧入口别名。普通运行不需要服务器或外部依赖，构建脚本使用标准库。

## 验证

```text
node work/adventure/check-release.cjs
node work/adventure/simulate.cjs 300 final-safe
node work/adventure/simulate.cjs 300 final-random random
node work/adventure/test-enemy-matrix.cjs
node work/adventure/test-boss-holdout.cjs
```

完整测试记录在 `outputs/balance-20261023/测试与卡组设计记录.md`。自动对战代表AI代理，不是真人胜率。测试保留180秒后按绝对生命值判胜规则，没有加入疲劳规则。

规则与模拟DOM测试已通过，真实浏览器视觉检查尚未在本环境完成。卡牌图鉴Excel的新增行已渲染核对，并逐格确认旧内容保留。

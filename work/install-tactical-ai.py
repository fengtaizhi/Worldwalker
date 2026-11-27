from pathlib import Path
ai=Path('work/tactical-ai.txt').read_text(encoding='utf-8')
for folder in ['time-pact-realtime','time-pact-turnbased']:
 p=Path('work')/folder
 f=p/'dist/engine.js';s=f.read_text(encoding='utf-8');start=s.index('bot(o){');end=s.index('\nexport(){',start);s=s[:start]+ai.rstrip()+s[end:];s=s.replace('config:this.c,time:this.now','aiPolicy:\'tactical-v1\',config:this.c,time:this.now');f.write_text(s,encoding='utf-8')
 f=p/'dist/app.js';s=f.read_text(encoding='utf-8').replace('双方使用相同的简单决策规则','双方使用相同的收益评估策略');f.write_text(s,encoding='utf-8')
 f=p/'README.md';s=f.read_text(encoding='utf-8').replace('双方使用同一套简单随机合法动作策略','双方使用同一套基于收益评估的启发式策略');s+='''
## AI 策略更新（tactical-v1）

补牌间隔和卡牌数值未改。AI 不再随机消耗一切可用动作：根据己方手牌、卡组、公开场面和剩余回合时间评分。它不会读取对手手牌或牌库来决策。

- 核心不会主动选择破坏自己或另一个核心；优先牺牲无法按时完成、且能产生墓地收益的怪物。
- 不盲目部署赶不上截止时间的慢牌；仅已有核心、需要献祭素材且有操作余时，才允许把慢怪作为素材部署。
- 献祭魔/转生魔优先保留场面，只在有其他已登场怪物、自己已攻击或受到致命威胁时考虑献祭。魔神优先用于斩杀或临死转化伤害。
- 加速优先帮助怪物登场或促成狱火结算；延时用于维持有后续收益的核心，不为即将斩杀的狱火无意义续时。
- 检索按当前需要选择；手牌满、卡组无目标、收益不足时可以不发动可选检索。攻击优先击杀/威胁，并避免多个怪物对已有足够伤害的目标重复攻击。
- 每次决策最多一个通常主动效果，响应/触发另算；同分用实体卡编号决胜，仍支持固定种子复测。交替回合版继续严格遵守行动归属。
- 日志新增「AI：」简短行动理由，导出标记 aiPolicy=tactical-v1。此策略没有多步搜索，不代表最优打法，也不保证牌库耗尽更慢。
''';f.write_text(s,encoding='utf-8')

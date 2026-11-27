from pathlib import Path
import json,re
old=json.loads(Path('work/cards-before-world-names.json').read_text(encoding='utf-8'))
rows=[
('hell','烬契·失控余火','失控余火','仪式已经终止，未被御制的余火仍在寻找出口。'),
('imp','烬契·引火学徒','引火学徒','他学会的第一件事，是给每一簇火留下退路。'),
('echo','烬契术·迟燃铭文','迟燃铭文','把崩溃推迟一刻，并不等于免除代价。'),
('ember','烬契术·速燃铭文','速燃铭文','刻痕亮起时，尚未写完的仪式也必须作答。'),
('furnace','烬契仪器·残响熔炉','残响熔炉','每一次失败的仪式，都留下了能够再次点燃的残响。'),
('amulet','烬契仪器·余时锚','余时锚','它锚住的不是生命，只是生命尚未消散的片刻。'),
('ritual','烬契术·双轨刻写','双轨刻写','同一道纹路，一端催燃，一端缓熄。'),
('sacrifice','烬契·献焰剑士','献焰剑士','剑上的火焰尚未熄灭，握剑的人已经倒下。'),
('rebirth','烬契·续脉医者','续脉医者','他把最后一道稳定结构，留在了别人的胸口。'),
('demon','烬契·焚身执仪者','焚身执仪者','当仪式兵器无法承受最后一次释放，他便成为了容器。'),
('guard','烬契·灰盾守誓者','灰盾守誓者','盾面早已烧白，誓言却还没有。'),
('recall','烬契术·余烬招还','余烬招还','归来的是尚能重新刻写的余烬，而非完好无损的昨日。'),
('vanguard','联邦雪线·踏雪斥候','踏雪斥候','雪先掩住脚印，后来才掩住道路。'),
('bulwark','联邦雪线·持盾卫士','持盾卫士','换防的号角响起以前，盾后的人不会被交给风雪。'),
('medic','联邦雪线·随军医师','随军医师','他先问伤者还能不能走，再问伤口有多深。'),
('veteran','联邦雪线·久战剑士','久战剑士','新兵记住的是进攻的号角，他记住的是归队的人。'),
('breaker','联邦雪线·破阵魔剑士','破阵魔剑士','仪式兵器划开一道缺口，身后的队伍便有了道路。'),
('relief','联邦雪线军令·换防号角','换防号角','撤下来的不是败兵，而是下一次推进的预备队。'),
('patrol','树影·巡痕使（旧版）','巡痕使','尚未成形的术式，也会在空气里留下痕迹。'),
('scribe','树影·校律书记（旧版）','校律书记','他不与施术者争辩，只在结构里添上一笔。'),
('rewinder','树影·返式执行官（旧版）','返式执行官','让已经完成的结构，再次面对它最脆弱的时刻。'),
('edict','树影令·迟滞裁定（旧版）','迟滞裁定','准许施行。但不是现在。'),
('reprieve','树影令·暂缓裁决（旧版）','暂缓裁决','裁决尚未撤销，执行的次序却已被改写。'),
('arbiter','树影·终刻裁定官（旧版）','终刻裁定官','他记下的不是消失的人，而是未能完成的仪式。'),
('delaynote','树影术·迟滞封条','迟滞封条','封条不必阻止一切，只需让那一步晚于最后的钟声。'),
('ceasefire','树影术·止戈界幕','止戈界幕','刃锋仍在向前，抵达的时刻却被留在了界幕之外。'),
('borrowed','树影术·三息挪借','三息挪借','挪来的三息，迟早要由另一道术式偿还。'),
('archive','树影术·残式回录','残式回录','失败的术式不会进入战报，但会进入他的记录。'),
('seal','树影禁式·终刻封缄','终刻封缄','封缄完成，行动被延后；封缄破裂，残式仍能留下束缚。'),
('recorder','树影·影尺执录者','影尺执录者','尺身没有刻下岁月，只刻下那些差一点完成的事。')]
assert set(old)=={r[0] for r in rows}
mapping={k:{'name':n,'short':s,'lore':l,'legacyName':old[k]['name']} for k,n,s,l in rows}
Path('work/world-card-names.json').write_text(json.dumps(mapping,ensure_ascii=False,indent=2),encoding='utf-8')
# Use simultaneous substitutions so a new name is never renamed again.
terms={d['short']:mapping[k]['short'] for k,d in old.items()}
terms.update({'时契':'烬契','驻阵':'雪线','刻律':'树影','刻印':'铭文'})
pattern=re.compile('|'.join(map(re.escape,sorted(terms,key=len,reverse=True))))
def rename(text):return pattern.sub(lambda m:terms[m.group()],text)
p=Path('work/time-pact-turnbased/dist/engine.js');s=p.read_text(encoding='utf-8')
a=s.index('const DECK_COUNTS=');head=s[:a];tail=rename(s[a:])
block='// World-inspired naming pass. Mechanics use stable IDs; saved decks remain compatible.\nconst WORLD_CARD_NAMES='+json.dumps(mapping,ensure_ascii=False)+';\n'
for k,d in old.items():
 text=rename(d['text'])
 if k=='patrol':text=text.replace(mapping['delaynote']['short'],mapping['edict']['short'])
 block+='Object.assign(CARDS['+json.dumps(k)+'],WORLD_CARD_NAMES['+json.dumps(k)+'],{text:'+json.dumps(text,ensure_ascii=False)+'});\n'
p.write_text(head+block+tail,encoding='utf-8')
for filename in ['dist/app.js','dist/index.html','README.md','ui-smoke.cjs']:
 p=Path('work/time-pact-turnbased')/filename;s=p.read_text(encoding='utf-8-sig');s=rename(s);p.write_text(s,encoding='utf-8')
p=Path('work/time-pact-turnbased/dist/app.js');s=p.read_text(encoding='utf-8')
s=s.replace("(d.name+' '+d.text).toLowerCase()", "(d.name+' '+(d.legacyName||'')+' '+d.text).toLowerCase()")
s=s.replace('<h2 class="fullName">${d.name}</h2><p class="fullEffect">${d.text}</p>', '<h2 class="fullName">${d.name}</h2>${d.legacyName?`<p class="legacy-name">原名：${d.legacyName}</p>`:\'\'}<p class="fullEffect">${d.text}</p>${d.lore?`<p class="card-lore">${d.lore}</p>`:\'\'}')
s=s.replace("d.name+' · '+d.deploy+'s\\n'+d.text", "d.name+' · '+d.deploy+'s\\n原名：'+d.legacyName+'\\n'+d.text+'\\n'+(d.lore||'')")
s=s.replace("<b>TIME PACT</b>","<b>异度行录</b>")
p.write_text(s,encoding='utf-8')
p=Path('work/time-pact-turnbased/dist/index.html');s=p.read_text(encoding='utf-8').replace('<title>烬契 · 交替回合版</title>','<title>行走异度 · 卡牌原型</title>').replace('<h1>烬契 <small>','<h1>行走异度 <small>');s=s.replace('TIME PACT / TURN-BASED LAB','WORLDWALKER / CARD PROTOTYPE');p.write_text(s,encoding='utf-8')
p=Path('work/time-pact-turnbased/dist/style.css');p.write_text(p.read_text(encoding='utf-8')+'\n.legacy-name{color:#9bb0c6;font-size:12px}.card-lore{color:#ccb78e;font-size:13px;font-style:italic;border-top:1px solid #344a63;padding-top:10px}\n',encoding='utf-8')
text='''# 《行走异度》卡牌命名草案 v1

## 依据与创作边界

参考用户提供的聊天「世界观设定整合」。分享页未能完整加载；通过聊天读取工具读到最近五轮小说与案件讨论，涉及魔网、御制率、仪式兵器、联邦、树影、北方雪线及黑色影尺。可读取内容包含此前AI的建议，因此不视为完整定稿设定。

本版的“烬契”流派、“联邦雪线”部队、树影的具体职务及术式、卡牌风味描述均为此次创作补充，不宣称原设定已有这些组织分支或历史事件。保留游戏的时间规则，将其表现为仪式准备、御制干涉、轮换和术式消散；不是替原世界观断言所有人物都能操纵宇宙时间。未采用人物身份、年代和神系等尚未核实的细节。

## 系列安排

- 烬契（原时契）：冒险利用失控魔力与仪式残留的施术流派，表现送墓、献祭和烧血。
- 联邦雪线（原驻阵）：为卡牌创作的边境部队，表现换防、保护和魔剑士突击。
- 树影术式（原主魔法刻律）：以封条、界幕和记录干涉施术及行动的时间。
- 树影执行者（原旧版刻律）：保留旧效果用于对照，不把重新部署解释成真正复活或历史倒流。

全部30张卡仅修改显示名称、系列用语及风味文本；内部ID、数值、效果规则和已保存卡组不变。详情保留原名，编辑器支持搜索原名。

'''
for title,keys in [('烬契 · 烧血',list(old)[:12]),('联邦雪线 · Beat',['vanguard','bulwark','medic','veteran','breaker','relief']),('树影 · 主魔法',['delaynote','ceasefire','borrowed','archive','seal','recorder']),('树影 · 旧版对照',['patrol','scribe','rewinder','edict','reprieve','arbiter'])]:
 text+='## '+title+'\n\n| 原名 | 新名 | 风味描述（新增） |\n|---|---|---|\n'
 for k in keys:
  d=mapping[k];text+='| '+old[k]['name']+' | '+d['name']+' | '+d['lore']+' |\n'
 text+='\n'
Path('outputs/行走异度-卡牌命名对照.md').write_text(text,encoding='utf-8')

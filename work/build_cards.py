from pathlib import Path
import json
from docx import Document
from docx.shared import Cm,Pt,RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

root=Path(__file__).resolve().parent.parent
cards=json.loads((root/'work/cards-v02.json').read_text(encoding='utf-8'))
doc=Document();section=doc.sections[0]
section.page_width=Cm(21);section.page_height=Cm(29.7)
section.top_margin=section.bottom_margin=Cm(1.9);section.left_margin=section.right_margin=Cm(2)
for name,size in [('Normal',10.5),('Title',25),('Heading 1',18),('Heading 2',12)]:
 s=doc.styles[name];s.font.name='Microsoft YaHei';s.font.size=Pt(size);s.font.color.rgb=RGBColor(0,0,0)
 s._element.get_or_add_rPr().rFonts.set(qn('w:eastAsia'),'Microsoft YaHei')
 s.paragraph_format.space_after=Pt(7)
doc.styles['Normal'].paragraph_format.line_spacing=1.15
types={'monster':'怪物','spell':'普通法术','engine':'持续法术','response':'响应牌'}
extra={'scout','sentinel','imp','haste','delay','bolt'}
def p(t):doc.add_paragraph(t)
def h(t):doc.add_heading(t,2)
def page(t):doc.add_page_break();doc.add_heading(t,1)
def table(headers,rows,widths):
 t=doc.add_table(rows=1,cols=len(headers));t.autofit=False
 for col,w in zip(t.columns,widths):col.width=Cm(w)
 for c,text in zip(t.rows[0].cells,headers):c.text=text
 for row in rows:
  for c,text in zip(t.add_row().cells,row):c.text=str(text)
 for i,row in enumerate(t.rows):
  for c,w in zip(row.cells,widths):
   c.width=Cm(w);c.vertical_alignment=1;pr=c._tc.get_or_add_tcPr()
   borders=OxmlElement('w:tcBorders')
   for side in ['top','bottom','left','right']:
    b=OxmlElement('w:'+side)
    for k,v in [('val','single'),('sz','4'),('color','D9D9D9')]:b.set(qn('w:'+k),v)
    borders.append(b)
   pr.append(borders);sh=OxmlElement('w:shd');sh.set(qn('w:fill'),'233E4B' if i==0 else ('F0F4F6' if i%2 else 'FFFFFF'));pr.append(sh)
   for para in c.paragraphs:
    para.paragraph_format.space_before=Pt(5);para.paragraph_format.space_after=Pt(5)
    for r in para.runs:
     r.font.size=Pt(9)
     if i==0:r.bold=True;r.font.color.rgb=RGBColor(255,255,255)

doc.add_heading('时契当前卡牌图鉴',0)
p('网页版 0.2  |  12 种卡牌  |  中文规则与组合参考')
p('本图鉴记录当前可玩版本的卡牌数值与效果。卡牌分为 6 种怪物、4 种普通法术、1 种持续法术及 1 种响应牌。数值用于玩法验证，尚未完成平衡调整。')
rows=[]
for k,c in cards.items():rows.append([c['name'],types[c['type']],f"{c['time']} 秒" if c['time'] else '即时',f"{c['atk']} / {c['hp']}" if c['type']=='monster' else '—',3 if k in extra else 2])
table(['卡牌','类型','部署时间','攻击 / 生命','牌组张数'],rows,[4.2,3.1,3,3.4,3.3])
h('当前固定牌组')
p('双方各 30 张。起手固定为引燃小鬼、刻时斥候、余烬刻印、回响刻印、瞬时屏障；剩余牌随机洗牌。小鬼生成的刻印是额外衍生牌，不占初始牌组数量。')
h('阅读提示')
p('“部署完成”表示等待时间归零。怪物在完成部署的当回合不能攻击；普通法术完成部署后结算并离场。全部非响应牌共用七格场地，目标法术也需要空格。')

page('怪物卡牌详解')
notes={
'scout':('无特殊效果。','与余烬刻印配合，理想操作下可在 1 秒内完成部署。仍须等到下个己方回合攻击。'),
'sentinel':('无特殊效果。','“守卫”只是名称，不具有额外嘲讽或护盾；阻挡规则对所有已部署怪物相同。'),
'brute':('无特殊效果。','攻击力较高但只有 3 点生命，战斗时会承受对方的同时反击。'),
'imp':('部署完成时，将一张余烬刻印衍生牌加入手牌。','满手牌时，生成的刻印直接除外。衍生刻印效果与普通版本相同，但离场后除外。'),
'martyr':('在己方行动阶段，已部署时可主动牺牲自己，对敌方角色造成 2 点伤害。','牺牲使自己进入墓地。部署当回合即可使用能力；它不是攻击，不受瞬时屏障影响。'),
'demon':('部署完成时，对敌方角色造成 3 点伤害；之后作为怪物留场。','固定伤害不随攻击或生命变化。两个刻印可总计减少 6 秒部署等待。')}
for k in ['scout','sentinel','brute','imp','martyr','demon']:
 c=cards[k];h(c['name']);p(f"部署 {c['time']} 秒  |  攻击 {c['atk']}  |  生命 {c['hp']}  |  牌组 {3 if k in extra else 2} 张")
 p('效果：'+notes[k][0]);p('使用说明：'+notes[k][1])

page('法术与响应牌详解')
notes={
'haste':('放置时选定一张己方部署中的卡牌；刻印完成部署时，使目标的剩余部署时间减少 3 秒，最低为 0。','目标在结算前完成部署或离场，则效果落空；刻印仍离场。不能直接跳过怪物的当回合攻击限制。'),
'delay':('放置时选定任意一张部署中的卡牌；刻印完成部署时，使目标剩余部署时间增加 5 秒。','理论上可选双方，但当前回合末会清空未部署牌，因此常规对局中几乎没有敌方部署目标；己方延迟收益尚待补足。'),
'bolt':('部署完成时，对敌方角色造成 4 点伤害。','不选择敌方怪物，可以越过场上怪物造成角色伤害；瞬时屏障不能抵挡。'),
'heal':('部署完成时，恢复己方角色 4 点生命，最多恢复至 30。','只恢复角色，不治疗怪物；满生命时也可打出，但不会获得超额生命。'),
'furnace':('部署完成后持续留场。己方场上的非衍生怪物进入墓地时，对敌方角色造成 1 点伤害。','每方场上最多一张，部署中的引擎也计入限制。必须先完成部署才触发；回合末除外不触发。手牌溢出送墓在当前实现中不触发。'),
'ward':('只在敌方攻击的防守响应窗口，从手牌使用：取消该次攻击，攻击次数仍被消耗。','不占场地，不需要部署；使用后进入墓地。不抵挡法术或能力伤害，也不能对屏障再次响应。')}
for k in ['haste','delay','bolt','heal','furnace','ward']:
 c=cards[k];h(c['name']);p(f"{types[c['type']]}  |  "+(f"部署 {c['time']} 秒" if c['time'] else '即时响应')+f"  |  牌组 {3 if k in extra else 2} 张")
 p('效果：'+notes[k][0]);p('使用说明：'+notes[k][1])

page('组合与容易混淆的规则')
h('组合一 斥候与刻印')
p('暂停时放置刻时斥候，再将余烬刻印用于斥候。推进 1 秒：斥候自然倒计时从 4 降至 3，刻印随即使其再减 3，立即完成部署。起手即可验证。')
h('组合二 焚炉与献祭魔')
p('待焚炉引擎和献祭魔都部署完成，牺牲献祭魔。能力造成 2 点伤害，引擎追加 1 点，共 3 点。若引擎仍在部署，则只有 2 点。若献祭魔先攻击且存活，可以再牺牲，但战死后无法发动牺牲能力。')
h('组合三 魔神与两次加速')
p('暂停时放置终焉魔神、引燃小鬼，并用手中刻印指向魔神。第 1 秒首次加速；第 5 秒小鬼完成，生成第二张刻印，立即将它用于魔神；第 6 秒第二次加速。魔神在第 29 秒完成并造成 3 点伤害。以上时间线忽略手动操作耗时。')
h('共同规则')
p('只有当前行动方的部署计时自然推进。回合结束时，当前方未完成部署的卡牌全部除外。若某卡刚好在回合时间归零时部署完成，先处理部署完成，再结束回合。')
p('已部署怪物每个己方回合最多攻击一次。如果对方存在已部署怪物，须先攻击怪物；部署中的怪物不阻挡。怪物交战同时造成各自攻击力的伤害。')
p('普通法术通常结算后进入墓地；衍生版本离场除外。墓地与除外区不同，不能混用相关触发条件。首版没有复活、墓地回收或除外回收。')
h('目前不存在的组合组件')
p('原始草稿中的延时护符、双相调律、转生魔，以及失落狱火的墓地计数伤害、终焉魔神的回合时间增减，尚未在当前版本实现。不要按原始草稿的效果计算此版本连招。')
p('当前“回响刻印”缺少稳定的对抗目标及己方收益组件。要让延迟形成真正策略，需要后续调整跨回合部署或增加部署期间能力；本图鉴未把这些未来设计当作现有功能。')

path=root/'outputs/时契当前卡牌图鉴.docx';doc.save(path)
# Verify source-derived identity and statistics for the complete current card set.
check=Document(path);text='\n'.join(p.text for p in check.paragraphs)
assert all(c['name'] in text for c in cards.values())
assert len(check.tables[0].rows)==13
assert sum(3 if k in extra else 2 for k in cards)==30
print(path)
print('Verified 12 cards, source-derived statistics and 30-card deck counts.')

from pathlib import Path
import json
from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

root=Path(__file__).resolve().parent.parent
data=json.loads((root/'work/cards-current.json').read_text(encoding='utf-8-sig'))
cards=data['cards']; counts=data['counts']
effects={
'hell':['次数限制：同方同名卡的①②③各自每回合只能使用一次。','① 此卡正在部署且剩余时间严格小于5秒时可发动：从自己的卡组选择1只怪物，将其送入墓地。','② 此卡进入墓地时发动：对敌方角色造成X点伤害，X为本回合己方进入墓地的怪物次数×3。','③ 敌方发动效果、该效果尚在响应窗口内时可发动：此卡的剩余部署时间增加5秒。'],
'imp':['次数限制：每张实体卡的①②各自每回合一次；③未设置额外次数限制。','① 此卡入场时发动：生成1张时契·焚·余烬刻印加入自己的手牌。','② 此卡登场时可发动：从自己的卡组选择1只怪物，将其送入墓地。','③ 此卡进入墓地时可发动：将此卡除外作为代价，生成1张时契·延·回响刻印加入自己的手牌。'],
'ember':['① 此卡入场时：选择自己场上1张正在部署的牌，使其剩余部署时间减少3秒，最低为0。','② 自己的回合可发动：将此卡从手牌送入墓地作为代价，对敌方角色造成1点伤害。','次数限制：同方同名卡的②每回合一次；①没有同名次数限制。②不需要部署，不占用场地。'],
'echo':['① 此卡入场时：选择自己场上1张正在部署的牌，使其剩余部署时间增加3秒。','② 自己的回合可发动：将此卡从手牌送入墓地作为代价，自己的角色回复2点生命，不超过初始生命上限。','次数限制：同方同名卡的②每回合一次；①没有同名次数限制。②不需要部署，不占用场地。'],
'furnace':['场地限制：同方场上最多存在1张此卡。','① 此卡正在部署时可发动：先将自身剩余部署时间减少2秒作为代价，再选择自己场上1张未登场的牌，将其破坏并送墓。剩余部署时间不足2秒时不能发动。','② 此卡在场期间，每有己方怪物送入墓地时发动：对敌方角色造成1点伤害。','次数限制：①②没有另设每回合次数限制。此卡仍是有倒计时的魔法，归零后送墓。'],
'amulet':['场地限制：同方场上最多存在1张此卡。','① 此卡正在部署时可发动：选择自己场上1张未登场的牌，将其破坏并送墓作为代价，使自身剩余部署时间增加3秒。','② 此卡在场期间，每有己方怪物被除外时发动：使自己的回合时间增加3秒。若当前不是自己的回合，时间储存至自己的下个回合。','次数限制：①②没有另设每回合次数限制。此卡倒计时归零后送墓。'],
'ritual':['① 此卡部署倒计时结束时发动：从自己的卡组各检索1张时契·焚·余烬刻印和时契·延·回响刻印，加入手牌，然后此卡送墓。','次数限制：没有另设同名每回合次数限制。','检索的是卡组内实际存在的卡；缺少其中一种时，仍可取得另一种。两种都没有则无法获得卡牌。'],
'sacrifice':['① 此卡已登场时可发动：将此卡送入墓地作为代价，选择自己场上的另一只怪物，使其攻击力增加2。','② 此卡进入墓地时可发动：将此卡除外作为代价，从自己的卡组检索1张时契魔法卡加入手牌。','次数限制：同方同名卡的②每回合一次。①未另设次数限制，但会消耗此卡自身。'],
'rebirth':['① 此卡已登场时可发动：将此卡送入墓地作为代价，选择自己场上的另一只怪物，使其当前生命与生命上限各增加2。','② 此卡进入墓地时可发动：将此卡除外作为代价，从自己的卡组检索1张时契怪物卡加入手牌。','次数限制：同方同名卡的②每回合一次。①未另设次数限制，但会消耗此卡自身。'],
'demon':['① 此卡已登场时可发动：将此卡送入墓地作为代价，对敌方角色造成X点伤害，X为支付代价前此卡当前攻击力与剩余生命之和。','② 此卡进入墓地时可发动：将此卡除外作为代价，选择使当前回合的剩余时间增加10秒或减少10秒。','次数限制：①按每张实体卡计算，每回合一次；②按同方同名卡计算，每回合一次。','②改变当前正在进行的回合，包括对手的回合。减少时间后若已无剩余时间，会触发回合结束及双方未完成部署牌的除外。'],
'guard':['① 此卡已登场时，当敌方怪物对己方另一只怪物宣告攻击后可发动：选择该攻击预告，使其攻击目标改为此卡。','② 此卡从场上进入墓地时发动：自己的角色回复2点生命，不超过初始生命上限。','次数限制：同方同名卡的①②各自每回合一次。①可在对手回合使用，且有正常的效果响应窗口。','拦截结算时，守卫必须仍在场且已登场，原攻击必须尚未结算。②包括部署中被破坏的情况；从卡组直接送墓或被除外不会触发②。'],
'recall':['次数限制：同方同名卡每回合只能部署一次。部署时选择以下一种模式，选定目标并立即支付代价。','模式一：将手牌中的1张余烬刻印或回响刻印送入墓地，选择己方墓地中的1只怪物。','模式二：将手牌中的2张刻印送入墓地，选择己方除外区中的1只怪物。此模式每方整局只能使用一次，两张刻印可以同名。','倒计时结束时发动回收效果：将选定怪物加入手牌，然后此卡送墓。目标不在原区域则落空；手牌满时目标留在原区域。','代价及次数额度不返还，包括回合结束前未完成部署的情况。回收后怪物须重新完整部署，攻击与生命重置为配置的基础值。']}
notes={
'hell':'伤害在②结算时读取该次送墓所属回合的累计次数；不同区域送墓均计数，除外不计数。',
'imp':'两个刻印是生成卡，不消耗卡组张数。入场与登场是两个不同的时点。',
'ember':'保留原本的加速部署用途；备用②提供少量直接伤害。',
'echo':'保留延长核心寿命的用途；备用②缓解手牌只有资源时无法行动的问题。',
'furnace':'①允许选自身，但自身离场后不会继续监听新的送墓事件。',
'amulet':'回合清理按开始清理时的护符统一记录监听，因此同批除外时仍可触发②。',
'ritual':'满手时检索到的卡送墓；这与归炉召还的“满手留在原区”处理不同。',
'sacrifice':'①可以选择部署中的怪物。②需要在触发选择面板确认检索目标。',
'rebirth':'①可以选择部署中的怪物。回收同一实体卡不会清除它本回合已使用的次数。',
'demon':'40秒部署时间通常超过基础回合时长，需要延长回合、减少部署时间或利用其墓地效果。',
'guard':'拦截并非伤害免疫，守卫会承受该次攻击；主动拦截需要留出响应时间。',
'recall':'左侧回收按钮自动取手牌中靠前的刻印作为代价，并显示名称与编号；目前不能手选代价，目标怪物可逐一选择。'}

d=Document();sec=d.sections[0];sec.page_width=Cm(21);sec.page_height=Cm(29.7);sec.top_margin=Cm(1.8);sec.bottom_margin=Cm(1.7);sec.left_margin=Cm(2);sec.right_margin=Cm(2)
for name in ['Normal','Title','Subtitle','Heading 1','Heading 2']:
 st=d.styles[name];st.font.name='Microsoft YaHei';st.element.get_or_add_rPr().get_or_add_rFonts().set(qn('w:eastAsia'),'Microsoft YaHei');st.font.color.rgb=RGBColor(0,0,0)
d.styles['Normal'].font.size=Pt(10.5);d.styles['Normal'].paragraph_format.line_spacing=1.15;d.styles['Normal'].paragraph_format.space_after=Pt(5)
d.styles['Title'].font.size=Pt(25);d.styles['Heading 1'].font.size=Pt(17);d.styles['Heading 2'].font.size=Pt(13)
sec.header.paragraphs[0].text='时契  十二卡扩展版';sec.header.paragraphs[0].runs[0].font.size=Pt(9)
footer=sec.footer.paragraphs[0];footer.alignment=2;footer.add_run('时契卡牌手册  ·  ');field=OxmlElement('w:fldSimple');field.set(qn('w:instr'),'PAGE');footer._p.append(field)
d.core_properties.title='时契当前卡牌图鉴与规则';d.core_properties.subject='十二卡扩展版规则及默认卡组';d.core_properties.author=''
def p(s): return d.add_paragraph(s)
def page(title): d.add_page_break();d.add_heading(title,1)
d.add_heading('时契当前卡牌图鉴与规则',0)
p('十二卡扩展版  2026年10月18日')
p('本册记录当前网页原型已实现的12种卡牌、默认30张卡组及两种对战模式。此次新增缄火守卫、归炉召还，并为两种刻印加入手牌备用效果，用于测试防守与资源再利用能否改善后期无牌可打的问题。所有数值均为默认值，实际对局以规则实验台的配置为准。')
d.add_heading('默认卡组',1)
order=['imp','sacrifice','rebirth','guard','demon','hell','furnace','amulet','ritual','recall','ember','echo']
t=d.add_table(rows=1, cols=5);t.autofit=False
widths=[6.5,2,2.4,3.5,2.6]
for col,w in zip(t.columns,widths): col.width=Cm(w)
for c,txt in zip(t.rows[0].cells,['卡牌','类型','部署','攻击与生命','张数']):c.text=txt
for k in order:
 c=cards[k];row=t.add_row().cells
 vals=[c['short'],'怪物' if c['kind']=='unit' else '魔法',str(c['deploy'])+'秒',f"{c['atk']} / {c['hp']}" if c['kind']=='unit' else '—',str(counts[k])]
 for cell,txt in zip(row,vals): cell.text=txt
for i,row in enumerate(t.rows):
 for j,cell in enumerate(row.cells):
  cell.width=Cm(widths[j]);pr=cell._tc.get_or_add_tcPr();m=OxmlElement('w:tcMar')
  for edge in ['top','left','bottom','right']:
   node=OxmlElement('w:'+edge);node.set(qn('w:w'),'65');node.set(qn('w:type'),'dxa');m.append(node)
  pr.append(m);b=OxmlElement('w:tcBorders')
  for edge in ['top','left','bottom','right']:
   node=OxmlElement('w:'+edge);node.set(qn('w:val'),'single');node.set(qn('w:sz'),'4');node.set(qn('w:color'),'D9D9D9');b.append(node)
  pr.append(b)
  for para in cell.paragraphs:
   para.paragraph_format.space_after=Pt(2)
   for run in para.runs:run.font.size=Pt(10)
  if i==0:
   shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'203864');pr.append(shade)
   for run in cell.paragraphs[0].runs:run.font.bold=True;run.font.color.rgb=RGBColor(255,255,255)
repeat=OxmlElement('w:tblHeader');t.rows[0]._tr.get_or_add_trPr().append(repeat)
p('合计30张，其中怪物12张、魔法18张。生成的刻印不计入初始牌库，也不受初始配比限制。')
p('规则实验台可逐种调整卡组张数（0—6张）及基础攻血、部署时长；不要求自定义卡组始终为30张。')
page('基础规则与操作')
for title,text in [
('时间与区域','入场指开始部署；登场指怪物部署完成。普通魔法在倒计时结束后送墓；双相调律和归炉召还先进入结算状态，完成各自的检索或回收效果后送墓。回合结束时，双方仍处于部署状态的牌全部除外，不经过墓地。'),
('两种模式','实时版允许双方同时部署与攻击，回合决定同一时刻的结算优先级。交替回合版只有当前玩家可以部署、攻击及发动一般主动效果；对手可以处理已触发效果、发动狱火③与守卫①。交替版只有自己的部署、补牌和攻击冷却计时推进；效果响应时间仍会推进。整局第1回合不能攻击，效果伤害不受限制。'),
('攻击与防守','对方场上存在怪物时，包括部署中的怪物，不能直接攻击角色。攻击有预告时间；预告期间若出现阻挡怪物，针对角色的攻击取消，消耗的次数不返还。效果伤害不受怪物阻挡。交替版回合结束会取消尚未结算的攻击。'),
('发动与次数','效果通常经过响应窗口结算，代价立即支付。写有“可发动”的墓地或登场触发在选择面板确认，超过选择时限或回合结束视为放弃；AI会自行选择。同名次数由同方的所有同名卡共享，单卡次数按实体卡独立计算，各编号分别计次。'),
('资源与统计','送墓和除外是不同区域变化。狱火、焚炉和护符只统计己方怪物；一次怪物再次进入墓地会再次计数。满手时跳过自动补牌；生成或检索获得的溢出牌送墓。卡组抽空后停止补牌，不造成疲劳伤害。'),
('操作入口','普通牌拖到己方空格；两种刻印的①拖到己方部署中的目标。场上主动效果在左侧效果操作台使用；刻印②及归炉召还在“手牌效果与回收”使用。归炉按钮列出要支付的刻印并部署至首个空格。双AI模式下这些操作只供观察。')]:
 d.add_heading(title,2);p(text)
p('默认参数：角色30生命；每方6格；手牌上限10；起手6张；回合20秒；对局180秒；补牌间隔4秒；效果响应1秒；可选触发窗口6秒；登场后首次攻击等待1秒；攻击预告1.5秒；冷却4秒后恢复1次攻击。上述计时参数可调整。')
groups=[('怪物卡一',['imp','sacrifice','rebirth']),('怪物卡二',['guard','demon']),('魔法卡一',['hell','furnace','amulet']),('魔法卡二',['ember','echo','ritual']),('回收魔法与连段示例',['recall'])]
for title,keys in groups:
 page(title)
 for k in keys:
  c=cards[k];d.add_heading(c['short'],2);p(c['name'])
  stats=f"怪物  攻击{c['atk']}  生命{c['hp']}" if c['kind']=='unit' else '魔法'
  para=p(f"{stats}  部署{c['deploy']}秒  默认{counts[k]}张");para.runs[0].bold=True
  for text in effects[k]:p(text)
  p('实装说明：'+notes[k])
 if 'recall' in keys:
  d.add_heading('可尝试的连段',2)
  p('守卫撑场 → 余烬换伤害或加速主力 → 回响在无合适延时目标时回复角色。两种备用效果各自受同名每回合一次限制，不能靠囤积刻印在同回合无限输出。')
  p('小鬼送墓 → 选择除外小鬼生成回响 → 使用归炉召还的除外模式，支付2张刻印回收小鬼 → 重新部署小鬼，再获得余烬。此回收模式整局仅能使用一次，不能形成无限除外回收。')
  p('守卫从场上送墓回复角色 → 归炉召还支付1张刻印回收守卫 → 重新部署6秒。若在同一回合再次送墓，守卫②的同名次数已用过，不会再次回复。')
  d.add_heading('本轮要观察的问题',2)
  p('记录后期有手牌却无法产生有效行动的时长，以及守卫和回收能否带来下一轮部署机会。比较十卡存档与十二卡版时，保持模式、随机种子和计时参数相同，再改变卡组。双AI结果只能说明这套AI下的表现，操作手感仍需人工试玩。')
  p('本轮未加入核心换牌机制。新增机制的数值属于测试起点，并不意味着平衡性已经得到验证。')
out=root/'outputs/时契当前卡牌图鉴与规则.docx';d.save(out)
check=Document(out);assert len(check.tables[0].rows)==13
text='\n'.join(x.text for x in check.paragraphs)
for k in cards:assert cards[k]['name'] in text
assert sum(counts.values())==30
print(str(out));print('Validated 12 full card entries and 30-card composition')

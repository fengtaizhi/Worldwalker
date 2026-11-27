import json,re
from pathlib import Path

ROOT=Path('work/deepseek-sheet')
lines=Path('outputs/行走异度-DeepSeek共创原稿.md').read_text(encoding='utf-8').splitlines()
starts=[(i,m[1],m[2]) for i,l in enumerate(lines) if (m:=re.match(r'^## (\d{2}) · (.+)$',l))]
assert len(starts)==54
K=r'持续魔法|即时魔法|盖放魔法|装备魔法|反应魔法|速攻魔法|陷阱魔法|怪物牌|怪兽卡|怪物|怪兽|法术|魔法|陷阱|单位|遗物'
F=r'雪线|烬契|树影|魔网|赤脉兽人|赤脉战团|赤脉|兽人|武装|通用|中立|无字段|敌方|首领专用|玩家反制'
kind_rx=re.compile(rf'^({K})(?:$|[\s（(，、/])')
field_rx=re.compile(rf'^(?:{F})(?:$|[\s·／/+（(])')
head=re.compile(r'^#{1,6}\s+')
prefix=re.compile(r'^(?:(?:[A-Za-z]{1,3})?\d{1,2}(?:\.\d{1,2})?[.、)）｜:：\s]+|(?:卡牌?|牌)\s*\d+\s*[：:｜.、]\s*|(?:优秀卡|推荐新卡|新卡|名称|牌名|卡名)\s*[：:｜]\s*)')
number=re.compile(r'^(?:部署(?:时间|秒数)?\s*[:：]?\s*|倒计时\s*)?(\d+(?:\.\d+)?)\s*(?:秒|[sS])?(?=$|[，、,。 /｜（(-]|部署|持续|留场)')
stats=re.compile(r'^(?:攻击(?:力)?\s*[:：]?\s*)?(\d+)\s*[/／]\s*(?:生命(?:值)?\s*[:：]?\s*)?(\d+)(?:$|[\s,，、。｜])')
dur=re.compile(r'(?:持续|留场)\s*(\d+(?:\.\d+)?)\s*(?:秒|s)')
keys={
 '阵营':'field','字段':'field','类型':'kind','部署秒数':'deploy','部署时间':'deploy','部署（秒）':'deploy','部署':'deploy',
 '攻击/生命':'stats','攻击／生命':'stats','攻/生':'stats','身材':'stats','攻击':'atk','攻击力':'atk','生命':'hp','血量':'hp',
 '标号效果':'effect','效果':'effect','效果草稿':'effect','原案':'effect','牌文':'effect','规则':'effect','持续时间':'duration','留场时间':'duration',
 '这张牌改变的一次选择':'choice','这张改变的一次选择':'choice','改变的一次选择':'choice','改变的选择':'choice',
 '选择点':'choice','选择':'choice','逆境用法':'choice',
}
meta=re.compile(r'^('+'|'.join(sorted(keys,key=len,reverse=True))+r')\s*[：:｜]\s*(.*)$')
example=re.compile(r'^(?:连段|对手反制|反制|掉链|时序|测试|配置|组合|场景|防守起手|结算时序反例|超时风险|局部强度|用法|案例|示例|出路|窗口|合法|例[一二三0-9]|逆境案例|主要问题|改法|核心思路|选择对照|设计定位)')
def clear(s):
 return re.sub(r'\*{1,3}|\x60','',s).strip().removeprefix('> ').strip()
def parts(s):
 return [p.strip() for p in re.split(r'[｜|]',s) if p.strip()]
def title(s):
 return prefix.sub('',s.strip(),count=1).strip('「」《》“”* \t')
def good(s):
 if s in ('阵营中介','部署中回手'):return True
 return (1<len(s)<=38 and not field_rx.fullmatch(s) and not number.fullmatch(s)
     and s not in ('名称','牌名','卡名','单卡','核心牌','牌','牌表','卡牌')
     and not re.search(r'[|｜。？！；：]',s)
     and not re.match(r'^(?:[A-Z]\.\s*\d+\s*个|张(?:通用|.*字段)牌|部署|阵营|类型|攻击/|效果|这张|选择|共计|建议|注意|说明|数量|套牌|默认|角色|组合|目标|原案|改法|测试|若|同一|方向|连段|场景|第\d|组\d|包\d|核心牌|反制|敌方牌|玩家反制牌|牌表)',s)
     and bool(re.search(r'[\u4e00-\u9fffA-Za-z]',s)))
def header(line):
 out={}
 for i,p in enumerate(line.strip('|').split('|')):
  p=clear(p)
  if p in ('名称','名字','卡名','牌名','卡牌','卡牌名称','卡牌名'):out['name']=i
  elif re.match(r'^(阵营|字段)[/／]类型',p):out['mixed']=i
  elif p in ('阵营','字段','归属'):out['field']=i
  elif p in ('类型','类别'):out['kind']=i
  elif p.startswith(('部署','倒计时')):out['deploy']=i
  elif p.startswith(('效果','标号效果','牌文','卡牌效果','规则文本')):out['effect']=i
  elif p in keys:out[keys[p]]=i
  elif re.search('选择|用法|用途|设计意图|定位',p):out['choice']=i
 return out if 'name' in out and 'effect' in out and ('kind' in out or 'mixed' in out or 'deploy' in out) else None

def spec(txt,row):
 ps=parts(txt)
 first=meta.match(txt)
 if first and first[2] and (len(ps)<=2 or '｜' not in txt):
  row[keys[first[1]]]=first[2]
 for part in ps:
  m=meta.match(part)
  if m and m[2]:row[keys[m[1]]]=m[2]
 if ps and number.fullmatch(ps[0]) and len(ps)>2 and field_rx.match(ps[1]):
  row.setdefault('deploy',ps[0])
 for i,p in enumerate(ps):
  if not kind_rx.match(p):continue
  row.setdefault('kind',p)
  if i and field_rx.match(ps[i-1]):row.setdefault('field',ps[i-1])
  extra=[]
  for v in ps[i+1:]:
   if meta.match(v) or v in ('—','-','无','无攻击/生命','—/—','①②','①②③','这张改变的一次选择','无身材'):continue
   if stats.match(v):row.setdefault('stats',v)
   elif number.match(v):row.setdefault('deploy',v)
   elif re.fullmatch(r'(?:持续|留场)\s*\d+\s*(?:s|秒)',v):row.setdefault('duration',v)
   else:extra.append(v)
  if extra and not row.get('effect'):row['effect']='｜'.join(extra)
  break
 if not row.get('kind'):
  m=re.match(rf'^(\d+(?:\.\d+)?)\s*(?:秒|s)\s*({K})\s*[：:，,｜]?\s*(.*)$',txt)
  if m:
   row['deploy'],row['kind'],extra=m.groups()
   if extra:row['effect']=extra
  else:
   inline=re.search(rf'[（(]\s*({F})\s+({K})\s+(\d+(?:\.\d+)?)\s*(?:秒|s)?(?:\s+(\d+\s*/\s*\d+))?\s*[）)]\s*$',txt)
   if inline:
    row['field'],row['kind'],row['deploy'],attack=inline.groups()
    if attack:row['stats']=attack

def valid_spec(txt):
 return bool(meta.match(txt) or (len(parts(txt))>1 and any(kind_rx.match(x) for x in parts(txt))) or
   re.match(rf'^\d+(?:\.\d+)?\s*(?:秒|s)\s*(?:{K})',txt))
def block_title(raw):
 txt=clear(head.sub('',raw).lstrip('- '))
 is_bold='**' in raw[:150] and (raw.startswith('**') or re.match(r'(?:[-*]\s+|\d+[.)、]\s+)\*\*',raw))
 blind=re.match(r'^\d+\.\s*盲测卡[：:]\s*(.+)$',txt)
 if blind:return title(blind[1])
 if not (head.match(raw) or is_bold or '｜' in txt):return None
 txt=re.sub(rf'[（(]\s*(?:{F})\s+(?:{K})\s+\d+.*?[）)]\s*$','',txt)
 ps=parts(txt)
 if not ps:return None
 first=ps[0]
 if (re.fullmatch(r'(?:[A-Za-z]?\d+(?:[.]\d+)?|名称|牌名|卡名)',first) or title(first) in ('名称','牌名','卡名')) and len(ps)>1:first=ps[1]
 name=title(first)
 if not good(name):return None
 return name

def finish(row,batch):
 kind=row.get('kind','')
 found=kind_rx.match(kind)
 dep=row.get('deploy','')
 d=number.match(dep)
 sd=stats.match(row.get('stats',''))
 dt=row.get('duration','')
 dm=dur.search(dep+' '+kind)
 if not dt and dm:dt=dm[1]+' 秒'
 if not found or not row.get('effect','').strip():return None
 f=row.get('field','')
 if not f:
  if batch in ('02','15','34','49'):f='通用'
  elif batch in ('01','08','12','13'):f='雪线'
 f={'中立':'通用','无字段':'通用','赤脉战团':'赤脉','赤脉兽人':'赤脉'}.get(f,f)
 def n(v):
  try:return float(v)
  except (ValueError,TypeError):return None
 return dict(name=row['name'],field=f,kind=found[1],deploy=n(d[1]) if d else None,duration=dt,
             attack=n(sd[1] if sd else row.get('atk')),life=n(sd[2] if sd else row.get('hp')),
             effect=row['effect'].strip(),choice=row.get('choice',''),start=row['start']+1,end=row.get('end',row['start'])+1)

def extract(begin,end,batch):
 active=None
 out=[]
 for i in range(begin,end):
  raw=lines[i].strip()
  if not raw.startswith('|'):
   active=None
   continue
  h=header(raw)
  if h:active=h;continue
  if not active or re.match(r'^\|[\s\-:|]+\|?$',raw):continue
  vals=[clear(x) for x in raw.strip('|').split('|')]
  row={key:vals[ix] for key,ix in active.items() if ix<len(vals)}
  if 'mixed' in row:
   pair=re.split(r'[/／]',row.pop('mixed'),maxsplit=1)
   if len(pair)==2:row['field'],row['kind']=pair
  name=title(row.get('name',''))
  if not good(name):continue
  row.update(name=name,start=i)
  if prepared:=finish(row,batch):out.append(prepared)
 for i in range(begin,end):
  raw=lines[i].strip()
  if raw.startswith('|') or not (name:=block_title(raw)):continue
  plain=clear(head.sub('',raw).lstrip('- '))
  if meta.match(plain):continue
  row=dict(name=name,start=i)
  spec(plain,row)
  if 'kind' not in row:
   future=[clear(x) for x in lines[i+1:min(i+5,end)] if x.strip()]
   if not any(valid_spec(x) for x in future[:2]):continue
   first_next=next((x.strip() for x in lines[i+1:min(i+5,end)] if x.strip()),'')
   if head.match(raw) and first_next.startswith('**') and block_title(first_next) and not meta.match(clear(first_next)) and not re.match(r'^(?:名称|卡名|牌名)[：:｜]',clear(first_next)):
    continue
   if not head.match(raw) and '｜' in plain and not re.match(r'^\d+[.、]\s*(?:名称|牌名|卡名)｜',plain):continue
  effect=[row['effect']] if row.get('effect') else []
  for j in range(i+1,min(i+20,end)):
   rr=lines[j].strip()
   tx=clear(rr)
   if not tx:
    if effect:break
    continue
   if rr.startswith(('|','---')) or head.match(rr) or example.match(tx.lstrip('- ')):break
   if re.match(r'^(名称|卡名|牌名)\s*[：:｜]',tx):continue
   m=meta.match(tx)
   if m and keys[m[1]] in ('effect','choice'):
    if m[2]:
     if keys[m[1]]=='effect':
      value=re.sub(r'^(\d+\s*秒)\s*即时(?=[，。])',r'\1即时魔法',m[2])
      if re.match(rf'^\d+\s*秒\s*(?:{K})',value):
       spec(value,row)
       if row.get('effect'):effect.append(row['effect'].lstrip('。 '))
      elif mt:=re.match(r'^(\d+/\d+)[，,]\s*(\d+)\s*秒部署[。.]?\s*(.*)$',value):
       row['stats'],row['deploy'],draft=mt.groups()
       row['kind']='怪物'
       effect.append(draft)
      else:effect.append(value)
     else:row.setdefault('choice',m[2])
   elif valid_spec(tx) and (m or not effect):
    spec(tx,row)
    if row.get('effect') and row['effect'] not in effect:effect.append(row['effect'])
   elif rr.startswith('>'):
    if tx.startswith(('改变','选择','这张')):row.setdefault('choice',tx)
    else:break
   elif rr.startswith('**') and block_title(rr):break
   else:effect.append(tx)
   row['end']=j
  if effect:row['effect']='\n'.join(dict.fromkeys(effect))
  if prepared:=finish(row,batch):out.append(prepared)
 clean=[]
 for r in sorted(out,key=lambda x:x['start']):
  if clean and r['name']==clean[-1]['name'] and r['start']<=clean[-1]['end']+1:
   continue
  clean.append(r)
 return clean

all_cards=[];raw=[];batches=[]
segments=[(0,'00','原稿说明',starts[0][0])]
for idx,(i,batch,label) in enumerate(starts):
 end=starts[idx+1][0] if idx+1<len(starts) else len(lines)
 segments.append((i,batch,label,end))
 cards=extract(i+3,end,batch)
 status='无正文' if any('本次没有返回可用' in x for x in lines[i:end]) else ('达到输出上限' if '达到输出上限' in lines[i+2] else '完整回复')
 for card in cards:card.update(batch=batch,topic=label,status=status)
 all_cards+=cards
 batches.append(dict(batch=batch,topic=label,status=status,first=i+1,last=end,extracted=len(cards)))
for begin,batch,label,end in segments:
 start=begin;n=0
 for i in range(begin,end):
  if i>start and (n+len(lines[i])>560 or (head.match(lines[i]) and n>45) or i-start>=13):
   raw.append(dict(batch=batch,topic=label,first=start+1,last=i,text='\n'.join(lines[start:i])))
   start=i;n=0
  n+=len(lines[i])+1
 if start<end:raw.append(dict(batch=batch,topic=label,first=start+1,last=end,text='\n'.join(lines[start:end])))
assert '\n'.join(row['text'] for row in raw)=='\n'.join(lines)
for card in all_cards:card['origin']=next(idx for idx,row in enumerate(raw,5) if row['first']<=card['start']<=row['last'])
for batch in batches:batch['origin']=next(idx for idx,row in enumerate(raw,5) if row['first']==batch['first'])
ROOT.mkdir(exist_ok=True)
(ROOT/'data.json').write_text(json.dumps(dict(cards=all_cards,raw=raw,batches=batches),ensure_ascii=False),encoding='utf-8')
print(f'{len(all_cards)} drafts, {len(raw)} raw segments')
print(' '.join(f"{r['batch']}:{r['extracted']}" for r in batches))
for b in batches:
 print(b['batch'],[(r['name'],r['deploy'],r['effect'][:12]) for r in all_cards if r['batch']==b['batch']][:3])


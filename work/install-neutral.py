from pathlib import Path
import json,re
cards=json.loads(Path('work/neutral-cards.json').read_text(encoding='utf-8'))
ext=Path('work/neutral-engine.js').read_text(encoding='utf-8')
codes=['traveler1','traveler2','understudy1','understudy2','courier1','courier2','tomorrow1','contract1','contract2','contract3','evacuate1','evacuate2','offbeat1','monument1','monument2']
zh=['① 转移部署时间','② 除外后回手','① 接替攻击','② 负伤加攻','① 寄存手牌','② 取回并抽牌','① 借用下回合时间','① 抽二换一','② 抽一换一','选择放回卡组底的手牌（必须）','① 撤离部署牌','② 下次部署减时','① 剩余部署设为3s','① 除外联动减时','② 回收并回复']
en=['① Transfer deployment time','② Return from banishment','① Intercept attack','② Wounded ATK boost','① Tuck a hand card','② Retrieve and draw','① Borrow next turn time','① Draw two, return one','② Draw one, return one','Choose a hand card for deck bottom (required)','① Evacuate deploying card','② Next deployment discount','① Set deployment to 3s','① Banishment acceleration','② Recycle and heal']
for lang,folder,labels in [('zh','time-pact-simple-turnbased',zh),('en','time-pact-simple-turnbased-en',en)]:
 p=Path('work')/folder/'dist';s=(p/'engine.js').read_text(encoding='utf-8')
 defs={c['id']:{**{k:c[k] for k in ['kind','deploy','atk','hp'] if k in c},'name':c[lang],'short':c[lang],'text':c['textZh' if lang=='zh' else 'textEn'],'faction':'neutral'} for c in cards}
 s=s.replace('const DECK_COUNTS=', 'Object.assign(CARDS,'+json.dumps(defs,ensure_ascii=False)+');\nconst DECK_COUNTS=',1)
 s=s.replace('const SCHEMA=', 'Object.assign(DECK_COUNTS,'+json.dumps({c['id']:0 for c in cards})+');\nconst SCHEMA=',1)
 texts=dict(zip(['intercept','borrow','cycle','accelerate'],['接替此次攻击','本回合+5s，下个己方回合基础时长−5s','抽一张，再放回一张','剩余部署−3s'] if lang=='zh' else ['Intercept this attack','This turn +5s; next own base turn -5s','Draw one, then return one','Remaining deployment -3s']))
 s=s.replace('const api=', 'const NEUTRAL_TEXT='+json.dumps(texts,ensure_ascii=False)+';\n'+ext+'\nconst api=',1)
 s=s.replace("!['garrison','chronicle','spellchronicle'].includes", "!['garrison','chronicle','spellchronicle','neutral'].includes")
 s=s.replace("'guard2','veteran1','recorder2'].includes", "'guard2','veteran1','recorder2','courier2','understudy2','contract1','evacuate2'].includes")
 (p/'engine.js').write_text(s,encoding='utf-8')
 s=(p/'app.js').read_text(encoding='utf-8')
 s=s.replace('const effectNames={','const effectNames={'+json.dumps(dict(zip(codes,labels)),ensure_ascii=False)[1:-1]+',',1)
 s=s.replace("id=\"triggerUse'+id+'\">", "id=\"triggerUse'+id+'\"'+(c.data?.required?' checked disabled':'')+'>")
 s=s.replace('game.confirmTriggers(r.owner,[])',"game.confirmTriggers(r.owner,r.ids.filter(id=>game.choices.find(c=>c.id===id)?.data?.required).map(id=>({id,value:+$('triggerTarget'+id).value})))")
 extra='${actual?.courierCargo?.length?`<p>'+('寄存：' if lang=='zh' else 'Tucked: ')+"${actual.owner===side?actual.courierCargo.map(c=>esc(game.c.cards[c.key].short)).join(' / '):'"+('盖放的牌' if lang=='zh' else 'Face-down card')+"'}</p>`:''}"
 extra+='${actual?.nextDeployDiscount?`<p>'+('下次部署减时：' if lang=='zh' else 'Next deployment discount: ')+'${actual.nextDeployDiscount}s</p>`:\'\'}'
 s=s.replace('<p class="fullEffect">${d.text}</p>',extra+'<p class="fullEffect">${d.text}</p>')
 (p/'app.js').write_text(s,encoding='utf-8')
 s=(p/'index.html').read_text(encoding='utf-8').replace('<option value="selected">','<option value="neutral">'+('无字段' if lang=='zh' else 'Factionless')+'</option><option value="selected">')
 (p/'index.html').write_text(s,encoding='utf-8')
print('Installed 8 neutral cards in both simple turn-based locales')

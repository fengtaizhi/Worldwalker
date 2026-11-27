from pathlib import Path
p=Path('work/time-pact-turnbased/dist/app.js');s=p.read_text(encoding='utf-8')
needle="$('choices').onclick="
helper="""function previewChoiceCard(choiceId,cardId){const c=game.choices.find(c=>c.id===choiceId&&c.owner===side);if(!c||!['imp2','sacrifice2','rebirth2'].includes(c.code)||!game.choiceOptions(c).some(x=>x.value===cardId))return;const u=game.p[c.owner].deck.find(u=>u.id===cardId);if(!u)return;chosenSearch.set(choiceId,cardId);previewKey=u.key;previewId=u.id;renderPreview();}
$('choices').onchange=e=>{const el=e.target;if(!el.id?.startsWith('choiceTarget'))return;previewChoiceCard(+el.id.slice('choiceTarget'.length),+el.value);};
"""
assert needle in s;s=s.replace(needle,helper+needle,1)
old="$('choiceTarget'+id).value=b.dataset.pick;notice('已选择检索目标，点击「发动」确认。');"
new="$('choiceTarget'+id).value=b.dataset.pick;previewChoiceCard(id,+b.dataset.pick);notice('已选择检索目标，详情已显示，点击「发动」确认。');"
assert old in s;s=s.replace(old,new,1);p.write_text(s,encoding='utf-8')

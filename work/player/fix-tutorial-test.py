from pathlib import Path
p=Path('work/player/test-attack-tutorial.cjs');s=p.read_text(encoding='utf-8-sig');s=s.replace("await view.locator('[data-unit=\"'+ids.attacker+'\"]').click();", "await clickCard(ids.attacker);").replace("await view.locator('[data-unit=\"'+ids.defender+'\"]').click();", "await clickCard(ids.defender);").replace("await view.locator('[data-unit=\"'+ids.medic+'\"]').click();", "await clickCard(ids.medic);")
s=s.replace("const ids=await w.evaluate", "async function clickCard(id){const l=view.locator('[data-unit=\"'+id+'\"]');await l.evaluate(e=>e.scrollIntoView({block:'center'}));const r=await l.boundingBox();await p.mouse.click(r.x+r.width/2,r.y+r.height/2);}\nconst ids=await w.evaluate")
p.write_text(s,encoding='utf-8')

from pathlib import Path
p=Path('work/player/battle-ui.js');s=p.read_text(encoding='utf-8');s=s.replace("innerWidth-(mobile?200:235)+i*(mobile?65:76)","mobile?150+i*65:innerWidth-235+i*76");p.write_text(s,encoding='utf-8')
p=Path('work/player/mobile-battle.js');s=p.read_text(encoding='utf-8-sig');s=s.replace("const en=document.documentElement", "const planPanel=$('planPanel'),anchor=document.createComment('plan panel position');planPanel.before(anchor);function layoutPlan(){if(mobile())document.querySelector('.inspector').append(planPanel);else anchor.after(planPanel);}layoutPlan();addEventListener('resize',layoutPlan);\n const en=document.documentElement")
p.write_text(s,encoding='utf-8')

from pathlib import Path
d=Path('work/time-pact-simple-turnbased-en/dist')
p=d/'index.html';s=p.read_text(encoding='utf-8')
s=s.replace('<button id="help">','<button id="learnToPlay">Learn to Play</button><button id="help">',1)
s=s.replace('<aside class="inspector">','''<aside class="inspector"><section id="tutorialPanel" hidden aria-label="Interactive tutorial"><div id="tutorialProgress"></div><h2 id="tutorialTitle"></h2><p id="tutorialBody" aria-live="polite"></p><p id="tutorialResult"></p><button id="tutorialNext" class="primary"></button><div class="tutorial-tools"><button id="tutorialRestart">Restart lesson</button><button id="tutorialExit">Exit tutorial</button></div></section>''',1)
s=s.replace('<script src="app.js">','<script src="tutorial.js"></script><script src="app.js">',1);p.write_text(s,encoding='utf-8')
p=d/'app.js';s=p.read_text(encoding='utf-8')
s=s.replace('game.autoRoundPause=!demo&&!game.c.aiVsAi;game.interactiveOrdering=true;game.interactiveTriggers=!planning&&!demo;', 'game.autoRoundPause=!tutorial&&!demo&&!game.c.aiVsAi;game.interactiveOrdering=!tutorial;game.interactiveTriggers=!tutorial&&!planning&&!demo;')
s=s.replace("renderTriggerWindow();renderDemo();", "renderTriggerWindow();renderDemo();renderTutorial();")
s=s.replace("else game.tick(Math.min((t-last)/1000,.25));", "else if(tutorial)advanceTutorial(Math.min((t-last)/1000,.25));else game.tick(Math.min((t-last)/1000,.25));")
s=s.replace("function issue(method,...args){if(demo)","function issue(method,...args){if(tutorial)return tutorialIssue(method,args);if(demo)")
s=s.replace("if(demo||planning||game.ended", "if(tutorial||demo||planning||game.ended")
s=s.replace("function toggleTacticalPause(){if(demo)","function toggleTacticalPause(){if(tutorial){notice('Use the tutorial panel to advance the lesson.');return;}if(demo)")
s+='\ninitTutorial();\n';p.write_text(s,encoding='utf-8')
p=d/'style.css';s=p.read_text(encoding='utf-8')+'''
#tutorialPanel[hidden]{display:none}#tutorialPanel{padding:14px 12px;background:linear-gradient(160deg,#253c3c,#131e29);border:1px solid #e6c186;border-radius:8px;margin-bottom:16px;line-height:1.65}#tutorialProgress{font-size:10px;color:#e6c186;letter-spacing:1px}#tutorialTitle{font-size:19px;line-height:1.3;margin:12px 0}#tutorialBody{font-size:13px}#tutorialResult{font-size:11px;color:#a7e1d4;border-top:1px solid #57716a;padding-top:10px}#tutorialNext{width:100%;white-space:normal}.tutorial-tools{display:flex;gap:5px;margin-top:12px}.tutorial-tools button{font-size:10px;padding:6px;flex:1}.tutorial-focus{outline:2px solid #ffda86!important;outline-offset:3px;box-shadow:0 0 14px #d7b56d66!important}.in-tutorial .effectDesk,.in-tutorial .reactionPanel{display:none}.in-tutorial #handActions,.in-tutorial #choices{pointer-events:none}.in-tutorial .toolbar{gap:3px}.in-tutorial .inspector{scroll-behavior:smooth}
@media(max-width:760px){.in-tutorial .inspector{order:-1;max-height:none}.in-tutorial #cardPreview,.in-tutorial .inspector>.eyebrow{display:none}#tutorialPanel{margin:0}.in-tutorial .arena{min-height:650px}}
''';p.write_text(s,encoding='utf-8')
p=Path('work/package-english.py');s=p.read_text(encoding='utf-8').replace("['engine.js','combat-fx.js','app.js']","['engine.js','combat-fx.js','tutorial.js','app.js']");p.write_text(s,encoding='utf-8')
p=Path('work/test-english.cjs');s=p.read_text(encoding='utf-8').replace("['engine.js','app.js','combat-fx.js','index.html']","['engine.js','app.js','tutorial.js','combat-fx.js','index.html']").replace("run(fs.readFileSync(root+'app.js','utf8'));","run(fs.readFileSync(root+'tutorial.js','utf8'));run(fs.readFileSync(root+'app.js','utf8')); ");p.write_text(s,encoding='utf-8')

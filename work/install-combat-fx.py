from pathlib import Path
root=Path(__file__).resolve().parent
for mode in ['realtime','turnbased']:
 p=root/f'time-pact-{mode}/dist'
 (p/'combat-fx.js').write_text((root/'combat-fx.js').read_text(encoding='utf-8'),encoding='utf-8')
 f=p/'engine.js';s=f.read_text(encoding='utf-8-sig');s=s.replace('this.events=[];this.effects=[];','this.events=[];this.combatHits=[];this.effects=[];',1)
 old='this.damage(b,a.atk);if(this.c.retaliation'
 new="this.combatHits.push({id:n.id,time:this.now,source:{...n.source},target:{...n.target},damage:a.atk});if(this.combatHits.length>64)this.combatHits.shift();this.damage(b,a.atk);if(this.c.retaliation"
 assert old in s;s=s.replace(old,new);f.write_text(s,encoding='utf-8')
 f=p/'app.js';s=f.read_text(encoding='utf-8-sig');s=s.replace('fillSettings(game.c);render();function frame(t){game.tick',"const combatFX=typeof window.TimePactFX==='function'?new window.TimePactFX():null;\nfillSettings(game.c);render();function frame(t){combatFX?.before(game);game.tick")
 s=s.replace('renderAt=t;}requestAnimationFrame(frame)', 'renderAt=t;}combatFX?.frame(game,t);requestAnimationFrame(frame)');f.write_text(s,encoding='utf-8')
 f=p/'index.html';s=f.read_text(encoding='utf-8-sig');s=s.replace('<button id="help">', '<button id="fxSound" aria-pressed="true">音效 开</button><label class="fx-volume">音量<input id="fxVolume" aria-label="音效音量" type="range" min="0" max="100" value="35"></label><button id="fxMotion" aria-pressed="true">动效 标准</button><button id="help">')
 s=s.replace('<script src="app.js">','<script src="combat-fx.js"></script><script src="app.js">');f.write_text(s,encoding='utf-8')
 with (p/'style.css').open('a',encoding='utf-8') as f:f.write('''
.combat-layer{position:fixed;inset:0;pointer-events:none;z-index:1800;overflow:hidden}.combat-layer canvas{position:absolute;inset:0;pointer-events:none;z-index:2}.combat-card{pointer-events:none!important;z-index:1;will-change:transform;box-shadow:0 9px 25px #0009,0 0 14px #f2c58b55!important;transition:none!important}.fx-volume{display:inline-flex;align-items:center;gap:5px;font-size:11px;color:#b4c5d9}.fx-volume input{width:65px;accent-color:#e6c186}.toolbar{flex-wrap:wrap}header{height:auto;min-height:72px;gap:10px;flex-wrap:wrap}
''')
 f=root/f'time-pact-{mode}/README.md';s=f.read_text(encoding='utf-8');s+='''

## 攻击反馈 2026-10-19

攻击预告最后0.2秒，攻击卡牌后撤蓄力并冲向目标；命中后回弹，显示伤害数字。实际攻击伤害达到5时，增加尘土、冲击波、短暂坑痕及较低沉的撞击声；普通攻击用较轻反馈。没有观众欢呼或外部音频素材，声音由浏览器实时合成。

工具栏可开关音效、调整音量或切换简化动效，偏好自动保存。简化模式保留伤害数字，关闭冲撞、尘土和震屏；系统要求减少动态效果时默认简化。浏览器需要一次点击或键盘操作才允许播放音效。

动效读取实际命中记录，不影响游戏计时与结算，不为取消的攻击播放命中效果。暂停时动画停止，新局清理旧反馈。守卫改变目标后，攻击动画跟随新的目标。离开页面自动暂停并清理视听反馈。
''';f.write_text(s,encoding='utf-8')
for name in ['pack-duel.py','pack-turnbased.py']:
 p=root/name;s=p.read_text(encoding='utf-8');s=s.replace("('<script src=\"app.js\"></script>','app.js','script')", "('<script src=\"combat-fx.js\"></script>','combat-fx.js','script'),('<script src=\"app.js\"></script>','app.js','script')");p.write_text(s,encoding='utf-8')

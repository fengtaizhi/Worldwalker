import json
from pathlib import Path
p=Path('work/player/campaign-en.json');d=json.loads(p.read_text(encoding='utf-8-sig'))
extra='''灰烬初醒|Awakening in Ash
断流井|Dry Well
弃置的祭箱|Abandoned Ritual Cache
余烬祭所|Ember Shrine
雪线哨站|Snowline Outpost
无名行商|Nameless Merchant
废桥守军|Broken Bridge Garrison
融雪魔泉|Snowmelt Spring
雪线补给所|Snowline Supply Depot
树影调查组|Treeveil Investigators
林缘回声集|Forest-edge Echo Market
封缄前哨|Sealed Outpost
寂静根脉|Silent Roots
破碎仪式留下最后一口余温。你没有名字，只认得召唤自己的频率。|A broken ritual leaves its last trace of warmth. You have no name, only the frequency that called you here.
井底仍有未散的游离魔力。它们可以修补你正在消失的轮廓。|Loose magic lingers at the bottom of the well. It can mend your fading shape.
仪式材料无人看管。封存其中的残响，也可以成为你的一部分。|The ritual supplies lie unguarded. The echoes sealed within can become part of you.
执仪者误以为仪式成功了。你吞下他们的术式，却没有回答祈祷。|The officiants believe their ritual succeeded. You consume their spells but offer no answer to their prayers.
他以身体维持最后的火焰。更强的残响，也意味着更深的灼伤。|He feeds the last flame with his own body. Stronger echoes leave deeper burns.
这里曾是魔网的接续点。你可以暂时停留，将吸收的残响重新编织。|This was once a junction of the Weave. Pause here to reweave the echoes you have absorbed.
联邦驻军封锁了仪式遗址。他们看见了异常，却还不知道异常正在学会思考。|The Federal garrison has sealed off the ritual site. They see an anomaly, unaware that it is learning to think.
行商不问你的来历。他收取残响结晶，交付被封存的战斗记忆。|The merchant asks nothing of your origins. In exchange for echo crystals, he offers sealed memories of battle.
盾墙封住桥面。你开始理解，这些生命为何要站在彼此前面。|A shieldwall blocks the bridge. You begin to understand why these beings stand in front of one another.
融雪汇入断裂的地脉。短暂的休息，让你找回正在散逸的部分。|Snowmelt flows into fractured leylines. A brief rest restores the pieces of you that are drifting away.
驻军撤离时没有来得及搬走全部物资。记忆还留在器械上。|The garrison left before it could move all its supplies. Memories still cling to the equipment.
这支驻军的指挥中枢仍在运转。击败它，才有机会离开封锁区。|The garrison's command post remains active. Defeat it to escape the blockade.
同化得越多，你就越不像最初的那丝魔力。你开始主动选择自己将成为什么。|Each assimilation takes you further from the wisp you once were. You begin to choose what you will become.
调查者循着失效的魔网而来。他们在记录你，也在试图规定你的形状。|Investigators have followed the failed Weave here. They record your existence, and try to dictate its shape.
有人已经开始交易关于你的传闻。你可以买回其中尚有用处的残响。|Rumours of you are already being traded. Some of their echoes may still be worth reclaiming.
封条没有阻止你前进，只让每一步抵达得更晚。|The seals do not stop your advance. They only make each step arrive later.
最后的静默。前方有人正在将整片遗址的异常写进同一道封缄。|One final silence. Ahead, someone is binding every anomaly in the ruins into a single seal.
你曾是一场失败仪式招来的回声。现在，你必须决定是否继续作为回声存在。|You were an echo summoned by a failed ritual. Now you must decide whether an echo is all you will remain.'''
for line in extra.splitlines():a,b=line.split('|',1);d[a]=b
# Match the established English card terminology.
d={k:v.replace('Emberpact','Emberbound') for k,v in d.items()}
p.write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding='utf-8')
p=Path('outputs/玩家版说明.txt');s=p.read_text(encoding='utf-8-sig').replace('战役地图目前沿用中文内容，战斗和教程支持中英文切换。','主菜单、设置、教程、战斗及战役地图、剧情、奖励、商店和卡组浏览均支持中英文切换。切换语言保留当前旅程。');p.write_text(s,encoding='utf-8')

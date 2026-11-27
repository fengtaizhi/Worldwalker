from pathlib import Path
for f in ['package.py','check-package.py']:
 p=Path('work/player')/f;s=p.read_text(encoding='utf-8-sig').replace('20261024.zip','20261025.zip');p.write_text(s,encoding='utf-8')
p=Path('outputs/玩家版说明.txt');s=p.read_text(encoding='utf-8-sig');s+='\n手机横屏适配（2026-10-25）：\n请横屏游玩，竖屏会显示旋转提示并暂停当前战斗。支持的浏览器可使用顶部全屏按钮。\n点选卡牌后点目标，或向上拖动手牌部署；左右滑动手牌浏览。点击“教程 / 卡牌”按钮查看说明和完整效果。\n区域入口仍可拖动；战术暂停计划可在详情侧栏查看，也可通过顶部按钮执行。\n手机布局已进行浏览器移动视口、触摸输入模拟验证；尚未进行 Android/iPhone 真机测试。手机打开本地HTML的支持取决于浏览器，后续平台托管需另行验证。\n';p.write_text(s,encoding='utf-8')

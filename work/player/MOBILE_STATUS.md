# Mobile player edition — 2026-10-25

Scope: player-only mobile shell, battle and campaign styles plus touch controller. Desktop game rules unchanged. Default English, bilingual tutorial including attack practice, 30s turn / 300s match / 30s breaker retained.

Sources: mobile-battle.css/js, mobile-shell.css/js, mobile-campaign.css, build.cjs, battle-ui.js. Player build injects these; maintained desktop engine/app untouched by mobile work.

Implemented:
- Landscape battlefield and compact hand; inspector/tutorial toggle, plan inside inspector, touch-size controls.
- Dedicated touch card/monster drag (light label ghost); horizontal hand swipe scrolls without playing; tap-to-select remains.
- Compact field-target strip leaves monsters reachable; zone card windows scroll.
- Campaign map left / scrollable story right, compact dialogs and battle bar.
- Portrait orientation prompt + battle pause, optional browser fullscreen, safe area spacing; very short windows scroll rather than crop.

Checks passed:
- test-mobile.cjs: English 844x390 and Chinese 740x360, full tutorial stages, native touchscreen taps, blocked/direct attack, campaign, zone browser, orientation pause. Countdown advancement is accelerated in final test.
- test-mobile-native-drag.cjs: Chrome touch input drag queues deployment; horizontal swipe scrolls with no extra action.
- test-mobile-drag.cjs: synthetic pointer drag cleanup.
- test-mobile-effects.cjs: field target in last board slot -> hand choice -> committed effect; panel does not cover target.
- test-english-battle.cjs: desktop English battle, browser, locale state preservation and 30/300/30 rules (check latest execution output).

Still needs physical Android/iPhone browser testing, especially iOS fullscreen restrictions, browser bars/safe areas, local HTML opening, pinch/scroll behaviour and load memory. No TapTap upload or public hosting performed. The 08:00 follow-up should inspect these results, avoid redoing completed work, and focus on concrete remaining gaps.

Build: node work/player/build.cjs; python work/player/package.py; python work/player/check-package.py.
Release: outputs/行走异度-玩家版.html and outputs/行走异度-玩家版-20261025.zip. 20261024 ZIP remains the previous release.

## Landscape UI revision after user device screenshot
Replaced two permanent toolbars with one settings gear; moved pause next to End Turn; hid mobile zone and log launchers; square field slots measured from available space; fixed 110px hand; compact inline tutorial with expandable text. Full card effects open on second tap. visualPicker remains a single reusable panel across stages, hiding inspector while active. Source: mobile-battle-clean.js plus appended scoped CSS. Release now ends in 20261025-横屏改版.zip.

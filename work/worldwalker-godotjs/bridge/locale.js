// English for the Godot views, applied the way the web campaign page applies CAMPAIGN_EN:
// every rendered string is rewritten with the dictionary, longest key first.
//   campaign: CAMPAIGN_EN from the player build (rules/campaign.js)
//   battle:   rules/battle_ui_en.json, paired from the web's zh and en battle pages by
//             tools/extract-locale.cjs, plus BATTLE_EXTRA below for strings whose English
//             wording is built in a different order on the en page.
'use strict';

const CJK = /[　-〿㐀-鿿＀-￯]/;

// Hand-checked additions and corrections for the battle screen (zh → en as the en page shows it).
const BATTLE_EXTRA = {
  ' · 剩余 ': ' · Remaining ',
  '取消选择 · Esc': 'Cancel selection · Esc',
  '滑动浏览 · 上拖出牌 · 再点查看效果': 'Swipe to browse · Drag up to play · Tap again for details',
  '我方手牌': 'Your hand',
  '对手手牌': 'Opponent hand',
  '旅程遗物': 'Run Relics',
  '返回原对局': 'Return to match'
};

function translator(dict) {
  const keys = Object.keys(dict).filter(k => k && CJK.test(k)).sort((a, b) => b.length - a.length);
  const pattern = new RegExp(keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  const cache = new Map();
  const text = s => {
    if (!CJK.test(s)) return s;
    let out = cache.get(s);
    if (out === undefined) {
      if (cache.size > 4000) cache.clear();
      out = s.replace(pattern, k => dict[k]);
      cache.set(s, out);
    }
    return out;
  };
  const deep = v => typeof v === 'string' ? text(v) : Array.isArray(v) ? v.map(deep) :
    v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) : v;
  return { text, deep };
}

module.exports = { translator, BATTLE_EXTRA, CJK };

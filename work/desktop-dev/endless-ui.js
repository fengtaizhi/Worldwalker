const t = relicText;
const isBattle = n => ['battle', 'elite', 'boss'].includes(n?.type);
const stageName = n => {
 if (!isBattle(n)) return t('休整与编组', 'Camp & deck editing');
 const enemy = C.enemies.get(n);
 return t('第 ', 'Stage ') + n.wave + ' · ' + enemy.name;
};
const label = n => ({
 battle: t('普通战', 'Encounter'),
 elite: t('精英战', 'Elite'),
 boss: t('首领战', 'Boss')
}[n.type]);
let best = 0;
try { best = Math.max(0, Number(localStorage.getItem(WorldwalkerEndless.BEST)) || 0); } catch {}
const saveRun = save;
save = function () {
 saveRun();
 if (run.battles > best) {
  best = run.battles;
  try { localStorage.setItem(WorldwalkerEndless.BEST, String(best)); } catch {}
 }
};

document.body.classList.add('endless-mode');
document.querySelector('.map-panel').hidden = true;
map = function () {};
$('export').hidden = true;
$('import').hidden = true;
window.getCampaignNodes = () => run.nodes;
const renderRun = render;
render = function () {
 renderRun();
 $('campaignChapterNumber').textContent = 'WORLDWALKER';
 $('campaignChapterTitle').textContent = t('无尽模式', 'Endless Mode');
 document.title = t('行走异度 · 无尽模式', 'Worldwalker · Endless Mode');
 const n = C.node(run.frontier[0], run);
 $('resources').textContent = t(
  `生命 ${Math.ceil(run.hp)}/${run.maxHp} · 已通关 ${run.battles} · 最佳 ${best} · 卡组 ${run.deck.length} 张`,
  `HP ${Math.ceil(run.hp)}/${run.maxHp} · Cleared ${run.battles} · Best ${best} · Deck ${run.deck.length}`
 );
 if (run.phase === 'battle' && !mapLanding) {
  $('battleName').textContent = stageName(n);
  return;
 }
 const stage = '<span class="chapter">'+esc(stageName(n))+'</span>';
 const button = (act, text) => `<button class="primary" data-action="${act}">${text}</button>`;
 if (run.phase === 'lost') {
  $('story').innerHTML = `<h2>${t('本次挑战结束', 'Run over')}</h2><p>${t('已通关', 'Stages cleared')} <b>${run.battles}</b></p>`
   + `<button class="primary" data-endless-restart>${t('再挑战一次', 'Start a new run')}</button>`;
 } else if (run.phase === 'reward') {
  $('story').innerHTML = stage + `<h2>${t('挑战成功', 'Victory')}</h2>`
   + button('reward', t('领取战后奖励', 'Review rewards'));
 } else if (run.phase === 'camp' || (run.phase === 'map' && n.type === 'camp')) {
  $('story').innerHTML = stage + `<h2>${t('检查点', 'Checkpoint')}</h2>`
   + `<p>${t('你已击败首领。调整卡组后进入下一关，也可以原样保存。','You defeated a boss. Edit your deck or save it as is to proceed.')}</p>`
   + button(run.phase === 'camp' ? 'camp' : 'enter', t('打开编组', 'Open deck editor'));
 } else if (run.phase === 'map' || run.phase === 'battle') {
  const hp = C.settings(run).nodes[n.id]?.hp ?? n.enemyHp;
  $('story').innerHTML = stage + `<h2>${esc(label(n))}</h2><p>${t('敌方生命', 'Enemy HP')} <b>${hp}</b></p>`
   + button(run.phase === 'battle' ? 'resumeBattle' : 'enter', t('进入战斗', 'Enter battle'))
   + ` <button data-action="enemyDeck">${t('查看敌方构筑', 'Inspect enemy deck')}</button>`
   + `<p>${t('战斗会消耗本局生命。每胜一场回复少量生命，每五关击败首领后可休整和编组。','HP carries across battles. Victories restore some HP, and every fifth stage ends at a checkpoint.')}</p>`;
 }
};

const openPacks = packs;
packs = function (shop = false) {
 openPacks(shop);
 if (!shop) $('modalBody').insertAdjacentHTML('beforeend',
  `<button data-endless-skip>${t('跳过卡牌奖励', 'Skip card rewards')}</button>`);
};

$('newRun').onclick = () => show(t('重开无尽挑战？', 'Restart Endless Mode?'),
 `<p>${t('本次无尽进度将被替换，最高通关记录保留。','This run will be replaced. Your best result is kept.')}</p>`
 + `<button class="primary" data-endless-restart>${t('开始新挑战', 'Start a new run')}</button>`);
document.addEventListener('click', event => {
 const node = event.target.closest('button');
 if (node?.hasAttribute('data-endless-restart')) restart();
 if (node?.hasAttribute('data-endless-skip') && run.phase === 'reward') {
  C.claim(run, null);
  $('modal').close();
  save();
  render();
  if (run.phase === 'relic') relicChoices();
 }
});

const setLocale = window.setCampaignLanguage;
window.setCampaignLanguage = function (lang) {
 setLocale(lang);
 render();
};
save();
render();

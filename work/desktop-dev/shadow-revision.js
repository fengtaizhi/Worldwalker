// 2026-11-29 树影 revision for alternating turns.
// Measured problem: our spells only resolve on our turn, and the enemy almost never has a deploying monster then
// (it places monsters early in its own turn, median 20s before its turn ends). Effects that pick "an enemy monster
// that has not arrived" had no target, and added seconds (tested up to +12s) did not change win rates.
// Fix: 伏期 (Ambush). The effect is queued and hits the enemy's next monster to enter before the end of the enemy's
// next turn: that monster cannot finish deploying this turn and times out at turn end (a one-for-one denial).
// Each listed card keeps its original ① and queues one Ambush only when that ① has no legal choice. (An 'always'
// variant that added Ambush on every resolution made enemy Shadow decks much stronger and helped players less.)
// Installed after every other card module, so these wrappers are outermost.
function installShadowRevision(Game, cards, english) {
 'use strict';
 const p = Game.prototype;
 const tr = (zh, en) => english ? en : zh;
 const MODE = { edict: 'fallback', delaynote: 'fallback', seal: 'fallback', reprieve: 'fallback', borrowed: 'fallback', arbiter: 'fallback' };
 const AMBUSH_ZH = '伏期：直到敌方下一个回合结束，敌方下一只入场的怪物本回合无法完成部署（回合结束时按超时除外）。';
 const AMBUSH_EN = 'Ambush: until the end of the enemy\'s next turn, the next enemy monster to enter cannot finish deploying this turn (it times out at turn end).';
 const TEXT = {
  edict: ['同名①②各回合一次。①入场可使一只敌方未登场怪物剩余部署+3s；若本回合已被己方树影效果延迟，改为+5s。若敌方没有未登场怪物，改为伏期。②墓地：敌方发动减少怪物剩余部署时间的效果时，可除外此牌，使该目标剩余部署+2s。',
   'Once per turn per name for ① and ②. ① On entry, an enemy monster that has not arrived gets +3s remaining deployment, or +5s if your Shadow effects already delayed it this turn. If none, Ambush instead. ② Graveyard: when the enemy reduces a monster\'s remaining deployment, you may banish this to give that target +2s.'],
  delaynote: ['同名①②各回合一次。①倒计时结束：选择敌方怪物；未登场则剩余部署+4s，已登场则延后攻击3s。敌方场上没有怪物时，改为伏期。②墓地：敌方怪物入场时，可除外此牌，使其剩余部署+2s。',
   'Once per turn per name for ① and ②. ① On completion, choose an enemy monster: if it has not arrived, +4s remaining deployment; if it has, delay its attack by 3s. If the enemy has no monster, Ambush instead. ② Graveyard: when an enemy monster enters, you may banish this to give it +2s.'],
  seal: ['同名①②各回合一次。①倒计时结束：选择最多两只敌方怪物，未登场则剩余部署+5s，已登场则延后攻击5s。敌方场上没有怪物时，改为伏期。②因回合结束除外：选择一只敌方已登场怪物，延后攻击2s，并抽一张牌。',
   'Once per turn per name for ① and ②. ① On completion, choose up to two enemy monsters: if one has not arrived, +5s remaining deployment; if it has, delay its attack by 5s. If the enemy has no monster, Ambush instead. ② When banished at turn end, delay an enemy deployed monster\'s attack by 2s and draw a card.'],
  reprieve: ['同名①②各回合一次。①入场可使一只己方已登场树影怪物以3s重新部署，并选择敌方怪物：未登场则部署+4s；已登场则取消其攻击预告、清空攻击次数、进入完整攻击冷却。无法选择时，改为伏期。②因回合结束除外，可回收除外区一只己方树影怪物。',
   'Once per turn per name for ① and ②. ① On entry, redeploy one of your deployed Shadow monsters at 3s and choose an enemy monster: if it has not arrived, +4s; if it has, cancel its attack, clear its attacks and start a full cooldown. If you cannot choose, Ambush instead. ② When banished at turn end, return a banished Shadow monster of yours to hand.'],
  borrowed: ['同名①②各回合一次。①入场：选择另一张己方部署中的树影魔法，使其剩余部署+3s；再选择敌方怪物，未登场则部署+3s，已登场则延后攻击3s。无法选择时，改为伏期。②从场上送墓：可使一张己方部署中的树影魔法剩余部署−2s。',
   'Once per turn per name for ① and ②. ① On entry, give another of your deploying Shadow spells +3s, then choose an enemy monster: if it has not arrived, +3s; if it has, delay its attack by 3s. If you cannot choose, Ambush instead. ② When sent from the field to the graveyard, one of your deploying Shadow spells gets −2s.'],
  arbiter: ['同名①②③各回合一次。①登场可使最多两只敌方未登场怪物剩余部署各+2s；若敌方没有未登场怪物，改为伏期。②登场后，敌方怪物因回合结束除外时，可使自身攻击+1，此效果的当前攻击加成最多+3。③登场后移除自身通过②获得的2点攻击为代价，回收除外区一只部署≤5s的树影怪物。离场失去此效果加攻。',
   'Once per turn per name for ①②③. ① On arrival, up to two enemy monsters that have not arrived get +2s each; if there are none, Ambush instead. ② While deployed, when an enemy monster is banished at turn end, this may gain +1 ATK (up to +3 from this effect). ③ Remove 2 ATK gained by ② to return a banished Shadow monster with deployment 5s or less to hand. Leaving the field loses these bonuses.']
 };
 for (const [key, [zh, en]] of Object.entries(TEXT)) if (cards[key]) { cards[key].text = tr(zh, en); cards[key].rule = tr(AMBUSH_ZH, AMBUSH_EN); }
 if (cards.seal) cards.seal.deploy = 6; // was 9s: too slow to matter on the turn it is played

 const firstOffer = (g, u) => g.choices.some(c => c.sourceId === u.id && c.code === u.key + '1');
 function queueAmbush(g, u) {
  g.shadowAmbush ??= [[], []];
  g.shadowAmbush[u.owner].push({ expires: g.turn + 1, key: u.key });
  g.log(tr(g.c.cards[u.key].short + '：伏期', g.c.cards[u.key].short + ': Ambush'));
 }
 // Fires when an enemy monster enters: push its arrival past the end of the current turn.
 function springAmbush(g, foe, u) {
  const list = g.shadowAmbush?.[foe];
  if (!list) return;
  while (list.length && list[0].expires < g.turn) list.shift();
  if (!list.length || g.active === foe) return;
  list.shift();
  if (g.delayControl(foe, u, Math.max(1, g.turnEndsAt - u.readyAt + 1))) g.log(tr('伏期触发：', 'Ambush: ') + g.c.cards[u.key].short + tr('本回合无法完成部署', ' cannot finish deploying this turn'));
 }
 const basePlay = p.play;
 p.play = function (o, id, ...rest) {
  const ok = basePlay.call(this, o, id, ...rest);
  if (!ok) return ok;
  const u = this.sourceOnField(id);
  if (!u) return ok;
  if (['edict', 'reprieve', 'borrowed'].includes(u.key) && !firstOffer(this, u)) queueAmbush(this, u);
  if (u.kind === 'unit' && u.state === 'deploying') springAmbush(this, 1 - o, u);
  return ok;
 };
 const baseResolve = p.resolve;
 p.resolve = function (u) {
  const spell = u && (u.key === 'delaynote' || u.key === 'seal') && u.state === 'deploying' && !this.p[1 - u.owner].board.some(x => x?.kind === 'unit' && x.hp > 0);
  const arbiter = u && u.key === 'arbiter' && u.state === 'deploying';
  const out = baseResolve.call(this, u);
  if (spell && this.active === u.owner) queueAmbush(this, u);
  if (arbiter && u.state === 'ready' && !firstOffer(this, u)) queueAmbush(this, u);
  return out;
 };
 const baseAiPlan = p.aiPlan;
 p.aiPlan = function (o, key) {
  const plan = baseAiPlan.call(this, o, key);
  if (!MODE[key] || cards[key].kind === 'unit') return plan;
  // These spells now always do something; keep the original score when it is higher.
  const budget = this.turnEndsAt - this.now, deploy = cards[key].deploy * this.c.deployScale;
  if (deploy > budget) return plan;
  return { ...plan, score: Math.max(plan?.score ?? -100, 8) };
 };
}

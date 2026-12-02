// 2026-11-29 neutral revision: 断章冲击 may also target the enemy hero (removal and finisher in one card, owner's idea).
// The base AI scores only monster targets, so this module adds the hero option and decides it in two cases:
// the hit is lethal, or the enemy has no monster on the field. Otherwise the original monster scoring decides.
// Installed after every other card module.
function installNeutralRevision(Game, cards, english) {
 'use strict';
 const p = Game.prototype;
 const tr = (zh, en) => english ? en : zh;
 const DAMAGE = 7, HERO = 'hero';
 if (cards.fracture) cards.fracture.text = tr(
  '①倒计时结束时可发动，选择一只敌方怪物或敌方角色，对其造成7点伤害；若为怪物且仍存活、正在部署，使其剩余部署时间增加2s。',
  '① At countdown end: you may deal 7 damage to an enemy monster or the enemy hero. If a monster survives and is deploying, increase its remaining deployment by 2s.');
 const heroOpen = (g, o) => g.turn >= (g.p[1 - o].guardUntilTurn || 0);
 const monsters = (g, o) => g.p[1 - o].board.filter(x => x?.kind === 'unit' && x.hp > 0);
 const baseOptions = p.choiceOptions;
 p.choiceOptions = function (c) {
  const list = baseOptions.call(this, c);
  if (c?.code !== 'fracture1') return list;
  // The base list is empty when the choice is stale or used; only add the hero to a live choice.
  const live = list.length || (this.controlSource(c.sourceId) && c.turn === this.turn && c.until >= this.now);
  return live ? [...list, { value: HERO, targetId: HERO, label: tr('敌方角色', 'Enemy hero') }] : list;
 };
 // Other AI paths sort choice options by looking each one up with controlSource(); give the hero option a stand-in with
 // the fields those sorters read (hp, atk), so no path can fail on it.
 const baseControlSource = p.controlSource;
 p.controlSource = function (id) {
  if (id !== HERO) return baseControlSource.call(this, id);
  const foe = this.p[1 - this.active];
  return { id: HERO, hero: true, hp: foe?.hp ?? 0, maxHp: foe?.maxHp ?? 0, atk: 0, owner: 1 - this.active, kind: 'hero' };
 };
 const baseResolveEffect = p.resolveEffect;
 p.resolveEffect = function (e) {
  if (e?.code === 'fracture1' && e.data?.targetId === HERO) {
   const o = e.owner;
   this.log(tr('断章冲击 → 敌方角色 ' + DAMAGE, 'Fracture → enemy hero ' + DAMAGE));
   this.damage(this.p[1 - o], DAMAGE);
   const u = this.sourceOnField(e.sourceId);
   if (u?.kind === 'spell' && u.state === 'resolving' && !this.choices.some(c => c.sourceId === u.id)) this.sendGrave(u);
   return;
  }
  return baseResolveEffect.call(this, e);
 };
 // The AI's 断章冲击 choice is decided here in full, so the base sorter (which expects every option to be a card)
 // never sees the hero option: lethal or no monster -> hero; otherwise the monster it kills, then the highest ATK.
 const baseBot = p.bot;
 p.bot = function (o) {
  if (this.running && !this.ended) for (const c of this.choices.filter(x => x.owner === o && x.code === 'fracture1')) {
   const options = this.choiceOptions(c);
   if (!options.length) continue;
   const lethal = heroOpen(this, o) && this.p[1 - o].hp <= DAMAGE;
   const foes = options.filter(x => x.value !== HERO).map(x => this.controlSource(x.targetId)).filter(Boolean);
   let pick = null;
   if ((lethal || !foes.length) && options.some(x => x.value === HERO)) pick = HERO;
   else if (foes.length) pick = [...foes].sort((a, b) => ((b.hp <= DAMAGE ? 20 : 0) + b.atk) - ((a.hp <= DAMAGE ? 20 : 0) + a.atk))[0].id;
   if (pick === null || !this.choose(o, c.id, pick)) this.skip(o, c.id);
  }
  return baseBot.call(this, o);
 };
 const baseAiPlan = p.aiPlan;
 p.aiPlan = function (o, key) {
  const plan = baseAiPlan.call(this, o, key);
  if (key !== 'fracture' || !heroOpen(this, o)) return plan;
  const lethal = this.p[1 - o].hp <= DAMAGE;
  return { ...plan, score: Math.max(plan?.score ?? -100, lethal ? 30 : 8) };
 };
}

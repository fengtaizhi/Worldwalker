const godot = require("godot");
// Rules bridge (autoload "Rules"). Wraps the web edition's rules layer, unchanged.
// Everything crossing into GDScript is a JSON string or a plain number/bool/string.
class RulesBridge extends godot.Node {
  _ready() {
    this.campaign = require("../rules/campaign");
    this.battles = {};
    this.lang = "zh";
    this.game = null;
  }
  battle(lang) {
    return this.battles[lang] ??= require("../rules/battle_" + (lang === "en" ? "en" : "zh"));
  }
  set_lang(lang) { this.lang = lang === "en" ? "en" : "zh"; }

  // ---------- Card catalogue ----------
  cards_json() {
    const { CARDS } = this.battle(this.lang);
    return JSON.stringify(CARDS);
  }

  // ---------- Battle ----------
  // spec: the campaign battle spec ({deck, enemyDeck, hp, maxHp, enemyHp, seed, rules, relics, ...}).
  start_battle(specJson) {
    const spec = JSON.parse(specJson);
    const B = this.battle(this.lang);
    const g = B.CampaignEnemies.setup(B.Game, spec, !!spec.aiVsAi);
    g.setSelectedOpening(spec.deckMax || 60, [spec.deck.length, spec.enemyDeck.length]);
    B.WorldwalkerRelics.attach(g, spec.relics || []);
    if (spec.relicOpeningDraw) { g.draw(0); g.relicLog?.("leyLantern"); }
    g.campaignId = spec.id || "practice";
    g.running = true;
    g.autoRoundPause = !spec.aiVsAi;
    this.game = g;
    return true;
  }
  // Practice battle with a fixed deck pair, used by the phase-one board view.
  start_practice(aiVsAi) {
    const C = this.campaign.Campaign;
    const r = C.create(Date.now() >>> 0, {});
    r.frontier = [r.frontier[0]];
    C.enter(r, r.frontier[0]);
    const spec = C.battleSpec(r, {});
    return this.start_battle(JSON.stringify({ ...spec, aiVsAi: !!aiVsAi }));
  }
  step(dt) {
    const g = this.game;
    if (!g) return false;
    g.tick(dt);
    return true;
  }
  set_running(on) { if (this.game && !this.game.ended) this.game.running = !!on; }

  state_json() {
    const g = this.game;
    if (!g) return "null";
    const unit = u => u && {
      id: u.id, key: u.key, kind: u.kind, state: u.state, atk: u.atk, hp: u.hp, maxHp: u.maxHp,
      charges: u.charges, remaining: u.state === "deploying" ? Math.max(0, u.readyAt - g.now) : null,
      recharge: Number.isFinite(u.rechargeAt) ? Math.max(0, u.rechargeAt - g.now) : null,
      duration: Number.isFinite(u.durationEndsAt) ? Math.max(0, u.durationEndsAt - g.now) : null,
      pulse: Number.isFinite(u.orbitAt) ? Math.max(0, u.orbitAt - g.now) : null,
      stars: u.orbitStars || 0, shield: u.shieldTurn === g.turn ? u.shield || 0 : 0,
      banishRisk: g.risksTurnEndBanishment(u)
    };
    return JSON.stringify({
      now: g.now, turn: g.turn, active: g.active, turnLeft: Math.max(0, g.turnEndsAt - g.now),
      running: g.running, ended: g.ended, result: g.result, roundPause: !!g.roundPausePending,
      players: g.p.map(p => ({
        name: p.name, hp: p.hp, maxHp: p.maxHp, deck: p.deck.length, grave: p.grave.length,
        nextDraw: p.owner === g.active ? Math.max(0, p.nextDraw - g.now) : null,
        hand: p.hand.map(u => ({ id: u.id, key: u.key })), board: p.board.map(unit)
      })),
      events: g.events.map(e => ({ id: e.id, owner: e.owner, source: e.source, target: e.target, left: Math.max(0, e.at - g.now) })),
      effects: g.effects.map(e => ({ id: e.id, owner: e.owner, key: e.key, code: e.code, left: Math.max(0, e.at - g.now) })),
      choices: g.choices.filter(c => c.owner === 0).map(c => ({ id: c.id, key: c.key, code: c.code, options: g.choiceOptions(c) })),
      log: g.history.slice(-6).map(h => h.text)
    });
  }
  play(id, slot) { return !!this.game?.play(0, id, undefined, slot); }
  attack(id, targetOwner, targetId) {
    const target = targetId === "hero" ? this.game.ref(targetOwner) : { owner: targetOwner, id: targetId };
    return !!this.game?.attack(0, id, target);
  }
  attack_targets(id) { return JSON.stringify(this.game ? this.game.attackTargets(0) : []); }
  end_turn() { return !!this.game?.requestEndTurn(0); }
  choose(choiceId, value) { return !!this.game?.choose(0, choiceId, value); }
  skip(choiceId) { this.game?.skip(0, choiceId); return true; }

  // ---------- Diagnostics ----------
  smoke() {
    const t = Date.now();
    const result = require("../tools/smoke").run(name => name === "campaign" ? this.campaign : this.battle(name.slice(7)));
    return JSON.stringify({ ms: Date.now() - t, result });
  }
}
exports.default = RulesBridge;

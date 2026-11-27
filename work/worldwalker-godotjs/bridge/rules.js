const godot = require("godot");
const { BattleController } = require("../bridge/battle_controller");
// Rules bridge (autoload "Rules"). Wraps the web edition's rules layer, unchanged.
// Everything crossing into GDScript is a JSON string or a plain number/bool/string.
class RulesBridge extends godot.Node {
  _ready() {
    this.campaign = require("../rules/campaign");
    this.battles = {};
    this.names = {};
    this.lang = "zh";
    this.ctl = null;
  }
  battle(lang) {
    return this.battles[lang] ??= require("../rules/battle_" + (lang === "en" ? "en" : "zh"));
  }
  effect_names(lang) {
    return this.names[lang] ??= JSON.parse(godot.FileAccess.get_file_as_string("res://rules/effect_names_" + (lang === "en" ? "en" : "zh") + ".json"));
  }
  set_lang(lang) { this.lang = lang === "en" ? "en" : "zh"; }

  // ---------- Battle screen (controller port of the web battle page) ----------
  // spec: campaign battle spec from Campaign.battleSpec (JSON).
  battle_start(specJson) {
    this.steps ??= require("../rules/choice_steps");
    this.ctl = new BattleController(this.battle(this.lang), this.lang, this.effect_names(this.lang), this.steps);
    this.ctl.start(JSON.parse(specJson));
    return true;
  }
  // Practice battle on the first node of a fresh campaign (used until the campaign screen exists).
  battle_start_practice(seed) {
    const C = this.campaign.Campaign;
    const r = C.create((seed || Date.now()) >>> 0, {});
    C.enter(r, r.frontier[0]);
    return this.battle_start(JSON.stringify(C.battleSpec(r, {})));
  }
  battle_frame(dt) { this.ctl?.frame(dt); }
  battle_view() { return this.ctl ? JSON.stringify(this.ctl.view()) : "null"; }
  // cmd: {op, ...args}. Returns "" or an error message.
  battle_cmd(cmdJson) {
    const c = JSON.parse(cmdJson), ctl = this.ctl;
    if (!ctl) return "no battle";
    switch (c.op) {
      case "tap": ctl.tap(c.el); break;
      case "drag_start": return ctl.dragStart(c.el) ? "" : "no";
      case "drop": ctl.drop(c.el || null, !!c.enemyHalf); break;
      case "cancel": ctl.cancelSelection(); break;
      case "close_inspector": ctl.closeInspector(); break;
      case "pause": ctl.toggleTacticalPause(); break;
      case "end_turn": ctl.endTurn(); break;
      case "plan_undo": ctl.planUndo(); break;
      case "plan_clear": ctl.planClear(); break;
      case "order_move": ctl.orderMove(c.index, !!c.up); break;
      case "order_default": ctl.orderDefault(); break;
      case "order_confirm": ctl.orderConfirm(); break;
      case "trigger_confirm": return ctl.triggerConfirm(c.selections);
      case "trigger_skip": ctl.triggerSkip(c.values); break;
      case "choose": ctl.choose(c.id, c.value); break;
      case "skip": ctl.skip(c.id); break;
      case "inspect": ctl.inspect(c.id); break;
      case "ability": ctl.useAbility(c.source, c.n, c.target); break;
      case "hand_ability": ctl.handAbility(c.id); break;
      case "ability_pick": ctl.abilityPick(c.source, c.n); break;
      case "choice_pick": ctl.choicePick(c.id); break;
      case "trigger_pick": return ctl.triggerPick(c.ids || [], !!c.skip);
      case "recall_pick": ctl.recallPick(c.id); break;
      case "recycle_pick": ctl.recyclePick(c.id); break;
      case "picker_choose": ctl.pickerChoose(c.value); break;
      case "picker_back": ctl.pickerBack(); break;
      case "picker_cancel": ctl.pickerCancel(); break;
      case "debug_setup": ctl.debugSetup(c.name); break;
      case "relic_open": ctl.relicOpen(); break;
      case "relic_close": ctl.relicClose(); break;
      case "relic_use": ctl.relicUse(c.id); break;
      case "relic_back": ctl.relicBack(); break;
      case "relic_pick": ctl.relicPick(c.index); break;
      default: return "unknown op " + c.op;
    }
    return "";
  }
  card_json(key) {
    const d = this.battle(this.lang).CARDS[key];
    return d ? JSON.stringify(d) : "null";
  }

  // ---------- Diagnostics ----------
  smoke() {
    const t = Date.now();
    const result = require("../tools/smoke").run(name => name === "campaign" ? this.campaign : this.battle(name.slice(7)));
    return JSON.stringify({ ms: Date.now() - t, result });
  }
  controller_test() {
    const t = Date.now();
    const rows = require("../tools/controller-test").run(n => n === "campaign" ? this.campaign : n === "controller" ? { BattleController } : n === "choice_steps" ? require("../rules/choice_steps") :
      n.startsWith("effect_names") ? this.effect_names(n.slice(-2)) : this.battle(n.slice(7)));
    return JSON.stringify({ ms: Date.now() - t, rows });
  }
}
exports.default = RulesBridge;

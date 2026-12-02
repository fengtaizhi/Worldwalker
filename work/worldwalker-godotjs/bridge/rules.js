const godot = require("godot");
const { BattleController } = require("../bridge/battle_controller");
const { CampaignController } = require("../bridge/campaign_controller");
const { translator, BATTLE_EXTRA } = require("../bridge/locale");
const SAVE = "user://campaign.json";
const ACH_SAVE = "user://achievements.json";
const readText = path => godot.FileAccess.file_exists(path) ? godot.FileAccess.get_file_as_string(path) : null;
const writeText = (path, text) => { const f = godot.FileAccess.open(path, godot.FileAccess.ModeFlags.WRITE); f.store_string(text); f.close(); };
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
  json(path) { return JSON.parse(godot.FileAccess.get_file_as_string(path)); }
  tutorial_text(lang) { return (this.tutorialJson ??= this.json("res://rules/tutorial.json"))[lang === "en" ? "en" : "zh"]; }
  // English views: the battle dictionary paired from the web's zh/en battle pages, and CAMPAIGN_EN.
  translate(kind, view) {
    if (this.lang !== "en") return view;
    if (kind === "battle") this.battleTr ??= translator({ ...this.json("res://rules/battle_ui_en.json"), ...BATTLE_EXTRA });
    else this.campTr ??= translator(this.campaign.CAMPAIGN_EN);
    return (kind === "battle" ? this.battleTr : this.campTr).deep(view);
  }
  // Player shell language switch: the open campaign and the live battle keep their state.
  set_lang(lang) {
    lang = lang === "en" ? "en" : "zh";
    if (lang === this.lang) return;
    this.lang = lang;
    if (this.camp) this.camp.lang = lang;
    if (this.ctl) this.ctl.setLanguage(this.battle(lang), lang, this.effect_names(lang), this.tutorial_text(lang));
  }
  get_lang() { return this.lang; }
  // Fixed strings drawn by GDScript (menu, settings, screen chrome) go through the same dictionaries.
  tr_text(kind, text) { return this.lang === "en" ? this.translate(kind, { t: text }).t : text; }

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
  // Interactive tutorial (the player shell's TUTORIAL page: a battle page that starts in tutorial mode).
  battle_start_tutorial() {
    this.steps ??= require("../rules/choice_steps");
    this.ctl = new BattleController(this.battle(this.lang), this.lang, this.effect_names(this.lang), this.steps);
    this.ctl.startTutorial(this.tutorial_text(this.lang));
    return true;
  }
  battle_frame(dt) { this.ctl?.frame(dt); }
  battle_view() { return this.ctl ? JSON.stringify(this.translate("battle", this.ctl.view())) : "null"; }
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
      // Returns JSON {blocked: [ids], note}: rows to grey out for the current checks (no state change).
      case "trigger_blocked": return JSON.stringify(ctl.triggerBlocked((c.ids || []).map(Number)));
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
      case "tutorial_next": ctl.tutorialNext(); break;
      case "tutorial_toggle": ctl.tutorialToggle(); break;
      case "view_pause": return ctl.viewPause() ? "1" : "";
      case "view_resume": ctl.viewResume(!!c.was); break;
      default: return "unknown op " + c.op;
    }
    return "";
  }
  card_json(key) {
    const d = this.battle(this.lang).CARDS[key];
    return d ? JSON.stringify(d) : "null";
  }

  // ---------- Campaign (controller port of the web campaign page) ----------
  campaign_controller() {
    return this.camp ??= new CampaignController(this.campaign, {
      read: () => readText(SAVE), write: text => writeText(SAVE, text),
      readAch: () => readText(ACH_SAVE), writeAch: text => writeText(ACH_SAVE, text)
    }, this.lang);
  }
  campaign_view() { return JSON.stringify(this.translate("campaign", this.campaign_controller().view())); }
  // Returns "" normally, or a battle spec JSON when the command starts/resumes a battle.
  campaign_cmd(cmdJson) {
    const c = JSON.parse(cmdJson), ctl = this.campaign_controller();
    let spec = null;
    switch (c.op) {
      case "select": ctl.selectNode(c.id); break;
      case "action": spec = ctl.action(c.action); break;
      case "claim": ctl.claim(c.index); break;
      case "buy": ctl.buy(c.index); break;
      case "move": ctl.move(c.key, c.zone); break;
      case "relic_claim": ctl.relicClaim(c.id); break;
      case "relic_buy": ctl.relicBuy(c.id); break;
      case "relic_detail": ctl.relicDetail(c.id); break;
      case "battle_finish": ctl.finishBattle(!!c.win, c.hp, c.report || null); break;
      case "achievement_next": ctl.achievementNext(); break;
      case "fragment_edit": ctl.fragmentEdit(); break;
      case "burn_edit": ctl.burnEdit(); break;
      case "burn_step": ctl.burnStep(c.key, c.delta); break;
      case "burn_preview": ctl.burnPreview(); break;
      case "burn_cancel": ctl.burnCancel(); break;
      case "skip_camp": ctl.skipCamp(); break;
      case "mark_route": ctl.markRoute(c.id); break;
      case "reroll_pack": ctl.rerollPack(c.index); break;
      case "retreat": ctl.retreat(); break;
      case "chapter_choice": ctl.chapterChoice(c.id); break;
      case "chapter_skip": ctl.chapterSkip(); break;
      case "convoy": ctl.convoy(); break;
      case "route_choice": ctl.routeChoice(c.selected, c.deck, c.collection, c.trimmed); break;
      case "echo_menu": ctl.echoMenu(); break;
      case "echo_open": ctl.echoScene(c.id); break;
      case "echo_choose": ctl.echoChoose(c.id, c.index); break;
      case "debug_chapter_two": ctl.debugChapterTwo(); break;
      case "debug_advance": ctl.debugAdvanceTo(c.kind); break;
    }
    return spec ? JSON.stringify(spec) : "";
  }

  // ---------- Diagnostics ----------
  campaign_test() {
    const t = Date.now();
    const rows = require("../tools/campaign-test").run(n => n === "campaign" ? this.campaign : require("../bridge/campaign_controller"));
    return JSON.stringify({ ms: Date.now() - t, rows });
  }
  tutorial_test() {
    const t = Date.now();
    const rows = require("../tools/tutorial-test").run(n => n === "controller" ? { BattleController } : n === "tutorial" ? this.json("res://rules/tutorial.json") :
      n === "choice_steps" ? require("../rules/choice_steps") : n.startsWith("effect_names") ? this.effect_names(n.slice(-2)) : this.battle(n.slice(7)));
    return JSON.stringify({ ms: Date.now() - t, rows });
  }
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

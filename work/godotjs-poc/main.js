const godot = require("godot");
class Main extends godot.Node {
  _ready() {
    let out;
    try {
      const t0 = Date.now();
      const api = require("engine");
      const { runAll } = require("scenario");
      const t1 = Date.now();
      const results = runAll(api);
      out = JSON.stringify({ ok: true, loadMs: t1 - t0, runMs: Date.now() - t1, results });
    } catch (e) {
      out = JSON.stringify({ ok: false, error: String(e && e.stack || e) });
    }
    const f = godot.FileAccess.open("user://godot-result.json", godot.FileAccess.ModeFlags.WRITE);
    f.store_string(out);
    f.close();
    console.log("POC DONE " + godot.ProjectSettings.globalize_path("user://godot-result.json") + " " + out.slice(0, 60));
    this.get_tree().quit();
  }
}
exports.default = Main;

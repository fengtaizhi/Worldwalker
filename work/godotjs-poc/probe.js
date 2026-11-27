const godot = require("godot");
class RulesProbe extends godot.Node {
  _ready() {}
  echo(n) { return n * 2; }
  make_dict() { return { name: "轨钟守望", atk: 2, tags: ["orbit", "unit"], nested: { hp: 5 } }; }
  make_json() { return JSON.stringify({ name: "坠星", list: [1, 2, 3] }); }
  take(text) { const o = JSON.parse(text); return "got " + o.c + " " + o.b.length; }
}
exports.default = RulesProbe;


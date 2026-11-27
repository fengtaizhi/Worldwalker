class_name FxLayer
extends Control
# Combat presentation from reference/ui-combat-fx.js. Consumes hit receipts and feedback events only;
# never touches the rules. Attack lunge (last 0.20s of the windup), impact ring + sparks + floating
# "−N" (heavy at ≥5), counter-damage number, and a short duel-mat shake.

var screen: Node          # battle_screen: provides anchor(owner, id) and slot_data(owner, id)
var sfx: Sfx
var motion := true
var clock := 0.0
var sprites := {}         # id -> {view, source, target, a, b, hit}
var impacts: Array = []   # {pos, born, power, seed}
var seen := {}
var feedback_cursor := -1
var prompt_state := false
var previous_running = null
var shake := Vector2.ZERO
var hidden_nodes: Array = []

var canvas: Control       # impacts and numbers: above the lunging card copies (canvas z-index 2 in the page)

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	canvas = Control.new()
	canvas.mouse_filter = Control.MOUSE_FILTER_IGNORE
	canvas.z_index = 1
	add_child(canvas)
	canvas.draw.connect(_draw_impacts)
	resized.connect(func(): canvas.size = size)

func reset() -> void:
	for s in sprites.values():
		s.view.queue_free()
	sprites.clear()
	impacts.clear()
	seen.clear()
	feedback_cursor = -1
	previous_running = null

func update(fx: Dictionary, delta: float) -> void:
	for n in hidden_nodes:
		if is_instance_valid(n):
			n.self_modulate.a = 1.0
			n.modulate.a = 1.0
	hidden_nodes.clear()
	if fx.running or fx.ended:
		clock += minf(0.1, delta)
	_consume_feedback(fx)
	for hit in fx.hits:
		var id: String = hit.id
		if seen.has(id):
			continue
		seen[id] = true
		var b = screen.anchor(hit.target)
		if b == null:
			continue
		var s = sprites.get(id)
		if motion and s == null:
			s = _sprite(id, hit.source, hit.target)
		if s != null:
			s.b = b
			s.hit = clock
		impacts.append({"pos": b.center, "born": clock, "power": int(hit.damage), "seed": hash(id) % 997})
		if int(hit.counter) > 0:
			var a = screen.anchor(hit.source)
			if a != null:
				impacts.append({"pos": a.center, "born": clock, "power": int(hit.counter), "seed": hash(id + "c") % 997})
	var live_ids := {}
	for hit in fx.hits:
		live_ids[hit.id] = true
	for k in seen.keys():
		if not live_ids.has(k):
			seen.erase(k)
	if motion:
		for e in fx.events:
			if float(e.left) > 0.20:
				continue
			var s = sprites.get(e.id)
			if s == null:
				s = _sprite(e.id, e.source, e.target)
			if s != null:
				var nb = screen.anchor(e.target)
				if nb != null:
					s.b = nb
	var events_by_id := {}
	for e in fx.events:
		events_by_id[e.id] = e
	for id in sprites.keys():
		var s: Dictionary = sprites[id]
		var k := 0.0
		var scale := 1.0
		if s.hit != null:
			var age: float = clock - s.hit
			if age > 0.24:
				s.view.queue_free()
				sprites.erase(id)
				continue
			k = 1.0 - pow(minf(1.0, age / 0.24), 0.65)
			scale = 1.0 + 0.08 * (1.0 - age / 0.24)
		elif events_by_id.has(id):
			var e: Dictionary = events_by_id[id]
			var p := clampf(1.0 - float(e.left) / 0.20, 0.0, 1.0)
			k = -0.055 * sin(p / 0.25 * PI) if p < 0.25 else pow((p - 0.25) / 0.75, 2.0)
			scale = 1.0 + 0.09 * sin(p * PI)
		else:
			s.view.queue_free()
			sprites.erase(id)
			continue
		var a = screen.anchor(s.source)
		if a != null:
			s.a = a
			var live: Control = a.node
			live.modulate.a = 0.0
			hidden_nodes.append(live)
		elif s.hit != null:
			s.view.modulate.a = maxf(0.0, 1.0 - (clock - s.hit) / 0.24)
		var center: Vector2 = s.a.center + (s.b.center - s.a.center) * k
		var v: Control = s.view
		v.pivot_offset = v.size / 2.0
		v.position = center - v.size / 2.0 - global_position
		v.scale = Vector2(scale, scale)
		v.rotation = deg_to_rad(sin(k * PI) * 4.0)
	_update_impacts()
	canvas.queue_redraw()

func _consume_feedback(fx: Dictionary) -> void:
	var seq := int(fx.seq)
	if feedback_cursor < 0 or seq < feedback_cursor:
		feedback_cursor = seq
	var pending := []
	for e in fx.feedback:
		if int(e.id) > feedback_cursor:
			pending.append(e)
	feedback_cursor = seq
	if sfx != null:
		sfx.consume(pending)
	for e in pending:
		if e.type == "damage" and not e.battle and e.target != null:
			var b = screen.anchor(e.target)
			if b != null:
				impacts.append({"pos": b.center, "born": clock, "power": int(e.power), "seed": int(e.id) % 997})
	var prompt: bool = fx.prompt
	if prompt and not prompt_state and sfx != null:
		sfx.event_sound({"type": "prompt"})
	prompt_state = prompt
	if previous_running != null and previous_running != fx.running and not fx.ended and not prompt and sfx != null:
		sfx.event_sound({"type": "resume" if fx.running else "pause"})
	previous_running = fx.running

func _sprite(id: String, source: Dictionary, target: Dictionary):
	var a = screen.anchor(source)
	var b = screen.anchor(target)
	if a == null or b == null or not (a.node is SlotView):
		return null
	var live: SlotView = a.node
	var copy := SlotView.new(live.owner_index, live.slot_index)
	copy.mouse_filter = Control.MOUSE_FILTER_IGNORE
	copy.size = live.size
	add_child(copy)
	copy.set_data(live.data)
	copy._layout()
	var s := {"view": copy, "source": source, "target": target, "a": a, "b": b, "hit": null}
	sprites[id] = s
	return s

func _update_impacts() -> void:
	impacts = impacts.filter(func(i): return clock - i.born < 1.1)
	shake = Vector2.ZERO
	if not motion:
		return
	var amount := 0.0
	for i in impacts:
		var age: float = clock - i.born
		if age < 0.16:
			amount = maxf(amount, (4.0 if i.power >= 5 else 1.4) * (1.0 - age / 0.16))
	if amount > 0.0:
		shake = Vector2(sin(clock * 110.0) * amount, cos(clock * 137.0) * amount * 0.6)

func _draw_impacts() -> void:
	var font := UiKit.sans()
	for i in impacts:
		var age: float = clock - i.born
		var p := age / 0.45
		var heavy: bool = int(i.power) >= 5
		var r := 54.0 if heavy else 30.0
		var pos: Vector2 = i.pos - global_position
		if motion:
			if heavy and age < 0.9:
				var alpha := 0.5 * (1.0 - age / 0.9)
				canvas.draw_set_transform(pos, 0.0, Vector2(1.0, 0.38))
				canvas.draw_circle(Vector2.ZERO, 27.0, Color(0.09, 0.07, 0.055, alpha))
				canvas.draw_arc(Vector2.ZERO, 27.0, 0, TAU, 40, Color(0.612, 0.475, 0.337, alpha), 3.0)
				canvas.draw_set_transform(Vector2.ZERO)
			if p < 1.0:
				canvas.draw_arc(pos, 8.0 + r * p, 0, TAU, 48, Color("ffd59b" if heavy else "fff0cf", (1.0 - p) * 0.8), maxf(0.5, (1.0 - p) * 4.0))
				var count := 12 if heavy else 6
				for n in count:
					var ang: float = n * 2.399 + float(i.seed)
					var reach := (65.0 if heavy else 35.0) * p
					var at := pos + Vector2(cos(ang) * reach, sin(ang) * reach * 0.65 + 18.0 * p * p)
					var col := Color("a58c70") if n % 2 else Color("e2c59b")
					col.a = (1.0 - p) * 0.65
					canvas.draw_circle(at, (5.0 if heavy else 3.0) * (1.0 - p) + 1.0, col)
		var alpha_t := minf(1.0, (1.1 - age) * 3.0)
		var size_px := 32 if heavy else 25
		var text := "−%d" % i.power
		var y := pos.y - 15.0 - (age * 34.0 if motion else 0.0)
		var w := font.get_string_size(text, HORIZONTAL_ALIGNMENT_CENTER, -1, size_px).x
		var at2 := Vector2(pos.x - w / 2.0, y)
		canvas.draw_string_outline(font, at2, text, HORIZONTAL_ALIGNMENT_LEFT, -1, size_px, 4, Color(0.149, 0.078, 0.078, alpha_t))
		canvas.draw_string(font, at2, text, HORIZONTAL_ALIGNMENT_LEFT, -1, size_px, Color("ffd394" if heavy else "fff3dc", alpha_t))

extends Control
# Phase-one battle view: proves the live loop (GDScript UI <-> JS rules) and the basic controls.
# The final battle screen that mirrors the player web edition replaces this in phase two.

const SLOTS := 6
var rules: Node
var cards: Dictionary = {}
var state: Dictionary = {}
var selected_hand := -1
var selected_unit := -1
var ai_vs_ai := false
var perf_frames := 0
var perf_time := 0.0

var top_label: Label
var log_label: Label
var event_label: Label
var hero_buttons: Array[Button] = []
var slot_buttons: Array = [[], []]
var hand_box: HBoxContainer
var choice_box: VBoxContainer
var end_button: Button
var pause_button: Button

func _ready() -> void:
	rules = get_node("/root/Rules")
	ai_vs_ai = "--ai" in OS.get_cmdline_user_args() or "--board-perf" in OS.get_cmdline_user_args()
	cards = JSON.parse_string(rules.cards_json())
	_build()
	rules.start_practice(ai_vs_ai)
	_refresh()

func _build() -> void:
	var bg := ColorRect.new()
	bg.color = Color("101916")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	var root := VBoxContainer.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.add_theme_constant_override("separation", 8)
	add_child(root)
	var bar := HBoxContainer.new()
	root.add_child(bar)
	top_label = Label.new()
	top_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bar.add_child(top_label)
	pause_button = Button.new()
	pause_button.text = "战术暂停"
	pause_button.pressed.connect(func(): rules.set_running(not state.get("running", false)))
	bar.add_child(pause_button)
	end_button = Button.new()
	end_button.text = "结束我的回合"
	end_button.pressed.connect(func(): rules.end_turn())
	bar.add_child(end_button)
	for o in [1, 0]:
		var row := HBoxContainer.new()
		row.custom_minimum_size.y = 150
		row.add_theme_constant_override("separation", 8)
		root.add_child(row)
		var hero := Button.new()
		hero.custom_minimum_size = Vector2(140, 140)
		hero.pressed.connect(_on_hero.bind(o))
		hero_buttons.append(hero)
		row.add_child(hero)
		for i in SLOTS:
			var b := Button.new()
			b.custom_minimum_size = Vector2(150, 140)
			b.clip_text = true
			b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			b.pressed.connect(_on_slot.bind(o, i))
			slot_buttons[o].append(b)
			row.add_child(b)
		if o == 1:
			event_label = Label.new()
			root.add_child(event_label)
	hero_buttons.reverse()  # index 0 = player, 1 = enemy
	hand_box = HBoxContainer.new()
	hand_box.custom_minimum_size.y = 90
	hand_box.add_theme_constant_override("separation", 6)
	root.add_child(hand_box)
	choice_box = VBoxContainer.new()
	root.add_child(choice_box)
	log_label = Label.new()
	log_label.modulate = Color(0.8, 0.8, 0.75)
	root.add_child(log_label)

func _process(delta: float) -> void:
	var t := Time.get_ticks_usec()
	rules.step(delta)
	_refresh()
	if "--shot" in OS.get_cmdline_user_args() and state.get("now", 0.0) > 14.0 and perf_frames >= 0:
		perf_frames = -1
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("user://battle_view.png")
		print("SHOT ", ProjectSettings.globalize_path("user://battle_view.png"))
		get_tree().quit()
	if "--board-perf" in OS.get_cmdline_user_args():
		perf_frames += 1
		perf_time += (Time.get_ticks_usec() - t) / 1000.0
		rules.step(0.0)
		if state.get("ended", false) or perf_frames >= 1800:
			print("BOARD PERF frames=%d avg_ms=%.3f ended=%s result=%s now=%.1f" % [perf_frames, perf_time / perf_frames, state.ended, state.result, state.now])
			get_tree().quit()

func _card_name(key: String) -> String:
	return cards.get(key, {}).get("short", key)

func _refresh() -> void:
	state = JSON.parse_string(rules.state_json())
	if state == null:
		return
	var me: Dictionary = state.players[0]
	var foe: Dictionary = state.players[1]
	var who := "我方行动" if int(state.active) == 0 else "对手行动"
	top_label.text = "第 %d 回合 · %s · 剩余 %.1fs · 本场 %.0fs%s" % [state.turn, who, state.turnLeft, state.now,
		"" if state.running else " · 战术暂停"]
	if state.ended:
		top_label.text = "对局结束：" + str(state.result)
	pause_button.text = "执行计划并继续" if not state.running else "战术暂停"
	for o in [0, 1]:
		var p: Dictionary = state.players[o]
		hero_buttons[o].text = "%s\n生命 %d/%d\n卡组 %d · 墓地 %d" % ["我方" if o == 0 else "对手", p.hp, p.maxHp, p.deck, p.grave]
		for i in SLOTS:
			var u = p.board[i]
			var b: Button = slot_buttons[o][i]
			if u == null:
				b.text = "ZONE %d" % (i + 1)
				b.modulate = Color(0.55, 0.55, 0.5)
				continue
			b.modulate = Color(1, 1, 1) if int(u.id) != selected_unit else Color(1, 0.85, 0.4)
			var line := _card_name(u.key)
			var status := ""
			if u.state == "deploying":
				status = ("⚠ 将除外 · " if u.banishRisk else "部署 ") + "%.1fs" % u.remaining
			elif u.duration != null:
				status = "持续剩余 %.1fs" % u.duration
			elif u.state == "resolving":
				status = "效果结算中"
			if u.pulse != null:
				status += " · 巡轨 %.1fs" % u.pulse
			if u.kind == "unit":
				line += "\n⚔%d ♥%d" % [u.atk, u.hp]
			b.text = line + "\n" + status
	var targets := []
	for e in state.events:
		targets.append("%s→%s %.1fs" % [_card_name(_key_of(e.source)), "角色" if e.target.id is String else _card_name(_key_of(e.target)), e.left])
	event_label.text = "攻击预告：" + (" · ".join(targets) if targets else "无")
	for c in hand_box.get_children():
		c.queue_free()
	for h in me.hand:
		var b := Button.new()
		b.custom_minimum_size = Vector2(110, 80)
		var d: Dictionary = cards.get(h.key, {})
		b.text = "%s\n%ds" % [d.get("short", h.key), int(d.get("deploy", 0))]
		if int(h.id) == selected_hand:
			b.modulate = Color(1, 0.85, 0.4)
		b.pressed.connect(func(): selected_hand = int(h.id); selected_unit = -1)
		hand_box.add_child(b)
	for c in choice_box.get_children():
		c.queue_free()
	for ch in state.choices:
		var row := HBoxContainer.new()
		var l := Label.new()
		l.text = _card_name(ch.key) + "："
		row.add_child(l)
		for opt in ch.options:
			var ob := Button.new()
			ob.text = str(opt.label)
			ob.pressed.connect(func(): rules.choose(int(ch.id), opt.value))
			row.add_child(ob)
		var sk := Button.new()
		sk.text = "放弃"
		sk.pressed.connect(func(): rules.skip(int(ch.id)))
		row.add_child(sk)
		choice_box.add_child(row)
	log_label.text = "\n".join(state.log)

func _key_of(ref: Dictionary) -> String:
	for u in state.players[int(ref.owner)].board:
		if u != null and str(u.id) == str(ref.id):
			return u.key
	return "?"

func _on_slot(o: int, i: int) -> void:
	var u = state.players[o].board[i]
	if o == 0:
		if u == null and selected_hand >= 0:
			rules.play(selected_hand, i)
			selected_hand = -1
		elif u != null and u.kind == "unit":
			selected_unit = int(u.id)
			selected_hand = -1
	elif u != null and selected_unit >= 0:
		rules.attack(selected_unit, 1, int(u.id))
		selected_unit = -1

func _on_hero(o: int) -> void:
	if o == 1 and selected_unit >= 0:
		rules.attack(selected_unit, 1, "hero")
		selected_unit = -1

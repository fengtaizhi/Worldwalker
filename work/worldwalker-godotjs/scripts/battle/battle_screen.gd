extends Control
# Battle screen — mobile layout of the player web edition (work/player/mobile-battle.css),
# driven by bridge/battle_controller.js through the Rules autoload.
# Layout (CSS px at the 844×390 reference): matchbar 32, turnbar 20, duel mat (flex), command bar 16,
# hand head 14, hand 110.

const SLOTS := 6
const MATCHBAR_H := 32.0
const TURNBAR_H := 20.0
const COMMAND_H := 16.0
const HANDHEAD_H := 14.0
const HAND_H := 110.0
const PAD_X := 6.0

signal battle_finished(win: bool, hp: int, report: Dictionary)

# Set by the campaign screen before the node enters the tree; empty means a practice battle.
var campaign_spec := ""
var rules: Node
var view: Dictionary = {}
var shot_mode := false

# chrome
var bg: Box
var state_label: Label
var clock_label: Label
var pause_btn: Button
var relic_btn: Button
var end_btn: Button
var gear_btn: Button
var turn_label: Label
var progress_bg: ColorRect
var progress_fill: ColorRect
var mat: Box
var timeline: Label
var notice_label: Label
var cancel_btn: Button
var hand_title: Label
var hand_hint: Label
var hand_scroll: ScrollContainer
var hand_box: HBoxContainer
var hand_key := ""
var heroes: Array = []
var slots: Array = [[], []]
var side_rects: Array = [Rect2(), Rect2()]
# drawer, dialogs, overlays
var drawer: Box
var drawer_list: VBoxContainer
var drawer_key := ""
var dialog_layer: Control
var dialog_key := ""
var ghost: Label
var result_layer: Control
var arena: Control        # duel mat, heroes, slots and timeline: shaken together on impacts
var fx: FxLayer
var sfx: Sfx
var frame_delta := 0.0
var finished_sound := false

# pointer state (mobile-battle.js: horizontal swipe browses, vertical drag plays, tap selects)
var press: Dictionary = {}

# player shell: settings, tutorial
var prefs: Node
var settings: SettingsDialog
var was_running := false
var tutorial_mode := false
var tut_panel: Box
var tut_title: Label
var tut_body: Label
var tut_next: Button
var tut_h := 0.0
var focus_layer: Control
var focus_rects: Array = []
var leaving := false

func _ready() -> void:
	theme = UiKit.theme()
	rules = get_node("/root/Rules")
	prefs = get_node("/root/Prefs")
	shot_mode = "--shot" in OS.get_cmdline_user_args()
	# The title screen's Start opens the tutorial until it has been completed once.
	tutorial_mode = prefs.launch == "tutorial" or "--tutorial-test" in OS.get_cmdline_user_args()
	prefs.launch = ""
	_build()
	_build_shell()
	prefs.changed.connect(_apply_prefs)
	_apply_prefs()
	if tutorial_mode:
		rules.battle_start_tutorial()
	elif campaign_spec != "":
		rules.battle_start(campaign_spec)
	else:
		rules.battle_start_practice(int(Time.get_unix_time_from_system()) if not shot_mode else 42)
	resized.connect(_layout)
	_layout()
	_refresh()
	if "--input-test" in OS.get_cmdline_user_args():
		run_input_test()
	if "--fx-test" in OS.get_cmdline_user_args():
		run_fx_test()
	if "--tutorial-test" in OS.get_cmdline_user_args():
		run_tutorial_test()

# ---------------------------------------------------------------- player shell
# Gear → settings (pauses the match like PlayerView.pause, resumes on close); tutorial panel (#tutorialPanel,
# placed after .turnbar on touch screens) and the .tutorial-focus outlines.
func _build_shell() -> void:
	gear_btn.pressed.connect(_open_settings)
	settings = SettingsDialog.new()
	settings.closed.connect(func(): rules.battle_cmd(JSON.stringify({"op": "view_resume", "was": was_running})))
	settings.home_requested.connect(func(): _leave("res://scenes/menu_screen.tscn"))
	add_child(settings)
	# #tutorialPanel: linear-gradient(160deg,#253c3c,#131e29), border #e6c186
	tut_panel = Box.new(Color("253c3c"), Color("131e29"), 160.0, 4.0)
	tut_panel.border(Color("e6c186"), 1.0)
	tut_panel.mouse_filter = Control.MOUSE_FILTER_STOP
	tut_panel.clip_contents = true
	tut_panel.visible = false
	add_child(tut_panel)
	tut_title = UiKit.label("", 12, Color("f3e7c8"))
	tut_title.mouse_filter = Control.MOUSE_FILTER_STOP
	tut_title.gui_input.connect(func(e):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			_cmd({"op": "tutorial_toggle"}))
	tut_panel.add_child(tut_title)
	tut_body = UiKit.label("", 11, Color("dfe6dc"))
	tut_body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	tut_panel.add_child(tut_body)
	tut_next = UiKit.primary(UiKit.button("", 11))
	tut_next.pressed.connect(func(): _cmd({"op": "tutorial_next"}))
	tut_panel.add_child(tut_next)
	tut_h = 44.0 if tutorial_mode else 0.0
	focus_layer = Control.new()
	focus_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	focus_layer.z_index = 1
	focus_layer.draw.connect(_draw_focus)
	add_child(focus_layer)
	tut_panel.z_index = 2
	if tutorial_mode:
		relic_btn.visible = false

func _apply_prefs() -> void:
	sfx.enabled = prefs.sound
	sfx.volume = prefs.volume
	fx.motion = prefs.motion

func _open_settings() -> void:
	was_running = rules.battle_cmd(JSON.stringify({"op": "view_pause"})) == "1"
	settings.open()

func _leave(scene: String) -> void:
	if leaving:
		return
	leaving = true
	get_tree().change_scene_to_file.call_deferred(scene)

func _layout_tutorial() -> void:
	if not tutorial_mode:
		return
	var t = view.get("tutorial")
	tut_panel.visible = t != null
	if t == null:
		return
	var w := size.x - 2 * PAD_X
	var bw: float = minf(150.0, tut_next.get_combined_minimum_size().x) if tut_next.visible else 0.0
	var gap: float = bw + 8.0 if bw > 0.0 else 0.0
	var text_w: float = w - 14.0 - gap
	tut_title.position = Vector2(7, 4)
	tut_title.size = Vector2(text_w, 15)
	tut_body.position = Vector2(7, 20)
	tut_body.size = Vector2(text_w, 0)
	tut_body.add_theme_font_size_override("font_size", 12 if t.expanded else 11)
	var body_h := tut_body.get_combined_minimum_size().y
	if t.expanded:
		# #tutorialPanel.expanded: absolute, top 52px, max-height calc(100dvh - 180px)
		tut_panel.position = Vector2(0, 52)
		tut_panel.size = Vector2(size.x, minf(body_h + 28, size.y - 180))
		tut_body.size = Vector2(size.x - 14.0 - gap, body_h)
	else:
		tut_panel.position = Vector2(PAD_X, MATCHBAR_H + TURNBAR_H)
		tut_panel.size = Vector2(w, tut_h - 3)
	if tut_next.visible:
		tut_next.size = Vector2(bw, 32)
		tut_next.position = Vector2(tut_panel.size.x - bw - 7, (minf(tut_panel.size.y, tut_h - 3) - 32) / 2.0)

func _refresh_tutorial() -> void:
	# exitTutorial() clears the tutorial itself, so check how it ended before anything else:
	# the last step's "进入战役" enters the campaign, leaving early returns to the title screen.
	if view.get("tutorialDone") != null:
		if view.tutorialDone == "finished":
			if not leaving:
				prefs.finish_tutorial()
			_leave("res://scenes/campaign_screen.tscn")
		else:
			_leave("res://scenes/menu_screen.tscn")
	var t = view.get("tutorial")
	if t == null:
		focus_rects = []
		focus_layer.queue_redraw()
		return
	tut_title.text = t.title
	tut_body.text = t.body
	tut_next.visible = t.next != null
	if t.next != null:
		tut_next.text = t.next
	_layout_tutorial()
	# .tutorial-focus targets
	var rects := []
	var f: Dictionary = t.focus
	if f.pause:
		rects.append(pause_btn.get_global_rect())
	if f.turnInfo:
		rects.append(Rect2(turn_label.global_position, Vector2(turn_label.get_minimum_size().x, 16)))
	if f.hand != null:
		for c in hand_box.get_children():
			if c is HandCard and c.data.get("key", "") == f.hand:
				rects.append(c.get_global_rect())
	if f.board0:
		var r: Rect2 = slots[0][0].get_global_rect()
		for s in slots[0]:
			r = r.merge(s.get_global_rect())
		rects.append(r.grow(2))
	for id in f.units:
		for o in 2:
			for s in slots[o]:
				if s.data.get("id") != null and int(s.data.id) == int(id):
					rects.append(s.get_global_rect())
	if f.hero1:
		rects.append(heroes[1].get_global_rect())
	focus_rects = rects
	focus_layer.queue_redraw()

# .tutorial-focus{outline:2px solid #ffda86;outline-offset:3px;box-shadow:0 0 14px #d7b56d66}
func _draw_focus() -> void:
	var inv := focus_layer.get_global_transform().affine_inverse()
	for g in focus_rects:
		var r: Rect2 = inv * (g as Rect2)
		for i in 4:
			focus_layer.draw_rect(r.grow(3 + 2 + i * 2.5), Color(0.843, 0.71, 0.427, 0.1 - i * 0.02), false, 2.5)
		focus_layer.draw_rect(r.grow(4), Color("ffda86"), false, 2.0)

# ---------------------------------------------------------------- build
func _build() -> void:
	bg = Box.new()
	bg.radial(Color("252c2a"), Color("0e1416"), Vector2(0.64, 0.4)).set_radius(0)
	add_child(bg)
	state_label = UiKit.label("", 11, Color("b4c8bd"))
	add_child(state_label)
	clock_label = UiKit.label("00:00", 18, Color("cfb684"), UiKit.serif())
	clock_label.add_theme_constant_override("outline_size", 0)
	add_child(clock_label)
	pause_btn = UiKit.primary(UiKit.button("执行计划并继续"))
	pause_btn.pressed.connect(func(): _cmd({"op": "pause"}))
	add_child(pause_btn)
	relic_btn = UiKit.button("旅程遗物")
	relic_btn.pressed.connect(func(): _cmd({"op": "relic_open"}))
	add_child(relic_btn)
	end_btn = UiKit.primary(UiKit.button("结束我的回合"))
	end_btn.pressed.connect(func(): _cmd({"op": "end_turn"}))
	add_child(end_btn)
	gear_btn = UiKit.button("⚙", 16)
	add_child(gear_btn)
	turn_label = UiKit.label("", 10, Color("c3bda7"))
	add_child(turn_label)
	progress_bg = ColorRect.new()
	progress_bg.color = Color(0.251, 0.322, 0.294, 0.33)
	add_child(progress_bg)
	progress_fill = ColorRect.new()
	progress_fill.color = Color("b9b583")
	add_child(progress_fill)
	# .duelmat — everything inside moves with the impact shake
	arena = Control.new()
	arena.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(arena)
	mat = Box.new()
	mat.radial(Color(0.306, 0.376, 0.325, 0.24), Color(0.039, 0.075, 0.114, 0.87), Vector2(0.55, 0.5))
	mat.set_radius(10.0).border(Color(0.51, 0.463, 0.357, 0.5), 1.0).inner(Color(0.553, 0.569, 0.475, 0.2), 7.0, 6.0)
	arena.add_child(mat)
	for o in [1, 0]:
		var hero := HeroView.new(o)
		hero.pointer.connect(_on_pointer)
		arena.add_child(hero)
		heroes.append(hero)
		for i in SLOTS:
			var s := SlotView.new(o, i)
			s.pointer.connect(_on_pointer)
			arena.add_child(s)
			slots[o].append(s)
	heroes.reverse()  # heroes[0] = friendly, heroes[1] = enemy
	timeline = UiKit.label("", 9, TEXT_TIMELINE)
	timeline.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	timeline.clip_text = true
	arena.add_child(timeline)
	notice_label = UiKit.label("", 11, Color("b6bda9"))
	notice_label.clip_text = true
	notice_label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	add_child(notice_label)
	cancel_btn = UiKit.plain(UiKit.button("取消选择 · Esc", 9))
	cancel_btn.add_theme_color_override("font_color", Color("8a9c9a"))
	cancel_btn.pressed.connect(func(): _cmd({"op": "cancel"}))
	add_child(cancel_btn)
	hand_title = UiKit.label("我方手牌", 10, Color("b7ac8e"))
	add_child(hand_title)
	hand_hint = UiKit.label("滑动浏览 · 上拖出牌 · 再点查看效果", 10, Color("b8cbbd"))
	hand_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	add_child(hand_hint)
	hand_scroll = ScrollContainer.new()
	hand_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	hand_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	add_child(hand_scroll)
	var center := CenterContainer.new()
	center.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	center.size_flags_vertical = Control.SIZE_EXPAND_FILL
	hand_scroll.add_child(center)
	hand_box = HBoxContainer.new()
	hand_box.add_theme_constant_override("separation", 4)
	center.add_child(hand_box)
	# combat feedback layer and synthesised sounds (ui-combat-fx.js)
	sfx = Sfx.new()
	add_child(sfx)
	fx = FxLayer.new()
	fx.screen = self
	fx.sfx = sfx
	add_child(fx)
	# inspector drawer (.inspector in body.mobile-inspecting)
	drawer = Box.new(Color("142024"))
	drawer.set_radius(8.0).border(Color("bca572"), 1.0)
	drawer.mouse_filter = Control.MOUSE_FILTER_STOP
	drawer.visible = false
	add_child(drawer)
	var drawer_scroll := ScrollContainer.new()
	drawer_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	drawer_scroll.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 12)
	drawer.add_child(drawer_scroll)
	drawer_list = VBoxContainer.new()
	drawer_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	drawer_list.add_theme_constant_override("separation", 8)
	drawer_scroll.add_child(drawer_list)
	# #visualPicker
	picker_panel = Box.new(Color(0.078, 0.114, 0.149, 0.98), Color(0.031, 0.063, 0.098, 0.98), 145.0, 12.0)
	picker_panel.border(Color("9d8759"), 1.0)
	picker_panel.mouse_filter = Control.MOUSE_FILTER_STOP
	picker_panel.visible = false
	add_child(picker_panel)
	dialog_layer = Control.new()
	dialog_layer.visible = false
	dialog_layer.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(dialog_layer)
	ghost = UiKit.label("", 13, Color("fff1cc"))
	ghost.add_theme_stylebox_override("normal", UiKit.box(Color("263c39"), Color("e4c981"), 6, 2, Vector2(12, 8)))
	ghost.visible = false
	add_child(ghost)
	result_layer = Control.new()
	result_layer.visible = false
	add_child(result_layer)
	# Modal surfaces sit above the combat layer (its impact canvas uses z_index 1), like <dialog> in the page.
	for n in [drawer, picker_panel, dialog_layer, ghost, result_layer]:
		n.z_index = 2

const TEXT_TIMELINE := Color("d8d2bf")

# ---------------------------------------------------------------- layout
func _layout() -> void:
	var w := size.x
	var h := size.y
	bg.size = size
	arena.size = size
	fx.size = size
	# matchbar
	state_label.position = Vector2(PAD_X, 8)
	state_label.size = Vector2(240, 16)
	gear_btn.size = Vector2(30, 30)
	gear_btn.position = Vector2(w - 34, 3)
	var x := w - 38 - PAD_X
	for b in [end_btn, relic_btn, pause_btn]:
		var bw := maxf(b.get_minimum_size().x, 0.0)
		b.size = Vector2(bw, 30)
		x -= bw
		b.position = Vector2(x, 1)
		x -= 5
	var cw := clock_label.get_minimum_size().x
	clock_label.position = Vector2(x - cw, 4)
	# turnbar
	turn_label.position = Vector2(PAD_X, MATCHBAR_H + 1)
	turn_label.size = Vector2(w - 2 * PAD_X, 16)
	progress_bg.position = Vector2(PAD_X, MATCHBAR_H + TURNBAR_H - 2)
	progress_bg.size = Vector2(w - 2 * PAD_X, 2)
	progress_fill.position = progress_bg.position
	progress_fill.size.y = 2
	# duel mat
	var mat_top := MATCHBAR_H + TURNBAR_H + tut_h
	var mat_h := h - mat_top - COMMAND_H - HANDHEAD_H - HAND_H
	focus_layer.size = size
	mat.position = Vector2(PAD_X, mat_top)
	mat.size = Vector2(w - 2 * PAD_X, mat_h)
	var inner_top := mat_top + 4
	var row_h := (mat_h - 8 - 14) / 2.0
	var board_left := PAD_X + 6 + 58
	var board_w := w - 2 * PAD_X - 12 - 58
	# sizeSlots(): min(100, (mat height − 24)/2, (board width − 5·gaps)/slots), at least 30
	var slot_size := floorf(maxf(30.0, minf(100.0, minf((mat_h - 24) / 2.0, (board_w - (SLOTS - 1) * 5) / SLOTS))))
	var grid_w := slot_size * SLOTS + 5 * (SLOTS - 1)
	for row in 2:
		var o := 1 if row == 0 else 0
		var top := inner_top + (row_h + 14) * row
		side_rects[o] = Rect2(PAD_X, top, w - 2 * PAD_X, row_h)
		var hero: HeroView = heroes[o]
		hero.size = Vector2(48, 48)
		hero.position = Vector2(PAD_X + 6 + 2, top + (row_h - 48) / 2.0)
		var gx := board_left + (board_w - grid_w) / 2.0
		for i in SLOTS:
			var s: SlotView = slots[o][i]
			s.size = Vector2(slot_size, slot_size)
			s.position = Vector2(gx + i * (slot_size + 5), top + (row_h - slot_size) / 2.0)
	timeline.position = Vector2(PAD_X + 4, inner_top + row_h)
	timeline.size = Vector2(w - 2 * PAD_X - 8, 14)
	# command bar, hand head, hand
	var cmd_top := mat_top + mat_h
	notice_label.position = Vector2(PAD_X, cmd_top)
	notice_label.size = Vector2(w - 2 * PAD_X - 90, COMMAND_H)
	cancel_btn.size = Vector2(86, COMMAND_H)
	cancel_btn.position = Vector2(w - PAD_X - 86, cmd_top)
	hand_title.position = Vector2(PAD_X, cmd_top + COMMAND_H)
	hand_hint.position = Vector2(w * 0.4, cmd_top + COMMAND_H)
	hand_hint.size = Vector2(w * 0.6 - PAD_X, HANDHEAD_H)
	hand_scroll.position = Vector2(PAD_X + 4, h - HAND_H + 5)
	hand_scroll.size = Vector2(w - 2 * PAD_X - 8, HAND_H - 8)
	# drawer: left 6, top 38, bottom 116, width min(310, 65vw)
	drawer.position = Vector2(6, 38)
	drawer.size = Vector2(minf(310, w * 0.65), h - 38 - 116)
	dialog_layer.size = size
	result_layer.size = size
	_layout_dialog()

# ---------------------------------------------------------------- frame
func _process(delta: float) -> void:
	frame_delta = delta
	rules.battle_frame(delta)
	_refresh()
	if shot_mode:
		_shot_script()

func _refresh() -> void:
	var parsed = JSON.parse_string(rules.battle_view())
	if parsed == null:
		return
	view = parsed
	state_label.text = view.state
	clock_label.text = view.clock
	pause_btn.text = view.pause
	pause_btn.disabled = view.pauseDisabled
	relic_btn.text = view.relics.button
	end_btn.text = view.endTurn
	end_btn.disabled = view.endTurnDisabled
	turn_label.text = view.turnInfo
	progress_fill.size.x = progress_bg.size.x * float(view.roundProgress)
	var picker = view.get("picker")
	for o in 2:
		heroes[o].set_data(view.heroes[o])
		for i in SLOTS:
			var b: Dictionary = view.boards[o][i]
			slots[o][i].set_data(b)
			var state := ""
			if picker != null and b.get("id") != null:
				var id := int(b.id)
				state = "eligible" if picker.eligible.has(float(id)) or picker.eligible.has(id) else "picked" if picker.picked.has(float(id)) or picker.picked.has(id) else "dim"
			slots[o][i].set_pick(state)
	if view.telegraphs.is_empty():
		timeline.text = ""
	else:
		var parts := []
		for t in view.telegraphs:
			parts.append("%s %s" % [t.text, t.time])
		timeline.text = "  ·  ".join(parts)
	notice_label.text = view.notice
	hand_title.text = view.handTitle
	cancel_btn.text = view.chrome.cancel
	hand_hint.text = view.chrome.handHint
	_refresh_hand()
	_refresh_tutorial()
	_refresh_picker()
	_refresh_drawer()
	_refresh_dialog()
	_refresh_result()
	_layout_top_buttons()
	fx.update(view.fx, frame_delta)
	frame_delta = 0.0
	arena.position = fx.shake
	if view.ended and not finished_sound:
		finished_sound = true
		sfx.event_sound({"type": "finish", "win": view.fx.win})

# Screen anchor for an engine ref {owner, id}: centre of the hero badge or of the slot holding that card.
func anchor(ref) -> Variant:
	if ref == null:
		return null
	var o := int(ref.owner)
	if str(ref.id) == "hero":
		var hv: Control = heroes[o]
		return {"center": hv.get_global_rect().get_center(), "node": hv}
	for s in slots[o]:
		if s.data.get("id") != null and int(s.data.id) == int(ref.id):
			return {"center": s.get_global_rect().get_center(), "node": s}
	return null

func _layout_top_buttons() -> void:
	# Button texts change (e.g. 战术暂停 ↔ 执行计划并继续); keep the right-aligned row tidy.
	var x := size.x - 38 - PAD_X
	for b in [end_btn, relic_btn, pause_btn]:
		var bw: float = b.get_minimum_size().x
		b.size = Vector2(bw, 30)
		x -= bw
		b.position = Vector2(x, 1)
		x -= 5
	clock_label.position = Vector2(x - clock_label.get_minimum_size().x, 4)

func _refresh_hand() -> void:
	var ids := []
	for h in view.hand:
		ids.append("%s%s" % [h.id, "*" if h.selected else ""])
	var key := ",".join(ids)
	if key != hand_key and press.get("axis", "") != "play":
		hand_key = key
		for c in hand_box.get_children():
			c.queue_free()
		for h in view.hand:
			var card := HandCard.new(h)
			card.pointer.connect(_on_pointer)
			hand_box.add_child(card)
	for c in hand_box.get_children():
		if c is HandCard:
			c.set_waiting(view.handWaiting)

# ---------------------------------------------------------------- input
func _on_pointer(source: Control, event: InputEvent) -> void:
	# Widgets only report the press; motion and release are tracked globally in _input, because the
	# pressed widget may be rebuilt while dragging (e.g. the hand re-renders on selection).
	if event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_LEFT:
			press = {"source": source, "el": source.element(), "start": event.global_position, "axis": "", "left": hand_scroll.scroll_horizontal}
			accept_event()
		elif event.button_index == MOUSE_BUTTON_RIGHT:
			_cmd({"op": "cancel"})

func _input(event: InputEvent) -> void:
	if press.is_empty():
		return
	if event is InputEventMouseMotion:
		_move(event.position)
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and not event.pressed:
		_release(event.position)
		get_viewport().set_input_as_handled()

func _to_view(window_pos: Vector2) -> Vector2:
	return get_viewport().get_final_transform().affine_inverse() * window_pos
func _move(pos: Vector2) -> void:
	var d: Vector2 = pos - press.start
	var el: Dictionary = press.el
	var own := el.has("hand") or (el.has("unit") and int(el.owner) == 0)
	if press.axis == "" and d.length() > 8.0 and view.get("picker") != null:
		press.axis = "none"
	if press.axis == "" and d.length() > 8.0:
		if el.has("hand") and absf(d.x) > absf(d.y) * 1.25:
			press.axis = "scroll"
		elif own:
			press.axis = "play"  # set before the command so the hand is not rebuilt under the finger
			if _cmd({"op": "drag_start", "el": el}) == "":
				ghost.text = _card_name(el)
				ghost.visible = true
			else:
				press.axis = "none"
		else:
			press.axis = "none"
	if press.axis == "scroll":
		hand_scroll.scroll_horizontal = int(press.left - d.x)
	elif press.axis == "play":
		ghost.reset_size()
		ghost.position = pos - Vector2(ghost.size.x * 0.5, ghost.size.y * 1.3)

func _release(pos: Vector2) -> void:
	var axis: String = press.axis
	if "--input-test" in OS.get_cmdline_user_args():
		print("RELEASE axis=", axis, " pos=", pos, " hit=", _hit(pos))
	var el: Dictionary = press.el
	press = {}
	ghost.visible = false
	if axis == "play":
		var target := _hit(pos)
		var cmd := {"op": "drop", "enemyHalf": side_rects[1].has_point(pos)}
		if not target.is_empty():
			cmd.el = target
		_cmd(cmd)
		hand_key = ""
	elif axis == "":
		_cmd({"op": "tap", "el": el})

func _hit(pos: Vector2) -> Dictionary:
	for o in 2:
		if heroes[o].get_global_rect().has_point(pos):
			return heroes[o].element()
		for s in slots[o]:
			if s.get_global_rect().has_point(pos):
				return s.element()
	return {}

func _card_name(el: Dictionary) -> String:
	if el.has("hand"):
		for h in view.hand:
			if int(h.id) == int(el.hand):
				return h.name
	for b in view.boards[0]:
		if b.get("id") != null and int(b.id) == int(el.get("unit", -1)):
			return b.name
	return ""

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_ESCAPE:
			_cmd({"op": "cancel"})
		elif event.keycode == KEY_SPACE and not dialog_layer.visible:
			_cmd({"op": "pause"})
	elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT and view.get("inspecting", false):
		# Tapping outside cards closes the details, like the page's arena click handler.
		if not drawer.get_global_rect().has_point(event.global_position):
			_cmd({"op": "close_inspector"})

func _cmd(c: Dictionary) -> String:
	var out: String = rules.battle_cmd(JSON.stringify(c))
	_refresh()
	return out

# ---------------------------------------------------------------- inspector drawer
func _refresh_drawer() -> void:
	var open: bool = view.inspecting and not dialog_layer.visible and view.get("picker") == null
	drawer.visible = open
	if not open:
		drawer_key = ""
		return
	var sig := JSON.stringify([view.preview, view.desk, _choice_sig(), view.plan])
	if sig == drawer_key:
		return
	drawer_key = sig
	for c in drawer_list.get_children():
		c.queue_free()
	var close := UiKit.button("×", 16)
	close.size_flags_horizontal = Control.SIZE_SHRINK_END
	close.custom_minimum_size = Vector2(36, 30)
	close.pressed.connect(func(): _cmd({"op": "close_inspector"}))
	drawer_list.add_child(close)
	drawer_list.add_child(_preview_frame(view.preview))
	var full_name := UiKit.label(view.preview.name, 14, Color("cfb684"))
	full_name.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	drawer_list.add_child(full_name)
	for line in view.preview.lines:
		var l := UiKit.label(("【当前可用】" if line.ready else "") + line.text, 13, Color("e9e2c8") if line.ready else Color("d0d6cf"))
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		drawer_list.add_child(l)
	_desk_section()
	_choice_section()
	if view.plan != null:
		_plan_section()

func _choice_sig() -> Array:
	var out := []
	for c in view.choices:
		out.append([c.id, c.options, c.disabled])
	return out

func _preview_frame(p: Dictionary) -> Control:
	var magic: bool = p.kind != "unit"
	var frame := Box.new(Color("20302e") if magic else Color("242b2c"))
	frame.set_radius(6.0).border(Color("738e80") if magic else Color("b39c6c"), 1.0)
	frame.custom_minimum_size = Vector2(0, 150)
	var title := UiKit.label(p.short, 14, Color("e9e0cc"))
	title.position = Vector2(8, 5)
	frame.add_child(title)
	var badge := UiKit.label(p.badge, 10, Color("f5edd4"))
	badge.add_theme_stylebox_override("normal", UiKit.box(Color("72725b"), Color("cbbb85"), 11, 1, Vector2(5, 2)))
	badge.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	badge.position = Vector2(-30, 6)
	frame.add_child(badge)
	var art := CardArt.make(p.key, p.faction)
	art.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	art.offset_left = 7
	art.offset_right = -7
	art.offset_top = 30
	art.offset_bottom = 130
	frame.add_child(art)
	var stats := UiKit.label(p.stats, 10, Color("d9c9a6"))
	stats.position = Vector2(9, 132)
	frame.add_child(stats)
	var time := UiKit.label(p.time, 10, Color("d9c9a6"))
	time.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	time.position = Vector2(-40, 132)
	frame.add_child(time)
	return frame

func _section(title: String) -> VBoxContainer:
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 6)
	var sep := HSeparator.new()
	box.add_child(sep)
	box.add_child(UiKit.label(title, 12, Color("cdbb93")))
	drawer_list.add_child(box)
	return box

func _desk_section() -> void:
	var desk: Dictionary = view.desk
	var box := _section("效果操作台")
	if not desk.handActions.is_empty():
		for a in desk.handActions:
			var hb := UiKit.button(a.label, 12)
			hb.disabled = a.disabled
			hb.alignment = HORIZONTAL_ALIGNMENT_LEFT
			hb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			hb.custom_minimum_size.y = 38
			var hid := int(a.id)
			var hop: String = {"recall": "recall_pick", "recycle": "recycle_pick"}.get(a.get("op", ""), "hand_ability")
			hb.pressed.connect(func(): _cmd({"op": hop, "id": hid}))
			box.add_child(hb)
	var tabs := HFlowContainer.new()
	for t in desk.tabs:
		var tb := UiKit.button(t.name, 10)
		if t.chosen:
			tb.add_theme_color_override("font_color", Color("cfb684"))
		var tid := int(t.id)
		tb.pressed.connect(func(): _cmd({"op": "inspect", "id": tid}))
		tabs.add_child(tb)
	box.add_child(tabs)
	if desk.source == null:
		box.add_child(UiKit.label("部署卡牌后，在这里查看效果；点击上方卡名切换。", 10, Color("81938f")))
		return
	if desk.abilities.is_empty():
		box.add_child(UiKit.label("当前没有满足条件的主动效果。", 10, Color("81938f")))
	for ab in desk.abilities:
		# The player edition hides the target dropdowns; targets are chosen with the visual picker.
		var b := UiKit.button(ab.label, 12)
		b.custom_minimum_size.y = 38
		b.disabled = desk.disabled
		var n := int(ab.n)
		var src := int(desk.source)
		b.pressed.connect(func(): _cmd({"op": "ability_pick", "source": src, "n": n}))
		box.add_child(b)

func _choice_section() -> void:
	var box := _section("可选触发")
	if view.choices.is_empty():
		box.add_child(UiKit.label("没有待选择的登场 / 墓地触发。", 10, Color("81938f")))
		return
	for c in view.choices:
		var row := VBoxContainer.new()
		row.add_child(UiKit.label("%s  %s" % [c.title, c.timer], 11, Color("dccb9d")))
		var buttons := HBoxContainer.new()
		var go := UiKit.button("发动", 12)
		go.disabled = c.disabled
		var cid := int(c.id)
		go.pressed.connect(func(): _cmd({"op": "choice_pick", "id": cid}))
		var no := UiKit.button("放弃", 12)
		no.pressed.connect(func(): _cmd({"op": "skip", "id": cid}))
		buttons.add_child(go)
		buttons.add_child(no)
		row.add_child(buttons)
		box.add_child(row)

func _plan_section() -> void:
	var box := _section("战术暂停")
	var info := UiKit.label("这是预演，尚未真正出牌。双方计时和AI已冻结。按顺序安排部署、攻击与效果，恢复后执行；不会等待卡牌登场或效果结算。可无限次暂停。", 10, Color("c3c9da"))
	info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(info)
	var items: Array = view.plan.list
	if items.is_empty():
		box.add_child(UiKit.label("尚无预操作。拖动手牌到空格；铭文可选中预部署的牌。", 10, Color("c3c9da")))
	for item in items:
		box.add_child(UiKit.label(item, 10, TEXT_TIMELINE))
	var buttons := HFlowContainer.new()
	var undo := UiKit.button("撤销上一步", 10)
	undo.disabled = not view.plan.canUndo
	undo.pressed.connect(func(): _cmd({"op": "plan_undo"}))
	var clear := UiKit.button("清空计划", 10)
	clear.disabled = not view.plan.canUndo
	clear.pressed.connect(func(): _cmd({"op": "plan_clear"}))
	var resume := UiKit.primary(UiKit.button("执行计划并继续", 10))
	resume.pressed.connect(func(): _cmd({"op": "pause"}))
	for b in [undo, clear, resume]:
		b.custom_minimum_size.y = 34
		buttons.add_child(b)
	box.add_child(buttons)

func _options(options: Array) -> OptionButton:
	var picker := OptionButton.new()
	picker.focus_mode = Control.FOCUS_NONE
	picker.fit_to_longest_item = false
	for i in options.size():
		picker.add_item(str(options[i].label))
		picker.set_item_metadata(i, options[i].value)
	if options.size() > 0:
		picker.select(0)
	return picker

# ---------------------------------------------------------------- visual picker (#visualPicker, mobile CSS)
var picker_panel: Box
var picker_key := ""
var picker_tab := ""

func _refresh_picker() -> void:
	var p = view.get("picker")
	picker_panel.visible = p != null
	if p == null:
		picker_key = ""
		picker_tab = ""
		return
	var sig := JSON.stringify(p) + picker_tab
	if sig == picker_key:
		return
	picker_key = sig
	for c in picker_panel.get_children():
		c.queue_free()
	var field_only: bool = p.fieldOnly
	# field-only: full width bar at the bottom (max-height 78); otherwise min(550, 100vw−16) docked bottom-right.
	var w := size.x - 16 if field_only else minf(550.0, size.x - 16)
	var h := 78.0 if field_only else minf(size.y - 42, 236.0)
	picker_panel.size = Vector2(w, h)
	picker_panel.position = Vector2(size.x - 8 - w, size.y - h - (0.0 if field_only else 4.0))
	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 1 if field_only else 5)
	vb.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 8 if not field_only else 5)
	picker_panel.add_child(vb)
	var head := HBoxContainer.new()
	var title := UiKit.label(p.title, 12 if field_only else 14, Color("f1dfb4"))
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.clip_text = true
	head.add_child(title)
	var close := UiKit.plain(UiKit.button("×", 16 if field_only else 21))
	close.custom_minimum_size = Vector2(30, 20 if field_only else 34)
	head.custom_minimum_size.y = 20 if field_only else 30
	close.pressed.connect(func(): _cmd({"op": "picker_cancel"}))
	head.add_child(close)
	vb.add_child(head)
	vb.add_child(UiKit.label(p.hint, 11 if field_only else 12, Color("b8c3ce")))
	if not p.tabs.is_empty():
		var tabs := HBoxContainer.new()
		tabs.add_theme_constant_override("separation", 7)
		if picker_tab == "" or not p.tabs.any(func(x): return x.zone == picker_tab):
			picker_tab = p.tabs[0].zone
		for tab in p.tabs:
			var tb := UiKit.button(tab.label, 12)
			var active: bool = tab.zone == picker_tab
			tb.add_theme_stylebox_override("normal", UiKit.box(Color("b7a06d") if active else Color("182531"), Color("d2be8c") if active else Color("3b4d5c"), 14, 1, Vector2(15, 3)))
			tb.add_theme_color_override("font_color", Color("111b23") if active else Color("c8d3dc"))
			tb.custom_minimum_size.y = 30
			var zone: String = tab.zone
			tb.pressed.connect(func(): picker_tab = zone; picker_key = ""; _refresh_picker())
			tabs.add_child(tb)
		vb.add_child(tabs)
		var tray_scroll := ScrollContainer.new()
		tray_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
		tray_scroll.custom_minimum_size.y = 108
		vb.add_child(tray_scroll)
		var tray := HBoxContainer.new()
		tray.add_theme_constant_override("separation", 8)
		tray_scroll.add_child(tray)
		for tab in p.tabs:
			if tab.zone != picker_tab:
				continue
			for item in tab.items:
				tray.add_child(_picker_item(item))
	var foot := HBoxContainer.new()
	foot.add_theme_constant_override("separation", 12)
	var back := UiKit.button("上一步", 11 if field_only else 12)
	back.disabled = p.backDisabled
	back.custom_minimum_size.y = 20 if field_only else 34
	if field_only:
		back.add_theme_stylebox_override("normal", UiKit.box(Color("232b2d"), Color("62645b"), 3, 1, Vector2(8, 0)))
		back.add_theme_stylebox_override("disabled", UiKit.box(Color(0.137, 0.169, 0.176, 0.38), Color(0.384, 0.392, 0.357, 0.38), 3, 1, Vector2(8, 0)))
	back.pressed.connect(func(): _cmd({"op": "picker_back"}))
	foot.add_child(back)
	foot.add_child(UiKit.label(p.footer, 11, Color("a9b2ba")))
	vb.add_child(foot)

# .vp-card (mobile: 105px wide, art 45px) or .vp-option for effect choices.
func _picker_item(item: Dictionary) -> Control:
	var value: String = item.value
	if not item.has("key"):
		var opt := UiKit.button(item.label, 12)
		opt.custom_minimum_size = Vector2(130, 96)
		opt.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		opt.pressed.connect(func(): _cmd({"op": "picker_choose", "value": value}))
		return opt
	var magic: bool = item.kind != "unit"
	var card := Button.new()
	card.focus_mode = Control.FOCUS_NONE
	card.custom_minimum_size = Vector2(105, 104)
	var base := UiKit.box(Color("4a5550") if magic else Color("564b3c"), Color("8eb9a5") if magic else Color("b9a574"), 7, 1, Vector2(5, 5))
	card.add_theme_stylebox_override("normal", base)
	card.add_theme_stylebox_override("hover", UiKit.box(Color("4a5550") if magic else Color("564b3c"), Color("f9df91"), 7, 2, Vector2(5, 5)))
	card.add_theme_stylebox_override("pressed", UiKit.box(Color("4a5550") if magic else Color("564b3c"), Color("f9df91"), 7, 2, Vector2(5, 5)))
	var name := UiKit.label(item.name, 11, Color("fff3d5"))
	name.position = Vector2(5, 3)
	name.size = Vector2(95, 16)
	name.clip_text = true
	card.add_child(name)
	var art := CardArt.make(item.key, item.faction)
	art.position = Vector2(5, 21)
	art.size = Vector2(95, 45)
	card.add_child(art)
	var stats := UiKit.label(item.stats, 11, Color("fff3d5"))
	stats.position = Vector2(5, 68)
	card.add_child(stats)
	var zone := UiKit.label(item.zone, 10, Color("c6c9c4"))
	zone.position = Vector2(5, 85)
	card.add_child(zone)
	card.pressed.connect(func(): _cmd({"op": "picker_choose", "value": value}))
	return card
# ---------------------------------------------------------------- dialogs (#effectOrderDialog, #triggerDialog)
var dialog_panel: Box
var dialog_scroll: ScrollContainer
var dialog_list: VBoxContainer
var trigger_rows: Array = []
var trigger_error := ""

func _refresh_dialog() -> void:
	var kind := "order" if view.order != null else "trigger" if view.trigger != null else "relic" if view.relics.dialog != null else ""
	dialog_layer.visible = kind != ""
	if kind == "":
		dialog_key = ""
		trigger_error = ""
		return
	var sig := kind + JSON.stringify(view.order if kind == "order" else view.trigger if kind == "trigger" else view.relics.dialog)
	if sig == dialog_key:
		return
	dialog_key = sig
	for c in dialog_layer.get_children():
		c.queue_free()
	var backdrop := ColorRect.new()
	backdrop.color = Color(0.012, 0.039, 0.063, 0.74)
	backdrop.set_anchors_preset(Control.PRESET_FULL_RECT)
	dialog_layer.add_child(backdrop)
	dialog_panel = Box.new(Color("233035"), Color("121c22"), 140.0, 10.0)
	dialog_panel.border(Color("a08d67"), 1.0)
	dialog_panel.mouse_filter = Control.MOUSE_FILTER_STOP
	dialog_layer.add_child(dialog_panel)
	dialog_scroll = ScrollContainer.new()
	dialog_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	dialog_panel.add_child(dialog_scroll)
	dialog_list = VBoxContainer.new()
	dialog_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	dialog_list.add_theme_constant_override("separation", 9)
	dialog_scroll.add_child(dialog_list)
	if kind == "order":
		_build_order(view.order)
	elif kind == "trigger":
		_build_trigger(view.trigger)
	else:
		_build_relics(view.relics.dialog)
	_layout_dialog()

func _layout_dialog() -> void:
	if dialog_panel == null or not is_instance_valid(dialog_panel):
		return
	var w := minf(780.0, size.x * 0.94)
	dialog_panel.size = Vector2(w, size.y - 40)
	dialog_panel.position = Vector2((size.x - w) / 2.0, 20)
	dialog_scroll.position = Vector2(22, 18)
	dialog_scroll.size = dialog_panel.size - Vector2(44, 36)

func _wrap(text: String, px: int, color := UiKit.TEXT) -> Label:
	var l := UiKit.label(text, px, color)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return l

func _row_box() -> Box:
	var row := Box.new(Color("16283d"))
	row.set_radius(7.0).border(Color("597490"), 1.0)
	return row

func _build_order(o: Dictionary) -> void:
	dialog_list.add_child(_wrap("选择发动顺序", 20, Color("e7d3a5")))
	dialog_list.add_child(_wrap(o.owner, 13))
	dialog_list.add_child(_wrap("使用箭头排列发动顺序：上方先发动，下方后发动。结算顺序相反，最后发动的效果先结算。选择期间双方时间与AI冻结。", 13))
	for i in o.rows.size():
		var r: Dictionary = o.rows[i]
		var row := _row_box()
		var hb := HBoxContainer.new()
		hb.add_theme_constant_override("separation", 10)
		hb.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 12)
		row.add_child(hb)
		hb.add_child(UiKit.label(r.chain, 13, Color("e7c68c")))
		var texts := VBoxContainer.new()
		texts.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		texts.add_child(_wrap(r.label, 13))
		texts.add_child(_wrap(r.source, 11, Color("9bb0c6")))
		hb.add_child(texts)
		var up := UiKit.button("↑", 13)
		up.disabled = not r.up
		up.custom_minimum_size = Vector2(32, 36)
		up.pressed.connect(func(): _cmd({"op": "order_move", "index": i, "up": true}))
		var down := UiKit.button("↓", 13)
		down.disabled = not r.down
		down.custom_minimum_size = Vector2(32, 36)
		down.pressed.connect(func(): _cmd({"op": "order_move", "index": i, "up": false}))
		hb.add_child(up)
		hb.add_child(down)
		row.custom_minimum_size.y = 66
		dialog_list.add_child(row)
	dialog_list.add_child(_wrap("实际结算顺序", 15, Color("e7d3a5")))
	var res := Box.new(Color("23342d"))
	res.set_radius(6.0).border(Color("739080"), 1.0)
	res.custom_minimum_size.y = 40
	var rl := _wrap(o.resolution, 13)
	rl.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 12)
	res.add_child(rl)
	dialog_list.add_child(res)
	dialog_list.add_child(_wrap("这里排列已选发动与必发效果；可选效果已在前一步确认。单个必发效果也会暂停供你查看。双方仍按当前回合玩家优先处理。", 11, UiKit.MUTED))
	var buttons := HBoxContainer.new()
	var reset := UiKit.button("恢复默认排列", 12)
	reset.custom_minimum_size.y = 38
	reset.pressed.connect(func(): _cmd({"op": "order_default"}))
	var confirm := UiKit.primary(UiKit.button("确认发动顺序并继续", 12))
	confirm.custom_minimum_size.y = 38
	confirm.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	confirm.pressed.connect(func(): _cmd({"op": "order_confirm"}))
	buttons.add_child(reset)
	buttons.add_child(confirm)
	dialog_list.add_child(buttons)

func _build_trigger(t: Dictionary) -> void:
	dialog_list.add_child(_wrap(t.title, 20, Color("e7d3a5")))
	dialog_list.add_child(_wrap("双方计时、攻击和 AI 已暂停。勾选要发动的可选效果并选择目标；未勾选的效果视为放弃。确认后若有多个效果，将继续选择发动顺序，最后发动的先结算。必发效果不能取消。", 13))
	trigger_rows = []
	for r in t.rows:
		var row := _row_box()
		var vb := VBoxContainer.new()
		vb.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 12)
		row.add_child(vb)
		var check := CheckBox.new()
		check.text = r.label
		check.button_pressed = r.required
		check.disabled = r.required
		check.focus_mode = Control.FOCUS_NONE
		vb.add_child(check)
		vb.add_child(_wrap(r.text, 12, Color("c1cfe0")))
		# Shown while this row cannot be checked together with the checked ones (e.g. a second once-per-name copy).
		var note := _wrap("", 11, Color("e0a86a"))
		note.visible = false
		vb.add_child(note)
		row.custom_minimum_size.y = 96
		dialog_list.add_child(row)
		trigger_rows.append({"id": int(r.id), "check": check, "note": note, "required": bool(r.required)})
		check.toggled.connect(func(_on): _trigger_update_blocked())
	var err := _wrap(trigger_error, 12, UiKit.RED)
	dialog_list.add_child(err)
	var buttons := HBoxContainer.new()
	var confirm := UiKit.primary(UiKit.button("确认选择 · 下一步", 12))
	confirm.custom_minimum_size.y = 38
	confirm.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	confirm.pressed.connect(_trigger_confirm)
	var skip := UiKit.button("全部放弃可选效果", 12)
	skip.custom_minimum_size.y = 38
	skip.pressed.connect(_trigger_skip)
	buttons.add_child(confirm)
	buttons.add_child(skip)
	dialog_list.add_child(buttons)
	_trigger_update_blocked()

# Grey out rows that cannot be activated together with the checked ones (ports and generalises the page's
# updateTriggerUsage). Asks the controller directly so the dialog is not rebuilt and the checks are kept.
func _trigger_update_blocked() -> void:
	var ids := []
	for r in trigger_rows:
		if r.check.button_pressed:
			ids.append(r.id)
	var out = JSON.parse_string(rules.battle_cmd(JSON.stringify({"op": "trigger_blocked", "ids": ids})))
	if typeof(out) != TYPE_DICTIONARY:
		return
	var blocked: Array = out.get("blocked", [])
	for r in trigger_rows:
		var is_blocked := false
		for b in blocked:
			if int(b) == r.id:
				is_blocked = true
		if r.required:
			continue
		r.check.disabled = is_blocked and not r.check.button_pressed
		r.note.text = out.get("note", "")
		r.note.visible = r.check.disabled

# #battleRelicDialog: available active relics, the private mark, and every carried relic.
func _build_relics(d: Dictionary) -> void:
	if d.mode == "options":
		dialog_list.add_child(_wrap(d.title, 18, Color("e7d3a5")))
		dialog_list.add_child(_wrap(d.hint, 13))
		var picks := HFlowContainer.new()
		picks.add_theme_constant_override("h_separation", 8)
		picks.add_theme_constant_override("v_separation", 8)
		for i in d.options.size():
			var b := UiKit.button(d.options[i], 12)
			b.custom_minimum_size.y = 36
			var index: int = i
			b.pressed.connect(func(): _cmd({"op": "relic_pick", "index": index}))
			picks.add_child(b)
		dialog_list.add_child(picks)
		var back := UiKit.button("返回", 12)
		back.custom_minimum_size = Vector2(90, 34)
		back.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
		back.pressed.connect(func(): _cmd({"op": "relic_back"}))
		dialog_list.add_child(back)
	else:
		if not d.available.is_empty():
			dialog_list.add_child(_wrap("现在可用", 16, Color("e7d3a5")))
			var now := HFlowContainer.new()
			now.add_theme_constant_override("h_separation", 8)
			for r in d.available:
				var b := UiKit.primary(UiKit.button(r.name, 12))
				b.custom_minimum_size.y = 36
				var rid: String = r.id
				b.pressed.connect(func(): _cmd({"op": "relic_use", "id": rid}))
				now.add_child(b)
			dialog_list.add_child(now)
		if d.mark != "":
			dialog_list.add_child(_wrap(d.mark, 13))
		for r in d.relics:
			dialog_list.add_child(_wrap("%s %s" % [r.icon, r.name], 16, Color("e7d3a5")))
			dialog_list.add_child(_wrap(r.text, 13, Color("d0d6cf")))
		if d.empty != "":
			dialog_list.add_child(_wrap(d.empty, 13))
	var close := UiKit.button("关闭", 12)
	close.custom_minimum_size = Vector2(100, 36)
	close.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	close.pressed.connect(func(): _cmd({"op": "relic_close"}))
	dialog_list.add_child(close)

func _trigger_confirm() -> void:
	var ids := []
	for r in trigger_rows:
		if r.check.button_pressed:
			ids.append(r.id)
	trigger_error = _cmd({"op": "trigger_pick", "ids": ids, "skip": false})
	if trigger_error != "":
		dialog_key = ""

func _trigger_skip() -> void:
	_cmd({"op": "trigger_pick", "skip": true})

# ---------------------------------------------------------------- result
func _refresh_result() -> void:
	if not view.ended or result_layer.visible:
		return
	result_layer.visible = true
	if campaign_spec != "":
		# Campaign battles hand the result back (CampaignBattle.finish); keep the final frame briefly.
		var win: bool = view.fx.win
		var hp := int(view.hp[0])
		var report: Dictionary = view.report if view.report != null else {}
		get_tree().create_timer(0.8).timeout.connect(func(): battle_finished.emit(win, hp, report))
		return
	var shade := ColorRect.new()
	shade.color = Color(0.012, 0.039, 0.063, 0.7)
	shade.set_anchors_preset(Control.PRESET_FULL_RECT)
	result_layer.add_child(shade)
	var panel := Box.new(Color("233035"), Color("121c22"), 140.0, 10.0)
	panel.border(Color("a08d67"), 1.0)
	panel.size = Vector2(360, 150)
	panel.position = (size - panel.size) / 2.0
	result_layer.add_child(panel)
	var title := UiKit.label(view.result, 20, Color("e7d3a5"))
	title.position = Vector2(24, 24)
	panel.add_child(title)
	var again := UiKit.primary(UiKit.button("再来一局", 13))
	again.position = Vector2(24, 90)
	again.size = Vector2(312, 38)
	again.pressed.connect(func(): get_tree().reload_current_scene())
	panel.add_child(again)

# ---------------------------------------------------------------- screenshots (-- --shot)
var shot_step := 0
var shot_wait := 0.0

func _shot_script() -> void:
	shot_wait += get_process_delta_time()
	if shot_wait < 0.6:
		return
	shot_wait = 0.0
	match shot_step:
		0:
			_save_shot("battle-01-opening")
			# Plan the first two hand cards into slots 1 and 2.
			for slot in [0, 1]:
				if view.hand.size() > 0:
					_cmd({"op": "tap", "el": {"hand": int(view.hand[0].id)}})
					_cmd({"op": "tap", "el": {"owner": 0, "slot": slot}})
		1:
			_save_shot("battle-02-planned")
			_cmd({"op": "tap", "el": {"hand": int(view.hand[0].id)}})
			_cmd({"op": "tap", "el": {"hand": int(view.hand[0].id)}})
		2:
			_save_shot("battle-03-inspector")
			_cmd({"op": "close_inspector"})
			_cmd({"op": "pause"})
		3, 4, 5:
			if view.order != null or view.trigger != null:
				_save_shot("battle-04-dialog")
				if view.order != null:
					_cmd({"op": "order_confirm"})
				else:
					_trigger_confirm()
			elif view.planning:
				_cmd({"op": "pause"})
		6:
			_save_shot("battle-05-running")
			get_tree().quit()
	shot_step += 1

# ---------------------------------------------------------------- input test (-- --input-test)
# Feeds real mouse events through Godot's input pipeline: a vertical drag from a hand card onto
# an empty friendly slot (plays it), and a horizontal swipe on the hand (scrolls, does not play).
func run_input_test() -> void:
	await get_tree().create_timer(0.5).timeout
	_cmd({"op": "pause"})  # leave the opening tactical pause
	await get_tree().create_timer(0.3).timeout
	var before := _filled(0)
	var card: Control = hand_box.get_child(0)
	var from := card.get_global_rect().get_center()
	var to: Vector2 = slots[0][4].get_global_rect().get_center()
	await _drag(from, to)
	await get_tree().create_timer(0.2).timeout
	var after := _filled(0)
	var ok_drag := after == before + 1 and view.boards[0][4].get("id") != null
	var hand_before: int = view.hand.size()
	var c2: Control = hand_box.get_child(0)
	var start := c2.get_global_rect().get_center()
	await _drag(start, start + Vector2(-120, 4))
	await get_tree().create_timer(0.2).timeout
	var ok_swipe: bool = view.hand.size() == hand_before and _filled(0) == after
	print("INPUT TEST drag_play=%s swipe_no_play=%s slot5=%s notice=%s" % [ok_drag, ok_swipe, view.boards[0][4].get("name", "-"), view.notice])
	get_tree().quit(0 if ok_drag and ok_swipe else 1)

# ---------------------------------------------------------------- picker + combat FX test (-- --fx-test)
func run_fx_test() -> void:
	await get_tree().create_timer(0.4).timeout
	_cmd({"op": "debug_setup", "name": "fx"})
	await get_tree().create_timer(0.3).timeout
	var own: Dictionary = view.boards[0][1]
	var foe: Dictionary = view.boards[1][2]
	await _click(slots[0][1].get_global_rect().get_center())
	await _click(slots[1][2].get_global_rect().get_center())
	var declared: bool = not view.fx.events.is_empty()
	await _wait_until(func(): return not view.fx.events.is_empty() and float(view.fx.events[0].left) < 0.09, 3.0)
	await _shot("fx-01-lunge")
	await _wait_until(func(): return view.fx.events.is_empty(), 1.0)
	await get_tree().create_timer(0.08).timeout
	await _shot("fx-02-impact")
	var hp_after = view.boards[1][2].get("hp")
	print("FX attack declared=%s foe=%s" % [declared, str(view.boards[1][2].get("numbers", "destroyed"))])
	_cmd({"op": "debug_setup", "name": "picker"})
	await _wait_until(func(): return view.trigger != null or not view.choices.is_empty(), 3.0)
	await _shot("fx-03-trigger")
	if view.trigger != null:
		for r in trigger_rows:
			r.check.button_pressed = true  # a player ticks the optional effect before confirming
		_trigger_confirm()
	else:
		_cmd({"op": "choice_pick", "id": int(view.choices[0].id)})
	await get_tree().create_timer(0.2).timeout
	var picker_open: bool = view.picker != null
	var eligible: Array = view.picker.eligible if picker_open else []
	await _shot("fx-04-picker")
	var shell_id := int(view.boards[1][1].id)
	await _click(slots[1][1].get_global_rect().get_center())
	await get_tree().create_timer(0.2).timeout
	var closed: bool = view.picker == null
	await _wait_until(func():
		if view.order != null:
			_cmd({"op": "order_confirm"})
		return view.boards[1][1].get("id") == null or str(view.boards[1][1].numbers).find("♥ 7") < 0, 3.0)
	await get_tree().create_timer(0.1).timeout
	await _shot("fx-05-effect-damage")
	print("PICKER open=%s eligible_has_shell=%s closed_after_tap=%s target=%s" % [picker_open, eligible.has(float(shell_id)) or eligible.has(shell_id), closed, str(view.boards[1][1].get("numbers", "destroyed"))])
	# Run relics: open the panel, use 双针表 (two picks), check the game resumes when closed.
	_cmd({"op": "debug_setup", "name": "relic"})
	await get_tree().create_timer(0.2).timeout
	var label: String = view.relics.button
	_cmd({"op": "relic_open"})
	await get_tree().create_timer(0.2).timeout
	await _shot("fx-06-relics")
	var paused: bool = not view.running
	var avail := []
	for r in view.relics.dialog.available:
		avail.append(r.id)
	var used := false
	if "twinDial" in avail:
		var before_a = view.boards[0][0].status
		_cmd({"op": "relic_use", "id": "twinDial"})
		await get_tree().create_timer(0.1).timeout
		await _shot("fx-07-relic-pick")
		_cmd({"op": "relic_pick", "index": 0})
		_cmd({"op": "relic_pick", "index": 0})
		used = view.relics.dialog == null
		print("RELIC twinDial before=%s after=%s / %s" % [before_a, view.boards[0][0].status, view.boards[0][1].status])
	else:
		_cmd({"op": "relic_close"})
	await get_tree().create_timer(0.1).timeout
	print("RELIC button=%s paused_while_open=%s available=%s used=%s running_after=%s" % [label, paused, avail, used, view.running])
	get_tree().quit()

# -- --tutorial-test: plays the tutorial with real clicks and drags, screenshots each phase.
func run_tutorial_test() -> void:
	var log := []
	var step := func() -> int: return int(view.tutorial.step) if view.get("tutorial") != null else -1
	var center := func(c: Control) -> Vector2: return c.get_global_rect().get_center()
	var card := func(key: String) -> Control:
		for c in hand_box.get_children():
			if c is HandCard and c.data.get("key", "") == key:
				return c
		return null
	var free_slot := func() -> Control:
		for s in slots[0]:
			if s.data.get("id") == null:
				return s
		return null
	await get_tree().create_timer(0.5).timeout
	await _save_shot("tutorial-01-start")
	log.append("0:" + view.tutorial.title)
	await _click(center.call(tut_next))             # 进入战术暂停
	await _wait_until(func(): return step.call() == 1, 2.0)
	await _drag(center.call(card.call("sacrifice")), center.call(free_slot.call()))
	await _wait_until(func(): return step.call() == 2, 2.0)
	await _save_shot("tutorial-02-preview")
	log.append("2:" + view.tutorial.title)
	await _click(center.call(tut_next))
	await _drag(center.call(card.call("rebirth")), center.call(free_slot.call()))
	await _wait_until(func(): return step.call() == 4, 2.0)
	await _click(center.call(pause_btn))             # 执行计划并继续
	await _wait_until(func(): return step.call() == 6, 12.0)
	log.append("6:" + view.tutorial.title)
	await _click(center.call(tut_next))
	await _drag(center.call(card.call("demon")), center.call(free_slot.call()))
	await _wait_until(func(): return step.call() == 8, 2.0)
	await _save_shot("tutorial-03-deadline")
	await _click(center.call(tut_next))
	await _wait_until(func(): return step.call() == 10, 15.0)
	log.append("10:" + view.tutorial.title)
	await _click(center.call(tut_title))             # expand the full explanation
	await get_tree().create_timer(0.2).timeout
	await _save_shot("tutorial-04-expanded")
	await _click(center.call(tut_title))
	await _click(center.call(tut_next))
	await _wait_until(func(): return step.call() == 11, 2.0)
	var mine := func(key: String) -> Control:
		for s in slots[0]:
			if s.data.get("key", "") == key:
				return s
		return null
	var defender: Control = null
	for s in slots[1]:
		if s.data.get("id") != null:
			defender = s
	await _save_shot("tutorial-05-attack")
	await _click(center.call(mine.call("sacrifice")))
	await _click(center.call(defender))
	await _wait_until(func(): return step.call() == 13, 6.0)
	await _click(center.call(mine.call("rebirth")))
	await _click(center.call(heroes[1]))
	await _wait_until(func(): return step.call() == 15, 6.0)
	await _save_shot("tutorial-06-complete")
	log.append("15:" + view.tutorial.title + " next=" + str(view.tutorial.next) + " enemyHp=" + str(view.hp[1]))
	print("TUTORIAL ", " | ".join(log))
	# "进入战役" must leave the tutorial for the campaign screen (it reports and quits from there).
	await _click(center.call(tut_next))
	await get_tree().create_timer(3.0).timeout
	print("TUTORIAL->CAMPAIGN failed: still on the battle screen")
	get_tree().quit()

func _wait_until(cond: Callable, limit: float) -> void:
	var t := 0.0
	while t < limit and not cond.call():
		await get_tree().process_frame
		t += get_process_delta_time()

func _shot(name: String) -> void:
	await RenderingServer.frame_post_draw
	var path := "user://%s.png" % name
	get_viewport().get_texture().get_image().save_png(path)
	print("SHOT ", ProjectSettings.globalize_path(path))

func _click(view_pos: Vector2) -> void:
	await _drag(view_pos, view_pos)

func _filled(o: int) -> int:
	var n := 0
	for b in view.boards[o]:
		if b.get("id") != null:
			n += 1
	return n

func _drag(from_view: Vector2, to_view: Vector2) -> void:
	# Events enter at window coordinates; the canvas_items stretch maps them back to the 844×390 view.
	var xf := get_viewport().get_final_transform()
	var from: Vector2 = xf * from_view
	var to: Vector2 = xf * to_view
	var press_ev := InputEventMouseButton.new()
	press_ev.button_index = MOUSE_BUTTON_LEFT
	press_ev.pressed = true
	press_ev.position = from
	press_ev.global_position = from
	Input.parse_input_event(press_ev)
	await get_tree().process_frame
	# Real players lift the card upward first (vertical intent), then move to the target.
	var lift := from + Vector2(0, -40 * xf.get_scale().y) if to.y < from.y - 20 else from
	var path: Array[Vector2] = []
	for i in range(1, 4):
		path.append(from.lerp(lift, i / 3.0))
	for i in range(1, 11):
		path.append(lift.lerp(to, i / 10.0))
	for p in path:
		var m := InputEventMouseMotion.new()
		m.position = p
		m.global_position = p
		m.button_mask = MOUSE_BUTTON_MASK_LEFT
		Input.parse_input_event(m)
		await get_tree().process_frame
	var up := InputEventMouseButton.new()
	up.button_index = MOUSE_BUTTON_LEFT
	up.pressed = false
	up.position = to
	up.global_position = to
	Input.parse_input_event(up)
	await get_tree().process_frame

func _save_shot(name: String) -> void:
	await RenderingServer.frame_post_draw
	var path := "user://%s.png" % name
	get_viewport().get_texture().get_image().save_png(path)
	print("SHOT ", ProjectSettings.globalize_path(path))

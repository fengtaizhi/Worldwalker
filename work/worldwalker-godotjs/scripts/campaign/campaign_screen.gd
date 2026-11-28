extends Control
# Campaign screen: the player web edition's campaign page (reference/campaign-ui.js, campaign-css.txt,
# work/player/mobile-campaign.css), driven by bridge/campaign_controller.js through the Rules autoload.

const BattleScreen := preload("res://scripts/battle/battle_screen.gd")
const HEADER_H := 52.0
const RACK_H := 32.0
const ASIDE_W := 245.0
const PAD := 8.0
# initCampaignOverview({fixedScale:0.7}) on touch devices: 0 = whole map, then 75/100/125/150 %.
const MAP_BASE := 0.7
const LEVELS := [0, 75, 100, 125, 150]
const CLOSE_UP := 2

var rules: Node
var view: Dictionary = {}
var level := CLOSE_UP
var focus_key := ""
var toast_seq := -1
var battle_node: Control = null

var header: ColorRect
var chapter_small: Label
var chapter_title: Label
var resources: Label
var archive_btn: Button
var rack: ColorRect
var rack_box: HBoxContainer
var rack_key := ""
var map_panel: Box
var tools: HBoxContainer
var zoom_out: Button
var zoom_btn: Button
var zoom_in: Button
var map_scroll: ScrollContainer
var canvas: MapCanvas
var aside: Box
var story_list: VBoxContainer
var story_key := ""
var modal_layer: Control
var modal_key := ""
var toast: Label
var toast_timer := 0.0
var pan: Dictionary = {}
var ach_panel: Box
var ach_title: Label
var ach_small: Label
var ach_text: Label
var ach_seq := 0
var ach_time := 0.0
var legend: Label
var prefs: Node
var gear: Button
var settings: SettingsDialog

func _ready() -> void:
	theme = UiKit.theme()
	# Screenshot tests start from a fresh run and profile so they do not depend on earlier runs.
	var args := OS.get_cmdline_user_args()
	if "--campaign-test" in args or "--chapter-two-test" in args:
		for p in ["user://campaign.json", "user://achievements.json"]:
			if FileAccess.file_exists(p):
				DirAccess.remove_absolute(ProjectSettings.globalize_path(p))
	rules = get_node("/root/Rules")
	prefs = get_node("/root/Prefs")
	_build()
	_build_shell()
	_relabel()
	prefs.changed.connect(_on_prefs)
	resized.connect(_layout)
	_layout()
	_refresh()
	if "--campaign-test" in OS.get_cmdline_user_args():
		run_campaign_shots()
	if "--chapter-two-test" in OS.get_cmdline_user_args():
		run_chapter_two_shots()
	if "--tutorial-test" in OS.get_cmdline_user_args():
		# Reached from the tutorial's last step.
		await get_tree().create_timer(0.5).timeout
		await _shot("tutorial-07-campaign")
		print("TUTORIAL->CAMPAIGN ok phase=%s tutorial_complete=%s" % [view.phase, prefs.tutorial_complete])
		get_tree().quit()

# ---------------------------------------------------------------- player shell
# The campaign page's fixed text is translated like the web page does it: CAMPAIGN_EN over the rendered text.
func _tr(s: String, en := "") -> String:
	if en != "" and prefs.en():
		return en
	return rules.tr_text("campaign", s)

func _relabel() -> void:
	archive_btn.text = _tr("查看卡组")
	legend.text = _tr("⌘ 编组 · ♨ 回复 · ◇ 宝箱 · ¤ 商店 · ? 路边事件 · ! 险路 · ✦ 剧情 · ♜ 精英 · ✺ 首领")

# #mobileGear (fixed top right) and the settings dialog; "主菜单" returns to the title screen.
func _build_shell() -> void:
	gear = UiKit.button("⚙", 21)
	gear.add_theme_stylebox_override("normal", UiKit.box(Color("172927"), Color("62645b"), 7, 1, Vector2(0, 0)))
	gear.add_theme_color_override("font_color", Color("ecdbb8"))
	# right:max(4px, safe area); top:2px; 32×30
	gear.anchor_left = 1.0
	gear.anchor_right = 1.0
	gear.offset_left = -36
	gear.offset_right = -4
	gear.offset_top = 2
	gear.offset_bottom = 32
	gear.pressed.connect(func(): settings.open())
	add_child(gear)
	# An open <dialog> sits in the top layer above the gear.
	move_child(gear, modal_layer.get_index())
	settings = SettingsDialog.new()
	settings.home_requested.connect(func(): get_tree().change_scene_to_file("res://scenes/menu_screen.tscn"))
	add_child(settings)

func _on_prefs() -> void:
	_relabel()
	rack_key = ""
	story_key = ""
	modal_key = ""
	_refresh()
	_layout()

# ---------------------------------------------------------------- build
func _build() -> void:
	var bg := ColorRect.new()
	bg.color = Color("1e2a2c")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	header = ColorRect.new()
	header.color = Color("1b282b")
	add_child(header)
	chapter_small = UiKit.label("", 9, Color("ebddc2"))
	header.add_child(chapter_small)
	chapter_title = UiKit.label("", 15, Color("ebddc2"))
	header.add_child(chapter_title)
	resources = UiKit.label("", 11, Color("d8ccb5"))
	header.add_child(resources)
	archive_btn = _header_button("查看卡组")
	archive_btn.pressed.connect(func(): _cmd({"op": "action", "action": "archive"}))
	header.add_child(archive_btn)
	rack = ColorRect.new()
	rack.color = Color("263631")
	add_child(rack)
	rack_box = HBoxContainer.new()
	rack_box.add_theme_constant_override("separation", 6)
	rack.add_child(rack_box)
	# .map-panel
	map_panel = Box.new(Color("dec69b"))
	map_panel.set_radius(5.0).border(Color("a88c61"), 3.0)
	map_panel.mouse_filter = Control.MOUSE_FILTER_PASS
	add_child(map_panel)
	var tools_bg := ColorRect.new()
	tools_bg.color = Color("ece0c2")
	tools_bg.name = "ToolsBg"
	map_panel.add_child(tools_bg)
	tools = HBoxContainer.new()
	tools.add_theme_constant_override("separation", 4)
	map_panel.add_child(tools)
	zoom_out = _parchment_button("−")
	zoom_out.pressed.connect(func(): _zoom(level - 1))
	zoom_btn = _parchment_button("全图")
	zoom_btn.pressed.connect(func(): _zoom(0 if level else CLOSE_UP))
	zoom_in = _parchment_button("+")
	zoom_in.pressed.connect(func(): _zoom(level + 1))
	for b in [zoom_out, zoom_btn, zoom_in]:
		b.custom_minimum_size = Vector2(40, 40)
		tools.add_child(b)
	legend = UiKit.label("", 12, Color("3d3429"))
	var key := legend
	key.clip_text = true
	key.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	tools.add_child(key)
	map_scroll = ScrollContainer.new()
	map_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	map_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	map_panel.add_child(map_scroll)
	canvas = MapCanvas.new()
	canvas.node_pressed.connect(func(id): _cmd({"op": "select", "id": id}))
	canvas.gui_input.connect(_on_map_input)
	map_scroll.add_child(canvas)
	# aside#story
	aside = Box.new(Color("e9ddc4"))
	aside.set_radius(5.0).border(Color("9e8e75"), 1.0)
	aside.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(aside)
	var story_scroll := ScrollContainer.new()
	story_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	story_scroll.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 12)
	aside.add_child(story_scroll)
	story_list = VBoxContainer.new()
	story_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	story_list.add_theme_constant_override("separation", 8)
	story_scroll.add_child(story_list)
	modal_layer = Control.new()
	modal_layer.visible = false
	modal_layer.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(modal_layer)
	toast = UiKit.label("", 13, Color("fff1d4"))
	toast.add_theme_stylebox_override("normal", UiKit.box(Color("263d3b"), Color("263d3b"), 6, 0, Vector2(22, 12)))
	toast.visible = false
	toast.z_index = 3
	add_child(toast)
	ach_panel = Box.new(Color("243731"), Color("13211e"), 110.0, 8.0)
	ach_panel.border(Color("ac8d48"), 2.0)
	ach_panel.size = Vector2(360, 96)
	ach_panel.position = Vector2(-400, 20)
	ach_panel.z_index = 4
	add_child(ach_panel)
	var medal := UiKit.label("✦", 36, Color("bf9944"))
	medal.position = Vector2(18, 22)
	ach_panel.add_child(medal)
	ach_small = UiKit.label("", 11, Color("d4b56c"))
	ach_small.position = Vector2(70, 12)
	ach_panel.add_child(ach_small)
	ach_title = UiKit.label("", 21, Color("f6e6bb"))
	ach_title.position = Vector2(70, 28)
	ach_panel.add_child(ach_title)
	ach_text = UiKit.label("", 13, Color("f1e1bc"))
	ach_text.position = Vector2(70, 60)
	ach_text.size = Vector2(280, 30)
	ach_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	ach_panel.add_child(ach_text)

func _header_button(text: String) -> Button:
	var b := UiKit.button(text, 12)
	b.add_theme_stylebox_override("normal", UiKit.box(Color(0, 0, 0, 0), Color("63706a"), 4, 1, Vector2(8, 4)))
	b.add_theme_stylebox_override("hover", UiKit.box(Color(1, 1, 1, 0.06), Color("c7b181"), 4, 1, Vector2(8, 4)))
	b.add_theme_color_override("font_color", Color("e3d2b3"))
	b.custom_minimum_size.y = 34
	return b

# Light parchment buttons (page default button style on the map and in dialogs).
func _parchment_button(text: String, px := 12) -> Button:
	var b := UiKit.button(text, px)
	b.add_theme_stylebox_override("normal", UiKit.box(Color("f6ecd3"), Color("a18b68"), 4, 1, Vector2(9, 5)))
	b.add_theme_stylebox_override("hover", UiKit.box(Color("fff6df"), Color("6d5a3c"), 4, 1, Vector2(9, 5)))
	b.add_theme_stylebox_override("pressed", UiKit.box(Color("e6d8b7"), Color("6d5a3c"), 4, 1, Vector2(9, 5)))
	b.add_theme_stylebox_override("disabled", UiKit.box(Color(0.965, 0.925, 0.827, 0.5), Color(0.631, 0.545, 0.408, 0.5), 4, 1, Vector2(9, 5)))
	for c in ["font_color", "font_hover_color", "font_pressed_color"]:
		b.add_theme_color_override(c, Color("3a3027"))
	b.add_theme_color_override("font_disabled_color", Color(0.227, 0.188, 0.153, 0.45))
	return b

# button.primary on parchment: background #354e4d, colour #fff2d8.
func _primary(text: String, px := 13) -> Button:
	var b := UiKit.button(text, px)
	b.add_theme_stylebox_override("normal", UiKit.box(Color("354e4d"), Color("354e4d"), 4, 1, Vector2(12, 8)))
	b.add_theme_stylebox_override("hover", UiKit.box(Color("41605e"), Color("41605e"), 4, 1, Vector2(12, 8)))
	b.add_theme_stylebox_override("pressed", UiKit.box(Color("2b3f3e"), Color("2b3f3e"), 4, 1, Vector2(12, 8)))
	b.add_theme_stylebox_override("disabled", UiKit.box(Color(0.208, 0.306, 0.302, 0.45), Color(0.208, 0.306, 0.302, 0.45), 4, 1, Vector2(12, 8)))
	for c in ["font_color", "font_hover_color", "font_pressed_color"]:
		b.add_theme_color_override(c, Color("fff2d8"))
	b.custom_minimum_size.y = 38
	return b

# ---------------------------------------------------------------- layout
func _layout() -> void:
	var w := size.x
	var h := size.y
	header.position = Vector2.ZERO
	header.size = Vector2(w, HEADER_H)
	chapter_small.position = Vector2(10, 6)
	chapter_title.position = Vector2(10, 20)
	resources.position = Vector2(160, 7)
	resources.size = Vector2(w - 160 - 140, 40)
	archive_btn.size = Vector2(archive_btn.get_minimum_size().x, 34)
	archive_btn.position = Vector2(w - archive_btn.size.x - 46, 9)
	rack.position = Vector2(0, HEADER_H)
	rack.size = Vector2(w, RACK_H)
	rack_box.position = Vector2(12, 0)
	rack_box.size = Vector2(w - 24, RACK_H)
	var top := HEADER_H + RACK_H + PAD
	var body_h := h - top - PAD
	map_panel.position = Vector2(PAD, top)
	map_panel.size = Vector2(w - ASIDE_W - 3 * PAD, body_h)
	var tools_bg: ColorRect = map_panel.get_node("ToolsBg")
	tools_bg.position = Vector2(3, 3)
	tools_bg.size = Vector2(map_panel.size.x - 6, 48)
	tools.position = Vector2(9, 7)
	tools.size = Vector2(map_panel.size.x - 18, 40)
	map_scroll.position = Vector2(3, 51)
	map_scroll.size = Vector2(map_panel.size.x - 6, body_h - 54)
	aside.position = Vector2(w - ASIDE_W - PAD, top)
	aside.size = Vector2(ASIDE_W, body_h)
	modal_layer.size = size
	_apply_map()

# ---------------------------------------------------------------- refresh
func _process(delta: float) -> void:
	_update_achievement(delta)
	if toast.visible:
		toast_timer -= delta
		if toast_timer <= 0:
			toast.visible = false

func _cmd(c: Dictionary) -> void:
	var spec: String = rules.campaign_cmd(JSON.stringify(c))
	_refresh()
	if spec != "":
		_start_battle(spec)

func _refresh() -> void:
	view = JSON.parse_string(rules.campaign_view())
	chapter_small.text = view.chapterNumber
	chapter_title.text = view.chapterTitle
	var res: Dictionary = view.resources
	resources.text = _tr("魔力 %s　结晶 %d\n卡组 %s　收藏 %d　已同化战局 %d%s" % [res.hp, int(res.gold), res.deck, int(res.collection), int(res.battles),
		(_tr("　重组碎片 %d", "　Reassembly fragments %d") % int(res.fragments)) if res.fragments != null else ""])
	_refresh_rack()
	_apply_map()
	_refresh_story()
	_refresh_modal()
	if int(view.toast.seq) != toast_seq:
		toast_seq = int(view.toast.seq)
		if view.toast.text != "" and toast_seq > 0:
			toast.text = view.toast.text
			toast.reset_size()
			toast.position = Vector2((size.x - toast.size.x) / 2.0, size.y - toast.size.y - 22)
			toast.visible = true
			toast_timer = 3.5

func _refresh_rack() -> void:
	var sig := JSON.stringify([view.relics, view.echoes, view.promises, view.achievements])
	if sig == rack_key:
		return
	rack_key = sig
	for c in rack_box.get_children():
		c.queue_free()
	rack_box.add_child(UiKit.label(_tr("旅程遗物", "Run relics"), 12, Color("f3e4c6")))
	for r in view.relics:
		var b := _parchment_button(r.label, 11)
		b.custom_minimum_size.y = 26
		var rid: String = r.id
		b.pressed.connect(func(): _cmd({"op": "relic_detail", "id": rid}))
		rack_box.add_child(b)
	var cat := _parchment_button(_tr("遗物图鉴", "Relic catalogue"), 11)
	cat.custom_minimum_size.y = 26
	cat.pressed.connect(func(): _cmd({"op": "action", "action": "relicCatalog"}))
	rack_box.add_child(cat)
	var achb := _parchment_button(view.achievements, 11)
	achb.custom_minimum_size.y = 26
	achb.pressed.connect(func(): _cmd({"op": "action", "action": "achievements"}))
	rack_box.add_child(achb)
	if int(view.echoes) > 0:
		var echo := _parchment_button(_tr("旅途余响 · %d", "Journey Echoes · %d") % int(view.echoes), 11)
		echo.custom_minimum_size.y = 26
		echo.pressed.connect(func(): _cmd({"op": "echo_menu"}))
		rack_box.add_child(echo)
	if not view.promises.is_empty():
		var pr := _parchment_button(_tr("待兑现的事件 (%d)", "Pending route events (%d)") % view.promises.size(), 11)
		pr.custom_minimum_size.y = 26
		pr.pressed.connect(func(): _show_local_modal({"kind": "promises", "title": _tr("待兑现的事件", "Pending route events"), "lines": view.promises}))
		rack_box.add_child(pr)

func _update_achievement(delta: float) -> void:
	var a = view.get("achievementToast") if not view.is_empty() else null
	if a != null and int(a.seq) != ach_seq:
		ach_seq = int(a.seq)
		ach_small.text = a.small
		ach_title.text = a.title
		ach_text.text = a.text
		# The toast grows with its text (English descriptions often take two lines).
		ach_text.size = Vector2(280, 0)
		var text_h: float = ach_text.get_combined_minimum_size().y
		ach_text.size.y = text_h
		ach_panel.size.y = maxf(96.0, 60.0 + text_h + 10.0)
		ach_time = 0.0
	if ach_seq == 0 or a == null:
		ach_panel.position.x = -400
		return
	ach_time += delta
	# transform:translateX(-120%) → 0 over .3s, shown 4.2s, then out over .35s
	var x := 20.0
	if ach_time < 0.3:
		x = lerpf(-400.0, 20.0, ach_time / 0.3)
	elif ach_time > 4.2:
		x = lerpf(20.0, -400.0, minf(1.0, (ach_time - 4.2) / 0.35))
	ach_panel.position.x = x
	if ach_time > 4.55:
		_cmd({"op": "achievement_next"})

# ---------------------------------------------------------------- map
func _map_scale() -> float:
	var extent: Array = view.map.extent
	if level == 0:
		return map_scroll.size.x / float(extent[0])
	return MAP_BASE * LEVELS[level] / 100.0

func _apply_map() -> void:
	if view.is_empty() or map_scroll == null:
		return
	canvas.set_view(view.map, level == 0, _map_scale())
	zoom_btn.text = ("%d%%" % LEVELS[level]) if level else _tr("全图")
	zoom_in.disabled = level == LEVELS.size() - 1
	zoom_out.disabled = level == 0
	# map(): when zoomed, centre the selected stop once per (seed, stop).
	var key := str(view.map.focus)
	if level and key != focus_key:
		var p := canvas.marker_position(key)
		if p.x >= 0:
			focus_key = key
			_center_on.call_deferred(p)

func _center_on(p: Vector2) -> void:
	map_scroll.scroll_horizontal = int(p.x - map_scroll.size.x / 2.0)
	map_scroll.scroll_vertical = int(p.y - map_scroll.size.y / 2.0)

func _zoom(next: int) -> void:
	next = clampi(next, 0, LEVELS.size() - 1)
	if next == level:
		return
	var was_overview := level == 0
	var cx := (map_scroll.scroll_horizontal + map_scroll.size.x / 2.0) / maxf(1.0, canvas.size.x)
	var cy := (map_scroll.scroll_vertical + map_scroll.size.y / 2.0) / maxf(1.0, canvas.size.y)
	level = next
	focus_key = "" if was_overview else focus_key
	_apply_map()
	if not was_overview and level:
		_center_on.call_deferred(Vector2(cx * canvas.size.x, cy * canvas.size.y))

func _on_map_input(event: InputEvent) -> void:
	# Drag to pan when zoomed (the page pans with mouse drag; touch scrolls natively).
	if level == 0:
		return
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		pan = {"at": event.global_position, "h": map_scroll.scroll_horizontal, "v": map_scroll.scroll_vertical} if event.pressed else {}
	elif event is InputEventMouseMotion and not pan.is_empty():
		var d: Vector2 = event.global_position - pan.at
		map_scroll.scroll_horizontal = int(pan.h - d.x)
		map_scroll.scroll_vertical = int(pan.v - d.y)

# ---------------------------------------------------------------- story panel
func _refresh_story() -> void:
	var s = view.story
	var sig := JSON.stringify(s)
	if sig == story_key:
		return
	story_key = sig
	for c in story_list.get_children():
		c.queue_free()
	if s == null:
		return
	if s.kind == "scene":
		_story_scene(s)
		return
	if s.kind == "routeEvent":
		_story_route_event(s)
		return
	if s.has("chapterTag"):
		story_list.add_child(_text(s.chapterTag, 9, Color("877152")))
	story_list.add_child(_text(s.title, 20, Color("2f2820")))
	if s.get("enemyDeck", false) and s.kind == "place" and s.text == "":
		story_list.add_child(_story_button(_tr("查看敌方构筑"), "enemyDeck"))
	if s.get("tag", "") != "":
		var tag := _text(s.tag, 11, Color("6e593d"))
		tag.add_theme_stylebox_override("normal", UiKit.box(Color("d9c9a9"), Color("d9c9a9"), 3, 0, Vector2(8, 5)))
		tag.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
		story_list.add_child(tag)
	if s.get("text", "") != "":
		story_list.add_child(_text(s.text, 13, Color("3a3027")))
	if s.get("enemy", "") != "":
		story_list.add_child(_text(s.enemy, 13, Color("3a3027")))
		story_list.add_child(_story_button(_tr("查看敌方构筑"), "enemyDeck"))
	if s.get("stats", "") != "":
		story_list.add_child(_text(s.stats, 13, Color("3a3027")))
	if s.get("quote", "") != "":
		var q := _text(s.quote, 13, Color("5c4d39"))
		q.add_theme_stylebox_override("normal", _quote_box())
		story_list.add_child(q)
	if s.get("hint", "") != "":
		story_list.add_child(_text(s.hint, 12, Color("83745d")))
	if s.get("button") != null:
		var b := _primary(s.button.label)
		var act: String = s.button.action
		b.pressed.connect(func(): _cmd({"op": "action", "action": act}))
		story_list.add_child(b)
	if s.get("saveHint", "") != "":
		story_list.add_child(_text(s.saveHint, 12, Color("83745d")))
	var rr = view.get("relicRoute")
	if rr != null:
		if rr.marked != "":
			story_list.add_child(_text(rr.marked, 13, Color("3a3027")))
		if rr.mark != null:
			var mb := _parchment_button(rr.mark.label, 12)
			var mid: String = rr.mark.id
			mb.pressed.connect(func(): _cmd({"op": "mark_route", "id": mid}))
			story_list.add_child(mb)
	var camps: Array = s.get("camps", [])
	if not camps.is_empty():
		story_list.add_child(_text(_tr("各支路的编组机会", "Deck camps by route"), 13, Color("2f2820")))
		for c in camps:
			story_list.add_child(_text("• %s · %s" % [c.label, c.text], 12, Color("3a3027")))
			if c.locate != null:
				story_list.add_child(_locate_button(c.locate))

# chapterScene() / chapterTwoEnding(): optional chapter-one recap, paragraphs, choice buttons.
func _story_scene(s: Dictionary) -> void:
	for pre in s.pre:
		story_list.add_child(_text(pre.tag, 9, Color("877152")))
		story_list.add_child(_text(pre.title, 20, Color("2f2820")))
		for p in pre.paragraphs:
			story_list.add_child(_text(p, 13, Color("3a3027")))
	story_list.add_child(_text(s.chapterTag, 9, Color("877152")))
	story_list.add_child(_text(s.title, 20, Color("2f2820")))
	for p in s.paragraphs:
		story_list.add_child(_text(p, 13, Color("3a3027")))
	for c in s.choices:
		var b := _primary(c.label, 12) if c.primary else _parchment_button(c.label, 12)
		b.custom_minimum_size.y = 38
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		var id: String = c.id
		b.pressed.connect(func(): _cmd({"op": "chapter_choice", "id": id}))
		story_list.add_child(b)
	if s.get("button") != null:
		story_list.add_child(_story_button(s.button.label, s.button.action))

# campaign-route-events-ui: each option may ask for a deck card, a collection card, or cards to remove.
func _story_route_event(s: Dictionary) -> void:
	story_list.add_child(_text(s.chapterTag, 9, Color("877152")))
	story_list.add_child(_text(s.title, 20, Color("2f2820")))
	story_list.add_child(_text(s.text, 13, Color("3a3027")))
	for c in s.choices:
		var box := VBoxContainer.new()
		box.add_theme_constant_override("separation", 4)
		var deck_pick: OptionButton = null
		var coll_pick: OptionButton = null
		var trim_list: ItemList = null
		if c.deck:
			box.add_child(_text(s.deckLabel, 11, Color("6e593d")))
			deck_pick = _card_options(s.deckCards)
			box.add_child(deck_pick)
		if c.collection:
			box.add_child(_text(s.collectionLabel, 11, Color("6e593d")))
			coll_pick = _card_options(s.collectionCards)
			box.add_child(coll_pick)
		if int(c.trim) > 0:
			box.add_child(_text(s.trimLabel, 11, Color("6e593d")))
			trim_list = ItemList.new()
			trim_list.select_mode = ItemList.SELECT_MULTI
			trim_list.custom_minimum_size.y = 120
			for card in s.trimCards:
				trim_list.add_item(card.name)
				trim_list.set_item_metadata(trim_list.item_count - 1, card.key)
			box.add_child(trim_list)
		var b := _parchment_button(c.text, 12)
		b.disabled = not c.available
		b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.custom_minimum_size.y = 38
		var index := int(c.index)
		b.pressed.connect(func():
			var trimmed := []
			if trim_list != null:
				for i in trim_list.get_selected_items():
					trimmed.append(trim_list.get_item_metadata(i))
			_cmd({"op": "route_choice", "selected": index,
				"deck": deck_pick.get_selected_metadata() if deck_pick != null else "",
				"collection": coll_pick.get_selected_metadata() if coll_pick != null else "", "trimmed": trimmed}))
		box.add_child(b)
		story_list.add_child(box)
	if s.fallback:
		var fb := _parchment_button(s.fallbackLabel, 12)
		fb.custom_minimum_size.y = 38
		fb.pressed.connect(func(): _cmd({"op": "route_choice", "selected": "fallback"}))
		story_list.add_child(fb)

func _card_options(cards: Array) -> OptionButton:
	var o := OptionButton.new()
	o.focus_mode = Control.FOCUS_NONE
	for i in cards.size():
		o.add_item(cards[i].name)
		o.set_item_metadata(i, cards[i].key)
	if cards.size() > 0:
		o.select(0)
	return o

# "地图定位": close any dialog, zoom in if needed and centre the deck camp.
func _locate_button(id: String) -> Button:
	var b := _parchment_button(_tr("地图定位", "Locate on map"), 11)
	b.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	b.pressed.connect(func(): _locate(id))
	return b

func _locate(id: String) -> void:
	local_modal = null
	if view.modal != null:
		_cmd({"op": "action", "action": "closeModal"})
	if level == 0:
		_zoom(CLOSE_UP)
	var p := canvas.marker_position(id)
	if p.x >= 0:
		_center_on.call_deferred(p)

func _quote_box() -> StyleBoxFlat:
	var q := StyleBoxFlat.new()
	q.bg_color = Color(0, 0, 0, 0)
	q.border_color = Color("9f8860")
	q.border_width_left = 2
	q.content_margin_left = 14
	return q

func _text(t: String, px: int, color: Color) -> Label:
	var l := UiKit.label(t, px, color)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return l

func _story_button(text: String, action: String) -> Button:
	var b := _parchment_button(text, 12)
	b.custom_minimum_size.y = 34
	b.pressed.connect(func(): _cmd({"op": "action", "action": action}))
	return b

# ---------------------------------------------------------------- modal (#modal dialog)
var modal_scroll: ScrollContainer
var modal_list: VBoxContainer

var local_modal = null

func _show_local_modal(m: Dictionary) -> void:
	local_modal = m
	modal_key = ""
	_refresh_modal()

func _refresh_modal() -> void:
	var m = view.modal if view.modal != null else local_modal
	modal_layer.visible = m != null
	if m == null:
		modal_key = ""
		return
	var sig := JSON.stringify(m)
	if sig == modal_key:
		return
	modal_key = sig
	var keep_scroll := modal_scroll.scroll_vertical if modal_scroll != null and is_instance_valid(modal_scroll) else 0
	for c in modal_layer.get_children():
		c.queue_free()
	var shade := ColorRect.new()
	shade.color = Color(0.03, 0.04, 0.05, 0.6)
	shade.set_anchors_preset(Control.PRESET_FULL_RECT)
	modal_layer.add_child(shade)
	var panel := Box.new(Color("eae0cd"))
	panel.set_radius(7.0).border(Color("a18b68"), 1.0)
	panel.mouse_filter = Control.MOUSE_FILTER_STOP
	panel.size = Vector2(size.x * 0.96, size.y - 12)
	panel.position = Vector2(size.x * 0.02, 6)
	modal_layer.add_child(panel)
	var head := HBoxContainer.new()
	head.position = Vector2(12, 8)
	head.size = Vector2(panel.size.x - 24, 32)
	panel.add_child(head)
	var title := UiKit.label(m.title, 18, Color("3a3027"))
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	head.add_child(title)
	var close := _parchment_button(_tr("关闭"), 12)
	close.pressed.connect(func():
		local_modal = null
		_cmd({"op": "action", "action": "closeModal"}))
	if m.kind not in ["packs", "relicChoice"]:
		head.add_child(close)
	modal_scroll = ScrollContainer.new()
	modal_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	modal_scroll.position = Vector2(12, 44)
	modal_scroll.size = panel.size - Vector2(24, 52)
	panel.add_child(modal_scroll)
	modal_list = VBoxContainer.new()
	modal_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	modal_list.add_theme_constant_override("separation", 8)
	modal_scroll.add_child(modal_list)
	match m.kind:
		"packs":
			if m.get("convoy", "") != "":
				var cv := _parchment_button(m.convoy, 12)
				cv.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
				cv.pressed.connect(func(): _cmd({"op": "convoy"}))
				modal_list.add_child(cv)
			if m.get("convoyText", "") != "":
				_modal_text(m.convoyText)
			_modal_text(m.text)
			if m.hint != null:
				_modal_text(m.hint.text, 12, Color("83745d"))
				if m.hint.locate != null:
					modal_list.add_child(_locate_button(m.hint.locate))
			_pack_grid(m.packs, "claim")
			if m.get("skip", "") != "":
				var sk := _parchment_button(m.skip, 12)
				sk.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
				sk.pressed.connect(func(): _cmd({"op": "chapter_skip"}))
				modal_list.add_child(sk)
		"shop":
			_modal_text(m.text)
			_modal_text(m.deck)
			_pack_grid(m.items, "buy")
			_modal_text(m.hint.text, 12, Color("83745d"))
			if m.hint.locate != null:
				modal_list.add_child(_locate_button(m.hint.locate))
			modal_list.add_child(_text(_tr("行商遗物", "Merchant relic"), 15, Color("3a3027")))
			_relic_grid(m.relics, "relic_buy")
			var leave := _parchment_button(m.leave, 12)
			leave.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
			leave.pressed.connect(func(): _cmd({"op": "action", "action": "leaveShop"}))
			modal_list.add_child(leave)
		"editor":
			_modal_text(m.text)
			var ex: Dictionary = m.get("extra", {})
			if ex.has("rebuild"):
				var rbx := HFlowContainer.new()
				rbx.add_theme_constant_override("h_separation", 8)
				rbx.add_child(_text(ex.rebuild.fragments, 13, Color("3a3027")))
				var fe := _parchment_button(ex.rebuild.fragmentLabel, 12)
				fe.disabled = not ex.rebuild.fragmentOk
				fe.pressed.connect(func(): _cmd({"op": "fragment_edit"}))
				rbx.add_child(fe)
				var be := _parchment_button(ex.rebuild.burnLabel, 12)
				be.disabled = not ex.rebuild.burnOk
				be.pressed.connect(func(): _cmd({"op": "burn_edit"}))
				rbx.add_child(be)
				rbx.add_child(_text(ex.rebuild.note, 11, Color("7a6954")))
				modal_list.add_child(rbx)
			var cols := HBoxContainer.new()
			cols.add_theme_constant_override("separation", 12)
			for z in m.zones:
				var col := VBoxContainer.new()
				col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
				col.add_child(_text(z.title, 15, Color("3a3027")))
				if z.rows.is_empty():
					col.add_child(_text(z.empty, 12, Color("6e593d")))
				for row in z.rows:
					col.add_child(_edit_row(row, z.zone, not m.readonly))
				cols.add_child(col)
			modal_list.add_child(cols)
			if not m.readonly:
				var bar := HBoxContainer.new()
				var save := _primary(m.save.label, 12)
				save.disabled = m.save.disabled
				save.pressed.connect(func(): _cmd({"op": "action", "action": "saveDeck"}))
				bar.add_child(save)
				bar.add_child(_text(m.status, 12, Color("3a3027")))
				if m.get("extra", {}).has("skipCamp"):
					var sc := _parchment_button(m.extra.skipCamp, 12)
					sc.pressed.connect(func(): _cmd({"op": "skip_camp"}))
					bar.add_child(sc)
				modal_list.add_child(bar)
		"list":
			_modal_text(m.text)
			for row in m.rows:
				modal_list.add_child(_edit_row(row, "", false))
		"relicChoice":
			_modal_text(m.text)
			_relic_grid(m.relics, "relic_claim")
			var skip := _parchment_button(m.skip, 12)
			skip.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
			skip.pressed.connect(func(): _cmd({"op": "relic_claim", "id": ""}))
			modal_list.add_child(skip)
		"relics":
			if m.has("text"):
				_modal_text(m.text)
			_relic_grid(m.relics, "")
		"echoMenu":
			for item in m.items:
				var eb := _parchment_button(item.label, 12)
				eb.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
				var eid: String = item.id
				eb.pressed.connect(func(): _cmd({"op": "echo_open", "id": eid}))
				modal_list.add_child(eb)
		"echoScene":
			_modal_text(m.text)
			if m.node != "":
				_modal_text(m.node)
			for x in m.extra:
				_modal_text(x)
			for ch in m.choices:
				var cb := _parchment_button(ch.label, 12)
				cb.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
				var cid: String = m.id
				var ci := int(ch.index)
				cb.pressed.connect(func(): _cmd({"op": "echo_choose", "id": cid, "index": ci}))
				modal_list.add_child(cb)
		"burn":
			_modal_text(m.text)
			for row in m.rows:
				var hb := HBoxContainer.new()
				var info := VBoxContainer.new()
				info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
				info.add_child(_text(row.name, 13, Color("2f2820")))
				info.add_child(_text(row.text, 12, Color("3a3027")))
				hb.add_child(info)
				var key: String = row.key
				var minus := _parchment_button("−", 13)
				minus.disabled = not row.minus
				minus.pressed.connect(func(): _cmd({"op": "burn_step", "key": key, "delta": -1}))
				var plus := _parchment_button("＋", 13)
				plus.disabled = not row.plus
				plus.pressed.connect(func(): _cmd({"op": "burn_step", "key": key, "delta": 1}))
				hb.add_child(minus)
				hb.add_child(plus)
				modal_list.add_child(hb)
			var acts := HBoxContainer.new()
			var go := _primary(m.continueLabel, 12)
			go.disabled = not m.canContinue
			go.pressed.connect(func(): _cmd({"op": "burn_preview"}))
			var cancel := _parchment_button(m.cancel, 12)
			cancel.pressed.connect(func(): _cmd({"op": "burn_cancel"}))
			acts.add_child(go)
			acts.add_child(cancel)
			modal_list.add_child(acts)
		"achievements":
			_modal_text(m.text)
			_modal_text(m.status)
			var grid := GridContainer.new()
			grid.columns = 2
			grid.add_theme_constant_override("h_separation", 12)
			grid.add_theme_constant_override("v_separation", 12)
			for e in m.entries:
				var card := PanelContainer.new()
				card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
				card.add_theme_stylebox_override("panel", UiKit.box(Color("f7e8bc") if e.earned else Color("eee5d3"), Color("aa8137") if e.earned else Color("b5a98e"), 0, 1, Vector2(15, 12)))
				var hb := HBoxContainer.new()
				hb.add_theme_constant_override("separation", 15)
				var icon := UiKit.label("✦" if e.earned else "◇", 30, Color("bf9944"))
				icon.custom_minimum_size.x = 34
				icon.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
				hb.add_child(icon)
				var col := VBoxContainer.new()
				col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
				var ink := Color("362c1a") if e.earned else Color("625d52")
				col.add_child(_text(e.title, 14, ink))
				col.add_child(_text(e.text, 12, ink))
				col.add_child(_text(e.state, 11, ink))
				hb.add_child(col)
				card.add_child(hb)
				grid.add_child(card)
			modal_list.add_child(grid)
		"promises":
			for line in m.lines:
				_modal_text("• " + line)
		"confirm":
			_modal_text(m.text)
			var go := _primary(m.button.label, 12)
			var act: String = m.button.action
			go.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
			go.pressed.connect(func(): _cmd({"op": "action", "action": act}))
			modal_list.add_child(go)
	_restore_scroll.call_deferred(keep_scroll)

func _restore_scroll(v: int) -> void:
	if modal_scroll != null and is_instance_valid(modal_scroll):
		modal_scroll.scroll_vertical = v

func _modal_text(t: String, px := 13, color := Color("3a3027")) -> void:
	modal_list.add_child(_text(t, px, color))

# .packs: three columns of .pack sections with .mini card lines.
func _pack_grid(packs: Array, op: String) -> void:
	var grid := GridContainer.new()
	grid.columns = 3
	grid.add_theme_constant_override("h_separation", 8)
	grid.add_theme_constant_override("v_separation", 8)
	for p in packs:
		var pack := PanelContainer.new()
		pack.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		pack.add_theme_stylebox_override("panel", UiKit.box(Color("f4ead5"), Color("baa98b"), 5, 1, Vector2(9, 9)))
		var vb := VBoxContainer.new()
		vb.add_theme_constant_override("separation", 4)
		pack.add_child(vb)
		if p.has("name"):
			vb.add_child(_text(p.name, 15, Color("3a3027")))
		if p.get("enemyReward", false):
			vb.add_child(_text(_tr("敌方阵营奖励"), 11, Color("7a6954")))
		for c in p.cards:
			vb.add_child(_mini(c))
		var b := _primary(p.button, 12)
		b.disabled = p.get("disabled", false)
		var index := int(p.index)
		b.pressed.connect(func(): _cmd({"op": op, "index": index}))
		vb.add_child(b)
		if p.get("reroll", "") != "":
			var rb := _parchment_button(p.reroll, 11)
			rb.pressed.connect(func(): _cmd({"op": "reroll_pack", "index": index}))
			vb.add_child(rb)
		grid.add_child(pack)
	modal_list.add_child(grid)

# .mini: name, stats, text
func _mini(c: Dictionary) -> Control:
	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 1)
	vb.add_child(_text(c.name, 13, Color("2f2820")))
	vb.add_child(_text(c.stats, 11, Color("7a6954")))
	vb.add_child(_text(c.text, 12, Color("3a3027")))
	vb.add_child(HSeparator.new())
	return vb

func _edit_row(row: Dictionary, zone: String, editable: bool) -> Control:
	var hb := HBoxContainer.new()
	var vb := VBoxContainer.new()
	vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vb.add_child(_text("%s ×%d" % [row.name, int(row.count)], 13, Color("2f2820")))
	vb.add_child(_text(row.stats, 11, Color("7a6954")))
	vb.add_child(_text(row.text, 12, Color("3a3027")))
	hb.add_child(vb)
	if editable:
		var b := _parchment_button(row.button, 12)
		b.disabled = row.disabled
		b.custom_minimum_size.y = 34
		b.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
		var key: String = row.key
		b.pressed.connect(func(): _cmd({"op": "move", "key": key, "zone": zone}))
		hb.add_child(b)
	return hb

func _relic_grid(relics: Array, op: String) -> void:
	var grid := GridContainer.new()
	grid.columns = 3
	grid.add_theme_constant_override("h_separation", 8)
	grid.add_theme_constant_override("v_separation", 8)
	for r in relics:
		var card := PanelContainer.new()
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		card.add_theme_stylebox_override("panel", UiKit.box(Color("f6ecd5"), Color("ab9064"), 6, 1, Vector2(12, 12)))
		var vb := VBoxContainer.new()
		card.add_child(vb)
		vb.add_child(_text(r.icon, 24, Color("856533")))
		vb.add_child(_text(r.name, 15, Color("342d23")))
		if r.get("stage", "") != "":
			vb.add_child(_text(r.stage, 11, Color("7a6954")))
		vb.add_child(_text(r.text, 12, Color("342d23")))
		if op != "":
			var b := _primary(r.button, 12)
			b.disabled = r.get("disabled", false)
			var rid: String = r.id
			b.pressed.connect(func(): _cmd({"op": op, "id": rid}))
			vb.add_child(b)
		grid.add_child(card)
	modal_list.add_child(grid)

# ---------------------------------------------------------------- battle hand-off
func _start_battle(spec: String) -> void:
	if battle_node != null:
		return
	battle_node = BattleScreen.new()
	battle_node.campaign_spec = spec
	battle_node.set_anchors_preset(Control.PRESET_FULL_RECT)
	battle_node.battle_finished.connect(_on_battle_finished)
	add_child(battle_node)

func _on_battle_finished(win: bool, hp: int, report: Dictionary = {}) -> void:
	battle_node.queue_free()
	battle_node = null
	_cmd({"op": "battle_finish", "win": win, "hp": hp, "report": report if not report.is_empty() else null})

# ---------------------------------------------------------------- screenshots (-- --campaign-test)
func run_campaign_shots() -> void:
	await get_tree().create_timer(0.6).timeout
	await _shot("camp-01-map")
	_zoom(0)
	await get_tree().create_timer(0.3).timeout
	await _shot("camp-02-overview")
	_zoom(CLOSE_UP)
	_cmd({"op": "action", "action": "enter"})
	await get_tree().create_timer(1.2).timeout
	await _shot("camp-03-battle")
	# Finish the battle as a win, as the battle screen would on victory.
	if battle_node != null:
		_on_battle_finished(true, 30)
	await get_tree().create_timer(0.4).timeout
	await _shot("camp-04-packs")
	if view.modal != null and view.modal.kind == "packs":
		_cmd({"op": "claim", "index": 0})
	await get_tree().create_timer(0.3).timeout
	await get_tree().create_timer(0.5).timeout
	await _shot("camp-05-achievement-toast")
	var toast_title: String = ach_title.text
	_cmd({"op": "action", "action": "achievements"})
	await get_tree().create_timer(0.3).timeout
	await _shot("camp-06-achievements")
	var entries: int = view.modal.entries.size() if view.modal != null and view.modal.kind == "achievements" else 0
	_cmd({"op": "action", "action": "closeModal"})
	_cmd({"op": "action", "action": "archive"})
	await get_tree().create_timer(0.3).timeout
	await _shot("camp-07-deck-rebuild")
	var has_rebuild: bool = view.modal != null and view.modal.get("extra", {}).has("rebuild")
	_cmd({"op": "action", "action": "closeModal"})
	print("ACHIEVEMENT toast=%s catalogue=%d rack=%s rebuild_row=%s" % [toast_title, entries, view.achievements, has_rebuild])
	print("CAMPAIGN phase=%s visited=%d deck=%s modal=%s" % [view.phase, view.map.markers.filter(func(m): return m.state == "visited").size(), view.resources.deck, str(view.modal.kind) if view.modal != null else "none"])
	get_tree().quit()

func run_chapter_two_shots() -> void:
	await get_tree().create_timer(0.5).timeout
	_cmd({"op": "debug_chapter_two"})
	_cmd({"op": "action", "action": "enter"})
	await get_tree().create_timer(0.4).timeout
	await _shot("ch2-01-scene")
	var first: String = view.story.title if view.story != null else "-"
	_cmd({"op": "debug_advance", "kind": "routeEvent"})
	await get_tree().create_timer(0.4).timeout
	await _shot("ch2-02-route-event")
	var event_title: String = view.story.title if view.story != null and view.story.kind == "routeEvent" else "-"
	var before_gold := int(view.resources.gold)
	# Press the first available option through the real button, as a player would.
	var pressed := false
	for c in story_list.get_children():
		for b in c.find_children("*", "Button", true, false) + ([c] if c is Button else []):
			if b is Button and not b.disabled and not pressed and b.text != "":
				b.pressed.emit()
				pressed = true
	await get_tree().create_timer(0.3).timeout
	var left_event: bool = view.story == null or view.story.kind != "routeEvent"
	_cmd({"op": "debug_advance", "kind": "scene"})
	await get_tree().create_timer(0.4).timeout
	await _shot("ch2-03-later-scene")
	print("CHAPTER2 first=%s event=%s option_pressed=%s left_event=%s gold %d->%d later=%s choices=%d" % [first, event_title, pressed, left_event, before_gold, int(view.resources.gold), view.story.title if view.story != null else "-", view.story.choices.size() if view.story != null and view.story.has("choices") else 0])
	get_tree().quit()

func _shot(name: String) -> void:
	await RenderingServer.frame_post_draw
	var path := "user://%s.png" % name
	get_viewport().get_texture().get_image().save_png(path)
	print("SHOT ", ProjectSettings.globalize_path(path))

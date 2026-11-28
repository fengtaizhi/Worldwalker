extends Control
# Title screen: the player shell's #menu in its touch-landscape layout (reference/player-shell.js and
# the shell CSS: cover art, WORLDWALKER, 行走异度 with its ornament, tagline, wooden Start/Exit/Settings
# buttons, AI art notice). Start opens the tutorial until it has been completed, then the campaign.

var prefs: Node
var cover: TextureRect
var small: Label
var title: Label
var title_shadow: Label
var ornament: Label
var tagline: Label
var buttons: Array = []
var notice: Label
var settings: SettingsDialog

const INK := Color("302416")

func _ready() -> void:
	theme = UiKit.theme()
	prefs = get_node("/root/Prefs")
	var bg := ColorRect.new()
	bg.color = Color("e4d2ad")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	cover = TextureRect.new()
	cover.texture = load("res://assets/menu-cover.png")
	cover.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	cover.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	cover.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(cover)
	# .cover::after: radial-gradient(ellipse at 50% 20%, #f5e8c749, transparent 45%)
	var glow := Box.new()
	glow.radial(Color(0.961, 0.91, 0.78, 0.29), Color(0.961, 0.91, 0.78, 0.0), Vector2(0.5, 0.2)).set_radius(0)
	glow.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(glow)
	small = _spaced_label("WORLDWALKER", UiKit.serif(), 11, Color("443320"), 5)
	add_child(small)
	# h1: text-shadow 2px 3px 0 #ebd7aa, 4px 5px 0 #5b452f55
	title_shadow = _spaced_label("", UiKit.kai(), 50, Color(0.357, 0.271, 0.184, 0.33), 4)
	add_child(title_shadow)
	title = _spaced_label("", UiKit.kai(), 50, INK, 4)
	title.add_theme_color_override("font_shadow_color", Color("ebd7aa"))
	title.add_theme_constant_override("shadow_offset_x", 2)
	title.add_theme_constant_override("shadow_offset_y", 3)
	add_child(title)
	ornament = _spaced_label("◆ ━━━━━ ◇ ━━━━━ ◆", UiKit.serif(), 12, Color("60492e"), 2)
	add_child(ornament)
	tagline = _spaced_label("", UiKit.kai(), 12, Color("4d3c29"), 1)
	add_child(tagline)
	for id in ["start", "exit", "options"]:
		var b := WoodButton.new()
		add_child(b)
		buttons.append(b)
	buttons[0].pressed.connect(_start)
	buttons[1].pressed.connect(func(): get_tree().quit())
	buttons[2].pressed.connect(func(): settings.open())
	notice = UiKit.label("", 14, Color("33291d"))
	notice.add_theme_stylebox_override("normal", UiKit.box(Color(0.961, 0.918, 0.812, 0.94), Color(0.961, 0.918, 0.812, 0.94), 3, 0, Vector2(9, 5)))
	add_child(notice)
	settings = SettingsDialog.new()
	settings.home_requested.connect(func(): pass)
	add_child(settings)
	prefs.changed.connect(_labels)
	resized.connect(_layout)
	_labels()
	if "--menu-test" in OS.get_cmdline_user_args():
		run_menu_test()

func _spaced_label(text: String, base: Font, px: int, color: Color, spacing: int) -> Label:
	var f := FontVariation.new()
	f.base_font = base
	f.spacing_glyph = spacing
	var l := UiKit.label(text, px, color, f)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	return l

# labels() + localizeMenu() in the shell.
func _labels() -> void:
	var en: bool = prefs.en()
	title.text = "Worldwalker" if en else "行走异度"
	title_shadow.text = title.text
	tagline.text = "A spark remains where the weave fell silent." if en else "魔网沉寂之处，余响初醒。"
	buttons[0].set_caption("START" if en else "开始")
	buttons[1].set_caption("EXIT" if en else "退出")
	buttons[2].set_caption("SETTINGS" if en else "设置")
	notice.text = "AI-generated content · Images for reference only" if en else "AI 合成内容｜图片由 AI 生成，仅供参考"
	_layout()

# @media(pointer:coarse) and (max-width:1100px) values for the 844×390 view.
func _layout() -> void:
	var w := size.x
	var h := size.y
	small.position = Vector2(0, h * 0.04)
	small.size = Vector2(w, 16)
	var th := 60.0
	title.position = Vector2(0, h * 0.09)
	title.size = Vector2(w, th)
	title_shadow.position = title.position + Vector2(4, 5)
	title_shadow.size = title.size
	ornament.position = Vector2(0, title.position.y + th + 3)
	ornament.size = Vector2(w, 16)
	tagline.position = Vector2(0, h * 0.30)
	tagline.size = Vector2(w, 16)
	var bw := 230.0
	var y := h * 0.43
	for b in buttons:
		b.size = Vector2(bw, 48)
		b.position = Vector2((w - bw) / 2.0, y)
		y += 48 + 8 + 4
	var ns := notice.get_combined_minimum_size()
	notice.size = ns
	notice.position = Vector2(w - ns.x - 12, h - ns.y - 7)

func _start() -> void:
	prefs.save()
	if prefs.tutorial_complete:
		get_tree().change_scene_to_file("res://scenes/campaign_screen.tscn")
	else:
		prefs.launch = "tutorial"
		get_tree().change_scene_to_file("res://scenes/battle_screen.tscn")

func run_menu_test() -> void:
	await get_tree().create_timer(0.6).timeout
	await _shot("menu-01-title")
	settings.open()
	await get_tree().create_timer(0.3).timeout
	await _shot("menu-02-settings")
	settings._open_privacy()
	await get_tree().create_timer(0.3).timeout
	await _shot("menu-03-privacy")
	settings.privacy.visible = false
	settings.language.select(0 if prefs.en() else 1)
	settings._changed()
	await get_tree().create_timer(0.3).timeout
	await _shot("menu-04-switched")
	print("MENU title=%s start=%s settings=%s lang=%s" % [title.text, buttons[0].label.text, settings.title.text, prefs.language])
	get_tree().quit()

func _shot(name: String) -> void:
	await RenderingServer.frame_post_draw
	var path := "user://%s.png" % name
	get_viewport().get_texture().get_image().save_png(path)
	print("SHOT ", ProjectSettings.globalize_path(path))

# #menuButtons button: dark wood plank with a parchment-gold frame and ✥ studs.
class WoodButton extends Button:
	var label: Label
	var studs: Array = []
	var face: Box
	var edge: Box
	var drop: Box

	func _init() -> void:
		focus_mode = Control.FOCUS_NONE
		for s in ["normal", "hover", "pressed", "disabled", "focus"]:
			add_theme_stylebox_override(s, StyleBoxEmpty.new())
		# box-shadow: 0 5px 0 #36291a, 0 8px 15px #261d1744; outline: 2px solid #392c1e
		drop = Box.new(Color("36291a"), Color("36291a"), 0.0, 6.0)
		add_child(drop)
		edge = Box.new(Color("392c1e"), Color("392c1e"), 0.0, 7.0)
		add_child(edge)
		# background: linear-gradient(100deg,#3b3025,#574638 48%,#382e24); border: 4px solid #b9a580; inset 0 0 0 2px #76624b
		face = Box.new(Color("3b3025"), Color("574638"), 100.0, 5.0)
		face.border(Color("b9a580"), 4.0).inner(Color("76624b"), 5.0, 2.0)
		add_child(face)
		label = UiKit.label("", 23, Color("eee0bd"), _kai_spaced())
		label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		label.add_theme_color_override("font_shadow_color", Color("20170e"))
		label.add_theme_constant_override("shadow_offset_x", 1)
		label.add_theme_constant_override("shadow_offset_y", 3)
		add_child(label)
		for i in 2:
			var s := UiKit.label("✥", 18, Color("c9b68d"), UiKit.serif())
			s.add_theme_color_override("font_shadow_color", Color("241a12"))
			s.add_theme_constant_override("shadow_offset_x", 1)
			s.add_theme_constant_override("shadow_offset_y", 1)
			s.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
			add_child(s)
			studs.append(s)
		mouse_entered.connect(func(): modulate = Color(1.16, 1.16, 1.16))
		mouse_exited.connect(func(): modulate = Color.WHITE)
		button_down.connect(func(): _press(true))
		button_up.connect(func(): _press(false))
		resized.connect(_layout)

	func _kai_spaced() -> Font:
		var f := FontVariation.new()
		f.base_font = UiKit.kai()
		f.spacing_glyph = 3
		return f

	func set_caption(t: String) -> void:
		label.text = t

	func _press(down: bool) -> void:
		for c in [face, label, edge] + studs:
			c.position.y = (3.0 if down else 0.0) + (c.get_meta("y", 0.0) as float)

	func _layout() -> void:
		drop.position = Vector2(0, 5)
		drop.size = size
		edge.position = Vector2(-2, -2)
		edge.size = size + Vector2(4, 4)
		edge.set_meta("y", -2.0)
		face.position = Vector2.ZERO
		face.size = size
		label.position = Vector2.ZERO
		label.size = size
		studs[0].position = Vector2(12, 0)
		studs[0].size = Vector2(20, size.y)
		studs[1].position = Vector2(size.x - 12 - 18, 0)
		studs[1].size = Vector2(20, size.y)

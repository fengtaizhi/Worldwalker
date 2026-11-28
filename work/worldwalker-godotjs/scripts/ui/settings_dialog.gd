class_name SettingsDialog
extends Control
# The player shell's settings <dialog id="settings"> in its touch-landscape layout:
#   language, sound, volume, motion; footer: privacy policy and Done;
#   #mobileSettingsActions: Main menu and Fullscreen.
# Changing a value applies at once (settings.oninput). Escape or Done closes it.

signal closed
signal home_requested

var prefs: Node
var panel: Box
var title: Label
var row_labels: Array = []
var language: OptionButton
var sound: CheckBox
var volume: HSlider
var motion: CheckBox
var done_btn: Button
var privacy_btn: Button
var home_btn: Button
var full_btn: Button
var privacy: Control
var syncing := false

const BG := Color("18251f")
const INK := Color("eee4ce")

func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP
	z_index = 3
	visible = false

func _ready() -> void:
	prefs = get_node("/root/Prefs")
	var backdrop := ColorRect.new()
	backdrop.color = Color(0, 0, 0, 0.73)
	backdrop.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(backdrop)
	panel = Box.new(BG, BG, 0.0, 12.0)
	panel.border(Color("ad9868"), 1.0)
	panel.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(panel)
	var box := VBoxContainer.new()
	box.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 16)
	box.add_theme_constant_override("separation", 6)
	panel.add_child(box)
	title = UiKit.label("", 18, INK)
	box.add_child(title)
	language = OptionButton.new()
	language.add_item("简体中文")
	language.add_item("English")
	language.add_theme_font_size_override("font_size", 16)
	language.add_theme_stylebox_override("normal", UiKit.box(Color("293a30"), Color("8d805f"), 2, 1, Vector2(7, 4)))
	language.add_theme_stylebox_override("hover", UiKit.box(Color("31463a"), Color("c7b181"), 2, 1, Vector2(7, 4)))
	language.add_theme_stylebox_override("pressed", UiKit.box(Color("31463a"), Color("c7b181"), 2, 1, Vector2(7, 4)))
	language.focus_mode = Control.FOCUS_NONE
	language.item_selected.connect(func(_i): _changed())
	sound = CheckBox.new()
	sound.toggled.connect(func(_b): _changed())
	volume = HSlider.new()
	volume.min_value = 0
	volume.max_value = 100
	volume.custom_minimum_size.x = 150
	volume.value_changed.connect(func(_v): _changed())
	motion = CheckBox.new()
	motion.toggled.connect(func(_b): _changed())
	for c in [language, sound, volume, motion]:
		var row := HBoxContainer.new()
		row.custom_minimum_size.y = 34
		var l := UiKit.label("", 13, INK)
		l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		row_labels.append(l)
		row.add_child(l)
		c.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		row.add_child(c)
		box.add_child(row)
	var footer := HBoxContainer.new()
	footer.add_theme_constant_override("separation", 12)
	privacy_btn = _button("隐私政策 / Privacy Policy")
	privacy_btn.pressed.connect(_open_privacy)
	done_btn = _button("")
	done_btn.pressed.connect(close)
	var spacer := Control.new()
	spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	footer.add_child(privacy_btn)
	footer.add_child(spacer)
	footer.add_child(done_btn)
	box.add_child(footer)
	var actions := HBoxContainer.new()
	actions.add_theme_constant_override("separation", 8)
	home_btn = _button("")
	home_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	home_btn.pressed.connect(func():
		_hide()
		home_requested.emit())
	full_btn = _button("")
	full_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	full_btn.pressed.connect(_toggle_fullscreen)
	actions.add_child(home_btn)
	actions.add_child(full_btn)
	box.add_child(actions)
	resized.connect(_layout)
	_labels()

# button{border:1px solid #b49b63;border-radius:8px;background:linear-gradient(#3b4d40,#20352d);color:#f6e7be}
func _button(text: String) -> Button:
	var b := UiKit.button(text, 12)
	b.custom_minimum_size.y = 36
	b.add_theme_stylebox_override("normal", UiKit.box(Color("2d4136"), Color("b49b63"), 8, 1, Vector2(10, 6)))
	b.add_theme_stylebox_override("hover", UiKit.box(Color("3a5243"), Color("b49b63"), 8, 1, Vector2(10, 6)))
	b.add_theme_stylebox_override("pressed", UiKit.box(Color("24382e"), Color("b49b63"), 8, 1, Vector2(10, 6)))
	for c in ["font_color", "font_hover_color", "font_pressed_color"]:
		b.add_theme_color_override(c, Color("f6e7be"))
	return b

func _labels() -> void:
	title.text = prefs.t("设置", "Settings")
	var names := [["语言", "Language"], ["音效", "Sound"], ["音量", "Volume"], ["动态效果", "Motion"]]
	for i in names.size():
		row_labels[i].text = prefs.t(names[i][0], names[i][1])
	done_btn.text = prefs.t("完成", "Done")
	home_btn.text = prefs.t("主菜单", "Main menu")
	full_btn.text = prefs.t("全屏", "Fullscreen")

func _layout() -> void:
	# width:min(460px,94vw); max-height:calc(100dvh - 12px)
	var w := minf(460.0, size.x * 0.94)
	var h := minf(size.y - 12.0, panel.get_child(0).get_combined_minimum_size().y + 32.0)
	panel.size = Vector2(w, h)
	panel.position = (size - panel.size) / 2.0
	if privacy != null:
		privacy.size = Vector2(minf(850.0, size.x * 0.94), minf(size.y * 0.85, size.y * 0.9))
		privacy.position = (size - privacy.size) / 2.0

func open() -> void:
	syncing = true
	language.select(1 if prefs.language == "en" else 0)
	sound.button_pressed = prefs.sound
	volume.value = roundf(prefs.volume * 100.0)
	motion.button_pressed = prefs.motion
	syncing = false
	_labels()
	visible = true
	_layout()

func close() -> void:
	_hide()
	closed.emit()

func _hide() -> void:
	visible = false
	if privacy != null:
		privacy.visible = false

func _changed() -> void:
	if syncing:
		return
	prefs.set_values("en" if language.selected == 1 else "zh", sound.button_pressed, volume.value / 100.0, motion.button_pressed)
	_labels()
	_layout.call_deferred()

func _unhandled_input(event: InputEvent) -> void:
	if visible and event.is_action_pressed("ui_cancel"):
		get_viewport().set_input_as_handled()
		if privacy != null and privacy.visible:
			privacy.visible = false
		else:
			close()

func _toggle_fullscreen() -> void:
	var mode := DisplayServer.window_get_mode()
	DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if mode == DisplayServer.WINDOW_MODE_FULLSCREEN else DisplayServer.WINDOW_MODE_FULLSCREEN)

# #privacyDialog: parchment panel with the policy page and "关闭 / Close".
func _open_privacy() -> void:
	if privacy == null:
		privacy = Box.new(Color("eee4cb"), Color("eee4cb"), 0.0, 4.0)
		privacy.border(Color("88714a"), 2.0)
		privacy.mouse_filter = Control.MOUSE_FILTER_STOP
		add_child(privacy)
		var v := VBoxContainer.new()
		v.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 10)
		privacy.add_child(v)
		var close_btn := _button("关闭 / Close")
		close_btn.size_flags_horizontal = Control.SIZE_SHRINK_END
		close_btn.custom_minimum_size.y = 40
		close_btn.pressed.connect(func(): privacy.visible = false)
		v.add_child(close_btn)
		var page := ColorRect.new()
		page.color = Color("f5f3ed")
		page.size_flags_vertical = Control.SIZE_EXPAND_FILL
		v.add_child(page)
		var text := RichTextLabel.new()
		text.bbcode_enabled = true
		text.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 16)
		text.add_theme_color_override("default_color", Color("272a26"))
		text.add_theme_font_size_override("normal_font_size", 13)
		text.add_theme_font_size_override("bold_font_size", 17)
		text.scroll_active = true
		page.add_child(text)
		var blocks = JSON.parse_string(FileAccess.get_file_as_string("res://rules/privacy_policy.json"))
		var parts := []
		for b in blocks:
			if b.has("h"):
				parts.append("[b][color=#293e33]%s[/color][/b]" % str(b.h).replace("[", "[lb]"))
			else:
				parts.append(str(b.p).replace("[", "[lb]"))
		text.text = "\n\n".join(parts)
	privacy.visible = true
	_layout()

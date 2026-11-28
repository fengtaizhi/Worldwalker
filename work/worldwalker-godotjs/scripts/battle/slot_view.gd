class_name SlotView
extends Control
# One field slot (.slot in the web page): empty zone, sealed zone, or a deployed/deploying card.
# Mobile CSS: square, radius 4, name bar on top, status line, progress bar and numbers at the bottom.

signal pointer(view: Control, event: InputEvent)

var owner_index := 0
var slot_index := 0
var data: Dictionary = {}

var frame: Box
var empty_mark: Label
var empty_zone: Label
var art: Control
var name_bg: ColorRect
var name_label: Label
var status_bg: ColorRect
var status_label: Label
var bar_bg: ColorRect
var bar_fill: ColorRect
var numbers_bg: ColorRect
var numbers_label: Label
var effects_label: Label
var covered: Label
var overlay: Control
var pick_state := ""  # "", "eligible", "picked", "dim" while a visual picker session is open

func _init(owner: int, index: int) -> void:
	owner_index = owner
	slot_index = index
	mouse_filter = Control.MOUSE_FILTER_STOP
	clip_contents = true
	frame = Box.new()
	add_child(frame)
	art = CardArt.make("imp", "")
	add_child(art)
	empty_mark = UiKit.label("◇", 24, Color(0.498, 0.584, 0.51, 0.33))
	empty_mark.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	add_child(empty_mark)
	empty_zone = UiKit.label("ZONE %d" % (index + 1), 7, Color(0.482, 0.545, 0.471, 0.47))
	empty_zone.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	add_child(empty_zone)
	name_bg = _strip(Color(0.067, 0.114, 0.137, 0.93))
	name_label = UiKit.label("", 9, Color("f3e6c8"))
	name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	name_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	name_label.max_lines_visible = 2
	name_label.add_theme_constant_override("line_spacing", -2)
	add_child(name_label)
	status_bg = _strip(Color(0.035, 0.086, 0.106, 0.91))
	status_label = UiKit.label("", 8, Color("f1d49b"))
	status_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	status_label.clip_text = true
	add_child(status_label)
	bar_bg = _strip(Color("111b20"))
	bar_fill = _strip(Color("b1c39a"))
	numbers_bg = _strip(Color(0.063, 0.133, 0.145, 0.94))
	numbers_label = UiKit.label("", 11, Color("f5e2b9"), UiKit.serif())
	numbers_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	add_child(numbers_label)
	effects_label = UiKit.label("", 8, Color("eadcaa"))
	add_child(effects_label)
	covered = UiKit.label("▮1", 10, Color("f9e6b3"))
	add_child(covered)
	# Outlines render on a top layer so the art and text bars never cover them.
	overlay = Control.new()
	overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(overlay)
	overlay.draw.connect(_draw_overlay)
	gui_input.connect(func(e): pointer.emit(self, e))
	resized.connect(_layout)

func _strip(c: Color) -> ColorRect:
	var r := ColorRect.new()
	r.color = c
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(r)
	return r

# Element descriptor used by the controller: {owner, slot} for empty zones, {owner, unit} for cards.
func element() -> Dictionary:
	if data.get("id") != null:
		return {"owner": owner_index, "unit": int(data.id)}
	return {"owner": owner_index, "slot": slot_index}

func set_data(d: Dictionary) -> void:
	data = d
	var filled := d.get("id") != null
	for n in [empty_mark, empty_zone]:
		n.visible = not filled
	for n in [art, name_bg, name_label, status_bg, status_label, bar_bg, bar_fill, numbers_bg, numbers_label, effects_label]:
		n.visible = filled
	covered.visible = filled and d.get("covered", false)
	if d.get("sealed", false):
		frame.fill(Color("292532"), Color("292532")).border(Color("a67582"), 1.0).inner(Color(0, 0, 0, 0), 0, 0)
		empty_mark.text = "◇"
		empty_zone.text = "已封存"
		modulate.a = 0.78
		return
	if pick_state != "dim":
		modulate.a = 1.0
	if not filled:
		empty_mark.text = "◇"
		empty_zone.text = "ZONE %d" % (slot_index + 1)
		var valid: bool = d.get("valid", false)
		frame.fill(Color(0.698, 0.741, 0.576, 0.063), Color(0.063, 0.11, 0.145, 0.125), 140.0)
		frame.border(Color("e0cd87") if valid else Color(0.443, 0.525, 0.478, 0.26), 2.0 if valid else 1.0)
		frame.inner(Color(0.443, 0.525, 0.478, 0.13), 7.0, 3.0, true)
		_layout()
		return
	var magic: bool = d.kind != "unit"
	var border := Color("6caa96") if magic else Color("b5907b") if d.enemy else Color("a79d77")
	if d.get("planned", false):
		border = Color("dfc788")
	if d.get("valid", false):
		border = Color("e0cd87")
	frame.fill(Color("171d22"), Color("171d22")).border(border, 2.0 if d.get("valid", false) or d.get("planned", false) else 1.0).inner(Color(0, 0, 0, 0), 0, 0)
	art.set_art(d.key, d.faction)
	name_label.text = d.name
	status_label.text = d.status
	numbers_label.text = d.numbers
	effects_label.text = d.effects
	effects_label.visible = d.effects != ""
	_layout()
	_set_progress(float(d.progress))
	overlay.queue_redraw()

func _set_progress(p: float) -> void:
	bar_fill.size.x = bar_bg.size.x * clampf(p, 0.0, 1.0)

func _layout() -> void:
	var w := size.x
	var h := size.y
	frame.position = Vector2.ZERO
	frame.size = size
	overlay.size = size
	art.position = Vector2(1, 1)
	art.size = size - Vector2(2, 2)
	empty_mark.position = Vector2(0, h * 0.5 - 22)
	empty_mark.size = Vector2(w, 30)
	empty_zone.position = Vector2(0, h * 0.5 + 6)
	empty_zone.size = Vector2(w, 10)
	var name_h := 23.0 if name_label.get_line_count() > 1 else 13.0
	name_bg.position = Vector2(0, 0)
	name_bg.size = Vector2(w, name_h)
	name_label.position = Vector2(1, 1)
	name_label.size = Vector2(w - 2, name_h - 2)
	numbers_bg.position = Vector2(0, h - 16)
	numbers_bg.size = Vector2(w, 16)
	numbers_label.position = numbers_bg.position
	numbers_label.size = numbers_bg.size
	bar_bg.position = Vector2(0, h - 18)
	bar_bg.size = Vector2(w, 3)
	bar_fill.position = bar_bg.position
	bar_fill.size.y = 3
	status_bg.position = Vector2(0, h - 30)
	status_bg.size = Vector2(w, 12)
	status_label.position = status_bg.position + Vector2(0, -1)
	status_label.size = status_bg.size
	effects_label.position = Vector2(w - effects_label.get_minimum_size().x - 4, 26)
	covered.position = Vector2(w - 26, 32)
	if data.get("id") != null:
		_set_progress(float(data.get("progress", 0)))

# .vp-eligible{outline:3px solid #f0cf76;box-shadow:0 0 24px #e6b95288} .vp-picked{outline:3px solid #76cfb1}
# .vp-selecting .slot.filled:not(.vp-eligible){filter:brightness(.55)}
func set_pick(state: String) -> void:
	if state == pick_state:
		return
	pick_state = state
	modulate = Color(0.55, 0.55, 0.55) if state == "dim" else Color.WHITE
	overlay.queue_redraw()

func _draw_overlay() -> void:
	# The slot clips its children, so outlines and the glow are drawn just inside the edge.
	if pick_state == "eligible":
		for i in 4:
			overlay.draw_rect(Rect2(Vector2(3 + i * 2, 3 + i * 2), size - Vector2(6 + i * 4, 6 + i * 4)), Color(0.902, 0.725, 0.322, 0.3 - i * 0.07), false, 2.0)
		overlay.draw_rect(Rect2(Vector2(1.5, 1.5), size - Vector2(3, 3)), Color("f0cf76"), false, 3.0)
	elif pick_state == "picked":
		overlay.draw_rect(Rect2(Vector2(1.5, 1.5), size - Vector2(3, 3)), Color("76cfb1"), false, 3.0)
	elif data.get("selected", false):
		overlay.draw_rect(Rect2(Vector2(1, 1), size - Vector2(2, 2)), Color("a6d9c9"), false, 2.0)

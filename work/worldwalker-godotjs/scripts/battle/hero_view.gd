class_name HeroView
extends Control
# Hero badge (.hero / #hero1): mobile CSS 48×48, radius 12, label 8px and LP 22px Georgia.

signal pointer(view: Control, event: InputEvent)

var owner_index := 0
var frame: Box
var caption: Label
var hp_label: Label
var glow := false

func _init(owner: int) -> void:
	owner_index = owner
	mouse_filter = Control.MOUSE_FILTER_STOP
	frame = Box.new()
	if owner == 1:
		frame.radial(Color("765957"), Color("0d1118"), Vector2(0.5, 0.25)).border(Color("b78d7f"), 1.0)
	else:
		frame.radial(Color("536359"), Color("080e15"), Vector2(0.5, 0.25)).border(Color("a69a70"), 1.0)
	frame.set_radius(12.0)
	frame.inner(Color(0.569, 0.573, 0.408, 0.47), 4.5, 8.0)
	add_child(frame)
	caption = UiKit.label("", 8, Color("ccc1a2"))
	caption.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	add_child(caption)
	hp_label = UiKit.label("", 22, Color("f0dfbc"), UiKit.serif())
	hp_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	add_child(hp_label)
	gui_input.connect(func(e): pointer.emit(self, e))
	resized.connect(_layout)

func element() -> Dictionary:
	return {"owner": owner_index, "hero": true}

func set_data(d: Dictionary) -> void:
	caption.text = String(d.label).replace("角色 · LP", "角色\nLP").replace(" Hero · LP", " Hero\nLP") if size.x < 60 else d.label
	hp_label.text = str(int(d.hp))
	if glow != d.valid:
		glow = d.valid
		queue_redraw()

func _layout() -> void:
	frame.size = size
	caption.position = Vector2(0, 3)
	caption.size = Vector2(size.x, 16)
	caption.add_theme_constant_override("line_spacing", -4)
	hp_label.position = Vector2(0, size.y * 0.5 - 8)
	hp_label.size = Vector2(size.x, 26)

func _draw() -> void:
	if glow:
		var r := Rect2(Vector2(-3, -3), size + Vector2(6, 6))
		draw_rect(r, Color(0.957, 0.788, 0.424, 0.6), false, 3.0)

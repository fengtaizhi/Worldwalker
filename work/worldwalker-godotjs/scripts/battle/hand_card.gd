class_name HandCard
extends Control
# Hand card (.card) in the mobile layout: 91×100, name (2 lines), deploy-time badge, art 48px, stats line.

signal pointer(view: Control, event: InputEvent)

var data: Dictionary = {}
var frame: Box
var name_label: Label
var time_badge: Label
var art: Control
var stats: Label

func _init(d: Dictionary) -> void:
	data = d
	custom_minimum_size = Vector2(91, 100)
	mouse_filter = Control.MOUSE_FILTER_STOP
	var spell: bool = d.kind != "unit"
	frame = Box.new()
	frame.set_radius(6.0)
	if spell:
		frame.fill(Color("496c60"), Color("233b38"), 140.0).border(Color("95bba2"), 1.0)
	else:
		frame.fill(Color("6c6853"), Color("303b3d"), 140.0).border(Color("b6a47a"), 1.0)
	add_child(frame)
	name_label = UiKit.label(d.name, 10, Color("fff0cf"))
	name_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	name_label.max_lines_visible = 2
	name_label.add_theme_constant_override("line_spacing", -3)
	add_child(name_label)
	time_badge = UiKit.label(d.time, 10, Color("f9e5b7"))
	var badge := UiKit.box(Color(0.075, 0.157, 0.165, 0.96), Color("a99c70"), 12, 1, Vector2(3, 0))
	time_badge.add_theme_stylebox_override("normal", badge)
	add_child(time_badge)
	art = CardArt.make(d.key, d.faction)
	add_child(art)
	stats = UiKit.label(d.stats, 12, Color("f6e4b8"), UiKit.serif())
	stats.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	add_child(stats)
	gui_input.connect(func(e): pointer.emit(self, e))
	resized.connect(_layout)
	set_selected(d.get("selected", false))

func element() -> Dictionary:
	return {"hand": int(data.id)}

func set_selected(on: bool) -> void:
	var spell: bool = data.kind != "unit"
	var border := Color("f1d6a5") if on else Color("95bba2") if spell else Color("b6a47a")
	frame.border(border, 2.0 if on else 1.0)

func set_waiting(on: bool) -> void:
	# .hand.waiting .card{filter:saturate(.35);opacity:.72}
	modulate = Color(0.78, 0.78, 0.78, 0.72) if on else Color.WHITE

func _layout() -> void:
	frame.size = size
	name_label.position = Vector2(4, 3)
	name_label.size = Vector2(size.x - 4 - 26, 25)
	time_badge.position = Vector2(size.x - time_badge.get_minimum_size().x - 3, 3)
	art.position = Vector2(4, 30)
	art.size = Vector2(size.x - 8, 48)
	stats.position = Vector2(0, 80)
	stats.size = Vector2(size.x, 16)

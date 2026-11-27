extends Control

signal entered(id)
var run = {}
var art = preload("res://assets/map.png")
var face_font: Font
var hover_id = ""
var locations = {}

func _ready():
	mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	custom_minimum_size = Vector2(1050, 570)

func _draw():
	draw_texture_rect(art, Rect2(Vector2.ZERO, size), false)
	draw_rect(Rect2(Vector2.ZERO, size), Color(0.13, 0.10, 0.06, 0.18))
	locations.clear()
	for n in run.get("visibleNodes", []):
		locations[n.id] = Vector2(float(n.x) / 1600 * size.x, float(n.y) / 650 * size.y)
	for n in run.get("visibleNodes", []):
		if n.id not in run.get("visited", []):
			continue
		for target in n.next:
			if locations.has(target):
				draw_dashed_line(locations[n.id], locations[target], Color("4c3c27"), 3, 8)
	var names = {"battle":"战", "elite":"精", "boss":"王", "rest":"泉", "chest":"箱", "camp":"织", "shop":"商"}
	for n in run.get("visibleNodes", []):
		var p = locations[n.id]
		var done = n.id in run.get("visited", [])
		var color = Color("dcceaa") if done else Color("f3e7c6")
		draw_circle(p, 27 if hover_id == n.id else 23, color)
		draw_arc(p, 25, 0, TAU, 48, Color("53442e"), 2)
		draw_string(face_font, p + Vector2(-9, 7), "✓" if done else names.get(n.type, "?"), HORIZONTAL_ALIGNMENT_LEFT, -1, 21, Color("3e3222"))
		draw_rect(Rect2(p + Vector2(-66, 31), Vector2(132, 26)), Color(0.91, 0.85, 0.67, 0.9))
		draw_string(face_font, p + Vector2(-60, 50), n.name, HORIZONTAL_ALIGNMENT_LEFT, 125, 17, Color("30291f"))

func _gui_input(event):
	if event is InputEventMouseMotion:
		hover_id = ""
		tooltip_text = ""
		for n in run.get("visibleNodes", []):
			if locations.has(n.id) and event.position.distance_to(locations[n.id]) < 35:
				hover_id = n.id
				tooltip_text = n.story + ("\n" + n.enemy.description if n.get("enemy") else "")
		queue_redraw()
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		if hover_id in run.get("frontier", []):
			entered.emit(hover_id)

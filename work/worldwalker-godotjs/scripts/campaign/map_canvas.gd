class_name MapCanvas
extends Control
# The chapter route map (#map in the web page), drawn from the controller's map view.
# Styles follow reference/campaign-css.txt (#campaignRoutes / #campaignMarkers).
# overview = true mirrors .route-overview: whole map fitted, labels hidden.

signal node_pressed(id: String)

var data: Dictionary = {}
var overview := false
var map_scale := 1.0          # map units -> pixels

const PARCHMENT := Color("eee2c4")
const EDGE := {
	"passed": [Color("34291f"), 2.5, 0.0, 1.0],
	"next": [Color("ffd467"), 3.5, 0.0, 1.0],
	"future": [Color("41352a"), 1.35, 3.0, 0.9],
	"closed": [Color("655a49"), 1.0, 2.5, 0.4]
}
const FACTION_STROKE := {"time": Color("7d3b30"), "beat": Color("365c70"), "spellcontrol": Color("3c5b41"), "arms": Color("684b2d"), "warband": Color("704860")}

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_PASS

func set_view(d: Dictionary, fit_overview: bool, scale_px: float) -> void:
	data = d
	overview = fit_overview
	map_scale = scale_px
	var extent: Array = d.extent
	custom_minimum_size = Vector2(extent[0], extent[1]) * map_scale
	size = custom_minimum_size
	queue_redraw()

func _p(x: float, y: float) -> Vector2:
	return Vector2(x, y) * map_scale

func marker_radius(m: Dictionary) -> float:
	if overview:
		return 14.0 if m.type == "trail" else 26.0
	if m.state == "available":
		return 50.0
	if m.type == "trail":
		return 17.0
	return 51.0 if m.type in ["camp", "boss"] else 44.0

func _draw() -> void:
	if data.is_empty():
		return
	draw_rect(Rect2(Vector2.ZERO, size), PARCHMENT)
	for e in data.edges:
		_draw_edge(e)
	var font := UiKit.sans()
	for m in data.markers:
		_draw_marker(m, font)

func _draw_edge(e: Dictionary) -> void:
	var style: Array = EDGE[e.style]
	var a := _p(e.from[0], e.from[1])
	var b := _p(e.to[0], e.to[1])
	var dx := (b.x - a.x) * 0.38
	var pts := PackedVector2Array()
	for i in 25:
		var t := i / 24.0
		var c1 := a + Vector2(dx, 0)
		var c2 := b - Vector2(dx, 0)
		pts.append(a.bezier_interpolate(c1, c2, b, t))
	var col: Color = style[0]
	col.a = style[3]
	if e.style == "next":
		draw_polyline(pts, Color("52361d"), style[1] + 2.0, true)
	if style[2] > 0.0:
		for i in range(0, pts.size() - 1):
			draw_dashed_line(pts[i], pts[i + 1], col, style[1], style[2], false, true)
	else:
		draw_polyline(pts, col, style[1], true)

func _draw_marker(m: Dictionary, font: Font) -> void:
	var c := _p(m.x, m.y)
	var r := marker_radius(m) * map_scale
	var alpha := 0.45 if m.state == "closed" else 1.0
	var fill := Color("eee0bd")
	var stroke := Color("6d634a")
	var stroke_w := 2.0
	if m.state == "available":
		fill = Color("ffdb72")
		stroke = Color("634019")
	elif m.state == "visited":
		fill = Color("cab78f")
	elif m.state == "future" and m.type == "camp":
		fill = Color("e0e9ce")
		stroke = Color("4d6f60")
		stroke_w = 3.0
	elif m.state == "future" and m.type == "routeEvent":
		fill = Color("e5d5ef")
		stroke = Color("6e527a")
	if m.toll and m.state not in ["available", "visited"]:
		fill = Color("f4c8a4")
		stroke = Color("853e24")
	if m.selected:
		stroke = Color("f8f4cf")
		stroke_w = 5.0
	# drop-shadow(0 3px 4px #0008)
	draw_circle(c + Vector2(0, 3), r, Color(0, 0, 0, 0.25 * alpha))
	if m.state == "available":
		draw_arc(c, 65.0 * map_scale, 0, TAU, 64, Color("fff1bc", alpha), 3.5 if m.selected else 2.0, true)
	draw_circle(c, r, Color(fill, alpha))
	draw_arc(c, r, 0, TAU, 48, Color(stroke, alpha), stroke_w, true)
	if overview and m.type == "trail":
		return
	var sym_px := int(maxf(9.0, (30.0 if m.type == "trail" else 39.0) * map_scale)) if not overview else int(maxf(8.0, 23.0 * map_scale))
	var sym_col := Color("3b2917") if m.state == "available" else Color("713319") if m.toll and m.state != "visited" else Color("3d3429")
	_centered(font, m.symbol, c, sym_px, Color(sym_col, alpha))
	if m.mark != "":
		var mp := c + _p(18, -17) if overview else c + Vector2(18, -17) * map_scale * 1.6
		var mk_px := int(maxf(8.0, (19.0 if overview else 31.0) * map_scale))
		var outline: Color = FACTION_STROKE.get(m.faction, Color("60533d"))
		_centered(font, m.mark, mp, mk_px, Color("fff4d7", alpha), outline, 6)
	if overview or (m.type == "trail" and not m.selected):
		return
	var lp := c + Vector2(0, (49.0 + 17.0) * map_scale)
	_centered(font, m.label, lp, int(maxf(9.0, 22.0 * map_scale)), Color("30271c", alpha), Color("f1dfb9", alpha), 6)

func _centered(font: Font, text: String, center: Vector2, px: int, color: Color, outline := Color(0, 0, 0, 0), outline_px := 0) -> void:
	var w := font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, px).x
	var at := Vector2(center.x - w / 2.0, center.y + px * 0.36)
	if outline_px > 0:
		draw_string_outline(font, at, text, HORIZONTAL_ALIGNMENT_LEFT, -1, px, outline_px, outline)
	draw_string(font, at, text, HORIZONTAL_ALIGNMENT_LEFT, -1, px, color)

func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and not event.pressed:
		var hit := _marker_at(event.position)
		if hit != "":
			node_pressed.emit(hit)

func _marker_at(pos: Vector2) -> String:
	var best := ""
	var best_d := INF
	for m in data.get("markers", []):
		var d := pos.distance_to(_p(m.x, m.y))
		if d <= maxf(14.0, marker_radius(m) * map_scale + 6.0) and d < best_d and m.state == "available":
			best = m.id
			best_d = d
	return best

func marker_position(id: String) -> Vector2:
	for m in data.get("markers", []):
		if m.id == id:
			return _p(m.x, m.y)
	return Vector2(-1, -1)

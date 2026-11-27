extends Control

signal picked(card)
signal dropped(data, side, slot)
var card = {}
var side = 0
var slot = -1
var hand = false
var selected = false
var now = 0.0
var turn_left = 0.0
var art: Texture2D
var face_font: Font
var hovered = false
var attack_left = -1.0

func _ready():
	custom_minimum_size = Vector2(138, 172)
	mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	mouse_entered.connect(func(): hovered = true; queue_redraw())
	mouse_exited.connect(func(): hovered = false; queue_redraw())

func update_card(value, image, time, remaining, active):
	card = value if value != null else {}
	art = image
	now = time
	turn_left = remaining
	selected = active
	tooltip_text = str(card.get("definition", {}).get("text", "空位：拖入手牌开始部署"))
	queue_redraw()

func _draw():
	var edge = Color("68cec3") if side == 0 else Color("c77d76")
	var body = Rect2(Vector2(3, 3), size - Vector2(6, 6))
	draw_style_box(box(Color("102031"), edge if selected or hovered else Color("3c4b59"), 3 if selected else 1), body)
	if card.is_empty():
		draw_string(face_font, Vector2(17, size.y / 2), "+  部署位置 %d" % (slot + 1), HORIZONTAL_ALIGNMENT_LEFT, -1, 15, Color("718897"))
		return
	var d = card.get("definition", {})
	if art:
		draw_texture_rect(art, Rect2(9, 34, size.x - 18, size.y - 79), false)
	var title = str(d.get("short", card.get("key", "")))
	draw_string(face_font, Vector2(11, 25), title, HORIZONTAL_ALIGNMENT_LEFT, size.x - 20, 16, Color("f4ead2"))
	var status = "%.1fs · %s" % [d.get("deploy", 0), "怪物" if d.get("kind") == "unit" else "魔法"]
	if not hand:
		if card.get("state") == "deploying":
			var left = maxf(0, float(card.get("readyAt", now)) - now)
			status = "部署 %.1fs%s" % [left, " !" if left > turn_left else ""]
			draw_rect(Rect2(9, size.y - 49, size.x - 18, 4), Color("21333e"))
			draw_rect(Rect2(9, size.y - 49, (size.x - 18) * clampf(1 - left / maxf(1, d.get("deploy", 1)), 0, 1), 4), edge)
		elif card.get("state") == "ready":
			status = "可攻击 ×%d" % card.get("charges", 0) if card.get("charges", 0) > 0 else "冷却 %.1fs" % maxf(0, float(card.get("rechargeAt", now)) - now)
		else:
			status = "效果结算中"
		if attack_left >= 0:
			status = "攻击预告 %.1fs" % attack_left
	draw_string(face_font, Vector2(11, size.y - 29), status, HORIZONTAL_ALIGNMENT_LEFT, size.x - 20, 13, edge)
	var stats = "魔法 / 术式"
	if d.get("kind") == "unit":
		stats = "攻 %d   血 %d" % [card.get("atk", d.get("atk", 0)), card.get("hp", d.get("hp", 0))]
		if card.get("shield", 0) > 0:
			stats += " 盾%d" % card.shield
	draw_string(face_font, Vector2(11, size.y - 10), stats, HORIZONTAL_ALIGNMENT_LEFT, size.x - 20, 14, Color("e7d8b5"))

func box(bg, border, width):
	var s = StyleBoxFlat.new()
	s.bg_color = bg
	s.border_color = border
	s.set_border_width_all(width)
	s.set_corner_radius_all(8)
	return s

func _gui_input(event):
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		picked.emit(card if not card.is_empty() else {"empty": true, "owner": side, "slot": slot})
		accept_event()

func _get_drag_data(_position):
	if card.is_empty() or side != 0:
		return null
	var preview = TextureRect.new()
	preview.texture = art
	preview.custom_minimum_size = Vector2(110, 110)
	preview.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	preview.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	preview.modulate.a = 0.85
	set_drag_preview(preview)
	return {"id": card.id, "hand": hand, "key": card.key}

func _can_drop_data(_position, data):
	return data is Dictionary and data.has("id") and ((side == 0 and card.is_empty() and slot >= 0) or (side == 1 and not card.is_empty()))

func _drop_data(_position, data):
	dropped.emit(data, side, slot)

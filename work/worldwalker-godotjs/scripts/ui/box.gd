class_name Box
extends ColorRect
# A panel drawn by shaders/panel.gdshader: rounded corners, CSS-style gradient, border and inset line.
# Children render normally on top.

const SHADER := preload("res://shaders/panel.gdshader")

func _init(a := Color(0.1, 0.1, 0.1), b = null, angle := 135.0, radius := 4.0) -> void:
	material = ShaderMaterial.new()
	material.shader = SHADER
	color = Color.WHITE
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	fill(a, b if b != null else a, angle)
	set_radius(radius)
	resized.connect(_sync_size)

# resized is only emitted inside the tree, so also sync when entering it (size may be set before add_child).
func _notification(what: int) -> void:
	if what == NOTIFICATION_ENTER_TREE:
		_sync_size()

func _sync_size() -> void:
	material.set_shader_parameter("size", size)

func fill(a: Color, b: Color, angle := 135.0) -> Box:
	material.set_shader_parameter("color_a", a)
	material.set_shader_parameter("color_b", b)
	material.set_shader_parameter("angle", angle)
	material.set_shader_parameter("radial", false)
	return self

func radial(inner: Color, outer: Color, center := Vector2(0.5, 0.5)) -> Box:
	material.set_shader_parameter("color_a", inner)
	material.set_shader_parameter("color_b", outer)
	material.set_shader_parameter("radial", true)
	material.set_shader_parameter("center_pos", center)
	return self

func set_radius(r: float) -> Box:
	material.set_shader_parameter("radius", r)
	return self

func border(c: Color, w := 1.0) -> Box:
	material.set_shader_parameter("border_color", c)
	material.set_shader_parameter("border_width", w)
	return self

func inner(c: Color, inset: float, r: float, dashed := false) -> Box:
	material.set_shader_parameter("inner_color", c)
	material.set_shader_parameter("inner_inset", inset)
	material.set_shader_parameter("inner_radius", r)
	material.set_shader_parameter("inner_dashed", dashed)
	return self

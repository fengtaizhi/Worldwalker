shader_type canvas_item;
// Rounded panel with a two-stop gradient (linear or radial), optional dashed inner border and outer glow-free border.
uniform vec2 size = vec2(100.0, 100.0);
uniform vec4 color_a : source_color = vec4(0.1, 0.1, 0.1, 1.0);
uniform vec4 color_b : source_color = vec4(0.1, 0.1, 0.1, 1.0);
uniform float angle = 135.0;          // CSS linear-gradient angle in degrees
uniform bool radial = false;          // radial-gradient(ellipse at center_pos, a, b)
uniform vec2 center_pos = vec2(0.5, 0.5);
uniform float radius = 4.0;
uniform vec4 border_color : source_color = vec4(0.0);
uniform float border_width = 0.0;
uniform vec4 inner_color : source_color = vec4(0.0);   // inset decorative border (duel mat, empty slots)
uniform float inner_inset = 0.0;
uniform float inner_radius = 0.0;
uniform bool inner_dashed = false;

float rounded(vec2 p, vec2 half_size, float r) {
	vec2 q = abs(p) - half_size + vec2(r);
	return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void fragment() {
	vec2 px = UV * size;
	vec2 c = px - size * 0.5;
	float d = rounded(c, size * 0.5, radius);
	if (d > 0.5) discard;
	float t;
	if (radial) {
		vec2 q = (UV - center_pos) / vec2(0.5, 0.5);
		t = clamp(length(q), 0.0, 1.0);
	} else {
		float a = radians(angle);
		vec2 dir = vec2(sin(a), -cos(a));
		float span = abs(size.x * dir.x) + abs(size.y * dir.y);
		t = clamp(dot(c, dir) / span + 0.5, 0.0, 1.0);
	}
	vec4 col = mix(color_a, color_b, t);
	if (inner_inset > 0.0 && inner_color.a > 0.0) {
		float di = rounded(c, size * 0.5 - vec2(inner_inset), inner_radius);
		float line = 1.0 - smoothstep(0.0, 1.0, abs(di));
		if (inner_dashed) line *= step(0.5, fract((px.x + px.y) / 6.0));
		col = mix(col, vec4(inner_color.rgb, 1.0), line * inner_color.a);
	}
	if (border_width > 0.0) {
		float edge = smoothstep(-border_width - 0.5, -border_width + 0.5, d);
		col = mix(col, vec4(border_color.rgb, 1.0), edge * border_color.a);
	}
	col.a *= 1.0 - smoothstep(-0.5, 0.5, d);
	COLOR = col;
}

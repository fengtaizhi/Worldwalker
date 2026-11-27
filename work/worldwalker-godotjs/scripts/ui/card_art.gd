class_name CardArt
extends RefCounted
# Card artwork lookup, matching the web page's CSS rules:
#   faction art (warband / arms / orbit) > Weave list > neutral list > Snowline column > Tree Shadow column > Ember column.
# The shared portrait sheet assets/art/factions.png has three columns: Ember, Snowline, Tree Shadow.

const WEAVE := ["spark", "filament", "shell", "pulse", "mend", "knot", "meshling", "weaveanchor", "weaveloom", "weaveseed"]
const NEUTRAL := ["traveler", "understudy", "courier", "tomorrow", "contract", "evacuate", "offbeat", "monument", "siegewalker", "fracture", "lantern", "broker", "wayfarer", "sundial"]
const SNOWLINE := ["vanguard", "bulwark", "medic", "veteran", "breaker", "relief", "command"]
const SHADOW := ["patrol", "scribe", "rewinder", "edict", "reprieve", "arbiter", "delaynote", "ceasefire", "borrowed", "archive", "seal", "recorder"]
# CSS background-position for the faction-specific images (x%, y%).
const FACTION_FOCUS := {"warband": Vector2(0.5, 0.3), "arms": Vector2(0.5, 0.5), "orbit": Vector2(0.5, 0.42)}

static var _cache := {}

static func _load(name: String) -> Texture2D:
	if not _cache.has(name):
		var path := "res://assets/art/%s" % name
		_cache[name] = load(path)
	return _cache[name]

# Returns {texture, focus}: a texture (possibly an AtlasTexture column) and the CSS focus point used for "cover".
static func lookup(key: String, faction: String) -> Dictionary:
	if FACTION_FOCUS.has(faction):
		return {"texture": _load(faction + ".webp"), "focus": FACTION_FOCUS[faction]}
	if key in WEAVE:
		return {"texture": _load("weave.png"), "focus": Vector2(0.5, 0.5)}
	if key in NEUTRAL:
		return {"texture": _load("neutral.png"), "focus": Vector2(0.5, 0.5)}
	var column := 1 if key in SNOWLINE else 2 if key in SHADOW else 0
	var cache_key := "factions:%d" % column
	if not _cache.has(cache_key):
		var sheet := _load("factions.png")
		var atlas := AtlasTexture.new()
		atlas.atlas = sheet
		var w := sheet.get_width() / 3.0
		atlas.region = Rect2(w * column, 0, w, sheet.get_height())
		_cache[cache_key] = atlas
	return {"texture": _cache[cache_key], "focus": Vector2(0.5, 0.5), "stretch": true}

# A control that draws the art like CSS background-size: cover with a focus point, clipped to its rect.
static func make(key: String, faction: String) -> Control:
	var view := ArtView.new()
	view.set_art(key, faction)
	return view

class ArtView extends Control:
	var texture: Texture2D
	var focus := Vector2(0.5, 0.5)
	var stretch := false
	var art_key := ""

	func _init() -> void:
		clip_contents = true
		mouse_filter = Control.MOUSE_FILTER_IGNORE

	func set_art(key: String, faction: String) -> void:
		if key == art_key:
			return
		art_key = key
		var info := CardArt.lookup(key, faction)
		texture = info.texture
		focus = info.focus
		stretch = info.get("stretch", false)
		queue_redraw()

	func _draw() -> void:
		if texture == null or size.x <= 0 or size.y <= 0:
			return
		if stretch:
			# CSS background-size: 300% 100% — each sheet column is stretched to the element.
			draw_texture_rect(texture, Rect2(Vector2.ZERO, size), false)
			return
		var ts := texture.get_size()
		var scale := maxf(size.x / ts.x, size.y / ts.y)
		var drawn := ts * scale
		var offset := (size - drawn) * focus
		draw_texture_rect(texture, Rect2(offset, drawn), false)

class_name UiKit
extends RefCounted
# Fonts, colours and widget styles taken from the web battle page CSS (reference/battle-css.txt).

const TEXT := Color("e8e4d8")
const MUTED := Color("9aa5a4")
const GOLD := Color("cfb684")
const MINT := Color("94d1c9")
const RED := Color("dc9890")
const BG := Color("0e1416")

static var _sans: Font
static var _serif: Font

# Bundled fonts (assets/fonts, SIL OFL; licences alongside) so Windows and Android render the same:
#   思源黑体 Noto Sans SC for the page text (the web's "Microsoft YaHei"),
#   霞鹜文楷 LXGW WenKai Lite for the title screen (the web's KaiTi).
# Symbols the CJK faces lack (⚔ ♨ ✥ ⌘ …) fall back to the system symbol/emoji fonts.
static var NOTO_SC: Font
static var WENKAI: Font

static var _symbols: SystemFont
static var _latin: SystemFont
static var _english := false

static func _symbol_font() -> SystemFont:
	if _symbols == null:
		NOTO_SC = load("res://assets/fonts/NotoSansSC-Regular.otf")
		WENKAI = load("res://assets/fonts/LXGWWenKaiLite-Regular.ttf")
		_symbols = SystemFont.new()
		_symbols.font_names = PackedStringArray(["Segoe UI Emoji", "Segoe UI Symbol", "Noto Sans Symbols", "Noto Sans Symbols 2", "Noto Color Emoji", "sans-serif"])
		NOTO_SC.fallbacks = [_symbols]
		WENKAI.fallbacks = [NOTO_SC]
	return _symbols

# One FontVariation is shared by every control; switching language swaps its base face.
static func sans() -> Font:
	if _sans == null:
		_symbol_font()
		_sans = FontVariation.new()
		set_language(_english)
	return _sans

# English text puts the system Latin face first (Segoe UI / Roboto) so punctuation such as ’ is not
# drawn full-width by the CJK face; Chinese uses the bundled 思源黑体 throughout.
static func set_language(english: bool) -> void:
	_english = english
	if _sans == null:
		return
	if english:
		if _latin == null:
			_latin = SystemFont.new()
			_latin.font_names = PackedStringArray(["Segoe UI", "Roboto", "sans-serif"])
			_latin.fallbacks = [NOTO_SC]
		(_sans as FontVariation).base_font = _latin
	else:
		(_sans as FontVariation).base_font = NOTO_SC

static func serif() -> Font:
	if _serif == null:
		var f := SystemFont.new()
		f.font_names = PackedStringArray(["Georgia", "Noto Serif", "serif"])
		f.fallbacks = [sans()]
		_serif = f
	return _serif

static var _kai: Font

# Title screen lettering (KaiTi, font-weight 900 in the shell CSS): 霞鹜文楷 with synthetic bold.
static func kai() -> Font:
	if _kai == null:
		_symbol_font()
		var f := FontVariation.new()
		f.base_font = WENKAI
		f.variation_embolden = 0.6
		_kai = f
	return _kai

static func box(bg: Color, border: Color, radius := 3, width := 1, pad := Vector2(9, 4)) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.border_color = border
	s.set_border_width_all(width)
	s.set_corner_radius_all(radius)
	s.content_margin_left = pad.x
	s.content_margin_right = pad.x
	s.content_margin_top = pad.y
	s.content_margin_bottom = pad.y
	s.anti_aliasing = true
	return s

static func theme() -> Theme:
	var t := Theme.new()
	t.default_font = sans()
	t.default_font_size = 12
	# button: linear-gradient(#2b3335,#1a2225), border #62645b, hover border #c7b181; disabled opacity .38
	t.set_stylebox("normal", "Button", box(Color("232b2d"), Color("62645b")))
	t.set_stylebox("hover", "Button", box(Color("3b4545"), Color("c7b181")))
	t.set_stylebox("pressed", "Button", box(Color("3b4545"), Color("c7b181")))
	t.set_stylebox("disabled", "Button", box(Color(0.137, 0.169, 0.176, 0.38), Color(0.384, 0.392, 0.357, 0.38)))
	t.set_stylebox("focus", "Button", StyleBoxEmpty.new())
	t.set_color("font_color", "Button", TEXT)
	t.set_color("font_hover_color", "Button", TEXT)
	t.set_color("font_pressed_color", "Button", TEXT)
	t.set_color("font_disabled_color", "Button", Color(0.91, 0.894, 0.847, 0.38))
	t.set_font_size("font_size", "Button", 11)
	t.set_color("font_color", "Label", TEXT)
	t.set_stylebox("normal", "OptionButton", box(Color("0b1729"), Color("465e77"), 4, 1, Vector2(7, 5)))
	t.set_stylebox("hover", "OptionButton", box(Color("13223a"), Color("c7b181"), 4, 1, Vector2(7, 5)))
	t.set_stylebox("pressed", "OptionButton", box(Color("13223a"), Color("c7b181"), 4, 1, Vector2(7, 5)))
	t.set_font_size("font_size", "OptionButton", 11)
	t.set_stylebox("panel", "PopupMenu", box(Color("101e32"), Color("59789a"), 4, 1, Vector2(4, 4)))
	t.set_font_size("font_size", "PopupMenu", 13)
	t.set_stylebox("panel", "ScrollContainer", StyleBoxEmpty.new())
	return t

# button.primary: linear-gradient(140deg,#d3bf92,#a78b5e); border #efddaf; colour #191e20
static func primary(b: Button) -> Button:
	b.add_theme_stylebox_override("normal", box(Color("bda578"), Color("efddaf")))
	b.add_theme_stylebox_override("hover", box(Color("d3bf92"), Color("efddaf")))
	b.add_theme_stylebox_override("pressed", box(Color("a78b5e"), Color("efddaf")))
	b.add_theme_stylebox_override("disabled", box(Color(0.741, 0.647, 0.471, 0.38), Color(0.937, 0.867, 0.686, 0.38)))
	for c in ["font_color", "font_hover_color", "font_pressed_color"]:
		b.add_theme_color_override(c, Color("191e20"))
	b.add_theme_color_override("font_disabled_color", Color(0.098, 0.118, 0.125, 0.5))
	return b

static func plain(b: Button) -> Button:
	# Text-only button (e.g. #cancelSelection): no border or background.
	for s in ["normal", "hover", "pressed", "disabled", "focus"]:
		b.add_theme_stylebox_override(s, StyleBoxEmpty.new())
	return b

static func label(text := "", px := 12, color := TEXT, font: Font = null) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", px)
	l.add_theme_color_override("font_color", color)
	if font != null:
		l.add_theme_font_override("font", font)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

static func button(text: String, px := 11) -> Button:
	var b := Button.new()
	b.text = text
	b.add_theme_font_size_override("font_size", px)
	b.focus_mode = Control.FOCUS_NONE
	return b

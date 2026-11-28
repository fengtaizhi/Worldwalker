extends Node
# Player preferences (autoload "Prefs"), as the player shell keeps them:
#   ww-player-v1:preferences  {language, sound, volume, motion}, first run defaults to English
#   ww-player-v1:tutorial-complete
# stored together in user://preferences.json.
# Test runs (-- --smoke, --*-test, --shot) use Chinese unless -- --lang=en is given, and never save.

signal changed

const PATH := "user://preferences.json"

var language := "en"
var sound := true
var volume := 0.35
var motion := true
var tutorial_complete := false
var testing := false
# What the title screen's Start opens next ("tutorial" until it has been completed once).
var launch := ""

func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		if a == "--smoke" or a == "--shot" or a == "--practice" or a.ends_with("-test") or a.ends_with("-test-logic"):
			testing = true
	if testing:
		language = "zh"
	else:
		_load()
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--lang="):
			language = "en" if a.substr(7) == "en" else "zh"
	apply()

func _load() -> void:
	if not FileAccess.file_exists(PATH):
		return
	var d = JSON.parse_string(FileAccess.get_file_as_string(PATH))
	if typeof(d) != TYPE_DICTIONARY:
		return
	language = "en" if d.get("language", "en") == "en" else "zh"
	sound = bool(d.get("sound", true))
	volume = clampf(float(d.get("volume", 0.35)), 0.0, 1.0)
	motion = bool(d.get("motion", true))
	tutorial_complete = bool(d.get("tutorialComplete", false))

func save() -> void:
	if testing:
		return
	var f := FileAccess.open(PATH, FileAccess.WRITE)
	f.store_string(JSON.stringify({"language": language, "sound": sound, "volume": volume, "motion": motion, "tutorialComplete": tutorial_complete}))
	f.close()

# settings.oninput: store, relabel, and pass to the open game.
func set_values(lang: String, snd: bool, vol: float, mot: bool) -> void:
	language = "en" if lang == "en" else "zh"
	sound = snd
	volume = clampf(vol, 0.0, 1.0)
	motion = mot
	save()
	apply()
	changed.emit()

func finish_tutorial() -> void:
	tutorial_complete = true
	save()

func apply() -> void:
	get_node("/root/Rules").set_lang(language)
	UiKit.set_language(language == "en")

func en() -> bool:
	return language == "en"

func t(zh: String, english: String) -> String:
	return english if language == "en" else zh

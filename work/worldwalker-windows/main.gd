extends Control
var web: Control
var loaded := false
var export_battle_state := false
const STATE_PATH := "user://battle-state.json"
func _ready():
	Engine.max_fps = 30
	get_tree().auto_accept_quit = false
	get_window().min_size = Vector2i(960, 640)
	web = ClassDB.instantiate("WebView")
	web.set("url", "res://web/index.html")
	web.set("data_directory", "user://webview")
	web.set("full_window_size", true)
	web.set("autoplay", true)
	web.set("devtools", false)
	web.set("forward_input_events", false)
	web.set("zoom_hotkeys", false)
	web.connect("ipc_message", _on_message)
	web.connect("page_load_finished", _on_loaded)
	add_child(web)
	get_window().focus_exited.connect(_pause)
	export_battle_state = "--battle-state" in OS.get_cmdline_user_args()
	if export_battle_state:
		var timer := Timer.new()
		timer.wait_time = 0.5
		timer.timeout.connect(_request_battle_state)
		add_child(timer)
		timer.start()
		print("WORLDWALKER_STATE_PATH ", ProjectSettings.globalize_path(STATE_PATH))
func _on_loaded(_url: String):
	loaded = true
	print("WORLDWALKER_PAGE_READY")
func _pause():
	if loaded:
		web.call("eval", "window.WorldwalkerDesktop?.suspend()")
func _request_battle_state():
	if loaded:
		web.call("eval", "window.WorldwalkerDesktop?.exportBattleState()")

func _save_battle_state(snapshot: Dictionary):
	snapshot["updatedAtUnixMs"] = int(Time.get_unix_time_from_system() * 1000)
	var file := FileAccess.open(STATE_PATH + ".tmp", FileAccess.WRITE)
	if file == null:
		return
	file.store_string(JSON.stringify(snapshot))
	file.close()
	DirAccess.rename_absolute(ProjectSettings.globalize_path(STATE_PATH + ".tmp"), ProjectSettings.globalize_path(STATE_PATH))

func _on_message(message: String):
	var payload = JSON.parse_string(message)
	if not payload is Dictionary or payload.get("host") != "worldwalker":
		return
	match payload.get("action"):
		"exit": get_tree().quit()
		"fullscreen":
			var mode = DisplayServer.window_get_mode()
			DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if mode == DisplayServer.WINDOW_MODE_FULLSCREEN else DisplayServer.WINDOW_MODE_FULLSCREEN)
		"ready": print("WORLDWALKER_HOST_READY")
		"battle-state":
			var snapshot = payload.get("snapshot")
			if export_battle_state and snapshot is Dictionary:
				_save_battle_state(snapshot)
func _notification(what):
	if what == NOTIFICATION_WM_CLOSE_REQUEST:
		get_tree().quit()

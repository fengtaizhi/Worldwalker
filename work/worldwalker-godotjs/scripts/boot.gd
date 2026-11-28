extends Control
# Boot scene.
#   -- --smoke        run the rules smoke test, write user://smoke.json and quit
#   (no flag)         open the phase-one battle view

func _ready() -> void:
	if "--smoke" in OS.get_cmdline_user_args():
		var text: String = get_node("/root/Rules").smoke()
		var file := FileAccess.open("user://smoke.json", FileAccess.WRITE)
		file.store_string(text)
		file.close()
		print("SMOKE ", ProjectSettings.globalize_path("user://smoke.json"))
		get_tree().quit()
		return
	if "--controller-test" in OS.get_cmdline_user_args():
		var text: String = get_node("/root/Rules").controller_test()
		var file := FileAccess.open("user://controller.json", FileAccess.WRITE)
		file.store_string(text)
		file.close()
		print("CONTROLLER ", text.left(400))
		get_tree().quit()
		return
	if "--campaign-test-logic" in OS.get_cmdline_user_args():
		var text2: String = get_node("/root/Rules").campaign_test()
		print("CAMPAIGN LOGIC ", text2.left(600))
		get_tree().quit()
		return
	if "--tutorial-test-logic" in OS.get_cmdline_user_args():
		print("TUTORIAL LOGIC ", get_node("/root/Rules").tutorial_test())
		get_tree().quit()
		return
	var args := OS.get_cmdline_user_args()
	var scene := "res://scenes/menu_screen.tscn"
	for a in ["--practice", "--shot", "--input-test", "--fx-test", "--tutorial-test"]:
		if a in args:
			scene = "res://scenes/battle_screen.tscn"
	for a in ["--campaign", "--campaign-test", "--chapter-two-test"]:
		if a in args:
			scene = "res://scenes/campaign_screen.tscn"
	get_tree().change_scene_to_file.call_deferred(scene)


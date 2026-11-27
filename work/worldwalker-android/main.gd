extends Node
func _ready():
	Engine.max_fps = 10
	get_tree().auto_accept_quit = false
	if Engine.has_singleton("WorldwalkerWeb"):
		Engine.get_singleton("WorldwalkerWeb").openGame()
	else:
		var label = Label.new()
		label.text = "Worldwalker Android host\nExport and run on Android.\nThe desktop HTML edition is supplied separately."
		label.position = Vector2(30, 30)
		add_child(label)

extends SceneTree

func _initialize():
	var file = FileAccess.open("res://THIRD_PARTY_NOTICES.txt", FileAccess.WRITE)
	file.store_string("Godot Engine 4.7\n" + Engine.get_license_text() + "\n\n" + JSON.stringify(Engine.get_copyright_info(), "  ") + "\n\n" + JSON.stringify(Engine.get_license_info(), "  "))
	file.store_string("\n\nNode.js 24.19.0: see runtime/LICENSE-node.txt\nhttps://raw.githubusercontent.com/nodejs/node/v24.19.0/LICENSE\n\nSystem fonts are used via Windows; no Microsoft font files are redistributed.\n")
	file.close()
	quit()

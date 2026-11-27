extends Node
func _ready():
	var probe = get_node("Probe")
	print("echo=", probe.echo(21))
	var j = probe.make_json()
	print("json=", j, " parsed=", JSON.parse_string(j))
	print("take=", probe.take(JSON.stringify({"a": 1, "b": [1, 2], "c": "中文"})))
	get_tree().quit()

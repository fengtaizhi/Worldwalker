extends Control

const CardView = preload("res://card.gd")
const MapView = preload("res://map.gd")
var font: SystemFont
var pipe: FileAccess
var error_pipe: FileAccess
var read_buffer = PackedByteArray()
var child_pid = -1
var connected = false
var busy = false
var pending = []
var elapsed = 0.0
var boot_elapsed = 0.0
var state = {}
var cards = {}
var schema = []
var campaign_fields = []
var defaults = {}
var effect_names = {}
var screen = ""
var root_box: VBoxContainer
var notice: Label
var clock_label: Label
var hero_labels = []
var boards = []
var hand_box: HBoxContainer
var hand_signature = ""
var side_box: VBoxContainer
var sidebar_signature = ""
var pause_button: Button
var plan_label: Label
var log_label: Label
var selected_id = -1
var pending_slot = -1
var pending_enemy = -1
var selected_action = {}
var art_cache = {}
var modal: Window
var modal_signature = ""
var trigger_checks = {}
var trigger_options = {}
var order_ids = []
var last_feedback = 0
var last_hit = 0
var sound_enabled = true
var sfx: AudioStreamPlayer
var campaign_signature = ""
var auto_smoke = false
var smoke_stage = 0
var smoke_time = 0.0
var capture_busy = false

func _ready():
	font = SystemFont.new()
	font.font_names = PackedStringArray(["Microsoft YaHei UI", "Microsoft YaHei", "Segoe UI"])
	var t = Theme.new()
	t.default_font = font
	t.default_font_size = 17
	t.set_stylebox("normal", "Button", panel_style(Color("1b3041"), Color("52616a")))
	t.set_stylebox("hover", "Button", panel_style(Color("284554"), Color("c6ad78")))
	t.set_stylebox("pressed", "Button", panel_style(Color("305b61"), Color("78d6c9")))
	t.set_stylebox("disabled", "Button", panel_style(Color("15212d"), Color("29333c")))
	t.set_color("font_color", "Button", Color("ede7d6"))
	t.set_color("font_color", "Label", Color("d6dcd9"))
	t.set_stylebox("panel", "PanelContainer", panel_style(Color("101e2d"), Color("344554")))
	t.set_constant("separation", "VBoxContainer", 9)
	t.set_constant("separation", "HBoxContainer", 9)
	theme = t
	sfx = AudioStreamPlayer.new()
	add_child(sfx)
	get_tree().auto_accept_quit = false
	auto_smoke = "--smoke" in OS.get_cmdline_user_args()
	show_loading("正在连接本地规则引擎…")
	var base = ProjectSettings.globalize_path("res://").trim_suffix("/") + "/" if OS.has_feature("editor") else OS.get_executable_path().get_base_dir() + "/"
	var save = ProjectSettings.globalize_path("user://campaign.json")
	if auto_smoke:
		save = ProjectSettings.globalize_path("user://smoke-campaign.json")
	var process = OS.execute_with_pipe(base + "runtime/node.exe", PackedStringArray([base + "rules/bridge.cjs", save]), false)
	child_pid = process.get("pid", -1)
	pipe = process.get("stdio")
	error_pipe = process.get("stderr")
	if auto_smoke:
		print("SMOKE rules process: ", child_pid, " root: ", base)
	if child_pid < 0:
		show_loading("规则引擎启动失败，请保留 runtime 与 rules 文件夹。")

func panel_style(bg, border):
	var s = StyleBoxFlat.new()
	s.bg_color = bg
	s.border_color = border
	s.set_border_width_all(1)
	s.set_corner_radius_all(8)
	s.content_margin_left = 12
	s.content_margin_right = 12
	s.content_margin_top = 8
	s.content_margin_bottom = 8
	return s

func label(text_value, size_value = 17):
	var l = Label.new()
	l.text = text_value
	l.add_theme_font_size_override("font_size", size_value)
	return l

func paragraph(text_value, size_value = 17):
	var l = label(text_value, size_value)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return l

func button(text_value, callback, width = 0):
	var b = Button.new()
	b.text = text_value
	b.custom_minimum_size = Vector2(width, 39)
	b.pressed.connect(callback)
	return b

func clear_children(parent):
	for c in parent.get_children():
		parent.remove_child(c)
		c.queue_free()

func new_screen():
	if is_instance_valid(root_box):
		remove_child(root_box)
		root_box.queue_free()
	root_box = VBoxContainer.new()
	add_child(root_box)
	root_box.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root_box.offset_left = 24
	root_box.offset_top = 18
	root_box.offset_right = -24
	root_box.offset_bottom = -18

func show_loading(message):
	new_screen()
	root_box.add_child(label("行走异度", 44))
	root_box.add_child(label(message, 21))

func send(m):
	pending.append(m)

func _process(dt):
	elapsed += dt
	boot_elapsed += dt
	read_pipe()
	if auto_smoke:
		smoke_time += dt
		smoke_driver()
	if busy:
		return
	var m = {}
	if not connected:
		if elapsed < 0.4:
			return
		m = {"op":"hello"}
	elif pending.size() > 0:
		m = pending.pop_front()
	elif elapsed >= 0.1:
		m = {"op":"poll", "dt":minf(elapsed, 0.2)}
	else:
		return
	elapsed = 0
	busy = true
	if pipe:
		pipe.store_string(JSON.stringify(m) + "\n")
		if pipe.get_error() != OK:
			busy = false
			show_loading("本地规则进程已断开，请重新启动游戏。")

func read_pipe():
	if not pipe:
		return
	for i in range(128):
		var chunk = pipe.get_buffer(65536)
		if chunk.is_empty():
			break
		read_buffer.append_array(chunk)
		var end = read_buffer.find(10)
		while end >= 0:
			var message = read_buffer.slice(0, end)
			read_buffer = read_buffer.slice(end + 1)
			receive(message)
			end = read_buffer.find(10)
	if error_pipe:
		var errors = error_pipe.get_buffer(8192)
		if not errors.is_empty():
			push_error(errors.get_string_from_utf8())

func receive(body):
	busy = false
	var data = JSON.parse_string(body.get_string_from_utf8())
	if not data is Dictionary:
		return
	connected = true
	state = data
	if data.has("cards"):
		cards = data.cards
		schema = data.schema
		campaign_fields = data.campaignFields
		defaults = data.defaults
		effect_names = data.effectNames
	if data.has("error"):
		if is_instance_valid(notice):
			notice.text = data.error
		if is_instance_valid(modal):
			modal.title = "请调整选择 · " + data.error
	if data.mode != screen:
		screen = data.mode
		hand_signature = ""
		sidebar_signature = ""
		campaign_signature = ""
		close_modal()
		if screen == "menu":
			build_menu()
		elif screen == "battle":
			last_feedback = 0
			last_hit = 0
			build_battle()
	if screen == "battle":
		refresh_battle(data.battle)
	elif screen == "campaign":
		var sig = JSON.stringify(data.run)
		if sig != campaign_signature:
			campaign_signature = sig
			build_campaign(data.run)
	if not data.get("notice", "").is_empty() and is_instance_valid(notice):
		notice.text = data.notice

func build_menu():
	new_screen()
	var row = HBoxContainer.new()
	root_box.add_child(row)
	row.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var art = TextureRect.new()
	art.texture = preload("res://assets/weave-art-v1.png")
	art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	art.custom_minimum_size.x = 640
	art.size_flags_vertical = Control.SIZE_EXPAND_FILL
	row.add_child(art)
	var panel = VBoxContainer.new()
	panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(panel)
	panel.add_child(label("WORLDWALKER  /  GODOT", 16))
	panel.add_child(label("行走异度", 54))
	panel.add_child(paragraph("让时间成为你的资源。\n部署，等待，在回合终结之前改变战局。", 21))
	panel.add_child(HSeparator.new())
	var selectors = HBoxContainer.new()
	panel.add_child(selectors)
	var a = deck_select(0)
	var b = deck_select(1)
	selectors.add_child(a)
	selectors.add_child(label("对阵"))
	selectors.add_child(b)
	var start = func(ai):
		selected_id = -1
		send({"op":"duel", "ai":ai, "decks":[a.get_item_metadata(a.selected), b.get_item_metadata(b.selected)]})
	panel.add_child(button("开始对战", func(): start.call(false)))
	panel.add_child(button("双 AI 对战", func(): start.call(true)))
	panel.add_child(button("新战役 · 断网余响", func(): send({"op":"campaign", "seed":int(state.rules.get("seed", 42))})))
	if state.get("hasRun"):
		panel.add_child(button("继续战役", func(): send({"op":"resume_campaign"})))
	if state.get("hasBattle"):
		panel.add_child(button("返回当前对局", func(): send({"op":"resume_battle"})))
	panel.add_child(button("规则与战役设置", settings_dialog))
	panel.add_child(button("卡牌图鉴 · 64 张", catalog_dialog))
	panel.add_child(button("自由构筑 · 编辑卡组", deck_editor))
	panel.add_child(button("操作说明", help_dialog))
	var audio_toggle = CheckButton.new()
	audio_toggle.text = "音效"
	audio_toggle.button_pressed = sound_enabled
	audio_toggle.toggled.connect(func(v): sound_enabled = v)
	panel.add_child(audio_toggle)
	panel.add_child(paragraph("Godot 原生界面实验版 · 简化响应回合制\n鼠标拖牌 / 点击操作 · 空格键战术暂停", 15))
	notice = paragraph("")
	root_box.add_child(notice)

func deck_select(side):
	var select = OptionButton.new()
	var keys = ["weave", "time", "beat", "spellcontrol", "control"]
	var names = ["魔网 · 重织", "烬契 · 灰烬", "雪线 · 轮换", "树影 · 术式控制", "树影 · 旧版控制"]
	for key in state.rules.get("savedDecks", {}):
		keys.append(key)
		names.append(state.rules.savedDecks[key].name)
	for i in range(keys.size()):
		select.add_item(names[i])
		select.set_item_metadata(i, keys[i])
	var current = state.rules.get("deckTypes", ["weave", "time"])[side]
	select.select(maxi(0, keys.find(current)))
	select.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return select

func build_battle():
	new_screen()
	var bar = HBoxContainer.new()
	root_box.add_child(bar)
	bar.add_child(button("主菜单", func(): send({"op":"menu"})))
	clock_label = label("", 22)
	clock_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bar.add_child(clock_label)
	pause_button = button("战术暂停", func(): send({"op":"pause"}))
	bar.add_child(pause_button)
	bar.add_child(button("撤销", func(): send({"op":"undo"})))
	bar.add_child(button("清空计划", func(): send({"op":"clear"})))
	bar.add_child(button("结束回合", func(): send({"op":"end"})))
	bar.add_child(button("?", help_dialog))
	var columns = HBoxContainer.new()
	columns.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root_box.add_child(columns)
	var field = VBoxContainer.new()
	field.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	columns.add_child(field)
	hero_labels = [null, null]
	boards = [[], []]
	for owner in [1, 0]:
		var heading = HBoxContainer.new()
		field.add_child(heading)
		hero_labels[owner] = label("", 20)
		hero_labels[owner].size_flags_horizontal = Control.SIZE_EXPAND_FILL
		heading.add_child(hero_labels[owner])
		if owner == 1:
			heading.add_child(button("攻击敌方角色", attack_hero))
		heading.add_child(button("墓地", func(): zone_dialog(owner, "grave")))
		heading.add_child(button("除外", func(): zone_dialog(owner, "exiled")))
		var board_scroll = ScrollContainer.new()
		board_scroll.custom_minimum_size.y = 184
		board_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
		field.add_child(board_scroll)
		var row = HBoxContainer.new()
		board_scroll.add_child(row)
		row.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var count = state.battle.players[owner].board.size()
		for i in range(count):
			var card = make_card({}, owner, i, false)
			row.add_child(card)
			card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			boards[owner].append(card)
		if owner == 1:
			plan_label = paragraph("", 16)
			plan_label.custom_minimum_size.y = 46
			field.add_child(plan_label)
	field.add_child(label("手牌 · 拖入空位部署 / 点击查看效果", 16))
	var hand_scroll = ScrollContainer.new()
	hand_scroll.custom_minimum_size.y = 195
	hand_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	field.add_child(hand_scroll)
	hand_box = HBoxContainer.new()
	hand_scroll.add_child(hand_box)
	log_label = paragraph("", 13)
	field.add_child(log_label)
	var side_panel = PanelContainer.new()
	side_panel.custom_minimum_size.x = 320
	columns.add_child(side_panel)
	var side_scroll = ScrollContainer.new()
	side_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	side_panel.add_child(side_scroll)
	side_box = VBoxContainer.new()
	side_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	side_scroll.add_child(side_box)
	notice = paragraph("拖入手牌后，点击执行计划并继续。", 16)
	root_box.add_child(notice)

func make_card(value, owner, slot, hand):
	var c = CardView.new()
	c.face_font = font
	c.side = owner
	c.slot = slot
	c.hand = hand
	c.card = value
	c.picked.connect(pick_card)
	c.dropped.connect(drop_card)
	return c

func get_art(key):
	if art_cache.has(key):
		return art_cache[key]
	var f = cards.get(key, {}).get("faction", "")
	var result: Texture2D
	if f == "weave":
		result = preload("res://assets/weave-art-v1.png")
	elif f == "neutral":
		result = preload("res://assets/neutral-art-v1.png")
	else:
		var atlas = preload("res://assets/factions.png")
		var part = AtlasTexture.new()
		part.atlas = atlas
		var index = 1 if f == "garrison" else (2 if f in ["chronicle", "spellchronicle"] else 0)
		part.region = Rect2(index * atlas.get_width() / 3.0, 0, atlas.get_width() / 3.0, atlas.get_height())
		result = part
	art_cache[key] = result
	return result

func refresh_battle(b):
	clock_label.text = "第 %d 回合 · %s  %.1fs  |  全局 %.0fs" % [b.turn, "我方" if b.active == 0 else "对手", b.left, b.totalLeft]
	pause_button.text = "执行计划并继续" if b.planning else ("战术暂停" if b.running else "继续")
	pause_button.disabled = b.ended or b.trigger != null or b.order != null
	plan_label.text = "战术暂停 · " + (" → ".join(b.plan) if b.plan.size() else "双方时间已冻结，可安排部署和效果") if b.planning else ("对手行动中" if b.active == 1 else "己方行动中 · 点击怪物后选择攻击目标")
	if b.ended:
		plan_label.text = b.result
	for o in [0, 1]:
		var p = b.players[o]
		hero_labels[o].text = "%s  %d / %d HP    卡组 %d    手牌 %d" % ["我方" if o == 0 else "对手", p.hp, p.maxHp, p.deck, p.hand.size() if o == 0 else p.hand]
		for i in range(boards[o].size()):
			var u = p.board[i]
			boards[o][i].attack_left = -1
			if u != null:
				for event in b.events:
					if event.source.id == u.id:
						boards[o][i].attack_left = maxf(0, event.at - b.now)
			boards[o][i].update_card(u, get_art(u.key) if u != null else null, b.now, b.left, u != null and int(u.id) == selected_id)
	var sig = str(b.players[0].hand.map(func(c): return c.id))
	if sig != hand_signature and not get_viewport().gui_is_dragging():
		hand_signature = sig
		clear_children(hand_box)
		for u in b.players[0].hand:
			hand_box.add_child(make_card(u, 0, -1, true))
	for c in hand_box.get_children():
		c.update_card(c.card, get_art(c.card.key), b.now, b.left, int(c.card.id) == selected_id)
	var logs = []
	for item in b.history.slice(-3):
		logs.append(str(item.get("text", item)) if item is Dictionary else str(item))
	log_label.text = "\n".join(logs)
	var side_sig = JSON.stringify([b.selected, b.options, b.choices, b.planning, b.ended])
	if side_sig != sidebar_signature:
		sidebar_signature = side_sig
		refresh_sidebar(b)
	refresh_effect_modal(b)
	play_feedback(b)
	if pending_slot >= 0 and b.selected != null and int(b.selected.id) == selected_id:
		var opts = b.options.filter(func(a): return a.get("slot", false))
		if opts.size() == 1:
			var a = opts[0].duplicate(true)
			a.args[3] = pending_slot
			pending_slot = -1
			send_issue(a)
		elif opts.is_empty():
			pending_slot = -1
			notice.text = "该牌当前不能部署，请检查回合或效果目标。"
	if pending_enemy >= 0 and b.selected != null and int(b.selected.id) == selected_id:
		for a in b.options:
			if a.get("method") == "attack" and a.target.id == pending_enemy:
				send_issue(a)
		pending_enemy = -1

func pick_card(c):
	if c.get("empty", false):
		if c.owner == 0 and selected_id >= 0:
			pending_slot = c.slot
			if not selected_action.is_empty():
				var a = selected_action.duplicate(true)
				a.args[3] = pending_slot
				pending_slot = -1
				selected_action = {}
				send_issue(a)
		return
	if c.get("owner", 0) == 1:
		for a in state.battle.get("options", []):
			if a.method == "attack" and a.target.id == c.id:
				send_issue(a)
				return
	selected_id = int(c.id)
	pending_slot = -1
	selected_action = {}
	send({"op":"inspect", "id":c.id})

func drop_card(data, owner, slot):
	selected_id = int(data.id)
	if owner == 0:
		pending_slot = slot
	else:
		pending_enemy = int(state.battle.players[1].board[slot].id)
	send({"op":"inspect", "id":data.id})

func send_issue(a):
	send({"op":"issue", "method":a.method, "args":a.args})

func attack_hero():
	for a in state.battle.options:
		if a.method == "attack" and a.target.id is String:
			send_issue(a)
			return
	notice.text = "先选择可攻击的己方怪物；敌方有怪物时不能直接攻击角色。"

func refresh_sidebar(b):
	clear_children(side_box)
	if b.ended:
		side_box.add_child(label(b.result, 26))
		if b.campaign:
			side_box.add_child(button("结算战斗 / 返回战役", func(): send({"op":"settle"})))
		else:
			side_box.add_child(button("返回主菜单", func(): send({"op":"menu"})))
	var c = b.selected
	if c != null:
		var image = TextureRect.new()
		image.texture = get_art(c.key)
		image.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		image.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		image.custom_minimum_size.y = 210
		side_box.add_child(image)
		side_box.add_child(paragraph(c.definition.name, 23))
		side_box.add_child(paragraph(c.definition.text, 16))
		for action in b.options:
			var ab = button(action.label, func(): use_option(action))
			ab.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			side_box.add_child(ab)
	else:
		side_box.add_child(paragraph("选择一张卡牌\n\n左键查看详情与可用效果。\n拖动手牌到己方空位部署。\n拖动己方怪物到敌方怪物攻击。", 19))
	if b.trigger == null and b.choices.size() > 0:
		side_box.add_child(HSeparator.new())
		side_box.add_child(label("可选效果 / 预操作", 19))
		for choice in b.choices:
			side_box.add_child(paragraph(cards[choice.key].short + " · " + effect_title(choice.code)))
			var select = OptionButton.new()
			for option in choice.options:
				select.add_item(option.label)
				select.set_item_metadata(select.item_count - 1, option.value)
			side_box.add_child(select)
			side_box.add_child(button("发动", func(): send_issue({"method":"choose", "args":[0, choice.id, select.get_item_metadata(select.selected)]})))

func use_option(a):
	if a.get("slot", false):
		if pending_slot >= 0:
			var copy = a.duplicate(true)
			copy.args[3] = pending_slot
			pending_slot = -1
			send_issue(copy)
		else:
			selected_action = a
			notice.text = "目标已选定，点击己方一个空位部署。"
	elif a.has("multi"):
		multi_dialog(a)
	else:
		send_issue(a)

func open_modal(title_text, width = 850, height = 650):
	close_modal()
	modal = Window.new()
	modal.title = title_text
	modal.size = Vector2i(width, height)
	modal.transient = true
	modal.exclusive = true
	modal.theme = theme
	add_child(modal)
	modal.close_requested.connect(close_modal)
	var margin = MarginContainer.new()
	modal.add_child(margin)
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for edge in ["left", "right", "top", "bottom"]:
		margin.add_theme_constant_override("margin_" + edge, 18)
	var scroll = ScrollContainer.new()
	margin.add_child(scroll)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	var content = VBoxContainer.new()
	content.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(content)
	modal.popup_centered()
	return content

func close_modal():
	if is_instance_valid(modal):
		modal.hide()
		modal.exclusive = false
		modal.queue_free()
	modal = null
	modal_signature = ""

func refresh_effect_modal(b):
	var signature = JSON.stringify([b.trigger, b.order])
	if b.trigger == null and b.order == null:
		if modal_signature.begins_with("effect:"):
			close_modal()
		return
	if modal_signature == "effect:" + signature and is_instance_valid(modal):
		return
	if b.trigger != null:
		var content = open_modal("触发时点 · 选择要发动的效果")
		modal_signature = "effect:" + signature
		content.add_child(paragraph("时间已冻结。勾选要发动的效果并选择目标；确认后可排列同时点效果的发动顺序。", 19))
		trigger_checks.clear()
		trigger_options.clear()
		for choice in b.trigger.choices:
			var cb = CheckBox.new()
			cb.text = cards[choice.key].short + " · " + effect_title(choice.code)
			cb.button_pressed = choice.get("data", {}).get("required", false)
			cb.disabled = cb.button_pressed
			content.add_child(cb)
			trigger_checks[choice.id] = cb
			content.add_child(paragraph(cards[choice.key].text, 15))
			var select = OptionButton.new()
			for option in choice.options:
				select.add_item(option.label)
				select.set_item_metadata(select.item_count - 1, option.value)
			content.add_child(select)
			trigger_options[choice.id] = select
		content.add_child(button("确认发动所选效果", confirm_triggers))
	else:
		order_ids = b.order.ids.duplicate()
		show_order(signature)

func confirm_triggers():
	var selections = []
	for id in trigger_checks:
		if trigger_checks[id].button_pressed:
			var select = trigger_options[id]
			selections.append({"id":id, "value":select.get_item_metadata(select.selected)})
	send({"op":"triggers", "selections":selections})

func show_order(signature):
	var content = open_modal("同时点效果 · 排列发动顺序")
	modal_signature = "effect:" + signature
	content.add_child(paragraph("从上到下发动，逆序结算。使用箭头调整顺序。", 21))
	for i in range(order_ids.size()):
		var effect = state.battle.order.effects.filter(func(e): return e.id == order_ids[i])[0]
		var row = HBoxContainer.new()
		content.add_child(row)
		var text = paragraph("%d. %s · %s" % [i + 1, cards[effect.key].short, effect_title(effect.code)])
		row.add_child(text)
		for direction in [-1, 1]:
			var index = i + direction
			var b = button("↑" if direction < 0 else "↓", func():
				var temp = order_ids[i]
				order_ids[i] = order_ids[index]
				order_ids[index] = temp
				show_order(signature))
			b.disabled = index < 0 or index >= order_ids.size()
			row.add_child(b)
	content.add_child(button("确认顺序并继续", func(): send({"op":"order", "ids":order_ids})))

func zone_dialog(owner, zone):
	var content = open_modal(("我方" if owner == 0 else "对手") + ("墓地" if zone == "grave" else "除外区"))
	for c in state.battle.players[owner][zone]:
		content.add_child(button(c.definition.short + "  #" + str(c.id), func():
			selected_id = int(c.id)
			send({"op":"inspect", "id":c.id})
			close_modal()))
	if content.get_child_count() == 0:
		content.add_child(label("暂无卡牌"))

func multi_dialog(action):
	var content = open_modal("余火再燃 · 选择五张己方除外牌")
	var checks = {}
	for option in action.multi:
		var cb = CheckBox.new()
		cb.text = option.label + "  #" + str(option.id)
		checks[option.id] = cb
		content.add_child(cb)
	content.add_child(button("确认五张", func():
		var ids = []
		for id in checks:
			if checks[id].button_pressed:
				ids.append(id)
		if ids.size() != 5:
			modal.title = "需要恰好选择五张"
			return
		var copy = action.duplicate(true)
		copy.args[3] = ids
		send_issue(copy)
		close_modal()))

func settings_dialog():
	var content = open_modal("规则与战役调试", 950, 740)
	content.add_child(paragraph("保存后用于新对局、新战役。当前对局的规则不在中途改变。", 18))
	var inputs = {}
	var campaign_inputs = {}
	for group in [["对战规则", schema, inputs], ["战役参数", campaign_fields, campaign_inputs]]:
		content.add_child(label(group[0], 26))
		for item in group[1]:
			var row = HBoxContainer.new()
			content.add_child(row)
			row.add_child(paragraph(item[1]))
			var spin = SpinBox.new()
			spin.min_value = item[3]
			spin.max_value = item[4]
			spin.step = item[5] if item.size() > 5 else 1
			spin.value = state.rules.get(item[0], item[2]) if group[0] == "对战规则" else state.campaignConfig.get(item[0], item[2])
			spin.custom_minimum_size.x = 180
			row.add_child(spin)
			group[2][item[0]] = spin
	content.add_child(button("保存设置", func():
		var rules = {}
		var camp = state.campaignConfig.duplicate(true)
		for key in inputs:
			rules[key] = inputs[key].value
		for key in campaign_inputs:
			camp[key] = campaign_inputs[key].value
		send({"op":"settings", "rules":rules, "campaign":camp})
		close_modal()))
	content.add_child(button("恢复默认值", func():
		for item in schema:
			inputs[item[0]].value = item[2]
		for item in campaign_fields:
			campaign_inputs[item[0]].value = item[2]))

func catalog_dialog():
	var content = open_modal("卡牌图鉴", 1000, 740)
	var search = LineEdit.new()
	search.placeholder_text = "搜索名称 / 效果文本"
	content.add_child(search)
	var list = VBoxContainer.new()
	content.add_child(list)
	var render = func(query):
		clear_children(list)
		for key in cards:
			var d = cards[key]
			if not query.is_empty() and query not in d.name + d.text:
				continue
			var row = HBoxContainer.new()
			list.add_child(row)
			var image = TextureRect.new()
			image.texture = get_art(key)
			image.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			image.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
			image.custom_minimum_size = Vector2(100, 100)
			row.add_child(image)
			row.add_child(paragraph("%s · %.1fs\n%s" % [d.name, d.deploy, d.text], 16))
	search.text_changed.connect(render)
	render.call("")

func help_dialog():
	var content = open_modal("操作与规则", 780, 620)
	content.add_child(paragraph("① 部署：把手牌拖到己方空位。点击卡牌可阅读效果和选择主动技能。\n\n② 登场：怪物完成部署后留场，经过首次攻击等待即可攻击。普通魔法倒计时结束后处理效果并送墓。\n\n③ 战术暂停：每个回合开始自动暂停。可以连续预部署多张牌，点击执行计划或按空格后才开始计时。撤销 / 清空可修改计划。\n\n④ 攻击：选择己方怪物后点敌方怪物，或直接拖过去；双方互相造成攻击伤害。敌方有怪物时不能攻击角色。游戏第一回合不能攻击。\n\n⑤ 回合结束：双方所有仍未完成部署的牌都会除外。只有回合方的部署、补牌和攻击冷却计时推进。\n\n⑥ 效果时点：需要选择时自动冻结时间，勾选效果和目标；同时点效果可以调整发动顺序。\n\n⑦ 战役：地图点击可到达节点。战后选择一整组奖励，超出上限的卡进入收藏；织点可以调整卡组。", 19))

func effect_title(code):
	return effect_names.get(code, "效果 " + code.right(1))

func deck_editor():
	var content = open_modal("自由构筑 · 对战卡组", 1000, 740)
	var name_input = LineEdit.new()
	name_input.text = "我的卡组"
	content.add_child(name_input)
	var existing = OptionButton.new()
	existing.add_item("新建卡组")
	existing.set_item_metadata(0, "")
	for key in state.rules.get("savedDecks", {}):
		existing.add_item(state.rules.savedDecks[key].name)
		existing.set_item_metadata(existing.item_count - 1, key)
	content.add_child(existing)
	content.add_child(paragraph("自由对战沿用网页版限制：每种卡 0–6 张。战役织点使用本局收藏，数量不限。"))
	var count_label = label("合计：0 张", 22)
	content.add_child(count_label)
	var inputs = {}
	var update_count = func(_value):
		var total = 0
		for key in inputs:
			total += int(inputs[key].value)
		count_label.text = "合计：%d 张" % total
	content.add_child(button("保存卡组", func():
		var counts = {}
		var total = 0
		for key in inputs:
			counts[key] = int(inputs[key].value)
			total += counts[key]
		if total == 0:
			modal.title = "请至少加入一张牌"
			return
		var id = existing.get_item_metadata(existing.selected)
		if id == "":
			id = "saved:native_" + str(Time.get_ticks_msec())
		send({"op":"save_deck", "id":id, "name":name_input.text, "counts":counts})
		screen = ""
		close_modal()))
	for key in cards:
		var row = HBoxContainer.new()
		content.add_child(row)
		row.add_child(paragraph(cards[key].name + "\n" + cards[key].text, 15))
		var spin = SpinBox.new()
		spin.max_value = 6
		spin.custom_minimum_size.x = 110
		spin.value_changed.connect(update_count)
		inputs[key] = spin
		row.add_child(spin)
	existing.item_selected.connect(func(index):
		var id = existing.get_item_metadata(index)
		var entry = state.rules.get("savedDecks", {}).get(id, {})
		name_input.text = entry.get("name", "我的卡组")
		for key in inputs:
			inputs[key].value = entry.get("counts", {}).get(key, 0))

func build_campaign(run):
	new_screen()
	var bar = HBoxContainer.new()
	root_box.add_child(bar)
	bar.add_child(button("主菜单", func(): send({"op":"menu"})))
	bar.add_child(label("断网余响    生命 %d / %d   结晶 %d   卡组 %d / %d   收藏 %d" % [run.hp, run.maxHp, run.gold, run.deck.size(), run.settings.deckMax, run.collection.size()], 23))
	var phase = run.phase
	if phase == "map":
		var map = MapView.new()
		map.run = run
		map.face_font = font
		map.size_flags_vertical = Control.SIZE_EXPAND_FILL
		map.entered.connect(func(id): send({"op":"enter", "id":id}))
		root_box.add_child(map)
	elif phase in ["won", "lost"]:
		root_box.add_child(label("你已穿过断裂的魔网" if phase == "won" else "这段回声暂时消散了", 42))
		root_box.add_child(button("返回主菜单", func(): send({"op":"menu"})))
	else:
		if run.currentNode != null:
			root_box.add_child(label(run.currentNode.name, 35))
			root_box.add_child(paragraph(run.currentNode.story, 21))
		if phase == "reward":
			pack_rows(run.packs, false)
		elif phase == "shop":
			pack_rows(run.shop, true)
			root_box.add_child(button("离开商店", func(): send({"op":"leave"})))
		elif phase == "rest":
			root_box.add_child(button("吸收地脉 · 回复 %d 生命" % run.settings.restHeal, func(): send({"op":"rest"})))
		elif phase == "chest":
			root_box.add_child(button("打开封存的记忆", func(): send({"op":"chest"})))
		elif phase == "camp":
			root_box.add_child(button("调整卡组与收藏", func(): camp_editor(run)))
			root_box.add_child(button("保持卡组并继续", func(): send({"op":"leave"})))
	notice = paragraph("")
	root_box.add_child(notice)

func pack_rows(packs, shop):
	var row = HBoxContainer.new()
	root_box.add_child(row)
	row.size_flags_vertical = Control.SIZE_EXPAND_FILL
	for i in range(packs.size()):
		var p = packs[i]
		var panel = PanelContainer.new()
		panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(panel)
		var box = VBoxContainer.new()
		panel.add_child(box)
		box.add_child(label("封存记忆 · %d 结晶" % p.price if shop else p.name, 22))
		var scroll = ScrollContainer.new()
		scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
		box.add_child(scroll)
		var list = VBoxContainer.new()
		list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		scroll.add_child(list)
		for key in p.cards:
			var d = cards[key]
			list.add_child(paragraph(d.name + " · " + str(d.deploy) + "s", 20))
			list.add_child(paragraph(d.text, 14))
		var take = button("购买整组" if shop else "同化整组", func(): send({"op":"buy" if shop else "claim", "index":i}))
		take.disabled = shop and (p.sold or state.run.gold < p.price)
		box.add_child(take)

func camp_editor(run):
	var content = open_modal("织点 · 编辑卡组", 960, 740)
	var pool = {}
	var counts = {}
	for key in run.deck + run.collection:
		pool[key] = pool.get(key, 0) + 1
	for key in run.deck:
		counts[key] = counts.get(key, 0) + 1
	content.add_child(paragraph("卡组要求 %d–%d 张。每种卡不限数量，未放入卡组的牌保存在本局收藏。" % [run.settings.deckMin, run.settings.deckMax], 20))
	var spins = {}
	for key in pool:
		var row = HBoxContainer.new()
		content.add_child(row)
		row.add_child(paragraph(cards[key].name + "   拥有 %d" % pool[key]))
		var spin = SpinBox.new()
		spin.max_value = pool[key]
		spin.value = counts.get(key, 0)
		row.add_child(spin)
		spins[key] = spin
	content.add_child(button("保存构筑并继续", func():
		var deck = []
		var collection = []
		for key in pool:
			for i in range(pool[key]):
				if i < spins[key].value:
					deck.append(key)
				else:
					collection.append(key)
		if deck.size() < run.settings.deckMin or deck.size() > run.settings.deckMax:
			modal.title = "卡组数量不符合范围：%d 张" % deck.size()
			return
		send({"op":"edit", "deck":deck, "collection":collection})
		close_modal()))

func play_feedback(b):
	for hit in b.hits:
		if hit.id > last_hit:
			last_hit = int(hit.id)
			animate_hit(hit)
	for e in b.feedback:
		if e.id <= last_feedback:
			continue
		last_feedback = int(e.id)
		if e.type in ["damage", "arrive", "place"] and not b.planning:
			tone(85 if e.type == "damage" else (480 if e.type == "arrive" else 260), e.type == "damage")

func animate_hit(hit):
	var source = find_card_node(hit.source)
	var target = find_card_node(hit.target)
	var end = target.global_position + target.size / 2 if target else hero_labels[int(hit.target.owner)].global_position + Vector2(160, 20)
	var start = source.global_position + source.size / 2 if source else end - Vector2(0, 100)
	var ghost = TextureRect.new()
	ghost.texture = source.art if source else preload("res://assets/weave-art-v1.png")
	ghost.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	ghost.size = Vector2(82, 100)
	ghost.position = start - ghost.size / 2
	ghost.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ghost.z_index = 20
	add_child(ghost)
	var tween = create_tween()
	tween.tween_property(ghost, "position", end - ghost.size / 2, 0.13).set_trans(Tween.TRANS_CUBIC)
	tween.tween_property(ghost, "modulate:a", 0.0, 0.16)
	tween.tween_callback(ghost.queue_free)

func find_card_node(ref):
	for c in boards[int(ref.owner)]:
		if c.card.get("id") == ref.id:
			return c
	return null

func tone(frequency, impact):
	if not sound_enabled:
		return
	var wav = AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = 22050
	var bytes = PackedByteArray()
	var count = 3300
	bytes.resize(count * 2)
	for i in range(count):
		var phase = float(i) / 22050
		var envelope = pow(1.0 - float(i) / count, 3)
		var value = sin(TAU * frequency * phase) + (randf_range(-0.5, 0.5) if impact else sin(TAU * frequency * 2 * phase) * 0.2)
		bytes.encode_s16(i * 2, int(value * envelope * 6500))
	wav.data = bytes
	sfx.stream = wav
	sfx.play()

func _unhandled_key_input(event):
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_SPACE and screen == "battle" and not is_instance_valid(modal):
		send({"op":"pause"})
		get_viewport().set_input_as_handled()

func _notification(what):
	if what == NOTIFICATION_WM_CLOSE_REQUEST:
		if child_pid > 0 and OS.is_process_running(child_pid):
			OS.kill(child_pid)
		get_tree().quit()

func smoke_driver():
	if capture_busy:
		return
	if smoke_time > 35:
		push_error("Godot smoke timed out at stage %d" % smoke_stage)
		_notification(NOTIFICATION_WM_CLOSE_REQUEST)
	if not connected or busy or pending.size() > 0:
		return
	if smoke_stage == 0:
		capture("menu")
		send({"op":"duel", "decks":["weave", "time"]})
		smoke_stage = 1
	elif smoke_stage == 1 and screen == "battle":
		capture("battle")
		var c = state.battle.players[0].hand[0]
		selected_id = int(c.id)
		send({"op":"inspect", "id":c.id})
		smoke_stage = 2
	elif smoke_stage == 2 and state.battle.selected != null:
		var actions = state.battle.options.filter(func(a): return a.get("slot", false))
		if actions.size():
			var a = actions[0].duplicate(true)
			a.args[3] = 0
			send_issue(a)
		send({"op":"pause"})
		smoke_stage = 3
	elif smoke_stage == 3 and screen == "battle" and state.battle.now >= 1:
		capture("battle-active")
		print("SMOKE battle rendered, deployment scheduled, simulation advanced")
		send({"op":"campaign", "seed":42})
		smoke_stage = 4
	elif smoke_stage == 4 and screen == "campaign":
		capture("map")
		print("SMOKE campaign map rendered")
		send({"op":"enter", "id":state.run.frontier[0]})
		smoke_stage = 5
	elif smoke_stage == 5 and screen == "battle":
		print("SMOKE campaign battle rendered")
		settings_dialog()
		smoke_stage = 6
	elif smoke_stage == 6:
		close_modal()
		catalog_dialog()
		smoke_stage = 7
	elif smoke_stage == 7:
		close_modal()
		deck_editor()
		smoke_stage = 8
	elif smoke_stage == 8:
		close_modal()
		print("SMOKE settings, catalog and deck editor rendered; PASS")
		_notification(NOTIFICATION_WM_CLOSE_REQUEST)

func capture(name):
	if DisplayServer.get_name() == "headless":
		return
	capture_busy = true
	await RenderingServer.frame_post_draw
	var folder = ProjectSettings.globalize_path("res://tests/screenshots")
	DirAccess.make_dir_recursive_absolute(folder)
	get_viewport().get_texture().get_image().save_png(folder + "/" + name + ".png")
	capture_busy = false

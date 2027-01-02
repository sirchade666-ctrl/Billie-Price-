## Loads the exported maps and lets you walk them with a controller, keyboard or touch.
## Everything it uses (maps, sprites, dialogue, buttons) is read from the exported files.
extends Node3D

const SPEED := 6.6
const GRAVITY := 30.0
const JUMP := 11.2
const CAMERA_DISTANCE := 21.5
const HERO_RADIUS := 0.36
const LIQUID := 9
const SIDES: Array[Vector3] = [Vector3.RIGHT, Vector3.LEFT, Vector3.BACK, Vector3.FORWARD]
const WEAPONS: Array[String] = ["sword", "hammer", "bow"]
# Barriers that the full game opens through play. The starter leaves them out so every area can be seen.
const BARRIERS: Array[String] = ["gate", "ice", "crack", "bramble"]
# Standard gamepad index -> Godot button
const PAD_BUTTONS := {0: JOY_BUTTON_A, 1: JOY_BUTTON_B, 2: JOY_BUTTON_X, 3: JOY_BUTTON_Y, 4: JOY_BUTTON_LEFT_SHOULDER, 5: JOY_BUTTON_RIGHT_SHOULDER, 8: JOY_BUTTON_BACK, 9: JOY_BUTTON_START}
const PAD_TRIGGERS := {6: JOY_AXIS_TRIGGER_LEFT, 7: JOY_AXIS_TRIGGER_RIGHT}

var map := {}
var world: Node3D
var hero: TideSprite
var weapon := 0
var velocity_y := 0.0
var grounded := true
var heading := Vector3(0, 0, 1)
var action_time := 0.0
var dash_time := 0.0
var step_time := 0.0
var people: Array[Dictionary] = []
var story := {}
var dialogue := {}
var lines: Array = []
var leaving := false
var stick_finger := -1
var stick_origin := Vector2.ZERO
var stick := Vector2.ZERO

var camera := Camera3D.new()
var sun := DirectionalLight3D.new()
var environment := Environment.new()
var music := AudioStreamPlayer.new()
var effects := AudioStreamPlayer.new()
var text := Label.new()


func _ready() -> void:
	bind_controls()
	story = read_json("res://story/story.json")
	dialogue = read_json("res://story/dialogue.json")
	camera.fov = 36
	camera.far = 620
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 60
	environment.background_mode = Environment.BG_COLOR
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.fog_enabled = true
	environment.fog_mode = Environment.FOG_MODE_DEPTH
	var holder := WorldEnvironment.new()
	holder.environment = environment
	effects.max_polyphony = 8
	for node: Node in [camera, sun, holder, music, effects]:
		add_child(node)
	hero = TideSprite.new().setup("hero_sword")
	add_child(hero)
	build_screen()
	open_map("saltmere", "start")


func read_json(path: String) -> Dictionary:
	return JSON.parse_string(FileAccess.get_file_as_string(path))


# ---------------------------------------------------------------- controls
func bind_controls() -> void:
	var pad: Dictionary = read_json("res://config/controller.json").standardGamepadButtons
	for action: String in pad:
		InputMap.add_action(action, 0.45)
		var index := int(pad[action])
		if PAD_TRIGGERS.has(index):
			var pull := InputEventJoypadMotion.new()
			pull.axis = PAD_TRIGGERS[index]
			pull.axis_value = 1.0
			InputMap.action_add_event(action, pull)
		else:
			var press := InputEventJoypadButton.new()
			press.button_index = PAD_BUTTONS[index]
			InputMap.action_add_event(action, press)
	var keys := {"atk": [KEY_J, KEY_ENTER], "jump": [KEY_K, KEY_SPACE], "special": [KEY_L], "interact": [KEY_E, KEY_F], "dodge": [KEY_SHIFT], "item": [KEY_H], "prev": [KEY_Q], "next": [KEY_R], "pause": [KEY_ESCAPE, KEY_P], "menu": [KEY_TAB, KEY_I]}
	for action: String in keys:
		for code: Key in keys[action]:
			add_key(action, code)
	var moves := {"go_left": [KEY_A, KEY_LEFT, JOY_BUTTON_DPAD_LEFT, JOY_AXIS_LEFT_X, -1.0], "go_right": [KEY_D, KEY_RIGHT, JOY_BUTTON_DPAD_RIGHT, JOY_AXIS_LEFT_X, 1.0], "go_up": [KEY_W, KEY_UP, JOY_BUTTON_DPAD_UP, JOY_AXIS_LEFT_Y, -1.0], "go_down": [KEY_S, KEY_DOWN, JOY_BUTTON_DPAD_DOWN, JOY_AXIS_LEFT_Y, 1.0]}
	for action: String in moves:
		var m: Array = moves[action]
		InputMap.add_action(action, 0.22)
		add_key(action, m[0])
		add_key(action, m[1])
		var button := InputEventJoypadButton.new()
		button.button_index = m[2]
		InputMap.action_add_event(action, button)
		var tilt := InputEventJoypadMotion.new()
		tilt.axis = m[3]
		tilt.axis_value = m[4]
		InputMap.action_add_event(action, tilt)


func add_key(action: String, code: Key) -> void:
	var event := InputEventKey.new()
	event.physical_keycode = code
	InputMap.action_add_event(action, event)


func build_screen() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	text.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	text.offset_left = 240
	text.offset_right = -240
	text.offset_top = -150
	text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	text.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	text.add_theme_font_size_override("font_size", 26)
	text.add_theme_constant_override("outline_size", 10)
	text.add_theme_color_override("font_outline_color", Color(0.03, 0.09, 0.12))
	layer.add_child(text)
	if not DisplayServer.is_touchscreen_available():
		return
	var plan: Dictionary = read_json("res://config/touch.json").layouts.values()[0]
	for action: String in plan.buttons:
		var b: Dictionary = plan.buttons[action]
		var button := Button.new()
		button.text = b.label
		button.focus_mode = Control.FOCUS_NONE
		button.modulate.a = 0.7
		button.size = Vector2(b.width, b.height) * 1.2
		button.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
		button.position = Vector2(-b.fromRight - b.width, -b.fromBottom - b.height) * 1.2 + Vector2(get_viewport().get_visible_rect().size)
		button.button_down.connect(Input.action_press.bind(action))
		button.button_up.connect(Input.action_release.bind(action))
		layer.add_child(button)


func _unhandled_input(event: InputEvent) -> void:
	var half := get_viewport().get_visible_rect().size.x * 0.46
	if event is InputEventScreenTouch:
		if event.pressed and stick_finger < 0 and event.position.x < half:
			stick_finger = event.index
			stick_origin = event.position
		elif not event.pressed and event.index == stick_finger:
			stick_finger = -1
			stick = Vector2.ZERO
	elif event is InputEventScreenDrag and event.index == stick_finger:
		stick = ((event.position - stick_origin) / 62.0).limit_length()


# ---------------------------------------------------------------- maps
func open_map(id: String, arrive_at: String) -> void:
	if world:
		world.queue_free()
	for p in people:
		p.sprite.queue_free()
	people.clear()
	map = read_json("res://maps/json/%s.json" % id)
	world = (load("res://maps/glb/%s.glb" % id) as PackedScene).instantiate()
	add_child(world)
	for node in world.find_children("*", "Node3D", true, false):
		if BARRIERS.has(node.name.get_slice("_", 0)) and not node.get_parent().name.begins_with("markers"):
			node.visible = false
	var theme: Dictionary = read_json("res://data/world.json").themes[map.theme]
	light_scene(theme)
	var song := load("res://audio/music/ogg/%s.ogg" % theme.music)
	if song is AudioStreamOggVorbis:
		song.loop = true
	if music.stream != song:
		music.stream = song
		music.play()
	for e: Dictionary in map.entities:
		if e.kind == "npc" and not e.has("need"):
			add_person("npc_" + e.n, e, e.n)
		elif e.kind == "foe" or e.kind == "boss":
			add_person(e.t, e, "")
	var s: Dictionary = map.spawns.get(arrive_at, map.spawns.values()[0])
	hero.position = on_ground(s.x, s.z)
	heading = Vector3(sin(s.dir * PI / 4), 0, cos(s.dir * PI / 4))
	hero.face(heading)
	velocity_y = 0
	leaving = true  # stays set until the hero steps off the doorway they arrived in
	lines.clear()
	text.text = map.name
	get_tree().create_timer(2.5).timeout.connect(func() -> void:
		if lines.is_empty():
			text.text = "")


func light_scene(theme: Dictionary) -> void:
	sun.light_color = Color(theme.sun.colour)
	sun.light_energy = theme.sun.intensity * 0.42
	var d: Array = theme.sun.direction
	sun.look_at_from_position(Vector3(d[0], d[1], d[2]), Vector3.ZERO)
	environment.background_color = Color(theme.skyColours[1])
	environment.ambient_light_color = Color(theme.ambient.sky)
	environment.ambient_light_energy = theme.ambient.intensity * 0.36
	environment.fog_light_color = Color(theme.fog.colour)
	environment.fog_depth_begin = theme.fog.start
	environment.fog_depth_end = theme.fog.end


func add_person(sheet: String, e: Dictionary, speaker: String) -> void:
	var sprite := TideSprite.new().setup(sheet)
	sprite.position = on_ground(e.x, e.z)
	sprite.direction = int(e.get("dir", 0))
	sprite.show_clip("idle")
	add_child(sprite)
	people.append({"sprite": sprite, "speaker": speaker})


func on_ground(cell_x: float, cell_z: float) -> Vector3:
	var x: float = cell_x * map.cellSize
	var z: float = cell_z * map.cellSize
	return Vector3(x, maxf(floor_at(x, z).y, map.liquidY), z)


## Height and walkability of the floor at a world position, including ramps.
func floor_at(x: float, z: float) -> Dictionary:
	var size: float = map.cellSize
	var cx := floori(x / size + 0.5)
	var cz := floori(z / size + 0.5)
	if cx < 0 or cz < 0 or cx >= int(map.width) or cz >= int(map.depth):
		return {"y": -50.0, "open": false}
	var g: Dictionary = map.grid
	var y: float = g.height[cz][cx]
	var ramp := int(g.ramp[cz][cx])
	if ramp:
		var fx := x / size + 0.5 - cx
		var fz := z / size + 0.5 - cz
		y += (g.heightHigh[cz][cx] - y) * [0.0, 1.0 - fz, fz, fx, 1.0 - fx][ramp]
	return {"y": y, "open": int(g.solid[cz][cx]) == 0 and int(g.tile[cz][cx]) != LIQUID}


func can_stand(at: Vector3) -> bool:
	return blocked_sides(at) == 0 and not hits_object(at)


## Bit mask of the sides where a wall, liquid or a ledge that is too high touches the hero.
func blocked_sides(at: Vector3) -> int:
	var mask := 0
	for i in SIDES.size():
		var f := floor_at(at.x + SIDES[i].x * HERO_RADIUS, at.z + SIDES[i].z * HERO_RADIUS)
		if not f.open or f.y > at.y + 0.5:
			mask |= 1 << i
	return mask


func hits_object(at: Vector3) -> bool:
	for c: Dictionary in map.colliders:
		if c.radius > 0 and at.y < c.top and Vector2(at.x - c.x, at.z - c.z).length() < c.radius + HERO_RADIUS:
			return true
	return false


## Moves along one axis. A hero whose edge already overlaps a ledge (after dropping past its lip) may
## slide along it or away from it, but never further in.
func try_move(offset: Vector3) -> void:
	var goal: Vector3 = hero.position + offset
	var middle := floor_at(goal.x, goal.z)
	var now := blocked_sides(hero.position)
	var next := blocked_sides(goal)
	var ahead := 0
	for i in SIDES.size():
		if SIDES[i].dot(offset) > 0:
			ahead |= 1 << i
	if middle.open and middle.y <= hero.position.y + 0.5 and next & ~now == 0 and next & ahead == 0 and not hits_object(goal):
		hero.position = goal


# ---------------------------------------------------------------- play
func _physics_process(delta: float) -> void:
	if not lines.is_empty():
		if Input.is_action_just_pressed("atk") or Input.is_action_just_pressed("interact"):
			next_line()
		follow(delta)
		return
	var input := Input.get_vector("go_left", "go_right", "go_up", "go_down", 0.22)
	if stick.length() > 0.16:
		input = stick
	var move := Vector3(input.x, 0, input.y)
	action_time = maxf(0, action_time - delta)
	dash_time = maxf(0, dash_time - delta)
	if move.length() > 0.1 and dash_time == 0:
		heading = move.normalized()
	if Input.is_action_just_pressed("dodge") and dash_time == 0:
		dash_time = 0.26
		sound("dodge")
	var push := heading * 15.5 if dash_time > 0 else move * SPEED * (0.25 if action_time > 0 else 1.0)
	for axis: Vector3 in [Vector3(push.x, 0, 0), Vector3(0, 0, push.z)]:
		if axis != Vector3.ZERO:
			try_move(axis * delta)
	if grounded and Input.is_action_just_pressed("jump"):
		velocity_y = JUMP
		grounded = false
		sound("jump")
	velocity_y -= GRAVITY * delta
	hero.position.y += velocity_y * delta
	var ground: float = floor_at(hero.position.x, hero.position.z).y
	if hero.position.y <= ground or (grounded and hero.position.y - ground < 0.5):
		hero.position.y = ground
		velocity_y = 0
		grounded = true
	else:
		grounded = false
	act(move)
	animate(move, delta)
	check_exits()
	follow(delta)


func act(_move: Vector3) -> void:
	if Input.is_action_just_pressed("next") or Input.is_action_just_pressed("prev"):
		weapon = posmod(weapon + (1 if Input.is_action_just_pressed("next") else -1), WEAPONS.size())
		hero.use_sheet("hero_" + WEAPONS[weapon])
		sound("swap")
	if action_time > 0:
		return
	if Input.is_action_just_pressed("atk"):
		action_time = 0.36
		hero.clip = ""
		hero.face(heading)
		hero.show_clip("atk%d" % (randi() % 3 + 1))
		sound(["swing", "heavy", "shoot"][weapon])
	elif Input.is_action_just_pressed("special"):
		action_time = 0.5
		hero.clip = ""
		hero.face(heading)
		hero.show_clip("cast")
		sound(["cyclone", "quake", "volley"][weapon])
	elif Input.is_action_just_pressed("interact"):
		talk()


func animate(move: Vector3, delta: float) -> void:
	if action_time > 0:
		return
	hero.face(heading)
	if dash_time > 0:
		hero.show_clip("dash")
	elif not grounded:
		hero.show_clip("jump")
	elif move.length() > 0.1:
		hero.show_clip("run")
		step_time -= delta
		if step_time < 0:
			step_time = 0.29
			sound("step")
	else:
		hero.show_clip("idle")


func talk() -> void:
	for p in people:
		if p.speaker != "" and p.sprite.position.distance_to(hero.position) < 2.4:
			p.sprite.face(hero.position - p.sprite.position)
			p.sprite.show_clip("idle")
			var entry: Dictionary = dialogue.speakers[p.speaker][0]
			if entry.has("lines"):
				lines = entry.lines.map(func(t: String) -> Dictionary: return {"speaker": p.speaker, "text": t})
			elif entry.has("scene"):
				lines = story.scenes[entry.scene].lines.duplicate()
			else:
				lines = [{"speaker": p.speaker, "text": "(%s)" % dialogue.services.get(entry.service, entry.service)}]
			lines.push_front(null)
			next_line()
			return


func next_line() -> void:
	lines.pop_front()
	if lines.is_empty():
		text.text = ""
		return
	sound("talk")
	var who: String = story.cast.get(lines[0].speaker, {"name": ""}).name
	text.text = "%s\n%s" % [who, lines[0].text]


func check_exits() -> void:
	var size: float = map.cellSize
	for e: Dictionary in map.entities:
		if e.kind != "exit":
			continue
		var cx: float = (e.x + (e.w - 1) * 0.5) * size
		var cz: float = (e.z + (e.d - 1) * 0.5) * size
		if absf(hero.position.x - cx) < e.w * size * 0.5 + 0.1 and absf(hero.position.z - cz) < e.d * size * 0.5 + 0.1:
			if not leaving:
				open_map(e.to, e.sp)
			return
	leaving = false


func follow(delta: float) -> void:
	var back := Vector3(0, sin(TideSprite.CAMERA_PITCH), cos(TideSprite.CAMERA_PITCH)) * CAMERA_DISTANCE
	var goal: Vector3 = hero.position + heading * 0.5 + Vector3(0, 0.9, 0) + back
	camera.position = goal if camera.position.distance_to(goal) > 20 else camera.position.lerp(goal, 1.0 - exp(-9.0 * delta))
	camera.rotation.x = -TideSprite.CAMERA_PITCH


func sound(id: String) -> void:
	effects.stream = load("res://audio/sfx/wav/%s.wav" % id)
	effects.play()

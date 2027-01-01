## An 8-direction character drawn from one of the exported sheets.
class_name TideSprite
extends AnimatedSprite3D

const CAMERA_PITCH := 0.7

static var layout: Dictionary = {}

var sheet := ""
var direction := 0
var clip := "idle"


func setup(sheet_name: String) -> TideSprite:
	if layout.is_empty():
		layout = JSON.parse_string(FileAccess.get_file_as_string("res://sprites/animations.json"))
	use_sheet(sheet_name)
	billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	shaded = false
	alpha_cut = SpriteBase3D.ALPHA_CUT_OPAQUE_PREPASS
	# An upright card looks short from a raised camera. Stretching it restores the drawn height.
	scale.y = 1.0 / cos(CAMERA_PITCH)
	return self


func use_sheet(sheet_name: String) -> void:
	if sheet == sheet_name:
		return
	sheet = sheet_name
	var info: Dictionary = layout.sheets[sheet]
	sprite_frames = load("res://sprites/godot/%s.tres" % sheet)
	pixel_size = info.worldSize / info.cell
	offset = Vector2(0, info.cell * (info.footLine - 0.5))
	show_clip(clip)


func face(heading: Vector3) -> void:
	if heading.length_squared() > 0.001:
		direction = posmod(roundi(atan2(heading.x, heading.z) / (PI / 4.0)), 8)


func show_clip(new_clip: String) -> void:
	clip = new_clip
	var id := "%s_%d" % [clip, direction]
	if not sprite_frames.has_animation(id):
		id = "idle_%d" % direction
	if animation != id or not is_playing():
		var keep := frame if animation.get_slice("_", 0) == clip else 0
		play(id)
		if sprite_frames.get_animation_loop(id):
			frame = keep

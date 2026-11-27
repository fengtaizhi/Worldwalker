class_name Sfx
extends AudioStreamPlayer
# Synthesised cues from reference/ui-combat-fx.js (WebAudio), rendered into an AudioStreamGenerator.
# Same notes, waveforms, envelopes and throttling; master volume 0.35 like the page default.

const RATE := 22050.0
# type: [notes Hz, waveform, level, duration]
const CUES := {
	"place": [[260, 180], "triangle", 0.12, 0.09], "arrive": [[330, 495, 660], "triangle", 0.14, 0.18],
	"draw": [[950, 650], "sine", 0.065, 0.055], "search": [[600, 900, 1200], "sine", 0.09, 0.1],
	"activate": [[420, 630], "triangle", 0.08, 0.09], "resolve": [[780], "sine", 0.055, 0.07],
	"grave": [[200, 110], "triangle", 0.10, 0.14], "banish": [[700, 350, 175], "sine", 0.10, 0.16],
	"return": [[400, 600], "sine", 0.08, 0.1], "heal": [[520, 660, 880], "sine", 0.12, 0.2],
	"attack": [[210, 310], "triangle", 0.11, 0.09], "delay": [[800, 600, 400], "sine", 0.08, 0.13],
	"haste": [[400, 600, 800], "sine", 0.08, 0.13], "turn": [[330, 440, 660], "triangle", 0.12, 0.2],
	"prompt": [[880, 660], "sine", 0.1, 0.12], "pause": [[440, 330], "sine", 0.07, 0.1], "resume": [[330, 440], "sine", 0.07, 0.1]
}
const PRIORITY := ["damage", "finish", "arrive", "heal", "banish", "place", "attack", "search", "turn", "delay", "haste", "grave", "return", "draw", "activate", "resolve"]

var enabled := true
var volume := 0.35
var voices: Array = []
var clock := 0.0
var last_hit := -10.0
var sound_times := {}
var playback: AudioStreamGeneratorPlayback
var noise_seed := 9317

func _ready() -> void:
	var gen := AudioStreamGenerator.new()
	gen.mix_rate = RATE
	gen.buffer_length = 0.2
	stream = gen
	play()
	playback = get_stream_playback()

# One event from game.feedbackEvents (or a synthetic {type:"finish"/"prompt"/...}).
func event_sound(e: Dictionary) -> void:
	if not enabled:
		return
	var type: String = e.type
	var interval := 0.055 if type == "damage" else 0.16 if type in ["activate", "resolve"] else 0.10
	if clock - float(sound_times.get(type, -10.0)) < interval:
		return
	sound_times[type] = clock
	if type == "damage":
		hit_sound(float(e.get("power", 1)))
	elif type == "finish":
		tone([523, 659, 784, 1047] if e.get("win", false) else [392, 330, 262, 196], "triangle", 0.15, 0.3)
	elif CUES.has(type):
		var c: Array = CUES[type]
		tone(c[0], c[1], c[2], c[3])

# Up to four cues per frame; damage keeps the strongest hit.
func consume(events: Array) -> void:
	var grouped := {}
	for e in events:
		var old = grouped.get(e.type)
		if old == null or (e.type == "damage" and float(e.power) > float(old.power)):
			grouped[e.type] = e
	var played := 0
	for k in PRIORITY:
		if played >= 4:
			break
		if grouped.has(k):
			event_sound(grouped[k])
			played += 1

func tone(notes: Array, wave: String, level: float, duration: float) -> void:
	for i in notes.size():
		voices.append({"kind": wave, "start": clock + i * 0.065, "f0": float(notes[i]), "f1": maxf(30.0, notes[i] * 0.8),
			"level": level, "dur": duration, "phase": 0.0, "attack": 0.008})

func hit_sound(power: float) -> void:
	if not enabled or clock - last_hit < 0.055:
		return
	last_hit = clock
	var heavy := power >= 5
	var duration := 0.28 if heavy else 0.14
	voices.append({"kind": "sine", "start": clock, "f0": 105.0 if heavy else 180.0, "f1": 38.0 if heavy else 65.0,
		"level": 0.6 if heavy else 0.32, "dur": duration, "phase": 0.0, "attack": 0.0})
	voices.append({"kind": "noise", "start": clock, "level": 0.36 if heavy else 0.17, "dur": duration,
		"cutoff": 1400.0 if heavy else 2600.0, "lp": 0.0})

func _process(delta: float) -> void:
	if playback == null:
		return
	var frames := playback.get_frames_available()
	var dt := 1.0 / RATE
	for i in frames:
		var s := 0.0
		var now := clock + i * dt
		for v in voices:
			var age: float = now - v.start
			if age < 0.0 or age > v.dur:
				continue
			var p: float = age / v.dur
			if v.kind == "noise":
				noise_seed = (noise_seed * 1664525 + 1013904223) & 0xffffffff
				var white := float(noise_seed) / 4294967296.0 * 2.0 - 1.0
				var a := 1.0 - exp(-TAU * v.cutoff * dt)
				v.lp += (white * pow(1.0 - p, 2.0) - v.lp) * a
				s += v.lp * v.level
				continue
			var f: float = v.f0 * pow(v.f1 / v.f0, p)
			v.phase = fmod(v.phase + f * dt, 1.0)
			var w: float
			if v.kind == "triangle":
				w = 1.0 - 4.0 * absf(v.phase - 0.5)
			else:
				w = sin(TAU * v.phase)
			var g: float
			if v.attack > 0.0 and age < v.attack:
				g = 0.001 * pow(v.level / 0.001, age / v.attack)
			else:
				var start_t: float = v.attack
				g = v.level * pow(0.001 / v.level, (age - start_t) / maxf(0.001, v.dur - start_t))
			s += w * g
		var out := tanh(s * volume * 1.6)
		playback.push_frame(Vector2(out, out))
	clock += frames * dt
	voices = voices.filter(func(v): return clock - v.start <= v.dur + 0.02)

extends Node3D
## Herói do cemitério (Mago ou Cowboy). Anda com WASD, olha para o mouse e usa as habilidades 1 e 2.

var tipo := "Mago"
var mundo: Node3D
var vida_max := 100.0
var vida := 100.0
var morto := false

var modelo: Node3D
var anim: AnimationPlayer
var luz: OmniLight3D
var info: Dictionary
var ocupado := 0.0          # tempo travado numa animação de ação
var recarga := {1: 0.0, 2: 0.0, 3: 0.0, 4: 0.0}
const RECARGA_TOTAL := {"Mago": {1: 0.45, 2: 3.5, 3: 10.0, 4: 24.0}, "Cowboy": {1: 0.28, 2: 2.5, 3: 6.0, 4: 24.0}}
const NOMES := {"Mago": ["Bola de fogo", "Gelo em área", "Orbes de fogo", "Chuva de meteoros"],
	"Cowboy": ["Tiro", "Mortal", "Dinamite", "Olho morto"]}
const TECLAS := ["1", "2", "Q", "F"]
var orbes_t := 0.0          # Mago: tempo restante dos orbes de fogo
var orbes: Array = []
var levitar := 0.0          # Mago: altura extra durante a suprema
var invulneravel := 0.0
var balas := 6
var recarregando := 0.0
var esquiva := Vector3.ZERO
var esquiva_t := 0.0
var _agendados: Array = []  # [tempo, Callable]

const RAIO := 0.4
const VFX := preload("res://scripts/cemiterio/vfx.gd")
var overlay: StandardMaterial3D     # piscar vermelho ao levar dano
var flash := 0.0
var socket_boca: Node3D
var socket_orbe: Node3D


func _ready() -> void:
	info = _ler_json("res://data/cemiterio/%s.json" % tipo)
	modelo = (load("res://assets/personagens/%s/%s.glb" % [tipo, tipo]) as PackedScene).instantiate()
	add_child(modelo)
	anim = modelo.get_node("AnimationPlayer")
	_preparar_clipes(anim, info)
	_paleta(modelo)
	luz = OmniLight3D.new()
	luz.light_color = Color("ffd9b0")
	luz.light_energy = 0.9
	luz.omni_range = 7.0
	luz.position = Vector3(0, 2.4, 0)
	add_child(luz)
	anim.play("Idle")
	overlay = VFX.criar_overlay(modelo)
	socket_boca = modelo.find_child("MuzzleSocket", true, false)
	socket_orbe = modelo.find_child("OrbSocket", true, false)


static func _ler_json(path: String) -> Dictionary:
	var f := FileAccess.open(path, FileAccess.READ)
	return JSON.parse_string(f.get_as_text()) if f else {}


static func _preparar_clipes(ap: AnimationPlayer, dados: Dictionary) -> void:
	for nome in ap.get_animation_list():
		var c: Dictionary = dados.get("clips", {}).get(nome, {})
		ap.get_animation(nome).loop_mode = Animation.LOOP_LINEAR if c.get("loop", false) else Animation.LOOP_NONE


static func _paleta(n: Node) -> void:
	if n is MeshInstance3D and n.mesh:
		for i in n.mesh.get_surface_count():
			var m := n.mesh.surface_get_material(i) as BaseMaterial3D
			if m:
				m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
				if m.emission_enabled: m.emission_energy_multiplier = 2.5
	for c in n.get_children(): _paleta(c)


func _process(delta: float) -> void:
	for k in recarga: recarga[k] = maxf(0.0, recarga[k] - delta)
	invulneravel = maxf(0.0, invulneravel - delta)
	flash = maxf(0.0, flash - delta * 5.0)
	overlay.albedo_color = Color(1.0, 0.15, 0.1, flash * 0.65)
	_orbes(delta)
	modelo.position.y = lerpf(modelo.position.y, levitar, 1.0 - exp(-5.0 * delta))
	for a in _agendados.duplicate():
		a[0] -= delta
		if a[0] <= 0.0:
			_agendados.erase(a)
			if not morto: a[1].call()
	if morto: return
	if recarregando > 0.0:
		recarregando -= delta
		if recarregando <= 0.0: balas = 6

	var mira: Vector3 = mundo.mira
	var para_mira := Vector3(mira.x - position.x, 0, mira.z - position.z)

	# esquiva do Cowboy: desloca rápido na direção escolhida
	if esquiva_t > 0.0:
		esquiva_t -= delta
		ocupado -= delta
		# rastro de poeira durante o mortal
		if int(esquiva_t * 30.0) % 3 == 0: VFX.poeira(mundo, position, 1, 0.1)
		position = mundo.resolver(position + esquiva * delta, RAIO)
		return

	var entrada := Vector3.ZERO
	if Input.is_physical_key_pressed(KEY_W) or Input.is_physical_key_pressed(KEY_UP): entrada.z -= 1
	if Input.is_physical_key_pressed(KEY_S) or Input.is_physical_key_pressed(KEY_DOWN): entrada.z += 1
	if Input.is_physical_key_pressed(KEY_A) or Input.is_physical_key_pressed(KEY_LEFT): entrada.x -= 1
	if Input.is_physical_key_pressed(KEY_D) or Input.is_physical_key_pressed(KEY_RIGHT): entrada.x += 1
	entrada = entrada.normalized()
	var devagar := Input.is_physical_key_pressed(KEY_SHIFT)
	var clipe := "Walk" if devagar else "Run"
	var vel: float = info.get("clips", {}).get(clipe, {}).get("speed_mps", 3.0)
	if ocupado > 0.0:
		ocupado -= delta
		vel *= 0.35

	if entrada != Vector3.ZERO:
		position = mundo.resolver(position + entrada * vel * delta, RAIO)
	# olha para o mouse enquanto ataca; senão para onde anda
	var olhar := para_mira if (ocupado > 0.0 or entrada == Vector3.ZERO) else entrada
	if olhar.length() > 0.05:
		var alvo := atan2(olhar.x, olhar.z)
		modelo.rotation.y = lerp_angle(modelo.rotation.y, alvo, 1.0 - exp(-14.0 * delta))
	if ocupado <= 0.0:
		_tocar(clipe if entrada != Vector3.ZERO else "Idle")


func _tocar(nome: String, mistura := 0.15) -> void:
	if anim.current_animation != nome or not anim.is_playing():
		anim.play(nome, mistura)


func _acao(nome: String) -> float:
	var dur: float = info.get("clips", {}).get(nome, {}).get("seconds", 0.6)
	anim.play(nome, 0.08)
	anim.seek(0.0, true)
	ocupado = dur
	return dur


func _depois(t: float, f: Callable) -> void:
	_agendados.append([t, f])


func _dir_mira() -> Vector3:
	var d := Vector3(mundo.mira.x - position.x, 0, mundo.mira.z - position.z)
	if d.length() < 0.1: d = Vector3(sin(modelo.rotation.y), 0, cos(modelo.rotation.y))
	modelo.rotation.y = atan2(d.x, d.z)
	return d.normalized()


func habilidade(n: int) -> void:
	if morto or recarga.get(n, 0.0) > 0.0 or esquiva_t > 0.0: return
	if tipo == "Mago":
		if n == 1 and _livre(0.15):
			var d := _dir_mira()
			_acao("Cast")
			recarga[1] = 0.45
			_depois(info["clips"]["Cast"].get("release_s", 0.36), func():
				var origem := position + Vector3(0, 1.3, 0) + d * 0.6
				if socket_orbe and socket_orbe.is_inside_tree():
					origem = socket_orbe.global_position + d * 0.3
				mundo.bola_de_fogo(origem, d, 34.0 * fogo_mult()))
		elif n == 2 and _livre(0.15):
			_dir_mira()
			_acao("CastArea")
			recarga[2] = 3.5
			_depois(info["clips"]["CastArea"].get("impact_s", 0.48), func():
				mundo.anel_de_gelo(position, 4.0, 30.0))
		elif n == 3 and _livre(0.15):
			# Orbes de fogo: três orbes giram por 60 s e dobram o dano de fogo
			_acao("CastBuff")
			recarga[3] = RECARGA_TOTAL["Mago"][3]
			var c: Dictionary = info["clips"]["CastBuff"]
			_depois(c.get("buff_s", 0.504), func(): _criar_orbes(float(c.get("buff_dur_s", 60))))
		elif n == 4 and _livre(0.15):
			# Suprema: levita e canaliza, bate o cajado e 18 meteoros caem num raio de 5 m
			_acao("CastUltimate")
			recarga[4] = RECARGA_TOTAL["Mago"][4]
			invulneravel = 2.2
			var c: Dictionary = info["clips"]["CastUltimate"]
			var canal: Array = c.get("channel_s", [0.792, 1.606])
			_depois(0.15, func(): levitar = 0.45)
			_depois(float(canal[0]), func(): mundo.canalizar_suprema(position, float(canal[1]) - float(canal[0]) + 0.3))
			_depois(float(c.get("impact_s", 1.76)), func():
				levitar = 0.0
				mundo.chuva_de_meteoros(position, 5.0, 18, 70.0 * fogo_mult()))
	else:
		if n == 1 and _livre(0.1):
			if recarregando > 0.0: return
			if balas <= 0:
				recarregar()
				return
			var d := _dir_mira()
			_acao("Shoot")
			recarga[1] = 0.28
			balas -= 1
			var cabeca := balas == 0   # a sexta bala é na cabeça
			var alvo: Node3D = mundo.alvo_na_linha(position, d)
			if alvo:
				var ponto: Vector3 = alvo.position + Vector3(0, 1.65 if cabeca else 1.1, 0)
				_disparo(d, ponto, cabeca)
				VFX.impacto_bala(mundo, ponto, d, cabeca)
				alvo.levar_dano(80.0 if cabeca else 30.0, d, cabeca)
			else:
				# errou: a bala vai até 14 m e levanta poeira no chão
				var fim := Vector3(position.x, 0.05, position.z) + d * 14.0
				fim = mundo.resolver(fim, 0.0)
				_disparo(d, fim + Vector3(0, 0.1, 0), cabeca)
				VFX.poeira(mundo, fim, 3, 0.1)
			if balas == 0: _depois(0.35, recarregar)
		elif n == 2:
			# Mortal: salto de esquiva para onde está andando (ou para trás)
			var dir := Vector3.ZERO
			if Input.is_physical_key_pressed(KEY_W): dir.z -= 1
			if Input.is_physical_key_pressed(KEY_S): dir.z += 1
			if Input.is_physical_key_pressed(KEY_A): dir.x -= 1
			if Input.is_physical_key_pressed(KEY_D): dir.x += 1
			if dir == Vector3.ZERO: dir = -_dir_mira()
			dir = dir.normalized()
			modelo.rotation.y = atan2(dir.x, dir.z)
			var dur := _acao("Dodge")
			VFX.poeira(mundo, position, 8, 0.35)
			var aire: Array = info["clips"]["Dodge"].get("airborne_s", [0.161, 0.513])
			_depois(float(aire[1]), func(): VFX.poeira(mundo, position, 10, 0.45))
			esquiva = dir * (4.2 / dur)
			esquiva_t = dur
			invulneravel = dur
			recarga[2] = 2.5
		elif n == 3 and _livre(0.1):
			# Dinamite: pega aos 0,14 s, arremessa aos 0,5 s; explode 1,15 s depois
			var d := _dir_mira()
			var chao := Vector3(position.x, 0, position.z)
			var alvo := Vector3(mundo.mira.x, 0, mundo.mira.z)
			var v := alvo - chao
			if v.length() > 9.0: alvo = chao + v.normalized() * 9.0
			elif v.length() < 1.5: alvo = chao + d * 1.5
			_acao("Throw")
			recarga[3] = RECARGA_TOTAL["Cowboy"][3]
			_depois(float(info["clips"]["Throw"].get("release_s", 0.495)), func():
				mundo.dinamite(position + Vector3(0, 1.6, 0) + d * 0.4, alvo, 1.15, 100.0, 3.2))
		elif n == 4 and _livre(0.1):
			# Suprema: Olho morto. O tempo quase para; até seis mortos levam um tiro na cabeça
			var marcados: Array = mundo.esqueletos_vivos()
			marcados.sort_custom(func(a, b): return a.position.distance_to(position) < b.position.distance_to(position))
			marcados = marcados.slice(0, 6)
			var dur := _acao("DeadEye")
			recarga[4] = RECARGA_TOTAL["Cowboy"][4]
			invulneravel = dur
			mundo.olho_morto(dur, marcados)
			var tiros: Array = info["clips"]["DeadEye"].get("shots_s", [0.432, 0.612, 0.792, 0.972, 1.152, 1.332])
			for i in tiros.size():
				var idx := i
				_depois(float(tiros[i]), func():
					if idx < marcados.size(): _tiro_olho_morto(marcados[idx]))


func fogo_mult() -> float:
	return 2.0 if orbes_t > 0.0 else 1.0


func _criar_orbes(dur: float) -> void:
	for o in orbes:
		if is_instance_valid(o): o.queue_free()
	orbes.clear()
	orbes_t = dur
	for i in 3:
		var no := Node3D.new()
		var m := MeshInstance3D.new()
		var s := SphereMesh.new()
		s.radius = 0.16
		s.height = 0.32
		m.mesh = s
		var mat := StandardMaterial3D.new()
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		mat.albedo_color = Color("ffb347")
		mat.emission_enabled = true
		mat.emission = Color("ff6a1a")
		mat.emission_energy_multiplier = 4.0
		m.material_override = mat
		no.add_child(m)
		var l := OmniLight3D.new()
		l.light_color = Color("ff8a2a")
		l.light_energy = 0.9
		l.omni_range = 2.6
		no.add_child(l)
		add_child(no)
		orbes.append(no)
		VFX.rastro_fogo(no, 0.45)
	mundo._clarao(position + Vector3(0, 1.4, 0), Color("ff8a2a"), 5.0)
	VFX.anel(mundo, position + Vector3(0, 1.3, 0), 1.6, Color(1.0, 0.55, 0.15, 0.9), 0.35, 0.1)
	VFX.impacto_fogo(mundo, position + Vector3(0, 1.3, 0), 0.7)


func _orbes(delta: float) -> void:
	if orbes.is_empty(): return
	orbes_t -= delta
	if orbes_t <= 0.0 or morto:
		for o in orbes:
			if is_instance_valid(o): o.queue_free()
		orbes.clear()
		orbes_t = 0.0
		return
	var t := Time.get_ticks_msec() / 1000.0
	for i in orbes.size():
		var a := t * 2.6 + i * TAU / 3.0
		orbes[i].position = Vector3(cos(a) * 1.1, 1.3 + sin(t * 3.0 + i) * 0.15, sin(a) * 1.1)
		# os orbes queimam quem encostar (10 de dano, com folga por alvo)
		var gp: Vector3 = position + orbes[i].position
		for e in mundo.esqueletos_vivos():
			if Vector2(e.position.x - gp.x, e.position.z - gp.z).length() < 0.6 and float(e.get_meta("orbe_cd", 0.0)) <= t:
				e.set_meta("orbe_cd", t + 0.6)
				e.levar_dano(10.0, Vector3(e.position.x - position.x, 0, e.position.z - position.z).normalized())


func _tiro_olho_morto(alvo) -> void:
	if not is_instance_valid(alvo) or alvo.morto: return
	var d := Vector3(alvo.position.x - position.x, 0, alvo.position.z - position.z).normalized()
	modelo.rotation.y = atan2(d.x, d.z)
	var cabeca: Vector3 = alvo.position + Vector3(0, 1.65, 0)
	_disparo(d, cabeca, true)
	VFX.impacto_bala(mundo, cabeca, d, true)
	alvo.levar_dano(160.0, d, true)


## Posição da boca do revólver (socket do modelo, se houver).
func _boca(d: Vector3) -> Vector3:
	if socket_boca and socket_boca.is_inside_tree():
		return socket_boca.global_position
	return position + Vector3(0, 1.35, 0) + d * 0.7


## Clarão na boca + rastro da bala até o ponto.
func _disparo(d: Vector3, ate: Vector3, forte := false) -> void:
	var b := _boca(d)
	VFX.tiro_boca(mundo, b, d, forte)
	mundo.rastro_bala(b, ate)


func habilidades_info() -> Array:
	var out: Array = []
	for n in [1, 2, 3, 4]:
		out.append({"tecla": TECLAS[n - 1], "nome": NOMES[tipo][n - 1], "resta": recarga[n],
			"total": RECARGA_TOTAL[tipo][n], "ativo": n == 3 and orbes_t > 0.0})
	return out


func recarregar() -> void:
	if tipo != "Cowboy" or balas == 6 or recarregando > 0.0 or morto: return
	recarregando = _acao("Reload")


func levar_dano(dano: float) -> void:
	if morto or invulneravel > 0.0: return
	vida = maxf(0.0, vida - dano)
	mundo.tremor = 0.2
	flash = 1.0
	mundo.dano_tela(dano / 10.0)
	VFX.numero(mundo, position + Vector3(0, 2.2, 0), dano, Color("ff5a5a"))
	VFX.rajada(mundo, position + Vector3(0, 1.2, 0), {"qtd": 8, "vida": 0.4, "malha": "cristal", "vel": Vector2(1.5, 3.5),
		"grav": Vector3(0, -6, 0), "tam": Vector2(0.06, 0.12), "cores": [Color(1, 0.3, 0.25, 1), Color(0.6, 0.05, 0.05, 0)]})
	if vida <= 0.0:
		morto = true
		anim.play("Die", 0.1)
		mundo.heroi_caiu()
	elif ocupado <= 0.0:
		_acao("Hit")


func texto_extra() -> String:
	if tipo == "Cowboy":
		if recarregando > 0.0: return "Recarregando…"
		return "Balas " + "●".repeat(balas) + "○".repeat(6 - balas)
	if orbes_t > 0.0: return "Orbes %d s · fogo x2" % ceil(orbes_t)
	return "Fogo x1"


## Pode agir: fora de uma ação, ou só cambaleando de um golpe (as habilidades interrompem o Hit).
func _livre(folga: float) -> bool:
	return ocupado <= folga or anim.current_animation == "Hit"

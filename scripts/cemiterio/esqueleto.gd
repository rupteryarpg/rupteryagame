extends Node3D
## Esqueleto: sobe da cova (Rise), anda até o herói e ataca; Hit/Die ao levar dano.

const Heroi := preload("res://scripts/cemiterio/heroi.gd")
const RAIO := 0.35
const VFX := preload("res://scripts/cemiterio/vfx.gd")

var mundo: Node3D
var cova: Dictionary
var vida_max := 50.0
var vida := 50.0
var morto := false
var ativo := false          # false enquanto sobe da cova
var lento := 0.0

var modelo: Node3D
var anim: AnimationPlayer
var info: Dictionary
var ocupado := 0.0
var t := 0.0
var golpe_t := -1.0
var vel := 1.1
var folego := 0.0       # pausa entre golpes
var _mat_olho: BaseMaterial3D
var _vel_anim := 1.0     # velocidade da animação antes do fator de tempo (Olho morto)
var overlay: StandardMaterial3D   # branco ao levar dano, azul quando lento (gelo)
var flash := 0.0
var _terra := false


func _ready() -> void:
	vida = vida_max
	vel = randf_range(1.0, 1.35)
	info = Heroi._ler_json("res://data/cemiterio/Esqueleto.json")
	modelo = (load("res://assets/personagens/Esqueleto/Esqueleto.glb") as PackedScene).instantiate()
	add_child(modelo)
	anim = modelo.get_node("AnimationPlayer")
	Heroi._preparar_clipes(anim, info)
	Heroi._paleta(modelo)
	anim.play("Rise")
	overlay = VFX.criar_overlay(modelo)


func _clipe(nome: String, campo: String, padrao: float) -> float:
	return float(info.get("clips", {}).get(nome, {}).get(campo, padrao))


func _process(delta: float) -> void:
	var f: float = 1.0 if morto else float(mundo.fator_tempo)
	delta *= f
	anim.speed_scale = _vel_anim * f
	t += delta
	flash = maxf(0.0, flash - delta * 6.0)
	if flash > 0.0: overlay.albedo_color = Color(1, 1, 1, flash * 0.8)
	elif lento > 0.0 and not morto: overlay.albedo_color = Color(0.45, 0.8, 1.0, 0.35)
	else: overlay.albedo_color = Color(1, 1, 1, 0)
	# a terra estoura quando a mão chega à borda da cova
	if not ativo and not _terra and t >= _clipe("Rise", "hand_s", 0.98):
		_terra = true
		VFX.rajada(mundo, position + Vector3(0, 0.3, 0), {"qtd": 14, "vida": 0.9, "malha": "cubo", "mat": "solido",
			"dir": Vector3.UP, "espalhar": 35.0, "vel": Vector2(2.5, 5.0), "grav": Vector3(0, -12, 0), "raio": 0.4,
			"tam": Vector2(0.1, 0.22), "curva": VFX.curva([Vector2(0, 1), Vector2(0.85, 1), Vector2(1, 0)]),
			"cores": [Color("4a3a2a"), Color("3a2e22")]})
		VFX.poeira(mundo, position, 8, 0.5)
	if morto:
		if t > 4.0:
			position.y -= delta * 0.6
			if t > 6.0: queue_free()
		return
	if not ativo:
		# no fim do Rise ele está 1,05 m à frente da cova: move a raiz e troca para Idle sem mistura
		if t >= _clipe("Rise", "seconds", 3.0):
			var frente := Vector3(sin(rotation.y), 0, cos(rotation.y))
			position += frente * _clipe("Rise", "rise_out_m", 1.05)
			ativo = true
			anim.play("Idle", 0.0)
		return

	lento = maxf(0.0, lento - delta)
	var heroi: Node3D = mundo.heroi
	if heroi == null or not is_instance_valid(heroi): return
	var para := Vector3(heroi.position.x - position.x, 0, heroi.position.z - position.z)
	var dist := para.length()

	if ocupado > 0.0:
		ocupado -= delta
		if golpe_t >= 0.0:
			golpe_t -= delta
			if golpe_t < 0.0 and dist < _clipe("Attack", "range_m", 1.6) + 0.2 and not heroi.morto:
				heroi.levar_dano(7.0)
		return

	if heroi.morto:
		_tocar("Idle")
		return

	rotation.y = lerp_angle(rotation.y, atan2(para.x, para.z), 1.0 - exp(-8.0 * delta))
	folego = maxf(0.0, folego - delta)
	if dist < 1.3 and folego <= 0.0:
		folego = 0.8
		anim.play("Attack", 0.1)
		anim.seek(0.0, true)
		ocupado = _clipe("Attack", "seconds", 0.9)
		golpe_t = _clipe("Attack", "hit_s", 0.414)
		return
	if dist < 1.1:
		_tocar("Idle")
		return

	var v := vel * (0.45 if lento > 0.0 else 1.0)
	var passo := para / maxf(dist, 0.001) * v * delta
	# separação entre esqueletos
	for o in mundo.esqueletos_vivos():
		if o == self: continue
		var d := Vector3(position.x - o.position.x, 0, position.z - o.position.z)
		if d.length() < 0.8 and d.length() > 0.001:
			passo += d.normalized() * (0.8 - d.length()) * 2.0 * delta
	position = mundo.resolver(position + passo, RAIO)
	_tocar("Walk")
	_vel_anim = v / _clipe("Walk", "speed_mps", 0.632)


func _tocar(nome: String) -> void:
	if nome != "Walk": _vel_anim = 1.0
	if anim.current_animation != nome or not anim.is_playing():
		anim.play(nome, 0.15)


func levar_dano(dano: float, dir: Vector3, critico := false) -> void:
	if morto or not ativo: return
	vida -= dano
	flash = 1.0
	VFX.numero(mundo, position + Vector3(0, 2.1, 0), dano, Color("ffd23a") if critico else Color("ffffff"), critico)
	position = mundo.resolver(position + dir * 0.25, RAIO)
	_vel_anim = 1.0
	if vida <= 0.0:
		morto = true
		t = 0.0
		anim.play("Die", 0.05)
		mundo.esqueleto_morreu(self)
		VFX.ossos(mundo, position)
	else:
		anim.play("Hit", 0.05)
		anim.seek(0.0, true)
		ocupado = _clipe("Hit", "seconds", 0.47)
		golpe_t = -1.0

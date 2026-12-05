## Combate por turnos de Rupterya.
## Regras: castTurns → executa → cooldownTurns. Telegraph visível para jogador e IA.
class_name Combat
extends RefCounted

signal log_line(tipo: String, texto: String)
signal battle_ended(vitoria: bool, resultado: Dictionary)

var hero: Character
var contract: Dictionary = {}
var level: int = 1
var turn: int = 1
var target: int = 0
var foes: Array = []          ## Array[Dictionary]
var allies: Array = []        ## invocações (servo do Necromante)
var marks: Array = []         ## efeitos no jogador
var shield: int = 0
var cooldowns: Dictionary = {}
var cast: Dictionary = {}     ## preparação do jogador
var concentration: int = 0
var took_damage: bool = false
var clean_round: bool = true
var counter_lock: bool = false
var mini_boss: Dictionary = {}
var over: bool = false

const FOE_SKILLS := [
	{"k": "Golpe Pesado", "mul": 1.7, "cast": 1, "cd": 2, "dt": "fisico"},
	{"k": "Investida Brutal", "mul": 2.1, "cast": 2, "cd": 3, "dt": "fisico"},
	{"k": "Rugido Sombrio", "mul": 1.5, "cast": 1, "cd": 2, "dt": "necro"},
	{"k": "Martelo Demoníaco", "mul": 2.4, "cast": 2, "cd": 4, "dt": "fisico"},
]


# ============================================================
#  MITIGAÇÃO E DANO
# ============================================================

static func mitigate_foe(dmg: float, foe_def: float) -> int:
	var D: Dictionary = DB.balance["defense"]
	var r: float = minf(float(D["foeCap"]), foe_def / (foe_def + float(D["foeK"])))
	return maxi(1, int(round(dmg * (1.0 - r))))


static func mitigate_player(dmg: float, def_value: float) -> float:
	var D: Dictionary = DB.balance["defense"]
	var d := maxf(0.0, def_value)
	var r: float = minf(float(D["playerCap"]), d / (d + float(D["playerK"])))
	return dmg * (1.0 - r)


func mark(list: Array, id: String) -> Dictionary:
	for m in list:
		if m["id"] == id:
			return m
	return {}


func add_mark(list: Array, id: String, turns: int, val: float) -> void:
	var m := mark(list, id)
	if m.is_empty():
		list.append({"id": id, "turns": turns, "val": val})
	else:
		m["turns"] = maxi(int(m["turns"]), turns)
		m["val"] = maxf(float(m["val"]), val)


func tick_marks(list: Array) -> void:
	for i in range(list.size() - 1, -1, -1):
		list[i]["turns"] = int(list[i]["turns"]) - 1
		if int(list[i]["turns"]) <= 0:
			list.remove_at(i)


# ============================================================
#  INÍCIO DA CAÇADA
# ============================================================

func start(p_hero: Character, contract_id: String) -> void:
	hero = p_hero
	contract = DB.contract_by_id(contract_id)
	assert(not contract.is_empty(), "Contrato inexistente: " + contract_id)
	level = clampi(hero.level, int(contract["a"]), int(contract["b"]))
	turn = 1
	target = 0
	foes.clear(); allies.clear(); marks.clear()
	shield = 0; cooldowns.clear(); cast = {}
	concentration = 0; took_damage = false; clean_round = true
	mini_boss = {}
	over = false

	var count := randi_range(int(contract["c"][0]), int(contract["c"][1]))
	for i in count:
		foes.append(make_foe(String(contract["p"][randi() % contract["p"].size()]), level, bool(contract.get("bs", 0))))

	# mini-boss: mesma família do encontro, nunca em contrato de chefe
	if randf() < mini_boss_chance(contract):
		var monstro := String(contract["p"][randi() % contract["p"].size()])
		var def := pick_mini_boss(monstro)
		if not def.is_empty():
			mini_boss = def
			foes.push_front(make_mini_boss(def, monstro, level))
			if foes.size() > 4:
				foes.pop_back()
	_label_duplicate_foes()

	if hero.class_data().get("combatResource", false):
		hero.res = 0
		_log("sys", "%s começa em zero e é conquistada em combate." % String(hero.class_data()["res"]))
	_log("sys", "Contrato aceito: %s — %s." % [contract["n"], contract["zone"]])
	_log("sys", "%d inimigo(s) de Nv.%d." % [foes.size(), level])
	if not mini_boss.is_empty():
		_log("sys", "⚑ MINI-BOSS: %s (%s)." % [mini_boss["name"], mini_boss["role"]])

func _label_duplicate_foes() -> void:
	var totals := {}
	for foe in foes:
		if String(foe.get("mini", "")) == "": totals[foe["name"]] = int(totals.get(foe["name"], 0)) + 1
	var seen := {}
	var roman := ["I", "II", "III", "IV"]
	for foe in foes:
		var base := String(foe["name"])
		if String(foe.get("mini", "")) != "" or int(totals.get(base, 0)) <= 1: continue
		var index := int(seen.get(base, 0))
		seen[base] = index + 1
		foe["name"] = "%s %s" % [base, roman[index] if index < roman.size() else str(index + 1)]


func make_foe(monster: String, lvl: int, boss: bool) -> Dictionary:
	var info := DB.foe_info(monster)
	var kind: Dictionary = DB.foe_archetypes.get(info["kind"], DB.foe_archetypes["comum"])
	var F: Dictionary = DB.balance["foe"]
	var hp := int(round((float(F["hpBase"]) + lvl * float(F["hpPerLevel"])) * float(kind["hp"])
		* (float(F["bossHp"]) if boss else 1.0)))
	var dmg_mul: float = float(kind["dmg"]) * (float(F["bossDmg"]) if boss else 1.0)
	var dt := "fisico"
	match String(info["fam"]):
		"demonio": dt = "fogo"
		"morto-vivo": dt = "necro"
		"espirito": dt = "arcano"
	return {
		"name": monster, "lvl": lvl, "boss": boss, "fam": info["fam"], "kind": info["kind"],
		"hp": hp, "maxHp": hp,
		"min": maxi(2, int(round((float(F["minBase"]) + lvl * float(F["minPerLevel"])) * dmg_mul))),
		"max": maxi(4, int(round((float(F["maxBase"]) + lvl * float(F["maxPerLevel"])) * dmg_mul))),
		"def": int(round(lvl * float(F["defPerLevel"]) * float(kind["def"]))),
		"dodge": float(kind["dodge"]), "marks": [], "dt": dt,
		"resist": DB.family_resist.get(info["fam"], {}).duplicate(),
		"curse": 0.0, "cast": {}, "cdLeft": 0, "mini": "", "role": "", "skills": []
	}


func mini_boss_chance(c: Dictionary) -> float:
	var M: Dictionary = DB.balance["miniBoss"]
	if bool(c.get("bs", 0)):
		return float(M["bossChance"])
	return float(M["chance"]) * (1.4 if bool(c.get("sp", 0)) else 1.0)


func pick_mini_boss(monster: String) -> Dictionary:
	var fam := DB.foe_family(monster)
	var por_nome: Array = []
	var por_familia: Array = []
	for m in DB.minibosses["defs"]:
		var base: Variant = m.get("base", null)
		if base != null and base is Array and base.has(monster):
			por_nome.append(m)
		if String(m["fam"]) == fam:
			por_familia.append(m)
	var pool: Array = por_nome if not por_nome.is_empty() else por_familia
	if pool.is_empty():
		return {}
	var total := 0.0
	for m in pool:
		total += float(m["spawnWeight"])
	var n := randf() * total
	for m in pool:
		n -= float(m["spawnWeight"])
		if n <= 0.0:
			return m
	return pool[0]


func make_mini_boss(def: Dictionary, monster: String, lvl: int) -> Dictionary:
	var M: Dictionary = DB.balance["miniBoss"]
	var f := make_foe(monster, lvl, false)
	var kind: Dictionary = DB.foe_archetypes.get(def["kind"], DB.foe_archetypes["comum"])
	var hp := int(round(float(f["maxHp"]) * float(M["hp"]) * float(kind["hp"])))
	f["name"] = String(def["name"])
	f["mini"] = String(def["id"])
	f["role"] = String(def["role"])
	f["hp"] = hp
	f["maxHp"] = hp
	f["min"] = int(round(float(f["min"]) * float(M["dmg"])))
	f["max"] = int(round(float(f["max"]) * float(M["dmg"])))
	f["def"] = int(round(float(f["def"]) * float(M["def"])))
	f["skills"] = DB.minibosses["skills"].get(def["skills"], DB.minibosses["skills"]["bruto"])
	return f


# ============================================================
#  HABILIDADES: rank, custo, preparação e cooldown
# ============================================================

## Rank pelo nível do personagem; nunca melhora tudo ao mesmo tempo.
static func skill_rank(level_: int) -> int:
	var r := 1
	var levels: Array = DB.ranks["levels"]
	for i in range(1, levels.size()):
		if level_ >= int(levels[i]):
			r = i
	return r


static func ranked_skill(sk: Dictionary, level_: int) -> Dictionary:
	var r := skill_rank(level_)
	var rules: Array = DB.ranks["rules"]
	var mod: Dictionary = rules[r] if r < rules.size() and rules[r] != null else {}
	var out := sk.duplicate(true)
	out["rank"] = r
	if sk.has("mul") and sk["mul"] != null:
		out["mul"] = snappedf(float(sk["mul"]) * (1.0 + float(mod.get("mul", 0.0))), 0.001)
	out["cd"] = maxi(0, int(sk.get("cd", 0)) + int(mod.get("cd", 0)))
	var cast_mod := int(mod.get("cast", 0)) if (sk.get("ultimate", false) or int(sk.get("cast", 0)) >= 2) else 0
	out["cast"] = maxi(0, int(sk.get("cast", 0)) + cast_mod)
	return out


func skill_of(i: int) -> Dictionary:
	return ranked_skill(hero.class_data()["skills"][i], hero.level)


## Custo em fração do recurso máximo (seção 2). Disciplina é plana.
func skill_cost(sk: Dictionary, d: Dictionary = {}) -> int:
	if not sk.has("costPct") or sk["costPct"] == null:
		return int(sk.get("cost", 0))
	var dv: Dictionary = d if not d.is_empty() else hero.derived()
	return int(round(float(dv["res"]) * float(sk["costPct"])))


func cooldown_left(i: int) -> int:
	return int(cooldowns.get(i, 0))


func skill_state(i: int) -> Dictionary:
	var sk := skill_of(i)
	if over:
		return {"ok": false, "why": "Combate encerrado"}
	if not cast.is_empty():
		return {"ok": false, "why": "Preparando"}
	var cd := cooldown_left(i)
	if cd > 0:
		return {"ok": false, "why": "Recarga %d" % cd}
	if hero.res < skill_cost(sk):
		return {"ok": false, "why": "Sem recurso"}
	if sk.get("summon", false) and alive_allies().size() >= int(DB.balance["necromancer"]["servoLimit"]):
		return {"ok": false, "why": "Servo em campo"}
	return {"ok": true}


func alive_foes() -> Array:
	return foes.filter(func(f): return int(f["hp"]) > 0)


func alive_allies() -> Array:
	return allies.filter(func(a): return int(a["hp"]) > 0)


# ============================================================
#  TURNO DO JOGADOR
# ============================================================

func use_skill(i: int) -> Dictionary:
	var st := skill_state(i)
	if not st["ok"]:
		return st
	var sk := skill_of(i)
	var custo := skill_cost(sk)
	hero.res -= custo
	if int(sk.get("cast", 0)) > 0:
		cast = {
			"i": i, "name": String(sk["k"]), "left": int(sk["cast"]), "total": int(sk["cast"]),
			"interruptible": bool(sk.get("interruptible", true)),
			"telegraphed": bool(sk.get("telegraphed", true)),
			"refund": int(round(custo * 0.5))
		}
		_log("sys", "%s inicia %s — preparação de %d turno(s)." % [hero.name, sk["k"], int(sk["cast"])])
		end_round()
		return {"ok": true, "preparing": true}
	execute(i)
	end_round()
	return {"ok": true, "preparing": false}


## Mantém a preparação: passa o turno sem agir.
func wait_turn() -> void:
	if cast.is_empty():
		return
	end_round()


func cancel_cast() -> bool:
	if cast.is_empty():
		return false
	hero.res = mini(int(hero.derived()["res"]), hero.res + int(cast.get("refund", 0)))
	_log("sys", "%s cancelado. Metade do recurso devolvido." % cast["name"])
	cast = {}
	return true

func use_consumable(item: Dictionary) -> Dictionary:
	if over:
		return {"ok": false, "why": "Combate encerrado"}
	if item.get("kind", "") != "consumivel" or not hero.bag.has(item):
		return {"ok": false, "why": "Consumível indisponível"}
	var d := hero.derived()
	var amount := 0
	match String(item.get("eff", "")):
		"hp":
			amount = int(round(float(d["hp"]) * float(item.get("pct", 0.0))))
			hero.hp = mini(int(d["hp"]), hero.hp + amount)
			_log("heal", "%s usa %s: +%d de Vida." % [hero.name, item.get("name", "Poção"), amount])
		"res":
			amount = int(round(float(d["res"]) * float(item.get("pct", 0.0))))
			hero.res = mini(int(d["res"]), hero.res + amount)
			_log("heal", "%s usa %s: +%d de %s." % [hero.name, item.get("name", "Elixir"), amount, hero.class_data().get("res", "Recurso")])
		"moral":
			amount = int(item.get("val", 0))
			hero.morale = mini(100, hero.morale + amount)
			_log("heal", "%s usa %s: +%d de Moral." % [hero.name, item.get("name", "Consumível"), amount])
		_:
			return {"ok": false, "why": "Efeito desconhecido"}
	hero.bag.erase(item)
	end_round()
	return {"ok": true, "amount": amount}


func interrupt_cast(motivo: String) -> bool:
	if cast.is_empty():
		return false
	if not bool(cast.get("interruptible", true)):
		_log("sys", "%s resiste à interrupção." % cast["name"])
		return false
	_log("miss", "%s foi interrompido (%s)." % [cast["name"], motivo])
	hero.res = mini(int(hero.derived()["res"]), hero.res + int(cast.get("refund", 0)))
	cast = {}
	return true


func execute(i: int) -> void:
	var sk := skill_of(i)
	var d := hero.derived()

	if sk.has("gain"):
		hero.res = mini(int(d["res"]), hero.res + int(sk["gain"]))
	if sk.has("healPct"):
		var h := int(round(float(d["hp"]) * float(sk["healPct"]) * hero.heal_bonus()))
		hero.hp = mini(int(d["hp"]), hero.hp + h)
		_log("heal", "%s: +%d de vida." % [sk["k"], h])
	if sk.has("shieldPct"):
		shield = int(round(float(d["hp"]) * float(sk["shieldPct"]) * float(d["spirit"])))
		_log("sys", "%s: barreira de %d." % [sk["k"], shield])
	if sk.has("buff") and sk["buff"] != null:
		var b: Dictionary = sk["buff"]
		add_mark(marks, String(b["id"]), int(b["turns"]), float(b["val"]))
	if sk.get("riposte", false):
		add_mark(marks, "riposte", 2, round(float(DB.balance["samurai"]["riposte"]) * 100.0))
	if sk.get("summon", false):
		summon_servo()

	if sk.has("mul") and sk["mul"] != null:
		var alvos: Array = alive_foes() if sk.get("aoe", false) else []
		if not sk.get("aoe", false):
			if target < foes.size() and int(foes[target]["hp"]) > 0:
				alvos = [foes[target]]
			elif not alive_foes().is_empty():
				alvos = [alive_foes()[0]]
		for f in alvos:
			for h in int(sk.get("hits", 1)):
				if int(f["hp"]) <= 0:
					break
				var r := player_damage(sk, f, d)
				if r.get("miss", false):
					_log("miss", "%s desviou de %s." % [f["name"], sk["k"]])
					continue
				f["hp"] = maxi(0, int(f["hp"]) - int(r["dmg"]))
				gain_concentration()
				_log("dmg" if r["crit"] else "hit", "%s → %s: %d%s." % [sk["k"], f["name"], int(r["dmg"]),
					" (CRÍTICO)" if r["crit"] else ""])
				if int(f["hp"]) <= 0:
					_log("sys", "%s caiu." % f["name"])
					discipline_from("kill")
			if int(f["hp"]) > 0 and sk.has("poison"):
				add_mark(f["marks"], "poison", int(sk["poison"]["turns"]),
					maxf(1.0, (float(d["min"]) + float(d["max"])) / 2.0 * float(sk["poison"]["pct"])))
			if int(f["hp"]) > 0 and sk.has("curse"):
				add_mark(f["marks"], "curse", int(sk["curse"]["turns"]), float(sk["curse"]["val"]))
				var m := mark(f["marks"], "curse")
				m["dmg"] = maxf(1.0, (float(d["min"]) + float(d["max"])) / 2.0 * 0.25 * float(d["magicPower"]))
			if int(f["hp"]) > 0 and sk.has("stun") and randf() < float(sk["stun"]):
				add_mark(f["marks"], "stun", 2, 1)
				interrupt_foe(f, "atordoamento")
			if int(f["hp"]) > 0 and not f["cast"].is_empty():
				_log("sys", "%s mantém a preparação de %s apesar do dano." % [f["name"], f["cast"]["name"]])
	start_cooldown(i)


func start_cooldown(i: int) -> void:
	var sk := skill_of(i)
	if int(sk.get("cd", 0)) > 0:
		cooldowns[i] = int(sk["cd"]) + 1     # +1 porque o tick roda no fim da rodada


func player_damage(sk: Dictionary, foe: Dictionary, d: Dictionary) -> Dictionary:
	var dt := weapon_damage_type(sk)
	var C := hero.class_data()
	var base := float(randi_range(int(d["min"]), int(d["max"]))) * float(sk.get("mul", 1.0))
	base *= float(C.get("speed", 1.0))
	base *= skill_scale(sk, d)
	base *= hero.power_multiplier(dt, d)
	var pw := mark(marks, "power")
	if not pw.is_empty():
		base *= 1.0 + float(pw["val"]) / 100.0
	base *= hero.morale_mul()
	base *= DB.type_mul(dt, String(foe["fam"]))
	var fr: float = float(foe.get("resist", {}).get(dt, 0.0))
	base *= 1.0 - minf(float(DB.balance["resistCap"]), fr)
	if float(foe.get("curse", 0.0)) > 0.0 and dt == "necro":
		base *= 1.0 + float(foe["curse"]) / 100.0
	if hero.orc_fury_active(int(d["hp"])):
		base *= float(DB.balance["racial"]["ORC_FURY_DAMAGE_MULTIPLIER"])
	if sk.get("iai", false) and clean_round:
		base *= 1.0 + float(DB.balance["samurai"]["iaiBonus"])

	var crit := false
	var cc := float(d["crit"]) + float(sk.get("critBonus", 0)) + concentration_crit()
	if randf() * 100.0 < cc:
		crit = true
		base *= float(DB.balance["crit"]["multiplier"])
	var dmg := int(round(base))
	if not sk.get("pierce", false):
		dmg = mitigate_foe(float(dmg), float(foe["def"]))
		if randf() * 100.0 < float(foe["dodge"]):
			return {"miss": true, "dt": dt}
	return {"dmg": maxi(1, dmg), "crit": crit, "dt": dt}


func skill_scale(sk: Dictionary, d: Dictionary) -> float:
	var m := 1.0
	var sc: Variant = sk.get("scaling", null)
	if sc is Dictionary:
		for k in sc:
			m += float(d["A"].get(k, 0)) * float(sc[k])
	return m


func weapon_damage_type(sk: Dictionary) -> String:
	var dt := String(sk.get("dt", "fisico")) if sk.get("dt", null) != null else "fisico"
	if dt == "fisico":
		var w: Dictionary = hero.equipment.get("arma", {})
		if not w.is_empty() and w.get("damageType", null) != null:
			return String(w["damageType"])
		var m: Dictionary = hero.equipment.get("municao", {})
		if not m.is_empty() and m.get("damageType", null) != null:
			return String(m["damageType"])
	return dt


# ---------- Caminho da Lâmina (Samurai) ----------

func concentration_crit() -> float:
	if hero.class_data().get("passive", null) == null:
		return 0.0
	var n := clampi(concentration, 0, int(DB.balance["samurai"]["concentrationMax"]))
	return 0.0 if n == 0 else float(DB.balance["samurai"]["concentrationCrit"][n - 1])


func gain_concentration() -> void:
	if hero.class_data().get("passive", null) == null or took_damage:
		return
	concentration = clampi(concentration + 1, 0, int(DB.balance["samurai"]["concentrationMax"]))


func lose_concentration() -> void:
	if concentration > 0:
		concentration = 0
		_log("miss", "Concentração perdida.")


func discipline_from(evento: String) -> int:
	if not hero.class_data().get("combatResource", false):
		return 0
	var S: Dictionary = DB.balance["samurai"]
	var n := int(S["disciplineOnKill"]) if evento == "kill" else int(S["disciplineOnDodge"])
	var antes := hero.res
	hero.res = mini(int(hero.derived()["res"]), hero.res + n)
	return hero.res - antes


# ---------- servo do Necromante ----------

func summon_servo() -> Dictionary:
	if alive_allies().size() >= int(DB.balance["necromancer"]["servoLimit"]):
		_log("miss", "Nenhum slot aliado livre.")
		return {}
	var d := hero.derived()
	var poder := 1.0 + float(d["A"]["INT"]) * float(DB.balance["necromancer"]["servoPowerFromINT"])
	var hp := int(round((25 + hero.level * 8) * poder))
	var s := {
		"name": "Servo Morto-Vivo", "hp": hp, "maxHp": hp,
		"min": int(round((3 + hero.level * 1.1) * poder)),
		"max": int(round((6 + hero.level * 1.9) * poder)),
		"dt": "necro", "temp": true
	}
	allies.append(s)
	_log("sys", "%s se ergue (%d de vida)." % [s["name"], hp])
	return s


func allies_turn() -> void:
	for a in alive_allies():
		var vivos := alive_foes()
		if vivos.is_empty():
			return
		var alvo: Dictionary = vivos[0]
		var dmg := float(randi_range(int(a["min"]), int(a["max"])))
		dmg *= DB.type_mul(String(a["dt"]), String(alvo["fam"]))
		dmg *= 1.0 - minf(float(DB.balance["resistCap"]), float(alvo.get("resist", {}).get(a["dt"], 0.0)))
		var final := mitigate_foe(dmg, float(alvo["def"]))
		alvo["hp"] = maxi(0, int(alvo["hp"]) - final)
		_log("hit", "%s → %s: %d." % [a["name"], alvo["name"], final])
		if int(alvo["hp"]) <= 0:
			_log("sys", "%s caiu." % alvo["name"])


# ============================================================
#  TURNO DOS INIMIGOS (mesmo sistema de preparação)
# ============================================================

func foe_choose_cast(f: Dictionary) -> void:
	if not f["cast"].is_empty() or int(f["cdLeft"]) > 0:
		return
	var chance: float = float(DB.balance["miniBoss"]["castChance"]) if String(f["mini"]) != "" else float(DB.balance["foe"]["castChance"])
	if randf() >= chance:
		return
	var pool: Array = f["skills"] if String(f["mini"]) != "" else (FOE_SKILLS if bool(f["boss"]) else FOE_SKILLS.slice(0, 3))
	var sk: Dictionary = pool[randi() % pool.size()]
	f["cast"] = {
		"name": String(sk["k"]), "left": int(sk["cast"]), "total": int(sk["cast"]),
		"mul": float(sk["mul"]), "dt": String(sk["dt"]), "cd": int(sk["cd"]),
		"interruptible": bool(sk.get("interruptible", true)),
		"telegraphed": bool(sk.get("telegraphed", true))
	}
	_log("sys", "%s PREPARANDO: %s (%d turno(s))." % [f["name"], sk["k"], int(sk["cast"])])


func interrupt_foe(f: Dictionary, motivo: String) -> bool:
	if f["cast"].is_empty():
		return false
	if not bool(f["cast"].get("interruptible", true)):
		return false
	_log("sys", "%s teve %s interrompido (%s)." % [f["name"], f["cast"]["name"], motivo])
	f["cast"] = {}
	return true


func foe_damage(f: Dictionary, d: Dictionary, dt: String = "", mul: float = 1.0) -> Dictionary:
	var tipo := dt if dt != "" else String(f.get("dt", "fisico"))
	var raw := float(randi_range(int(f["min"]), int(f["max"]))) * mul
	var esq := float(d["dodge"])
	var dm := mark(marks, "dodge")
	if not dm.is_empty():
		esq += float(dm["val"])
	if randf() * 100.0 < esq:
		return {"miss": true, "dt": tipo}
	var def_v := float(d["def"])
	var dv := mark(marks, "def")
	if not dv.is_empty():
		def_v += float(dv["val"])
	var fr := mark(marks, "fraqueza")
	if not fr.is_empty():
		def_v -= float(fr["val"])
	var dmg := mitigate_player(raw, def_v)
	var r: float = float(d["resist"].get(tipo, 0.0))
	if r > 0.0:
		dmg *= 1.0 - minf(float(DB.balance["resistCap"]), r)
	var g := mark(marks, "guard")
	if not g.is_empty():
		dmg *= 1.0 - float(g["val"]) / 100.0
	var final := maxi(1, int(round(dmg)))
	var absorbed := 0
	if shield > 0:
		absorbed = mini(shield, final)
		shield -= absorbed
		final -= absorbed
	return {"dmg": final, "absorbed": absorbed, "dt": tipo}


func foes_turn() -> void:
	var d := hero.derived()
	for f in foes:
		if int(f["hp"]) <= 0:
			continue
		if not mark(f["marks"], "stun").is_empty():
			_log("miss", "%s está atordoado e perde o turno." % f["name"])
			continue
		if int(f["cdLeft"]) > 0:
			f["cdLeft"] = int(f["cdLeft"]) - 1
		# preparação da IA
		if not f["cast"].is_empty():
			f["cast"]["left"] = int(f["cast"]["left"]) - 1
			if int(f["cast"]["left"]) > 0:
				_log("sys", "%s prepara %s: faltam %d." % [f["name"], f["cast"]["name"], int(f["cast"]["left"])])
				continue
			var nome := String(f["cast"]["name"])
			var mul := float(f["cast"]["mul"])
			var dt := String(f["cast"]["dt"])
			f["cdLeft"] = int(f["cast"]["cd"])
			f["cast"] = {}
			_resolve_foe_hit(f, d, dt, mul, "%s — %s" % [f["name"], nome])
			if hero.hp <= 0:
				return
			continue
		foe_choose_cast(f)
		if not f["cast"].is_empty():
			continue                      # gastou o turno iniciando a preparação
		# o servo pode receber o golpe no lugar do jogador
		var servos := alive_allies()
		if not servos.is_empty() and randf() < 0.35:
			var alvo: Dictionary = servos[0]
			var dmg := randi_range(int(f["min"]), int(f["max"]))
			alvo["hp"] = maxi(0, int(alvo["hp"]) - dmg)
			_log("dmg", "%s → %s: %d." % [f["name"], alvo["name"], dmg])
			continue
		_resolve_foe_hit(f, d, "", 1.0, String(f["name"]))
		if hero.hp <= 0:
			return


func _resolve_foe_hit(f: Dictionary, d: Dictionary, dt: String, mul: float, nome: String) -> void:
	var r := foe_damage(f, d, dt, mul)
	if r.get("miss", false):
		_log("miss", "%s desviou de %s." % [hero.name, nome])
		discipline_from("dodge")
		var rip := mark(marks, "riposte")
		if not rip.is_empty():
			var sk := {"mul": float(rip["val"]) / 100.0, "dt": "fisico", "scaling": {}}
			var rr := player_damage(sk, f, d)
			if not rr.get("miss", false):
				f["hp"] = maxi(0, int(f["hp"]) - int(rr["dmg"]))
				_log("hit", "Contra-golpe em %s: %d." % [f["name"], int(rr["dmg"])])
		return
	hero.hp = maxi(0, hero.hp - int(r["dmg"]))
	took_damage = true
	lose_concentration()
	_log("dmg", "%s → %s: %d." % [nome, hero.name, int(r["dmg"])])
	# Contra-Ataque Instintivo do Feral (não encadeia)
	var c := feral_counter(f, d)
	if c > 0:
		_log("hit", "Contra-Ataque Instintivo em %s: %d." % [f["name"], c])
	if hero.hp <= 0:
		_log("sys", "%s tombou." % hero.name)


func feral_counter(f: Dictionary, d: Dictionary) -> int:
	if hero.racial() != "FERAL_COUNTER" or counter_lock:
		return 0
	if randf() >= float(DB.balance["racial"]["FERAL_COUNTER_CHANCE"]):
		return 0
	counter_lock = true
	var basico: Dictionary = hero.class_data()["skills"][0].duplicate(true)
	basico["mul"] = 0.7
	basico["cast"] = 0
	var r := player_damage(basico, f, d)
	counter_lock = false
	if r.get("miss", false):
		return 0
	f["hp"] = maxi(0, int(f["hp"]) - int(r["dmg"]))
	return int(r["dmg"])


# ============================================================
#  FIM DA RODADA
# ============================================================

func end_round() -> void:
	took_damage = false
	var C := hero.class_data()
	if int(C.get("regen", 0)) > 0:
		hero.res = mini(int(hero.derived()["res"]), hero.res + int(C["regen"]))
	allies_turn()
	tick_poison()
	tick_curse()
	if alive_foes().is_empty():
		return _finish(true)
	foes_turn()
	clean_round = not took_damage
	if hero.hp <= 0:
		return _finish(false)
	# a preparação do jogador avança depois do turno inimigo
	if not cast.is_empty():
		cast["left"] = int(cast["left"]) - 1
		if int(cast["left"]) <= 0:
			var i := int(cast["i"])
			var nome := String(cast["name"])
			cast = {}
			_log("sys", "%s executa!" % nome)
			execute(i)
			if alive_foes().is_empty():
				return _finish(true)
		else:
			_log("sys", "%s: faltam %d turno(s)." % [cast["name"], int(cast["left"])])
	for k in cooldowns.keys():
		cooldowns[k] = int(cooldowns[k]) - 1
		if int(cooldowns[k]) <= 0:
			cooldowns.erase(k)
	tick_marks(marks)
	for f in foes:
		tick_marks(f["marks"])
	turn += 1


func tick_poison() -> void:
	for f in foes:
		if int(f["hp"]) <= 0:
			continue
		var p := mark(f["marks"], "poison")
		if p.is_empty():
			continue
		var dmg := maxi(1, int(round(float(p["val"]))))
		f["hp"] = maxi(0, int(f["hp"]) - dmg)
		_log("dmg", "Veneno corrói %s: %d." % [f["name"], dmg])


func tick_curse() -> void:
	for f in foes:
		if int(f["hp"]) <= 0:
			continue
		var c := mark(f["marks"], "curse")
		if c.is_empty():
			f["curse"] = 0.0
			continue
		f["curse"] = float(c["val"])
		var dmg := int(round(float(c.get("dmg", 0.0))))
		if dmg > 0:
			f["hp"] = maxi(0, int(f["hp"]) - dmg)
			_log("dmg", "Maldição corrói %s: %d." % [f["name"], dmg])


func _finish(vitoria: bool) -> void:
	if over:
		return
	over = true
	var res := {}
	hero.runs += 1
	if vitoria:
		hero.kills += foes.size()
		hero.done[String(contract["id"])] = int(hero.done.get(String(contract["id"]), 0)) + 1
		var M: Dictionary = DB.balance["miniBoss"]
		var xp := int(round((38 + level * 20) * float(contract["xpMul"])))
		var gold := int(round((16 + level * 10) * float(contract["goldMul"])))
		var loot: Array = []
		if not mini_boss.is_empty():
			xp += int(round((38 + level * 20) * (float(M["xp"]) - 1.0)))
			gold += int(round((16 + level * 10) * (float(M["gold"]) - 1.0)))
			loot.append_array(mini_boss_loot(mini_boss, level))
		loot.append(ItemGen.make_item(level, 0.0, 0.0))
		hero.gain_xp(xp)
		hero.gold += gold
		for it in loot:
			if not it.is_empty():
				hero.bag.append(it)
		hero.hunt += 4 if not mini_boss.is_empty() else 1
		res = {"xp": xp, "gold": gold, "loot": loot, "mini": not mini_boss.is_empty()}
	else:
		hero.deaths += 1
		var perdido := int(round(hero.gold * 0.15))
		hero.gold -= perdido
		hero.morale = clampi(hero.morale - 20, 0, 100)
		var d := hero.derived()
		hero.hp = maxi(1, int(round(float(d["hp"]) * 0.3)))
		res = {"lost": perdido}
	battle_ended.emit(vitoria, res)


func mini_boss_loot(def: Dictionary, lvl: int) -> Array:
	var out: Array = []
	out.append(ItemGen.make_item(lvl, 0.8, 0.0))
	if randf() < 0.5:
		out.append(ItemGen.make_item(lvl, 0.5, 0.0))
	var sig: Variant = def.get("signature", null)
	if sig != null and String(sig) != "" and randf() < float(DB.balance["miniBoss"]["signatureChance"]):
		var s := ItemGen.make_signature(String(sig), lvl)
		if not s.is_empty():
			out.append(s)
	return out.filter(func(x): return not x.is_empty())


func _log(tipo: String, texto: String) -> void:
	log_line.emit(tipo, texto)

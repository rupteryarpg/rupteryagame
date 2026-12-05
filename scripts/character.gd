## Personagem de Rupterya: ficha, atributos derivados e passivas raciais.
## Porte fiel das fórmulas do protótipo HTML; todos os números vêm de DB.balance.
class_name Character
extends RefCounted

enum Status { ACTIVE, DELETED }

var id: String = ""
var name: String = ""
var race: String = "humano"
var cls: String = "guerreiro_escudo"
var kingdom: String = "eldravia"
var level: int = 1
var xp: int = 0
var points: int = 0
var attr: Dictionary = {"FOR": 2, "DES": 2, "CON": 2, "INT": 2, "SAB": 2, "PRE": 2}
var hp: int = 0
var res: int = 0
var gold: int = 60
var morale: int = 100
var profession: String = ""
var hunt: int = 0
var runs: int = 0
var kills: int = 0
var deaths: int = 0
var done: Dictionary = {}
var guild: Dictionary = {}
var starter_kit_claimed: bool = false
var status: int = Status.ACTIVE
var deleted_at: int = 0
var equipment: Dictionary = {}   ## slot -> item (Dictionary)
var bag: Array = []
var bag_capacity: int = 8
var quick_belt: Array = []
var quick_belt_capacity: int = 4
var horse_bag: Array = []
var horse_capacity: int = 10
var lineage: String = ""
var hunger: int = 0
var reputations: Dictionary = {"submundo": 0, "coroa": 0, "igreja": 0}
var world_flags: Dictionary = {}
var world_minutes: int = 8 * 60
var world_day: int = 1
var locale: String = "pt"
var companions: Array = [{"id":"edric","name":"Edric","missions_left":4,"temporary":true}]
var pet: Dictionary = {"id":"corvo","name":"Corvo Negro"}
var masteries: Dictionary = {"swords":{"grade":1,"kills":0,"bosses":0}}
var free_inn_day: int = 0

const START_POINTS := 6


static func create(p_name: String, p_race: String, p_kingdom: String, p_cls: String,
		p_attr: Dictionary = {}) -> Character:
	var c := Character.new()
	c.id = "%d-%d" % [Time.get_ticks_usec(), randi() % 100000]
	c.name = p_name
	c.race = p_race
	c.kingdom = p_kingdom
	c.cls = p_cls
	if not p_attr.is_empty():
		c.attr = p_attr.duplicate()
	var d := c.derived()
	c.hp = d["hp"]
	c.res = 0 if c.class_data().get("combatResource", false) else d["res"]
	return c

func grant_starter_loadout() -> void:
	if starter_kit_claimed:
		return
	var cls_data := class_data()
	var weapon_types: Array = cls_data.get("weapons", [])
	if not weapon_types.is_empty():
		for template in DB.item_templates:
			if template.get("weaponType", null) == weapon_types[0] and int(template.get("requiredLevel", 1)) == 1:
				equipment["arma"] = ItemGen.make_instance(template["id"], 1, 0.0, "Comum")
				break
	var armor_types: Array = cls_data.get("armor", [])
	if not armor_types.is_empty():
		for template in DB.item_templates:
			if template.get("armorType", null) == armor_types[0] and template.get("slot", "") == "peito" and int(template.get("requiredLevel", 1)) == 1:
				equipment["peito"] = ItemGen.make_instance(template["id"], 1, 0.0, "Comum")
				break
	var ammo_type = cls_data.get("ammo", null)
	if ammo_type != null:
		for template in DB.item_templates:
			if template.get("ammoType", null) == ammo_type:
				equipment["municao"] = ItemGen.make_instance(template["id"], 1, 0.0, "Comum")
				break
	for potion in DB.potions:
		if potion["id"] == "pot_hp":
			bag.append(potion.duplicate(true))
			bag.append(potion.duplicate(true))
			break
	starter_kit_claimed = true
	var stats := derived()
	hp = stats["hp"]
	res = 0 if cls_data.get("combatResource", false) else stats["res"]


func class_data() -> Dictionary:
	return DB.classes.get(cls, {})


func race_data() -> Dictionary:
	return DB.races.get(race, {})


func racial() -> String:
	return String(race_data().get("racial", ""))


# ============================================================
#  ATRIBUTOS DERIVADOS
# ============================================================

## Soma dos bônus de um item no formato consumido por derived().
static func item_stats(item: Dictionary) -> Dictionary:
	var s := {
		"hp": 0.0, "res": 0.0, "def": 0.0, "min": 0.0, "max": 0.0,
		"crit": 0.0, "dodge": 0.0, "magicPower": 0.0, "physPower": 0.0, "dmgFlat": 0.0,
		"FOR": 0.0, "DES": 0.0, "CON": 0.0, "INT": 0.0, "SAB": 0.0, "PRE": 0.0,
		"resist": {}
	}
	if item.is_empty():
		return s
	var base: Dictionary = item.get("base", {})
	for k in base:
		if s.has(k):
			s[k] += float(base[k])
	for a in item.get("affixes", []):
		var stat := String(a.get("stat", ""))
		if stat.begins_with("resist_"):
			var t := stat.substr(7)
			s["resist"][t] = float(s["resist"].get(t, 0.0)) + float(a["value"]) / 100.0
			continue
		if s.has(stat):
			s[stat] += float(a["value"])
	s["min"] += s["dmgFlat"]
	s["max"] += s["dmgFlat"]
	return s


func derived(p_cls: String = "", p_race: String = "", p_level: int = -1,
		p_attr: Dictionary = {}, p_eq: Dictionary = {}) -> Dictionary:
	var C: Dictionary = DB.classes.get(p_cls if p_cls != "" else cls, {})
	var R: Dictionary = DB.races.get(p_race if p_race != "" else race, {})
	var lvl: int = level if p_level < 0 else p_level
	var a: Dictionary = attr if p_attr.is_empty() else p_attr
	var eq: Dictionary = equipment if p_eq.is_empty() else p_eq
	var D: Dictionary = DB.balance["derive"]
	var L := lvl - 1

	var bonus := {"FOR": 0.0, "DES": 0.0, "CON": 0.0, "INT": 0.0, "SAB": 0.0, "PRE": 0.0}
	var resist := {}
	var magic_power := 0.0
	var phys_power := 0.0
	var i_hp := 0.0
	var i_res := 0.0
	var i_def := 0.0
	var i_min := 0.0
	var i_max := 0.0
	var i_crit := 0.0
	var i_dodge := 0.0

	for slot in eq:
		var item: Dictionary = eq[slot]
		if item == null or item.is_empty():
			continue
		var s := item_stats(item)
		i_hp += s["hp"]; i_res += s["res"]; i_def += s["def"]
		i_min += s["min"]; i_max += s["max"]
		i_crit += s["crit"]; i_dodge += s["dodge"]
		magic_power += s["magicPower"]; phys_power += s["physPower"]
		for at in DB.attrs():
			bonus[at] += s[at]
		for t in s["resist"]:
			resist[t] = float(resist.get(t, 0.0)) + float(s["resist"][t])

	var A := {}
	for at in DB.attrs():
		A[at] = int(a.get(at, 0)) + int(bonus[at])
	var cap: float = float(DB.balance["resistCap"])
	for t in resist:
		resist[t] = minf(cap, float(resist[t]))

	var d := {}
	d["A"] = A
	d["hp"] = maxi(10, int(round(float(D["hpBase"]) + float(C.get("hp", 0))
		+ float(A["CON"]) * float(D["hpPerCON"]) + L * float(D["hpPerLevel"]) + i_hp)))
	d["res"] = maxi(0, int(round(float(D["resBase"]) + float(C.get("r", 0))
		+ float(A["SAB"]) * float(D["resPerSAB"]) + L * float(D["resPerLevel"]) + i_res)))
	d["def"] = maxi(0, int(round(float(D["defBase"]) + float(C.get("def", 0))
		+ floor(L * float(D["defPerLevel"])) + i_def)))
	d["min"] = maxi(1, int(round(float(D["dmgMinBase"]) + float(C.get("min", 0))
		+ floor(L * float(D["dmgPerLevelMin"])) + i_min)))
	d["max"] = maxi(int(d["min"]) + 1, int(round(float(D["dmgMaxBase"]) + float(C.get("max", 0))
		+ floor(L * float(D["dmgPerLevelMax"])) + i_max)))

	var crit: float = float(D["critBase"]) + float(C.get("crit", 0)) + float(A["DES"]) * float(D["critPerDES"]) + i_crit
	if String(R.get("racial", "")) == "ELF_CRIT":
		crit += float(DB.balance["racial"]["ELF_CRIT_CHANCE_BONUS"]) * 100.0
	d["crit"] = crit
	d["dodge"] = maxf(0.0, float(D["dodgeBase"]) + float(C.get("dodge", 0))
		+ float(A["DES"]) * float(D["dodgePerDES"]) + i_dodge)
	d["magicPower"] = 1.0 + float(A["INT"]) * float(D["magicPerINT"]) + magic_power / 100.0
	d["spirit"] = 1.0 + float(A["SAB"]) * float(D["spiritPerSAB"])
	d["physPower"] = 1.0 + phys_power / 100.0
	d["resist"] = resist
	d["atkFis"] = int(round((float(d["min"]) + float(d["max"])) / 2.0
		+ float(A["FOR"]) * float(D["atkFisPerFOR"]) + float(A["DES"]) * float(D["atkFisPerDES"])))
	d["atkMag"] = int(round(float(A["INT"]) * float(D["atkMagPerINT"]) + float(C.get("r", 0)) / 4.0 + magic_power))
	return d


## Composição de um valor da ficha (seção 1.1): [{fonte, v}]
func stat_sources(stat: String) -> Array:
	var C := class_data()
	var R := race_data()
	var D: Dictionary = DB.balance["derive"]
	var L := level - 1
	var out: Array = []

	var push := func(fonte: String, v: float) -> void:
		if not is_zero_approx(v):
			out.append({"fonte": fonte, "v": snappedf(v, 0.1)})

	var per_item := func(key: String) -> void:
		for slot in equipment:
			var item: Dictionary = equipment[slot]
			if item == null or item.is_empty():
				continue
			var s := item_stats(item)
			var v: float = float(s["resist"].get(key.substr(7), 0.0)) * 100.0 if key.begins_with("resist_") else float(s.get(key, 0.0))
			if not is_zero_approx(v):
				out.append({"fonte": String(DB.strings["SLOT_NAME"].get(slot, slot)), "v": snappedf(v, 0.1)})

	if DB.attrs().has(stat):
		push.call("Base da ficha", float(attr.get(stat, 0)))
		per_item.call(stat)
		return out

	match stat:
		"hp":
			push.call("Base", float(D["hpBase"]))
			push.call("Classe", float(C.get("hp", 0)))
			push.call("CON %d" % int(attr.get("CON", 0)), int(attr.get("CON", 0)) * float(D["hpPerCON"]))
			push.call("Nível", L * float(D["hpPerLevel"]))
			per_item.call("hp")
		"res":
			push.call("Base", float(D["resBase"]))
			push.call("Classe", float(C.get("r", 0)))
			push.call("SAB %d" % int(attr.get("SAB", 0)), int(attr.get("SAB", 0)) * float(D["resPerSAB"]))
			push.call("Nível", L * float(D["resPerLevel"]))
			per_item.call("res")
		"def":
			push.call("Base", float(D["defBase"]))
			push.call("Classe", float(C.get("def", 0)))
			push.call("Nível", floor(L * float(D["defPerLevel"])))
			per_item.call("def")
		"crit":
			push.call("Base", float(D["critBase"]))
			push.call("Classe", float(C.get("crit", 0)))
			push.call("DES %d" % int(attr.get("DES", 0)), int(attr.get("DES", 0)) * float(D["critPerDES"]))
			if String(R.get("racial", "")) == "ELF_CRIT":
				push.call("Raça (Precisão Élfica)", float(DB.balance["racial"]["ELF_CRIT_CHANCE_BONUS"]) * 100.0)
			per_item.call("crit")
		"dodge":
			push.call("Base", float(D["dodgeBase"]))
			push.call("Classe", float(C.get("dodge", 0)))
			push.call("DES %d" % int(attr.get("DES", 0)), int(attr.get("DES", 0)) * float(D["dodgePerDES"]))
			per_item.call("dodge")
		"atkMag":
			push.call("Classe", float(C.get("r", 0)) / 4.0)
			push.call("INT %d" % int(attr.get("INT", 0)), int(attr.get("INT", 0)) * float(D["atkMagPerINT"]))
			per_item.call("magicPower")
		"atkFis":
			var d := derived()
			push.call("Arma e classe", (float(d["min"]) + float(d["max"])) / 2.0)
			push.call("FOR %d" % int(attr.get("FOR", 0)), int(attr.get("FOR", 0)) * float(D["atkFisPerFOR"]))
			push.call("DES %d" % int(attr.get("DES", 0)), int(attr.get("DES", 0)) * float(D["atkFisPerDES"]))
	return out


# ============================================================
#  PASSIVAS RACIAIS (as seis oficiais, sem bônus ocultos)
# ============================================================

## Aprendizado Humano: +5% de XP total recebido.
func gain_xp(amount: int) -> int:
	var n := amount
	if racial() == "HUMAN_XP":
		n = int(round(n * float(DB.balance["racial"]["HUMAN_XP_MULTIPLIER"])))
	xp += n
	var ups := 0
	while xp >= xp_need(level):
		xp -= xp_need(level)
		level += 1
		points += int(DB.balance["attrPointsPerLevel"])
		ups += 1
	if ups > 0:
		var d := derived()
		hp = d["hp"]
		res = d["res"]
	return n


func xp_need(lv: int) -> int:
	return int(round(55.0 * pow(float(lv), 1.42)))


## Fúria Orc: liga ao chegar a 50% de vida ou menos e desliga acima do limiar.
func orc_fury_active(max_hp: int = -1) -> bool:
	if racial() != "ORC_FURY":
		return false
	var mx: int = max_hp if max_hp > 0 else int(derived()["hp"])
	return hp <= int(round(mx * float(DB.balance["racial"]["ORC_FURY_HP_THRESHOLD"])))


## Camadas de poder: classe e raça multiplicam separadamente (3.1 e 14.2).
func power_multiplier(damage_type: String, d: Dictionary = {}) -> float:
	var dv: Dictionary = d if not d.is_empty() else derived()
	var C := class_data()
	var Rc: Dictionary = DB.balance["racial"]
	var m := 1.0
	if DB.strings["MAGIC_TYPES"].has(damage_type):
		m *= float(dv["magicPower"])
		var cp: Variant = C.get("classPassive", null)
		if cp != null and typeof(cp) == TYPE_DICTIONARY and cp.has("magicPower"):
			m *= float(cp["magicPower"])          # camada de classe (Necromante)
		if racial() == "FAIRY_MAGIC":
			m *= float(Rc["FAIRY_MAGIC_POWER_MULTIPLIER"])
		if racial() == "DJIN_ARCANE" and damage_type == "arcano":
			m *= float(Rc["DJIN_ARCANE_POWER_MULTIPLIER"])
	else:
		m *= float(dv["physPower"])
	return m


func heal_bonus() -> float:
	var m: float = float(derived()["spirit"])
	if racial() == "FAIRY_MAGIC":
		m *= float(DB.balance["racial"]["FAIRY_MAGIC_POWER_MULTIPLIER"])
	return m


func morale_mul() -> float:
	var mn: float = float(DB.balance["morale"]["min"])
	var mx: float = float(DB.balance["morale"]["max"])
	return mn + (float(morale) / 100.0) * (mx - mn)


# ============================================================
#  EQUIPAMENTO
# ============================================================

## ClassEquipmentProfile: a permissão vem dos dados da classe, nunca de if(classe).
func can_equip(item: Dictionary) -> Dictionary:
	var C := class_data()
	if item.is_empty():
		return {"ok": false, "why": "Item inexistente."}
	if String(item.get("kind", "")) == "consumivel":
		return {"ok": false, "why": "Consumível não é equipável."}
	if String(item.get("slot", "")) == "":
		return {"ok": false, "why": "Este é um item de aventura, não um equipamento."}
	if level < int(item.get("requiredLevel", 1)):
		return {"ok": false, "why": "Requer nível %d." % int(item.get("requiredLevel", 1))}
	var T := DB.template_by_id(String(item.get("tpl", "")))
	if T.is_empty():
		return {"ok": true}
	var allowed_races: Array = T.get("allowedRaces", [])
	if allowed_races.size() > 0 and not allowed_races.has(race):
		return {"ok": false, "why": "Sua raça não pode usar este item."}
	var allowed: Array = T.get("allowedClasses", [])
	if allowed.size() > 0 and not allowed.has(cls):
		var cat := String(item.get("category", ""))
		var nome := String(C.get("name", cls))
		match cat:
			"weapon":
				return {"ok": false, "why": "%s não usa %s." % [nome, DB.strings["WEAPON_TYPES"].get(item.get("weaponType", ""), "esta arma")]}
			"armor":
				return {"ok": false, "why": "%s não usa armadura de %s." % [nome, DB.strings["ARMOR_TYPES"].get(item.get("armorType", ""), "?")]}
			"shield":
				return {"ok": false, "why": "%s não usa %s." % [nome, DB.strings["SHIELD_TYPES"].get(item.get("shieldType", ""), "escudo")]}
			"ammo":
				return {"ok": false, "why": "%s não usa %s." % [nome, DB.strings["AMMO_TYPES"].get(item.get("ammoType", ""), "esta munição")]}
		return {"ok": false, "why": "%s não pode usar este item." % nome}
	return {"ok": true}


func target_slot(item: Dictionary) -> String:
	var slot := String(item.get("slot", ""))
	if slot != "anel":
		return slot
	if not equipment.has("anel1"):
		return "anel1"
	return "anel2" if not equipment.has("anel2") else "anel1"


func equip(item: Dictionary) -> Dictionary:
	var chk := can_equip(item)
	if not chk["ok"]:
		return chk
	var slot := target_slot(item)
	var old: Variant = equipment.get(slot, null)
	equipment[slot] = item
	bag.erase(item)
	if old != null:
		bag.append(old)
	var d := derived()
	hp = mini(hp, int(d["hp"]))
	res = mini(res, int(d["res"]))
	return {"ok": true, "slot": slot}


func unequip(slot: String) -> bool:
	if not equipment.has(slot):
		return false
	if bag.size() >= bag_capacity:
		return false
	bag.append(equipment[slot])
	equipment.erase(slot)
	var d := derived()
	hp = mini(hp, int(d["hp"]))
	res = mini(res, int(d["res"]))
	return true


func prepare_quick_item(item: Dictionary) -> bool:
	if item.get("kind", "") != "consumivel" or quick_belt.size() >= quick_belt_capacity or not bag.has(item): return false
	bag.erase(item)
	quick_belt.append(item)
	return true


func buy_consumable(item: Dictionary) -> bool:
	var price := int(item.get("price", 0))
	if item.get("kind", "") != "consumivel" or gold < price or bag.size() >= bag_capacity: return false
	gold -= price
	bag.append(item.duplicate(true))
	return true


func return_quick_item_to_bag(index: int) -> bool:
	if index < 0 or index >= quick_belt.size() or bag.size() >= bag_capacity: return false
	bag.append(quick_belt[index])
	quick_belt.remove_at(index)
	return true


# ============================================================
#  SERIALIZAÇÃO
# ============================================================

func to_dict() -> Dictionary:
	return {
		"id": id, "name": name, "race": race, "cls": cls, "kingdom": kingdom,
		"level": level, "xp": xp, "points": points, "attr": attr.duplicate(),
		"hp": hp, "res": res, "gold": gold, "morale": morale, "profession": profession,
		"hunt": hunt, "runs": runs, "kills": kills, "deaths": deaths, "done": done.duplicate(),
		"guild": guild.duplicate(true), "starter_kit_claimed": starter_kit_claimed,
		"status": status, "deleted_at": deleted_at,
		"equipment": equipment.duplicate(true), "bag": bag.duplicate(true), "bag_capacity": bag_capacity,
		"quick_belt": quick_belt.duplicate(true), "quick_belt_capacity": quick_belt_capacity,
		"horse_bag": horse_bag.duplicate(true), "horse_capacity": horse_capacity,
		"lineage": lineage, "hunger": hunger, "reputations": reputations.duplicate(true),
		"world_flags": world_flags.duplicate(true), "world_minutes": world_minutes, "world_day": world_day,
		"locale": locale, "companions": companions.duplicate(true), "pet": pet.duplicate(true),
		"masteries": masteries.duplicate(true), "free_inn_day": free_inn_day
	}


static func from_dict(d: Dictionary) -> Character:
	var c := Character.new()
	for k in d:
		if k in c:
			c.set(k, d[k])
	for slot in c.equipment:
		if c.equipment[slot] is Dictionary:
			c.equipment[slot] = ItemGen.ensure_socket_fields(c.equipment[slot])
	for index in c.bag.size():
		if c.bag[index] is Dictionary:
			c.bag[index] = ItemGen.ensure_socket_fields(c.bag[index])
	for index in c.horse_bag.size():
		if c.horse_bag[index] is Dictionary:
			c.horse_bag[index] = ItemGen.ensure_socket_fields(c.horse_bag[index])
	for index in c.quick_belt.size():
		if c.quick_belt[index] is Dictionary:
			c.quick_belt[index] = ItemGen.ensure_socket_fields(c.quick_belt[index])
	return c

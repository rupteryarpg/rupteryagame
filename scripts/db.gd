## Rupterya — carregador central de dados.
## Autoload: "DB". Todo número de regra vem daqui; nada é fixado no código.
extends Node

const DATA := "res://data/"

var balance: Dictionary
var races: Dictionary
var classes: Dictionary
var professions: Dictionary
var kingdoms: Array
var monsters: Dictionary
var family_resist: Dictionary
var foe_archetypes: Dictionary
var item_templates: Array
var item_balance: Dictionary
var affixes: Array
var slot_pools: Dictionary
var legendary_effects: Array
var minibosses: Dictionary
var potions: Array
var hunt_ranks: Dictionary
var elos: Dictionary
var guild: Dictionary
var ranks: Dictionary
var strings: Dictionary

## índice plano de contratos: "reino:zona:indice"
var contracts: Array = []
var _templates_by_id: Dictionary = {}


func _ready() -> void:
	load_all()


func load_all() -> void:
	balance = _json("balance.json")
	races = _json("races.json")
	classes = _json("classes.json")
	professions = _json("professions.json")
	kingdoms = _json("kingdoms.json")
	monsters = _json("monsters.json")
	family_resist = _json("family_resist.json")
	foe_archetypes = _json("foe_archetypes.json")
	item_templates = _json("item_templates.json")
	item_balance = _json("item_balance.json")
	affixes = _json("affixes.json")
	slot_pools = _json("slot_pools.json")
	legendary_effects = _json("legendary_effects.json")
	minibosses = _json("minibosses.json")
	potions = _json("potions.json")
	hunt_ranks = _json("hunt_ranks.json")
	elos = _json("elos.json")
	guild = _json("guild.json")
	ranks = _json("ranks.json")
	strings = _json("strings.json")
	_index_contracts()
	for t in item_templates:
		_templates_by_id[t["id"]] = t


func _json(file: String) -> Variant:
	var f := FileAccess.open(DATA + file, FileAccess.READ)
	assert(f != null, "Arquivo de dados ausente: " + file)
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	f.close()
	assert(parsed != null, "JSON inválido: " + file)
	return parsed


func _index_contracts() -> void:
	contracts.clear()
	for k in kingdoms:
		var zi := 0
		for z in k["zones"]:
			var ci := 0
			for c in z["c"]:
				var contract: Dictionary = c.duplicate(true)
				contract["id"] = "%s:%d:%d" % [k["id"], zi, ci]
				contract["kid"] = k["id"]
				contract["zone"] = z["n"]
				contract["city"] = k["city"]
				contract["fam"] = foe_family(contract["p"][0])
				contract["xpMul"] = 2.2 if contract.get("bs", 0) else (1.5 if contract.get("sp", 0) else 1.0)
				contract["goldMul"] = 2.4 if contract.get("bs", 0) else (1.5 if contract.get("sp", 0) else 1.0)
				contract["hunter"] = int(contract.get("h", 1))
				contracts.append(contract)
				ci += 1
			zi += 1


# ---------- consultas ----------

func contract_by_id(id: String) -> Dictionary:
	for c in contracts:
		if c["id"] == id:
			return c
	return {}


func template_by_id(id: String) -> Dictionary:
	return _templates_by_id.get(id, {})


## classes disponíveis em um reino (Fase 3: reino define a tradição)
func classes_of_kingdom(kingdom_id: String) -> Array:
	var out: Array = []
	for id in classes:
		if classes[id]["kingdom"] == kingdom_id:
			out.append(id)
	out.sort()
	return out


func foe_info(monster: String) -> Dictionary:
	var raw: String = monsters.get(monster, "comum,humano")
	var parts := raw.split(",")
	return {"kind": parts[0], "fam": parts[1]}


func foe_family(monster: String) -> String:
	return foe_info(monster)["fam"]


func attrs() -> Array:
	return balance["attrs"]


## multiplicador de dano por tipo × família (tabela única do balance.config)
func type_mul(damage_type: String, family: String) -> float:
	var table: Dictionary = balance["damage"].get(damage_type, {})
	if table.has(family):
		return float(table[family])
	return 1.0


## resistência natural da família do monstro
func family_resistance(family: String, damage_type: String) -> float:
	var r: Dictionary = family_resist.get(family, {})
	return float(r.get(damage_type, 0.0))

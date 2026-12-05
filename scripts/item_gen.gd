## Geração de itens: ItemTemplate × ItemInstance × Afixos (apêndice 13).
## Raridade define quantidade de afixos E o tier permitido.
class_name ItemGen
extends RefCounted

static var _seq := 0

const SOCKET_CHANCES := {
	"Comum": [1.0, 0.0, 0.0, 0.0],
	"Incomum": [0.65, 0.35, 0.0, 0.0],
	"Raro": [0.25, 0.55, 0.20, 0.0],
	"Épico": [0.10, 0.50, 0.40, 0.0],
	"Lendário": [0.0, 0.20, 0.55, 0.25],
}


static func _uid() -> String:
	_seq += 1
	return "it%d_%d" % [_seq, randi() % 100000]


static func roll_rarity(bonus: float = 0.0) -> String:
	var rar: Dictionary = DB.item_balance["rarities"]
	var total := 0.0
	var weights := {}
	for r in rar:
		var w := float(rar[r]["w"])
		w *= maxf(0.3, 1.0 - bonus) if r == "Comum" else (1.0 + bonus)
		weights[r] = w
		total += w
	var n := randf() * total
	for r in weights:
		n -= weights[r]
		if n <= 0.0:
			return r
	return "Comum"


static func affix_by_id(id: String) -> Dictionary:
	for a in DB.affixes:
		if a["id"] == id:
			return a
	return {}


static func roll_sockets(rarity: String, hunt_set: bool = false) -> int:
	var chances: Array = SOCKET_CHANCES.get(rarity, SOCKET_CHANCES["Comum"])
	var roll := randf()
	var accumulated := 0.0
	var amount := 0
	for index in chances.size():
		accumulated += float(chances[index])
		if roll <= accumulated:
			amount = index
			break
	return maxi(1, amount) if hunt_set else amount


## Migração não destrutiva para itens criados antes do sistema de runas.
static func ensure_socket_fields(item: Dictionary) -> Dictionary:
	if item.is_empty() or item.get("kind", "") == "consumivel":
		return item
	if not item.has("sockets"):
		item["sockets"] = roll_sockets(String(item.get("rarity", "Comum")), item.has("set"))
	if not item.has("runes") or not item["runes"] is Array:
		item["runes"] = []
	while item["runes"].size() > int(item["sockets"]):
		item["runes"].pop_back()
	return item


## Valor dentro da faixa do tier (tabela 13.4). Nunca estoura o tier.
static func affix_value(kind: String, tier: int, ilvl: int) -> int:
	var tiers: Dictionary = DB.item_balance["tiers"]
	var table: Array = tiers.get(kind, tiers["attr"])
	var band: Array = table[clampi(tier, 1, 5) - 1]
	var lo := int(band[0])
	var hi := int(band[1])
	var v := randi_range(lo, hi)
	return clampi(int(round(v * (1.0 + maxi(0, ilvl - 1) * 0.01))), lo, hi)


## Sorteia afixos: 75% do pool preferencial do slot, 25% de qualquer compatível.
static func roll_affixes(slot: String, rarity: String, ilvl: int) -> Array:
	var cfg: Dictionary = DB.item_balance["rarities"][rarity]
	var base := slot.trim_suffix("1").trim_suffix("2") if slot.begins_with("anel") else slot
	var pool: Array = []
	for id in DB.slot_pools.get(base, DB.slot_pools["anel"]):
		var a := affix_by_id(String(id))
		if not a.is_empty():
			pool.append(a)
	var outros: Array = []
	for a in DB.affixes:
		var slots: Variant = a.get("slots", null)
		if slots == null or (slots is Array and slots.has(base)):
			outros.append(a)

	var out: Array = []
	var usados := {}
	var qtd := int(cfg["affixes"])
	for i in qtd:
		var fonte: Array = pool if randf() < 0.75 else outros
		var cand: Array = fonte.filter(func(a): return not usados.has(a["group"]))
		if cand.is_empty():
			cand = outros.filter(func(a): return not usados.has(a["group"]))
		if cand.is_empty():
			break
		var a: Dictionary = cand[randi() % cand.size()]
		usados[a["group"]] = true
		var tier := randi_range(int(cfg["tiers"][0]), int(cfg["tiers"][1]))
		out.append({
			"id": a["id"], "stat": a["stat"], "kind": a["kind"], "label": a["label"],
			"isPercent": a.get("isPercent", false),
			"tier": tier, "value": affix_value(String(a["kind"]), tier, ilvl)
		})
	return out


static func make_instance(tpl_id: String, ilvl: int, rarity_bonus: float = 0.0,
		force_rarity: String = "") -> Dictionary:
	var T := DB.template_by_id(tpl_id)
	if T.is_empty():
		return {}
	var rarity := force_rarity if force_rarity != "" else roll_rarity(rarity_bonus)
	var cfg: Dictionary = DB.item_balance["rarities"][rarity]
	var req := int(T.get("requiredLevel", 1))
	var sc := 1.0 + maxi(0, ilvl - req) * float(DB.balance["item"]["levelScale"])

	var it := {
		"id": _uid(), "tpl": T["id"], "name": String(T["name"]), "rarity": rarity, "ilvl": ilvl,
		"category": T.get("category", ""), "slot": T.get("slot", ""),
		"weaponType": T.get("weaponType", null), "armorType": T.get("armorType", null),
		"shieldType": T.get("shieldType", null), "ammoType": T.get("ammoType", null),
		"damageType": T.get("damageType", null), "requiredLevel": req,
		"bindType": T.get("bindType", "UNBOUND"), "bound": T.get("bindType", "") == "BIND_ON_PICKUP",
		"tradable": T.get("tradable", true), "durability": 100, "kind": "equip",
		"base": {}, "affixes": [], "sockets": roll_sockets(rarity), "runes": []
	}
	for k in T.get("baseStats", {}):
		var v := float(T["baseStats"][k])
		it["base"][k] = maxi(1, int(round(v * sc))) if v > 0 else int(round(v))
	it["affixes"] = roll_affixes(String(it["slot"]), rarity, ilvl)
	if cfg.get("special", false) and randf() < 0.6:
		it["legendary"] = DB.legendary_effects[randi() % DB.legendary_effects.size()]
	var price := float(T.get("vendorPrice", 10)) * float(cfg["value"]) * sc
	if it["damageType"] != null:
		price *= 1.3
	if it.has("legendary"):
		price *= 1.5
	it["value"] = int(round(price))
	return it


## Espólio aleatório de uma caçada.
static func make_item(ilvl: int, rarity_bonus: float = 0.0, holy_chance: float = 0.0) -> Dictionary:
	var pool: Array = DB.item_templates.filter(func(t):
		return t.get("category", "") != "ammo" and int(t.get("requiredLevel", 1)) <= maxi(1, ilvl))
	if pool.is_empty():
		pool = DB.item_templates
	var T: Dictionary = pool[randi() % pool.size()]
	var it := make_instance(String(T["id"]), ilvl, rarity_bonus)
	if not it.is_empty() and it["category"] == "weapon" and randf() < holy_chance:
		it["damageType"] = "sagrado"
		it["name"] = "Consagrada: " + String(it["name"])
		it["value"] = int(round(float(it["value"]) * 1.4))
	return it


## Item assinatura de mini-boss: afixos fixos, vinculado e fora do Market.
static func make_signature(sig_id: String, ilvl: int) -> Dictionary:
	var defs: Dictionary = DB.minibosses["signatures"]
	if not defs.has(sig_id):
		return {}
	var def: Dictionary = defs[sig_id]
	var it := make_instance(String(def["tpl"]), maxi(ilvl, 7), 0.0, String(def["rarity"]))
	if it.is_empty():
		return {}
	it["name"] = String(def["name"])
	it["affixes"] = def["affixes"].duplicate(true)
	it["legendary"] = def["legendary"]
	it["signature"] = sig_id
	it["sockets"] = 2
	it["runes"] = []
	it["bindType"] = "BIND_ON_PICKUP"
	it["bound"] = true
	it["tradable"] = false
	it["value"] = int(it["value"]) * 2
	return it


## Linhas do cartão do item (13.8).
static func item_lines(item: Dictionary) -> Array:
	var s := Character.item_stats(item)
	var out: Array = []
	var nomes := {"hp": "Vida", "res": "Recurso", "def": "Defesa", "min": "Dano mín", "max": "Dano máx",
		"crit": "Crítico", "dodge": "Esquiva", "magicPower": "Poder Mágico", "physPower": "Poder Físico"}
	for k in ["min", "max", "hp", "def", "res"]:
		if not is_zero_approx(s[k]):
			out.append("%s%d %s" % ["+" if s[k] > 0 else "", int(s[k]), nomes[k]])
	for at in DB.attrs():
		if not is_zero_approx(s[at]):
			out.append("+%d %s" % [int(s[at]), DB.balance["attrName"][at]])
	for k in ["crit", "dodge", "magicPower", "physPower"]:
		if not is_zero_approx(s[k]):
			out.append("+%d%% %s" % [int(s[k]), nomes[k]])
	for t in s["resist"]:
		out.append("+%d%% %s" % [int(round(float(s["resist"][t]) * 100.0)), DB.strings["RESIST_NAME"].get(t, t)])
	if item.get("damageType", null) != null:
		out.append("Dano " + String(DB.strings["DTYPE"].get(item["damageType"], item["damageType"])))
	var sockets := int(item.get("sockets", 0))
	if sockets > 0:
		var occupied := mini(item.get("runes", []).size(), sockets)
		out.append("Runas: %d/%d encaixadas" % [occupied, sockets])
	return out


static func score(item: Dictionary) -> float:
	var s := Character.item_stats(item)
	var total: float = float(s["hp"]) * 0.5 + float(s["res"]) * 0.4 + float(s["def"]) * 2.0 + (float(s["min"]) + float(s["max"])) * 2.0
	total += float(s["crit"]) * 3.0 + float(s["dodge"]) * 3.0 + (float(s["magicPower"]) + float(s["physPower"])) * 4.0
	for at in DB.attrs():
		total += float(s[at]) * 5.0
	for t in s["resist"]:
		total += float(s["resist"][t]) * 150.0
	return total

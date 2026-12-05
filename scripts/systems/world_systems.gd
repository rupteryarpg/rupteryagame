class_name WorldSystems
extends RefCounted

var rng := RandomNumberGenerator.new()
var minutes := 20 * 60
var midnight_event := false
var flags: Dictionary = {}
var reputations := {"submundo": 0, "coroa": 0, "igreja": 0}
var discovered_prologues: Array[String] = []
var lineage := ""
var hunger := 0
var locale := "pt"
var companions: Array[Dictionary] = [{"id": "edric", "name": "Edric", "missions_left": 4, "temporary": true}]
var pet := {"id": "corvo", "name": "Corvo Negro"}
var mastery := {"swords": {"grade": 1, "kills": 0, "bosses": 0}}
var free_inn_rest_available := true

const TEXT := {
	"pt": {"attack": "ATACAR", "escape": "FUGIR", "horse": "CAVALO", "return": "VOLTAR", "night": "NOITE", "day": "DIA"},
	"en": {"attack": "ATTACK", "escape": "ESCAPE", "horse": "HORSE", "return": "RETURN", "night": "NIGHT", "day": "DAY"}
}

func _init(seed_value: int = 0) -> void:
	if seed_value == 0: rng.randomize()
	else: rng.seed = seed_value

func text_for(key: String) -> String:
	return String(TEXT.get(locale, TEXT.pt).get(key, key))

func toggle_locale() -> void:
	locale = "en" if locale == "pt" else "pt"

func advance_time(delta_minutes: int, inventory: Array, region: String) -> String:
	var before := minutes
	minutes = posmod(minutes + delta_minutes, 1440)
	midnight_event = before > minutes
	if midnight_event and inventory.has("Medalha Midnight") and region == "fioravelle" and not discovered_prologues.has("midnight"):
		discovered_prologues.append("midnight")
		flags["prologue_midnight"] = true
		return "A Medalha Midnight está quente."
	return ""

func clock_text() -> String:
	return "%02d:%02d" % [minutes / 60, minutes % 60]

func is_night() -> bool:
	return minutes >= 18 * 60 or minutes < 6 * 60

func hidden_perception(wisdom: int, intelligence: int, difficulty: int, knowledge_bonus: int = 0) -> String:
	var roll := rng.randi_range(1, 20)
	if roll + maxi(wisdom, intelligence) + knowledge_bonus >= difficulty:
		return "As feridas se fecham, exceto onde a prata tocou."
	return ""

func roll_hidden_encounter(level: int) -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	var count := rng.randi_range(1, 3)
	for i in count:
		var rare := rng.randf() < 0.10
		var miniboss := not rare and rng.randf() < 0.16
		var family := "vampiro" if rng.randf() < 0.38 else "humano"
		var name := "Vampiro Errante" if family == "vampiro" else "Saqueador"
		if rare: name = "Arauto Carmesim"
		elif miniboss: name = "Capitão da Névoa"
		result.append({"name": name, "family": family, "rarity": "rare" if rare else ("miniboss" if miniboss else "common"), "hp": 30 + level * 6, "max_hp": 30 + level * 6, "defense": level / 3, "damage": 5 + level})
	return result

func check_royal_blood(inventory: Array, defeated_family: String) -> String:
	if inventory.has("Sangue Real") and defeated_family == "vampiro" and not flags.get("royal_blood_awakened", false):
		flags["royal_blood_awakened"] = true
		discovered_prologues.append("first_blood")
		return "Malachor, Rei de Toda Sangria, respondeu ao sangue."
	return ""

func accept_vampire_lineage() -> void:
	lineage = "vampire"
	hunger = 0
	flags["lineage_vampire"] = true

func lineage_modifiers() -> Dictionary:
	if lineage != "vampire": return {}
	if is_night(): return {"damage": 1.10, "dodge": 5, "lifesteal": 0.08, "holy_taken": 1.35}
	return {"damage": 0.90, "defense": 0.90, "lifesteal": 0.08, "holy_taken": 1.35}

func party_helpers(player_count: int) -> Dictionary:
	if player_count > 1:
		return {"pet": {}, "companion": {}}
	var companion: Dictionary = companions[0] if not companions.is_empty() else {}
	return {"pet": pet, "companion": companion}

func finish_mission() -> void:
	if companions.is_empty(): return
	if bool(companions[0].get("temporary", false)):
		companions[0].missions_left = int(companions[0].missions_left) - 1
		if int(companions[0].missions_left) <= 0:
			companions.remove_at(0)

func change_reputation(faction: String, amount: int) -> void:
	reputations[faction] = int(reputations.get(faction, 0)) + amount
	flags["reputation_changed"] = true

func rest_at_inn(hero: Dictionary, paid: bool = false) -> bool:
	if not paid and not free_inn_rest_available: return false
	hero.hp = hero.max_hp
	hero.morale = 100
	if not paid: free_inn_rest_available = false
	return true

func record_sword_kill(is_boss: bool = false) -> void:
	mastery.swords.kills = int(mastery.swords.kills) + 1
	if is_boss: mastery.swords.bosses = int(mastery.swords.bosses) + 1
	var kills := int(mastery.swords.kills)
	var bosses := int(mastery.swords.bosses)
	mastery.swords.grade = 5 if kills >= 100 and bosses >= 5 else (4 if kills >= 50 and bosses >= 2 else (3 if kills >= 25 else (2 if kills >= 10 else 1)))

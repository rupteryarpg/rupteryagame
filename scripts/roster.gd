## Vagas de personagem com exclusão correta (seção 4).
## Regra: só personagens ACTIVE aparecem na lista e ocupam vaga.
## Autoload sugerido: "Roster".
extends Node

const MAX_SLOTS := 3
const SAVE_DIR := "user://chars/"
const ACCOUNT_DIR := "user://account/"
const GLOBAL_CHEST_PATH := ACCOUNT_DIR + "global_chest.json"

signal roster_changed()
signal global_chest_changed()

var active_slot: int = 1


func _ready() -> void:
	DirAccess.make_dir_recursive_absolute(SAVE_DIR)
	DirAccess.make_dir_recursive_absolute(ACCOUNT_DIR)


func _path(slot: int) -> String:
	return SAVE_DIR + "slot%d.json" % slot


func read_raw(slot: int) -> Dictionary:
	var p := _path(slot)
	if not FileAccess.file_exists(p):
		return {}
	var f := FileAccess.open(p, FileAccess.READ)
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	f.close()
	return parsed if parsed is Dictionary else {}


func write_raw(slot: int, data: Dictionary) -> void:
	var f := FileAccess.open(_path(slot), FileAccess.WRITE)
	f.store_string(JSON.stringify(data))
	f.close()


## Devolve o personagem só se estiver ACTIVE. Filtro único usado por toda a tela.
func read_slot(slot: int) -> Dictionary:
	var d := read_raw(slot)
	if d.is_empty():
		return {}
	if int(d.get("status", Character.Status.ACTIVE)) == Character.Status.DELETED:
		return {}
	return d


func all_slots() -> Array:
	var out: Array = []
	for i in range(1, MAX_SLOTS + 1):
		out.append(read_slot(i))
	return out


func max_character_slots() -> int:
	return MAX_SLOTS


func used_slots() -> int:
	var n := 0
	for s in all_slots():
		if not s.is_empty():
			n += 1
	return n


func available_slots() -> int:
	return max_character_slots() - used_slots()


func slot_is_free(slot: int) -> bool:
	return read_slot(slot).is_empty()


func first_free_slot() -> int:
	for i in range(1, MAX_SLOTS + 1):
		if slot_is_free(i):
			return i
	return -1


func save_character(slot: int, c: Character) -> void:
	var d := c.to_dict()
	d["status"] = Character.Status.ACTIVE
	write_raw(slot, d)
	roster_changed.emit()


func load_character(slot: int) -> Character:
	var d := read_slot(slot)
	if d.is_empty():
		return null
	return Character.from_dict(d)


## Baú da conta: não pertence a nenhum personagem e nunca é apagado com uma vaga.
func global_chest() -> Array:
	if not FileAccess.file_exists(GLOBAL_CHEST_PATH): return []
	var file := FileAccess.open(GLOBAL_CHEST_PATH, FileAccess.READ)
	if file == null: return []
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	var items: Array = parsed.get("items", []) if parsed is Dictionary else (parsed if parsed is Array else [])
	for index in items.size():
		if items[index] is Dictionary: items[index] = ItemGen.ensure_socket_fields(items[index])
	return items


func replace_global_chest(items: Array) -> void:
	DirAccess.make_dir_recursive_absolute(ACCOUNT_DIR)
	var file := FileAccess.open(GLOBAL_CHEST_PATH, FileAccess.WRITE)
	if file == null: return
	file.store_string(JSON.stringify({"version": 1, "items": items.duplicate(true)}))
	file.close()
	global_chest_changed.emit()


func deposit_in_global_chest(slot: int, source: String, index: int) -> Dictionary:
	var character := load_character(slot)
	if character == null: return {"ok": false, "why": "Personagem não encontrado."}
	var inventory: Array
	match source:
		"bag": inventory = character.bag
		"horse_bag": inventory = character.horse_bag
		_: return {"ok": false, "why": "Origem inválida."}
	if index < 0 or index >= inventory.size(): return {"ok": false, "why": "Item não encontrado."}
	var item: Variant = inventory[index]
	inventory.remove_at(index)
	if source == "bag": character.bag = inventory
	else: character.horse_bag = inventory
	var chest := global_chest(); chest.append(item)
	replace_global_chest(chest)
	save_character(slot, character)
	return {"ok": true, "item": item}


func withdraw_from_global_chest(slot: int, index: int, destination: String) -> Dictionary:
	var character := load_character(slot)
	if character == null: return {"ok": false, "why": "Personagem não encontrado."}
	var chest := global_chest()
	if index < 0 or index >= chest.size(): return {"ok": false, "why": "Item não encontrado no baú."}
	var inventory: Array
	var capacity := 0
	match destination:
		"bag": inventory = character.bag; capacity = character.bag_capacity
		"horse_bag": inventory = character.horse_bag; capacity = character.horse_capacity
		_: return {"ok": false, "why": "Destino inválido."}
	if inventory.size() >= capacity: return {"ok": false, "why": "Sem espaço no destino."}
	var item: Variant = chest[index]
	chest.remove_at(index); inventory.append(item)
	if destination == "bag": character.bag = inventory
	else: character.horse_bag = inventory
	replace_global_chest(chest)
	save_character(slot, character)
	return {"ok": true, "item": item}


func equip_from_global_chest(slot: int, index: int) -> Dictionary:
	var character := load_character(slot)
	if character == null: return {"ok": false, "why": "Personagem não encontrado."}
	var chest := global_chest()
	if index < 0 or index >= chest.size(): return {"ok": false, "why": "Item não encontrado no baú."}
	var item: Dictionary = chest[index]
	var check: Dictionary = character.can_equip(item)
	if not check.get("ok", false): return check
	var target := character.target_slot(item)
	if target == "": return {"ok": false, "why": "O item não possui espaço de equipamento."}
	var old: Dictionary = character.equipment.get(target, {})
	if not old.is_empty() and character.bag.size() >= character.bag_capacity:
		return {"ok": false, "why": "A mochila precisa de um espaço para receber o item substituído."}
	character.equipment[target] = item
	if not old.is_empty(): character.bag.append(old)
	chest.remove_at(index)
	var stats := character.derived(); character.hp = mini(character.hp, int(stats.hp)); character.res = mini(character.res, int(stats.res))
	replace_global_chest(chest)
	save_character(slot, character)
	return {"ok": true, "item": item, "slot": target}


## Transação de exclusão (4.3): valida, bloqueia estado impeditivo, marca DELETED.
func delete_character(slot: int, in_combat: bool = false) -> Dictionary:
	var alvo := read_slot(slot)
	if alvo.is_empty():
		return {"ok": false, "why": "Nenhum personagem ativo nesta vaga."}
	if in_combat:
		return {"ok": false, "why": "Termine ou abandone o combate antes de excluir."}
	var raw := read_raw(slot)
	raw["status"] = Character.Status.DELETED
	raw["deleted_at"] = Time.get_unix_time_from_system()
	raw["guild"] = null                      # solta a associação de guilda
	write_raw(slot, raw)
	roster_changed.emit()
	return {
		"ok": true, "name": String(alvo.get("name", "")),
		"usedSlots": used_slots(), "availableSlots": available_slots()
	}

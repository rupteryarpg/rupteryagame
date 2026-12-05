extends Node

var selected_slot: int = 1
var selected_contract: String = ""
var selected_kingdom: String = ""
var current_tab: String = "mundo"

func open_slots() -> void:
	get_tree().change_scene_to_file("res://scenes/character/character_slots.tscn")

func open_creation(slot: int) -> void:
	selected_slot = slot
	get_tree().change_scene_to_file("res://scenes/character/character_creation.tscn")

func open_main(slot: int) -> void:
	selected_slot = slot
	Roster.active_slot = slot
	get_tree().change_scene_to_file("res://scenes/main/main_screen.tscn")

func open_tab(tab: String) -> void:
	current_tab = tab
	get_tree().change_scene_to_file("res://scenes/main/main_screen.tscn")

func open_hunts(kingdom_id: String = "") -> void:
	selected_kingdom = kingdom_id
	get_tree().change_scene_to_file("res://scenes/world/hunts.tscn")

func open_combat(contract_id: String) -> void:
	selected_contract = contract_id
	get_tree().change_scene_to_file("res://scenes/combat/battle_table.tscn")

func open_cemiterio() -> void:
	get_tree().change_scene_to_file("res://scenes/world/cemiterio.tscn")

func open_titulo() -> void:
	get_tree().change_scene_to_file("res://scenes/main/titulo.tscn")

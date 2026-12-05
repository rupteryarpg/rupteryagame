extends Node

const RPG = preload("res://scripts/systems/rpg_progression.gd")
var passed := 0
var failed := 0

func check(label: String, condition: bool) -> void:
	if condition:
		passed += 1
		print("OK: ", label)
	else:
		failed += 1
		push_error("FALHA: " + label)

func _ready() -> void:
	var hero := {"hp":100,"max_hp":100,"morale":100,"defense":0,"damage_min":10,"damage_max":20,"weapon":"Comum","weapon_tag":"normal","belt":["health_potion"],"backpack":[],"backpack_capacity":4,"horse":["Espada de Prata"],"horse_capacity":4}
	var foe: Array[Dictionary] = [{"name":"Vampiro","family":"vampiro","rarity":"common","hp":50,"max_hp":50,"defense":0,"damage":0}]
	var battle := BattleEngine.new(77)
	battle.begin(hero, foe)
	check("cavalo bloqueado em combate", not battle.swap_weapon_with_horse())
	battle.enemies[0].hp = 1
	battle.escape()
	check("fuga custa 12 de Moral", hero.morale == 88)
	check("fuga restaura encontro", battle.enemies[0].hp == 50)
	check("cavalo liberado após fuga", battle.swap_weapon_with_horse() and hero.weapon_tag == "silver")
	battle.return_to_encounter()
	check("retorno trava combate", battle.active)
	var d20_min := true
	for i in 200:
		var roll := battle.roll_d20(10, 20)
		if roll.roll == 1 and roll.damage != 10: d20_min = false
	check("D20 1 sempre usa dano mínimo", d20_min)

	var world := WorldSystems.new(10)
	world.minutes = 23 * 60 + 59
	var clue := world.advance_time(1, ["Medalha Midnight"], "fioravelle")
	check("Medalha Midnight ativa na virada", clue != "" and world.flags.get("prologue_midnight", false))
	check("helpers solo ativos", not world.party_helpers(1).companion.is_empty())
	check("helpers co-op inativos", world.party_helpers(2).companion.is_empty() and world.party_helpers(2).pet.is_empty())
	for i in 4: world.finish_mission()
	check("Edric encerra após 4 missões", world.companions.is_empty())
	world.toggle_locale()
	check("localização inglesa", world.text_for("attack") == "ATTACK")
	world.accept_vampire_lineage()
	check("linhagem preservada separadamente", world.lineage == "vampire" and not world.lineage_modifiers().is_empty())
	world.change_reputation("submundo", 5)
	check("reputação e world flag", world.reputations.submundo == 5 and world.flags.reputation_changed)
	var saved := Character.create("Carga", "humano", "eldravia", "arqueiro")
	saved.horse_bag = [{"id":"sangue_real","name":"Sangue Real","kind":"loot"}]
	var restored := Character.from_dict(saved.to_dict())
	check("inventário do cavalo persiste no save", restored.horse_bag.size() == 1 and restored.horse_bag[0].name == "Sangue Real")
	check("capacidades persistem no save", restored.bag_capacity == 8 and restored.horse_capacity == 10)

	var campaign := Character.create("Campanha", "humano", "eldravia", "guerreiro_escudo")
	campaign.equipment["arma"] = {"name":"Espada de teste","weaponType":"SWORD"}
	var reward: Dictionary = RPG.complete_contract(campaign, {"id":"eldravia:0:0","xpMul":1.0,"goldMul":1.0}, 1, 3, false)
	check("vitória progride XP, ouro e contrato", reward.xp > 0 and reward.gold > 0 and campaign.runs == 1 and campaign.done.has("eldravia:0:0"))
	check("companion temporário consome missão", campaign.companions[0].missions_left == 3)
	check("maestria registra abates", campaign.masteries.swords.kills == 3)
	check("relógio persistente avança", campaign.world_minutes > 8 * 60 and RPG.clock_text(campaign).begins_with("Dia 1"))
	var rest_result: Dictionary = RPG.rest(campaign, false)
	check("estalagem oferece descanso diário", rest_result.ok and campaign.free_inn_day > 0 and campaign.morale == 100)
	var second_rest: Dictionary = RPG.rest(campaign, false)
	check("descanso gratuito só uma vez por dia", not second_rest.ok)
	campaign.horse_bag.append({"id":"sangue_real","name":"Sangue Real","kind":"loot"})
	var blood_clue := RPG.check_hidden_prologue(campaign, "vampiro", "eldravia")
	check("Sangue Real desperta prólogo oculto", blood_clue != "" and campaign.world_flags.royal_blood_awakened)
	RPG.accept_vampire_lineage(campaign)
	check("linhagem vampiro não substitui raça", campaign.lineage == "vampire" and campaign.race == "humano")

	Roster.replace_global_chest([])
	var account_a := Character.create("Conta A", "humano", "eldravia", "guerreiro_escudo")
	var shared_item := {"id":"reliquia_teste","name":"Relíquia Compartilhada","kind":"loot","rarity":"Exótico","sockets":2,"runes":[]}
	account_a.bag.append(shared_item)
	var account_b := Character.create("Conta B", "elfo", "eldravia", "arqueiro")
	Roster.save_character(1, account_a); Roster.save_character(2, account_b)
	var deposited: Dictionary = Roster.deposit_in_global_chest(1, "bag", 0)
	check("baú global recebe item de um personagem", deposited.ok and Roster.load_character(1).bag.is_empty() and Roster.global_chest().size() == 1)
	var withdrawn: Dictionary = Roster.withdraw_from_global_chest(2, 0, "bag")
	var receiver := Roster.load_character(2)
	check("outro personagem retira do mesmo baú", withdrawn.ok and receiver.bag.size() == 1 and receiver.bag[0].name == "Relíquia Compartilhada")
	check("baú preserva raridade e runas", receiver.bag[0].rarity == "Exótico" and receiver.bag[0].sockets == 2)
	check("baú fica vazio depois da retirada", Roster.global_chest().is_empty())
	Roster.deposit_in_global_chest(2, "bag", 0)
	Roster.delete_character(2)
	check("excluir personagem não apaga o baú da conta", Roster.global_chest().size() == 1 and Roster.global_chest()[0].name == "Relíquia Compartilhada")
	var icon_paths := ["amulet", "helmet", "cloak", "weapon", "chest_armor", "shield", "gloves", "leg_armor", "ammo", "ring", "boots", "item"]
	var all_icons_exist := true
	for icon_name in icon_paths:
		if not FileAccess.file_exists("res://assets/ui/equipment/%s.svg" % icon_name): all_icons_exist = false
	check("todos os espaços de equipamento têm ícone", all_icons_exist)
	var full_bag := Character.create("Inventário cheio", "humano", "eldravia", "guerreiro_escudo")
	full_bag.bag_capacity = 1; full_bag.bag = [{"name":"Ocupante"}]; full_bag.equipment["cabeca"] = {"name":"Capacete"}
	check("equipamento não é retirado com mochila cheia", not full_bag.unequip("cabeca") and full_bag.equipment.has("cabeca"))
	var shopper := Character.create("Comprador", "humano", "eldravia", "guerreiro_escudo")
	shopper.gold = 100; var hp_before := shopper.hp; var small_potion: Dictionary = DB.potions[0]
	check("compra envia consumível para mochila sem usar", shopper.buy_consumable(small_potion) and shopper.gold == 72 and shopper.bag.size() == 1 and shopper.hp == hp_before)
	check("preparar consumível move para o cinto sem usar", shopper.prepare_quick_item(shopper.bag[0]) and shopper.bag.is_empty() and shopper.quick_belt.size() == 1 and shopper.hp == hp_before)
	var shopper_restored := Character.from_dict(shopper.to_dict())
	check("cinto rápido persiste no personagem", shopper_restored.quick_belt.size() == 1 and shopper_restored.quick_belt[0].id == "pot_hp")
	var battle_hero := {"hp":40,"max_hp":100,"res":10,"max_res":60,"morale":70,"defense":99,"damage_min":1,"damage_max":2,"belt":[small_potion.duplicate(true)]}
	var item_battle := BattleEngine.new(15); item_battle.begin(battle_hero, [{"name":"Alvo","family":"humano","hp":20,"max_hp":20,"defense":0,"damage":0}])
	check("consumível preparado é usado somente na batalha", item_battle.use_quick_item(0) and battle_hero.hp == 84 and battle_hero.belt.is_empty() and item_battle.turn == 2)
	var paced_events: Array[Dictionary] = []
	var paced_hero := {"name":"Heroína","hp":100,"max_hp":100,"morale":100,"defense":0,"damage_min":2,"damage_max":4,"crit_threshold":16,"attack_style":"ranged","belt":[],"helpers":[{"name":"Corvo Negro","damage":2,"action":"Bicada"}]}
	var paced := BattleEngine.new(44); paced.dice_rolled.connect(func(event): paced_events.append(event)); paced.begin(paced_hero, [{"name":"Saqueador","family":"humano","hp":100,"max_hp":100,"defense":0,"damage":4}]); paced.attack(0)
	var paced_actors: Array[String] = []
	for event in paced_events: paced_actors.append(String(event.actor))
	check("D20 é emitido para herói, pet e inimigo", paced_actors == ["Heroína", "Corvo Negro", "Saqueador"])
	var paced_events_complete := true
	for event in paced_events:
		if not event.has("actor_id") or not event.has("kind") or (String(event.kind) == "attack" and (not event.has("target_id") or not event.has("damage"))): paced_events_complete = false
	check("cada ação informa ator, alvo e dano para a animação", paced_events_complete)
	check("arqueiro ataca à distância sem usar avanço corpo a corpo", paced_events[0].animation == "ranged" and paced_events[1].animation == "melee")
	check("cada rodada tem tempo próprio e avança o turno", paced.turn == 2 and paced_events.size() == 3)
	var area_events: Array[Dictionary] = []
	var area_engine := BattleEngine.new(62); area_engine.dice_rolled.connect(func(event): area_events.append(event)); area_engine.begin({"name":"Arqueira","hp":100,"max_hp":100,"morale":100,"defense":99,"damage_min":2,"damage_max":4,"crit_threshold":16,"attack_style":"ranged","belt":[]}, [{"name":"Alvo A","hp":100,"max_hp":100,"defense":0,"damage":1},{"name":"Alvo B","hp":100,"max_hp":100,"defense":0,"damage":1}]); area_engine.use_skill({"k":"Chuva de Teste","mul":1.0,"dt":"fisico","aoe":true,"target":"ALL_ENEMIES"})
	var area_visuals := 0
	var area_event: Dictionary = {}
	for event in area_events:
		if String(event.action) == "Chuva de Teste" and String(event.animation) == "area_ranged": area_visuals += 1; area_event = event
	check("habilidade em área do arqueiro permanece à distância", area_visuals == 1)
	check("ataque em área usa um D20 para todos os alvos", area_event.get("target_ids", []).size() == 2 and area_event.get("damages", []).size() == 2 and int(area_event.damages[0]) == int(area_event.damages[1]))
	var burst_events: Array[Dictionary] = []
	var burst_engine := BattleEngine.new(77); burst_engine.dice_rolled.connect(func(event): burst_events.append(event)); burst_engine.begin({"name":"Atiradora","hp":100,"max_hp":100,"morale":100,"defense":99,"damage_min":4,"damage_max":8,"crit_threshold":16,"attack_style":"ranged","belt":[]}, [{"name":"Alvo","hp":300,"max_hp":300,"defense":0,"damage":1}]); burst_engine.use_skill({"k":"Três Disparos","mul":1.0,"dt":"fisico","hits":3,"extra_roll_hit":3,"target":"SINGLE_ENEMY"})
	var burst_event: Dictionary = {}
	for event in burst_events:
		if String(event.action) == "Três Disparos": burst_event = event
	check("ataque múltiplo comum reutiliza o primeiro D20", burst_event.get("hit_damages", []).size() == 3 and int(burst_event.hit_damages[0]) == int(burst_event.hit_damages[1]))
	check("regra especial soma outro D20 somente no terceiro ataque", burst_event.has("bonus_roll") and int(burst_event.extra_roll_hit) == 3 and int(burst_event.hit_damages[2]) > int(burst_event.hit_damages[1]) and int(burst_event.combined_roll) == int(burst_event.roll) + int(burst_event.bonus_roll))
	var defend_events: Array[Dictionary] = []
	var defender := BattleEngine.new(51); defender.dice_rolled.connect(func(event): defend_events.append(event)); defender.begin({"name":"Guardião","hp":100,"max_hp":100,"morale":100,"defense":2,"damage_min":3,"damage_max":5,"belt":[]}, [{"name":"Goblin","family":"humano","hp":30,"max_hp":30,"defense":0,"damage":8}]); var foe_hp_before := int(defender.enemies[0].hp); var defense_result := defender.defend()
	check("defender não executa ataque escondido", int(defender.enemies[0].hp) == foe_hp_before and defense_result.guard > 0)
	check("defesa e resposta inimiga também rolam D20", defend_events.size() == 2 and defend_events[0].action == "Defender" and defend_events[1].side == "enemy")
	check("visual 3D do D20 existe", FileAccess.file_exists("res://scripts/ui/d20_overlay.gd"))
	var d20_source := FileAccess.get_file_as_string("res://scripts/ui/d20_overlay.gd")
	check("D20 possui números nas vinte faces", "Label3D.new()" in d20_source and "for face_index in 20" in d20_source)
	check("D20 termina com a face sorteada voltada para a câmera", "_result_orientation(roll)" in d20_source)
	check("tabuleiro 2.5D de auto-chess existe", FileAccess.file_exists("res://scripts/ui/auto_chess_board.gd"))
	var board_source := FileAccess.get_file_as_string("res://scripts/ui/auto_chess_board.gd")
	check("personagens 2D ocupam naturalmente o espaço 3D", "Sprite3D.new()" in board_source and "Camera3D.new()" in board_source and "_add_contact_shadow" in board_source)
	check("D20 usa gravidade, colisão e impulso físico", "RigidBody3D.new()" in board_source and "ConvexPolygonShape3D.new()" in board_source and "apply_central_impulse" in board_source)
	check("cada turno anima avanço, impacto e retorno antes do próximo", "await _animate_event(event)" in board_source and "func _animate_attack" in board_source and "func _play_impact" in board_source and "retreat.tween_property" in board_source)
	check("dano aparece sobre o alvo durante o impacto", "func _show_floating_damage" in board_source and "-%d%s" in board_source)
	check("animações distinguem distância, área, defesa e interrupção", "func _animate_ranged" in board_source and "func _animate_area_melee" in board_source and "func _animate_defense" in board_source and "func _animate_interrupt" in board_source)
	check("área anima todos os alvos depois de uma única rolagem", "func _animate_area_ranged" in board_source and "target_ids" in board_source)
	check("rolagem adicional aparece somente no acerto configurado", "func _roll_bonus_d20" in board_source and "extra_roll_hit" in board_source and "combined_roll" in board_source)
	check("mesa física possui atrito, quique e bordas", "physics.bounce" in board_source and "physics.friction" in board_source and "_add_static_box" in board_source)
	var katana_tpl := ""; var cloth_tpl := ""
	for template in DB.item_templates:
		if template.get("name", "") == "Katana de Treino": katana_tpl = String(template.id)
		if template.get("name", "") == "Peitoral de Tecido": cloth_tpl = String(template.id)
	var archer := Character.create("Arqueiro do baú", "elfo", "eldravia", "arqueiro")
	var katana := ItemGen.make_instance(katana_tpl, 1, 0.0, "Incomum"); var cloth := ItemGen.make_instance(cloth_tpl, 1, 0.0, "Raro")
	Roster.save_character(1, archer); Roster.replace_global_chest([katana, cloth])
	var equipped_from_chest: Dictionary = Roster.equip_from_global_chest(1, 1)
	check("equipamento compatível equipa diretamente do baú", equipped_from_chest.ok and Roster.load_character(1).equipment.get("peito", {}).name == "Peitoral de Tecido")
	var incompatible_from_chest: Dictionary = Roster.equip_from_global_chest(1, 0)
	check("restrição de classe continua bloqueando item incompatível", not incompatible_from_chest.ok and Roster.global_chest().size() == 1)
	var adventure_item := {"id":"sangue_real","name":"Sangue Real","kind":"loot","rarity":"Exótico"}
	check("item de aventura não ocupa espaço de equipamento", not archer.can_equip(adventure_item).ok)
	var picked_cloth := ItemGen.make_instance(cloth_tpl, 1, 0.0, "Comum"); var loaded_archer := Roster.load_character(1); loaded_archer.bag.append(picked_cloth)
	check("equipamento compatível pego como saque equipa pela mochila", loaded_archer.equip(picked_cloth).ok and loaded_archer.equipment.peito.name == "Peitoral de Tecido")
	print("NOVOS SISTEMAS: %d passaram, %d falharam" % [passed, failed])
	get_tree().quit(1 if failed else 0)

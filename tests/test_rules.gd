## Testes das regras de Rupterya rodando no Godot headless.
## Executa: godot --headless --path . --quit-after 1
extends Node

var ok := 0
var fail := 0


func _ready() -> void:
	seed(20260809)
	print("=== RUPTERYA · TESTES DE REGRA (Godot %s) ===" % Engine.get_version_info()["string"])
	test_dados()
	test_raciais()
	test_atributos()
	test_equipamento()
	test_itens()
	test_habilidades()
	test_combate()
	test_miniboss()
	test_vagas()
	print("---")
	print("%d passaram · %d falharam" % [ok, fail])
	get_tree().quit(1 if fail > 0 else 0)


func check(nome: String, cond: bool, detalhe: String = "") -> void:
	if cond:
		ok += 1
		print("  ok  " + nome + ("  — " + detalhe if detalhe != "" else ""))
	else:
		fail += 1
		print("FALHA " + nome + ("  — " + detalhe if detalhe != "" else ""))


# ============================================================

func test_dados() -> void:
	print("\n[dados]")
	check("6 raças oficiais", DB.races.size() == 6, str(DB.races.keys()))
	check("29 classes regionais", DB.classes.size() == 29, str(DB.classes.size()))
	check("10 reinos", DB.kingdoms.size() == 10)
	check("contratos indexados", DB.contracts.size() >= 79, str(DB.contracts.size()))
	check("templates de item", DB.item_templates.size() >= 190, str(DB.item_templates.size()))
	var todos_com_classe := true
	for k in DB.kingdoms:
		if DB.classes_of_kingdom(String(k["id"])).is_empty() and String(k["id"]) != "facenegra":
			todos_com_classe = false
	check("todo reino jogável tem classes", todos_com_classe)
	check("Necromante em Fioravelle", DB.classes_of_kingdom("fioravelle").has("necromante"))
	check("Samurai em Ryukazan", DB.classes_of_kingdom("ryukazan").has("samurai"))
	check("Pistoleiro em Dustfall", DB.classes_of_kingdom("dustfall").has("pistoleiro"))


func test_raciais() -> void:
	print("\n[passivas raciais]")
	# raça só dá passiva: nenhum bônus de atributo escondido
	var limpo := true
	for id in DB.races:
		for campo in ["hp", "res", "def", "min", "max", "dodge", "crit"]:
			if DB.races[id].has(campo):
				limpo = false
	check("raça não tem bônus oculto", limpo)

	# Humano: +5% de XP
	var h := Character.create("H", "humano", "eldravia", "arqueiro")
	var e := Character.create("E", "elfo", "eldravia", "arqueiro")
	h.level = 60; e.level = 60
	var xh := h.gain_xp(1000)
	var xe := e.gain_xp(1000)
	check("Humano recebe 5% a mais de XP", xh == int(round(xe * 1.05)), "%d vs %d" % [xh, xe])

	# Elfo: +10 pontos percentuais de crítico
	var ch := float(h.derived()["crit"])
	var ce := float(e.derived()["crit"])
	check("Elfo tem +10pp de crítico", is_equal_approx(ce - ch, 10.0), "%.1f vs %.1f" % [ce, ch])

	# Orc: 1.20 apenas no limiar ou abaixo
	var o := Character.create("O", "orc", "eldravia", "guerreiro_escudo")
	var mx := int(o.derived()["hp"])
	o.hp = mx
	var acima := o.orc_fury_active(mx)
	o.hp = int(round(mx * 0.5))
	var em_50 := o.orc_fury_active(mx)
	o.hp = int(round(mx * 0.3))
	var abaixo := o.orc_fury_active(mx)
	o.hp = mx
	check("Fúria Orc desligada acima de 50%", not acima)
	check("Fúria Orc liga em 50% e abaixo", em_50 and abaixo)
	check("Fúria desliga ao voltar acima", not o.orc_fury_active(mx))
	check("multiplicador de Fúria é 1.20",
		is_equal_approx(float(DB.balance["racial"]["ORC_FURY_DAMAGE_MULTIPLIER"]), 1.20))

	# Feral: 30% de contra-ataque, sem cadeia
	var f := Character.create("F", "feral", "eldravia", "guerreiro_escudo")
	f.level = 5
	var cb := Combat.new()
	cb.hero = f
	cb.marks = []
	var alvo := cb.make_foe("Bandido", 5, false)
	var acertos := 0
	var N := 10000
	for i in N:
		alvo["hp"] = alvo["maxHp"]
		if cb.feral_counter(alvo, f.derived()) > 0:
			acertos += 1
	var taxa := float(acertos) / N * 100.0
	check("Feral contra-ataca ~30%%", absf(taxa - 30.0) < 2.5, "%.1f%% em 10.000 ataques" % taxa)
	check("contra-ataque não encadeia", cb.counter_lock == false)

	# Fada: +5% mágico; Djin: +5% só arcano
	var fada := Character.create("Fa", "fada", "neferash", "mago_djin")
	var djin := Character.create("Dj", "djin", "neferash", "mago_djin")
	var base := Character.create("Ba", "humano", "neferash", "mago_djin")
	check("Fada multiplica magia por 1.05",
		is_equal_approx(snappedf(fada.power_multiplier("fogo") / base.power_multiplier("fogo"), 0.0001), 1.05))
	check("Djin multiplica Arcano por 1.05",
		is_equal_approx(snappedf(djin.power_multiplier("arcano") / base.power_multiplier("arcano"), 0.0001), 1.05))
	var so_arcano := true
	for dt in ["fogo", "gelo", "natureza", "raio", "sagrado", "necro", "fisico"]:
		if not is_equal_approx(snappedf(djin.power_multiplier(dt) / base.power_multiplier(dt), 0.0001), 1.0):
			so_arcano = false
	check("Djin não afeta outros tipos", so_arcano)

	# Necromante: camada de classe separada da racial
	var n1 := Character.create("N1", "humano", "fioravelle", "necromante")
	var n2 := Character.create("N2", "humano", "fioravelle", "ilusionista")
	var r := n1.power_multiplier("necro") / n2.power_multiplier("necro")
	check("Necromante tem +5% de poder mágico", is_equal_approx(snappedf(r, 0.0001), 1.05))
	var nf := Character.create("NF", "fada", "fioravelle", "necromante")
	var r2 := nf.power_multiplier("necro") / n2.power_multiplier("necro")
	check("classe e raça multiplicam em camadas", is_equal_approx(snappedf(r2, 0.0001), 1.1025), "%.4f" % r2)


func test_atributos() -> void:
	print("\n[atributos e ficha]")
	var c := Character.create("A", "elfo", "fioravelle", "necromante", {"FOR": 2, "DES": 2, "CON": 2, "INT": 8, "SAB": 2, "PRE": 2})
	var d := c.derived()
	check("6 atributos na ficha", DB.attrs().size() == 6)
	check("INT aumenta poder mágico", d["magicPower"] > 1.0, "%.2f" % d["magicPower"])
	check("Ataque Mágico existe", int(d["atkMag"]) > 0, str(d["atkMag"]))
	check("Ataque Físico existe", int(d["atkFis"]) > 0, str(d["atkFis"]))

	var soma := 0.0
	for s in c.stat_sources("hp"):
		soma += float(s["v"])
	check("composição da Vida bate com o total", absf(soma - float(d["hp"])) <= 1.0,
		"fontes %.0f vs total %d" % [soma, int(d["hp"])])

	var somai := 0.0
	for s in c.stat_sources("INT"):
		somai += float(s["v"])
	check("composição de INT bate com o total", int(somai) == int(d["A"]["INT"]))

	var tem_racial := false
	for s in c.stat_sources("crit"):
		if String(s["fonte"]).contains("Élfica"):
			tem_racial = true
	check("crítico mostra a parcela racial", tem_racial)

	# CON e SAB movem vida e recurso
	var c2 := Character.create("B", "humano", "fioravelle", "necromante", {"FOR": 2, "DES": 2, "CON": 12, "INT": 2, "SAB": 2, "PRE": 2})
	check("CON aumenta a vida", int(c2.derived()["hp"]) > int(c.derived()["hp"]))
	var c3 := Character.create("C", "humano", "fioravelle", "necromante", {"FOR": 2, "DES": 2, "CON": 2, "INT": 2, "SAB": 12, "PRE": 2})
	check("SAB aumenta o recurso", int(c3.derived()["res"]) > int(c.derived()["res"]))


func test_equipamento() -> void:
	print("\n[restrições de equipamento]")
	var casos := [
		["mago_djin", "w_HAMMER_3", false, "Mago com martelo pesado"],
		["mago_djin", "w_STAFF_1", true, "Mago com cajado"],
		["arqueiro", "s_HEAVY_1", false, "Arqueiro com escudo pesado"],
		["guerreiro_escudo", "w_SWORD_1", true, "Guerreiro com espada"],
		["guerreiro_escudo", "s_MEDIUM_1", true, "Guerreiro com escudo"],
		["balesteiro", "w_LONGBOW_1", false, "Balesteiro com arco longo"],
		["balesteiro", "w_CROSSBOW_1", true, "Balesteiro com balestra"],
		["samurai", "w_KATANA_1", true, "Samurai com katana"],
		["samurai", "a_HEAVY_peito_1", false, "Samurai com armadura pesada"],
		["necromante", "w_NECRO_STAFF_1", true, "Necromante com cajado necromântico"],
		["mago_djin", "w_NECRO_STAFF_1", false, "Mago Djin com cajado necromântico"],
		["necromante", "w_KATANA_1", false, "Necromante com katana"],
		["monge_espiritual", "a_LIGHT_LEATHER_peito_1", true, "Monge com couro leve"],
	]
	for caso in casos:
		var c := Character.create("T", "humano", "eldravia", String(caso[0]))
		c.level = 10
		var it := ItemGen.make_instance(String(caso[1]), 5, 0.0, "Comum")
		var r := c.can_equip(it)
		check(String(caso[3]) + " → " + ("permitido" if bool(caso[2]) else "negado"),
			bool(r["ok"]) == bool(caso[2]), String(r.get("why", "")))

	var c := Character.create("T", "humano", "eldravia", "arqueiro")
	c.level = 1
	var alto := ItemGen.make_instance("w_BOW_3", 7, 0.0, "Comum")
	check("nível insuficiente bloqueia", not bool(c.can_equip(alto)["ok"]))
	var anel := ItemGen.make_instance("g_anel_1", 3, 0.0, "Comum")
	check("acessório serve para todos", bool(c.can_equip(anel)["ok"]))


func test_itens() -> void:
	print("\n[itens, afixos e tiers]")
	var por_raridade := {}
	var duplicado := 0
	var fora_tier := 0
	var fora_faixa := 0
	var maior_resist := 0.0
	for i in 4000:
		var it := ItemGen.make_item(randi_range(1, 10), randf() * 0.6, 0.0)
		if it.is_empty():
			continue
		var r := String(it["rarity"])
		por_raridade[r] = int(por_raridade.get(r, 0)) + 1
		var cfg: Dictionary = DB.item_balance["rarities"][r]
		if it["affixes"].size() != int(cfg["affixes"]):
			fora_tier += 1
		var grupos := {}
		for a in it["affixes"]:
			if grupos.has(a["id"]):
				duplicado += 1
			grupos[a["id"]] = true
			var t := int(a["tier"])
			if t < int(cfg["tiers"][0]) or t > int(cfg["tiers"][1]):
				fora_tier += 1
			var band: Array = DB.item_balance["tiers"][String(a["kind"])][t - 1]
			if int(a["value"]) < int(band[0]) or int(a["value"]) > int(band[1]):
				fora_faixa += 1
		var s := Character.item_stats(it)
		for tp in s["resist"]:
			maior_resist = maxf(maior_resist, float(s["resist"][tp]))
	check("raridade define quantidade e tier dos afixos", fora_tier == 0, "%d fora" % fora_tier)
	check("nenhum afixo duplicado no mesmo item", duplicado == 0)
	check("valores dentro da tabela T1-T5", fora_faixa == 0)
	check("nenhuma resistência isolada acima do teto", maior_resist <= float(DB.balance["resistCap"]),
		"maior %.0f%%" % (maior_resist * 100.0))
	check("distribuição de raridade sã", int(por_raridade.get("Lendário", 0)) < 4000 * 0.06,
		str(por_raridade))

	var common := ItemGen.make_instance("w_SWORD_1", 1, 0.0, "Comum")
	check("item Comum nasce sem espaço de runa", int(common["sockets"]) == 0 and common["runes"].is_empty())
	var legendary_counts := [0, 0, 0, 0]
	for i in 6000:
		var legendary := ItemGen.make_instance("w_SWORD_1", 1, 0.0, "Lendário")
		legendary_counts[int(legendary["sockets"])] += 1
	check("Lendário tem somente 1 a 3 espaços", legendary_counts[0] == 0)
	check("distribuição lendária de espaços segue 20/55/25",
		absf(float(legendary_counts[1]) / 6000.0 - 0.20) < 0.03
		and absf(float(legendary_counts[2]) / 6000.0 - 0.55) < 0.03
		and absf(float(legendary_counts[3]) / 6000.0 - 0.25) < 0.03,
		str(legendary_counts))
	var old_item := {"kind": "equip", "rarity": "Comum"}
	ItemGen.ensure_socket_fields(old_item)
	check("save antigo recebe campos de runa", old_item.has("sockets") and old_item.has("runes"))

	# teto global mesmo empilhando
	var c := Character.create("R", "humano", "kadesh", "clerigo")
	for slot in ["anel1", "anel2", "amuleto", "manto"]:
		var it := ItemGen.make_instance("g_anel_3", 10, 0.0, "Lendário")
		it["affixes"] = [{"id": "resist_sagrado", "stat": "resist_sagrado", "kind": "resist", "tier": 5, "value": 16}]
		c.equipment[slot] = it
	var rs: float = float(c.derived()["resist"].get("sagrado", 0.0))
	check("teto global de resistência aplicado", rs <= float(DB.balance["resistCap"]) + 0.001,
		"%.0f%% com 4 peças T5" % (rs * 100.0))

	# assinatura de mini-boss
	var sig := ItemGen.make_signature("cajado_rei_xama", 8)
	check("Cajado do Rei Xamã é lendário", String(sig["rarity"]) == "Lendário")
	var ss := Character.item_stats(sig)
	check("assinatura tem +5 INT", int(ss["INT"]) == 5)
	check("assinatura tem 12% de resist. Natureza", int(round(float(ss["resist"]["natureza"]) * 100.0)) == 12)
	check("assinatura é vinculada e não negociável", bool(sig["bound"]) and not bool(sig["tradable"]))
	check("assinatura sempre tem 2 espaços de runa", int(sig["sockets"]) == 2)
	var sam := Character.create("S", "humano", "ryukazan", "samurai")
	sam.level = 10
	check("assinatura não serve para toda classe", not bool(sam.can_equip(sig)["ok"]))


func test_habilidades() -> void:
	print("\n[custo, preparação e ranks]")
	var faixa := {"básico": [0.0, 0.0], "leve": [8.0, 15.0], "média": [15.0, 25.0],
		"pesada": [25.0, 35.0], "ultimate": [35.0, 50.0]}
	var fora := 0
	var exemplo := ""
	var cb := Combat.new()
	for id in DB.classes:
		var c := Character.create("X", "humano", String(DB.classes[id]["kingdom"]), id,
			{"FOR": 4, "DES": 4, "CON": 4, "INT": 4, "SAB": 4, "PRE": 2})
		c.level = 5
		cb.hero = c
		var d := c.derived()
		for sk in DB.classes[id]["skills"]:
			if not sk.has("costPct") or sk["costPct"] == null:
				continue
			var pct := float(sk["costPct"]) * 100.0
			var tier := "básico"
			if pct > 0.0:
				tier = "leve" if pct <= 15.0 else ("média" if pct <= 25.0 else ("pesada" if pct <= 35.0 else "ultimate"))
			var custo := cb.skill_cost(sk, d)
			var real := float(custo) / maxf(1.0, float(d["res"])) * 100.0
			var f: Array = faixa[tier]
			if real < float(f[0]) - 0.7 or real > float(f[1]) + 0.7:
				fora += 1
				if exemplo == "":
					exemplo = "%s/%s %.1f%% (%s)" % [DB.classes[id]["name"], sk["k"], real, tier]
	check("custos dentro das faixas do documento", fora == 0, exemplo)

	var incoerentes: Array = []
	for id in DB.classes:
		for sk in DB.classes[id]["skills"]:
			var cast_t := int(sk.get("cast", 0))
			if sk.get("ultimate", false) and cast_t < 2:
				incoerentes.append("%s/%s ultimate com cast %d" % [id, sk["k"], cast_t])
			if float(sk.get("costPct", 0.0)) >= 0.25 and cast_t < 1:
				incoerentes.append("%s/%s pesada instantânea" % [id, sk["k"]])
	check("ultimate sempre com 2+ turnos de preparação", incoerentes.is_empty(),
		str(incoerentes.slice(0, 3)))

	# ranks
	check("rank 1 no nível 1", Combat.skill_rank(1) == 1)
	check("rank sobe em 3, 5, 7 e 9",
		Combat.skill_rank(3) == 2 and Combat.skill_rank(5) == 3 and Combat.skill_rank(7) == 4 and Combat.skill_rank(9) == 5)
	var base: Dictionary = DB.classes["arqueiro"]["skills"][1]
	var r1 := Combat.ranked_skill(base, 1)
	var r5 := Combat.ranked_skill(base, 9)
	check("rank melhora coeficiente sem melhorar tudo",
		float(r5["mul"]) > float(r1["mul"]) and int(r5["cd"]) <= int(r1["cd"]))


func test_combate() -> void:
	print("\n[combate: preparação, cooldown, interrupção]")
	var c := Character.create("Sarkat", "humano", "fioravelle", "necromante",
		{"FOR": 2, "DES": 2, "CON": 4, "INT": 8, "SAB": 4, "PRE": 2})
	c.level = 8
	c.hp = int(c.derived()["hp"])
	c.res = int(c.derived()["res"])
	var cb := Combat.new()
	cb.start(c, "fioravelle:1:0")
	c.hp = 99999

	var vida_antes := 0
	for f in cb.foes:
		vida_antes += int(f["hp"])
	var r := cb.use_skill(3)                     # Réquiem: 2 turnos
	check("ultimate entra em preparação", bool(r.get("preparing", false)))
	check("preparação com telegraph", bool(cb.cast.get("telegraphed", false)))
	check("outras habilidades travadas durante a preparação", not bool(cb.skill_state(0)["ok"]))
	var vida_meio := 0
	for f in cb.foes:
		vida_meio += int(f["hp"])
	check("não causa dano antes de zerar a preparação", vida_meio == vida_antes or cb.allies.size() > 0)

	cb.wait_turn()                                # conclui a preparação
	var vida_depois := 0
	for f in cb.foes:
		vida_depois += int(f["hp"])
	check("executa ao zerar a preparação", vida_depois < vida_antes)
	check("cooldown só começa depois da execução", cb.cooldown_left(3) > 0, str(cb.cooldown_left(3)))

	# cancelamento devolve metade
	var cb2 := Combat.new()
	c.hp = 99999
	cb2.start(c, "fioravelle:1:0")
	c.res = int(c.derived()["res"])
	var antes := c.res
	cb2.use_skill(3)
	var gasto := antes - c.res
	cb2.cancel_cast()
	check("cancelar devolve metade do recurso",
		absi(c.res - (antes - gasto + int(round(gasto * 0.5)))) <= 1)

	# interrupção só no que é interrompível
	var f0: Dictionary = cb2.foes[0]
	f0["cast"] = {"name": "Golpe Pesado", "left": 2, "total": 2, "mul": 1.7, "dt": "fisico",
		"interruptible": true, "telegraphed": true, "cd": 2}
	check("stun interrompe habilidade interrompível", cb2.interrupt_foe(f0, "atordoamento"))
	f0["cast"] = {"name": "Fixo", "left": 2, "total": 2, "mul": 1.7, "dt": "fisico",
		"interruptible": false, "telegraphed": true, "cd": 2}
	check("habilidade não interrompível resiste", not cb2.interrupt_foe(f0, "atordoamento"))
	f0["cast"] = {}

	# dano comum não cancela a preparação do inimigo
	f0["hp"] = 99999
	f0["cast"] = {"name": "Investida Brutal", "left": 3, "total": 3, "mul": 1.7, "dt": "fisico",
		"interruptible": true, "telegraphed": true, "cd": 2}
	cb2.target = 0
	cb2.use_skill(0)
	check("dano normal não interrompe preparação inimiga",
		not f0["cast"].is_empty() and int(f0["cast"]["left"]) == 2)
	f0["cast"] = {}

	# servo do Necromante
	cb2.allies.clear()
	cb2.summon_servo()
	var qtd := cb2.alive_allies().size()
	cb2.summon_servo()
	check("Erguer Servo respeita o limite de 1", qtd == 1 and cb2.alive_allies().size() == 1)

	# Necro não é grátis contra mortos-vivos
	check("Necro é fraco contra morto-vivo", DB.type_mul("necro", "morto-vivo") < 1.0)
	check("morto-vivo tem resistência Necro natural", DB.family_resistance("morto-vivo", "necro") > 0.0)

	# consumível é uma ação de combate e desaparece da mochila
	var cp := Character.create("Poções", "humano", "eldravia", "guerreiro_escudo",
		{"FOR": 6, "DES": 3, "CON": 6, "INT": 2, "SAB": 2, "PRE": 2})
	cp.level = 5
	cp.hp = 1
	var potion: Dictionary = DB.potions[0].duplicate(true)
	cp.bag.append(potion)
	var cbp := Combat.new()
	cbp.start(cp, "eldravia:0:0")
	var potion_result := cbp.use_consumable(potion)
	check("poção pode ser usada dentro do combate", potion_result.get("ok", false) and not cp.bag.has(potion) and cp.hp > 1)

	# combate completo termina
	var c2 := Character.create("Tales", "humano", "eldravia", "guerreiro_escudo",
		{"FOR": 6, "DES": 3, "CON": 6, "INT": 2, "SAB": 2, "PRE": 2})
	c2.level = 5
	c2.hp = int(c2.derived()["hp"])
	c2.res = int(c2.derived()["res"])
	var cb3 := Combat.new()
	cb3.start(c2, "eldravia:0:0")
	var bag_before := c2.bag.size()
	var voltas := 0
	while not cb3.over and voltas < 300:
		voltas += 1
		if not cb3.cast.is_empty():
			cb3.wait_turn()
			continue
		var usou := false
		for i in range(3, -1, -1):
			if bool(cb3.skill_state(i)["ok"]):
				cb3.use_skill(i)
				usou = true
				break
		if not usou:
			cb3.wait_turn()
	check("combate completo termina", cb3.over, "%d rodadas" % voltas)
	check("vitória envia item para a mochila", cb3.alive_foes().is_empty() and c2.bag.size() > bag_before)


func test_miniboss() -> void:
	print("\n[mini-bosses]")
	var c := Character.create("Kaeda", "humano", "eldravia", "arqueiro")
	c.level = 5
	var cb := Combat.new()
	var com_mini := 0
	var familia_errada := 0
	var nomes := {}
	var N := 1200
	for i in N:
		cb.start(c, "eldravia:0:1")            # caçada de Goblins
		for f in cb.foes:
			if String(f["mini"]) != "":
				com_mini += 1
				nomes[String(f["name"])] = true
				if String(f["fam"]) != DB.foe_family("Goblin"):
					familia_errada += 1
				break
	var taxa := float(com_mini) / N * 100.0
	check("mini-boss aparece na taxa configurada", absf(taxa - 18.0) < 4.0, "%.1f%%" % taxa)
	check("mini-boss nunca troca de família", familia_errada == 0)
	check("Goblin gera Rei Xamã Goblin", nomes.has("Rei Xamã Goblin"), str(nomes.keys()))

	var em_chefe := 0
	for i in 300:
		cb.start(c, "eldravia:1:4")
		for f in cb.foes:
			if String(f["mini"]) != "":
				em_chefe += 1
	check("contrato de chefe não gera mini-boss", em_chefe == 0)

	var def := {}
	for m in DB.minibosses["defs"]:
		if String(m["id"]) == "rei_xama":
			def = m
	var base := cb.make_foe("Goblin", 5, false)
	var mb := cb.make_mini_boss(def, "Goblin", 5)
	check("mini-boss escala acima do comum",
		float(mb["maxHp"]) / float(base["maxHp"]) > 1.5 and float(mb["max"]) > float(base["max"]),
		"vida %.1fx" % (float(mb["maxHp"]) / float(base["maxHp"])))
	check("mini-boss tem habilidades próprias", mb["skills"].size() >= 3)
	var loot := cb.mini_boss_loot(def, 8)
	check("mini-boss tem tabela de loot própria", loot.size() >= 1)


func test_vagas() -> void:
	print("\n[vagas e exclusão de personagem]")
	for i in range(1, Roster.MAX_SLOTS + 1):
		var p := Roster._path(i)
		if FileAccess.file_exists(p):
			DirAccess.remove_absolute(p)
	check("começa com todas as vagas livres", Roster.used_slots() == 0 and Roster.available_slots() == 3)

	var a := Character.create("Gorak", "orc", "eldravia", "guerreiro_escudo")
	Roster.save_character(1, a)
	var b := Character.create("Kenta", "humano", "ryukazan", "samurai")
	Roster.save_character(2, b)
	check("criar dois personagens ocupa duas vagas",
		Roster.used_slots() == 2 and Roster.available_slots() == 1)

	var r := Roster.delete_character(1)
	check("exclusão retorna ok", bool(r["ok"]))
	check("personagem some da lista", Roster.read_slot(1).is_empty())
	check("usedSlots cai 1", Roster.used_slots() == 1)
	check("availableSlots sobe 1", Roster.available_slots() == 2)
	check("registro fica marcado DELETED",
		int(Roster.read_raw(1).get("status", -1)) == Character.Status.DELETED)
	check("guilda é solta na exclusão", Roster.read_raw(1).get("guild", null) == null)
	check("excluído não carrega no jogo", Roster.load_character(1) == null)
	check("vaga 1 volta a ser oferecida", Roster.slot_is_free(1))

	# releitura do disco (equivale a relogar)
	check("depois de relogar continua fora", Roster.read_slot(1).is_empty() and Roster.used_slots() == 1)

	var c := Character.create("Elara", "fada", "amazrya", "guardiao_fadas")
	Roster.save_character(1, c)
	check("criar de novo na vaga liberada funciona",
		String(Roster.read_slot(1).get("name", "")) == "Elara" and Roster.used_slots() == 2)
	check("Gorak não reaparece", String(Roster.read_slot(1).get("name", "")) != "Gorak")

	var r2 := Roster.delete_character(3)
	check("excluir vaga vazia é recusado", not bool(r2["ok"]))
	var r3 := Roster.delete_character(1, true)
	check("não exclui personagem em combate", not bool(r3["ok"]) and Roster.used_slots() == 2)

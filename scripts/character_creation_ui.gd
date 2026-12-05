extends Control

var name_edit: LineEdit
var race_option: OptionButton
var kingdom_option: OptionButton
var class_option: OptionButton
var points_label: Label
var error_label: Label
var race_info: Label
var race_grid: GridContainer
var race_buttons: Array[Button] = []
var class_info: Label
var attrs: Dictionary = {}
var attr_labels: Dictionary = {}
var attr_breakdowns: Dictionary = {}
var race_ids: Array = []
var kingdom_ids: Array = []
var class_ids: Array = []
var points_left: int
var page: VBoxContainer

func _ready() -> void:
	var rules: Dictionary = DB.balance["creation"]
	points_left = int(rules["points"])
	for key in DB.attrs(): attrs[key] = int(rules["baseAttribute"])
	var scroll := ScrollContainer.new()
	scroll.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(scroll)
	page = UIFactory.page("Criar personagem", "Raça, reino e classe são escolhas independentes.")
	scroll.add_child(page)
	name_edit = LineEdit.new()
	name_edit.placeholder_text = "Nome do personagem"
	name_edit.custom_minimum_size.y = 68
	page.add_child(name_edit)
	race_option = OptionButton.new()
	race_option.visible = false
	page.add_child(race_option)
	var race_heading := Label.new()
	race_heading.text = "Raça — escolha pela passiva"
	race_heading.add_theme_font_size_override("font_size", 25)
	page.add_child(race_heading)
	race_grid = GridContainer.new()
	race_grid.columns = 2
	race_grid.add_theme_constant_override("h_separation", 12)
	race_grid.add_theme_constant_override("v_separation", 12)
	page.add_child(race_grid)
	race_info = Label.new()
	race_info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	page.add_child(race_info)
	kingdom_option = OptionButton.new()
	page.add_child(_field("Reino", kingdom_option))
	class_option = OptionButton.new()
	page.add_child(_field("Classe regional", class_option))
	class_info = Label.new()
	class_info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	page.add_child(class_info)
	for id in DB.races:
		race_ids.append(id)
		race_option.add_item(DB.races[id].get("name", id))
		var race: Dictionary = DB.races[id]
		var race_button := Button.new()
		race_button.text = "%s\n%s\n%s" % [race.get("name", id), race.get("passive", "Passiva racial"), race.get("trait", "")]
		race_button.custom_minimum_size = Vector2(490, 145)
		race_button.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		race_button.pressed.connect(_select_race.bind(race_ids.size() - 1))
		race_grid.add_child(race_button)
		race_buttons.append(race_button)
	race_option.item_selected.connect(func(_i): _refresh_race_info())
	for kingdom in DB.kingdoms:
		if DB.classes_of_kingdom(kingdom["id"]).is_empty(): continue
		kingdom_ids.append(kingdom["id"])
		kingdom_option.add_item(kingdom["name"])
	kingdom_option.item_selected.connect(func(_i): _refresh_classes())
	class_option.item_selected.connect(func(_i): _refresh_class_info())
	_refresh_classes()
	_refresh_race_info()
	points_label = Label.new()
	page.add_child(points_label)
	for key in DB.attrs():
		var row := HBoxContainer.new()
		page.add_child(row)
		var label := Label.new()
		label.text = "%s — %s\n%s" % [key, DB.balance["attrName"][key], DB.balance["attrDesc"][key]]
		label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(label)
		var minus := Button.new()
		minus.text = "−"
		minus.pressed.connect(_change_attr.bind(key, -1))
		row.add_child(minus)
		var value := Label.new()
		value.custom_minimum_size.x = 55
		value.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		row.add_child(value)
		attr_labels[key] = value
		var breakdown := Label.new()
		breakdown.modulate = Color("d8b76b")
		row.add_child(breakdown)
		attr_breakdowns[key] = breakdown
		var plus := Button.new()
		plus.text = "+"
		plus.pressed.connect(_change_attr.bind(key, 1))
		row.add_child(plus)
	error_label = Label.new()
	error_label.modulate = Color("ff8f80")
	error_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	page.add_child(error_label)
	var create := UIFactory.button("Confirmar e criar")
	create.pressed.connect(_create)
	page.add_child(create)
	var back := Button.new()
	back.text = "Voltar"
	back.pressed.connect(GameState.open_slots)
	page.add_child(back)
	_refresh_attrs()
	get_viewport().size_changed.connect(_fit_creation)
	_fit_creation()

func _fit_creation() -> void:
	if page == null: return
	var width := get_viewport_rect().size.x
	var desktop := width >= 760.0
	page.custom_minimum_size.x = maxf(340.0, width - 28.0)
	race_grid.columns = 2 if desktop else 1
	for button in race_buttons:
		button.custom_minimum_size.x = maxf(300.0, (width - 64.0) / (2.0 if desktop else 1.0))

func _field(label_text: String, control: Control) -> VBoxContainer:
	var box := VBoxContainer.new()
	var label := Label.new()
	label.text = label_text
	box.add_child(label)
	control.custom_minimum_size.y = 64
	box.add_child(control)
	return box

func _refresh_classes() -> void:
	class_option.clear()
	class_ids.clear()
	if kingdom_ids.is_empty(): return
	for id in DB.classes_of_kingdom(kingdom_ids[kingdom_option.selected]):
		class_ids.append(id)
		class_option.add_item(DB.classes[id]["name"])
	_refresh_class_info()

func _refresh_race_info() -> void:
	if race_ids.is_empty(): return
	var race: Dictionary = DB.races[race_ids[race_option.selected]]
	race_info.text = "Raça selecionada: %s\n%s — %s\nA raça concede somente esta passiva; não altera FOR, DES, CON, INT, SAB ou PRE." % [race.get("name", ""), race.get("passive", "Passiva racial"), race.get("trait", "")]
	race_info.modulate = Color("72d1c8")
	for index in range(race_buttons.size()):
		var button := race_buttons[index]
		var selected := index == race_option.selected
		button.add_theme_stylebox_override("normal", UIFactory.card_style(Color("17302fee") if selected else Color("211a16ee"), Color("47d6c8") if selected else Color("8b6335")))
		button.text = ("✓ SELECIONADA\n" if selected else "") + "%s\n%s\n%s" % [DB.races[race_ids[index]].get("name", ""), DB.races[race_ids[index]].get("passive", ""), DB.races[race_ids[index]].get("trait", "")]

func _select_race(index: int) -> void:
	race_option.select(index)
	_refresh_race_info()

func _refresh_class_info() -> void:
	if class_ids.is_empty() or class_info == null: return
	var cls: Dictionary = DB.classes[class_ids[class_option.selected]]
	var weapons: Array[String] = []
	for id in cls.get("weapons", []): weapons.append(DB.strings["WEAPON_TYPES"].get(id, id))
	var armor: Array[String] = []
	for id in cls.get("armor", []): armor.append(DB.strings["ARMOR_TYPES"].get(id, id))
	var passive := ""
	if cls.get("classPassive", null) is Dictionary:
		passive = "\nPassiva: %s — %s" % [cls["classPassive"].get("name", ""), cls["classPassive"].get("desc", "")]
	class_info.text = "%s\nRecurso: %s • Vida %s • Recurso %s • Defesa %s • Dano %s/%s • Crítico %s%% • Esquiva %s%%\nArmas: %s\nArmaduras: %s%s" % [cls.get("role", ""), cls.get("res", "Recurso"), _signed(cls.get("hp", 0)), _signed(cls.get("r", 0)), _signed(cls.get("def", 0)), _signed(cls.get("min", 0)), _signed(cls.get("max", 0)), _signed(cls.get("crit", 0)), _signed(cls.get("dodge", 0)), ", ".join(weapons), ", ".join(armor), passive]
	class_info.modulate = Color("e9c46a")

func _signed(value: Variant) -> String:
	var number := float(value)
	return ("+" if number >= 0 else "") + (str(int(number)) if number == int(number) else str(number))

func _change_attr(key: String, delta: int) -> void:
	var base := int(DB.balance["creation"]["baseAttribute"])
	if delta > 0 and points_left <= 0: return
	if delta < 0 and int(attrs[key]) <= base: return
	attrs[key] += delta
	points_left -= delta
	_refresh_attrs()

func _refresh_attrs() -> void:
	var total := int(DB.balance["creation"]["points"])
	points_label.text = "Pontos de criação aplicados: %d/%d • Restantes: %d" % [total - points_left, total, points_left]
	for key in attr_labels:
		attr_labels[key].text = str(attrs[key])
		attr_breakdowns[key].text = "2 base + %d" % (int(attrs[key]) - int(DB.balance["creation"]["baseAttribute"]))

func _create() -> void:
	error_label.text = ""
	var min_length := int(DB.balance["creation"]["minNameLength"])
	if name_edit.text.strip_edges().length() < min_length:
		error_label.text = "O nome precisa ter pelo menos %d letras." % min_length
		return
	if points_left != 0:
		error_label.text = "Distribua todos os pontos."
		return
	if class_ids.is_empty():
		error_label.text = "Este reino não possui classe disponível."
		return
	var hero := Character.create(name_edit.text.strip_edges(), race_ids[race_option.selected], kingdom_ids[kingdom_option.selected], class_ids[class_option.selected], attrs)
	hero.grant_starter_loadout()
	Roster.save_character(GameState.selected_slot, hero)
	GameState.open_main(GameState.selected_slot)

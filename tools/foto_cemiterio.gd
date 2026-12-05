extends SceneTree
## Teste visual: abre o cemitério, ergue esqueletos, ataca e salva fotos.
## godot --path . --script res://tools/foto_cemiterio.gd -- <pasta_saida>
var cena
var saida := "user://"
func _initialize():
	var a := OS.get_cmdline_user_args()
	if a.size() > 0: saida = a[0]
	cena = load("res://scenes/world/cemiterio.tscn").instantiate()
	root.add_child(cena)
	_rodar()
func _foto(nome):
	await RenderingServer.frame_post_draw
	root.get_viewport().get_texture().get_image().save_png(saida.path_join(nome))
	print("foto ", nome)
func _esperar(s):
	await create_timer(s).timeout
func _rodar():
	await _esperar(1.0)
	cena.dist_cam = 30.0
	await _esperar(0.6)
	await _foto("1_mapa.png")
	cena.dist_cam = 12.0
	cena.heroi.position = Vector3(-9, 0, 6.5)
	cena._erguer(0); cena._erguer(1); cena._erguer(2)
	await _esperar(1.6)
	await _foto("2_subindo.png")
	await _esperar(2.5)
	cena._criar_heroi("Mago")
	cena.mira = Vector3(-11, 0, 5)
	cena.heroi.habilidade(1)
	await _esperar(0.3)
	await _foto("3_ataque.png")
	await _esperar(2.0)
	cena._criar_heroi("Cowboy")
	await _esperar(0.5)
	cena.heroi.habilidade(1)
	await _esperar(0.1)
	await _foto("4_cowboy.png")
	cena.heroi.vida = 100.0
	cena.dist_cam = 16.0
	await _esperar(9.0)
	await _foto("5_noite.png")
	print("noite ", cena.noite, " vida heroi ", cena.heroi.vida, " mortos ", cena.mortos, " esq ", cena.esqueletos_vivos().size())
	quit()

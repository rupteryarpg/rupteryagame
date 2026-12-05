extends SceneTree
## Teste visual: título + habilidades 3 e 4 do Mago e do Cowboy.
## godot --path . --script res://tools/foto_habilidades.gd -- <pasta_saida>
var cena
var saida := "user://"
func _initialize():
	var a := OS.get_cmdline_user_args()
	if a.size() > 0: saida = a[0]
	_rodar()
func _foto(nome):
	await RenderingServer.frame_post_draw
	root.get_viewport().get_texture().get_image().save_png(saida.path_join(nome))
	print("foto ", nome)
func _esperar(s):
	await create_timer(s).timeout
func _rodar():
	var titulo = load("res://scenes/main/titulo.tscn").instantiate()
	root.add_child(titulo)
	await _esperar(1.5)
	await _foto("0_titulo.png")
	titulo.queue_free()
	cena = load("res://scenes/world/cemiterio.tscn").instantiate()
	root.add_child(cena)
	await _esperar(1.0)
	cena.dist_cam = 14.0
	cena.heroi.position = Vector3(-6, 0, 6.5)
	for i in 6: cena._erguer(i)
	await _esperar(3.6)
	cena.mira = Vector3(-8, 0, 4)
	cena.heroi.habilidade(3)
	await _esperar(0.9)
	await _foto("1_orbes.png")
	await _esperar(0.5)
	cena.heroi.habilidade(4)
	await _esperar(1.3)
	await _foto("2_canaliza.png")
	await _esperar(0.9)
	await _foto("3_meteoros.png")
	await _esperar(2.0)
	print("mortos apos meteoros ", cena.mortos)
	cena._criar_heroi("Cowboy")
	for i in range(6, 12): cena._erguer(i)
	await _esperar(3.6)
	cena.mira = cena.heroi.position + Vector3(-4, 0, -3)
	cena.heroi.habilidade(3)
	await _esperar(0.9)
	await _foto("4_dinamite_voo.png")
	await _esperar(0.8)
	await _foto("5_explosao.png")
	await _esperar(0.5)
	cena.heroi.habilidade(4)
	await _esperar(0.7)
	await _foto("6_olho_morto.png")
	await _esperar(1.5)
	print("mortos final ", cena.mortos, " vivos ", cena.esqueletos_vivos().size(), " vida ", cena.heroi.vida)
	quit()

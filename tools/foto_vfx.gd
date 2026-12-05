extends SceneTree
## Teste visual dos VFX: bola de fogo, gelo, meteoros, tiro, mortal, dinamite, olho morto e dano.
## godot --path . --script res://tools/foto_vfx.gd -- <pasta_saida>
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
	cena = load("res://scenes/world/cemiterio.tscn").instantiate()
	root.add_child(cena)
	await _esperar(1.0)
	cena.dist_cam = 10.0
	cena.heroi.position = Vector3(-6, 0, 6.5)
	for i in 6: cena._erguer(i)
	await _esperar(1.05)
	await _foto("v0_terra_cova.png")
	await _esperar(2.6)
	var alvo = cena.esqueletos_vivos()[0] if cena.esqueletos_vivos().size() > 0 else null
	cena.mira = alvo.position if alvo else Vector3(-10, 0, 4)
	cena.heroi.habilidade(1)
	await _esperar(0.5)
	await _foto("v1_bola_fogo.png")
	await _esperar(0.25)
	await _foto("v2_impacto_fogo.png")
	await _esperar(0.6)
	cena.heroi.habilidade(2)
	await _esperar(0.6)
	await _foto("v3_gelo.png")
	await _esperar(1.0)
	cena.heroi.habilidade(4)
	await _esperar(1.4)
	await _foto("v4_canaliza.png")
	await _esperar(0.75)
	await _foto("v5_meteoros.png")
	await _esperar(2.5)
	cena._criar_heroi("Cowboy")
	cena.heroi.vida = 100.0
	for i in range(6, 12): cena._erguer(i)
	await _esperar(3.6)
	var vivos = cena.esqueletos_vivos()
	cena.mira = vivos[0].position if vivos.size() > 0 else cena.heroi.position + Vector3(-5, 0, 0)
	cena.heroi.habilidade(1)
	await _esperar(0.03)
	await _foto("v6_tiro.png")
	await _esperar(0.4)
	cena.heroi.habilidade(2)
	await _esperar(0.2)
	await _foto("v7_mortal.png")
	await _esperar(0.8)
	vivos = cena.esqueletos_vivos()
	cena.mira = vivos[0].position if vivos.size() > 0 else cena.heroi.position + Vector3(-4, 0, -3)
	cena.heroi.habilidade(3)
	await _esperar(0.8)
	await _foto("v8_dinamite_pavio.png")
	await _esperar(0.88)
	await _foto("v9_explosao.png")
	await _esperar(0.6)
	cena.heroi.habilidade(4)
	await _esperar(0.65)
	await _foto("v10_olho_morto.png")
	await _esperar(1.5)
	cena.heroi.invulneravel = 0.0
	cena.heroi.levar_dano(12.0)
	await _esperar(0.06)
	await _foto("v11_dano_heroi.png")
	print("mortos ", cena.mortos)
	quit()

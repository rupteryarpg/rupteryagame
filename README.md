# Rupterya MMORPG — projeto Godot 4.7.2

> **Versão web (idle, online):** a pasta [`web/`](web/README.md) tem o jogo do cemitério que roda no navegador e é
> publicado na Vercel, com modo automático e caçada em dupla por convite (Supabase Realtime). Ela é independente do
> projeto Godot abaixo.

O jogo abre na tela de título (`scenes/main/titulo.tscn`, fundo = render do mapa do cemitério): **JOGAR** vai direto ao Cemitério de Terror, **PERSONAGENS** abre as vagas/ficha.

Porte das regras do protótipo HTML para GDScript, com os dados separados do código e um fluxo inicial jogável.
As regras completas estão em **REGRAS.md**.

## Estrutura

```
project.godot          autoloads DB e Roster
data/*.json            todos os dados do jogo (nenhuma regra no código)
scripts/db.gd          autoload DB: carrega os JSON e indexa contratos/templates
scripts/character.gd   ficha, atributos derivados, composição, passivas raciais, equipar
scripts/item_gen.gd    geração de itens: template × instância × afixos T1-T5
scripts/combat.gd      combate por turnos: preparação, cooldown, interrupção, mini-boss
scripts/roster.gd      autoload Roster: vagas com soft delete
tests/test_rules.gd    98 testes das regras obrigatórias
```

## Abrir no Godot

1. Abra o Godot 4.7.1.
2. Clique em **Importar** e selecione este arquivo `project.godot`.
3. Clique em **Importar e editar**.
4. Pressione **F5** para iniciar o jogo.

O fluxo inicial é: três vagas → criação (nome, raça, reino, classe e atributos) → tela principal. Os saves ficam em `user://chars/`.

## Rodar os testes

```bash
godot --headless --import          # primeira vez: registra os class_name
godot --headless --path .          # roda tests/run_tests.tscn
```

Saída esperada: `98 passaram · 0 falharam`. O processo sai com código 1 se algo falhar,
então dá para plugar em CI direto.

## Autoloads

| Nome | Script | Papel |
|---|---|---|
| `DB` | `scripts/db.gd` | Dados e consultas (`DB.balance`, `DB.classes`, `DB.contract_by_id`, `DB.type_mul`) |
| `Roster` | `scripts/roster.gd` | Vagas de personagem, salvar/carregar, exclusão |

`Character`, `ItemGen` e `Combat` são `class_name` — instanciados direto.

## Uso mínimo

```gdscript
# criar
var heroi := Character.create("Kenta", "humano", "ryukazan", "samurai",
    {"FOR": 2, "DES": 6, "CON": 4, "INT": 2, "SAB": 4, "PRE": 2})
Roster.save_character(1, heroi)

# ficha
var d := heroi.derived()
print(d["hp"], d["atkFis"], d["crit"])
print(heroi.stat_sources("hp"))     # [{fonte:"Base", v:56}, {fonte:"CON 4", v:28}, ...]

# equipar (respeita o ClassEquipmentProfile)
var katana := ItemGen.make_instance("w_KATANA_2", 5, 0.0, "Raro")
print(heroi.can_equip(katana))      # {ok:true} ou {ok:false, why:"..."}
heroi.equip(katana)

# combate
var luta := Combat.new()
luta.log_line.connect(func(tipo, txt): print(txt))
luta.battle_ended.connect(func(venceu, res): print("vitória" if venceu else "derrota", res))
luta.start(heroi, "ryukazan:0:0")
luta.use_skill(0)                   # instantânea: resolve a rodada
luta.use_skill(3)                   # ultimate: entra em preparação
luta.wait_turn()                    # mantém a preparação
luta.cancel_cast()                  # devolve metade do recurso

# exclusão de personagem
var r := Roster.delete_character(1, luta.over == false)
print(r)                            # {ok:true, name:"Kenta", usedSlots:0, availableSlots:3}
```

## Onde mexer no balanceamento

Só em `data/balance.json` e `data/item_balance.json`. Nenhum número de regra está em `.gd`.
Se precisar de um valor novo, adicione ao JSON e leia via `DB.balance[...]`.

## Próximas telas

Este pacote já possui as cenas iniciais. Ainda falta conectar interfaces para:

- Cenas e HUD (campo de batalha, mochila, ficha, quadro de caçadas).
- Persistência do Market, Guilda e Ranking (as regras estão no HTML, ainda não portadas).
- Arte, som e animações.

O protótipo HTML (`rupterya_cronicas.html`) continua sendo a referência jogável de tudo,
incluindo os sistemas ainda não portados.

## Cemitério de Terror (3D)

Botão **ENTRAR NO CEMITÉRIO** na aba Mundo → `scenes/world/cemiterio.tscn`.

- `scripts/cemiterio/cemiterio.gd`: monta o mapa de `data/cemiterio/mapa.json` com as peças de `assets/cemiterio/CemiterioKit.glb`, luzes do kit, covas animadas, noites (ondas), colisão (círculos/caixas do JSON) e HUD.
- `scripts/cemiterio/heroi.gd`: Mago (1 bola de fogo, 2 gelo em área, Q orbes de fogo 60 s com fogo x2, F suprema chuva de 18 meteoros) e Cowboy (1 tiro, 6 balas, R recarrega, 2 mortal, Q dinamite, F suprema olho morto). H troca. Barra das 4 habilidades com recarga no HUD.
- `scripts/cemiterio/esqueleto.gd`: sobe da cova (Rise), persegue e ataca.
- Modelos em `assets/personagens/`, dados dos clipes em `data/cemiterio/*.json`, renders e LEIA-ME original em `reference/cemiterio/`.
- Teste com fotos: `godot --path . --script res://tools/foto_cemiterio.gd -- <pasta>` e `tools/foto_habilidades.gd` (título + habilidades 3 e 4).
- `scripts/cemiterio/vfx.gd`: biblioteca de VFX low-poly própria (CPUParticles3D): rastro e impacto de fogo, gelo, brasas da suprema, explosão (dinamite/meteoro), boca do revólver, impacto de bala, poeira, ossos, números de dano, piscar de dano (overlay) e vinheta vermelha. Teste: `tools/foto_vfx.gd`.

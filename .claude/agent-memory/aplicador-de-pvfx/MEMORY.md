# Memória do aplicador de PVFX

## Aprovado pelo dono
- Usar sempre o banco do PVFX Foundry, nunca efeito de fora dele.
- Magia sai da arma do personagem (cajado, mão com fogo, arco), nunca do meio do corpo.
- (22/12/2026) Olhar foto por foto para não pôr sprite errada: "Não quero sprites feias no jogo".

## Recusado pelo dono (não repetir)
- Efeito em estilo 3D, arte "pastelona" ou chapada.
- Monstro de costas ou andando invertido.

## Proposto (esperando aprovação)

### Rodada de 22/12/2026: monstros e moradores (branch visao-lateral/pvfx)
Tabela viva em `src/web/pvfx-fx.js` → `FERA`. Ponto de saída em px (à frente, acima do pé), virado para a direita.

| Criatura | Efeito | Sai de |
|---|---|---|
| inf_condenado | `mb-garra` (melee/shadow-claw), sem outra marca | mão (20, 24) |
| inf_ardente | `mb-garra-fogo` (a mesma, em laranja) | mão (20, 24) |
| inf_diabrete | bola de fogo → `pyro-toque`; forte: meteoro | boca (11, 50), ele sobe ao atacar |
| inf_cranio | bola de fogo → `pyro-toque`; forte: meteoro | dentes (8, 14) |
| inf_olho, w_watcher, w_eye | `mb-raio` (arcane-beam) → `mb-sombra-bate`; forte: tentáculos | íris (6, 35), (8, 35), (8, 33) |
| inf_anciao | `mb-sombra` (shadow-bolt) → `mb-sombra-bate`; forte: tentáculos | gancho do cajado (21, 50) |
| w_demon | igual ao Ancião, sem carga | ponta da espada (24, 20) |
| w_witch, w_skull, w_medusa | `mb-acido` (acid-spit) → `mb-acido-bate` (poison-dart); forte: `mb-acido-chao` | mão (10, 25); ponta do jato do sprite (40, 13) e (54, 25) |
| w_satyr | `arq-flecha` → `arq-crava`; forte: três flechas | arco (14, 24) |
| w_satyr3 | `luz-orbe` → `luz-toque`; forte: `luz-castigo` | flauta (10, 25) |
| w_satyr1, w_satyr2 | `arq-lamina`; `arc-dardo` | mão (14, 26); cajado (20, 34) |
| w_drake, w_imp, fly, w_dragon | bola de fogo → `pyro-toque`; forte: meteoro | boca (15, 28); tridente (34, 20); boca (8, 16); ponta da labareda (60, 15) |
| liz, kob, w_orc, w_skeleton, w_rider, w_minotaur, w_centaur, w_rat, w_rat_gigante, w_mimic, w_cerberus, w_gorgon2 e 3, tiny, lance, pal | só `mb-talho` no herói | o corte já está no sprite; nos ratos a marca fica na perna |
| w_harpy, w_gryphon, w_wolf, w_gargoyle, blood, w_dragon encostado | só `mb-arranha` no herói | garra no sprite |
| hammer, w_golem, w_cyclops | só `pyro-toque` no herói; laser do Ciclope: `mb-sombra-bate` | arma no sprite |
| w_slime, w_gorgon1 / w_slime_azul | `mb-acido-bate` / `mb-bolha` | tentáculo no sprite |
| w_blacksmith / w_enchanter / huge | faísca `aco-golpe` a cada 4 s / brilhos do `arc-orbe-estouro` a cada 6 s / `mb-brilho` a cada 7 s | bigorna (−12, 18) / caldeirão (4, 24) / ponta da espada (16, 8) |

Aprendido:
- Antes de tudo, veja todos os quadros do ataque: quase toda criatura já desenha o próprio corte. Pôr outro por cima dobra o golpe.
- Folha cortada reta de um lado (acid-spit no impacto, fireball-impact quadros 4 e 5) bate numa parede invisível: não serve de marca no corpo.
- O rastro que sobra atrás do impacto sai com `atras` em `arte/pvfx.py`. Recolorir com faixa de matiz (`tom` com 4º valor), senão aparecem pixels verdes.
- Explosão de 40 px no herói tapa tudo. Marca de até ~30 px, do lado de quem bateu. Coluna e poça vão por trás do herói (`floor`).
- Alinhe o PICO com o dano, não o começo. Confira também de cima para baixo (DY=1) e encostado: o tiro pode nascer do outro lado do herói.
- Confira para que lado a arte olha. `fly` e `inf_cranio` olham para a esquerda (`mirror` em game.js).
- Dados por quadro pesam no limite de código inicial (2,64 MB): `pvfx-art.js` guarda só durações.
- Ferramentas: `ferramentas/quadros-pvfx.py` e `ferramentas/prova-pvfx.cjs`.

# Cemitério de terror: kit low-poly, esqueletos e 4 habilidades

Kit modular de cemitério para jogo top-down, com covas animadas de onde os esqueletos sobem, o inimigo esqueleto completo,
e o Mago e o Cowboy com 4 habilidades cada (a 4ª é a suprema). Tudo em low-poly com uma única textura de paleta.
Todas as malhas, paletas e animações são próprias do Rupterya, feitas do zero.

## Pastas

| Pasta | Conteúdo |
|---|---|
| `kit/` | `CemiterioKit.glb`, `.fbx` e `.blend` com as 47 peças (32,332 tris no total), `CemiterioPalette.png` e `CemiterioKit.json` (catálogo: tris, tamanho, caixa, luzes sugeridas, clipes) |
| `personagens/Esqueleto/` | inimigo novo: GLB, FBX, .blend, paleta e `Esqueleto.json` com clipes e eventos |
| `personagens/Mago/`, `personagens/Cowboy/` | heróis atualizados com as animações das habilidades novas |
| `mapa/mapa.json` | o mapa de teste montado com o kit (mesmo layout da página) |
| `pagina/` | a página jogável (`index.html` e `models/`) |
| `renders/` | mapa de cima, close das covas, catálogo do kit, esqueleto saindo da cova, poses e habilidades |

## Convenções do kit

- Grade de 2 m: as peças de chão têm 2 × 2 m e encaixam lado a lado. Pivô no chão, no centro da peça.
- Frente de cada peça para −Y no Blender (+Z no glTF / three.js). Rotação em passos de 90° para os tiles.
- Prefixos dos nomes: `SM_Env_*` (chão, caminhos, cercas, muros, árvores), `SM_Prop_*` (lápides, caixões, velas…), `SM_Bld_*` (cripta).
- Uma textura de paleta 256 × 256 para tudo: importe com filtro Point/Closest e sem mipmaps, para as cores não vazarem.
- Partes que brilham usam materiais próprios: `M_FantasmaVerde`, `M_Chama`, `M_Lanterna`, `M_Ritual`. Use-os como emissivos (ficam ótimos com bloom).
- Peças com luz têm a posição, a cor e o alcance da luz sugerida em `CemiterioKit.json` → `lights` (coordenadas locais do Blender).
- Para o mapa: `mapa.json` usa as coordenadas do three.js (x, z no chão; y para cima; `r` em radianos em torno de Y; `s` é escala).

## Covas animadas e o esqueleto subindo

- `SM_Env_Grave_Rise_Dirt_01`: a terra estoura em seis torrões e a lápide tomba.
- `SM_Env_Grave_Rise_Tomb_01`: a tampa de pedra desliza e cai ao lado da cova.
- Cada uma tem um esqueleto rígido simples e o clipe `Open` (2,0 s; estouro em 0,85 s na terra e 0,80 s na tampa).
- A cova mede 0,68 × 1,6 m e tem 1,4 m de fundo.
- Para sincronizar, toque `Open` na cova e `Rise` no esqueleto no mesmo quadro, com o esqueleto no pivô da cova e com a mesma rotação.
  O `Rise` dura 3,0 s: a mão chega à borda em 0,98 s, ele escala a partir de 1,34 s e sai em 2,32 s.
  No fim ele está 1,05 m à frente da cova: mova a raiz 1,05 m para a frente e troque para `Idle` ou `Walk` sem mistura.

## Esqueleto

24 ossos (esqueleto humanoide padrão do projeto, mais `Weapon` e `Cranio`), 3.091 tris, 1,78 m. Sockets `WeaponTip` e `EyeSocket` (olhos verdes que brilham).

| Clipe | Duração | Eventos |
|---|---|---|
| Rise | 3,0 s | mão na borda 0,98 s · escalada 1,34 s · fora 2,32 s · avanço 1,05 m |
| Idle | 2,4 s | loop |
| Walk | 1,07 s | loop, 0,63 m/s |
| Attack | 0,9 s | golpe em 0,414 s, alcance 1,6 m |
| Hit | 0,47 s | |
| Die | 1,5 s | a espada cai; o crânio se solta e rola em 0,75 s |

## As 4 habilidades

**Mago**

| # | Habilidade | Tecla | Recarga | O que faz |
|---|---|---|---|---|
| 1 | Bola de fogo | 1 / clique | — | projétil de fogo |
| 2 | Gelo em área | 2 / botão direito / Espaço | 3,5 s | anel de gelo: 30 de dano e deixa os mortos lentos |
| 3 | Orbes de fogo | 3 / Q | 10 s | três orbes giram por 60 s e dobram o dano de fogo |
| 4 | **Suprema: Chuva de meteoros** | 4 / F | 24 s | levita e canaliza (o céu fica vermelho e runas acendem no chão), bate o cajado aos 1,76 s e 18 meteoros caem num raio de 5 m, cada um anunciado por um círculo no chão (70 de dano cada, o dobro com os orbes) |

Clipe novo: `CastUltimate` (2,2 s; canalização de 0,79 a 1,61 s; impacto em 1,76 s).

**Cowboy**

| # | Habilidade | Tecla | Recarga | O que faz |
|---|---|---|---|---|
| 1 | Tiro | 1 / clique | — | seis balas; a sexta é na cabeça. R recarrega |
| 2 | Mortal | 2 / Espaço | 2,5 s | esquiva com salto mortal |
| 3 | Dinamite | 3 / Q | 6 s | pega a banana aos 0,14 s, arremessa aos 0,5 s; explode 1,15 s depois (até 100 de dano, raio 3,2 m) |
| 4 | **Suprema: Olho morto** | 4 / F | 24 s | o tempo quase para, até seis mortos ficam marcados e cada um leva um tiro na cabeça (160 de dano) |

Clipes novos: `Throw` (0,9 s) e `DeadEye` (1,8 s; tiros em 0,43 · 0,61 · 0,79 · 0,97 · 1,15 · 1,33 s).

## Página de teste

- A página precisa ser servida: rode `python -m http.server` dentro de `pagina/` e abra http://localhost:8000.
  Abrir o `index.html` direto do disco não carrega os modelos.
- WASD anda, Shift anda devagar, roda do mouse dá zoom, H troca de herói, mouse mira.
- Os mortos sobem das covas em ondas (cada noite traz mais). O painel **Testes** tem: erguer um esqueleto, pausar os mortos,
  sem recarga, sombras, brilho e névoa.
- No celular aparecem um joystick e os quatro botões das habilidades, com a recarga desenhada em cada um.

## Peças do kit

**Chão e caminhos**

| Peça | Tris | Tamanho (m) |
|---|---:|---|
| `SM_Env_Ground_Grass_01` | 900 | 2,00 × 2,00 × 0,42 |
| `SM_Env_Ground_Grass_02` | 800 | 2,00 × 2,00 × 0,42 |
| `SM_Env_Ground_Dirt_01` | 588 | 2,00 × 2,00 × 0,43 |
| `SM_Env_Path_Straight_01` | 1.220 | 2,00 × 2,00 × 0,42 |
| `SM_Env_Path_Corner_01` | 1.072 | 2,00 × 2,00 × 0,43 |
| `SM_Env_Path_T_01` | 1.300 | 2,00 × 2,00 × 0,40 |
| `SM_Env_Path_Cross_01` | 1.348 | 2,00 × 2,00 × 0,43 |
| `SM_Env_Path_End_01` | 1.144 | 2,00 × 2,00 × 0,43 |
| `SM_Env_Path_Plaza_01` | 956 | 2,00 × 2,00 × 0,23 |

**Covas**

| Peça | Tris | Tamanho (m) |
|---|---:|---|
| `SM_Env_Grave_Open_01` | 908 | 2,25 × 2,19 × 2,75 |
| `SM_Env_Grave_Rise_Dirt_01` · animada (clipe Open) | 597 | 2,00 × 2,04 × 2,25 |
| `SM_Env_Grave_Rise_Tomb_01` · animada (clipe Open) | 494 | 2,00 × 2,00 × 2,32 |

**Cercas, muros e portão**

| Peça | Tris | Tamanho (m) |
|---|---:|---|
| `SM_Env_Fence_Iron_01` | 708 | 2,00 × 0,32 × 1,81 |
| `SM_Env_Fence_Iron_Broken_01` | 486 | 2,00 × 0,84 × 1,83 |
| `SM_Env_Fence_Pillar_01` | 283 | 0,56 × 0,56 × 2,35 |
| `SM_Env_Fence_Pillar_Skull_01` · tem luz sugerida | 386 | 0,56 × 0,56 × 2,26 |
| `SM_Env_Wall_Stone_01` | 799 | 2,00 × 0,54 × 0,95 |
| `SM_Env_Wall_Stone_Broken_01` | 927 | 2,07 × 1,20 × 1,02 |
| `SM_Env_Gate_Iron_01` · tem luz sugerida | 1.637 | 4,18 × 1,21 × 3,60 |

**Lápides e túmulos**

| Peça | Tris | Tamanho (m) |
|---|---:|---|
| `SM_Prop_Gravestone_Round_01` | 164 | 0,80 × 0,42 × 1,04 |
| `SM_Prop_Gravestone_Cross_01` | 329 | 0,70 × 0,50 × 1,58 |
| `SM_Prop_Gravestone_Broken_01` | 139 | 1,16 × 0,60 × 0,84 |
| `SM_Prop_Gravestone_Slab_01` | 129 | 0,75 × 0,66 × 0,88 |
| `SM_Prop_Gravestone_Obelisk_01` | 153 | 0,70 × 0,70 × 2,30 |
| `SM_Prop_Grave_Cross_Wood_01` | 128 | 0,77 × 0,62 × 1,11 |
| `SM_Prop_Grave_Mound_01` | 962 | 1,12 × 2,12 × 0,34 |
| `SM_Prop_Tomb_Ledger_01` · tem luz sugerida | 555 | 1,15 × 2,15 × 1,21 |

**Cripta e estátua**

| Peça | Tris | Tamanho (m) |
|---|---:|---|
| `SM_Bld_Crypt_01` · tem luz sugerida | 2.086 | 3,70 × 5,27 × 4,80 |
| `SM_Prop_Statue_Angel_01` | 892 | 0,95 × 0,95 × 2,65 |

**Natureza morta**

| Peça | Tris | Tamanho (m) |
|---|---:|---|
| `SM_Env_Tree_Dead_01` | 1.212 | 4,87 × 4,13 × 4,26 |
| `SM_Env_Tree_Dead_02` | 752 | 3,28 × 2,54 × 3,21 |
| `SM_Env_Tree_Stump_01` | 241 | 1,23 × 1,21 × 1,01 |
| `SM_Env_Bush_Dead_01` | 474 | 1,01 × 0,88 × 0,96 |
| `SM_Env_Rocks_01` | 60 | 1,25 × 0,89 × 0,57 |

**Objetos de terror**

| Peça | Tris | Tamanho (m) |
|---|---:|---|
| `SM_Prop_Coffin_01` | 162 | 0,71 × 1,96 × 0,43 |
| `SM_Prop_Coffin_Open_01` | 649 | 1,03 × 1,98 × 0,67 |
| `SM_Prop_Skull_Pile_01` · tem luz sugerida | 1.544 | 0,80 × 0,84 × 0,68 |
| `SM_Prop_Bones_01` | 517 | 0,72 × 0,65 × 0,23 |
| `SM_Prop_Skull_Pike_01` | 209 | 0,53 × 0,43 × 1,66 |
| `SM_Prop_Candles_01` · tem luz sugerida | 1.181 | 0,50 × 0,67 × 0,46 |
| `SM_Prop_Lantern_Post_01` · tem luz sugerida | 300 | 0,89 × 0,36 × 2,71 |
| `SM_Prop_Cage_Gibbet_01` | 1.039 | 1,87 × 0,72 × 3,11 |
| `SM_Prop_Ritual_Circle_01` · tem luz sugerida | 1.212 | 2,32 × 2,32 × 0,46 |
| `SM_Prop_Shovel_01` | 118 | 0,69 × 0,42 × 1,30 |
| `SM_Prop_Crow_01` | 212 | 0,17 × 0,51 × 0,31 |
| `SM_Prop_Cobweb_01` | 176 | 0,62 × 0,01 × 0,62 |
| `SM_Prop_Dynamite_01` | 184 | 0,12 × 0,12 × 0,30 |

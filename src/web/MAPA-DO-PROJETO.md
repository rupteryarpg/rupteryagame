# Rupterya | Mapa do projeto

Este é o ponto de partida para pessoas e agentes de IA. Os links apontam para os arquivos dentro de `src/web`. Use a busca por **símbolo** no editor para encontrar a função exata mesmo quando os números de linha mudarem.

| Quero alterar… | Primeiro arquivo e símbolo | Ver também |
|---|---|---|
| Tela inicial, login ou guia público de heróis | [entrada.html](entrada.html), [entrada.css](entrada.css), [entrada.js](entrada.js) → `RPWelcome`, `stories`, `describe` | [Cenário em pixel art](abertura-pixel.js), [fluxo da conta](#entrada) |
| Uma habilidade específica | [arts.js](arts.js) → `book` → ID da classe → tecla | [Execução por classe](#habilidades), [interface](ability-ui.js), [sons](audio.js) |
| Dano, defesa, crítico, resistências | [rpg-system.js](rpg-system.js) → `damageMob`, `calculateDamage`, `getStats` | [Combate online](world-online.js) → `registerHit`, `worldState` |
| Atributos iniciais e classe | [game.js](game.js) → `classes`, `classes.push`, `selectClass` | [rpg-system.js](rpg-system.js) → `data.classes` |
| Caminho, movimento, câmera, teclado | [game.js](game.js) → `pathfind`, `canStep`, `advance`, `updateCamera`, `inputKey` | [Controles móveis](moba.js) |
| Cidade, lojas e interiores | [map-inicial.json](map-inicial.json) → `objects` | [editor.js](editor.js) → `drawHome`, [game.js](game.js) → `hosts`, `interact` |
| Hunt, andar, portão ou portal | [Tabela de áreas](#mapas) e [editor.js](editor.js) → `portalLink` | [game.js](game.js) → `Frontier`, `roadCross`, `travel` |
| Editor F2, pincéis e exportação | [editor.js](editor.js) → `bind`, `editAt`, `dataForPlay` | [editor-mount.js](editor-mount.js) → `resume`, `exportAll` |
| Chefes de sala e Ecos | [salas.js](salas.js), [ecos.js](ecos.js) e [eco-painel.js](eco-painel.js) | [eco-itens.js](eco-itens.js) e [salas.sql](servidor/salas.sql) |
| Guilda, ficha de jogador, rankings e GvG 5×5 | [guilda.js](guilda.js) e [gvg.js](gvg.js) (incluídos no fim de [world-online.js](world-online.js)) | [servidor/guildas.sql](servidor/guildas.sql) → `guilda_command`, `gvg_command`, `gvg_passo` |
| Menu DEV (F4), monstros e criação de itens | [dev-menu.js](dev-menu.js) → `spawn`, `spot`, `hit`, `hook`. [armory.js](armory.js) → `criarItem` | [world-online.js](world-online.js) → `user`, `state` (ignora `cfg.dev`), [dev-item.sql](servidor/dev-item.sql) → `dev_item` |
| Criatura ou boss | [game.js](game.js) → `MOB_TYPES`, `RPBestiary`, `syncMaps` | [arts.js](arts.js) → `tune`, `npc` |
| Itens, equipamento, loot ou mochila | [armory.js](armory.js) → `entries`, `starting`, `slots` | [rpg-system.js](rpg-system.js) → `equip`, `drop`, [inventory.js](inventory.js) |
| Personagem em repouso e Poder no inventário | [inventario.js](inventario.js) → `animarHeroi`, `atualizarPoder` | [armory.js](armory.js) → `drawPaper`, `meuPoder`, [armory.css](armory.css) |
| Conferir o visual no computador e no celular | [Capturas locais](servidor/teste/referencias.cjs) | [Padrão e instruções](../../docs/PADRAO-RUPTERYA.md#comparacao), [testes da interface](test-entrada.cjs) |
| Animação, skin ou VFX | [game.js](game.js) → `RPFull`, `RPBestiary` | [poses.js](poses.js), [pvfx-fx.js](pvfx-fx.js), [class-fx.js](class-fx.js), [vfx-poly.js](vfx-poly.js) |
| Música, ataque, passos ou asas | [audio.js](audio.js) → `tracks`, `scene`, `cues`, `catalog` | [Ordem das amostras](audio-order.json) |
| Login, multiplayer, grupo ou casas online | [world-online.js](world-online.js) → `signIn`, `join`, `rpc`, `partyRequest`, `rpHomes` | [world-profile.js](world-profile.js) → `rpAccount` |
| Regras do servidor: XP, ouro, saque, loja, forja, dano | [autoridade.sql](servidor/autoridade.sql) → `jogo_command`, `premiar`, `registrar_usos`, `fazer_ficha` | [catalogo.sql](servidor/catalogo.sql), gerado por [gerar-catalogo.cjs](servidor/gerar-catalogo.cjs), e [habilidades.json](servidor/habilidades.json) |
| Visual da HUD, placas de nome e convite de party na tela | [hud-acabamento.css](hud-acabamento.css) (molduras, números de SQM escondidos, cartão de convite) | [game.js](game.js) → `signArt`, `tag` (placas de tijolo em 2x, letra Jersey); [world-online.js](world-online.js) → `partyScreen`, `partyToast` |
| HUD do computador com retrato e atalhos independentes | [hud-rpg.js](hud-rpg.js) e [hud-acabamento.css](hud-acabamento.css) → `.rp-hud-pc`. O editor de posições em [armory.js](armory.js) move a barra `.rp-hud-acoes` inteira. | Ataque, Q, E, R, F e consumíveis 1 e 2. H segue bebendo poção. A escolha do consumível fica em `rp-consumiveis-v1`. |
| Janela Interface: teclas de atalho, Battle Log no Analisador ou sob o resumo da hunt, botões visíveis do painel de ações | [teclas.js](teclas.js) (incluído no topo de armory.js para ouvir o teclado primeiro; salva em `rp-teclas-v1`), [interface-ui.js](interface-ui.js) (incluído por ability-ui.js; salva em `rp-interface-v1`) | Escala, mover e redimensionar continuam em [armory.js](armory.js) → `hudControls`, `editBars`, `widget` |
| Gerar o jogo ou publicar | [build.cjs](build.cjs), [build-site.cjs](build-site.cjs), [package.json](package.json), [vercel.json](vercel.json) | [Validação e publicação](#publicacao) |

<a id="habilidades"></a>
## 1. Habilidades e combate

**Siga a classe e a tecla até o código que realmente executa o golpe.** A ficha comum está em [arts.js](arts.js), no objeto `book` exportado como `RPCombat.book`. A função `S(name, cost, cd, text, bonus, icon)` recebe nome, mana, recarga em segundos, descrição, resumo e tipo de ícone. A tecla é minúscula no código. `p` é o personagem atual, `p.id` identifica a classe e `p.cd[k]` guarda o instante em que a tecla volta a ficar disponível no relógio `worldTime`.

| Classe e ID | Q | E | R | F |
|---|---|---|---|---|
| Knight · `glad` | Corte em arco | Grito de desafio | Carga de escudo | Redemoinho de aço |
| Centurião · `cent` | Golpe de escudo | Grito de desafio | Muralha | Marcha da legião |
| Arqueiro · `arch` | Flecha caçadora (salta para outro alvo quando mata) | Marca do caçador (o básico também acerta o marcado) | Tiro em arco | Chuva de flechas |
| Anão Guerreiro · `dwarf` | Martelo da forja | Pedregulho | Fornalha | Erupção |
| Samurai · `sam` | Iaijutsu duplo | Corrida veloz | Ruptura da terra | Lua partida |
| Arcanista · `mage` | Dardo arcano | Parada no tempo | Chuva arcana | Poço de gravidade |
| Pyromancer · `pyro` | Cometa | Passo de brasas | Sopro do dragão | Chuva de meteoros |
| Viking · `viking` | Runa do Trovão | Frenesi | Machado arremessado | Fúria do Berserker, passiva |
| Clériga · `clerig` | Lança de luz | Prece de cura | Solo sagrado | Milagre da aurora |
| Monge · `monk` | Onda de Chi | Passo do Vento | Tremor do Templo | Mil Estocadas |

### Onde o golpe acontece

| Classe | Custo, recarga e comportamento real | Pontos de atenção |
|---|---|---|
| `glad` e `cent` | [arts.js](arts.js) → `cast(k)`, `front`, `shout`, `guard`, `area` | O E usa o mesmo objeto `taunt` nas duas classes. A comparação `s===taunt` também seleciona o efeito. |
| `arch` | [arts.js](arts.js) → `cast(k)` → ramo `id==='arch'` | O corpo é o arqueiro aprovado (pacote "Rupterya · Arqueiro", lineless; fora do Git): `python3 -I arte/arqueiro/acoes.py <pasta do pacote>` gera [sprites-arch.js](sprites-arch.js) em quadros de 112×96 com o pé em (56, 84), na escala 1 (cada pixel da arte é um pixel do jogo; 44 px de altura). Idle (42 quadros, 12,5/s; a única animação dos olhos é a piscada), Run → `walk` e `salto` (16,7/s), Shoot_Cast → `attack` e `alto` (23 quadros com as durações do pacote em `marcos`; a flecha sai aos 960 de 1.360 ms). No disparo o script separa as pernas (abaixo da virilha, ligadas ao chão) do tronco: o pé da frente avança 1 px e o corpo agacha até 2 px ao puxar a corda e recua ao soltar (`DESCE`, `RECUA`, `FRENTE`); a ponta da flecha acompanha o tronco. Dano e Morte são feitos no script a partir do quadro parado. `fps` e `marcos` da folha são lidos pelo desenho dos heróis em [game.js](game.js). A flecha solta é a `Arrow.png` do pacote (`archArco.flecha`; a F usa a mesma). Os roteiros antigos (`pixellab.py`, `exporta.py`, `elfo.py`, `anima.py`) ficaram só como histórico. O F usa a pose `alto` e o E a pose `salto`; em outros jogadores a pose vem do gesto em [world-online.js](world-online.js). Toda flecha nasce na ponta do arco e no quadro em que a corda solta: `archArco` (medido por `exporta.py` na própria arte) e [pvfx-fx.js](pvfx-fx.js) → `arch.boca`, `arch.solta`, `arch.pinta`. O básico usa `projectile` em [game.js](game.js); Q, R e F esperam a soltura em `cast`; o efeito do Q e do R é recortado atrás do arco (`corte` em [class-fx.js](class-fx.js)). `need` valida alcance. `fan`, `r`, `along`, `side` e `seen` controlam cone, distância e repetição de acerto. O F usa três chamadas agendadas por `later`. |
| `dwarf` | [arts.js](arts.js) → `cast`, `splitEarth`, `earthSight`, `bastion`, `cleave` | Confira o chão em `earthFloor` e as poses em [game.js](game.js) → `dwarf`, `RPFull.play`. |
| `sam` | Q/E/R em [game.js](game.js) → `samCast`, `samCells`, `samHitCells`, `updateSam`. F em [arts.js](arts.js) → `cast` | `samCast` define os próprios objetos `cost` e `cool`. Confira `samLock`, deslocamento e eventos atrasados. |
| `mage` e `pyro` | Ficha em [arts.js](arts.js) → `book`. Execução em [magos-fx.js](magos-fx.js) → `RULES`, `cast`, `show`, `tick` | Os números ficam em `RULES` e o texto em `book`. Mudou dano? Atualize [servidor/habilidades.json](servidor/habilidades.json), rode `npm run catalogo` e aplique no banco. Teste: `servidor/teste/magos.cjs`. |
| `viking` | [viking-fx.js](viking-fx.js) → `KIT`, `vikingSkill`, `throwAxe`, `tickAxes`, `startFury`, `bleed` | A passiva depende da vida e do tempo de recarga. Verifique também `remoteCast` e `lateInstall`. |
| `clerig` | Ficha em [arts.js](arts.js) → `book.clerig`. Execução em [clerig-fx.js](clerig-fx.js) → `RULES`, `cast`, `show`, `receive`, `tick` | Os números ficam em `RULES` e o texto em `book`. A cura de aliados parte do gesto recebido em [world-online.js](world-online.js) → `poseAction`. Cada cliente cura só o próprio personagem. Desenhos em [pvfx-fx.js](pvfx-fx.js) → `RPArte.clerig`, sprites em [sprites-clerig.js](sprites-clerig.js). O servidor precisa de [clerig.sql](servidor/clerig.sql). |

### Exemplo completo · mudar a Chuva de flechas

1. Em [arts.js](arts.js), procure `Chuva de flechas` em `book.arch.f`. Aqui ficam os 45 de mana, 23 segundos de recarga e o texto de três salvas.
2. No mesmo arquivo, abra `cast(k)`, procure `id==='arch'` e depois `k==='f'`. A linha com `later(.45+j*.36` aplica o multiplicador `1.2` por salva em raio 2. Para fazer cada salva causar 130%, altere o multiplicador para `1.3` e o resumo em `book` para 130%. O laço de nove flechas desenha os projéteis. A quantidade de salvas vem do laço de três iterações.
3. Se a cadência mudar, sincronize o marcador `fx('seal', …)`, os atrasos de `fx('arrow', …)` e [audio.js](audio.js) → `cues.arch.f`. Confirme o ícone `rain` em [ability-ui.js](ability-ui.js) → `glyph`.
4. Teste a 7 e 8 SQMs, com parede, mana insuficiente, recarga em andamento e mais de um alvo. Confira o texto no lobby e na barra. Em uma sessão de teste online, verifique a confirmação de morte e a recompensa apenas uma vez.

Mago (dez/2026): ataque básico com o Arcane orb projectile do site (`arc-orbe`, carga e estouro), Q com o Arcane bolt flight (`arc-dardo`, o dano sai quando o dardo chega), E com o Time stop (`arc-relogio`, no lugar do Passo astral: o relógio se forma em volta do mago, quebra em 0,66 s e atordoa por 4 s todos em até 4 SQMs, sem dano; em magos-fx.js → `atordoar`), R com a Arcane rain (`arc-chuva`) e F com o Gravity well (`arc-poco`), que já puxa os monstros para o meio. As folhas vieram do carrinho do site e ficam em [arte/pvfx-extra](arte/pvfx-extra/LEIA.md).

Os efeitos de todas as classes, menos o Samurai, usam a arte do [PVFX Foundry](https://pvfx.deimos.studio), CC0. A escolha das folhas, os cortes de quadros e as cores ficam em [arte/pvfx.py](arte/pvfx.py): baixe o pacote 1.0.0, edite a lista `L` e rode `python3 -I arte/pvfx.py /pasta/do/pacote`, que regrava `pvfx-art.js`. O que só existe no site e não veio no pacote 1.0.0 fica em [arte/pvfx-extra](arte/pvfx-extra/LEIA.md), no mesmo formato de pasta; o script procura lá primeiro (hoje: `impacts/death-poof`). Onde, quando e para que lado cada folha toca fica em [pvfx-fx.js](pvfx-fx.js) → `RPArte`. Regras da casa: todo efeito vira para o lado do ataque, cada classe com as suas folhas e o mínimo de círculo no chão. O Samurai mantém os dele, que são da mesma coleção. O som fica em `cues` de [audio.js](audio.js).

Party: o status (`rp_pixel_party`, a cada 0,5 s em party) traz de cada membro posição, vida e mana em % e o alvo ([servidor/grupo.sql](servidor/grupo.sql); cada um envia o próprio alvo). [party-ui.js](party-ui.js) (incluído por world-online.js) desenha o painel com os retratos e os amigos no mapa (M), mesmo fora da tela. `RPWorld.grupo()`, `lider()` e `souLider()` expõem isso. No auto farm ([hunt.js](hunt.js) → `seguirLider`), quem não é líder anda até o líder e ataca o mesmo monstro. Nome e barra de vida da party ficam em azul. Dois cliques num jogador abrem o menu de party (convidar, remover, sair) e o quadrado de seleção é verde ([world-online.js](world-online.js) → `peerMenuOpen`). Hunts: cada uma tem no máximo três tipos de monstro, definidos pelo `k` dos spawns em `map-*.json` e pelos níveis em `FRONTIERS` e nos residentes de [game.js](game.js) (o último número do residente é o nível próprio). Faixas: Olimpo 8–16, Estige 14–26, Céu 28–38, Muralhas 38–47, Hades 49–65. Os Arredores têm só Lanceiro, Amazon e Berserker; o Bosque Mágico (1–3) tem Lizardman e Kobold; o Estige e o Hades têm uma segunda hunt na metade sul (Orc Xamã e Bruxa; os três demônios). O Goblin e as variações do Lobisomem saíram ([servidor/reorganiza.sql](servidor/reorganiza.sql)). Depois de mexer, rode `npm run catalogo`; [servidor/hunts.sql](servidor/hunts.sql) leva a troca para o banco. A calça (`legs`) voltou a ser um espaço de equipamento ([armory.js](armory.js) → `positions`). Magias por nível: Q no 1, E no 5, R no 15 e F no 20 ([niveis.js](niveis.js), incluído por ability-ui.js, trava a tecla e mostra o nível no botão; [servidor/niveis.sql](servidor/niveis.sql) recusa o uso no servidor). Área segura: só a cidade. Perto dos portais não há imunidade por posição; quem chega por um portal fica imune por 5 s ou até atacar ([game.js](game.js) → `sheltered`, `nearGate`, `p.immune`). O PvP perto dos portais ainda segue `olimpo_safe` no servidor. O minimapa ([minimapa.js](minimapa.js), incluído por world-online.js) pinta a área uma vez por mapa e mostra só o jogador e os amigos da party. O contorno dos elites é feito na placa de vídeo ([elites.js](elites.js) → `contorno`), sem ler pixels.

Os 50 ícones de combate em [icones-art.js](icones-art.js) ocupam células de 34 × 34 px. As dez classes, incluindo Centurião e Samurai, têm desenhos individuais para ATK, Q, E, R e F. [arte/habilidades.cjs](arte/habilidades.cjs) pinta os desenhos originais em pixels inteiros. Mage e Warrior de Batareya serviram de referências visuais. O jogo usa a mesma folha no guia, no altar e no combate com RPArte.tecla(classe, tecla) em 2×. Execute node arte/habilidades.cjs com sharp disponível apenas na máquina de arte. O gerador preserva a posição e a arte das poções de H, da loja e da mochila. Se precisar regravar as poções com [arte/icones.py](arte/icones.py), passe a folha JS resultante como argumento de arte/habilidades.cjs antes de publicar.

Hunts iniciais e elementos: as ratazanas (`w_rat`, `w_rat_gigante`) são desenhadas por código em [arte/bichos](arte/bichos) (`python3 exporta.py` gera [sprites-bichos.js](sprites-bichos.js)); os slimes (`w_slime` verde, `w_slime_azul` azul) vêm do pacote Craftpix “Free Slime Sprite Sheets” (`python3 -I arte/bichos/slimes.py <pasta do pacote>` grava `slimes.json`, que o exportador junta; o pacote fica fora do Git). Faixas das hunts do começo: Galerias do Esgoto 1–10, Bosque de Sylvaren 10–20 e Átrio do Sol 30–50 (`NIVEL_HUNT` em game.js, mesma curva de `register`) e têm ficha em [game.js](game.js) → `MOB_TYPES` e [rpg-system.js](rpg-system.js) → `data.mobs`. As hunts ficam em mapas livres, com nome e faixa em `HUNTS_LIVRES` (game.js): Cemitério das Ratazanas (`map-legacy.json`, 1–10) e Ruínas dos Slimes (`map-olympus.json`, 10–25). Cada mapa livre tem a sua faixa de vagas (12000 + 200 por mapa). A resistência vai de −100 (dano dobrado) a 100 (imune); `reflete` devolve o dano ao jogador (morto-vivo: imune a sombrio e reflete 300%). Pyromancer bate com fogo e Clériga com sagrado. Monstro abaixo do nível 10 não vira elite. Arqueiro: as três habilidades ficam em [arts.js](arts.js) → `cast`, ramo `id==='arch'` (Q Flecha caçadora salta para o inimigo mais próximo quando o golpe zera a vida do alvo, até cinco saltos; E Marca do caçador: marca o vizinho do alvo por 8 s e o tiro básico também vai nele, o que fica em [game.js](game.js) onde o tiro básico nasce; R Tiro em arco) e a força de cada uma em [servidor/habilidades.json](servidor/habilidades.json); no banco, [servidor/arqueiro.sql](servidor/arqueiro.sql). No servidor: [servidor/elementos.sql](servidor/elementos.sql) (regras) e depois [servidor/hunts-iniciais.sql](servidor/hunts-iniciais.sql) (fichas, áreas e vagas; move as vagas do Bosque de 10000 para 13000). Em instalação nova basta o catálogo (`npm run catalogo`).

Forja: regras em `FORJA` ([armory.js](armory.js)): dez graus, +4% do atributo principal por grau, custo (10 + 10 × nível) × grau² × (1 + raridade/2), 1/2/3 Ferros Rituais por faixa e chance de falha do +5 em diante. O servidor tem as mesmas contas em `forjar` ([servidor/autoridade.sql](servidor/autoridade.sql)) e os graus são gerados no catálogo. Em produção: [servidor/forja.sql](servidor/forja.sql). Menu DEV: os botões de nível chamam `dev_nivel`, aceito só para a conta do dono ([servidor/dev-nivel.sql](servidor/dev-nivel.sql)).

Encantamento temporário: regras em `ENCANTO` ([armory.js](armory.js)): 4 horas, 10 espólios da hunt do elemento e 100 + 30 × nível da peça em ouro; arma +10% do golpe como o elemento, escudo, capacete, armadura e calça +5% de proteção. Fica em `encantos` no personagem (por espaço, com a hora em que vence). O servidor cobra e grava em `encantar` e soma o da arma na ficha (`encanto_da_arma`); a proteção é aplicada no jogo, em `recalc` ([rpg-system.js](rpg-system.js)). Botão Encantar na aba Forja. Em produção: [servidor/encantamento.sql](servidor/encantamento.sql).

Jóias: tabelas em [joias.json](joias.json) (no servidor, `cat_config` chave `joias`, gerada por `npm run catalogo`); o cliente é [joias.js](joias.js) (`RPJoias`, incluído em [armory.js](armory.js)). Toda peça vestível que cai (hunt, Eco, chefe, espólio) sorteia 0 a 3 encaixes pela raridade (`rp_pixel_private.guardar` em `premiar`); com encaixe, ganha marca (`starKeys`, a mesma da Poeira) e uma linha em `c.joias = {marca: {s, p}}`. Tamanhos (`tiers`): Pequena, Média, Grande e Perfeita (+7%). Jóia cai de monstro do nível `nivelMin` (50) para cima, nas hunts e nos Ecos (`joia_sorteio(área, taxa, nível, especial)`, [servidor/joias-drop.sql](servidor/joias-drop.sql)): a cada 100 abates, Pequena 5%, Média 2% e Grande 0,5% (`chancePor100`, aplicada como chance ÷ 100 por abate); a Grande só de Elite ou Eco (`grandeSoEliteEco`). Tipo pela região (`regioes`/`areas`) mais Crítico, Velocidade e Roubo de Vida até a Média em qualquer hunt. Fusão no Ferreiro (`fundir_joia`, [servidor/joias-fusao.sql](servidor/joias-fusao.sql)): `fusao` (4) iguais do mesmo tipo e tamanho viram uma do tamanho seguinte, custo em `fundir`; a Perfeita só sai assim. Botão **Fundir** na jóia (inventário) e na janela do Ferreiro. Arma e secundária levam jóias de ataque; capacete, armadura, calça, luvas, botas, anel e colar, de defesa. `fazer_ficha` = `ficha_base` + `com_joias` (físico em `forca`, impacto no `poder`, elementos, crítico, `ritmo`, `roubo`, `resist`); o dano recebido continua no cliente com teto de resistência `resMax` (75%). Ferreiro: botão **Jóias** na peça (inventário) → operações `encaixar`/`tirar_joia` (só na vila, custo em `encaixar`/`remover`, ouro no livro-razão). Peça com jóia não vende nem vai fora (`tem_joias`); a venda de espólio não leva jóias; o Mercado guarda as jóias no anúncio (`mercado.joias`) e devolve com a peça. Migração: [servidor/joias.sql](servidor/joias.sql).

Contorno dos heróis: o Monge, o Viking e o Arqueiro vêm de pacotes sem contorno; [arte/contorno.py](arte/contorno.py) põe 1 px escuro (a cor vizinha a 22%) em volta de cada quadro. O Monge (`arte/monge/exporta.py`) e o Arqueiro (`arte/arqueiro/acoes.py`) já aplicam ao exportar; o Viking foi feito na folha pronta (`python3 -I arte/contorno.py sprites-kits.js kits viking`). O kit fica marcado com `contorno`.

Movimento dos heróis: todos andam a 105 px/s (`VELOCIDADE_HEROI` em [game.js](game.js), logo depois das classes); só o bônus de movimento do equipamento muda isso.

Clériga e Sacerdote (pacote Craftpix "Priest Pixel Art Character Sprite Sheets"; o pacote fica fora do Git): `python3 -I arte/craftpix/sacerdotes.py <pasta do pacote>` gera [sprites-clerig.js](sprites-clerig.js) (Priests_3, 40 px de altura; Dano e Morte feitos do quadro parado) e [sprites-sacerdote.js](sprites-sacerdote.js) (Priests_2). A luz da Clériga sai da mão: `STAFF` em [clerig-fx.js](clerig-fx.js) e `ARMA.clerig` em [pvfx-fx.js](pvfx-fx.js) (21 px à frente, 31 acima do pé).

Sacerdote da praça (`sacerdote`, `SACERDOTE`, `rondaSacerdote`, `abrirBencao` em [game.js](game.js)): dá a volta na fonte por casas livres, com a posição tirada do relógio; para enquanto conversa. Um clique nele abre a bênção: 20 de ouro por nível (`abencoar`, só na vila) e a próxima morte não tira XP ([servidor/bencao.sql](servidor/bencao.sql) → `custo_morte`). A bênção saiu da Casa de Caça.

Mercado entre jogadores: botão Mercado na Casa de Caça; a janela é o objeto `Mercado` em [game.js](game.js) (abas Comprar, Vender e Meus anúncios). No servidor, tabela `mercado` e as operações `mercado_listar`, `mercado_anunciar` (taxa de 2%), `mercado_comprar`, `mercado_cancelar` e `mercado_receber` em `jogo_command`; só na vila, até 20 anúncios por conta, e o anúncio vendido ou cancelado fica como histórico. Em produção: [servidor/mercado.sql](servidor/mercado.sql). Morte e bênção: `renascer` e `abencoar` ([servidor/morte.sql](servidor/morte.sql)).

Espólio por monstro: a tabela `ESPOLIO` em [armory.js](armory.js) (`Armory.espolio`) lista, por monstro, cada item e a chance por abate: comum 30%, incomum 2–8% e um raro de 1 em 300 por hunt. O servidor usa a mesma tabela (`cat_espolio`, gerada por `npm run catalogo`) em `premiar`; com a mochila cheia o espólio vira ouro. A Casa de Caça mostra o espólio e o raro de cada monstro. Os ícones dos raros vêm de `python3 arte/itens/espolios.py`; os comuns usam o desenho de um material parecido (`sheet`). Em produção: [servidor/espolio.sql](servidor/espolio.sql).

Itens secundários (aljavas, grimórios, orbes): entradas em [armory.js](armory.js) com `slot:'offhand'` e `hands:-1`, que é o que deixa usar junto de arma de duas mãos (no servidor, `maos = −1` em `motivo`). Os ícones são desenhados por `python3 arte/itens/secundarios.py` e colados na folha de itens, que está embutida em armory.js e armory.css (as duas cópias têm de ser iguais); a casa de cada ícone fica em `sheet`. No banco: [servidor/secundarios.sql](servidor/secundarios.sql).

XP por nível: curva do Tibia, 50·n² − 150·n + 200 para passar do nível n ao seguinte. Fica em [game.js](game.js) → `needXP` e, no servidor, em `proximo_nivel` ([servidor/autoridade.sql](servidor/autoridade.sql); em produção, [servidor/xp-tibia.sql](servidor/xp-tibia.sql)). Os dois têm de ser iguais.

Elementos e proteções: a tabela logo depois de `Object.assign(window.rupteryaRPG.monsterTypes,definitions)` em [game.js](game.js) diz, por monstro, de que é feito o golpe (`ataque`, em %) e as resistências; [rpg-system.js](rpg-system.js) → `damagePlayer` divide o golpe por elemento e aplica defesa e proteção de quem apanha. A proteção dos equipamentos é `stats.resist` nas peças de [armory.js](armory.js) (conjunto = elemento do tema e metade de fraqueza ao oposto: fogo×gelo, sagrado×sombrio, veneno×arcano). A Casa de Caça mostra, em cada monstro, com o que ele bate e a que é fraco. No banco: [servidor/protecoes.sql](servidor/protecoes.sql). `node ferramentas/balanco.cjs` mostra quanto o golpe tira com e sem a proteção certa.

Faixas de nível e vida dos monstros: os níveis ficam em [game.js](game.js) (`FRONTIERS`, a lista de moradores logo abaixo de `register` e `MOB_TYPES`), em [rpg-system.js](rpg-system.js) → `data.mobs` e nos rótulos de [world-data.json](world-data.json). Bosque e Arredores 1–15, Olimpo 15–35, Estige 35–60, Céu 60–90, Muralhas Vivas 90–130, Hades 130–180. A vida de um monstro comum vem de `vidaBase(n)` (game.js): curva antiga até o nível 20 e +22 por nível depois. Chefes de sala: níveis 150 a 200 e vida 25 vezes a de um comum; a sala lê a vida do catálogo ([servidor/faixas.sql](servidor/faixas.sql)). Para medir o efeito de qualquer mudança, rode `node ferramentas/balanco.cjs`: mostra, por monstro, em quantos segundos cada classe mata (personagem do nível do monstro com o melhor equipamento comum) e quanto da vida um golpe do monstro tira.

Poções: ficam nos espaços **1** e **2** da HUD ([hud-rpg.js](hud-rpg.js); no celular, dois botões no canto das habilidades, posicionados em [moba.css](moba.css)). Três tamanhos de cada: vida pequena = contador `pots` (65, op `pocao`, tecla H); vida média (220, nv 30) e grande (500, nv 70); mana pequena `pocao-de-mana` (45), média (150, nv 30) e grande (350, nv 70), todas na mochila (op `usar`; o servidor confere o nível e devolve a mana). Ícones de média e grande remodelados das próprias poções por [arte/itens/pocoes.py](arte/itens/pocoes.py) (folha, linha 17, colunas 7 a 10). `POCOES`, `escolhePocao`, `potion(id)`, `bolsaPocao(id)` e `manaPotion(id)` em [game.js](game.js); 1 s entre doses do mesmo tipo (`p.pocaoAte`, conferido em `rupteryaRPG.change('use')`). O Alquimista vende de 1 em 1 ou de 10 em 10 (op `comprar` com `quantas`, até 100; consumível pede nível).
- Farm manager (tecla Y, janela `#rp-estilo` em [hunt.js](hunt.js)): estilo de caça, alvo do bot (Mais perto, Menos vida ou Mais vida: `ALVOS`, `ordem`; vale quando ele escolhe um alvo novo, o atual fica até morrer) e, para vida e mana, a % que faz beber (0 desliga; padrão 40% e 20%) e o tamanho (Auto = a maior que o nível deixa). Guardado por classe em `rp-estilo-caca-v1`; `RPFarm.pocao(tipo)` passa a escolha para a tecla H.
- Jogar fora: botão vermelho no detalhe do item da mochila ([armory.js](armory.js) → `jogarFora`, pede um segundo toque). Op `descartar` no servidor: em qualquer lugar, sem ouro; peça sai uma, lote sai até `quantas` (no máximo 100).
- Custo de mana: o do livro (`book`) mais uma parte da mana máxima, Q 2%, E 3%, R 4%, F 5% (`custoMana` em [arts.js](arts.js); no servidor, `registrar_usos`). Migração: [servidor/pocoes-e-mana.sql](servidor/pocoes-e-mana.sql).
- Pontos de habilidade (ideia do Ragnarok): 1 a cada 5 níveis; Q, E, R e F vão do grau 1 ao 10 (E, R e F só depois de liberadas, nível 5, 15 e 20). Guardados no personagem em `graus`; op `aprender` e `refazer_graus` (na vila, 1ª grátis, depois 100 de ouro por nível) em [servidor/graus.sql](servidor/graus.sql). Cada grau soma 6% ao que a habilidade faz: dano (`baseDamage` em [rpg-system.js](rpg-system.js) multiplica por `RPGrau.fator()`), cura (heal da Clériga, fornalha do Anão) ou duração (`guard`, Runa e Frenesi do Viking). `habAtual` em [arts.js](arts.js) guarda a tecla da habilidade em andamento; os agendadores `later` (arts, Clériga, magos) a levam para o golpe atrasado. O servidor aumenta o teto de força da habilidade na mesma proporção (`registrar_usos`). Na barra ([ability-ui.js](ability-ui.js)): grau no canto do botão, "+" dourado quando há ponto livre, Ctrl+Q/E/R/F sobe o grau; o botão Refazer pontos fica na Casa de Caça.
- XP pela diferença de nível (só na caça, `xp_por_nivel` em [servidor/graus.sql](servidor/graus.sql)): monstro acima do herói dá +2% por nível (até +20%); até 10 níveis abaixo, 100%; de 11 a 30 abaixo, cai 3,5% por nível (até 30%); mais de 30 abaixo, 10%. Ouro, itens, Ecos e salas de chefe não mudam.

### Do comando à recompensa

- **Entrada e interface** · [game.js](game.js) contém `createSkills`, `attack`, `potion`, `skill`, `update`, `render` e `loop`. [ability-ui.js](ability-ui.js) usa `entry`, `glyph`, `describe`, `sync` e `lobby`. Espaço executa o ataque básico e H usa poção. Confira o botão F, o teclado e o toque separadamente.
- **Dano** · [arts.js](arts.js) calcula `area` e chama `hit`. [rpg-system.js](rpg-system.js) redefine `baseDamage`, `damageMob` e `damagePlayer`. `getStats` soma progressão e equipamentos. `calculateDamage` aplica defesas e resistências. Procure a função original e todas as atribuições posteriores ao mesmo nome.
- **Online** · [world-online.js](world-online.js) → `registerHit` agrega acertos pelo índice e pela geração da criatura. A previsão local mantém pelo menos 1 HP. `worldState` recebe a confirmação do servidor e processa `shares`, `rpClaim`, coleta e estatísticas. PvP tem a operação `hit` e regras próprias no servidor.
- **Outros jogadores** · `poseAction` em [world-online.js](world-online.js), `RPFull.notePeer` e `RPFull.remote` em [game.js](game.js), `remote` em [arts.js](arts.js). Reproduza o gesto remoto sem contabilizar outro acerto. O F de `mage`, `pyro` e `viking` não passa por `skill`: `noteF` observa a recarga e envia o gesto.
- **Auto farm** · [hunt.js](hunt.js) → `farmOn`, `estilo`, `cacar`, `bater`, `usarHabilidades`, `pensar`. O jogador escolhe Kite ou Parado (quem bate de longe) e Fechar box ou Um por vez (corpo a corpo), com a quantidade a juntar. A escolha fica no navegador, por classe.
- **Movimento de caça** · [tatica.js](tatica.js) decide para onde o bot e os monstros andam. Não desenha nem altera o jogo, para poder rodar num servidor. `MANTEM` lista quem mantém distância, `FOGE` quem foge com pouca vida, `VISAO` e `CASA` a percepção e a perseguição. `CASA` não pode passar de 10 SQMs, limite de `world_command`. Os monstros aplicam isso em [arts.js](arts.js) → `npc`, `mover`. Teste: `test-tatica.cjs`.
- **Seleção** · [battle.js](battle.js) → `nearby`, `options`, `choose`, `next`. Teste a seleção manual e o cancelamento da caça automática.

<a id="mapas"></a>
## 2. Mundo, cidade e editor

O jogo usa pixel art 2D top-down, sem chibi. Cada piso tem **64 × 48 casas de 32 × 32 pixels**. O eixo X vai de 0 a 63, Y de 0 a 47. Em `ground`, a posição é `y * 64 + x`. Cada linha de dados do arquivo corresponde a uma linha do mapa. Os objetos usam `k`, `x`, `y` e, quando necessário, `flip` ou `link`.

[world-data.json](world-data.json) define a ordem e as referências de combate dos sete primeiros pisos, além de `homes`. [olymp.js](olymp.js) cria `OL`. O editor fornece os layouts e [game.js](game.js) → `syncMaps(levels)` dentro de `Frontier` combina a ordem, colisões, saídas, lojas e spawns. O ponto de entrada público para reaplicar edições é `Frontier.refreshMaps`.

| ID inicial | Chave | Layout ou gerador | Conteúdo e conexões | Spawns em jogo |
|---|---|---|---|---:|
| 0 | `inicial` | [map-inicial.json](map-inicial.json) + [cidade-nova.js](cidade-nova.js) | Praça da Fonte (cidade nova), lojas, casas, saída sul e poço oeste para o Esgoto | 0 |
| 1 | `arredores` | [map-arredores.json](map-arredores.json) | Estrada dos Arcos, lobos, orcs e volta ao norte | 40 |
| 2 | `olimpo` | [map-olimpo.json](map-olimpo.json) | Olimpo atual, sobe ao Céu e desce ao Estige | 36 |
| 3 | `ceu` | [map-ceu.json](map-ceu.json) + [ceus.js](ceus.js) | Jardins do Éter e atalho ao Ninho da Aurora | 19 |
| 4 | `estige` | [map-estige.json](map-estige.json) + [submundo.js](submundo.js) | Z −1, entre Olimpo e Muralhas | 33 |
| 5 | `muralhas` | [map-muralhas.json](map-muralhas.json) + [submundo.js](submundo.js) | Z −2, olhos, górgonas e passagem para Hades | 36 |
| 6 | `hades` | [map-hades.json](map-hades.json) + [submundo.js](submundo.js) | Z −3, infernais e Poço das Mil Pupilas | 35 |
| 7 | `olympus` | [map-olympus.json](map-olympus.json) | Olimpo anterior, com atalhos internos | 0 |
| 8 | `v2` | [editor.js](editor.js) → `baseScene` | Cemitério 2.0, estrada sul, acesso à catacumba | 0 |
| 9 | `ossuary` | [editor.js](editor.js) → `ossuary` | Ossuário das Brumas | 0 |
| 10 | `camp` | [map-camp.json](map-camp.json) | Grandes Estepes Orc, ligação ao Ossuário | 0 |
| 11 | `legacy` | [map-legacy.json](map-legacy.json) | Cemitério original | 0 |
| 12 | `plain` | [editor.js](editor.js) → `blank` | Mapa livre | 0 |
| 14 | `esgotos` | [map-esgotos.json](map-esgotos.json) + [esgotos.js](esgotos.js) | Galerias do Esgoto (Z −1): ratazanas, ratazanas gigantes e slimes; entrada pelo poço oeste da cidade (12,27), chegada na ponte (32,17), saída em (23,17) | 36 |
| 15 | `harpias` | [map-harpias.json](map-harpias.json) + [ceus.js](ceus.js) | Campos das Harpias (Z +2, 90–110): harpias, centauros, sátiros e grifos dos Céus; entrada pelo portal dourado dos Jardins (54,22) e pelo portal verde do Altheon (35,22) | 38 |
| 16 | `coroa` | [map-coroa.json](map-coroa.json) + [ceus.js](ceus.js) | Coroa da Aurora (Z +3, 110–130): grifos, gárgulas e harpias; portal do centro ao Trono Solar (32,13), onde fica o Grifo Solar | 38 |
| 17 | `atrio` | [map-atrio.json](map-atrio.json) + [ruinas.js](ruinas.js) | Ruínas de Cnossos, andar I · Átrio do Sol (1–15): Lanceiro, Amazona, Berserker e Sátiro Arqueiro | 14 |
| 18 | `estatuas` | [map-estatuas.json](map-estatuas.json) + [ruinas.js](ruinas.js) | Andar II · Pátio das Estátuas (15–22): centauros, ciclopes e minotauros jovens | 22 |
| 19 | `templo` | [map-templo.json](map-templo.json) + [ruinas.js](ruinas.js) | Andar III · Templo Partido (22–29) | 32 |
| 20 | `labirinto` | [map-labirinto.json](map-labirinto.json) + [ruinas.js](ruinas.js) | Andar IV · Labirinto de Astério (29–35), com Astério na arena | 42 |

Os layouts conservam os 233 índices de referência e o marcador do Ossuário. `syncMaps` exclui as 35 posições de chefes e mantém os índices dos 199 inimigos comuns. O editor pode acrescentar pisos e alterar grupos. [editor-realms.json](editor-realms.json) controla nomes, zonas, alturas, rotas e efeitos dos cinco reinos. O Z exibido ao jogador difere do índice numérico usado pela rede.

### Encontros e recompensas

- Cada personagem controla os Ecos pelo Analisador ou em **Chefes → Ecos da hunt**. Do nível 150 ao 400 a opção começa desligada. A partir do 401 o sorteio fica ativo. Cada minuto em combate em uma hunt dá 1% de chance em PvE e até 1,5% em PvP. Os seis resultados são equiprováveis. Entrar em outro mapa ou mudar a opção encerra o encontro atual.
- `ecos.js` mantém o progresso e a preferência em `world-profile.js`. As variantes são pessoais, usam escala 0,84 e têm um catálogo de itens independente. `eco-itens.js` calcula um quarto dos atributos, inclusive bônus elementais. `rpg-system.js` separa os saques e dispara `Brilho` quando uma peça épica, lendária ou mítica entra na mochila.
- Chefes originais têm salas temporárias com acesso pelo botão **Chefes**. Cada participante escolhe o mesmo chefe e **Com a party**. A operação `sala` de `rp_jogo` usa a sessão ativa, serializa os golpes por sala e registra 24 horas de espera por personagem e chefe após a vitória. A fórmula de vida em `Ecos.balance` e os valores de entrada em `servidor/salas.sql` devem permanecer sincronizados.
- **Salas para 5 jogadores, horários e recompensa por ajuda** · [salas.json](salas.json) (no servidor, `cat_config` chave `salas`, gerada por `npm run catalogo`; migração [servidor/salas-horarios.sql](servidor/salas-horarios.sql)). A sala nasce com a vida do catálogo ×5 (`vidaX`, em `boss_room_command` `enter`, que devolve `max`); no cliente o chefe da sala tem vida ×5 e dano ×1,25 (`danoX`). Os Ecos não mudam. Party de até 5 (`party_command`).
  - Horário: `sala_janela(t)` diz se está aberta e quanto falta (`abre_em`/`fecha_em`). Abre às 12h, 18h e 21h de Brasília por 1 hora; fora disso `enter` devolve `fechada` (luta já começada termina). `status` e `ajuda_lista` trazem a `janela`; o painel mostra a contagem e trava os botões. `sempre: true` abre o dia todo (testes).
  - Recompensa por ajuda: `ajuda_pedir` (chefe e ouro, 100 a 5.000.000; um pedido aberto por personagem), `ajuda_cancelar` e `ajuda_lista` em `rp_jogo`. O ouro sai na hora e fica em `boss_ajuda`. O golpe que vence chama `pagar_ajuda`: divide entre os outros vencedores e a sobra volta para o dono; sem ajudante, volta inteiro. Prazo de 3 h: volta no `sync` do dono. O ouro de outra conta entra por `ouro_pendente`, aplicado no `sync` do próprio dono (resposta `creditos`, aviso em `progress` de [world-online.js](world-online.js)). Tudo fica no `livro_razao` (`ajuda_pedir`, `ajuda_cancelar`, `ajuda_paga`, `ajuda_recebida`, `ajuda_devolvida`).
- Para conferir a separação das tabelas de loot e os limites dos níveis, rode `node test-ecos.cjs`. O roteiro em `test-entrada.cjs` continua cobrindo o login.

### Recompensas por hunt e PvP

A Casa de Caça mostra a faixa indicada pelo mapa e os multiplicadores finais do modo escolhido. [regras-hunt.js](regras-hunt.js) aplica o perfil da região e calcula o ouro pelo nível da criatura e pela faixa inicial do mapa. Uma criatura comum parte de 2 + 0,44 × seu nível + 0,23 × (nível inicial da área − 1) moedas. O sorteio varia a base em até 20% para cima ou para baixo. As salas de chefes usam a própria tabela.

| Região | Níveis | Perfil | XP base | Ouro base |
|---|---|---|---:|---:|
| Arredores | 1–8 | Equilibrada | ×1 | ×1 |
| Olimpo | 10–38 | XP | ×1,25 | ×0,85 |
| Estige | 14–26 | Ouro | ×0,85 | ×1,3 |
| Muralhas Vivas | 26–47 | XP | ×1,25 | ×0,85 |
| Céu | 29–38 | Equilibrada | ×1 | ×1 |
| Hades | 49–65 | Ouro | ×0,85 | ×1,3 |

- PvE é o modo inicial. No nível 50, o jogador pode ativar o PvP na Casa de Caça ou na janela Online. Fora de áreas protegidas, recebe 1,2× ouro, 1,5× XP e 1,5× nas chances de itens sorteados. O analisador calcula a XP RAW antes do bônus de PvP e da série. A quantidade de Poeira garantida por elite continua fixa.
- O sorteio dos Ecos considera os segundos em combate com PvP ativo fora das áreas seguras. Um minuto inteiro eleva a chance de 1% para 1,5%. O troféu e a parte rara ganham chance extra e o vestígio fica com a probabilidade restante. Equipamentos usam rolagens independentes.
- [servidor/hunt-pvp.sql](servidor/hunt-pvp.sql) amplia a versão de `world_command` ativa na instalação. A migração verifica a revisão antes de alterar a função. A tupla de cada recompensa agora termina com o direito ao bônus individual no instante da derrota da criatura. Os índices usados pela migração de Poeira permanecem iguais.
- Jogadores em PvP podem atacar outros em PvP fora da própria party. O modo **Se proteger** revida uma vez contra o último agressor ao alcance, por até cinco segundos após o golpe. O servidor valida alvo, distâncias, recarga, grupo e zonas seguras. Um revide automático não inicia uma sequência de revides. O personagem derrotado conserva os itens.
- A troca de modo respeita os dez segundos de bloqueio após atacar ou receber dano de jogador e três segundos entre mudanças. Em caso de morte no PvP, o renascimento retorna ao PvE.
- Luta: com o PvP ligado, clicar num jogador em PvP prende o alvo (contorno vermelho; `alvoPvp` em [world-online.js](world-online.js) → `prenderPvp`, `lutarPvp`). O herói vira para ele, persegue até o alcance da classe e dá o golpe básico sozinho a cada 0,9 s. Cada habilidade usada com o alvo a até 3 SQMs (evento `rp-habilidade`, disparado por `cast` em [arts.js](arts.js) e pelo Viking) manda `hit` com `tecla`; sem monstro por perto, a habilidade mira o jogador (objeto `fantasma`, que não leva dano local). O servidor ([servidor/pvp-habilidades.sql](servidor/pvp-habilidades.sql)) confere alcance mínimo de 3 SQMs, recarga própria de 90% da do livro (`players.pvp_cd`) e dano = golpe básico × força da habilidade, no máximo 2,5×. Esc ou escolher um monstro solta o alvo; com alvo preso, o auto farm só cuida das poções.

### Desempenho (celular)

- Gráficos (Interface → Gráficos): **Leve** desenha o canvas com 1 amostra por eixo (`RP_Q=1` em [game.js](game.js), `image-rendering: pixelated`) e repinta o cenário a cada 0,13 s (`rpCenaIntervalo`, usado por `playScene` em [editor.js](editor.js)); **Alta** usa 2 amostras e 0,065 s. Padrão: leve em tela de toque. Salvo em `localStorage['rp-graficos']`.
- [landscape-docks.js](landscape-docks.js): mudanças no DOM agendam a atualização no máximo a cada 250 ms (antes, a cada quadro, com leitura de layout), e a busca de painéis por `querySelectorAll` roda no máximo a cada 2 s.

### Layout de celular

- [celular.js](celular.js) (incluído no fim de [moba.js](moba.js)), só com `body.rp-moba.rp-touch`: menu ☰ com todos os botões do topo em grade de botões grandes; minimapa no alto (centro no modo deitado, abaixo do painel da direita em pé); painel da direita em grade (Ouro, Poções, Mochila, Auto farm, Estilo, Analisador), sem as letras de atalho do teclado.
- Joystick flutuante ([moba.js](moba.js), `.rp-stick-zona`): tocar na área esquerda de baixo (46%×52% deitado, 47%×38% em pé) põe o joystick sob o dedo; nenhum botão fica nessa área.
- Explicação das habilidades ([ability-ui.js](ability-ui.js)): no toque só aparece segurando o botão por 0,45 s.
- Teste com celular: `iniciar({tela:{width,height,celular:true}})` liga toque e `isMobile` ([servidor/teste/navegador.cjs](servidor/teste/navegador.cjs)).

### Visual do Lobby (Portal dos Heróis)
- [lobby-skin.css](lobby-skin.css) organiza o portal em três colunas e empilha a lista, o altar e as fichas no celular em pé. O teclado e o toque usam os mesmos botões. Os estilos de janelas compartilhados ficam em [oficina.css](oficina.css).
- [Santuário](arte/entrada/santuario.webp) é um cenário de 360 × 240 px montado com piso e degraus das Ruínas de Cnossos, grades, árvores e estátuas da Última Vigília. O centro dos pés fica em 50% × 61%. A camada estática é compartilhada pelo guia público ([entrada.css](entrada.css)) e pelo portal. O canvas desenha a sombra e o personagem, com redução de movimento e sem suavização. O cabeçalho de pedra usa [muralha.webp](arte/entrada/muralha.webp).
- [moba.js](moba.js): cada cartão mostra o nível do herói da conta (`niveis()`, lê `RPWorld.ficha(id)`) ou Novo; a lista `#rp-lobby-kit` mostra os nomes de Q, E, R e F (clicáveis); os atributos têm barra comparada com a classe mais forte (`rp-atr`).

### Cartões das habilidades (Lobby e dica do jogo)
- [ability-ui.js](ability-ui.js) → `fichas(s, k, c)` lê o resumo de cada habilidade (`bonus` em `book`, ex.: "195% de dano físico · 1 SQM") e troca por cartões com números de verdade: dano (ataque do herói × a porcentagem; no Lobby, o ataque da classe no nível 1), cura (vida × a porcentagem), alcance, área, controle, proteção, mana e recarga, e o nível em que a habilidade libera. Frase nova que não casar com nenhuma regra aparece como está (cartão `rp-fx-outro`). O atlas [insignias.webp](arte/entrada/insignias.webp) tem doze ícones de 16 × 16. [ability-ui.css](ability-ui.css) escolhe o ícone pelo índice `--i` e [lobby-skin.css](lobby-skin.css) organiza os custos e as descrições. Verifique as oito classes e seus seis botões no teste de navegador.

### Excluir personagem (Lobby)
- Botão "Excluir personagem" no rodapé do Lobby (world-online.js, `rpLobbyEscolheu` chamado por `choose` em moba.js). Só aparece para herói com progresso.
- Servidor: `jogo_command('excluir',{class_id})` → `excluir_personagem` (servidor/excluir-personagem.sql). Volta a nível 1, XP/ouro/abates 0, 5 poções, kit
  inicial (`cat_herois.inicio`); apaga Poeira (`star_wallets`) e vitórias de chefe do herói. Nome e skin ficam. Mercado, casa, guilda e party são da conta.
  Ficha antiga copiada em `copia_antes_do_reset`; ouro sai no livro-razão como `excluido`. Recusa em combate (`team_locked_in_combat`).
  Se for o herói em uso, o cliente entra de novo (`join`).

### Magias saem da arma
- `RPArte.arma(o, alvo)` ([pvfx-fx.js](pvfx-fx.js), tabela `ARMA`): ponta da arma no quadro do disparo, medida nas folhas de ataque (virado para a direita, a partir do pé): Mago (22, −10) bola do cajado, Pyromancer (24, −21) mão em chamas, Clériga (30, −19) joia do cajado. Tiro básico (`projectile` em game.js), carga na mão, Q e sopro saem dali.
- `RPArte.saida(a, b)` corta o desenho atrás da ponta (`corte`): o rastro do projétil não passa por cima de quem lança.
- Envio dos golpes (world-online.js → `gesto`, `proximoGesto`): fila de até 3. Cada golpe vai em todo sync até o servidor confirmar (e mais 0,3 s) ou até 2,5 s; antes era uma vaga só de 0,5 s e, com a rede lenta, golpes sumiam. Monstro de teste do menu Dev no golpe (`alvoGolpe`/`monstroDoGolpe`): 500000 + número dele (é de quem bateu) ou 700000 + número no jogo do dono (cópia do de outro). Testado com atraso de rede no harness (`iniciar({atraso, perda})`).
- Golpe de aliado (world-online.js → `cue`): o golpe leva o monstro que o ataque ou a habilidade mirou (`p.alvoGolpe`, posto em `attack` e `castHabilidade`), não só o alvo marcado. O alvo vale mesmo que já tenha morrido nesta tela (a morte chega antes do golpe); sem alvo, vale o monstro vivo mais perto à frente do aliado. O golpe toca no máximo 0,18 s depois de acontecer, mesmo com a posição do aliado ainda atrasada. Arqueiro e Anão aliados atiram no monstro (flecha, chuva e pedregulho).
- Golpe de aliado: o monstro alvo (`gesture.alvo`) chega até `RPCombat.remote(k, o, m)` → `RPClerig.show` e `RPMagos.show`, que viram o aliado e mandam a magia no monstro.

### Habilidades de chefes e Ecos

- Chefes de sala e Ecos usam `castAt` ([game.js](game.js)): o dano é pelas casas de `area()`, mas o aviso no chão é a forma da área (círculo, anel, cone, faixa, meia-lua, três círculos), na cor do elemento, com contorno tracejado e a carga crescendo até o impacto (`floorFX`/`avisoForma`). Começo e impacto usam os efeitos de `RPCombat.fx` (selo, carga, tremor, fenda, pilar de fogo, corte): `avisoFx`/`impactoFx`.
- Laser do Ciclope (segundo ataque dos ciclopes, `w_cyclops*`, em [arts.js](arts.js)): quem é atingido fica **Fragilizado**, −30% de armadura (defesa física) por 6 s (`RPCombat.FRAGIL`, aplicado no dano recebido em `damagePlayer`).

### Monstro fugindo com pouca vida
- [game.js](game.js) → `think`: o monstro que foge (vida abaixo de `Tatica.FOGE`) com o herói a até 10 SQMs não volta para casa nem recupera a vida; encurralado no limite da área, fica ali. Puxado longe demais sem estar fugindo, volta e recupera, como antes.
- [hunt.js](hunt.js) → Auto farm trava o alvo até morrer: termina quem está ferido (abaixo de 30% ou fugindo) antes de puxar outros, persegue o alvo até 12 SQMs mesmo em outra parte da caçada, não espera nem procura lugar aberto enquanto ele foge, e só desiste (troca por 8 s) se passar 6 s sem chegar mais perto.

### Corpo a corpo contra atiradores (pontes e passagens)
- Auto farm (hunt.js, `cacar`): com atirador na briga (`cfg.range>1`), não procura lugar aberto para box/um. Antes o herói encostava, o atirador recuava
  e o herói saía 3 s atrás de espaço aberto, indo e voltando (pior em pontes).
- Habilidade sem monstro ao alcance sai na direção do alvo escolhido, não para onde o herói estava olhando (`castHabilidade` em arts.js).
- Testado e descartado: fazer o atirador sem visão procurar casa de tiro. Melee passou a acertar menos.

### Jogando em party: golpe com alvo e monstros de teste
- Cada golpe enviado ao servidor leva o monstro atacado (`gesture.alvo`, índice do spawn) e, no Anão, a direção (`dx`, `dy`). Quem vê o aliado
  vira o personagem para o monstro e desenha o efeito nele (`cue` em world-online.js). Migração `servidor/party-dev-e-alvo.sql`.
- Monstros e Ecos criados no menu Dev aparecem para a party: o status da party (a cada 0,5 s) leva `dev` (até 20) e `golpes` (até 30), válidos por 4 s.
  `RPDev.lista/golpes/party` em dev-menu.js: as cópias seguem o dono; golpe numa cópia vai para o dono, que aplica e devolve a vida. Sem XP, ouro nem itens.

### Respawn no ritmo do Tibia

- Monstro de hunt volta 30 s depois de morrer (`RESPAWN` em [game.js](game.js); no servidor, [servidor/respawn-30.sql](servidor/respawn-30.sql)). Acabou o tempo, ele nasce, mesmo com gente perto (como no Tibia). Sem coleira: o monstro persegue até onde o jogador for (`Tatica.CASA` é infinito) e só larga se o jogador sair da área ou ficar a mais de 10 SQMs; o servidor aceita a posição em qualquer ponto do andar, perto de quem a envia. Online o servidor decide ([servidor/respawn-tibia.sql](servidor/respawn-tibia.sql): `jogo_command`/`world_command` na morte e no sync); fora do online, `respawnEm` e `renasce` em [game.js](game.js).

### Guildas, ficha de jogador, rankings e GvG

- Guilda ([guilda.js](guilda.js), servidor [servidor/guildas.sql](servidor/guildas.sql), porta `rp_guilda`, 40 pedidos/10 s): criar pede nível 50 e 50.000 de ouro do personagem em uso (lançado em `anotar` como `guilda`); até 30 membros; cargos Líder, Oficial e Membro. Líder e oficial convidam (convite de 60 s); o líder promove, rebaixa e passa a liderança; o oficial expulsa membros. O líder só sai por último (a guilda some).
- Nome sobre o personagem: o nível saiu; aparece só o nome e, acima, “Cargo · Guilda” em letra Jersey dourada (`window.rpTagGuilda`). Os outros jogadores vêm com `guilda` e `cargo` na lista de `world_command` (a migração acrescenta os dois campos).
- Dois cliques em outro jogador abrem a ficha dele (`RPGuilda.inspecionar`): classe, nível, poder, guilda, o boneco de equipamento igual ao do inventário (`Armory.boneco`, com as jóias de cada peça) e graus das habilidades, com os botões de party e “Convidar para a guilda”. Pets: espaço reservado. O servidor só mostra quem está perto (mesmo andar, até 50 casas) ou na mesma partida de GvG.
- Nível de poder: `rp_pixel_private.poder` ([servidor/poder-e-inspecao.sql](servidor/poder-e-inspecao.sql)) = ataque × 8 × (1 + elementos% + físico%) × (1 + velocidade%) × (1 + roubo de vida%) + defesa × 4 + def. mágica × 3 + vida + mana × 0,5 + crítico × 6 + resistências das jóias × 10, × poder. A mesma conta no cliente: `Armory.poderDe` (caixa **Poder** no boneco do inventário, sobre a última ficha do servidor, `window.rpFicha`).
- Rankings (botão Ranking): Nível, Poder (`rp_pixel_private.poder` sobre `fazer_ficha`), GvG Guildas e GvG Heróis (Hero Guild), com filtro por classe. Top 50.
- GvG ([gvg.js](gvg.js), porta `rp_gvg`, 160/10 s): abre das 19h às 20h de Brasília (`gvg_config`; `sempre=true` deixa aberta para teste). Líder ou oficial inscreve 5 membros online; a segunda guilda na fila cria a partida com modo sorteado: **tomar o ponto** (círculo no meio, raio 3,5 casas, 1 ponto/s com só um time dentro, 100 vence), **deathmatch** (15 abates) ou **empurrar o carrinho** (trilho y=24 de x 400 a 1648 px; anda 0,75 casa/s por jogador de vantagem perto, até 2). 15 s de preparo e 6 min de partida; no fim do tempo vence o maior placar (carrinho: o lado em que ele está). Sem ninguém de um lado 60 s depois do início: W.O.
- Arena: sala temporária como as de chefe (`Frontier.enterRoom(z,null)`, `z.gvg`; o desenho é `RPGvg.draw`, chamado por `Salas.draw`). Chão de x 8 a 55 e y 14 a 33 com quatro pilares (`gvg_piso` no servidor = `piso` no cliente). Bases A (x 336) e B (x 1712). Vida de GvG 0 a 100 no servidor; os golpes usam as regras do PvP do mundo (`gvg_command('golpe')`, roteado por `command('hit')` quando `RPGvg.active()`). Quem cai volta na base 6 s depois. Ao sair, o herói volta para a praça (1040,784).
- Pontos: vitória 3 e empate 1 para a guilda; o herói soma abates + 3 por vitória (1 por empate) + 1 por jogar. Semana de sábado a sexta (`gvg_temporada`). No sábado e no domingo, quem jogou pega o prêmio da semana anterior (`gvg_command('recompensa')`, uma vez): 1º/2º/3º guilda 100k/50k/25k de ouro (demais 5k) e +50k/30k/15k para o top 3 de heróis. **Valores provisórios**, ajustáveis em `gvg_command`.

### Elites e Poeira Estelar

- Os monstros comuns das hunts podem renascer como elites em qualquer nível. Isso independe do sorteio dos Ecos. [elites.js](elites.js) controla os multiplicadores, o contorno do sprite na cor do grau (sem anel no chão), o alerta a até 10 SQMs, o ouro e o limite do loot. O nível do monstro limita o valor do equipamento disponível em áreas fáceis.
- [servidor/estrelas.sql](servidor/estrelas.sql) contém a migração aplicada no Supabase. O servidor sorteia um grau por índice de spawn e geração. A sincronização via `rp_jogo` reaproveita `world_command`, acrescenta o grau no índice 9 da tupla de cada criatura e credita a Poeira por personagem ao consumir a recompensa de abate. Ajuste a distribuição local junto com a função SQL `elite_grade` e os valores de Poeira em `stellar_command`.
- **Equipar → Poeira Estelar** abre o painel de [estrelas.js](estrelas.js). Cada escolha ou troca de passiva custa 10 de Poeira. O despertar gratuito leva uma peça Eco de 25% a 100% por uma hora e libera a próxima ativação 24 horas após o início. A janela usa o relógio do servidor. O prazo continua correndo com o jogo fechado.
- O perfil mantém os IDs originais e o campo `starKeys` acompanha cada exemplar entre equipamentos, mochila e forja. A carteira privada guarda saldo, passivas e recarga. O cliente usa `status`, `inscribe` e `awaken` com a sessão ativa.
- Rode `node test-estrelas.cjs` para conferir os graus, as passivas, as duas cópias da mesma arma, os prazos e a simulação de ouro. Cada cenário simula 100 sessões solo com um número fixo de abates, espaço livre na mochila, venda de todo o loot comum e de elites e nenhum gasto. Chefes e Ecos têm suas próprias recompensas.

| Grau | Chance por geração | Vida | Dano | XP | Ouro | Poeira | Sorteio de equipamento |
|---|---:|---:|---:|---:|---:|---:|---:|
| Comum | 92% | ×1 | ×1 | ×1 | ×1 | 0 | 8% |
| Branco | 5% | ×1,6 | ×1,2 | ×1,4 | ×1,5 | 1 | 12% |
| Azul | 2% | ×2,2 | ×1,45 | ×1,9 | ×2 | 3 | 16% |
| Vermelho | 0,8% | ×3,4 | ×1,85 | ×2,7 | ×3 | 6 | 20% |
| Premier (aura dourada; era o RGB) | 0,2% | ×5,5 | ×2,6 | ×4 | ×5 | 12 | 24% |

### Como editar uma área

1. Escolha a **chave** da tabela. Para a cidade, procure `ctHouse9` em [map-inicial.json](map-inicial.json). Para o cemitério 2.0, procure `rng(4712)` em [editor.js](editor.js). Para o boss, procure `horseman` dentro de `ossuary`.
2. Confira [editor-list.json](editor-list.json) para o catálogo de peças, [editor.js](editor.js) → `grounds`, `groundPacks`, `entries`, `footprint`, `blockedFloor` e `makeSolid` para terreno e colisões. [editor-data.js](editor-data.js) monta `db` e as imagens do jogo. [editor-atlas.js](editor-atlas.js) contém recortes e o atlas já incorporado.
3. Teste em um perfil limpo ou exporte a edição antes de restaurar um mapa. `fetchMap` consulta o cache da sessão e as edições locais antes dos dados iniciais. A chave começa com `rupteryagame-olimpo-r1-`. Verifique `upgradeTown`, `upgradeOssuary` e `migrate` para compatibilidade com mapas antigos.
4. Valide as saídas nos dois sentidos, o tile de chegada, colisões, área segura e um segundo acesso ao mapa. Se mudar posição de spawns, lotes ou travessias, confira também o servidor na seção 5.

### Portões, portais e catacumba

- **Cidade ↔ Arredores** · [game.js](game.js) → `roadWalk`, `roadCross`, `travel`. A faixa usa X 31 a 33. A saída sul em Y local 47 leva ao Y local 4 de Arredores. O retorno em Y local 0 leva ao Y 42 da cidade. [editor-mount.js](editor-mount.js) → `check` protege a passagem. Mantenha a transição a pé.
- **Portais** · Em [editor.js](editor.js), veja `portalIds`, `arrivalArch`, `portalLink`, `connectDoor`, `doorDialog` e `removePairs`. O objeto de destino usa `"link": {"id":"ceu","x":32,"y":37}`. Escolha a arte pelo destino. A escadaria para Hades fica em Muralhas. Para o jogo, siga `dataForPlay` → `syncMaps` → `paint` → `gate` → `cross` → `travel` em [game.js](game.js).
- **Cemitério** · `mainStair` e `portalLink` conduzem a `ossuary` em (35,37). O marcador histórico em (35,33) fica inativo em jogo. O editor usa `horseman`, o combate usa `w_rider`. Confira também `previousRoad` e `roadCross` para a volta ao caminhar até a borda sul.

### Cidade, lojas e arte

- Em [game.js](game.js), `hosts` registra `w_blacksmith`, `w_alchemist`, `w_enchanter` e `w_hunt`. Verifique a correspondência com os quatro primeiros registros de `homes` em [world-data.json](world-data.json). `syncMaps` reposiciona os comerciantes. A Casa de Caça usa `ctHouse9` e o NPC do balcão usa `drawShopActor` em [editor-mount.js](editor-mount.js).
- Para trocar prédios, preserve a fundação 7 × 6 e uma saída pela frente. Confira `stampBuilding`, `foundation`, `insideHouse`, `drawHome` e `townSurface` em [editor.js](editor.js). Verifique moitas, placas e o NPC com o telhado aberto e fechado.
- As oito casas negociáveis usam `lots`, `houseView`, `houseRequest` e `refreshHouses` em [game.js](game.js). Trocas de dono passam por `rpHomes.send`. [town.css](town.css) estiliza a interface da cidade.
- **Bosque Mágico (Bosque ao vento)** · O andar `bosque` usa arte própria de 16 px desenhada em dobro: [bosque-vento.js](bosque-vento.js) (`BV`) pinta o chão, a água animada, as plantas que balançam e as folhas que caem; a arte está em [bosque-vento-arte.js](bosque-vento-arte.js) e o desenho em [bosque-vento-dados.json](bosque-vento-dados.json) (tiles do chão, plantas e casas bloqueadas). Em [editor.js](editor.js), `terrainTile`, `drawRiver`, `render` e `makeSolid` chamam `BV` só nesse andar. [map-bosque.json](map-bosque.json) guarda só os tipos de piso (grama 7/36, trilha 37, água 3), a saída e os 36 pontos de monstro. Para refazer o desenho, rode o gerador do pacote de arte (fora do Git) e troque o JSON de dados e o mapa juntos.
- **Cidade nova (Praça da Fonte, v2.1)** · O andar `inicial` usa arte própria de 16 px desenhada em dobro: [cidade-nova.js](cidade-nova.js) (`CN`) pinta o chão com os canais, as pontes, os objetos, as árvores e as fachadas das casas (`api.casa`, folha `fachadas` de 5 colunas); a arte está em [cidade-nova-arte.js](cidade-nova-arte.js) e o desenho em [cidade-nova-dados.json](cidade-nova-dados.json) (objetos, casas `[x, y, desenho, loja]` e casas bloqueadas: fundação, fachada e água, menos a porta). As casas ficam nos mesmos lotes de [map-inicial.json](map-inicial.json); os objetos antigos desse mapa não são desenhados. Chão, água, árvores, arbustos e flores usam o mesmo motor do Bosque: `Vento(D, ARTE, nome)` em [bosque-vento.js](bosque-vento.js) cria o `BV` do Bosque e o `CN.vento` da cidade. Para refazer o desenho, rode o gerador do pacote de arte (fora do Git) e troque o JSON e a arte juntos.
- **Interior das casas** · [casas.js](casas.js) (`RPCasa`) é a cena da sala: o herói entra ao pisar na porta de uma casa da cidade, anda pelo térreo, sobe a escada até o mezanino e sai pela porta (Esc também sai). Salas, móveis, escadas e entradas estão em [casas-salas.json](casas-salas.json) e a arte em [casas-arte.js](casas-arte.js) (salas sem NPCs desenhados). O comerciante do jogo fica atrás do balcão (`RPMaps.drawShopActor`, escolhido por `shopKey`); E no balcão abre a loja (`Frontier.trade`) ou o guia de caça (`Frontier.showGuide`). Em [game.js](game.js), `update`, `render`, as teclas e o clique passam para `RPCasa` enquanto a sala está aberta. Escolher uma hunt no guia dentro da sala fecha a sala e já viaja (`go` chama `RPCasa.sair`). Na rua os comerciantes não aparecem (`h.rua=false` em `syncMaps`), mas cada loja continua ligada à sua casa (`h.building`): o clique na fachada também abre a loja.
- **Galerias do Esgoto** · O andar `esgotos` (14) usa [esgotos.js](esgotos.js) (`ES`): água animada por baixo das galerias, quedas, gotas, névoa, roda, registros, cofre e tochas; arte em [esgotos-arte.js](esgotos-arte.js) e desenho em [esgotos-dados.json](esgotos-dados.json) (recorte de 64 × 48 da prévia de 73 × 51: colunas 4 a 67, linhas 2 a 49). Paredes e água bloqueiam (`ES.solidos`). A entrada fica diante do poço oeste da cidade e a hunt também aparece na Casa de Caça (`HUNTS_LIVRES`, 1–15). O guia Aldren lista Campos de Vigilmar, Bosque e Esgoto (`guides` em [game.js](game.js)); Ossyr e Catacumbas saíram da lista, mas os mapas continuam no jogo. No servidor: [servidor/esgotos.sql](servidor/esgotos.sql) (andares até o 14, chegada em (1040, 29232), área 14 e vagas 13400 a 13435).
- **Descida a Hades (Estige, Muralhas Vivas e Hades)** · Os andares 4, 5 e 6 usam a arte nova do pacote do usuário: [submundo.js](submundo.js) (`SM`) desenha o rio animado por baixo do piso de 16 px (em dobro) e, por cima, chamas, olhos, cachoeira de lava, luzes, faíscas, fumaça e o redemoinho de cada portal (olhos na boca de Hades, fogo nas gárgulas do fosso). Arte em [submundo-arte.js](submundo-arte.js); casas bloqueadas e efeitos em [submundo-dados.json](submundo-dados.json). [map-estige.json](map-estige.json), [map-muralhas.json](map-muralhas.json) e [map-hades.json](map-hades.json) guardam só os portais e os pontos de monstro (os do pacote); a arte já traz arcos, estátuas e ruínas. O portal de cima do Estige (32,38) leva a Hades, não mais ao Altheon.
- **Campos dos Céus (Jardins, Harpias e Coroa)** · Os andares `ceu` (3, agora chamado Jardins do Éter), `harpias` (15) e `coroa` (16) usam [ceus.js](ceus.js) (`CE`): céu em degradê, nuvens e rochas por baixo do piso de 32 px; ondas, cachoeiras, lírios, oráculos, árvores e portais por cima. Arte em [ceus-arte.js](ceus-arte.js); atlas, casas bloqueadas e efeitos em [ceus-dados.json](ceus-dados.json). Em [editor.js](editor.js), `pacote(id)` escolhe `SM` ou `CE`; `makeSolid`, `terrainTile`, `drawRiver`, `paintSky`, `cascades`, `realmEdges` e `render` usam o pacote no andar dele. Os objetos antigos desses mapas saíram dos JSON: ficaram só os portais.
- **Nível máximo 200** · O servidor para o nível no 200 (`premiar`). PvP a partir do 50 (`regras-hunt.js` `gate`, [world-online.js](world-online.js) e `world_command`/`jogo_command`). Chefes do 50 ao 75 (linhas de `FRONTIERS` em [game.js](game.js): Grifo 50, Cavaleiro 55, Minotauro 60, Medusa 65, Dragão 70, Senhor do Abismo 75). Itens comprimidos até o 75 em [armory.js](armory.js) (`nivelItem`, na carga, depois da vida das peças): até o nível 20 igual; acima, 20 + (nível − 20) × 55 ÷ 150 (o antigo 170 virou 75, os conjuntos de classe 110/140/170 viraram 53/64/75 e os itens de Eco 150 viraram 68). Os dados guardam o nível antigo e os atributos não mudam: a vida das armaduras continua pela escala antiga. Todo monstro comum tem +80 unidades de vida (+100 na tela). No servidor: [servidor/nivel-200.sql](servidor/nivel-200.sql) (nível dos itens e custo da forja pela mesma fórmula, cat_criaturas do catálogo e a vida nova das vagas). Os Ecos continuam do nível 150 em diante.
- **Aura dos elites** · Em [elites.js](elites.js), o nome não leva mais "Elite Azul": a aura mostra o grau. `contorno(…, brilho)` desenha um halo largo que pulsa e a borda forte na cor do grau (branco, azul, vermelho); o Premier troca de cor como um arco-íris (`arco`), na aura, nas partículas, no nome e no aviso.
- **Vida dos monstros online** · Online quem decide a vida do monstro é o servidor. Em [game.js](game.js), `curaEmCasa` só enche a vida do monstro que volta para casa quando o jogo está offline. Em [world-online.js](world-online.js), `worldState` só mostra o número de dano de outro jogador quando a vida do servidor caiu desde a última atualização (`m.wHp`). Antes, o mesmo número subia várias vezes em cima do monstro.
- **Mapas antigos fora do jogo** · `ANTIGAS` em [game.js](game.js) (`arredores`, `olimpo`, `olympus`, `v2`, `ossuary`, `camp`, `legacy`, `plain`): ficam com `z.antiga`, saem da Casa de Caça, `go` e os portais não levam a eles, a estrada sul da cidade não leva a Vigilmar e quem estiver lá volta a Elarion (`updateCamera`). Os dados continuam no repositório porque o editor F2 e os índices dos andares no servidor dependem deles. Toda hunt é pela Casa de Caça: escolheu, viaja.
- **Ruínas de Cnossos** · Os andares 17 a 20 usam [ruinas.js](ruinas.js) (`RU`): piso de 16 px em dobro, brilho na fonte do Átrio e poeira dourada. Arte em [ruinas-arte.js](ruinas-arte.js); casas bloqueadas e fonte em [ruinas-dados.json](ruinas-dados.json). As passagens do pacote ligam os andares: descer cai no ponto do andar de baixo, subir volta duas casas abaixo da abertura de cima. Ciclopes, centauros e minotauros ficam só aqui (saíram das Muralhas e dos Jardins). No servidor: [servidor/ruinas.sql](servidor/ruinas.sql).
- **Formato dos dados dos pacotes** · Em `*-dados.json`, `solidos` são 3072 bits em base64 (um por casa); cada módulo transforma em lista na carga. Os mapas dos pacotes (`harpias`, `coroa` e os quatro das Ruínas) vêm sem `ground`: `chaoUnico` em [editor.js](editor.js) preenche um piso só, que dá o som dos passos.
- **Portais por região** · Cada portal leva a uma hunt da mesma região. Céus (Jardins do Éter, Harpias, Coroa): Jardins (54,22) ↔ Harpias (14,36), Harpias (52,14) ↔ Coroa (32,38); o portal de baixo dos Jardins (32,37) volta a Elarion. Descida (Estige, Muralhas, Hades): Estige (32,38) → Hades, Estige ↔ Muralhas ↔ Hades como no pacote. Entre regiões, só pela Casa de Caça. Quando chega um pacote novo, mudam o mapa e os portais; os monstros continuam os do jogo, nos pontos do pacote.
- **Monstros dos Céus (variantes)** · `RP_VARIANTES` em [game.js](game.js) cria os monstros de Harpias e Coroa a partir dos nossos (Harpia, Sátiro do Eclipse, Centauro, Grifo Real, Gárgula) em nível mais alto: `register` dá vida, dano, XP e ouro do nível novo; arte, ritmo de golpe, elementos, espólio e sons ([audio.js](audio.js), `base(id)`) vêm do original. No servidor: [servidor/ceus.sql](servidor/ceus.sql) (andares até o 16, chegadas e portais novos, os oito monstros, áreas 15 e 16 e vagas 13600–13637 e 13800–13837).
- **Água e clima** · Reutilize a água Flying. Em [editor.js](editor.js) veja `rebuildRiver`, `bank`, `drawRiver`, `drawTerrain`, `mist`, `fireflies`, `atmosphere` e `applyEffects`. Escureça conforme a área, preserve as margens terrosas, o recorte pixelado e a leitura dos caminhos. Use os recursos já preparados para o jogo.

### Menu DEV (F4)

[dev-menu.js](dev-menu.js) cria monstros comuns, elites (grau Branco a Premier) e Ecos a 4 SQM do jogador, só dentro de hunts e fora da área segura. O botão **Dev** e a tecla F4 só aparecem quando o SHA-256 do id da conta (`RPWorld.user`) bate com `OWNER`. Os monstros têm `cfg.dev`, índice negativo e ficam só no navegador: não entram em `poses`, o dano passa pela conta normal até `damageMob`, que troca `RPWorld.registerHit` por `hit` só para eles, e a morte acontece fora da cadeia de recompensas (sem XP, ouro, Poeira ou itens). A opção "Não tomar dano" filtra `damagePlayer` só para esses monstros. Trocar de mapa remove todos.

**F4 → Criar itens na mochila** abre o catálogo de [armory.js](armory.js) com busca por nome, identificador ou raridade. Use os filtros, escolha de 1 a 100 unidades e clique em **+ Mochila**. O modo DEV oferece os itens de base sem Premium. A forja, a troca de nível e o equipamento continuam separados.

Aplique [servidor/dev-item.sql](servidor/dev-item.sql) no banco após as migrações de joias e lotes. A operação `dev_item` de `rp_jogo` confere a sessão, a classe ativa e as duas contas de teste de `dev_nivel`. Cada uma só pode receber na própria mochila. A operação calcula o espaço para o lote inteiro, usa `guardar` para sortear os encaixes e retorna a revisão salva. Os itens entram na economia como os demais. [servidor/desfazer-dev-item.sql](servidor/desfazer-dev-item.sql) desliga a operação e preserva os itens já entregues. O deploy da Vercel não executa a migração.


### Editor F2 e persistência

[editor.html](editor.html) contém o quadro do editor. [editor.js](editor.js) controla a edição. [editor-mount.js](editor-mount.js) conecta o jogo ao quadro por `RPMaps` e `RPKit`.

| Operação | Localize em [editor.js](editor.js) |
|---|---|
| Pintar um retângulo com Q, espelhar com R | `setTool`, `editAt`, `finishBox`, `flipItem` |
| Abrir a paleta ou importar recortes | `buildPalette`, `bindLibrary`, `openSheets`, `parseClip`, `register` |
| Criar piso, ligar destinos e testar com P | `newLevel`, `doorDialog`, `connectDoor`, `travel`, `resumeGame` |
| Editar grupos e testar reaparecimento | `spawnEditor`, `spawnPanel`, `spawnCells`, `populate`, `testRespawn` |
| Desfazer, refazer, importar, guardar | `applyBatch`, `changeHistory`, `importLevel`, `packState`, `storeState` |
| Voltar ao jogo e desenhar o mapa | `mountKit`, `dataForPlay`, `playScene`, `resumeGame` |

Ao voltar com F2, `resume` aplica o layout, dispara `rp-map-applied` e permite que [world-online.js](world-online.js) reconstrua a busca por índices. **Salvar no navegador não publica o mapa.** A exportação completa usa `exportAll` e coloca o mundo em `rp-seed`, gerando `Rupterya-Integrado.html`. Para versionar uma edição, compare os dados exportados com os JSON de origem, altere as áreas desejadas e faça um novo build. [seed.json](seed.json) começa como `null`. Uma semente preenchida interfere na escolha de mapas iniciais.

## 3. Criaturas, progressão e interface

| Sistema | Arquivos e símbolos |
|---|---|
| Cadastro de inimigos | [game.js](game.js) → `MOB_TYPES`, `units`, `RAW`, `RPBestiary`. Confira também `data.mobs` em [rpg-system.js](rpg-system.js) para família, defesa e resistência. |
| Ataques, perigo no chão e IA | [arts.js](arts.js) → `tune`, `npc`, `bait`. [game.js](game.js) → `patterns`, `castAt`, `hitTiles`, `impact`, `think`, `floorFX`. |
| Aparência e movimento | [game.js](game.js) → `RPFull`, `RPBestiary`, `sprite`, `paintActor`. [art.js](art.js) fornece `RUINS`. Consulte também os arquivos `sprites-*.js`, [poses.js](poses.js) e [poses.css](poses.css). |
| Experiência, ouro e drops | [game.js](game.js) → `needXP`, `rpClaim`. [rpg-system.js](rpg-system.js) → `drop`, `award`, `recalc`, `equip`, `unequip`. Confira o fluxo de `shares` no online. |
| Equipamentos, mochila e gerenciamento de janelas | [armory.js](armory.js) → `entries`, `capacity`, `normalize`, `upgrade`, `sendItem`, `drawPacks`, `editBars`. [armory.css](armory.css), [inventory.js](inventory.js), [inventory-detail.css](inventory-detail.css). |
| Lobby, apelido, seletor de classes e HUD | [moba.js](moba.js) → `createRoster`, `showAbility`, `choose`, `changeLook`, `go`. [lobby-skin.css](lobby-skin.css), [moba.css](moba.css), [ability-ui.js](ability-ui.js), [ability-ui.css](ability-ui.css). |
| Celular e tela horizontal | [moba.js](moba.js) → `stickMove`, `resize`. [mobile-hud.css](mobile-hud.css), [compact-ui.js](compact-ui.js), [compact-ui.css](compact-ui.css), [landscape-docks.js](landscape-docks.js), [landscape-docks.css](landscape-docks.css). |
| Janelas de mapas, hunts e conexão | [hunt-maps.css](hunt-maps.css), [frontiers.css](frontiers.css), [olymp.css](olymp.css), [ruins.css](ruins.css), [world.css](world.css), [online.css](online.css). |

<a id="entrada"></a>
### Abertura, conta e escolha de personagem

1. [index.html](index.html) começa com `body[data-cover]`. O [build](build.cjs) injeta [entrada.html](entrada.html) e [entrada.css](entrada.css), inclui a fonte [Jersey 10](jersey-10.ttf) e sua [licença](OFL-Jersey10.txt) e executa [entrada.js](entrada.js) no início do bloco 0, antes dos atalhos do jogo. O editor continua exportando os mesmos 26 blocos. O atributo `data-cover` suspende o mundo em [game.js](game.js) → `loop` e seleciona a música do altar em [audio.js](audio.js) → `scene`.
2. Para mudar a arte, abra [abertura-pixel.js](abertura-pixel.js) → `makeSky`. O letreiro fica em `title`, as ilhas em `island`, a fortaleza em `citadel` e a animação em `paint`. Os objetos do atlas vêm de [editor.js](editor.js) → `draw`, exposto como `RPKit.decor`. O Knight usa `drawCharacter` em [entrada.js](entrada.js).
3. **Heróis** e **Sobre o jogo** são públicos. A ordem, o papel, a arma e a apresentação de cada classe ficam em `stories`. As fichas leem os atributos de `classes`, as 36 habilidades de [arts.js](arts.js) → `RPCombat.book` e os ícones de [ability-ui.js](ability-ui.js) → `glyph`. Samurai e Centurião usam o ícone de uma habilidade assim que a folha dos ícones dispara `pronto`, enquanto a imagem de repouso tiver só um pixel de altura. A disponibilidade na seleção continua sujeita a `RPFull.enabled` e às regras para veteranos.
4. [moba.js](moba.js) → `first` inicia `RPWelcome.ready` quando o jogo está carregado. **Login** e **Jogar agora** abrem `#gate-access`. O formulário único `#rp-login` chama [world-online.js](world-online.js) → `signIn` para autenticar ou cadastrar. Cadastro pendente de confirmação mantém o jogador na abertura. Uma sessão restaurada por `initial` habilita **Continuar**.
5. Com o perfil carregado, `openRoster` chama `rpShowCharacters` em [moba.js](moba.js). Só **Jogar online** chama `play`, pede o nome se necessário e segue para `join` e `sync`. **Sair da conta** usa `signOut`. Dentro do mundo, salva e executa `leave` antes de sair. O retorno à abertura passa por `endSession`, `rpResetLobby` e `RPWelcome.home`.

### Como incluir um spawn

Em `map-<chave>.json`, cada grupo de `spawns` tem esta forma. Este exemplo existente do Olimpo mostra um sátiro.

```json
{"k":"rpg_w_satyr1","x":27,"y":28,"count":1,"radius":2,"seconds":12}
```

1. Confira o ID em `MOB_TYPES` e `RAW`. A função `syncMaps` retira o prefixo `rpg_` ou consulta `rules` para nomes do editor. Uma criatura sem vida configurada, passiva ou sem sprite pode ser ignorada.
2. Verifique `makeSolid`, o raio e as casas seguras ao redor das portas. `spawnCatalog` usa chave e coordenadas para reaproveitar o primeiro índice. Os novos começam em 10000. Preserve a relação entre índice, criatura e servidor.
3. Teste andar, ataque, dano, morte, saque e reaparecimento. Para efeitos sonoros confira o mesmo ID no `catalog` de [audio.js](audio.js). A arte de uma criatura no editor, sozinha, não cadastra o monstro no servidor.

## 4. Animação, efeitos e áudio

**Antes de mudar qualquer VFX, leia [as orientações da biblioteca de efeitos](assets/VFX%20Effects/README.md).** Os originais são privados. O Git recebe apenas os recursos já usados no cliente e permitidos para o projeto. Preserve os pixels nativos, ponto dos pés, alinhamento com a casa e o sentido dos sprites.

- [vfx-poly.js](vfx-poly.js) reúne a tabela `CAST` e efeitos como partículas e tremor. [class-fx.js](class-fx.js) fornece `RPClassFX`, `emit`, `drawProjectile` e teleporte. Veja [viking-fx.js](viking-fx.js) e [viking-init.js](viking-init.js) para o Viking, [game.js](game.js) → `samCast` e `samVFX` para o Samurai.
- [poses.js](poses.js) → `RPPoses`, `choose`, `paint` e `frameOffset` para prévias de personagens. Valide as poses em combate e na prévia.
- Em [audio.js](audio.js), `RPSom` centraliza o Web Audio. `tracks`, `defaultMap` e `scene` escolhem música e ambiente. `follow`, `blend`, `travelMusic` e `rp-hunt-travel` controlam as trocas. A música (`score`) toca a faixa inteira, some em `FADE` s, descansa `REST` s e recomeça; ao voltar a um mapa ela continua de onde parou (`resume`). `trim` é um ganho fixo por canal aplicado por cima do volume salvo do jogador (ambiente e criaturas mais altos). Os ambientes são loops filtrados sem emenda e nivelados em cerca de −21 dB; o da cidade (água) fica mais baixo e sem graves. O Ninho da Aurora e o Poço das Mil Pupilas são subáreas sonoras de Céu e Hades.
- `cues[id][tecla]` define atraso, nome do som, volume, velocidade de reprodução e origem. `tick` observa o início das recargas. O Q dos magos é disparado por `shot` junto com o projétil. Confira `skillSound` antes de acrescentar outra chamada. `stepMob`, `wing`, `enemy`, `impact`, `remote` e `pose` tratam criaturas, asas, áudio remoto e prévias.
- O piso é classificado em [game.js](game.js) → `grass`, `earth`, `stepSound`. O som é aplicado em [audio.js](audio.js) → `step`. O menu controla música, ambiente, efeitos, habilidades, criaturas e asas.

| Banco | Uso |
|---|---|
| [audio-musicas.json](audio-musicas.json) | Trilha de fundo de cada região (11 faixas em loop, calmas e sem percussão, 2026-12-20) |
| [audio-ambientes.json](audio-ambientes.json) | Ambientes por região |
| [audio-combate.json](audio-combate.json), [audio-magia.json](audio-magia.json) | Golpes, projéteis e magias |
| [audio-bestiario.json](audio-bestiario.json), [audio-criaturas.json](audio-criaturas.json) | Amostras de criaturas e efeitos especiais |
| [audio-passos.json](audio-passos.json), [audio-efeitos.json](audio-efeitos.json) | Passos e interações como ouro, mochila, portal e fogueira |

O banco inicial contém 464 entradas, sendo 450 da atualização de áudio e 14 preservadas. Cada valor é o conteúdo MP3 ou WAV em Base64 sem prefixo. Para substituir um som, preserve a chave. Para adicionar, registre a nova chave em [audio-order.json](audio-order.json), no JSON respectivo e em `audio.js`. A função `soundBank` do build verifica duplicatas, arquivos ausentes e codificação.

## 5. Supabase e estado multiplayer

O repositório contém o **cliente**. A produção do servidor é administrada separadamente no Supabase. O build da Vercel não aplica migrações SQL. A versão local gerada pelo mesmo build usa o servidor real quando alguém entra em uma conta.

| Parte | Contrato |
|---|---|
| Autenticação | [world-online.js](world-online.js) → `req`, `access`, `signIn`, `initial`, `load`, `join`, `endSession`. A chave publicável do cliente é diferente de chaves privadas do servidor. |
| Perfil | [world-profile.js](world-profile.js) → `window.rpAccount`, `load`, `update`. O servidor guarda cada ação, não existe mais salvamento pelo navegador. Os ramos `Armory.dev` e `RP_LOCAL` tratam modos locais. |
| Mundo e combate | RPC `rp_jogo` recebe `op` e `payload`. Procure `state`, `tick`, `apply`, `registerHit`, `progress`, `award`, `doing`, `room`, `mirror` e `worldState`. Por dentro, o banco ainda usa `world_command`, `stellar_command` e `boss_room_command`, que não são mais chamáveis de fora. Operações e regras em [ARCHITECTURE.md](../../ARCHITECTURE.md). |
| Grupos e imóveis | RPCs `rp_pixel_party` e `rp_town_houses`. Veja `partyRequest`, `drawParty`, `rpHomes.send` e `homeState`. |
| Nomes, limites e permissões | [servidor/seguranca.sql](servidor/seguranca.sql): `reservar_nome`, `chave_nome`, `contar_pedido`, `placa_da_casa`. O `join` do cliente filtra os mesmos caracteres. |
| Morte e chegada por portal | [servidor/morte-e-portal.sql](servidor/morte-e-portal.sql): o `sync` com `morto` cobra a perda de XP na hora (`custo_morte`), uma vez por morte, então fechar o jogo morto ou trocar de herói não escapa; `renascer` só devolve quanto foi. Quem chega a uma hunt por portal ou estrada fica 5 s sem PvP também no servidor (`players.imune_ate`, erro `target_immune`); atacar um jogador, um monstro ou o Eco acaba antes. A área de 2 SQMs em volta das chegadas (`olimpo_safe`) segue protegida. |

**Ao mexer em movimento, combate ou mapa compartilhado**, confira a versão vigente de `rp_pixel_private.world_command`, `olimpo_safe`, `olimpo_spawns` e `olimpo_shares` no Supabase. Na integração inicial foram validados 234 spawns e 27 travessias direcionadas, contando os tiles da estrada. A posição vertical global usa `yLocal + idDoPiso * 64`. O centro de uma casa em pixels é `(x * 32 + 16, yGlobal * 32 + 16)`. Compare origem e destino com a validação do servidor se o personagem for reposicionado ao trocar de andar.

Preserve as contas, os personagens, as políticas de acesso e os controles de sessão. Nunca coloque senhas, tokens de usuários, chaves administrativas ou cópias de tabelas de jogadores em commits. Para uma mudança de servidor, faça uma migração revisável com testes e plano de reversão separados do deploy do cliente.

<a id="publicacao"></a>
## 6. Build, testes e publicação

1. Confira `git status` e a revisão atual da `main` em `rupteryarpg/rupteryagame`. Consulte o último deploy de produção em `rupteryagame` na Vercel. O outro projeto chamado `rupterya` tem finalidade diferente.
2. Edite os arquivos de origem. [index.html](index.html) é o modelo com a ordem dos 26 blocos. O [build-site.cjs](build-site.cjs) divide o resultado em arquivos com cache para o site e compacta a indentação e os comentários isolados do CSS, preservando a exportação completa. [build.cjs](build.cjs) injeta CSS, expande os comentários `@include` e `@json`, monta o áudio, o editor e o modelo interno `rp-source`. Preserve `data-rp-part`, `data-src`, `@@BEGIN_ENGINE@@` e `@@END_ENGINE@@`. A ordem importa porque vários módulos estendem funções globais.
3. Na raiz do repositório, execute os comandos abaixo. A opção `--bind` mantém o servidor de teste restrito à máquina local.

```sh
cd src/web
npm test
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

4. [test-source.cjs](test-source.cjs) confere mapas, coordenadas, referências, links deste guia e reconstrução do HTML pelo modelo do editor. [test-online.cjs](test-online.cjs) simula Web Audio, mudanças de área, ações das nove classes e 41 conjuntos sonoros de criaturas. Esses testes não entram em uma conta nem validam dano real no Supabase.
5. Abra o jogo servido, confira a abertura sem sessão, as oito fichas, o login antes da escolha do personagem e **Som → a música da região**. Com Playwright e Chromium instalados, `node test-entrada.cjs` valida o fluxo em navegador com respostas simuladas e sem tráfego para o Supabase. Para indicar o executável do Chromium, defina `CHROMIUM_PATH`. Para testes com personagem, use uma conta de teste autorizada. Percorra o portão nos dois sentidos, confira um portal de subida e outro de descida, abra F2, aplique e exporte. Verifique o inventário, uma habilidade por teclado e por toque e, se pertinente, a visão de um segundo jogador.
6. Faça commit dos fontes e deste guia quando necessário. Mantenha `dist/` fora do Git. A Vercel usa a raiz `src/web`, o comando `npm run build` e a saída `dist`. Após o envio à `main`, confira o commit indicado no deploy, o estado **Ready** e [o domínio do jogo](https://rupteryagame.vercel.app/).

**Como conferir o arquivo entregue** · Dentro de `src/web`, após o build, estas linhas comparam a resposta pública com o HTML gerado.

```sh
curl -fsSL https://rupteryagame.vercel.app/ -o /tmp/rupterya-publicado.html
cmp dist/completo.html /tmp/rupterya-publicado.html
```

**Arquivos históricos** · Os arquivos `online.js`, `mobile-profile.js`, `items.html`, `items.json`, `items.svg` e `inventory-skin.webp` foram preservados para consulta. O build atual usa a lista de blocos em `index.html` e os módulos descritos acima. Para login e multiplayer, comece por `world-online.js`.

## Cara de RPG das janelas (kit de madeira)

- `arte/ui/kit.py` desenha as peças em pixel art (moldura com cantoneiras de latão, quadro fino, lambril, tábua de cabeçalho, botões madeira/ouro/verde/vermelho, nicho, casa de item, moeda, poções, bigorna) com a paleta dos bancos da praça e grava `rpg-kit.css` (variáveis `--rk-*`). Rode `python3 arte/ui/kit.py` depois de mexer nele.
- `rpg-skin.css` aplica o kit: lojas da praça (`#vt`), Mercado (`#rp-mercado`), Casa de Caça (`#ol-guide`), Encantamento (`#kt-encanto`), janelas de equipamento (`#kt .rw-window`), Estilo de caça (`#rp-estilo`), Analisador (`#rp-hunt`), cartão de habilidade e barra de cima. A camada de acabamento é carregada depois.
- [oficina.css](oficina.css) fecha a lista de estilos de `index.html`. Aplica o acabamento de carvalho, os títulos Jacquard e os controles em Jersey no acesso, na seleção de personagem, na barra superior, no catálogo, nos equipamentos, nas lojas, no Mercado e na Casa de Caça. As abas do catálogo acompanham o tamanho da janela.
- Em [game.js](game.js), `balcao` usa os quadros de repouso de cada vendedor e o interior da própria loja. O vendedor segue o controle de animações de itens e lojas. `mostrarPrecos` mantém a unidade e o lote na mesma linha de produto. As compras continuam usando as ações do servidor.
- `coinText(el,texto)` em `game.js` (também `window.rkCoin`) troca a palavra "ouro" pela moeda desenhada e mantém a palavra para leitores de tela.
- As placas das casas de Elarion e a placa "Hunt" são de madeira: `signArt(texto,cor,tamanho,true)`. Os portais continuam com a placa de pedra.
- Segundo anel: `ring2Live=true` em `armory.js`; no servidor, `servidor/segundo-anel.sql` (aplicado em produção).

## Monge (`monk`)

- Arte: pacote "Monk 2D Pixel Art" em [arte/monge/fonte](arte/monge/fonte) (licença no mesmo lugar: uso livre em jogos, sem revender como asset). `python3 arte/monge/exporta.py` gera [sprites-monk.js](sprites-monk.js) (`monkKit`; a animação `pulo` vem de `JUMP.png`).
- Ficha em [arts.js](arts.js) → `book.monk`; execução no objeto `monge` do mesmo arquivo (`usa`, `mostra`, `ritmo`). Passiva "Ritmo do Mestre": cada golpe básico no mesmo alvo soma um acúmulo (até 5, +6% de velocidade cada); a cadência da classe (`rate` .66) já é a de 5 acúmulos e `attack()` em [game.js](game.js) alonga o intervalo com menos acúmulos. O servidor aceita sempre a cadência máxima.
- Mil Estocadas (F): sete estocadas de 60% na linha de 3 SQMs, todas mostradas como crítico. Efeitos do banco PVFX em [pvfx-fx.js](pvfx-fx.js) → `monk`.
- Passo do Vento (E): salto de até 3 casas em linha, por cima de quem estiver no caminho, até a casa livre mais distante (`salto()` em [game.js](game.js): um passo longo de 0,24 s marcado com `step.salto`, não uma troca de lugar; o desenho sobe num arco). 120% em quem estava nas 3 casas do salto e em quem está ao lado da queda, uma vez por inimigo. Efeitos: `mg-salto` (Death poof) onde decolou e `mg-impacto` (Ground slam shockwave) onde caiu.
- Tremor do Templo (R): 220% nas casas vizinhas, atordoa 3 s e ergue o alvo (`m.noAr`, desenhado em [elites.js](elites.js) → `draw`). O chão racha do cajado para as oito casas vizinhas com `mg-fenda` (Ground fissure cortada em 52 px, desenhada na camada do chão).
- Itens: usa a família do Lanceiro (`role.monk='lance'` em [armory.js](armory.js)).
- Servidor: [servidor/monge.sql](servidor/monge.sql) (lista de classes) + `catalogo.sql`; teto de dano em [servidor/habilidades.json](servidor/habilidades.json).
- Jogador selecionado no mundo online ganha contorno verde (`Elites.contorno` em `drawPeer`, [world-online.js](world-online.js)); o quadrado no chão saiu.

## Jogo em segundo plano

Com a aba escondida o navegador para o `requestAnimationFrame`. `Fundo` (`window.rpFundo`) em [game.js](game.js) usa um Worker (`tique.js`, gravado por [build-site.cjs](build-site.cjs) em `dist/`) para seguir simulando a cada 50 ms, sem desenhar; os pedidos ao servidor (`pulse` em [world-online.js](world-online.js)) passam a ser agendados por ele. No HTML único da exportação o Worker não carrega e um temporizador comum repõe o tempo em passos de 50 ms.

## Lotes de 100 e itens do Monge e da Clériga

- Lotes: itens que não se vestem (poções, espólios, materiais) ocupam um espaço da mochila a cada 100 unidades. A mochila continua com uma entrada por unidade; muda a conta dos espaços: `used`/`full` em [armory.js](armory.js) e `rp_pixel_private.ocupa`/`cheia` no servidor ([servidor/lotes.sql](servidor/lotes.sql), que também sobe o limite de tamanho da conta para 1 MB). Na tela, `lotes()` junta as unidades numa casa com a quantidade no canto.
- Itens novos: bastões e contas de oração (Monge), cetros, báculos e relicários (Clériga). Ícones em [arte/itens/herois.py](arte/itens/herois.py); entram na folha de itens de `armory.js`/`armory.css` (linhas 16 e 17). O Monge usa as armaduras da família do Lanceiro, mas só os bastões como arma.
- Ícones das habilidades do Monge: `g-atk`, `g-chi`, `g-vento`, `g-tremor`, `g-mil` em [arte/habilidades.cjs](arte/habilidades.cjs).

## Itens auxiliares dos níveis 50, 70, 80 e 90 e o atributo Cura

- **Equipamento obrigatório nas hunts** ([servidor/vida-nas-armaduras.sql](servidor/vida-nas-armaduras.sql)): o nível dá +0,25 de defesa e +10 de vida (antes +1 e +15), em `getStats` ([rpg-system.js](rpg-system.js)) e `fazer_ficha` (servidor). Elmo, armadura, calça e botas somam vida pelo nível da peça (`VIDA_PECA` em [armory.js](armory.js): armadura 1,6×, calça 1,3×, elmo 1,1×, botas 0,9×; Ecos um quarto). Os monstros batem 10% mais forte (`damagePlayer` em rpg-system.js). No nível 50, sem nada o herói aguenta cerca de 6 golpes; com o equipamento do nível, cerca de 14.
- **Loja só com o básico** (`LOJA_ATE` em [armory.js](armory.js), regra `loja` em [servidor/gerar-catalogo.cjs](servidor/gerar-catalogo.cjs), migração [servidor/loja-ate-20.sql](servidor/loja-ate-20.sql)): o catálogo vende equipamento até o nível 20, bolsas, poções e o Ferro Ritual. Acima do nível 20, o equipamento só cai dos monstros (saque de `premiar`, [servidor/saque-por-raridade.sql](servidor/saque-por-raridade.sql): sorteia primeiro a raridade — Comum 50%, Incomum 28%, Raro 13%, Épico 6%, Lendário 2,5%, Mítico 0,5% — e depois a peça mais rara que houver até ela, até o nível do monstro + 3, de qualquer classe — quem não usa vende ou troca no Mercado —, de preferência perto do nível) ou vem do Mercado entre jogadores; na tela aparece "Só em caçada".
- 32 peças para ajudar quem está subindo, que caem dos monstros: anéis (ataque para os lutadores e arqueiros; mana e crítico para os magos), colares (vida e **Cura** para todos; defesa e resistência para quem fica na frente) e itens de mão secundária (escudos, grimório, orbe, aljavas, relicários da Clériga e contas do Monge). Regiões nos nomes: Solmere (50), Kharveth (70), Vorgath (80) e Morvane (90).
- Dados e ícones em [arte/itens/auxiliares.py](arte/itens/auxiliares.py) (gera `auxiliares.png` e `auxiliares.json`; remodela ícones da folha com `remodela.py`; as peças de cura levam uma cruz verde-clara). [arte/itens/colar.py](arte/itens/colar.py) cola uma tira na folha de itens (armory.js e armory.css) e registra as casas em `sheet`: linhas 28 a 30.
- **Cura** (`stats.cura`): pontos de vida somados a cada poção de vida ([rpg-system.js](rpg-system.js) `use`, [game.js](game.js) `potion`) e a cada cura da Clériga ([clerig-fx.js](clerig-fx.js) `heal`). Somada em `getStats` (`p.rpg.cura`) e mostrada nos atributos. A vida é do jogo, então o servidor só guarda o atributo no catálogo.
- Servidor: [servidor/auxiliares.sql](servidor/auxiliares.sql) (as 32 peças e os graus de forja, mesma conta do catálogo).

## Conjuntos de classe (nível 110, 140 e 170) e fim das capas

- 120 peças: arma, capacete, armadura, calça e botas para cada uma das 8 classes ativas, em três faixas (Muralhas de Kharveth 110, Vorgath 140, Profundezas de Vorgath 170). Cada peça é de uma classe só (`allowed`), tem `caca` (nome da hunt) e não é vendida no catálogo: cai no saque de equipamento dos monstros a partir do nível da peça menos 3 (regra já existente em `premiar`).
- Origens usadas nos nomes: Knight de Eldravya, Arqueiro de Sylvaren, Viking de Skaldheim, Arcanista e Pyromancer de Arka, Anão de Thrundar, Clériga de Kadesh-ael (conjunto final do Anjo Hazael) e Monge de Ryukuzan.
- A armadura e as botas dão espaços na mochila (`stats.capacity`). `capacity(eq)` em [armory.js](armory.js) soma todas as peças vestidas; no servidor, `jogo_command` faz a mesma conta.
- Ícones: [arte/itens/remodela.py](arte/itens/remodela.py) remodela ícones da própria folha do jogo (troca os materiais por outras rampas de cor, mantendo desenho e sombreado) e [arte/itens/conjuntos.py](arte/itens/conjuntos.py) descreve cada peça. Ocupam as linhas 18 a 27 da folha de itens.
- As capas (espaço `back`) saíram do jogo: fora de `armory.js`, do catálogo e das contas. Servidor: [servidor/conjuntos-de-classe.sql](servidor/conjuntos-de-classe.sql).

### Acabamento das crônicas e da HUD
- `oficina.css` também aplica o acabamento de carvalho, nogueira e bronze a `#sl-room` (chefes e Ecos), `.gd-win` (guilda, ranking e inspeção) e aos painéis `.rp-player`/`.coins` (personagem e caçada). As três primeiras posições do ranking ganham medalhões dourado, prateado e bronze; não muda a ordenação recebida do servidor. Mantém os sprites, raridades, atalhos, posição/escala da HUD e variante de toque.

- No computador, o retrato com vida e mana fica no alto à esquerda. O alvo aparece no centro superior e o minimapa circular à direita. [minimapa.js](minimapa.js) indica os aliados distantes no aro. No rodapé, XP, habilidades e poções formam uma fileira com duas pontas de ferro e bronze (`asa-hud.webp`). Em **Interface → Mover barras e habilidades**, ajuste cada bloco separadamente. Ao voltar ao modo de toque, as habilidades retomam o desenho radial, o XP volta ao retrato e o minimapa volta ao recorte retangular.

### Animações de itens, lojas e tochas

- Em **Interface → Animações de itens e lojas**, escolha **Seguir o sistema**, **Ligadas** ou **Desligadas**. [interface-ui.js](interface-ui.js) salva a preferência no navegador. O padrão é **Ligadas**. Em **Seguir o sistema**, a opção de movimento reduzido do dispositivo pausa os ciclos. Os atalhos **Efeitos** na Mochila e no Catálogo alternam entre **Ligadas** e **Desligadas**. O atributo `data-rp-animar` em `html` informa o estado efetivo para os ícones, o balcão da loja e o repouso do personagem. Na reprodução do Catálogo de Magos com a mochila aberta, confira os pixels do Olho do Ossário durante um ciclo completo.
- A função `icon` em [armory.js](armory.js) usa a posição da arte em `sheet`. [itens-vivos.json](itens-vivos.json) aponta para o efeito da peça quando houver. Forja, marcas e Ecos reutilizam a arte de origem. [joias.js](joias.js) mapeia as 64 lapidações. `faseItem` acompanha o relógio visual para retomar o ciclo ao reconstruir a lista.
- [armory.css](armory.css) usa `kt-reflexo` para as faixas transparentes de 32 quadros e `kt-lustre` para passar um reflexo sobre o recorte de itens sem faixa, inclusive poções. O ciclo dura 3,2 s. Espaços vazios e filtros ficam estáticos. [build.cjs](build.cjs) inclui as folhas na exportação do editor.
- Em [editor.js](editor.js), desenhe efeitos do F2 antes de pular os objetos já incluídos no chão da cidade e dos mapas prontos. [cidade-nova.js](cidade-nova.js) usa os 12 quadros de `pvfx35` nos vidros dos lampiões. Na loja aberta, [game.js](game.js) redesenha o cenário em ritmo reduzido sem avançar `worldTime` ou o combate. [test-entrada.cjs](test-entrada.cjs) verifica esses ciclos e o controle de movimento.
- [arte/itens/vivos.cjs](arte/itens/vivos.cjs) define acabamentos, pontos da empunhadura e da ponta, paletas e máscaras. Reaproveita os quadros de `arc-poco`, `vk-faisca` e `pyro-arde` do PVFX Foundry presentes em [pvfx-art.js](pvfx-art.js). A Espada da Guarda Real e o Machado do Trovão mantêm Luz no combate. O raio é um detalhe do ícone. Para atualizar as folhas após trocar os desenhos, rode `node arte/itens/vivos.cjs` com ImageMagick na pasta do cliente. Inclua o índice e os WebP gerados na mesma alteração. O build normal usa os arquivos prontos.

### Inventário e acabamento em madeira
- A folha `arte/entrada/raridades.webp` agrupa seis fundos de 42 × 42 px, do comum ao mítico. O ícone, os efeitos e os encaixes ficam acima do fundo. A madeira sem cor identifica espaços livres, e o contorno marfim indica a seleção. A placa `poder.webp` usa o valor de `Armory.meuPoder()`, com o número completo ao passar o mouse.
- [armory.js](armory.js) organiza `#kt-gear`. À esquerda ficam capacete, peitoral, luvas, coxa e botas. À direita ficam arma, mão secundária, colar e dois anéis. O escudo pode mudar de acordo com a classe. As chaves de equipamento, o cálculo de capacidade e o salvamento continuam os mesmos.
- [inventario.js](inventario.js) entra pelo marcador de inclusão de armory.js. O personagem usa a folha de repouso da aparência em uso, recortada sem cenário. O desenho usa um relógio independente da atualização dos atributos, a seis quadros por segundo. A animação para com o inventário fechado, minimizado ou a aba oculta. O controle em **Equipado** permite pausar ou animar de novo. A escolha manual fica no layout do navegador e tem prioridade sobre a opção geral de efeitos.
- A mochila exibe os espaços usados e o limite efetivo. O rodapé mostra o ouro. A placa abaixo do personagem exibe o mesmo Poder da ficha, atualizado com a troca de equipamento, o nível e as respostas do servidor. Selecionar um item troca a ação principal de Equipar tudo para a ação da peça. Vender abre o balcão do Ferreiro em Elarion para conferir os valores e escolher o item. A versão Alpha mantém a tela de venda nas bolsas.
- [oficina.css](oficina.css) e [lobby-skin.css](lobby-skin.css) usam carvalho no fundo, nogueira no cabeçalho, mel nas ações principais e bronze nas molduras. Os estados de seleção e indisponibilidade mudam o contraste. Os avisos e as cores de raridade continuam independentes. O build inclui Jacquard 12 com OFL-Jacquard12.txt e Jersey nos controles.
- [arte/ui/carvalho.cjs](arte/ui/carvalho.cjs) desenha os arquivos WebP em `arte/entrada/`. Rode `node arte/ui/carvalho.cjs` com ImageMagick se alterar os desenhos. O build normal só lê os arquivos prontos. O recorte das molduras preserva os cantos ao redimensionar. A folha de ícones tem sete células de 16 px seguidas de um ornamento de 32 px para o título. Nas janelas estreitas os ícones das abas dão lugar aos rótulos. A moldura circular da HUD fica sobre o retrato e deixa os cliques passarem.

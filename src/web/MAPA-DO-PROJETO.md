# Rupterya | Mapa do projeto

Este é o ponto de partida para pessoas e agentes de IA. Os links apontam para os arquivos dentro de `src/web`. Use a busca por **símbolo** no editor para encontrar a função exata mesmo quando os números de linha mudarem.

| Quero alterar… | Primeiro arquivo e símbolo | Ver também |
|---|---|---|
| Tela inicial, login ou guia público de heróis | [entrada.html](entrada.html), [entrada.css](entrada.css), [entrada.js](entrada.js) → `RPWelcome`, `stories`, `describe` | [Cenário em pixel art](abertura-pixel.js), [fluxo da conta](#entrada) |
| Uma habilidade específica | [arts.js](arts.js) → `book` → ID da classe → tecla | [Execução por classe](#habilidades), [interface](ability-ui.js), [sons](audio.js) |
| Nível, skills, treino, bestiário e vida das criaturas | [progressao.js](progressao.js) → `taxa`, `avancar`, `ritmo`, `treinar`, `marcos`, `criatura` | [Jornada](#jornada), [jornada-ui.js](jornada-ui.js), [jornada.css](jornada.css) |
| Configuração do bot, poções e predefinições | [bot-ui.js](bot-ui.js) → `montarBot`, `escolher` | [progressao.js](progressao.js) → `modelos`, `regras`, `dose` e [hunt.js](hunt.js) → `configurar`, `tomarPocao`, `puxarGrupo` |
| Caça automática e tempo ausente | [hunt.js](hunt.js) → `fecharBox`, `recuar`, `circuito` | [jornada.js](jornada.js), [world-profile.js](world-profile.js) |
| Dano, defesa, crítico, resistências | [rpg-system.js](rpg-system.js) → `damageMob`, `calculateDamage`, `getStats` | [Combate online](world-online.js) → `registerHit`, `worldState` |
| Atributos iniciais e classe | [game.js](game.js) → `classes`, `classes.push`, `selectClass` | [rpg-system.js](rpg-system.js) → `data.classes` |
| Caminho, movimento, câmera, teclado | [game.js](game.js) → `pathfind`, `canStep`, `advance`, `updateCamera`, `inputKey` | [Controles móveis](moba.js) |
| Cidade, lojas e interiores | [map-inicial.json](map-inicial.json) → `objects` | [editor.js](editor.js) → `drawHome`, [game.js](game.js) → `hosts`, `interact` |
| Hunt, andar, portão ou portal | [Tabela de áreas](#mapas) e [editor.js](editor.js) → `portalLink` | [game.js](game.js) → `Frontier`, `roadCross`, `travel` |
| Editor F2, pincéis e exportação | [editor.js](editor.js) → `bind`, `editAt`, `dataForPlay` | [editor-mount.js](editor-mount.js) → `resume`, `exportAll` |
| Criatura ou boss | [game.js](game.js) → `MOB_TYPES`, `RPBestiary`, `syncMaps` | [arts.js](arts.js) → `tune`, `npc` |
| Itens, equipamento, loot ou mochila | [armory.js](armory.js) → `entries`, `starting`, `slots` | [rpg-system.js](rpg-system.js) → `equip`, `drop`, [inventory.js](inventory.js) |
| Animação, skin ou VFX | [game.js](game.js) → `RPFull`, `RPBestiary` | [poses.js](poses.js), [class-fx.js](class-fx.js), [vfx-poly.js](vfx-poly.js) |
| Música, ataque, passos ou asas | [audio.js](audio.js) → `tracks`, `scene`, `cues`, `catalog` | [Ordem das amostras](audio-order.json) |
| Login, multiplayer, grupo ou casas online | [world-online.js](world-online.js) → `signIn`, `join`, `rpc`, `partyRequest`, `rpHomes` | [world-profile.js](world-profile.js) → `rpAccount` |
| Gerar o jogo ou publicar | [build.cjs](build.cjs), [package.json](package.json), [vercel.json](vercel.json) | [Validação e publicação](#publicacao) |

<a id="habilidades"></a>
## 1. Habilidades e combate

**Siga a classe e a tecla até o código que realmente executa o golpe.** A ficha comum está em [arts.js](arts.js), no objeto `book` exportado como `RPCombat.book`. A função `S(name, cost, cd, text, bonus, icon)` recebe nome, mana, recarga em segundos, descrição, resumo e tipo de ícone. A tecla é minúscula no código. `p` é o personagem atual, `p.id` identifica a classe e `p.cd[k]` guarda o instante em que a tecla volta a ficar disponível no relógio `worldTime`.

| Classe e ID | Q | E | R | F |
|---|---|---|---|---|
| Knight · `glad` | Corte em arco | Grito de desafio | Carga de escudo | Redemoinho de aço |
| Centurião · `cent` | Golpe de escudo | Grito de desafio | Muralha | Marcha da legião |
| Arqueiro · `arch` | Flecha perfurante | Salto para trás | Leque de flechas | Chuva de flechas |
| Anão Guerreiro · `dwarf` | Fende-rocha | Avanço da forja | Pele de granito | Ruptura da montanha |
| Samurai · `sam` | Iaijutsu duplo | Corrida veloz | Ruptura da terra | Lua partida |
| Arcanista · `mage` | Raio arcano | Passo astral | Nova arcana | Fenda astral |
| Pyromancer · `pyro` | Bola de fogo | Passo de brasas | Inferno | Meteoro |
| Viking · `viking` | Runa do Trovão | Frenesi | Machado arremessado | Fúria do Berserker, passiva |

### Onde o golpe acontece

| Classe | Custo, recarga e comportamento real | Pontos de atenção |
|---|---|---|
| `glad` e `cent` | [arts.js](arts.js) → `cast(k)`, `front`, `shout`, `guard`, `area` | O E usa o mesmo objeto `taunt` nas duas classes. A comparação `s===taunt` também seleciona o efeito. |
| `arch` | [arts.js](arts.js) → `cast(k)` → ramo `id==='arch'` | `need` valida alcance. `fan`, `r`, `along`, `side` e `seen` controlam cone, distância e repetição de acerto. O F usa três chamadas agendadas por `later`. |
| `dwarf` | [arts.js](arts.js) → `cast`, `splitEarth`, `earthSight`, `bastion`, `cleave` | Confira o chão em `earthFloor` e as poses em [game.js](game.js) → `dwarf`, `RPFull.play`. |
| `sam` | Q/E/R em [game.js](game.js) → `samCast`, `samCells`, `samHitCells`, `updateSam`. F em [arts.js](arts.js) → `cast` | `samCast` define os próprios objetos `cost` e `cool`. Confira `samLock`, deslocamento e eventos atrasados. |
| `mage` e `pyro` | Q/E/R em [game.js](game.js) → `skill(key)`, `projectile`. F em [class-fx.js](class-fx.js) → `F_SKILL`, `castF`, `tickZones`, `hitArea` | Atualize o texto em `book` e os valores executados. A magia usa [armory.js](armory.js) → `spellDamage`. Confira `zoneEffects`, `slowed` e o atraso de impacto. |
| `viking` | [viking-fx.js](viking-fx.js) → `KIT`, `vikingSkill`, `throwAxe`, `tickAxes`, `startFury`, `bleed` | A passiva depende da vida e do tempo de recarga. Verifique também `remoteCast` e `lateInstall`. |

### Exemplo completo · mudar a Chuva de flechas

1. Em [arts.js](arts.js), procure `Chuva de flechas` em `book.arch.f`. Aqui ficam os 45 de mana, 23 segundos de recarga e o texto de três salvas.
2. No mesmo arquivo, abra `cast(k)`, procure `id==='arch'` e depois `k==='f'`. A linha com `later(.45+j*.36` aplica o multiplicador `1.2` por salva em raio 2. Para fazer cada salva causar 130%, altere o multiplicador para `1.3` e o resumo em `book` para 130%. O laço de nove flechas desenha os projéteis. A quantidade de salvas vem do laço de três iterações.
3. Se a cadência mudar, sincronize o marcador `fx('seal', …)`, os atrasos de `fx('arrow', …)` e [audio.js](audio.js) → `cues.arch.f`. Confirme o ícone `rain` em [ability-ui.js](ability-ui.js) → `glyph`.
4. Teste a 7 e 8 SQMs, com parede, mana insuficiente, recarga em andamento e mais de um alvo. Confira o texto no lobby e na barra. Em uma sessão de teste online, verifique a confirmação de morte e a recompensa apenas uma vez.

Para mudar **Meteoro**, procure `F_SKILL.pyro`, `castF` e `tickZones` em [class-fx.js](class-fx.js). O impacto inicial usa `hitArea(z,3.2)`. O fogo periódico usa `hitArea(z,.35)`. O atraso visual fica em `zoneEffects` e o sonoro em `cues.pyro.f`. Esta é uma boa forma de localizar valores que aparecem juntos na descrição e separados no código.

### Do comando à recompensa

- **Entrada e interface** · [game.js](game.js) contém `createSkills`, `attack`, `potion`, `skill`, `update`, `render` e `loop`. [ability-ui.js](ability-ui.js) usa `entry`, `glyph`, `describe`, `sync` e `lobby`. Espaço executa o ataque básico e H usa poção. Confira o botão F, o teclado e o toque separadamente.
- **Dano** · [arts.js](arts.js) calcula `area` e chama `hit`. [rpg-system.js](rpg-system.js) redefine `baseDamage`, `damageMob` e `damagePlayer`. `getStats` soma progressão e equipamentos. `calculateDamage` aplica defesas e resistências. Procure a função original e todas as atribuições posteriores ao mesmo nome.
- **Online** · [world-online.js](world-online.js) → `registerHit` agrega acertos pelo índice e pela geração da criatura. A previsão local mantém pelo menos 1 HP. `worldState` recebe a confirmação do servidor e processa `shares`, `rpClaim`, coleta e estatísticas. PvP tem a operação `hit` e regras próprias no servidor.
- **Outros jogadores** · `poseAction` em [world-online.js](world-online.js), `RPFull.notePeer` e `RPFull.remote` em [game.js](game.js), `remote` em [arts.js](arts.js). Reproduza o gesto remoto sem contabilizar outro acerto.
- **Auto farm** · [hunt.js](hunt.js) → `farmOn`, `escolherAlvo`, `usarHabilidades`, `andarAte`, `pensar`. [battle.js](battle.js) → `nearby`, `options`, `choose`, `next`. Teste a seleção manual e o cancelamento da caça automática.

<a id="mapas"></a>
## 2. Mundo, cidade e editor

O jogo usa pixel art 2D top-down, sem chibi. Cada piso tem **64 × 48 casas de 32 × 32 pixels**. O eixo X vai de 0 a 63, Y de 0 a 47. Em `ground`, a posição é `y * 64 + x`. Cada linha de dados do arquivo corresponde a uma linha do mapa. Os objetos usam `k`, `x`, `y` e, quando necessário, `flip` ou `link`.

[world-data.json](world-data.json) define a ordem e as referências de combate dos sete primeiros pisos, além de `homes`. [olymp.js](olymp.js) cria `OL`. O editor fornece os layouts e [game.js](game.js) → `syncMaps(levels)` dentro de `Frontier` combina a ordem, colisões, saídas, lojas e spawns. O ponto de entrada público para reaplicar edições é `Frontier.refreshMaps`.

| ID inicial | Chave | Layout ou gerador | Conteúdo e conexões | Spawns na integração |
|---|---|---|---|---:|
| 0 | `inicial` | [map-inicial.json](map-inicial.json) | Praça da Fonte, lojas, casas e saída sul | 0 |
| 1 | `arredores` | [map-arredores.json](map-arredores.json) | Estrada dos Arcos, lobos, orcs e volta ao norte | 40 |
| 2 | `olimpo` | [map-olimpo.json](map-olimpo.json) | Olimpo atual, sobe ao Céu e desce ao Estige | 40 |
| 3 | `ceu` | [map-ceu.json](map-ceu.json) | Jardins do Éter e atalho ao Ninho da Aurora | 36 |
| 4 | `estige` | [map-estige.json](map-estige.json) | Z −1, entre Olimpo e Muralhas | 36 |
| 5 | `muralhas` | [map-muralhas.json](map-muralhas.json) | Z −2, olhos, górgonas e passagem para Hades | 41 |
| 6 | `hades` | [map-hades.json](map-hades.json) | Z −3, infernais e Poço das Mil Pupilas | 40 |
| 7 | `olympus` | [map-olympus.json](map-olympus.json) | Olimpo anterior, com atalhos internos | 0 |
| 8 | `v2` | [editor.js](editor.js) → `baseScene` | Cemitério 2.0, estrada sul, acesso à catacumba | 0 |
| 9 | `ossuary` | [editor.js](editor.js) → `ossuary` | Ossuário das Brumas, Cavaleiro sem Cabeça | 1 |
| 10 | `camp` | [map-camp.json](map-camp.json) | Grandes Estepes Orc, ligação ao Ossuário | 0 |
| 11 | `legacy` | [map-legacy.json](map-legacy.json) | Cemitério original | 0 |
| 12 | `plain` | [editor.js](editor.js) → `blank` | Mapa livre | 0 |

Os números registram o estado inicial de integração, com 233 índices de referência e um boss adicional no Ossuário. O editor pode acrescentar pisos e alterar grupos. [editor-realms.json](editor-realms.json) controla nomes, zonas, alturas, rotas e efeitos dos cinco reinos. O Z exibido ao jogador difere do índice numérico usado pela rede.

### Como editar uma área

1. Escolha a **chave** da tabela. Para a cidade, procure `ctHouse9` em [map-inicial.json](map-inicial.json). Para o cemitério 2.0, procure `rng(4712)` em [editor.js](editor.js). Para o boss, procure `horseman` dentro de `ossuary`.
2. Confira [editor-list.json](editor-list.json) para o catálogo de peças, [editor.js](editor.js) → `grounds`, `groundPacks`, `entries`, `footprint`, `blockedFloor` e `makeSolid` para terreno e colisões. [editor-data.js](editor-data.js) monta `db` e as imagens do jogo. [editor-atlas.js](editor-atlas.js) contém recortes e o atlas já incorporado.
3. Teste em um perfil limpo ou exporte a edição antes de restaurar um mapa. `fetchMap` consulta o cache da sessão e as edições locais antes dos dados iniciais. A chave começa com `rupteryagame-olimpo-r1-`. Verifique `upgradeTown`, `upgradeOssuary` e `migrate` para compatibilidade com mapas antigos.
4. Valide as saídas nos dois sentidos, o tile de chegada, colisões, área segura e um segundo acesso ao mapa. Se mudar posição de spawns, lotes ou travessias, confira também o servidor na seção 5.

### Portões, portais e catacumba

- **Cidade ↔ Arredores** · [game.js](game.js) → `roadWalk`, `roadCross`, `travel`. A faixa usa X 31 a 33. A saída sul em Y local 47 leva ao Y local 4 de Arredores. O retorno em Y local 0 leva ao Y 42 da cidade. [editor-mount.js](editor-mount.js) → `check` protege a passagem. Mantenha a transição a pé.
- **Portais** · Em [editor.js](editor.js), veja `portalIds`, `arrivalArch`, `portalLink`, `connectDoor`, `doorDialog` e `removePairs`. O objeto de destino usa `"link": {"id":"ceu","x":32,"y":37}`. Escolha a arte pelo destino. A escadaria para Hades fica em Muralhas. Para o jogo, siga `dataForPlay` → `syncMaps` → `paint` → `gate` → `cross` → `travel` em [game.js](game.js).
- **Cemitério** · `mainStair` e `portalLink` conduzem a `ossuary` em (35,37). O boss nasce em (35,33), com 60 segundos de reaparecimento. O editor usa `horseman`, o combate usa `w_rider`. Confira também `previousRoad` e `roadCross` para a volta ao caminhar até a borda sul.

### Cidade, lojas e arte

- Em [game.js](game.js), `hosts` registra `w_blacksmith`, `w_alchemist`, `w_enchanter` e `w_hunt`. Verifique a correspondência com os quatro primeiros registros de `homes` em [world-data.json](world-data.json). `syncMaps` reposiciona os comerciantes. A Casa de Caça usa `ctHouse9` e o NPC do balcão usa `drawShopActor` em [editor-mount.js](editor-mount.js).
- Para trocar prédios, preserve a fundação 7 × 6 e uma saída pela frente. Confira `stampBuilding`, `foundation`, `insideHouse`, `drawHome` e `townSurface` em [editor.js](editor.js). Verifique moitas, placas e o NPC com o telhado aberto e fechado.
- As oito casas negociáveis usam `lots`, `houseView`, `houseRequest` e `refreshHouses` em [game.js](game.js). Trocas de dono passam por `rpHomes.send`. [town.css](town.css) estiliza a interface da cidade.
- **Água e clima** · Reutilize a água Flying. Em [editor.js](editor.js) veja `rebuildRiver`, `bank`, `drawRiver`, `drawTerrain`, `mist`, `fireflies`, `atmosphere` e `applyEffects`. Escureça conforme a área, preserve as margens terrosas, o recorte pixelado e a leitura dos caminhos. Use os recursos já preparados para o jogo.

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
| Lobby, apelido, seletor de classes e HUD | [moba.js](moba.js) → `createRoster`, `showAbility`, `choose`, `changeLook`, `go`. [moba.css](moba.css), [ability-ui.js](ability-ui.js), [ability-ui.css](ability-ui.css). |
| Celular e tela horizontal | [moba.js](moba.js) → `stickMove`, `resize`. [mobile-hud.css](mobile-hud.css), [compact-ui.js](compact-ui.js), [compact-ui.css](compact-ui.css), [landscape-docks.js](landscape-docks.js), [landscape-docks.css](landscape-docks.css). |
| Janelas de mapas, hunts e conexão | [hunt-maps.css](hunt-maps.css), [frontiers.css](frontiers.css), [olymp.css](olymp.css), [ruins.css](ruins.css), [world.css](world.css), [online.css](online.css). |

<a id="jornada"></a>
### Jornada, skills e caça idle

Abra **Jornada** com L ou entre por **Atributos → Skills do personagem**. [progressao.js](progressao.js) contém as regras compartilhadas pelo combate, pela estimativa de oito horas e pelo retorno. A experiência até o próximo nível N + 1 custa `100 + 50 × (N − 1) × (N − 2)`. A taxa inicial é 35× até 350, depois 25× até 400, 17× até 450 e 13× a partir de 451. `avancar` separa os ganhos ao cruzar faixas, sem teto de jogo ou estamina. Na primeira leitura de um perfil anterior, `saldo` preserva a fração da barra e o nível.

| Prática | Como evolui | Efeito |
|---|---|---|
| Magic Level | A cada 10 de mana gasta fora da cidade. Arqueiro 0,5×, magos 0,4×, demais 0,3× | Magos recebem +2 de poder mágico e +4 de mana por ponto. As outras classes recebem +2 de mana por ponto e +1 de poder mágico a cada dois |
| Distance, Sword, Axe | Abates com a disciplina da classe a 1×. Distance para magos e Arqueiro, Axe para Viking e Anão, Sword para os demais | +1 de ataque a cada dois pontos da disciplina ativa |
| Armor | Ao perder vida para criaturas, até uma prática a cada 1,5 s por personagem | Até Armor 10, +1 de defesa física por ponto e +1 mágica a cada dois. Depois, o bônus cresce mais devagar |

[progressao.js](progressao.js) → `intervaloArmor` vale para todos os atacantes da box e para a projeção idle. `ritmo` aplica 0,8× para Knight, Centurião, Anão e Viking, 0,5× para Arqueiro e Samurai e 0,4× para os dois magos. A proficiência vale na caça e no treino. Os bonecos continuam contando cada bloqueio, inclusive com a aba fechada.

`protecao` calcula a parcela de defesa que vem da skill. Depois dos dez primeiros pontos, cada grupo de pontos adicionais rende menos defesa. Armor 30 concede +20 de defesa física e +10 de mágica. Armor 100 concede +26 e +13. O bônus se aproxima de +30 e +15, respectivamente. O nível da habilidade continua subindo e conta por inteiro para os itens. A defesa de classe, nível e equipamento é somada separadamente.

Na Praça da Fonte, **Treino** oferece 100 cargas iniciais por instrumento e 500 por 2.500 de ouro. Cada carga dura dois segundos e vale quatro práticas antes do multiplicador. Os pontos são salvos em décimos inteiros. Andar ou caçar interrompe o treino. Para uma futura peça, use `requiresSkills: {magic: 12, armor: 8}` com o nível e a classe habituais. [armory.js](armory.js) → `reason` verifica a peça também na restauração e no equipamento rápido.

**Jornada → Bot** ou **Shift + T** abre o painel. **T** liga ou desliga a caça. A ficha de cada personagem guarda as regras em uso, o perfil selecionado e até 12 predefinições personalizadas. Os três modelos de classe são imutáveis. Um ajuste é aplicado de imediato e reinicia a amostragem idle da caça ativa. **Salvar como** cria uma cópia. **Editar → Atualizar** grava as regras e o nome na cópia atual. **Restaurar** volta aos valores da predefinição selecionada.

| Classe | Box ou kite no Equilibrado | Vida | Mana |
|---|---|---:|---:|
| Cavaleiro | Box 5 | 50% | 30% |
| Centurião | Box 6 | 48% | 30% |
| Anão | Box 5 | 52% | 30% |
| Viking | Box 4 | 55% | 35% |
| Samurai | Box 3 | 60% | 35% |
| Arqueiro | Kite 5 SQMs, zero contato | 60% | 35% |
| Arcanista | Kite 3 SQMs, zero contato | 65% | 45% |
| Pyromancer | Kite 3 SQMs, zero contato | 65% | 40% |

O Conservador usa cura mais cedo, evita iniciar lutas contra chefes e busca grupos menores ou mais distância. O Intensivo permite grupos maiores ou um contato antes de recuar. A meta de box vai de 1 a 8. `puxarGrupo` limita o avanço a quatro passos e 1,6 s com vida suficiente. A quantidade real depende do mapa, das colisões e dos inimigos já agressivos. Em kite com 0 contatos, o bot tenta antecipar a aproximação. Com tolerância positiva ele recua quando o limite é ultrapassado. Lutadores recuam entre golpes.

O bot prioriza vida e respeita a reserva por tipo de poção e o intervalo comum de 1 a 10 s. A tecla H usa a reserva de 65 PV. Os frascos da mochila concedem 60 PV ou 45 MP. A opção combinada tenta H primeiro. [rpg-system.js](rpg-system.js) permite consumíveis em combate e mantém a trava de troca de equipamento. A estimativa de consumo offline é proporcional à amostra e limitada ao estoque acima da reserva. A ausência continua gerando a projeção de XP se as poções acabarem.

**Treino → Escudo** exercita Armor. Cada herói começa com um boneco, pode comprar mais sete por 2.500 de ouro cada e recebe um golpe de cada boneco por rodada de dois segundos. A rodada usa uma carga de escudo. Cada bloqueio rende quatro práticas antes do multiplicador da classe e preserva a vida. `treinar` contabiliza os golpes fracionando o período, tanto durante a animação quanto no retorno. A ficha registra `bloqueios`, `bonecos` e o tempo parcial. Rode [test-bot.cjs](test-bot.cjs) com o mesmo build de prévia usado em [test-jornada.cjs](test-jornada.cjs).

A vida da espécie é fixa. [hunt.js](hunt.js) → `fecharBox` considera inimigos com linha de visão, segura a posição enquanto o grupo é eliminado e procura a próxima concentração de inimigos. `recuar` busca uma casa segura a 3 SQMs para os magos e a 5 para o Arqueiro. O bestiário tem três marcos por espécie. O último rende pontos uma vez e 5% de dano contra aquela espécie.

Para ver **Idle pronto**, ative T na caça com pelo menos 45% de vida, um minuto de automático e cinco abates comuns, o último nos 30 segundos anteriores. Ao sair ou ocultar a aba, só o personagem ativo ganha a projeção dos últimos 120 abates comuns, respeitando divisão de grupo, XP, ouro base, skills e bestiário. Sem chefes, cadeia de bônus ou itens raros durante a ausência. Se o personagem estiver treinando, o retorno consome apenas as cargas disponíveis.

A branch `preview-progressao-idle` usa dados locais separados. O Arqueiro usa o visual do Sátiro Esmeralda apenas enquanto sua arte estiver indisponível nessa prévia. Para testar, execute `RP_BALANCE_PREVIEW=1 node build.cjs` e depois `node test-jornada.cjs` com Playwright e Chromium. [test-jornada.cjs](test-jornada.cjs) confere a troca de classe, treino, box, oito horas, reabertura sem duplicar e isolamento de rede. [test-progressao.cjs](test-progressao.cjs) integra `npm test`.

<a id="entrada"></a>
### Abertura, conta e escolha de personagem

1. [index.html](index.html) começa com `body[data-cover]`. O [build](build.cjs) injeta [entrada.html](entrada.html) e [entrada.css](entrada.css), inclui a fonte [Jersey 10](jersey-10.ttf) e sua [licença](OFL-Jersey10.txt) e executa [entrada.js](entrada.js) no início do bloco 0, antes dos atalhos do jogo. O editor continua exportando os mesmos 26 blocos. O atributo `data-cover` suspende o mundo em [game.js](game.js) → `loop` e seleciona a música do altar em [audio.js](audio.js) → `scene`.
2. Para mudar a arte, abra [abertura-pixel.js](abertura-pixel.js) → `makeSky`. O letreiro fica em `title`, as ilhas em `island`, a fortaleza em `citadel` e a animação em `paint`. Os objetos do atlas vêm de [editor.js](editor.js) → `draw`, exposto como `RPKit.decor`. O Knight usa `drawCharacter` em [entrada.js](entrada.js).
3. **Heróis** e **Sobre o jogo** são públicos. A ordem, o papel, a arma e a apresentação de cada classe ficam em `stories`. As fichas leem os atributos de `classes`, as 32 habilidades de [arts.js](arts.js) → `RPCombat.book` e os ícones de [ability-ui.js](ability-ui.js) → `glyph`. Arqueiro, Samurai e Centurião usam o ícone de uma habilidade enquanto a imagem de repouso tiver só um pixel de altura. A disponibilidade na seleção continua sujeita a `RPFull.enabled` e às regras para veteranos.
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
- Em [audio.js](audio.js), `RPSom` centraliza o Web Audio. `tracks`, `defaultMap` e `scene` escolhem música e ambiente. `follow`, `blend`, `travelMusic` e `rp-hunt-travel` controlam as trocas. O Ninho da Aurora e o Poço das Mil Pupilas são subáreas sonoras de Céu e Hades.
- `cues[id][tecla]` define atraso, nome do som, volume, velocidade de reprodução e origem. `tick` observa o início das recargas. O Q dos magos é disparado por `shot` junto com o projétil. Confira `skillSound` antes de acrescentar outra chamada. `stepMob`, `wing`, `enemy`, `impact`, `remote` e `pose` tratam criaturas, asas, áudio remoto e prévias.
- O piso é classificado em [game.js](game.js) → `grass`, `earth`, `stepSound`. O som é aplicado em [audio.js](audio.js) → `step`. O menu controla música, ambiente, efeitos, habilidades, criaturas e asas.

| Banco | Uso |
|---|---|
| [audio-musicas.json](audio-musicas.json), [audio-musica.json](audio-musica.json) | Nova trilha e alternativa ElevenLabs, respectivamente |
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
| Perfil | [world-profile.js](world-profile.js) → `window.rpAccount`, `load`, `snapshot`. [world-online.js](world-online.js) → `save`, `flush`. Os ramos `Armory.dev` e `RP_LOCAL` tratam modos locais. |
| Mundo e combate | RPC `rp_world` recebe `op` e `payload`. Procure `state`, `tick`, `apply`, `registerHit`, `mirror` e `worldState`. As operações incluem `load`, `join`, `sync`, `save`, `hit`, `respawn` e `leave`. |
| Grupos e imóveis | RPCs `rp_pixel_party` e `rp_town_houses`. Veja `partyRequest`, `drawParty`, `rpHomes.send` e `homeState`. |

**Ao mexer em movimento, combate ou mapa compartilhado**, confira a versão vigente de `rp_pixel_private.world_command`, `olimpo_safe`, `olimpo_spawns` e `olimpo_shares` no Supabase. Na integração inicial foram validados 234 spawns e 27 travessias direcionadas, contando os tiles da estrada. A posição vertical global usa `yLocal + idDoPiso * 64`. O centro de uma casa em pixels é `(x * 32 + 16, yGlobal * 32 + 16)`. Compare origem e destino com a validação do servidor se o personagem for reposicionado ao trocar de andar.

Preserve as contas, os personagens, as políticas de acesso e os controles de sessão. Nunca coloque senhas, tokens de usuários, chaves administrativas ou cópias de tabelas de jogadores em commits. Para uma mudança de servidor, faça uma migração revisável com testes e plano de reversão separados do deploy do cliente.

### Integração online da Jornada

A prévia não altera o banco. Para validar a versão online, teste [progressao.sql](servidor/progressao.sql) em uma cópia isolada do servidor e use o build normal. A migração confere a função atual e os 234 spawns, preserva a proporção de vida e remove o teto antigo de 1.000. `join` informa a ausência da última classe ativa uma única vez por salvamento. `sync` retorna a hora do servidor em milissegundos. Teste troca de classe, retomada da aba, login simultâneo, inventário, passagem para 1.001, queda e reconexão. A conta ainda recebe a ficha calculada pelo cliente. Para uma economia pública, valide no servidor os ganhos, as cargas e as amostras de caça.

Para reverter em manutenção, [reverter-progressao.sql](servidor/reverter-progressao.sql) restaura a infraestrutura anterior e barra o retorno se já houver personagens acima de 1.000. Esses scripts não reescrevem as fichas. Preserve cópia anterior para validar a conversão da fração de XP antes de voltar ao cliente antigo. As migrações ficam fora de `dist`.

<a id="publicacao"></a>
## 6. Build, testes e publicação

1. Confira `git status` e a revisão atual da `main` em `rupteryarpg/rupteryagame`. Consulte o último deploy de produção em `rupteryagame` na Vercel. O outro projeto chamado `rupterya` tem finalidade diferente.
2. Edite os arquivos de origem. [index.html](index.html) é o modelo com a ordem dos 26 blocos. [build.cjs](build.cjs) injeta CSS, expande os comentários `@include` e `@json`, monta o áudio, o editor e o modelo interno `rp-source`. Preserve `data-rp-part`, `data-src`, `@@BEGIN_ENGINE@@` e `@@END_ENGINE@@`. A ordem importa porque vários módulos estendem funções globais.
3. Na raiz do repositório, execute os comandos abaixo. A opção `--bind` mantém o servidor de teste restrito à máquina local.

```sh
cd src/web
npm test
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

4. [test-source.cjs](test-source.cjs) confere mapas, coordenadas, referências, links deste guia e reconstrução do HTML pelo modelo do editor. [test-online.cjs](test-online.cjs) simula Web Audio, mudanças de área, ações das oito classes e 41 conjuntos sonoros de criaturas. Esses testes não entram em uma conta nem validam dano real no Supabase.
5. Abra o jogo servido, confira a abertura sem sessão, as oito fichas, o login antes da escolha do personagem e **Som → Nova trilha**. Com Playwright e Chromium instalados, `node test-entrada.cjs` valida o fluxo em navegador com respostas simuladas e sem tráfego para o Supabase. Para indicar o executável do Chromium, defina `CHROMIUM_PATH`. Para testes com personagem, use uma conta de teste autorizada. Percorra o portão nos dois sentidos, confira um portal de subida e outro de descida, abra F2, aplique e exporte. Verifique o inventário, uma habilidade por teclado e por toque e, se pertinente, a visão de um segundo jogador.
6. Faça commit dos fontes e deste guia quando necessário. Mantenha `dist/` fora do Git. A Vercel usa a raiz `src/web`, o comando `npm run build` e a saída `dist`. Após o envio à `main`, confira o commit indicado no deploy, o estado **Ready** e [o domínio do jogo](https://rupteryagame.vercel.app/).

**Como conferir o arquivo entregue** · Dentro de `src/web`, após o build, estas linhas comparam a resposta pública com o HTML gerado.

```sh
curl -fsSL https://rupteryagame.vercel.app/ -o /tmp/rupterya-publicado.html
cmp dist/index.html /tmp/rupterya-publicado.html
```

**Arquivos históricos** · Os arquivos `online.js`, `mobile-profile.js`, `items.html`, `items.json`, `items.svg` e `inventory-skin.webp` foram preservados para consulta. O build atual usa a lista de blocos em `index.html` e os módulos descritos acima. Para login e multiplayer, comece por `world-online.js`.

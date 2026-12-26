# História do Rupterya: o que o dono já contou

A história é do dono do jogo. Este arquivo guarda só o que ele disse, com a data. Texto novo do jogo (fala de NPC, resumo de quest, nome de lugar) parte daqui; o que for criado além disso entra como **rascunho** e só vira história quando ele aprova.

## Fatos
1. O multiverso se partiu e os pedaços foram juntados num reino só: Rupterya.
2. O mundo vive cheio de rupturas, que são portais para desbravar.
3. De cada ruptura surge um mundo. Por isso pode haver de tudo: dinossauros, aliens e o que mais vier.
4. A magia nasceu. Houve heróis, vilões e grandes reis.
5. De onde vêm as classes: Monges, de Ryukuzan; Clérigos, da cidade sagrada de Kadesh-ael; Magos, de Arka; Guerreiros, de Eldravya. Hazael é um anjo.
6. Quests (24/12/2026): são por level; têm bichos, chefe no fim e NPCs que conversam, são resgatados e explicam as rupturas. Recompensas (24/12/2026, 18:35 a 18:41 UTC): arma rara e um pet básico sorteado (vida, mana ou dano que se adapta ao herói) no 10, set no 20, jóias no 30, set no 40 e no 50.
7. Ruptura Ativa (24/12/2026): o primeiro evento de rupturas. É um mundo de dinossauros; o grupo se junta no centro da cidade, derrota as hordas e o T-Rex, que pode deixar um ovo com o filhote.

## Rascunhos à espera do dono
Criados em 24/12/2026 para as quests, em [quests.json](../src/web/quests.json):
- A Cartógrafa, que desenha o mapa das rupturas, e o Aprendiz dela.
- Nomes dos prêmios, em [premios.json](../src/web/premios.json), tirados do mundo e do chefe de cada quest: armas do Rei Gosma (10), Colosso Partido e Cidade de Pedra (20), chifres, estrela e fio do labirinto de Astério (30), Leviatã Pálido e Mar sem Fundo (40), Guarda do Grifo e Pena do Grifo (50).
- Nomes dos três pets da quest do 10, aprovados junto com os pets em 24/12/2026 (19:07 UTC): Lebre de Morvane, Mariposa de Luar e Camaleão da Ruptura.
- A palavra "emenda": o lugar onde dois mundos foram juntados. Onde ela cede, abre um rasgo.
- Nas rupturas aparecem, lado a lado, pedaços de mundos diferentes, com a emenda acesa entre eles.
- O nome, o resumo, o mundo, o resgatado e o chefe de cada uma das 26 quests.
- Toda ruptura tem quem a guarde, e a Cartógrafa segura a passagem aberta enquanto o herói está do outro lado.
- Ruptura de Morvane, os quatro trechos (o nome aparece no alto da tela): A passagem, A emenda, A gaiola e O olho.
- O que se vê lá dentro: a cripta, a cidade branca, a cidade de outro planeta, o vulcão, as montanhas de gelo, a ossada de dinossauro, a nave que caiu, a cabeça de pedra e o guarda sem cabeça. Cada um é um pedaço de mundo.
- Bichos: Ratazana da Ruptura e Vigia da Ruptura.
- Os três golpes do Olho da Ruptura: Encarar, Volta dos mundos e Chão partido.
- Trechos das rupturas do 10 ao 50, nomes e mapas do dono (pacote de 26/12/2026): Mundo de Gosma (Comportas de Verdete, Jardins de Esporos, Câmara dos Filtros, Cisterna Real); Vale dos Dinossauros (Trilha das Pegadas, Cascatas de Âmbar, Acampamento das Costelas, Vale do Âmbar); Cidade de Pedra (Via das Estátuas, Pedreira dos Titãs, Oficina do Escultor, Forja dos Gigantes); Teatro sem Céu (Galeria das Máscaras, Ilhas do Carrilhão, Bastidores da Barda, Ópera das Sombras); Arena Entre Mundos (Pátio dos Escudos, Arquibancada Suspensa, Arsenal dos Cativos, Arena do Sol Caído); Mar sem Fundo (Cais do Estige, Cemitério de Navios, Capela Submersa, Palácio dos Afogados); Noite de Duas Luas (Cripta da Lua Dourada, Passo do Firmamento, Observatório Partido, Santuário das Duas Luas).
- Bichos delas: Gosma da Ruptura, Ratazana Engolida, Raptor Jovem, Dilofossauro Jovem, Sátiro de Pedra, Ciclope de Pedra, Flautista do Teatro, Baú de Cena, Lutador Mascarado, Centauro da Arena, Marujo Afogado, Naga Pálida, Lobisomem das Duas Luas e Harpia da Lua.
- Golpes dos chefes delas: Rei Gosma (Cuspe cáustico, Coroa de lodo, Enchente), Tirano do Vale (Direto de ferro, Fratura do vale, Debandada), Colosso Partido (Martelo da forja, Núcleo partido, Tremor), Maestro sem Rosto (Dissonância, Último compasso, Holofote), Campeão Esquecido (Talho espectral, Juízo do sol, Duelo), Leviatã Pálido (Maré de presas, Abismo voraz, Anéis de água) e Fera das Duas Luas (Garras gêmeas, Eclipse duplo, Rasgo). O corpo e o nome do ataque e do especial de cada um vêm do pacote do dono (25/12/2026).
- Todas as falas das quests do 10 ao 50, em `falas` de quests.json: curtas, à espera de o dono aprovar.

Vindos dos pacotes do dono, em 26/12/2026 (nomes dele): as dungeons Campanário Partido, Enseada dos Afogados e A Praga de Nox, com os quatro andares de cada uma, os nove monstros e os chefes O Último Sineiro, Mordran, Rei da Maré, e Baltor, o Voraz. Rascunhos criados por causa delas:
- Os golpes que os chefes ganharam além do que veio no pacote, em [game.js](../src/web/game.js).
- Quest do 30, O Fio do Labirinto: o corredor novo acaba no Campanário Partido, com o Último Sineiro na saída, e "Estas joias eram de Astério" (antes, "estavam com"). Quest do 40, O Barqueiro sem Rio: a dungeon passou a ser a Enseada dos Afogados.

Criados em 24/12/2026 para a Ruptura Ativa, em [rupturas.json](../src/web/rupturas.json):
- O nome do mundo, Vale da Caldeira, e dos quatro trechos: Acampamento, Mata das Cachoeiras, Cemitério de Ossos e Boca da Caldeira.
- O nome dos bichos (T-Rex Rubro, Raptor do Vale, Dilofossauro e Tricerátops), das cinco hordas e dos golpes do T-Rex: Bote do Rubro, Pisão, Rugido da caldeira, Investida e Fúria do Rubro.
- O portal da praça mostra o mundo que está para abrir. Não há fala nem resumo de história no evento.

# Memória do criador de sons

## Aprovado pelo dono
- Sons de criatura em estilo RPG realista (bestiário atual).
- Ambiente calmo no Sylvaren (`ambientes/floresta.mp3`), que ele pediu de volta.
- (24/12/2026) As três primeiras músicas da trilha nova: Fogo baixo (Casa), Abaixo de Morvane e O machado de bronze (Minotauro). "Ok, gostei criar música para cada chefe, e para as ambientações pode seguir", com o rumo sombrio, épico e grave, e o lugar definindo o som.

## Recusado pelo dono (não repetir)
- (24/12/2026) As 11 músicas de 20/12, de 50 s, geradas: "não tô gostando", não casam com o jogo. Nada de "som tipo de Atari, aquele som blim, blim, blim".

## Pedido em aberto
- (22/12/2026) "criar os sons, dos novos monstros e também dos novos fundos".

## Proposto (esperando aprovação)
Tudo abaixo é de 22/12/2026, está no jogo na branch `visao-lateral/som` e o dono ainda não ouviu. Demonstrações em `/home/claude/work/som/final/` (fora do Git): um MP3 por mapa e um com os dez monstros em fila.

### Trilha dos outros vinte lugares e chefes (24/12/2026, no ar)
Receitas em `src/web/ferramentas/trilha/`, zero crédito. O dono liberou para o ar com "pode", sem comentar música por música: ajuste pedido depois vale mais que esta lista. A nota de cada música combina com os sinos do ambiente do lugar: Éter em ré menor (sinos em Ré, Sol e Lá), Coroa em mi bemol.

### Monstros novos (10 monstros, 74 sons)
Gravações da ElevenLabs (`eleven_text_to_sound_v3`) cortadas, afinadas como fita e somadas a golpes e passos que o jogo já tinha. A receita de cada som está em `src/web/ferramentas/som-monstros.py`.

| Monstro | Alerta | Ataque | Golpe em área | Dano | Movimento | Queda |
|---|---|---|---|---|---|---|
| Condenado | lamento rouco que desce | unha que rasga e voz rouca | não tem | gemido curto | pé descalço arrastado na cinza | último gemido e corpo que vira cinza |
| Condenado em Chamas | grito rasgado, grosso | tocha que varre, brasa estalando | não tem | grito que cai | passo com chama ao vento | grito que afunda e fogo que apaga |
| Diabrete Rubro | risada fina de goblin | cuspe de fogo | bola de fogo que bate no chão | guincho | asa de couro | grito que cai e estouro de brasa |
| Crânio Ardente | dentes que batem | estalo de dente e sopro de fogo | bola de fogo e ossos | osso oco | chama que passa | caveira que quebra e rola |
| Olho do Abismo | garganta molhada, grave | raio grave que zumbe | tentáculos rompendo a pedra | carne esmagada | carne molhada e um pouco de asa | olho que estoura e pinga |
| Ancião do Abismo | rugido fundo | cajado na pedra e magia sussurrada | tentáculos mais graves e sussurro | rosnado que cai | passo pesado de pedra | voz que afunda e cajado que cai |
| Ratazana | guincho curto e chiado | guincho e mordida | não tem | guincho | unhas na pedra | guincho que cai, corpo e patas |
| Ratazana Gigante | rosnado com guincho grosso | rosnado e mordida pesada | não tem | rosnado agudo | patas pesadas | rosnado que afunda e tombo |
| Slime | gosma que borbulha | tapa molhado e chiado de ácido | não tem | faca na gosma | arrasto grudento | bolha que estoura e derrete |
| Slime Azul | bolha d'água que sobe | balão de água pesado | não tem | bolha furada | gluglu curto | balde d'água e bolhas |

### Mapas de lado (ambiente próprio; a música é a que o mapa já tinha)
Tecidos de gravação costurados em círculo, com detalhes soltos por cima. Receitas em `src/web/ferramentas/som-ambientes.py`.

| Mapa | Laço | O que se ouve |
|---|---|---|
| Casa | 32 s | lareira, panela no fogo, vento e grilos do lado de fora, madeira que estala |
| Bosque de Sylvaren | 40 s | a `ambientes/floresta.mp3` que o dono pediu de volta, com folhas, brisa e um pássaro ou outro |
| Morvane (Cursed) | 36 s | vento em rajadas, grilos ralos, coruja, corrente e sino longe |
| Nerethis | 32 s | água na gruta, ronco de pedra, gotas com eco e almas bem ao fundo |
| Altheon | 36 s | brisa do alto, sinos de vento e andorinhas |
| Vorgath | 32 s | vento quente, terra que ronca, um estrondo, coro de almas e lamentos longe |
| Dungeon | 36 s | ronco de caverna, gotas, corrente e um bicho enorme respirando longe |

### Ambientes dos sete mapas que voltaram (23/12/2026, branch `visao-lateral/mapas-som`)
O dono ainda não ouviu. Demonstrações em `/home/claude/work/som/final/10-…` a `16-…`. Volume percebido entre −24,9 e −21,7 LUFS, como os sete primeiros; nenhum é mais parecido com outro do que o par mais parecido dos sete primeiros (Altheon e Morvane).

| Mapa | Laço | O que se ouve |
|---|---|---|
| Galerias do Esgoto (`esgoto`) | 36 s | água abafada em galeria de tijolo, goteira com eco curto, cano que engole, roda de madeira que range e bate na água, corrente, guincho de rato longe |
| Cnossos (`cnossos`) | 40 s | vento seco com areia que passa e para, cigarra, pedrinha que quica, sopro de touro longe |
| Átrio do Sol (`atrio`) | 36 s | fonte longe, pardais, pombo, estandarte ao vento, espadas de treino muito ao fundo |
| Jardins do Éter (`eter`) | 40 s | quase silêncio, brisa fina, tigela de cristal, faísca de vidro e sino de vento grave (Ré, Sol, Lá) |
| Campos das Harpias (`harpias`) | 38 s | rajada que atravessa, galho que range, asa grande que passa, gavião longe, um trovão |
| Coroa da Aurora (`coroa`) | 40 s | acorde de sino em Ré# maior que acende e apaga, brisa leve, folha, pena, sino pequeno |
| Muralhas de Kharveth (`muralhas`) | 36 s | parede que puxa e solta o ar seis vezes, ronco de pedra, raiz que range, olho úmido |

### Sons presos a lugar (laços de 8 a 10 s)
`rio`, `queda`, `lava` (ronco, bolha grossa e brasa), `lavaqueda` (massa grave com chiado), `fogo`, `fonte`, `barco` (madeira e água batendo), `vento` (rajada na fresta) e `dg` (sopro grave que sai do buraco, com sussurro e corrente).

### Altar da Encantadora (24/12/2026, branch `wiki/itens`)
Pedido: "gostei, faltou so uns efeitos sonoros". 15 sons em `src/web/ferramentas/som-altar.py`, feitos só com gravações do jogo, zero crédito. Percebido por raridade: Comum −27, Incomum −24, Raro −22, Épico −19, Lendário −15; na faixa do alto-falante de celular (acima de 400 Hz) a ordem é a mesma. A batida cai até 40 ms da luz da pedra (medido no navegador).

### O que vale para a próxima vez
- Antes de gerar som novo, compor com o que o jogo tem: cristal (`efeitos/joia`), acorde (`efeitos/lendario`, Dó maior), sopro (`efeitos/encanto` ao contrário), pedra (`magia/granito`, `passos/pedra`). As magias da Maga estão em Ré: dois semitons abaixo caem em Dó.
- Conferir o volume também acima de 400 Hz: som só grave some no celular.
- A rede bloqueia o endereço do arquivo da ElevenLabs. O caminho é o sandbox do conector com `traz-som.py --caixa`: 30,8 KB por chamada, 2 créditos cada. Som custa perto de 1,7 crédito por segundo.
- MP3 tem de ser gravado em arquivo. Escrito em pipe, ele perde o aviso do atraso e ganha 25 ms de silêncio no começo.
- Voz afinada mais de 3 semitons para baixo vira trombeta ou sirene. Fogo com muito grave vira motor. Folhas e água fervendo, gravadas, o modelo ouve como mar.
- Sem poder ouvir, a conferência é por medida e por um modelo de fala local que legenda sons (`/home/claude/work/som/ferr/ouvido.py`). Ele erra em som curto: só serve para achar o que destoa.
- **Régua do ambiente (23/12/2026):** 32 a 40 s, médio de −31 a −22 dB, pico até −5,5, e o detalhe medido contra o fundo da mesma hora (perto, +10 a +30 dB na melhor faixa; longe, +5 a +15). O Bosque aprovado é o mais calmo: −24,9 LUFS com silêncio entre as rajadas.
- Para testar sem ouvir, perguntar ao modelo local por escolha entre oito nomes acerta muito mais que pedir legenda livre.
- Vento liso vira avião; vento com muito agudo vira chuva, palma ou fogo. Precisa tremer devagar (0,1 a 2,4 Hz) e perder agudo. Ruído grave morno vira motor ou inferno.
- Acorde: a tríade maior do sino, congelada, soa celestial. Só quinta, muito agudo ou aberto demais (16 cents) soa assombrado. Tom puro sozinho vira bip ou sirene.
- Voz de bicho grande com nota (touro) vira motor: trocar as notas por ruído deixa o sopro.
- Tons das músicas: `ceu` Sol maior, `ninho` e `poco` Ré#, `altar` Dó maior ou Mi menor, `campos-orcs` Lá, `subterraneo` Dó maior ou Lá menor, `olimpo` Ré maior.
- O MP3 decodificado não bate igual nas duas pontas do laço: girar o círculo e escolher a melhor volta tira o degrau. `bosque` e `altheon` ainda têm um degrau pequeno.
- Preço real na ElevenLabs: 1,6 crédito por segundo de som e perto de 2 por chamada do sandbox.
- Medidores prontos em `/home/claude/work/som/amb2` (fora do Git): `regua2.py` (tabela), `parecidos.py` (par a par), `detalhes.py` (detalhe contra o fundo), `estalos.py` (volta do laço), `folga.py` (ambiente contra a luta), `prova5.py` (teste por escolha).
- Mais fracos dos sete, na minha medida: o acorde da Coroa, que na rajada ainda puxa para o assombrado, e a asa das Harpias e o pano do Átrio, que o modelo confunde com passos.

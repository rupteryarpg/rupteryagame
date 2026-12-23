# Memória do criador de sons

## Aprovado pelo dono
- Sons de criatura em estilo RPG realista (bestiário atual).
- Ambiente calmo no Sylvaren (`ambientes/floresta.mp3`), que ele pediu de volta.

## Recusado pelo dono (não repetir)

## Pedido em aberto
- (22/12/2026) "criar os sons, dos novos monstros e também dos novos fundos".

## Proposto (esperando aprovação)
Tudo abaixo é de 22/12/2026, está no jogo na branch `visao-lateral/som` e o dono ainda não ouviu. Demonstrações em `/home/claude/work/som/final/` (fora do Git): um MP3 por mapa e um com os dez monstros em fila.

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

### Sons presos a lugar (laços de 8 a 10 s)
`rio`, `queda`, `lava` (ronco, bolha grossa e brasa), `lavaqueda` (massa grave com chiado), `fogo`, `fonte`, `barco` (madeira e água batendo), `vento` (rajada na fresta) e `dg` (sopro grave que sai do buraco, com sussurro e corrente).

### O que vale para a próxima vez
- A rede bloqueia o endereço do arquivo da ElevenLabs. O caminho é o sandbox do conector com `traz-som.py --caixa`: 30,8 KB por chamada, 2 créditos cada. Som custa perto de 1,7 crédito por segundo.
- MP3 tem de ser gravado em arquivo. Escrito em pipe, ele perde o aviso do atraso e ganha 25 ms de silêncio no começo.
- Voz afinada mais de 3 semitons para baixo vira trombeta ou sirene. Fogo com muito grave vira motor. Folhas e água fervendo, gravadas, o modelo ouve como mar.
- Sem poder ouvir, a conferência é por medida e por um modelo de fala local que legenda sons (`/home/claude/work/som/ferr/ouvido.py`). Ele erra em som curto: só serve para achar o que destoa.

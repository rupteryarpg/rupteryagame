# Memória do criador de itens

## Regras do dono (24/12/2026, nas palavras dele)
- **Dois sorteios.** "comum vem uma só mas essa 1 só ela pode vim de comum a lendario, exemplo encantei veio comum (um slot só) porém o encantamento veio lendario". "o raro vem duas o epico vem 3 e o lendario vem 4. e dentro desses podem vim de comum a lendario os buffs".
- **Mais bônus.** "chance de sangramento dano de habilidade + etc. pode aumentar os leques de buffs."
- **Arma dá dano, armadura dá defesa.** "nas armas sempre dano nas armaduras defesa com chance de vim dano de ataque ou magico". O dano da própria arma é o mais comum, "mas pode ser que d=er um adicionaal de dano magico + 10 etc ou true damage + 10".
- **Raridade na cor.** "mostrar a raridade na cor."
- **Tela grande.** "acho que a tela de encantamento ta muito pequena acho melhor dar pra puxar o item do inventario e colocar lá dentro dando mais espaço para a tela".
- **Wiki no lugar do Catálogo.** "eu nao quero que exista um catalogo dentro mas sim uma wiki dos itens e o nome do monstro onde pode dropar e o level, o catalogo pode sair". Black market fica para depois.
- **De onde cai.** "itens de bosses só devem cair de bosses e bosses ecos, nao deve cair itens miticos nas hunts apenas epicos lendarios e miticos devem ser de bosses e bosses de dungeons". A tabela está em "De onde cai o quê" (`src/web/MAPA-DO-PROJETO.md`).
- **Brinco acabou.** "os brincos sairam do game". Capa, cinto e pulseira também não têm mais lugar: não criar peça nesses espaços.
- **Dungeon.** "todas as dungeons devem ser calibradas para aparecera partir do level 30 se eu tenho level 100 e entro na hunt ela vai se calibrar para o meu level pode aumentar o dano do boss na dungeon a chance de drop pode continua a mesma".
- Menos letra e mais ícone; textura do jogo, nada com cara de papel; sem imagem da ElevenLabs.

## Proposto (esperando aprovação)

### 24/12/2026: quedas separadas e dungeon no nível de quem entra (branch saque/chefes-e-dungeons)
- A parte do Lendário e do Mítico nas hunts foi para o Épico (6% virou 9%). A chance de cair não mudou.
- Buraco aberto pela regra: não existe Épico acima do nível 53, então hunt acima disso não solta equipamento do nível dela.
- O Senhor do Abismo perdeu a peça de 15% (Brinco de Sangue): precisa de outra no lugar, com `fonte` `w_demon` e a versão do Eco.

### 24/12/2026: encantamento em dois sorteios (branch encantamento/dois-sorteios)
- Quantidade: Comum e Incomum 1, Raro 2, Épico 3, Lendário 4. Cada bônus tira a própria raridade na mesma tabela (55, 28, 12, 4 e 1%).
- O selo vale nos dois sorteios: +1% por grau em cada raridade acima de Comum.
- Os bônus de uma peça são sempre diferentes; resistência e adicional só repetem com outro tipo.
- Armadura: 80% defesa, 20% ataque ou dano mágico. Anel e colar: metade dano, metade defesa. Dano verdadeiro é o mais raro da arma (3%).
- Peça encantada antes continua valendo com o bônus que tinha.
- Limites: penetração 60%, bloqueio 50%, esquiva 30%, defesa contra Elite e chefe 50%.

Aprendido:
- Em item de nível baixo, número inteiro dava o mesmo valor em raridades diferentes: porcentagem leva uma casa e número cheio sobe pelo menos 1 por raridade.
- O sangramento é do servidor (guarda em `combate.estado.sangra`) e cobra no `sync`, mesmo sem golpe novo. Prender à geração da criatura, senão a que nasce no lugar herda.
- A ficha do item dentro de uma janela `dialog` precisa dos estilos com `:is(#kt,#kt-encanto)`, senão sai sem moldura.
- No celular em pé o altar mostra só o miolo (260 dos 320 px): nada importante fora dele.

### 24/12/2026: wiki e sons do altar (branch wiki/itens)
- "gostei, faltou so uns efeitos sonoros" (sobre o encantamento novo, já no ar): APROVADO o encantamento; os sons são o pedido novo e esperam a aprovação dele.
- Wiki pronta: `wiki.js`, `fontes.js` e o teste `servidor/teste/fontes.cjs`. Toda mudança de saque no servidor passa por `fontes.js`.
- Achado, sem mexer: monstro acima do nível 102 solta qualquer peça da raridade sorteada, até de nível 1, porque o servidor prefere nível ≥ limite − 30 e as peças param no 75. Corrigir é regra de servidor e precisa do sim dele.
- 27 espólios não têm fonte hoje (pena-branca, carvao, moedas-de-ouro...) e ficam fora da wiki.

### 24/12/2026: peças das quests (branch itens/premios-das-quests)
- 40 ícones: 7 armas do Rei Gosma (nível 10), sets do Colosso Partido e da Cidade de Pedra (20), jóias de Astério (30), Leviatã Pálido e Mar sem Fundo (40), Guarda e Pena do Grifo (50). Os nomes são rascunho para o dono aprovar.
- Tudo parte de ícone do jogo com outro material; a marca de cada mundo entra por cima. Guardados fora do jogo, em `/rupterya/premios-das-quests` da pasta do projeto: 21 armas e dois sets que o dono achou demais ("se nao vai fazer itens demais").
- Aprendido: `paleta()` junta a cor mais rara e apaga detalhe pequeno (luz da rachadura, musgo). Reduza a pedra a 9 cores antes e o detalhe sobrevive.
- Aprendido: colar peça com contorno por cima da lâmina vira adesivo. Junte sem contorno (`gruda`) e feche o contorno no fim.

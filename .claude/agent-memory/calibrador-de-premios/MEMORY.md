# Memória do calibrador de prêmios

## Regras do dono (24/12/2026, nas palavras dele)
- **Por que existe.** "os brincos sairam do game, preciso de novos itens, para as quets itens que façam sentido as pessoas quererem fazer quest e que ajudam na progressão do cara"; "para ele pegar level 50 agora vms fazer a quest etc pra pegar um set do level 50 e dps ir pra hunt ocm mais segurança"; "crie um agente para ver cada item nosso, as quests que estão sendo construidas, ver como funcionam para calibra as recompensas".
- **Poucos itens.** "não calma, [...] level 20 o primeiro set, level 40 o segundo set e level 50 o terceiro set [...] se nao vai fazer itens demais"; "exemplos joias faça para o level 30".
- **O que ajuda em cada nível.** "fazer itens que vão ajudar na evolução quest level 10 o primeiro item a arma rara, level 20 armadura level 30 os aneis".
- **Pet na quest do 10.** "podemos criar pets basicos para quest de level 10 junto com arma, que da regen de mana, regen de vida ou ataque [...] deve vim aleatoriamente [...] assim a gente introduz os pets e explica sobre eles"; "o pet de dano ele é dano adaptativo se vc é mago ele da dano magico se vc é guerreiro ou arqueiro sei la, ele da dano fisico".
- **Item de chefe é de chefe.** "itens de bosses só devem cair de bosses e bosses ecos, nao deve cair itens miticos nas hunts".

## Proposto (esperando aprovação)
- Prêmios: 1, 5 e 15 Ferro Ritual e selos; 25, 35 e 45 Aço Estelar e selos; 10 arma rara e pet; 20, 40 e 50 set; 30 dois anéis e um colar.
- Set do 20 Raro (`forca` 1,6), do 40 Épico (0,88, resiste a veneno), do 50 Épico (0,82, resiste a sombra): os elementos são os das hunts seguintes.

## Aprendido
- Viking e Anão não têm armadura de hunt entre o nível 10 e o 53; o Mago não tem armadura entre o 1 e o 22. Por isso o set do 40 dá um pulo maior para eles.
- Quase toda a segurança vem da vida das peças (`VIDA_PECA`), não da defesa.
- `needXP` do jogo lê o nível do herói na tela: em ferramenta, use a conta 50n² − 150n + 200.
- Peça nova entra depois dos empréstimos de classe em `armory.js`; antes, a Clériga ganharia também o cajado do Mago.

# Rupterya — integração da mesa de batalha

Projeto validado no Godot 4.7.1. A cena inicial é `scenes/combat/battle_table.tscn`.

## Fonte de verdade preservada

- `reference/rupterya_cronicas.html`: protótipo original.
- `reference/RUPTERYA_REGRAS_FONTE.md`: regras extraídas do protótipo.
- `scripts/combat.gd`, `scripts/character.gd` e `data/`: combate, classes, raças, itens, contratos, resistências e mini-bosses já existentes.
- `tests/test_rules.gd`: 106 verificações da implementação original.

## Sistemas integrados nesta versão

- `scripts/systems/battle_engine.gd`: D20, crítico confirmado, combate desacoplado, prata contra vampiros, cinto rápido, bloqueio do cavalo/equipamento, fuga com custo de 12 de Moral, reinício integral e sacolas individuais.
- `scripts/systems/world_systems.gd`: encontros ocultos, raros/mini-bosses, dia/noite, Medalha Midnight, Sangue Real/Malachor, linhagem vampiro, percepção SAB/INT oculta, reputações/world flags, Edric por quatro missões, pet/companion solo, estalagem, maestria e PT/EN.
- `scripts/battle_table_ui.gd`: mesa horizontal com aliados à esquerda e inimigos à direita, cartas 2D temporárias, alvo, ataque, poção, fuga, cavalo, retorno, sacolas e relógio.
- `tests/test_new_systems.gd`: 13 verificações automatizadas.

## Fluxo jogável

1. O encontro só é revelado quando começa.
2. Em combate, `CAVALO` fica bloqueado e apenas o cinto pode ser usado.
3. `FUGIR` custa 12 de Moral, abandona sacolas e restaura inimigos.
4. Fora do combate, use `CAVALO` para equipar a Espada de Prata e `VOLTAR`.
5. Após a vitória, abra as sacolas; o conteúdo pode ir à mochila ou ao cavalo.
6. `+4 HORAS` demonstra o relógio e o gatilho da Medalha Midnight.
7. `PT / EN` alterna os comandos centrais.

## Validação

- Cena principal: carregou sem erro de script ou execução.
- Base original: 106 passaram, 0 falharam.
- Sistemas novos: 13 passaram, 0 falharam.

O aviso de certificado raiz no modo headless pertence ao ambiente isolado do Windows e não ao projeto.

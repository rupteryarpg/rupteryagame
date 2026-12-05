# RUPTERYA — Regras do Sistema

Documento único das regras implementadas. Todos os números vivem em `balance.config`
(`data/balance.json` no projeto Godot, constante `BALANCE` no protótipo HTML).
Nenhuma regra deve ser fixada no código.

---

## 1. Criação de personagem

| Etapa | Escolha | Efeito |
|---|---|---|
| 1 | Nome | Identidade. Mínimo 2 letras. |
| 2 | Raça | Aplica **apenas** a passiva racial. |
| 3 | Reino | Define quais tradições de combate estão disponíveis. |
| 4 | Classe regional | Define armas, armaduras, recurso e habilidades. |
| 5 | Atributos | Distribui 6 pontos sobre a base de 2 em cada. |
| 6 | Confirmar | Personagem é salvo na vaga. |
| Nv. 5 | Profissão | Ofício econômico, separado da classe. |

Raça, reino e classe são independentes: um Orc pode ser Necromante de Fioravelle.

---

## 2. Atributos

| Atributo | Função |
|---|---|
| **FOR** | Dano físico pesado, carga, testes atléticos. |
| **DES** | Precisão, armas ágeis, esquiva, iniciativa, crítico físico. |
| **CON** | Vida máxima, resistência física, veneno, sangramento. |
| **INT** | Dano e potência mágica, runas, identificação. |
| **SAB** | Mana, cura, escudos, técnicas espirituais, resistência mental. |
| **PRE** | Moral, liderança, influência, reputação, recompensa em ouro. |

**Separação mágica:** INT move a potência ofensiva; SAB move Mana, cura, escudos e duração espiritual.

### Fórmulas derivadas

```
Vida      = 56 + classe + CON×7   + (nível−1)×9   + equipamento
Recurso   = 18 + classe + SAB×5   + (nível−1)×5   + equipamento
Defesa    =  6 + classe + (nível−1)×0,9           + equipamento
Dano mín  =  4 + classe + (nível−1)×1,1           + arma
Dano máx  =  9 + classe + (nível−1)×1,9           + arma
Crítico   =  3% + classe + DES×0,5% + itens + raça
Esquiva   =  2% + classe + DES×0,35% + itens
Poder Mágico = 1 + INT×2% + itens
Espiritual   = 1 + SAB×2%
ATQ MAG   = INT×1,5 + classe/4 + itens
ATQ FIS   = (dano mín+máx)/2 + FOR×1,2 + DES×1,0
```

Pontos por nível: **3**. Curva de XP: `55 × nível^1,42`.

### Composição visível

Toda estatística mostra de onde vem cada parcela — base, classe, atributo, nível, raça e cada peça
de equipamento. A soma das fontes é obrigatoriamente igual ao total exibido (há teste automatizado).

---

## 3. Passivas raciais

A raça **não concede nenhum bônus de atributo**. Só a passiva abaixo.

| Raça | Passiva | Regra | Config |
|---|---|---|---|
| Humano | Aprendizado Humano | +5% de XP total recebido | `HUMAN_XP_MULTIPLIER: 1.05` |
| Elfo | Precisão Élfica | +10 pontos percentuais de **chance** de crítico | `ELF_CRIT_CHANCE_BONUS: 0.10` |
| Orc | Fúria Orc | Com ≤50% da vida, +20% de dano causado; desliga ao voltar acima | `ORC_FURY_HP_THRESHOLD: 0.50` · `ORC_FURY_DAMAGE_MULTIPLIER: 1.20` |
| Feral | Contra-Ataque Instintivo | 30% de chance de contra-atacar ao sofrer dano; **não encadeia** | `FERAL_COUNTER_CHANCE: 0.30` |
| Fada | Essência Mágica | +5% de poder mágico total | `FAIRY_MAGIC_POWER_MULTIPLIER: 1.05` |
| Djin | Essência Arcana | +5% de poder **somente Arcano** | `DJIN_ARCANE_POWER_MULTIPLIER: 1.05` |

**Camadas de poder:** classe e raça multiplicam separadamente.
Necromante Fada em magia Necro: `1,05 (classe) × 1,05 (raça) = 1,1025`.

---

## 4. Reinos e classes regionais

| Reino | Classes |
|---|---|
| Eldravia | Lanceiro · Guerreiro de Espada e Escudo · Arqueiro |
| Neferash | Mago Djin · Guerreiro das Duas Lâminas · Ladino das Areias |
| Khardrun | Anão do Machadão · Balesteiro de Dro Khar · Guardião de Escudo |
| Ryukazan | Samurai · Caçador de Oni · Mago Dracônico · Monge Dracônico · Monge Espiritual |
| Fioravelle | Hemomante · Ilusionista · **Necromante** |
| Amazrya | Arqueiro Élfico · Arqueiro da Floresta · Guardião das Fadas |
| Corvheins | Ladino das Sombras · Arqueiro Venenoso · Ladino Venenoso |
| Kadesh-Ael | Sacerdote · Clérigo · Paladino |
| Dustfall | Pistoleiro · Duas Pistolas · Escopeteiro de Cano Cerrado |
| Facenegra | — (só caçadas) |

Cada classe declara um **ClassEquipmentProfile**: `allowedWeaponTypes`, `allowedArmorTypes`,
`allowedShieldTypes`, `allowedAmmoTypes`. A permissão vem sempre dos dados — nunca de `if(classe)`.

**Velocidade de ataque** (`speed`) é o preço do dano por golpe: Arco Longo 0,55 · Balestra 0,66 ·
Escopeta 0,70 · Ladino 1,12. Quem bate mais forte bate menos vezes.

---

## 5. Habilidades: preparação, cooldown e custo

Cada habilidade declara:

```
SkillDefinition {
  k                 nome
  costPct           fração do recurso máximo
  cast              turnos de PREPARAÇÃO antes de executar
  cd                turnos de COOLDOWN depois de executar
  interruptible     se a preparação pode ser cancelada por controle
  telegraphed       se o campo anuncia o golpe
  target            SELF | SINGLE_ENEMY | ALL_ENEMIES
  scaling           coeficientes FOR/DES/INT/SAB
  mul, hits, aoe, pierce, poison, curse, summon, buff, healPct, shieldPct
}
```

### Faixas de custo

| Categoria | Preparação | Custo (% do recurso máximo) |
|---|---|---|
| Ataque básico | 0 turnos | 0 |
| Habilidade leve | 0–1 turno | 12% |
| Habilidade média | 1 turno | 20% |
| Habilidade pesada | 2 turnos | 30% |
| Ultimate | 2–3 turnos | 42% |

### Ordem de resolução

```
PREPARA (cast) → EXECUTA → entra em COOLDOWN
```

Preparação e cooldown são coisas diferentes. Durante a preparação as outras habilidades ficam
travadas; o jogador pode **manter** ou **cancelar** (cancelar devolve 50% do recurso).

### Interrupção

| Situação | Resultado |
|---|---|
| Stun em habilidade `interruptible` | Cancela a preparação |
| Morte | Cancela |
| Dano normal | **Não** cancela |
| Habilidade não interrompível | Resiste |
| Cancelamento voluntário | Permitido, devolve metade do recurso |

### Ranks

| Rank | Nível | Ganho |
|---|---|---|
| 1 | 1 | Versão básica |
| 2 | 3 | +8% de coeficiente |
| 3 | 5 | +8% e −1 de cooldown |
| 4 | 7 | +16% e −1 de cooldown |
| 5 | 9 | +16%, −1 cooldown e −1 turno de preparação (só onde cabe) |

Nunca melhora tudo ao mesmo tempo.

---

## 6. Combate

### Uma ação, uma rolagem de D20

- Ataque comum, habilidade de alvo único e habilidade em área rolam **um único D20 por ação**.
- Uma habilidade em área reutiliza o mesmo resultado contra todos os alvos atingidos.
- Uma habilidade com vários acertos também reutiliza o resultado nos seus acertos.
- Rolagens adicionais só existem quando a própria habilidade declara uma exceção.
- Para uma sequência especial de três disparos, `hits: 3` executa os três impactos e
  `extra_roll_hit: 3` faz apenas o terceiro disparo rolar outro D20. Nesse acerto, o resultado
  e o dano do segundo D20 são somados aos da rolagem original.

### Mitigação por curva (nunca imunidade)

```
Dano no inimigo  = dano × (1 − min(0,60 ; defesaAlvo/(defesaAlvo+45)))
Dano no jogador  = dano × (1 − min(0,65 ; defesa/(defesa+55)))
```

### Crítico

`multiplicador 1,85`. Chance = base + classe + DES + itens + raça + Concentração.

### Tipos de dano × família do alvo

| Tipo | Humanoide | Besta | Morto-vivo | Demônio | Vampiro | Construto | Espírito | Aberração |
|---|---|---|---|---|---|---|---|---|
| Físico | 1,00 | 1,00 | 1,00 | 1,00 | 1,00 | 0,90 | 0,85 | 1,00 |
| Arcano | 1,00 | 1,00 | 1,05 | 1,00 | 0,95 | 1,10 | 1,15 | 1,05 |
| Sagrado | **0,65** | 0,80 | **1,40** | **1,40** | **1,50** | 0,85 | 1,35 | 1,25 |
| Necro | 1,20 | 1,10 | **0,55** | 0,85 | 0,70 | 0,80 | 1,05 | 1,15 |
| Fogo | 1,00 | 1,15 | 1,25 | 0,70 | 1,30 | 0,90 | 0,95 | 1,10 |
| Gelo | 1,05 | 1,10 | 0,90 | 1,20 | 1,00 | 1,00 | 0,95 | 1,05 |
| Natureza | 1,05 | 1,25 | 0,85 | 0,90 | 0,90 | 0,80 | 1,00 | 1,00 |
| Raio | 1,05 | 1,00 | 1,00 | 1,00 | 1,00 | **1,40** | 1,10 | 1,15 |

### Resistências naturais por família

Morto-vivo 45% Necro e 20% Gelo · Vampiro 35% Necro · Demônio 35% Fogo · Espírito 25% Físico ·
Construto 30% Necro · Aberração 15% Arcano.

Por isso **Necro não é grátis contra mortos-vivos**: 0,55 na tabela mais 45% de resistência.

### Moral

Multiplica o dano entre 0,85 (moral 0) e 1,10 (moral 100).

---

## 7. Itens

### Template × Instância

`ItemTemplate` define objeto, slot e permissões. `ItemInstance` carrega raridade, nível do item,
afixos rolados, durabilidade e vínculo. Duas espadas do mesmo template nunca são iguais.

### Slots

```
Colar    Cabeça   Capa
Arma     Peitoral Escudo
Mãos     Coxas    Munição
Anel I   Botas    Anel II
```

### Raridade define quantidade E tier

| Raridade | Afixos | Tiers | Peso |
|---|---|---|---|
| Comum | 1 | T1 | 52 |
| Incomum | 2 | T1–T2 | 28 |
| Raro | 3 | T2–T3 | 14 |
| Épico | 4 | T3–T4 | 5 |
| Lendário | 5 + efeito especial | T4–T5 | 1 |

### Tabela de tiers

| Tier | Atributo | Vida | Resistência | Crítico | Recurso | Dano |
|---|---|---|---|---|---|---|
| T1 | +1 | 10–18 | 2–4% | 1% | 8–14 | 1–2 |
| T2 | +2 | 19–30 | 5–7% | 2–3% | 15–24 | 3–4 |
| T3 | +3 | 31–45 | 8–10% | 4–5% | 25–36 | 5–7 |
| T4 | +4 | 46–65 | 11–13% | 6% | 37–52 | 8–10 |
| T5 | +5 | 66–90 | 14–16% | 7–8% | 53–70 | 11–14 |

### Regras de geração

- Nenhum afixo duplicado no mesmo item.
- Pool preferencial por slot em 75% das rolagens; 25% de qualquer afixo compatível.
  Capacete tende a INT/SAB e resistências; peitoral a Vida/CON/defesa; botas a DES/esquiva.
- **Teto global de resistência: 70%**, mesmo empilhando peças.
- Efeito lendário muda estilo (gatilho, economia de recurso), não infla dano.
- Um item nunca é melhor em todo cenário: elmo com Holy Resist vence em Kadesh-Ael,
  elmo com Necro Resist vence em Facenegra.

---

## 8. Caçadas

```
Kingdom → City → HuntZone → HuntContract
```

**Nenhum reino pertence a uma faixa de nível.** Todos cobrem Nv.1 a Nv.10; o contrato define a
dificuldade. Os inimigos escalam dentro da faixa do contrato (`clamp(nívelDoJogador, a, b)`).
Acima do teto o contrato fica *trivial* e paga 35%.

**Nível de Caça** (Aprendiz → Mestre Caçador): +1 por contrato comum, +2 por especial,
+4 por chefe, 0 por trivial. Contratos podem exigir um posto mínimo.

---

## 9. Mini-Bosses

| Regra | Valor |
|---|---|
| Chance em caçada normal | 18% (×1,4 em caçada especial) |
| Chance em contrato de chefe | 0% |
| Família | Sempre a mesma do encontro |
| Vida / Dano / Defesa | ×2,2 · ×1,35 · ×1,4 (mais o arquétipo) |
| XP / Ouro | ×2,2 · ×2,4 |
| Habilidades | Próprias, com cast e telegraph |
| Chance de drop assinatura | 35% |

Exemplo — **Rei Xamã Goblin** (família Goblin, conjurador): Rajada Xamânica (1 turno),
Totem da Tribo (2), Maldição Verde (1), Fúria do Rei (2).
Assinatura: **Cajado do Rei Xamã** — Lendário, +5 INT, +8% Poder Mágico, +12% Resist. Natureza,
+dano, efeito *Herança do Totem* (magias de Natureza custam 15% menos).
Assinaturas nascem `BIND_ON_PICKUP` e `tradable: false`.

---

## 10. Personagens e vagas

```
usedSlots      = personagens com status ACTIVE
availableSlots = maxCharacterSlots − usedSlots
```

Exclusão é **soft delete**: `status = DELETED` + `deletedAt`. Um personagem DELETED
não aparece na seleção, não ocupa vaga e não entra no jogo.

Transação de exclusão:

1. Buscar o personagem e validar o dono.
2. Bloquear se estiver em estado impeditivo (em combate).
3. `status = DELETED`, `deletedAt = agora`.
4. Soltar guilda e cancelar anúncios ativos no Market.
5. Recalcular vagas usando **apenas** ACTIVE.
6. Interface atualiza sem exigir logout.

A confirmação mostra nome, classe e nível, e o botão nomeia o personagem.

---

## 11. Guildas

`Guild` · `GuildMember` · `GuildRole` · `GuildPermission` · `GuildTreasury` · `GuildTreasuryLog`.

Permissão **não** vem do nome do cargo: cada cargo tem 9 flags independentes
(convidar, remover, promover, gerenciar guilda, gerenciar cargos, criar grupo,
depositar, sacar, iniciar missão). Cargos padrão: Líder, Oficial, Veterano, Membro, Recruta,
mas o sistema aceita cargos novos.

XP de guilda: caçada comum ×1 · especial ×2,5 · chefe ×6 · dungeon ×4 · missão de guilda ×8 ·
evento de reino ×5 · depósito 1 por 10 de ouro. Toda movimentação do tesouro é registrada.

---

## 12. Market Global

Mercado entre jogadores, com escrow. O item sai da mochila e vira `MARKET_ESCROW`;
só volta se cancelado ou expirado.

| Regra | Valor |
|---|---|
| Taxa de anúncio | 2% (mínimo 1 ouro), cobrada na hora |
| Taxa de venda | 5% sobre o valor, descontada do crédito |
| Duração do anúncio | 48 horas |
| Status | ACTIVE · SOLD · CANCELLED · EXPIRED |

**O Market nunca cria ouro** — apenas transfere comprador → vendedor.
Ouro entra por missões, caçadas, chefes e eventos; sai por estalagem, NPCs, craft e taxas.

Filtros: nome, categoria, slot, raridade, nível, preço, tipo de dano e
"mostrar apenas itens utilizáveis". Ordenação por preço, recência, raridade e nível.

---

## 13. Ranking e Elos

**Poder Global** soma nove fontes: nível ×42, dano médio ×6,5, vida ×1,15, defesa ×8,
recurso ×0,8, crítico/esquiva ×6/×5, valor do equipamento ×0,35, nível de caça ×110 e
nível da guilda ×25.

| Elo | Poder | Título |
|---|---|---|
| F | 0 | Registrado |
| E | 520 | Batedor |
| D | 820 | Contratado |
| C | 1.200 | Veterano |
| B | 1.700 | Renomado |
| A | 2.300 | Lendário |
| S | 3.000 | Nome do Continente |

**Mesa dos Dez**: os dez maiores poderes do continente. Rankings separados por classe.
Temporada de 30 dias.

---

## 14. Profissões

Escolhidas no nível 5, independentes da classe (um Orc Mago pode ser Ferreiro):
Ferreiro, Alquimista, Herbalista, Minerador, Caçador, Erudito, Encantador, Joalheiro,
Curtidor, Cozinheiro, Carpinteiro, Artesão de Arcos, Artesão de Balestras.

Receitas e coleta ainda não implementadas.

---

## 15. O que ainda não existe

- Party/grupo, combate cooperativo, Guild War e PvP.
- Craft e coleta das profissões.
- Consumo de munição por disparo (hoje é aljava com bônus passivo).
- Durabilidade e reparo (o campo existe, nada o consome).
- Especializações do Samurai (Kenshi/Ronin) — registradas, sem efeito.

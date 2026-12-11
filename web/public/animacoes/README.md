# Biblioteca de animações (Laboratório)

Animações organizadas por classe, para qualquer personagem do jogo: herói ou NPC.
Para ver e comparar, abra o laboratório em `/arte/laboratorio.html` (no jogo publicado ou com `npm run dev` em `web/`).

## Pastas

| Pasta | Para quem |
|---|---|
| `magos/sem-cajado/` | Magos com as mãos livres (feitiços, invocações) |
| `guerreiros/uma-espada/` | Uma espada, com ou sem escudo |
| `guerreiros/duas-espadas/` | Uma lâmina em cada mão |
| `guerreiros/duas-maos/` | Machado, martelo, espadão ou clava com as duas mãos |
| `lutadores/maos-livres/` | Socos, chutes e esquivas, sem arma (Monge) |
| `arqueiros/arco/` | Arco |
| `atiradores/pistola/` | Revólver ou pistola |
| `comum/todos/` | Correr, parado, dano, morte e esquiva: servem para todas as classes |

Os magos **com cajado**, o Guerreiro, a Ninja, o Monge, a Arqueira, o Cowboy e os monstros também mostram no
laboratório os clipes que já estão dentro dos próprios modelos do jogo (`web/src/modelos/<Nome>.glb`).
No jogo ninguém anda: os personagens só correm, por isso os clipes `Walk` ficam fora da lista.

## Arquivos

- Um `.glb` por clipe, só com os ossos e a animação (sem malha, sem textura): de 11 a 61 KB cada, 2,4 MB no total.
- Esqueleto do jogo: nomes do Mixamo sem o prefixo `mixamorig:` (`Hips`, `Spine`, `LeftArm`...), repouso em T,
  base nas medidas do Monge. Rotação de todos os ossos e posição do quadril, 30 quadros por segundo.
- `catalogo.json` lista as classes, as variantes e cada clipe (nome, tipo, duração, de onde veio no Meshy,
  quanto o personagem se desloca). O laboratório lê esse arquivo.

Como os nomes dos ossos são os mesmos em todos os personagens, um clipe toca em qualquer um deles: o laboratório
aplica a rotação de cada osso em relação ao repouso do personagem e escala o quadril pela altura dele.

## Acrescentar animações

1. No Meshy, em **Animar**, adicione as animações da biblioteca num personagem com rig (até 20 por vez:
   o Meshy só baixa as 20 adicionadas por último).
2. Baixe em **glb**, esqueleto **Mixamo**, animação **Tudo Adicionado**.
3. Registre cada animação nova em `LIB`, em `web/ferramentas/pipeline/animacoes_meshy.py`
   (pasta, nome do arquivo, nome em português, tipo e se repete).
4. Rode na raiz do repositório:

```bash
python web/ferramentas/pipeline/animacoes_meshy.py caminho/do/arquivo.glb
```

O script converte para o esqueleto do jogo, grava os `.glb` nas pastas acima e atualiza o `catalogo.json`.

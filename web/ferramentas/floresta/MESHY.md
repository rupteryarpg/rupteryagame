# Floresta: arte dos goblins, orcs e trolls no Meshy

Os monstros da Floresta entram no jogo com modelos provisórios (o Goblin e o Goblin Bruto pintados e maiores).
Quando os modelos do Meshy ficarem prontos, eles trocam os provisórios sem mudar mais nada no código.

## Como gerar cada um

1. No Meshy, use **Imagem para 3D** com uma imagem de referência (pode ser gerada no próprio Meshy em Texto para Imagem
   com o texto abaixo) ou **Texto para 3D** com o mesmo texto.
2. Use a mesma configuração dos heróis: estilo low-poly estilizado, malha baixa, textura de cor única (sem PBR),
   **pose em T, braços abertos, pernas retas, de frente, sem arma na mão** (a arma é um modelo separado).
3. Baixe em **GLB**. Para as animações, use Animar → Baixar → glb com esqueleto Mixamo ("Tudo Adicionado"):
   Parado, Andar, Correr, Ataque, Dano e Morte (o Xamã também com "Feitiço").
4. Ponha o arquivo em `web/ferramentas/pipeline/meshy/fonte/<Nome>_meshy.glb` (essa pasta fica fora do git) ou
   mande o arquivo aqui no chat, e eu faço o resto: `meshy_prep.py`, `charbuild.py`, `exportar_monstros.py` e
   `npm run modelos`.

Plano grátis do Meshy: os modelos saem com licença CC BY 4.0 (precisa dar crédito ao Meshy nos créditos do jogo).

## Tamanho em relação aos heróis

| Monstro | Altura (herói = 1) |
|---|---|
| Goblin, Goblin das Facas, Xamã Goblin | 0,7 |
| Goblin Bruto | 0,9 |
| Orc | 1,2 |
| Orc da Marreta | 1,3 |
| Troll | 1,6 |
| Chefes | o mesmo modelo, o jogo aumenta o tamanho |

## Textos (cole no Meshy)

Base comum (vai no fim de todos): `low-poly stylized game character, same art style as a fantasy RPG hero set,
flat hand-painted colors, clean silhouette, T-pose, arms straight out, legs straight, front view, empty hands,
no weapon, no base, full body`

- **Goblin**: `small goblin scavenger, green skin, big pointed ears, hunched, ragged brown cloth and a leather belt,
  bare feet` + base
- **Goblin das Facas (GoblinFacas)**: `small lean goblin rogue, green skin, dark hood, crossed leather straps with
  knife sheaths on the chest, wraps on the forearms` + base
- **Goblin Bruto (GoblinBruto)**: `stocky muscular goblin brute, dark green skin, bone shoulder pad, crude iron
  plates tied with rope, thick arms` + base
- **Xamã Goblin (GoblinXama)**: `old goblin shaman, pale green skin, feather and bone headdress, purple tattered
  robe, necklace of small skulls and beads, glowing purple runes on the arms` + base
- **Orc**: `orc warrior, grey-green skin, broad shoulders, small tusks, leather and chain armor, fur on the
  shoulders, topknot hair` + base
- **Orc da Marreta (OrcMarreta)**: `huge orc berserker, olive skin, scarred, heavy spiked iron pauldrons, bare
  chest with war paint, thick belt with skull` + base
- **Troll**: `forest troll, tall and lanky with long arms, mossy blue-grey skin, long nose, tusks, loincloth of
  leaves and bark, hunched posture` + base

## Chefes (mesmo modelo, outra cor e mais tamanho)

| Área | Chefe | Modelo | Nível |
|---|---|---|---|
| 1 Estepe dos Goblins | Chefe Goblin | Goblin Bruto | 18 |
| 2 Orla da Mata | Grande Xamã Goblin | Xamã Goblin | 25 |
| 3 Acampamento Orc | Chefe Orc | Orc | 32 |
| 4 Mata Funda | Senhor da Guerra Orc | Orc da Marreta | 39 |
| 5 Charco dos Trolls | Troll do Charco | Troll | 46 |
| 6 Coração da Floresta | Rei Troll | Troll | 50 |

Se quiser um modelo próprio para algum chefe, use o texto do monstro com `chieftain, ornate armor, crown of bones`.

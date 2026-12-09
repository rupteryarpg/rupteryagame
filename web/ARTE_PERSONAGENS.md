# Personagens: direção visual de Rupterya

Os sete heróis usam modelos low poly próprios, com os esqueletos, sockets e clipes já utilizados pelo jogo.

| Herói | Aparência |
|---|---|
| Mago | Manto violeta/navy, frisos dourados, chapéu dobrado, barba branca e cristal arcano roxo |
| Cowboy | Duster de couro aberto, camisa creme, lenço teal e barba curta |
| Monge | Modelo feito no Meshy a partir da arte: careca, colar de contas, pano laranja num ombro só, faixa roxa, calça bufante, bandagens creme e sandálias |
| Guerreiro | Cabelo e barba castanhos, placas prateadas, tabardo vinho/creme e escudo geométrico |
| Arqueira | Modelo feito no Meshy a partir da arte: rabo de cavalo, capuz e capa verdes, túnica creme, couro, aljava e arco recurvo |
| Druida | Homem grisalho, barba branca, túnica creme, manto de folhas e cajado |
| Ninja | Cabelo preso aparente, máscara e faixa violeta, roupa navy e duas lâminas |

## Monge e Arqueira (Meshy)

Os dois vêm da imagem de referência: cada figura virou 3D no Meshy (imagem → 3D com textura, Meshy 6 Lite) e
`meshy_prep.py` leva o modelo para o rig do jogo (repouso em T, malha de 5 a 6 mil triângulos, UV novo e cor assada).
O GLB do jogo leva a própria textura (JPEG 512) e sai sem normais: o jogo e o visualizador usam `flatShading`, e não há
paleta no `paletas.json`. Detalhes em `ferramentas/pipeline/NOTAS.md`. Para refazer:

```bash
python web/ferramentas/pipeline/meshy_prep.py Monge Arqueira        # precisa dos GLB originais em meshy/fonte/
python web/ferramentas/pipeline/charbuild.py Monge Arqueira
DENOISE=0 SAMPLES=32 python web/ferramentas/pipeline/itensbuild.py portraits Monge Arqueira
python web/ferramentas/pipeline/exportar_herois.py Monge --portraits --download
python web/ferramentas/pipeline/exportar_herois.py Arqueira --portraits
```

Licença do plano grátis do Meshy: CC BY 4.0 (uso comercial permitido, com crédito ao Meshy).

## Gerar modelos

Na raiz do repositório, com Blender, NumPy, SciPy e Pillow disponíveis:

```bash
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 blender -b -t 2 --python web/ferramentas/pipeline/charbuild.py -- Mago Cowboy Monge Guerreiro Arqueira Druida Ninja
DENOISE=0 SAMPLES=32 blender -b -t 2 --python web/ferramentas/pipeline/itensbuild.py -- portraits Mago Cowboy Monge Guerreiro Arqueira Druida Ninja
python web/ferramentas/pipeline/exportar_herois.py --portraits
```

Em `web/`:

```bash
npm ci
npm run modelos
npm run verificar:herois
npm run build
```

O exportador parcial mantém as entradas dos inimigos, cenários e itens. Os sete retratos usam uma folha pequena independente (`src/retratos.webp` e `src/dados/retratos.json`), sem alterar ou recomprimir o atlas original de ícones. A compactação atualiza os tamanhos de todos os GLBs presentes, mesmo quando só alguns foram gerados novamente. Os nomes dos heróis e o formato do save continuam os mesmos.

## Inspecionar o Monge

`/arte/monge.html` abre o GLB compactado e a paleta usados pelo jogo. A página permite girar a câmera, aproximar e escolher as animações disponíveis no arquivo. A vista de estúdio serve para conferir a geometria; a iluminação e o ângulo da câmera nos mapas são diferentes.

O download em `/arte/Monge.glb` contém o modelo completo com textura e animações embutidas, para abrir em editores 3D. Atualize o modelo, o retrato e o arquivo de download juntos:

```bash
python web/ferramentas/pipeline/exportar_herois.py Monge --portraits --download
```

Depois execute a compactação, a verificação e o build em `web/`, como descrito acima. As imagens de conceito orientam o desenho; os renders de revisão e o visualizador mostram a malha realmente produzida.

## Revisão de geometria e animação

```bash
blender -b -t 2 --python web/ferramentas/pipeline/revisar_herois.py -- Mago Cowboy Monge Guerreiro Arqueira Druida Ninja --poses
```

As imagens em `ferramentas/pipeline/out/qa/` são renders dos modelos reais: frente, costas, corrida e ataque. O script desativa denoising para funcionar também em compilações do Blender sem OpenImageDenoise.

`verificar-herois.mjs` abre os GLBs compactados pelo GLTFLoader e MeshoptDecoder usados no jogo, confere pesos, sockets, clipes, metadados e quatro instantes de cada animação. Opcionalmente recebe um JSON de referência para verificar que os contratos da versão anterior foram preservados. Essa verificação não substitui uma partida em um navegador com WebGL.

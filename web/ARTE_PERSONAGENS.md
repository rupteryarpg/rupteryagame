# Personagens: direção visual de Rupterya

Os sete heróis usam modelos low poly próprios, com os esqueletos, sockets e clipes já utilizados pelo jogo.

| Herói | Aparência |
|---|---|
| Mago | Manto violeta/navy, frisos dourados, chapéu dobrado, barba branca e cristal arcano roxo |
| Cowboy | Duster de couro aberto, camisa creme, lenço teal e barba curta |
| Monge | Wrap laranja de um ombro, contas de madeira, calça escura e faixas claras |
| Guerreiro | Cabelo e barba castanhos, placas prateadas, tabardo vinho/creme e escudo geométrico |
| Arqueira | Pele marrom, cabelo escuro preso, capa verde, linho e couro |
| Druida | Homem grisalho, barba branca, túnica creme, manto de folhas e cajado |
| Ninja | Cabelo preso aparente, máscara e faixa violeta, roupa navy e duas lâminas |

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

## Revisão de geometria e animação

```bash
blender -b -t 2 --python web/ferramentas/pipeline/revisar_herois.py -- Mago Cowboy Monge Guerreiro Arqueira Druida Ninja --poses
```

As imagens em `ferramentas/pipeline/out/qa/` são renders dos modelos reais: frente, costas, corrida e ataque. O script desativa denoising para funcionar também em compilações do Blender sem OpenImageDenoise.

`verificar-herois.mjs` abre os GLBs compactados pelo GLTFLoader e MeshoptDecoder usados no jogo, confere pesos, sockets, clipes, metadados e quatro instantes de cada animação. Opcionalmente recebe um JSON de referência para verificar que os contratos da versão anterior foram preservados. Essa verificação não substitui uma partida em um navegador com WebGL.

# Rupterya | Como continuar o projeto

Responda em português do Brasil. Rupterya é um MMORPG 2D de navegador, visto de lado, com pixel art 16-bit de RPG antigo e atmosfera sombria. Preserve a identidade visual e o que já funciona. Trabalhe no escopo pedido.

## Antes da primeira edição

1. Confira a branch, as alterações locais e o último commit. Para continuar a frente de arte, localize `arte/interface-pixel` ou a branch que já recebeu essas mudanças. Se a cópia estiver antiga, compare as versões antes de editar. Preserve o trabalho local.
2. Leia o [padrão do Rupterya](docs/PADRAO-RUPTERYA.md), as [instruções do cliente](src/web/AGENTS.md) e o [mapa do projeto](src/web/MAPA-DO-PROJETO.md). Use o índice para localizar a classe, a tecla, o mapa, a janela ou a operação afetada. Confira no código que entra no build.
3. Leia a [arquitetura](ARCHITECTURE.md) para entender o carregamento do site e a divisão entre navegador e servidor. Antes de alterar uma regra, consulte a seção “Como o servidor decide”.

## Decisões que devem sobreviver a cada sessão

- Use os sprites e tiles do jogo como régua. Em toda arte, item ou animação, siga o checklist de [docs/REGUA-DE-ARTE.md](docs/REGUA-DE-ARTE.md): medir, comparar lado a lado com as referências, corrigir e medir de novo. Mantenha os pixels nítidos, o chão em 32 × 32, as proporções dos heróis e o apoio dos pés. Evite chibi, render 3D, pintura lisa e enfeites repetidos.
- Interface de ferro negro e ouro velho, no espírito de MU Online e Path of Exile em pixel art: globos de vida e mana, tecla de ouro na ação principal. Preserve o espaço do mapa, o altar de pedra sem tochas e o herói em repouso no centro dos equipamentos, com o Poder sob os pés.
- Em mudanças visuais, compare antes e depois no computador e no celular. O [roteiro de capturas locais](docs/PADRAO-RUPTERYA.md#comparacao) abre o cliente verdadeiro sem contas reais. Se o pedido for experimentar uma direção, mostre a proposta antes de aplicá-la ao restante do jogo.
- O servidor decide XP, ouro, itens e dano. Preserve os dados do Supabase, inclusive durante testes locais. Mantenha segredos, sessões, arquivos de contas e pacotes de arte privados fora do Git.

## Antes de entregar

- Trabalhe em `src/web`. Execute `npm test`. Para interface, rode também `npm run test:navegador`. Para regras do jogo, execute `npm run test:servidor`.
- Atualize o mapa ao mover código ou criar sistemas. Registre no padrão as decisões novas aprovadas que substituem as antigas. Distinga propostas daquilo que já está no jogo.
- Use uma branch de trabalho. Confira a origem do deploy ativo e compare qualquer divergência com o Git. Apresente a prévia da Vercel para aprovação antes de integrar na `main` ou promover a produção. Trate alterações no banco separadamente: aplique primeiro no banco de teste (usado pelas prévias) e só com aprovação na produção.
- Ao entregar, indique o que mudou, o que foi verificado, a versão ou branch, onde conferir e qualquer limite que ainda exista.

# Cliente e servidor de Rupterya

Se começar nesta pasta, leia as [instruções da raiz](../../AGENTS.md), o [padrão visual e técnico](../../docs/PADRAO-RUPTERYA.md) e o [mapa do projeto](MAPA-DO-PROJETO.md). Para habilidades, procure a classe e a tecla na seção 1 e confirme a execução. Para mapas, localize a chave na seção 2. Atualize o guia se o código mudar de lugar.

## O que editar

- Trabalhe nos fontes de `src/web`. O build gera `dist/index.html` para o site dividido e `dist-teste/completo.html` para os testes (o jogo inteiro num arquivo: nunca vai para `dist/`, que é o que a Vercel publica). Preserve a ordem dos blocos e os recursos em uso. Confira a versão publicada antes de integrar, pois a cópia local pode estar atrás da Vercel.
- Para janelas, consulte `oficina.css`. Para a mochila, siga `armory.js` → `drawPaper` e `inventario.js` → `animarHeroi`. Use a aparência ativa e `Armory.meuPoder()`. Preserve o ajuste das barras e o modo de toque.
- Antes de alterar VFX, leia o [guia de efeitos](assets/VFX%20Effects/README.md). Reutilize a biblioteca particular do projeto. Se faltar, importe o pacote autorizado com o script documentado. Evite recriar efeitos existentes. Deixe credenciais, sessões, dados de contas, originais privados e pacotes sem licença de redistribuição fora do repositório público.
- Preserve os dados do Supabase. A prévia da Vercel e o cliente servido no computador usam o banco de teste ([banco.json](banco.json)); só os endereços oficiais do jogo usam o banco de produção. Mudança de banco vai primeiro para o de teste ([servidor/montar-teste.sql](servidor/montar-teste.sql)). Use os testes isolados para experimentar. Operações DEV persistentes dependem da autorização no servidor e só atingem o herói da própria conta.

## Como conferir

Execute `npm test` antes de enviar. Para interface, use `npm run test:navegador` e o [roteiro de comparação](../../docs/PADRAO-RUPTERYA.md#comparacao). Para regras, leia [Como o servidor decide](../../ARCHITECTURE.md#como-o-servidor-decide) e rode `npm run test:servidor`. Se um teste não puder rodar, informe o motivo e a cobertura que faltou.

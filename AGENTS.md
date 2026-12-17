# Rupterya

Antes de editar, leia [MAPA-DO-PROJETO.md](src/web/MAPA-DO-PROJETO.md) e [as instruções do cliente](src/web/AGENTS.md). O guia reúne as 36 habilidades, as áreas do mundo, o editor F2, o combate, os sons, a interface e o contrato com o servidor.

- Leia [ARCHITECTURE.md](ARCHITECTURE.md): o que o navegador pode decidir, como o site é dividido e quando cada arquivo carrega.
- Trabalhe em um branch e confira a prévia da Vercel antes da `main`. Não calcule recompensa, ouro ou item só no navegador.
- A raiz do cliente publicado é `src/web`. Rode `cd src/web && npm test`.
- Confira a branch e a origem do deploy ativo antes de publicar. Se a produção divergir do Git, compare as duas versões antes de integrar.
- Atualize o guia quando o código mudar de lugar ou ganhar um novo sistema.
- Preserve os dados do Supabase. Não inclua segredos, sessões de usuários ou pacotes de arte privados no Git.

O servidor decide XP, ouro, itens e dano. Antes de mexer em regra de jogo, leia "Como o servidor decide" em [ARCHITECTURE.md](ARCHITECTURE.md) e rode `npm run test:servidor`.

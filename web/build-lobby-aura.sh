set -e
node -e 'require.resolve("@supabase/supabase-js")' || { npm install --package-lock-only --ignore-scripts --no-audit --no-fund && npm ci; }
node patch-drakantos.cjs
node patch-bloqueio.cjs
node patch-lobby.cjs
node patch-floresta.cjs
node patch-brisa.cjs
node patch-lobby-cidade.cjs
node patch-lobby-aura.cjs
node --test scripts/test-bloqueio*.mjs scripts/test-lobby-aura.mjs
sed -i 's|</body>|<link rel="stylesheet" href="./salao.css"><script defer src="./salao.js"></script><link rel="stylesheet" href="./aventura-ui.css"><script defer src="./aventura-ui.js"></script><link rel="stylesheet" href="./magias-polygon.css"></body>|' index.html
node patch-aventura.cjs
sed -i 's|</body>|<link rel="stylesheet" href="./rupterya-hud.css"><script defer src="./rupterya-hud.js"></script><link rel="stylesheet" href="./rupterya-compact.css"><script defer src="./rupterya-compact.js"></script><link rel="stylesheet" href="./mana-cadeados.css"><link rel="stylesheet" href="./hud-full-icons.css"></body>|' index.html
node --check public/rupterya-compact.js
node patch-lojas.cjs
node patch-mana.cjs
node patch-combat-stability.cjs
node repair-remote-patch.cjs
node patch-remote-state.cjs
node patch-network-timing.cjs
node repair-network-health.cjs
node patch-network-health.cjs
node patch-tipos-dano.cjs
node patch-feedback-dano.cjs
node patch-afinidades.cjs
node patch-mod-menu-v2.cjs
node patch-bestiario.cjs
node patch-elementos-arma.cjs
node repair-balanceamento.cjs
node patch-balanceamento.cjs
node --test scripts/test-lojas.mjs scripts/test-mana.mjs scripts/test-network-timing.mjs scripts/test-network-health.mjs scripts/test-tipos-dano.mjs scripts/test-equipamento-combate-v2.mjs scripts/test-bestiario.mjs scripts/test-elementos-arma.mjs scripts/test-balanceamento.mjs
node patch-restaurar-online.cjs
node patch-account.cjs
node patch-account-recovery.cjs
node patch-account-logout.cjs
node --test scripts/test-account.mjs scripts/test-account-recovery.mjs scripts/test-account-logout.mjs scripts/test-release-online.mjs
node repair-dev-menu.cjs
node --test scripts/test-dev-menu.mjs
node patch-staff-test.cjs
node patch-guilda.cjs
node patch-andares.cjs
node patch-tema.cjs
node patch-visual.cjs
node patch-pvp.cjs
node servidor/gerar-dados.mjs
node patch-servidor.cjs
node patch-monstros.cjs
node patch-rede-teste.cjs
node patch-salao.cjs
node patch-floresta-areas.cjs
node servidor/empacotar.mjs
node --test scripts/test-floresta.mjs scripts/test-guilda.mjs scripts/test-andares.mjs scripts/test-pvp.mjs scripts/test-servidor-motor.mjs scripts/test-servidor-cliente.mjs scripts/test-monstros.mjs scripts/test-salao.mjs
if node --experimental-strip-types -e 1 >/dev/null 2>&1; then node --experimental-strip-types --test scripts/test-servidor-funcao.mjs; fi
node --check src/main.js
node --check src/online/account.js
node --check src/mod-menu.js
node --test scripts/test-staff-test.mjs
node patch-ritmo-hud.cjs
node --check src/main.js
node --test scripts/test-ritmo-hud.mjs
node patch-lobby-selecao.cjs
node --check src/main.js
node --test scripts/test-lobby-selecao.mjs
node patch-trevas.cjs
node --check src/main.js
node --test scripts/test-trevas.mjs
node patch-melhorias.cjs
node --check src/main.js
node servidor/empacotar.mjs
node --test scripts/test-melhorias.mjs scripts/test-servidor-motor.mjs scripts/test-servidor-cliente.mjs
if node --experimental-strip-types -e 1 >/dev/null 2>&1; then node --experimental-strip-types --test scripts/test-servidor-funcao.mjs; fi
node patch-bolsa-pvp.cjs
node --check src/main.js
if node --experimental-strip-types -e 1 >/dev/null 2>&1; then node --experimental-strip-types --test scripts/test-bolsa-pvp.mjs; else node --test scripts/test-bolsa-pvp.mjs; fi
node --test scripts/test-bolsa-pvp-sql.mjs scripts/test-pvp.mjs scripts/test-guilda.mjs
node patch-lucro.cjs
node --check src/main.js
node --test scripts/test-lucro.mjs scripts/test-servidor-motor.mjs scripts/test-lojas.mjs
node patch-interface.cjs
node --check src/main.js
node --test scripts/test-bordas.mjs scripts/test-lucro.mjs
node patch-chao.cjs
node --check src/main.js
node --test scripts/test-chao.mjs
node patch-wasd.cjs
node --check src/main.js
node --test scripts/test-wasd.mjs
node patch-poder.cjs
node --check src/main.js
node --test scripts/test-poder.mjs scripts/test-fundicao.mjs
node patch-morte.cjs
node --check src/main.js
node --test scripts/test-morte.mjs
node patch-ficha-monstro.cjs
node --test scripts/test-ficha-monstro.mjs
node patch-hud-limpo.cjs
node --check public/hud-limpo.js
node --test scripts/test-hud-limpo.mjs
node patch-ranking.cjs
node --check src/main.js
node servidor/gerar-ranking.mjs
node servidor/empacotar-ranking.mjs
node --test scripts/test-ranking.mjs scripts/test-ranking-sql.mjs
if node --experimental-strip-types -e 1 >/dev/null 2>&1; then node --experimental-strip-types --test scripts/test-ranking-funcao.mjs; fi
node patch-bolsa-saque.cjs
node --check src/main.js
node --test scripts/test-bolsa-saque.mjs
node patch-musica.cjs
node --check src/main.js
node --test scripts/test-musica.mjs
node patch-pets.cjs
node patch-doca.cjs
node --check src/main.js
node --test scripts/test-pets.mjs
node patch-arqueira-arco.cjs
node --check src/main.js
node --test scripts/test-arqueira-arco.mjs
node patch-hunts.cjs
node patch-drops.cjs
node --check src/main.js
node servidor/empacotar.mjs
node --test scripts/test-hunts.mjs scripts/test-servidor-motor.mjs scripts/test-floresta.mjs scripts/test-drops.mjs
node --check patch-mago-fogo.cjs
node patch-mago-fogo.cjs
node --check src/main.js
node --test scripts/test-mago-fogo.mjs
node --check patch-livros-habilidades.cjs
node patch-livros-habilidades.cjs
node --check src/main.js
node --test scripts/test-livros.mjs
node --check patch-mobile-preview.cjs
node patch-mobile-preview.cjs
node --check src/main.js
node --check public/rupterya-mobile.js
npm run build
test -s dist/index.html
grep -q 'id="c"' dist/index.html

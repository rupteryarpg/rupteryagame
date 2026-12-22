// Referências da versão montada em dist/. Usa só o Chromium isolado e o PGlite de jogo.cjs.
'use strict'
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const assert = require('node:assert/strict')
const { iniciar } = require('./jogo.cjs')

const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'rupterya-'))
const equipamento = {
  weapon: 'ramo-das-fontes', chest: 'colete-de-peles', boots: 'botas-de-trilha', ring: 'aro-de-cobre'
}
const itens = [
  'espada-da-vigilia', 'sabre-de-sal', 'adaga-do-veu', 'fio-da-geada', 'olho-do-ossario', 'lua-de-kuro',
  'joia-roubo-4', 'joia-gelo-4', 'arco-das-neves', 'talho-de-brasa', 'escudo-do-meio-dia',
  ...Array(4).fill('pocao-de-vida')
]

async function capturar(tela) {
  const jogo = await iniciar({ trancar: true, tela })
  const pagina = jogo.pagina
  async function foto(nome) {
    await pagina.evaluate(() => document.fonts.ready)
    await pagina.screenshot({
      path: path.join(pasta, nome + (tela.celular ? '-celular' : '') + '.png'),
      animations: 'disabled', scale: 'css'
    })
  }

  try {
    await pagina.emulateMedia({ reducedMotion: 'reduce' })
    await jogo.entrar(pagina, 'pyro', 'Aster')
    await pagina.waitForFunction(() => RPWorld.live())
    // Mesmo caminho de sincronização de partida.cjs, com um herói descartável.
    await jogo.banco.sql(
      `update rp_pixel_private.world_accounts
       set data=jsonb_set(data,'{characters,pyro}',(data->'characters'->'pyro')||$1::jsonb),
           rev=rev+1 where user_id=$2`,
      [JSON.stringify({ gold: 3240, bag: itens, equipment: equipamento }), jogo.contas[0].id]
    )
    await pagina.waitForFunction(() => p.gold === 3240 && rupteryaRPG.bag().includes('lua-de-kuro'))
    assert.deepEqual(await pagina.evaluate(() => rupteryaRPG.bag().slice(0, 6).map(id => Armory.book.get(id).rank)), [0, 1, 2, 3, 4, 5])
    await foto('hud')
    await pagina.evaluate(() => Armory.open('gear'))
    await pagina.waitForSelector('#kt-avatar')
    await pagina.waitForFunction(() => !!document.querySelector('#kt-avatar').dataset.pose)
    await pagina.locator('#kt-cargo button.rw-cell').first().click()
    await pagina.mouse.move(1, 1)
    await foto('inventario')
    await pagina.locator('#kt-gear .rw-x').first().click()
    await pagina.evaluate(() => window.rpShowCharacters())
    await pagina.waitForSelector('#rp-lobby')
    await pagina.waitForSelector('#rp-stage-sprite')
    await foto('selecao')
    assert.deepEqual(jogo.erros, [])
  } finally {
    await jogo.fechar()
  }
}

async function main() {
  console.log('Referências locais em', pasta)
  await capturar({ width: 1440, height: 900 })
  await capturar({ width: 390, height: 844, celular: true, escala: 2 })
}

main().catch(erro => { console.error(erro); process.exitCode = 1 })

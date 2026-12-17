// Após o build de prévia. Simula a interface e o combate sem serviços externos.
'use strict'
const path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.text().startsWith('auto farm '))errors.push(e.text())})
  await page.route(/^https?:/,r=>{errors.push(new URL(r.request().url()).hostname);return r.abort()})
  page.setDefaultTimeout(18000)
  const el=k=>page.locator('#bt-'+k)
  const mudar=(k,v)=>el(k).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},String(v))
  const entrar=()=>page.click('#rp-lobby-play')
  try{
    await page.goto('file://'+path.resolve(__dirname,'dist/index.html'))
    assert(await page.evaluate(()=>window.RP_LOCAL))
    await entrar()
    await page.keyboard.press('Shift+t')
    assert.equal(await el('perfil').locator('option').count(),3)
    await el('perfil').selectOption('1')
    assert(await el('evitarChefes').isChecked())
    await el('kite').click()
    await mudar('encostados',2);await mudar('hp',70);await mudar('mp',40)
    await mudar('intervalo',2);await mudar('reserva',1)
    await el('novo').click();await el('nome').fill('Caça do lobo');await el('nome').press('Enter')
    assert.equal(await el('perfil').inputValue(),'3')
    await mudar('hp',80);await el('repor').click()
    assert.equal(await el('hp').inputValue(),'70')
    await el('opcoes').click();await el('nome').fill('Modo noturno');await el('salvar').click()
    await page.reload();await entrar();await page.click('#rp-jornada');await page.click('[data-v=bot]')
    assert.equal(await el('perfil').inputValue(),'3')
    assert.equal(await el('perfil').locator('option:checked').textContent(),'Modo noturno')
    assert.equal(await el('encostados').inputValue(),'2')
    await page.setViewportSize({width:390,height:844})
    await page.evaluate(()=>{p.gold=20000;p.pots=1;updateUI()})
    await page.click('#bt-feira summary')
    for(const k of ['cura','refil'])for(let i=0;i<2;i++)await el(k).click()
    assert.deepEqual(await page.evaluate(()=>rupteryaRPG.doses()),{cinto:1,bolsa:2,mana:2})
    await page.click('[data-v=treino]');await page.selectOption('#jr-escolha','armor')
    for(let i=0;i<7;i++)await page.click('#jr-adicionar')
    assert(await page.isDisabled('#jr-adicionar'))
    await page.click('#jr-iniciar')
    const treino=await page.evaluate(()=>{
      const antes=p.hp,ouro=p.gold,j=p.jornada
      for(let i=0;i<50;i++)update(.04)
      Jornada.parar()
      return [j.bonecos,j.bloqueios,j.skills.armor,p.hp===antes,ouro]
    })
    assert.equal(treino[0],8);assert(treino[1]>=8)
    assert.equal(treino[2],treino[1]*32);assert(treino[3]);assert.equal(treino[4],2380)
    await page.click('#jr-sair')
    const luta=await page.evaluate(()=>{
      Frontier.activateHunt(center(32,68));place(p,32,68);RHUNT.ligar()
      p.hp=p.maxhp*.6;p.mp=p.maxmp*.1
      damagePlayer(1,monsters.find(m=>!m.passive))
      update(.04)
      const a=rupteryaRPG.doses()
      for(let i=0;i<20;i++)update(.04)
      const b=rupteryaRPG.doses()
      for(let i=0;i<40;i++)update(.04)
      const c=rupteryaRPG.doses()
      const contagem=RHUNT.sessao().pocoes
      const offline=RHUNT.descontarAusencia({cinto:10,bolsa:10,mana:10})
      RHUNT.desligar()
      return {a,b,c,contagem,offline}
    })
    assert.deepEqual(luta.a,{cinto:1,bolsa:1,mana:2})
    assert.deepEqual(luta.a,luta.b)
    assert.deepEqual(luta.c,{cinto:1,bolsa:1,mana:1})
    assert.equal(luta.contagem,2)
    assert.equal(luta.offline,0)
    await page.setViewportSize({width:1366,height:768})
    await page.click('#rp-classes')
    await page.click('.rp-class-card[data-index="2"]');await entrar()
    assert.deepEqual(await page.evaluate(()=>[p.jornada.perfis.length,p.jornada.bonecos,p.jornada.bot.modo]),[0,1,'kite'])
    await page.click('#rp-classes')
    await page.click('.rp-class-card[data-index="0"]');await entrar()
    await page.keyboard.press('Shift+t')
    await el('opcoes').click();await el('excluir').click();await el('excluir').click()
    assert.equal(await el('perfil').inputValue(),'0')
    assert.equal(await el('perfil').locator('option').count(),3)
    await page.click('#jr-sair')
    const defesa=await page.evaluate(()=>{
      Frontier.activateHunt(center(32,68));place(p,32,68)
      const atacantes=monsters.filter(m=>!m.passive&&!m.dead).slice(0,8)
      p.hp=p.maxhp;p.guard=0;p.proximaDefesa=0
      const inicial=p.jornada.skills.armor,praticas=[]
      // A chegada fica na zona protegida. Só há prática após dano real.
      if(Frontier.sheltered(p)){
        damagePlayer(1,atacantes[0])
        if(p.jornada.skills.armor!==inicial)throw Error('Prática na zona protegida')
      }
      const campo=atacantes.map(m=>nearestFree(p,m.home)).find(c=>c&&!Frontier.sheltered(c))
      if(!campo)throw Error('Sem posição de combate')
      place(p,campo.gx,campo.gy)
      for(const dt of [0,1.49,.02]){
        worldTime+=dt
        for(const m of atacantes)damagePlayer(1,m)
        praticas.push(p.jornada.skills.armor-inicial)
      }
      const valores=[]
      for(const nivel of [25,400,1000]){
        p.level=nivel
        for(const armor of [0,10,30,100]){
          p.jornada.skills.armor=0
          for(let i=0;i<armor;i++)p.jornada.skills.armor+=Math.ceil(1000*1.12**i)
          p.reverSkills=true
          const s=rupteryaRPG.stats()
          const hit=tipo=>rupteryaRPG.calculateDamage({[tipo]:1000},s).total
          valores.push([nivel,s.skills.armor,hit('physical'),hit('fire')])
        }
      }
      return {praticas,valores,atacantes:atacantes.length}
    })
    assert.equal(defesa.atacantes,8)
    assert.deepEqual(defesa.praticas,[8,8,16])
    for(const nivel of [25,400,1000]){
      const serie=defesa.valores.filter(v=>v[0]===nivel)
      assert.deepEqual(serie.map(v=>v[1]),[0,10,30,100])
      for(const k of [2,3]){
        assert(serie[3][k]<serie[0][k])
        assert(serie[3][k]>=Math.floor(serie[0][k]*(k===2 ? .76 : .86)))
      }
    }
    console.log('Knight [nível, Armor, dano físico e mágico por 1.000]',defesa.valores)
    assert.deepEqual(errors,[])
    console.log('Bot no navegador · criar, salvar, editar, restaurar, trocar de herói, excluir, poções em combate e escudo OK.')
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,750));process.exitCode=1})

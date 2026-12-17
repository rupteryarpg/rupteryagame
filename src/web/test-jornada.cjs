// Execute após RP_BALANCE_PREVIEW=1 node build.cjs. Não usa contas ou serviços externos.
'use strict'
const path=require('node:path')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  const errors=[],pedidos=[]
  page.setDefaultTimeout(14000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.text().startsWith('auto farm '))errors.push(e.text())})
  await page.route(/^https?:/,r=>{pedidos.push(new URL(r.request().url()).hostname);return r.abort()})
  const entrar=async()=>page.click('#rp-lobby-play')
  const noite=async()=>{
    await page.addInitScript(()=>{const real=Date.now;Date.now=()=>real()+28800000})
    await page.reload()
    await entrar()
  }
  try{
    await page.goto('file://'+path.resolve(__dirname,'dist/index.html'))
    assert(await page.evaluate(()=>window.RP_LOCAL),'Compile a prévia local primeiro.')
    await entrar()
    const golpes=await page.evaluate(()=>{
      const m=Frontier.everyMob().find(m=>m.id==='w_goblin')
      const valores=[1,10,25,50,100].map(n=>{
        p.level=n
        const s=rupteryaRPG.stats()
        const dano=rupteryaRPG.calculateDamage({[s.kind]:s.atk},rupteryaRPG.monsterTypes[m.id]).total
        return [n,m.maxhp,dano,Math.ceil(m.maxhp/dano)]
      })
      p.level=1;rupteryaRPG.stats()
      return valores
    })
    console.log('Knight sem equipamento [nível, vida do Goblin, dano básico, golpes]',golpes)
    assert.equal(new Set(golpes.map(a=>a[1])).size,1)
    assert(golpes[0][3]>golpes[2][3]&&golpes[2][3]>golpes[4][3])
    await page.keyboard.press('l')
    await page.click('[data-v=livro]')
    assert.equal(await page.locator('#jr-fichas details').count(),41)
    await page.click('[data-v=skills]')
    assert.equal(await page.locator('#jr-pericias button').count(),5)
    await page.click('#jr-pericias [data-skill=magic]')
    await page.click('#jr-iniciar')
    await noite()
    const treino=await page.evaluate(()=>[p.jornada.estoque.magic,p.jornada.skills.magic,p.jornada.estoque.sword,p.jornada.treino,p.level])
    assert.deepEqual(treino,[0,1200,100,false,1])
    await page.reload();await entrar()
    assert.equal(await page.evaluate(()=>p.jornada.skills.magic),1200)
    await page.click('#rp-classes')
    await page.click('.rp-class-card[data-index="2"]');await entrar()
    await page.click('#rp-jornada');await page.click('#jr-cacar')
    await page.evaluate(()=>{for(let i=0;i<700;i++)update(.04)})
    assert.equal(await page.evaluate(()=>Frontier.huntAt(p)?.key),'arredores')
    await page.click('#rp-farm-toggle')
    const valores=await page.evaluate(()=>{
      let r=42803;Math.random=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296)
      for(let i=0;i<3000;i++)update(.04)
      const c=RHUNT.circuito()
      if(!c)throw Error(RHUNT.farm().status)
      rpSaveTown()
      // Congela o último resultado para que não haja abates entre a conta e o reload.
      Jornada.suspender()
      const g=Progressao.projetar(c,28800000,MOB_TYPES),h={level:p.level,xp:p.xp}
      Progressao.avancar(h,g.xp)
      return {level:h.level,kills:p.kills+g.q,magic:p.jornada.skills.magic+g.pratica.magic*5,distance:p.jornada.skills.distance+g.q*10}
    })
    // A data da nova aba deve estar oito horas depois da gravação anterior.
    await page.evaluate(()=>{const k='rp-jornada-previa-v1',v=JSON.parse(localStorage[k]);v.characters.arch.relogio-=28800000;localStorage[k]=JSON.stringify(v)})
    await page.reload();await entrar()
    const resultado=()=>page.evaluate(()=>({id:p.id,level:p.level,kills:p.kills,magic:p.jornada.skills.magic,distance:p.jornada.skills.distance}))
    const volta=await resultado()
    assert.equal(volta.id,'arch')
    assert.equal(volta.level,valores.level)
    assert(Math.abs(volta.kills-valores.kills)<=1)
    assert(Math.abs(volta.magic-valores.magic)<=10)
    assert(Math.abs(volta.distance-valores.distance)<=10)
    await page.reload();await entrar()
    assert.deepEqual(await resultado(),volta)
    console.log('Treino e 8 h de caça após reabrir a prévia, sem duplicar',volta)
    await page.click('#rp-classes')
    await page.click('.rp-class-card[data-index="0"]');await entrar()
    const boxes=await page.evaluate(()=>{
      const dt=.04
      Frontier.activateHunt(center(32,68));place(p,32,68);RHUNT.ligar()
      let r=581455;Math.random=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296)
      let last=null,agrupou=false,total=0,desvios=0
      for(let i=0;i<3000;i++){
        update(dt)
        const estado=RHUNT.farm().status
        if(estado.startsWith('Limpando box')){
          if(last&&(p.gx!==last.gx||p.gy!==last.gy))desvios++
          last={gx:p.gx,gy:p.gy}
          if(Number(estado.match(/[0-9]+/)[0])>=2)agrupou=true
        }else{
          last=null
          if(agrupou&&p.step){agrupou=false;total++}
        }
      }
      return {total,desvios,vivo:!p.dead}
    })
    console.log('Ciclos de box em 120 segundos',boxes)
    assert(boxes.total>0&&boxes.vivo&&!boxes.desvios)
    assert.deepEqual(pedidos,[])
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,850));process.exitCode=1})

// Monta servidor/rupturas-pesadelos.sql e servidor/desfazer-rupturas-pesadelos.sql: os três chefes de catalogo.sql e as regras de rupturas.json (rodízio,
// mundos e peso de cada bicho). Uso: npm run catalogo && node servidor/gerar-rupturas.cjs && node servidor/gerar-rupturas-pesadelos.cjs
// servidor/teste/rupturas.cjs confere que os arquivos estão iguais ao que sai daqui.
'use strict'
const fs=require('node:fs'),path=require('node:path'),ler=f=>fs.readFileSync(path.join(__dirname,f),'utf8'),R=require('./gerar-rupturas.cjs').regras(),P='rp_pixel_private.'
const MUNDOS=['lago','tear','serra'],IDS=MUNDOS.map(k=>R.mundos[k].chefe).sort(),MAPAS=MUNDOS.map(k=>R.mundos[k].mapa)
const bloco=ler('catalogo.sql').split('insert into '+P+'cat_criaturas(')[1].split(';\n')[0].split('\n'),linhas=IDS.map(id=>{const l=bloco.filter(x=>x.startsWith("('"+id+"',"));if(l.length!==1)throw Error('catalogo.sql sem '+id);return '  '+l[0].replace(/,$/,'')})
const COLUNAS=['nivel','xp','ouro','chefe','unidades','vida','def','mdef','resist','eco'],so=(o,l)=>Object.fromEntries(l.map(k=>[k,o[k]]))
const cfg=o=>`$cfg$${JSON.stringify(o)}$cfg$::jsonb`
const montar=()=>({'rupturas-pesadelos.sql':`-- Os três assassinos nas rupturas (pedido do dono, 26/12/2026): "os assassinos são da rupturas". Carrasco do Lago (Lago do Silêncio), Tecelão de Sonhos
-- (Tear do Avesso) e Açougueiro da Ruptura (Matadouro de Ferro). Gerado por servidor/gerar-rupturas-pesadelos.cjs. Não edite à mão.
-- Aplique junto com o site novo: o site antigo não conhece estes três chefes nem estes três mapas. Volta: desfazer-rupturas-pesadelos.sql.
--  1. cat_criaturas: os três chefes. O nível daqui é só o da ficha: na ruptura cada herói enfrenta no próprio nível, e o prêmio é o de chefe nesse nível;
--  2. cat_config 'rupturas': os três mundos entram no fim do rodízio, depois do T-Rex, e cada bicho deles com o peso de rupturas.json.
-- Horário, grupo, hordas e prêmio não mudam, nenhuma função muda e nada é pedido a mais ao banco. Ovo e itens Rúpnicos continuam só do T-Rex. As dungeons do
-- mapa não mudam. Nenhuma conta, personagem ou item é alterado, e nenhum item é criado. Rodar de novo não muda nada.
-- O rodízio conta os dias: trocar o tamanho dele muda o mundo das próximas aberturas. Aplique fora do horário das rupturas (10h, 15h e 20h de Brasília, 25 min).
insert into ${P}cat_criaturas(id,${COLUNAS.join(',')}) values
${linhas.join(',\n')}
  on conflict(id) do update set ${COLUNAS.map(c=>c+'=excluded.'+c).join(',')};
update ${P}cat_config set valor=jsonb_set(jsonb_set(jsonb_set(valor,'{mundos}',(valor->'mundos')||${cfg(so(R.mundos,MUNDOS))}),
  '{bichos}',(valor->'bichos')||${cfg(so(R.bichos,IDS))}),'{rodizio}',${cfg(R.rodizio)}) where chave='rupturas';
`,'desfazer-rupturas-pesadelos.sql':`-- Desfaz rupturas-pesadelos.sql: o rodízio volta aos oito mundos de antes. Rode junto com a volta do site. Quem estiver numa ruptura dos três mapas volta
-- para a praça. Nenhuma conta ou item muda; quem venceu um dos três e ainda não recebeu o prêmio perde esse prêmio.
update ${P}dungeons set fecha=clock_timestamp() where mapa in (${MAPAS.join(',')}) and fecha>clock_timestamp();
update ${P}olimpo_spawns set hp=null,wakes=clock_timestamp()+interval '1 day',generation=generation+1 where i between 20000 and 21199 and kind in ('${IDS.join("','")}');
delete from ${P}dungeon_visitas where mapa in (${MAPAS.join(',')});
update ${P}cat_config set valor=jsonb_set(jsonb_set(jsonb_set(valor,'{mundos}',(valor->'mundos')${MUNDOS.map(k=>`-'${k}'`).join('')}),
  '{bichos}',(valor->'bichos')${IDS.map(k=>`-'${k}'`).join('')}),'{rodizio}',${cfg(R.rodizio.filter((k,i,l)=>!MUNDOS.includes(k)&&l.indexOf(k)===i))}) where chave='rupturas';
delete from ${P}cat_criaturas where id in ('${IDS.join("','")}');
`})
if(require.main===module){for(const [f,s] of Object.entries(montar()))fs.writeFileSync(path.join(__dirname,f),s);console.log('rupturas-pesadelos.sql: '+IDS.join(', '))}
module.exports={montar,IDS,MUNDOS,MAPAS}

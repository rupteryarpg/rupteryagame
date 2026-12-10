
const fs=require('node:fs'),f='src/main.js';let s=fs.readFileSync(f,'utf8');
function once(a,b,label){if(s.split(a).length!==2)throw Error(label+': ponto nao unico '+a.slice(0,130));s=s.replace(a,()=>b);}
function scoped(a,b,cb){const i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<0)throw Error('area ausente '+a);s=s.slice(0,i)+cb(s.slice(i,j))+s.slice(j);}
function editFile(p,cb){const a=fs.readFileSync(p,'utf8');fs.writeFileSync(p,cb(a));}
s="import {prepararItensCombate,buildEquipamento,completarDefesa,danoRecebido,danoEquipado,canalMonstro,defesaMonstro} from './combate/equipamento-combate.js';\nimport {catalogoCompleto,comprarTeste} from './loja-teste.js';\n"+s;
once('const REDE_LOCAL = new URLSearchParams(location.search).get(\'rede\') === \'local\';','const REDE_LOCAL = true;','rede de laboratorio');
once("const CUSTO = {","prepararItensCombate(ITENS);\nconst CUSTO = {","catalogo completo com armas iniciais neutras");
once("return calcularAtributos(n, lv, t);","const stats = completarDefesa(calcularAtributos(n,lv,t),t,n); stats.buildDano=buildEquipamento(ITENS,SAVE.equip[n]); return stats;","atributos e build");
once("const {defesa, ...resto} = st;","const {defesa,resMagica, ...resto} = st;","durabilidade das duas defesas");
once("function rpTipoAtual(){return rpTipo||TIPO_PRINCIPAL[heroi.nome]||'Impact';}","function rpTipoAtual(){return EST.buildDano?.elemento||EST.buildDano?.canal||'Physical';}","elemento vem da arma");
once("function rpArmaduraDano(n,arm,nivel,e){return separarDano(n,arm,nivel,e.nivel??1,heroi.nome,rpTipoAtual(),e.tipo);}","function rpArmaduraDano(n,arm,atributos,e,semTranco){const build=atributos.buildDano||buildEquipamento(ITENS,SAVE.equip[heroi.nome]);const b=semTranco&&rpTipo==='Poison'?{...build,elemento:'Poison'}:build;const buff=heroi.nome==='Ninja'&&Nj.veneno>T&&!semTranco?1.15:1;return danoEquipado(n*buff,arm,atributos.nivel,e.nivel??1,e.tipo,b);}","dano por equipamento");
once("rpArmaduraDano(n,this.armadura||0,atributos.nivel,this)","rpArmaduraDano(n,this.armadura||0,atributos,this,semTranco)","hit usa atributos");
once("if(tipo==='Fire'&&rpTipo==='Fire'&&!semTranco&&(ataque?.origem||'habilidade')==='habilidade')rpQueimar(this,n);","if(tipo==='Fire'&&!semTranco&&(ataque?.origem||'habilidade')==='habilidade')rpQueimar(this,n);","queima da arma e nao da vocacao");
once("const envenenado = () => heroi.nome === 'Ninja' && Nj.veneno > T;","const envenenado = () => heroi.nome === 'Ninja' && Nj.veneno > T && EST.buildDano?.elemento==='Poison';","veneno exige arma");
once("  envenenar(dps, seg) {","  envenenar(dps, seg) {\n    if(EST.buildDano?.elemento!=='Poison')return;","veneno so com arma equipada");
s=s.replaceAll('Lâminas envenenadas','Lâminas encantadas');
once("Passa veneno nas adagas por 10 s: cada golpe envenena o monstro, que perde 12 de vida por segundo durante 5 s.","Encanta a arma por 10 s: +15% de dano. Se a arma tiver Poison, os golpes também envenenam por 5 s.","descricao do ninja");
once("const tipo=TIPOS_HABILIDADES[n]?.[i]||(n==='Mago'&&i===2?'Fire':n==='Ninja'&&i===2?'Poison':null);","const tipo=TIPOS_HABILIDADES[n]?.[i]?(EST.buildDano?.elemento||EST.buildDano?.canal||'Physical'):null;","tooltip sem elemento fixo");
once("descricao:desc,tipo,custo","descricao:desc+(tipo?' · Categoria: '+(EST.buildDano?.canal==='Magic'?'Mágico':'Físico')+'. Elemento vem da arma.':''),tipo,custo","tooltip categoria");
scoped('function ferir(n, de)','function reviver()',body=>{
 const lines=body.split('\n');const matches=lines.map((l,i)=>({l,i})).filter(x=>/\bn\s*=\s*.*(?:danoAposArmadura|EST\.defesa|EST\.armadura)/.test(x.l));if(matches.length!==1)throw Error('ferir mitigacao '+JSON.stringify(matches));
 lines[matches[0].i]="  const canal=de?.canal==='Magic'||canalMonstro(de?.tipo)==='Magic'?'Magic':'Physical'; const nvAtaque=Number.isFinite(de?.nivel)?de.nivel:EST.nivel; n=danoRecebido(n,EST,canal,nvAtaque,H.semResist>T); // defesa correspondente";
 console.log('DEFESA ORIGINAL '+matches[0].l);return lines.join('\n');
});
once("ferir(r.dano);","ferir(r.dano,{tipo:'Necromante',canal:'Magic',nivel:r.dono?.nivel||r.nivel||EST.nivel});","raio magico");
once("n:r.dano}); estourarRaio(r);","n:r.dano,canal:'Magic',nv:r.dono?.nivel||r.nivel||EST.nivel}); estourarRaio(r);","raio remoto");
scoped('function acertarHeroi(', '\nfunction ',body=>{
 if(!body.includes("para:alvo.id, n"))throw Error('acerto inimigo inesperado '+body);
 return body.replace("para:alvo.id, n","para:alvo.id, n, canal:canalMonstro(e.tipo), nv:e.nivel");
});
once("ferir(m.n);","ferir(m.n,{canal:m.canal==='Magic'?'Magic':'Physical',nivel:Number.isFinite(m.nv)?m.nv:EST.nivel});","dano recebido remoto");
once("const ST_NOME = {","const ST_NOME = {resMagica:'resistência mágica',","nome de atributo");
s=s.replace(/defesa:'(?:% de defesa|armadura|pontos de armadura|armadura \(pontos\)|defesa)'/,"defesa:'armadura física'");
once("${nivel}\n    <ul>","${nivel}${rpItemCombate(it)}\n    <ul>","atributos no inventario");
const desc="function rpItemCombate(it){const tipos=it.tipo==='arma'?'<div class=\"tipo\">Categoria: '+(it.canal==='Magic'?'Mágico':'Físico')+' · Elemento: <b style=\"color:'+(CORES_BONUS[it.elemento]||'#ded2ba')+'\">'+(NOMES_TIPO[it.elemento]||'Neutro')+'</b>'+(it.penetracao?' · Penetração '+Math.round(it.penetracao*100)+'%':'')+'</div>':'';return tipos+(it.amplifica?'<div class=\"tipo\" style=\"color:'+CORES_BONUS[it.amplifica]+'\">+'+Math.round(it.amplificacao*100)+'% no bônus '+it.amplifica+' da arma</div>':'');}\n";
once("function htmlDetalhe() {",desc+"function htmlDetalhe() {","detalhes item");
once("function renderPerfil() {","function renderPerfil() {","noop"); // anchor verified; inserted through profile template below
once('    <div class="stats"><div>Vida máxima','    <div class="stats"><div>Armadura física <b>${e.armaduraFisica} · ${e.mitigacaoFisica.toFixed(1)}%</b></div><div>Resistência mágica <b>${e.resistenciaMagica} · ${e.mitigacaoMagica.toFixed(1)}%</b></div><div>Categoria de ataque <b>${e.buildDano?.canal===\'Magic\'?\'Mágico\':\'Físico\'}</b></div><div>Elemento da arma <b>${e.buildDano?.elemento||\'Neutro\'}</b></div><div>Vida máxima','perfil com defesas separadas');
once("familia.textContent=({Undead:","familia.textContent=({Undead:","noop2");
once("rpAfinidades.appendChild(familia);","rpAfinidades.appendChild(familia);const canal=document.createElement('div');canal.className='rp-aff-label';canal.textContent='Ataque '+(canalMonstro(tipoAtual)==='Magic'?'mágico':'físico')+' · Defesa física '+Math.round(defesaMonstro(tipoAtual,e.armadura,'Physical'))+' · Resist. mágica '+Math.round(defesaMonstro(tipoAtual,e.armadura,'Magic'));rpAfinidades.appendChild(canal);","defesas do monstro");
s=s.replace("const tipoAtual=e.tipo;","const tipoAtual=e.tipo;").replace("if(rpAfinidades.dataset.tipo!==tipoAtual){","if(rpAfinidades.dataset.tipo!==tipoAtual+':'+e.nivel){").replace("rpAfinidades.dataset.tipo=tipoAtual;","rpAfinidades.dataset.tipo=tipoAtual+':'+e.nivel;");
const lab=[
"let rpGoldInfinito=false,rpLojaTeste=null;",
"function rpAbrirLojaTeste(){",
" if(!heroi||!H.vivo||PERFIL_ATUAL===null)return;alternarAuto(false);pararTudo();",
" if(!rpLojaTeste){",
"  const modal=document.createElement('div');modal.id='rpLojaTeste';modal.className='rp-gear-modal';",
"  modal.innerHTML='<section role=\"dialog\" aria-modal=\"true\" aria-label=\"Loja completa de teste\"><header><div><small>LABORATÓRIO LOCAL · SEM CONTAS REAIS</small><h2>Loja completa</h2></div><button id=\"rpGearClose\">Fechar</button></header><div class=\"rp-gear-filters\"><input id=\"rpGearBusca\" placeholder=\"Buscar item\"><select id=\"rpGearClasse\"><option value=\"\">Todas as classes</option></select><select id=\"rpGearTipo\"><option value=\"\">Todos os tipos</option></select><select id=\"rpGearNivel\"><option value=\"\">Todos os níveis</option></select></div><p id=\"rpGearSaldo\"></p><div id=\"rpGearList\"></div><footer><button id=\"rpGearPrev\">Anterior</button><span id=\"rpGearPage\"></span><button id=\"rpGearNext\">Próxima</button><span id=\"rpGearMsg\" role=\"status\"></span></footer></section>';",
"  document.body.appendChild(modal);rpLojaTeste=modal;let page=0;const $g=id=>document.getElementById(id);",
"  const opt=(el,v,t)=>{const o=document.createElement('option');o.value=v;o.textContent=t;el.appendChild(o);};",
"  for(const n of HEROIS)opt($g('rpGearClasse'),n,n);for(const [k,v] of Object.entries(TIPO))opt($g('rpGearTipo'),k,v);for(const v of [1,5,15,25,35,50])opt($g('rpGearNivel'),v,'Nv '+v);",
"  const render=()=>{const ids=catalogoCompleto(ITENS,{classe:$g('rpGearClasse').value,tipo:$g('rpGearTipo').value,nivel:$g('rpGearNivel').value,busca:$g('rpGearBusca').value});const pages=Math.max(1,Math.ceil(ids.length/24));page=Math.max(0,Math.min(page,pages-1));$g('rpGearSaldo').textContent=(rpGoldInfinito?'Ouro: ∞':'Ouro: '+SAVE.ouro)+' · '+ids.length+' itens · '+heroi.nome;const list=$g('rpGearList');list.replaceChildren();",
"    for(const id of ids.slice(page*24,page*24+24)){const it=ITENS[id],card=document.createElement('article');card.className='rp-gear-item';card.style.borderColor=RAR[it.rar]?.cor||'#776d58';const ico=document.createElement('div');ico.className='rp-gear-icon';ico.innerHTML=ic(it.ic);const info=document.createElement('div');const name=document.createElement('b');name.textContent=it.nome;name.style.color=RAR[it.rar]?.cor||'#eee';const meta=document.createElement('small');meta.textContent=(it.classe||'Todas as classes')+' · '+RAR[it.rar].nome+' · Nv '+(it.nivelItem||1);const stats=document.createElement('p');stats.textContent=Object.entries(it.st||{}).map(([k,v])=>fmtSt(k,v)).join(' · ')||it.txt;info.append(name,meta,stats);const special=document.createElement('div');special.innerHTML=rpItemCombate(it);info.appendChild(special);const b=document.createElement('button');b.textContent=rpGoldInfinito?'Comprar · ∞':'Comprar · '+Math.max(1,Math.ceil(preco(id)*2));b.onclick=()=>{const result=comprarTeste(SAVE,ITENS,id,preco,rpGoldInfinito);$g('rpGearMsg').textContent=result.mensagem;if(result.ok){$('#ouroN').textContent=rpGoldInfinito?'∞':SAVE.ouro;marcarInv();salvar(true);render();}};card.append(ico,info,b);list.appendChild(card);}",
"    $g('rpGearPage').textContent=(page+1)+' / '+pages;$g('rpGearPrev').disabled=page===0;$g('rpGearNext').disabled=page===pages-1;};",
"  for(const id of ['rpGearBusca','rpGearClasse','rpGearTipo','rpGearNivel'])$g(id).addEventListener(id==='rpGearBusca'?'input':'change',()=>{page=0;render()});",
"  $g('rpGearPrev').onclick=()=>{page--;render()};$g('rpGearNext').onclick=()=>{page++;render()};const close=()=>{modal.hidden=true;canvas.focus()};$g('rpGearClose').onclick=close;modal.addEventListener('pointerdown',e=>{if(e.target===modal)close()});",
"  window.addEventListener('keydown',e=>{if(modal.hidden)return;if(e.key==='Escape'){close();e.preventDefault()}e.stopImmediatePropagation();},true);modal.rpRender=render;",
" }",
" rpLojaTeste.hidden=false;rpLojaTeste.rpRender();",
"}",
"function rpCriarMenuTeste(){",
" const menu=document.getElementById('painel');if(!menu)return;menu.style.setProperty('display','block','important');",
" const area=document.createElement('div');area.className='rp-gear-test-menu';const a=document.createElement('button');a.textContent='Gold infinito: OFF';a.setAttribute('aria-pressed','false');a.onclick=()=>{rpGoldInfinito=!rpGoldInfinito;a.textContent='Gold infinito: '+(rpGoldInfinito?'ON':'OFF');a.classList.toggle('on',rpGoldInfinito);a.setAttribute('aria-pressed',String(rpGoldInfinito));$('#ouroN').textContent=rpGoldInfinito?'∞':SAVE.ouro;};",
" const b=document.createElement('button');b.textContent='Loja completa';b.onclick=rpAbrirLojaTeste;area.append(a,b);menu.appendChild(area);",
" const quick=document.createElement('button');quick.id='rpGearQuick';quick.textContent='Loja de teste';quick.onclick=rpAbrirLojaTeste;document.body.appendChild(quick);",
"}",
].join('\n');
once("const lojasCidade = criarLojas({",lab+"\nconst lojasCidade = criarLojas({","loja teste integral");
once("$('#load').style.display = 'none';","$('#load').style.display = 'none'; rpCriarMenuTeste();","menu teste");
editFile('src/combate/tipos-dano.js',x=>{
 x=x.replace('Necromante:Object.freeze({Holy:.50,Pierce:.15,Ice:-.25,Poison:-.50})','Necromante:Object.freeze({Holy:.50,Pierce:.15,Ice:-.25,Poison:-.50,Necro:-.50})').replace('Poison:-.80})','Poison:-.80,Necro:-.40})').replace('Poison:-.60,Nature:-.20})','Poison:-.60,Nature:-.20,Necro:-.35})').replace('Poison:-.70,Nature:-.15})','Poison:-.70,Nature:-.15,Necro:-.35})').replace('Poison:.30,Slash:.15})','Poison:.30,Slash:.15,Necro:.25})').replace('Poison:.25,Slash:.10})','Poison:.25,Slash:.10,Necro:.20})');
 return x;
});
editFile('src/combate/feedback-dano.js',x=>x.replace("...COR_DANO,Fire:","...COR_DANO,Physical:'#e8e6df',Magic:'#79b8ff',Necro:'#a58aff',Fire:").replace("Fire:'Fogo',Ice:","Physical:'Físico',Magic:'Mágico',Necro:'Necromântico',Fire:'Fogo',Ice:"));
fs.writeFileSync(f,s);fs.appendFileSync('src/estilo.css',fs.readFileSync('src/loja-teste.css','utf8'));
console.log('EQUIPAMENTO COMBATE: atributos duplos, tipo da arma, loja local e ouro infinito.');

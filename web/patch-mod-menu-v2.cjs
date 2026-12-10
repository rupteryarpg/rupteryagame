
const fs=require('node:fs'),f='src/main.js';let s=fs.readFileSync(f,'utf8');
const once=(a,b,label)=>{if(s.split(a).length!==2)throw Error(label+': ancora nao unica '+a.slice(0,120));s=s.replace(a,()=>b)};
const regex=(a,b,label)=>{let k=0;s=s.replace(a,(...args)=>{k++;return b(...args)});if(k!==1)throw Error(label+': '+k)};
function edit(p,fn){const t=fs.readFileSync(p,'utf8');fs.writeFileSync(p,fn(t))}
s="import {prepararItensCombate,buildEquipamento,completarDefesa,danoRecebido,danoEquipado,canalMonstro,defesaMonstro,dividirDefesa} from './combate/equipamento-combate.js';\nimport {criarModMenu} from './mod-menu.js';\nimport './loja-teste.css';\nlet rpGoldInfinito=false;\n"+s;
once("const REDE_LOCAL = new URLSearchParams(location.search).get('rede') === 'local';","const REDE_LOCAL = true;","rede isolada do servidor real");
once("const CUSTO = {","prepararItensCombate(ITENS);\nconst CUSTO = {","elementos por arma");
once("let EST = calcularAtributos('Mago', 1);","let EST = completarDefesa(calcularAtributos('Mago',1),{},'Mago');","estado inicial");
once("return calcularAtributos(n, lv, t);","const stats=completarDefesa(calcularAtributos(n,lv,t),t,n); stats.buildDano=buildEquipamento(ITENS,SAVE.equip[n]); return stats;","calcular defesa e build");
once("const {defesa, ...resto} = st;","const {defesa,resMagica, ...resto} = st;","durabilidade");
once("somar(bonusConjuntoNivel(b, niveis.slice(0, +q)), t);","somar(rpDividirBonus(bonusConjuntoNivel(b,niveis.slice(0,+q)),n),t);","defesas de conjunto");
once("function statsDe(n, comMontaria = montado) {","function rpDividirBonus(b,n){if(!b.defesa)return b;const d=dividirDefesa(b.defesa,n);return {...b,defesa:d.fisica,resMagica:(b.resMagica||0)+d.magica};}\nfunction statsDe(n, comMontaria = montado) {","dividir bonus de conjunto");
once("function rpTipoAtual(){return rpTipo||TIPO_PRINCIPAL[heroi.nome]||'Impact';}","function rpTipoAtual(){return EST.buildDano?.elemento||EST.buildDano?.canal||'Physical';}","sem elemento por vocacao");
once("function rpArmaduraDano(n,arm,nivel,e){return separarDano(n,arm,nivel,e.nivel??1,heroi.nome,rpTipoAtual(),e.tipo);}","function rpArmaduraDano(n,arm,atributos,e,semTranco){const b=atributos.buildDano||buildEquipamento(ITENS,SAVE.equip[heroi.nome]);const build=semTranco&&rpTipo==='Poison'?{...b,elemento:'Poison'}:b;const buff=heroi.nome==='Ninja'&&Nj.veneno>T&&!semTranco?1.15:1;return danoEquipado(n*buff,arm,atributos.nivel,e.nivel??1,e.tipo,build);}","dano armado");
once("rpArmaduraDano(n,this.armadura||0,atributos.nivel,this)","rpArmaduraDano(n,this.armadura||0,atributos,this,semTranco)","atributos do ataque");
once("if(tipo==='Fire'&&rpTipo==='Fire'&&!semTranco&&(ataque?.origem||'habilidade')==='habilidade')rpQueimar(this,n);","if(rpDetalhe?.tipo==='Fire'&&!semTranco&&(ataque?.origem||'habilidade')==='habilidade')rpQueimar(this,n);","queimadura condicionada a arma");
once("const envenenado = () => heroi.nome === 'Ninja' && Nj.veneno > T;","const envenenado = () => heroi.nome === 'Ninja' && Nj.veneno > T && EST.buildDano?.elemento==='Poison';","veneno da arma");
s=s.replaceAll('Lâminas envenenadas','Lâminas encantadas');
once("Passa veneno nas adagas por 10 s: cada golpe envenena o monstro, que perde 12 de vida por segundo durante 5 s.","Encanta a arma por 10 s: +15% de dano. Se a arma possuir Poison, aplica veneno por 5 s.","descricao do encantamento");
once("const tipo=TIPOS_HABILIDADES[n]?.[i]||(n==='Mago'&&i===2?'Fire':n==='Ninja'&&i===2?'Poison':null);","const tipo=TIPOS_HABILIDADES[n]?.[i]?(EST.buildDano?.elemento||EST.buildDano?.canal||'Physical'):null;","tooltip por arma");
once("descricao:desc,tipo,custo","descricao:desc+(tipo?' · Categoria: '+(EST.buildDano?.canal==='Magic'?'Mágico':'Físico')+'. Elemento da arma.':''),tipo,custo","tooltip categoria");
once("function ferir(n, de, nivelAtacante = de?.nivel ?? 1) {","function ferir(n, de, nivelAtacante = de?.nivel ?? 1, canal=canalMonstro(de?.tipo)) {","assinatura real de ferir");
once("n = danoAposArmadura(n, H.semResist > T ? 0 : EST.armadura, nivelAtacante);","n = danoRecebido(n,EST,canal,nivelAtacante,H.semResist>T);","defesa fisica ou magica");
once("ferir(r.dano, null, r.nivel);","ferir(r.dano,null,r.nivel,'Magic');","raio magico local");
once("n:r.dano, nivel:r.nivel});","n:r.dano, nivel:r.nivel, canal:'Magic'});","raio magico remoto");
once("para:alvo.id, n, nivel:e.nivel}","para:alvo.id, n, nivel:e.nivel, canal:canalMonstro(e.tipo)}","ataque remoto com canal");
regex(/ferir\(m\.n,\s*null,\s*m\.nivel(?:\s*\?\?\s*1)?\);/,()=> "ferir(m.n,null,m.nivel??1,m.canal==='Magic'?'Magic':'Physical');","recebimento de ataque remoto");
once("const ST_NOME = {","const ST_NOME = {resMagica:'resistência mágica',","label resistencia");
once("defesa:'armadura'","defesa:'armadura física'","label armadura");
once("function htmlDetalhe() {","function rpItemCombate(it){const el=it.elemento;const color=CORES_BONUS[el]||'#d9caae';let t=it.tipo==='arma'?'<div class=\"tipo\">'+(it.canal==='Magic'?'Dano mágico':'Dano físico')+' · <b style=\"color:'+color+'\">'+(NOMES_TIPO[el]||'Neutro')+'</b>'+(it.penetracao?' · Penetração '+Math.round(it.penetracao*100)+'%':'')+'</div>':'';if(it.amplifica)t+='<div class=\"tipo\" style=\"color:'+CORES_BONUS[it.amplifica]+'\">+'+Math.round(it.amplificacao*100)+'% no bônus '+it.amplifica+' da arma</div>';return t;}\nfunction htmlDetalhe() {","descricao de propriedades");
once('${nivel}\n    <ul>','${nivel}${rpItemCombate(it)}\n    <ul>',"inventario propriedades");
once('<div>Armadura base <b>${fmtNumero(e.armaduraBase, 2)}</b></div><div>Armadura dos itens e bônus <b>${fmtNumero(e.armaduraEquip, 2)}</b></div><div>Armadura total <b>${fmtNumero(e.armadura, 2)}</b></div>','<div>Armadura física <b>${fmtNumero(e.armaduraFisica,2)}</b></div><div>Resistência mágica <b>${fmtNumero(e.resistenciaMagica,2)}</b></div><div>Redução física <b>${fmtNumero(e.mitigacaoFisica,2)}%</b></div><div>Redução mágica <b>${fmtNumero(e.mitigacaoMagica,2)}%</b></div><div>Categoria da arma <b>${e.buildDano?.canal==="Magic"?"Mágico":"Físico"}</b></div><div>Elemento da arma <b>${e.buildDano?.elemento||"Neutro"}</b></div>',"perfil novos atributos");
once('<div>Redução contra nível ${nv.lv} <b>${fmtNumero(e.defesa, 2)}%</b></div>','<div>Mitigação estimada contra nível ${nv.lv}</div>',"perfil nao duplicar");
once("rpAfinidades.appendChild(familia);","rpAfinidades.appendChild(familia);const c=document.createElement('div');c.className='rp-aff-label';c.textContent='Ataque '+(canalMonstro(tipoAtual)==='Magic'?'mágico':'físico')+' · Armadura '+Math.round(defesaMonstro(tipoAtual,e.armadura,'Physical'))+' · Resist. mágica '+Math.round(defesaMonstro(tipoAtual,e.armadura,'Magic'));rpAfinidades.appendChild(c);","painel do alvo");
s=s.replace("if(rpAfinidades.dataset.tipo!==tipoAtual){","if(rpAfinidades.dataset.tipo!==tipoAtual+':'+e.nivel){").replace("rpAfinidades.dataset.tipo=tipoAtual;","rpAfinidades.dataset.tipo=tipoAtual+':'+e.nivel;");
once("function salvar(ja) { sujo = true; if (ja) gravar(); }","function salvar(ja) { if(rpGoldInfinito)SAVE.ouro=Math.max(SAVE.ouro,1000000000);sujo = true; if (ja) gravar(); }","ouro de teste");
s=s.replaceAll("$('#ouroN').textContent = SAVE.ouro;","$('#ouroN').textContent = rpGoldInfinito?'∞':SAVE.ouro;");
once("$('#load').style.display = 'none';","$('#load').style.display = 'none';\n  criarModMenu({itens:ITENS,classes:HEROIS,rar:RAR,tipos:TIPO,classe:()=>heroi.nome,save:()=>SAVE,ativo:()=>PERFIL_ATUAL!==null&&H.vivo&&!lobbyPersonagens?.visivel(),ic,fmt:fmtSt,detalhe:rpItemCombate,pegar:id=>{const ok=pegar(id,1);marcarInv();return ok;},ouro:()=>rpGoldInfinito,alternarOuro:()=>{rpGoldInfinito=!rpGoldInfinito;if(rpGoldInfinito)SAVE.ouro=Math.max(1000000000,SAVE.ouro);salvar(true);$('#ouroN').textContent=rpGoldInfinito?'∞':SAVE.ouro;return rpGoldInfinito;},parar:()=>{alternarAuto(false);pararTudo();},foco:()=>canvas.focus()});","mod menu");
edit('src/combate/equipamento-combate.js',x=>x.replace("defesa:fisica,armaduraFisica:fisica","defesa:reducaoArmadura(fisica,stats.nivel)*100,defesaBase:d.fisica,armaduraFisica:fisica").replace("(bonus.resMagica||0)","(bonus?.resMagica||0)"));
edit('src/combate/tipos-dano.js',x=>x.replace('Necromante:Object.freeze({Holy:.50,Pierce:.15,Ice:-.25,Poison:-.50})','Necromante:Object.freeze({Holy:.50,Pierce:.15,Ice:-.25,Poison:-.50,Necro:-.50})').replace('Poison:-.80})','Poison:-.80,Necro:-.40})').replace('Poison:-.60,Nature:-.20})','Poison:-.60,Nature:-.20,Necro:-.35})').replace('Poison:-.70,Nature:-.15})','Poison:-.70,Nature:-.15,Necro:-.35})').replace('Poison:.30,Slash:.15})','Poison:.30,Slash:.15,Necro:.25})').replace('Poison:.25,Slash:.10})','Poison:.25,Slash:.10,Necro:.20})'));
edit('src/combate/feedback-dano.js',x=>x.replace("...COR_DANO,Fire:","...COR_DANO,Physical:'#e8e6df',Magic:'#79b8ff',Necro:'#a58aff',Fire:").replace("Fire:'Fogo',Ice:","Physical:'Físico',Magic:'Mágico',Necro:'Necromântico',Fire:'Fogo',Ice:"));
// The lab must never attach to a player's cloud save; isolate browser storage keys even if URL changes.
for(const p of ['src/main.js','src/lobby/personagens.js','src/lobby/lobby.js']){
 let t=p===f?s:fs.readFileSync(p,'utf8');if(/\blocalStorage\b/.test(t)){
  const helper="const rpLabStorage={getItem:k=>localStorage.getItem('rp-lab-v2:'+k),setItem:(k,v)=>localStorage.setItem('rp-lab-v2:'+k,v),removeItem:k=>localStorage.removeItem('rp-lab-v2:'+k)};\n";
  t=helper+t.replace(/\blocalStorage\b/g,'rpLabStorage');
 }
 if(p===f)s=t;else fs.writeFileSync(p,t);
}
fs.writeFileSync(f,s);console.log('MOD MENU + ARMAS E DEFESAS: patch aplicado.');

// A casa do jogador: a tabela é a mesma no jogo e no servidor, e tudo o que ela cita existe (item, arte, nome).
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs');process.chdir(__dirname)
const le=f=>fs.readFileSync(f,'utf8'),G=JSON.parse(le('casa.json')),sql=le('servidor/casa-do-jogador.sql'),js=le('casa.js'),A=JSON.parse(/LATERAL_MOVEIS=(\{.*\});/s.exec(le('lateral-arte-moveis.js'))[1])
// 1. Uma tabela só: a do servidor é o casa.json.
assert.deepEqual(JSON.parse(/values\('casa',\$cfg\$(.*?)\$cfg\$/s.exec(sql)[1]),{...G,chefes:G.chefes.filter(k=>k!=='w_rainha')},'casa.json e casa-do-jogador.sql estão diferentes')
assert(le('servidor/inferno-e-praga.sql').includes(`||'["w_rainha"]') where chave='casa'`),'o troféu da Rainha entra em inferno-e-praga.sql')
// 2. Todo móvel tem preço, desenho e nome; toda luminária tem luz; todo chefe tem troféu.
const REG=['bosque','cnossos','nerethis','vorgath'],nomes=/const NOME=(\{.*?\}\});/s.exec(js)[1],N=Function('return '+nomes)()
for(const [lugar,R] of Object.entries(G.moveis)){assert.deepEqual(Object.keys(R),REG,lugar);for(const r of REG){assert(A.pecas[lugar+'-'+r]?.length,'sem arte: '+lugar+'-'+r);assert(N[lugar][r],'sem nome: '+lugar+'-'+r)}}
for(const r of REG)assert(A.luz[r]?.length>=4,'luminária sem luz: '+r)
for(const c of G.chefes)assert(A.pecas['trofeu-'+c],'sem troféu: '+c)
// Troféu que vem como item (primitivos.json): tem arte, existe no catálogo e não é de um dos chefes de sala.
const PR=JSON.parse(le('primitivos.json'));for(const [id,k] of Object.entries(PR.casa)){assert(A.pecas['trofeu-'+k],'sem troféu: '+k);assert(PR.espolio[id],'troféu fora da lista: '+id);assert(!G.chefes.includes(k),k)}
assert(le('servidor/primitivos.sql').includes(JSON.stringify({itens:PR.casa})),'casa: rode node servidor/gerar-primitivos.cjs');
assert.equal(A.parede.length,G.parede);assert.deepEqual(G.lugares[2],Object.keys(G.moveis))
// 3. Os materiais existem no catálogo do servidor, e a obra pede de mais de uma região (para o Mercado ter para quem vender).
const cat=le('servidor/catalogo.sql');for(const c of [...Object.values(G.niveis),...Object.values(G.moveis).flatMap(Object.values)]){assert(c.ouro>0);for(const [k,n] of Object.entries(c.itens)){assert(cat.includes("'"+k+"'")||cat.includes('"'+k+'"'),'item fora do catálogo: '+k);assert(Number.isInteger(n)&&n>0)}}
assert(Object.keys(G.niveis[2].itens).length>=3)
// 4. Nenhuma peça sai da sala nem cobre o baú do depot (x 115 a 175): só o tapete pode passar na frente dele, e fica mais abaixo.
for(const [k,L] of Object.entries(A.pecas))if(!/^(trofeu|janela|tapete)-/.test(k))for(const q of L)assert(q[4]+q[2]<=115||q[4]>=175,k+' em cima do depot');else if(k.startsWith('tapete-'))for(const q of L)assert(q[5]>30&&q[5]+q[3]<166,k+' fora do chão')
console.log('Casa OK · '+Object.keys(A.pecas).length+' peças, '+Object.keys(G.niveis).length+' obra, '+G.chefes.length+' troféus')

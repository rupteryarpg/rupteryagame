const vm=require('vm'),fs=require('fs'),assert=require('assert');
const html=fs.readFileSync('dist-teste/completo.html','utf8');
const scripts=Array.from(html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)).filter(m=>!m[1].includes('idioma.js'))
for (const [i,m] of scripts.entries())if(!m[1].includes('type='))new vm.Script(m[2],{filename:'parte'+i});
const els={},events={},nod=()=>({open:false,hidden:false,offsetWidth:18,style:{},querySelectorAll:()=>[],prepend(){},append(){},addEventListener(){},setAttribute(){},classList:{toggle(){}}}), get=id=>els[id]??=nod();
const param=()=>({value:1,setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}})
let sources=0;
const node=()=>({connect(){},disconnect(){},stop(){},start(){sources++;if(!this.loop)setImmediate(()=>this.onended?.())},gain:param(),pan:param(),playbackRate:param(),threshold:param(),ratio:param(),knee:param(),attack:param(),release:param()})
const ctx={state:'running',currentTime:1,createGain:node,createBufferSource:node,createDynamicsCompressor:node,createStereoPanner:node,decodeAudioData:async b=>{assert(b.byteLength>300);return {duration:60}}}
const hero={id:'glad',x:288,y:288,gx:9,gy:9,cd:{},c:{type:'melee'}},floor={key:'inicial',base:0,footsteps:Array(3072).fill('g'),fires:[]}
const world={p:hero,document:{body:nod(),createElement:nod,getElementById:get,querySelector:nod,addEventListener(){}},compactEffects:{},Image:class{},MutationObserver:class{observe(){}},AudioContext:class{constructor(){return ctx}},worldTime:0,addEventListener:(k,f)=>events[k]=f,Frontier:{huntAt:()=>floor},localStorage:{getItem(){},setItem(){}},atob:v=>Buffer.from(v,'base64').toString('latin1'),setTimeout,console,setInterval:f=>events.interval=f,target:null,shots:[]}
world.window=world;
const faixa={x0:0,cena:'casa'};world.Lateral={origem:f=>(f.origem??f.x0??0)*32,de:()=>true,faixa:()=>faixa};
vm.runInNewContext(scripts[21][2],world);
const a=world.RPSom,c=a.combat;
const wait=()=>new Promise(r=>setImmediate(r)), advance=async()=>{await wait();ctx.currentTime+=3.5;world.worldTime+=3.5;c.tick();await wait();await wait()}
async function smoke(){
 a.activate();await advance();assert.equal(a.scene(),'musicas/entrada');get('rp-lobby').hidden=true;
 for(const [cena,s] of [['casa','musicas/casa'],['cidade2','musicas/cidade'],['bosque1','mapas/sylvaren'],['altheon1','mapas/altheon'],['eter1','mapas/eter'],['harpias1','mapas/harpias'],['nerethis1','mapas/nerethis'],['muralhas1','mapas/muralhas'],['vorgath3','mapas/vorgath'],['atrio1','mapas/atrio'],['cume1','chefes/grifo'],['ocaso1','chefes/cavaleiro'],['bronze1','chefes/minotauro'],['jardim1','chefes/medusa'],['caldeira1','chefes/dragao'],['fenda1','chefes/abismo'],['gvg1','musicas/gvg']]){
 faixa.cena=cena;events['rp-hunt-travel']({detail:{walking:true}});await advance();assert.equal(a.scene(),s,cena);assert.equal(get('ra-where').textContent.startsWith('Tentando'),false)}
 const m={id:'w_gargoyle',x:300,y:300,gx:10,gy:10,hp:123,bite:{melee:true},seq:1};
 c.wing(m,'idle',1);c.enemy(m,.1,'attack');a.coin();a.step(hero);await wait();await advance();c.impact(m,true);await wait();await advance();c.remote(m,'death');await advance();
 const stats=a.stats;console.log(stats);assert(stats.ouro&&stats.passos&&stats.asas&&stats.criaturas.w_gargoyle.ataque&&stats.criaturas.w_gargoyle.queda);assert(!stats.criaturas.w_gargoyle.dano,'o monstro gemeu ao apanhar');
 for(const id of ['glad','sam','arch','mage','viking','pyro','cent','dwarf','clerig']){
 hero.id=id;for(const k of 'qerf'){let start=sources;hero.cd[k]=world.worldTime+4;if(k==='q'&&['mage','pyro'].includes(id))c.shot(true);c.tick();await wait();await advance();assert(sources>start,id+' '+k)}}
 
const catalog=JSON.parse(fs.readFileSync('audio.js','utf8').split('const catalog=')[1].split(';')[0]);
for(const [id,q] of Object.entries(catalog)){
 const o={id,x:288,y:288,bite:{melee:true},step:{},seq:1};
 c.remote(o,'attack');await advance();
 c.remote(o,'hurt');await advance();
 c.remote(o,'death');await advance();
 if(q.wing)c.wing(o,'flying',q.frames[0]);else c.stepMob(o);
 await advance();const r=stats.criaturas[id];assert(r&&!r.dano&&r.ataque&&r.queda&&r.movimento,id);
}
console.log('Bestiário validado',Object.keys(catalog).length);
// A música de cada mapa com o ambiente da cena, e os sons presos a lugares.
faixa.cena='';const CENAS={vorgath2:{vida:{sons:[['lava',1056,400,.9],['fogo',1100,200],['inexistente',1056,300,1]]}},nerethis1:{vida:{fogos:[['x_queda',6,1010,8,9],['tocha',4,1080,8,9]]}}};
world.LateralCenas={CENAS};
for(const [key,cena,musica,amb] of [['inicial','casa','musicas/casa','casa'],['inicial','cidade1','musicas/cidade','cidade'],['legacy','cursed1','mapas/morvane','cursed'],['bosque','bosque2','mapas/sylvaren','bosque'],['olimpo','altheon1','mapas/altheon','altheon'],['estige','nerethis1','mapas/nerethis','nerethis'],['hades','vorgath2','mapas/vorgath','vorgath'],['dg0','dg_nox1','mapas/dungeon','dungeon'],['dg11','vorgath1','mapas/dungeon','dungeon'],['dg2','rx_lago1','suspense/lago','lago'],['dg2','rx_tear1e','suspense/tear','tear'],['dg2','rx_serra1','suspense/serra','serra'],['esgotos','esgoto2','mapas/esgoto','esgoto'],['templo','cnossos3','mapas/cnossos','cnossos'],['atrio','atrio1','mapas/atrio','atrio'],['ceu','eter2','mapas/eter','eter'],['harpias','harpias1','mapas/harpias','harpias'],['muralhas','muralhas2','mapas/muralhas','muralhas'],['coroa','coroa1','mapas/coroa','coroa'],['boss_room','cume1','chefes/grifo','harpias'],['boss_room','fenda1','chefes/abismo','vorgath'],['ceu','semtrilha1','musicas/cidade','cidade']]){
 floor.key=key;faixa.cena=cena;hero.x=1056;events['rp-hunt-travel']({detail:{walking:true}});await advance();
 const s=a.state();assert.equal(s.musica,musica+'.mp3',key);assert.equal(s.ambiente,'ambientes/'+amb+'.mp3',key);
 events.interval();await wait();assert.deepEqual(Object.keys(a.state().lugares).sort(),({vorgath2:['fogo','lava'],nerethis1:['fogo','lavaqueda']})[cena]||[],cena)
}
faixa.cena='vorgath2';hero.x=200;events.interval();assert.deepEqual(Object.keys(a.state().lugares),[]);
// A lava soa onde está. E a entrada sorteada da dungeon, que dungeon.js informa, soa onde abriu.
const soa=async x=>{hero.x=x;events.interval();await wait();return Object.keys(a.state().lugares).sort()};
CENAS.vorgath2.vida.sons=[['lava',300,200,.9]];assert.deepEqual(await soa(300),['lava']);assert.deepEqual(await soa(1748),[]);
world.RPDungeon={sons:()=>[['dg',900,380,.9]]};assert.deepEqual(await soa(900),['dg']);delete world.RPDungeon;assert.deepEqual(await soa(900),[]);
hero.x=288;
// Golpe em área com som próprio na hora do dano, e o aviso de quem percebe o herói.
{const o={id:'inf_olho',x:288,y:288,seq:3,aggro:true,bite:{big:true,at:{x:300,y:288},end:world.worldTime+.74}};c.enemy(o,.2,'attack');await advance();c.wing(o,'walk',4);await advance();const r=stats.criaturas.inf_olho;assert(r.ataque2===1&&r.alerta===1,JSON.stringify(r))}
assert.equal(stats.erros.length,0);console.log('OK',scripts.length,'scripts, 23 trilhas, 14 ambientes de lado, sons de lugar, 36 habilidades, asas / ataque / dano / queda, ouro, passos.',sources,'fontes simuladas')
}
smoke().catch(e=>{console.log(e.message,e.stack.slice(0,350));process.exitCode=1})

const vm=require('vm'),fs=require('fs'),assert=require('assert');
const html=fs.readFileSync('dist/completo.html','utf8');
const scripts=Array.from(html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))
for (const [i,m] of scripts.entries())if(!m[1].includes('type='))new vm.Script(m[2],{filename:'parte'+i});
const els={},events={},nod=()=>({open:false,hidden:false,offsetWidth:18,style:{},querySelectorAll:()=>[],prepend(){},append(){},addEventListener(){},setAttribute(){},classList:{toggle(){}}}), get=id=>els[id]??=nod();
const param=()=>({value:1,setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}})
let sources=0;
const node=()=>({connect(){},disconnect(){},stop(){},start(){sources++;if(!this.loop)setImmediate(()=>this.onended?.())},gain:param(),pan:param(),playbackRate:param(),threshold:param(),ratio:param(),knee:param(),attack:param(),release:param()})
const ctx={state:'running',currentTime:1,createGain:node,createBufferSource:node,createDynamicsCompressor:node,createStereoPanner:node,decodeAudioData:async b=>{assert(b.byteLength>300);return {duration:60}}}
const hero={id:'glad',x:288,y:288,gx:9,gy:9,cd:{},c:{type:'melee'}},floor={key:'inicial',base:0,footsteps:Array(3072).fill('g'),fires:[]}
const world={p:hero,document:{body:nod(),createElement:nod,getElementById:get,querySelector:nod,addEventListener(){}},compactEffects:{},Image:class{},MutationObserver:class{observe(){}},AudioContext:class{constructor(){return ctx}},worldTime:0,addEventListener:(k,f)=>events[k]=f,Frontier:{huntAt:()=>floor},localStorage:{getItem(){},setItem(){}},atob:v=>Buffer.from(v,'base64').toString('latin1'),setTimeout,console,setInterval:f=>events.interval=f,target:null,shots:[]}
world.window=world;
vm.runInNewContext(scripts[21][2],world);
const a=world.RPSom,c=a.combat;
const wait=()=>new Promise(r=>setImmediate(r)), advance=async()=>{await wait();ctx.currentTime+=3.5;world.worldTime+=3.5;c.tick();await wait();await wait()}
async function smoke(){
 a.activate();await advance();assert.equal(a.scene(),'altar');get('rp-lobby').hidden=true;
 for(const [key,x,y,s] of [['inicial',8,10,'cidade'],['arredores',9,3,'floresta'],['arredores',32,13,'campos-orcs'],['olimpo',2,19,'olimpo'],['ceu',8,31,'ceu'],['ceu',32,10,'ninho'],['estige',1,8,'cemiterio'],['muralhas',1,8,'presa-negra'],['hades',1,8,'subterraneo'],['hades',33,40,'poco'],['v2',1,8,'cemiterio'],['camp',0,1,'campos-orcs']]){
 floor.key=key;hero.gx=x;hero.gy=y;events['rp-hunt-travel']({detail:{walking:true}});await advance();assert.equal(a.scene(),s);assert.equal(get('ra-where').textContent.startsWith('Tentando'),false)}
 const m={id:'w_gargoyle',x:300,y:300,gx:10,gy:10,hp:123,bite:{melee:true},seq:1};
 c.wing(m,'idle',1);c.enemy(m,.1,'attack');a.coin();a.step(hero);await wait();await advance();c.impact(m,true);await wait();await advance();c.remote(m,'death');await advance();
 const stats=a.stats;console.log(stats);assert(stats.ouro&&stats.passos&&stats.asas&&stats.criaturas.w_gargoyle.ataque&&stats.criaturas.w_gargoyle.queda&&stats.criaturas.w_gargoyle.dano);
 for(const id of ['glad','sam','arch','mage','viking','pyro','cent','dwarf','clerig']){
 hero.id=id;for(const k of 'qerf'){let start=sources;hero.cd[k]=world.worldTime+4;if(k==='q'&&['mage','pyro'].includes(id))c.shot(true);c.tick();await wait();await advance();assert(sources>start,id+' '+k)}}
 
const catalog=JSON.parse(fs.readFileSync('audio.js','utf8').split('const catalog=')[1].split(';')[0]);
for(const [id,q] of Object.entries(catalog)){
 const o={id,x:288,y:288,bite:{melee:true},step:{},seq:1};
 c.remote(o,'attack');await advance();
 c.remote(o,'hurt');await advance();
 c.remote(o,'death');await advance();
 if(q.wing)c.wing(o,'flying',q.frames[0]);else c.stepMob(o);
 await advance();const r=stats.criaturas[id];assert(r&&r.dano&&r.ataque&&r.queda&&r.movimento,id);
}
console.log('Bestiário validado',Object.keys(catalog).length);
// Mapas de lado: a música de sempre com o ambiente da cena, sem regra por coordenada, e os sons presos a lugares.
const faixa={x0:0,cena:''},CENAS={vorgath2:{vida:{sons:[['lava',1056,400,.9],['fogo',1100,200],['inexistente',1056,300,1]]}},nerethis1:{vida:{fogos:[['x_queda',6,1010,8,9],['tocha',4,1080,8,9]]}}};
world.Lateral={origem:f=>(f.origem??f.x0??0)*32,de:z=>z.lado,faixa:()=>faixa};world.LateralCenas={CENAS};floor.lado=true;
for(const [key,cena,musica,amb] of [['inicial','casa','cidade','casa'],['legacy','cursed1','cemiterio','cursed'],['bosque','bosque2','floresta','bosque'],['olimpo','altheon1','olimpo','altheon'],['estige','nerethis1','cemiterio','nerethis'],['hades','vorgath2','subterraneo','vorgath'],['dg0','dg_bosque1','subterraneo','dungeon'],['dg11','vorgath1','subterraneo','dungeon'],['esgotos','esgoto2','subterraneo','esgoto'],['templo','cnossos3','altar','cnossos'],['atrio','atrio1','campos-orcs','atrio'],['ceu','eter2','ceu','eter'],['harpias','harpias1','ninho','harpias'],['muralhas','muralhas2','poco','muralhas'],['coroa','coroa1','ninho','coroa'],['ceu','ceu1','ceu','ceu']]){
 // gx e gy no meio do antigo Poço das Mil Pupilas e do Ninho: na faixa de lado não podem trocar a trilha
 floor.key=key;faixa.cena=cena;hero.gx=33;hero.gy=key==='ceu'?10:40;hero.x=1056;events['rp-hunt-travel']({detail:{walking:true}});await advance();
 const s=a.state();assert.equal(s.musica,'musicas/'+musica+'.mp3',key);assert.equal(s.ambiente,'ambientes/'+amb+'.mp3',key);
 events.interval();await wait();assert.deepEqual(Object.keys(a.state().lugares).sort(),({vorgath2:['fogo','lava'],nerethis1:['fogo','lavaqueda']})[cena]||[],cena)
}
faixa.cena='vorgath2';hero.x=200;events.interval();assert.deepEqual(Object.keys(a.state().lugares),[]);
// Andar espelhado da dungeon: a lava de 300 passa a soar em 1748 (2048 − 300). E a entrada sorteada, que dungeon.js informa, soa onde abriu.
const soa=async x=>{hero.x=x;events.interval();await wait();return Object.keys(a.state().lugares).sort()};
CENAS.vorgath2.vida.sons=[['lava',300,200,.9]];assert.deepEqual(await soa(300),['lava']);faixa.espelho=true;assert.deepEqual(await soa(300),[]);assert.deepEqual(await soa(1748),['lava']);delete faixa.espelho;
world.RPDungeon={sons:()=>[['dg',900,380,.9]]};assert.deepEqual(await soa(900),['dg']);delete world.RPDungeon;assert.deepEqual(await soa(900),[]);
hero.x=288;floor.lado=false;
// Golpe em área com som próprio na hora do dano, e o aviso de quem percebe o herói.
{const o={id:'inf_olho',x:288,y:288,seq:3,aggro:true,bite:{big:true,at:{x:300,y:288},end:world.worldTime+.74}};c.enemy(o,.2,'attack');await advance();c.wing(o,'walk',4);await advance();const r=stats.criaturas.inf_olho;assert(r.ataque2===1&&r.alerta===1,JSON.stringify(r))}
assert.equal(stats.erros.length,0);console.log('OK',scripts.length,'scripts, 11 trilhas, 14 ambientes de lado, sons de lugar, 36 habilidades, asas / ataque / dano / queda, ouro, passos.',sources,'fontes simuladas')
}
smoke().catch(e=>{console.log(e.message,e.stack.slice(0,350));process.exitCode=1})

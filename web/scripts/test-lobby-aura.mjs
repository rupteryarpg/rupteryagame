import test from 'node:test';
import assert from 'node:assert/strict';
import {ALTARES,criarEfeitosDoLobby} from '../src/lobby/lobby-aura.js';
function montar(){
 const ops=[],g={addColorStop(){}};
 const ctx=new Proxy({}, {get(o,p){if(p in o)return o[p];if(p==='createLinearGradient'||p==='createRadialGradient')return ()=>g;return (...args)=>ops.push([p,...args]);},set(o,p,v){o[p]=v;return true;}});
 const fx=criarEfeitosDoLobby({width:1254,height:706,getContext:()=>ctx});
 return {fx,ops,frame(dt=.05){ops.length=0;fx.quadro(dt);return ops.map(x=>x.slice());}};
}
test('Brisa anima sem nenhum altar selecionado',()=>{
 const a=montar(),antes=a.frame(),depois=a.frame();
 assert.ok(antes.some(v=>v[0]==='bezierCurveTo'));
 assert.notDeepEqual(antes,depois);
 assert.equal(antes.filter(v=>v[0]==='arc').length,0);
});
test('Aura apenas no altar selecionado e no plano dos pes',()=>{
 const a=montar();for(let i=0;i<3;i++){
  a.fx.selecionar(i);const p=a.frame();
  assert.ok(p.some(v=>v[0]==='translate'&&Math.abs(v[1]-ALTARES[i]*1254)<.001&&Math.abs(v[2]-.529*706)<.001));
  const spark=p.filter(v=>v[0]==='arc'&&v[1]!==0);
  assert.equal(spark.length,50);
  assert.ok(spark.every(v=>Math.abs(v[1]-ALTARES[i]*1254)<.05*1254&&v[2]<.529*706));
 }
});
test('Fios de luz e particulas se movem e deixam de existir ao voltar',()=>{
 const a=montar();a.fx.selecionar(1);const p=a.frame();for(let i=0;i<30;i++)a.frame();const q=a.frame();
 assert.notDeepEqual(p.filter(v=>v[0]==='arc'),q.filter(v=>v[0]==='arc'));
 assert.equal(q.filter(v=>v[0]==='bezierCurveTo').length,22);
 a.fx.limpar();assert.equal(a.fx.selecionado(),-1);
 assert.equal(a.frame().filter(v=>v[0]==='arc').length,0);
});
test('Selecao invalida nao ativa magia',()=>{
 const a=montar();a.fx.selecionar(9);assert.equal(a.fx.selecionado(),-1);
 assert.equal(a.frame().filter(v=>v[0]==='arc').length,0);
});

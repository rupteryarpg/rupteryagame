// Ratazanas de Morvane. Coordenadas a partir do apoio dos pés, em pixels do mapa.
// A animação troca poses e move peças inteiras. O contorno vem por último.
const paleta={
 K:'131313',k:'1a1932',a:'2a2f4e',b:'424c6e',c:'657392',d:'92a1b9',e:'c7cfdd',W:'ffffff',
 z:'1c121c',u:'391f21',v:'5d2c28',w:'8a4836',x:'bf6f4a',y:'e69c69',s:'f6ca9f',i:'f9e6cf',
 P:'f68187',p:'c85086',q:'622461',U:'571c27',R:'891e2b',r:'c42430',j:'ea323c',J:'f5555d',
 O:'c64524',o:'e07438',g:'edab50',G:'ffc825',Y:'ffeb57',
 n:'0c2e44',t:'00396d',T:'0069aa',B:'0098dc',A:'00cdf9',
 1:'272727',2:'3d3d3d',3:'5d5d5d',4:'858585',5:'b4b4b4'
}
const {round,sin,cos,PI}=Math
const tons=grande=>grande?'zuvwxy':'k12345'
function quadro(grande,p={}){
 const {x=0,y=0,dx=0,dy=0,ar=0,cauda=0,passo=0,olho=false,boca=0,garra=0,
        pe=[[-5,0],[5,0]],queda=0,caido=false,flash=false}=p
 const g=+grande, t=tons(g), m=new Map()
 const ponto=(a,b,c)=>m.set(round(a)+112*round(b),c)
 function bloco(a,b,linhas,cores={}){
   linhas.split('/').forEach((r,j)=>[...r].forEach((c,i)=>{
     if(c!=='.')ponto(a+i,b+j,cores[c]||c)
   }))
 }
 function traco(x1,y1,x2,y2,cores,horizontal=Math.abs(x2-x1)>Math.abs(y2-y1)){
   const n=Math.max(Math.abs(x2-x1),Math.abs(y2-y1),1)
   for(let i=0;i<=n;i++){
     const a=round(x1+(x2-x1)*i/n),b=round(y1+(y2-y1)*i/n)
     const longo=horizontal
     for(let j=0;j<cores.length;j++)ponto(a+(longo?0:j),b+(longo?j:0),cores[j])
   }
 }
 // Cauda nua, mais grossa na raiz. A ponta reage depois da garupa.
 const base=x-5-g, altura=y-10-g
 for(let i=60;i>=0;i--){
   const u=i/60,v=1-u
   const a=round(base*v*v*v+3*v*v*u*(base-13)+3*v*u*u*(-16-4*g)+u*u*u*(-28-3*g+ar))
   const b=round(altura*v*v*v+3*v*v*u*(altura-9+cauda)+3*v*u*u*(1-cauda)+u*u*u*(-6+ar+cauda+queda))
   ponto(a,b+1,'q')
   ponto(a,b,i%10<3?'p':'P')
   if(i<28)ponto(a,b+2,'U')
 }
 const sy=y-19-3*g, sx=x-3-g
 // Pernas opostas: joelho, cano da bota, bico. Os dois pés têm o mesmo chão.
 function perna(lado){
   const [a,h]=pe[lado],l=x+(lado?3:-3),b=Math.min(y-9-g,-6)
   const j=round((a+l)/2)+2+g
   traco(l-2,b,j-2,h-5,lado?'aabca':'kaaba',false)
   traco(j-2,h-5,a-2,h-3,lado?'uwxwv':'uvwwv',false)
   bloco(a-3,h-6,'uvwwwxv/.uwwxv/.uvwwv/.uvwwxx/.uvvvwwx/.zuuuuuz',
        lado?{x:'w',w:'v',v:'u'}:{})
   if(g)fivela(a,h)
 }
 function fivela(a,h){bloco(a-2,h-5,'vvgGv/uvovu')}
 if(!caido){perna(1);perna(0)}
 else bloco(-13,-6,'...vwwwv...aww/.vwwxgvvabbcb/wwwwgvukabbbba/uvvvuvvabaaaaa/zzzzzzzzkkkkkk')
 // O braço de trás, inclinado para a frente. Punho e mão compartilham a âncora.
 if(!caido){
   const a=x+10+g-round(passo*.65)+garra,b=sy+7+g+Math.abs(passo%2)
   traco(x+3,sy+3,x+6,sy+7,g?'uRrRU':'knTtn')
   traco(x+6,sy+6,a,b,g?'RrRU':'bcaK',true)
   bloco(a-1,b-1,'uvvv/.yssy/.xyysi/.uvy.i/..u')
 }
 // Casaca, colete, faixa e cinto. Costas recurvadas e peito claro.
 const corpo=caido?-14:sy
 if(g)bloco(x-12,corpo+3,'......Rrjj/...Urrjrrr/..RrjrRRRR/..rjrRRRRU/.RrrRRRRUU/.RrRRRUUUz/.rRRRUUUzz/rRRRUUUzzz/RRRUUUzzz/RRUUUuuz/RUUUuoog/UUuoggg/Uoggo/oo')
 bloco(x-8,corpo,'....ntTTTTtn/..ntTBBBTttns/.ntTBBTTTtnwis/.tTBBTTTttnxiis/ntTTTTtttnwdeee/ntTTttttnnoaabb/nttttttnnnGceee/.nttttnnnotnbb/.nnnnnnnoottnt/.UrrjjjjjrjrrR/.uwvwwvvvGGGvv/.uvuuuuuuGzGvu/..kabbbbaogo/..kaaaakkkk',
  g?{n:'U',t:'R',T:'r',B:'j',j:'A',r:'B',R:'t'}:{})
 if(g&&!caido)bloco(x-7,corpo+12,'RURkaabaaGow/RUukaaaaaav/Uuukaaaakk/..ukk.kkk')
 // Leve inclinação da cabeça no bote, sem deformar focinho, dentes ou orelha.
 const H=x-6+dx, V=caido?-16:y-31-3*g+dy
 const pelo={'1':t[1],'2':t[2],'3':t[3],'4':t[4],'5':t[5]}
 function rosto(a,b,rows){bloco(H+a,V+b,rows,pelo)}
 if(!g){
   // As duas pontas da bandana ondulam com atraso.
   traco(H+2,V+5,H-5,V+3+ar,'jrR')
   traco(H-5,V+3+ar,H-9,V+5+ar,'rU')
   traco(H,V+6,H-7,V+8-ar,'rRU')
 }
 rosto(9,0,'.1234/12qPp3/12qpq3/.1232')
 rosto(0,2,'...223344443/...3445555544/..334455554543/.23444554444543/22334444434454432/12334443kk4KK343332/..23345322KJjK455544bK/.234455442KRRK5iiiiiPKK/12344434442245iissssKK/.23334d555555ssixxu/..24deeeiiisxxuKWi/.23ceiiiiisywu..Wi/..bbdsissxwu....i/...bbdwvuu')
 if(olho)rosto(10,8,'kkk/Kkk')
 if(g)rosto(0,12,'..5iiiis/.5iiis/.iiis/..is/..s')
 // O maxilar abre no bote.
 if(boca){
   bloco(H+12,V+13,'UUUUWi/URrRi')
   bloco(H+12,V+13+boca,'..Jj.i/.ysssy/uvwww')
 }else rosto(12,13,'uxxx/.vw')
 if(!olho)rosto(11,8,'Yj')
 // Bandana, ou tricórnio azul com vivo dourado e insígnia de osso.
 if(!g)bloco(H+1,V,'....Rrrjjjr/...rjjJJjjrr/..rjjjjrrrjrR/.RrrrRRRrrrjrR/URRRrrrjjjjrrR/RUUrRRRRRRRuu/.U')
 else {
   bloco(H-1,V-5,'.......abbba/......bcddcbba/.....bcbWWWbbaa/g...acbaWkWkWaaa....g/ogo.abbkeWWWeaaa..oGY/.oGgobbaaWeWaaaogGYg/.aogGgoakkkakogGgoa/..aaogGGGGGGGgoaaa/..aRRrrrjjrrrRRRu/..URRRRRRRRRRuu')
   bloco(H-3,V-5+ar,'jJjjr/..rjjjr/....rjrR/.....RjrR/......RrR')
 }
 // Orelha e brinco em primeiro plano.
 rosto(0,2,'.344443/34555543/45Pppq54/45Ppqq43/34ppq33/234q332/.23332')
 bloco(H+1,V+8,'g.G/Ygo')
 if(!caido){
   const a=sx-3+passo+round(garra*.5),b=sy+8+g-Math.abs(passo%2)
   // Manga e cotovelo.
   traco(sx-1,sy+3,sx-4+Math.min(0,passo),sy+7,g?'URrjrR':'ntTBBt',false)
   traco(sx-4+Math.min(0,passo),sy+6,a,b,t[4]+t[3]+t[2]+'K',false)
   if(g)bloco(sx-4,sy+1,'..ogggg/.oGYYYGo/oGGggggo/ogowwoww/vow.owo')
   else bloco(sx-3,sy+2,'.TBBT/tTBBT/ntTTt')
   bloco(a-1,b-1,'Kuwggv/KwgGou/KuvuvK')
   if(g)bloco(a,b+2,'.dedK/.cbKK..e/.bec..cd/..ceeec/...bbc')
   else bloco(a,b+2,'Kxyysu/KysyysK/.vyi.i/..u')
 }else{
   bloco(x-9,-6,g?'rrRUUvwgee/RRUuvogdc..e/Uuuvvugbced/uuuuzzuubc':'TTtnnvwgyyy/ttnuvogsyys/nuuvvugvxxi/uuuuzzuu')
 }
 // Contorno externo de 1 px. No clarão de dano a silhueta continua escura.
 const linhas=Array.from({length:96},()=>Array(112).fill('.'))
 for(const [idx,c] of m){
   if(idx>=-56)continue // nenhuma peça atravessa o chão
   if(!paleta[c])throw Error(c)
   const a=idx+84*112+56,b=Math.floor(a/112),i=a%112
   if(i<2||i>109||b<2||b>93)throw Error('fora da folha')
   for(const [u,v] of [[i-1,b],[i+1,b],[i,b-1],[i,b+1]])if(linhas[v][u]==='.')linhas[v][u]='K'
   linhas[b][i]=flash?'i':c
 }
 return linhas.map(l=>l.join(''))
}

// Deslocamentos inteiros. O terceiro quadro de ataque coincide com o dano.
function animacoes(grande){
 const F=p=>quadro(grande,p), ciclo=Array.from({length:8},(_,i)=>PI*i/4)
 const idle=ciclo.map((a,i)=>F({y:i>=3&&i<=5?1:0,ar:round(sin(a)),cauda:round(2*cos(a)),
    olho:i===6,passo:i===1||i===2?1:0,dy:i===4?1:0}))
 const passos=[[6,0],[3,0],[0,0],[-3,0],[-6,0],[-4,-2],[0,-3],[4,-2]]
 const walk=ciclo.map((a,i)=>F({y:[0,1,1,0][i%4],dy:[0,-1,0,1][i%4],ar:round(1.5*sin(a)),cauda:round(2*cos(a)),
   passo:[-3,-2,0,2,3,2,0,-2][i],pe:[passos[i],passos[(i+4)%8]]}))
 const attack=[
   F({x:-2,y:1,ar:1,passo:-2,cauda:-1}),
   F({x:-3,y:2,dx:-1,dy:-1,ar:2,boca:1,passo:-3,cauda:-3}),
   F({x:6,y:1,dx:4,dy:3,ar:-1,garra:3,boca:3,pe:[[-4,0],[10,0]]}),
   F({x:6,y:2,dx:3,dy:3,cauda:1,garra:2,pe:[[-3,0],[10,0]]}),
   F({x:3,y:1,dx:2,dy:1,ar:1,garra:1,pe:[[-4,0],[7,-1]]}),F({})
 ]
 const hurt=[F({x:-2,flash:true}),F({x:-3,dx:-2,dy:-1,passo:2,olho:true,cauda:-2}),F({x:-1,olho:true,ar:1})]
 const death=[hurt[1],F({x:-3,y:2,ar:2,olho:true}),F({y:4,dx:2,dy:2,olho:true,cauda:-3}),
   F({y:6,dx:4,dy:5,olho:true,passo:3}),F({caido:true,x:1,y:5,dx:8,olho:true,cauda:-3}),
   F({caido:true,y:6,dx:9,olho:true,queda:2})]
 return {idle,walk,attack,hurt,death}
}
if(require.main===module)process.stdout.write(JSON.stringify({paleta,quadros:animacoes(process.argv[2]==='gigante')}))
module.exports={paleta,animacoes,quadro}

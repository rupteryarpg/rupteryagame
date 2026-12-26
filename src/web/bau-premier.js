// Baú do Premier: a arte e a abertura do pacote do dono (26/12/2026), no covil da dungeon (dungeon.js) e na wiki (wiki.js).
//  · folha de 12 quadros de 44 × 36, com a origem no centro do pé; a luz, os raios, a pedra suspensa e as faíscas são desenhados aqui
//  · desenha(c, x, y, raridade de 0 a 3, dt, t): `dt` são os segundos desde que ele começou a abrir (negativo: fechado), e `t` o relógio do balanço
//  · as raridades (nome, quantos sorteios e o ouro) estão em bau-premier.json, o mesmo arquivo do servidor (servidor/bau-premier.sql)
const RPBauPremier=window.RPBauPremier=(()=>{
 const G=/* @json bau-premier.json */null
 const sprite=new Image();sprite.src='data:image/webp;base64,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'
 // Por raridade: a luz, a cor e o halo.
 const cores=[
 ['#f8ebcd','#ffa94d','#ad4e1b'],['#acffca','#25ee95','#07855e'],
 ['#aceaff','#37b3ff','#2359e8'],['#f2bdff','#ce62ff','#7631ea']]
 const {sin,cos,PI,round:R,max,min}=Math,lim=a=>min(1,max(0,a))
 function desenha(c,x,y,g,dt,t){
  if(!sprite.naturalWidth)return false
  c.save();c.imageSmoothingEnabled=false;c.translate(R(x),R(y))
  const aberto=dt>=0,tempo=aberto?dt:0,u=lim((tempo-.4)/.54),a=lim((tempo-.47)/.26),p=lim((tempo-.54)/.64)
  const [luz,cor,base]=cores[g],pulso=.5+.5*sin(4*t),flash=sin(PI*p),f=aberto?tempo<.4?Math.floor(tempo*7):3+Math.floor(8*u):0
  function px(x,y,w,h,k,b=1){c.globalAlpha=lim(b);c.fillStyle=k;c.fillRect(R(x),R(y),w,h)}
  function brilho(x,y,r,k,b){if(b<=0||r<1)return
   let grad=c.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,k);grad.addColorStop(1,k+'00');px(x-r,y-r,2*r,2*r,grad,b)}
  function estrela(x,y,r,k,b){r=R(r);px(x-r,y,r*2+1,1,k,b);px(x,y-r,1,r*2+1,k,b);px(x,y,1,1,'#fffbe6',b)}
  px(-23,-3,46,4,'#110e19',.49);px(-18,1,36,1,'#110e19',.29)
  brilho(0,-14,32+flash*18,base,.19+a*.41+flash*.34)
  if(p>0&&p<1){
   for(let i=0;i<80;i++){let ang=i*PI/40,r=24+p*34;px(cos(ang)*r,-2+sin(ang)*r*.24,3,1,cor,(1-p)*.86)}
  }
  if(tempo>.12&&tempo<.4)c.translate(R(sin(tempo*78)),0)
  c.globalAlpha=1;c.drawImage(sprite,f*44,0,44,36,-22,-36,44,36)
  const destrava=lim(tempo/.36)*(1-a)
  if(destrava)px(-17,-17,34,1,luz,destrava)
  if(a>0){
   for(let i=-16;i<=16;i++){
    const h=R(a*(3+1.4*sin(i*1.6+t*3)+cos(i+t*5)))
    px(i,-16-h,1,h,cor,.20+.7*flash);px(i,-17,1,1,luz,.18+.62*flash)
   }
   brilho(0,-20,22+flash*18,cor,.46+flash*.5)
   for(let i=-3;i<=3;i++){
    const altura=R(a*(18+13*flash+9*sin(i*7+3*t)+g*3))
    for(let j=0;j<altura;j++){
     let w=1+Math.floor(j/11)
     px(i*(3+j*.23)+sin(t*3+i)*j*.09-w/2,-17-j,w,1,i%2?luz:cor,(1-j/altura)*a*(.45+flash*.52))
    }
   }
   for(let k of [-1,1]){px(k*13-1,-15,2,9,cor,.49*a);px(k*18,-14,1,9,cor,.47*a)}
   brilho(0,-20,13,luz,.27*a+flash*.32);brilho(0,-23,23,'#fffdea',.73*flash)
   const h=lim((tempo-.7)/.38),y=R(-20-23*h+sin(t*3)*1.4)
   if(h>0){
    brilho(0,y,13,cor,h)
    for(let j=-6;j<=6;j++){
     let w=R((6-Math.abs(j))*.72)
     px(-w,y+j,w*2+1,1,luz,h)
     if(w>0)px(1-w,y+j,w*2-1,1,j<0?cor:base,h)
    }
    for(let k=0;k<=g;k++)estrela((k-g/2)*6,y+10,1,luz,h)
    estrela(-1,y-1,1,'#fffdee',h)
   }
   for(let i=0;i<13+g*6;i++){
    let q=((tempo-.47)*(.52+i%4*.11)+i*.618)%1,z=Math.abs(sin(117*i+1)),xx=((i%2)*2-1)*(4+z*(14+q*17))+sin(i+t*3)*3
    estrela(xx,-15-q*(21+22*z),i%5===0?1:0,i%3?cor:luz,sin(PI*q)*a)
   }
  }
  let b=aberto?.92:.3+.38*pulso
  brilho(0,-11,5+destrava*8,cor,b)
  px(-2,-11,4,1,cor,b);px(-1,-12,2,2,luz,b)
  if(destrava)estrela(0,-11,4*destrava,luz,destrava)
  if(!aberto)estrela(-10,-24,1,luz,max(0,sin(t*2))**7)
  c.restore();return true
 }
 return {G,desenha,cores,sprite,LARGURA:44,ALTURA:36,nome:g=>G.graus[g]?'Baú '+G.graus[g].nome:'Baú do Premier'}
})()

/* A cena pintada da entrada, viva: quatro heróis em camadas (céu, nuvens, ruínas, fundo, frente) que um desenho na placa de vídeo faz respirar.
   Tudo repete a cada 12 segundos; só as nuvens seguem andando. Quem desliga as animações do sistema (o "Efeitos de animação" do Windows, comum em computador de jogo) recebe a versão calma:
   a mesma cena sem o balanço da câmera e sem o clarão do raio. Sem WebGL ou com economia de dados fica a pintura parada do CSS. */
(()=>{'use strict';
const W=2048,H=1152,LACO=12;
// Cada camada da pintura. A montagem do jogo (build.cjs) troca o caminho pelo arquivo publicado.
const ARTE={ceu:'arte/entrada/viva-ceu.webp',nuvens:'arte/entrada/viva-nuvens.webp',fundo:'arte/entrada/viva-fundo.webp',meio:'arte/entrada/viva-meio.webp',frente:'arte/entrada/viva-frente.webp',luz:'arte/entrada/viva-luz.webp',fogo:'arte/entrada/viva-fogo.webp',chamas:'arte/entrada/viva-chamas.webp','pesos-frente':'arte/entrada/viva-pesos-frente.webp','pesos-meio':'arte/entrada/viva-pesos-meio.webp',olhos:'arte/entrada/viva-olhos.webp'},CAMADAS=Object.keys(ARTE);
const PONTA=`attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}`;
const TINTA=`precision highp float;varying vec2 v;
uniform sampler2D uCeu,uNuvens,uFundo,uMeio,uFrente,uLuz,uFogo,uChamas,uPf,uPm,uOlhos;
uniform vec4 uVista,uBaixo;uniform vec3 uBase;uniform float uCalmo,t,uNuv,uEmenda,uPerto;
const vec2 S=vec2(2048.,1152.);const float w=.5235988;
float ac(float x){return clamp(x,0.,1.);}
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float rui(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
vec2 gira(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
// a luz da fogueira tremula; soma de ondas que fecham em 12 segundos
float fogo(){return (1.-.4*uCalmo)*(.5*sin(w*13.*t)+.3*sin(w*23.*t+1.7)+.22*sin(w*37.*t+.6)+.18*sin(w*5.*t+2.));}
float pulso(float n,float f){return .5+.5*sin(w*n*t+f);}
float clarao(float q){float d=mod(t-q,12.);return (1.-uCalmo)*smoothstep(0.,.05,d)*(1.-smoothstep(.08,.5,d));}
// piscada: fecha depressa, abre um pouco mais devagar
float pisca(float q){float d=mod(t-q,12.);return smoothstep(0.,.085,d)*(1.-smoothstep(.12,.25,d));}
vec3 palpebra(vec3 c,vec2 p,vec2 o,vec2 r,float a,float f,float n){
 if(f<.01)return c;vec2 q=gira(p-o,-a)/r;float e=1.-q.x*q.x;if(e<=0.||abs(q.y)>1.5)return c;
 // a pálpebra é a própria pele do rosto, pintada por cima do olho, e desce até os cílios de baixo
 float l=mix(-e,e*.72,f);vec2 u=clamp((p-o)/vec2(48.,30.)+.5,.02,.98);vec3 pele=texture2D(uOlhos,(vec2(mod(n,4.),floor(n/4.))+u)/vec2(4.,2.)).rgb;
 pele*=1.-.16*f*exp(-pow((q.y-l+.55)/.30,2.));c=mix(c,pele,smoothstep(l+.10,l-.08,q.y)*smoothstep(0.,.18,e));
 return mix(c,vec3(.10,.05,.04),exp(-pow((q.y-l)/.17,2.))*smoothstep(0.,.35,e)*.80*smoothstep(0.,.3,f));}
vec4 frente(vec2 s){
 float g=step(1040.,s.x),b=sin(w*3.*t+g*2.2),alto=smoothstep(1160.,700.,s.y);
 vec2 p=s+vec2(0.,(3.4-g*.7)*b*alto);vec3 m=texture2D(uPf,p/S).rgb;
 vec2 eixo=mix(vec2(440.,850.),vec2(1850.,700.),g);float an=mix(.0125*sin(w*2.*t+.5)+.004*sin(w*5.*t),.0105*sin(w*2.*t+3.4)+.003*sin(w*5.*t+1.),g);
 vec2 r=p-eixo;p+=(gira(r,-an)-r)*m.g;
 float o=p.y*.0165+p.x*.006;
 p.x+=m.r*(6.5*sin(o-w*5.*t+g*1.3)+3.2*sin(o*2.1-w*8.*t)+2.6*sin(w*2.*t+g));p.y+=m.r*2.4*sin(p.x*.022-w*5.*t);
 vec4 c=texture2D(uFrente,p/S);if(c.a<.004)return vec4(0.);vec3 k=c.rgb/c.a;
 // luz do fogo nas partes quentes
 float q=ac((k.r-k.b)*1.7-.08)*smoothstep(1050.,260.,distance(p,vec2(1010.,900.)));k*=1.+q*.15*fogo();
 float azul=ac((k.b-k.r)*3.)*smoothstep(520.,120.,distance(p,vec2(600.,345.)));k*=1.+azul*.5*clarao(4.6);
 // reflexo que corre no aço
 float me=texture2D(uPf,p/S).b,br=0.,lum=dot(k,vec3(.3,.59,.11));
 if(me>.02){
  float u=dot(p-vec2(1905.,455.),vec2(-.501,-.865))/475.;br+=exp(-pow((u-(mod(t-6.6,12.)*1.15-.15))/.05,2.))*step(1640.,p.x)*step(p.y,520.);
  float x=dot(p-vec2(195.,460.),vec2(.80,-.60))/175.;br+=exp(-pow((x-(mod(t-1.4,12.)*1.9-1.4))/.085,2.))*step(p.x,350.)*step(p.y,600.);
  float y=(p.x-410.)/125.;br+=.55*exp(-pow((y-(mod(t-2.5,12.)*1.9-1.4))/.12,2.))*step(270.,p.x)*step(p.x,545.)*step(470.,p.y)*step(p.y,700.);
  vec2 e=p-vec2(1734.,993.);float a=atan(e.y,e.x),z=-3.35+mod(t-8.2,12.)*1.5;br+=.9*exp(-pow((a-z)/.10,2.))*step(1440.,p.x)*step(660.,p.y);
 }
 k+=me*br*(.30+lum*.9)*vec3(1.,.95,.82);
 // os olhos do escudo acendem devagar
 vec2 e1=(p-vec2(1688.,972.))/vec2(46.,24.),e2=(p-vec2(1790.,972.))/vec2(46.,24.);float ol=step(.55,k.g)*step(k.b,.42)*max(step(dot(e1,e1),1.),step(dot(e2,e2),1.));
 float vv=pulso(3.,1.);k+=ol*vec3(.30,.24,.10)*vv;k+=vec3(1.,.62,.12)*.13*vv*(exp(-dot(e1,e1)*1.1)+exp(-dot(e2,e2)*1.1));
 if(p.y<650.&&p.y>585.){float a=pisca(3.1),d=max(pisca(5.3),pisca(10.4));
  k=palpebra(k,p,vec2(401.,621.),vec2(16.5,8.2),.20,a,0.);k=palpebra(k,p,vec2(471.5,636.),vec2(15.5,8.0),.12,a,1.);
  k=palpebra(k,p,vec2(1706.,602.),vec2(15.0,7.2),.10,d,2.);k=palpebra(k,p,vec2(1776.,602.5),vec2(14.5,7.0),-.04,d,3.);}
 return vec4(k*c.a,c.a);}
vec4 meio(vec2 s){
 float g=step(1040.,s.x),b=sin(w*3.*t+1.1+g*2.4),alto=smoothstep(840.,300.,s.y);
 vec2 p=s+vec2(1.6*sin(w*2.*t+g*2.)*alto,(2.6+g*.6)*b*alto);float m=texture2D(uPm,p/S).r;
 float cab=g*smoothstep(462.,425.,p.y);
 p.y+=m*cab*(8.*sin(p.x*.026-w*7.*t)+3.5*sin(p.x*.055-w*11.*t+1.));p.x+=m*cab*3.*sin(p.x*.02+p.y*.03-w*5.*t);
 float o=p.y*.030+p.x*.008;p.x+=m*(1.-cab)*(5.*sin(o-w*6.*t+g)+2.4*sin(o*2.-w*9.*t)+1.8*sin(w*2.*t));p.y+=m*(1.-cab)*(1.-g)*2.*sin(p.x*.05-w*5.*t);
 vec4 c=texture2D(uMeio,p/S);if(c.a<.004)return vec4(0.);vec3 k=c.rgb/c.a;float l=texture2D(uPm,p/S).g;
 float mg=pulso(5.,0.)*.6+.4*pulso(17.,1.),ou=pulso(4.,2.)*.75+.25*pulso(11.,0.);
 k*=1.+l*mix(-.16+.42*mg+.9*clarao(4.6),-.12+.36*ou,g);
 float q=ac((k.r-k.b)*1.6-.1)*smoothstep(900.,250.,distance(p,vec2(1010.,900.)));k*=1.+q*.12*fogo();
 // o raio do cajado à mão clareia o Mago por um instante
 k+=(1.-g)*clarao(4.6)*vec3(.05,.13,.26)*(.35+dot(k,vec3(.33)))*smoothstep(430.,60.,min(distance(p,vec2(600.,345.)),distance(p,vec2(356.,115.))));
 if(p.y<215.&&g<.5){float f=max(pisca(1.7),pisca(8.6));k=palpebra(k,p,vec2(466.,195.5),vec2(9.8,5.0),.36,f,4.);k=palpebra(k,p,vec2(502.,200.),vec2(9.4,5.0),.16,f,5.);}
 if(p.y<255.&&p.y>232.&&g>.5){float f=max(pisca(.6),pisca(7.2));k=palpebra(k,p,vec2(1552.5,244.6),vec2(10.0,5.6),.04,f,6.);k=palpebra(k,p,vec2(1583.8,244.4),vec2(10.0,5.6),-.04,f,7.);}
 return vec4(k*c.a,c.a);}
// raio desenhado de novo doze vezes por segundo, de a até b
float raio(vec2 p,vec2 a,vec2 b,float n,float torto,float fino){vec2 d=b-a;float c=length(d);d/=c;vec2 q=p-a;float u=dot(q,d)/c;if(u<0.||u>1.)return 0.;
 float y=dot(q,vec2(-d.y,d.x)),f=c/15.;float o=((rui(u*f+n*17.)-.5)*1.5+(rui(u*f*2.7+n*31.)-.5)*.8)*torto*min(1.,min(u,1.-u)*5.+.15);float e=abs(y-o);return (fino/(e+fino*.55)-.10)*step(e,fino*9.5)*(1.-u*.5)*.8;}
vec4 pix(vec4 b,vec4 c){return c+b*(1.-c.a);}
vec4 labareda(vec2 s){vec4 r=vec4(0.);float al=smoothstep(985.,730.,s.y);
 for(int i=0;i<2;i++){float k=float(i),f=fract(t*.75+.5*k),z=1.-abs(2.*f-1.);vec2 q=s;q.y+=f*84.*(.25+.75*al);
  q.x+=al*(7.*sin(s.y*.040+w*16.*t+k*1.9)+4.*sin(s.y*.085+w*27.*t+k));q.x=1010.+(q.x-1010.)*(1.+f*.30*al);
  vec2 u=(q-vec2(790.,620.))/440.;if(u.x>.01&&u.x<.99&&u.y>.0&&u.y<.99)r+=texture2D(uFogo,vec2(u.x*.5,u.y))*z;}
 return r;}
vec4 lingua(vec2 s,float x,float y,float e,float at){vec2 u=vec2((s.x-x)/(152.*e)+.5,(s.y-y)/(232.*e)+1.);if(u.x<.01||u.x>.99||u.y<.01||u.y>.99)return vec4(0.);
 float q=mod(t*7.5+at,30.),a=floor(q),b=mod(a+1.,30.),f=fract(q);vec2 ca=vec2(mod(a,10.),floor(a/10.)),cb=vec2(mod(b,10.),floor(b/10.));
 vec4 c=mix(texture2D(uChamas,(ca+u)/vec2(10.,3.)),texture2D(uChamas,(cb+u)/vec2(10.,3.)),f);c.rgb*=mix(vec3(1.,.50,.22),vec3(1.),smoothstep(.22,.72,u.y));return c*smoothstep(.02,.35,u.y);}
vec3 nuvem(vec3 c,vec2 s,float x){vec2 q=vec2(s.x+x,s.y+3.*sin(s.x*.009+w*t)+1.5*sin(s.x*.03-w*2.*t));vec4 n=texture2D(uNuvens,vec2(fract(q.x/2400.),clamp(q.y/360.,.004,.996)));
 float l=exp(-pow(distance(s,vec2(1163.5,129.5))/210.,2.));return c*(1.-n.a)+n.rgb*(1.+l*vec3(.62,.50,.18));}
vec3 fundo(vec2 s,vec2 cam){
 vec2 z=s-cam*.12;vec3 c=texture2D(uCeu,z/S).rgb;float dl=distance(z,vec2(1163.5,129.5)),lu=dot(c,vec3(.3,.59,.11));
 // estrelas
 float es=smoothstep(.34,.62,lu)*smoothstep(118.,150.,dl);vec2 ce=floor(z/14.);c+=es*c*1.5*(sin(w*floor(5.+h2(ce)*12.)*t+h2(ce+3.)*6.28))*.7;
 c+=vec3(.95,.86,.52)*(.055+.03*pulso(2.,0.))*exp(-pow(max(dl-101.,0.)/95.,1.2))*step(101.,dl);
 vec3 n1=nuvem(c,s-cam*.18,uNuv);if(uEmenda>.001)n1=mix(n1,nuvem(c,s-cam*.18,uNuv-144.),uEmenda);c=n1;
 vec2 p=s-cam*(.38+.40*smoothstep(560.,1100.,s.y));
 p.x+=1.4*sin(p.y*.05+w*4.*t)*smoothstep(150.,40.,p.y)*max(smoothstep(1400.,1470.,p.x),smoothstep(680.,600.,p.x));
 vec4 f=texture2D(uFundo,p/S);vec3 k=f.a>.003?f.rgb/f.a:vec3(0.);
 vec2 df=(p-vec2(1010.,905.))/vec2(1.25,1.);float d=length(df),fo=fogo();
 float q=ac((k.r-k.b)*2.2+.05)*smoothstep(620.,90.,d);k*=1.+q*.24*fo;k+=vec3(1.,.42,.10)*(.075+.045*fo)*exp(-pow(d/210.,1.6))*(.4+k.r);
 // claridade da magia nas árvores
 float mg=pulso(5.,0.)*.6+.4*pulso(17.,1.);k+=vec3(.05,.16,.34)*(.10*mg+.55*clarao(4.6))*(exp(-distance(p,vec2(600.,345.))/110.)+exp(-distance(p,vec2(356.,115.))/100.));
 c=c*(1.-f.a)+k*f.a;
 // névoa entre as pedras e as árvores
 float nb=.5+.5*sin(p.x*.0062+w*t*1.+2.2*sin(p.y*.011+w*t)+1.3*sin(p.x*.013-w*2.*t));nb*=smoothstep(500.,640.,p.y)*smoothstep(860.,700.,p.y);c=mix(c,vec3(.20,.37,.50),nb*.17*(1.-ac(k.r*1.6)));
 // fogueira
 if(p.x>800.&&p.x<1220.&&p.y>560.&&p.y<1055.){
  vec4 v1=lingua(p,1004.,940.,1.22,0.)*.80;v1*=smoothstep(960.,930.,p.y);c=c*(1.-v1.a)+v1.rgb;
  vec4 la=labareda(p);la*=smoothstep(985.,950.,p.y);c=c*(1.-la.a)+la.rgb*(1.06+.10*fo);
  vec2 u=(p-vec2(790.,620.))/440.;if(u.y>0.&&u.y<1.){vec4 to=texture2D(uFogo,vec2(.5+clamp(u.x,.004,.996)*.5,u.y));vec3 tk=to.rgb*(1.+.30*fo*ac((to.r-to.b)*2.));c=c*(1.-to.a)+tk;}
  c+=vec3(1.,.55,.16)*(.10+.05*fo)*exp(-pow(length((p-vec2(1010.,860.))/vec2(95.,130.)),2.));
 }
 return c;}
// brilhos soltos por trás das figuras: cristal, mão do Mago, mãos da Clériga
vec3 brilho(vec2 s){vec3 c=vec3(0.);
 vec2 o=vec2(356.,116.);float d=distance(s,o);
 if(d<230.){float p=pulso(5.,0.)*.6+.4*pulso(17.,1.);vec2 q=o+gira(s-o,.10*sin(w*2.*t))/(1.+.07*p);c+=texture2D(uLuz,q/S).rgb*(.62+.75*p)*smoothstep(110.,80.,d);c+=vec3(.10,.36,.95)*(.12+.20*p)*exp(-d/46.);}
 o=vec2(600.,345.);d=distance(s,o);
 if(d<260.){float n=floor(t*12.+.001),a=atan(s.y-o.y,s.x-o.x);float v=.28+1.15*smoothstep(.22,.70,rui(a*2.6+h1(n)*40.+20.))+.8*clarao(4.6);c+=texture2D(uLuz,s/S).rgb*v*smoothstep(125.,100.,d);
  float p=pulso(6.,1.);c+=vec3(.12,.36,1.)*(.15+.18*p)*exp(-d/52.);}
 for(int i=0;i<2;i++){o=i==0?vec2(1441.,346.):vec2(1712.,392.);d=distance(s,o);if(d<240.){float p=pulso(4.,2.-float(i)*1.2)*.75+.25*pulso(11.,0.);vec2 q=o+gira(s-o,.16*sin(w*2.*t+float(i)))/(1.+.10*p);
   c+=texture2D(uLuz,q/S).rgb*(.55+.75*p)*smoothstep(100.,72.,d)*(i==0?1.:smoothstep(428.,396.,s.y));c+=vec3(1.,.66,.18)*(.09+.17*p)*exp(-d/50.);}}
 return c;}
// por cima do Mago: faíscas entre os dedos e o raio que vem do cajado
vec3 faisca(vec2 s){vec2 o=vec2(599.,343.);float d=distance(s,o);vec3 c=vec3(0.);float n=mod(floor(t*12.+.001),144.);
 if(d<210.){float r=0.;for(int i=0;i<4;i++){float k=float(i),m=floor((n+k*3.)/2.)+k*57.;float a=-2.6+h1(m)*4.3,c1=(58.+h1(m+.5)*62.)*(1.+.7*clarao(4.6));if(h1(m+.9)>.30)r+=raio(s,o+vec2(cos(a),sin(a))*13.,o+vec2(cos(a),sin(a))*c1,m,15.,2.0)*(.55+.45*h1(n+k));}
  c+=(vec3(.22,.50,1.)*r+vec3(.75,.9,1.)*r*r*.35)*smoothstep(210.,120.,d);
  float p=pulso(6.,1.)*.5+.6*clarao(4.6)+.5*h1(n);vec2 q=abs(s-vec2(600.,347.));c+=vec3(.55,.80,1.)*(.30+.45*p)*(exp(-q.x/2.2-q.y/15.)+exp(-q.y/2.2-q.x/15.)+.7*exp(-d/9.));}
 float g=clarao(4.6);
 vec2 q=abs(s-vec2(356.,118.));float p=pulso(5.,0.);if(q.x<90.&&q.y<90.)c+=vec3(.50,.78,1.)*(.18+.42*p+.8*g)*(exp(-q.x/2.-q.y/(13.+9.*p))+exp(-q.y/2.-q.x/(13.+9.*p)));
 for(int i=0;i<2;i++){vec2 u=abs(s-(i==0?vec2(1446.,348.):vec2(1712.,393.)));float z=pulso(4.,2.-float(i)*1.2);if(u.x<90.&&u.y<90.)c+=vec3(1.,.86,.48)*(.14+.34*z)*(exp(-u.x/2.2-u.y/(12.+8.*z))+exp(-u.y/2.2-u.x/(12.+8.*z))+.5*exp(-length(u)/13.));}
 return c;}
void main(){
 vec2 cam=(1.-uCalmo)*vec2(8.*sin(w*t),2.6*sin(w*2.*t+1.)),s=uVista.xy+v*uVista.zw;vec3 c;vec4 a;
#ifdef RETRATO
 // Em pé: os heróis em cima, com os dois lados mais perto um do outro, e a ruína com a fogueira embaixo da janela.
 float k=smoothstep(1010.,800.,s.y);vec3 b=vec3(0.);
 if(k<1.){vec2 z=uBaixo.xy+v*uBaixo.zw;b=fundo(z,cam);vec2 q=z-cam*1.2;a=frente(q)*step(735.,q.x)*step(q.x,1475.)*step(930.,q.y);a*=smoothstep(-.02,.03,a.g-a.r*.95);b=b*(1.-a.a)+a.rgb;b=mix(uBase,b,smoothstep(330.,800.,z.y));}
 c=b;
 if(k>0.){c=fundo(s,cam);vec2 e=s-vec2(uPerto,0.),d=s+vec2(uPerto,0.),me=e-cam*.75,md=d-cam*.75;float le=step(me.x,1000.),ld=step(1040.,md.x);
  c+=brilho(me)*le+brilho(md)*ld;a=meio(me)*le;c=c*(1.-a.a)+a.rgb;a=meio(md)*ld;c=c*(1.-a.a)+a.rgb;c+=faisca(me)*le+faisca(md)*ld;
  vec2 fe=e-cam*1.2,fd=d-cam*1.2;a=frente(fe)*step(fe.x,1000.);c=c*(1.-a.a)+a.rgb;a=frente(fd)*step(1000.,fd.x);c=c*(1.-a.a)+a.rgb;c=mix(b,c,k);}
#else
 c=fundo(s,cam);vec2 m=s-cam*.75;c+=brilho(m);a=meio(m);c=c*(1.-a.a)+a.rgb;c+=faisca(m);a=frente(s-cam*1.2);c=c*(1.-a.a)+a.rgb;
#endif
 gl_FragColor=vec4(c,1.);}`;
// brasas, faíscas do cristal e pó de luz das mãos da Clériga: pontos que nascem, sobem e somem dentro do laço
const PONTOS=`attribute vec4 n;uniform vec4 uVista,uBaixo;uniform float t,uEsc,uPerto;varying vec4 cor;varying float mole;const float w=.5235988;
void main(){float k=n.x,voltas=k<.5?floor(2.+n.w*3.):k<1.5?floor(2.+n.w*2.):k<2.5?floor(3.+n.w*3.):1.;float f=fract(t*voltas/12.+n.y);vec2 p;float z,a;vec3 c;mole=0.;
 if(k<.5){p=vec2(1010.+(n.z-.5)*130.,905.);p.y-=f*(330.+n.w*420.);p.x+=sin(f*7.+n.y*40.)*(14.+34.*f)+(n.z-.5)*200.*f*f+sin(w*t+n.y*6.)*18.*f;z=(3.2+4.2*n.w)*(1.-.55*f);a=smoothstep(0.,.05,f)*(1.-smoothstep(.55,1.,f))*(.65+.35*sin(w*40.*t+n.y*50.));c=mix(vec3(1.,.66,.20),vec3(1.,.24,.04),smoothstep(.05,.70,f));}
 else if(k<1.5){float d=step(.5,n.z);vec2 o=mix(vec2(1441.,346.),vec2(1712.,392.),d);float g=n.y*50.;p=o+vec2(cos(g),sin(g)*.7)*(16.+34.*n.w)+vec2(sin(f*6.+g)*12.,-f*(70.+90.*n.w));z=(3.+3.4*n.w)*(1.-.4*f);a=sin(3.1416*f)*.85;c=vec3(1.,.82,.42);p.x-=uPerto;}
 else if(k<2.5){float d=step(.45,n.z);vec2 o=mix(vec2(356.,116.),vec2(600.,345.),d);float g=n.y*50.;float r=mix(66.,10.,f);p=o+vec2(cos(g+f*2.4),sin(g+f*2.4))*r;z=(2.6+3.*n.w)*(.5+.5*f);a=sin(3.1416*f)*.9;c=vec3(.45,.76,1.);p.x+=uPerto;}
 else{p=vec2(fract(n.z+f*.5)*2300.-120.,1190.-f*1250.);p.x+=60.*sin(f*6.3+n.w*9.);z=7.+9.*n.w;a=.42*sin(3.1416*f);c=vec3(1.,.42,.10);mole=1.;}
 vec4 vi=k<.5&&uPerto>0.?uBaixo:uVista;if(uPerto>0.&&k>.5&&k<2.5&&p.y>900.)a=0.;vec2 q=(p-vi.xy)/vi.zw;gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);gl_PointSize=max(1.,z*uEsc/vi.z*2.6);cor=vec4(c,a);}`;
const PONTO=`precision mediump float;varying vec4 cor;varying float mole;void main(){float d=length(gl_PointCoord-.5)*2.;float a=mole>.5?smoothstep(1.,.25,d)*.8:exp(-d*d*7.)*.45+.9*smoothstep(.40,.20,d);a*=smoothstep(1.,.8,d);a=min(a,1.);gl_FragColor=vec4(cor.rgb*cor.a*a,mole>.5?0.:cor.a*a*.8);}`;
const espera=()=>new Promise(ok=>requestAnimationFrame(()=>ok()));
async function monta(tela,op={}){
 const at={alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power',preserveDrawingBuffer:!!op.filme,failIfMajorPerformanceCaveat:!op.filme};
 const gl=tela.getContext('webgl2',at)||tela.getContext('webgl',at);if(!gl)throw new Error('sem placa de vídeo');
 const dois=typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext,junto=gl.getExtension('KHR_parallel_shader_compile');
 async function faz(v,f){
  const p=gl.createProgram(),hs=[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].map(([t,s])=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);return h;});
  gl.bindAttribLocation(p,0,v===PONTA?'a':'n');gl.linkProgram(p);
  if(junto)while(!gl.getProgramParameter(p,junto.COMPLETION_STATUS_KHR)&&!gl.isContextLost())await new Promise(k=>setTimeout(k,40));
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(hs.map(h=>gl.getShaderInfoLog(h)).join(' ')||gl.getProgramInfoLog(p)||'desenho');
  const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k]=gl.getUniformLocation(p,k);}return{p,u};
 }
 const imgs=Promise.all(CAMADAS.map(async n=>{const i=new Image();i.src=op.pasta?op.pasta+n+'.webp'+(op.versao||''):ARTE[n];await i.decode();return i;}));imgs.catch(()=>{});
 const cenas={},cena=async r=>cenas[r]||(cenas[r]=await faz(PONTA,(r?'#define RETRATO\n':'')+TINTA)),pts=await faz(PONTOS,PONTO);await cena(op.retrato?1:0);
 const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 let sm=7;const ac=()=>(sm=(sm*16807)%2147483647)/2147483647,g=[];for(const[k,n]of[[0,52],[1,30],[2,18],[3,9]])for(let i=0;i<n;i++)g.push(k,ac(),ac(),ac());
 const pontos=gl.createBuffer(),total=g.length/4;gl.bindBuffer(gl.ARRAY_BUFFER,pontos);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);
 const max=gl.getParameter(gl.MAX_TEXTURE_SIZE),lista=await imgs;
 for(let i=0;i<lista.length;i++){let fonte=lista[i];
  if(fonte.naturalWidth>max){const c=document.createElement('canvas');c.width=max;c.height=Math.round(fonte.naturalHeight*max/fonte.naturalWidth);c.getContext('2d').drawImage(fonte,0,0,c.width,c.height);fonte=c;}
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fonte);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const mip=dois&&op.mip&&i>1&&i<5;if(mip)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_NEAREST:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  if(!op.filme)await espera();
 }
 // seg: tempo corrido; largura e altura da tela em pontos da página decidem a vista em pé. filme: emenda das nuvens no laço gravado.
 function desenha(seg,emenda=0){
  const L=tela.width,A=tela.height,r=op.retrato?1:0,c=cenas[r],t=((seg%LACO)+LACO)%LACO;if(!c||gl.isContextLost())return;
  let vista,baixo=[0,0,1,1],perto=0;
  if(op.vista)vista=op.vista;
  else if(r){perto=370;vista=[400,34,1240,1240*A/L];const c=op.css||L,e=Math.min(1240,Math.max(860,c/.62));baixo=[1010-e/2,1085-e*A/L,e,e*A/L];}
  else{const l=W/1.022,a=l*A/L;vista=[(W-l)/2,(H-a)/2,l,a];}
  gl.viewport(0,0,L,A);gl.disable(gl.BLEND);gl.useProgram(c.p);NOMES.forEach((n,i)=>c.u[n]&&gl.uniform1i(c.u[n],i));
  gl.uniform4f(c.u.uVista,...vista);gl.uniform1f(c.u.t,t);gl.uniform1f(c.u.uCalmo,op.calmo?1:0);gl.uniform1f(c.u.uNuv,seg*12%2400);gl.uniform1f(c.u.uEmenda,emenda);if(r){gl.uniform1f(c.u.uPerto,perto);gl.uniform4f(c.u.uBaixo,...baixo);gl.uniform3f(c.u.uBase,4/255,10/255,21/255);}
  gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(pts.p);gl.uniform4f(pts.u.uVista,...vista);gl.uniform4f(pts.u.uBaixo,...baixo);gl.uniform1f(pts.u.t,t);gl.uniform1f(pts.u.uEsc,L);gl.uniform1f(pts.u.uPerto,perto);
  gl.bindBuffer(gl.ARRAY_BUFFER,pontos);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.drawArrays(gl.POINTS,0,total);
 }
 desenha.vira=async r=>{await cena(r?1:0);op.retrato=r;};desenha.css=n=>{op.css=n;};desenha.calmo=n=>{op.calmo=n;};desenha.solta=()=>gl.getExtension('WEBGL_lose_context')?.loseContext();
 return desenha;
}
const NOMES=['uCeu','uNuvens','uFundo','uMeio','uFrente','uLuz','uFogo','uChamas','uPf','uPm','uOlhos'];

// ---- quando a cena vive: só com a janela de login à vista
function liga(){
 const jan=document.getElementById('gate-access'),capa=document.getElementById('rp-cover');if(!jan||!capa)return;
 const calmo=matchMedia('(prefers-reduced-motion: reduce)'),pe=matchMedia('(aspect-ratio < 6/5)');
 let tela=null,cena=null,montando=false,desiste=false,quadro=0,ultimo=0,inicio=0,medida=[],escala=1,lentos=0,voltas=0;
 const quer=()=>jan.open&&!capa.hidden&&!document.hidden&&!desiste&&!navigator.connection?.saveData;
 function tamanho(){const r=tela.getBoundingClientRect(),teto=matchMedia('(pointer:fine)').matches?1920:1280,l=Math.max(2,Math.round(Math.min(r.width*Math.min(devicePixelRatio||1,3),teto)*escala)),a=Math.max(2,Math.round(l*r.height/Math.max(1,r.width)));if(tela.width!==l||tela.height!==a){tela.width=l;tela.height=a;}cena?.css(r.width);}
 function roda(agora){
  quadro=0;if(!cena||!quer())return;quadro=requestAnimationFrame(roda);
  const passou=agora-ultimo;if(passou<24)return;
  // aparelho lento: menos pontos; se nem assim, a pintura fica parada. Quatro quadros seguidos muito atrasados param na hora e tentam só mais uma vez.
  if(ultimo&&passou>170){if(++lentos>3){desiste=true;solta();if(++voltas<2)setTimeout(()=>{desiste=false;confere();},9000);return;}}else if(ultimo){lentos=0;medida.push(passou);if(medida.length>=24){const m=medida.sort((a,b)=>a-b)[12];medida=[];if(m>55){if(escala>.55){escala*=.75;tamanho();}else{desiste=true;solta();return;}}}}
  ultimo=agora;cena((agora-inicio)/1000);
 }
 function solta(){cancelAnimationFrame(quadro);quadro=0;const t=tela,c=cena;tela=cena=null;if(t){t.classList.remove('pronta');t.remove();}c?.solta();}
 async function acende(){
  if(montando||cena||!quer())return;montando=true;
  tela=document.createElement('canvas');tela.className='gate-viva';tela.setAttribute('aria-hidden','true');jan.prepend(tela);const minha=tela;
  minha.addEventListener('webglcontextlost',()=>{if(tela===minha){desiste=true;solta();}});
  try{tamanho();const d=await monta(minha,{retrato:pe.matches,calmo:calmo.matches});if(tela!==minha||!quer()){d.solta();if(tela===minha){minha.remove();tela=null;}montando=false;if(quer())acende();return;}
   cena=d;tamanho();inicio=performance.now();ultimo=lentos=0;medida=[];cena(0);minha.classList.add('pronta');quadro=requestAnimationFrame(roda);
  }catch(e){desiste=true;minha.remove();if(tela===minha)tela=null;console.info('Entrada parada:',e.message);}
  montando=false;
 }
 function confere(){
  if(capa.hidden){solta();return;}
  if(!quer()){cancelAnimationFrame(quadro);quadro=0;return;}
  if(cena){if(!quadro){ultimo=lentos=0;medida=[];quadro=requestAnimationFrame(roda);}}else (window.requestIdleCallback||setTimeout)(acende,{timeout:1500});
 }
 const olho=new MutationObserver(confere);olho.observe(jan,{attributes:true,attributeFilter:['open']});olho.observe(capa,{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('visibilitychange',confere);calmo.addEventListener('change',()=>cena?.calmo(calmo.matches));
 addEventListener('resize',()=>{if(tela){tamanho();if(cena&&!quadro)cena((performance.now()-inicio)/1000);}});
 pe.addEventListener('change',async()=>{if(!cena)return;await cena.vira(pe.matches);if(tela)tamanho();});
 if(document.readyState==='complete')confere();else addEventListener('load',confere,{once:true});
}
window.EntradaViva={monta,LACO};liga();
})();

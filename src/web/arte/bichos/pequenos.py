"""Demônio Pequeno e Monstro de Sangue no tamanho de pixel do jogo. O original tem 20 e 15 px e era ampliado em 1,6x e 1,75x: pixel quebrado
e monstro miúdo. Aqui cada quadro dobra na grade de 1 px (scale2x) e recebe luz de cima e da esquerda, tom por material e contorno fino.
Uso: python3 pequenos.py [--grava]   lê e grava `restored` em olymp.js; sem --grava só faz a folha /tmp/pequenos.png"""
import sys,os,re,json,io,base64
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));ARQ=os.path.join(AQUI,'..','..','olymp.js')
hx=lambda s:np.array([[int(c[i:i+2],16) for i in (0,2,4)] for c in s.split()]);lum=lambda a:a[...,0]*.299+a[...,1]*.587+a[...,2]*.114
R={'pele':hx('3a0a18 6e1420 a8241e d84428 f47a34 ffc070'),'osso':hx('3a2a30 6a5048 9c7e66 c8a880 ead2a6 fff6da'),'aco':hx('262430 484656 706e80 9c9cae c8cad6 ffffff'),'carne':hx('2c0a22 5e1238 98204c cc3c5c ee7470 ffc09c'),'sombra':hx('180a20 30143a 4c2458 6c3c78 9460a0 c89cc8')}
CONT=np.array([18,8,20])
def scale2x(a):
    P=np.pad(a,1);B,D,F,H=P[:-2,1:-1],P[1:-1,:-2],P[1:-1,2:],P[2:,1:-1];o=np.repeat(np.repeat(a,2,0),2,1);ok=(B!=H)&(D!=F)
    for y,x,c,v in ((0,0,D==B,D),(0,1,B==F,F),(1,0,D==H,D),(1,1,H==F,F)):o[y::2,x::2]=np.where(ok&c,v,a)
    return o
def quadro(im,mats):
    a=np.asarray(im.convert('RGBA')).astype(np.int64);cod=np.where(a[...,3]>127,(a[...,0]<<16|a[...,1]<<8|a[...,2])+1,0)
    if not cod.any():return Image.new('RGBA',(im.width*2,im.height*2))
    m=scale2x(cod);al=m>0;rgb=np.stack([(m-1)>>16&255,(m-1)>>8&255,(m-1)&255],-1)*al[...,None];L=lum(rgb.astype(float));r,g,b=(rgb[...,i].astype(float) for i in range(3));H,W=al.shape
    sat=(rgb.max(-1)-rgb.min(-1))/np.maximum(1,rgb.max(-1));esc=al&(L<30)
    for _ in range(2):                                                                           # contorno de 1 px
        Q=np.pad(al&~esc,1);toca=Q[:-2,1:-1]|Q[2:,1:-1]|Q[1:-1,:-2]|Q[1:-1,2:];P=np.pad(al,1);beira=al&~(P[:-2,1:-1]&P[2:,1:-1]&P[1:-1,:-2]&P[1:-1,2:]);sai=esc&beira&~toca;al=al&~sai;esc=esc&~sai
    mio=al&~esc;P=np.pad(mio,1);fora=~al&(P[:-2,1:-1]|P[2:,1:-1]|P[1:-1,:-2]|P[1:-1,2:]);ys,xs=np.where(mio)
    if not len(ys):return Image.fromarray(np.dstack([rgb,al*255]).astype(np.uint8))
    ch=np.pad(mio,3);viz=lambda dy,dx:ch[3+dy:3+dy+H,3+dx:3+dx+W];alto=(~viz(-1,0))+(~viz(-1,-1))*.7+(~viz(0,-1))*.5+(~viz(-2,-1))*.35;baixo=(~viz(1,0))+(~viz(1,1))*.7+(~viz(0,1))*.4
    yy=np.mgrid[:H,:W][0];dome=1-(yy-ys.min())/max(1,np.ptp(ys));out=np.zeros((H,W,4),np.uint8);resta=mio.copy()
    for nome,teste,ramo in mats:
        q=resta&teste(r,g,b,sat,L);resta&=~q
        if not q.any():continue
        lo,hi=np.percentile(L[q],[5,96]);base=np.clip((L-lo)/max(12,hi-lo),0,1);s=.7+base*2.7+alto*.75-baixo*.7+(dome-.45)*.9;s=np.clip(np.floor(s+.5),0,5).astype(int);out[q,:3]=R[ramo][s][q]
    out[esc,:3]=CONT;out[al,3]=255;out[fora,:3]=CONT;out[fora,3]=255;return Image.fromarray(out)
MATS={'tiny':[('osso',lambda r,g,b,s,L:(s<.30)&(L>60)&(r>=b),'osso'),('aco',lambda r,g,b,s,L:(s<.34)|(g>r)|(b>r),'aco'),('pele',lambda r,g,b,s,L:L>=0,'pele')],
      'blood':[('osso',lambda r,g,b,s,L:(L>150)&(s<.35),'osso'),('sombra',lambda r,g,b,s,L:b>r*.86,'sombra'),('carne',lambda r,g,b,s,L:L>=0,'carne')]}
def abre(an):im=Image.open(io.BytesIO(base64.b64decode(an['src'].split(',')[1]))).convert('RGBA');return [im.crop((i*an['w'],0,(i+1)*an['w'],an['h'])) for i in range(an['n'])]
if __name__=='__main__':
    s=open(ARQ,encoding='utf8').read();i=s.index('out.restored={')+13;K,fim=json.JSONDecoder().raw_decode(s[i:]);prova=[]
    for id,mats in MATS.items():
        k=K[id];assert k['w']==100,'olymp.js já está com a arte nova';q={n:[quadro(f,mats) for f in abre(an)] for n,an in k['anims'].items()}
        bb=[f.getbbox() for fs in q.values() for f in fs if f.getbbox()];ax,pe=2*k['ax'],2*k['foot'];lado=max(max(ax-b[0],b[2]-ax) for b in bb)+2;cima=pe-min(b[1] for b in bb)+2;baixo=max(b[3] for b in bb)-pe+2;W,H=2*lado,cima+baixo
        for n,fs in q.items():
            S=Image.new('RGBA',(W*len(fs),H))
            for j,f in enumerate(fs):S.paste(f.crop((ax-lado,pe-cima,ax+lado,pe+baixo)),(j*W,0))
            b=io.BytesIO();S.save(b,'WEBP',lossless=True,quality=100,method=6,exact=True);k['anims'][n].update(w=W,h=H,src='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode())
        p=q['idle'][0].getbbox();print(id,'quadro',W,H,'pé',cima,'altura',pe-p[1],'largura',p[2]-p[0],'antes',k['height'],k['width'],k['scale'])
        k.update(w=W,foot=cima,ax=lado,scale=1,height=round(k['height']*k['scale']/1) if False else pe-p[1],width=p[2]-p[0]);prova.append([f.crop((ax-lado,pe-cima,ax+lado,pe+baixo)) for n in ('idle','walk','attack','death') for f in q[n][::2]])
    P=Image.new('RGBA',(max(sum(f.width for f in l) for l in prova),sum(l[0].height for l in prova)),(84,52,44,255));y=0
    for l in prova:
        x=0
        for f in l:P.alpha_composite(f,(x,y));x+=f.width
        y+=l[0].height
    P.save('/tmp/pequenos.png');print(P.size)
    if '--grava' in sys.argv:open(ARQ,'w',encoding='utf8').write(s[:i]+json.dumps(K,separators=(',',':'),ensure_ascii=False)+s[i+fim:]);print('gravado')

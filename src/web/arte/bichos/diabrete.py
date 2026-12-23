"""Diabrete Rubro: do tamanho e com a luz dos outros monstros. O original do pacote tem 24 px e quase uma cor so1 (vermelho-escuro):
o jogo o ampliava em 1,5x, o que quebra o pixel, e ele sumia no chão de Vorgath. Aqui cada quadro é redesenhado em 1,5x na grade de
1 px (scale3x e volta pela metade) e ganha luz de cima e da esquerda, asa separada do corpo e contorno fechado.
Uso: python3 diabrete.py <sprites-inferno.js original> [--grava]   (sem --grava so1 faz a folha de prova)"""
import sys,re,json,io,os,base64
import numpy as np
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));KIT=os.path.join(AQUI,'..','..','sprites-inferno.js')
hx=lambda s:np.array([[int(c[i:i+2],16) for i in (0,2,4)] for c in s.split()])
CORPO=hx('2a0a16 621024 a01c20 d2321e f25a26 ff9a48 ffe096');ASA=hx('22081c 4a0e2c 741a34 a42c38 d04a3a f27c4c ffb878');OSSO=hx('2a1420 5c3a40 8e6a5c c09c7c e6cda0 fff2d0 ffffff')
CONTORNO=np.array([20,6,14]);lum=lambda a:a[...,0]*.299+a[...,1]*.587+a[...,2]*.114
def scale3x(a):
    H,W=a.shape;P=np.pad(a,1);A,B,C=P[:-2,:-2],P[:-2,1:-1],P[:-2,2:];D,E,F=P[1:-1,:-2],a,P[1:-1,2:];G,Hh,I=P[2:,:-2],P[2:,1:-1],P[2:,2:]
    o=np.repeat(np.repeat(a,3,0),3,1);ok=(B!=Hh)&(D!=F)
    def p(y,x,c,v):o[y::3,x::3]=np.where(ok&c,v,E)
    p(0,0,D==B,D);p(0,1,((D==B)&(E!=C))|((B==F)&(E!=A)),B);p(0,2,B==F,F);p(1,0,((D==B)&(E!=G))|((D==Hh)&(E!=A)),D);p(1,2,((B==F)&(E!=I))|((Hh==F)&(E!=C)),F)
    p(2,0,D==Hh,D);p(2,1,((D==Hh)&(E!=I))|((Hh==F)&(E!=G)),Hh);p(2,2,Hh==F,F);return o
def quadro(im,com_asa=True,fase=None):
    """64x64 do pacote -> 96x96. fase (0 a 1): bate a asa e sobe o corpo 1 px, para o parado de quem voa."""
    a=np.asarray(im.convert('RGBA')).astype(np.int64);cod=np.where(a[...,3]>127,(a[...,0]<<16|a[...,1]<<8|a[...,2])+1,0)
    if not cod.any():return Image.new('RGBA',(96,96))
    t=scale3x(cod);h=t.reshape(96,2,96,2).transpose(0,2,1,3).reshape(96,96,4)
    # de cada 4 pontos fica o mais comum; no empate, o mais claro (o detalhe pequeno é olho, dente e garra)
    L4=np.where(h>0,lum(np.stack([(h-1)>>16&255,(h-1)>>8&255,(h-1)&255],-1).astype(float)),-1);n=(h[...,None]==h[...,None,:]).sum(-1);m=np.take_along_axis(h,(n*1000+L4).argmax(-1)[...,None],-1)[...,0]
    if fase is not None:
        xs=np.where(m>0)[1];c=np.median(xs);w=m.copy();seno=np.sin(2*np.pi*fase)
        for x in range(96):w[:,x]=np.roll(m[:,x],-int(round(.5+.5*np.sin(2*np.pi*(fase-.2))+max(0,abs(x-c)-9)/16*4.2*seno)))
        m=w
    al=m>0;rgb=np.stack([(m-1)>>16&255,(m-1)>>8&255,(m-1)&255],-1)*al[...,None];L=lum(rgb.astype(float));r,g,b=rgb[...,0].astype(float),rgb[...,1].astype(float),rgb[...,2].astype(float)
    olho=al&(g>120)&(r>150)&(b<110);osso=al&~olho&(np.abs(r-g)<46)&(L>58);pele=al&~olho&~osso
    # borda: fecha o contorno escuro por fora da silhueta
    esc=pele&(L<26);miolo=pele&~esc
    # um ponto de contorno basta: tira o escuro da beira que não encosta em nada claro
    for _ in range(2):
        Q=np.pad(al&~esc,1);toca=Q[:-2,1:-1]|Q[2:,1:-1]|Q[1:-1,:-2]|Q[1:-1,2:];P=np.pad(al,1);beira=al&~(P[:-2,1:-1]&P[2:,1:-1]&P[1:-1,:-2]&P[1:-1,2:]);sai=esc&beira&~toca;al=al&~sai;esc=esc&~sai
    P=np.pad(al&~esc,1);fora=~al&(P[:-2,1:-1]|P[2:,1:-1]|P[1:-1,:-2]|P[1:-1,2:])
    if not miolo.any():return Image.fromarray(np.dstack([rgb,al*255]).astype(np.uint8))
    # asa: longe da coluna do corpo, na metade de cima
    ys,xs=np.where(miolo);cx=np.median(xs);meia=max(7,np.percentile(np.abs(xs-cx),38));yy,xx=np.mgrid[:96,:96];asa=miolo&(np.abs(xx-cx)>meia+1.5)&(yy<np.percentile(ys,82))&com_asa
    v=L[miolo];lo,hi=np.percentile(v,[4,97]);base=np.clip((L-lo)/max(1,hi-lo),0,1)
    # luz: a parte de cima e da esquerda de cada volume (vizinho escuro ou vazio naquele lado) clareia; a de baixo escurece
    ch=np.pad(miolo,3);viz=lambda dy,dx:ch[3+dy:99+dy,3+dx:99+dx]
    alto=(~viz(-1,0)).astype(float)+(~viz(-1,-1))*.7+(~viz(0,-1))*.5+(~viz(-2,-1))*.35;baixo=(~viz(1,0)).astype(float)+(~viz(1,1))*.7+(~viz(0,1))*.4
    dome=1-(yy-ys.min())/max(1,np.ptp(ys));s=1.5+base*2.5+alto*.85-baixo*.75+(dome-.45)*1.1;s=np.clip(np.floor(s+.5),1,6).astype(int)
    # ponto perdido no meio de outro tom entra no tom dos vizinhos
    S=np.pad(np.where(miolo,s,0),1);V=np.stack([S[1+i:97+i,1+j:97+j] for i,j in ((-1,0),(1,0),(0,-1),(0,1))]);so1=miolo&((np.abs(V-s)>=1).all(0));s=np.where(so1,np.clip(np.where(V.max(0)>s,s+1,s-1),1,6),s)
    out=np.zeros((96,96,4),np.uint8);cor=np.where(asa[...,None],ASA[np.clip(s-1,1,6)],CORPO[s]);out[miolo,:3]=cor[miolo];out[esc,:3]=CONTORNO;clara=esc&(yy<np.percentile(ys,60))&(xx<cx);out[clara,:3]=[48,12,26]
    so=np.clip(np.floor(2.4+(L/255)*3.6+alto*.3-baixo*.5),1,6).astype(int);out[osso,:3]=OSSO[so][osso];out[olho,:3]=np.where((L>200)[...,None],[255,250,190],[255,214,60])[olho]
    out[al,3]=255;out[fora,:3]=CONTORNO;out[fora,3]=255;return Image.fromarray(out)
def le(f):
    s=open(f,encoding='utf8').read();i=s.index('{"inf_condenado"');return s,i,json.JSONDecoder().raw_decode(s[i:])
def abre(an):
    im=Image.open(io.BytesIO(base64.b64decode(an['src'].split(',')[1]))).convert('RGBA');return [im.crop((i*an['w'],0,(i+1)*an['w'],an['h'])) for i in range(an['n'])]
if __name__=='__main__':
    s,i,(kit,fim)=le(sys.argv[1]);k=kit['inf_diabrete'];assert k['w']==64,'use o sprites-inferno.js original (git show 8edfe9d:src/web/sprites-inferno.js)'
    for nome,an in k['anims'].items():
        fs=abre(an);q=[quadro(fs[0],fase=j/8) for j in range(8)] if nome=='idle' else [quadro(f,nome!='death') for f in fs];S=Image.new('RGBA',(96*len(q),96))
        for j,f in enumerate(q):S.paste(f,(96*j,0))
        b=io.BytesIO();S.save(b,'WEBP',lossless=True,quality=100,method=6,exact=True);an.update(n=len(q),w=96,h=96,src='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode());S.save('/tmp/diabrete-%s.png'%nome)
    k.update(w=96,foot=95,ax=47,height=36,width=51,scale=1)
    if '--grava' in sys.argv:
        novo=s[:i]+json.dumps(kit,separators=(',',':'),ensure_ascii=False)+s[i+fim:]
        open(KIT,'w',encoding='utf8').write(novo);print('gravado',len(s),'->',len(novo))

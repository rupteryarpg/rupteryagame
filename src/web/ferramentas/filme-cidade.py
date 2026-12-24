"""python3 -I ferramentas/filme-cidade.py <pasta do filme> <saida> [moradores]: por morador, uma folha com o que se vê no jogo, ao lado de um herói que faz a mesma coisa.
Parado, fita do tempo, andando, chegando e parando, pés no chão, virando e saindo. O filme vem de filme-cidade.cjs (as faixas 0, 1 e h na mesma pasta)."""
import sys,json,os
import numpy as np
from PIL import Image,ImageDraw
P,S=sys.argv[1:3];ids=sys.argv[3:] or sorted({f.split('-')[0] for f in os.listdir(P) if f.endswith(('-chega.json','-fica.json'))})
def abre(n,parte):
    j=json.load(open(f'{P}/{n}-{parte}.json'));im=Image.open(f'{P}/{n}-{parte}.png').convert('RGB');return j,[im.crop((0,150*k,1032,150*k+150)) for k in range(j['n'])]
def corta(q,x,l=60):
    x=round(x);S=Image.new('RGB',(l*2,150),(40,40,40));S.paste(q.crop((x-l,0,x+l,150)),(0,0));return S
def fila(qs,t,D,y,W):
    D.text((4,y),t,fill=(255,230,120));return y+12
def monta(n):
    anda=os.path.exists(f'{P}/{n}-chega.json');blocos=[]
    j,F=abre(n,'chega' if anda else 'fica');t0=53 if anda else 0      # parado: depois que ele chega
    I=[t0+round(i*25/7) for i in range(12)]
    blocos.append((f'PARADO, 1 imagem a cada 1/7 s: heroi em cima, {n} embaixo',[[corta(F[min(i,len(F)-1)],j['hx']) for i in I],[corta(F[min(i,len(F)-1)],j['mx']) for i in I]]))
    # fita do tempo: a mesma coluna de pixels, quadro a quadro, por 3 s (cada quadro 1/25 s = 6 px)
    def fita(x,ks,d=0):
        S=Image.new('RGB',(len(ks)*8,140))
        for a,k in enumerate(ks):S.paste(F[k].crop((round(x)+d-4,10,round(x)+d+4,150)),(a*8,0))
        return S
    ks=range(t0,min(len(F),t0+75));blocos.append(('FITA DO TEMPO PARADO, 3 s da mesma coluna: cada degrau e o corpo descendo ou subindo. Esquerda heroi, direita morador',[[fita(j['hx'],ks),fita(j['mx'],ks)]]))
    if anda:
        R=json.load(open(P+'/%s.json'%j['heroi']));hq=Image.open(P+'/%s.png'%j['heroi']).convert('RGB');HF=[hq.crop((0,150*k,1032,150*k+150)) for k in range(len(R))];hx=lambda k:(R[k][2]-R[k][0])*2;fim=max(k for k in range(len(R)) if R[k][4])
        v=j['v'];d=50/v;xs=lambda k:j['mx']-(2-k/25-.04)*v*2 if k<49 else j['mx']
        q=j['ciclo']/8/v;I=[round(8+i*q*25) for i in range(10)];blocos.append((f'ANDANDO, 1 imagem por desenho: heroi em cima, {n} embaixo ({1/q:.1f} por s)',[[corta(HF[round(4+i*25/11)],hx(round(4+i*25/11))) for i in range(10)],[corta(F[i],xs(i)) for i in I]]))
        I=list(range(40,64,2));blocos.append((f'CHEGANDO E PARANDO, a cada 0,08 s: heroi em cima, {n} embaixo',[[corta(HF[min(69,fim-9+i-40)],hx(min(69,fim-9+i-40))) for i in I],[corta(F[i],xs(i)) for i in I]]))
        # chao: a linha dos pes no mundo, no tempo (cada linha 1/25 s); pe parado = risco em pe; pe escorregando = risco deitado
        x0=round(j['mx']-2*v*2-40);w=round(4*v+90);L=Image.new('RGB',(w,49*5))
        for k in range(49):L.paste(F[k].crop((x0,128,x0+w,133)),(0,k*5))
        a=round(hx(0))-60;H=Image.new('RGB',(480,49*5))
        for k in range(49):H.paste(HF[k].crop((a,128,a+480,133)),(0,k*5))
        blocos.append(('PES NO CHAO: a linha dos pes no mundo, tempo de cima para baixo (2 s). Pe firme = risco em pe. Esquerda heroi, direita morador',[[H,L]]))
        j2,G=abre(n,'sai');xs2=lambda k:j2['mx']-max(0,(k+1)/25-.6)*v*2;I=list(range(8,32,2));blocos.append(('VIRANDO E SAINDO, a cada 0,08 s',[[corta(G[i],xs2(i)) for i in I]]))
    W=max(sum(q.width+4 for q in l) for _,ls in blocos for l in ls)+8;H=sum(16+sum(max(q.height for q in l)+4 for l in ls) for _,ls in blocos)+8
    S_=Image.new('RGB',(W,H),(24,24,30));D=ImageDraw.Draw(S_);y=4
    for t,ls in blocos:
        D.text((4,y),t,fill=(255,230,120));y+=14
        for l in ls:
            x=4
            for q in l:S_.paste(q,(x,y));x+=q.width+4
            y+=max(q.height for q in l)+4
    os.makedirs(S,exist_ok=True);S_.save(f'{S}/{n}.png');return S_.size
for n in ids:print(n,monta(n))

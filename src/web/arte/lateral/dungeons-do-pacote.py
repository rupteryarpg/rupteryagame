# Põe no jogo os cenários das três dungeons do pacote do dono: python3 -I dungeons-do-pacote.py <pasta com lateral-arte-dg-*.js> <pasta de saída>
# O pacote desenhou os andares 2 e 4 para o tempo em que o jogo os mostrava espelhados. Hoje se anda sempre para a direita e o Premier espera
# na coluna 42 (x 1360 da faixa): aqui esses dois andares são virados de vez (imagens e coordenadas), e o trono, o sino e os cutelos ficam atrás dele.
# Também entram os sons de lugar, que vinham vazios. As letras dos desenhos estão no topo de vida.py.
import base64,io,json,math,re,sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageOps
W=2048
SONS={'campanario':[[['vento',1024,1500,.4]],[['fogo',248,150,.25],['fogo',967,150,.25],['fogo',1888,150,.25],['vento',1024,1500,.25]],[['fogo',308,130,.2],['fogo',1122,130,.2],['fogo',1834,130,.2],['vento',1024,1500,.35]],[['fogo',274,130,.2],['fogo',688,420,.35],['fogo',1320,130,.2],['vento',1024,1500,.3]]],
 'enseada':[[['rio',1024,1500,.45],['vento',1024,1500,.25]],[['rio',1024,1500,.3],['fonte',1024,900,.2]],[['rio',1024,1500,.45]],[['rio',1024,1500,.4],['queda',688,520,.3]]],
 'nox':[[['fogo',194,140,.25],['fogo',624,140,.25],['fogo',982,140,.25],['fogo',1303,140,.25],['fogo',1821,140,.25],['vento',1024,1500,.35]],[['rio',1024,1500,.35]],[['fogo',177,140,.25],['fogo',517,140,.25],['fogo',1166,140,.25],['fogo',1700,140,.25],['fonte',1024,900,.2]],[['fogo',121,140,.25],['fogo',352,140,.25],['fogo',1024,140,.25],['fogo',1460,140,.25],['fogo',1837,140,.25],['vento',1024,1500,.25]]]}
def abre(u):return Image.open(io.BytesIO(base64.b64decode(u.split(',')[1])))
def fecha(im):b=io.BytesIO();im.save(b,'WEBP',lossless=True,quality=100,method=6);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def le(u):
    d=abre(u).convert('RGBA').tobytes();return json.loads(''.join(chr(c) for i,c in enumerate(d) if i&3<3 and c))
def grava(J):
    t=json.dumps(J,separators=(',',':'),ensure_ascii=True).encode();n=math.ceil(len(t)/3);w=math.ceil(math.sqrt(n));h=math.ceil(n/w);d=bytearray(w*h*4)
    for i,c in enumerate(t):d[i//3*4+i%3]=c
    for i in range(3,len(d),4):d[i]=255
    b=io.BytesIO();Image.frombytes('RGBA',(w,h),bytes(d)).save(b,'PNG',optimize=True);return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
def vira(C):
    A=C['arte'];J=le(A['dados']);S=J['s'];im={n:abre(A[n]).convert('RGBA') for n in A if n!='dados'};F=im['folha'];feitos=set()
    def quadro(s,n):                                    # os quadros de uma folha viram cada um no seu lugar
        if s in feitos:return
        feitos.add(s);x,y,w,h=S[s][:4]
        for i in range(n):b=(x+i*w,y,x+i*w+w,y+h);F.paste(ImageOps.mirror(F.crop(b)),b)
    def peca(o):return o
    for o in J['f']+J['g']:
        k=o[0]
        if k=='p':
            f,L=o[1],o[3];a,b=(0,W) if f==1 else (min(q[1] for q in L),max(q[1]+S[q[0]][2] for q in L))
            o[3]=[[q[0],a+b-q[1]-S[q[0]][2],q[2],0 if len(q)>3 and q[3] else 1] for q in L][::-1]
        elif k=='q':
            for q in o[3]:
                quadro(q[0],q[1])
                if o[1]==1:q[2]=W-q[2]-S[q[0]][2]
        elif k=='i':assert o[2]*2+im[o[1]].width==W;im[o[1]]=ImageOps.mirror(im[o[1]])
        elif k=='c':
            if o[1] not in feitos:feitos.add(o[1]);im[o[1]]=ImageOps.mirror(im[o[1]])
            if o[4]:o[4]=-o[4]
        elif k in 'hlvg':
            for q in o[1]:q[0]=W-q[0]
        elif k=='d':
            for q in o[1]:quadro(q[0],1);q[1]=W-q[1]-S[q[0]][2]
        else:assert k in 'ns',k
    assert not J['a'];C['arte']={n:fecha(im[n]) for n in im}|{'dados':grava(J)}
def faz(a):
    ent,sai,d=a;s=open(f'{ent}/lateral-arte-dg-{d}.js',encoding='utf8').read();i=s.index('{');M=json.loads(s[i:s.rindex('}')+1])
    for n,(k,C) in enumerate(M['cenas'].items()):
        so=SONS[d][n]
        if n in(1,3):vira(C)
        # os sons foram escritos na posição do desenho original
        C['vida']['sons']=[[t,W-x if n in(1,3) else x,r,v] for t,x,r,v in so]
    t='// Gerado por arte/lateral/dungeons-do-pacote.py a partir do pacote do dono.\n'+s[:i].strip()[s[:i].strip().index('const'):]+json.dumps(M,separators=(',',':'),ensure_ascii=False)+';\n'
    open(f'{sai}/lateral-arte-dg-{d}.js','w',encoding='utf8').write(t);return d,len(s),len(t)
if __name__=='__main__':
    with ProcessPoolExecutor() as P:
        for r in P.map(faz,[(sys.argv[1],sys.argv[2],d) for d in SONS]):print(*r)

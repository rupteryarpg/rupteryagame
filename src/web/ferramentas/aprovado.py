#!/usr/bin/env python3
"""Régua do que o dono já aprovou: mede o jogo que está no ar e diz se uma peça nova cabe na mesma faixa. É a régua do agente revisor.
  python3 ferramentas/aprovado.py cena|caverna|sala|casa <prova.png> [...]   folha de prova-cena.cjs (ou uma captura só)
  python3 ferramentas/aprovado.py morador|heroi|monstro|chefe <tira.png> --n 24 [--escala 1.3] [--laco parado|anda]
  python3 ferramentas/aprovado.py janela <tela.json> <nome>          tela.json: ferramentas/aprovado-tela.cjs
  python3 ferramentas/aprovado.py texto <arquivo.json ou "frase">    falas, títulos e descrições
  python3 ferramentas/aprovado.py luta <vida> <segundos> <golpe %>   monstro comum: vida é só informação
  python3 ferramentas/aprovado.py mede <pasta>                       refaz docs/regua-aprovado.json; só depois que o dono aprova e a peça vai ao ar
A faixa é o menor e o maior valor das peças do jogo no ar, com 5% de folga. Fora dela a peça não passa sem motivo escrito e prova lado a lado.
Gente e mapa: quem decide é a parecido.py, que compara peça por peça com o que está no ar; daqui valem a altura, o laço (`--laco`) e os números de cena.
Pasta de `mede`: cenas/*.png (prova-cena.cjs, centros 300,900,1500), sprites/ (tira-sprites.cjs), tela.json (aprovado-tela.cjs) e balanco.txt (balanco.cjs)."""
import sys,os,json,re,glob
AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI)
import regua as R
import numpy as np
from PIL import Image
from parecido import sem_contorno
DOC=os.path.join(AQUI,'..','..','..','docs','regua-aprovado.json')
HEROIS='glad arch mage pyro monk clerig viking dwarf w_sacerdote'.split();CHEFES='w_gryphon w_rider w_minotaur w_medusa w_dragon w_demon w_rainha'.split();SERVICO='w_alchemist w_blacksmith w_enchanter'.split()
# Cada tipo de lugar tem a sua faixa: caverna é mais escura e lisa que campo aberto, e a casa tem linhas retas.
SALAS='cume1 caldeira1 fenda1'.split()
LUGAR={'cena':lambda k:k!='casa' and k[:3]!='dg_' and k not in SALAS,'caverna':lambda k:k[:3]=='dg_','sala':lambda k:k in SALAS,'casa':lambda k:k=='casa'}
FORA='w_wolf sam goblin glow bright bare tiny_bare'.split()
SO_ALTO={'cores','chapado','reta','repete','mancha','solto','emenda','tranco','parados','pe','custo','cores_texto','frase','botao','descricao','larg','alt'} # só o alto é defeito
SO_BAIXO={'letra','botao_h','valores','contorno'}                                                                            # só o baixo é defeito
def partes(f):
    """prova-cena.cjs junta as capturas em grade de duas colunas, com 6 px entre elas."""
    im=Image.open(f).convert('RGB')
    if im.width!=1038:return [im]
    q=[im.crop((x,y,x+516,y+290)) for y in range(0,im.height-289,296) for x in (0,522)];return [c for c in q if max(b-a for a,b in c.getextrema())>40]
def med_cena(f):return [R.cena(c) for c in partes(f)]
def med_boneco(q,escala):
    m=R.boneco(q[0]);m['altura']=round(m.pop('lado')*escala);m.pop('luz',None)
    # as cores do desenho, sem o contorno que o jogo põe em volta (cada pixel dele puxa para a cor da roupa e enche a conta)
    m['cores']=R.boneco(Image.fromarray(sem_contorno(np.asarray(q[0].convert('RGBA')).astype(np.int32)).astype(np.uint8)))['cores'];return m
def med_laco(q):
    m=R.laco(q);return {k:m[k] for k in('mexe','emenda','tranco','parados','pe')}
def tira(f,n):im=Image.open(f).convert('RGBA');return [im.crop((i*im.width//n,0,(i+1)*im.width//n,im.height)) for i in range(n)]
frases=lambda s:[x for x in re.split(r'(?<=[.!?…])\s+',s) if x]
def med_janela(v):
    r={}
    for tela,m in v.items():
        b=[x['h'] for x in m['botoes']];r[tela]={'larg':m['larg'],'alt':m['alt'],'letra':min(x['t'] for x in m['textos']),'cores_texto':m['cores'],'botao_h':min(b) if b else None,'botao':max([x['s'] for x in m['botoes']],default=None)}
    return r
def faixa(L):
    k={}
    for m in L:
        for n,v in m.items():
            if isinstance(v,(int,float)):k.setdefault(n,[]).append(v)
    # Com 20 medidas ou mais, os 3% de cada ponta ficam de fora: uma peça esquisita não alarga a régua.
    q=lambda v,p:sorted(v)[round((len(v)-1)*p)]
    return {n:[round(q(v,.03 if len(v)>=20 else 0),2),round(q(v,.97 if len(v)>=20 else 1),2)] for n,v in k.items()}
def mede(p):
    D={'nota':'Medido do jogo no ar por ferramentas/aprovado.py. Só entra o que o dono aprovou e está publicado. Não editar à mão.'}
    fs=sorted(glob.glob(p+'/cenas/*.png'));C={re.sub('^[^-]*-','',os.path.basename(f))[:-4]:med_cena(f) for f in fs}
    for g,ok in LUGAR.items():
        q={k:v for k,v in C.items() if ok(k)};D[g]={'pecas':list(q),'faixa':faixa([m for v in q.values() for m in v])}
    I=json.load(open(p+'/sprites/indice.json'));G={'heroi':[],'morador':[],'monstro':[],'chefe':[]};L={g:{'parado':[],'anda':[]} for g in G};nomes={g:[] for g in G}
    for id,a in I.items():
        if id in FORA or id.endswith('_bare') or 'idle' not in a:continue
        g='heroi' if id in HEROIS else 'chefe' if id in CHEFES else 'morador' if id in SERVICO else 'monstro'
        for k,t in (('idle','parado'),('walk','anda')):
            f='%s/sprites/%s-%s.png'%(p,id,k)
            if k not in a or not os.path.exists(f) or a[k]['n']<2:continue
            try:q=tira(f,a[k]['n']);m=med_boneco(q,a['scale']) if k=='idle' else None;l=med_laco(q)
            except Exception:continue
            if m:G[g].append(m);nomes[g].append(id)
            L[g][t].append(l)
    # Morador novo é feito no pixel dos heróis (1,3): a faixa dele junta os heróis e os três moradores com serviço.
    G['morador']+=G['heroi'];nomes['morador']+=nomes['heroi']
    for t in ('parado','anda'):L['morador'][t]+=L['heroi'][t]
    for g in G:D[g]={'pecas':nomes[g],'faixa':faixa(G[g]),'laco':{t:faixa(v) for t,v in L[g].items() if v}}
    T=json.load(open(p+'/tela.json'));J={n:med_janela(v) for n,v in T.items()};D['janela']={'pecas':list(J),'faixa':{t:faixa([v[t] for v in J.values() if t in v]) for t in('pc','pe','deitado')},'letras':sorted({f for v in T.values() for m in v.values() for f in m['fontes']})}
    s={x['s'] for v in T.values() for m in v.values() for x in m['textos'] if not x['botao']};pal=lambda f:len(f.split())
    d=[x for x in s if pal(x)>=5];q=sorted(pal(f) for x in d for f in frases(x));n=sorted(len(x) for x in d);D['texto']={'pecas':len(d),'faixa':{'frase':[1,q[int(len(q)*.95)]],'descricao':[1,n[int(len(n)*.95)]]}}
    if os.path.exists(p+'/balanco.txt'):
        b=re.findall(r'^\s*(\d+) .*?vida\s+(\d+) · cai em\s+([\d.]+) s \(([\d.]+)–([\d.]+)\) · golpe tira ([\d.]+)%',open(p+'/balanco.txt').read(),re.M);D['luta']={'pecas':len(b),'faixa':{'cai':[min(float(x[2]) for x in b),max(float(x[2]) for x in b)],'golpe':[min(float(x[5]) for x in b),max(float(x[5]) for x in b)]}}
    json.dump(D,open(DOC,'w',encoding='utf8'),ensure_ascii=False,indent=1);print('régua do aprovado:',{k:(v['pecas'] if isinstance(v['pecas'],int) else len(v['pecas'])) for k,v in D.items() if k!='nota'})
def confere(nome,m,F):
    ruim=[];print('\n'+nome)
    for k,v in m.items():
        if v is None or k not in F:continue
        a,b=F[k];g=.05*max(abs(b),abs(b-a));e='' if (v>=a-g or k in SO_ALTO) and (v<=b+g or k in SO_BAIXO) else 'NÃO PASSOU';ruim+=[k] if e else []
        print('  %-12s %8s   aprovado %s a %s   %s'%(k,v,a,b,e or 'ok'))
    return ruim
def main():
    if len(sys.argv)<3:print(__doc__);return 2
    modo,*a=sys.argv[1:]
    if modo=='mede':mede(a[0].rstrip('/'));return 0
    D=json.load(open(DOC,encoding='utf8'));op=lambda n,p:(a[a.index(n)+1] if n in a else p);ruim=[]
    if modo in LUGAR:
        for f in a:
            for i,m in enumerate(med_cena(f)):ruim+=confere('%s · parte %d'%(os.path.basename(f),i+1),m,D[modo]['faixa'])
    elif modo in('morador','heroi','monstro','chefe'):
        q=tira(a[0],int(op('--n',1)));ruim+=confere(os.path.basename(a[0])+' · desenho',med_boneco(q,float(op('--escala',1.3))),D[modo]['faixa'])
        if len(q)>2:
            t=op('--laco','parado');F=D[modo]['laco'].get(t) or D['heroi']['laco'][t];ruim+=confere(os.path.basename(a[0])+' · laço '+t,med_laco(q),F)
    elif modo=='janela':
        v=json.load(open(a[0]))[a[1]]
        for t,m in med_janela(v).items():
            ruim+=confere(a[1]+' · '+t,m,D['janela']['faixa'][t])
            for k,x in (('sai da tela',v[t]['fora']),('letra fora do jogo',[f for f in v[t]['fontes'] if f not in D['janela']['letras']]),('texto cortado',v[t]['cortados']),('botão principal escondido',v[t].get('escondidos'))):
                if x:print('  NÃO PASSOU',k,x if x is not True else '');ruim.append(k)
    elif modo=='texto':
        F=D['texto']['faixa'];L=[]
        def anda(x,c=''):
            if isinstance(x,str) and len(x.split())>=3:L.append((c,x))
            elif isinstance(x,dict):[anda(v,c+'/'+k) for k,v in x.items() if not k.startswith('_')]
            elif isinstance(x,list):[anda(v,c) for v in x]
        anda(json.load(open(a[0],encoding='utf8')) if os.path.exists(a[0]) else a[0])
        for c,x in L:
            f=max(len(s.split()) for s in frases(x))
            if f>F['frase'][1] or len(x)>F['descricao'][1]:print('NÃO PASSOU',c,'· maior frase',f,'palavras (até %d) · %d letras (até %d)'%(F['frase'][1],len(x),F['descricao'][1]),'·',x[:70]);ruim.append(c)
        print(len(L),'textos conferidos')
    elif modo=='luta':ruim+=confere('luta',{'cai':float(a[1]),'golpe':float(a[2])},D['luta']['faixa'])
    print('\nDENTRO DO APROVADO' if not ruim else '\nFORA DO APROVADO: '+', '.join(sorted(set(ruim))));return 1 if ruim else 0
if __name__=='__main__':sys.exit(main())

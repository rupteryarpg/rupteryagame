"""Põe textos novos nos quatro dicionários de uma vez. Uso: python3 ferramentas/idiomas-novo.py arquivo.tsv
Cada linha: português<TAB>en<TAB>es<TAB>ru<TAB>zh ('=' quando fica igual). Número é #, o que varia é {0}, {1}… Texto que já existe é trocado."""
import json,os,re,sys
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../idiomas/');L=('en','es','ru','zh')
D={l:json.load(open(P+l+'.json',encoding='utf8')) for l in L};n=0
for ln in open(sys.argv[1],encoding='utf8'):
    c=ln.rstrip('\n').split('\t')
    if len(c)<2 or c[0].startswith('##'):continue
    assert len(c)==5,'faltam colunas: '+ln
    for l,t in zip(L,c[1:]):
        assert t=='=' or sorted(re.findall(r'\{\d+\}',t))==sorted(re.findall(r'\{\d+\}',c[0])) and len(re.findall('#',t))==c[0].count('#'),(l,ln)
        D[l][c[0]]=0 if t in('=',c[0]) else t
    n+=1
for l in L:open(P+l+'.json','w',encoding='utf8').write('{\n'+',\n'.join(json.dumps(k,ensure_ascii=False)+':'+json.dumps(v,ensure_ascii=False) for k,v in D[l].items())+'\n}\n')
print(n,'textos')

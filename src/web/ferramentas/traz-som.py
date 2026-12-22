#!/usr/bin/env python3
"""Junta os pedaços devolvidos por creative_execute_sandbox (ElevenLabs) e grava os arquivos.
Uso: python3 traz.py <pasta de saída> <resultado1.txt> [resultado2.txt ...]
Cada pedaço vem em stdout ou stderr como: '#nome.ext TAMANHO_BASE64 INDICE base64...' com 7700 caracteres por pedaço."""
import sys,json,re,base64,os
P=7700;out=sys.argv[1];os.makedirs(out,exist_ok=True);partes={};tam={}
for f in sys.argv[2:]:
    o=json.load(open(f))
    if not o.get('success'):print('FALHOU',f,o.get('stderr','')[:200])
    for canal in ('stdout','stderr'):
        if o.get(canal+'_truncated'):print('CORTADO',f,canal)
        for nome,l,i,b in re.findall(r'#([\w.\-]+) (\d+) (\d+) ([A-Za-z0-9+/=]*)',o.get(canal,'')):tam[nome]=int(l);partes.setdefault(nome,{})[int(i)]=b
for n,p in partes.items():
    q=-(-tam[n]//P);falta=[i for i in range(q) if i not in p]
    if falta:print(n,'faltam pedaços',falta,'de',q);continue
    s=''.join(p[i] for i in range(q));assert len(s)==tam[n],(n,len(s),tam[n]);open(os.path.join(out,n),'wb').write(base64.b64decode(s));print(n,len(s)*3//4,'bytes ok')

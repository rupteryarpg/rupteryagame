#!/usr/bin/env python3
"""Junta os pedaços devolvidos por creative_execute_sandbox (ElevenLabs), confere e grava os arquivos.
Uso: python3 traz-som.py <pasta de saída> <resultado1.txt> [resultado2.txt ...]   (os .txt vêm de _save_result_to_file)
     python3 traz-som.py --caixa   mostra o manda.py, para gravar em /workspace no começo da sessão
Cada canal da resposta (stdout e stderr) guarda até 8.000 caracteres. Duas formas de pedaço:
  #nome TAMANHO_BASE64 INDICE base64...          7.700 caracteres = 5,7 KB
  @nome BYTES INDICE CRC texto                   7.700 caracteres = 15,4 KB (cada caractere leva 2 bytes: U+20000 + valor)
Na caixa: junte os sons num .tar, `python3 manda.py pacote.tar 0`, depois 2, 4... (dois pedaços por chamada, 30,8 KB)."""
import sys,json,re,base64,os,tarfile,zlib
CAIXA='''import sys,zlib,numpy as np
f,i=sys.argv[1],int(sys.argv[2]);b=open(f,'rb').read();n=f.split('/')[-1];P=15400
for k,o in ((i,sys.stdout),(i+1,sys.stderr)):
    q=b[k*P:(k+1)*P]
    if q:o.write('@%s %d %d %08x '%(n,len(b),k,zlib.crc32(b))+(np.frombuffer(q+b'\\0'*(len(q)%2),'>u2').astype('<u4')+0x20000).tobytes().decode('utf-32-le'))
'''
def junta(saida,arquivos):
    os.makedirs(saida,exist_ok=True);partes={};tam={};crc={};feitos=[]
    for f in arquivos:
        o=json.load(open(f))
        if not o.get('success'):print('FALHOU',f,o.get('stderr','')[:200])
        for canal in ('stdout','stderr'):
            t=o.get(canal,'')
            if o.get(canal+'_truncated'):print('CORTADO',f,canal)
            for nome,l,i,b in re.findall(r'#([\w.\-]+) (\d+) (\d+) ([A-Za-z0-9+/=]*)',t):tam[nome]=int(l);partes.setdefault(nome,{})[int(i)]=b
            for nome,l,i,c,b in re.findall(r'@([\w.\-]+) (\d+) (\d+) ([0-9a-f]{8}) ([\U00020000-\U0002ffff]+)',t):
                tam[nome]=int(l);crc[nome]=int(c,16);partes.setdefault(nome,{})[int(i)]=b''.join((ord(x)-0x20000).to_bytes(2,'big') for x in b)
    for n,p in partes.items():
        q=-(-tam[n]//(15400 if n in crc else 7700));falta=[i for i in range(q) if i not in p]
        if falta:print(n,'faltam pedaços',falta,'de',q);continue
        if n in crc:d=b''.join(p[i] for i in range(q))[:tam[n]];assert zlib.crc32(d)==crc[n],n+' chegou diferente'
        else:s=''.join(p[i] for i in range(q));assert len(s)==tam[n],(n,len(s),tam[n]);d=base64.b64decode(s)
        c=os.path.join(saida,n);open(c,'wb').write(d);print(n,len(d),'bytes ok');feitos.append(n)
        if n.endswith('.tar'):
            with tarfile.open(c) as t:
                for m in t.getmembers():
                    if m.isfile() and re.fullmatch(r'[\w.\-]+',m.name):open(os.path.join(saida,m.name),'wb').write(t.extractfile(m).read());print('  ',m.name,m.size)
            os.remove(c)
    return feitos
if __name__=='__main__':
    if sys.argv[1:2]==['--caixa']:print(CAIXA)
    elif len(sys.argv)<3:print(__doc__)
    else:junta(sys.argv[1],sys.argv[2:])

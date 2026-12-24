"""Põe as faixas prontas (TRILHA/jogo/*.mp3) nos bancos do jogo e confere se os segundos do laço em audio.js batem com as medidas.
Uso, em src/web: TRILHA=/pasta/de/trabalho python3 ferramentas/trilha/banco.py"""
import json,base64,os,re
T=os.environ.get('TRILHA','.')+'/';M=json.load(open(T+'medidas.json'));B={'musicas':{},'mapas':{},'chefes':{}}
s=open('audio.js',encoding='utf8').read()
for grupo,nome in re.findall(r"^ \['(musicas|mapas|chefes)/([a-z]+)'",s,re.M):
    f=('chefe-' if grupo=='chefes' else '')+nome;B[grupo][f'{grupo}/{nome}.mp3']=base64.b64encode(open(f'{T}jogo/{f}.mp3','rb').read()).decode()
    s=re.sub(r"^( \['"+grupo+'/'+nome+r"','[^']*','[^']*',)[^,]+",lambda m:m[1]+format(M[f]['seg'],'.6f').rstrip('0').rstrip('.'),s,count=1,flags=re.M)
open('audio.js','w',encoding='utf8').write(s)
o=json.load(open('audio-order.json'));o=[k for k in o if not re.match('(musicas|mapas|chefes)/',k)]+[k for g in B.values() for k in g];json.dump(o,open('audio-order.json','w'),ensure_ascii=False,indent=2)
for g,d in B.items():json.dump(d,open(f'audio-{g}.json','w'),indent=2);print(g,len(d),round(os.path.getsize(f'audio-{g}.json')/1e6,1),'MB')

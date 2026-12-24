"""Chinês em pixel: só os caracteres que idiomas/zh.json usa, tirados da GNU Unifont 15.1 (grade de 16 px).
A Unifont tem licença dupla; aqui vale a SIL OFL 1.1. Uso: python3 arte/letras/chines.py [unifont.otf] → unifont-chines.woff2.
Texto novo em chinês pede para rodar de novo: o teste (test-idiomas.cjs) avisa quando falta caractere."""
import json,os,subprocess,sys
WEB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');ORIG=sys.argv[1] if len(sys.argv)>1 else '/usr/share/fonts/opentype/unifont/unifont.otf'
t=''.join(v for v in json.load(open(WEB+'/idiomas/zh.json')).values() if v)
c=sorted({x for x in t if ord(x)>=0x2E80})
extra='，。：；！？、（）「」《》【】～中文简体'
c=sorted(set(c)|set(extra));sai=WEB+'/unifont-chines.woff2'
subprocess.run([sys.executable,'-m','fontTools.subset',ORIG,'--text='+''.join(c),'--output-file='+sai,'--flavor=woff2','--layout-features=','--no-hinting','--desubroutinize','--name-IDs=0,1,2,13,14','--notdef-outline'],check=True)
print(len(c),'caracteres',os.path.getsize(sai)//1024,'KB')

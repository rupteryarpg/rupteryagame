import sys,importlib,time
from concurrent.futures import ProcessPoolExecutor
def um(a):
    m,f=a.split('.');t=time.time();P,k=getattr(importlib.import_module(m),f)();P.fecha(**k);return f,round(P.dur,1),P.niv,round(time.time()-t)
if __name__=='__main__':
    with ProcessPoolExecutor(2,max_tasks_per_child=1) as p:
        for r in p.map(um,sys.argv[1:]):print(r[0],r[1],'s',r[3],'s de máquina',r[2],flush=True)

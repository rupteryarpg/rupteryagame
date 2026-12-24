import numpy as np,cv2,onnxruntime as ort,time
M='/home/claude/viva/modelos/'
def _enc():
    o=ort.SessionOptions();o.enable_cpu_mem_arena=False;o.enable_mem_pattern=False;return ort.InferenceSession(M+'sam_vit_b_01ec64.encoder.onnx',o,providers=['CPUExecutionProvider'])
dec=ort.InferenceSession(M+'sam_vit_b_01ec64.decoder.onnx',providers=['CPUExecutionProvider'])
IMG=cv2.cvtColor(cv2.imread('/home/claude/viva/fonte/cena.png'),cv2.COLOR_BGR2RGB)
AH,AW=684,1024 # o tamanho fixo com que este modelo foi exportado
class Olho:
    def __init__(s,box):
        s.x0,s.y0,x1,y1=box;p=IMG[s.y0:y1,s.x0:x1];s.h,s.w=p.shape[:2];s.k=min(AH/s.h,AW/s.w)
        q=cv2.warpAffine(p,np.float32([[s.k,0,0],[0,s.k,0]]),(AW,AH),flags=cv2.INTER_AREA if s.k<1 else cv2.INTER_CUBIC)
        enc=_enc();s.e=enc.run(None,{enc.get_inputs()[0].name:q.astype(np.float32)})[0]
    def mask(s,sim,nao=(),caixa=None,escolha=None):
        pts=[((x-s.x0)*s.k,(y-s.y0)*s.k) for x,y in list(sim)+list(nao)];lb=[1]*len(sim)+[0]*len(nao)
        if caixa:
            a,b,c,d=caixa;pts+=[((a-s.x0)*s.k,(b-s.y0)*s.k),((c-s.x0)*s.k,(d-s.y0)*s.k)];lb+=[2,3]
        else:pts.append((0,0));lb.append(-1)
        mi=np.zeros((1,1,256,256),np.float32);hm=np.zeros(1,np.float32)
        for _ in range(2):
            m,iou,low=dec.run(None,{'image_embeddings':s.e,'point_coords':np.array([pts],np.float32),'point_labels':np.array([lb],np.float32),'mask_input':mi,'has_mask_input':hm,'orig_im_size':np.array([AH,AW],np.float32)})[:3]
            k=int(np.argmax(iou[0]));mi=low[:,k:k+1];hm=np.ones(1,np.float32)
        r=cv2.warpAffine(m[0,k],np.float32([[1/s.k,0,0],[0,1/s.k,0]]),(s.w,s.h),flags=cv2.INTER_LINEAR,borderValue=-20);o=np.full(IMG.shape[:2],-20,np.float32);o[s.y0:s.y0+s.h,s.x0:s.x0+s.w]=r;s.iou=float(iou[0,k]);return o

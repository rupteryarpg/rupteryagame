import torch,numpy as np,cv2,sys
torch.set_num_threads(2);_m=None
def modelo():
    global _m
    if _m is None:_m=torch.jit.load('/home/claude/viva/modelos/big-lama.pt',map_location='cpu').eval()
    return _m
def lama(img,mask,esc=1.0):
    h,w=img.shape[:2];i=cv2.resize(img,(int(w*esc)//8*8,int(h*esc)//8*8),interpolation=cv2.INTER_AREA) if esc!=1 else img[:h//8*8,:w//8*8]
    k=cv2.resize(mask,(i.shape[1],i.shape[0]),interpolation=cv2.INTER_AREA) if esc!=1 else mask[:h//8*8,:w//8*8];k=(k>.02).astype(np.float32)
    with torch.inference_mode():o=modelo()(torch.from_numpy(i.astype(np.float32)/255).permute(2,0,1)[None],torch.from_numpy(k)[None,None])[0].permute(1,2,0).numpy()*255
    o=np.clip(o,0,255).astype(np.uint8)
    if o.shape[:2]!=(h,w):o=cv2.resize(o,(w,h),interpolation=cv2.INTER_CUBIC)
    return o

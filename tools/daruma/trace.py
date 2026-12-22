# うさぽんの だるまの絵から、顔・金の もようの 輪かくを 読みとって shapes.json に かく。
#   python tools/daruma/trace.py <絵.jpg>
import cv2,json,os,sys
import numpy as np
image=cv2.cvtColor(cv2.imread(sys.argv[1]),cv2.COLOR_BGR2RGB).astype(int)
near=lambda color,gap:(np.abs(image-np.array(color)).sum(2)<gap).astype(np.uint8)
def shapes(mask,x0,x1,smallest,detail):
    part=mask.copy();part[:,:x0]=0;part[:,x1:]=0
    found,tree=cv2.findContours(part,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    out=[]
    for i,line in enumerate(found):
        if tree[0][i][3]>=0 or cv2.contourArea(line)<smallest:continue
        holes=[found[j] for j in range(len(found)) if tree[0][j][3]==i and cv2.contourArea(found[j])>12]
        out.append([cv2.approxPolyDP(c,detail,True)[:,0].tolist() for c in [line,*holes]])
    return out
W=image.shape[1]
gold=near((255,219,11),190)
result={}
for name,face,a,b in [('fuku',(145,145,153),0,W//2),('kotobuki',(146,118,97),W//2,W)]:
    skin=cv2.morphologyEx(near(face,46),cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    # 線の すきまから はみ出た所を けずり、黒い線の まん中まで ひろげる
    disk=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
    skin=cv2.dilate(cv2.morphologyEx(skin,cv2.MORPH_OPEN,disk(25)),disk(19))
    result[name]={'face':max(shapes(skin,a,b,4000,.6),key=lambda s:cv2.contourArea(np.array(s[0])))[0],'gold':shapes(gold,a,b,60,.55)}
    print(name,len(result[name]['face']),[len(s[0]) for s in result[name]['gold']])
json.dump(result,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'shapes.json'),'w'),separators=(',',':'))

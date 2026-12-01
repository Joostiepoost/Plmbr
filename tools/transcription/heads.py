"""heads.py IN.png clef -> note-head pitches left to right (filled and hollow), staff detected locally."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
inp,clef=sys.argv[1:3]
g=np.array(Image.open(inp).convert('L')); H,W=g.shape
bottom={'F':('G',2),'G':('E',4)}[clef]; steps="CDEFGAB"
def name(k):
    i=steps.index(bottom[0])+k; return steps[i%7]+str(bottom[1]+i//7)
def staff(x):
  for half,thr in ((110,0.5),(150,0.45),(200,0.35),(260,0.3)):
    x0=max(0,x-half); t=g[:,x0:x+half]<200; prof=t.mean(1)
    rows=[y for y in range(H) if prof[y]>thr]; grp=[];cur=[]
    for y in rows:
        if cur and y-cur[-1]>3: grp.append(cur);cur=[]
        cur.append(y)
    if cur: grp.append(cur)
    L=[np.mean(q) for q in grp]; best=None
    for i in range(len(L)-4):
        d=np.diff(L[i:i+5])
        if d.std()<3 and 18<d.mean()<34 and (best is None or d.std()<best[0]): best=(d.std(),L[i:i+5])
    if best: return best[1]
  return None
heads=[]
filled=nd.binary_opening(g<170,np.ones((15,15)))
b=g<200
c=b&~nd.binary_opening(b,np.ones((1,80)))&~nd.binary_opening(b,np.ones((70,1)))
hollow=nd.binary_opening(nd.binary_fill_holes(nd.binary_closing(c,np.ones((7,7)))),np.ones((13,13)))&~filled
for kind,img in (('f',filled),('o',hollow)):
    l,n=nd.label(img)
    for s in nd.find_objects(l):
        h=s[0].stop-s[0].start; w=s[1].stop-s[1].start
        if 18<=h<=42 and 22<=w<=52:
            heads.append(((s[1].start+s[1].stop)//2,(s[0].start+s[0].stop)/2,kind))
heads.sort(); out=[]
for x,y,k in heads:
    if out and abs(x-out[-1][0])<12: continue
    L=staff(x)
    if L is None: out.append((x,'?',0,k)); continue
    sp=np.mean(np.diff(L)); kk=(L[-1]-y)/(sp/2); r=round(kk)
    out.append((x,name(r),kk-r,k))
print(' '.join(f"{nm}{'' if k=='f' else 'o'}@{x}{'?%+.1f'%e if abs(e)>0.3 else ''}" for x,nm,e,k in out))

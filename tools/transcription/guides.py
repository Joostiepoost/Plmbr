"""guides.py IN.png OUT.png clef(F|G) [halves]  - detect 5 staff lines, overlay labelled pitch guides."""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
inp,out,clef=sys.argv[1:4]; parts=int(sys.argv[4]) if len(sys.argv)>4 else 2
im=Image.open(inp).convert('L'); a=np.array(im)<200
H,W=a.shape; seg=W//parts; tiles=[]
bottom={'F':('G',2),'G':('E',4)}[clef]; steps="CDEFGAB"
def name(k):  # k diatonic steps above bottom line
    i=steps.index(bottom[0])+k; return steps[i%7]+str(bottom[1]+i//7)
for p in range(parts):
    t=a[:,p*seg:(p+1)*seg]; prof=t.mean(1)
    rows=[y for y in range(H) if prof[y]>0.3]
    # group rows
    grp=[];cur=[]
    for y in rows:
        if cur and y-cur[-1]>3: grp.append(cur);cur=[]
        cur.append(y)
    if cur: grp.append(cur)
    lines=[np.mean(g) for g in grp]
    # pick best 5 equally spaced
    best=None
    for i in range(len(lines)-4):
        L=lines[i:i+5]; d=np.diff(L)
        if d.std()<4 and 8<d.mean()<60:
            best=L;break
    tile=Image.fromarray(np.array(im)[:,p*seg:(p+1)*seg]).convert('RGB'); dr=ImageDraw.Draw(tile)
    if best is None: tiles.append(tile); print('no staff in part',p); continue
    sp=np.mean(np.diff(best))/2; yb=best[-1]
    for k in range(-6,15):
        y=yb-k*sp
        if y<0 or y>H: continue
        col=(0,140,255) if k%2 else (255,80,80)
        for x in range(0,seg,6): dr.point((x,y),fill=col)
        dr.text((2,y-6),name(k),fill=col); dr.text((seg-28,y-6),name(k),fill=col)
    tiles.append(tile)
outim=Image.new('RGB',(seg,H*parts),'white')
for i,t in enumerate(tiles): outim.paste(t,(0,i*H))
outim.save(out)

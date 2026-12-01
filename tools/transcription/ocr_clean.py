import sys,re,glob,os
d=sys.argv[1]; a=int(sys.argv[2]); b=int(sys.argv[3])
for i in range(a,b+1):
    f=os.path.join(d,f"{i:03d}.txt")
    if not os.path.exists(f): continue
    out=[]
    for l in open(f,encoding='utf-8',errors='ignore'):
        l=l.strip()
        if len(l)<12: 
            if re.match(r'^\d+\.?\s*\w*',l) and len(l)>2: out.append(l)
            continue
        al=sum(c.isalpha() or c==' ' for c in l)/len(l)
        words=re.findall(r'[A-Za-zÀ-ÿ]{3,}',l)
        if al>0.8 and len(words)>=3: out.append(l)
    print(f"--- p{i}"); print("\n".join(out))

"""Soundslice MusicXML -> compact tokens per system, re-spelling notes from the (carried-over) key to the true key."""
import sys, xml.etree.ElementTree as ET
ORDER="FCGDAEB"
def ka(f):
    a={s:0 for s in "CDEFGAB"}
    for i in range(abs(f)): a[(ORDER if f>0 else ORDER[::-1])[i]]=1 if f>0 else -1
    return a
T={'whole':'w','half':'h','quarter':'q','eighth':'e'}
ACC={0:'',1:'#',-1:'b',2:'##',-2:'bb'}
def systems(f, part):
    r=ET.parse(f).getroot(); p=[q for q in r.findall('part') if q.get('id')==part][0]
    out=[]; cur=None; key=0
    for m in p.findall('measure'):
        for e in m:
            if e.tag=='print' and (e.get('new-system')=='yes' or e.get('new-page')=='yes'):
                cur={'key':key,'bars':[]}; out.append(cur)
            if e.tag=='attributes' and e.find('key/fifths') is not None:
                key=int(e.findtext('key/fifths'))
                if cur is not None: cur['key']=key
        if cur is None: cur={'key':key,'bars':[]}; out.append(cur)
        bar=[]
        for n in m.findall('note'):
            if n.find('chord') is not None: continue
            t=T.get(n.findtext('type'),'?')+('.' if n.find('dot') is not None else '')
            if n.find('rest') is not None: bar.append(('r',t)); continue
            pt=n.find('pitch'); bar.append((pt.findtext('step'),int(pt.findtext('alter') or 0),int(pt.findtext('octave')),t))
        if bar: cur['bars'].append(bar)
    return out
if __name__=='__main__':
    f,part=sys.argv[1],sys.argv[2]; spec=sys.argv[3:]  # entries "no:sys1,sys2:truekey"
    S=systems(f,part)
    for sp in spec:
        no,ss,tk=sp.split(':'); tk=int(tk); bars=[]
        for k in map(int,ss.split(',')):
            sy=S[k]; ssk=ka(sy['key']); tkk=ka(tk)
            for bar in sy['bars']:
                toks=[]
                for x in bar:
                    if x[0]=='r': toks.append('r'+x[1]); continue
                    st,al,octv,t=x; true=al-ssk[st]+tkk[st]
                    acc='n' if (true==0 and tkk[st]!=0) else ('' if true==tkk[st] else ACC[true])
                    if true==tkk[st]: acc=''
                    toks.append(f"{st}{acc}{octv}{t}")
                bars.append(' '.join(toks))
        print(no,'|',' | '.join(bars))

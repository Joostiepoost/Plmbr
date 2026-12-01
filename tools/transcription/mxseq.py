import sys, xml.etree.ElementTree as ET
f=sys.argv[1]; maxm=int(sys.argv[2]) if len(sys.argv)>2 else 40
r=ET.parse(f).getroot()
for p in r.findall('part'):
    seq=[]
    for mi,m in enumerate(p.findall('measure')):
        if mi>=maxm: break
        bits=[]
        for e in m:
            if e.tag=='attributes':
                k=e.findtext('key/fifths'); t=e.findtext('time/beats'); c=e.findtext('clef/sign')
                if k is not None: bits.append(f"[K{k}]")
                if t: bits.append(f"[T{t}/{e.findtext('time/beat-type')}]")
                if c: bits.append(f"[{c}]")
            if e.tag=='print' and (e.get('new-system')=='yes' or e.get('new-page')=='yes'): bits.append('¶')
            if e.tag=='note':
                ch='+' if e.find('chord') is not None else ''
                if e.find('rest') is not None: bits.append('r'+e.findtext('type','?')[:1]); continue
                pt=e.find('pitch')
                if pt is None: continue
                a=pt.findtext('alter') or ''
                acc={'1':'#','-1':'b','2':'##','-2':'bb','':''}.get(a,a)
                dot='.' if e.find('dot') is not None else ''
                bits.append(ch+pt.findtext('step')+acc+pt.findtext('octave')+e.findtext('type','?')[:1]+dot)
        seq.append(' '.join(bits) if bits else '-')
    print(p.get('id'),' | '.join(seq))

import sys, xml.etree.ElementTree as ET, collections
for f in sys.argv[1:]:
    t=ET.parse(f); r=t.getroot()
    sw=[e.text for e in r.iter('software')]
    parts=r.findall('part'); pl=r.findall('.//score-part')
    meas=[len(p.findall('measure')) for p in parts]
    notes=sum(1 for p in parts for n in p.iter('note') if n.find('rest') is None)
    rests=sum(1 for p in parts for n in p.iter('note') if n.find('rest') is not None)
    keys=collections.Counter(k.findtext('fifths') for k in r.iter('key'))
    times=collections.Counter(f"{t.findtext('beats')}/{t.findtext('beat-type')}" for t in r.iter('time'))
    clefs=collections.Counter(c.findtext('sign')+c.findtext('line','') for c in r.iter('clef'))
    words=[w.text for w in r.iter('words') if w.text][:12]
    staves=[e.text for e in r.iter('staves')]
    newpages=sum(1 for p in parts[:1] for pr in p.iter('print') if pr.get('new-system')=='yes' or pr.get('new-page')=='yes')
    voices=collections.Counter(v.text for v in r.iter('voice'))
    print(f"== {f}\n software={sw} parts={[ (sp.findtext('part-name')) for sp in pl]} staves={staves[:2]} measures={meas} notes={notes} rests={rests}\n keys={dict(keys)} times={dict(times)} clefs={dict(clefs)} systems={newpages} voices={dict(voices)}\n words={words}")

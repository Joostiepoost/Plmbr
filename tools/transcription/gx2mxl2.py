"""Compact Geeurickx transcription -> one MusicXML file per exercise, plus index.json and checks.

Line format:  no|page|fifths|mode|time|task|clef|notes
Notes: bars separated by "|". Token = [(]PITCH DUR[.][~][,|,?][)]  or  r DUR  (rest).
PITCH = step + optional #, b, ##, bb or n (explicit natural) + octave. No accidental = follow the key signature.
"(" / ")" open/close a phrase slur, "~" ties to the next note, "," = breath mark after the note, ",?" = optional "(,)".
"""
import sys, re, json, os
from xml.sax.saxutils import escape

DIV = 4
DUR = {'w': 16, 'h': 8, 'q': 4, 'e': 2}
TYPE = {'w': 'whole', 'h': 'half', 'q': 'quarter', 'e': 'eighth'}
ORDER = "FCGDAEB"
TIMES = {'cut': (2, 2, 'cut'), 'common': (4, 4, 'common')}
ACC = {1: 'sharp', -1: 'flat', 0: 'natural', 2: 'double-sharp', -2: 'flat-flat'}
CLEF = {'G': ('G', 2), 'F': ('F', 4)}
TOK = re.compile(r'(\(?)(?:([A-G])(##|bb|#|b|n)?(\d)|r)([whqe])(\.?)(~?)(,\??)?(\)?)')


def key_alters(fifths):
    a = {s: 0 for s in "CDEFGAB"}
    seq = ORDER if fifths > 0 else ORDER[::-1]
    for i in range(abs(fifths)):
        a[seq[i]] = 1 if fifths > 0 else -1
    return a


def parse_time(t):
    if t in TIMES:
        return TIMES[t]
    b, bt = t.split('/')
    return int(b), int(bt), None


def parse_token(t):
    m = TOK.fullmatch(t)
    if not m:
        raise ValueError(f"bad token {t!r}")
    op, step, acc, octv, d, dot, tie, br, cl = m.groups()
    dur = DUR[d] * (3 if dot else 2) // 2
    alt = {'#': 1, 'b': -1, '##': 2, 'bb': -2, 'n': 0, None: None}[acc]
    return dict(rest=step is None, step=step, alter=alt, octave=int(octv) if octv else None, dur=dur,
                type=TYPE[d], dot=bool(dot), tie=bool(tie), breath=br, open=bool(op), close=bool(cl))


def build(no, page, fifths, mode, time, task, clef, body, src):
    fifths = int(fifths)
    beats, bt, sym = parse_time(time)
    bar_len = beats * 16 // bt
    bars = [[parse_token(x) for x in b.split()] for b in body.split('|')]
    ka = key_alters(fifths)
    errs, out, notes = [], [], []
    tied_in = False
    pickup = sum(n['dur'] for n in bars[0]) < bar_len
    for i, ns in enumerate(bars, 1):
        tot = sum(n['dur'] for n in ns)
        if tot != bar_len and not (i == 1 and pickup):
            errs.append(f"bar {i}: {tot}/{bar_len} divisions")
        num = i - 1 if pickup else i
        m = [f'<measure number="{num}"' + (' implicit="yes"' if (pickup and i == 1) else '') + '>']
        if i == 1:
            ts = f' symbol="{sym}"' if sym else ''
            cs, cl = CLEF[clef]
            m.append(f'<attributes><divisions>{DIV}</divisions><key><fifths>{fifths}</fifths><mode>{mode}</mode></key>'
                     f'<time{ts}><beats>{beats}</beats><beat-type>{bt}</beat-type></time>'
                     f'<clef><sign>{cs}</sign><line>{cl}</line></clef></attributes>')
        cur = {}
        for j, n in enumerate(ns):
            x = ['<note>']
            if n['rest']:
                x.append(f'<rest/><duration>{n["dur"]}</duration><voice>1</voice><type>{n["type"]}</type>' + ('<dot/>' if n['dot'] else '') + '</note>')
                m.append(''.join(x)); tied_in = False; continue
            s = n['step']
            here = cur.get((s, n['octave']), ka[s])
            alt = here if n['alter'] is None else n['alter']
            show = None
            if alt != here and not (tied_in and j == 0):
                show = ACC[alt]
            cur[(s, n['octave'])] = alt
            x.append(f'<pitch><step>{s}</step>' + (f'<alter>{alt}</alter>' if alt else '') + f'<octave>{n["octave"]}</octave></pitch>')
            x.append(f'<duration>{n["dur"]}</duration>')
            if tied_in: x.append('<tie type="stop"/>')
            if n['tie']: x.append('<tie type="start"/>')
            x.append(f'<voice>1</voice><type>{n["type"]}</type>' + ('<dot/>' if n['dot'] else ''))
            if show: x.append(f'<accidental>{show}</accidental>')
            no_ = []
            if tied_in: no_.append('<tied type="stop"/>')
            if n['tie']: no_.append('<tied type="start"/>')
            if n['open']: no_.append('<slur type="start" number="1" placement="above"/>')
            if n['close']: no_.append('<slur type="stop" number="1"/>')
            if n['breath']: no_.append('<articulations><breath-mark>comma</breath-mark></articulations>')
            if no_: x.append('<notations>' + ''.join(no_) + '</notations>')
            x.append('</note>')
            m.append(''.join(x))
            notes.append(dict(bar=i, step=s, alter=alt, octave=n['octave'], dur=n['dur'], breath=n['breath']))
            tied_in = n['tie']
        if i == len(bars):
            m.append('<barline location="right"><bar-style>light-heavy</bar-style></barline>')
        m.append('</measure>')
        out.append(''.join(m))
    part = {'bass': 'Bas', 'soprano': 'Sopraan'}[task]
    xml = ('<?xml version="1.0" encoding="UTF-8"?>\n'
           '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n'
           f'<score-partwise version="4.0"><work><work-number>{no}</work-number><work-title>Geeurickx {no}</work-title></work>'
           f'<identification><creator type="composer">E. Geeurickx</creator><source>{escape(src)}, p. {page}, oef. {no}</source>'
           '<encoding><software>plmmr gx2mxl2</software></encoding>'
           f'<miscellaneous><miscellaneous-field name="task">{task}</miscellaneous-field></miscellaneous></identification>'
           f'<part-list><score-part id="P1"><part-name>{part}</part-name></score-part></part-list><part id="P1">'
           + ''.join(out) + '</part></score-partwise>\n')
    optional = [k + 1 for k, n in enumerate(notes) if n['breath'] == ',?']
    meta = dict(no=int(no), page=page, pickup=pickup, key=fifths, mode=mode, time=time, task=task, clef=clef, bars=len(bars),
                notes=len(notes), breaths=sum(1 for n in notes if n['breath']), optionalBreathNotes=optional)
    return xml, errs, meta


if __name__ == '__main__':
    data, outdir = sys.argv[1], sys.argv[2]
    os.makedirs(outdir, exist_ok=True)
    idx = []
    for line in open(data):
        if not line.strip() or line.startswith('#'):
            continue
        f = line.rstrip('\n').split('|', 7)
        xml, errs, meta = build(*f, src="Geeurickx, Functionele Harmonie I")
        open(os.path.join(outdir, f"G{int(f[0]):03d}.musicxml"), 'w').write(xml)
        idx.append(meta)
        print(f[0], f[5], 'bars', meta['bars'], 'OK' if not errs else errs)
    json.dump(idx, open(os.path.join(outdir, 'index.json'), 'w'), indent=1)

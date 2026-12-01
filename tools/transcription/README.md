# Transcription tools (textbook exercises → MusicXML)

Helpers used to transcribe Geeurickx exercises from page scans. The transcriptions themselves are **not** stored in this
repository: they are textbook content and live on the internal AP server (see `CLAUDE.md`, originality rule).

| Tool | What it does |
| --- | --- |
| `line.sh PAGE Y OUT [X0 X1 HALF_H]` | 400 dpi crop of one staff line from the book PDF (coordinates at 150 dpi) |
| `guides.py IN OUT F\|G [parts]` | detects the five staff lines and overlays labelled pitch guides for proofreading |
| `heads.py IN F\|G` | small OMR helper: finds filled and hollow note heads and reports their pitch, with `?±x` when a head sits between positions |
| `gx2mxl2.py DATA OUTDIR` | compact text transcription → one MusicXML file per exercise + `index.json`; checks that every bar adds up |
| `render.py DIR` | renders every `.musicxml` in DIR to SVG with Verovio for a proof sheet |

Workflow per page: crop → `heads.py` + read the `guides.py` overlay → write the compact line → `gx2mxl2.py` → proof
against the scan. Where the user's older Soundslice OMR exports exist, they are diffed note by note against the result.

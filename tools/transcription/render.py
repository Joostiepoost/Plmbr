import sys, verovio, glob, os
tk=verovio.toolkit(); tk.setOptions({"pageWidth":2100,"adjustPageHeight":True,"scale":45,"breaks":"none","header":"none","footer":"none"})
for f in sorted(glob.glob(sys.argv[1]+'/*.musicxml')):
    tk.loadFile(f); svg=tk.renderToSVG(1)
    open(f.replace('.musicxml','.svg'),'w').write(svg)

#!/bin/bash
# line.sh PDFPAGE Y150 OUT [X0 X1 HALF_H] -> 400dpi crop of one staff line (coords at 150dpi)
p=$1; y=$2; out=$3; x0=${4:-150}; x1=${5:-1135}; hh=${6:-60}
s=2.6667
X=$(python3 -c "print(int($x0*$s))"); W=$(python3 -c "print(int(($x1-$x0)*$s))")
Y=$(python3 -c "print(int(($y-$hh)*$s))"); H=$(python3 -c "print(int(2*$hh*$s))")
pdftoppm -f $p -l $p -r 400 -gray -x $X -y $Y -W $W -H $H -png /home/claude/src/geurickx/g.pdf /tmp/l_$$ && mv /tmp/l_$$-*.png $out

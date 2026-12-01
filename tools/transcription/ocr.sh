#!/bin/bash
# usage: ocr.sh pdf outdir lang
pdf="$1"; out="$2"; lang="$3"
mkdir -p "$out/img" "$out/txt"
n=$(pdfinfo "$pdf" | awk '/^Pages:/{print $2}')
for i in $(seq 1 $n); do
  p=$(printf "%03d" $i)
  [ -f "$out/txt/$p.txt" ] && continue
  pdftoppm -r 150 -gray -f $i -l $i -png "$pdf" "$out/img/p$p" 
  f=$(ls "$out"/img/p$p*.png | head -1); mv "$f" "$out/img/$p.png"
  tesseract "$out/img/$p.png" "$out/txt/$p" -l $lang >/dev/null 2>&1
done
echo DONE > "$out/DONE"

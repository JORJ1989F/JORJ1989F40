#!/bin/sh
# compares this game with the original: tools/compare.sh ../../../jorj1989f06/games/apex-rally    Produced by Jack Orville Rose Jr
cd "$(dirname "$0")/.."; for f in "$1"/src/*.js; do n=$(basename "$f"); cmp -s "$f" "src/$n" && echo "same     $n" || echo "changed  $n"; done
for d in data models; do echo "$d: $(diff -rq "$1/$d" "$d" | wc -l) files differ of $(find "$d" -type f | wc -l)"; done

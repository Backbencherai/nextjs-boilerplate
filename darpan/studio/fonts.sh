#!/bin/bash
# only the letters that are needed. fonts.sh FOLDER_WITH_THE_FULL_FONTS (all SIL Open Font License)
T=$1; O=$(dirname "$0")/../public/fonts; L="U+0020-007E,U+00A0,U+00A9,U+00B7,U+00C0-00FF,U+0131,U+0152,U+0153,U+2009,U+2013,U+2018,U+2019,U+201C,U+201D,U+2022,U+2026,U+2192"
S="${PYFT:-pyftsubset}"
"$S" $T/rosarivo.woff2 --unicodes=$L --layout-features='*' --flavor=woff2 --output-file=$O/serif.woff2
"$S" $T/rosarivoi.woff2 --unicodes=$L --layout-features='*' --flavor=woff2 --output-file=$O/italic.woff2
"$S" $T/hanken.woff2 --unicodes=$L --layout-features='kern,liga,tnum,locl,mark,ccmp' --flavor=woff2 --output-file=$O/sans.woff2
"$S" $T/aurore.woff2 --unicodes=$L --flavor=woff2 --output-file=$O/hand.woff2
"$S" $T/tiros.woff2 --text="दर्पण आदर्श देवांशी" --layout-features='*' --flavor=woff2 --output-file=$O/deva.woff2
ls -la $O | awk '{print $5,$9}'

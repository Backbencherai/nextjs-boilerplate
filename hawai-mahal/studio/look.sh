#!/bin/bash
# s.sh name.jpg WxH "query" "query" ... : pictures of the building window, side by side
cd /tmp/claude-0/s/583698761883/scratchpad/hm; o=/tmp/claude-0/s/583698761883/scratchpad/hm/$1; s=$2; shift 2
timeout 170 node shot.mjs $o $s "$@"; m8/venv/bin/python join.py $o $# 2>/dev/null || /tmp/claude-0/s/583698761883/scratchpad/m8/venv/bin/python join.py $o $#

#!/bin/bash
# try.sh "<players>" "<args 1>" "<args 2>" … : every player at every setting, 8 at once.
cd "$(dirname "$0")"; who=$1; shift
one() { timeout 100 node players.mjs $1 --cap 8 $2 | sed "s/^/[$2] /"; }; export -f one
for a in "$@"; do for w in $who; do printf '%s\0%s\0' "$w" "$a"; done; done | xargs -0 -n 2 -P 8 bash -c 'one "$0" "$1"' | sort

#!/bin/sh
# scan.sh '<json: path -> values>' : scan.mjs over 8 processes.
cd "$(dirname "$0")"; seq 0 7 | xargs -P8 -I{} timeout 55 node scan.mjs {} 8 "$1" | sort

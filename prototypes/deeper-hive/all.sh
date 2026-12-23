#!/bin/sh
# Every scripted player, each in its own process, at most 6 at once. Extra arguments go to each (--T path=value).
cd "$(dirname "$0")"
node -e "import('./players.mjs').then((m)=>console.log(m.NAMES.join('\\n')))" | xargs -P 6 -I{} timeout 100 node players.mjs {} "$@" | sort

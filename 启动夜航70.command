#!/bin/zsh
set -eu
cd "${0:A:h}"
GAME="$PWD/game/NightFlight70.html"
if [[ -d "/Applications/Google Chrome.app" ]]; then
  /usr/bin/open -a "Google Chrome" "$GAME"
else
  /usr/bin/open "$GAME"
fi

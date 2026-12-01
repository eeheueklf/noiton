#!/usr/bin/env bash
# usage: measure.sh <before|after>
set -e
PHASE=$1
URL=http://localhost:3100
cd /c/Users/ha000/orca/workspaces/noiton/spookfish
mkdir -p docs/perf/$PHASE
for w in 1 2 3; do curl -s -o /dev/null -w "warmup ttfb=%{time_starttransfer}\n" $URL; done
for i in 1 2 3 4 5; do
  npx -y lighthouse@13.6.0 $URL --output=json --output=html --output-path=./docs/perf/$PHASE/mobile-$i --quiet --chrome-flags="--headless"
  npx -y lighthouse@13.6.0 $URL --preset=desktop --output=json --output=html --output-path=./docs/perf/$PHASE/desktop-$i --quiet --chrome-flags="--headless"
  echo "run $i done"
done

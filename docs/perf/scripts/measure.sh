#!/usr/bin/env bash
# usage: measure.sh <phase> [url]  (url 기본값 http://localhost:3100)
# 실패해서 리포트가 생성되지 않은 실행만 최대 2회 재시도 (측정값을 버리지 않음)
set -e
PHASE=$1
URL=${2:-http://localhost:3100}
cd /c/Users/ha000/orca/workspaces/noiton/spookfish
mkdir -p docs/perf/$PHASE
for w in 1 2 3; do curl -s -o /dev/null -w "warmup ttfb=%{time_starttransfer}\n" $URL; done
lh() { # $1=out path, rest=extra args
  local out=$1; shift
  for attempt in 1 2 3; do
    if npx -y lighthouse@13.6.0 $URL "$@" --output=json --output=html --output-path="$out" --quiet --chrome-flags="--headless" && [ -f "$out.report.json" ]; then return 0; fi
    echo "RETRY $out (attempt $attempt failed)"
  done
  return 1
}
for i in 1 2 3 4 5; do
  lh ./docs/perf/$PHASE/mobile-$i
  lh ./docs/perf/$PHASE/desktop-$i --preset=desktop
  echo "run $i done"
done

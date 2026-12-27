#!/bin/zsh
set -eu
umask 077
cd "$(dirname "$0")/.."
node tests/exchange.cjs --windows
LD_CHECK_EXCHANGE="$(cat tests/build/web-fixture.liudeng)" tests/build/RoomCheck.app/Contents/MacOS/Liudeng > tests/build/exchange-test.log 2> tests/build/window-check.png
grep '^OK ' tests/build/exchange-test.log
node tests/exchange.cjs receive --windows
node tests/exchange.cjs receive

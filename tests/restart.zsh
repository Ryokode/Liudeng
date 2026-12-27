#!/bin/zsh
set -eu
umask 077
cd "$(dirname "$0")/.."
export LD_RESTART_ID="$(uuidgen)"
LD_RESTART_MODE=write tests/build/RoomCheck.app/Contents/MacOS/Liudeng
LD_RESTART_MODE=read tests/build/RoomCheck.app/Contents/MacOS/Liudeng

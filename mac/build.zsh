#!/bin/zsh
# Run from a Terminal with Apple Command Line Tools; nothing is installed.
set -eu
umask 077
if (( $# == 0 )); then set -- release; fi
cd "$(dirname "$0")/.."
python3 -B build.py --host mac
dest=out/留灯.app
flags=()
if [[ "$1" == "check" ]]; then
    dest=tests/build/RoomCheck.app
    flags=(-D LD_CHECK tests/MacCheck.swift)
fi
stage="$(mktemp -d "$TMPDIR/LiudengBuild.XXXXXXXX")"
trap 'command rm -rf -- "$stage"' EXIT
app="$stage/${dest:t}"
contents="$app/Contents"
mkdir -p "${dest:h}"
mkdir -p "$contents/MacOS" "$contents/Resources"
cp mac/Info.plist "$contents/Info.plist"
if [[ -e mac/Window.icns && mac/Window.icns -nt mac/Icon.swift ]]; then
    cp mac/Window.icns "$contents/Resources/"
else
    xcrun swiftc -module-cache-path "$TMPDIR/LiuDengSwiftCache" -parse-as-library mac/Icon.swift -o "$stage/icon"
    "$stage/icon" "$stage/Window.iconset"
    iconutil -c icns -o "$contents/Resources/Window.icns" "$stage/Window.iconset"
fi
if [[ "$1" == "check" ]]; then
    /usr/bin/plutil -replace CFBundleIdentifier -string local.liudeng.roomcheck "$contents/Info.plist"
    /usr/bin/plutil -replace CFBundleDisplayName -string RoomCheck "$contents/Info.plist"
fi
cp out/client/mac.html "$contents/Resources/Room.html"
grep -q 'data-host="mac"' "$contents/Resources/Room.html"
xcrun swiftc -O -target arm64-apple-macos13 -parse-as-library -module-cache-path "$TMPDIR/LiuDengSwiftCache" \
   mac/main.swift mac/Window.swift mac/ShelfFile.swift "$flags[@]" -o "$contents/MacOS/Liudeng"
codesign --force --sign - --entitlements mac/Privacy.entitlements --timestamp=none "$app"
codesign --verify --strict --verbose=2 "$app"
if [[ "$1" != "check" ]]; then
    ditto -c -k --norsrc --noextattr --keepParent "$app" "out/留灯-Mac.zip"
fi
ditto --norsrc --noextattr "$app" "$dest"
codesign --verify --verbose=2 "$dest"
echo "$dest"

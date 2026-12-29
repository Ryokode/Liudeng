#!/bin/zsh
# Run from a Terminal with Apple Command Line Tools; nothing is installed.
set -eu
umask 077
if (( $# == 0 )); then set -- release; fi
if (( $# != 1 )) || [[ "$1" != (check|review|release) ]]; then
    echo "Usage: zsh mac/build.zsh [check|review|release]" >&2
    exit 2
fi
cd "$(dirname "$0")/.."
python3 -B build.py --host mac
dest=out/留灯.app
archive=out/留灯-Mac.zip
flags=()
if [[ "$1" == "check" ]]; then
    dest=tests/build/RoomCheck.app
    flags=(-D LD_CHECK tests/MacCheck.swift tests/CloudCheck.swift)
elif [[ "$1" == "review" ]]; then
    dest=out/留灯四季测试版.app
    archive=out/留灯四季测试版-Mac.zip
    flags=(-D LD_REVIEW)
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
elif [[ "$1" == "review" ]]; then
    /usr/bin/plutil -replace CFBundleIdentifier -string local.liudeng.review.seasons "$contents/Info.plist"
    /usr/bin/plutil -replace CFBundleDisplayName -string 留灯四季测试版 "$contents/Info.plist"
    /usr/bin/plutil -replace CFBundleName -string 留灯四季测试版 "$contents/Info.plist"
fi
cp out/client/mac.html "$contents/Resources/Room.html"
grep -q 'data-host="mac"' "$contents/Resources/Room.html"
xcrun swiftc -O -target arm64-apple-macos13 -parse-as-library -module-cache-path "$TMPDIR/LiuDengSwiftCache" \
   mac/main.swift mac/Window.swift mac/ShelfFile.swift mac/WebDAV.swift mac/Passphrases.swift "$flags[@]" -o "$contents/MacOS/Liudeng"
codesign --force --sign - --entitlements mac/Privacy.entitlements --timestamp=none "$app"
codesign --verify --strict --verbose=2 "$app"
if [[ "$1" != "check" ]]; then
    # Mark UTF-8 filenames explicitly for readers that would decode them as CP437.
    python3 -B - "$app" "$stage/app.zip" <<'PY'
from pathlib import Path
import sys, zipfile
app, archive = map(Path, sys.argv[1:])
with zipfile.ZipFile(archive, 'w', compression=zipfile.ZIP_DEFLATED) as bundle:
    for file in sorted(app.rglob('*')):
        if file.is_symlink():
            raise ValueError('Unexpected symbolic link in app bundle')
        if file.is_file():
            bundle.write(file, file.relative_to(app.parent))
with zipfile.ZipFile(archive) as bundle:
    binary = bundle.getinfo(app.name + '/Contents/MacOS/Liudeng')
    if bundle.testzip() or not (binary.external_attr >> 16) & 0o111:
        raise ValueError('Invalid Mac archive')
PY
    ditto -x -k "$stage/app.zip" "$stage/extracted"
    codesign --verify --strict "$stage/extracted/${dest:t}"
    cp "$stage/app.zip" "$archive"
fi
ditto --norsrc --noextattr "$app" "$dest"
codesign --verify --verbose=2 "$dest"
echo "$dest"

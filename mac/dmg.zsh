#!/bin/zsh
# Build a local test image from the signed ZIP, which excludes Finder metadata.
set -eu
umask 077
cd "$(dirname "$0")/.."
stage="$(mktemp -d "$TMPDIR/LiudengImage.XXXXXXXX")"
dir="$stage/volume"
mkdir -p "$dir"
ditto -x -k "out/留灯-Mac.zip" "$dir"
codesign --verify --strict "$dir/留灯.app"
ln -s /Applications "$dir/Applications"
cat > "$dir/先读我.txt" <<'TXT'
留灯 1.1 · Apple 芯片 Mac 本地测试版

将留灯拖入应用程序文件夹，或拷贝到自己的文件夹后打开。不要在磁盘映像内保存内容。
这个版本只做了本机临时签名，未经过 Apple 公证。如果系统不允许打开，可以改用独立 HTML 版，无需关闭系统安全保护。
首次收藏请设独立的长口令，确认收藏后才会在本机加密保存。未收藏的文字默认退出后消失。可单独启用加密草稿。仅在启用「问 API」并确认发送后才向指定服务发出请求。
更新前，请先在「收藏夹」导出 .liudeng 加密备份，确认文件和口令可用。应用不会自动同步或上传它们。
TXT
hdiutil create -quiet -fs HFS+ -format UDZO -volname "留灯 1.1" -srcfolder "$dir" "$stage/Liudeng.dmg"
hdiutil verify -quiet "$stage/Liudeng.dmg"
cp "$stage/Liudeng.dmg" "out/Liudeng-Mac-arm64.dmg"
echo "out/Liudeng-Mac-arm64.dmg"

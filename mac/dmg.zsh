#!/bin/zsh
# Build a local test image from the signed ZIP, which excludes Finder metadata.
set -eu
umask 077
cd "$(dirname "$0")/.."
stage="$(mktemp -d "$TMPDIR/LiudengImage.XXXXXXXX")"
trap 'command rm -rf -- "$stage"' EXIT
dir="$stage/volume"
mkdir -p "$dir"
ditto -x -k "out/留灯-Mac.zip" "$dir"
codesign --verify --strict "$dir/留灯.app"
ln -s /Applications "$dir/Applications"
cat > "$dir/先读我.txt" <<'TXT'
Liudeng 1.3.0 · Apple silicon

Copy the app to Applications before opening it. This test build is ad hoc signed and has not been notarized. Keep macOS security settings enabled.
The app starts in Chinese. Choose 语言 · English in Settings to switch. Export saved entries before upgrading. Encrypted drafts are separate. Online chat sends your messages to the selected provider and may incur charges.
WebDAV sync and auto-sync are off by default. Auto-sync stores an encrypted connection locally and resumes after Saved unlocks. Mac Keychain storage is optional for each passphrase. Keep a separate copy.
Back up Saved before updating. Time letters use your local date. An older version can reveal sealed text after unlock.

留灯 1.3.0 · Apple 芯片 Mac 本地测试版

时光信按本机日期开放。旧版解锁收藏夹后可能提前显示信件正文。
将留灯拖入应用程序文件夹，或拷贝到自己的文件夹后打开。不要在磁盘映像内保存内容。
这个版本只做了本机临时签名，未经过 Apple 公证。请保持系统安全保护开启。
首次收藏请设独立的长口令，确认收藏后才会在本机加密保存。未收藏的文字默认退出后消失。可单独启用加密草稿。启用联网模型后，提交消息会发送给外部服务，可能收费。
更新前，请先在「收藏夹」导出 .liudeng 加密备份，确认文件和口令可用。云同步和自动同步默认关闭。自动同步会在本机加密保存连接，解锁收藏夹后恢复。各类口令可单独选择存入本机钥匙串，请另留一份。
TXT
hdiutil create -quiet -fs HFS+ -format UDZO -volname "留灯 1.3.0" -srcfolder "$dir" "$stage/Liudeng.dmg"
hdiutil verify -quiet "$stage/Liudeng.dmg"
cp "$stage/Liudeng.dmg" "out/Liudeng-Mac-arm64.dmg"
echo "out/Liudeng-Mac-arm64.dmg"

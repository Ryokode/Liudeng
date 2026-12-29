"""Prepare a local source archive without relying on the contents of a working tree."""
from pathlib import Path
import re, json
import zipfile

ROOT = Path(__file__).resolve().parents[1]
FILES = {
    "": ".gitattributes .gitignore AGENTS.md dev.py README.md README.zh-CN.md CHANGELOG.md SECURITY.md GUIDE.md 使用说明.md build.py",
    ".github/ISSUE_TEMPLATE": "bug_report.md",
    "docs": "ARCHITECTURE.md BUILD.md PRIVACY.md RELEASE.md SYNC.md TESTING.md WORKFLOW.md 测试记录.md",
    "docs/images": ("night.png dawn.png snow.png dusk.png summer.png city.png settings.png "
                    "en-night.png en-dawn.png en-snow.png en-dusk.png en-summer.png en-city.png en-settings.png "
                    "phone.png calendar.png phone-settings.png en-phone.png en-calendar.png en-phone-settings.png"),
    "scripts": "source.py",
    "src": "modules.json en.json base.css styles/design.css styles/mood.css styles/settings.css styles/window.css index.html room.py views.py seasons.py interior.py",
    "ios": "Room.m build.py",
    "android": "AndroidManifest.xml RoomActivity.java WebDAV.java build.py",
    "android/res/drawable": "lamp.xml",
    "android/res/values": "themes.xml",
    "mac": "Icon.swift Info.plist Privacy.entitlements ShelfFile.swift WebDAV.swift Passphrases.swift Window.swift build.zsh dmg.zsh main.swift",
    "win": "README.txt build.py",
    "win/launcher": "go.mod main_windows.go path.go path_test.go",
    "tests": ("FileCheck.swift MacCheck.swift CloudCheck.swift ios.cjs ambience.cjs android.cjs architecture.cjs appearance.cjs scroll.cjs seasons.cjs mood.cjs language.cjs backup.cjs browser.cjs exchange.cjs exchange.zsh "
              "features.cjs gallery.cjs layout.cjs home.cjs interaction.cjs mailbox.cjs long.cjs practice.cjs replies.cjs rest.cjs restart.zsh "
              "options.cjs smoke.cjs storage.cjs sync.cjs cloud.cjs davfixture.cjs autosync.cjs keychain.cjs WebDAVCheck.java windows.cjs"),
}
for module in json.loads((ROOT/'src/modules.json').read_text(encoding='utf8')):
    if not re.fullmatch(r'[a-z_/]+[.]js',module):
        raise ValueError('Invalid module path')
    FILES['src']+=' '+module
# A small preflight, not a substitute for human review of code or screenshots.
MARKERS = (
    rb"-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----",
    rb"\bgh[pousr]_[0-9A-Za-z]{28,}",
    rb"\bgithub_pat_[0-9A-Za-z_]{40,}",
    rb"\bsk-[a-zA-Z0-9_-]{28,}",
    rb"\bAKIA[0-9A-Z]{16}\b",
    rb"/Users/[a-zA-Z0-9._-]+/",
    rb"/(?:private/)?var/folders/[A-Za-z0-9]{2}/",
    rb"[a-zA-Z]:\\Users\\[A-Za-z0-9._-]+\\",
)
STAMP = (2026, 12, 29, 0, 0, 0)

def preflight():
    files={}
    for directory,names in FILES.items():
        for name in names.split():
            file=ROOT/directory/name
            rel=file.relative_to(ROOT).as_posix()
            if file.is_symlink() or file.resolve()!=file or not file.is_file():
                raise ValueError("Missing source file or unexpected link: "+rel)
            content=file.read_bytes()
            if file.suffix==".png":
                if not content.startswith(b"\x89PNG\r\n\x1a\n"):
                    raise ValueError("Not a PNG: "+rel)
                # Documentation images must come from the blank-state UI test.
                if any(field in content for field in (b"eXIf",b"tEXt",b"iTXt",b"zTXt")):
                    raise ValueError("Review image metadata: "+rel)
            else:
                content.decode("utf-8")
                if any(re.search(pattern,content) for pattern in MARKERS):
                    raise ValueError("Review possible private material in "+rel)
            files[rel]=content
    allowed={ROOT/k for k in files}
    links=0
    for rel,content in files.items():
        if not rel.endswith('.md'): continue
        for target in re.findall(r"\[[^]]*\]\(([^)]+)\)",content.decode()):
            if target.startswith(("https://","#")): continue
            if ((ROOT/rel).parent/target.split('#')[0]).resolve() not in allowed:
                raise ValueError("Missing link from "+rel+" to "+target)
            links+=1
    print("Local documentation links checked:",links)
    return files

def main():
    files=preflight()
    out=ROOT/'out'
    out.mkdir(exist_ok=True)
    archive=out/'Liudeng-Source-v1.3.0.zip'
    with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED) as z:
        for filename,content in sorted(files.items()):
            info=zipfile.ZipInfo('Liudeng/'+filename,STAMP)
            info.create_system=3
            info.external_attr=(0o100755 if filename.endswith('.zsh') else 0o100644)<<16
            z.writestr(info,content,compress_type=zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(archive) as z:
        if z.testzip() or len(z.infolist())!=len(files):
            raise ValueError("Archive check failed")
        for filename,content in files.items():
            if z.read('Liudeng/'+filename)!=content: raise ValueError(filename)
    print(archive.name,len(files),"selected files")

if __name__=='__main__':
    main()

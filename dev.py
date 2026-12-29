"""Build a local workspace with the Python standard library. Never publish."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--check', action='store_true', help='Report tool availability without building')
parser.add_argument('--android', action='store_true', help='Also build a separate development APK')
parser.add_argument('--test', action='store_true', help='Run isolated browser tests (Node and Chromium required)')
parser.add_argument('--isolated', action='store_true', help='Check an allowlisted copy in a temporary workspace')
args = parser.parse_args()

if args.check:
    print('Python', sys.version.split()[0])
    for tool in ['git', 'node', 'go', 'javac', 'keytool', 'xcrun']:
        print(tool, shutil.which(tool) or 'not found (optional)')
    print('Android SDK override:', os.environ.get('ANDROID_HOME') or 'auto-detect')
    print('Chromium override:', os.environ.get('LIUDENG_CHROMIUM') or 'auto-detect')
    sys.exit(0)

if args.isolated:
    if args.android:
        parser.error('Use --android separately in a development worktree')
    from scripts.source import preflight
    # Keep the existing build and test commands. Pass only tools and OS basics.
    with tempfile.TemporaryDirectory(prefix='liudeng-check-') as tmp:
        tree = Path(tmp) / 'source'
        for rel, data in preflight().items():
            target = tree / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
        names = ('PATH', 'SystemRoot', 'WINDIR', 'COMSPEC', 'PATHEXT', 'ProgramFiles',
                 'ProgramFiles(x86)', 'LANG', 'LC_ALL', 'LIUDENG_CHROMIUM')
        env = {name: os.environ[name] for name in names if name in os.environ}
        env.update(dict.fromkeys(('HOME', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA',
                                  'TMPDIR', 'TMP', 'TEMP'), tmp))
        command = [sys.executable, '-B', 'dev.py']
        if args.test:
            command.append('--test')
        subprocess.run(command, cwd=tree, env=env, check=True)
        if not args.test:
            subprocess.run(['node', 'tests/language.cjs'], cwd=tree, env=env, check=True)
    sys.exit(0)

def run(*command):
    subprocess.run(command, cwd=root, check=True)

run(sys.executable, '-B', 'build.py', '--host', 'windows')
if args.android:
    run(sys.executable, '-B', 'android/build.py', '--dev')
if shutil.which('node'):
    run('node', 'tests/replies.cjs')
    run('node', 'tests/architecture.cjs')
    run('node', 'tests/sync.cjs')
elif args.test:
    sys.exit('Install Node.js to run browser tests')
else:
    print('Node.js not found. Skipping optional reply tests.')
if args.test:
    # Only the shared page and a simulated host. No SDK or signing material.
    run(sys.executable, '-B', 'build.py', '--host', 'android')
    run(sys.executable, '-B', 'build.py', '--host', 'mac')
    for suite in ['smoke', 'features', 'home', 'options', 'language', 'layout', 'appearance', 'scroll',
                  'interaction', 'practice', 'mailbox', 'mood', 'backup', 'storage', 'cloud', 'autosync', 'keychain', 'windows', 'ambience', 'seasons', 'rest']:
        run('node', 'tests/'+suite+'.cjs')
    run('node', 'tests/long.cjs', '--check')
print('Client resources built. See docs/BUILD.md to package Windows, Android or Mac.')

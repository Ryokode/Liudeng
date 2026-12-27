"""Build a local workspace with the Python standard library. Never publish."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--check', action='store_true', help='Report tool availability without building')
parser.add_argument('--android', action='store_true', help='Also build a separate development APK')
parser.add_argument('--test', action='store_true', help='Run isolated browser tests (Node and Chromium required)')
args = parser.parse_args()

if args.check:
    print('Python', sys.version.split()[0])
    for tool in ['git', 'node', 'go', 'javac', 'keytool', 'xcrun']:
        print(tool, shutil.which(tool) or 'not found (optional)')
    print('Android SDK override:', os.environ.get('ANDROID_HOME') or 'auto-detect')
    print('Chromium override:', os.environ.get('LIUDENG_CHROMIUM') or 'auto-detect')
    sys.exit(0)

def run(*command):
    subprocess.run(command, cwd=root, check=True)

run(sys.executable, '-B', 'build.py', '--host', 'windows')
if args.android:
    run(sys.executable, '-B', 'android/build.py', '--dev')
if shutil.which('node'):
    run('node', 'tests/replies.cjs')
    run('node', 'tests/architecture.cjs')
elif args.test:
    sys.exit('Install Node.js to run browser tests')
else:
    print('Node.js not found. Skipping optional reply tests.')
if args.test:
    for suite in ['smoke', 'features', 'options', 'language', 'appearance', 'scroll', 'mood', 'backup', 'windows']:
        run('node', 'tests/'+suite+'.cjs')
print('Client resources built. See docs/BUILD.md to package Windows, Android or Mac.')

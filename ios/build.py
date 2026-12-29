"""Create an unsigned iOS archive. Requires Xcode unless --experimental-clt is given."""
from pathlib import Path
from collections import defaultdict
import argparse
import os
import plistlib
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'out'
VERSION = '1.3.0'
SOURCE = ROOT / 'ios/Room.m'
TARGET = 'arm64-apple-ios16.0'
FLAGS = ['-fobjc-arc', '-fblocks', '-Oz', '-fno-modules']
LINK = ['-framework', 'Foundation', '-framework', 'WebKit', '-framework', 'UIKit']


def run(*args):
    subprocess.run(args, cwd=ROOT, check=True)


def output(*args):
    return subprocess.check_output(args, cwd=ROOT, text=True).strip()


def clt_preview(work, binary):
    """Experimental local cross-build. Do not distribute any Apple headers or libraries."""
    sdk = Path(output('xcrun', '--sdk', 'macosx', '--show-sdk-path'))
    # CoreImage indirectly includes this unused type on iOS. No GL calls are made.
    (work/'OpenGLES').mkdir()
    (work/'OpenGLES/EAGL.h').write_text('@class EAGLContext;\n')
    flags = [*FLAGS, '-isysroot', sdk, '-iframework',
             sdk/'System/iOSSupport/System/Library/Frameworks', '-I', work]
    probe = work/'imports'
    run('xcrun', 'clang', '-target', TARGET+'-macabi', *flags, SOURCE, *LINK, '-o', probe)
    # Use only public framework imports actually linked by the local toolchain.
    libraries = {'libobjc': '/usr/lib/libobjc.A.dylib', 'libSystem': '/usr/lib/libSystem.B.dylib'}
    for name in ['UIKit', 'Foundation', 'WebKit', 'CoreFoundation']:
        libraries[name] = f'/System/Library/Frameworks/{name}.framework/{name}'
    exports = defaultdict(set)
    for line in output('xcrun', 'nm', '-mu', probe).splitlines():
        match = re.search(r'external (\S+) \(from (\w+)\)$', line)
        if not match or match[2] not in libraries:
            raise ValueError('Unknown import: '+line)
        exports[match[2]].add(match[1])
    exports['libSystem'].add('dyld_stub_binder')
    interfaces = []
    for name, symbols in exports.items():
        interface = work/(name+'.tbd')
        interface.write_text('--- !tapi-tbd\ntbd-version: 4\ntargets: [ arm64-ios ]\n'
                             f"install-name: '{libraries[name]}'\nexports:\n"
                             '  - targets: [ arm64-ios ]\n    symbols: '+repr(sorted(symbols))+'\n...\n')
        interfaces.append(interface)
    obj = work/'Room.o'
    run('xcrun', 'clang', '-target', TARGET, *flags, '-Wno-incompatible-sysroot',
        '-c', SOURCE, '-o', obj)
    run('xcrun', 'ld', '-arch', 'arm64', '-platform_version', 'ios', '16.0', '16.0',
        '-no_adhoc_codesign', '-o', binary, obj, *interfaces)


def package(work, experimental):
    app = work/'Payload/Liudeng.app'
    app.mkdir(parents=True)
    binary = app/'Liudeng'
    if experimental:
        print('Experimental cross-build without the iPhoneOS SDK. Requires device validation.')
        clt_preview(work, binary)
    else:
        run('xcrun', '--sdk', 'iphoneos', 'clang', '-target', TARGET, *FLAGS,
            SOURCE, *LINK, '-Wl,-no_adhoc_codesign', '-o', binary)
    binary.chmod(0o755)
    build = output('xcrun', 'vtool', '-show-build', binary)
    if 'platform IOS\n' not in build or 'LC_CODE_SIGNATURE' in output('xcrun', 'otool', '-l', binary):
        raise ValueError('Expected an unsigned iOS executable')
    if 'iOSSupport' in output('xcrun', 'otool', '-L', binary):
        raise ValueError('Unexpected Mac dependency')
    run('xcrun', 'swiftc', '-parse-as-library', '-module-cache-path', work/'swift-cache',
        ROOT/'mac/Icon.swift', '-o', work/'render')
    run(work/'render', work/'icons', '--ios')
    for size, name in [(60,'Icon60@2x'), (90,'Icon60@3x'), (76,'Icon76@2x'), (83,'Icon83@2x')]:
        shutil.copyfile(work/f'icons/icon_{size}x{size}@2x.png', app/(name+'.png'))
    orientations = ['UIInterfaceOrientation'+x for x in ('Portrait','LandscapeLeft','LandscapeRight')]
    info = dict(CFBundleDevelopmentRegion='zh-Hans', CFBundleLocalizations=['zh-Hans','en'],
                CFBundleIdentifier='app.liudeng.room', CFBundleDisplayName='留灯',
                CFBundleName='Liudeng', CFBundleExecutable='Liudeng', CFBundlePackageType='APPL',
                CFBundleInfoDictionaryVersion='6.0', CFBundleShortVersionString=VERSION,
                CFBundleVersion='5', MinimumOSVersion='16.0', LSRequiresIPhoneOS=True,
                CFBundleSupportedPlatforms=['iPhoneOS'], UIDeviceFamily=[1,2],
                UIRequiredDeviceCapabilities=['arm64'], UILaunchScreen={},
                CFBundleIcons={'CFBundlePrimaryIcon':{'CFBundleIconFiles':['Icon60']}},
                UISupportedInterfaceOrientations=orientations,
                UIApplicationSceneManifest={'UIApplicationSupportsMultipleScenes':False,
                'UISceneConfigurations':{'UIWindowSceneSessionRoleApplication':[
                    {'UISceneConfigurationName':'Room','UISceneDelegateClassName':'RoomScene'}]}})
    info['CFBundleIcons~ipad']={'CFBundlePrimaryIcon':{'CFBundleIconFiles':['Icon76','Icon83']}}
    info['UISupportedInterfaceOrientations~ipad']=orientations+['UIInterfaceOrientationPortraitUpsideDown']
    (app/'Info.plist').write_bytes(plistlib.dumps(info))
    for locale, label in [('en', 'Liudeng'), ('zh-Hans', '留灯')]:
        folder = app/(locale+'.lproj')
        folder.mkdir()
        (folder/'InfoPlist.strings').write_text(f'"CFBundleDisplayName" = "{label}";\n', encoding='utf-8')
    shutil.copyfile(OUT/'client/ios.html',app/'Room.html')
    dest = OUT/f'Liudeng-iOS-v{VERSION}-no-sign.ipa'
    with zipfile.ZipFile(work/'app.ipa','w',zipfile.ZIP_DEFLATED) as z:
        for path in sorted(app.rglob("*")):
            if not path.is_file(): continue
            z.write(path,path.relative_to(work))
    with zipfile.ZipFile(work/'app.ipa') as z:
        if z.testzip() or not (z.getinfo('Payload/Liudeng.app/Liudeng').external_attr >> 16) & 0o111:
            raise ValueError('Broken archive')
    os.replace(work/'app.ipa',dest)
    print(dest.name)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--experimental-clt',action='store_true')
    options = parser.parse_args()
    run(sys.executable,'-B','build.py','--host','ios')
    with tempfile.TemporaryDirectory(dir=OUT) as temp:
        package(Path(temp), options.experimental_clt)

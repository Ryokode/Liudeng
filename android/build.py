"""Build with stock SDK tools. Private signing files stay outside the project."""
from pathlib import Path
import os, sys, subprocess, tempfile, zipfile, secrets, shutil

here = Path(__file__).resolve().parent
root = here.parent
dev = '--dev' in sys.argv
home = Path.home()
locations = [home/'Library/Android/LiudengSDK', home/'Library/Android/sdk',
             home/'Android/Sdk', Path(os.getenv('LOCALAPPDATA', home/'AppData/Local'))/'Android/Sdk']
override = os.getenv('ANDROID_HOME') or os.getenv('ANDROID_SDK_ROOT')
sdk = Path(override).expanduser().resolve() if override else next(
    (p for p in locations if (p/'platforms/android-35/android.jar').is_file()), locations[0])
tools = sdk/'build-tools/35.0.0'
jar = sdk/'platforms/android-35/android.jar'
dest = root/'out/Liudeng-Android-v1.1.0.apk'
if not jar.is_file() or not tools.is_dir():
    sys.exit('Set ANDROID_HOME and install platforms;android-35 and build-tools;35.0.0')
if not all(shutil.which(name) for name in ('javac','keytool','java')):
    sys.exit('Install a JDK and add its bin directory to PATH')
keys = Path(os.environ.get('LIUDENG_KEYS', Path.home()/'.liudeng-signing')).expanduser().resolve()
if dev:
    keys = (home/'.liudeng-dev-signing').resolve()
    dest = root/'out/Liudeng-Android-dev.apk'
if root == keys or root in keys.parents:
    sys.exit('Keep signing material outside the source tree')
store, password = keys/'release.p12', keys/'release.pass'

def run(*args):
    if os.name=='nt' and isinstance(args[0], Path):
        suffix = '.bat' if args[0].name in ('d8','apksigner') else '.exe'
        args = (args[0].with_suffix(suffix), *args[1:])
    subprocess.run([str(a) for a in args], check=True, cwd=here)

def sign(apk, signed):
    if not keys.exists():
        keys.mkdir(mode=0o700)
        with password.open('x') as f:
            f.write(secrets.token_hex(32)+'\n')
        run('keytool','-genkeypair','-keystore',store,'-storetype','PKCS12',
            '-storepass:file',password,'-keypass:file',password,'-alias','liudeng',
            '-keyalg','RSA','-keysize',3072,'-validity',12000,'-dname','CN=Liudeng')
    if not (store.is_file() and password.is_file()):
        sys.exit('Restore your original release.p12 and release.pass before signing')
    run(tools/'apksigner','sign','--ks',store,'--ks-pass','file:'+str(password),
        '--v4-signing-enabled','false','--out',signed,apk)
    run(tools/'apksigner','verify','--verbose','--print-certs',signed)
    run(tools/'zipalign','-c','4',signed)

os.umask(0o077)
run(sys.executable,'-B',root/'build.py')
with tempfile.TemporaryDirectory() as directory:
    tmp=Path(directory)
    for folder in ('assets','classes','dex'):
        (tmp/folder).mkdir()
    page=(root/'out/留灯.html').read_text(encoding='utf8').replace('data-host="browser"','data-host="android"',1)
    assert 'data-host="android"' in page
    (tmp/'assets/index.html').write_bytes(page.encode())
    manifest = here/'AndroidManifest.xml'
    if dev:
        xml = manifest.read_text(encoding='utf8').replace('android:name=".RoomActivity"', 'android:name="app.liudeng.room.RoomActivity"')
        xml = xml.replace('package="app.liudeng.room"', 'package="app.liudeng.room.dev"').replace('android:label="留灯"', 'android:label="留灯 Dev"')
        manifest = tmp/'AndroidManifest.xml'
        manifest.write_text(xml, encoding='utf8')
    run(tools/'aapt2','compile','--dir','res','-o',tmp/'res.zip')
    run(tools/'aapt2','link','-o',tmp/'base.apk','-I',jar,'--manifest',manifest,
        '-A',tmp/'assets',tmp/'res.zip')
    run('javac','-encoding','UTF-8','--release','11','-classpath',jar,'-d',tmp/'classes','RoomActivity.java')
    run(tools/'d8','--lib',jar,'--min-api','29','--output',tmp/'dex',*sorted((tmp/'classes').rglob('*.class')))
    with zipfile.ZipFile(tmp/'base.apk','a') as apk:
        apk.write(tmp/'dex/classes.dex','classes.dex')
    run(tools/'zipalign','4',tmp/'base.apk',tmp/'aligned.apk')
    sign(tmp/'aligned.apk',tmp/'signed.apk')
    shutil.copyfile(tmp/'signed.apk',dest)
    print(dest.name)

"""Build the static Windows folder, optionally with offline Go launchers."""
from pathlib import Path
import argparse, os, shutil, struct, subprocess, sys, tempfile, zipfile

root=Path(__file__).resolve().parent.parent
release=root/'out'
out=release/'Windows'
options=argparse.ArgumentParser()
options.add_argument('--exe', action='store_true',help='build amd64 and arm64 GUI launchers with the Go standard library')
args=options.parse_args()
subprocess.run([sys.executable,'-B',str(root/'build.py')],cwd=root,check=True)
out.mkdir(exist_ok=True,parents=True)
html=(release/'留灯.html').read_text(encoding='utf-8')
# Change markup only. The script must still match its content security hash.
head,script=html.split('<script>',1)
head=head.replace('data-host="browser"','data-host="windows"').replace('⌘','Ctrl')
assert 'data-host="windows"' in head
(out/'Liudeng.html').write_bytes((head+'<script>'+script).encode('utf-8'))
readme=(root/'win'/'README.txt').read_text(encoding='utf-8-sig')
(out/'README.txt').write_bytes(('\ufeff'+readme.replace('\n','\r\n')).encode())
(out/'Start.cmd').write_bytes((root/'win'/'Start.cmd').read_text(encoding='ascii').replace('\n','\r\n').encode('ascii'))

def package(label,files):
    path=release/('Liudeng-Windows'+label+'.zip')
    with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as bundle:
        for name,content in files.items():
            info=zipfile.ZipInfo('Liudeng/'+name,(2026,12,26,0,0,0))
            info.create_system=0
            info.external_attr=0x20
            bundle.writestr(info,content,compress_type=zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(path) as bundle:
        assert not bundle.testzip() and all(bundle.read('Liudeng/'+k)==v for k,v in files.items())
    print(path.name,path.stat().st_size)

common={name:(out/name).read_bytes() for name in ['Liudeng.html','README.txt']}
package('',{**common,'Start.cmd':(out/'Start.cmd').read_bytes()})
if args.exe:
    go=shutil.which('go')
    if not go:raise SystemExit('Go is needed for --exe. The HTML build is already complete.')
    environment={**os.environ,'GOTOOLCHAIN':'local','GOWORK':'off','GOPROXY':'off','CGO_ENABLED':'0'}
    folder=root/'win'/'launcher'
    goroot=Path(subprocess.check_output([go,'env','GOROOT'],env=environment,cwd=folder,text=True).strip())
    license_go=(goroot/'LICENSE').read_bytes()
    with tempfile.TemporaryDirectory(prefix='liudeng-') as tmp:
        target=Path(tmp)/'Liudeng.exe'
        for arch,name,cpu in [('amd64','x64',0x8664),('arm64','ARM64',0xaa64)]:
            env={**environment,'GOOS':'windows','GOARCH':arch}
            subprocess.run([go,'vet','./...'],cwd=folder,env=env,check=True)
            subprocess.run([go,'build','-trimpath','-buildvcs=false','-ldflags=-H=windowsgui -s -w -buildid=','-o',str(target),'.'],cwd=folder,env=env,check=True)
            body=target.read_bytes()
            offset=struct.unpack_from('<I',body,60)[0]
            assert body[:2]==b'MZ' and body[offset:offset+4]==b'PE\0\0'
            assert struct.unpack_from('<H',body,offset+4)[0]==cpu
            assert struct.unpack_from('<H',body,offset+24+68)[0]==2
            assert str(root).encode() not in body
            package('-'+name,{**common,'Liudeng.exe':body,'Go-LICENSE.txt':license_go})

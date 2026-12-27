"""Build the Windows app packages with a matched resource and Edge app launcher."""
from pathlib import Path
import argparse, hashlib, os, shutil, struct, subprocess, sys, tempfile, zipfile

root=Path(__file__).resolve().parent.parent
release=root/'out'
out=release/'Windows'
options=argparse.ArgumentParser()
options.add_argument('--exe', action='store_true',help='accepted for compatibility. Windows builds always include the launcher')
args=options.parse_args()
subprocess.run([sys.executable,'-B',str(root/'build.py'),'--host','windows'],cwd=root,check=True)
out.mkdir(exist_ok=True,parents=True)
readme=(root/'win'/'README.txt').read_text(encoding='utf-8-sig')
(out/'README.txt').write_bytes(('\ufeff'+readme.replace('\n','\r\n')).encode())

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
go=shutil.which('go')
if not go:raise SystemExit('Go 1.23+ is needed to package the Windows clients.')
page_digest=hashlib.sha256(common['Liudeng.html']).hexdigest()
environment={**os.environ,'GOTOOLCHAIN':'local','GOWORK':'off','GOPROXY':'off','CGO_ENABLED':'0'}
folder=root/'win'/'launcher'
goroot=Path(subprocess.check_output([go,'env','GOROOT'],env=environment,cwd=folder,text=True).strip())
license_go=(goroot/'LICENSE').read_bytes()
with tempfile.TemporaryDirectory(prefix='liudeng-') as tmp:
    target=Path(tmp)/'Liudeng.exe'
    for arch,name,cpu in [('amd64','x64',0x8664),('arm64','ARM64',0xaa64)]:
        env={**environment,'GOOS':'windows','GOARCH':arch}
        subprocess.run([go,'vet','./...'],cwd=folder,env=env,check=True)
        subprocess.run([go,'build','-trimpath','-buildvcs=false',f'-ldflags=-H=windowsgui -s -w -buildid= -X main.pageDigest={page_digest}','-o',str(target),'.'],cwd=folder,env=env,check=True)
        body=target.read_bytes()
        offset=struct.unpack_from('<I',body,60)[0]
        assert body[:2]==b'MZ' and body[offset:offset+4]==b'PE\0\0'
        assert struct.unpack_from('<H',body,offset+4)[0]==cpu
        assert struct.unpack_from('<H',body,offset+24+68)[0]==2
        assert str(root).encode() not in body and page_digest.encode() in body
        package('-'+name,{**common,'Liudeng.exe':body,'Go-LICENSE.txt':license_go})

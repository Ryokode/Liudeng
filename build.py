"""Compile one self-contained client resource. Only the four app hosts are supported."""
from pathlib import Path
from hashlib import sha256
from base64 import b64encode
import argparse, re, json
from src.room import draw
root = Path(__file__).parent
src = root / "src"
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--host', choices=['windows','mac','android','ios'], default='windows')
host=parser.parse_args().host
target=root/'out'/('Windows/Liudeng.html' if host=='windows' else f'client/{host}.html')
target.parent.mkdir(exist_ok=True,parents=True)
read = lambda f:(src/f).read_text(encoding="utf8")
icons = {
'calendar':'M4 5H20V21H4ZM8 3V7M16 3V7M4 10H20M8 14H9M12 14H13M16 14H17M8 17H9M12 17H13',
'palette':'M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3s0-3 2-3h2a4 4 0 0 0 4-4c0-4-4-8-9-8ZM7 11h.3M10 7h.3M15 8h.3M17 11h.3',
'undoDesk':'M9 4L3 10L9 16M3 10H14A6 6 0 0 1 20 16V19',
'left':'M15 5L8 12L15 19','right':'M9 5L16 12L9 19','plus':'M5 12H19M12 5V19',
'window':'M4 4H20V19H4ZM11 4V19M4 11H20M2 21H22',
'check':'M5 12l4 4 10-10',
'info':'M21 12A9 9 0 1 1 3 12a9 9 0 0 1 18 0ZM12 11V17M12 7V7.4',
'cloud':'M6 18a4 4 0 1 1 0-8 6 6 0 0 1 11.8.4A3.8 3.8 0 1 1 18 18Z',
'text':'M4 8V5H20V8M12 5V19M9 19H15',
'panel':'M3 4H21V20H3ZM9 4V20M13 9L16 12L13 15',
'mail':'M3 5H21V19H3ZM3 6L12 13L21 6',

'sun':'M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 1V3M12 21V23M1 12H3M21 12H23M4 4L5.5 5.5M18.5 18.5L20 20M20 4L18.5 5.5M5.5 18.5L4 20',
'clock':'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 6V12L16 15',
'lamp':'M7 3H17L21 14H3ZM12 14V21M8 21H16M18 14V18',
'expand':'M3 9V4H8M16 4H21V9M21 15V20H16M8 20H3V15',
'rain':'M6 14A4 4 0 0 1 6 6A6 6 0 0 1 17 8A3.3 3.3 0 1 1 18 14H6M8 17L7 20M13 17L12 21M18 17L17 20',
'sound':'M2 9H6L11 5V19L6 15H2ZM15 9Q18 12 15 15M18 6Q24 12 18 18',
'tune':'M3 6H6M10 6H21M3 12H14M18 12H21M3 18H8M12 18H21M10 6A2 2 0 1 1 6 6A2 2 0 1 1 10 6M18 12A2 2 0 1 1 14 12A2 2 0 1 1 18 12M12 18A2 2 0 1 1 8 18A2 2 0 1 1 12 18',
'star':'M10 4Q10 12 2 13Q10 13 10 22Q11 13 18 13Q11 12 10 4ZM18 2V8M15 5H21',
'heart':'M12 21C9 18 2 14 2 8.5C2 3 9 1 12 7C15 1 22 3 22 8.5C22 14 15 18 12 21Z',
'moon':'M20.8 14A9 9 0 0 1 10 3A9.2 9.2 0 1 0 20.8 14Z',
'string':'M3 17C11 17 14 3 8 3C2 3 7 21 15 18C23 15 18 3 14 9C9 15 18 21 22 21',
'quote':'M4 17V11Q4 5 10 5M4 11H10V17H4M14 17V11Q14 5 20 5M14 11H20V17H14',
'shuffle':'M3 7H6C12 7 12 17 18 17H21M3 17H6Q8 17 10 15M14 9Q16 7 18 7H21M18 4L21 7L18 10M18 14L21 17L18 20',
'arrow':'M4 12H20M14 6L20 12L14 18',
'leaf':'M4 20L15 9M6 18Q0 5 20 4Q20 24 6 18Z',
'pen':'M4 20L5 15L17 3L21 7L9 19ZM14 6L18 10',
'copy':'M9 8H21V21H9ZM5 16H3V3H15V5',
'send':'M3 10L21 3L14 21L11 13ZM11 13L21 3',
'eyeoff':'M3 3L21 21M9 5.5Q10 5 12 5Q18 5 22 12Q21 14 19 15.5M15 18.5Q13 19 12 19Q6 19 2 12Q3 10 5.5 8M9 10Q8 15 14 15',
'lock':'M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17',
'bookmark':'M6 3H18V21L12 17L6 21Z',
'search':'M17 10.5A6.5 6.5 0 1 1 4 10.5A6.5 6.5 0 1 1 17 10.5M15.5 15.5L21 21',
'down':'M12 3V16M6 10L12 16L18 10M4 17V21H20V17',
'x':'M6 6L18 18M6 18L18 6'
}
symbols='<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>'+''.join(
    f'<symbol id="i-{k}" viewBox="0 0 24 24"><path d="{v}"/></symbol>' for k,v in icons.items())+'</defs></svg>'
def icon(match):
    key=match[1]
    assert key in icons
    return f'<svg class="ico" aria-hidden="true"><use href="#i-{key}"/></svg>'
html=re.sub('<i data-i="(.*?)"></i>',icon,read('index.html'))
if host=='windows':html=html.replace('⌘','Ctrl')
modules=json.loads(read('modules.json'))
assert len(modules)==len(set(modules)) and all(re.fullmatch(r'[a-z_/]+[.]js',m) for m in modules)
js="(()=>{\n'use strict';\n"+'\n'.join(read(m) for m in modules)+'\n})();'
js=js.replace('/* ENGLISH_CATALOG */ {}',read('en.json'))
for key,val in dict(HOST=host,ICONS=symbols,ART=draw(),CSS='\n'.join(read(f) for f in ['base.css','styles/design.css','styles/mood.css','styles/settings.css','styles/window.css']),HASH=b64encode(sha256(js.encode()).digest()).decode(),JS=js).items():
    html=html.replace(f'@@{key}@@',val)
assert '@@' not in html and '</script' not in js
ids = re.findall(r'\sid="([^"]+)"',html.split('<script>')[0])
assert len(ids)==len(set(ids)), "Repeated id attribute in the page or embedded scene"
assert f'data-host="{host}"' in html
target.write_bytes(html.encode('utf-8'))
print(host,'client resource',target.stat().st_size,'bytes')

"""Render the vector room at build time. Deterministic geometry; no remote assets."""
import random, math
from .interior import extension
from .views import weather_defs, morning, winter, dusk, glass_drops, summer_fields, midnight_city
from .seasons import seasons
rng = random.Random(1318)
pick=rng.choice
def draw():
    sky=[]
    for i in range(105):
        x,y=rng.randint(0,720),rng.randint(0,430)
        rr=rng.choice([.55,.7,.8,1,1,1.35])
        sky.append(f'<circle cx="{x}" cy="{y}" r="{rr}" fill="#d6efff" opacity="{rng.randint(20,95)/100}"/>')
    for x,y in [(246,117),(139,260),(394,243),(660,62),(286,335),(56,38)]:
        sky.append(f'<path d="M{x} {y-6}l1.2 5 4.8 1-4.8 1.2-1.2 4.8-1.2-4.8-4.8-1.2 4.8-1z" fill="#edfbff"/>')
    buildings=[]
    for k,(base,a,b,col) in enumerate([(535,55,142,['#717cba','#7278af','#757cb9']),(608,105,198,['#425b91','#4b6197','#4f659e']),(665,100,192,['#2e436e','#2d4876','#293e6b'])]):
        x=-10
        while x<720:
            w=rng.randint(36+15*k,57+28*k)
            h=rng.randint(a,b)
            y=base-h
            c=pick(col)
            buildings.append(f'<path d="M{x} {base}V{y}h{w+1}V{base}" fill="{c}"/>')
            if rng.random()<.4:buildings.append(f'<path d="M{x+6} {y}v-7h18v7 M{x+13} {y-5}v-16" stroke="{c}" stroke-width="3" fill="{c}"/>')
            if x>300 and k==1 and rng.random()>.5:buildings.append(f'<path d="M{x+w-10} {y}v-27" stroke="{c}" stroke-width="2"/><circle cx="{x+w-10}" cy="{y-27}" r="2" fill="#fface0"/>')
            for row in range(0,h-12,14+k*4):
                for colx in range(7,w-6,10+4*k):
                    if rng.random()>.47:continue
                    light=pick(['#ffda98','#fbe1ae','#9bbfee','#a7d4f7','#d0c7ed'])
                    buildings.append(f'<rect x="{x+colx}" y="{y+8+row}" width="{4+2*k}" height="{5+2*k}" rx=".6" fill="{light}" opacity="{rng.randint(2,9)/10}"/>')
            x+=w
    rain=[]
    for i in range(94):
        x=rng.randrange(10,860);y=rng.randrange(-180,900)
        rain.append(f'<path d="M{x} {y}l-6 24" stroke="white" opacity="{rng.randrange(8,23)/100}" stroke-width="{pick([.8,1,1.5])}"/>')
    leaves=[]
    for x,y,rot,s in [(5,5,-30,.7),(20,18,18,.8),(52,22,-48,1.12),(76,40,27,.8),(106,50,6,.76),(153,58,-42,1),(196,61,45,.8),(241,61,-44,.7),(302,54,19,.7),(337,49,-14,.78),(381,37,36,.68),(421,26,45,.71),(468,13,-27,.82)]:
        leaves.append(f'<g transform="translate({x} {y}) rotate({rot}) scale({s})"><use href="#leaf"/></g>')
    return '''<svg class="room" viewBox="0 0 720 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
<title id="roomTitle">月光洒在窗台和蜷着的白猫身上，桌上有一盏橘色的小灯</title>
<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#182b5a"/><stop offset=".38" stop-color="#355897"/><stop offset=".7" stop-color="#888acd"/><stop offset=".9" stop-color="#f1adc1"/><stop offset="1" stop-color="#fcb087"/></linearGradient>
<radialGradient id="moonFog"><stop stop-color="#ecf5ff" stop-opacity=".44"/><stop offset="1" stop-color="#b5ddff" stop-opacity="0"/></radialGradient>
<linearGradient id="desk" gradientUnits="userSpaceOnUse" x1="-170" x2="850" y1="710" y2="850"><stop stop-color="#3f4156"/><stop offset=".38" stop-color="#5b4858"/><stop offset="1" stop-color="#222d50"/></linearGradient>
<pattern id="oakGrain" width="554" height="119" patternUnits="userSpaceOnUse">
<g stroke-linecap="round" fill="none">
<path d="M-23 17Q50 6 139 14T304 13T584 19M-9 67Q81 57 130 64T224 62T336 67T561 66M93 94Q193 83 325 92T526 90" stroke="#6b4029" stroke-width="1.3" opacity=".36"/>
<path d="M35 23Q160 3 231 29T431 24M37 82Q125 75 154 79T293 80M369 46Q415 38 506 46M-10 103Q94 108 152 107" stroke="#ffedbf" stroke-width="2" opacity=".38"/>
<path d="M41 45C85 43 116 35 151 41S248 50 275 44M86 48Q143 36 192 48Q137 56 86 48Z" stroke="#855533" stroke-width="1.5" opacity=".55"/>
</g></pattern>
<pattern id="walnutGrain" width="621" height="118" patternUnits="userSpaceOnUse">
<g stroke-linecap="round" fill="none">
<path d="M-12 19C114 17 189 37 316 21S536 19 645 18M22 63Q164 69 211 59T327 64T555 62M58 98Q204 103 260 98T470 92T641 103" stroke="#402535" stroke-width="2" opacity=".55"/>
<path d="M40 12Q126 14 194 18M129 33Q276 39 371 24M247 78C331 58 404 85 584 71M78 112L216 107" stroke="#eeb78b" stroke-width="1.6" opacity=".36"/>
<path d="M311 43C359 56 381 25 449 41S550 53 593 45M349 48Q408 31 473 50Q417 63 349 48ZM379 48Q401 41 436 50Q412 54 379 48Z" stroke="#41253a" stroke-width="1.8" opacity=".55"/>
</g></pattern>
<linearGradient id="glass" x2=".7" y2=".95"><stop stop-color="#adc9ee" stop-opacity=".14"/><stop offset=".5" stop-color="#afddff" stop-opacity="0"/><stop offset="1" stop-color="#4f9cd6" stop-opacity=".2"/></linearGradient>
<radialGradient id="halo"><stop stop-color="#ffdb86" stop-opacity=".9"/><stop offset=".44" stop-color="#ffc26a" stop-opacity=".32"/><stop offset="1" stop-color="#ff9c63" stop-opacity="0"/></radialGradient>
<linearGradient id="shade" x2="1" y2=".3"><stop stop-color="#f38b61"/><stop offset=".48" stop-color="#ffe0a1"/><stop offset=".78" stop-color="#ffd38a"/><stop offset="1" stop-color="#ed9361"/></linearGradient>
<linearGradient id="binding" x2=".8" y2=".7"><stop stop-color="#587992"/><stop offset="1" stop-color="#304960"/></linearGradient>
<linearGradient id="paperFold" gradientTransform="matrix(.88 0 .2 1 0 0)"><stop stop-color="#fff0d5"/><stop offset=".39" stop-color="#eedbc4"/><stop offset=".49" stop-color="#c7ad9a"/><stop offset=".56" stop-color="#e5d0bb"/><stop offset="1" stop-color="#f5e6d1"/></linearGradient>
<linearGradient id="tailFur" x2="0" y2="1"><stop stop-color="#d6d3ec"/><stop offset=".65" stop-color="#eae7f6"/><stop offset="1" stop-color="#b9b7d6"/></linearGradient>
<linearGradient id="catFur" x2=".12" y2="1"><stop stop-color="#f3f5ff"/><stop offset=".45" stop-color="#e2ddf5"/><stop offset="1" stop-color="#abaaca"/></linearGradient>
<linearGradient id="yawnShade" x2="0" y2="1"><stop stop-color="#462f49"/><stop offset=".72" stop-color="#80465e"/><stop offset="1" stop-color="#bd717e"/></linearGradient>
<linearGradient id="tonguePink" x2=".15" y2="1"><stop stop-color="#f9b0ad"/><stop offset="1" stop-color="#d67283"/></linearGradient>
<clipPath id="yawnClip"><path id="yawnShape"/></clipPath>
<linearGradient id="roomFabric" x2="1" y2=".1"><stop stop-color="#233357"/><stop offset=".4" stop-color="#4e6193"/><stop offset=".52" stop-color="#293e64"/><stop offset="1" stop-color="#132646"/></linearGradient>
<linearGradient id="steam" x2="0" y2="1"><stop stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".8"/></linearGradient>
<path id="leaf" d="M0 0Q22 8 8 41Q-14 31 0 0" fill="#1b3b55"/><clipPath id="window"><path d="M0 0H720V631H0Z"/></clipPath>
''' + weather_defs() + '''</defs>''' + extension() + '''
<rect width="720" height="680" fill="url(#sky)"/>
<g clip-path="url(#window)">
<g class="view viewNight">
<g class="twinkle">''' + ''.join(sky)+'''</g>
<circle cx="454" cy="180" r="164" fill="url(#moonFog)"/>
<path d="M495 158A47 47 0 1 1 441 115A46 46 0 0 0 495 158Z" fill="#fff7dc"/>
<g class="eveningClouds" fill="#cfd3ff" opacity=".18">
<path d="M90 242Q124 221 156 223Q172 207 202 218Q228 188 261 217Q284 209 306 228L372 238L214 245Z"/>
<path d="M353 214Q397 201 425 208Q448 194 483 204Q505 183 543 191L625 207L506 213Z" opacity=".6"/>
<path d="M-10 321C84 295 164 339 206 322C254 290 271 327 288 329C324 320 365 351 408 345L-10 343Z"/>
<path d="M738 260C669 254 656 270 623 260C601 239 560 261 544 263C529 255 495 287 418 280L738 280Z"/>
<path d="M759 374C680 371 620 352 571 363C506 335 478 375 393 391L742 387Z"/></g>
<g stroke="#b2b2ec" stroke-width="2" opacity=".43"><path d="M240 362h169m-36-11h60m-92 21h99M504 301h100m-167 0h42"/></g>
<path d="M-5 431q41-26 95-22q61-29 115-6q76-23 144 15q36 22 100-1q104-41 128-16q65-20 146-10v157H0Z" fill="#7b80b6"/>
<path d="M90 442L167 413L204 420L261 388L304 403L377 377L430 394L510 369L615 401V503H90Z" fill="#6e72ae"/>
<g transform="translate(409 0)">
<circle cy="348" r="84" fill="url(#halo)" opacity=".19"/>
<path d="M-30 431Q-8 401 -5 338H5Q8 401 30 431M0 339V274" fill="none" stroke="#4a477e" stroke-width="4"/>
<path d="M-19 410L12 387L-7 366L5 346M19 410L-12 387L7 366L-5 346" fill="none" stroke="#655582" stroke-width="3"/>
<path d="M-15 337H15L10 349H-10ZM-21 382H21V389H-21Z" fill="#494976"/>
<path d="M-11 341H11M-17 385H17M0 331V311" stroke="#ffbf8b" stroke-width="3" stroke-dasharray="4 2"/>
<circle cy="274" r="13" fill="url(#halo)"/><circle cy="274" r="2.7" fill="#ff9989"/>
</g>
<g opacity=".97">''' + ''.join(buildings)+'''</g>
<g fill="none" stroke="#172f50" stroke-width="2.2" opacity=".77"><path d="M-5 318Q206 485 740 360M-5 328Q259 492 740 373M-20 359Q259 495 740 393"/><path d="M506 449l2-99m-34 10h68m-54 13h40" stroke-width="5"/><path d="M484 365v-16m52 15v-13m-41 25v-11m24 12v-12" stroke-width="3"/></g>
<g fill="#ffbe84" opacity=".18">
<circle cx="382" cy="481" r="6"/><circle cx="367" cy="492" r="4"/><circle cx="416" cy="471" r="7"/><circle cx="465" cy="505" r="5"/></g>
<g class="rain">'''+''.join(rain)+'''</g>
'''+glass_drops()+'''
</g>
''' + morning() + winter() + dusk() + summer_fields() + midnight_city() + seasons() + '''
<rect width="720" height="633" fill="url(#glass)"/>
</g>
<path d="M0 0h93v641H0zm640 0h80v641h-80z" fill="#172845"/>
<path d="M309 0h16v637h-16zM86 293h568v12H86z" fill="#253a65"/>
<path d="M326 0v636M93 306h544M638 0v632M95 0v630" stroke="#94afd5" opacity=".5" stroke-width="2"/>
<path d="M0 0h136q-32 212-49 371q-12 93 19 244l-11 39H0Z" fill="url(#roomFabric)"/>
<path d="M0 0h92q-26 342-48 376q-26 110 14 263H0" fill="#172541" opacity=".7"/>
<path d="M720 0H585q15 89 19 224q23 111 59 206q-32 152-53 219h110Z" fill="url(#roomFabric)"/>
<path d="M608 8Q612 286 683 425Q673 511 641 626" stroke="#7287b4" stroke-width="7" opacity=".41" fill="none"/>
<path d="M720 421l-63 6" stroke="#c39472" stroke-width="12"/>
<g fill="none" stroke="#192d49" stroke-width="3"><path d="M55 3Q288 126 540-8"/><path d="M118 27q-50 73-33 157q9 76-33 90"/></g>
<g transform="translate(55 4)">'''+''.join(leaves)+'''</g>
<g transform="translate(83 88)"><use href="#leaf" transform="rotate(42) scale(1.3)"/><use href="#leaf" transform="translate(1 44) rotate(-57)"/><use href="#leaf" transform="translate(6 86) rotate(54)"/><use href="#leaf" transform="translate(1 123) rotate(-20) scale(.8)"/></g>
<g fill="#ffda91"><circle cx="187" cy="51" r="4"/><circle cx="268" cy="62" r="5"/><circle cx="428" cy="37" r="4"/><circle cx="552" cy="22" r="5"/></g>
<path d="M0 619h720v47H0Z" fill="#293b5c"/><path d="M0 620h720v6H0Z" fill="#8795b4"/>
<path d="M0 665h720v236H0Z" fill="url(#desk)"/>
<rect class="deskGrain" x="-2100" y="668" width="4920" height="231" fill="none" opacity=".6" pointer-events="none"/>
<g id="sunPanes" opacity="0" fill="#ffe8ac" pointer-events="none">
<path d="M96 666H307L411 891H104Z M325 666H634L785 891H436Z"/>
<path d="M93 622H307L310 641H96Z M325 622H634L652 641H328Z"/>
</g>
<ellipse class="soundReflection" cx="429" cy="673" rx="280" ry="50" fill="url(#halo)"/>
<path d="M0 666h720M0 747h720M0 868h720" stroke="#231f38" opacity=".5" stroke-width="3"/>
<path d="M0 680h265M586 730h126M74 735h92M30 832h458M418 711h241" fill="none" stroke="#d59985" stroke-width="2" opacity=".26"/>
<g data-piece="plant">
<g transform="translate(571 524)"><ellipse cx="15" cy="101" rx="62" ry="7" fill="#162644" opacity=".55"/>
<path d="M19 35q-55-89-64-88q34 85 64 92M19 35Q4-90-27-94q4 81 46 129M18 36Q80-68 60-95Q26-75 18 36M20 35Q-12-93 29-119q13 81-9 154M20 35Q106-9 98-55Q31-47 20 35M18 35Q-37-23-76-7q28 51 94 42" fill="#255565" stroke="#1b4355" stroke-width="3"/>
<path d="M-21 26h82l-10 69q-30 12-62 0Z" fill="#8097af"/><path d="M20 26h41l-10 69q-15 6-22 5Z" fill="#486785"/><rect x="-26" y="21" width="92" height="11" rx="4" fill="#a4b2c0"/></g>
</g>
<g data-piece="lamp">
<ellipse class="glow" fill="url(#halo)" cx="174" cy="693" rx="316" ry="107"/>
<ellipse fill="#211f38" opacity=".44" cx="203" cy="691" rx="92" ry="14"/>
<path d="M119 678q13-18 54-17t56 17v9q-56 18-110 0Z" fill="#50363d"/><ellipse cx="174" cy="678" rx="56" ry="11" fill="#916054"/>
<path d="M174 667V473" stroke="#5d4145" stroke-width="12"/><path d="M172 667V473" stroke="#c88958" stroke-width="4"/>
<circle class="glow" cx="175" cy="515" r="204" fill="url(#halo)"/>
<path d="M122 417q53-10 106 0l39 111H82Z" fill="url(#shade)" class="lamp"/>
<path d="M132 416l-22 112m51-117-8 115m55-109 15 111" stroke="#d18563" stroke-width="2" opacity=".36"/>
<ellipse cx="174" cy="528" rx="93" ry="10" fill="#c5835a"/><ellipse class="lamp" cx="174" cy="526" rx="90" ry="9" fill="#ffecac"/>
<g stroke="#a06f51" fill="#dca562"><path d="M220 531v62"/><circle cx="220" cy="594" r="5"/></g>
<g class="glow"><ellipse cx="174" cy="527" rx="86" ry="7" fill="#fff3cb"/><path d="M98 531h152l79 152H7Z" fill="#ffcd75" opacity=".11"/></g>
</g>
<g data-piece="mug">
<g transform="translate(226 640)"><ellipse cx="49" cy="74" rx="63" ry="11" fill="#261f3e" opacity=".55"/><path d="M72 15Q119 9 98 42Q90 55 73 52" fill="none" stroke="#c3bfca" stroke-width="10"/>
<path d="M9 2h72l-7 56q-2 18-28 17Q21 75 16 58Z" fill="#e1deda"/><path d="M54 3h27l-7 55q-5 18-32 17Z" fill="#b7b7c8"/>
<ellipse cx="45" cy="2" rx="36" ry="8" fill="#f2e4d7"/><ellipse cx="45" cy="3" rx="31" ry="5" fill="#995c47"/>
<path d="M28 27q9 8 19 1" fill="none" stroke="#ac6e60" stroke-width="3" stroke-linecap="round"/>
<path class="steam" d="M42 -4C12-44 71-44 32-85M57-7c17-25-17-30-4-51" fill="none" stroke="url(#steam)" stroke-width="3" stroke-linecap="round"/>
</g>
</g>
''' + foreground() + '''
</svg>'''

def foreground():
    return """
<g class="catBody" transform="translate(332 533)">
<ellipse cx="160" cy="151" rx="151" ry="16" fill="#151b37" opacity=".48"/>
<ellipse cx="140" cy="150" rx="111" ry="8" fill="#151b37" opacity=".33"/>
<g class="pawShade" fill="#201c37" opacity="0"><ellipse cx="25" cy="155" rx="24" ry="5"/><ellipse cx="85" cy="157" rx="24" ry="5"/></g>
<g class="catRibs"><g class="catChest"><g class="sleepcat">
<path d="M69 93C78 62 90 45 116 30C145 7 185 5 217 17C251 29 277 53 286 85C298 115 281 139 254 147C226 156 186 150 148 147L66 141Z" fill="url(#catFur)"/>
<path d="M132 24Q151 32 155 55Q167 41 162 15Q146 17 132 24M183 13Q204 30 199 52Q219 38 215 18Q199 13 183 13M233 26Q246 40 242 55Q255 46 257 43Q246 32 233 26Z" fill="#aaa9ce" opacity=".73"/>
<path d="M235 65C262 77 274 98 265 114C257 128 234 134 210 130" fill="none" stroke="#aaa9c9" stroke-width="2.5" stroke-linecap="round" opacity=".65"/>
</g></g>
<g class="catBelly">
<ellipse cx="186" cy="76" rx="72" ry="49" fill="#fbf5f4" stroke="#cdc8df" stroke-width="2"/>
<path d="M169 53q7-8 14 0m-2 40q6-7 11-1m1-25q8-8 13-1" stroke="#d6cbdc" stroke-width="2.5" stroke-linecap="round" fill="none"/>
<g class="backFeet" fill="url(#catFur)" stroke="#a8a6c2" stroke-width="1.8">
<path d="M239 56C229 44 225 16 241 11C260 4 269 27 259 50Q255 63 239 56Z"/>
<path d="M244 105C262 87 285 81 292 96C299 114 279 128 260 128Q240 127 244 105Z"/>
<g fill="#dda3ab" stroke="none"><ellipse cx="245" cy="35" rx="9" ry="7"/><circle cx="236" cy="23" r="3.8"/><circle cx="245" cy="19" r="4"/><circle cx="254" cy="22" r="3.8"/>
<ellipse cx="269" cy="108" rx="7" ry="9"/><circle cx="277" cy="97" r="4"/><circle cx="285" cy="102" r="4"/><circle cx="282" cy="111" r="4"/></g>
</g>
</g>
</g>
<g class="tailBase"><g class="catTail">
<path d="M269 70C283 82 289 116 260 127C226 139 178 125 143 127C119 127 96 134 94 145C92 157 114 158 134 157C176 155 224 172 267 153C305 136 303 92 276 69Z" fill="url(#tailFur)"/>
<path d="M279 103C270 150 185 123 143 127Q110 128 98 139" fill="none" stroke="#a19fbe" stroke-width="2.2" stroke-linecap="round"/>
<path d="M227 133q8 8 7 19q9-7 9-21M251 130q10 5 12 15q5-8 3-21" fill="#aaa9ce" opacity=".74"/>
</g></g>
<g class="catForelegs" opacity="0">
<path d="M14 143Q29 116 54 111L104 98Q120 106 104 141L87 151Q66 145 44 150Z" fill="#adaccd"/>
<path d="M19 143Q39 110 87 119L74 143Q50 138 39 148Z" fill="#c5c2dd"/>
<path d="M32 123Q56 141 107 132L104 120Z" fill="#79779d" opacity=".3"/>
</g>
<g class="frontLegs" fill="url(#catFur)" stroke="#b5b1ce" stroke-width="1.5">
<path d="M102 102C80 98 70 113 60 122Q40 125 30 137Q28 151 47 150Q95 151 113 136Z"/>
<path d="M132 115C112 109 92 120 85 139Q83 151 99 151L148 145Z"/>
</g>
<g class="catHead"><g class="yawnHead">
<path class="catChin" d="M13 86C8 67 8 45 13 30C25 34 36 44 45 54C54 51 66 49 76 51Q105 52 124 65C139 78 147 96 143 113C137 137 112 149 79 150C49 153 22 145 12 130C3 118 5 101 13 86Z" fill="url(#catFur)"/>
<path class="leftEar" d="M17 44Q15 58 20 74L35 59Q26 49 17 44Z" fill="#e9aeb1"/>
<g class="rightEar"><g class="catEar"><path d="M72 56Q93 28 110 20Q123 39 125 68Q100 59 72 56Z" fill="#e9e8f7"/><path d="M90 51L108 33Q116 45 115 57Z" fill="#e9aeb1"/></g></g>
<path d="M46 54l7 17 3-18M62 52l5 17 6-18" fill="#aaa9ce" opacity=".8"/>
<g class="catFace" fill="none" stroke-linecap="round" stroke="#433c53">
<path class="closedEyes" d="M28 100q9 7 18-1M83 99q10 7 19-3" stroke-width="3.1"/>
<path class="whiskers" d="M37 111L-4 105m40 12-38 5M94 110l40-7m-40 13 40 6" stroke="#f6e3e5" stroke-width="1.5" opacity=".85"/>
<g class="muzzle" transform="translate(64 114)">
<path d="M-3 -5l6 1-3 3Z" fill="#bf757c" stroke="#bf757c" stroke-width="2"/>
<g class="yawn" opacity="0">
<use href="#yawnShape" fill="url(#yawnShade)" stroke="#52364c" stroke-width="1.8" stroke-linejoin="round"/>
<g clip-path="url(#yawnClip)" stroke="none">
<path class="teeth" d="M-12 2Q-11 7 -9 8Q-7 7 -7 3M12 2Q11 7 9 8Q7 7 7 3" fill="#fff4e6"/>
<g class="tongue"><path d="M-11 11Q-11 -2 -2 0Q0 1 2 0Q11 -2 11 11L11 22H-11Z" fill="url(#tonguePink)"/>
<path d="M0 1Q-1 3 0 6" stroke="#bd6479" stroke-width="1.3"/></g>
</g></g>
<path class="lip" d="M0 0q-4 7-10 4M0 0q4 7 10 4" stroke-width="1.8"/>
</g></g>
<g class="curious" fill="#433c53"><ellipse cx="37" cy="98" rx="5" ry="6"/><ellipse cx="92" cy="96" rx="5" ry="6"/><circle cx="39" cy="96" r="1.8" fill="#fff"/><circle cx="94" cy="94" r="1.8" fill="#fff"/></g>
</g>
<g class="windowGaze">
<path d="M13 86C8 67 8 45 13 30C25 34 36 44 45 54Q62 48 80 51Q93 28 110 20Q123 39 125 68C139 78 147 96 143 113C137 137 112 149 79 150C49 153 22 145 12 130C3 118 5 101 13 86Z" fill="url(#catFur)"/>
<path d="M48 53q8 18 17 22q3-9-3-24m7 0q4 16 12 20q7-7 1-20M10 82q9 7 24 7Q22 78 10 75m2 26q9 5 22 2l-24-9" fill="#acaacc"/>
<path d="M50 127q20 9 42 0m-24 6 5 3 6-4" stroke="#c4bfd8" stroke-width="2" fill="none"/>
</g>
</g>
<g class="paws" fill="url(#catFur)" stroke="#b5b1ce" stroke-width="1.6">
<g class="leftPaw">
<path d="M17 139Q20 130 34 131Q49 131 53 141Q56 151 45 153H27Q13 152 17 139Z"/>
<path class="leftToes" d="M29 145q-2 3-1 6m10-6q-2 4-1 7" fill="none" stroke-linecap="round" opacity=".75"/></g>
<g class="rightPaw">
<path d="M72 140Q75 130 91 131Q105 132 109 143Q112 153 100 154H82Q69 152 72 140Z"/>
<path class="rightToes" d="M84 145q-2 4-1 7m11-7q-2 4-1 7" fill="none" stroke-linecap="round" opacity=".75"/></g>
</g>
</g>
<g data-piece="book">
<g transform="translate(96 738) rotate(-6)">
<path d="M2 9H167L196 70H26Z" fill="#141b34" opacity=".54"/>
<path d="M0 9H162L186 62H23Q19 62 18 58Z" fill="#213652"/>
<path d="M21 46H180V58H21Z" fill="#edd4b6"/>
<path d="M25 51H179M23 55H177" stroke="#b59989" stroke-width="1.2"/>
<path d="M0 0H161Q165 0 166 3L185 46Q186 49 182 49H20Q16 49 15 45Z" fill="url(#binding)"/>
<path d="M0 0L16 47Q14 54 19 60L0 16Q-3 8 0 0" fill="#29415c"/>
<path d="M10 2L27 46M59 14H122M66 20H119" stroke="#e4bd89" stroke-width="1.4" opacity=".66"/>
<path d="M126 49v22l7-5 6 5V49Z" fill="#cb7164"/>
</g>
</g>
<g data-piece="journal">
<g transform="translate(376 726) rotate(5)">
<path d="M-3 11L98 19 211 9 260 78 148 89 30 81Z" fill="#151e36" opacity=".58"/>
<path d="M-3 4Q53 0 101 15Q151 -1 209 3L255 72Q198 72 146 81Q92 72 31 76Z" fill="#35506b"/>
<path d="M0 1Q55 -3 101 13L145 74Q91 64 33 70Z" fill="#c6aea1"/>
<path d="M101 13Q150 -4 207 0L251 66Q193 65 145 74Z" fill="#cbb3a4"/>
<g fill="none" stroke="#a58d80" stroke-width="1.1" opacity=".8"><path d="M32 65Q91 59 143 70M34 68Q91 62 145 73M145 70Q197 60 247 63M147 73Q199 63 249 66"/></g>
<path d="M0 -3Q52 -8 101 10Q150 -9 207 -4L246 60Q193 57 144 70Q92 54 32 64Z" fill="url(#paperFold)"/>

<path d="M101 10Q111 32 144 70" fill="none" stroke="#b29a89" stroke-width="2" opacity=".8"/>
<g fill="none" stroke="#b39c8b" stroke-width="1.7" stroke-linecap="round" opacity=".85"><path d="M24 12Q57 10 91 21M29 21Q60 18 97 30M34 30Q65 27 103 39M40 39Q69 36 108 48M45 48Q69 46 98 54M120 17Q154 6 194 8M126 26Q160 15 199 17M132 35Q166 24 205 26M138 44Q171 33 211 35M145 53Q174 44 199 44"/></g>
<path d="M153 65l67-23" stroke="#172740" stroke-width="7" stroke-linecap="round" opacity=".3"/>
<path d="M151 62l67-23" stroke="#294860" stroke-width="5.5" stroke-linecap="round"/>
<path d="M218 39l8-2" stroke="#e2a364" stroke-width="4.5" stroke-linecap="round"/>
</g>
</g>
<g data-piece="whale" display="none">
<ellipse cx="350" cy="831" rx="53" ry="9" fill="#101c38" opacity=".52"/>
<g transform="translate(350 799)">
<path d="M-42 9Q-46-21-18-25Q4-28 14-8Q31 10 38-6Q23-13 24-25Q40-26 43-17Q47-31 59-30Q60-14 48-6Q44 28-3 31Q-38 34-42 9Z" fill="#72adc0" stroke="#396080" stroke-width="2"/>
<path d="M-42 9Q-22 22 8 16Q29 16 43 4Q38 27-3 30Q-36 33-42 9" fill="#f5e3cf"/>
<path d="M-28-15Q-18-23-7-18" fill="none" stroke="#c3e8e8" stroke-width="4" stroke-linecap="round"/>
<circle cx="-25" cy="0" r="3.5" fill="#182b45"/><ellipse cx="-18" cy="5" rx="5" ry="2.5" fill="#df9e9f"/>
<path d="M-4 6Q-6 24 16 22Q13 9 4 6" fill="#5088a8"/>
</g>
</g>
"""

"""Render the vector room at build time. Deterministic geometry; no remote assets."""
import random, math
from .interior import extension
from .views import weather_defs, morning, winter, dusk, glass_drops, seasons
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
<linearGradient id="desk" x1=".06" x2=".94" y1=".42" y2=".55"><stop stop-color="#3f4156"/><stop offset=".38" stop-color="#5b4858"/><stop offset="1" stop-color="#222d50"/></linearGradient>
<linearGradient id="glass" x2=".7" y2=".95"><stop stop-color="#adc9ee" stop-opacity=".14"/><stop offset=".5" stop-color="#afddff" stop-opacity="0"/><stop offset="1" stop-color="#4f9cd6" stop-opacity=".2"/></linearGradient>
<radialGradient id="halo"><stop stop-color="#ffdb86" stop-opacity=".9"/><stop offset=".44" stop-color="#ffc26a" stop-opacity=".32"/><stop offset="1" stop-color="#ff9c63" stop-opacity="0"/></radialGradient>
<linearGradient id="shade" x2="1" y2=".3"><stop stop-color="#f38b61"/><stop offset=".48" stop-color="#ffe0a1"/><stop offset=".78" stop-color="#ffd38a"/><stop offset="1" stop-color="#ed9361"/></linearGradient>
<linearGradient id="catFur" x2=".12" y2="1"><stop stop-color="#f3f5ff"/><stop offset=".45" stop-color="#e2ddf5"/><stop offset="1" stop-color="#abaaca"/></linearGradient>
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
<g class="eveningClouds" fill="#cfd3ff" opacity=".13">
<path d="M-10 321C84 295 164 339 206 322C254 290 271 327 288 329C324 320 365 351 408 345L-10 343Z"/>
<path d="M738 260C669 254 656 270 623 260C601 239 560 261 544 263C529 255 495 287 418 280L738 280Z"/>
<path d="M759 374C680 371 620 352 571 363C506 335 478 375 393 391L742 387Z"/></g>
<g stroke="#b2b2ec" stroke-width="2" opacity=".43"><path d="M240 362h169m-36-11h60m-92 21h99M504 301h100m-167 0h42"/></g>
<path d="M-5 431q41-26 95-22q61-29 115-6q76-23 144 15q36 22 100-1q104-41 128-16q65-20 146-10v157H0Z" fill="#7b80b6"/>
<g opacity=".97">''' + ''.join(buildings)+'''</g>
<g fill="none" stroke="#172f50" stroke-width="2.2" opacity=".77"><path d="M-5 318Q206 485 740 360M-5 328Q259 492 740 373M-20 359Q259 495 740 393"/><path d="M506 449l2-99m-34 10h68m-54 13h40" stroke-width="5"/><path d="M484 365v-16m52 15v-13m-41 25v-11m24 12v-12" stroke-width="3"/></g>
<g class="rain">'''+''.join(rain)+'''</g>
'''+glass_drops()+'''
</g>
''' + morning() + winter() + dusk() + seasons() + '''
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
<ellipse class="soundReflection" cx="429" cy="673" rx="280" ry="50" fill="url(#halo)"/>
<path d="M0 666h720M0 747h720M0 868h720" stroke="#231f38" opacity=".5" stroke-width="3"/>
<path d="M0 680h265M586 730h126M74 735h92M30 832h458M418 711h241" fill="none" stroke="#d59985" stroke-width="2" opacity=".26"/>
<g transform="translate(571 524)"><ellipse cx="15" cy="101" rx="62" ry="7" fill="#162644" opacity=".55"/>
<path d="M19 35q-55-89-64-88q34 85 64 92M19 35Q4-90-27-94q4 81 46 129M18 36Q80-68 60-95Q26-75 18 36M20 35Q-12-93 29-119q13 81-9 154M20 35Q106-9 98-55Q31-47 20 35M18 35Q-37-23-76-7q28 51 94 42" fill="#255565" stroke="#1b4355" stroke-width="3"/>
<path d="M-21 26h82l-10 69q-30 12-62 0Z" fill="#8097af"/><path d="M20 26h41l-10 69q-15 6-22 5Z" fill="#486785"/><rect x="-26" y="21" width="92" height="11" rx="4" fill="#a4b2c0"/></g>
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
<g transform="translate(243 645)"><ellipse cx="49" cy="74" rx="63" ry="11" fill="#261f3e" opacity=".55"/><path d="M72 15Q119 9 98 42Q90 55 73 52" fill="none" stroke="#c3bfca" stroke-width="10"/>
<path d="M9 2h72l-7 56q-2 18-28 17Q21 75 16 58Z" fill="#e1deda"/><path d="M54 3h27l-7 55q-5 18-32 17Z" fill="#b7b7c8"/>
<ellipse cx="45" cy="2" rx="36" ry="8" fill="#f2e4d7"/><ellipse cx="45" cy="3" rx="31" ry="5" fill="#995c47"/>
<path d="M28 27q9 8 19 1" fill="none" stroke="#ac6e60" stroke-width="3" stroke-linecap="round"/>
<path class="steam" d="M42 -4C12-44 71-44 32-85M57-7c17-25-17-30-4-51" fill="none" stroke="url(#steam)" stroke-width="3" stroke-linecap="round"/>
</g>
<g class="catBody" transform="translate(332 533)">
<ellipse cx="160" cy="151" rx="156" ry="20" fill="#151b37" opacity=".65"/>
<g class="sleepcat">
<path d="M42 117q1-59 53-77C146-25 262 6 280 74Q322 147 216 151L76 142Z" fill="url(#catFur)"/>
<path d="M157 15q19 31 12 53q35-28 22-55M218 17q8 21-10 42q40-14 37-28" fill="#b1afd1"/>
<path class="catTail" d="M245 76q36 36-18 44q-55 0-103-13q-32-3-45 6q-27 17 36 36l96 5c104 1 116-76 61-102" fill="url(#catFur)" stroke="#9193b8" stroke-width="3"/>
</g>
<g class="catHead">
<path d="M145 85Q134 72 128 60L111 17Q86 19 72 48L39 52L9 29Q-1 54 10 90Q-12 152 81 151Q127 144 146 111" fill="url(#catFur)"/>
<path d="M17 74q-6-11-5-31l19 18" fill="#f3afac"/>
<g class="catEar"><path d="M71 51Q92 18 111 17L128 63Z" fill="#efeffb"/><path d="M89 49l18-19q10 14 9 32" fill="#f3afac"/></g>
<path d="M58 48l9 24l6-24M44 51l7 14l2-16" fill="#b7b8d9"/>
<g fill="none" stroke-linecap="round" stroke="#433c53" stroke-width="3.6"><path class="closedEyes" d="M29 100q8 6 16-2M83 98q10 6 18-3"/><path d="M61 109l6 1-3 3Z" fill="#bf757c" stroke="#bf757c"/><path d="M64 114q-4 8-10 4m10-4q4 7 10 4" stroke-width="2"/></g>
<g stroke="#f6e3e5" stroke-width="1.5"><path d="M38 109L-7 105m44 10-40 4M93 109l42-6m-41 12 43 6"/></g>
<ellipse class="yawn" cx="64" cy="120" rx="7" ry="8" fill="#aa697b"/>
<g class="curious" fill="#433c53"><ellipse cx="37" cy="98" rx="5" ry="6"/><ellipse cx="92" cy="96" rx="5" ry="6"/><circle cx="39" cy="96" r="1.8" fill="#fff"/><circle cx="94" cy="94" r="1.8" fill="#fff"/></g>
</g>
<path class="paws" d="M16 135q5-12 25-8t9 21H27q-14-2-11-13M70 138q3-14 21-11q16 1 13 20H80q-14 1-10-9" fill="#e3dfed"/>
</g>
<g transform="translate(99 737) rotate(-6)"><path d="M2 9H188v67H0Z" fill="#15263e"/><path d="M4 14h173v53H4Z" fill="#ebd6b6"/><path d="M8 20h170M1 57h171m-46-20h50" stroke="#b19486" stroke-width="2"/><rect width="179" height="17" rx="4" fill="#395877"/><path d="M124 14v38l9-6 8 6V14Z" fill="#c56358"/></g>
<g transform="translate(376 726) rotate(8)"><path fill="#182740" opacity=".5" d="M0 6h210l48 79H33Z"/><path d="M0 0q55-6 101 12q37-21 107-10l44 70q-58-10-108 3q-41-16-111-1Z" fill="#d1c6c4"/>
<path d="M0 0q55-6 101 12l41 61q-52-18-110-4Z" fill="#eee1cf"/><g fill="none" stroke="#b8a195" stroke-width="2.3"><path d="M27 19l64 5m-58 7 67 5m-59 7 29 2m65-21 53-7m-43 16 58-4m-54 14 41-4"/></g><path d="M108 71l117-37" stroke="#294860" stroke-width="7" stroke-linecap="round"/><path d="M217 37l10-3" stroke="#e2a364" stroke-width="6"/></g>
</svg>'''

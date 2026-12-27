"""Extra hand-drawn views. They share the foreground and the same window."""
from random import Random

def weather_defs():
    return """
<linearGradient id="trail" x2="0" y2="1"><stop stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#dae7ff" stop-opacity=".36"/></linearGradient>
<linearGradient id="pastelSky" x1=".05" y1="0" x2=".18" y2="1">
<stop stop-color="#5195bd"/><stop offset=".48" stop-color="#9ad6dd"/><stop offset=".8" stop-color="#f3d7b0"/><stop offset="1" stop-color="#ffb89a"/></linearGradient>
<linearGradient id="ocean" x2="0" y2="1"><stop stop-color="#72adb8"/><stop offset="1" stop-color="#285774"/></linearGradient>
<radialGradient id="sunny"><stop stop-color="#fffbed"/><stop offset=".32" stop-color="#ffe5b9" stop-opacity=".8"/><stop offset="1" stop-color="#fff3cc" stop-opacity="0"/></radialGradient>
<linearGradient id="ice" x2=".15" y2="1"><stop stop-color="#152748"/><stop offset=".5" stop-color="#476b93"/><stop offset=".8" stop-color="#b0bcd8"/><stop offset="1" stop-color="#e2c9cf"/></linearGradient>
<linearGradient id="northern" x2=".5" y2=".88"><stop stop-color="#b9a7ff" stop-opacity="0"/><stop offset=".63" stop-color="#8ce0de" stop-opacity=".36"/><stop offset="1" stop-color="#8bd5dc" stop-opacity=".01"/></linearGradient>
<g id="fir"><path d="M0 -120L-17 -79L-9 -80L-24 -53L-14 -57L-32 -24L-17 -29L-33 -7L-2 -11V0H3V-11L31 -8L18 -28L29 -24L14 -55L23 -53L8 -82L18 -79Z"/>
<path d="M0-120L-17-79L-4-87L12-84L4-97L0-120M-6-83L-22-54L-8-62L6-61L-2-64L1-77L-5-72ZM-12-59L-29-26L-15-35L-4-33L-7-40L-4-48Z" fill="#e9f6ff" opacity=".72"/></g>
<g id="bird"><path d="M-17 0Q-8-4 0 4Q6-7 19-4Q8-1 1 8Q-5 2-17 0" fill="#2d5870"/></g>"""

def morning():
    rng=Random(1281)
    texture=[]
    for i in range(120):
        x,y=rng.randrange(20,730),rng.randrange(405,625)
        c=rng.choice(['#fffadb','#ccdee1','#f1e5c4','#9ec9dc','#225774'])
        texture.append(f'<path d="M{x} {y}h{rng.randint(7,60)}" opacity="{rng.randint(18,55)/100}" stroke="{c}" stroke-width="{rng.choice([1,1,2])}" stroke-linecap="round"/>')
    for i in range(45):
        x,y=rng.randrange(409,506),rng.randrange(398,616)
        texture.append(f'<path d="M{x} {y}h{rng.randint(5,51)}" stroke="#fff3cb" stroke-width="{rng.randint(1,4)}" opacity="{rng.randint(4,9)/10}" stroke-linecap="round"/>')
    return """
<g class="view viewDawn">
<rect width="720" height="438" fill="url(#pastelSky)"/>
<circle cx="475" cy="201" r="173" fill="url(#sunny)"/><circle cx="475" cy="201" r="44" fill="#fff9dd"/>
<g class="eveningClouds" opacity=".78" fill="#fff4e4">
<path d="M-50 202Q25 174 65 181Q82 139 130 154Q154 127 183 144Q212 150 218 175Q241 163 277 182Q290 192 339 199L189 205Z"/>
<path d="M388 112Q421 102 449 105Q473 77 510 98Q565 64 601 95Q627 94 644 110Q661 108 714 121Z" opacity=".8"/>
<path d="M352 239Q399 225 484 238Q503 216 546 229Q581 183 619 210Q653 185 689 227L749 244L544 248Z"/>
<path d="M227 232H302M375 216h61M391 147h51M214 220h52" stroke="#fff4df" stroke-width="3" stroke-linecap="round"/>
</g>
<path d="M0 409V349Q12 347 70 320Q123 323 150 355L187 343Q208 337 238 359Q301 354 351 388L473 427L6 466Z" fill="#7892ab"/>
<path d="M720 345L676 312Q622 294 581 340Q551 339 535 364Q500 378 488 402L715 445Z" fill="#97a6b2"/>
<rect y="397" width="720" height="233" fill="url(#ocean)"/><path d="M309 399H612" stroke="#eeeace" stroke-width="3"/>
<path d="M0 421L218 407L244 381L210 342L184 357L139 332L117 341L85 322L0 339Z" fill="#577981"/>
<path d="M720 467L584 429L562 412L572 372Q585 363 597 366L600 334L640 357L721 342Z" fill="#4c7a85"/>
<g transform="translate(194 374)"><path d="M-11 19L-6-31H6L12 19Z" fill="#fff2d9"/><path d="M-9 1H10L9-9H-8ZM-6-24H7L6-30H-6Z" fill="#b9563f"/><path d="M-8-31V-45H8V-31Z" fill="#facc70"/><path d="M-12-44L0-56L12-44ZM-11-32H11V-29H-11Z" fill="#343f5c"/><path d="M0-45V-32" stroke="#505879" stroke-width="2"/></g>
<g class="waterShine">""" + ''.join(texture)+"""</g>
<g transform="translate(391 470)"><g class="sail"><path d="M-33 0H28L18 10H-21Z" fill="#8b4c42"/><path d="M-5-74V-3H-33Z" fill="#ffefd3"/><path d="M0-62L25-4H0Z" fill="#f7c398"/><path d="M-3-77V3" stroke="#675b67" stroke-width="2"/></g></g>
<g class="drift"><use href="#bird" transform="translate(251 115) rotate(-13) scale(.77)"/><use href="#bird" transform="translate(273 145) scale(.5)"/><use href="#bird" transform="translate(365 158) rotate(9) scale(.92)"/></g>
<path d="M720 554Q631 534 607 551Q559 518 537 550Q471 551 408 640H720Z" fill="#376f6c"/>
<path d="M22 452Q144 461 180 495Q273 474 354 552L452 642H11Z" fill="#3f7774"/>
</g>"""

def winter():
    rng=Random(624)
    woods=[];spark=[]
    for depth,shade in enumerate(['#425379','#204464','#183452']):
        x=20
        while x<700:
            x+=rng.randint(12,26)
            if depth>0 and 324<x<541:continue
            size=rng.randint(26,54+depth*34)/100
            y=459+depth*57+rng.randint(-12,15)
            woods.append(f'<use href="#fir" transform="translate({x} {y}) scale({size})" fill="{shade}"/>')
    for i in range(76):
        spark.append(f'<circle cx="{rng.randint(5,710)}" cy="{rng.randint(5,360)}" r="{rng.choice([.6,1,1,1.4])}" fill="#e9f6ff" opacity="{rng.randint(24,81)/100}"/>')
    snow=[]
    for n in range(3):
        snow.append(f'<g class="flakes flakes{n}">')
        for i in range(50):
            snow.append(f'<circle cx="{rng.randint(-30,750)}" cy="{rng.randint(-100,655)}" r="{rng.choice([1,1,1.5,2,2.8])}" fill="#f6f9ff" opacity="{rng.randint(24,91)/100}"/>')
        snow.append('</g>')
    return """
<g class="view viewSnow">
<rect width="720" height="634" fill="url(#ice)"/>
<path class="aurora" d="M28 275Q217 228 292 146Q439 78 528 159Q711 263 751 5V-5H17Z" fill="url(#northern)"/>
<path d="M64 244Q237 270 291 205Q431 67 514 112T719 101V4H24Z" fill="url(#northern)" opacity=".65"/>
""" + ''.join(spark) + """
<circle cx="201" cy="170" r="95" fill="url(#moonFog)"/><circle cx="201" cy="170" r="34" fill="#f7f4e7"/>
<path d="M0 373L115 260L199 316L288 218L382 301L473 191L512 234L530 230L645 330L720 276V510H0Z" fill="#7182a3"/>
<path d="M105 275L115 260L160 289L122 281L96 307ZM245 266L288 218L331 256L298 246L290 260L279 251ZM384 301L473 191L512 234L530 230L564 260L508 248L482 233L472 254L455 233L444 269L431 262Z" fill="#c6d8ea"/>
<path d="M0 324L109 303Q227 329 281 383L443 332L537 368L661 265L741 303V510H0Z" fill="#496281"/>
<path d="M0 394Q203 347 363 419Q590 467 720 353V632H0Z" fill="#88a4bd"/>
<path d="M0 461Q110 438 319 485Q493 434 720 468V634H0Z" fill="#ccdeed"/>
""" + ''.join(woods) + """
<path d="M-10 542Q255 501 416 509Q586 484 728 536L722 651H-33Z" fill="#a7bbd6"/>
<circle cx="435" cy="451" r="130" fill="url(#halo)" opacity=".35"/>
<g transform="translate(369 392)">
<path d="M-4 44L50-11L152 26V110L0 118Z" fill="#643d3e"/>
<path d="M0 49L49-11L99 40V111L0 119Z" fill="#94594c"/>
<path d="M106-4V-46H123V4" fill="#443645"/><path d="M103-45H126" stroke="#e0effb" stroke-width="8" stroke-linecap="round"/>
<path d="M-20 51L40-27L121-18L174 39L94 49L45-8L0 55Z" fill="#263753"/>
<path d="M-17 42L41-31L123-23L175 32L98 39L44-18L-12 48Z" fill="#e0e8fa"/>
<path d="M9 60H35V90H9ZM66 60H88V89H66ZM35 22H60V42H35Z" fill="#ffda82"/>
<path d="M110 54H138V83H110Z" fill="#ffb767"/>
<path d="M42 111V65H60V110Z" fill="#503636"/><path d="M21 60V91M77 60V91M123 54V84M10 74H35M66 74H88M110 68H138M47 22V42" stroke="#8b5148" stroke-width="2.6"/>
<path class="chimney" d="M115-54C131-94 102-90 121-133" fill="none" stroke="#eef7ff" stroke-linecap="round" opacity=".24" stroke-width="8"/>
</g>
<path d="M23 504Q192 529 312 511Q504 486 659 540L751 576V644H-20Z" fill="#d8e3f5"/>
<path d="M421 504Q470 523 416 542Q385 551 447 566L521 620L569 631H358Q267 557 388 532Q431 515 408 504Z" fill="#9caac7"/>
<use href="#fir" transform="translate(570 570) scale(1.65)" fill="#203b58"/><use href="#fir" transform="translate(268 563) scale(1.4)" fill="#22344f"/>
<path d="M0 562Q255 570 317 593Q455 581 650 550L732 567V651H0Z" fill="#9fb6d4"/>
""" + ''.join(snow) + '</g>'

def dusk():
    """A short local train runs along a viaduct above the inlet."""
    rng = Random(401)
    glints = []
    for i in range(65):
        y=rng.randint(431,620)
        x=round(rng.gauss(459,(y-400)*.24))
        glints.append(f'<path d="M{x} {y}h{rng.randint(4,31)}" opacity=".{rng.randint(2,8)}"/>')
    homes=[]
    for x in range(70,680,22):
        y=rng.randrange(370,411)
        homes.append(f'<path d="M{x} 428V{y}l12-8 13 8V428Z" fill="#695579"/><path stroke="#ffc279" stroke-width="4" d="M{x+7} {y+7}h4"/>')
    train=[]
    for i in range(3):
        train.append(f'<g transform="translate({i*109} 0)">')
        train.append('<rect width="106" height="32" rx="6" fill="#faac77"/><rect x="2" y="-2" width="102" height="5" rx="2" fill="#513b5c"/><path d="M0 19H106V31H0Z" fill="#b74d4d"/><path d="M0 21H106M9 32h89" stroke="#553857" stroke-width="3"/>')
        for k in range(7):
            x=4+k*14
            train.append(f'<rect x="{x}" y="6" width="12" height="11" rx="1.5" fill="#553b56"/><rect x="{x+1}" y="7" width="10" height="9" rx="1" fill="#ffe7a2"/>')
            if rng.random()>.35:
                train.append(f'<path fill="#7a5058" d="M{x+2} 16q3-8 7 0Z"/>')
        train.append('<path stroke="#632844" d="M18 4v24m14 0V4m42 0v24m14 0V4" fill="none"/><circle cx="13" cy="33" r="4" fill="#49324a"/><circle cx="89" cy="33" r="4" fill="#49324a"/></g>')
    return """
<g class="view viewDusk">
<defs>
 <linearGradient id="peachSky" x2="0" y2="1"><stop stop-color="#474679"/><stop offset=".42" stop-color="#dd778a"/><stop offset=".76" stop-color="#ffbc83"/><stop offset="1" stop-color="#ffde94"/></linearGradient>
 <linearGradient id="inlet" x2="0" y2="1"><stop stop-color="#e6a28a"/><stop offset="1" stop-color="#655786"/></linearGradient>
</defs>
<rect width="720" height="445" fill="url(#peachSky)"/>
<circle cx="465" cy="327" r="164" fill="url(#sunny)" opacity=".63"/>
<circle cx="465" cy="327" r="50" fill="#fff4c3"/>
<g class="eveningClouds">
 <path d="M-30 145Q73 123 117 130T210 124Q243 98 289 113L386 134L244 139L181 151Z" fill="#f6a4a2" opacity=".52"/>
 <path d="M359 201Q429 166 461 178Q509 143 549 169T667 157L761 196L486 194Z" fill="#ffc7ab" opacity=".67"/>
 <path d="M82 232Q201 187 284 221L347 230L200 228Z" fill="#ffd4ad"/>
 <path d="M116 157h143m44-53h55M384 207h126m-20 4h68M196 247h41m196 92h157" stroke="#ffe2b9" stroke-width="3" fill="none" stroke-linecap="round" opacity=".72"/>
</g>
<g class="swifts"><use href="#bird" transform="translate(169 187) scale(.68)"/><use href="#bird" transform="translate(203 171) scale(.51)"/><use href="#bird" transform="translate(241 191) scale(.35)"/></g>
<path d="M0 366L134 302L175 316L213 286L388 377L461 363L562 339L597 314L713 307V447H0Z" fill="#bf7585"/>
<path d="M0 388Q149 291 298 365L399 397L536 358Q654 301 720 342V428H0Z" fill="#916585"/>
""" + ''.join(homes) + """
<rect y="425" width="720" height="207" fill="url(#inlet)"/>
<g class="waterShine" stroke="#ffe7a3" stroke-width="2.5" stroke-linecap="round">""" + ''.join(glints) + """</g>
<g fill="#524263">
 <path d="M0 463H720V476H0ZM130 475h23v139h-23ZM284 475h20v150h-20ZM519 475h20v126h-20ZM646 475h23v123h-23Z"/>
 <path d="M0 461H720M159 460v-75h43m146 75v-75h43m147 75v-75h43" stroke="#483856" stroke-width="4" fill="none"/>
 <path d="M0 402Q71 403 159 385Q253 407 348 385Q448 407 538 385Q628 403 720 387" stroke="#613c5c" stroke-width="2" fill="none"/>
</g>
<g transform="translate(182 425)"><g class="train">
 <path d="M-2 26L-74 9V49Z" fill="#fff0af" opacity=".23"/>
""" + ''.join(train) + """
 <circle cx="3" cy="24" r="3" fill="#fff3ad"/>
</g></g>
<path d="M0 515Q86 469 226 521L354 572L479 548L647 486L720 526V634H0Z" fill="#483753"/>
<path d="M35 576Q126 514 179 546Q213 545 262 591L392 604L522 573Q669 533 710 547V636H35Z" fill="#302d50"/>
</g>"""

def glass_drops():
    rng=Random(998)
    result=[]
    for i in range(19):
        x,y=rng.randrange(126,604),rng.randrange(55,516)
        result.append(f'<g transform="translate({x} {y})"><g class="glassDrop" style="animation-delay:-{i*.87:.2f}s;animation-duration:{rng.randint(8,17)}s"><path d="M0 -23V0" stroke="url(#trail)" stroke-width="1.3"/><path d="M0 -6Q5 1 0 3Q-5 2 0-6" fill="#e4f5ff" opacity=".44"/><path d="M1 0l-.6 1" stroke="white" stroke-linecap="round"/></g></g>')
    return '<g class="glassDrops">'+''.join(result)+'</g>'

def seasons():
    """Small, opt-in accents tied to the calendar in By time mode."""
    rng=Random(736)
    symbols={
      'blossom':'<path d="M0 10Q-10-4-2-9L0-6L3-9Q11-2 0 10" fill="#ffc3cf"/>',
      'summer':'<circle r="11" fill="url(#halo)"/><circle r="2.6" fill="#fff3ad"/>',
      'autumn':'<path d="M0 8Q-10 0-3-10Q12-3 0 8" fill="#f6ac65"/><path d="M0 11L-2-6" stroke="#a3654b" stroke-width=".9"/>',
      'frost':'<path d="M0 -7V7M-6 -4L6 4M-6 4L6 -4" stroke="#f2fbff" stroke-width="1.5" stroke-linecap="round"/>'
    }
    bits=[]
    for key,shape in symbols.items():
        bits.append(f'<g class="season {key}">')
        for i in range(7):
            x=rng.randrange(116,594)
            y=rng.randrange(61,445)
            bits.append(f'<g transform="translate({x} {y}) scale({rng.randint(6,10)/10})"><g class="speck" style="animation-duration:{rng.randrange(8,15)}s;animation-delay:-{rng.randrange(1,24)}s">{shape}</g></g>')
        bits.append('</g>')
    return ''.join(bits)

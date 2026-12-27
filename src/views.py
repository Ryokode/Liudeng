"""Two extra hand-drawn views. They share the foreground and the same window."""
from random import Random

def weather_defs():
    return """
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
<g opacity=".78" fill="#fff4e4">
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
""" + ''.join(texture)+"""
<g transform="translate(391 470)"><path d="M-33 0H28L18 10H-21Z" fill="#8b4c42"/><path d="M-5-74V-3H-33Z" fill="#ffefd3"/><path d="M0-62L25-4H0Z" fill="#f7c398"/><path d="M-3-77V3" stroke="#675b67" stroke-width="2"/></g>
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
<path d="M28 275Q217 228 292 146Q439 78 528 159Q711 263 751 5V-5H17Z" fill="url(#northern)"/>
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
<path d="M115-54C131-94 102-90 121-133" fill="none" stroke="#eef7ff" stroke-linecap="round" opacity=".24" stroke-width="8"/>
</g>
<path d="M23 504Q192 529 312 511Q504 486 659 540L751 576V644H-20Z" fill="#d8e3f5"/>
<path d="M421 504Q470 523 416 542Q385 551 447 566L521 620L569 631H358Q267 557 388 532Q431 515 408 504Z" fill="#9caac7"/>
<use href="#fir" transform="translate(570 570) scale(1.65)" fill="#203b58"/><use href="#fir" transform="translate(268 563) scale(1.4)" fill="#22344f"/>
<path d="M0 562Q255 570 317 593Q455 581 650 550L732 567V651H0Z" fill="#9fb6d4"/>
""" + ''.join(snow) + '</g>'

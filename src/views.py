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
        y=rng.randrange(398,616)
        x=round(rng.gauss(462,8+(y-398)*.24))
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
<g class="waterShine">""" + ''.join(texture)+"""</g>
<path d="M0 434L125 405L170 388L211 386L238 374L273 381L283 401L302 413L264 417L173 419L126 438Z" fill="#446577"/>
<path d="M109 401L155 373L183 380L205 370L231 374L243 368L272 377L279 386L233 382L197 397L155 391Z" fill="#5c9286"/>
<path d="M201 396L233 382L221 406L186 414ZM242 387L267 385L278 399L249 411Z" fill="#68868b"/>
<path d="M720 467L584 429L562 412L572 372Q585 363 597 366L600 334L640 357L721 342Z" fill="#4c7a85"/>
<path d="M122 421Q215 414 249 419L307 414M264 426h32m-67 5h43M552 417l50 20" stroke="#e1f6e9" stroke-width="2.5" fill="none" stroke-linecap="round"/>
<g transform="translate(243 379)">
<path d="M-16 2L-9-42H9L16 2Z" fill="#fffae6"/><path d="M-13-11H14L12-21H-12ZM-10-32H10L9-41H-9Z" fill="#db694f"/>
<path d="M-16 2L-9-42H-3L-4 2Z" fill="#384765" opacity=".24"/>
<path d="M-3 2V-7H3V2M-12-42V-58H12V-42Z" fill="#394964"/>
<path d="M-9-45V-55H9V-45Z" fill="#ffe298"/>
<path d="M-15-57L0-67L15-57ZM-16-43H16V-39H-16Z" fill="#ab5146"/>
<path d="M0-68V-72M0-55V-45M-16-41V-48H16V-41" fill="none" stroke="#374967" stroke-width="1.7"/>
<circle cy="-50" r="25" fill="url(#halo)" opacity=".74"/>
<path d="M-46 4V-10H-19V3Z" fill="#f5dfc4"/><path d="M-50-9L-43-17H-23L-15-9Z" fill="#b85743"/><path d="M-39-5H-34V1H-39ZM-29-5H-24V1H-29Z" fill="#446577"/>
</g>
<path d="M341 483Q382 487 423 483M373 491h36m-27 6h14" stroke="#e1f3dc" stroke-width="2.6" opacity=".74" fill="none" stroke-linecap="round"/>
<g transform="translate(391 470)"><g class="sail"><path d="M-3-77L14-73L-3-69Z" fill="#ce6450"/><path d="M-33 0H28L18 10H-21Z" fill="#8b4c42"/><path d="M-5-74V-3H-33Z" fill="#ffefd3"/><path d="M0-62L25-4H0Z" fill="#f7c398"/><path d="M-3-77V3" stroke="#675b67" stroke-width="2"/></g></g>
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
<path d="M72 213Q190 264 311 162T539 116T701 43" stroke="#8ff9db" stroke-width="5" opacity=".18" fill="none"/>
<path d="M72 219Q190 270 311 168T539 122T701 49V-15H72Z" fill="url(#northern)" opacity=".7"/>
<path d="M0 373L115 260L199 316L288 218L382 301L473 191L512 234L530 230L645 330L720 276V510H0Z" fill="#7182a3"/>
<path d="M105 275L115 260L160 289L122 281L96 307ZM245 266L288 218L331 256L298 246L290 260L279 251ZM384 301L473 191L512 234L530 230L564 260L508 248L482 233L472 254L455 233L444 269L431 262Z" fill="#c6d8ea"/>
<path d="M473 191L512 234L530 230L645 330L530 296L500 268L529 319L468 280L482 234ZM288 218L382 301L354 338L312 287L318 307L286 280Z" fill="#445e85" opacity=".54"/>
<path d="M0 324L109 303Q227 329 281 383L443 332L537 368L661 265L741 303V510H0Z" fill="#496281"/>
<path d="M120 358L192 340L255 372L302 386L411 348L468 359L432 356L389 376L397 364L299 402Z" fill="#91abc6" opacity=".45"/>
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
<path d="M7 53H97M7 64H97M7 76H97M7 88H97M7 100H97M102 51H151M102 63H151M102 75H151M102 87H151M102 99H151" stroke="#432f40" stroke-width="2" opacity=".34"/>
<path d="M96 37L102 53L105 37L109 46L113 37L146 35L152 48L155 34Z" fill="#e0e8fa"/>
<circle cx="48" cy="34" r="32" fill="url(#halo)" opacity=".58"/>
<circle cx="22" cy="76" r="40" fill="url(#halo)" opacity=".64"/>
<circle cx="78" cy="76" r="40" fill="url(#halo)" opacity=".64"/>
<path d="M9 60H35V90H9ZM66 60H88V89H66ZM35 22H60V42H35Z" fill="#ffda82"/>
<path d="M110 54H138V83H110Z" fill="#ffb767"/>
<path d="M42 111V65H60V110Z" fill="#503636"/><path d="M21 60V91M77 60V91M123 54V84M10 74H35M66 74H88M110 68H138M47 22V42" stroke="#8b5148" stroke-width="2.6"/>
<path class="chimney" d="M115-54C131-94 102-90 121-133" fill="none" stroke="#eef7ff" stroke-linecap="round" opacity=".24" stroke-width="8"/>
</g>
<path d="M23 504Q192 529 312 511Q504 486 659 540L751 576V644H-20Z" fill="#d8e3f5"/>
<path d="M421 504Q470 523 416 542Q385 551 447 566L521 620L569 631H358Q267 557 388 532Q431 515 408 504Z" fill="#9caac7"/>
<ellipse cx="420" cy="511" rx="81" ry="19" fill="url(#halo)" opacity=".54"/>
<g fill="#7388a8" opacity=".79" transform="rotate(-19 420 513)">
<ellipse cx="419" cy="510" rx="2" ry="1.4"/><ellipse cx="426" cy="514" rx="2.4" ry="1.6"/><ellipse cx="419" cy="519" rx="3" ry="1.8"/></g>
<path d="M280 520L374 507M281 531L374 518M301 511V540M342 505V531M372 499V525" stroke="#67576a" stroke-width="5" stroke-linecap="round"/>
<path d="M280 517L374 504M281 528L374 515M297 510H305M338 504H346M368 498H376" stroke="#f4faff" stroke-width="3.5" stroke-linecap="round"/>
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
<circle cx="465" cy="346" r="164" fill="url(#sunny)" opacity=".63"/>
<circle cx="465" cy="346" r="38" fill="#fff4c3"/>
<g class="eveningClouds">
 <path d="M-30 145Q73 123 117 130T210 124Q243 98 289 113L386 134L244 139L181 151Z" fill="#f6a4a2" opacity=".52"/>
 <path d="M359 201Q429 166 461 178Q509 143 549 169T667 157L761 196L486 194Z" fill="#ffc7ab" opacity=".67"/>
 <path d="M82 232Q201 187 284 221L347 230L200 228Z" fill="#ffd4ad"/>
 <path d="M116 157h143m44-53h55M384 207h126m-20 4h68M196 247h41m196 92h157" stroke="#ffe2b9" stroke-width="3" fill="none" stroke-linecap="round" opacity=".72"/>
</g>
<path d="M100 260Q162 244 198 255Q231 237 276 259L357 272L177 269ZM359 253L437 243Q479 227 529 247L621 258L509 260Z" fill="#ffd5aa" opacity=".53"/>
<path d="M127 267h137m114-8h86m38 4h76M396 334h89m-20 9h72" stroke="#fff0be" stroke-width="2" stroke-linecap="round" opacity=".7"/>
<g class="swifts"><use href="#bird" transform="translate(169 187) scale(.68)"/><use href="#bird" transform="translate(203 171) scale(.51)"/><use href="#bird" transform="translate(241 191) scale(.35)"/></g>
<path d="M0 366L134 302L175 316L213 286L388 377L461 363L562 339L597 314L713 307V447H0Z" fill="#bf7585"/>
<path d="M0 388Q149 291 298 365L399 397L536 358Q654 301 720 342V428H0Z" fill="#916585"/>
""" + ''.join(homes) + """
<rect y="425" width="720" height="207" fill="url(#inlet)"/>
<g class="waterShine" stroke="#ffe7a3" stroke-width="2.5" stroke-linecap="round">""" + ''.join(glints) + """</g>
<path d="M160 433H596M198 440h115m31 2h52m102 2h52M243 509h74m36 9h58m72-9h86m-234 16h37m103 6h48" stroke="#ffd1a3" opacity=".56" stroke-width="2" stroke-linecap="round"/>
<g fill="#524263">
 <path d="M0 463H720V476H0ZM130 475h23v139h-23ZM284 475h20v150h-20ZM519 475h20v126h-20ZM646 475h23v123h-23Z"/>
 <path d="M0 461H720M159 460v-75h43m146 75v-75h43m147 75v-75h43" stroke="#483856" stroke-width="4" fill="none"/>
 <path d="M0 402Q71 403 159 385Q253 407 348 385Q448 407 538 385Q628 403 720 387" stroke="#613c5c" stroke-width="2" fill="none"/>
</g>
<path d="M0 462H720M0 476H720" stroke="#392f50" stroke-width="3"/>
<path d="M0 466H720" stroke="#e49276" stroke-width="2"/>
<path d="M150 475l25 23h84l25-23m20 0 24 23h166l25-23m20 0 22 23h64l21-23" fill="none" stroke="#524263" stroke-width="5"/>
<path d="M351 476l24 21 24-21 24 21 24-21 24 21 23-21M176 476l21 21 21-21 21 21 21-21" fill="none" stroke="#524263" stroke-width="3"/>
<g transform="translate(182 425)"><g class="train">
 <path d="M-2 26L-74 9V49Z" fill="#fff0af" opacity=".23"/>
""" + ''.join(train) + """
 <path d="M131-2L143-16L162-26L181-16L157-2M154-27H173" fill="none" stroke="#45354e" stroke-width="2.5"/>
 <circle cx="3" cy="24" r="19" fill="url(#halo)"/>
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


def summer_fields():
    rng = Random(420)
    paddies = ''.join(f'<path d="M{318+i*9} 438 L{92+i*31} 644" stroke="#f5db74" stroke-width="3" opacity=".54"/>' for i in range(-10,28))
    trees = ''.join(f'<circle cx="{x}" cy="{rng.randint(402,416)}" r="{rng.randint(8,21)}" fill="{rng.choice(["#397569","#4d9274","#36776c"])}"/>' for x in range(0,730,11))
    return """
<g class="view viewSummer">
<defs><linearGradient id="julySky" x2="0" y2="1"><stop stop-color="#388ac5"/><stop offset=".65" stop-color="#ace6e8"/><stop offset="1" stop-color="#fff4bd"/></linearGradient>
<linearGradient id="julyField" x2=".2" y2="1"><stop stop-color="#e4dc76"/><stop offset="1" stop-color="#75a25a"/></linearGradient></defs>
<path fill="url(#julySky)" d="M0 0H720V455H0Z"/>
<g class="julyCloud" fill="#fff9e5">
<path d="M275 276Q296 249 354 248Q349 202 404 204C392 173 420 140 455 150C467 79 554 87 566 146Q642 116 646 193Q711 195 720 252L720 278Z"/>
<path fill="#dae9ef" d="M286 273Q329 254 371 257Q365 220 422 218Q438 171 493 198Q529 148 569 198Q631 187 624 236L720 253V279Z"/>
<path d="M33 184Q75 163 122 172Q160 144 202 173L266 182Z"/>
</g>
<path fill="#7eb2af" d="M0 307L120 349L193 328L291 368L420 319L532 361L637 322L720 341V435H0Z"/>
<path fill="#50968a" d="M0 383Q114 324 236 388T500 371Q595 342 720 392V445H0Z"/>
""" + trees + """
<path fill="url(#julyField)" d="M0 414H720V640H0Z"/>
""" + paddies + """
<path stroke="#679259" fill="none" stroke-width="5" d="M0 434L720 432M0 484L720 458M0 574L720 517"/>
<path fill="#ffe0aa" d="M368 417L391 417L708 637H564Z"/>
<path fill="#387575" d="M399 417H405L720 586V614Z"/>
<path fill="#fff0c3" d="M413 383H505V417H413Z"/><path fill="#5f6472" d="M398 386L425 360H487L520 386Z"/>
<path stroke="#5a7778" stroke-width="12" d="M432 395V417M458 395V409M482 395V409"/>
<g stroke="#34475a" fill="none"><path stroke-width="8" d="M207 189L215 535"/><path stroke-width="5" d="M164 206L249 202M176 231L245 229"/>
<path d="M0 163Q133 222 179 204Q381 312 616 235T800 230M0 192Q124 245 234 203Q411 302 728 222M0 221Q138 269 227 230Q406 330 726 245" stroke-width="2"/></g>
<g class="julyBirds" fill="none" stroke="#213b56" stroke-width="3" stroke-linecap="round"><path d="M369 143q10-4 17 5q4-10 15-11M402 158q5-4 12 3q4-8 9-8"/></g>
</g>"""


def midnight_city():
    rng = Random(105)
    skyline = []
    position = 0
    for layer, step in enumerate([29, 55, 89]):
        # The windows of one row of buildings never overlap. Animate each phase
        # together, below the next row, preserving the original one-in-three offset.
        phases = {'cityPulse': [], 'cityPulse early': []}
        for x in range(-14,720,step):
            y = rng.randint(245,355)+layer*65
            color = ['#494379','#282f61','#171f42'][layer]
            skyline.append(f'<path fill="{color}" d="M{x} {y}h{step-3}V636H{x}Z"/>')
            position += 1
            for yy in range(y+9,min(607,y+153),16):
                for xx in range(x+6,x+step-8,13):
                    if rng.random() < .42:
                        lamp = rng.choice(['#ffc18d','#75cce0','#ae98ff','#fe9ca9'])
                        position += 1
                        rect = f'<rect x="{xx}" y="{yy}" width="7" height="5" fill="{lamp}"'
                        if rng.random()<.1:
                            phases['cityPulse' if position % 3 else 'cityPulse early'].append(rect+'/>')
                        else:
                            skyline.append(rect+' opacity=".72"/>')
        for cls, windows in phases.items():
            if windows:
                skyline.append(f'<g class="{cls}" opacity=".72">' + ''.join(windows) + '</g>')
    return """
<g class="view viewCity">
<defs><linearGradient id="midnightSky" x2="0" y2="1"><stop stop-color="#101632"/><stop offset=".56" stop-color="#443c81"/><stop offset="1" stop-color="#e17a9b"/></linearGradient></defs>
<path fill="url(#midnightSky)" d="M0 0H720V431H0Z"/>
<circle cx="206" cy="178" r="65" fill="url(#halo)" opacity=".45"/>
<path fill="#fff6ce" d="M211 149A30 30 0 1 0 231 199A31 31 0 0 1 211 149"/>
<path fill="#9081b5" opacity=".35" d="M80 208L295 196L156 213ZM363 176L682 165L526 184Z"/>
<g stroke="#fa92a1" fill="none"><path d="M437 370L471 159L493 380M448 300L488 271L457 232L477 210" stroke-width="4"/>
<path d="M470 191V118M444 247H494" stroke-width="3"/><circle class="cityPulse" cx="470" cy="117" r="4" fill="#ffc3a1"/></g>
""" + ''.join(skyline) + """
<path d="M-10 541L733 406" stroke="#111833" stroke-width="32"/>
<path d="M-10 532L733 397" stroke="#74d6ef" stroke-width="3"/>
<g class="nightBus" transform="translate(0 0)"><path fill="#e37e89" d="M18 509l94-17 3 16-94 17Z"/><path stroke="#fff1bb" stroke-dasharray="8 3" stroke-width="6" d="M24 515l84-15"/></g>
<path d="M523 377V491" stroke="#111a38" stroke-width="32"/><path d="M523 384V483" stroke="#ff7caf" stroke-width="16" stroke-dasharray="11 6"/>
</g>"""

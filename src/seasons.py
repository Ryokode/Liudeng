"""Four small foreground studies for the same window. Drawing units are 1/720 of its width."""
from random import Random

# The two boughs frame the view without covering the center or the cat.
BRANCH = """
<path d="M706 179Q639 148 570 144Q515 121 464 113L403 78L467 109Q522 114 570 135Q631 139 706 154Z"/>
<path d="M600 145L570 104L511 67L531 32L516 66L578 100L613 147Z"/>
<path d="M569 139L537 163L502 217L511 184L529 165L492 158L537 157L556 138Z"/>
<path d="M662 150Q604 191 594 231L557 259L591 227Q600 184 643 150Z"/>
<path d="M479 114L455 88L451 54L459 86L489 114Z"/>
<g transform="translate(-42 -45)"><path d="M36 459Q80 431 131 411L172 385L225 365L256 337L230 368L177 390L138 417Q86 445 36 481Z"/>
<path d="M120 424L136 371L125 325L142 367L179 337L144 374L129 423Z"/>
<path d="M146 406L191 415L239 395L216 410L241 425L211 413L192 420L142 411Z"/></g>
"""
TWIGS = [(412,83,-75),(445,102,-20),(451,61,-38),(478,111,15),(512,67,25),
         (528,37,12),(549,86,37),(570,104,-19),(565,140,-22),(532,160,10),
         (501,158,-73),(508,198,21),(501,218,-26),(594,143,29),(612,189,74),
         (593,227,12),(564,254,15),(125,344,-35),(139,372,-68),(168,349,4),
         (126,415,32),(166,392,-58),(203,375,22),(246,349,12),(189,418,8),
         (228,403,58),(237,421,67)]

def symbols():
    parts=['<defs><g id="bough">'+BRANCH+'</g>']
    parts.append("""<g id="cherryPetal">
    <path d="M0 0Q-10 -5 -6 -14Q-5 -17 -2 -17L0 -14L2 -17Q8 -16 7 -10Q7 -4 0 0" fill="currentColor"/>
    <path d="M0 0Q-4 -4 -3 -9L0 -6L3 -9Q4 -4 0 0" fill="#e47f9b" opacity=".56"/>
    </g>""")
    parts.append('<g id="cherry">'+''.join(f'<use href="#cherryPetal" transform="rotate({i*72})"/>' for i in range(5))+"""
    <circle r="3" fill="#c86076"/><path d="M-4 -2L0 1L5 -3M0 1L1 -6" fill="none" stroke="#fff1ac" stroke-width="1.3"/>
    <g fill="#ffd690"><circle cx="-4" cy="-2" r="1.6"/><circle cx="5" cy="-3" r="1.6"/><circle cx="1" cy="-6" r="1.6"/></g></g>""")
    parts.append("""<g id="bud">
     <path d="M0 2Q-6 -19 7 -23Q17 -21 10 -9Z" fill="#eb8fa7"/>
     <path d="M0 3L-3 -10L3 -5L10 -8Z" fill="#95506a"/>
    </g>
    <g id="elm">
     <path d="M0 0Q-20 -20 2 -42Q22 -23 0 0" fill="currentColor"/>
     <path d="M0 0Q-20 -20 2 -42Z" fill="#0f4961" opacity=".36"/>
     <path d="M0 7L1 -31M1 -15L9 -25M1 -10L-7 -19" fill="none" stroke="#e6e9a6" stroke-width="1.2" opacity=".6"/>
    </g>
    <g id="maple">
     <path d="M0 -27L4 -12L10 -17L9 -7L21 -11L16 -2L23 0L11 6L14 11L2 9L-1 13L-4 9L-15 11L-12 6L-24 0L-16 -2L-22 -11L-9 -7L-10 -17L-4 -12Z" fill="currentColor"/>
     <path d="M0 -27V8L-15 11L-12 6L-24 0L-16 -2L-22 -11L-9 -7L-10 -17L-4 -12Z" fill="#842b47" opacity=".22"/>
     <path d="M-3 24Q1 11 0 -17M0 6L-14 -5M0 6L13 -5" fill="none" stroke="#ffcf76" stroke-width="1.6" stroke-linecap="round"/>
    </g>
    <radialGradient id="insectGlow"><stop stop-color="#ffffae" stop-opacity=".84"/><stop offset=".36" stop-color="#e7fc87" stop-opacity=".28"/><stop offset="1" stop-color="#bbfc7c" stop-opacity="0"/></radialGradient>
    <g id="firefly"><circle r="19" fill="url(#insectGlow)"/><circle r="2.5" fill="#fff5a3"/></g>
    <g id="snowStar"><path d="M0 -7V7M-6 -4L6 4M-6 4L6 -4" stroke="#f4fcff" stroke-width="1.7" stroke-linecap="round"/></g>
    </defs>""")
    return ''.join(parts)

def leaf(symbol,x,y,angle,scale,color):
    return f'<use href="#{symbol}" color="{color}" transform="translate({x} {y}) rotate({angle}) scale({scale:.2f})"/>'

def canopy(season,rng):
    colors={
        'blossom':['#ffacc6','#ffd8dd','#ffedec','#ffbfd4'],
        'summer':['#27625e','#4c9575','#86b86b','#a6c973'],
        'autumn':['#c94b36','#f68342','#f6b643','#e55b37']
    }
    art=['<use href="#bough" fill="#55374b"/>']
    if season=='frost':
        return ''.join(art)+"""
        <g fill="none" stroke="#b5d4ef" stroke-width="8" stroke-linecap="round">
          <path d="M641 140Q613 132 570 135Q520 111 472 110M567 100L521 69M639 157Q606 179 598 215M532 157L506 156"/>
          <path transform="translate(-42 -45)" d="M107 417L134 407L171 384L221 365M150 408L191 415L209 407"/>
        </g>
        <g stroke="#f5fdff" stroke-linecap="round" fill="none">
          <path stroke-width="5" d="M642 136Q612 129 571 132Q512 106 468 107M559 90L527 68M133 337L171 323M159 407L188 412"/>
          <path stroke-width="3" d="M510 107L511 123M517 109L518 119M587 134L586 153M163 326L162 339"/>
        </g>
        <path d="M70 633V608Q114 587 164 602Q185 593 232 603Q277 604 309 599L337 599Q410 593 461 606Q486 601 512 605Q603 580 658 598V633Z" fill="#bdd5ee"/>
        <path d="M70 611Q111 587 163 602Q187 592 235 602Q272 604 315 598Q379 586 461 606Q477 599 512 605Q606 576 662 599L661 612Q559 595 521 617Q467 623 405 608Q312 615 217 612Q148 614 70 621Z" fill="#f2f8ff"/>
        <g stroke="#eaf6ff" stroke-linecap="round" fill="none" opacity=".91">
          <path stroke-width="6" d="M99 292Q166 282 204 292L225 292M269 291L301 291M334 292Q404 282 455 292M476 292H534Q579 275 622 291"/>
          <path stroke-width="3" d="M104 290L175 287M338 289L405 286M550 286L603 284"/>
        </g>"""
    # Small darker leaves at the back, larger illuminated tips at the front.
    for i,(x,y,angle) in enumerate(TWIGS):
        if x<300:
            x-=42
            y-=45
        palette=colors[season]
        if season=='blossom':
            art.append(leaf('elm',x,y,angle+65,.53,'#819368'))
            for dx,dy,scale in [(-9,0,.78),(8,-8,.94),(7,11,.68)]:
                art.append(leaf('cherry',x+dx,y+dy,rng.randrange(72),scale*rng.uniform(.72,1.1),rng.choice(palette)))
            if i%2:
                art.append(leaf('bud',x-12,y-9,angle,.83,'#eeafbc'))
        elif season=='summer':
            for j in range(4):
                art.append(leaf('elm',x,y,angle-88+j*52+rng.randint(-8,8),rng.uniform(.67,1.16),palette[j]))
        else:
            for j in range(3):
                art.append(leaf('maple',x+rng.randint(-12,15),y+rng.randint(-9,11),
                                angle+40*j,rng.uniform(.6,.99),palette[(i+j)%4]))
    return ''.join(art)

def seasons():
    rng=Random(736)
    effects={
      'blossom':('cherryPetal',['#fff0ee','#ffabc9','#ffd3e0'],14),
      'summer':('firefly',['#fffaae'],11),
      'autumn':('maple',['#f48237','#fec750','#e94d30'],10),
      'frost':('snowStar',['#f4faff'],10)
    }
    bits=[symbols()]
    for key,(symbol,colors,count) in effects.items():
        bits.append(f'<g class="season {key}"><g class="canopy">'+canopy(key,rng)+'</g>')
        bits.append('<g class="seasonAir">')
        for i in range(count):
            x=rng.randrange(153,589)
            y=rng.randrange(290,494) if key=='summer' else rng.randrange(55,480)
            scale=rng.uniform(.39,.65) if key=='autumn' else rng.uniform(.62,1.04)
            angle=rng.randrange(-170,170)
            duration=rng.randrange(7,14)
            shape=leaf(symbol,0,0,angle,scale,rng.choice(colors))
            bits.append(f'<g transform="translate({x} {y})"><g class="speck" style="animation-duration:{duration}s;animation-delay:-{rng.randrange(1,80)/10}s">{shape}</g></g>')
        if key=='frost':
            for layer in range(3):
                bits.append(f'<g class="snowDust" style="animation-duration:{11+layer*3}s;animation-delay:-{layer*5+1}s">')
                for _ in range(26):
                    bits.append(f'<circle cx="{rng.randrange(97,631)}" cy="{rng.randrange(10,566)}" r="{rng.uniform(1,3):.1f}" fill="#f3fcff" opacity="{rng.uniform(.42,.96):.2f}"/>')
                bits.append('</g>')
        bits.append('</g></g>')
    return ''.join(bits)

"""Hand-drawn surrounds for the wide and tall immersive view.
Coordinates extend the original 720 x 900 window without stretching its artwork.
"""
from random import Random

def extension():
    rng=Random(8233)
    book_colors=['#8c5a69','#385675','#bf7758','#426b73','#c49975','#606392','#976578']
    books=[]
    x=-388
    while x<-73:
        h=rng.randint(92,149)
        w=rng.randint(14,32)
        color=rng.choice(book_colors)
        books.append(f'<g transform="translate({x} 490)"><rect y="-{h}" width="{w}" height="{h}" rx="3" fill="{color}"/><path stroke="#ffdead" opacity=".68" d="M3 -{h-14}h{w-6}M3 -14h{w-6}M3 -18h{w-6}" stroke-width="2"/><path stroke="#172541" opacity=".4" d="M1 -{h}V0" stroke-width="3"/></g>')
        x+=w+1
    marks=[]
    for deg in range(0,360,30):
        marks.append(f'<path d="M0 -73v8" transform="rotate({deg})" stroke="#524e6a" stroke-width="4" stroke-linecap="round"/>')
    fairy=[]
    for i in range(1,10):
        x=720+i*48
        y=40+i*31-i*i*2.5
        fairy.append(f'<g transform="translate({x} {y})"><circle r="36" class="glow" fill="url(#halo)"/><path d="M0 0v10" stroke="#554a4b" stroke-width="4"/><ellipse class="lamp" cy="14" rx="5" ry="7" fill="#ffdc9e"/></g>')
    return """
<g class="surround">
<defs>
 <linearGradient id="wallWash" x2="0" y2="1"><stop stop-color="#121e37"/><stop offset="1" stop-color="#324567"/></linearGradient>
 <pattern id="panelWall" width="76" height="780" patternUnits="userSpaceOnUse"><path d="M1 0V780" stroke="#bccde3" stroke-width="1" opacity=".07"/></pattern>
 <linearGradient id="woodEdge" x2="0" y2="1"><stop stop-color="#614959"/><stop offset="1" stop-color="#312a41"/></linearGradient>
</defs>
<rect x="-2100" y="-600" width="4920" height="2500" fill="#172741"/>
<rect x="-2100" y="-80" width="4920" height="746" fill="url(#wallWash)"/>
<rect x="-2100" y="0" width="4920" height="666" fill="url(#panelWall)"/>
<rect x="-2100" y="665" width="4920" height="236" fill="url(#desk)"/>
<path d="M-2100 666H2820M-2100 747H2820M-2100 868H2820" stroke="#231f38" opacity=".5" stroke-width="3"/>
<rect x="-2100" y="900" width="4920" height="36" fill="url(#woodEdge)"/>
<path d="M-2100 900H2820" stroke="#cc9082" stroke-width="4" opacity=".32"/>
<path d="M-2100 937H2820" stroke="#101930" stroke-width="15"/>
<rect x="47" y="970" width="626" height="334" rx="17" fill="#2c334e"/>
<rect x="56" y="979" width="608" height="100" rx="12" fill="#3b4059"/>
<path d="M300 1012h120v23H300z" fill="url(#woodEdge)"/><path d="M311 1018h96" stroke="#c89871" stroke-width="4"/>
<path d="M-2100 -74H2820V-41H-2100Z" fill="#232e4e"/>
<path d="M-13 -12H734V0H-13ZM-13 0H0V641H-13ZM720 0H733V641H720Z" fill="#576580"/>
<path d="M-400 493H-34V513H-400Z" fill="#85575a"/><path d="M-400 513H-34" stroke="#553a50" stroke-width="8"/>
<path d="M-386 520v48l53-48m217 0 46 48v-48" fill="#182541"/>
""" + ''.join(books) + """
<g transform="translate(-302 131) rotate(-5)">
 <rect x="-6" y="7" width="158" height="180" rx="4" fill="#0b1637" opacity=".45"/>
 <rect width="158" height="180" rx="4" fill="#e2c7ac"/>
 <rect x="11" y="12" width="136" height="138" fill="#62779c"/>
 <circle cx="101" cy="53" r="22" fill="#ffdf99"/>
 <path d="M11 94L56 51L112 118L147 92V150H11Z" fill="#91a3b4"/>
 <path d="M11 127L54 87L88 122L127 90L147 111V150H11Z" fill="#385666"/>
 <path d="M53 -2h45" stroke="#cc9175" stroke-width="16"/>
</g>
<g transform="translate(-116 221) rotate(8)">
 <rect width="84" height="85" rx="4" fill="#e0b291"/><path d="M31 34q10-13 16 0q10-13 15 1q0 10-15 18Q29 42 31 34" fill="#b86060"/>
 <circle cx="42" cy="7" r="5" fill="#af6056"/>
</g>
<path d="M721 40Q968 197 1214 96" fill="none" stroke="#142033" stroke-width="4"/>
""" + ''.join(fairy) + """
<g transform="translate(953 283)">
 <circle r="98" cy="6" fill="#1e2c47"/>
 <circle r="95" fill="#815c5b"/><circle r="85" fill="#dfc5a9" stroke="#c58970" stroke-width="4"/>
""" + ''.join(marks) + """
 <path id="hourHand" d="M0 0V-41" stroke="#463c55" stroke-linecap="round" stroke-width="8"/>
 <path id="minuteHand" d="M0 0V-58" stroke="#564457" stroke-linecap="round" stroke-width="5"/>
 <circle r="6" fill="#ba6e59"/>
</g>
<g transform="translate(844 686)">
 <ellipse rx="125" ry="15" opacity=".45" fill="#151c31"/>
 <path d="M0 -37Q8 -210 -82 -272M0 -37Q41 -187 6 -243M9 -50Q37 -175 99 -195" stroke="#183d4b" fill="none" stroke-width="6"/>
 <g fill="#306676" stroke="#254b5e" stroke-width="2">
  <path d="M-36 -219Q-99 -194 -89 -287Q-33 -270 -36 -219M-16 -156Q-57 -131 -104 -196Q-43 -204 -16 -156M3 -88Q-32 -64 -79 -124Q-14 -129 3 -88"/>
  <path d="M17 -182Q-43 -226 15 -279Q51 -230 17 -182M17 -137Q31 -220 92 -220Q81 -142 17 -137M25 -105Q67 -162 140 -125Q85 -71 25 -105M72 -179Q113 -245 153 -200Q153 -166 72 -179"/>
 </g>
 <path d="M-73 -99H73L57 -4Q0 9 -57 -4Z" fill="#ad6e67"/>
 <path d="M5 -99H73L57 -4Q34 1 5 1Z" fill="#7a5664"/>
 <rect x="-80" y="-116" width="160" height="25" rx="6" fill="#cd8c74"/>
 <path d="M-60 -65H59M-58 -58H58" stroke="#e9b194" stroke-width="3"/>
</g>
<g transform="translate(778 769) rotate(3)">
 <rect width="211" height="65" rx="7" fill="#18243d"/>
 <rect y="-8" width="211" height="63" rx="5" fill="#dfc7ae"/>
 <path d="M0 0l105 34 106-34" fill="none" stroke="#b68e81" stroke-width="3"/>
 <circle cx="105" cy="32" r="13" fill="#af5a56"/>
</g>
</g>"""

# Paket logo: the data packet dashing past a firewall ring of red scanners. python3 logo.py -> logo.svg + PNGs
import math, random, asyncio, os
R=random.Random(7); K=os.path.dirname(os.path.abspath(__file__))
OUT='#04100a'
# scanner ring: red orbs on an orbit, like sesame on the gull's simit
orbs=''
for i in range(14):
    a=-math.pi/2+i*2*math.pi/14+R.uniform(-.05,.05); r=176
    x,y=256+math.cos(a)*r,240+math.sin(a)*r
    if math.hypot(x-391,y-127)<46: continue
    big=i%3==0
    rr=15 if big else 10
    orbs+=f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{rr+9}" fill="#ff3b5c" opacity=".18"/><circle cx="{x:.1f}" cy="{y:.1f}" r="{rr}" fill="url(#o)" stroke="{OUT}" stroke-width="6"/><circle cx="{x-rr*.3:.1f}" cy="{y-rr*.3:.1f}" r="{rr*.32:.1f}" fill="#ffd0d8"/>'
# faint binary inside the disc
bits=''
for c in range(11):
    for r_ in range(10):
        x=126+c*26; y=128+r_*26
        if (x-256)**2+(y-240)**2<128**2 and R.random()<.55:
            bits+=f'<text x="{x}" y="{y}" fill="#2ef59a" opacity="{R.uniform(.05,.16):.2f}" font-family="Menlo,Consolas,monospace" font-size="16" font-weight="700">{R.choice("01")}</text>'
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>
<radialGradient id="d" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#0f4a33"/><stop offset="1" stop-color="#072117"/></radialGradient>
<radialGradient id="o" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff8aa0"/><stop offset=".55" stop-color="#ff3b5c"/><stop offset="1" stop-color="#b3122f"/></radialGradient>
<linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7dffc4"/><stop offset=".45" stop-color="#2ef59a"/><stop offset="1" stop-color="#11a865"/></linearGradient>
<linearGradient id="k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#f0a92e"/></linearGradient>
<filter id="gl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter></defs>
<rect width="512" height="512" fill="#050d09"/>
<circle cx="256" cy="240" r="150" fill="url(#d)"/>{bits}
<circle cx="256" cy="240" r="176" fill="none" stroke="#ff3b5c" stroke-opacity=".28" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round"/>
{orbs}
<!-- speed lines -->
<g stroke="#2ef59a" stroke-linecap="round" stroke-width="12" opacity=".85"><path d="M70 228H128"/><path d="M52 274H118"/><path d="M84 320H134"/></g>
<!-- glow under the packet -->
<rect x="160" y="150" width="200" height="200" rx="44" fill="#2ef59a" opacity=".35" filter="url(#gl)" transform="rotate(-8 260 250)"/>
<g transform="rotate(-8 260 250)">
  <!-- body: a rounded packet with a header tab -->
  <path d="M184 150H300L360 150Q372 150 372 162V318Q372 350 340 350H180Q148 350 148 318V186Q148 150 184 150Z" fill="url(#p)" stroke="{OUT}" stroke-width="12" stroke-linejoin="round"/>
  <path d="M148 196H372" stroke="{OUT}" stroke-width="10" opacity=".9"/>
  <rect x="166" y="164" width="44" height="18" rx="6" fill="{OUT}" opacity=".85"/><rect x="220" y="164" width="22" height="18" rx="6" fill="{OUT}" opacity=".55"/>
  <!-- face -->
  <ellipse cx="236" cy="262" rx="30" ry="34" fill="#f4fffa" stroke="{OUT}" stroke-width="9"/>
  <ellipse cx="306" cy="262" rx="30" ry="34" fill="#f4fffa" stroke="{OUT}" stroke-width="9"/>
  <circle cx="248" cy="266" r="14" fill="{OUT}"/><circle cx="318" cy="266" r="14" fill="{OUT}"/>
  <circle cx="253" cy="260" r="5" fill="#fff"/><circle cx="323" cy="260" r="5" fill="#fff"/>
  <path d="M206 224Q232 214 258 228" stroke="{OUT}" stroke-width="10" stroke-linecap="round" fill="none"/>
  <path d="M284 228Q310 214 336 224" stroke="{OUT}" stroke-width="10" stroke-linecap="round" fill="none"/>
  <path d="M258 318Q276 330 296 316" stroke="{OUT}" stroke-width="9" stroke-linecap="round" fill="none"/>
</g>
<!-- the key it is after -->
<circle cx="391" cy="127" r="44" fill="#ffd666" opacity=".16"/><g transform="rotate(45 391 127)"><rect x="369" y="105" width="44" height="44" rx="9" fill="url(#k)" stroke="{OUT}" stroke-width="9"/><rect x="384" y="120" width="14" height="14" rx="3" fill="{OUT}"/></g>
</svg>'''
open(K+'/logo.svg','w').write(svg)
async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b=await p.chromium.launch(); g=await b.new_page(viewport={'width':1024,'height':1024})
        await g.set_content(f'<body style="margin:0">{svg.replace("<svg ","<svg width=1024 height=1024 ",1)}'); await g.screenshot(path=K+'/logo-1024.png'); await b.close()
asyncio.run(main())

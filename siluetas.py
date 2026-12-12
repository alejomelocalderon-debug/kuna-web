"""Siluetas propias de KUNA (SVG en línea). Se insertan en las páginas con {{SILUETA:clave}}."""

PERSONA = ("M32 42 C40 36 60 36 68 42 L80 104 C81 109 74 111 72 106 L63 72 L62 118 L66 194 C66 199 56 199 56 194 "
           "L51 126 L49 126 L44 194 C44 199 34 199 34 194 L38 118 L37 72 L28 106 C26 111 19 109 20 104 Z")
PERSONA_BRAZO = ("M32 42 C40 36 60 36 68 42 L92 8 C95 3 103 8 99 13 L72 58 L63 72 L62 118 L66 194 C66 199 56 199 56 194 "
                 "L51 126 L49 126 L44 194 C44 199 34 199 34 194 L38 118 L37 72 L28 106 C26 111 19 109 20 104 Z")
SENTADA = "M34 42 C42 36 58 36 66 42 L72 104 L28 104 Z M62 50 L100 80 L95 88 L58 66 Z"


def persona(x, y, s, path=PERSONA, k="", extra=""):
    return (f'<g transform="translate({x} {y}) scale({s})" class="s-cuerpo {extra}">'
            f'<circle cx="50" cy="20" r="15" fill="url(#sg{k})"/><path d="{path}" fill="url(#sg{k})"/></g>')


def defs(k):
    return (f'<defs><linearGradient id="sg{k}" x1="0" y1="0" x2="0" y2="1">'
            f'<stop offset="0" stop-color="#3A7F8E"/><stop offset="1" stop-color="#0D2730"/></linearGradient>'
            f'<linearGradient id="sl{k}" x1="0" y1="0" x2="0" y2="1">'
            f'<stop offset="0" stop-color="#E9D3AE" stop-opacity=".55"/><stop offset="1" stop-color="#B08950" stop-opacity="0"/></linearGradient>'
            f'<radialGradient id="sp{k}"><stop offset="0" stop-color="#B08950" stop-opacity=".45"/><stop offset="1" stop-color="#B08950" stop-opacity="0"/></radialGradient></defs>')


def envolver(k, contenido, etiqueta):
    return (f'<svg class="silueta silueta-{k}" viewBox="0 0 480 360" role="img" aria-label="{etiqueta}" '
            f'stroke="#B08950" stroke-opacity=".55" stroke-width="1.2">{defs(k)}{contenido}</svg>')


def produccion():
    k = "pr"
    reel = lambda cx, cy: (f'<g class="s-rueda"><circle cx="{cx}" cy="{cy}" r="26" fill="url(#sg{k})"/>'
                           + "".join(f'<circle cx="{cx + 13 * dx}" cy="{cy + 13 * dy}" r="6" fill="#0A151B" stroke="none"/>'
                                     for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1)])
                           + f'<circle cx="{cx}" cy="{cy}" r="4" fill="#B08950" stroke="none"/></g>')
    c = (f'<polygon class="s-cono" points="400,0 470,0 380,330 230,330" fill="url(#sl{k})" stroke="none"/>'
         f'<ellipse cx="270" cy="332" rx="200" ry="18" fill="url(#sp{k})" stroke="none"/>'
         + persona(146, 112, 1.1, k=k) +
         f'<g fill="url(#sg{k})">'
         f'<path d="M300 186 L256 330 M300 186 L344 330 M300 186 L300 330" stroke="#3A7F8E" stroke-width="7" stroke-linecap="round"/>'
         f'<rect x="240" y="130" width="120" height="60" rx="8"/><rect x="214" y="138" width="28" height="18" rx="4"/>'
         f'<rect x="360" y="144" width="42" height="34" rx="4"/><polygon points="402,136 440,120 440,202 402,186"/>'
         f'</g>' + reel(270, 104) + reel(330, 104) +
         f'<circle class="s-rec" cx="350" cy="142" r="4" fill="#E5484D" stroke="none"/>')
    return envolver(k, c, "Silueta de un camarógrafo con cámara de cine")


def consultoria():
    k = "co"
    burbuja = lambda x, y, w, cls: (f'<g class="s-flota {cls}"><path d="M{x} {y} h{w} a12 12 0 0 1 12 12 v26 a12 12 0 0 1 -12 12 '
                                     f'h-{w - 34} l-14 14 v-14 h-8 a12 12 0 0 1 -12 -12 v-26 a12 12 0 0 1 12 -12 z" fill="#0F2C35"/>'
                                     f'<path d="M{x + 6} {y + 18} h{w - 24} M{x + 6} {y + 32} h{w - 48}" stroke="#B08950" stroke-opacity=".9" stroke-width="4" stroke-linecap="round"/></g>')
    c = (f'<polygon class="s-cono" points="210,0 270,0 360,330 120,330" fill="url(#sl{k})" stroke="none"/>'
         f'<ellipse cx="240" cy="332" rx="210" ry="18" fill="url(#sp{k})" stroke="none"/>'
         + persona(60, 140, .98, k=k) + persona(184, 96, 1.2, PERSONA_BRAZO, k=k) + persona(330, 146, .95, k=k)
         + burbuja(48, 70, 92, "") + burbuja(330, 48, 110, "s-flota-2"))
    return envolver(k, c, "Silueta de un equipo conversando")


def gestion():
    k = "ge"
    nodos = [(330, 60), (400, 40), (440, 100), (380, 120), (300, 110)]
    lineas = "".join(f'<line x1="{a[0]}" y1="{a[1]}" x2="{b[0]}" y2="{b[1]}"/>' for a, b in
                     [(nodos[0], nodos[1]), (nodos[1], nodos[2]), (nodos[2], nodos[3]), (nodos[3], nodos[0]), (nodos[0], nodos[4]), (nodos[4], nodos[3])])
    c = (f'<ellipse cx="250" cy="332" rx="210" ry="18" fill="url(#sp{k})" stroke="none"/>'
         f'<g class="s-red" stroke="#B08950" stroke-width="2" stroke-opacity=".8">{lineas}</g>'
         + "".join(f'<circle class="s-nodo" cx="{x}" cy="{y}" r="{15 if i == 0 else 6}" fill="#B08950" stroke="none" style="--n:{i}"/>' for i, (x, y) in enumerate(nodos))
         + f'<text x="330" y="64.5" text-anchor="middle" font-family="Inter,sans-serif" font-size="12" font-weight="800" fill="#0A151B" stroke="none">IA</text>'
         + persona(96, 120, 1.15, SENTADA, k=k) +
         f'<g fill="url(#sg{k})"><rect x="70" y="238" width="340" height="12" rx="4"/>'
         f'<rect x="96" y="250" width="12" height="84"/><rect x="372" y="250" width="12" height="84"/>'
         f'<polygon points="214,236 330,236 340,240 204,240"/><rect x="226" y="164" width="104" height="72" rx="6"/></g>'
         f'<g class="s-pantalla" stroke="#B08950" stroke-width="4" stroke-linecap="round" stroke-opacity=".9">'
         f'<path d="M240 186 h56 M240 202 h74 M240 218 h40"/></g>'
         f'<rect x="120" y="190" width="20" height="48" rx="3" fill="url(#sg{k})"/>'
         f'<path d="M124 200 h12 M124 210 h12 M124 220 h12" stroke="#B08950" stroke-width="2"/>')
    return envolver(k, c, "Silueta de una persona trabajando en un computador con inteligencia artificial")


def escena():
    k = "es"
    telon = lambda lado: (f'<path d="M0 0 h120 c-20 80 10 160 -10 330 h-110 z" fill="#5E1E22" stroke="none" opacity=".85"/>'
                          f'<path d="M30 0 c10 90 -10 200 6 330 M70 0 c8 100 -8 200 6 330" stroke="#3A1214" stroke-width="6" stroke-opacity="1"/>'
                          if lado == "izq" else
                          f'<path d="M480 0 h-120 c20 80 -10 160 10 330 h110 z" fill="#5E1E22" stroke="none" opacity=".85"/>'
                          f'<path d="M450 0 c-10 90 10 200 -6 330 M410 0 c-8 100 8 200 -6 330" stroke="#3A1214" stroke-width="6" stroke-opacity="1"/>')
    c = (telon("izq") + telon("der") +
         f'<path d="M0 0 h480 v26 ' + " ".join("q-15 22 -30 0" for _ in range(16)) + ' z" fill="#6E2328" stroke="none"/>'
         f'<polygon class="s-cono" points="220,0 260,0 330,326 150,326" fill="url(#sl{k})" stroke="none"/>'
         f'<ellipse cx="240" cy="330" rx="110" ry="16" fill="url(#sp{k})" stroke="none"/>'
         + persona(178, 120, 1.05, PERSONA_BRAZO, k=k))
    return envolver(k, c, "Silueta de un actor en un escenario bajo un reflector")


SILUETAS = {"produccion": produccion(), "consultoria": consultoria(), "gestion": gestion(), "escena": escena()}

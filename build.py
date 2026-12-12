#!/usr/bin/env python3
"""
KUNA — generador del sitio estático.

Arma cada página con la misma plantilla (menú, pie, metadatos SEO y datos
estructurados) a partir de:
  fuente/paginas/*.html  -> páginas del sitio (cuerpo + cabecera de datos)
  fuente/blog/*.md       -> artículos del blog
y genera además blog/index.html, sitemap.xml, feed.xml, robots.txt y llms.txt.

Uso:  python3 build.py
No necesita librerías externas.
"""
import datetime as dt
import html
import json
import math
import os
import re


RAIZ = os.path.dirname(os.path.abspath(__file__))
FUENTE = os.path.join(RAIZ, "fuente")

# ---------------------------------------------------------------------------
# Datos del sitio (cambiar SITE_URL cuando se conecte el dominio propio)
# ---------------------------------------------------------------------------
SITE_URL = "https://alejomelocalderon-debug.github.io/kuna-web"
NOMBRE = "KUNA"
ESLOGAN = "Create the Future"
WHATSAPP = "573222658287"
TELEFONO = "+57 322 265 8287"
CORREO = "gerenciageneral@kunamedios.com"
CIUDAD = "Zipaquirá"
# Página personal de Alejandro Melo: pega aquí la dirección cuando esté publicada
WEB_ALEJANDRO = ""
REGION = "Cundinamarca"

MENU = [
    ("inicio", "Inicio", "index.html"),
    ("historia", "Historia", "historia.html"),
    ("nosotros", "Quiénes somos", "nosotros.html"),
    ("unidades", "Unidades", None),
    ("proyectos", "Proyectos", "proyectos.html"),
    ("proposito", "Propósito", "proposito.html"),
    ("blog", "Blog", "blog/"),
    ("contacto", "Contáctanos", "contacto.html"),
]
UNIDADES = [
    ("consultoria", "01", "Consultoría organizacional", "Comunicación corporativa, cultura y bienestar laboral", "consultoria.html"),
    ("produccion", "02", "Producción audiovisual", "Cine, video, fotografía, diseño, animación, redes, teatro y eventos", "produccion.html"),
    ("gestion", "03", "Gestión e inteligencia artificial", "Apoyo administrativo y contable, automatización e IA", "gestion.html"),
]

# Fotos libres de Unsplash (se cargan desde su CDN). Usar en páginas como {{FOTO:clave}} o {{FOTO:clave:800}}
FOTOS = {
    "cine_set": "1632187981988-40f3cbaeef5e", "camara_monitor": "1497015289639-54688650d173",
    "camara_azul": "1612548403247-aa2873e9422d", "lente": "1619099619226-f96e319e3732",
    "teatro_siluetas": "1503095396549-807759245b35", "teatro_escenario": "1562329265-95a6d7a83440",
    "telon": "1514306191717-452ec28c7814", "foto_estudio": "1471341971476-ae15ff5dd4ea",
    "diseno_paleta": "1561070791-2526d30994b5", "diseno_pantalla": "1626785774573-4b799315345d",
    "evento_luces": "1670028514318-0ac718c0590d", "evento_azul": "1657208431551-cbf415b8ef26",
    "taller_presenta": "1557804506-669a67965ba0", "taller_postits": "1758691736872-61a1f75fe2d5",
    "taller_aula": "1524178232363-1fb2b075b655", "oficina_calculadora": "1762427354051-a9bdb181ae3b",
    "oficina_documentos": "1772588627757-32365608b421", "datos_laptop": "1498050108023-c5249f4df085",
    "datos_teclado": "1525547719571-a2d4ac8945e2", "claqueta": "1485846234645-a62644f84728",
    "edicion": "1574717024653-61fd2cf4d44d", "redes": "1724862936518-ae7fcfc052c1",
    "redes_manos": "1532356884227-66d7c0e9e4c2", "carretera": "1655478157959-3fcfc543c1a2",
    "paramo": "1693157681543-8cb52afb1ef4", "montanas": "1672778993438-7f437ced4be6",
    "estudio_musica": "1598488035139-bdbb2231ce04", "equipo_mesa": "1622675363311-3e1904dc1885",
    "equipo_charla": "1630487656049-6db93a53a7e9",
}
FOTO_UNIDAD = {"consultoria": "taller_postits", "produccion": "cine_set", "gestion": "datos_laptop"}


def foto(clave, ancho=1600):
    return f"https://images.unsplash.com/photo-{FOTOS[clave]}?auto=format&fit=crop&w={ancho}&q=70"


def mapa_html():
    d = json.load(open(os.path.join(FUENTE, "mapa.json"), encoding="utf-8"))
    sede = d["marcas"][0]
    arcos, marcas = [], []
    for i, m in enumerate(d["marcas"]):
        if i:
            mx, my = (sede["x"] + m["x"]) / 2, (sede["y"] + m["y"]) / 2
            dist = math.dist((sede["x"], sede["y"]), (m["x"], m["y"]))
            arcos.append(f'<path class="mapa-arco" style="--i:{i}" d="M{sede["x"]} {sede["y"]} Q{mx:.1f} {my - dist * .35:.1f} {m["x"]} {m["y"]}"/>')
        etiqueta = m["n"] + (" · ver ciudades" if i == 0 else "")
        ancho = 14 + len(etiqueta) * 6.2
        tx = m["x"] + (9 if m["x"] < 760 else -9 - ancho)
        extra = ' mapa-sede mapa-col" role="button" aria-label="Colombia: ver nuestras ciudades' if i == 0 else f'" role="img" aria-label="{esc(m["n"])}'
        marcas.append(
            f'<g class="mapa-marca{extra}" data-pais="{esc(m["n"])}" tabindex="0" style="--i:{i}">'
            f'<circle class="mapa-onda" cx="{m["x"]}" cy="{m["y"]}" r="5"/><circle class="mapa-punto" cx="{m["x"]}" cy="{m["y"]}" r="{5.5 if i == 0 else 4}"/>'
            f'<g class="mapa-tt"><rect x="{tx:.1f}" y="{m["y"] - 12}" width="{ancho:.1f}" height="22" rx="11"/>'
            f'<text x="{tx + 8:.1f}" y="{m["y"] + 3.5}">{esc(etiqueta)}</text></g></g>')
    x0, y0, w, h = d["caja"]
    u = d["paso"]
    desv = {"Zipaquirá": -1.6, "Bogotá": .6}
    izquierda = {"Bogotá"}
    ciudades = []
    for k, c in enumerate(d["ciudades"]):
        dy = desv.get(c["n"], 0) * u
        sede_c = k == 0
        ciudades.append(
            f'<g class="ciudad{" ciudad-sede" if sede_c else ""}" data-ciudad="{esc(c["n"])}" style="--i:{k}" tabindex="0" role="img" aria-label="{esc(c["n"])}">'
            f'<circle class="ciudad-onda" cx="{c["x"]}" cy="{c["y"]}" r="{u * .9:.2f}"/>'
            f'<circle class="ciudad-punto" cx="{c["x"]}" cy="{c["y"]}" r="{u * (1.15 if sede_c else .9):.2f}" stroke-width="{u * .35:.2f}"/>'
            f'<text x="{c["x"] + (-u * 1.8 if c["n"] in izquierda else u * 1.8):.2f}" y="{c["y"] + dy + u * .75:.2f}" font-size="{u * 2.15:.2f}"{' text-anchor="end"' if c["n"] in izquierda else ""}>{esc(c["n"])}{" · sede" if sede_c else ""}</text></g>')
    chips = "".join(f'<li><button type="button" data-pais="{esc(m["n"])}"{" class=\"chip-col\"" if i == 0 else ""}>{esc(m["n"])}{" →" if i == 0 else ""}</button></li>' for i, m in enumerate(d["marcas"]))
    chips_c = "".join(f'<li><button type="button" data-ciudad="{esc(c["n"])}">{esc(c["n"])}</button></li>' for c in d["ciudades"])
    return (f'<div class="mapa reveal" data-mapa data-caja="{x0:.3f} {y0:.3f} {w:.3f} {h:.3f}">'
            f'<div class="mapa-lienzo">'
            f'<svg class="mapa-svg mapa-mundo" viewBox="0 0 {d["W"]} {d["H"]}" role="group" aria-label="Mapa de países donde KUNA ha trabajado">'
            f'<path class="mapa-gris" d="{d["gris"]}"/><path class="mapa-oro" d="{d["oro"]}"/>'
            f'<g class="mapa-arcos">{"".join(arcos)}</g>{"".join(marcas)}</svg>'
            f'<svg class="mapa-svg mapa-zoom" viewBox="{x0:.3f} {y0:.3f} {w:.3f} {h:.3f}" preserveAspectRatio="xMidYMid slice" role="group" aria-label="Ciudades de Colombia donde operamos" style="--u:{u:.3f}">'
            f'<path class="zoom-gris" stroke-width="{u * .62:.3f}" d="{d["zgris"]}"/><path class="zoom-col" stroke-width="{u * .66:.3f}" d="{d["zcol"]}"/>'
            f'{"".join(ciudades)}</svg>'
            f'<button type="button" class="mapa-volver"><span>← Ver el mundo</span></button>'
            f'<p class="mapa-pista"><b></b>Toca Colombia para ver nuestras ciudades</p></div>'
            f'<div class="mapa-lado"><ul class="mapa-lista" aria-label="Países">{chips}</ul>'
            f'<div class="mapa-colombia"><p class="mapa-col-t">Operamos en Colombia</p><ul class="mapa-lista mapa-ciudades" aria-label="Ciudades">{chips_c}</ul></div></div></div>')


def poner_fotos(texto):
    return re.sub(r"\{\{FOTO:([a-z_]+)(?::(\d+))?\}\}", lambda m: foto(m.group(1), int(m.group(2) or 1600)), texto)

# ---------------------------------------------------------------------------
# Utilidades
# ---------------------------------------------------------------------------

def leer(ruta):
    with open(ruta, encoding="utf-8") as f:
        return f.read()


def escribir(ruta_rel, contenido):
    ruta = os.path.join(RAIZ, ruta_rel)
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    with open(ruta, "w", encoding="utf-8") as f:
        f.write(contenido)


def cabecera(texto, abre, cierra):
    """Separa el bloque de datos 'clave: valor' del cuerpo."""
    datos = {}
    texto = texto.lstrip()
    if texto.startswith(abre):
        fin = texto.index(cierra, len(abre))
        bloque = texto[len(abre):fin]
        texto = texto[fin + len(cierra):]
        for linea in bloque.strip().splitlines():
            if ":" in linea:
                k, v = linea.split(":", 1)
                datos[k.strip()] = v.strip()
    return datos, texto.strip()


def esc(t):
    return html.escape(t, quote=True)


MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
         "agosto", "septiembre", "octubre", "noviembre", "diciembre"]


def fecha_larga(iso):
    d = dt.date.fromisoformat(iso)
    return f"{d.day} de {MESES[d.month - 1]} de {d.year}"


def slugify(t):
    t = t.lower()
    for a, b in zip("áéíóúüñ", "aeiouun"):
        t = t.replace(a, b)
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")

# ---------------------------------------------------------------------------
# Markdown mínimo (títulos, párrafos, listas, citas, negrita, cursiva, enlaces)
# ---------------------------------------------------------------------------

def md_linea(t):
    t = esc(t)
    t = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", lambda m: f'<a href="{m.group(2)}">{m.group(1)}</a>', t)
    t = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"(?<![*\w])\*([^*]+)\*(?!\*)", r"<em>\1</em>", t)
    return t


def markdown(md):
    salida, parrafo, lista, tipo = [], [], [], None
    indice = []

    def cerrar_p():
        if parrafo:
            salida.append("<p>" + md_linea(" ".join(parrafo)) + "</p>")
            parrafo.clear()

    def cerrar_l():
        nonlocal tipo
        if lista:
            salida.append(f"<{tipo}>" + "".join(f"<li>{md_linea(i)}</li>" for i in lista) + f"</{tipo}>")
            lista.clear()
        tipo = None

    for linea in md.splitlines():
        s = linea.strip()
        if not s:
            cerrar_p(); cerrar_l(); continue
        m = re.match(r"^(#{2,4})\s+(.*)$", s)
        if m:
            cerrar_p(); cerrar_l()
            n = len(m.group(1)); txt = m.group(2); ident = slugify(txt)
            if n == 2:
                indice.append((ident, txt))
            salida.append(f'<h{n} id="{ident}">{md_linea(txt)}</h{n}>')
            continue
        m = re.match(r"^[-*]\s+(.*)$", s)
        m2 = re.match(r"^\d+[.)]\s+(.*)$", s)
        if m or m2:
            cerrar_p()
            nuevo = "ul" if m else "ol"
            if tipo and tipo != nuevo:
                cerrar_l()
            tipo = nuevo
            lista.append((m or m2).group(1))
            continue
        if s.startswith(">"):
            cerrar_p(); cerrar_l()
            salida.append("<blockquote><p>" + md_linea(s.lstrip("> ")) + "</p></blockquote>")
            continue
        cerrar_l()
        parrafo.append(s)
    cerrar_p(); cerrar_l()
    return "\n".join(salida), indice

# ---------------------------------------------------------------------------
# Plantilla
# ---------------------------------------------------------------------------

def org_jsonld():
    return {
        "@type": "ProfessionalService",
        "@id": SITE_URL + "/#kuna",
        "name": NOMBRE,
        "alternateName": "KUNA Medios",
        "slogan": ESLOGAN,
        "url": SITE_URL + "/",
        "logo": SITE_URL + "/assets/img/logo-color.png",
        "image": SITE_URL + "/assets/img/og-kuna.png",
        "email": CORREO,
        "telephone": TELEFONO,
        "address": {"@type": "PostalAddress", "addressLocality": CIUDAD,
                    "addressRegion": REGION, "addressCountry": "CO"},
        "areaServed": ["Zipaquirá", "Sabana Centro", "Bogotá", "Cundinamarca", "Colombia"],
        "founder": {"@type": "Person", "name": "Alejandro Melo",
                    "jobTitle": "Fundador y director general"},
        "knowsAbout": [
            "Producción audiovisual", "Videoclips", "Cortometrajes", "Documentales",
            "Series verticales", "Diseño gráfico", "Comunicación corporativa",
            "Cultura organizacional", "Bienestar laboral", "Outsourcing administrativo y contable",
            "Automatización de procesos", "Chatbots de WhatsApp con inteligencia artificial"],
    }


def menu_html(activo, r):
    items = []
    for clave, texto, href in MENU:
        if clave == "unidades":
            sub = "".join(
                f'<a href="{r}{u[4]}" class="sub{" activo" if activo == u[0] else ""}">'
                f'<i>{u[1]}</i><span><b>{esc(u[2])}</b><small>{esc(u[3])}</small></span></a>'
                for u in UNIDADES)
            on = " activo" if activo in [u[0] for u in UNIDADES] else ""
            items.append(
                f'<div class="nav-grupo{on}"><button type="button" class="nav-desplegar" aria-expanded="false">'
                f'Unidades <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4"/></svg></button>'
                f'<div class="nav-sub">{sub}</div></div>')
        else:
            on = ' class="activo" aria-current="page"' if activo == clave else ""
            items.append(f'<a href="{r}{href}"{on}>{texto}</a>')
    items.append(f'<a href="{r}intranet/" class="nav-intranet"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>Intranet</a>')
    return "\n    ".join(items)


def pagina(*, cuerpo, titulo, descripcion, ruta, activo, r, tono="petroleo", jsonld=None,
           og_tipo="website", imagen=None, clase=""):
    url = SITE_URL + "/" + (ruta if ruta != "index.html" else "")
    if ruta.endswith("index.html") and ruta != "index.html":
        url = SITE_URL + "/" + ruta[: -len("index.html")]
    img = SITE_URL + "/" + (imagen or "assets/img/og-kuna.png")
    grafo = [org_jsonld(), {"@type": "WebSite", "@id": SITE_URL + "/#sitio", "url": SITE_URL + "/",
                            "name": NOMBRE, "inLanguage": "es-CO", "publisher": {"@id": SITE_URL + "/#kuna"}}]
    if jsonld:
        grafo += jsonld if isinstance(jsonld, list) else [jsonld]
    ld = json.dumps({"@context": "https://schema.org", "@graph": grafo}, ensure_ascii=False)
    titulo_completo = titulo if NOMBRE in titulo else f"{titulo} · {NOMBRE}"
    return f"""<!doctype html>
<html lang="es-CO">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(titulo_completo)}</title>
<meta name="description" content="{esc(descripcion)}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#0A151B">
<meta property="og:locale" content="es_CO">
<meta property="og:site_name" content="{NOMBRE}">
<meta property="og:type" content="{og_tipo}">
<meta property="og:title" content="{esc(titulo_completo)}">
<meta property="og:description" content="{esc(descripcion)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{img}">
<meta name="twitter:card" content="summary_large_image">
<meta name="geo.region" content="CO-CUN">
<meta name="geo.placename" content="{CIUDAD}">
<link rel="icon" href="{r}assets/img/favicon.png">
<link rel="alternate" type="application/rss+xml" title="Blog de KUNA" href="{r}feed.xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="{r}assets/css/marca.css">
<link rel="stylesheet" href="{r}assets/css/sitio.css">
<script type="application/ld+json">{ld}</script>
</head>
<body class="entrando {clase}" data-tono="{tono}" data-pagina="{activo}">
<a class="skip" href="#contenido">Saltar al contenido</a>
<div class="obturador" aria-hidden="true"><i class="ob-a"></i><i class="ob-b"></i><span class="ob-tc">KUNA · 00:00:00:00</span></div>
<div class="grano" aria-hidden="true"></div>
<div class="cursor" aria-hidden="true"><span class="cursor-label"></span></div>
<div class="barra-progreso" aria-hidden="true"><i></i></div>

<header class="top" id="top">
  <a class="top-logo" href="{r}index.html" aria-label="KUNA, ir al inicio"><img src="{r}assets/img/simbolo-negativo.png" alt="" width="40" height="44"><span>KUNA</span></a>
  <nav class="nav" id="nav" aria-label="Principal">
    {menu_html(activo, r)}
  </nav>
  <a class="btn btn-gold magnet nav-cta" href="{r}contacto.html"><span>Hablemos</span></a>
  <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav"><span></span><span></span><b class="sr">Menú</b></button>
</header>

<main id="contenido">
{cuerpo}
</main>

<footer class="pie">
  <div class="pie-marquee" aria-hidden="true"><div><span>Create the Future</span><span>Create the Future</span><span>Create the Future</span><span>Create the Future</span></div></div>
  <div class="wrap pie-grid">
    <div class="pie-marca">
      <img src="{r}assets/img/logo-negativo.png" alt="KUNA" width="120" height="132" loading="lazy">
      <p>Consultoría, producción audiovisual y tecnología desde {CIUDAD} para Colombia.</p>
    </div>
    <nav aria-label="Unidades de negocio">
      <h2>Unidades</h2>
      {"".join(f'<a href="{r}{u[4]}">{esc(u[2])}</a>' for u in UNIDADES)}
    </nav>
    <nav aria-label="KUNA">
      <h2>KUNA</h2>
      <a href="{r}historia.html">Historia</a><a href="{r}nosotros.html">Quiénes somos</a><a href="{r}blog/">Blog</a><a href="{r}intranet/">Intranet del equipo</a>
    </nav>
    <div>
      <h2>Contacto</h2>
      <a href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">WhatsApp {TELEFONO}</a>
      <a href="mailto:{CORREO}">{CORREO}</a>
      <p>{CIUDAD}, {REGION} · Colombia</p>
    </div>
  </div>
  <p class="wrap pie-legal">© <span id="anio">{dt.date.today().year}</span> KUNA · {ESLOGAN} · Marcas y logos de clientes: propiedad de sus titulares</p>
</footer>

<a class="wa-flotante magnet" href="https://wa.me/{WHATSAPP}?text={'Hola%20KUNA%2C%20quiero%20hablar%20de%20un%20proyecto'}" target="_blank" rel="noopener" aria-label="Escríbenos por WhatsApp">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 3.5A11 11 0 0 0 3.2 17.1L2 22l5-1.3A11 11 0 1 0 20.5 3.5Zm-8.5 17a9 9 0 0 1-4.6-1.3l-.3-.2-3 .8.8-2.9-.2-.3a9 9 0 1 1 7.3 3.9Zm5-6.7c-.3-.1-1.6-.8-1.9-.9-.3-.1-.4-.1-.6.1l-.9 1.1c-.2.2-.3.2-.6.1a7.4 7.4 0 0 1-3.7-3.2c-.3-.5.3-.5.8-1.6.1-.2 0-.3 0-.5l-.9-2c-.2-.5-.5-.5-.6-.5h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.6-.6 1.8-1.3.2-.6.2-1.2.2-1.3-.1-.1-.3-.2-.6-.3Z"/></svg>
</a>

<script src="{r}assets/js/sitio.js" defer></script>
</body>
</html>
"""

# ---------------------------------------------------------------------------
# Blog
# ---------------------------------------------------------------------------

def leer_articulos():
    carpeta = os.path.join(FUENTE, "blog")
    arts = []
    for nombre in sorted(os.listdir(carpeta)):
        if not nombre.endswith(".md"):
            continue
        datos, cuerpo = cabecera(leer(os.path.join(carpeta, nombre)), "---", "---")
        if datos.get("borrador", "no").lower() in ("si", "sí", "true"):
            continue
        slug = datos.get("slug") or slugify(nombre[:-3])
        html_cuerpo, indice = markdown(cuerpo)
        palabras = len(re.findall(r"\w+", cuerpo))
        arts.append({**datos, "slug": slug, "html": html_cuerpo, "indice": indice,
                     "minutos": max(2, math.ceil(palabras / 220))})
    arts.sort(key=lambda a: a["fecha"], reverse=True)
    return arts


UNIDAD_INFO = {u[0]: u for u in UNIDADES}


def tarjeta_articulo(a, r):
    u = UNIDAD_INFO.get(a.get("unidad", ""), None)
    etiqueta = esc(a.get("categoria", u[2] if u else "Blog"))
    img = foto(a.get("imagen") or FOTO_UNIDAD.get(a.get("unidad", ""), "cine_set"), 800)
    return (f'<a class="post-card tilt reveal" href="{r}blog/{a["slug"]}.html" data-cursor="Leer" data-unidad="{a.get("unidad", "")}">'
            f'<span class="post-meta"><i>{etiqueta}</i><time datetime="{a["fecha"]}">{fecha_larga(a["fecha"])}</time></span>'
            f'<strong>{esc(a["titulo"])}</strong><span class="post-res">{esc(a["descripcion"])}</span>'
            f'<span class="post-mas">{a["minutos"]} min de lectura <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></a>')


def pagina_articulo(a, todos):
    r = "../"
    u = UNIDAD_INFO.get(a.get("unidad", ""), UNIDADES[1])
    indice = "".join(f'<li><a href="#{i}">{esc(t)}</a></li>' for i, t in a["indice"])
    relacionados = [x for x in todos if x["slug"] != a["slug"]][:2]
    rel = "".join(tarjeta_articulo(x, r) for x in relacionados)
    cuerpo = f"""
<article class="articulo">
  <header class="art-hero">
    <canvas class="lienzo" aria-hidden="true"></canvas>
    <div class="visor" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <div class="wrap art-hero-in">
      <nav class="migas" aria-label="Ruta"><a href="{r}index.html">Inicio</a><span>/</span><a href="{r}blog/">Blog</a><span>/</span><span>{esc(a.get("categoria", "Artículo"))}</span></nav>
      <p class="eyebrow scramble">{esc(a.get("categoria", "Artículo"))}</p>
      <h1 class="titulo-split">{esc(a["titulo"])}</h1>
      <p class="art-lead">{esc(a["descripcion"])}</p>
      <p class="art-datos"><span>Por {esc(a.get("autor", "Equipo KUNA"))}</span><time datetime="{a["fecha"]}">{fecha_larga(a["fecha"])}</time><span>{a["minutos"]} min de lectura</span></p>
    </div>
  </header>
  <div class="wrap art-grid">
    <aside class="art-indice" aria-label="En este artículo"><p>En este artículo</p><ol>{indice}</ol></aside>
    <div class="art-cuerpo prosa">{a["html"]}
      <div class="art-cta">
        <p class="eyebrow">{u[1]} · {esc(u[2])}</p>
        <h2>¿Quieres llevar esto a tu empresa o proyecto?</h2>
        <p>{esc(u[3])}. Cuéntanos qué necesitas y te respondemos con una propuesta.</p>
        <div class="acc"><a class="btn btn-gold magnet" href="{r}contacto.html?unidad={u[0]}"><span>Hablemos</span></a><a class="btn btn-linea" href="{r}{u[4]}"><span>Ver la unidad</span></a></div>
      </div>
    </div>
  </div>
  {"<section class='wrap rel'><h2 class='reveal'>Sigue leyendo</h2><div class='posts'>" + rel + "</div></section>" if rel else ""}
</article>"""
    ld = {"@type": "BlogPosting", "headline": a["titulo"], "description": a["descripcion"],
          "datePublished": a["fecha"], "dateModified": a.get("actualizado", a["fecha"]),
          "inLanguage": "es-CO", "author": {"@type": "Person", "name": a.get("autor", "Equipo KUNA")},
          "publisher": {"@id": SITE_URL + "/#kuna"}, "mainEntityOfPage": f"{SITE_URL}/blog/{a['slug']}.html",
          "image": foto(a.get("imagen") or FOTO_UNIDAD.get(a.get("unidad", ""), "cine_set"), 1200),
          "keywords": a.get("palabras_clave", "")}
    migas = {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Inicio", "item": SITE_URL + "/"},
        {"@type": "ListItem", "position": 2, "name": "Blog", "item": SITE_URL + "/blog/"},
        {"@type": "ListItem", "position": 3, "name": a["titulo"]}]}
    return pagina(cuerpo=cuerpo, titulo=a["titulo"], descripcion=a["descripcion"],
                  ruta=f"blog/{a['slug']}.html", activo="blog", r=r, tono=u[0],
                  jsonld=[ld, migas], og_tipo="article", clase="es-articulo")


def pagina_blog(arts):
    r = "../"
    filtros = '<button type="button" class="on" data-f="todo">Todo</button>' + "".join(
        f'<button type="button" data-f="{u[0]}">{esc(u[2])}</button>' for u in UNIDADES)
    tarjetas = "".join(tarjeta_articulo(a, r) for a in arts)
    cuerpo = f"""
<section class="pag-hero">
  <canvas class="lienzo" aria-hidden="true"></canvas>
  <div class="visor" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
  <div class="wrap pag-hero-in">
    <p class="claqueta" aria-hidden="true">ESC. 07 · BLOG · TOMA 1</p>
    <p class="eyebrow scramble">Blog de KUNA</p>
    <h1 class="titulo-split">Ideas para crear el futuro de tu marca, tu equipo y tu negocio.</h1>
    <p class="lead">Guías prácticas sobre producción audiovisual, cultura organizacional, gestión administrativa e inteligencia artificial para empresas en Colombia.</p>
  </div>
</section>
<section class="seccion">
  <div class="wrap">
    <div class="filtros reveal" role="group" aria-label="Filtrar por unidad">{filtros}</div>
    <div class="posts posts-lista">{tarjetas}</div>
  </div>
</section>"""
    ld = {"@type": "Blog", "name": "Blog de KUNA", "url": SITE_URL + "/blog/", "inLanguage": "es-CO",
          "publisher": {"@id": SITE_URL + "/#kuna"},
          "blogPost": [{"@type": "BlogPosting", "headline": a["titulo"], "datePublished": a["fecha"],
                        "url": f"{SITE_URL}/blog/{a['slug']}.html"} for a in arts]}
    return pagina(cuerpo=cuerpo, titulo="Blog: producción audiovisual, cultura organizacional e IA para empresas",
                  descripcion="Artículos y guías de KUNA sobre producción audiovisual, videoclips, comunicación corporativa, bienestar laboral, outsourcing contable y automatización con IA.",
                  ruta="blog/index.html", activo="blog", r=r, jsonld=ld)

# ---------------------------------------------------------------------------
# Construcción
# ---------------------------------------------------------------------------

def construir():
    arts = leer_articulos()
    generadas = []

    # Páginas
    carpeta = os.path.join(FUENTE, "paginas")
    for nombre in sorted(os.listdir(carpeta)):
        if not nombre.endswith(".html"):
            continue
        datos, cuerpo = cabecera(leer(os.path.join(carpeta, nombre)), "<!--", "-->")
        ruta = datos.get("ruta", nombre)
        r = "../" * ruta.count("/")
        ultimos = "".join(tarjeta_articulo(a, r) for a in arts[: int(datos.get("posts", 3))])
        cuerpo = poner_fotos(cuerpo.replace("{{R}}", r).replace("{{BLOG_ULTIMOS}}", ultimos))
        if "{{MAPA}}" in cuerpo:
            cuerpo = cuerpo.replace("{{MAPA}}", mapa_html())
        cuerpo = re.sub(r"<!--WEB_ALEJANDRO-->(.*?)<!--/WEB_ALEJANDRO-->", (lambda m: m.group(1).replace("{{WEB_ALEJANDRO}}", WEB_ALEJANDRO)) if WEB_ALEJANDRO else "", cuerpo, flags=re.S)
        cuerpo = cuerpo.replace("{{WHATSAPP}}", WHATSAPP).replace("{{CORREO}}", CORREO).replace("{{TELEFONO}}", TELEFONO)
        jsonld = None
        if datos.get("servicio"):
            jsonld = {"@type": "Service", "name": datos["servicio"], "serviceType": datos.get("tipos", datos["servicio"]),
                      "provider": {"@id": SITE_URL + "/#kuna"}, "areaServed": "Colombia",
                      "description": datos["descripcion"], "url": SITE_URL + "/" + ruta}
        if datos.get("faq"):
            preguntas = re.findall(r'<details class="faq-i[^"]*">\s*<summary>(.*?)</summary>\s*<div>(.*?)</div>', cuerpo, re.S)
            if preguntas:
                faq = {"@type": "FAQPage", "mainEntity": [
                    {"@type": "Question", "name": re.sub("<[^>]+>", "", q).strip(),
                     "acceptedAnswer": {"@type": "Answer", "text": re.sub("<[^>]+>", "", a).strip()}} for q, a in preguntas]}
                jsonld = [x for x in [jsonld, faq] if x]
        escribir(ruta, pagina(cuerpo=cuerpo, titulo=datos["titulo"], descripcion=datos["descripcion"], ruta=ruta,
                              activo=datos.get("menu", ""), r=r, tono=datos.get("tono", "petroleo"),
                              jsonld=jsonld, clase=datos.get("clase", "")))
        generadas.append((ruta, datos.get("prioridad", "0.8")))

    # Blog
    escribir("blog/index.html", pagina_blog(arts))
    generadas.append(("blog/", "0.8"))
    for a in arts:
        escribir(f"blog/{a['slug']}.html", pagina_articulo(a, arts))
        generadas.append((f"blog/{a['slug']}.html", "0.7"))
    # Borrar artículos que ya no existen en la fuente
    validos = {f"{a['slug']}.html" for a in arts} | {"index.html"}
    for f in os.listdir(os.path.join(RAIZ, "blog")):
        if f.endswith(".html") and f not in validos:
            os.remove(os.path.join(RAIZ, "blog", f))

    # sitemap.xml
    hoy = dt.date.today().isoformat()
    urls = []
    for ruta, prio in generadas:
        loc = SITE_URL + "/" + ("" if ruta == "index.html" else ruta)
        urls.append(f"  <url><loc>{loc}</loc><lastmod>{hoy}</lastmod><priority>{prio}</priority></url>")
    escribir("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
             + "\n".join(urls) + "\n</urlset>\n")

    # robots.txt
    escribir("robots.txt", f"User-agent: *\nAllow: /\nDisallow: /intranet/\n\nSitemap: {SITE_URL}/sitemap.xml\n")

    # feed.xml (RSS)
    items = "".join(
        f"<item><title>{esc(a['titulo'])}</title><link>{SITE_URL}/blog/{a['slug']}.html</link>"
        f"<guid>{SITE_URL}/blog/{a['slug']}.html</guid><pubDate>{dt.datetime.fromisoformat(a['fecha']).strftime('%a, %d %b %Y 08:00:00 -0500')}</pubDate>"
        f"<description>{esc(a['descripcion'])}</description></item>" for a in arts)
    escribir("feed.xml", f'<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Blog de KUNA</title>'
             f"<link>{SITE_URL}/blog/</link><description>Producción audiovisual, cultura organizacional, gestión e IA.</description>"
             f"<language>es-co</language>{items}</channel></rss>\n")

    # llms.txt (resumen para buscadores con IA)
    lineas = [f"# KUNA — {ESLOGAN}", "",
              f"> KUNA es una empresa de {CIUDAD} ({REGION}, Colombia) con tres unidades de negocio: consultoría organizacional "
              "(comunicación corporativa, cultura organizacional y bienestar laboral), producción audiovisual (videoclips, "
              "largometrajes, cortometrajes, documentales, series y contenido de marca) y gestión administrativa y contable "
              "con automatización e inteligencia artificial para negocios.", "",
              f"Contacto: WhatsApp {TELEFONO} · {CORREO}", "", "## Páginas"]
    for clave, texto, href in MENU:
        if href:
            lineas.append(f"- [{texto}]({SITE_URL}/{href})")
    for u in UNIDADES:
        lineas.append(f"- [{u[2]}]({SITE_URL}/{u[4]}): {u[3]}")
    lineas += ["", "## Blog"] + [f"- [{a['titulo']}]({SITE_URL}/blog/{a['slug']}.html): {a['descripcion']}" for a in arts]
    escribir("llms.txt", "\n".join(lineas) + "\n")

    print(f"Listo: {len(generadas)} páginas, {len(arts)} artículos.")


if __name__ == "__main__":
    construir()

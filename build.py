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
from urllib.parse import quote
import re


RAIZ = os.path.dirname(os.path.abspath(__file__))
FUENTE = os.path.join(RAIZ, "fuente")

# ---------------------------------------------------------------------------
# Datos del sitio (cambiar SITE_URL cuando se conecte el dominio propio)
# ---------------------------------------------------------------------------
SITE_URL = "https://kunamedios.com"
NOMBRE = "KUNA"
NOMBRE_BUSCADOR = "KUNA Medios"  # nombre que ve Google: "KUNA" solo se confunde con otras marcas
ESLOGAN = "Create the Future"
WHATSAPP = "573222658287"
TELEFONO = "+57 322 265 8287"
CORREO = "gerenciageneral@kunamedios.com"
CIUDAD = "Zipaquirá"
# Página personal de Alejandro Melo: pega aquí la dirección cuando esté publicada
WEB_ALEJANDRO = ""
REGION = "Cundinamarca"

MENU = [
    ("unidades", "Unidades", None),
    ("nosotros", "Quiénes somos", "nosotros.html"),
    ("proposito", "Propósito", "proposito.html"),
    ("blog", "Blog", "blog/"),
    ("contacto", "Contacto", "contacto.html"),
]
UNIDADES = [
    ("consultoria", "01", "Consultoría organizacional", "Comunicación corporativa, cultura y bienestar laboral", "consultoria.html"),
    ("produccion", "02", "Producción audiovisual", "Cine, video, fotografía, diseño, animación, redes, teatro y eventos", "produccion.html"),
    ("gestion", "03", "Gestión e inteligencia artificial", "Apoyo administrativo y contable, automatización e IA", "gestion.html"),
    ("productos", "04", "Productos digitales", "Nuestras propias apps y plataformas: KUERPO, Atajo IA, Trukango y Revuelo", "productos.html"),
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
FOTO_UNIDAD = {"consultoria": "taller_postits", "produccion": "cine_set", "gestion": "datos_laptop", "productos": "redes_manos"}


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


CAMBIADAS = set()


def escribir(ruta_rel, contenido):
    ruta = os.path.join(RAIZ, ruta_rel)
    if not os.path.exists(ruta) or leer(ruta) != contenido:
        CAMBIADAS.add(ruta_rel)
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


def portada(r):
    """Enlace a la portada sin index.html, igual a la dirección canónica."""
    return r or "./"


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


def bloque_html(tipo, arg, lineas):
    """Bloques visuales tipo newsletter: ::: cifras / grafico / claves / cita / pasos / tip"""
    filas = [l.strip() for l in lineas if l.strip()]
    if tipo == "cifras":
        items = "".join(f'<div class="nl-cifra reveal"><b>{esc(v.strip())}</b><span>{md_linea(t.strip())}</span></div>'
                        for v, _, t in (f.partition("|") for f in filas))
        return f'<div class="nl-cifras">{items}</div>'
    if tipo == "grafico":
        datos = []
        for f in filas:
            partes = [x.strip() for x in f.split("|")]
            try:
                datos.append((partes[0], float(partes[1].replace(",", ".")), partes[2] if len(partes) > 2 else ""))
            except (IndexError, ValueError):
                continue
        mx = max([d[1] for d in datos] or [1])
        barras = "".join(f'<li style="--v:{d[1] / mx:.3f}"><span class="nl-b-l">{md_linea(d[0])}</span>'
                         f'<span class="nl-b-t"><i></i></span><b>{esc(d[2] or (str(int(d[1])) if d[1].is_integer() else str(d[1])))}</b></li>'
                         for d in datos)
        tit, _, fuente = arg.partition("|")
        pie = f'<figcaption>{md_linea(fuente.strip())}</figcaption>' if fuente.strip() else ""
        return f'<figure class="nl-grafico reveal"><p class="nl-g-t">{md_linea(tit.strip())}</p><ul>{barras}</ul>{pie}</figure>'
    if tipo == "claves":
        lis = "".join(f"<li>{md_linea(f.lstrip('-* '))}</li>" for f in filas)
        return f'<aside class="nl-claves reveal"><p class="nl-k-t">{md_linea(arg or "Lo que debes saber")}</p><ul>{lis}</ul></aside>'
    if tipo == "cita":
        firma = f'<cite>{md_linea(arg)}</cite>' if arg else ""
        return f'<blockquote class="nl-cita reveal"><p>{md_linea(" ".join(filas))}</p>{firma}</blockquote>'
    if tipo == "pasos":
        lis = "".join(f'<li class="reveal"><span>{i:02d}</span><div>{md_linea(re.sub(r"^[-*]\s+", "", f.strip()))}</div></li>' for i, f in enumerate(filas, 1))
        return f'<ol class="nl-pasos">{lis}</ol>'
    if tipo == "tip":
        return f'<aside class="nl-tip reveal"><p class="nl-k-t">{md_linea(arg or "Tip KUNA")}</p><p>{md_linea(" ".join(filas))}</p></aside>'
    return ""


def markdown(md):
    salida, parrafo, lista, tipo = [], [], [], None
    indice = []
    secciones = []  # (titulo, ancla, primer parrafo) para el correo
    intro = []
    bloque = None
    nsec = 0

    def cerrar_p():
        if parrafo:
            salida.append("<p>" + md_linea(" ".join(parrafo)) + "</p>")
            if secciones and not secciones[-1][2]:
                secciones[-1][2] = " ".join(parrafo)
            elif not secciones and not intro:
                intro.append(" ".join(parrafo))
            parrafo.clear()

    def cerrar_l():
        nonlocal tipo
        if lista:
            salida.append(f"<{tipo}>" + "".join(f"<li>{md_linea(i)}</li>" for i in lista) + f"</{tipo}>")
            lista.clear()
        tipo = None

    for linea in md.splitlines():
        s = linea.strip()
        if bloque is not None:
            if s == ":::":
                salida.append(bloque_html(bloque[0], bloque[1], bloque[2])); bloque = None
            else:
                bloque[2].append(s)
            continue
        mb = re.match(r"^:::\s*(\w+)\s*(.*)$", s)
        if mb:
            cerrar_p(); cerrar_l(); bloque = (mb.group(1).lower(), mb.group(2).strip(), []); continue
        if not s:
            cerrar_p(); cerrar_l(); continue
        m = re.match(r"^(#{2,4})\s+(.*)$", s)
        if m:
            cerrar_p(); cerrar_l()
            n = len(m.group(1)); txt = m.group(2); ident = slugify(txt)
            if n == 2:
                txt = re.sub(r"^\d+[.)]\s+", "", txt)
                indice.append((ident, txt)); nsec += 1
                secciones.append([txt, ident, ""])
                salida.append(f'<h2 id="{ident}" class="nl-sec"><span class="nl-n">{nsec:02d}</span>{md_linea(txt)}</h2>')
                continue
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
    if bloque is not None:
        salida.append(bloque_html(bloque[0], bloque[1], bloque[2]))
    markdown.secciones, markdown.intro = secciones, (intro[0] if intro else "")
    return "\n".join(salida), indice

# ---------------------------------------------------------------------------
# Plantilla
# ---------------------------------------------------------------------------

def org_jsonld():
    return {
        "@type": "ProfessionalService",
        "@id": SITE_URL + "/#kuna",
        "name": NOMBRE_BUSCADOR,
        "alternateName": NOMBRE,
        "slogan": ESLOGAN,
        "sameAs": ["https://www.youtube.com/@KUNAMEDIOS"],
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
                f'Servicios <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4"/></svg></button>'
                f'<div class="nav-sub">{sub}</div></div>')
        else:
            on = ' class="activo" aria-current="page"' if activo == clave else ""
            items.append(f'<a href="{portada(r) if href == "index.html" else r + href}"{on}>{texto}</a>')
    return "\n    ".join(items)


def pagina(*, cuerpo, titulo, descripcion, ruta, activo, r, tono="petroleo", jsonld=None,
           og_tipo="website", imagen=None, clase="", robots="index, follow, max-image-preview:large"):
    url = SITE_URL + "/" + (ruta if ruta != "index.html" else "")
    if ruta.endswith("index.html") and ruta != "index.html":
        url = SITE_URL + "/" + ruta[: -len("index.html")]
    img = SITE_URL + "/" + (imagen or "assets/img/og-kuna.png")
    grafo = [org_jsonld(), {"@type": "WebSite", "@id": SITE_URL + "/#sitio", "url": SITE_URL + "/",
                            "name": NOMBRE_BUSCADOR, "alternateName": NOMBRE, "inLanguage": "es-CO", "publisher": {"@id": SITE_URL + "/#kuna"}}]
    if jsonld:
        grafo += jsonld if isinstance(jsonld, list) else [jsonld]
    ld = json.dumps({"@context": "https://schema.org", "@graph": grafo}, ensure_ascii=False)
    titulo_completo = titulo if NOMBRE in titulo or len(titulo) > 58 else f"{titulo} · {NOMBRE_BUSCADOR}"
    return f"""<!doctype html>
<html lang="es-CO">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(titulo_completo)}</title>
<meta name="description" content="{esc(descripcion)}">
<link rel="canonical" href="{url}">
<meta name="robots" content="{robots}">
<meta name="theme-color" content="#0A151B">
<meta property="og:locale" content="es_CO">
<meta property="og:site_name" content="{NOMBRE_BUSCADOR}">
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
<div class="barra-progreso" aria-hidden="true"><i></i></div>

<header class="top" id="top">
  <a class="top-logo" href="{portada(r)}" aria-label="KUNA, ir al inicio"><img src="{r}assets/img/simbolo-negativo.png" alt="" width="40" height="44"><span>KUNA</span></a>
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
      <a href="{r}historia.html">Historia</a><a href="{r}nosotros.html">Quiénes somos</a><a href="{r}proposito.html">Propósito</a><a href="{r}blog/">Blog</a><a href="{r}intranet/">Intranet del equipo</a>
    </nav>
    <div>
      <h2>Contacto</h2>
      <a href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">WhatsApp {TELEFONO}</a>
      <a href="mailto:{CORREO}">{CORREO}</a>
      <a href="https://www.youtube.com/@KUNAMEDIOS" target="_blank" rel="noopener">YouTube · @KUNAMEDIOS</a>
      <p>{CIUDAD}, {REGION} · Colombia</p>
    </div>
  </div>
  <nav class="wrap pie-servicios" aria-label="Servicios"><b>Servicios</b>{"".join(f'<a href="{r}servicios/{x["slug"]}.html">{esc(x["corto"])}</a>' for x in leer_servicios())}</nav>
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


# ---------------------------------------------------------------------------
# Proyectos por unidad (fuente/proyectos.json)
# ---------------------------------------------------------------------------

def leer_proyectos():
    ruta = os.path.join(FUENTE, "proyectos.json")
    return json.loads(leer(ruta)) if os.path.exists(ruta) else {"proyectos": [], "clientes": []}


def id_youtube(url):
    m = re.search(r"(?:youtu\.be/|v=|embed/|shorts/)([\w-]{11})", url or "")
    return m.group(1) if m else ""


def proyectos_html(unidad, r):
    datos = [p for p in leer_proyectos()["proyectos"] if p["unidad"] == unidad]
    if not datos:
        return ""
    datos.sort(key=lambda p: not p.get("arriba"))  # primero la selección; el resto queda plegado
    arriba = sum(1 for p in datos if p.get("arriba"))
    plegar = 0 < arriba < len(datos)
    if plegar:
        datos = [{**p, "mas": not p.get("arriba")} for p in datos]
    cats = []
    for p in datos:
        if p["categoria"] not in cats:
            cats.append(p["categoria"])
    filtros = '<button type="button" class="on" data-f="todo">Todos</button>' + "".join(
        f'<button type="button" data-f="{slugify(c)}">{esc(c)}</button>' for c in cats) if len(cats) > 1 else ""
    tarjetas = tarjetas_proyecto(datos, r)
    return (f'<div class="filtros reveal" role="group" aria-label="Filtrar proyectos" data-filtro-grupo="#pc-{unidad}">{filtros}</div>'
            f'<div class="pcards{" plegable" if plegar else ""}" id="pc-{unidad}">{"".join(tarjetas)}</div>'
            + (f'<p class="pc-todos"><button type="button" class="btn btn-linea" data-ver-todos="#pc-{unidad}"><span>Ver los {len(datos)} proyectos</span></button></p>' if plegar else "") +
            '<p class="pc-nota reveal">'
            '<a href="https://www.youtube.com/@KUNAMEDIOS" target="_blank" rel="noopener">Ver todos en nuestro canal de YouTube →</a></p>')


# Selección de la portada, en este orden (títulos de fuente/proyectos.json)
PORTADA = ["Lo que guarda el monte", "Comercial Decathlon", "Premios Bravo", "Comunicación interna y LinkedIn", "Plan de reconocimiento", "Zipa Lo Tiene"]


def portada_proyectos_html(r):
    todos = {p["titulo"]: p for p in leer_proyectos()["proyectos"]}
    datos = [{**todos[t], "destacado": False} for t in PORTADA if t in todos]
    return f'<div class="pcards pcards-3">{"".join(tarjetas_proyecto(datos, r))}</div>'


def enlaces_servicios_html(unidad, r):
    """Enlaces breves a las páginas de servicio de una unidad."""
    lista = [x for x in leer_servicios() if unidad == x["unidad"] or unidad in x.get("tambien", [])]
    return '<p class="srv-breves reveal"><b>También por separado:</b> ' + "".join(
        f'<a href="{r}servicios/{x["slug"]}.html">{esc(x["corto"])}</a>' for x in lista) + "</p>"


def tarjetas_proyecto(datos, r):
    tarjetas = []
    for i, p in enumerate(datos):
        yt = id_youtube(p.get("youtube"))
        img = p.get("img", "")
        if img and not img.startswith("http"):
            img = r + img
        if yt and not img:
            img = f"https://i.ytimg.com/vi/{yt}/hqdefault.jpg"
        pos = f' style="object-position:{p["pos"]}"' if p.get("pos") else ""  # encuadre de afiches verticales
        visual = f'<img class="pc-img" src="{img}" alt="" loading="lazy"{pos}>' if img else ""
        if p.get("logo"):
            visual += f'<img class="pc-logo" src="{p["logo"]}" alt="{esc(p.get("cliente") or p["titulo"])}" loading="lazy">'
        sin_img = not img and not p.get("logo")
        if sin_img:
            visual += (f'<span class="pc-poster-k">KUNA presenta</span><span class="pc-poster-t">{esc(p["titulo"])}</span>'
                       f'<span class="pc-poster-a">{esc(p.get("anio") or p["categoria"])}</span>')
        video = f' data-video="{r}{p["video"]}"' if p.get("video") else ""
        meta = " · ".join(x for x in [p.get("categoria"), p.get("anio", "")] if x)
        cli = f'<span class="pc-cli">{esc(p["cliente"])}</span>' if p.get("cliente") else ""
        marca = '<span class="pc-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>' if (yt or p.get("video")) else ""
        tarjetas.append(
            f'<article class="pcard reveal{" pc-dest" if p.get("destacado") else ""}{" pc-poster" if sin_img else ""}" data-cat="{slugify(p["categoria"])}" data-yt="{yt}"{video}{" data-sin-video" if p.get("sin_video") else ""}{" data-vertical" if p.get("vertical") else ""}{" data-mas" if p.get("mas") else ""} style="--i:{i % 6}">'
            f'<button type="button" class="pc-btn" data-cursor="{"Ver" if (yt or p.get("video")) else "Leer"}" aria-label="Ver {esc(p["titulo"])}">'
            f'<span class="pc-visual {p.get("fondo", "fo-5")}">{visual}<span class="pc-obt" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>{marca}</span>'
            f'<span class="pc-info"><span class="pc-cat">{esc(meta)}</span><span class="pc-t">{esc(p["titulo"])}</span>'
            f'{cli}</span></button>'
            f'<div class="pc-detalle" hidden><p>{esc(p["desc"])}</p></div></article>')
    return tarjetas


# ---------------------------------------------------------------------------
# Videos verticales propios (fuente/videos.json)
# ---------------------------------------------------------------------------

def leer_videos():
    return {v["id"]: v for v in json.loads(leer(os.path.join(FUENTE, "videos.json")))["videos"]}


def video_jsonld(v):
    return {"@type": "VideoObject", "name": v["titulo"], "description": v["desc"], "uploadDate": v["fecha"] + "T08:00:00-05:00",
            "duration": f"PT{v['duracion']}S", "inLanguage": "es", "publisher": {"@id": SITE_URL + "/#kuna"},
            "thumbnailUrl": f"{SITE_URL}/assets/img/videos/{v['id']}.jpg", "contentUrl": f"{SITE_URL}/assets/video/{v['id']}.mp4"}


def videos_html(unidad, r):
    tarjetas = "".join(
        f'<button type="button" class="vcard reveal" data-video="{r}assets/video/{v["id"]}.mp4" data-cursor="Ver" style="--i:{i}" aria-label="Ver el video: {esc(v["titulo"])}">'
        f'<span class="vc-visual"><img src="{r}assets/img/videos/{v["id"]}.jpg" alt="" width="720" height="1280" loading="lazy">'
        f'<span class="pc-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span></span>'
        f'<span class="pc-info"><span class="pc-cat">{esc(v["categoria"])}</span><span class="pc-t">{esc(v["titulo"])}</span><span class="pc-cli">{esc(v["desc"])}</span></span></button>'
        for i, v in enumerate(v for v in leer_videos().values() if v["unidad"] == unidad))
    return f'<div class="vcards">{tarjetas}</div>'


# ---------------------------------------------------------------------------
# Páginas de servicio (fuente/servicios.json): una por cada búsqueda importante
# ---------------------------------------------------------------------------

def leer_servicios():
    return json.loads(leer(os.path.join(FUENTE, "servicios.json")))["servicios"]


def servicios_html(unidad, r, excepto=""):
    """Tarjetas que enlazan a las páginas de servicio de una unidad (o de todas)."""
    todos = [x for x in leer_servicios() if x["slug"] != excepto]
    lista = [x for x in todos if unidad == "todas" or unidad == x["unidad"] or unidad in x.get("tambien", [])]
    if excepto:  # al pie de un servicio: siempre tres opciones, primero las de su unidad
        lista = (lista + [x for x in todos if x not in lista])[:3]
    return '<div class="srv-links">' + "".join(
        f'<a class="srv-link tilt reveal" href="{r}servicios/{x["slug"]}.html" data-cursor="Ver"><img src="{r}assets/img/recortes/{x["recorte"]}.webp" alt="" loading="lazy">'
        f'<b>{esc(x["corto"])}</b><span>{esc(x["lead"])}</span></a>' for x in lista) + "</div>"


def pagina_servicio(x, arts):
    r = "../"
    u = UNIDAD_INFO[x["unidad"]]
    ruta = f"servicios/{x['slug']}.html"
    url = f"{SITE_URL}/{ruta}"
    todos = {p["titulo"]: p for p in leer_proyectos()["proyectos"]}
    datos = [todos[t] for t in x["proyectos"]]  # KeyError = título mal escrito en servicios.json
    art = next(a for a in arts if a["slug"] == x["articulo"])
    wa = f"https://wa.me/{WHATSAPP}?text=" + quote(f"Hola KUNA, quiero cotizar: {x['corto']}")
    incluye = "".join(f'<div class="serv reveal"><i class="serv-n" aria-hidden="true">{n:02d}</i><div><h3>{esc(t)}</h3><p>{esc(d)}</p></div></div>' for n, (t, d) in enumerate(x["incluye"], 1))
    pasos = "".join(f'<li class="reveal"><span>{n:02d}</span><h3>{esc(t)}</h3><p>{esc(d)}</p></li>' for n, (t, d) in enumerate(x["pasos"], 1))
    faq = "".join(f'<details class="faq-i reveal"><summary>{esc(q)}</summary><div>{esc(a)}</div></details>' for q, a in x["faq"])
    cuerpo = f"""
<section class="pag-hero pag-hero-recorte">
  <canvas class="lienzo" aria-hidden="true"></canvas>
  <div class="visor" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
  <div class="hero-recorte hr-{x['recorte']}" aria-hidden="true"><span class="hr-halo" data-d="10"></span><span class="hr-texto" data-d="-18">{esc(x['palabra'])}</span><span class="hr-anillo" data-d="22"></span><img class="hr-figura" data-d="34" src="{r}assets/img/recortes/{x['recorte']}.webp" alt="" fetchpriority="high"></div>
  <div class="wrap pag-hero-in">
    <nav class="migas" aria-label="Ruta"><a href="{portada(r)}">Inicio</a><span>/</span><a href="{r}{u[4]}">{esc(u[2])}</a><span>/</span><span>{esc(x['corto'])}</span></nav>
    <h1 class="titulo-split">{esc(x['h1'])}</h1>
    <p class="lead">{esc(x['lead'])}</p>
    <div class="acc"><a class="btn btn-gold btn-xl magnet" href="{wa}" target="_blank" rel="noopener"><span>Cotizar por WhatsApp</span></a><a class="btn btn-linea btn-xl magnet" href="#trabajos"><span>Ver trabajos</span></a></div>
  </div>
</section>
<section class="seccion">
  <div class="wrap dos-col dos-col-top">
    <div class="sticky-col"><p class="eyebrow reveal">Qué hacemos</p><h2 class="titulo-split">{esc(x['bloque'])}</h2><p class="reveal">{esc(x['intro'])}</p></div>
    <div class="serv-lista">{incluye}</div>
  </div>
</section>
<section class="seccion oscura"><div class="wrap">
  <div class="sec-head"><p class="eyebrow reveal">Cómo trabajamos</p><h2 class="titulo-split">Cuatro tomas y listo.</h2></div>
  <ol class="metodo metodo-4">{pasos}</ol>
</div></section>
<section class="seccion" id="trabajos"><div class="wrap">
  <div class="sec-head"><p class="eyebrow reveal">Trabajos de KUNA</p><h2 class="titulo-split">Proyectos relacionados.</h2></div>
  <div class="pcards">{"".join(tarjetas_proyecto(datos, r))}</div>
  <div class="acc reveal"><a class="btn btn-linea magnet" href="{r}{u[4]}#proyectos"><span>Ver todos los proyectos</span></a></div>
</div></section>
<section class="seccion oscura"><div class="wrap faq">
  <div class="sec-head"><p class="eyebrow reveal">Preguntas frecuentes</p><h2 class="titulo-split">Antes de empezar.</h2></div>{faq}
</div></section>
<section class="seccion"><div class="wrap">
  <div class="sec-head"><p class="eyebrow reveal">Sigue explorando</p><h2 class="titulo-split">También te puede servir.</h2></div>
  {servicios_html(x['unidad'], r, x['slug'])}
  <div class="posts srv-post">{tarjeta_articulo(art, r)}</div>
</div></section>
<section class="cta-final"><canvas class="lienzo" aria-hidden="true"></canvas><div class="wrap">
  <h2 class="cta-t titulo-split">Cuéntanos qué necesitas.</h2>
  <p class="lead reveal">Te respondemos con una propuesta.</p>
  <div class="acc reveal"><a class="btn btn-gold btn-xl magnet" href="{wa}" target="_blank" rel="noopener"><span>Escribir por WhatsApp</span></a><a class="btn btn-linea btn-xl magnet" href="{r}contacto.html?unidad={x['unidad']}"><span>Usar el formulario</span></a></div>
</div></section>"""
    ld = [{"@type": "Service", "name": x["corto"], "serviceType": x["servicio"], "description": x["descripcion"],
           "provider": {"@id": SITE_URL + "/#kuna"}, "areaServed": x["zonas"], "url": url},
          {"@type": "BreadcrumbList", "itemListElement": [
              {"@type": "ListItem", "position": 1, "name": "Inicio", "item": SITE_URL + "/"},
              {"@type": "ListItem", "position": 2, "name": u[2], "item": f"{SITE_URL}/{u[4]}"},
              {"@type": "ListItem", "position": 3, "name": x["corto"]}]}]
    return pagina(cuerpo=cuerpo, titulo=x["titulo"], descripcion=x["descripcion"], ruta=ruta, activo=x["unidad"],
                  r=r, tono=x["unidad"], jsonld=ld)


def leer_productos():
    return json.loads(leer(os.path.join(FUENTE, "productos.json")))["productos"]


def aparatos_html(r):
    """Pantallas reales de los productos, en profundidad (portada y tarjeta de la unidad)."""
    capas = {"atajo": 14, "trukango": 26, "revuelo": 32, "kuerpo": 40}
    return "".join(
        f'<span class="ap ap-{p["id"]} ap-{p["formato"]}" data-d="{capas.get(p["id"], 20)}"><img src="{r}{p["pantalla"]}" alt=""></span>'
        for p in leer_productos() if p.get("pantalla"))


def productos_html(r):
    """Una franja por producto, con el color de su propia marca (fuente/productos.json)."""
    franjas = []
    for p in leer_productos():
        nombre = esc(p["nombre"])
        # Solo logos oficiales: mientras no haya archivo, va el nombre en texto.
        marca = f'<h2 class="prod-marca"><img src="{r}{p["logo"]}" alt="{nombre}"></h2>' if p.get("logo") else f'<h2 class="prod-marca">{nombre}</h2>'
        if p.get("logo") and p.get("icono"):
            marca = f'<h2 class="prod-marca prod-marca-icono"><img src="{r}{p["logo"]}" alt="">{nombre}</h2>'
        if p.get("url"):
            boton = f'<a class="btn btn-xl prod-btn" href="{esc(p["url"])}" target="_blank" rel="noopener"><span>Ir a {nombre}</span></a>'
        elif p.get("nota"):
            boton = f'<p class="prod-nota">{esc(p["nota"])}</p>'
        else:
            boton = f'<a class="btn btn-xl prod-btn" href="{r}contacto.html?unidad=productos"><span>Pregúntanos por {nombre}</span></a>'
        puntos = "".join(f"<li>{esc(x)}</li>" for x in p["puntos"])
        if p.get("video"):
            media = f'<video src="{r}{p["video"]}" poster="{r}{p["poster"]}" muted loop playsinline preload="none" data-prod-video aria-hidden="true"></video>'
        elif not p.get("pantalla"):
            media = f'<img src="{r}{p["logo"]}" alt="" loading="lazy">'
        else:
            media = f'<img src="{r}{p.get("imagen") or p["pantalla"]}" alt="Pantalla de {nombre}" loading="lazy">'
        extra = f'<span class="ap ap-movil prod-movil"><img src="{r}{p["pantalla"]}" alt="" loading="lazy"></span>' if p["formato"] == "movil" and not p.get("video") else ""
        if p.get("mas"):
            extra += '<span class="prod-mas">' + "".join(f'<img src="{r}{x}" alt="" loading="lazy">' for x in p["mas"]) + '</span>'
        c = p["colores"]
        franjas.append(
            f'<section class="prod" id="{p["id"]}" style="--pf:{c["fondo"]};--pt:{c["texto"]};--pa:{c["acento"]};--pb:{c["boton_texto"]}">'
            f'<div class="wrap prod-in"><div class="prod-txt">{marca}<p class="prod-linea">{esc(p["linea"])}</p>'
            f'<p class="prod-desc">{esc(p["desc"])}</p><ul class="prod-puntos">{puntos}</ul>{boton}</div>'
            f'<div class="prod-vis reveal"><span class="prod-pantalla{" prod-solo-logo" if not p.get("pantalla") else ""}">{media}</span>{extra}</div></div></section>')
    return "".join(franjas)


def clientes_html():
    cl = leer_proyectos().get("clientes", [])
    def item(c):
        if isinstance(c, dict) and c.get("logo"):
            return f'<li class="cl-logo"><img src="{c["logo"]}" alt="{esc(c["nombre"])}" title="{esc(c["nombre"])}"></li>'
        nombre = c["nombre"] if isinstance(c, dict) else c
        return f'<li class="cl-txt">{esc(nombre)}</li>'
    fila = "".join(item(c) for c in cl)
    return f'<div class="clientes" aria-label="Clientes y aliados"><ul>{fila}</ul><ul aria-hidden="true">{fila}</ul></div>'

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
        claves = re.search(r"^:::\s*claves.*?\n(.*?)\n:::", cuerpo, re.S | re.M)
        cifras = re.search(r"^:::\s*cifras.*?\n(.*?)\n:::", cuerpo, re.S | re.M)
        arts.append({**datos, "slug": slug, "html": html_cuerpo, "indice": indice,
                     "secciones": markdown.secciones, "intro": markdown.intro,
                     "claves": [l.strip().lstrip("-* ") for l in claves.group(1).splitlines() if l.strip()] if claves else [],
                     "cifras": [l.strip().partition("|")[::2] for l in cifras.group(1).splitlines() if l.strip()] if cifras else [],
                     "minutos": max(2, math.ceil(palabras / 220))})
    arts.sort(key=lambda a: a["fecha"])
    for i, a in enumerate(arts, 1):
        a["edicion"] = i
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
            f'<span class="post-mas">{"Video y " if a.get("video") else ""}{a["minutos"]} min de lectura <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></a>')


def caja_suscripcion(r, origen="blog"):
    return f"""<form class="nl-sus reveal" data-suscribir novalidate>
  <div><p class="eyebrow">Newsletter KUNA</p><h2>Recibe la próxima edición en tu correo.</h2>
  <p>Una edición por semana con ideas prácticas de producción, cultura organizacional e inteligencia artificial. Sin relleno, y te das de baja cuando quieras.</p></div>
  <div class="nl-sus-campos"><input type="email" name="correo" placeholder="tu@empresa.com" aria-label="Tu correo" required>
  <label class="nl-sus-ok"><input type="checkbox" name="acepto" required> Autorizo a KUNA a tratar mis datos para enviarme el newsletter (Ley 1581 de 2012).</label>
  <button class="btn btn-gold magnet" type="submit"><span>Suscribirme</span></button><p class="nl-sus-aviso" role="status"></p></div>
</form>"""


# Figuras del blog (assets/img/recortes). Rotan por edición para no repetir las mismas caras; sumar nuevas al final.
RECORTES_PORTADA = {
    "consultoria": ["megafono", "actor", "consultora"],
    "produccion": ["fotografa", "director", "camara-set"],
    "gestion": ["analista", "llamada", "ejecutiva"],
}
RECORTES_ARTE = [
    "silla-director", "celular", "claqueta", "consultora", "microfono", "llamada", "camara-cine", "megafono",
    "bailarina", "proposito", "actor", "saxofonista", "cantante", "bailarin", "proyector", "actriz",
    "camarografo", "camara-set", "gala", "escena", "ballet", "mascara", "breakdance", "actriz-epoca",
    "director", "fotografa", "ejecutiva", "lector",
]


def pagina_articulo(a, todos):
    r = "../"
    u = UNIDAD_INFO.get(a.get("unidad", ""), UNIDADES[1])
    indice = "".join(f'<li><a href="#{i}"><span>{n:02d}</span>{esc(t)}</a></li>' for n, (i, t) in enumerate(a["indice"], 1))
    relacionados = [x for x in todos if x["slug"] != a["slug"]][:2]
    rel = "".join(tarjeta_articulo(x, r) for x in relacionados)
    unidad = u[0] if u[0] in RECORTES_PORTADA else "produccion"
    texto_fig = {"consultoria": "CULTURA", "produccion": "ACCIÓN", "gestion": "DATOS"}[unidad]
    previos = sum(1 for x in todos if x.get("unidad") == a.get("unidad") and x["edicion"] < a["edicion"])
    recorte = RECORTES_PORTADA[unidad][previos % len(RECORTES_PORTADA[unidad])]
    url = f"{SITE_URL}/blog/{a['slug']}.html"
    arte = [x for x in RECORTES_ARTE if x != recorte]
    partes = re.split(r'(?=<h2 id="[^"]*" class="nl-sec">)', a["html"])
    html_esc = partes[0]
    video = leer_videos()[a["video"]] if a.get("video") else None  # KeyError = id mal escrito en la cabecera
    if video:
        html_esc = (f'<section class="nl-video"><div class="nl-video-marco reveal"><video src="{r}assets/video/{video["id"]}.mp4" poster="{r}assets/img/videos/{video["id"]}.jpg" '
                    f'controls playsinline preload="none" width="720" height="1280" aria-label="Video: {esc(video["titulo"])}"></video></div><div class="nl-esc-txt">{partes[0]}</div></section>')
    for n, parte in enumerate(partes[1:]):
        fig = arte[((a["edicion"] - 1) * 4 + n) % len(arte)]
        lado = "izq" if n % 2 == 0 else "der"
        html_esc += (f'<section class="nl-esc nl-esc-{lado}"><figure class="nl-arte reveal" data-remolino aria-hidden="true">'
                     f'<img src="{r}assets/img/recortes/{fig}.webp" alt="" loading="lazy"></figure><div class="nl-esc-txt">{parte}</div></section>')
    cuerpo = f"""
<div class="nl-progreso" aria-hidden="true"><i></i></div>
<article class="articulo es-newsletter">
  <header class="art-hero pag-hero-recorte">
    <canvas class="lienzo" aria-hidden="true"></canvas>
    <div class="visor" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <div class="hero-recorte hr-{recorte}" aria-hidden="true"><span class="hr-halo" data-d="10"></span><span class="hr-texto" data-d="-18">{texto_fig}</span><span class="hr-anillo" data-d="22"></span><img class="hr-figura" data-d="34" src="{r}assets/img/recortes/{recorte}.webp" alt=""></div>
    <div class="wrap art-hero-in">
      <nav class="migas" aria-label="Ruta"><a href="{portada(r)}">Inicio</a><span>/</span><a href="{r}blog/">Blog</a><span>/</span><span>{esc(a.get("categoria", "Artículo"))}</span></nav>
      <p class="nl-edicion"><b>Newsletter KUNA</b><span>Edición N.º {a["edicion"]:02d}</span><span>{esc(a.get("categoria", "Artículo"))}</span></p>
      <h1 class="titulo-split">{esc(a["titulo"])}</h1>
      <p class="art-lead">{esc(a["descripcion"])}</p>
      <p class="art-datos"><span>Por {esc(a.get("autor", "Equipo KUNA"))}</span><time datetime="{a["fecha"]}">{fecha_larga(a["fecha"])}</time><span>{a["minutos"]} min de lectura</span></p>
    </div>
  </header>
  <nav class="wrap nl-sumario reveal" aria-label="En esta edición"><p>En esta edición</p><ol>{indice}</ol></nav>
  <div class="wrap art-grid nl-grid">
    <div class="art-cuerpo prosa">{html_esc}
      <div class="nl-compartir"><span>Comparte esta edición</span>
        <a href="https://wa.me/?text={quote(a['titulo'] + ' ' + url)}" target="_blank" rel="noopener">WhatsApp</a>
        <a href="https://www.linkedin.com/sharing/share-offsite/?url={quote(url)}" target="_blank" rel="noopener">LinkedIn</a>
        <a href="mailto:?subject={quote(a['titulo'])}&amp;body={quote(url)}">Correo</a></div>
      <div class="art-cta">
        <p class="eyebrow">{u[1]} · {esc(u[2])}</p>
        <h2>¿Quieres llevar esto a tu empresa o proyecto?</h2>
        <p>{esc(u[3])}. Cuéntanos qué necesitas y te respondemos con una propuesta.</p>
        <div class="acc"><a class="btn btn-gold magnet" href="{r}contacto.html?unidad={u[0]}"><span>Hablemos</span></a><a class="btn btn-linea" href="{r}{u[4]}"><span>Ver la unidad</span></a></div>
      </div>
    </div>
  </div>
  <section class="wrap">{caja_suscripcion(r)}</section>
  {"<section class='wrap rel'><h2 class='reveal'>Ediciones anteriores</h2><div class='posts'>" + rel + "</div></section>" if rel else ""}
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
    if video:
        ld["video"] = video_jsonld(video)
    return pagina(cuerpo=cuerpo, titulo=a["titulo"], descripcion=a["descripcion"],
                  ruta=f"blog/{a['slug']}.html", activo="blog", r=r, tono=u[0],
                  jsonld=[ld, migas], og_tipo="article", clase="es-articulo")



def correo_articulo(a):
    """Versión de correo (HTML con tablas y estilos en línea, compatible con Gmail y Outlook)."""
    u = UNIDAD_INFO.get(a.get("unidad", ""), UNIDADES[1])
    img = u[0] if u[0] in ("consultoria", "produccion", "gestion") else "produccion"
    url = f"{SITE_URL}/blog/{a['slug']}.html"
    utm = "?utm_source=newsletter&utm_medium=email&utm_campaign=" + a["slug"]
    F = "font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;"
    def p(t, extra=""):
        return f'<p style="{F}margin:0 0 16px;font-size:16px;line-height:1.6;color:#2b3338;{extra}">{md_linea(t)}</p>'
    claves = ""
    if a["claves"]:
        lis = "".join(f'<tr><td valign="top" style="{F}padding:0 10px 10px 0;color:#B08950;font-size:16px;font-weight:800">&#9679;</td><td style="{F}padding:0 0 10px;font-size:15px;line-height:1.5;color:#0A151B">{md_linea(c)}</td></tr>' for c in a["claves"])
        claves = f'<tr><td style="padding:8px 40px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5EFE6;border-radius:14px"><tr><td style="padding:22px 24px"><p style="{F}margin:0 0 12px;font-size:12px;letter-spacing:2px;text-transform:uppercase;font-weight:800;color:#B08950">Lo que debes saber</p><table role="presentation" cellpadding="0" cellspacing="0">{lis}</table></td></tr></table></td></tr>'
    cifras = ""
    if a["cifras"]:
        celdas = "".join(f'<td width="{100 // len(a["cifras"])}%" valign="top" style="padding:0 6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0A151B;border-radius:12px"><tr><td style="{F}padding:18px 14px;text-align:center"><p style="{F}margin:0;font-size:30px;font-weight:800;color:#E9D3AE">{esc(v.strip())}</p><p style="{F}margin:6px 0 0;font-size:13px;line-height:1.4;color:#c9cdcf">{md_linea(t.strip())}</p></td></tr></table></td>' for v, t in a["cifras"][:3])
        cifras = f'<tr><td style="padding:0 34px 26px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>{celdas}</tr></table></td></tr>'
    secs = ""
    for n, (tit, ancla, par) in enumerate(a["secciones"][:6], 1):
        resumen = par if len(par) < 260 else par[:250].rsplit(" ", 1)[0] + "…"
        secs += (f'<tr><td style="padding:0 40px 22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e6e1d8"><tr>'
                 f'<td width="54" valign="top" style="{F}padding:18px 0 0;font-size:22px;font-weight:800;color:#B08950">{n:02d}</td>'
                 f'<td valign="top" style="padding:18px 0 0"><p style="{F}margin:0 0 6px;font-size:18px;font-weight:800;line-height:1.3;color:#0A151B">{md_linea(tit)}</p>'
                 f'{p(resumen, "font-size:15px;margin:0 0 8px")}<a href="{url}{utm}#{ancla}" style="{F}font-size:14px;font-weight:700;color:#23535F;text-decoration:none">Leer esta sección &rarr;</a></td></tr></table></td></tr>')
    return f"""<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>{esc(a["titulo"])} · Newsletter KUNA</title></head>
<body style="margin:0;padding:0;background:#EDEAE4">
<div style="display:none;max-height:0;overflow:hidden">{esc(a["descripcion"])}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EDEAE4"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden">
<tr><td style="background:#0A151B;padding:22px 40px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td><img src="{SITE_URL}/assets/img/correo/logo.png" width="56" alt="KUNA" style="display:block;border:0"></td>
<td align="right" style="{F}font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#B08950;font-weight:700">Newsletter · Edición N.º {a["edicion"]:02d}</td></tr></table></td></tr>
<tr><td><a href="{url}{utm}"><img src="{SITE_URL}/assets/img/correo/{img}.jpg" width="600" alt="" style="display:block;width:100%;height:auto;border:0"></a></td></tr>
<tr><td style="padding:32px 40px 8px"><p style="{F}margin:0 0 10px;font-size:12px;letter-spacing:2px;text-transform:uppercase;font-weight:800;color:#23535F">{esc(a.get("categoria", "Blog"))} · {a["minutos"]} min</p>
<h1 style="{F}margin:0 0 14px;font-size:30px;line-height:1.15;color:#0A151B">{esc(a["titulo"])}</h1>
{p(a["intro"] or a["descripcion"])}</td></tr>
{claves}{cifras}{secs}
<tr><td align="center" style="padding:10px 40px 36px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:#B08950;border-radius:999px"><a href="{url}{utm}" style="{F}display:inline-block;padding:15px 30px;font-size:16px;font-weight:800;color:#0A151B;text-decoration:none">Leer la edición completa</a></td></tr></table></td></tr>
<tr><td style="background:#23535F;padding:28px 40px"><p style="{F}margin:0 0 6px;font-size:20px;font-weight:800;color:#ffffff">¿Lo llevamos a tu empresa?</p>
<p style="{F}margin:0 0 14px;font-size:15px;line-height:1.5;color:#dbe6e8">{esc(u[3])}.</p>
<a href="{SITE_URL}/contacto.html{utm}&amp;unidad={u[0]}" style="{F}font-size:15px;font-weight:800;color:#E9D3AE;text-decoration:none">Hablemos &rarr;</a></td></tr>
<tr><td style="padding:24px 40px;background:#0A151B"><p style="{F}margin:0 0 8px;font-size:12px;line-height:1.6;color:#9DA1A2">KUNA · Zipaquirá, Cundinamarca, Colombia · <a href="{SITE_URL}" style="color:#B08950">kunamedios.com</a></p>
<p style="{F}margin:0;font-size:12px;line-height:1.6;color:#9DA1A2">Recibes este correo porque autorizaste a KUNA a enviarte su newsletter (Ley 1581 de 2012). <a href="{{{{ unsubscribe }}}}" style="color:#B08950">Darme de baja</a> · <a href="{url}" style="color:#B08950">Ver en el navegador</a></p></td></tr>
</table></td></tr></table></body></html>"""

def pagina_blog(arts):
    r = "../"
    filtros = '<button type="button" class="on" data-f="todo">Todo</button>' + "".join(
        f'<button type="button" data-f="{u[0]}">{esc(u[2])}</button>' for u in UNIDADES if any(a.get("unidad") == u[0] for a in arts))
    tarjetas = "".join(tarjeta_articulo(a, r) for a in arts)
    cuerpo = f"""
<section class="pag-hero pag-hero-recorte">
  <canvas class="lienzo" aria-hidden="true"></canvas>
  <div class="visor" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
  <div class="hero-recorte hr-lector" aria-hidden="true"><span class="hr-halo" data-d="10"></span><span class="hr-texto" data-d="-18">LEE</span><span class="hr-anillo" data-d="22"></span><img class="hr-figura" data-d="34" src="{r}assets/img/recortes/lector.webp" alt="" fetchpriority="high"></div>
  <div class="wrap pag-hero-in">
    <p class="claqueta" aria-hidden="true">ESC. 07 · BLOG · TOMA 1</p>
    <p class="eyebrow scramble">Newsletter y blog de KUNA</p>
    <h1 class="titulo-split">Ideas para crear el futuro de tu marca, tu equipo y tu negocio.</h1>
    <p class="lead">Guías prácticas sobre producción audiovisual, cultura organizacional, gestión administrativa e inteligencia artificial para empresas en Colombia.</p>
  </div>
</section>
<section class="seccion">
  <div class="wrap">
    <div class="filtros reveal" role="group" aria-label="Filtrar por unidad">{filtros}</div>
    <div class="posts posts-lista">{tarjetas}</div>
    {caja_suscripcion(r)}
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
    CAMBIADAS.clear()
    ruta_mapa = os.path.join(RAIZ, "sitemap.xml")
    fechas = dict(re.findall(r"<loc>(.*?)</loc><lastmod>(.*?)</lastmod>", leer(ruta_mapa))) if os.path.exists(ruta_mapa) else {}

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
        cuerpo = re.sub(r"\{\{PROYECTOS:(\w+)\}\}", lambda m: proyectos_html(m.group(1), r), cuerpo)
        unidades_video = re.findall(r"\{\{VIDEOS:(\w+)\}\}", cuerpo)
        cuerpo = re.sub(r"\{\{VIDEOS:(\w+)\}\}", lambda m: videos_html(m.group(1), r), cuerpo)
        cuerpo = re.sub(r"\{\{SERVICIOS:(\w+)\}\}", lambda m: servicios_html(m.group(1), r), cuerpo)
        cuerpo = re.sub(r"\{\{ENLACES_SERVICIOS:(\w+)\}\}", lambda m: enlaces_servicios_html(m.group(1), r), cuerpo)
        cuerpo = cuerpo.replace("{{PORTADA_PROYECTOS}}", portada_proyectos_html(r))
        if "{{PRODUCTOS}}" in cuerpo:
            cuerpo = cuerpo.replace("{{PRODUCTOS}}", productos_html(r))
        if "{{APARATOS}}" in cuerpo:
            cuerpo = cuerpo.replace("{{APARATOS}}", aparatos_html(r))
        if "{{CLIENTES}}" in cuerpo:
            cuerpo = cuerpo.replace("{{CLIENTES}}", clientes_html())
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
        if unidades_video:
            jsonld = (jsonld if isinstance(jsonld, list) else [jsonld] if jsonld else []) + [
                video_jsonld(v) for v in leer_videos().values() if v["unidad"] in unidades_video]
        escribir(ruta, pagina(cuerpo=cuerpo, titulo=datos["titulo"], descripcion=datos["descripcion"], ruta=ruta,
                              activo=datos.get("menu", ""), r=r, tono=datos.get("tono", "petroleo"),
                              jsonld=jsonld, clase=datos.get("clase", "")))
        generadas.append((ruta, datos.get("prioridad", "0.8")))

    # Servicios
    servicios = leer_servicios()
    for x in servicios:
        escribir(f"servicios/{x['slug']}.html", pagina_servicio(x, arts))
        generadas.append((f"servicios/{x['slug']}.html", "0.9"))
    for f in os.listdir(os.path.join(RAIZ, "servicios")):
        if f.endswith(".html") and f[:-5] not in {x["slug"] for x in servicios}:
            os.remove(os.path.join(RAIZ, "servicios", f))

    # Página de error (GitHub Pages la muestra en cualquier dirección que no exista)
    escribir("404.html", pagina(
        cuerpo=f"""<section class="pag-hero"><canvas class="lienzo" aria-hidden="true"></canvas><div class="wrap pag-hero-in">
<p class="eyebrow">Error 404</p><h1 class="titulo-split">Esta toma no quedó en el corte final.</h1>
<p class="lead">La página que buscas no existe o cambió de lugar.</p>
<div class="acc"><a class="btn btn-gold btn-xl magnet" href="/"><span>Volver al inicio</span></a></div></div></section>
<section class="seccion"><div class="wrap">{servicios_html("todas", "/")}</div></section>""",
        titulo="Página no encontrada", descripcion="La página que buscas no existe o cambió de lugar.",
        ruta="404.html", activo="", r="/", robots="noindex"))

    # Blog
    escribir("blog/index.html", pagina_blog(arts))
    generadas.append(("blog/", "0.8"))
    for a in arts:
        escribir(f"blog/{a['slug']}.html", pagina_articulo(a, arts))
        escribir(f"newsletter/{a['slug']}.html", correo_articulo(a))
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
        # La fecha solo se mueve si la página cambió: Google ignora los mapas que dicen "hoy" siempre
        archivo = ruta + "index.html" if ruta.endswith("/") else ruta
        fecha = fechas.get(loc, hoy) if archivo not in CAMBIADAS else hoy
        urls.append(f"  <url><loc>{loc}</loc><lastmod>{fecha}</lastmod><priority>{prio}</priority></url>")
    escribir("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
             + "\n".join(urls) + "\n</urlset>\n")

    # robots.txt
    escribir("robots.txt", f"User-agent: *\nAllow: /\nDisallow: /intranet/\nDisallow: /newsletter/\n\nSitemap: {SITE_URL}/sitemap.xml\n")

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
              f"> KUNA es una empresa de {CIUDAD} ({REGION}, Colombia) con cuatro unidades de negocio: consultoría organizacional "
              "(comunicación corporativa, cultura organizacional y bienestar laboral), producción audiovisual (videoclips, "
              "largometrajes, cortometrajes, documentales, series y contenido de marca), gestión administrativa y contable "
              "con automatización e inteligencia artificial para negocios, y productos digitales propios "
              f"({', '.join(p['nombre'] for p in leer_productos())}).", "",
              f"Contacto: WhatsApp {TELEFONO} · {CORREO}", "", "## Páginas"]
    for clave, texto, href in [("inicio", "Inicio", "index.html"), *MENU, ("historia", "Historia", "historia.html")]:
        if href:
            lineas.append(f"- [{texto}]({SITE_URL}/{'' if href == 'index.html' else href})")
    for u in UNIDADES:
        lineas.append(f"- [{u[2]}]({SITE_URL}/{u[4]}): {u[3]}")
    lineas += ["", "## Servicios"] + [f"- [{x['titulo']}]({SITE_URL}/servicios/{x['slug']}.html): {x['descripcion']}" for x in servicios]
    lineas += ["", "## Blog"] + [f"- [{a['titulo']}]({SITE_URL}/blog/{a['slug']}.html): {a['descripcion']}" for a in arts]
    escribir("llms.txt", "\n".join(lineas) + "\n")

    print(f"Listo: {len(generadas)} páginas, {len(arts)} artículos.")


if __name__ == "__main__":
    construir()

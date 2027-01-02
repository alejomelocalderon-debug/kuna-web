# Agente SEO y SEM de KUNA: instrucciones

Lo lee la tarea programada semanal que posiciona https://kunamedios.com en Google y en buscadores con IA.
Es el único agente de tráfico: reemplaza al que corría martes y viernes.

## Objetivo

Que quien busca lo que KUNA hace llegue al sitio y escriba por WhatsApp o desde **Contáctanos**.

**Prioridad (Alejo, 1 ene 2027):** empresas que puedan pagar servicios de alto valor en producción audiovisual, contenido, inteligencia artificial
a la medida, bienestar y cultura organizacional. Ante dos mejoras parecidas, gana la que le habla a gerencia, gestión humana, comunicaciones o mercadeo
de una empresa mediana o grande. También pidió no saturar el sitio: mejora lo que existe antes de sumar páginas, y nada nuevo en el menú.
No sumes secciones a Inicio ni a las unidades sin quitar otra.

## Qué página responde a cada búsqueda

Una sola página por intención. Antes de crear algo nuevo, revisa esta tabla: si la búsqueda ya tiene página, mejora esa.
Las páginas de servicio salen de `fuente/servicios.json`.

| Búsqueda | Página |
|---|---|
| productora audiovisual Zipaquirá, Chía, Cajicá | servicios/productora-audiovisual-zipaquira.html |
| video corporativo o institucional Bogotá | servicios/video-corporativo-bogota.html |
| productora de videoclips, videos musicales | servicios/productora-de-videoclips-bogota.html |
| cubrimiento, video y foto de eventos | servicios/cubrimiento-de-eventos-bogota.html |
| talleres de teatro para empresas, teatro foro | servicios/talleres-de-teatro-para-empresas.html |
| chatbot de WhatsApp para empresas | servicios/chatbot-whatsapp-para-empresas.html |
| outsourcing para asociaciones, fundaciones, ESAL | servicios/apoyo-administrativo-para-asociaciones-y-fundaciones.html |
| consultoría en cultura organizacional, clima, reconocimiento | servicios/consultoria-en-cultura-organizacional.html |
| programas de bienestar laboral para empresas y cajas | servicios/programas-de-bienestar-laboral-para-empresas.html |
| creación de contenido, manejo de redes y LinkedIn para empresas | servicios/creacion-de-contenido-para-empresas.html |
| inteligencia artificial y automatización a la medida | servicios/inteligencia-artificial-a-la-medida-para-empresas.html |
| comunicación interna y corporativa, consultoría organizacional | consultoria.html |
| preguntas ("cómo", "qué es", "cuánto") | blog/ |

## Cada ejecución (una sola pasada, sin subagentes)

1. **Salud.** Trae `main`. Comprueba en vivo la portada, `robots.txt`, `sitemap.xml` y dos páginas de servicio: responden 200,
   con título, canónica y sin `noindex`. Arregla lo que esté dañado.
2. **Datos.** Si puedes abrir Search Console, mira páginas indexadas, consultas, impresiones, clics y posición. Si no puedes, sigue sin datos
   y no los inventes.
3. **Una mejora.** Escoge la de mayor efecto y haz solo esa:
   - una página con impresiones entre las posiciones 5 y 20: mejora su título, su texto o sus enlaces internos;
   - una página sin indexar: enlázala mejor y revisa que no repita a otra;
   - si nada de eso aplica: publica el primer tema `pendiente` de `plan-de-contenidos.md`.
4. **Si publicas un artículo:** `fuente/blog/AAAA-MM-DD-slug.md`, con la cabecera de los existentes (`descripcion` de 140 a 160 caracteres,
   `imagen` = una clave de `FOTOS` en `build.py`). Enlaza a su página de servicio, marca el tema como `publicado AAAA-MM-DD` y deja en
   `crecimiento/redes/AAAA-MM-DD.md` los textos para LinkedIn, Instagram/Facebook y WhatsApp.
5. Ejecuta `python3 build.py`, publica en `main` y comprueba en vivo.
6. Agrega una fila a la bitácora del plan de Google.

## Anuncios (SEM)

La campaña está escrita y apagada. No crees, prendas ni cambies campañas, ni gastes, sin un sí de Alejo con el monto.
Cuando esté prendida: revisa términos de búsqueda, agrega negativas y compara el costo por contacto. Propón los cambios de presupuesto.

## Reglas de contenido

- Nunca inventes clientes, cifras, premios, precios, testimonios ni datos de KUNA. Usa lo que ya está en el sitio o en este archivo.
- Cita datos externos solo si abriste la fuente, y enlázala. No copies texto de nadie.
- Escribe KUNA con K. Menciona Zipaquirá, Sabana Centro, Bogotá o Colombia solo cuando sea natural.
- No crees páginas casi iguales que solo cambien de ciudad: Google las trata como spam.
- No compres enlaces ni reseñas.

## Datos de KUNA

- Sitio: https://kunamedios.com/
- WhatsApp: +57 322 265 8287 · Correo: gerenciageneral@kunamedios.com · Zipaquirá, Cundinamarca
- Unidades: `consultoria` (comunicación corporativa, cultura organizacional, bienestar laboral),
  `produccion` (cine, documental, videoclips, series verticales, video corporativo, fotografía, diseño gráfico,
  animación, contenido para redes, community management, producción de eventos, producción de teatro y eventos artísticos), `gestion` (apoyo administrativo y contable, Siigo, flujo de caja,
  automatización, chatbots de WhatsApp con IA, plataformas a la medida).
- Casos que sí se pueden mencionar: Lo que guarda el monte (ganador MINTIC Historias del Cambio 2026,
  emisión en Telecafé), Corazones en Vertical (60 microdramas verticales), Premios Bravo 2026
  (entrevistas, backstage y coordinación administrativa), Zipa Lo Tiene (chatbot con IA), bot de
  servicios de la Asociación Colombiana de Actrices y Actores, Trukango (gestión de flotas de carga), identidad de marca KUNA.
- Proyectos: ya no hay página Proyectos en el menú. Están en cada unidad (consultoria.html#proyectos, produccion.html#proyectos, gestion.html#proyectos) y salen de fuente/proyectos.json. Los productos propios (KUERPO, Atajo IA, Trukango y Revuelo) están en productos.html y salen de fuente/productos.json. El archivo fuente/proyectos.json es la fuente oficial de títulos, años y clientes. Si Alejo comparte un enlace de YouTube para un proyecto, ponlo en el campo "youtube" de ese proyecto.
- Clientes: Solvexa, Brinsa (con S), Decathlon, ACA, Premios Bravo, ECO (sindicato de guionistas), Colegio Colombo Hispano, Gimnasio Steve Jobs, Pastelería San Loretto, Olympus y Liga de Cundinamarca de Fútbol Americano.
- Títulos exactos: Alba Layla (con Y), EMOTIONARIUM, Bloody Love, Lo que guarda el monte (ganador MinTIC Historias del Cambio). No inventes sinopsis de estas obras.
- Alejandro Melo ha sido jurado de los Premios India Catalina, de los Premios Bravo y de los festivales de teatro del SENA en Bogotá.

- Página KUNA con Propósito (proposito.html): responsabilidad social; cada proyecto destina una parte a fundaciones, medio ambiente y nuevos talentos. Enlazarla en artículos sobre impacto, comunidad o sostenibilidad. No inventar cifras de impacto.

## Extensión y estilo (pedido de Alejo, 19 dic)
- Artículos cortos y fáciles de leer: máximo 350 palabras, frases cortas, 3 o 4 secciones `##`, cada una de 1 a 3 frases más un bloque visual. Nada de textos largos.
- Cada sección se muestra como escena en zigzag con un recorte artístico; no hace falta indicar imágenes. Las figuras rotan solas (`RECORTES_ARTE` y `RECORTES_PORTADA` en `build.py`).

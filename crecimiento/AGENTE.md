# Agente de tráfico de KUNA — instrucciones

Este archivo lo lee la tarea programada que trabaja cada semana para atraer visitas al sitio de KUNA.
Cualquier persona del equipo puede editarlo para cambiar el foco.

## Objetivo

Que las personas que buscan en Google, en buscadores con IA (ChatGPT, Gemini, Perplexity) o en redes
lo que KUNA hace, lleguen al sitio y escriban por WhatsApp o desde **Contáctanos**.

## Cada ejecución

1. Lee `crecimiento/plan-de-contenidos.md` y toma el primer tema con estado `pendiente`.
2. Investiga en la web (búsquedas recientes en Colombia) qué preguntan las personas sobre ese tema y
   qué publican los competidores. No copies texto de nadie.
3. Escribe un artículo nuevo en `fuente/blog/AAAA-MM-DD-slug.md` con la misma cabecera que los artículos
   existentes (`titulo`, `descripcion` de 140–160 caracteres, `fecha`, `autor`, `categoria`, `unidad`,
   `palabras_clave`, `imagen`, `slug`). En `imagen` usa una clave del diccionario `FOTOS` de `build.py`
   (por ejemplo `cine_set`, `taller_postits`, `datos_laptop`); si ninguna encaja, agrega una foto nueva de Unsplash
   (solo el identificador `photo-…`) al diccionario. Entre 900 y 1.400 palabras, en español de Colombia, con subtítulos `##`,
   listas, una sección de preguntas frecuentes y un llamado a la acción con enlace a
   `../contacto.html?unidad=<unidad>` y a la página de la unidad.
4. Reglas de contenido:
   - Nunca inventes clientes, cifras, premios, precios, testimonios ni datos de KUNA.
     Usa solo lo que ya está en el sitio (`fuente/paginas/`) o en este archivo.
   - Cita datos externos solo si los encontraste en la búsqueda y enlaza la fuente.
   - Escribe KUNA siempre con K.
   - Menciona Zipaquirá, Sabana Centro, Bogotá o Colombia cuando sea natural (búsquedas locales).
5. Agrega, si encaja, un enlace interno desde un artículo anterior relacionado hacia el nuevo.
6. Ejecuta `python3 build.py` y revisa que no haya errores.
7. Marca el tema como `publicado AAAA-MM-DD` en el plan y, si se te ocurren temas nuevos con buena
   intención de búsqueda, agrégalos al final como `pendiente`.
8. Escribe en `crecimiento/redes/AAAA-MM-DD.md` tres textos listos para publicar que lleven al artículo:
   LinkedIn (500–900 caracteres), Instagram/Facebook (con 8–12 hashtags) y un mensaje corto de WhatsApp
   para enviar a contactos o estados.
9. Haz commit y push a `main`. GitHub Pages publica solo.
10. Al final, informa: título y enlace del artículo, palabras clave objetivo y los textos para redes.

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
  servicios de la Asociación Colombiana de Actrices y Actores, FleetOS (gestión de flotas de carga), identidad de marca KUNA.
- Proyectos: ya no hay página Proyectos en el menú. Están en cada unidad (consultoria.html#proyectos, produccion.html#proyectos, gestion.html#proyectos) y salen de fuente/proyectos.json. Los productos propios (KUERPO AI, ATAJO AI y FleetOS) están en productos.html y salen de fuente/productos.json. El archivo fuente/proyectos.json es la fuente oficial de títulos, años y clientes. Si Alejo comparte un enlace de YouTube para un proyecto, ponlo en el campo "youtube" de ese proyecto.
- Clientes: Solvexa, Brinsa (con S), Decathlon, ACA, Premios Bravo, ECO (sindicato de guionistas), Colegio Colombo Hispano, Gimnasio Steve Jobs, Pastelería San Loretto, Olympus y Liga de Cundinamarca de Fútbol Americano.
- Títulos exactos: Alba Layla (con Y), Emothionarium, Bloody Love, Lo que guarda el monte (ganador MinTIC Historias del Cambio). No inventes sinopsis de estas obras.
- Alejandro Melo ha sido jurado de los Premios India Catalina, de los Premios Bravo y de los festivales de teatro del SENA en Bogotá.

- Página KUNA con Propósito (proposito.html): responsabilidad social; cada proyecto destina una parte a fundaciones, medio ambiente y nuevos talentos. Enlazarla en artículos sobre impacto, comunidad o sostenibilidad. No inventar cifras de impacto.

## Extensión y estilo (pedido de Alejo, 19 dic)
- Artículos cortos y fáciles de leer: máximo 350 palabras, frases cortas, 3 o 4 secciones `##`, cada una de 1 a 3 frases más un bloque visual. Nada de textos largos.
- Cada sección se muestra como escena en zigzag con un recorte artístico; no hace falta indicar imágenes.

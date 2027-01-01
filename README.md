# KUNA — sitio web e intranet

Sitio público de KUNA (varias páginas, blog y SEO) e intranet del equipo, publicados con GitHub Pages:
https://kunamedios.com/

## Cómo se edita el sitio

El sitio se genera con `python3 build.py` (sin librerías externas):

- `fuente/paginas/*.html`: contenido de cada página (Inicio, Historia, Quiénes somos, Consultoría,
  Producción, Gestión e IA, Contacto). Arriba de cada archivo van el título y la descripción para Google.
- `fuente/servicios.json`: páginas de servicio (`/servicios/`), una por cada búsqueda importante en Google.
- `fuente/videos.json`: videos verticales de cada unidad (`{{VIDEOS:unidad}}`); un artículo muestra el suyo con `video: id` en su cabecera.
- `fuente/blog/*.md`: artículos del blog en Markdown con su cabecera de datos.
- `build.py`: plantilla común (menú, pie, metadatos, datos estructurados) y genera `index.html`,
  las páginas, `blog/`, `sitemap.xml`, `feed.xml`, `robots.txt` y `llms.txt`.
- `assets/css/sitio.css` y `assets/js/sitio.js`: diseño y efectos (obturador entre páginas, luces de
  cine en WebGL, revelados, tira de película, cursor, línea de tiempo).
- Para cambiar al dominio propio, edita `SITE_URL` en `build.py`, agrega el archivo `CNAME` y vuelve a generar.
- El reel se activa pegando el enlace de YouTube o Vimeo en `REEL_URL` dentro de `assets/js/sitio.js`.

## Crecimiento

`crecimiento/AGENTE.md` y `crecimiento/plan-de-contenidos.md` guían la tarea programada semanal de SEO y SEM (`crecimiento/redes/`).

## Intranet

| Colaborador(a) (pensada para celular) | Gerencia |
| --- | --- |
| Botón grande para iniciar y finalizar la jornada, con cronómetro | Resumen: proyectos activos, entregas de la semana, atrasos, evidencias por revisar y liquidación estimada |
| Horas de la semana y lo que vence | Tablero de proyectos por estado (se arrastran las tarjetas) y vista de lista |
| Mis proyectos: avance, estado, entregables y seguimiento | Crear y asignar proyectos con responsable, prioridad, fechas y descripción |
| Cargar evidencia con enlace o archivo en tres toques | Asignar entregables dentro de cada proyecto y publicar seguimientos |
| Puntaje del mes y honorario estimado | Aprobar o devolver evidencias, evaluar respuesta y reuniones, contratos e informe mensual en PDF |

Reglas aplicadas (manual de funciones del cargo):
- Puntaje de 100: oportunidad 30, calidad 25, tiempo de respuesta 20, soportes 15, reuniones 10.
- Variable según el puntaje: 95–100 → 100 %, 90–94 → 75 %, 80–89 → 50 %, 70–79 → 25 %, menos de 70 → 0.
- Solo cuentan las horas con evidencia aprobada. Al cierre del mes, si no llegan al 90 % de la meta, el fijo se paga en proporción.
- El responsable de un proyecto puede cambiar su avance y estado (hasta "En revisión"); solo la gerencia lo marca como entregado.

La escala, el umbral y los festivos se cambian en `assets/js/config.js`.

## Modo demo

Mientras `assets/js/config.js` no tenga los datos de Supabase, la intranet funciona en **modo demo** con datos de prueba guardados solo en el navegador. En la pantalla de ingreso hay botones para entrar con un clic como auxiliar, editor(a), diseñador(a) o gerencia (clave `kuna2027`).

## Activar el modo real con Supabase (15 minutos)

1. Crea un proyecto gratuito en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pega y ejecuta todo el archivo `supabase/esquema.sql`.
3. En **Authentication › Sign In / Providers**, desactiva *Allow new users to sign up* (así solo la gerencia crea cuentas).
4. En **Authentication › Users › Add user**, crea tu usuario con *Auto confirm*.
5. En **SQL Editor**, conviértete en gerencia (cambia el correo):
   ```sql
   update public.perfiles set rol = 'gerencia', nombre = 'Alejandro Melo', cargo = 'Fundador y director general'
   where email = 'TU_CORREO@AQUI.COM';
   ```
6. En **Project Settings › API**, copia la *Project URL* y la clave *anon public* en `assets/js/config.js`.
7. Sube el cambio a GitHub. Desde ese momento la intranet usa la base de datos real.

Para cada persona nueva: créala en **Authentication › Users › Add user** y completa su contrato en el panel de gerencia.

## Marca

El sitio y la intranet siguen el Manual de Marca de KUNA (abril 2026):

- **Colores** (`assets/css/marca.css`): negro `#0E1116`, petróleo `#23535F` (color principal), dorado `#B08950`, gris `#9DA1A2` y azul noche `#0A151B`, más la escala de grises oficial.
- **Tipografía:** Inter para todo el texto. Ananias Regular solo vive en el arte del logotipo; nunca se recrea en texto.
- **Logos** (`assets/img/`): `logo-color.png` (petróleo, fondos claros), `logo-negativo.png` (blanco, fondos oscuros), y el logosímbolo solo en `simbolo-color.png` y `simbolo-negativo.png`. Se usan completos, sin alterar proporción, color ni composición.
- **Gráfica:** `motivo.png`, el motivo geométrico de inspiración indígena en dorado, como fondo sutil en secciones oscuras.

Las imágenes del portafolio y la foto del fundador tienen espacios marcados con `data-imagen` en `index.html`.

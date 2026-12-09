# KUNA — Sitio web e intranet del equipo

Sitio público de KUNA (servicios, productos, portafolio, equipo y contacto) y una intranet de acceso exclusivo para el personal, publicada con GitHub Pages.

- **Sitio público:** `index.html`
- **Intranet:** `intranet/` — ingreso, panel del colaborador y panel de gerencia.

## Qué hace la intranet

| Colaborador(a) | Gerencia |
| --- | --- |
| Marca inicio y fin de jornada | Ve horas soportadas, horas marcadas, puntaje y liquidación de cada persona |
| Ve sus horas de la semana frente a su meta | Aprueba o devuelve evidencias, con comentario |
| Carga evidencias (enlace o archivo) por entregable | Asigna entregables con fecha de vencimiento |
| Ve su puntaje del mes y su honorario estimado | Registra la evaluación de tiempo de respuesta y reuniones |
| Consulta el estado de sus entregables y evidencias | Ajusta el contrato de cada persona y genera el informe mensual en PDF |

Reglas aplicadas (manual de funciones del cargo):
- Puntaje de 100: oportunidad 30, calidad 25, tiempo de respuesta 20, soportes 15, reuniones 10.
- Variable según el puntaje: 95–100 → 100 %, 90–94 → 75 %, 80–89 → 50 %, 70–79 → 25 %, menos de 70 → 0.
- Solo cuentan las horas con evidencia aprobada. Al cierre del mes, si no llegan al 90 % de la meta (días hábiles × horas diarias), el fijo se paga en proporción.

La escala, el umbral y los festivos se cambian en `assets/js/config.js`.

## Modo demo

Mientras `assets/js/config.js` no tenga los datos de Supabase, la intranet funciona en **modo demo**, con datos de prueba guardados solo en el navegador:

- Colaborador: `demo@demo.kuna` · clave `kuna2027`
- Gerencia: `gerencia@demo.kuna` · clave `kuna2027`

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

Todos los colores, tipografías y radios están en `assets/css/marca.css`, y el logo en `assets/img/logo.svg` (y `logo-blanco.svg` para fondos oscuros). Para aplicar el manual de marca solo se cambian esos archivos.

Las imágenes del portafolio y la foto del fundador tienen espacios marcados con `data-imagen` en `index.html`.

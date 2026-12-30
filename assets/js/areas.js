// KUNA Equipo — interfaz específica por tipo de trabajo
(function () {
  const A = {
    gerencia: { t: 'Gerencia', f: 'Todo KUNA en una sola vista: equipo, proyectos, evidencias y pagos.', r: 'produccion', c: '#B08950',
      h: [['Equipo', 'Personas, metas y franjas'], ['Proyectos', 'Estado y responsables'], ['Evidencias', 'Aprobar y comentar'], ['Liquidación', 'Pagos del mes']],
      k: [['Proyectos activos', 'proyectos'], ['Evidencias por revisar', 'pendientes'], ['Personas activas', 'personas']] },
    community: { t: 'Community manager', f: 'Tu sala de redes: calendario, publicaciones, comunidad y resultados.', r: 'telefono', c: '#E1306C',
      h: [['Calendario de contenidos', 'Lo que sale esta semana'], ['Programar publicación', 'Buffer o Metricool'], ['Bandeja de mensajes', 'Comentarios y DM por responder'], ['Reporte mensual', 'Alcance, interacción y seguidores']],
      tareas: ['Responder comentarios y mensajes del día', 'Programar las publicaciones de la semana', 'Revisar tendencias y audios para reels', 'Enviar el reporte del mes a la gerencia'],
      flujo: ['Idea', 'Guion', 'Diseño', 'Aprobación', 'Programado', 'Publicado'] },
    diseno: { t: 'Diseño audiovisual', f: 'Gráfica, video y animación: tus piezas, tus cortes y tus entregas.', r: 'camarografo', c: '#B08950',
      h: [['Banco de marca', 'Logos oficiales, paletas y tipografías'], ['Cola de edición', 'Cortes y versiones pendientes'], ['Animación y motion', 'Proyectos de After Effects'], ['Entregas finales', 'Exportes por formato y red']],
      tareas: ['Subir el primer corte para revisión', 'Exportar versiones 9:16, 1:1 y 16:9', 'Ajustar color y sonido de la pieza', 'Archivar el proyecto con sus fuentes'],
      flujo: ['Brief', 'Referencias', 'Boceto', 'Producción', 'Revisión', 'Entrega'] },
    aux_admin: { t: 'Apoyo administrativo', f: 'Correspondencia, actas, contratos y agenda, siempre al día y con soporte.', r: 'lector', c: '#23535F',
      h: [['Correspondencia', 'Radicar y responder'], ['Actas y juntas', 'Agenda del martes 6:00 p.m.'], ['Contratos y convenios', 'Vigencias y legalizaciones'], ['Archivo digital', 'Carpetas por cliente']],
      tareas: ['Preparar el orden del día de la junta', 'Radicar la correspondencia recibida', 'Actualizar el control de contratos', 'Subir los soportes al archivo digital'],
      flujo: ['Recibido', 'Radicado', 'En trámite', 'Firmado', 'Archivado'] },
    aux_contable: { t: 'Auxiliar contable', f: 'Causaciones, conciliaciones y pagos en Siigo, con cada soporte en su lugar.', r: 'consultoria', c: '#2F8F6B',
      h: [['Siigo', 'Causaciones y comprobantes'], ['Conciliaciones', 'Bancos del mes'], ['Programación de pagos', 'Semana en curso'], ['Cartera', 'Cobros y vencimientos']],
      tareas: ['Causar las facturas de proveedores', 'Conciliar las cuentas bancarias', 'Preparar la programación de pagos', 'Actualizar el estado de cartera'],
      flujo: ['Soporte', 'Causado', 'Revisado', 'Pagado', 'Conciliado'] },
    contadora: { t: 'Contaduría', f: 'Cierres, impuestos y estados financieros con información ordenada y a tiempo.', r: 'proposito', c: '#3E7CB1',
      h: [['Cierre de mes', 'Checklist y ajustes'], ['Impuestos', 'Calendario tributario'], ['Estados financieros', 'Balance y resultados'], ['Informes a la junta', 'Indicadores y notas']],
      tareas: ['Revisar las causaciones del auxiliar', 'Validar retenciones del mes', 'Preparar estados financieros', 'Revisar el calendario tributario'],
      flujo: ['Información', 'Revisión', 'Ajustes', 'Cierre', 'Reporte'] },
    tecnologia: { t: 'Tecnología y datos', f: 'Desarrollo, automatizaciones e indicadores que hacen que todo funcione solo.', r: 'gestion', c: '#7A5CFA',
      h: [['Repositorios', 'GitHub de KUNA'], ['Automatizaciones', 'Flujos y bots activos'], ['Tableros de datos', 'Indicadores de clientes'], ['Soporte', 'Incidentes y mejoras']],
      tareas: ['Revisar el estado de los bots de WhatsApp', 'Atender las incidencias abiertas', 'Actualizar el tablero de indicadores', 'Documentar el cambio en el repositorio'],
      flujo: ['Solicitud', 'Análisis', 'Desarrollo', 'Pruebas', 'Producción'] },
    ventas: { t: 'Ventas', f: 'Tu embudo comercial: prospectos, propuestas y cierres de todas las unidades.', r: 'equipo', c: '#D9822B',
      h: [['Prospectos', 'Empresas por contactar'], ['Propuestas', 'Enviadas y en negociación'], ['Portafolio', 'Servicios y precios de KUNA'], ['Seguimientos', 'Llamadas y reuniones de hoy']],
      tareas: ['Contactar a los prospectos nuevos', 'Enviar la propuesta pendiente', 'Hacer seguimiento a las negociaciones', 'Registrar los resultados en el embudo'],
      flujo: ['Prospecto', 'Contacto', 'Reunión', 'Propuesta', 'Negociación', 'Cierre'] },
    marketing: { t: 'Marketing', f: 'Campañas, newsletter, blog y crecimiento de la marca KUNA.', r: 'claqueta', c: '#C0392B',
      h: [['Campañas', 'Activas y planeadas'], ['Newsletter y blog', 'Ediciones y suscriptores'], ['Pauta', 'Meta y TikTok'], ['Analítica', 'Tráfico y conversiones del sitio']],
      tareas: ['Revisar la edición del newsletter', 'Ajustar la pauta de la semana', 'Analizar el tráfico del sitio', 'Planear la campaña del próximo mes'],
      flujo: ['Objetivo', 'Estrategia', 'Piezas', 'Lanzamiento', 'Medición'] }
  };

  // Panel de bienvenida y herramientas según el perfil
  window.KUNA_PANEL = function (yo, cont, datos) {
    const a = window.KUNA_AREA(yo), raiz = '../';
    document.documentElement.style.setProperty('--area', a.c);
    document.body.dataset.area = yo.area || '';
    const clave = 'kuna_tareas_' + yo.id;
    let hechas = {}; try { hechas = JSON.parse(localStorage.getItem(clave)) || {}; } catch (e) {}
    const tareas = (a.tareas || []).map((t, i) => `<li><label><input type="checkbox" data-t="${i}" ${hechas[i] ? 'checked' : ''}><span>${t}</span></label></li>`).join('');
    const flujo = (a.flujo || []).map((f, i) => `<li style="--i:${i}"><b>${String(i + 1).padStart(2, '0')}</b>${f}</li>`).join('');
    const kpis = (datos || []).map(([t, v]) => `<div class="ap-kpi"><b data-cuenta="${v}">0</b><span>${t}</span></div>`).join('');
    cont.innerHTML = `
      <section class="ap-hero">
        <div class="ap-txt"><p class="ap-eyebrow">Tu espacio · ${a.t}</p><h2>${a.f}</h2>${kpis ? `<div class="ap-kpis">${kpis}</div>` : ''}</div>
        <div class="ap-fig" aria-hidden="true"><span class="ap-halo"></span><span class="ap-anillo"></span><img src="${raiz}assets/img/recortes/${a.r}.webp" alt=""></div>
        <span class="ap-obt" aria-hidden="true"><i></i><i></i></span>
      </section>
      <div class="ap-herr">${a.h.map(([t, d], i) => `<div class="ap-h" style="--i:${i}"><span class="ap-h-n">${String(i + 1).padStart(2, '0')}</span><b>${t}</b><small>${d}</small></div>`).join('')}</div>
      ${tareas || flujo ? `<div class="ap-dos">
        ${tareas ? `<div class="card"><div class="card-h"><h2>Rutina del día</h2><small class="ap-prog"></small></div><ul class="ap-tareas">${tareas}</ul></div>` : ''}
        ${flujo ? `<div class="card oscura"><div class="card-h"><h2>Así fluye tu trabajo</h2></div><ol class="ap-flujo">${flujo}</ol></div>` : ''}
      </div>` : ''}`;
    const prog = () => { const n = cont.querySelectorAll('.ap-tareas input').length, h = cont.querySelectorAll('.ap-tareas input:checked').length; const el = cont.querySelector('.ap-prog'); if (el) el.textContent = `${h} de ${n} listas`; };
    cont.querySelectorAll('.ap-tareas input').forEach((c) => c.addEventListener('change', () => { hechas[c.dataset.t] = c.checked; try { localStorage.setItem(clave, JSON.stringify(hechas)); } catch (e) {} prog(); }));
    prog();
    cont.querySelectorAll('[data-cuenta]').forEach((el) => { const fin = +el.dataset.cuenta, t0 = performance.now(); const paso = (t) => { const p = Math.min(1, (t - t0) / 1200); el.textContent = Math.round(fin * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(paso); }; requestAnimationFrame(paso); });
  };
  window.KUNA_AREAS = A;
  window.KUNA_AREA = (p) => A[(p && p.area) || ''] || A.aux_admin;
})();

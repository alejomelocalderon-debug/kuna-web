(async function () {
  const U = KUNA_UI, K = KUNA_CALC, DB = KUNA_DB, $ = (id) => document.getElementById(id);
  const yo = await U.exigirSesion('gerencia');
  if (!yo) return;
  $('mes').value = K.mesActual();
  let perfiles = [], equipo = [], filas = [];

  async function cargar() {
    const mes = $('mes').value || K.mesActual();
    const { desde, hasta } = K.rangoMes(mes);
    perfiles = await DB.perfiles();
    equipo = perfiles.filter((p) => p.rol === 'colaborador');
    const [ents, evsMes, evsTodas, jors, evals, pend] = await Promise.all([
      DB.entregables(null, desde, hasta), DB.evidencias({ desde, hasta }), DB.evidencias({}),
      DB.jornadas(null, desde, hasta), DB.evaluaciones(mes), DB.evidencias({ estado: 'pendiente' })
    ]);

    filas = equipo.map((p) => {
      const misEnts = ents.filter((e) => e.persona_id === p.id);
      const misEvs = evsMes.filter((e) => e.persona_id === p.id);
      const evaluacion = evals.find((e) => e.persona_id === p.id) || null;
      const pts = K.puntaje({ entregables: misEnts, evidencias: misEvs, todas: evsTodas.filter((e) => e.persona_id === p.id), evaluacion });
      const liq = K.liquidacion(p, mes, misEvs, pts.total);
      const marcadas = jors.filter((j) => j.persona_id === p.id).reduce((s, j) => s + K.horasJornada(j), 0);
      return { p, pts, liq, marcadas, misEnts, misEvs, jornadas: jors.filter((j) => j.persona_id === p.id), evaluacion, mes };
    });

    const activos = filas.filter((f) => f.p.activo);
    $('k-personas').textContent = activos.length;
    const hs = activos.reduce((s, f) => s + f.liq.horas, 0), hm = activos.reduce((s, f) => s + f.liq.meta, 0);
    $('k-horas').textContent = hs.toFixed(1).replace('.', ',');
    $('k-horas-meta').textContent = `de ${hm.toFixed(0)} h de meta del mes`;
    $('k-pend').textContent = pend.length;
    const fj = activos.reduce((s, f) => s + f.liq.fijo, 0), vr = activos.reduce((s, f) => s + f.liq.variable, 0);
    $('k-liq').textContent = K.pesos(fj + vr);
    $('k-liq-det').textContent = `Fijos ${K.pesos(fj)} + variables ${K.pesos(vr)}`;

    $('t-equipo').innerHTML = filas.length ? filas.map((f, i) => `<tr${f.p.activo ? '' : ' style="opacity:.55"'}>
      <td><b>${U.esc(f.p.nombre)}</b>${f.p.activo ? '' : ' <small>(inactivo)</small>'}</td><td class="muted">${U.esc(f.p.cargo || '')}</td>
      <td>${String(f.liq.horas).replace('.', ',')} / ${String(f.liq.meta).replace('.', ',')} h</td><td class="muted">${f.marcadas.toFixed(1).replace('.', ',')} h</td>
      <td>${U.chip(f.pts.total >= 90 ? 'ok' : f.pts.total >= 70 ? 'warn' : 'bad', f.pts.total)}</td>
      <td>${K.pesos(f.liq.fijo)}</td><td>${K.pesos(f.liq.variable)}</td><td><b>${K.pesos(f.liq.total)}</b></td>
      <td><button class="btn btn-line btn-sm" type="button" data-informe="${i}">Informe</button></td></tr>`).join('')
      : '<tr><td colspan="9" class="vacio">Aún no hay colaboradores registrados.</td></tr>';

    const alertas = [];
    filas.forEach((f) => {
      if (f.liq.nota) alertas.push(`${U.esc(f.p.nombre)}: ${U.esc(f.liq.nota)}`);
      if (f.pts.total < 70 && f.p.activo) alertas.push(`${U.esc(f.p.nombre)}: puntaje por debajo de 70, corresponde plan de mejora`);
      const venc = f.misEnts.filter((e) => K.estadoEntregable(e, evsTodas).clave === 'vencido').length;
      if (venc) alertas.push(`${U.esc(f.p.nombre)}: ${venc} entregable(s) vencido(s) sin evidencia`);
    });
    $('alertas').innerHTML = alertas.map((a) => `<p class="alerta">${a}</p>`).join('');

    const nombre = (id) => (perfiles.find((p) => p.id === id) || {}).nombre || '—';
    $('pend').innerHTML = pend.length ? pend.map((e) => `<div class="ev">
      <div class="txt"><b>${U.esc(e.descripcion)}</b><small>${U.esc(nombre(e.persona_id))} · ${U.esc(e.cliente)} · ${U.h1(e.horas)} · ${U.fecha(e.creado)}</small>
        ${e.nota ? `<small>Nota: ${U.esc(e.nota)}</small>` : ''}</div>
      <div class="acc">
        ${e.enlace ? `<a class="btn btn-line btn-sm" href="${U.esc(e.enlace)}" target="_blank" rel="noopener">Ver enlace</a>` : ''}
        ${e.archivo_path ? `<button class="btn btn-line btn-sm" type="button" data-archivo="${U.esc(e.archivo_path)}">Ver archivo</button>` : ''}
        <input aria-label="Comentario para la persona" placeholder="Comentario (obligatorio para devolver)" data-com="${e.id}">
        <button class="btn btn-line btn-sm" type="button" data-rev="devuelta" data-id="${e.id}">Devolver</button>
        <button class="btn btn-ok btn-sm" type="button" data-rev="aprobada" data-id="${e.id}">Aprobar</button>
      </div></div>`).join('') : '<p class="vacio">No hay evidencias pendientes. Todo al día.</p>';

    const opts = equipo.filter((p) => p.activo).map((p) => `<option value="${p.id}">${U.esc(p.nombre)}</option>`).join('');
    $('en-per').innerHTML = opts; $('ev-per').innerHTML = opts;
    $('pe-per').innerHTML = perfiles.map((p) => `<option value="${p.id}">${U.esc(p.nombre)}${p.activo ? '' : ' (inactivo)'}</option>`).join('');
    llenarPerfil(); llenarEval();
  }

  function llenarPerfil() {
    const p = perfiles.find((x) => x.id === $('pe-per').value); if (!p) return;
    $('pe-nom').value = p.nombre || ''; $('pe-cargo').value = p.cargo || ''; $('pe-meta').value = p.meta_horas_semana;
    $('pe-fijo').value = p.honorario_fijo; $('pe-var').value = p.variable_max; $('pe-franja').value = p.franja || '';
    $('pe-rol').value = p.rol; $('pe-activo').checked = !!p.activo;
  }
  function llenarEval() {
    const f = filas.find((x) => x.p.id === $('ev-per').value);
    $('ev-resp').value = f && f.evaluacion ? f.evaluacion.respuesta_pts : 20;
    $('ev-reu').value = f && f.evaluacion ? f.evaluacion.reuniones_pts : 10;
    $('ev-obs').value = f && f.evaluacion ? f.evaluacion.observaciones || '' : '';
  }

  function informe(f) {
    const filasEv = f.misEvs.filter((e) => e.estado === 'aprobada').map((e) => `<tr><td>${U.fecha(e.creado)}</td><td>${U.esc(e.cliente)}</td><td>${U.esc(e.descripcion)}</td><td>${U.h1(e.horas)}</td></tr>`).join('');
    const filasJ = f.jornadas.map((j) => `<tr><td>${U.fecha(j.inicio)}</td><td>${U.hora(j.inicio)}</td><td>${j.fin ? U.hora(j.fin) : 'abierta'}</td><td>${U.h1(K.horasJornada(j))}</td></tr>`).join('');
    const pts = f.pts.items.map((i) => `<tr><td>${i.nombre}</td><td>${i.pts} / ${i.max}</td><td>${U.esc(i.nota)}</td></tr>`).join('');
    const w = window.open('', '_blank');
    if (!w) return U.aviso('Permite las ventanas emergentes para ver el informe.', 'error');
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Informe ${U.esc(f.p.nombre)} ${f.mes}</title>
      <style>body{font-family:Inter,Arial,sans-serif;color:#0E1116;margin:40px;font-size:12pt}h1{font-size:20pt;margin:0 0 4px;color:#23535F}h2{font-size:13pt;margin:22px 0 8px;color:#23535F}.logo{height:90px;float:right}
      table{width:100%;border-collapse:collapse}td,th{border:1px solid #D1D3D4;padding:6px 8px;text-align:left;font-size:11pt}th{background:#E3EDEF}.tot{font-size:14pt;font-weight:bold}</style></head><body>
      <img class="logo" src="${new URL('../assets/img/logo-color.png', location.href)}" alt="KUNA"><h1>Informe mensual de actividades — ${f.mes}</h1>
      <p>${U.esc(f.p.nombre)} · ${U.esc(f.p.cargo || '')} · Contrato de prestación de servicios con KUNA</p>
      <h2>Liquidación</h2><table><tr><th>Horas soportadas</th><td>${f.liq.horas} de ${f.liq.meta} h</td></tr>
      <tr><th>Honorario fijo</th><td>${K.pesos(f.liq.fijo)}</td></tr><tr><th>Honorario variable por cumplimiento (puntaje ${f.pts.total})</th><td>${K.pesos(f.liq.variable)}</td></tr>
      <tr><th>Total</th><td class="tot">${K.pesos(f.liq.total)}</td></tr></table>${f.liq.nota ? `<p>${U.esc(f.liq.nota)}</p>` : ''}
      <h2>Evaluación por resultados</h2><table><tr><th>Indicador</th><th>Puntos</th><th>Detalle</th></tr>${pts}</table>
      <h2>Actividades con evidencia aprobada</h2><table><tr><th>Fecha</th><th>Cliente</th><th>Actividad</th><th>Horas</th></tr>${filasEv || '<tr><td colspan="4">Sin registros</td></tr>'}</table>
      <h2>Bitácora de jornadas</h2><table><tr><th>Fecha</th><th>Inicio</th><th>Fin</th><th>Horas</th></tr>${filasJ || '<tr><td colspan="4">Sin registros</td></tr>'}</table>
      <p style="margin-top:48px">_____________________________<br>Firma de la contratista</p>
      <script>window.onload=()=>window.print()<\/script></body></html>`);
    w.document.close();
  }

  document.addEventListener('click', async (ev) => {
    const t = ev.target.closest('button'); if (!t) return;
    if (t.dataset.informe) informe(filas[+t.dataset.informe]);
    if (t.dataset.archivo) { const u = await DB.urlArchivo(t.dataset.archivo); u ? window.open(u, '_blank', 'noopener') : U.aviso('En modo demo los archivos no se guardan.', 'error'); }
    if (t.dataset.rev) {
      const com = document.querySelector(`[data-com="${t.dataset.id}"]`).value.trim();
      if (t.dataset.rev === 'devuelta' && !com) return U.aviso('Escribe un comentario para devolver la evidencia.', 'error');
      t.disabled = true;
      try { await DB.revisarEvidencia(Number(t.dataset.id), t.dataset.rev, com); U.aviso(t.dataset.rev === 'aprobada' ? 'Evidencia aprobada.' : 'Evidencia devuelta con comentario.'); await cargar(); }
      catch (x) { U.aviso(x.message, 'error'); t.disabled = false; }
    }
  });

  $('mes').addEventListener('change', cargar);
  $('pe-per').addEventListener('change', llenarPerfil);
  $('ev-per').addEventListener('change', llenarEval);

  $('f-ent').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await DB.crearEntregable({ persona_id: $('en-per').value, titulo: $('en-tit').value.trim(), cliente: $('en-cli').value.trim(), vence: $('en-vence').value });
      $('f-ent').reset(); U.aviso('Entregable asignado.'); await cargar();
    } catch (x) { U.aviso(x.message, 'error'); }
  });
  $('f-eval').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await DB.guardarEvaluacion({ persona_id: $('ev-per').value, mes: $('mes').value, respuesta_pts: Number($('ev-resp').value), reuniones_pts: Number($('ev-reu').value), observaciones: $('ev-obs').value.trim() || null });
      U.aviso('Evaluación guardada.'); await cargar();
    } catch (x) { U.aviso(x.message, 'error'); }
  });
  $('f-per').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('pe-per').value;
    if (id === yo.id && ($('pe-rol').value !== 'gerencia' || !$('pe-activo').checked)) return U.aviso('No puedes quitarte el rol de gerencia ni desactivarte.', 'error');
    try {
      await DB.actualizarPerfil(id, { nombre: $('pe-nom').value.trim(), cargo: $('pe-cargo').value.trim(), meta_horas_semana: Number($('pe-meta').value), honorario_fijo: Number($('pe-fijo').value), variable_max: Number($('pe-var').value), franja: $('pe-franja').value.trim(), rol: $('pe-rol').value, activo: $('pe-activo').checked });
      U.aviso('Contrato actualizado.'); await cargar(); $('pe-per').value = id; llenarPerfil();
    } catch (x) { U.aviso(x.message, 'error'); }
  });

  if (DB.crearPersona) {
    $('f-nuevo').hidden = false;
    $('f-nuevo').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await DB.crearPersona({ nombre: $('nu-nom').value.trim(), cargo: $('nu-cargo').value.trim(), email: $('nu-email').value.trim(), clave: $('nu-clave').value }); $('f-nuevo').reset(); U.aviso('Usuario creado.'); await cargar(); }
      catch (x) { U.aviso(x.message, 'error'); }
    });
  } else $('crear-real').hidden = false;

  await cargar();
})();

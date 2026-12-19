(async function () {
  const U = KUNA_UI, K = KUNA_CALC, DB = KUNA_DB, P = KUNA_PROY, $ = (id) => document.getElementById(id);
  const yo = await U.exigirSesion('gerencia');
  if (!yo) return;
  $('mes').value = K.mesActual();
  $('hoy').textContent = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
  let D = {}, filas = [], modo = 'tablero';
  const ctx = { yo, esGerencia: true, alCambiar: () => cargar() };
  const COLS = [['por_iniciar', '#9DA1A2'], ['en_curso', '#23535F'], ['en_revision', '#B08950'], ['entregado', '#1F6B57'], ['pausado', '#4D4D4D']];
  const nombre = (id) => (D.perfiles.find((p) => p.id === id) || {}).nombre || '—';

  function lunes() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }

  async function cargar() {
    const mes = $('mes').value || K.mesActual(), { desde, hasta } = K.rangoMes(mes);
    const l = lunes(), finS = new Date(l); finS.setDate(finS.getDate() + 7);
    const [perfiles, proyectos, entregables, evidencias, jorMes, jorSem, evals, segs] = await Promise.all([
      DB.perfiles(), DB.proyectos(), DB.entregables({}), DB.evidencias({}), DB.jornadas(null, desde, hasta), DB.jornadas(null, l, finS), DB.evaluaciones(mes), DB.seguimientos(null, 10)
    ]);
    D = { perfiles, proyectos, entregables, evidencias, jorSem, segs, mes };
    if (window.KUNA_PANEL && !$('area-panel').dataset.listo) {
      $('area-panel').dataset.listo = '1';
      KUNA_PANEL(yo, $('area-panel'), [['Proyectos activos', proyectos.filter((p) => p.estado !== 'entregado').length], ['Evidencias por revisar', evidencias.filter((e) => e.estado === 'pendiente').length], ['Personas en el equipo', perfiles.filter((p) => p.rol !== 'gerencia').length]]);
    }
    const equipo = perfiles.filter((p) => p.rol === 'colaborador');
    filas = equipo.map((p) => {
      const ents = entregables.filter((e) => e.persona_id === p.id && e.vence >= K.iso(desde) && e.vence < K.iso(hasta));
      const evsP = evidencias.filter((e) => e.persona_id === p.id);
      const evsMes = evsP.filter((e) => new Date(e.creado) >= desde && new Date(e.creado) < hasta);
      const evaluacion = evals.find((e) => e.persona_id === p.id) || null;
      const pts = K.puntaje({ entregables: ents, evidencias: evsMes, todas: evsP, evaluacion });
      const liq = K.liquidacion(p, mes, evsMes, pts.total);
      const semana = jorSem.filter((j) => j.persona_id === p.id).reduce((s, j) => s + K.horasJornada(j), 0);
      const jornadas = jorMes.filter((j) => j.persona_id === p.id);
      const proys = proyectos.filter((x) => x.responsable_id === p.id && !['entregado', 'pausado'].includes(x.estado)).length;
      return { p, pts, liq, semana, jornadas, evsMes, evaluacion, proys, ents, mes };
    });
    pintarResumen(); pintarTablero(); pintarEvidencias(); pintarEquipo(); pintarLiquidacion();
  }

  // ---------------- Resumen
  function pintarResumen() {
    const { proyectos, evidencias, segs } = D;
    const activos = proyectos.filter((p) => !['entregado', 'pausado'].includes(p.estado));
    $('k-activos').textContent = activos.length;
    $('k-activos-d').textContent = `${proyectos.filter((p) => p.estado === 'en_curso').length} en curso · ${proyectos.filter((p) => p.estado === 'en_revision').length} en revisión`;
    const sem = activos.filter((p) => p.entrega && U.diasA(p.entrega) >= 0 && U.diasA(p.entrega) <= 7);
    const atras = activos.filter((p) => p.entrega && U.diasA(p.entrega) < 0);
    $('k-semana').textContent = sem.length;
    $('k-atraso').innerHTML = atras.length ? `<span style="color:var(--k-bad-ink);font-weight:700">${atras.length} atrasado(s)</span>` : 'Nada atrasado';
    const pend = evidencias.filter((e) => e.estado === 'pendiente').length;
    $('k-pend').textContent = pend;
    document.querySelectorAll('[data-pend]').forEach((n) => { n.textContent = pend; n.hidden = !pend; });
    const act = filas.filter((f) => f.p.activo);
    const fj = act.reduce((s, f) => s + f.liq.fijo, 0), vr = act.reduce((s, f) => s + f.liq.variable, 0);
    $('k-liq').textContent = K.pesos(fj + vr);
    $('k-liq-d').textContent = `Fijos ${K.pesos(fj)} + variables ${K.pesos(vr)}`;

    const riesgo = activos.map((p) => {
      let motivo = '';
      if (p.entrega && U.diasA(p.entrega) < 0) motivo = 'Atrasado';
      else if (p.entrega && U.diasA(p.entrega) <= 3 && p.progreso < 80) motivo = `Vence pronto con ${p.progreso}% de avance`;
      else if (!p.responsable_id) motivo = 'Sin responsable';
      else if (p.inicio && p.entrega) { const tot = new Date(p.entrega) - new Date(p.inicio), pas = Date.now() - new Date(p.inicio); if (tot > 0 && pas / tot * 100 - p.progreso > 30) motivo = 'Avance por debajo de lo esperado'; }
      return { p, motivo };
    }).filter((x) => x.motivo);
    $('riesgo').innerHTML = riesgo.length ? riesgo.map(({ p, motivo }) => `<li><button type="button" class="item" data-proy="${p.id}">${U.avatar(D.perfiles.find((x) => x.id === p.responsable_id), 34)}<span class="txt"><b>${U.esc(p.nombre)}</b><small>${U.esc(p.cliente)} · ${motivo}</small></span>${U.venceChip(p)}</button></li>`).join('')
      : '<li class="vacio">Todo va según lo planeado.</li>';
    $('feed').innerHTML = segs.length ? segs.slice(0, 8).map((s) => { const pr = proyectos.find((x) => x.id === s.proyecto_id); return U.seguimientoHTML(s, D.perfiles).replace('<p class="seg-h">', `<p class="seg-h"><button type="button" class="link" data-proy="${s.proyecto_id}">${U.esc(pr ? pr.nombre : '')}</button> · `); }).join('')
      : '<li class="vacio">Aún no hay seguimientos.</li>';
    $('equipo-mini').innerHTML = filas.filter((f) => f.p.activo).map((f) => {
      const meta = f.p.meta_horas_semana || 21, pct = Math.min(1, f.semana / meta) * 100;
      return `<li class="item">${U.avatar(f.p, 38)}<span class="txt"><b>${U.esc(f.p.nombre)}</b><small>${U.esc(f.p.cargo || '')} · ${f.proys} proyecto(s)</small><span class="bar" style="margin-top:6px;max-width:260px"><div style="width:${pct}%;background:var(--k-petroleo)"></div></span></span><span style="text-align:right"><b>${f.semana.toFixed(1).replace('.', ',')}</b><small> / ${meta} h</small><br>${U.chip(f.pts.total >= 90 ? 'ok' : f.pts.total >= 70 ? 'warn' : 'bad', 'Puntaje ' + f.pts.total)}</span></li>`;
    }).join('') || '<li class="vacio">Aún no hay colaboradores.</li>';
  }

  // ---------------- Proyectos
  function filtrados() {
    const r = $('f-resp').value, l = $('f-linea').value;
    return D.proyectos.filter((p) => (!r || p.responsable_id === r) && (!l || p.linea === l));
  }
  function pintarTablero() {
    const fr = $('f-resp'), v = fr.value;
    fr.innerHTML = '<option value="">Todo el equipo</option>' + D.perfiles.filter((p) => p.rol === 'colaborador').map((p) => `<option value="${p.id}">${U.esc(p.nombre)}</option>`).join('');
    fr.value = v;
    const fl = $('f-linea'), vl = fl.value;
    fl.innerHTML = '<option value="">Todas las líneas</option>' + U.LINEAS.map((x) => `<option>${x}</option>`).join(''); fl.value = vl;
    const ps = filtrados();
    $('tablero').innerHTML = COLS.map(([e, c]) => {
      const de = ps.filter((p) => p.estado === e);
      return `<div class="columna" data-col="${e}"><div class="col-h"><b><i style="background:${c}"></i>${U.ESTADOS[e]}</b><span>${de.length}</span></div>${de.map((p) => P.tarjeta(p, D.perfiles, { arrastrable: true })).join('') || '<p class="vacio" style="padding:10px">—</p>'}</div>`;
    }).join('');
    $('tb-p').innerHTML = ps.map((p) => `<tr class="click" data-proy="${p.id}"><td><b>${U.esc(p.nombre)}</b><br><small>${U.esc(p.linea)}</small></td><td>${U.esc(p.cliente)}</td><td>${U.esc(nombre(p.responsable_id))}</td><td>${U.chip(p.estado, U.ESTADOS[p.estado])}</td><td style="min-width:120px"><div class="bar"><div style="width:${p.progreso}%;background:var(--k-petroleo)"></div></div><small>${p.progreso}%</small></td><td>${U.venceChip(p)}</td></tr>`).join('') || '<tr><td colspan="6" class="vacio">Sin proyectos.</td></tr>';
  }
  document.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => {
    modo = b.dataset.modo;
    document.querySelectorAll('[data-modo]').forEach((x) => x.classList.toggle('on', x === b));
    $('tablero').hidden = modo !== 'tablero'; $('lista-p').hidden = modo !== 'lista'; $('ayuda-arrastre').hidden = modo !== 'tablero';
  }));
  $('f-resp').addEventListener('change', pintarTablero); $('f-linea').addEventListener('change', pintarTablero);
  // Arrastrar y soltar
  let arr = null;
  $('tablero').addEventListener('dragstart', (e) => { const c = e.target.closest('.pcard'); if (!c) return; arr = c.dataset.proy; c.classList.add('arrastrando'); e.dataTransfer.effectAllowed = 'move'; });
  $('tablero').addEventListener('dragend', (e) => { const c = e.target.closest('.pcard'); if (c) c.classList.remove('arrastrando'); document.querySelectorAll('.columna').forEach((x) => x.classList.remove('sobre')); });
  $('tablero').addEventListener('dragover', (e) => { const col = e.target.closest('.columna'); if (!col || !arr) return; e.preventDefault(); document.querySelectorAll('.columna').forEach((x) => x.classList.toggle('sobre', x === col)); });
  $('tablero').addEventListener('drop', async (e) => {
    const col = e.target.closest('.columna'); if (!col || !arr) return; e.preventDefault();
    const id = +arr; arr = null; const p = D.proyectos.find((x) => x.id === id); const est = col.dataset.col;
    if (!p || p.estado === est) return pintarTablero();
    const cambios = { estado: est }; if (est === 'entregado') cambios.progreso = 100;
    try { await DB.actualizarProyecto(id, cambios); await DB.crearSeguimiento({ proyecto_id: id, autor_id: yo.id, tipo: 'cambio', texto: `Movió el proyecto a "${U.ESTADOS[est]}"` }); U.aviso(`"${p.nombre}" → ${U.ESTADOS[est]}`); await cargar(); }
    catch (x) { U.aviso(x.message, 'error'); }
  });

  // ---------------- Evidencias
  function pintarEvidencias() {
    const pend = D.evidencias.filter((e) => e.estado === 'pendiente');
    $('pend').innerHTML = pend.length ? pend.map((e) => {
      const per = D.perfiles.find((p) => p.id === e.persona_id), ent = D.entregables.find((x) => x.id === e.entregable_id);
      return `<div class="ev"><div class="ev-h">${U.avatar(per, 38)}<div style="min-width:0"><b>${U.esc(e.descripcion)}</b><br><small>${U.esc(per ? per.nombre : '')} · ${U.esc(e.cliente)} · ${U.h1(e.horas)} · ${U.hace(e.creado)}</small></div></div>
        ${ent ? `<small>Entregable: ${U.esc(ent.titulo)} (vence ${U.fecha(ent.vence)})</small>` : ''}
        ${e.nota ? `<p style="font-size:14px;background:#F7F8F8;border-radius:10px;padding:8px 10px">${U.esc(e.nota)}</p>` : ''}
        <div class="ev-acc">${e.enlace ? `<a class="btn btn-l btn-s" href="${U.esc(e.enlace)}" target="_blank" rel="noopener">Ver soporte</a>` : ''}${e.archivo_path ? `<button type="button" class="btn btn-l btn-s" data-archivo="${U.esc(e.archivo_path)}">Ver archivo</button>` : ''}</div>
        <div class="ev-acc"><input placeholder="Comentario (obligatorio para devolver)" data-com="${e.id}" aria-label="Comentario"><button type="button" class="btn btn-l btn-s" data-rev="devuelta" data-id="${e.id}">Devolver</button><button type="button" class="btn btn-ok btn-s" data-rev="aprobada" data-id="${e.id}">Aprobar</button></div></div>`;
    }).join('') : '<div class="card vacio">No hay evidencias pendientes. Todo al día.</div>';
  }

  // ---------------- Equipo
  function pintarEquipo() {
    $('eq-mes').textContent = 'Semana en curso · ' + new Date().toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
    $('equipo').innerHTML = filas.map((f, i) => `<div class="card persona" ${f.p.activo ? '' : 'style="opacity:.6"'}>
      <div class="persona-h">${U.avatar(f.p, 48)}<div><b>${U.esc(f.p.nombre)}</b><small>${U.esc(f.p.cargo || '')}</small></div>${f.p.activo ? '' : U.chip('x', 'Inactivo')}</div>
      <div class="persona-n"><div><b>${f.semana.toFixed(1).replace('.', ',')}</b><small>h semana / ${f.p.meta_horas_semana}</small></div><div><b>${f.pts.total}</b><small>puntaje</small></div><div><b>${f.proys}</b><small>proyectos</small></div></div>
      <div class="barra-h"><button type="button" class="btn btn-l btn-s" data-contrato="${i}">Contrato</button><button type="button" class="btn btn-l btn-s" data-informe="${i}">Informe del mes</button></div>
    </div>`).join('') || '<div class="card vacio">Aún no hay colaboradores.</div>';
  }
  function hojaContrato(p) {
    const h = U.hoja(`<h2>${U.esc(p.nombre)}</h2><form class="form" id="fc">
      <div class="fila2"><label>Nombre<input id="c-nom" required value="${U.esc(p.nombre)}"></label><label>Cargo<input id="c-cargo" value="${U.esc(p.cargo || '')}"></label></div>
      <div class="fila2"><label>Horas por semana<input id="c-meta" type="number" min="0" max="48" step="0.5" value="${p.meta_horas_semana}"></label><label>Rol<select id="c-rol"><option value="colaborador">Colaborador(a)</option><option value="gerencia" ${p.rol === 'gerencia' ? 'selected' : ''}>Gerencia</option></select></label></div>
      <div class="fila2"><label>Honorario fijo<input id="c-fijo" type="number" min="0" step="1000" value="${p.honorario_fijo}"></label><label>Variable máximo<input id="c-var" type="number" min="0" step="1000" value="${p.variable_max}"></label></div>
      <label>Franja pactada<input id="c-franja" value="${U.esc(p.franja || '')}"></label>
      <label style="flex-direction:row;align-items:center;gap:10px;font-weight:500"><input id="c-act" type="checkbox" style="width:22px;min-height:22px" ${p.activo ? 'checked' : ''}> Usuario activo (desmárcalo al terminar el contrato)</label>
      <button class="btn btn-p" type="submit">Guardar</button></form>`);
    h.querySelector('#fc').addEventListener('submit', async (e) => {
      e.preventDefault(); const v = (id) => h.querySelector('#' + id);
      try { await DB.actualizarPerfil(p.id, { nombre: v('c-nom').value.trim(), cargo: v('c-cargo').value.trim(), meta_horas_semana: +v('c-meta').value, rol: v('c-rol').value, honorario_fijo: +v('c-fijo').value, variable_max: +v('c-var').value, franja: v('c-franja').value.trim(), activo: v('c-act').checked }); U.cerrarHoja(); U.aviso('Contrato actualizado.'); await cargar(); }
      catch (x) { U.aviso(x.message, 'error'); }
    });
  }
  $('nueva-persona').addEventListener('click', () => {
    if (!DB.crearPersona) return U.hoja(`<h2>Nueva persona</h2><ol style="display:grid;gap:8px;padding-left:18px;margin:0"><li>Entra a Supabase › Authentication › Users › Add user.</li><li>Escribe su correo y una clave temporal, y marca "Auto confirm".</li><li>Vuelve aquí, recarga y completa su contrato en Equipo.</li></ol>`);
    const h = U.hoja(`<h2>Nueva persona</h2><form class="form" id="fn"><label>Nombre<input id="n-nom" required></label><label>Cargo<input id="n-cargo" required></label><label>Correo<input id="n-email" type="email" required></label><label>Clave temporal<input id="n-clave" required minlength="6"></label><button class="btn btn-p" type="submit">Crear usuario</button></form>`);
    h.querySelector('#fn').addEventListener('submit', async (e) => {
      e.preventDefault(); const v = (id) => h.querySelector('#' + id).value.trim();
      try { await DB.crearPersona({ nombre: v('n-nom'), cargo: v('n-cargo'), email: v('n-email'), clave: v('n-clave') }); U.cerrarHoja(); U.aviso('Usuario creado.'); await cargar(); }
      catch (x) { U.aviso(x.message, 'error'); }
    });
  });

  // ---------------- Liquidación
  function pintarLiquidacion() {
    $('tb-liq').innerHTML = filas.map((f, i) => `<tr${f.p.activo ? '' : ' style="opacity:.55"'}><td><span style="display:flex;align-items:center;gap:10px">${U.avatar(f.p, 32)}<b>${U.esc(f.p.nombre)}</b></span></td><td>${String(f.liq.horas).replace('.', ',')} / ${String(f.liq.meta).replace('.', ',')} h</td><td>${U.chip(f.pts.total >= 90 ? 'ok' : f.pts.total >= 70 ? 'warn' : 'bad', f.pts.total)}</td><td>${K.pesos(f.liq.fijo)}</td><td>${K.pesos(f.liq.variable)}</td><td><b>${K.pesos(f.liq.total)}</b></td><td><button type="button" class="btn btn-l btn-s" data-informe="${i}">Informe</button></td></tr>`).join('') || '<tr><td colspan="7" class="vacio">Sin colaboradores.</td></tr>';
    const sel = $('ev-per'), v = sel.value;
    sel.innerHTML = filas.filter((f) => f.p.activo).map((f) => `<option value="${f.p.id}">${U.esc(f.p.nombre)}</option>`).join(''); if (v) sel.value = v;
    llenarEval();
    const al = [];
    filas.forEach((f) => {
      if (f.liq.nota && f.p.activo) al.push([f.p, f.liq.nota]);
      if (f.pts.total < 70 && f.p.activo) al.push([f.p, 'Puntaje por debajo de 70: corresponde plan de mejora']);
      const venc = f.ents.filter((e) => K.estadoEntregable(e, D.evidencias).clave === 'vencido').length;
      if (venc) al.push([f.p, `${venc} entregable(s) vencido(s) sin evidencia`]);
    });
    $('alertas').innerHTML = al.length ? al.map(([p, t]) => `<li class="item">${U.avatar(p, 30)}<span class="txt"><b>${U.esc(p.nombre)}</b><small>${U.esc(t)}</small></span></li>`).join('') : '<li class="vacio">Sin alertas.</li>';
  }
  function llenarEval() {
    const f = filas.find((x) => x.p.id === $('ev-per').value);
    $('ev-resp').value = f && f.evaluacion ? f.evaluacion.respuesta_pts : 20;
    $('ev-reu').value = f && f.evaluacion ? f.evaluacion.reuniones_pts : 10;
    $('ev-obs').value = f && f.evaluacion ? f.evaluacion.observaciones || '' : '';
  }
  $('ev-per').addEventListener('change', llenarEval);
  $('mes').addEventListener('change', cargar);
  $('f-eval').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await DB.guardarEvaluacion({ persona_id: $('ev-per').value, mes: $('mes').value, respuesta_pts: +$('ev-resp').value, reuniones_pts: +$('ev-reu').value, observaciones: $('ev-obs').value.trim() || null }); U.aviso('Evaluación guardada.'); await cargar(); }
    catch (x) { U.aviso(x.message, 'error'); }
  });

  function informe(f) {
    const filasEv = f.evsMes.filter((e) => e.estado === 'aprobada').map((e) => `<tr><td>${U.fechaLarga(e.creado)}</td><td>${U.esc(e.cliente)}</td><td>${U.esc(e.descripcion)}</td><td>${U.h1(e.horas)}</td></tr>`).join('');
    const filasJ = f.jornadas.map((j) => `<tr><td>${U.fechaLarga(j.inicio)}</td><td>${U.hora(j.inicio)}</td><td>${j.fin ? U.hora(j.fin) : 'abierta'}</td><td>${U.h1(K.horasJornada(j))}</td></tr>`).join('');
    const pts = f.pts.items.map((i) => `<tr><td>${i.nombre}</td><td>${i.pts} / ${i.max}</td><td>${U.esc(i.nota)}</td></tr>`).join('');
    const w = window.open('', '_blank'); if (!w) return U.aviso('Permite las ventanas emergentes para ver el informe.', 'error');
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Informe ${U.esc(f.p.nombre)} ${f.mes}</title>
      <style>body{font-family:Inter,Arial,sans-serif;color:#0E1116;margin:40px;font-size:12pt}h1{font-size:20pt;margin:0 0 4px;color:#23535F}h2{font-size:13pt;margin:22px 0 8px;color:#23535F}.logo{height:90px;float:right}
      table{width:100%;border-collapse:collapse}td,th{border:1px solid #D1D3D4;padding:6px 8px;text-align:left;font-size:11pt}th{background:#E3EDEF}.tot{font-size:14pt;font-weight:bold}</style></head><body>
      <img class="logo" src="${new URL('../assets/img/logo-color.png', location.href)}" alt="KUNA"><h1>Informe mensual de actividades — ${f.mes}</h1>
      <p>${U.esc(f.p.nombre)} · ${U.esc(f.p.cargo || '')} · Contrato de prestación de servicios con KUNA</p>
      <h2>Liquidación</h2><table><tr><th>Horas soportadas</th><td>${f.liq.horas} de ${f.liq.meta} h</td></tr><tr><th>Honorario fijo</th><td>${K.pesos(f.liq.fijo)}</td></tr><tr><th>Honorario variable por cumplimiento (puntaje ${f.pts.total})</th><td>${K.pesos(f.liq.variable)}</td></tr><tr><th>Total</th><td class="tot">${K.pesos(f.liq.total)}</td></tr></table>${f.liq.nota ? `<p>${U.esc(f.liq.nota)}</p>` : ''}
      <h2>Evaluación por resultados</h2><table><tr><th>Indicador</th><th>Puntos</th><th>Detalle</th></tr>${pts}</table>
      <h2>Actividades con evidencia aprobada</h2><table><tr><th>Fecha</th><th>Cliente</th><th>Actividad</th><th>Horas</th></tr>${filasEv || '<tr><td colspan="4">Sin registros</td></tr>'}</table>
      <h2>Bitácora de jornadas</h2><table><tr><th>Fecha</th><th>Inicio</th><th>Fin</th><th>Horas</th></tr>${filasJ || '<tr><td colspan="4">Sin registros</td></tr>'}</table>
      <p style="margin-top:48px">_____________________________<br>Firma de la contratista</p><script>window.onload=()=>window.print()<\/script></body></html>`);
    w.document.close();
  }

  // ---------------- Eventos globales
  document.addEventListener('click', async (e) => {
    const pc = e.target.closest('[data-proy]'); if (pc && !e.target.closest('.hoja')) return P.detalle(+pc.dataset.proy, ctx);
    if (e.target.closest('[data-nuevo-proy]') || e.target.closest('#nuevo-m')) return P.nuevo(ctx);
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.contrato) hojaContrato(filas[+t.dataset.contrato].p);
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

  await cargar();
  U.rutas('resumen');
})();

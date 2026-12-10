(async function () {
  const U = KUNA_UI, K = KUNA_CALC, DB = KUNA_DB, $ = (id) => document.getElementById(id);
  const yo = await U.exigirSesion('colaborador');
  if (!yo) return;
  const mes = K.mesActual();
  const { desde, hasta } = K.rangoMes(mes);
  let abierta = null, entregables = [];

  $('hoy').textContent = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('cargo').textContent = yo.cargo || '';
  $('j-franja').textContent = yo.franja ? 'Franja pactada: ' + yo.franja : '';

  function lunes() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }

  async function pintarJornada() {
    abierta = await DB.jornadaAbierta(yo.id);
    $('j-estado').innerHTML = abierta ? U.chip('trabajando', 'Trabajando') : U.chip('x', 'Sin iniciar');
    $('j-hora').textContent = abierta ? 'Desde ' + U.hora(abierta.inicio) : '—';
    $('j-btn').textContent = abierta ? 'Finalizar jornada' : 'Iniciar jornada';
    $('j-btn').className = 'btn ' + (abierta ? 'btn-dark' : 'btn-accent');
    // semana
    const l = lunes(), fin = new Date(l); fin.setDate(fin.getDate() + 7);
    const js = await DB.jornadas(yo.id, l, fin);
    const porDia = [0, 0, 0, 0, 0];
    js.forEach((j) => { const w = (new Date(j.inicio).getDay() + 6) % 7; if (w < 5) porDia[w] += K.horasJornada(j); });
    const metaDia = yo.meta_horas_semana / 5 || 1;
    $('s-dias').innerHTML = ['L', 'M', 'M', 'J', 'V'].map((d, i) => {
      const pct = Math.min(porDia[i] / metaDia, 1) * 100;
      return `<div><div class="col"><div style="height:${pct}%;background:${porDia[i] >= metaDia ? 'var(--k-ok)' : 'var(--k-primary)'}"></div></div>${d}</div>`;
    }).join('');
    $('s-total').textContent = porDia.reduce((a, b) => a + b, 0).toFixed(1).replace('.', ',');
    $('s-meta').textContent = 'de ' + yo.meta_horas_semana + ' h';
  }

  async function pintarMes() {
    entregables = await DB.entregables(yo.id, desde, hasta);
    const evs = await DB.evidencias({ pid: yo.id, desde, hasta });
    const evTodas = await DB.evidencias({ pid: yo.id }); // para estado de entregables
    const evaluacion = await DB.evaluacion(yo.id, mes);
    const p = K.puntaje({ entregables, evidencias: evs, todas: evTodas, evaluacion });
    const l = K.liquidacion(yo, mes, evs, p.total);

    $('p-titulo').textContent = `Puntaje del mes: ${p.total} / 100`;
    $('p-items').innerHTML = U.barrasPuntaje(p);
    $('p-escala').innerHTML = KUNA_CONFIG.ESCALA_VARIABLE.map((t, i, a) => {
      const hastaPts = i === 0 ? 100 : a[i - 1].desde - 1;
      const on = p.total >= t.desde && p.total <= hastaPts;
      return `<span class="${on ? 'on' : ''}">${t.desde}–${hastaPts} → ${K.pesos(yo.variable_max * t.pct)}</span>`;
    }).join('');

    $('l-total').textContent = K.pesos(l.total);
    $('l-fijo').textContent = K.pesos(l.fijo);
    $('l-var').textContent = K.pesos(l.variable);
    $('l-pts').textContent = p.total;
    $('l-horas').textContent = `${String(l.horas).replace('.', ',')} de ${String(l.meta).replace('.', ',')} h`;
    $('l-nota').textContent = l.nota || 'Valor estimado; se confirma al cierre del mes.';

    $('t-ent').innerHTML = entregables.length ? entregables.map((e) => {
      const s = K.estadoEntregable(e, evTodas);
      return `<tr><td>${U.esc(e.titulo)}</td><td class="muted">${U.esc(e.cliente)}</td><td class="muted">${U.fecha(e.vence)}</td><td>${U.chip(s.clave, s.texto)}</td></tr>`;
    }).join('') : '<tr><td colspan="4" class="vacio">Aún no tienes entregables asignados este mes.</td></tr>';

    $('ev-ent').innerHTML = '<option value="">Otra actividad (sin entregable)</option>' +
      entregables.map((e) => `<option value="${e.id}">${U.esc(e.titulo)} · ${U.esc(e.cliente)}</option>`).join('');

    $('t-ev').innerHTML = evs.length ? evs.map((e) => `<tr><td class="muted">${U.fecha(e.creado)}</td><td>${U.esc(e.descripcion)}</td><td class="muted">${U.esc(e.cliente)}</td><td>${U.h1(e.horas)}</td><td>${U.chip(e.estado, { pendiente: 'En revisión', aprobada: 'Aprobada', devuelta: 'Devuelta' }[e.estado])}</td><td class="muted">${U.esc(e.comentario || '')}</td></tr>`).join('')
      : '<tr><td colspan="6" class="vacio">Todavía no has cargado evidencias este mes.</td></tr>';
  }

  $('ev-ent').addEventListener('change', () => {
    const e = entregables.find((x) => String(x.id) === $('ev-ent').value);
    if (e) { $('ev-cli').value = e.cliente; if (!$('ev-desc').value) $('ev-desc').value = e.titulo; }
  });

  $('j-btn').addEventListener('click', async () => {
    $('j-btn').disabled = true;
    try {
      if (abierta) { await DB.cerrarJornada(abierta.id); U.aviso('Jornada finalizada. Recuerda cargar la evidencia de lo que hiciste.'); }
      else { await DB.iniciarJornada(yo.id); U.aviso('Jornada iniciada.'); }
      await pintarJornada();
    } catch (x) { U.aviso(x.message, 'error'); }
    $('j-btn').disabled = false;
  });

  $('f-ev').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const archivo = $('ev-file').files[0] || null, enlace = $('ev-link').value.trim();
    if (!archivo && !enlace) return U.aviso('Agrega un enlace o un archivo como soporte.', 'error');
    const btn = ev.submitter; btn.disabled = true;
    try {
      await DB.crearEvidencia({
        persona_id: yo.id, entregable_id: $('ev-ent').value ? Number($('ev-ent').value) : null,
        cliente: $('ev-cli').value.trim(), descripcion: $('ev-desc').value.trim(), horas: Number($('ev-h').value),
        enlace: enlace || null, nota: $('ev-nota').value.trim() || null
      }, archivo);
      $('f-ev').reset();
      U.aviso('Evidencia enviada a revisión.');
      await pintarMes();
    } catch (x) { U.aviso(x.message, 'error'); }
    btn.disabled = false;
  });

  await pintarJornada();
  await pintarMes();
})();

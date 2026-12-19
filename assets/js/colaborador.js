(async function () {
  const U = KUNA_UI, K = KUNA_CALC, DB = KUNA_DB, P = KUNA_PROY, $ = (id) => document.getElementById(id);
  const yo = await U.exigirSesion('colaborador');
  if (!yo) return;
  const mes = K.mesActual(), { desde, hasta } = K.rangoMes(mes);
  let abierta = null, entregables = [], proyectos = [], perfiles = [], evTodas = [];
  const ctx = { yo, esGerencia: false, alCambiar: () => cargar() };

  $('hoy').textContent = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
  $('cargo-lat').textContent = yo.cargo || '';
  if (window.KUNA_PANEL) {
    const misP = (await DB.proyectos()).length, misE = (await DB.entregables({ pid: yo.id })).length;
    KUNA_PANEL(yo, $('area-panel'), [['Proyectos a cargo', misP], ['Entregables', misE]]);
  }
  $('j-franja').textContent = yo.franja ? 'Tu franja: ' + yo.franja : '';
  $('liq-mes').textContent = new Date().toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });

  // ---------- Jornada
  const lunes = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
  const pad = (n) => String(n).padStart(2, '0');
  function reloj() {
    if (!abierta) { $('j-reloj').textContent = '00:00:00'; return; }
    const s = Math.floor((Date.now() - new Date(abierta.inicio)) / 1000);
    $('j-reloj').textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
  }
  setInterval(reloj, 1000);

  async function pintarJornada() {
    abierta = await DB.jornadaAbierta(yo.id);
    const b = $('j-btn');
    b.classList.toggle('on', !!abierta);
    b.innerHTML = abierta ? `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>Finalizar` : `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>Iniciar`;
    b.setAttribute('aria-label', abierta ? 'Finalizar jornada' : 'Iniciar jornada');
    $('j-estado').innerHTML = abierta ? U.chip('ok', '● Trabajando desde ' + U.hora(abierta.inicio)) : U.chip('x', 'Sin iniciar');
    reloj();
    const l = lunes(), fin = new Date(l); fin.setDate(fin.getDate() + 7);
    const js = await DB.jornadas(yo.id, l, fin);
    const porDia = [0, 0, 0, 0, 0];
    js.forEach((j) => { const w = (new Date(j.inicio).getDay() + 6) % 7; if (w < 5) porDia[w] += K.horasJornada(j); });
    const metaDia = (yo.meta_horas_semana || 21) / 5, hoyI = (new Date().getDay() + 6) % 7;
    $('semana').innerHTML = ['L', 'M', 'M', 'J', 'V'].map((d, i) => {
      const pct = Math.min(porDia[i] / metaDia, 1) * 100;
      return `<div class="${i === hoyI ? 'hoy' : ''}"><div class="col"><div style="height:${pct}%;background:${porDia[i] >= metaDia ? 'var(--k-ok)' : 'var(--k-petroleo)'}"></div></div>${d}</div>`;
    }).join('');
    const tot = porDia.reduce((a, b) => a + b, 0);
    $('s-total').textContent = `${tot.toFixed(1).replace('.', ',')} de ${yo.meta_horas_semana} h`;
    $('j-hoy').textContent = hoyI < 5 ? `Hoy llevas ${U.h1(porDia[hoyI])} marcadas` : '';
  }
  $('j-btn').addEventListener('click', async () => {
    const b = $('j-btn'); b.disabled = true;
    try {
      if (abierta) { await DB.cerrarJornada(abierta.id); U.aviso('Jornada finalizada. Carga la evidencia de lo que hiciste.'); }
      else { await DB.iniciarJornada(yo.id); U.aviso('¡Jornada iniciada!'); }
      await pintarJornada();
    } catch (x) { U.aviso(x.message, 'error'); }
    b.disabled = false;
  });

  // ---------- Formulario de evidencia
  function formEvidencia(cont, pre) {
    cont.innerHTML = `<form class="form">
      <label>¿Para qué entregable?<select name="ent"><option value="">Otra actividad (sin entregable)</option>${entregables.filter((e) => K.estadoEntregable(e, evTodas).clave !== 'entregado').map((e) => `<option value="${e.id}" ${pre && pre.id === e.id ? 'selected' : ''}>${U.esc(e.titulo)} · ${U.esc(e.cliente)}</option>`).join('')}</select></label>
      <label>¿Qué hiciste?<input name="desc" required maxlength="200" value="${pre ? U.esc(pre.titulo) : ''}" placeholder="Ej. Conciliación bancaria de diciembre"></label>
      <div class="fila2">
        <label>Cliente<input name="cli" required list="clientes-c" value="${pre ? U.esc(pre.cliente) : ''}"></label>
        <label>Horas<span class="paso-num"><button type="button" data-h="-0.5" aria-label="Menos">−</button><input name="horas" type="number" min="0.5" max="12" step="0.5" value="1" required><button type="button" data-h="0.5" aria-label="Más">+</button></span></label>
      </div>
      <datalist id="clientes-c"><option value="ACA"><option value="Zipa Lo Tiene"><option value="KUNA"></datalist>
      <label>Enlace al soporte (Drive, etc.)<input name="link" type="url" inputmode="url" placeholder="https://"></label>
      <label>O sube el archivo<input name="file" type="file"></label>
      <label>Nota para la gerencia <small>(opcional)</small><textarea name="nota" rows="2" maxlength="500"></textarea></label>
      <button class="btn btn-d btn-w" type="submit">Enviar a revisión</button>
    </form>`;
    const f = cont.querySelector('form');
    f.ent.addEventListener('change', () => { const e = entregables.find((x) => String(x.id) === f.ent.value); if (e) { f.cli.value = e.cliente; f.desc.value = e.titulo; } });
    f.querySelectorAll('[data-h]').forEach((b) => b.addEventListener('click', () => { f.horas.value = Math.max(.5, Math.min(12, (+f.horas.value || 0) + +b.dataset.h)); }));
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const archivo = f.file.files[0] || null, enlace = f.link.value.trim();
      if (!archivo && !enlace) return U.aviso('Agrega un enlace o un archivo como soporte.', 'error');
      const btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Enviando…';
      try {
        await DB.crearEvidencia({ persona_id: yo.id, entregable_id: f.ent.value ? Number(f.ent.value) : null, cliente: f.cli.value.trim(), descripcion: f.desc.value.trim(), horas: Number(f.horas.value), enlace: enlace || null, nota: f.nota.value.trim() || null }, archivo);
        U.cerrarHoja(); U.aviso('Evidencia enviada a revisión.'); await cargar();
        if (location.hash === '#evidencia') formEvidencia($('form-ev'));
      } catch (x) { U.aviso(x.message, 'error'); btn.disabled = false; btn.textContent = 'Enviar a revisión'; }
    });
  }

  // ---------- Carga general
  async function cargar() {
    [entregables, proyectos, perfiles, evTodas] = await Promise.all([DB.entregables({ pid: yo.id }), DB.proyectos(), DB.perfiles(), DB.evidencias({ pid: yo.id })]);
    const evsMes = evTodas.filter((e) => new Date(e.creado) >= desde && new Date(e.creado) < hasta);
    const entsMes = entregables.filter((e) => e.vence >= K.iso(desde) && e.vence < K.iso(hasta));
    const evaluacion = await DB.evaluacion(yo.id, mes);
    const pts = K.puntaje({ entregables: entsMes, evidencias: evsMes, todas: evTodas, evaluacion });
    const liq = K.liquidacion(yo, mes, evsMes, pts.total);

    // Próximos entregables
    const pend = entregables.map((e) => ({ e, s: K.estadoEntregable(e, evTodas) })).filter((x) => x.s.clave !== 'entregado').slice(0, 6);
    $('proximos').innerHTML = pend.length ? pend.map(({ e, s }) => `<li><button type="button" class="item" data-ent="${e.id}"><span class="txt"><b>${U.esc(e.titulo)}</b><small>${U.esc(e.cliente)} · vence ${U.fechaLarga(e.vence)}</small></span>${U.chip(s.clave, s.texto)}</button></li>`).join('')
      : '<li class="vacio">No tienes entregables pendientes. ¡Bien!</li>';

    // Honorario
    $('mini-anillo').innerHTML = U.anillo(pts.total / 100, 84, 8, 'var(--k-dorado)', pts.total);
    $('h-total').textContent = K.pesos(liq.total);
    $('h-det').textContent = `Puntaje ${pts.total} · ${String(liq.horas).replace('.', ',')} de ${String(liq.meta).replace('.', ',')} h soportadas`;

    // Proyectos
    const tarjetas = proyectos.filter((p) => p.estado !== 'entregado').map((p) => P.tarjeta(p, perfiles)).join('');
    $('mis-proy').innerHTML = tarjetas || '<p class="vacio">Aún no tienes proyectos asignados.</p>';
    $('lista-proy').innerHTML = proyectos.length ? proyectos.map((p) => P.tarjeta(p, perfiles)).join('') : '<p class="vacio card">Aún no tienes proyectos asignados.</p>';

    // Evidencias
    const nombreEstado = { pendiente: 'En revisión', aprobada: 'Aprobada', devuelta: 'Devuelta' };
    $('mis-ev').innerHTML = evsMes.length ? evsMes.map((e) => `<li class="item"><span class="txt"><b>${U.esc(e.descripcion)}</b><small>${U.fechaLarga(e.creado)} · ${U.esc(e.cliente)} · ${U.h1(e.horas)}</small>${e.comentario ? `<small style="color:var(--k-bad-ink)">Gerencia: ${U.esc(e.comentario)}</small>` : ''}</span>${U.chip(e.estado, nombreEstado[e.estado])}</li>`).join('')
      : '<li class="vacio">Todavía no has cargado evidencias este mes.</li>';

    // Liquidación
    $('anillo-pts').innerHTML = U.anillo(pts.total / 100, 132, 12, 'var(--k-dorado)', pts.total);
    $('l-total').textContent = K.pesos(liq.total);
    $('l-nota').textContent = liq.nota || 'Valor estimado; se confirma al cierre del mes.';
    $('l-desglose').innerHTML = [['Honorario fijo', K.pesos(liq.fijo)], [`Variable por cumplimiento (${Math.round(liq.pct * 100)} %)`, K.pesos(liq.variable)], ['Horas con evidencia aprobada', `${String(liq.horas).replace('.', ',')} de ${String(liq.meta).replace('.', ',')} h`]]
      .map(([a, b]) => `<li class="item" style="border-color:#1F2C34"><span class="txt"><small>${a}</small></span><b>${b}</b></li>`).join('');
    $('p-items').innerHTML = U.barrasPuntaje(pts);
    $('p-escala').innerHTML = KUNA_CONFIG.ESCALA_VARIABLE.map((t, i, a) => {
      const hastaP = i === 0 ? 100 : a[i - 1].desde - 1, on = pts.total >= t.desde && pts.total <= hastaP;
      return `<span class="${on ? 'on' : ''}">${t.desde}–${hastaP} → ${K.pesos(yo.variable_max * t.pct)}</span>`;
    }).join('');
  }

  document.addEventListener('click', (e) => {
    const pc = e.target.closest('[data-proy]'); if (pc) return P.detalle(+pc.dataset.proy || pc.dataset.proy, ctx);
    const en = e.target.closest('[data-ent]');
    if (en) { const ent = entregables.find((x) => String(x.id) === en.dataset.ent); const h = U.hoja('<h2>Cargar evidencia</h2><div id="hoja-ev"></div>'); formEvidencia(h.querySelector('#hoja-ev'), ent); }
  });

  await pintarJornada();
  await cargar();
  U.rutas('inicio', (v) => { if (v === 'evidencia') formEvidencia($('form-ev')); });
})();

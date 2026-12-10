// KUNA Equipo — proyectos y seguimientos (compartido por colaborador y gerencia)
(function () {
  const U = KUNA_UI, K = KUNA_CALC, DB = KUNA_DB;
  document.querySelectorAll('i[data-icon]').forEach((i) => (i.outerHTML = U.icon(i.dataset.icon, 20)));
  const salirM = document.getElementById('salir-m'); if (salirM) salirM.innerHTML = U.icon('salir', 20);

  function tarjeta(p, perfiles, { arrastrable = false } = {}) {
    const r = perfiles.find((x) => x.id === p.responsable_id);
    const color = p.progreso >= 100 ? 'var(--k-ok)' : 'var(--k-petroleo)';
    return `<button type="button" class="pcard" data-proy="${p.id}" ${arrastrable ? 'draggable="true"' : ''}>
      <span class="pc-top"><span class="pc-cli">${U.esc(p.cliente)}</span><span class="prio prio-${p.prioridad}" title="Prioridad ${U.PRIORIDAD[p.prioridad]}"></span></span>
      <h3>${U.esc(p.nombre)}</h3>
      <span class="pc-prog"><span class="bar"><div style="width:${p.progreso}%;background:${color}"></div></span>${p.progreso}%</span>
      <span class="pc-pie">${U.avatar(r, 28)}${U.venceChip(p)}</span>
    </button>`;
  }

  async function detalle(id, ctx) {
    const { yo, esGerencia, alCambiar } = ctx;
    const [proys, perfiles, ents, evs, segs] = await Promise.all([DB.proyectos(), DB.perfiles(), DB.entregables({ proyecto: id }), DB.evidencias({}), DB.seguimientos(id)]);
    const p = proys.find((x) => x.id === id); if (!p) return U.aviso('No tienes acceso a este proyecto.', 'error');
    const r = perfiles.find((x) => x.id === p.responsable_id);
    const esResp = p.responsable_id === yo.id;
    const colab = perfiles.filter((x) => x.rol === 'colaborador' && x.activo);
    const optsPersonas = (sel) => '<option value="">Sin asignar</option>' + colab.map((x) => `<option value="${x.id}" ${x.id === sel ? 'selected' : ''}>${U.esc(x.nombre)}</option>`).join('');
    const estadosPermitidos = esGerencia ? Object.keys(U.ESTADOS) : ['por_iniciar', 'en_curso', 'en_revision', 'pausado'];
    const h = U.hoja(`
      <div><small class="pc-cli" style="font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--k-petroleo)">${U.esc(p.cliente)} · ${U.esc(p.linea)}</small>
        <h2 style="margin-top:6px">${U.esc(p.nombre)}</h2>
        <div class="barra-h" style="margin-top:10px">${U.chip(p.estado, U.ESTADOS[p.estado])}${p.prioridad === 'alta' ? U.chip('alta', 'Prioridad alta') : ''}${U.venceChip(p)}</div></div>
      ${p.descripcion ? `<p class="muted">${U.esc(p.descripcion)}</p>` : ''}
      <div class="det-meta">
        <div><small>Responsable</small><b style="display:flex;align-items:center;gap:8px;margin-top:4px">${U.avatar(r, 26)}${U.esc(r ? r.nombre : 'Sin asignar')}</b></div>
        <div><small>Entrega</small><b>${U.fechaLarga(p.entrega || new Date().toISOString().slice(0, 10))}</b></div>
        <div><small>Inicio</small><b>${p.inicio ? U.fechaLarga(p.inicio) : '—'}</b></div>
        <div><small>Avance</small><b>${p.progreso}%</b></div>
      </div>
      ${esGerencia || esResp ? `
      <form class="form card" id="d-avance" style="background:#F7F8F8;border:0">
        <p class="sec-t" style="margin:0">${esGerencia ? 'Estado y avance' : 'Actualiza tu avance'}</p>
        <label><span>Avance: <output id="d-prog-o">${p.progreso}%</output></span><input type="range" id="d-prog" min="0" max="100" step="5" value="${p.progreso}"></label>
        <label>Estado<select id="d-estado">${estadosPermitidos.map((e) => `<option value="${e}" ${e === p.estado ? 'selected' : ''}>${U.ESTADOS[e]}</option>`).join('')}</select></label>
        ${!esGerencia ? '<small>Cuando termines, ponlo "En revisión": la gerencia lo marca como entregado.</small>' : ''}
        <button class="btn btn-p" type="submit">Guardar avance</button>
      </form>` : ''}
      ${esGerencia ? `
      <details class="card" style="background:#F7F8F8;border:0"><summary style="cursor:pointer;font-weight:700">Editar datos del proyecto</summary>
        <form class="form" id="d-editar" style="margin-top:14px">${camposProyecto(p, optsPersonas(p.responsable_id))}<button class="btn btn-n" type="submit">Guardar cambios</button></form>
      </details>` : ''}
      <p class="sec-t">Entregables</p>
      <ul class="lista" id="d-ents">${ents.length ? ents.map((e) => { const s = K.estadoEntregable(e, evs); const per = perfiles.find((x) => x.id === e.persona_id); return `<li class="item">${U.avatar(per, 30)}<span class="txt"><b>${U.esc(e.titulo)}</b><small>${U.esc(per ? per.nombre : '')} · vence ${U.fecha(e.vence)}</small></span>${U.chip(s.clave, s.texto)}</li>`; }).join('') : '<li class="vacio">Sin entregables todavía.</li>'}</ul>
      ${esGerencia ? `<form class="form" id="d-ent" style="background:#F7F8F8;border-radius:16px;padding:14px">
        <p class="sec-t" style="margin:0">Asignar entregable</p>
        <label>Qué se entrega<input id="de-tit" required maxlength="160" placeholder="Ej. Primer corte de edición"></label>
        <div class="fila2"><label>Quién<select id="de-per" required>${colab.map((x) => `<option value="${x.id}" ${x.id === p.responsable_id ? 'selected' : ''}>${U.esc(x.nombre)}</option>`).join('')}</select></label><label>Vence<input id="de-vence" type="date" required></label></div>
        <button class="btn btn-l" type="submit">Asignar</button></form>` : ''}
      <p class="sec-t">Seguimiento</p>
      <form class="form" id="d-seg">
        <div class="fila2" style="grid-template-columns:auto 1fr"><select id="ds-tipo" aria-label="Tipo"><option value="nota">Nota</option><option value="avance">Avance</option><option value="alerta">Alerta</option></select>
        <textarea id="ds-txt" rows="2" required placeholder="Escribe una novedad, un avance o una alerta…" style="min-height:48px"></textarea></div>
        <button class="btn btn-l btn-s" type="submit" style="align-self:flex-end">Publicar</button>
      </form>
      <ul class="segs" id="d-segs">${segs.length ? segs.map((s) => U.seguimientoHTML(s, perfiles)).join('') : '<li class="vacio">Aún no hay seguimientos.</li>'}</ul>
    `, { ancho: true });

    const refrescar = async (msg) => { U.aviso(msg); await alCambiar(); detalle(id, ctx); };
    const fa = h.querySelector('#d-avance');
    if (fa) {
      const rg = h.querySelector('#d-prog'), out = h.querySelector('#d-prog-o');
      rg.addEventListener('input', () => (out.textContent = rg.value + '%'));
      fa.addEventListener('submit', async (e) => {
        e.preventDefault();
        const prog = +rg.value, est = h.querySelector('#d-estado').value;
        try {
          await DB.actualizarProyecto(id, { progreso: prog, estado: est });
          if (prog !== p.progreso || est !== p.estado) await DB.crearSeguimiento({ proyecto_id: id, autor_id: yo.id, tipo: 'cambio', texto: `Actualizó el proyecto: ${prog}% · ${U.ESTADOS[est]}` });
          refrescar('Avance guardado.');
        } catch (x) { U.aviso(x.message, 'error'); }
      });
    }
    const fe = h.querySelector('#d-editar');
    if (fe) fe.addEventListener('submit', async (e) => { e.preventDefault(); try { await DB.actualizarProyecto(id, leerCampos(h)); refrescar('Proyecto actualizado.'); } catch (x) { U.aviso(x.message, 'error'); } });
    const fn = h.querySelector('#d-ent');
    if (fn) fn.addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await DB.crearEntregable({ proyecto_id: id, cliente: p.cliente, persona_id: h.querySelector('#de-per').value, titulo: h.querySelector('#de-tit').value.trim(), vence: h.querySelector('#de-vence').value }); refrescar('Entregable asignado.'); }
      catch (x) { U.aviso(x.message, 'error'); }
    });
    h.querySelector('#d-seg').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await DB.crearSeguimiento({ proyecto_id: id, autor_id: yo.id, tipo: h.querySelector('#ds-tipo').value, texto: h.querySelector('#ds-txt').value.trim() }); refrescar('Seguimiento publicado.'); }
      catch (x) { U.aviso(x.message, 'error'); }
    });
  }

  function camposProyecto(p, optsResp) {
    p = p || {};
    return `<label>Nombre del proyecto<input id="pf-nombre" required maxlength="140" value="${U.esc(p.nombre || '')}" placeholder="Ej. Video institucional 2027"></label>
      <div class="fila2"><label>Cliente<input id="pf-cliente" required list="pf-clientes" value="${U.esc(p.cliente || '')}"></label>
      <label>Línea<select id="pf-linea">${U.LINEAS.map((l) => `<option ${l === p.linea ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <datalist id="pf-clientes"><option value="ACA"><option value="Zipa Lo Tiene"><option value="KUNA"></datalist>
      <div class="fila2"><label>Responsable<select id="pf-resp">${optsResp}</select></label>
      <label>Prioridad<select id="pf-prio">${Object.entries(U.PRIORIDAD).map(([k, v]) => `<option value="${k}" ${k === (p.prioridad || 'media') ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
      <div class="fila2"><label>Inicio<input id="pf-inicio" type="date" value="${p.inicio || ''}"></label><label>Entrega<input id="pf-entrega" type="date" required value="${p.entrega || ''}"></label></div>
      <label>Descripción<textarea id="pf-desc" rows="3" placeholder="Alcance, formatos, referencias…">${U.esc(p.descripcion || '')}</textarea></label>`;
  }
  function leerCampos(h) {
    const v = (id) => h.querySelector('#' + id).value.trim();
    return { nombre: v('pf-nombre'), cliente: v('pf-cliente'), linea: v('pf-linea'), responsable_id: v('pf-resp') || null, prioridad: v('pf-prio'), inicio: v('pf-inicio') || null, entrega: v('pf-entrega'), descripcion: v('pf-desc') || null };
  }

  async function nuevo(ctx) {
    const perfiles = await DB.perfiles();
    const opts = '<option value="">Sin asignar</option>' + perfiles.filter((x) => x.rol === 'colaborador' && x.activo).map((x) => `<option value="${x.id}">${U.esc(x.nombre)}</option>`).join('');
    const h = U.hoja(`<h2>Nuevo proyecto</h2><form class="form" id="np">${camposProyecto(null, opts)}<button class="btn btn-d" type="submit">Crear y asignar</button></form>`);
    h.querySelector('#np').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const p = await DB.crearProyecto({ ...leerCampos(h), estado: 'por_iniciar', progreso: 0 });
        await DB.crearSeguimiento({ proyecto_id: p.id, autor_id: ctx.yo.id, tipo: 'nota', texto: 'Proyecto creado y asignado.' });
        U.cerrarHoja(); U.aviso('Proyecto creado.'); await ctx.alCambiar(); detalle(p.id, ctx);
      } catch (x) { U.aviso(x.message, 'error'); }
    });
  }

  window.KUNA_PROY = { tarjeta, detalle, nuevo };
})();

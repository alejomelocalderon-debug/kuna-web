// KUNA Equipo — reglas de puntaje y liquidación (manual de funciones)
(function () {
  const C = () => window.KUNA_CONFIG;
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

  function mesActual() { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function rangoMes(mes) {
    const [a, m] = mes.split('-').map(Number);
    return { desde: new Date(a, m - 1, 1), hasta: new Date(a, m, 1) };
  }
  function diasHabiles(mes, hastaFecha) {
    const { desde, hasta } = rangoMes(mes);
    const fin = hastaFecha && hastaFecha < hasta ? hastaFecha : hasta;
    let n = 0;
    for (let d = new Date(desde); d < fin; d.setDate(d.getDate() + 1)) {
      const w = d.getDay();
      if (w !== 0 && w !== 6 && !C().FESTIVOS.includes(iso(d))) n++;
    }
    return n;
  }
  function metaMensual(perfil, mes) { return +(diasHabiles(mes) * (perfil.meta_horas_semana / 5)).toFixed(1); }
  function metaAlDia(perfil, mes) {
    const mañana = new Date(); mañana.setHours(0, 0, 0, 0); mañana.setDate(mañana.getDate() + 1);
    return +(diasHabiles(mes, mañana) * (perfil.meta_horas_semana / 5)).toFixed(1);
  }
  function mesCerrado(mes) { return mes < mesActual(); }

  function horasJornada(j) {
    const fin = j.fin ? new Date(j.fin) : new Date();
    return Math.max(0, (fin - new Date(j.inicio)) / 36e5);
  }

  // Estado de cada entregable según sus evidencias
  function estadoEntregable(ent, evidencias) {
    const ev = evidencias.filter((e) => e.entregable_id === ent.id);
    const finVence = new Date(ent.vence + 'T23:59:59');
    if (ev.some((e) => e.estado === 'aprobada')) {
      const primera = ev.filter((e) => e.estado === 'aprobada').map((e) => new Date(e.creado)).sort((a, b) => a - b)[0];
      return { clave: 'entregado', texto: 'Entregado', aTiempo: primera <= finVence };
    }
    if (ev.some((e) => e.estado === 'pendiente')) return { clave: 'revision', texto: 'En revisión', aTiempo: ev.some((e) => e.estado === 'pendiente' && new Date(e.creado) <= finVence) };
    if (ev.some((e) => e.estado === 'devuelta')) return { clave: 'devuelta', texto: 'Devuelta', aTiempo: false };
    if (new Date() > finVence) return { clave: 'vencido', texto: 'Vencido', aTiempo: false };
    return { clave: 'pendiente', texto: 'Pendiente', aTiempo: null };
  }

  function puntaje({ entregables, evidencias, todas, evaluacion }) {
    const base = todas || evidencias;
    const vencidos = entregables.filter((e) => new Date(e.vence + 'T23:59:59') <= new Date() || estadoEntregable(e, base).clave === 'entregado');
    const aTiempo = vencidos.filter((e) => estadoEntregable(e, base).aTiempo).length;
    const oportunidad = vencidos.length ? 30 * aTiempo / vencidos.length : 30;
    const devueltas = evidencias.filter((e) => e.estado === 'devuelta').length;
    const aprobadas = evidencias.filter((e) => e.estado === 'aprobada').length;
    const calidad = Math.max(0, 25 - 5 * devueltas);
    const soportes = aprobadas + devueltas ? 15 * aprobadas / (aprobadas + devueltas) : 15;
    const respuesta = evaluacion ? +evaluacion.respuesta_pts : 20;
    const reuniones = evaluacion ? +evaluacion.reuniones_pts : 10;
    const r = (x) => Math.round(x * 10) / 10;
    const items = [
      { clave: 'oportunidad', nombre: 'Oportunidad', pts: r(oportunidad), max: 30, nota: `${aTiempo} de ${vencidos.length} entregables a tiempo` },
      { clave: 'calidad', nombre: 'Calidad', pts: r(calidad), max: 25, nota: `${devueltas} ${devueltas === 1 ? 'evidencia devuelta' : 'evidencias devueltas'}` },
      { clave: 'respuesta', nombre: 'Tiempo de respuesta', pts: r(respuesta), max: 20, nota: 'Lo registra la gerencia' },
      { clave: 'soportes', nombre: 'Soportes', pts: r(soportes), max: 15, nota: `${aprobadas} aprobadas de ${aprobadas + devueltas} revisadas` },
      { clave: 'reuniones', nombre: 'Reuniones', pts: r(reuniones), max: 10, nota: 'Lo registra la gerencia' }
    ];
    const total = Math.round(items.reduce((s, i) => s + i.pts, 0));
    return { items, total };
  }

  function pctVariable(total) { return C().ESCALA_VARIABLE.find((t) => total >= t.desde).pct; }

  function liquidacion(perfil, mes, evidencias, puntajeTotal) {
    const horas = +evidencias.filter((e) => e.estado === 'aprobada').reduce((s, e) => s + +e.horas, 0).toFixed(1);
    const meta = metaMensual(perfil, mes);
    const cerrado = mesCerrado(mes);
    const ratio = meta ? horas / meta : 1;
    let fijo = perfil.honorario_fijo;
    let nota = '';
    if (cerrado && ratio < C().UMBRAL_HORAS) {
      fijo = Math.round(perfil.honorario_fijo * Math.min(ratio, 1));
      nota = `Fijo proporcional: ${String(horas).replace('.', ',')} de ${String(meta).replace('.', ',')} h soportadas`;
    } else if (!cerrado) {
      const alDia = metaAlDia(perfil, mes);
      if (alDia && horas / alDia < C().UMBRAL_HORAS) nota = `Atrasado: ${String(horas).replace('.', ',')} h soportadas de ${String(alDia).replace('.', ',')} h esperadas a hoy`;
    }
    const pct = pctVariable(puntajeTotal);
    const variable = Math.round(perfil.variable_max * pct);
    return { horas, meta, fijo, variable, total: fijo + variable, pct, nota, cerrado };
  }

  const coma = (n) => String(n).replace('.', ',');
  const pesos = (n) => '$' + Math.round(n).toLocaleString('es-CO');

  window.KUNA_CALC = { mesActual, rangoMes, diasHabiles, metaMensual, metaAlDia, mesCerrado, horasJornada, estadoEntregable, puntaje, pctVariable, liquidacion, pesos, iso };
})();

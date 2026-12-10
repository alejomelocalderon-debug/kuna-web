// KUNA Equipo — capa de datos: Supabase (real) o demo (navegador)
(function () {
  const cfg = window.KUNA_CONFIG;
  const real = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase);
  const DB = { modo: real ? 'supabase' : 'demo' };
  const isoD = (d) => window.KUNA_CALC.iso(d);

  // ======================================================= SUPABASE
  if (real) {
    const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
    let cache = null;
    DB.login = async (email, clave) => { ok(await sb.auth.signInWithPassword({ email, password: clave })); cache = null; return DB.sesion(); };
    DB.salir = async () => { await sb.auth.signOut(); cache = null; };
    DB.sesion = async () => {
      if (cache) return cache;
      const { data } = await sb.auth.getUser(); if (!data.user) return null;
      const p = ok(await sb.from('perfiles').select('*').eq('id', data.user.id).single());
      if (!p.activo) { await sb.auth.signOut(); throw new Error('Tu usuario está desactivado. Habla con la gerencia.'); }
      return (cache = p);
    };
    DB.perfiles = async () => ok(await sb.from('perfiles').select('*').order('nombre'));
    DB.actualizarPerfil = async (id, c) => ok(await sb.from('perfiles').update(c).eq('id', id));
    DB.jornadaAbierta = async (pid) => ok(await sb.from('jornadas').select('*').eq('persona_id', pid).is('fin', null).order('inicio', { ascending: false }).limit(1))[0] || null;
    DB.iniciarJornada = async (pid) => ok(await sb.from('jornadas').insert({ persona_id: pid }).select().single());
    DB.cerrarJornada = async (id) => ok(await sb.from('jornadas').update({ fin: new Date().toISOString() }).eq('id', id));
    DB.jornadas = async (pid, desde, hasta) => { let q = sb.from('jornadas').select('*').gte('inicio', desde.toISOString()).lt('inicio', hasta.toISOString()).order('inicio'); if (pid) q = q.eq('persona_id', pid); return ok(await q); };
    DB.entregables = async ({ pid, desde, hasta, proyecto } = {}) => {
      let q = sb.from('entregables').select('*').order('vence');
      if (pid) q = q.eq('persona_id', pid); if (proyecto) q = q.eq('proyecto_id', proyecto);
      if (desde) q = q.gte('vence', isoD(desde)); if (hasta) q = q.lt('vence', isoD(hasta));
      return ok(await q);
    };
    DB.crearEntregable = async (o) => ok(await sb.from('entregables').insert(o));
    DB.evidencias = async ({ pid, estado, desde, hasta } = {}) => {
      let q = sb.from('evidencias').select('*').order('creado', { ascending: false });
      if (pid) q = q.eq('persona_id', pid); if (estado) q = q.eq('estado', estado);
      if (desde) q = q.gte('creado', desde.toISOString()); if (hasta) q = q.lt('creado', hasta.toISOString());
      return ok(await q);
    };
    DB.crearEvidencia = async (o, archivo) => {
      if (archivo) { const path = `${o.persona_id}/${Date.now()}-${archivo.name.replace(/[^\w.\-]/g, '_')}`; ok(await sb.storage.from('evidencias').upload(path, archivo)); o.archivo_path = path; }
      return ok(await sb.from('evidencias').insert(o));
    };
    DB.revisarEvidencia = async (id, estado, comentario) => ok(await sb.from('evidencias').update({ estado, comentario: comentario || null, revisado: new Date().toISOString() }).eq('id', id));
    DB.urlArchivo = async (path) => { const { data } = await sb.storage.from('evidencias').createSignedUrl(path, 600); return data ? data.signedUrl : null; };
    DB.evaluacion = async (pid, mes) => ok(await sb.from('evaluaciones').select('*').eq('persona_id', pid).eq('mes', mes))[0] || null;
    DB.evaluaciones = async (mes) => ok(await sb.from('evaluaciones').select('*').eq('mes', mes));
    DB.guardarEvaluacion = async (o) => ok(await sb.from('evaluaciones').upsert(o));
    DB.proyectos = async () => ok(await sb.from('proyectos').select('*').order('entrega', { nullsFirst: false }));
    DB.crearProyecto = async (o) => ok(await sb.from('proyectos').insert(o).select().single());
    DB.actualizarProyecto = async (id, c) => ok(await sb.from('proyectos').update(c).eq('id', id));
    DB.seguimientos = async (proyecto, limite = 60) => { let q = sb.from('seguimientos').select('*').order('creado', { ascending: false }).limit(limite); if (proyecto) q = q.eq('proyecto_id', proyecto); return ok(await q); };
    DB.crearSeguimiento = async (o) => ok(await sb.from('seguimientos').insert(o));
    DB.crearPersona = null;
    window.KUNA_DB = DB;
    return;
  }

  // ======================================================= DEMO
  const KEY = 'kuna_demo_v2';
  const uid = () => Math.random().toString(36).slice(2, 10);
  let num = Date.now();
  function semilla() {
    const hoy = new Date();
    const d = (dias, h = 9) => { const x = new Date(hoy); x.setDate(x.getDate() + dias); x.setHours(h, 0, 0, 0); return x; };
    const base = { meta_horas_semana: 21, honorario_fijo: 880000, variable_max: 420000, activo: true, rol: 'colaborador' };
    const perfiles = [
      { id: 'g1', email: 'gerencia@demo.kuna', clave: 'kuna2027', nombre: 'Alejandro Melo', cargo: 'Fundador y director general', rol: 'gerencia', meta_horas_semana: 0, honorario_fijo: 0, variable_max: 0, franja: '', activo: true },
      { ...base, id: 'c1', email: 'demo@demo.kuna', clave: 'kuna2027', nombre: 'Colaborador(a) de prueba', cargo: 'Auxiliar Administrativo(a) y Contable', franja: 'L–V 8:00 a.m. – 12:00 m. · Mar 6:00 – 8:00 p.m. Junta' },
      { ...base, id: 'c2', email: 'editor@demo.kuna', clave: 'kuna2027', nombre: 'Editor(a) de prueba', cargo: 'Editor(a) audiovisual', franja: 'L–V 2:00 – 6:00 p.m.' },
      { ...base, id: 'c3', email: 'disena@demo.kuna', clave: 'kuna2027', nombre: 'Diseñador(a) de prueba', cargo: 'Diseñador(a) gráfico(a)', franja: 'L–V 9:00 a.m. – 1:00 p.m.' }
    ];
    const proyectos = [
      { id: 1, nombre: 'Video institucional 2027', cliente: 'ACA', linea: 'Producción audiovisual', responsable_id: 'c2', estado: 'en_curso', prioridad: 'alta', inicio: isoD(d(-12)), entrega: isoD(d(9)), progreso: 55, descripcion: 'Pieza de 2 minutos sobre la labor de la asociación, con entrevistas y material de archivo.' },
      { id: 2, nombre: 'Kit de piezas para redes — enero', cliente: 'Zipa Lo Tiene', linea: 'Diseño', responsable_id: 'c3', estado: 'en_revision', prioridad: 'media', inicio: isoD(d(-8)), entrega: isoD(d(2)), progreso: 90, descripcion: '12 piezas para Instagram y 4 historias.' },
      { id: 3, nombre: 'Cierre administrativo Premios Bravo', cliente: 'ACA', linea: 'Soporte administrativo', responsable_id: 'c1', estado: 'en_curso', prioridad: 'alta', inicio: isoD(d(-20)), entrega: isoD(d(-1)), progreso: 40, descripcion: 'Legalización de convenios y relación de gastos.' },
      { id: 4, nombre: 'Reel de marca KUNA 2027', cliente: 'KUNA', linea: 'Producción audiovisual', responsable_id: 'c2', estado: 'por_iniciar', prioridad: 'media', inicio: isoD(d(5)), entrega: isoD(d(30)), progreso: 0, descripcion: 'Reel con lo mejor del año para el sitio web.' },
      { id: 5, nombre: 'Manual de marca KUNA', cliente: 'KUNA', linea: 'Diseño', responsable_id: 'c3', estado: 'entregado', prioridad: 'baja', inicio: isoD(d(-60)), entrega: isoD(d(-30)), progreso: 100, descripcion: 'Identidad, paleta, tipografías y aplicaciones.' }
    ];
    const entregables = [
      { id: 11, persona_id: 'c1', proyecto_id: 3, cliente: 'ACA', titulo: 'Programación de pagos semanal', vence: isoD(d(-3)) },
      { id: 12, persona_id: 'c1', proyecto_id: 3, cliente: 'ACA', titulo: 'Conciliación bancaria del mes anterior', vence: isoD(d(-1)) },
      { id: 13, persona_id: 'c1', proyecto_id: null, cliente: 'ACA', titulo: 'Acta de Junta Directiva', vence: isoD(d(2)) },
      { id: 14, persona_id: 'c2', proyecto_id: 1, cliente: 'ACA', titulo: 'Primer corte de edición', vence: isoD(d(3)) },
      { id: 15, persona_id: 'c3', proyecto_id: 2, cliente: 'Zipa Lo Tiene', titulo: 'Piezas finales en alta', vence: isoD(d(2)) }
    ];
    const evidencias = [
      { id: 21, persona_id: 'c1', entregable_id: 11, cliente: 'ACA', descripcion: 'Programación de pagos de la semana', horas: 2, enlace: 'https://drive.google.com/', archivo_path: null, nota: '', estado: 'aprobada', comentario: null, creado: d(-4, 11).toISOString() },
      { id: 22, persona_id: 'c1', entregable_id: 12, cliente: 'ACA', descripcion: 'Conciliación bancaria', horas: 3, enlace: 'https://drive.google.com/', archivo_path: null, nota: 'Queda una partida por identificar', estado: 'pendiente', comentario: null, creado: d(-1, 10).toISOString() },
      { id: 23, persona_id: 'c3', entregable_id: 15, cliente: 'Zipa Lo Tiene', descripcion: 'Piezas 1 a 8 para revisión', horas: 4, enlace: 'https://drive.google.com/', archivo_path: null, nota: '', estado: 'pendiente', comentario: null, creado: d(-1, 15).toISOString() }
    ];
    const jornadas = [];
    [['c1', 8, 12], ['c2', 14, 18], ['c3', 9, 13]].forEach(([p, a, b]) => [-4, -3, -2, -1].forEach((k) => jornadas.push({ id: ++num, persona_id: p, inicio: d(k, a).toISOString(), fin: d(k, b).toISOString() })));
    const seguimientos = [
      { id: 31, proyecto_id: 1, autor_id: 'g1', tipo: 'nota', texto: 'Arrancamos: entrevistas confirmadas para el martes.', creado: d(-10, 10).toISOString() },
      { id: 32, proyecto_id: 1, autor_id: 'c2', tipo: 'avance', texto: 'Material grabado y organizado. Empiezo armado del primer corte.', creado: d(-2, 17).toISOString() },
      { id: 33, proyecto_id: 2, autor_id: 'c3', tipo: 'avance', texto: 'Subí las 8 primeras piezas para revisión.', creado: d(-1, 15).toISOString() },
      { id: 34, proyecto_id: 3, autor_id: 'g1', tipo: 'alerta', texto: 'Canal Trece pidió ajustes a la relación de pagos a terceros.', creado: d(-2, 9).toISOString() }
    ];
    return { perfiles, proyectos, entregables, evidencias, jornadas, seguimientos, evaluaciones: [], sesion: null };
  }
  const leer = () => { try { return JSON.parse(localStorage.getItem(KEY)) || semilla(); } catch (e) { return semilla(); } };
  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  let S = leer(); guardar();
  const limpio = (p) => { const { clave, ...r } = p; return r; };
  const enRango = (f, desde, hasta) => (!desde || new Date(f) >= desde) && (!hasta || new Date(f) < hasta);
  const yo = () => S.sesion;

  DB.login = async (email, clave) => {
    const p = S.perfiles.find((x) => x.email.toLowerCase() === email.trim().toLowerCase() && x.clave === clave);
    if (!p) throw new Error('Usuario o clave incorrectos.');
    if (!p.activo) throw new Error('Tu usuario está desactivado. Habla con la gerencia.');
    S.sesion = p.id; guardar(); return limpio(p);
  };
  DB.salir = async () => { S.sesion = null; guardar(); };
  DB.sesion = async () => { const p = S.perfiles.find((x) => x.id === S.sesion); return p ? limpio(p) : null; };
  DB.perfiles = async () => S.perfiles.map(limpio);
  DB.actualizarPerfil = async (id, c) => { Object.assign(S.perfiles.find((x) => x.id === id), c); guardar(); };
  DB.jornadaAbierta = async (pid) => S.jornadas.find((j) => j.persona_id === pid && !j.fin) || null;
  DB.iniciarJornada = async (pid) => { const j = { id: ++num, persona_id: pid, inicio: new Date().toISOString(), fin: null }; S.jornadas.push(j); guardar(); return j; };
  DB.cerrarJornada = async (id) => { S.jornadas.find((j) => j.id === id).fin = new Date().toISOString(); guardar(); };
  DB.jornadas = async (pid, desde, hasta) => S.jornadas.filter((j) => (!pid || j.persona_id === pid) && enRango(j.inicio, desde, hasta));
  DB.entregables = async ({ pid, desde, hasta, proyecto } = {}) => S.entregables.filter((e) => (!pid || e.persona_id === pid) && (!proyecto || e.proyecto_id === proyecto) && enRango(e.vence + 'T12:00:00', desde, hasta)).sort((a, b) => a.vence.localeCompare(b.vence));
  DB.crearEntregable = async (o) => { S.entregables.push({ id: ++num, ...o }); guardar(); };
  DB.evidencias = async ({ pid, estado, desde, hasta } = {}) => S.evidencias.filter((e) => (!pid || e.persona_id === pid) && (!estado || e.estado === estado) && enRango(e.creado, desde, hasta)).sort((a, b) => b.creado.localeCompare(a.creado));
  DB.crearEvidencia = async (o, archivo) => { S.evidencias.push({ id: ++num, estado: 'pendiente', comentario: null, creado: new Date().toISOString(), ...o, archivo_path: archivo ? 'demo/' + archivo.name : null }); guardar(); };
  DB.revisarEvidencia = async (id, estado, comentario) => { Object.assign(S.evidencias.find((e) => e.id === id), { estado, comentario: comentario || null, revisado: new Date().toISOString() }); guardar(); };
  DB.urlArchivo = async () => null;
  DB.evaluacion = async (pid, mes) => S.evaluaciones.find((e) => e.persona_id === pid && e.mes === mes) || null;
  DB.evaluaciones = async (mes) => S.evaluaciones.filter((e) => e.mes === mes);
  DB.guardarEvaluacion = async (o) => { S.evaluaciones = S.evaluaciones.filter((e) => !(e.persona_id === o.persona_id && e.mes === o.mes)); S.evaluaciones.push(o); guardar(); };
  DB.proyectos = async () => {
    const p = S.perfiles.find((x) => x.id === yo());
    const todos = [...S.proyectos].sort((a, b) => (a.entrega || '9').localeCompare(b.entrega || '9'));
    if (p && p.rol === 'gerencia') return todos;
    return todos.filter((x) => x.responsable_id === yo() || S.entregables.some((e) => e.proyecto_id === x.id && e.persona_id === yo()));
  };
  DB.crearProyecto = async (o) => { const p = { id: ++num, progreso: 0, estado: 'por_iniciar', prioridad: 'media', ...o, creado: new Date().toISOString() }; S.proyectos.push(p); guardar(); return p; };
  DB.actualizarProyecto = async (id, c) => {
    const p = S.proyectos.find((x) => x.id === id), yoP = S.perfiles.find((x) => x.id === yo());
    if (yoP.rol !== 'gerencia') { c = { estado: c.estado, progreso: c.progreso }; if (c.estado === 'entregado') c.estado = 'en_revision'; Object.keys(c).forEach((k) => c[k] === undefined && delete c[k]); }
    Object.assign(p, c); guardar();
  };
  DB.seguimientos = async (proyecto, limite = 60) => S.seguimientos.filter((s) => !proyecto || s.proyecto_id === proyecto).sort((a, b) => b.creado.localeCompare(a.creado)).slice(0, limite);
  DB.crearSeguimiento = async (o) => { S.seguimientos.push({ id: ++num, autor_id: yo(), creado: new Date().toISOString(), tipo: 'nota', ...o }); guardar(); };
  DB.crearPersona = async ({ email, nombre, cargo, clave }) => {
    if (S.perfiles.some((p) => p.email === email)) throw new Error('Ya existe una persona con ese correo.');
    S.perfiles.push({ id: uid(), email, clave, nombre, cargo, rol: 'colaborador', meta_horas_semana: 21, honorario_fijo: 880000, variable_max: 420000, franja: '', activo: true }); guardar();
  };
  DB.reiniciarDemo = () => { localStorage.removeItem(KEY); location.reload(); };
  window.KUNA_DB = DB;
})();

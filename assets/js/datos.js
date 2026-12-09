// KUNA Equipo — capa de datos: Supabase (real) o demo (navegador)
(function () {
  const cfg = window.KUNA_CONFIG;
  const real = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);
  const DB = { modo: real ? 'supabase' : 'demo' };
  const isoD = (d) => window.KUNA_CALC.iso(d);

  // ------------------------------------------------------- SUPABASE
  if (real) {
    const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
    let cache = null;

    DB.login = async (email, clave) => {
      ok(await sb.auth.signInWithPassword({ email, password: clave }));
      cache = null; return DB.sesion();
    };
    DB.salir = async () => { await sb.auth.signOut(); cache = null; };
    DB.sesion = async () => {
      if (cache) return cache;
      const { data } = await sb.auth.getUser();
      if (!data.user) return null;
      const p = ok(await sb.from('perfiles').select('*').eq('id', data.user.id).single());
      if (!p.activo) { await sb.auth.signOut(); throw new Error('Tu usuario está desactivado. Habla con la gerencia.'); }
      return (cache = p);
    };
    DB.perfiles = async () => ok(await sb.from('perfiles').select('*').order('nombre'));
    DB.actualizarPerfil = async (id, campos) => ok(await sb.from('perfiles').update(campos).eq('id', id));
    DB.jornadaAbierta = async (pid) => ok(await sb.from('jornadas').select('*').eq('persona_id', pid).is('fin', null).order('inicio', { ascending: false }).limit(1))[0] || null;
    DB.iniciarJornada = async (pid) => ok(await sb.from('jornadas').insert({ persona_id: pid }).select().single());
    DB.cerrarJornada = async (id) => ok(await sb.from('jornadas').update({ fin: new Date().toISOString() }).eq('id', id));
    DB.jornadas = async (pid, desde, hasta) => {
      let q = sb.from('jornadas').select('*').gte('inicio', desde.toISOString()).lt('inicio', hasta.toISOString()).order('inicio');
      if (pid) q = q.eq('persona_id', pid);
      return ok(await q);
    };
    DB.entregables = async (pid, desde, hasta) => {
      let q = sb.from('entregables').select('*').gte('vence', isoD(desde)).lt('vence', isoD(hasta)).order('vence');
      if (pid) q = q.eq('persona_id', pid);
      return ok(await q);
    };
    DB.crearEntregable = async (o) => ok(await sb.from('entregables').insert(o));
    DB.evidencias = async ({ pid, estado, desde, hasta }) => {
      let q = sb.from('evidencias').select('*').order('creado', { ascending: false });
      if (pid) q = q.eq('persona_id', pid);
      if (estado) q = q.eq('estado', estado);
      if (desde) q = q.gte('creado', desde.toISOString());
      if (hasta) q = q.lt('creado', hasta.toISOString());
      return ok(await q);
    };
    DB.crearEvidencia = async (o, archivo) => {
      if (archivo) {
        const path = `${o.persona_id}/${Date.now()}-${archivo.name.replace(/[^\w.\-]/g, '_')}`;
        ok(await sb.storage.from('evidencias').upload(path, archivo));
        o.archivo_path = path;
      }
      return ok(await sb.from('evidencias').insert(o));
    };
    DB.revisarEvidencia = async (id, estado, comentario) =>
      ok(await sb.from('evidencias').update({ estado, comentario: comentario || null, revisado: new Date().toISOString() }).eq('id', id));
    DB.urlArchivo = async (path) => {
      const { data } = await sb.storage.from('evidencias').createSignedUrl(path, 600);
      return data ? data.signedUrl : null;
    };
    DB.evaluacion = async (pid, mes) => ok(await sb.from('evaluaciones').select('*').eq('persona_id', pid).eq('mes', mes)).at(0) || null;
    DB.evaluaciones = async (mes) => ok(await sb.from('evaluaciones').select('*').eq('mes', mes));
    DB.guardarEvaluacion = async (o) => ok(await sb.from('evaluaciones').upsert(o));
    DB.crearPersona = null; // en modo real se crea en Supabase > Authentication
    window.KUNA_DB = DB;
    return;
  }

  // ------------------------------------------------------- DEMO
  const KEY = 'kuna_demo_v1';
  const uid = () => Math.random().toString(36).slice(2, 10);
  let num = Date.now();
  function semilla() {
    const hoy = new Date();
    const d = (dias, h = 9) => { const x = new Date(hoy); x.setDate(x.getDate() + dias); x.setHours(h, 0, 0, 0); return x; };
    const g = { id: 'g1', email: 'gerencia@demo.kuna', clave: 'kuna2027', nombre: 'Alejandro Melo', cargo: 'Fundador y director general', rol: 'gerencia', meta_horas_semana: 0, honorario_fijo: 0, variable_max: 0, franja: '', activo: true };
    const c = { id: 'c1', email: 'demo@demo.kuna', clave: 'kuna2027', nombre: 'Colaborador(a) de prueba', cargo: 'Auxiliar Administrativo(a) y Contable', rol: 'colaborador', meta_horas_semana: 21, honorario_fijo: 880000, variable_max: 420000, franja: 'L–V 8:00 a.m. – 12:00 m. · Mar 6:00 – 8:00 p.m. Junta', activo: true };
    const ents = [
      { id: 1, persona_id: 'c1', cliente: 'ACA', titulo: 'Programación de pagos semanal', vence: isoD(d(-3)) },
      { id: 2, persona_id: 'c1', cliente: 'ACA', titulo: 'Conciliación bancaria del mes anterior', vence: isoD(d(-1)) },
      { id: 3, persona_id: 'c1', cliente: 'ACA', titulo: 'Acta de Junta Directiva', vence: isoD(d(2)) },
      { id: 4, persona_id: 'c1', cliente: 'Zipa Lo Tiene', titulo: 'Cuentas de cobro del mes', vence: isoD(d(4)) }
    ];
    const evs = [
      { id: 11, persona_id: 'c1', entregable_id: 1, cliente: 'ACA', descripcion: 'Programación de pagos de la semana', horas: 2, enlace: 'https://drive.google.com/', archivo_path: null, nota: '', estado: 'aprobada', comentario: null, creado: d(-4, 11).toISOString() },
      { id: 12, persona_id: 'c1', entregable_id: 2, cliente: 'ACA', descripcion: 'Conciliación bancaria', horas: 3, enlace: 'https://drive.google.com/', archivo_path: null, nota: 'Queda una partida por identificar', estado: 'pendiente', comentario: null, creado: d(-1, 10).toISOString() }
    ];
    const jor = [-4, -3, -2, -1].map((k, i) => ({ id: 100 + i, persona_id: 'c1', inicio: d(k, 8).toISOString(), fin: d(k, 12).toISOString() }));
    return { perfiles: [g, c], entregables: ents, evidencias: evs, jornadas: jor, evaluaciones: [], sesion: null };
  }
  const leer = () => { try { return JSON.parse(localStorage.getItem(KEY)) || semilla(); } catch (e) { return semilla(); } };
  const guardar = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  let S = leer(); guardar(S);
  const limpio = (p) => { const { clave, ...r } = p; return r; };
  const enRango = (f, desde, hasta) => (!desde || new Date(f) >= desde) && (!hasta || new Date(f) < hasta);

  DB.login = async (email, clave) => {
    const p = S.perfiles.find((x) => x.email.toLowerCase() === email.trim().toLowerCase() && x.clave === clave);
    if (!p) throw new Error('Usuario o clave incorrectos.');
    if (!p.activo) throw new Error('Tu usuario está desactivado. Habla con la gerencia.');
    S.sesion = p.id; guardar(S); return limpio(p);
  };
  DB.salir = async () => { S.sesion = null; guardar(S); };
  DB.sesion = async () => { const p = S.perfiles.find((x) => x.id === S.sesion); return p ? limpio(p) : null; };
  DB.perfiles = async () => S.perfiles.map(limpio);
  DB.actualizarPerfil = async (id, c) => { Object.assign(S.perfiles.find((x) => x.id === id), c); guardar(S); };
  DB.jornadaAbierta = async (pid) => S.jornadas.find((j) => j.persona_id === pid && !j.fin) || null;
  DB.iniciarJornada = async (pid) => { const j = { id: ++num, persona_id: pid, inicio: new Date().toISOString(), fin: null }; S.jornadas.push(j); guardar(S); return j; };
  DB.cerrarJornada = async (id) => { S.jornadas.find((j) => j.id === id).fin = new Date().toISOString(); guardar(S); };
  DB.jornadas = async (pid, desde, hasta) => S.jornadas.filter((j) => (!pid || j.persona_id === pid) && enRango(j.inicio, desde, hasta));
  DB.entregables = async (pid, desde, hasta) => S.entregables.filter((e) => (!pid || e.persona_id === pid) && enRango(e.vence + 'T12:00:00', desde, hasta)).sort((a, b) => a.vence.localeCompare(b.vence));
  DB.crearEntregable = async (o) => { S.entregables.push({ id: ++num, ...o }); guardar(S); };
  DB.evidencias = async ({ pid, estado, desde, hasta }) => S.evidencias.filter((e) => (!pid || e.persona_id === pid) && (!estado || e.estado === estado) && enRango(e.creado, desde, hasta)).sort((a, b) => b.creado.localeCompare(a.creado));
  DB.crearEvidencia = async (o, archivo) => {
    S.evidencias.push({ id: ++num, estado: 'pendiente', comentario: null, creado: new Date().toISOString(), ...o, archivo_path: archivo ? 'demo/' + archivo.name : null });
    guardar(S);
  };
  DB.revisarEvidencia = async (id, estado, comentario) => { Object.assign(S.evidencias.find((e) => e.id === id), { estado, comentario: comentario || null, revisado: new Date().toISOString() }); guardar(S); };
  DB.urlArchivo = async () => null;
  DB.evaluacion = async (pid, mes) => S.evaluaciones.find((e) => e.persona_id === pid && e.mes === mes) || null;
  DB.evaluaciones = async (mes) => S.evaluaciones.filter((e) => e.mes === mes);
  DB.guardarEvaluacion = async (o) => { S.evaluaciones = S.evaluaciones.filter((e) => !(e.persona_id === o.persona_id && e.mes === o.mes)); S.evaluaciones.push(o); guardar(S); };
  DB.crearPersona = async ({ email, nombre, cargo, clave }) => {
    if (S.perfiles.some((p) => p.email === email)) throw new Error('Ya existe una persona con ese correo.');
    S.perfiles.push({ id: uid(), email, clave, nombre, cargo, rol: 'colaborador', meta_horas_semana: 21, honorario_fijo: 880000, variable_max: 420000, franja: '', activo: true });
    guardar(S);
  };
  DB.reiniciarDemo = () => { localStorage.removeItem(KEY); location.reload(); };
  window.KUNA_DB = DB;
})();

// KUNA Equipo — utilidades comunes de la intranet
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fecha = (f) => f ? new Date(f.length === 10 ? f + 'T12:00:00' : f).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }) : '—';
  const fechaLarga = (f) => new Date(f.length === 10 ? f + 'T12:00:00' : f).toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' });
  const hora = (f) => new Date(f).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
  const h1 = (n) => (+n).toFixed(1).replace('.', ',') + ' h';
  const iniciales = (n) => String(n || '?').split(/\s+/).filter((w) => /^[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  const colores = ['#23535F', '#B08950', '#2C6878', '#8A6A3B', '#4D6B73', '#6E5127'];
  const colorDe = (id) => colores[[...String(id)].reduce((s, c) => s + c.charCodeAt(0), 0) % colores.length];
  const avatar = (p, size = 36) => `<span class="av" style="width:${size}px;height:${size}px;background:${colorDe(p ? p.id : 'x')};font-size:${Math.round(size * .38)}px" title="${esc(p ? p.nombre : 'Sin asignar')}">${p ? esc(iniciales(p.nombre)) : '—'}</span>`;
  const hace = (f) => {
    const m = Math.round((Date.now() - new Date(f)) / 60000);
    if (m < 1) return 'ahora'; if (m < 60) return `hace ${m} min`; const h = Math.round(m / 60);
    if (h < 24) return `hace ${h} h`; const d = Math.round(h / 24); return d === 1 ? 'ayer' : `hace ${d} días`;
  };
  const ESTADOS = { por_iniciar: 'Por iniciar', en_curso: 'En curso', en_revision: 'En revisión', entregado: 'Entregado', pausado: 'Pausado' };
  const PRIORIDAD = { alta: 'Alta', media: 'Media', baja: 'Baja' };
  const LINEAS = ['Producción audiovisual', 'Diseño', 'Marketing digital', 'IA y automatización', 'Desarrollo web', 'Soporte administrativo'];
  const diasA = (f) => Math.ceil((new Date(f + 'T23:59:59') - new Date()) / 864e5);
  function venceChip(p) {
    if (!p.entrega) return '';
    if (p.estado === 'entregado') return `<span class="chip chip-ok">Entregado</span>`;
    const d = diasA(p.entrega);
    if (d < 0) return `<span class="chip chip-bad">Atrasado ${-d} d</span>`;
    if (d <= 3) return `<span class="chip chip-warn">${d === 0 ? 'Vence hoy' : 'Vence en ' + d + ' d'}</span>`;
    return `<span class="chip">${fecha(p.entrega)}</span>`;
  }
  const chip = (clave, texto) => `<span class="chip chip-${clave}">${esc(texto)}</span>`;
  const ICON = {
    inicio: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    proyectos: '<rect x="3" y="4" width="7" height="16" rx="2"/><rect x="14" y="4" width="7" height="10" rx="2"/>',
    evidencia: '<path d="M12 5v14M5 12h14"/>',
    dinero: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .9-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.3 0-2.4-.5-3-1.5M12 6v2M12 16v2"/>',
    equipo: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16 14.6c2.7.2 4.6 2 5.3 5.4"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
    salir: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l4-4-4-4M14 12H4"/>',
    ajustes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    mas: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    resumen: '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>'
  };
  const icon = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ''}</svg>`;

  // Anillo de progreso
  function anillo(pct, size = 120, grosor = 10, color = 'var(--k-dorado)', texto = '') {
    const r = (size - grosor) / 2, c = 2 * Math.PI * r, o = c * (1 - Math.max(0, Math.min(1, pct)));
    return `<svg class="anillo" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${Math.round(pct * 100)} por ciento">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".14" stroke-width="${grosor}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${grosor}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${o}" transform="rotate(-90 ${size / 2} ${size / 2})" style="transition:stroke-dashoffset 1s cubic-bezier(.2,.7,.2,1)"/>
      ${texto ? `<text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" font-weight="800" font-size="${size * .24}" fill="currentColor">${texto}</text>` : ''}</svg>`;
  }

  function barrasPuntaje(p) {
    return p.items.map((i) => {
      const pct = Math.round(i.pts / i.max * 100);
      const c = pct >= 90 ? 'var(--k-ok)' : pct >= 70 ? 'var(--k-dorado)' : 'var(--k-bad-ink)';
      return `<div class="kpi"><div class="kpi-h"><span>${esc(i.nombre)}</span><b>${String(i.pts).replace('.', ',')}<small>/${i.max}</small></b></div>
        <div class="bar"><div style="width:${pct}%;background:${c}"></div></div><small>${esc(i.nota)}</small></div>`;
    }).join('');
  }

  async function exigirSesion(rol) {
    let p = null;
    try { p = await KUNA_DB.sesion(); } catch (e) { /* sin sesión */ }
    if (!p) { location.replace('./'); return null; }
    if (rol && p.rol !== rol) { location.replace(p.rol === 'gerencia' ? 'gerencia.html' : 'colaborador.html'); return null; }
    document.querySelectorAll('[data-nombre]').forEach((n) => (n.textContent = p.nombre));
    document.querySelectorAll('[data-primer-nombre]').forEach((n) => (n.textContent = p.nombre.split(' ')[0]));
    document.querySelectorAll('[data-avatar]').forEach((n) => (n.innerHTML = avatar(p, +n.dataset.avatar || 36)));
    document.querySelectorAll('[data-salir]').forEach((b) => b.addEventListener('click', async () => { await KUNA_DB.salir(); location.replace('./'); }));
    if (KUNA_DB.modo === 'demo') {
      const a = document.createElement('div'); a.className = 'demo-bar';
      a.innerHTML = '<span>Modo demo: datos de prueba guardados solo en este navegador.</span> <button type="button">Reiniciar</button>';
      a.querySelector('button').onclick = () => KUNA_DB.reiniciarDemo();
      document.body.prepend(a);
    }
    return p;
  }

  // Navegación por vistas (#hash)
  function rutas(defecto, alCambiar) {
    const ir = () => {
      const v = (location.hash || '#' + defecto).slice(1);
      const vista = document.getElementById('v-' + v) ? v : defecto;
      document.querySelectorAll('.vista').forEach((s) => s.classList.toggle('activa', s.id === 'v-' + vista));
      document.querySelectorAll('[data-ir]').forEach((a) => a.classList.toggle('activo', a.dataset.ir === vista));
      window.scrollTo({ top: 0 });
      alCambiar && alCambiar(vista);
    };
    addEventListener('hashchange', ir); ir();
  }

  // Hoja / panel deslizable
  function hoja(html, { ancho = false } = {}) {
    cerrarHoja();
    const h = document.createElement('div'); h.className = 'hoja-cont'; h.id = 'hoja';
    h.innerHTML = `<div class="hoja-fondo" data-cerrar-hoja></div><div class="hoja ${ancho ? 'ancha' : ''}" role="dialog" aria-modal="true"><span class="hoja-asa" aria-hidden="true"></span><button type="button" class="hoja-x" data-cerrar-hoja aria-label="Cerrar">${icon('x', 20)}</button><div class="hoja-in">${html}</div></div>`;
    document.body.append(h); document.body.classList.add('con-hoja');
    h.addEventListener('click', (e) => { if (e.target.closest('[data-cerrar-hoja]')) cerrarHoja(); });
    requestAnimationFrame(() => h.classList.add('abierta'));
    const f = h.querySelector('input,select,textarea'); if (f && matchMedia('(pointer:fine)').matches) setTimeout(() => f.focus(), 250);
    return h.querySelector('.hoja-in');
  }
  function cerrarHoja() { const h = document.getElementById('hoja'); if (h) { h.remove(); document.body.classList.remove('con-hoja'); } }
  addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarHoja(); });

  function aviso(txt, tipo = 'ok') {
    let t = document.getElementById('aviso');
    if (!t) { t = document.createElement('div'); t.id = 'aviso'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.className = 'aviso ' + tipo; t.innerHTML = (tipo === 'ok' ? icon('check', 18) : '') + `<span>${esc(txt)}</span>`; t.hidden = false;
    t.classList.remove('sale'); void t.offsetWidth; t.classList.add('entra');
    clearTimeout(t._t); t._t = setTimeout(() => t.classList.add('sale'), 3000);
  }

  function seguimientoHTML(s, perfiles) {
    const a = perfiles.find((p) => p.id === s.autor_id);
    const tipos = { nota: 'Nota', avance: 'Avance', alerta: 'Alerta', cambio: 'Cambio' };
    return `<li class="seg seg-${s.tipo}">${avatar(a, 30)}<div><p class="seg-h"><b>${esc(a ? a.nombre : '—')}</b> <span class="chip chip-${s.tipo}">${tipos[s.tipo]}</span> <small>${hace(s.creado)}</small></p><p>${esc(s.texto)}</p></div></li>`;
  }

  window.KUNA_UI = { esc, fecha, fechaLarga, hora, h1, iniciales, avatar, hace, ESTADOS, PRIORIDAD, LINEAS, diasA, venceChip, chip, icon, anillo, barrasPuntaje, exigirSesion, rutas, hoja, cerrarHoja, aviso, seguimientoHTML };
})();

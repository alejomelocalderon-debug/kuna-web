// KUNA Equipo — utilidades comunes de la intranet
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fecha = (f) => new Date(f.length === 10 ? f + 'T12:00:00' : f).toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' });
  const hora = (f) => new Date(f).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
  const h1 = (n) => (+n).toFixed(1).replace('.', ',') + ' h';

  async function exigirSesion(rol) {
    let p = null;
    try { p = await KUNA_DB.sesion(); } catch (e) { /* sin sesión */ }
    if (!p) { location.replace('./'); return null; }
    if (rol && p.rol !== rol) { location.replace(p.rol === 'gerencia' ? 'gerencia.html' : 'colaborador.html'); return null; }
    document.querySelectorAll('[data-nombre]').forEach((n) => (n.textContent = p.nombre));
    document.querySelectorAll('[data-salir]').forEach((b) => b.addEventListener('click', async () => { await KUNA_DB.salir(); location.replace('./'); }));
    if (KUNA_DB.modo === 'demo') {
      const a = document.createElement('div');
      a.className = 'demo-bar';
      a.innerHTML = 'Modo demo: los datos son de prueba y se guardan solo en este navegador. <button type="button">Reiniciar demo</button>';
      a.querySelector('button').onclick = () => KUNA_DB.reiniciarDemo();
      document.body.prepend(a);
    }
    return p;
  }

  function aviso(txt, tipo = 'ok') {
    let t = document.getElementById('aviso');
    if (!t) { t = document.createElement('div'); t.id = 'aviso'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.className = 'aviso ' + tipo; t.textContent = txt; t.hidden = false;
    clearTimeout(t._t); t._t = setTimeout(() => (t.hidden = true), 3500);
  }

  const chip = (clave, texto) => `<span class="chip chip-${clave}">${esc(texto)}</span>`;

  function barrasPuntaje(p) {
    return p.items.map((i) => {
      const pct = Math.round(i.pts / i.max * 100);
      const c = pct >= 90 ? 'var(--k-ok)' : pct >= 70 ? 'var(--k-accent)' : 'var(--k-bad-ink)';
      return `<div class="kpi"><div class="kpi-h"><span>${esc(i.nombre)}</span><span>${String(i.pts).replace('.', ',')} / ${i.max}</span></div>
        <div class="bar"><div style="width:${pct}%;background:${c}"></div></div><small>${esc(i.nota)}</small></div>`;
    }).join('');
  }

  window.KUNA_UI = { esc, fecha, hora, h1, exigirSesion, aviso, chip, barrasPuntaje };
})();

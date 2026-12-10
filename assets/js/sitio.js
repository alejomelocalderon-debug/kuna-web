// KUNA — interacciones del sitio público
(function () {
  // Pega aquí el enlace de YouTube o Vimeo del reel cuando lo tengas (ej. https://www.youtube.com/embed/XXXX)
  const REEL_URL = '';
  const WHATSAPP = '573222658287';

  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fino = matchMedia('(pointer: fine)').matches;
  $('#anio').textContent = new Date().getFullYear();

  // Precarga
  const num = $('.preload-num'); let n = 0;
  const finPrecarga = () => { document.body.classList.remove('cargando'); setTimeout(() => $('.hero').classList.add('listo'), 250); };
  if (reducido) { n = 100; finPrecarga(); }
  else {
    const t = setInterval(() => { n = Math.min(100, n + Math.ceil(Math.random() * 14)); num.textContent = String(n).padStart(2, '0'); if (n >= 100) { clearInterval(t); setTimeout(finPrecarga, 200); } }, 60);
    setTimeout(() => { if (document.body.classList.contains('cargando')) finPrecarga(); }, 3000);
  }

  // Palabra que rota
  const palabras = ['marcas.', 'historias.', 'audiencias.', 'emociones.', 'el futuro.'];
  const rota = $('.rota'); let ip = 0;
  if (!reducido) setInterval(() => { ip = (ip + 1) % palabras.length; rota.innerHTML = `<span>${palabras[ip]}</span>`; }, 2400);

  // Timecode del visor
  const tc = $('#timecode'), t0 = performance.now();
  const pad = (x) => String(x).padStart(2, '0');
  (function reloj() {
    const s = (performance.now() - t0) / 1000;
    tc.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(Math.floor(s) % 60)}:${pad(Math.floor(s * 24) % 24)}`;
    requestAnimationFrame(reloj);
  })();

  // Cursor, foco del visor y botones magnéticos
  const cur = $('.cursor'), lab = $('.cursor-label'), foco = $('.foco');
  let mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my;
  addEventListener('mousemove', (e) => {
    mx = e.clientX; my = e.clientY;
    if (foco) foco.style.transform = `translate(${(mx / innerWidth - .5) * 60}px, ${(my / innerHeight - .5) * 40}px)`;
  }, { passive: true });
  if (fino && !reducido) {
    (function sigue() { cx += (mx - cx) * .2; cy += (my - cy) * .2; cur.style.transform = `translate(${cx}px, ${cy}px)`; requestAnimationFrame(sigue); })();
    document.addEventListener('mouseover', (e) => {
      const t = e.target.closest('[data-cursor]');
      if (t) { lab.textContent = t.dataset.cursor; cur.classList.add('grande'); }
      else if (!e.target.closest('a,button')) cur.classList.remove('grande');
    });
    document.addEventListener('mouseout', (e) => { if (e.target.closest('[data-cursor]') && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-cursor]'))) cur.classList.remove('grande'); });
    $$('.magnet').forEach((b) => {
      b.addEventListener('mousemove', (e) => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px)`; });
      b.addEventListener('mouseleave', () => (b.style.transform = ''));
    });
    $$('.tilt').forEach((c) => {
      c.addEventListener('mousemove', (e) => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = `perspective(1000px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`; });
      c.addEventListener('mouseleave', () => (c.style.transform = ''));
    });
  }

  // Revelados al hacer scroll y contadores
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add('visto'); io.unobserve(en.target);
    $$('[data-cuenta]', en.target).forEach((el) => {
      const fin = +el.dataset.cuenta, t1 = performance.now();
      (function sube(t) { const p = Math.min(1, (t - t1) / 1400); el.textContent = Math.round(fin * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(sube); })(t1);
    });
  }), { threshold: .15, rootMargin: '0px 0px -8% 0px' });
  $$('.reveal, .reel-frame, .fundador').forEach((el) => io.observe(el));

  // Encabezado, barra de progreso, sección activa y línea de tiempo
  const top = $('#top'), barra = $('.barra-progreso'), proc = $('#proceso'), ph = $('.playhead'), tcp = $('#tc-proceso'), pasos = $$('.paso'), tl = $('.timeline');
  const secciones = $$('main section[id]'), enlaces = $$('.nav a[href^="#"]');
  let ultimo = 0;
  function alScroll() {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    barra.style.transform = `scaleX(${h ? y / h : 0})`;
    top.classList.toggle('solido', y > 40);
    top.classList.toggle('oculto', y > ultimo && y > 400 && !$('#nav').classList.contains('abierto'));
    ultimo = y;
    let act = '';
    secciones.forEach((s) => { if (s.getBoundingClientRect().top < innerHeight * .4) act = s.id; });
    enlaces.forEach((a) => a.classList.toggle('activo', a.getAttribute('href') === '#' + act));
    if (proc && tl && innerWidth > 980) {
      const r = proc.getBoundingClientRect(), total = proc.offsetHeight - innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / total));
      ph.style.transform = `translateX(${p * (tl.clientWidth - 26)}px)`;
      const seg = p * 154; tcp.textContent = `00:${pad(Math.floor(seg / 60))}:${pad(Math.floor(seg) % 60)}`;
      const k = Math.min(4, Math.floor(p * 5));
      pasos.forEach((el, i) => el.classList.toggle('on', i <= k));
    }
  }
  addEventListener('scroll', alScroll, { passive: true }); alScroll();

  // Menú móvil
  const mb = $('.menu-btn'), nav = $('#nav');
  mb.addEventListener('click', () => { const o = nav.classList.toggle('abierto'); mb.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; });
  $$('a', nav).forEach((a) => a.addEventListener('click', () => { nav.classList.remove('abierto'); mb.setAttribute('aria-expanded', false); document.body.style.overflow = ''; }));

  // Modal
  const modal = $('#modal');
  function abrir({ cat, titulo, texto, media }) {
    $('#modal-cat').textContent = cat; $('#modal-t').textContent = titulo; $('#modal-d').textContent = texto;
    $('#modal-media').innerHTML = media; modal.hidden = false; document.body.style.overflow = 'hidden';
    $('.modal-x', modal).focus();
  }
  function cerrar() { modal.hidden = true; $('#modal-media').innerHTML = ''; document.body.style.overflow = ''; }
  modal.addEventListener('click', (e) => { if (e.target.closest('[data-cerrar]')) cerrar(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) cerrar(); });

  // Reel
  const wa = (t) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
  $('.reel-frame').addEventListener('click', () => {
    if (REEL_URL) abrir({ cat: 'Reel', titulo: 'KUNA — Create the Future', texto: 'Producción audiovisual y diseño.', media: `<iframe class="solo" src="${REEL_URL}" title="Reel de KUNA" allow="autoplay; fullscreen" allowfullscreen style="width:100%;aspect-ratio:16/9;border:0;grid-column:span 2"></iframe>` });
    else abrir({ cat: 'Reel 2027', titulo: 'Te mostramos el reel completo', texto: 'Escríbenos y te compartimos nuestro reel y casos según el tipo de proyecto que tienes en mente.', media: ['tableta', 'taza', 'reloj', 'buzo'].map((f) => `<img src="assets/img/portafolio/${f}.jpg" alt="">`).join('') });
    const a = $('.modal-txt .btn'); a.href = REEL_URL ? '#cotiza' : wa('Hola KUNA, quiero ver su reel.'); a.target = REEL_URL ? '' : '_blank';
    $('span', a).textContent = REEL_URL ? 'Quiero algo así' : 'Pedir el reel por WhatsApp';
  });

  // Portafolio
  const obras = {
    kuna: { cat: 'Diseño · Identidad visual', titulo: 'KUNA — Create the Future', texto: 'Construcción de la identidad de marca de KUNA: logosímbolo del oso andino, logotipo, eslogan, paleta, tipografías, motivo geométrico de inspiración indígena y manual de marca con sus aplicaciones.', fotos: ['tableta', 'tarjeta', 'gorra', 'reloj'] },
    merch: { cat: 'Diseño · Papelería y merchandising', titulo: 'Universo de marca KUNA', texto: 'Aplicación de la identidad en papelería, textiles y objetos: sobres, libreta, bolso, buzo, taza y empaque, cuidando el área de seguridad y las versiones de color del logo.', fotos: ['bolso', 'sobres', 'libreta', 'cafe'] },
    bravo: { cat: 'Audiovisual · Entrevistas y backstage', titulo: 'Premios Bravo 2026', texto: 'Producción de las entrevistas a las maestras y maestros homenajeados y del backstage de la ceremonia, además del soporte administrativo y tecnológico de la temporada.', tipo: 'Premios<br>Bravo 2026' },
    aca: { cat: 'Audiovisual · Contenido y campañas', titulo: 'Asociación Colombiana de Actores', texto: 'Contenido, boletines y campañas por correo para la base de asociados, y un bot de servicios por WhatsApp que atiende sus consultas.', tipo: 'ACA' },
    zipa: { cat: 'Digital · IA en WhatsApp', titulo: 'Bot comercial Zipa Lo Tiene', texto: 'Asistente con inteligencia artificial que conecta a las personas con los negocios de Zipaquirá y recomienda opciones según lo que buscan.', tipo: 'Zipa<br>Lo Tiene' },
    fleet: { cat: 'Digital · Plataforma', titulo: 'FleetOS', texto: 'Plataforma de gestión de flotas para el transporte de carga en Colombia, llevada de prototipo a despliegue en la nube.', tipo: 'FleetOS' }
  };
  $$('.obra').forEach((b) => b.addEventListener('click', () => {
    const o = obras[b.dataset.id];
    abrir({ ...o, media: o.fotos ? o.fotos.map((f) => `<img src="assets/img/portafolio/${f}.jpg" alt="">`).join('') : `<div class="tipo">${o.tipo}</div>` });
    const a = $('.modal-txt .btn'); a.href = '#cotiza'; a.target = ''; $('span', a).textContent = 'Quiero algo así';
  }));
  $$('.filtros button').forEach((f) => f.addEventListener('click', () => {
    $$('.filtros button').forEach((x) => x.classList.toggle('on', x === f));
    $$('.obra').forEach((o) => o.classList.toggle('fuera', f.dataset.f !== 'todo' && !o.dataset.cat.split(' ').includes(f.dataset.f)));
  }));

  // Cotizador
  const pasosCz = $$('.cz-paso'), sig = $('#cz-sig'), atras = $('#cz-atras'), env = $('#cz-enviar'), prog = $('.cz-prog i');
  let paso = 0;
  $$('.chips').forEach((g) => g.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (g.classList.contains('uno')) $$('button', g).forEach((x) => x.classList.toggle('on', x === b)); else b.classList.toggle('on');
    mensaje();
    if (g.classList.contains('uno') && paso < 3) setTimeout(() => ir(paso + 1), 280);
  }));
  $$('.cz-campos input').forEach((i) => i.addEventListener('input', mensaje));
  function sel(i) { return $$('button.on', pasosCz[i]).map((b) => b.textContent); }
  function mensaje() {
    const qu = sel(0), cu = sel(1)[0], pr = sel(2)[0], no = $('#cz-nombre').value.trim(), em = $('#cz-empresa').value.trim();
    let m = `Hola KUNA${no ? ', soy ' + no : ''}${em ? ' de ' + em : ''}.`;
    m += qu.length ? `\nQuiero cotizar: ${qu.join(', ').toLowerCase()}.` : '\nQuiero cotizar un proyecto.';
    if (cu) m += `\nTiempo: ${cu.toLowerCase()}.`;
    if (pr) m += `\nPresupuesto: ${pr.toLowerCase()}.`;
    $('#cz-msg').textContent = m; env.href = wa(m); return m;
  }
  function ir(i) {
    paso = Math.max(0, Math.min(3, i));
    pasosCz.forEach((p, k) => p.classList.toggle('activo', k === paso));
    prog.style.width = (paso + 1) * 25 + '%';
    atras.hidden = paso === 0; sig.hidden = paso === 3; env.hidden = paso !== 3;
    if (paso === 3) $('#cz-nombre').focus({ preventScroll: true });
  }
  sig.addEventListener('click', () => ir(paso + 1));
  atras.addEventListener('click', () => ir(paso - 1));
  mensaje();
})();

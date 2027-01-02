// KUNA — efectos e interacciones del sitio público
(function () {
  'use strict';
  // Pega aquí el enlace de YouTube o Vimeo del reel cuando lo tengas (ej. https://www.youtube.com/embed/XXXX)
  const REEL_URL = '';
  const WHATSAPP = '573222658287';
  const CORREO = 'gerenciageneral@kunamedios.com';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fino = matchMedia('(pointer: fine)').matches;
  const body = document.body;
  const pad = (x) => String(x).padStart(2, '0');
  const wa = (t) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;

  /* ---------- Texto: palabras que suben ---------- */
  $$('.titulo-split').forEach((el) => {
    let i = 0;
    const partir = (nodo) => {
      [...nodo.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            const w = document.createElement('span'); w.className = 'w';
            const s = document.createElement('span'); s.textContent = p; s.style.setProperty('--i', i++);
            w.appendChild(s); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains('w')) partir(n);
      });
    };
    partir(el);
  });

  /* ---------- Texto que se descifra ---------- */
  const SIGNOS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*';
  function descifrar(el) {
    if (reducido || el.dataset.hecho) return;
    el.dataset.hecho = 1;
    const final = el.textContent; let k = 0;
    const t = setInterval(() => {
      el.textContent = final.split('').map((c, i) => (i < k || c === ' ' ? c : SIGNOS[Math.floor(Math.random() * SIGNOS.length)])).join('');
      k += Math.max(1, final.length / 18);
      if (k >= final.length) { clearInterval(t); el.textContent = final; }
    }, 40);
  }

  /* ---------- Entrada a la página (obturador y líder) ---------- */
  const tcOb = $('.ob-tc');
  const nombrePag = (body.dataset.pagina || 'kuna').toUpperCase();
  if (tcOb) tcOb.textContent = `KUNA · ${nombrePag} · ${pad(new Date().getHours())}:${pad(new Date().getMinutes())}:${pad(new Date().getSeconds())}:00`;

  function abrir() {
    body.classList.remove('entrando');
    setTimeout(() => {
      body.classList.add('listo');
      $$('.hero .titulo-split, .pag-hero .titulo-split, .art-hero .titulo-split').forEach((t) => t.classList.add('visto'));
      $$('.hero .scramble, .pag-hero .scramble, .art-hero .scramble').forEach(descifrar);
    }, 250);
  }

  const lider = $('.lider');
  let vioLider = false;
  try { vioLider = sessionStorage.getItem('kunaLider') === '1'; } catch (e) { vioLider = true; }
  if (lider && !vioLider && !reducido) {
    try { sessionStorage.setItem('kunaLider', '1'); } catch (e) {}
    lider.classList.add('on'); body.classList.remove('entrando');
    const num = $('.lider-num', lider), circ = $('.lider-circ', lider);
    let n = 3, t0 = performance.now();
    (function barrer(t) {
      const p = ((t - t0) % 650) / 650;
      circ.style.setProperty('--barrido', `${p * 360}deg`);
      const nuevo = 3 - Math.floor((t - t0) / 650);
      if (nuevo !== n && nuevo > 0) { n = nuevo; num.textContent = n; }
      if (t - t0 < 1950) requestAnimationFrame(barrer);
      else { lider.classList.add('flash'); setTimeout(() => lider.remove(), 520); abrir(); }
    })(t0);
  } else {
    if (lider) lider.remove();
    requestAnimationFrame(() => setTimeout(abrir, reducido ? 0 : 140));
  }
  addEventListener('pageshow', (e) => { if (e.persisted) { body.classList.remove('saliendo', 'entrando'); body.classList.add('listo'); } });

  // Salida con obturador en enlaces internos
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const href = a.getAttribute('href');
    if (a.target === '_blank' || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.hash) return;
    if (reducido) return;
    e.preventDefault();
    body.classList.add('saliendo');
    setTimeout(() => { location.href = url.href; }, 620);
  });

  /* ---------- Lienzo WebGL (luces de cine, grano y viñeta) ---------- */
  const FRAG = `precision mediump float;
uniform vec2 r;uniform float t;uniform vec2 m;uniform vec3 c1;uniform vec3 c2;uniform vec3 c3;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.02+vec2(1.7,9.2);a*=.5;}return v;}
void main(){vec2 uv=gl_FragCoord.xy/r;float k=r.x/r.y;vec2 p=uv;p.x*=k;float s=t*.05;
vec2 q=vec2(fbm(p*1.3+s),fbm(p*1.3-s+3.1));vec2 mm=m;mm.x*=k;float d=length(p-mm);
float f=fbm(p*1.7+q*1.7+vec2(s*2.,-s));
vec3 col=mix(c3,c2,smoothstep(.28,.78,f));
col=mix(col,c1,smoothstep(.56,.98,f+q.x*.35)*.8);
float leak=smoothstep(0.,1.,sin(p.x*2.2+t*.35+q.y*3.)*.5+.5)*smoothstep(1.,.25,uv.y);
col+=c1*leak*.10;
col+=c1*.32*exp(-d*d*3.2);
col+=vec3(1.,.86,.62)*.07*exp(-pow((uv.y-m.y)*16.,2.))*smoothstep(1.4,0.,abs(p.x-mm.x));
col*=1.-.6*pow(length(uv-.5)*1.25,2.);
col+=(h(gl_FragCoord.xy+fract(t*7.))-.5)*.07;
col*=.965+.035*sin(gl_FragCoord.y*1.7);
gl_FragColor=vec4(col,1.);}`;
  const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const hex = (h) => { h = h.trim().replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16) / 255); };
  const css = getComputedStyle(body);
  const colores = ['--t1', '--t2', '--t3'].map((v) => hex(css.getPropertyValue(v) || '#000000'));
  let ratonX = .7, ratonY = .6;
  addEventListener('pointermove', (e) => { ratonX = e.clientX / innerWidth; ratonY = 1 - e.clientY / innerHeight; }, { passive: true });

  function lienzo(cv) {
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return;
    const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const u = (n) => gl.getUniformLocation(pr, n);
    const ur = u('r'), ut = u('t'), um = u('m');
    gl.uniform3fv(u('c1'), colores[0]); gl.uniform3fv(u('c2'), colores[1]); gl.uniform3fv(u('c3'), colores[2]);
    const escala = Math.min(devicePixelRatio || 1, 1.5) * (innerWidth < 760 ? .45 : .6);
    function medir() { cv.width = Math.max(2, cv.clientWidth * escala | 0); cv.height = Math.max(2, cv.clientHeight * escala | 0); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(ur, cv.width, cv.height); }
    medir(); addEventListener('resize', medir);
    let vivo = false, mx = .7, my = .6; const t0 = performance.now() - Math.random() * 20000;
    function cuadro(t) {
      if (!vivo) return;
      const r = cv.getBoundingClientRect();
      const tx = (ratonX * innerWidth - r.left) / r.width, ty = 1 - (((1 - ratonY) * innerHeight) - r.top) / r.height;
      mx += (tx - mx) * .04; my += (ty - my) * .04;
      gl.uniform1f(ut, (t - t0) / 1000); gl.uniform2f(um, mx, my);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      requestAnimationFrame(cuadro);
    }
    if (reducido) { gl.uniform1f(ut, 12); gl.uniform2f(um, .7, .6); gl.drawArrays(gl.TRIANGLES, 0, 3); return; }
    new IntersectionObserver(([en]) => { const antes = vivo; vivo = en.isIntersecting && !document.hidden; if (vivo && !antes) requestAnimationFrame(cuadro); }).observe(cv);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !vivo && cv.getBoundingClientRect().bottom > 0) { vivo = true; requestAnimationFrame(cuadro); } else if (document.hidden) vivo = false; });
  }
  $$('canvas.lienzo').forEach(lienzo);

  /* ---------- Código de tiempo ---------- */
  const tcs = $$('[data-timecode]');
  if (tcs.length) {
    const t0 = performance.now();
    (function reloj() {
      const s = (performance.now() - t0) / 1000;
      const txt = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(Math.floor(s) % 60)}:${pad(Math.floor(s * 24) % 24)}`;
      tcs.forEach((el) => (el.textContent = txt));
      requestAnimationFrame(reloj);
    })();
  }

  /* ---------- Palabra que rota ---------- */
  $$('.rota[data-palabras]').forEach((el) => {
    const ps = el.dataset.palabras.split('|'); let i = 0;
    if (reducido) return;
    setInterval(() => { i = (i + 1) % ps.length; el.textContent = ps[i]; el.classList.remove('cambia'); void el.offsetWidth; el.classList.add('cambia'); }, 2600);
  });

  /* ---------- Cursor, botones magnéticos, inclinación y luz ---------- */
  const cur = $('.cursor'), lab = $('.cursor-label'), foco = $('.foco');
  let mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my;
  addEventListener('mousemove', (e) => {
    mx = e.clientX; my = e.clientY;
    if (foco) foco.style.transform = `translate(${(mx / innerWidth - .5) * 80}px, ${(my / innerHeight - .5) * 50}px)`;
  }, { passive: true });
  if (fino && !reducido && cur) {
    body.classList.add('cursor-on');
    (function sigue() { cx += (mx - cx) * .22; cy += (my - cy) * .22; cur.style.transform = `translate(${cx}px, ${cy}px)`; requestAnimationFrame(sigue); })();
    document.addEventListener('mouseover', (e) => {
      const t = e.target.closest('[data-cursor]');
      if (t) { lab.textContent = t.dataset.cursor; cur.classList.add('grande'); cur.classList.remove('enlace'); return; }
      cur.classList.remove('grande');
      cur.classList.toggle('enlace', !!e.target.closest('a,button,summary,label,input,textarea'));
    });
    $$('.magnet').forEach((b) => {
      b.addEventListener('mousemove', (e) => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px)`; });
      b.addEventListener('mouseleave', () => (b.style.transform = ''));
    });
    $$('.tilt').forEach((c) => {
      c.addEventListener('mousemove', (e) => {
        const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        c.style.transform = `perspective(1100px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateZ(0)`;
      });
      c.addEventListener('mouseleave', () => (c.style.transform = ''));
    });
  }
  $$('.unidad, .formato').forEach((c) => c.addEventListener('pointermove', (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    c.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  }));

  /* ---------- Revelados al hacer scroll y contadores ---------- */
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (!en.isIntersecting) return;
    const el = en.target;
    el.classList.add('visto'); io.unobserve(el);
    if (el.classList.contains('scramble')) descifrar(el);
    $$('[data-cuenta]', el).concat(el.matches('[data-cuenta]') ? [el] : []).forEach((c) => {
      const fin = +c.dataset.cuenta, t1 = performance.now();
      if (reducido) { c.textContent = fin; return; }
      (function sube(t) { const p = Math.min(1, (t - t1) / 1600); c.textContent = Math.round(fin * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(sube); })(t1);
    });
  }), { threshold: .14, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal, .titulo-split, .scramble, .cifras, .filmo-cuenta').forEach((el) => {
    if (el.closest('.hero, .pag-hero, .art-hero')) return;
    io.observe(el);
  });

  /* ---------- Manifiesto palabra a palabra ---------- */
  const mani = $('[data-palabra-a-palabra]');
  let palabrasMani = [];
  if (mani) {
    const oro = ['escena,', 'set', 'código.', 'historia:', 'pantalla', 'funcionar.'];
    mani.innerHTML = mani.textContent.trim().split(/\s+/).map((w) => `<span class="mw${oro.includes(w) ? ' oro' : ''}">${w}</span>`).join(' ');
    palabrasMani = $$('.mw', mani);
    if (reducido) palabrasMani.forEach((w) => w.classList.add('on'));
  }

  /* ---------- Tira de proyectos horizontal (escritorio) ---------- */
  const tiraSec = $('.tira-sec'), pista = $('.tira-pista'), tira = $('.tira');
  function prepararTira() {
    if (!tiraSec || !pista) return;
    const grande = innerWidth > 980 && !reducido;
    tiraSec.classList.toggle('horizontal', grande);
    if (grande) {
      const sobra = pista.scrollWidth - innerWidth + 96;
      tiraSec.style.setProperty('--alto', `${innerHeight + Math.max(0, sobra)}px`);
    } else { tiraSec.style.removeProperty('--alto'); pista.style.transform = ''; }
  }
  prepararTira(); addEventListener('resize', prepararTira);

  /* ---------- Scroll: encabezado, progreso, proceso, historia ---------- */
  const top = $('#top'), barra = $('.barra-progreso i'), nav = $('#nav');
  const proc = $('#proceso'), ph = $('.playhead'), tcp = $('[data-tc-proceso]'), pasos = $$('.paso'), tl = $('.timeline');
  const avance = $('.historia-avance'), rollo = $('.historia-rollo');
  let ultimo = 0, pendiente = false;
  function alScroll() {
    pendiente = false;
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    if (barra) barra.style.transform = `scaleX(${h ? y / h : 0})`;
    if (top) {
      top.classList.toggle('solido', y > 30);
      top.classList.toggle('oculto', y > ultimo && y > 500 && !(nav && nav.classList.contains('abierto')));
    }
    ultimo = y;
    if (palabrasMani.length && !reducido) {
      const r = mani.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * .85 - r.top) / (r.height + innerHeight * .35)));
      const k = Math.floor(p * palabrasMani.length * 1.05);
      palabrasMani.forEach((w, i) => w.classList.toggle('on', i < k));
    }
    if (tiraSec && tiraSec.classList.contains('horizontal')) {
      const r = tiraSec.getBoundingClientRect(), total = tiraSec.offsetHeight - innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / total));
      const sobra = pista.scrollWidth - tira.clientWidth + 96;
      pista.style.transform = `translate3d(${-p * Math.max(0, sobra)}px,0,0)`;
    }
    if (proc && tl && innerWidth > 980) {
      const r = proc.getBoundingClientRect(), total = proc.offsetHeight - innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / total));
      ph.style.transform = `translateX(${p * (tl.clientWidth - 2)}px)`;
      const seg = p * 154; tcp.textContent = `00:${pad(Math.floor(seg / 60))}:${pad(Math.floor(seg) % 60)}`;
      const k = Math.min(4, Math.floor(p * 5));
      pasos.forEach((el, i) => el.classList.toggle('on', i <= k));
    }
    if (avance && rollo) {
      const r = rollo.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * .6 - r.top) / r.height));
      avance.style.height = `${p * 100}%`;
    }
  }
  addEventListener('scroll', () => { if (!pendiente) { pendiente = true; requestAnimationFrame(alScroll); } }, { passive: true });
  addEventListener('resize', alScroll); alScroll();

  /* ---------- Menú ---------- */
  const mb = $('.menu-btn');
  const cerrarMenu = () => { nav.classList.remove('abierto'); mb && mb.setAttribute('aria-expanded', 'false'); body.style.overflow = ''; };
  if (mb && nav) {
    mb.addEventListener('click', () => { const o = nav.classList.toggle('abierto'); mb.setAttribute('aria-expanded', o); body.style.overflow = o ? 'hidden' : ''; });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('abierto')) { cerrarMenu(); mb.focus(); } });
  }
  $$('.nav-desplegar').forEach((b) => b.addEventListener('click', () => {
    const g = b.closest('.nav-grupo'); const o = g.classList.toggle('abierto'); b.setAttribute('aria-expanded', o);
  }));
  document.addEventListener('click', (e) => { $$('.nav-grupo.abierto').forEach((g) => { if (!g.contains(e.target) && innerWidth > 1180) { g.classList.remove('abierto'); $('.nav-desplegar', g).setAttribute('aria-expanded', 'false'); } }); });

  /* ---------- Reel ---------- */
  function modal(html, nombre = 'Reel de KUNA') {
    const m = document.createElement('div');
    m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', nombre);
    m.innerHTML = `<div class="modal-fondo" data-cerrar></div><div class="modal-caja"><button type="button" class="modal-x" data-cerrar aria-label="Cerrar">×</button>${html}</div>`;
    body.appendChild(m); body.style.overflow = 'hidden';
    const cerrar = () => { m.remove(); body.style.overflow = ''; removeEventListener('keydown', esc); };
    const esc = (e) => { if (e.key === 'Escape') cerrar(); };
    m.addEventListener('click', (e) => { if (e.target.closest('[data-cerrar]')) cerrar(); });
    addEventListener('keydown', esc); $('.modal-x', m).focus();
  }
  const raiz = ($('link[rel=icon]').getAttribute('href') || '').replace('assets/img/favicon.png', '');
  $$('[data-reel]').forEach((b) => b.addEventListener('click', () => {
    if (REEL_URL) modal(`<div class="modal-media"><iframe src="${REEL_URL}" title="Reel de KUNA" allow="autoplay; fullscreen" allowfullscreen></iframe></div>`);
    else modal(`<div class="modal-media"><video src="${raiz}assets/video/kuna-reel.mp4" autoplay muted loop playsinline controls style="width:100%;display:block"></video></div>
      <div class="modal-txt"><h3>Esto es KUNA en movimiento</h3><p>Escríbenos y te compartimos el reel completo y casos según el tipo de proyecto que tienes en mente.</p>
      <div class="acc"><a class="btn btn-gold" href="${wa('Hola KUNA, quiero ver su reel.')}" target="_blank" rel="noopener"><span>Pedir el reel por WhatsApp</span></a></div></div>`);
  }));

  /* ---------- Proyector: la historia en una cinta ---------- */
  const proy = $('[data-proyector]');
  if (proy) {
    const datos = $$('.pr-datos li', proy), cuadros = $$('.cuadro', proy), pista = $('.cinta-pista', proy), cinta = $('.cinta', proy);
    const pant = $('.pantalla', proy), carretes = $$('.carrete svg', proy);
    const n = datos.length; let actual = -1;
    const grande = () => innerWidth > 980 && !reducido;
    function mostrar(i, corte = true) {
      if (i === actual) return; actual = i;
      const d = datos[i];
      cuadros.forEach((c, k) => c.classList.toggle('activo', k === i));
      const poner = () => {
        $('.pn-tc', pant).textContent = d.dataset.tc;
        $('.pn-t', pant).textContent = d.dataset.t;
        $('.pn-p', pant).textContent = $('p', d).textContent;
        $('.pn-icono', pant).innerHTML = $('svg', d).outerHTML;
        const rimg = $('.pn-recorte img', pant);
        if (rimg && d.dataset.r) { rimg.src = `${raiz}assets/img/recortes/${d.dataset.r}.webp`; rimg.parentNode.classList.remove('entra'); void rimg.offsetWidth; rimg.parentNode.classList.add('entra'); }
        $('.pn-marca', pant).textContent = String(i + 1).padStart(2, '0');
        $('.pn-contador b', pant).textContent = String(i + 1).padStart(2, '0');
      };
      if (!corte || reducido) { poner(); return; }
      $('.pn-cuenta b', pant).textContent = String(3 - (i % 3));
      pant.classList.remove('corte'); void pant.offsetWidth; pant.classList.add('corte');
      setTimeout(poner, 200);
    }
    function alScrollProy() {
      if (!grande()) return;
      const r = proy.getBoundingClientRect(), total = proy.offsetHeight - innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / total));
      const x = p * (n - 1);
      const c0 = cuadros[0], w = c0.offsetWidth;
      pista.style.transform = `translate3d(${cinta.clientWidth / 2 - w / 2 - x * w}px,0,0)`;
      carretes.forEach((c, k) => c.style.setProperty('--giro', `${(k ? -1 : 1) * p * 1440}deg`));
      mostrar(Math.round(x));
    }
    function alDeslizar() {
      if (grande()) return;
      const centro = cinta.scrollLeft + cinta.clientWidth / 2;
      let mejor = 0, dist = 1e9;
      cuadros.forEach((c, k) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - centro); if (d < dist) { dist = d; mejor = k; } });
      mostrar(mejor);
    }
    cuadros.forEach((c, k) => c.addEventListener('click', () => {
      if (grande()) {
        const total = proy.offsetHeight - innerHeight;
        scrollTo({ top: proy.offsetTop + total * k / (n - 1) + 2, behavior: 'smooth' });
      } else { c.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); mostrar(k); }
    }));
    cinta.addEventListener('scroll', () => requestAnimationFrame(alDeslizar), { passive: true });
    cinta.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const k = Math.max(0, Math.min(n - 1, actual + (e.key === 'ArrowRight' ? 1 : -1))); cuadros[k].click(); }
    });
    addEventListener('scroll', () => requestAnimationFrame(alScrollProy), { passive: true });
    addEventListener('resize', () => { if (!grande()) pista.style.transform = ''; alScrollProy(); alDeslizar(); });
    mostrar(0, false); alScrollProy();
  }

  /* ---------- Profundidad 3D de los recortes ---------- */
  const capas = $$('.hero-recorte [data-d]');
  if (capas.length && fino && !reducido) {
    let tx = 0, ty = 0, cx2 = 0, cy2 = 0;
    addEventListener('mousemove', (e) => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
    (function mover() {
      cx2 += (tx - cx2) * .08; cy2 += (ty - cy2) * .08;
      const sc = Math.min(scrollY, 800) * .12;
      capas.forEach((c) => { const d = +c.dataset.d; c.style.transform = `translate3d(${cx2 * d}px, ${cy2 * d * .6 + (d > 30 ? -sc * .2 : sc * .15)}px, 0) rotateY(${cx2 * (d > 30 ? 6 : 0)}deg)`; });
      requestAnimationFrame(mover);
    })();
  }

  /* ---------- Mapa ---------- */
  const mapa = $('[data-mapa]');
  if (mapa) {
    const mundo = $('.mapa-mundo', mapa), marcas = $$('.mapa-marca', mapa), sede = $('.mapa-sede', mapa);
    const ciudades = $$('.ciudad', mapa);
    const base = mundo.getAttribute('viewBox').split(' ').map(Number);
    const caja = mapa.dataset.caja.split(' ').map(Number);
    let anim = 0, enfocado = false;
    const activar = (pais) => {
      marcas.forEach((m) => m.classList.toggle('activo', m.dataset.pais === pais));
      $$('.mapa-lista button[data-pais]', mapa).forEach((b) => b.classList.toggle('activo', b.dataset.pais === pais));
      if (sede) sede.classList.toggle('callado', !!pais && pais !== sede.dataset.pais);
    };
    const activarCiudad = (c) => {
      ciudades.forEach((x) => x.classList.toggle('activo', x.dataset.ciudad === c));
      $$('.mapa-ciudades button', mapa).forEach((b) => b.classList.toggle('activo', b.dataset.ciudad === c));
    };
    function viaje(hacia) {
      if (enfocado === hacia) return;
      enfocado = hacia; cancelAnimationFrame(anim);
      const de = mundo.getAttribute('viewBox').split(' ').map(Number), a = hacia ? caja : base;
      const t0 = performance.now(), dur = reducido ? 1 : 1200;
      if (hacia) mapa.classList.add('enfocado');
      (function paso(t) {
        const k = Math.min(1, (t - t0) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        mundo.setAttribute('viewBox', de.map((v, i) => (v + (a[i] - v) * e).toFixed(3)).join(' '));
        mundo.style.opacity = hacia ? String(Math.max(0, 1 - Math.max(0, k - .45) / .45)) : String(Math.min(1, .15 + k));
        if (k < 1) anim = requestAnimationFrame(paso);
        else if (!hacia) { mundo.style.opacity = ''; }
      })(t0);
      if (!hacia) mapa.classList.remove('enfocado');
    }
    $$('.mapa-lista button[data-pais]', mapa).forEach((b) => {
      b.addEventListener('mouseenter', () => activar(b.dataset.pais));
      b.addEventListener('focus', () => activar(b.dataset.pais));
      b.addEventListener('click', () => { activar(b.dataset.pais); if (b.dataset.pais === 'Colombia') viaje(true); });
    });
    marcas.forEach((m) => {
      m.addEventListener('mouseenter', () => activar(m.dataset.pais));
      m.addEventListener('focus', () => activar(m.dataset.pais));
      m.addEventListener('click', () => { activar(m.dataset.pais); if (m.classList.contains('mapa-col')) viaje(true); });
      m.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && m.classList.contains('mapa-col')) { e.preventDefault(); viaje(true); } });
    });
    $$('.mapa-ciudades button', mapa).forEach((b) => { b.addEventListener('mouseenter', () => activarCiudad(b.dataset.ciudad)); b.addEventListener('click', () => activarCiudad(b.dataset.ciudad)); });
    ciudades.forEach((c) => { c.addEventListener('mouseenter', () => activarCiudad(c.dataset.ciudad)); c.addEventListener('click', () => activarCiudad(c.dataset.ciudad)); });
    $('.mapa-volver', mapa).addEventListener('click', () => { activarCiudad(null); viaje(false); });
    mapa.addEventListener('mouseleave', () => activar(null));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && enfocado) viaje(false); });
  }

  /* ---------- Detalle de proyectos ---------- */
  $$('.proy').forEach((pr) => {
    const b = $('button.proy-btn', pr), det = $('.proy-detalle', pr);
    if (!b || !det) return;
    b.addEventListener('click', () => {
      const vis = $('.proy-visual', pr).cloneNode(true);
      $$('video', vis).forEach((v) => { v.muted = true; v.autoplay = true; });
      modal(`<div class="modal-media">${vis.outerHTML}</div><div class="modal-txt"><p class="eyebrow">${$('.proy-cat', pr).textContent}</p><h3>${$('.proy-t', pr).textContent}</h3>${det.innerHTML}</div>`);
      $$('.modal video').forEach((v) => v.play && v.play().catch(() => {}));
    });
  });

  /* ---------- Proyectos plegados: se ve la selección y el resto con un botón ---------- */
  const desplegar = (caja) => {
    if (!caja || !caja.classList.contains('plegado')) return;
    caja.classList.remove('plegado');
    const b = $(`[data-ver-todos="#${caja.id}"]`); if (b) b.parentElement.hidden = true;
  };
  $$('.pcards.plegable').forEach((c) => c.classList.add('plegado'));
  $$('[data-ver-todos]').forEach((b) => b.addEventListener('click', () => {
    const caja = $(b.dataset.verTodos);
    desplegar(caja);
    const sig = $('.pcard[data-mas] .pc-btn', caja); if (sig) sig.focus({ preventScroll: true });
  }));

  /* ---------- Filtros (blog, servicios, filmografía, proyectos) ---------- */
  $$('.filtros:not(.org-filtros)').forEach((g) => {
    const destino = g.dataset.filtroGrupo;
    $$('button', g).forEach((f) => f.addEventListener('click', () => {
      $$('button', g).forEach((x) => x.classList.toggle('on', x === f));
      const items = destino ? $$('[data-cat]', $(destino)) : $$('.posts-lista .post-card');
      if (destino) desplegar($(destino));
      items.forEach((p) => p.classList.toggle('fuera', f.dataset.f !== 'todo' && !((destino ? (p.dataset.cats || p.dataset.cat) : p.dataset.unidad) || '').split(' ').includes(f.dataset.f)));
    }));
  });


  /* ---------- Proyectos con video al pasar el cursor ---------- */
  const ytUrl = (id, sonido) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=${sonido ? 0 : 1}&controls=${sonido ? 1 : 0}&loop=1&playlist=${id}&modestbranding=1&rel=0&playsinline=1`;
  $$('.pcard').forEach((c) => {
    const vis = $('.pc-visual', c), yt = c.dataset.yt, vid = c.dataset.video;
    let t;
    const entra = () => {
      c.classList.add('obturando');
      t = setTimeout(() => {
        if (yt && !$('iframe', vis)) vis.insertAdjacentHTML('beforeend', `<iframe class="pc-prev" src="${ytUrl(yt, false)}" title="" tabindex="-1" allow="autoplay; encrypted-media" aria-hidden="true"></iframe>`);
        if (vid && !$('video', vis)) vis.insertAdjacentHTML('beforeend', `<video class="pc-prev" src="${vid}" autoplay muted loop playsinline aria-hidden="true"></video>`);
      }, 220);
    };
    const sale = () => { clearTimeout(t); c.classList.remove('obturando'); $$('.pc-prev', vis).forEach((x) => x.remove()); };
    if (matchMedia('(hover: hover)').matches) { c.addEventListener('mouseenter', entra); c.addEventListener('mouseleave', sale); }
    $('.pc-btn', c).addEventListener('click', () => {
      sale();
      const media = yt ? `<div class="modal-media"><iframe src="${ytUrl(yt, true)}" title="${$('.pc-t', c).textContent}" allow="autoplay; fullscreen; encrypted-media" allowfullscreen></iframe></div>`
        : vid ? `<div class="modal-media${'vertical' in c.dataset ? ' modal-vertical' : ''}"><video src="${vid}" autoplay controls playsinline style="width:100%;display:block"></video></div>`
        : `<div class="modal-media modal-poster">${vis.outerHTML}${'sinVideo' in c.dataset ? '' : '<span class="modal-pronto">Video próximamente</span>'}</div>`;
      modal(`${media}<div class="modal-txt"><p class="eyebrow">${$('.pc-cat', c).textContent}</p><h3>${$('.pc-t', c).textContent}</h3>${$('.pc-cli', c) ? `<p class="modal-cli">${$('.pc-cli', c).textContent}</p>` : ''}${$('.pc-detalle', c).innerHTML}</div>`);
    });
  });

  /* ---------- Videos verticales propios ---------- */
  $$('.vcard').forEach((c) => c.addEventListener('click', () => modal(`<div class="modal-media modal-vertical"><video src="${c.dataset.video}" poster="${$('img', c).src}" autoplay controls playsinline></video></div><div class="modal-txt"><p class="eyebrow">${$('.pc-cat', c).textContent}</p><h3>${$('.pc-t', c).textContent}</h3><p>${$('.pc-cli', c).textContent}</p></div>`, $('.pc-t', c).textContent)));

  /* ---------- Recortes flotantes: parallax al hacer scroll ---------- */
  const flotas = $$('.flota');
  if (flotas.length && !reducido) {
    const mover = () => flotas.forEach((f) => { const r = f.parentNode.getBoundingClientRect(); const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; f.style.setProperty('--fy', (p * 90).toFixed(1) + 'px'); });
    addEventListener('scroll', mover, { passive: true }); mover();
  }

  /* ---------- Productos digitales: el video solo corre a la vista ---------- */
  $$('[data-prod-video]').forEach((v) => {
    if (reducido) { v.controls = true; return; }
    new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }), { threshold: .3 }).observe(v);
  });

  /* ---------- Capa audiovisual ---------- */
  // Filtro "térmico" (mapa de color de marca) para recortes artísticos
  if (!document.getElementById('termico')) {
    document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="termico" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".33 .33 .33 0 0 .33 .33 .33 0 0 .33 .33 .33 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="0.04 0.14 0.69 0.91 1"/><feFuncG type="table" tableValues="0.08 0.33 0.54 0.83 0.98"/><feFuncB type="table" tableValues="0.11 0.37 0.31 0.68 0.9"/></feComponentTransfer></filter></svg>`);
  }
  // Remolinos de trazo animado
  const remolino = (k) => {
    const r = (n, a) => { let d = ''; for (let i = 0; i <= 64; i++) { const t = i / 64 * Math.PI * 2, w = n + Math.sin(t * 3 + k + a) * 9 + Math.cos(t * 5 + a) * 5; d += (i ? 'L' : 'M') + (100 + Math.cos(t) * w * 1.25).toFixed(1) + ' ' + (110 + Math.sin(t) * w).toFixed(1); } return d + 'Z'; };
    return `<svg class="remolino" viewBox="0 0 200 220" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g><path d="${r(78, 0)}" style="--l:640"/><path d="${r(62, 1.7)}" style="--l:520"/><path d="${r(46, 3.1)}" style="--l:400"/></g></svg>`;
  };
  $$('[data-remolino], .unidad-figura, .hero-recorte').forEach((el, k) => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { el.insertAdjacentHTML('afterbegin', remolino(k)); io.disconnect(); } }), { threshold: .2 });
    io.observe(el);
  });
  // Onda al hacer clic en botones
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.btn, .filtros button, .pc-btn'); if (!b) return;
    const r = b.getBoundingClientRect(), o = document.createElement('span'), t = Math.max(r.width, r.height);
    o.className = 'onda'; o.style.cssText = `width:${t}px;height:${t}px;left:${e.clientX - r.left - t / 2}px;top:${e.clientY - r.top - t / 2}px`;
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
    b.style.overflow = 'hidden'; b.appendChild(o); setTimeout(() => o.remove(), 700);
  });
  // Punto REC en las claquetas de cada escena
  $$('.claqueta').forEach((c) => { if (!c.querySelector('.rec-punto')) c.insertAdjacentHTML('afterbegin', '<span class="rec-punto" aria-hidden="true"></span>'); });
  /* ---------- Organigrama ---------- */
  const organi = $('.organi');
  if (organi) {
    const ramas = $$('.org-rama', organi);
    const movil = () => innerWidth <= 1080;
    function prepararOrg() {
      organi.classList.toggle('colapsable', movil());
      ramas.forEach((r, i) => {
        const abierta = !movil() || i === 0 || r.classList.contains('abierta');
        r.classList.toggle('abierta', abierta);
        $('.org-area', r).setAttribute('aria-expanded', abierta);
      });
    }
    prepararOrg(); addEventListener('resize', prepararOrg);
    ramas.forEach((r) => $('.org-area', r).addEventListener('click', () => {
      if (!movil()) { r.classList.toggle('resaltada'); return; }
      const o = r.classList.toggle('abierta'); $('.org-area', r).setAttribute('aria-expanded', o);
    }));
    $$('.org-filtros button').forEach((b) => b.addEventListener('click', () => {
      $$('.org-filtros button').forEach((x) => x.classList.toggle('on', x === b));
      const u = b.dataset.u;
      ramas.forEach((r) => {
        const si = u === 'todo' || r.dataset.unidades.split(' ').includes(u);
        r.classList.toggle('atenuada', !si);
        r.classList.toggle('resaltada', si && u !== 'todo');
        if (si && movil() && u !== 'todo') { r.classList.add('abierta'); $('.org-area', r).setAttribute('aria-expanded', 'true'); }
      });
    }));
  }

  /* ---------- Formulario de contacto ---------- */
  const form = $('#form-contacto');
  if (form) {
    const pedida = new URLSearchParams(location.search).get('unidad');
    if (pedida) { const r = form.querySelector(`input[name=unidad][value="${pedida}"]`); if (r) r.checked = true; }
    const NOMBRES = { consultoria: 'Consultoría organizacional', produccion: 'Producción audiovisual', gestion: 'Gestión e inteligencia artificial', productos: 'Productos digitales', proposito: 'KUNA con Propósito', otro: 'Otro tema' };
    let via = 'whatsapp';
    $$('button[type=submit]', form).forEach((b) => b.addEventListener('click', () => (via = b.dataset.via)));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      const aviso = $('#form-aviso');
      if (!d.nombre || !d.nombre.trim() || !d.mensaje || !d.mensaje.trim()) { aviso.textContent = 'Escribe tu nombre y cuéntanos qué necesitas.'; (d.nombre ? form.mensaje : form.nombre).focus(); return; }
      aviso.textContent = '';
      const unidad = NOMBRES[d.unidad] || 'KUNA';
      const texto = `Hola KUNA, soy ${d.nombre.trim()}${d.empresa ? ' de ' + d.empresa.trim() : ''}.\nUnidad: ${unidad}.\n${d.mensaje.trim()}${d.correo ? '\nCorreo: ' + d.correo.trim() : ''}${d.telefono ? '\nTeléfono: ' + d.telefono.trim() : ''}`;
      if (via === 'correo') location.href = `mailto:${CORREO}?subject=${encodeURIComponent('Proyecto · ' + unidad)}&body=${encodeURIComponent(texto)}`;
      else window.open(wa(texto), '_blank', 'noopener');
    });
  }

  /* Newsletter: barra de lectura y suscripción */
  const prog = document.querySelector('.nl-progreso');
  if (prog) {
    const art = document.querySelector('.art-cuerpo');
    const act = () => { const r = art.getBoundingClientRect(); const p = Math.min(1, Math.max(0, (innerHeight * 0.4 - r.top) / r.height)); prog.style.setProperty('--p', p.toFixed(4)); };
    addEventListener('scroll', act, { passive: true }); act();
  }
  document.querySelectorAll('[data-suscribir]').forEach((f) => f.addEventListener('submit', (e) => {
    e.preventDefault();
    const correo = f.correo.value.trim(), aviso = f.querySelector('.nl-sus-aviso');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) { aviso.textContent = 'Escribe un correo válido.'; f.correo.focus(); return; }
    if (!f.acepto.checked) { aviso.textContent = 'Necesitamos tu autorización para enviarte el newsletter.'; return; }
    aviso.textContent = '¡Listo! Abrimos tu correo para confirmar la suscripción.';
    location.href = `mailto:${CORREO}?subject=${encodeURIComponent('Suscripción al newsletter KUNA')}&body=${encodeURIComponent('Hola KUNA, quiero recibir el newsletter en ' + correo + '. Autorizo el tratamiento de mis datos para este fin (Ley 1581 de 2012).')}`;
  }));
})();

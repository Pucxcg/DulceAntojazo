/* Carrito de pedido → formulario → WhatsApp. Depende de datos.js (DA). */
(() => {
  const KEY = 'da_carrito', KEY_DATOS = 'da_datos';
  const DIAS_MIN = 3, DIAS_IDEAL = 5;

  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    del(k) { try { localStorage.removeItem(k); } catch {} },
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const enDias = n => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
  const icoBolsa = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>';
  const numeroWa = DA.wa.slice(2).replace(/(\d{3})(\d{3})(\d{2})(\d{2})/, '$1 $2 $3 $4');

  // Navegadores dentro de apps (TikTok, Instagram, Facebook) bloquean o complican abrir WhatsApp
  const ua = navigator.userAgent;
  const app = /BytedanceWebview|musical_ly|TikTok/i.test(ua) ? 'TikTok'
    : /Instagram/i.test(ua) ? 'Instagram'
    : /FBAN|FBAV|FB_IAB/i.test(ua) ? 'Facebook' : '';
  const tactil = window.matchMedia && matchMedia('(pointer: coarse)').matches;

  // Eventos anónimos para Umami: nunca se envían nombre, celular ni dirección
  const medir = (evento, info) => { try { if (window.umami) window.umami.track(evento, info); } catch {} };

  const findCombo = id => {
    for (const n in DA.combos) { const c = DA.combos[n].find(x => x.id === id); if (c) return { ...c, n: +n }; }
  };
  const esFinde = p => DA.finde.includes(p);
  const paso = p => p.paso || (esFinde(p) ? 1 : 5);
  const opcion = (p, n) => p.opciones && p.opciones.find(o => o.n === n);

  // Descarta sabores u opciones que ya no existen (p. ej. un carrito guardado antes de quitar las de pollo)
  const optValida = l => {
    const p = DA.prod(l.id);
    if (p.sabores) return DA.sabores.includes(l.opt);
    if (p.opciones) return p.opciones.some(o => o.n === l.opt);
    return l.opt == null;
  };
  const limpiar = arr => (Array.isArray(arr) ? arr : [])
    .filter(l => l && typeof l === 'object')
    .map(l => ({ ...l, qty: Math.floor(Number(l.qty)) }))
    .filter(l => l.qty > 0 && (l.combo ? findCombo(l.combo) : DA.prod(l.id) && optValida(l)));
  let cart = limpiar(store.get(KEY, []));
  let datos = store.get(KEY_DATOS, {});
  let etapa = 1, ultimoLink = '', ultimoMsg = '', copiado = false, aviso = '';

  const guardar = () => store.set(KEY, cart);
  const totalProd = id => cart.filter(l => l.id === id).reduce((a, l) => a + l.qty, 0);

  function precio(p, opt, cantTotal) {
    const o = opcion(p, opt);
    const base = o ? o.precio : p.precio, mayor = o ? o.mayor : p.mayor;
    return mayor && p.desde && cantTotal >= p.desde ? mayor : base;
  }
  const minLinea = l => (l.id && DA.prod(l.id).minSabor) || 1;
  // Menor cantidad que puede tener una línea sin dejar el producto bajo su mínimo
  const minPermitido = l => {
    const p = DA.prod(l.id), resto = totalProd(l.id) - l.qty;
    return Math.max(minLinea(l), p.min ? p.min - resto : 1);
  };
  const unit = l => l.combo ? findCombo(l.combo).precio : precio(DA.prod(l.id), l.opt, totalProd(l.id));
  const total = () => cart.reduce((a, l) => a + unit(l) * l.qty, 0);
  const hayCombos = () => cart.some(l => l.combo);
  const enLinea = (id, opt) => { const l = cart.find(x => x.id === id && (x.opt || null) === opt); return l ? l.qty : 0; };

  function info(l) {
    if (l.combo) {
      const c = findCombo(l.combo);
      return { nombre: `Combo ${c.id}`, det: `${c.n} personas · ${c.items.join(' + ')}`, img: DA.img + (DA.comboImg[c.n] || 'logo2.webp') };
    }
    const p = DA.prod(l.id);
    return { nombre: p.nombre, det: l.opt || '', img: DA.img + p.img };
  }

  function revisar() {
    const faltan = [], tips = [];
    cart.filter(l => l.id && l.qty < minLinea(l)).forEach(l =>
      faltan.push(`<b>${esc(DA.prod(l.id).nombre)} · ${esc(l.opt)}</b>: mínimo ${minLinea(l)} por sabor (llevas ${l.qty})`));
    [...new Set(cart.filter(l => l.id).map(l => l.id))].forEach(id => {
      const p = DA.prod(id), t = totalProd(id);
      if (p.min && t < p.min) faltan.push(`<b>${esc(p.nombre)}</b>: mínimo ${p.min} und (llevas ${t})`);
      else if (p.desde && t < p.desde && t >= p.desde / 2) {
        const o = p.opciones ? p.opciones.find(x => x.mayor) : p;
        if (o && o.mayor) tips.push(`Agrega ${p.desde - t} más de <b>${esc(p.nombre)}</b> y el precio baja a ${DA.fmt(o.mayor)} c/u.`);
      }
    });
    return { faltan, tips };
  }

  /* ───────── estructura ───────── */
  document.body.insertAdjacentHTML('beforeend', `
    <div class="ov" id="daOv"></div>
    <aside class="drawer" id="daCart" role="dialog" aria-modal="true" aria-labelledby="daCartT" aria-hidden="true" tabindex="-1">
      <div class="d-head"><h2 id="daCartT">Tu pedido</h2><button class="x" type="button" data-cerrar aria-label="Cerrar">×</button></div>
      <div class="steps"><span data-s="1"><i>1</i>Pedido</span><span data-s="2"><i>2</i>Tus datos</span><span data-s="3"><i>3</i>Enviado</span></div>
      <div class="d-body" id="daBody"></div>
      <div class="d-foot" id="daFoot"></div>
    </aside>
    <div class="picker" id="daPick" role="dialog" aria-modal="true" aria-hidden="true" tabindex="-1"></div>
    <button type="button" class="cbar" id="daBar" data-cart><span class="cbar-l">${icoBolsa}<span id="daBarN"></span></span><b id="daBarT"></b></button>
    <div class="toast" id="daToast" role="status"><span></span><button type="button" data-cart>Ver pedido</button></div>`);

  if (app) {
    const nav = document.querySelector('nav');
    const html = `<div class="inapp" id="daInapp"><div class="wrap"><span>Estás viendo la página dentro de <b>${app}</b>. Para enviar tu pedido por WhatsApp sin problemas, ábrela en tu navegador: toca <b>⋯</b> arriba a la derecha y elige <b>Abrir en el navegador</b>.</span><button type="button" aria-label="Cerrar aviso">×</button></div></div>`;
    if (nav) nav.insertAdjacentHTML('afterend', html); else document.body.insertAdjacentHTML('afterbegin', html);
    document.querySelector('#daInapp button').onclick = () => document.querySelector('#daInapp').remove();
  }

  const $ = s => document.querySelector(s);
  const ov = $('#daOv'), drawer = $('#daCart'), body = $('#daBody'), foot = $('#daFoot'), pick = $('#daPick'), toast = $('#daToast');

  // Con 0 el campo queda vacío: así el cliente escribe directo sin borrar el cero
  const stepper = (val, attrs = '') =>
    `<div class="qty" ${attrs}><button type="button" data-d="-1" aria-label="Menos">−</button><input type="number" min="0" inputmode="numeric" enterkeyhint="done" placeholder="0" value="${val || ''}" aria-label="Cantidad"><button type="button" data-d="1" aria-label="Más">+</button></div>`;

  // Productos distintos: 3 sabores del mismo mini postre cuentan como 1
  const nProductos = () => new Set(cart.map(l => l.combo ? 'combo-' + l.combo : l.id)).size;

  function badge() {
    const n = nProductos();
    document.querySelectorAll('[data-cart] .badge').forEach(b => { b.textContent = n; b.classList.toggle('on', n > 0); });
    document.body.classList.toggle('con-pedido', n > 0);
    $('#daBarN').textContent = `Ver mi pedido · ${n} ${n === 1 ? 'producto' : 'productos'}`;
    $('#daBarT').textContent = DA.fmt(total());
  }

  function bloquear() { document.body.classList.toggle('lock', drawer.classList.contains('on') || pick.classList.contains('on')); }

  function abrir(e = 1) {
    cerrarPicker(); toast.classList.remove('on');
    if (cart.length && e === 1) medir('ver-pedido', { productos: nProductos(), total: total() });
    etapa = cart.length ? e : (etapa === 3 ? 3 : 1);
    pintar();
    drawer.classList.add('on'); ov.classList.add('on'); drawer.setAttribute('aria-hidden', 'false');
    drawer.focus({ preventScroll: true });
    bloquear();
  }
  function cerrar() {
    drawer.classList.remove('on'); drawer.setAttribute('aria-hidden', 'true');
    if (!pick.classList.contains('on')) ov.classList.remove('on');
    if (etapa === 3) etapa = 1;
    bloquear();
  }

  /* ───────── panel: etapas ───────── */
  function pintar() {
    drawer.querySelectorAll('.steps span').forEach(s => s.classList.toggle('on', +s.dataset.s <= etapa));
    $('#daCartT').textContent = etapa === 2 ? 'Tus datos' : etapa === 3 ? '¡Pedido listo!' : 'Tu pedido';
    if (etapa === 1) pintarLineas();
    else if (etapa === 2) pintarForm();
    else pintarListo();
    badge();
  }

  function pintarLineas() {
    if (!cart.length) {
      body.innerHTML = `<div class="empty"><b>Tu pedido está vacío</b>Agrega mini postres, pasabocas o un combo para empezar.<br><a href="#catalogo" class="btn btn-ghost" data-cerrar>Ver catálogo</a></div>`;
      foot.innerHTML = '';
      return;
    }
    // Una tarjeta por producto; sus sabores u opciones van como filas dentro
    const grupos = [];
    cart.forEach((l, i) => {
      const k = l.combo ? 'combo-' + l.combo : l.id;
      let g = grupos.find(x => x.k === k);
      if (!g) grupos.push(g = { k, items: [] });
      g.items.push({ l, i });
    });
    body.innerHTML = `<ul class="lines">${grupos.map(({ items }) => {
      const f = info(items[0].l), precios = [...new Set(items.map(x => unit(x.l)))];
      const sub = items.reduce((a, x) => a + unit(x.l) * x.l.qty, 0), combo = items[0].l.combo;
      return `<li class="line">
        <img src="${esc(f.img)}" alt="" loading="lazy">
        <div class="li"><h4>${esc(f.nombre)}</h4><small>${combo ? esc(f.det) : precios.length === 1 ? DA.fmt(precios[0]) + ' c/u' : 'Precio según opción'}</small></div>
        <div class="lt">${DA.fmt(sub)}</div>
        <div class="orows">${items.map(({ l, i }) => `<div class="orow">
          <span>${l.opt ? esc(l.opt) : 'Cantidad'}${precios.length > 1 ? `<small>${DA.fmt(unit(l))} c/u</small>` : ''}</span>
          ${stepper(l.qty, `data-i="${i}"`)}
          <button type="button" class="rm" data-rm="${i}" aria-label="Quitar ${esc(f.nombre + (l.opt ? ' ' + l.opt : ''))}">Quitar</button>
        </div>`).join('')}</div>
      </li>`;
    }).join('')}</ul>`;
    const { faltan, tips } = revisar();
    foot.innerHTML = `
      ${aviso ? `<div class="msg tip">${aviso}</div>` : ''}
      ${faltan.length ? `<div class="msg warn">Para continuar ajusta: <br>${faltan.join('<br>')}</div>` : ''}
      ${tips.map(t => `<div class="msg tip">${t}</div>`).join('')}
      <div class="tot"><span>Total estimado</span><b>${DA.fmt(total())}</b></div>
      <button type="button" class="btn btn-wa" data-ir="2" ${faltan.length ? 'disabled' : ''}>Continuar con mis datos</button>
      <p class="fine">El domicilio tiene un costo adicional según la ubicación.</p>`;
    aviso = '';
  }

  function pintarForm() {
    const min = iso(enDias(DIAS_MIN)), n = nProductos();
    body.innerHTML = `
      <form class="form" id="daForm" novalidate>
        <details class="resumen">
          <summary><span>${n} ${n === 1 ? 'producto' : 'productos'} · <b>${DA.fmt(total())}</b></span><span class="ver">Ver detalle</span></summary>
          ${cart.map(l => { const f = info(l); return `<div><span>${l.combo ? '' : l.qty + ' '}${esc(f.nombre)}${l.opt ? ' · ' + esc(l.opt) : ''}${l.combo && l.qty > 1 ? ' ×' + l.qty : ''}</span><span>${DA.fmt(unit(l) * l.qty)}</span></div>`; }).join('')}
          <button type="button" class="link" data-ir="1" style="justify-self:start">Editar pedido</button>
        </details>
        <label><span>Nombre y apellido <b>*</b></span><input name="nombre" autocomplete="name" enterkeyhint="next" required></label>
        <label><span>Celular / WhatsApp <b>*</b></span><input name="cel" type="tel" inputmode="tel" autocomplete="tel" enterkeyhint="next" required></label>
        <div class="row">
          <label><span>Fecha del evento <b>*</b></span><input name="fecha" type="date" min="${min}" required></label>
          <label><span>Hora de entrega</span><input name="hora" type="time"></label>
        </div>
        <div id="daFechaMsg"></div>
        <fieldset class="opts"><legend>¿Cómo lo recibes? <b>*</b></legend>
          <label><input type="radio" name="entrega" value="Domicilio"><span>Domicilio<small>Costo adicional según la ubicación</small></span></label>
          <label><input type="radio" name="entrega" value="Recoger"><span>Lo recojo<small>Te confirmamos el punto por WhatsApp</small></span></label>
        </fieldset>
        <label id="daDir"><span>Dirección y barrio <b>*</b></span><input name="dir" autocomplete="street-address" enterkeyhint="next"></label>
        ${hayCombos() ? '<label><span>Sabores para los mini postres del combo</span><input name="sabCombo" placeholder="Ej. 15 maracuyá y 15 Oreo" enterkeyhint="next"></label>' : ''}
        <label><span>Nota (opcional)</span><textarea name="nota" placeholder="Tipo de evento, indicaciones para el domicilio…"></textarea></label>
        <label class="chk"><input type="checkbox" name="recordar" ${datos.recordar ? 'checked' : ''}>Recordar mis datos en este dispositivo para el próximo pedido.</label>
        <label class="chk" id="daAcepto"><input type="checkbox" name="acepto"><span>Acepto las <a href="politicas.html" target="_blank" rel="noopener">políticas de pedido, abono y cancelación</a> y autorizo el uso de mis datos solo para gestionar mi pedido. <b>*</b></span></label>
        <div id="daErr"></div>
      </form>`;
    const f = $('#daForm');
    ['nombre', 'cel', 'dir', 'sabCombo', 'nota'].forEach(k => { if (f[k] && datos[k]) f[k].value = datos[k]; });
    if (datos.fecha && datos.fecha >= min) f.fecha.value = datos.fecha;
    if (datos.hora) f.hora.value = datos.hora;
    if (datos.entrega) f.querySelector(`[name=entrega][value="${datos.entrega}"]`).checked = true;
    avisoFecha(); verDir();
    f.addEventListener('input', e => {
      leer(); e.target.classList.remove('err');
      if (e.target.name === 'fecha') avisoFecha();
      if (e.target.name === 'entrega') { f.querySelector('.opts').classList.remove('err'); verDir(); }
      if (e.target.name === 'acepto') $('#daAcepto').classList.remove('err');
      if (!f.querySelector('.err')) $('#daErr').innerHTML = '';
    });
    f.addEventListener('submit', e => { e.preventDefault(); enviar(); });
    foot.innerHTML = `
      <div class="tot"><span>Total estimado</span><b>${DA.fmt(total())}</b></div>
      <button type="submit" form="daForm" class="btn btn-wa">${DA.waIcon}${app ? 'Preparar mi pedido' : 'Enviar pedido por WhatsApp'}</button>
      <p class="fine">${app ? `Copiamos tu pedido para que lo pegues en nuestro WhatsApp (${numeroWa}).` : 'Se abre WhatsApp con tu pedido.'} Te respondemos con el total y los datos para el abono del 50%, que reserva tu fecha.</p>`;
  }

  function verDir() {
    const f = $('#daForm'), dom = datos.entrega !== 'Recoger';
    $('#daDir').hidden = !dom;
    f.dir.required = dom;
    if (!dom) f.dir.classList.remove('err');
    if (!f.querySelector('.err')) $('#daErr').innerHTML = '';
  }

  function pintarListo() {
    const verMsg = `<details class="vermsg"><summary>Ver el mensaje</summary><textarea readonly rows="8">${esc(ultimoMsg)}</textarea></details>`;
    const confirma = `<p class="sub">Tu pedido queda confirmado con el <b>abono del 50%</b> y el <b>formulario de agendamiento</b> que te enviamos.</p>`;
    if (app) {
      body.innerHTML = `<div class="listo"><div class="ico">${DA.waIcon}</div><h3>${copiado ? '¡Pedido copiado!' : 'Copia tu pedido'}</h3>
        <p>${app} no deja abrir WhatsApp desde aquí. Envíanos el pedido así:</p>
        <ol class="pasos-wa"><li>${copiado ? 'Ya copiamos tu pedido.' : 'Toca <b>Copiar pedido</b>.'}</li><li>Abre WhatsApp y escríbenos al <b>${numeroWa}</b>.</li><li>Pega el mensaje y envíalo.</li></ol>
        ${confirma}${verMsg}</div>`;
      foot.innerHTML = `
        <button type="button" class="btn btn-wa" data-copiar>${copiado ? 'Copiar pedido otra vez' : 'Copiar pedido'}</button>
        <a class="btn btn-ghost" href="${esc(ultimoLink)}" target="_blank" rel="noopener">Intentar abrir WhatsApp</a>
        <button type="button" class="link" data-cerrar>Seguir viendo la página</button>`;
      return;
    }
    body.innerHTML = `<div class="listo"><div class="ico">${DA.waIcon}</div><h3>¡Gracias!</h3>
      <p>Abrimos WhatsApp con tu pedido. Envía el mensaje y te respondemos con el total.</p>
      ${confirma}
      <div class="msg ok" style="text-align:left">¿No se abrió WhatsApp? Ábrelo otra vez, o copia el pedido y pégalo en nuestro chat (${numeroWa}).</div>${verMsg}</div>`;
    foot.innerHTML = `
      <a class="btn btn-wa" href="${esc(ultimoLink)}" target="_blank" rel="noopener">${DA.waIcon}Abrir WhatsApp otra vez</a>
      <button type="button" class="btn btn-ghost" data-copiar>Copiar pedido</button>
      <button type="button" class="link" data-cerrar>Seguir viendo la página</button>`;
  }

  function leer() {
    const f = $('#daForm'); if (!f) return;
    ['nombre', 'cel', 'fecha', 'hora', 'dir', 'nota'].forEach(k => datos[k] = f[k].value.trim());
    datos.entrega = (f.querySelector('[name=entrega]:checked') || {}).value || '';
    if (f.sabCombo) datos.sabCombo = f.sabCombo.value.trim();
    datos.recordar = f.recordar.checked;
    datos.acepto = f.acepto.checked;
    const { acepto, ...guardables } = datos;
    if (datos.recordar) store.set(KEY_DATOS, guardables); else store.del(KEY_DATOS);
  }

  function avisoFecha() {
    const box = $('#daFechaMsg'), v = $('#daForm').fecha.value;
    box.innerHTML = v && v < iso(enDias(DIAS_IDEAL))
      ? `<div class="msg tip" style="margin-top:-4px">Para esta fecha te confirmamos disponibilidad por WhatsApp. Lo ideal es agendar con ${DIAS_IDEAL} días de anticipación.</div>`
      : '';
  }

  const fechaTxt = v => { const [y, m, d] = v.split('-').map(Number); const s = new Date(y, m - 1, d).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }); return s.charAt(0).toUpperCase() + s.slice(1); };
  const horaTxt = v => { let [h, m] = v.split(':').map(Number); const pm = h >= 12; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${pm ? 'p. m.' : 'a. m.'}`; };

  // Agrupa sabores y opciones bajo su producto: el mensaje queda corto y fácil de revisar
  function lineasPedido() {
    const L = [], vistos = new Set();
    cart.forEach(l => {
      if (l.combo) {
        const c = findCombo(l.combo);
        L.push(`• Combo ${c.id} (${c.n} personas)${l.qty > 1 ? ' × ' + l.qty : ''} — ${DA.fmt(unit(l) * l.qty)}`, `   ${c.items.join(' + ')}`);
        return;
      }
      if (vistos.has(l.id)) return;
      vistos.add(l.id);
      const p = DA.prod(l.id), grupo = cart.filter(x => x.id === l.id);
      const cant = grupo.reduce((a, x) => a + x.qty, 0), sub = grupo.reduce((a, x) => a + unit(x) * x.qty, 0);
      const precios = [...new Set(grupo.map(unit))];
      L.push(`• ${p.nombre} × ${cant} — ${DA.fmt(sub)}${precios.length === 1 ? ` (${DA.fmt(precios[0])} c/u)` : ''}`);
      if (grupo.some(x => x.opt)) L.push(`   ${grupo.map(x => `${x.qty} ${x.opt}`).join(', ')}`);
    });
    return L;
  }

  function mensaje(d) {
    const L = ['Hola Dulce Antojazo! Quiero hacer este pedido desde la página web:', '',
      `*Fecha:* ${fechaTxt(d.fecha)}${d.hora ? ' · ' + horaTxt(d.hora) : ''}`,
      `*Entrega:* ${d.entrega === 'Recoger' ? 'Lo recojo' : `Domicilio — ${d.dir}`}`,
      `*Cliente:* ${d.nombre} · ${d.cel}`, '', '*PEDIDO*', ...lineasPedido()];
    if (hayCombos() && d.sabCombo) L.push(`Sabores para los combos: ${d.sabCombo}`);
    L.push('', `*Total estimado: ${DA.fmt(total())}*${d.entrega === 'Domicilio' ? ' (sin domicilio)' : ''}`);
    if (d.nota) L.push(`Nota: ${d.nota}`);
    L.push('', 'Acepté las políticas de pedido, abono y cancelación de la página.', 'Quedo pendiente del total y los datos para el abono del 50%.');
    return L.join('\n');
  }

  // execCommand primero: funciona en los navegadores de las apps, donde navigator.clipboard suele fallar
  function copiar(txt) {
    let ok = false;
    try {
      const t = document.createElement('textarea');
      t.value = txt; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(t); t.select(); t.setSelectionRange(0, txt.length);
      ok = document.execCommand('copy'); t.remove();
    } catch {}
    if (!ok && navigator.clipboard) navigator.clipboard.writeText(txt).then(() => {}, () => {});
    return ok;
  }

  function enviar() {
    leer();
    const f = $('#daForm'), malos = [];
    ['nombre', 'cel', 'fecha'].forEach(k => { if (!datos[k]) malos.push(f[k]); });
    if (!datos.entrega) malos.push(f.querySelector('.opts'));
    else if (datos.entrega === 'Domicilio' && !datos.dir) malos.push(f.dir);
    if (!datos.acepto) malos.push($('#daAcepto'));
    if (datos.cel && datos.cel.replace(/\D/g, '').length < 10) malos.push(f.cel);
    if (datos.fecha && datos.fecha < iso(enDias(DIAS_MIN))) malos.push(f.fecha);
    f.querySelectorAll('.err').forEach(x => x.classList.remove('err'));
    if (malos.length) {
      malos.forEach(x => x.classList.add('err'));
      const fechaMala = malos.includes(f.fecha) && datos.fecha;
      $('#daErr').innerHTML = `<div class="msg warn">${fechaMala ? `La fecha debe ser desde el ${fechaTxt(iso(enDias(DIAS_MIN))).toLowerCase()}. ` : ''}${!datos.acepto ? 'Debes aceptar las políticas para enviar el pedido. ' : ''}Revisa los campos marcados${malos.includes(f.cel) && datos.cel ? ' (el celular debe tener 10 dígitos)' : ''}.</div>`;
      const foco = malos[0].matches('input, textarea') ? malos[0] : malos[0].querySelector('input');
      foco.focus();
      return;
    }
    ultimoMsg = mensaje(datos);
    ultimoLink = DA.link(ultimoMsg);
    if (app) copiado = copiar(ultimoMsg);
    else window.open(ultimoLink, '_blank', 'noopener');
    medir('enviar-pedido', { total: total(), productos: nProductos(), entrega: datos.entrega, navegador: app || 'normal', forma: app ? 'copiado' : 'whatsapp' });
    cart = []; guardar();
    etapa = 3; pintar(); body.scrollTop = 0;
  }

  /* ───────── selector de sabores / opciones ───────── */
  let pk = null;

  function elegir(id, objetivo = 0) {
    const p = DA.prod(id); if (!p) return;
    toast.classList.remove('on');
    const filas = p.sabores ? DA.sabores.map(n => ({ n })) : p.opciones ? p.opciones : [{ n: null }];
    const unica = filas.length === 1;
    pk = { p, filas, objetivo: +objetivo || 0, q: filas.map(() => unica ? Math.max(p.min || 1, objetivo || 0) : 0) };
    pick.innerHTML = `
      <div class="pk-head"><img src="${esc(DA.img + p.img)}" alt=""><div><h3>${esc(p.nombre)}</h3><p>${esc(p.precios || p.nota || '')}</p></div><button type="button" class="x" data-cerrar aria-label="Cerrar">×</button></div>
      <div class="pk-body">
        ${unica ? '' : `<p class="pk-intro">${p.sabores ? `Toca <b>+</b> o escribe cuántos quieres de cada sabor${p.minSabor ? ` (mínimo ${p.minSabor} por sabor)` : ''}.` : 'Toca <b>+</b> o escribe las cantidades.'}</p>`}
        ${filas.map((f, i) => `<div class="pk-row"><span>${f.n ? esc(f.n) : 'Cantidad'}${f.precio ? `<small>${DA.fmt(f.precio)}${f.mayor ? ` · más de ${p.desde - 1}: ${DA.fmt(f.mayor)}` : ''}</small>` : ''}</span>${stepper(pk.q[i], `data-f="${i}"`)}</div>`).join('')}
      </div>
      <div class="pk-foot"><div id="daPkMsg"></div><div class="tot"><span id="daPkN"></span><b id="daPkT"></b></div><button type="button" class="btn btn-wa" data-agregar>Agregar al pedido</button></div>`;
    totalesPicker();
    pick.classList.add('on'); ov.classList.add('on'); pick.setAttribute('aria-hidden', 'false');
    // Se enfoca la ventana y no un campo: en el celular no se abre el teclado hasta que el cliente lo pida
    pick.focus({ preventScroll: true });
    bloquear();
  }

  function totalesPicker() {
    const { p, filas, q, objetivo } = pk;
    const n = q.reduce((a, b) => a + b, 0), enCarrito = totalProd(p.id), t = n + enCarrito;
    const sub = filas.reduce((a, f, i) => a + q[i] * precio(p, f.n, t), 0);
    $('#daPkN').textContent = `${n} und${enCarrito ? ` (+${enCarrito} ya en tu pedido)` : ''}`;
    $('#daPkT').textContent = DA.fmt(sub);
    const cortos = p.minSabor ? filas.filter((f, i) => q[i] > 0 && q[i] + enLinea(p.id, f.n) < p.minSabor).map(f => f.n) : [];
    let msg = '', error = false;
    if (cortos.length) {
      error = true;
      msg = `<div class="msg warn" style="margin:0">Mínimo ${p.minSabor} por sabor: ajusta ${esc(cortos.join(', '))}.${DA.prod('degustacion') ? ' ¿Solo quieres probarlos? <button type="button" class="link" data-add="degustacion" style="font-size:inherit">Pide una degustación</button>' : ''}</div>`;
    } else if (n && p.min && t < p.min) {
      error = true;
      msg = `<div class="msg warn" style="margin:0">Pedido mínimo ${p.min} und${enCarrito ? ` (ya tienes ${enCarrito} en tu pedido)` : ''}.</div>`;
    } else if (objetivo && n !== objetivo) msg = `<div class="msg tip" style="margin:0">Llevas ${n} de ${objetivo}.</div>`;
    else if (n && p.desde && t < p.desde) {
      const o = p.opciones ? p.opciones.find(x => x.mayor) : p;
      if (o && o.mayor) msg = `<div class="msg tip" style="margin:0">Desde ${p.desde} und el precio baja a ${DA.fmt(o.mayor)} c/u.</div>`;
    }
    $('#daPkMsg').innerHTML = msg;
    pick.querySelector('[data-agregar]').disabled = n === 0 || error;
  }

  function cerrarPicker() {
    pick.classList.remove('on'); pick.setAttribute('aria-hidden', 'true');
    if (!drawer.classList.contains('on')) ov.classList.remove('on');
    bloquear();
  }

  function agregarPicker() {
    const { p, filas, q } = pk;
    if (pick.querySelector('[data-agregar]').disabled) return;
    filas.forEach((f, i) => {
      if (!q[i]) return;
      const l = cart.find(x => x.id === p.id && (x.opt || null) === f.n);
      if (l) l.qty += q[i]; else cart.push({ id: p.id, opt: f.n, qty: q[i] });
    });
    guardar(); cerrarPicker(); avisar(`Agregado: ${p.nombre}`);
    medir('agregar-producto', { producto: p.nombre, unidades: q.reduce((a, b) => a + b, 0) });
  }

  function agregarCombo(id) {
    const c = findCombo(id); if (!c) return;
    const l = cart.find(x => x.combo === id);
    if (l) l.qty++; else cart.push({ combo: id, qty: 1 });
    guardar(); avisar(`Agregado: Combo ${id}`);
    medir('agregar-combo', { combo: `${id} (${c.n} personas)` });
  }

  function mensajeMinimo(l, m) {
    const p = DA.prod(l.id);
    return minLinea(l) === m && p.minSabor
      ? `El mínimo es ${m} por sabor. Si no lo quieres, toca <b>Quitar</b>.`
      : `El pedido mínimo de ${esc(p.nombre)} es ${p.min} und. Si no lo quieres, toca <b>Quitar</b>.`;
  }

  let tt;
  function avisar(txt) {
    badge();
    document.querySelectorAll('.cart-btn[data-cart], #daBar').forEach(b => { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); });
    toast.querySelector('span').textContent = txt;
    toast.classList.add('on');
    clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 3200);
  }

  /* ───────── teclado del celular ───────── */
  // Mide cuánto tapa el teclado y lo publica en --kb; body.kb compacta las ventanas mientras se escribe
  const vv = window.visualViewport;
  if (vv && tactil) {
    let alto = vv.height;
    const ajustar = () => {
      alto = Math.max(alto, vv.height);
      const tapa = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      document.documentElement.style.setProperty('--kb', tapa + 'px');
      document.body.classList.toggle('kb', vv.height < alto * 0.75);
    };
    vv.addEventListener('resize', ajustar);
    vv.addEventListener('scroll', ajustar);
    window.addEventListener('orientationchange', () => setTimeout(() => { alto = vv.height; ajustar(); }, 400));
  }

  document.addEventListener('focusin', e => {
    const el = e.target;
    if (!el.matches || !el.matches('.picker input, .drawer input, .drawer textarea')) return;
    if (el.matches('.qty input')) setTimeout(() => { try { el.select(); } catch {} }, 0);
    // Espera a que el teclado termine de subir y deja el campo en el centro de lo visible
    setTimeout(() => { if (document.activeElement === el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 350);
  });

  /* ───────── eventos ───────── */
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-add],[data-combo],[data-cart],[data-cerrar],[data-ir],[data-rm],[data-d],[data-agregar],[data-copiar]');
    if (!t) { if (e.target === ov) { cerrarPicker(); cerrar(); } return; }
    if (t.dataset.add) { e.preventDefault(); elegir(t.dataset.add, t.dataset.obj); }
    else if (t.dataset.combo) { e.preventDefault(); agregarCombo(t.dataset.combo); }
    else if (t.hasAttribute('data-cart')) { e.preventDefault(); abrir(1); }
    else if (t.hasAttribute('data-cerrar')) { if (pick.contains(t)) cerrarPicker(); else cerrar(); }
    else if (t.dataset.ir) {
      if (etapa === 2) leer();
      if (t.dataset.ir === '2') medir('continuar-datos', { productos: nProductos(), total: total() });
      etapa = +t.dataset.ir; pintar(); body.scrollTop = 0;
    }
    else if (t.dataset.rm) { cart.splice(+t.dataset.rm, 1); guardar(); pintar(); }
    else if (t.hasAttribute('data-agregar')) agregarPicker();
    else if (t.hasAttribute('data-copiar')) {
      const ok = copiar(ultimoMsg);
      medir('copiar-pedido', { navegador: app || 'normal', ok });
      if (ok) { copiado = true; t.textContent = '¡Copiado!'; setTimeout(() => { t.textContent = app ? 'Copiar pedido otra vez' : 'Copiar pedido'; }, 2000); }
      else { const d = $('.vermsg'); if (d) { d.open = true; d.querySelector('textarea').select(); } t.textContent = 'Mantén presionado el mensaje para copiarlo'; }
    }
    else if (t.dataset.d) {
      const box = t.closest('.qty'), inp = box.querySelector('input'), d = +t.dataset.d;
      if (box.dataset.f !== undefined) {
        const i = +box.dataset.f, s = paso(pk.p), p = pk.p, f = pk.filas[i];
        // Mínimo de esta fila: por sabor, o el del producto si solo hay una fila
        const m = p.minSabor ? Math.max(0, p.minSabor - enLinea(p.id, f.n))
          : pk.filas.length === 1 ? Math.max(1, (p.min || 1) - totalProd(p.id)) : 0;
        let v = d > 0 ? Math.floor(pk.q[i] / s) * s + s : Math.ceil(pk.q[i] / s) * s - s;
        if (d > 0 && v < m) v = m;
        if (d < 0 && v < m) v = p.minSabor ? 0 : m;
        pk.q[i] = Math.max(0, v);
        inp.value = pk.q[i] || ''; totalesPicker();
      } else {
        const l = cart[+box.dataset.i], s = l.combo ? 1 : paso(DA.prod(l.id));
        const v = d > 0 ? Math.floor(l.qty / s) * s + s : Math.ceil(l.qty / s) * s - s;
        const m = l.combo ? 1 : minPermitido(l);
        if (v < m) aviso = mensajeMinimo(l, m);
        l.qty = Math.max(m, v);
        guardar(); pintar();
      }
    }
  });

  // Clics en los botones de WhatsApp de la página (sin pasar por el carrito)
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-wa]'); if (!a) return;
    medir('whatsapp-directo', { lugar: a.closest('nav') ? 'menu' : a.closest('.hero') ? 'inicio' : a.classList.contains('float') ? 'flotante' : 'final' });
  });

  document.addEventListener('input', e => {
    const box = e.target.closest('.qty[data-f]'); if (!box || !pk) return;
    pk.q[+box.dataset.f] = Math.max(0, parseInt(e.target.value) || 0); totalesPicker();
  });
  document.addEventListener('change', e => {
    const box = e.target.closest('.qty[data-i]'); if (!box) return;
    // Campo vacío al salir: se deja como estaba; solo un 0 escrito a propósito quita el producto
    if (e.target.value.trim() === '') { pintar(); return; }
    const l = cart[+box.dataset.i], v = parseInt(e.target.value) || 0, m = l.combo ? 1 : minPermitido(l);
    if (v < 1) cart.splice(+box.dataset.i, 1);
    else { if (v < m) aviso = mensajeMinimo(l, m); l.qty = Math.max(m, v); }
    guardar(); pintar();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches && e.target.matches('.qty input')) { e.target.blur(); return; }
    if (e.key !== 'Escape') return;
    if (pick.classList.contains('on')) cerrarPicker(); else if (drawer.classList.contains('on')) cerrar();
  });
  window.addEventListener('storage', e => { if (e.key === KEY) { cart = limpiar(store.get(KEY, [])); pintar(); } });

  document.querySelectorAll('.cart-btn[data-cart]').forEach(b => { if (!b.querySelector('svg')) b.insertAdjacentHTML('afterbegin', icoBolsa); });
  badge();
  window.Carrito = { abrir, elegir, agregarCombo };
})();

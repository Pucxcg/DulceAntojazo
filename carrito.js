/* Carrito de pedido → formulario → WhatsApp. Depende de datos.js (DA). */
(() => {
  const KEY = 'da_carrito', KEY_DATOS = 'da_datos';
  const DIAS_MIN = 2, DIAS_IDEAL = 5;

  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    del(k) { try { localStorage.removeItem(k); } catch {} },
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const enDias = n => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
  const icoBolsa = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>';

  const findCombo = id => {
    for (const n in DA.combos) { const c = DA.combos[n].find(x => x.id === id); if (c) return { ...c, n: +n }; }
  };
  const esFinde = p => DA.finde.includes(p);
  const paso = p => p.paso || (esFinde(p) ? 1 : 5);
  const opcion = (p, n) => p.opciones && p.opciones.find(o => o.n === n);

  const limpiar = arr => (Array.isArray(arr) ? arr : [])
    .filter(l => l && typeof l === 'object')
    .map(l => ({ ...l, qty: Math.floor(Number(l.qty)) }))
    .filter(l => l.qty > 0 && (l.combo ? findCombo(l.combo) : DA.prod(l.id)));
  let cart = limpiar(store.get(KEY, []));
  let datos = store.get(KEY_DATOS, {});
  let etapa = 1, ultimoLink = '', aviso = '';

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
    <aside class="drawer" id="daCart" role="dialog" aria-modal="true" aria-labelledby="daCartT" aria-hidden="true">
      <div class="d-head"><h2 id="daCartT">Tu pedido</h2><button class="x" type="button" data-cerrar aria-label="Cerrar">×</button></div>
      <div class="steps"><span data-s="1"><i>1</i>Pedido</span><span data-s="2"><i>2</i>Tus datos</span><span data-s="3"><i>3</i>Enviado</span></div>
      <div class="d-body" id="daBody"></div>
      <div class="d-foot" id="daFoot"></div>
    </aside>
    <div class="picker" id="daPick" role="dialog" aria-modal="true" aria-hidden="true"></div>
    <div class="toast" id="daToast" role="status"><span></span><button type="button" data-cart>Ver pedido</button></div>`);

  const $ = s => document.querySelector(s);
  const ov = $('#daOv'), drawer = $('#daCart'), body = $('#daBody'), foot = $('#daFoot'), pick = $('#daPick'), toast = $('#daToast');

  const stepper = (val, attrs = '') =>
    `<div class="qty" ${attrs}><button type="button" data-d="-1" aria-label="Menos">−</button><input type="number" min="0" inputmode="numeric" value="${val}" aria-label="Cantidad"><button type="button" data-d="1" aria-label="Más">+</button></div>`;

  function badge() {
    const n = cart.length;
    document.querySelectorAll('[data-cart] .badge').forEach(b => { b.textContent = n; b.classList.toggle('on', n > 0); });
  }

  function bloquear() { document.body.classList.toggle('lock', drawer.classList.contains('on') || pick.classList.contains('on')); }

  function abrir(e = 1) {
    cerrarPicker();
    etapa = cart.length ? e : (etapa === 3 ? 3 : 1);
    pintar();
    drawer.classList.add('on'); ov.classList.add('on'); drawer.setAttribute('aria-hidden', 'false');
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
    body.innerHTML = `<ul class="lines">${cart.map((l, i) => {
      const f = info(l), u = unit(l);
      return `<li class="line">
        <img src="${esc(f.img)}" alt="" loading="lazy">
        <div><h4>${esc(f.nombre)}</h4><small>${esc(f.det)}</small><small>${DA.fmt(u)} ${l.combo ? '' : 'c/u'}</small></div>
        <div><div class="lt">${DA.fmt(u * l.qty)}</div><button type="button" class="rm" data-rm="${i}">Quitar</button></div>
        ${stepper(l.qty, `data-i="${i}"`)}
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
    const min = iso(enDias(DIAS_MIN));
    body.innerHTML = `
      <form class="form" id="daForm" novalidate>
        <div class="resumen">${cart.map(l => { const f = info(l); return `<div><span>${l.combo ? '' : l.qty + ' '}${esc(f.nombre)}${l.opt ? ' · ' + esc(l.opt) : ''}${l.combo && l.qty > 1 ? ' ×' + l.qty : ''}</span><span>${DA.fmt(unit(l) * l.qty)}</span></div>`; }).join('')}
          <div><span><b style="color:var(--txt)">Total estimado</b></span><span><b>${DA.fmt(total())}</b></span></div>
          <button type="button" class="link" data-ir="1" style="justify-self:start">Editar pedido</button>
        </div>
        <label><span>Nombre y apellido <b>*</b></span><input name="nombre" autocomplete="name" required></label>
        <label><span>Celular / WhatsApp <b>*</b></span><input name="cel" type="tel" inputmode="tel" autocomplete="tel" required></label>
        <div class="row">
          <label><span>Fecha del evento <b>*</b></span><input name="fecha" type="date" min="${min}" required></label>
          <label><span>Hora de entrega</span><input name="hora" type="time"></label>
        </div>
        <div id="daFechaMsg"></div>
        <fieldset class="opts"><legend>¿Cómo lo recibes? <b>*</b></legend>
          <label><input type="radio" name="entrega" value="Domicilio"><span>Domicilio<small>Costo adicional según la ubicación</small></span></label>
          <label><input type="radio" name="entrega" value="Recoger"><span>Lo recojo<small>Te confirmamos el punto por WhatsApp</small></span></label>
        </fieldset>
        <label id="daDir"><span>Dirección y barrio <b>*</b></span><input name="dir" autocomplete="street-address"></label>
        ${hayCombos() ? '<label><span>Sabores para los mini postres del combo</span><input name="sabCombo" placeholder="Ej. 15 maracuyá y 15 Oreo"></label>' : ''}
        <label><span>Nota (opcional)</span><textarea name="nota" placeholder="Tipo de evento, indicaciones para el domicilio…"></textarea></label>
        <label class="chk"><input type="checkbox" name="recordar" ${datos.recordar ? 'checked' : ''}>Recordar mis datos en este dispositivo para el próximo pedido.</label>
        <label class="chk" id="daAcepto"><input type="checkbox" name="acepto"><span>Acepto las <a href="politicas.html" target="_blank" rel="noopener">políticas de pedido, abono y cancelación</a> y autorizo el uso de mis datos solo para gestionar mi pedido. <b>*</b></span></label>
        <div id="daErr"></div>
      </form>`;
    const form = $('#daForm'), f = form;
    ['nombre', 'cel', 'dir', 'sabCombo', 'nota'].forEach(k => { if (form[k] && datos[k]) form[k].value = datos[k]; });
    if (datos.fecha && datos.fecha >= min) form.fecha.value = datos.fecha;
    if (datos.hora) form.hora.value = datos.hora;
    if (datos.entrega) form.querySelector(`[name=entrega][value="${datos.entrega}"]`).checked = true;
    avisoFecha(); verDir();
    form.addEventListener('input', e => {
      leer(); e.target.classList.remove('err');
      if (e.target.name === 'fecha') avisoFecha();
      if (e.target.name === 'entrega') { f.querySelector('.opts').classList.remove('err'); verDir(); }
      if (e.target.name === 'acepto') $('#daAcepto').classList.remove('err');
      if (!f.querySelector('.err')) $('#daErr').innerHTML = '';
    });
    form.addEventListener('submit', e => { e.preventDefault(); enviar(); });
    foot.innerHTML = `
      <div class="tot"><span>Total estimado</span><b>${DA.fmt(total())}</b></div>
      <button type="submit" form="daForm" class="btn btn-wa">${DA.waIcon}Enviar pedido por WhatsApp</button>
      <p class="fine">Se abre WhatsApp con tu pedido. Te respondemos con el total y los datos para el abono del 50%, que reserva tu fecha.</p>`;
  }

  function verDir() {
    const f = $('#daForm'), dom = datos.entrega !== 'Recoger';
    $('#daDir').hidden = !dom;
    f.dir.required = dom;
    if (!dom) f.dir.classList.remove('err');
    if (!f.querySelector('.err')) $('#daErr').innerHTML = '';
  }

  function pintarListo() {
    body.innerHTML = `<div class="listo"><div class="ico">${DA.waIcon}</div><h3>¡Gracias!</h3>
      <p>Abrimos WhatsApp con tu pedido. Envía el mensaje y te respondemos con el total.</p>
      <p style="margin-top:10px">Tu pedido queda confirmado cuando haces el <b>abono del 50%</b> y llenas el <b>formulario de agendamiento</b> que te enviamos.</p>
      <div class="msg ok" style="text-align:left">¿No se abrió WhatsApp? Toca el botón de abajo para intentarlo otra vez.</div></div>`;
    foot.innerHTML = `
      <a class="btn btn-wa" href="${esc(ultimoLink)}" target="_blank" rel="noopener">${DA.waIcon}Abrir WhatsApp otra vez</a>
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

  function mensaje(d) {
    const L = ['Hola Dulce Antojazo! Quiero hacer este pedido desde la página web:', '', '*PEDIDO*'];
    cart.forEach(l => {
      const u = unit(l);
      if (l.combo) {
        const c = findCombo(l.combo);
        L.push(`• ${l.qty > 1 ? l.qty + ' × ' : ''}Combo ${c.id} (${c.n} personas) — ${DA.fmt(u * l.qty)}`, `   ${c.items.join(' + ')}`);
      } else {
        const p = DA.prod(l.id);
        L.push(`• ${l.qty} ${p.nombre}${l.opt ? ' · ' + l.opt : ''} — ${DA.fmt(u * l.qty)} (${DA.fmt(u)} c/u)`);
      }
    });
    L.push('', `*Total estimado: ${DA.fmt(total())}*${d.entrega === 'Domicilio' ? ' (sin domicilio)' : ''}`, '', '*DATOS DE ENTREGA*',
      `Nombre: ${d.nombre}`, `Celular: ${d.cel}`, `Fecha: ${fechaTxt(d.fecha)}${d.hora ? ' · ' + horaTxt(d.hora) : ''}`,
      `Entrega: ${d.entrega === 'Recoger' ? 'Lo recojo' : 'Domicilio'}`);
    if (d.entrega === 'Domicilio') L.push(`Dirección: ${d.dir}`);
    if (hayCombos() && d.sabCombo) L.push(`Sabores del combo: ${d.sabCombo}`);
    if (d.nota) L.push(`Nota: ${d.nota}`);
    L.push('', 'Acepté las políticas de pedido, abono y cancelación de la página.', 'Quedo pendiente del total y los datos para el abono del 50%.');
    return L.join('\n');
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
    ultimoLink = DA.link(mensaje(datos));
    window.open(ultimoLink, '_blank', 'noopener');
    cart = []; guardar();
    etapa = 3; pintar();
  }

  /* ───────── selector de sabores / opciones ───────── */
  let pk = null;

  function elegir(id, objetivo = 0) {
    const p = DA.prod(id); if (!p) return;
    const filas = p.sabores ? DA.sabores.map(n => ({ n })) : p.opciones ? p.opciones : [{ n: null }];
    const unica = filas.length === 1;
    pk = { p, filas, objetivo: +objetivo || 0, q: filas.map(() => unica ? Math.max(p.min || 1, objetivo || 0) : 0) };
    pick.innerHTML = `
      <div class="pk-head"><img src="${esc(DA.img + p.img)}" alt=""><div><h3>${esc(p.nombre)}</h3><p>${esc(p.precios || p.nota || '')}</p></div><button type="button" class="x" data-cerrar aria-label="Cerrar">×</button></div>
      <div class="pk-body">
        ${unica ? '' : `<p style="font-size:.85rem;color:var(--mut)">${p.sabores ? `Elige cuántos quieres de cada sabor${p.minSabor ? ` (mínimo ${p.minSabor} por sabor)` : ''}.` : 'Elige las cantidades.'}</p>`}
        ${filas.map((f, i) => `<div class="pk-row"><span>${f.n ? esc(f.n) : 'Cantidad'}${f.precio ? `<small>${DA.fmt(f.precio)}${f.mayor ? ` · más de ${p.desde - 1}: ${DA.fmt(f.mayor)}` : ''}</small>` : ''}</span>${stepper(pk.q[i], `data-f="${i}"`)}</div>`).join('')}
      </div>
      <div class="pk-foot"><div id="daPkMsg"></div><div class="tot"><span id="daPkN"></span><b id="daPkT"></b></div><button type="button" class="btn btn-wa" data-agregar>Agregar al pedido</button></div>`;
    totalesPicker();
    pick.classList.add('on'); ov.classList.add('on'); pick.setAttribute('aria-hidden', 'false');
    bloquear();
    if (!unica) pick.querySelector('.pk-body input').focus({ preventScroll: true });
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

  const enLinea = (id, opt) => { const l = cart.find(x => x.id === id && (x.opt || null) === opt); return l ? l.qty : 0; };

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
  }

  function agregarCombo(id) {
    const c = findCombo(id); if (!c) return;
    const l = cart.find(x => x.combo === id);
    if (l) l.qty++; else cart.push({ combo: id, qty: 1 });
    guardar(); avisar(`Agregado: Combo ${id}`);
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
    document.querySelectorAll('[data-cart].cart-btn').forEach(b => { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); });
    toast.querySelector('span').textContent = txt;
    toast.classList.add('on');
    clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 3200);
  }

  /* ───────── eventos ───────── */
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-add],[data-combo],[data-cart],[data-cerrar],[data-ir],[data-rm],[data-d],[data-agregar]');
    if (!t) { if (e.target === ov) { cerrarPicker(); cerrar(); } return; }
    if (t.dataset.add) { e.preventDefault(); elegir(t.dataset.add, t.dataset.obj); }
    else if (t.dataset.combo) { e.preventDefault(); agregarCombo(t.dataset.combo); }
    else if (t.hasAttribute('data-cart')) { e.preventDefault(); toast.classList.remove('on'); abrir(1); }
    else if (t.hasAttribute('data-cerrar')) { if (pick.contains(t)) cerrarPicker(); else cerrar(); }
    else if (t.dataset.ir) { if (etapa === 2) leer(); etapa = +t.dataset.ir; pintar(); body.scrollTop = 0; }
    else if (t.dataset.rm) { cart.splice(+t.dataset.rm, 1); guardar(); pintar(); }
    else if (t.hasAttribute('data-agregar')) agregarPicker();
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
        inp.value = pk.q[i]; totalesPicker();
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

  document.addEventListener('input', e => {
    const box = e.target.closest('.qty[data-f]'); if (!box || !pk) return;
    pk.q[+box.dataset.f] = Math.max(0, parseInt(e.target.value) || 0); totalesPicker();
  });
  document.addEventListener('change', e => {
    const box = e.target.closest('.qty[data-i]'); if (!box) return;
    const l = cart[+box.dataset.i], v = parseInt(e.target.value) || 0, m = l.combo ? 1 : minPermitido(l);
    if (v < 1) cart.splice(+box.dataset.i, 1);
    else { if (v < m) aviso = mensajeMinimo(l, m); l.qty = Math.max(m, v); }
    guardar(); pintar();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (pick.classList.contains('on')) cerrarPicker(); else if (drawer.classList.contains('on')) cerrar();
  });
  window.addEventListener('storage', e => { if (e.key === KEY) { cart = limpiar(store.get(KEY, [])); pintar(); } });

  document.querySelectorAll('.cart-btn[data-cart]').forEach(b => { if (!b.querySelector('svg')) b.insertAdjacentHTML('afterbegin', icoBolsa); });
  badge();
  window.Carrito = { abrir, elegir, agregarCombo };
})();

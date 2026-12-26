// Cenas 3D: o bairro (carteira inteira) e a maquete de um imóvel.
// Só desenha quando algo muda, para não gastar bateria.
window.Cena = (() => {
  const M = {}; // materiais por cor
  const mat = (c, o) => {
    const k = c + (o || '');
    return M[k] || (M[k] = new THREE.MeshLambertMaterial({ color: c, transparent: !!o, opacity: o || 1, depthWrite: !o }));
  };
  const box = (g, w, h, d, x, y, z, c, o) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, o));
    m.position.set(x, y + h / 2, z); m.castShadow = !o; m.receiveShadow = true; g.add(m); return m;
  };
  const cil = (g, r1, r2, h, x, y, z, c, n) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n || 14), mat(c));
    m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; g.add(m); return m;
  };
  const bola = (g, r, x, y, z, c) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat(c));
    m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;
  };
  const arvore = (g, x, z, e = 1) => {
    cil(g, .1 * e, .14 * e, .9 * e, x, 0, z, '#8a6a4f', 7);
    bola(g, .62 * e, x, 1.25 * e, z, '#4f9d69'); bola(g, .42 * e, x + .3 * e, 1.6 * e, z + .1, '#6cb57f');
  };
  const coqueiro = (g, x, z) => {
    cil(g, .07, .12, 2.6, x, 0, z, '#9b7a58', 7);
    for (let i = 0; i < 7; i++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(.16, 1.3, 4), mat('#3f8f5b')), a = i / 7 * 6.283;
      f.position.set(x + Math.cos(a) * .55, 2.5, z + Math.sin(a) * .55);
      f.rotation.set(Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9); f.castShadow = true; g.add(f);
    }
  };
  const carro = (g, x, z, c, r = 0) => {
    const k = new THREE.Group();
    box(k, 1.75, .55, 4, 0, .3, 0, c); box(k, 1.5, .5, 2.1, 0, .85, .15, '#23364d');
    box(k, 1.52, .08, 1.9, 0, 1.33, .15, c);
    for (const a of [-1, 1]) for (const b of [-1.25, 1.25]) {
      const w = cil(k, .34, .34, .22, a * .82, .2, b, '#1c222b'); w.rotation.z = Math.PI / 2;
    }
    k.position.set(x, 0, z); k.rotation.y = r; g.add(k); return k;
  };

  // --- palco comum: câmera orbital, luz, rótulos em HTML ---
  function palco(el, { dist, alvo = [0, 0, 0], teta = .7, fi = .95, sombra = 20, min = .45, max = 1.7, girar = '' }) {
    el.innerHTML = '';
    const cv = document.createElement('canvas'), rot = document.createElement('div');
    rot.className = 'rotulos'; cv.setAttribute('aria-label', girar); cv.setAttribute('role', 'img'); el.append(cv, rot);
    let R;
    try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); }
    catch { el.innerHTML = '<p class="sem3d">Este aparelho não conseguiu abrir a visão 3D. O resto do site funciona normalmente.</p>'; return null; }
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(32, 1, .1, 600);
    const ceu = new THREE.HemisphereLight('#eaf4ff', '#b9b2a4', 1.7), sol = new THREE.DirectionalLight('#fff3dc', 2.4);
    sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0006; sol.shadow.normalBias = .04;
    Object.assign(sol.shadow.camera, { left: -sombra, right: sombra, top: sombra, bottom: -sombra, near: 1, far: sombra * 6 });
    sol.position.set(-sombra, sombra * 1.6, sombra * .8); S.add(ceu, sol, sol.target);
    const A = new THREE.Vector3(...alvo); let t = teta, f = fi, d = 1, ped = 0, vivo = true, ajuste = 1;
    const etiquetas = [];
    const desenha = () => {
      ped = 0; if (!vivo) return;
      const r = dist * d * ajuste;
      C.position.set(A.x + r * Math.sin(f) * Math.sin(t), A.y + r * Math.cos(f), A.z + r * Math.sin(f) * Math.cos(t));
      C.lookAt(A); R.render(S, C);
      const w = el.clientWidth, h = el.clientHeight, v = new THREE.Vector3();
      for (const e of etiquetas) {
        v.copy(e.p).project(C);
        e.el.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px) translate(-50%,-100%)`;
        e.el.style.zIndex = Math.round((1 - v.z) * 1e5);
      }
    };
    const pede = () => { if (!ped) ped = requestAnimationFrame(desenha); };
    const mede = () => {
      const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
      R.setSize(w, h, false); C.aspect = w / h; ajuste = Math.max(1, 1.45 / C.aspect); C.updateProjectionMatrix(); pede();
    };
    const obs = new ResizeObserver(mede); obs.observe(el);
    // arrastar gira; dois dedos aproximam; a rolagem da página continua livre
    const dedos = new Map(); let andou = 0, abre = 0;
    cv.onpointerdown = e => { dedos.set(e.pointerId, [e.clientX, e.clientY]); andou = 0; abre = 0; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => {
      const p = dedos.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]);
      if (dedos.size === 2) {
        const [a, b] = [...dedos.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (abre) zoom(abre / q); abre = q; andou = 99; return;
      }
      andou += Math.abs(dx) + Math.abs(dy); t -= dx * .008; f = Math.min(1.42, Math.max(.05, f - dy * .006)); pede();
    };
    cv.onpointerup = cv.onpointercancel = e => {
      dedos.delete(e.pointerId); abre = 0;
      if (e.type === 'pointerup' && andou < 6 && api.toque) {
        const b = cv.getBoundingClientRect(), r = new THREE.Raycaster();
        r.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), C);
        for (const h of r.intersectObjects(S.children, true)) { let o = h.object; while (o && !o.userData.id) o = o.parent; if (o) { api.toque(o.userData.id); break; } }
      }
    };
    const zoom = k => { d = Math.min(max, Math.max(min, d * k)); pede(); };
    const api = {
      S, sol, ceu, pede, zoom, toque: null,
      gira: a => { t += a; pede(); },
      vista: (a, b) => { t = a; f = b; pede(); },
      rotulo: (x, y, z, e) => { rot.append(e); etiquetas.push({ el: e, p: new THREE.Vector3(x, y, z) }); pede(); },
      rotulos: s => { rot.hidden = !s; },
      foto: (w, h) => {
        const s = R.getPixelRatio(), as = C.aspect, aj = ajuste; R.setPixelRatio(1); R.setSize(w, h, false); C.aspect = w / h; ajuste = 1; C.updateProjectionMatrix(); desenha();
        const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(cv, 0, 0);
        R.setPixelRatio(s); C.aspect = as; ajuste = aj; mede(); return c;
      },
      fim: () => { vivo = false; cancelAnimationFrame(ped); obs.disconnect(); S.traverse(o => o.geometry && o.geometry.dispose()); R.dispose(); R.forceContextLoss(); el.innerHTML = ''; }
    };
    mede(); return api;
  }

  // --- bairro: cada imóvel da carteira vira um prédio ou uma casa ---
  const FACHADA = { livre: ['#ffffff', '#2f6fd0'], reservado: ['#ffd9cc', '#f0653f'], fechado: ['#c9ced4', '#8d97a3'] };
  function janelas(g, w, h, d, y0, n, c) {
    const nx = Math.max(2, Math.round(w / .95)), nz = Math.max(2, Math.round(d / .95)), P = [];
    for (let i = 0; i < n; i++) {
      const y = y0 + (i + .55) * (h / n);
      for (let a = 0; a < nx; a++) for (const s of [-1, 1]) P.push([-w / 2 + (a + .5) * w / nx, y, s * (d / 2 + .01), 0]);
      for (let a = 0; a < nz; a++) for (const s of [-1, 1]) P.push([s * (w / 2 + .01), y, -d / 2 + (a + .5) * d / nz, 1]);
    }
    const I = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, h / n * .5, .06), mat(c), P.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    P.forEach((p, i) => { q.setFromEuler(e.set(0, p[3] * Math.PI / 2, 0)); m.compose(new THREE.Vector3(p[0], p[1], p[2]), q, new THREE.Vector3(1, 1, 1)); I.setMatrixAt(i, m); });
    g.add(I);
  }
  function telhado(g, w, d, h, y, c) {
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); s.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), mat(c));
    m.position.set(0, y, -d / 2); m.castShadow = true; g.add(m);
  }
  function predio(im) {
    const g = new THREE.Group(), [c, v] = FACHADA[im.fase] || FACHADA.livre; let alt;
    if (im.tipo === 'Casa') {
      const s = Math.min(1.25, .8 + (im.area || 90) / 500);
      box(g, 3.2 * s, 1.7, 2.7 * s, 0, 0, 0, c); telhado(g, 3.7 * s, 3.1 * s, 1.15, 1.7, im.fase === 'fechado' ? '#a3a8ae' : '#d9633f');
      box(g, .6, 1.1, .08, .5, 0, 1.36 * s, v); for (const x of [-.8, 1.25]) box(g, .6, .55, .08, x * s, .65, 1.36 * s, '#7fb2e5');
      arvore(g, -2, 1.6, .8); alt = 3.1;
    } else if (im.tipo === 'Sala comercial') {
      box(g, 3.1, 3.6, 2.8, 0, 0, 0, im.fase === 'fechado' ? '#a9b4bf' : '#6fa9e0'); for (let i = 1; i < 4; i++) box(g, 3.2, .12, 2.9, 0, i * .9, 0, c);
      box(g, 3.3, .2, 3, 0, 3.6, 0, v); alt = 4;
    } else {
      const n = im.tipo === 'Kitnet' ? 3 : im.tipo === 'Cobertura' ? 9 : 5 + ((im.area || 60) % 4), h = n * .82;
      box(g, 3, .7, 3, 0, 0, 0, v); box(g, 2.6, h, 2.6, 0, .7, 0, c); janelas(g, 2.6, h, 2.6, .7, n, '#5f97d6');
      box(g, 2.8, .16, 2.8, 0, .7 + h, 0, v);
      if (im.tipo === 'Cobertura') { box(g, 1.7, .8, 1.7, -.3, .85 + h, -.3, c); box(g, .9, .1, .7, .75, .86 + h, .75, '#58c0e8'); alt = h + 1.8; }
      else { box(g, .8, .5, .8, .4, .85 + h, -.3, c); alt = h + 1.4; }
    }
    g.userData.id = im.id; return { g, alt };
  }
  function bairro(el, lista, { toque, etiqueta }) {
    const n = Math.max(lista.length, 6), col = Math.min(6, Math.max(3, Math.ceil(Math.sqrt(n * 1.7)))), lin = Math.ceil(n / col);
    const px = 5.4, pz = 6, W = col * px + 3, D = lin * pz + 2;
    const P = palco(el, { dist: Math.max(W * 1.62, D * 2.2), alvo: [1.5, 2.3, .6], teta: .42, fi: 1.02, sombra: Math.max(W, D) * .8, girar: 'Bairro em 3D com os imóveis da sua carteira' });
    if (!P) return null; const g = new THREE.Group(); P.S.add(g);
    box(g, W, .6, D, 0, -.6, 0, '#dfe5df'); box(g, 2.6, .5, D, W / 2 + 1.3, -.6, 0, '#f3dfb4'); box(g, 6, .3, D, W / 2 + 5.6, -.6, 0, '#58b4de');
    box(g, .3, .32, D, W / 2 + 2.9, -.6, 0, '#e9f7fd');
    for (let i = 0; i < 4; i++) coqueiro(g, W / 2 + .9, -D / 2 + (i + .5) * D / 4);
    for (let r = 0; r < lin; r++) {
      const z = -D / 2 + 1 + (r + .5) * pz + 2.35;
      box(g, W, .03, 1.35, 0, 0, z, '#8f9aa6'); for (let x = -W / 2 + 1; x < W / 2; x += 2.2) box(g, .9, .02, .1, x, .03, z, '#ffffff');
      const k = carro(g, -W / 2 + 4 + r * 7 % W, z - .3, ['#f0653f', '#2f6fd0', '#ffffff'][r % 3], Math.PI / 2); k.scale.setScalar(.36);
    }
    for (let i = 0; i < col * lin; i++) {
      const x = -W / 2 + 1.5 + (i % col + .5) * px, z = -D / 2 + 1 + (Math.floor(i / col) + .5) * pz - .7, im = lista[i];
      box(g, 4.7, .08, 4, x, 0, z, im ? '#f4f4ee' : '#a9d3ac');
      if (!im) { arvore(g, x - 1, z, 1.2); arvore(g, x + 1.1, z + .7); arvore(g, x + .6, z - 1.1, .9); continue; }
      const b = predio(im); b.g.position.set(x, .08, z); g.add(b.g); arvore(g, x + 2, z + 1.5, .55);
      const e = etiqueta(im); if (e) P.rotulo(x, b.alt + .5, z, e);
    }
    P.toque = toque; return P;
  }

  // --- maquete: monta os cômodos a partir da ficha ---
  function comodos(im) {
    const area = Math.max(18, Math.min(600, +im.area || 60)), com = im.tipo === 'Sala comercial';
    const ban = Math.max(1, Math.min(6, +im.banheiros || 1)), qts = com ? 0 : Math.min(7, +im.quartos || 0), sui = Math.min(qts, +im.suites || 0);
    const priv = [];
    for (let i = 0; i < qts; i++) { priv.push({ t: 'quarto', n: i < sui ? (sui > 1 ? `Suíte ${i + 1}` : 'Suíte') : (qts - sui > 1 ? `Quarto ${i - sui + 1}` : 'Quarto'), p: i < sui ? 1.25 : 1 }); if (i < sui && i < ban) priv.push({ t: 'banho', n: 'Banheiro', p: .55 }); }
    for (let i = Math.min(sui, ban); i < ban; i++) priv.push({ t: 'banho', n: qts ? 'Banheiro social' : 'Banheiro', p: qts ? .55 : .4 });
    const social = com ? [{ t: 'escritorio', n: 'Salão', p: 2.4 }, { t: 'cozinha', n: 'Copa', p: .6 }]
      : qts ? [{ t: 'sala', n: 'Sala', p: 1.8 }, { t: 'cozinha', n: 'Cozinha', p: 1 }] : [{ t: 'studio', n: 'Quarto e sala', p: 2.2 }, { t: 'cozinha', n: 'Cozinha', p: .8 }];
    const faixas = priv.length > 4 ? [priv.slice(0, Math.ceil(priv.length / 2)), social, priv.slice(Math.ceil(priv.length / 2))] : [priv, social];
    const W = Math.sqrt(area * (priv.length > 4 ? 1.3 : 1.45)), D = area / W;
    const soma = f => f.reduce((a, r) => a + r.p, 0), pf = faixas.map(f => f === social ? Math.max(1.6, soma(f) * .72) : Math.max(1.25, soma(f) * .8)), tot = pf.reduce((a, b) => a + b);
    let z = -D / 2; const R = [];
    faixas.forEach((f, i) => { const d = D * pf[i] / tot, s = soma(f); let x = -W / 2; f.forEach(r => { const w = W * r.p / s; R.push({ ...r, x, z, w, d, faixa: i, soc: f === social }); x += w; }); z += d; });
    return { W, D, R, social: faixas.indexOf(social), nf: faixas.length };
  }
  const PAR = '#fbfaf6', TOPO = '#2f6fd0', ALT = 1.35;
  function parede(g, x1, z1, x2, z2, vaos = [], janela) {
    // parede reta entre dois pontos; vaos = [centro, largura] medidos a partir do início
    const hz = Math.abs(x2 - x1) > Math.abs(z2 - z1), L = hz ? x2 - x1 : z2 - z1, e = .13;
    const seg = (a, b) => {
      if (b - a < .05) return; const m = (a + b) / 2, l = b - a, x = hz ? x1 + m : x1, z = hz ? z1 : z1 + m;
      const q = (w, h, y, c, o) => box(g, hz ? w : e, h, hz ? e : w, x, y, z, c, o);
      if (janela && l > 1.1) {
        const j = Math.min(1.8, l * .6), lado = (l - j) / 2; q(l, .75, 0, PAR); q(j, ALT - .78, .75, '#8cc4ef', .45);
        for (const s of [-1, 1]) { const o = s * (j + lado) / 2; box(g, hz ? lado : e, ALT - .75, hz ? e : lado, x + (hz ? o : 0), .75, z + (hz ? 0 : o), PAR); }
      } else q(l, ALT, 0, PAR);
      q(l, .05, ALT, TOPO);
    };
    let p = -(e / 2); vaos.slice().sort((a, b) => a[0] - b[0]).forEach(([c, w]) => { seg(p, c - w / 2); p = c + w / 2; }); seg(p, L + e / 2);
  }
  const planta = (g, x, z) => { cil(g, .17, .13, .3, x, 0, z, '#f0653f'); bola(g, .3, x, .55, z, '#4f9d69'); bola(g, .2, x + .1, .82, z, '#6cb57f'); };
  function mobilia(g, r, i) {
    const cx = r.x + r.w / 2, cz = r.z + r.d / 2, fundo = r.fora > 0 ? 1 : -1; // lado da parede externa
    const pz = fundo > 0 ? r.z + r.d : r.z, W = r.w, D = r.d;
    if (r.t === 'quarto' || r.t === 'studio') {
      const cw = Math.min(r.t === 'studio' ? 1.5 : r.p > 1 ? 1.8 : 1.4, W * .5), cl = Math.min(2, D * .62), x = r.t === 'studio' ? r.x + cw / 2 + .4 : cx - W * .1, z = pz - fundo * (cl / 2 + .15), cor = ['#2f6fd0', '#f0855f', '#5fa8a0', '#8c7fc4'][i % 4];
      box(g, cw + .1, .25, cl, x, 0, z, '#a87f58'); box(g, cw, .2, cl - .05, x, .25, z, '#ffffff'); box(g, cw + .04, .06, cl * .6, x, .44, z - fundo * cl * .18, cor);
      box(g, cw + .2, .85, .09, x, 0, pz - fundo * .12, '#8b6543'); for (const s of [-1, 1]) box(g, cw * .38, .11, .32, x + s * cw * .23, .45, pz - fundo * .42, '#eef3f8');
      if (W > cw + 1.3 && r.t === 'quarto') { const a = Math.min(1.8, D * .55); box(g, .5, ALT - .1, a, r.x + W - .35, 0, pz - fundo * (a / 2 + .15), '#c9a27a'); }
      if (r.t === 'studio') { box(g, .8, .42, 1.6, cx + W * .18, 0, cz, '#2f6fd0'); box(g, .22, .8, 1.6, cx + W * .18 + .38, 0, cz, '#285fb4'); }
    } else if (r.t === 'banho') {
      const x = cx - Math.max(0, W / 2 - .5), z1 = pz - fundo * .4;
      box(g, .4, .4, .5, x, 0, z1, '#ffffff'); box(g, .42, .75, .2, x, 0, pz - fundo * .18, '#ffffff');
      box(g, .5, .75, .4, x, 0, pz - fundo * Math.min(D - .7, 1.15), '#a87f58'); box(g, .5, .08, .4, x, .75, pz - fundo * Math.min(D - .7, 1.15), '#ffffff');
      if (W > 1.25) { const w = Math.min(1, W - .95), d = Math.min(1, D * .5); box(g, w, .05, d, r.x + W - w / 2 - .1, .03, pz - fundo * (d / 2 + .1), '#dfe9f2'); box(g, w, 1.2, .04, r.x + W - w / 2 - .1, .05, pz - fundo * (d + .1), '#8cc4ef', .4); }
    } else if (r.t === 'sala') {
      const s = Math.min(2.2, W * .42), tx = r.x + Math.min(W * .32, 1.9);
      box(g, s + .7, .03, Math.min(2.4, D * .7), tx, .03, cz, '#dcebf7'); box(g, s, .4, .8, tx, 0, cz + Math.min(1.1, D * .28), '#2f6fd0'); box(g, s, .8, .2, tx, 0, cz + Math.min(1.1, D * .28) + .35, '#285fb4');
      for (const q of [-.25, .25]) box(g, .36, .32, .12, tx + q * s, .42, cz + Math.min(1.1, D * .28) + .18, '#f0855f');
      box(g, .9, .3, .5, tx, 0, cz, '#c9a27a'); box(g, Math.min(1.8, s), .35, .35, tx, 0, cz - Math.min(1.15, D * .34), '#8b6543'); box(g, Math.min(1.3, s * .75), .7, .06, tx, .42, cz - Math.min(1.15, D * .34), '#1c222b');
      if (W > 4) { const mx = r.x + W * .77; cil(g, .6, .6, .06, mx, .7, cz, '#c9a27a', 24); cil(g, .06, .2, .7, mx, 0, cz, '#8b6543'); for (let k = 0; k < 4; k++) { const a = k * 1.5708 + .78; box(g, .36, .45, .36, mx + Math.cos(a) * .82, 0, cz + Math.sin(a) * .82, '#f4f4ee'); } }
      planta(g, r.x + .4, r.z + .45);
    } else if (r.t === 'cozinha') {
      const x = r.x + W - .4; box(g, .6, .85, D - .5, x, 0, cz, '#ffffff'); box(g, .64, .06, D - .5, x, .85, cz, '#51606f');
      box(g, .5, .03, .55, x, .91, cz + D * .12, '#1c222b'); box(g, .4, .03, .5, x, .91, cz - D * .18, '#c7d1da');
      box(g, .68, ALT - .02, .68, x, 0, r.z + .48, '#dbe2e8'); if (W > 2.3) box(g, .5, .88, Math.min(1.5, D * .5), r.x + W * .35, 0, cz, '#c9a27a');
    } else {
      const nx = Math.max(1, Math.floor((W - .8) / 2)), nz = Math.max(1, Math.floor((D - .4) / 1.9));
      for (let a = 0; a < Math.min(nx, 5); a++) for (let b = 0; b < Math.min(nz, 4); b++) { const x = r.x + .4 + (a + .5) * (W - .8) / nx, z = r.z + .2 + (b + .5) * (D - .4) / nz; box(g, 1.3, .06, .65, x, .72, z, '#c9a27a'); for (const s of [-.58, .58]) box(g, .06, .72, .6, x + s, 0, z, '#51606f'); box(g, .55, .35, .04, x, .8, z - .15, '#1c222b'); box(g, .45, .45, .45, x, 0, z + .55, '#2f6fd0'); }
      planta(g, r.x + .4, r.z + .4);
    }
  }
  // --- planta de verdade: retângulos em metros, {id,t,n,x,z,w,d,ab,en,p} ---
  const PORTA = { corredor: 5, sala: 4, studio: 4, escritorio: 3, cozinha: 2, servico: 1, quarto: 1, outro: 1, varanda: 0, banho: 0 };
  function vizinhos(R, i) { // cômodos encostados, com o tamanho do encontro
    const a = R[i], V = [], e = .13;
    R.forEach((b, j) => {
      if (j === i) return; const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oz = Math.min(a.z + a.d, b.z + b.d) - Math.max(a.z, b.z);
      const hz = Math.abs(a.z - b.z - b.d) < e || Math.abs(b.z - a.z - a.d) < e, vt = Math.abs(a.x - b.x - b.w) < e || Math.abs(b.x - a.x - a.w) < e;
      if (hz && ox > .1) V.push({ j, l: ox }); else if (vt && oz > .1) V.push({ j, l: oz });
    });
    return V;
  }
  function portas(R) { // cada cômodo fechado ganha uma porta; a escolha do corretor vale mais
    const S = new Set();
    R.forEach((a, i) => {
      const V = vizinhos(R, i).filter(v => v.l >= .6); let j = a.p ? V.find(v => R[v.j].id === a.p)?.j : undefined;
      if (j === undefined) {
        if (['sala', 'studio', 'escritorio'].includes(a.t) || a.ab && V.some(v => R[v.j].ab)) return;
        const nota = v => { const b = R[v.j]; return (a.t === 'banho' && b.t === 'quarto' && /su[ií]te/i.test(a.n + b.n) ? 6 : PORTA[b.t] ?? 1) + Math.min(v.l, 5) / 10; };
        j = V.sort((x, y) => nota(y) - nota(x))[0]?.j;
      }
      if (j !== undefined) S.add(Math.min(i, j) + '-' + Math.max(i, j));
    });
    return S;
  }
  function paredes(R) {
    const P = portas(R), L = [], e = .13, fora = R.map(() => []);
    R.forEach((a, i) => {
      for (const [hz, c, s0, s1, lado] of [[1, a.z, a.x, a.x + a.w, -1], [1, a.z + a.d, a.x, a.x + a.w, 1], [0, a.x, a.z, a.z + a.d, -1], [0, a.x + a.w, a.z, a.z + a.d, 1]]) {
        let livre = [[s0, s1]];
        R.forEach((b, j) => {
          if (j === i) return; const op = hz ? (lado < 0 ? b.z + b.d : b.z) : (lado < 0 ? b.x + b.w : b.x); if (Math.abs(op - c) >= e) return;
          const p = Math.max(s0, hz ? b.x : b.z), q = Math.min(s1, hz ? b.x + b.w : b.z + b.d); if (q - p <= .05) return;
          livre = livre.flatMap(([m, n]) => [[m, Math.min(n, p)], [Math.max(m, q), n]].filter(([x, y]) => y - x > .05));
          if (j < i || a.ab && b.ab) return;
          const l = q - p, k = P.has(i + '-' + j) && l >= .6, vr = a.t === 'varanda' || b.t === 'varanda';
          L.push({ hz, c, a: p, b: q, tipo: 'dentro', vao: k ? [l / 2, vr ? Math.min(2.2, l * .7) : Math.min(.8, l * .75)] : null });
        });
        livre.forEach(([m, n]) => { const w = { hz, c, a: m, b: n, tipo: a.t === 'varanda' ? 'vidro' : 'fora', jan: !['corredor', 'outro'].includes(a.t), vao: null }; L.push(w); fora[i].push(w); });
      }
    });
    let en = R.findIndex(r => r.en); if (en < 0) en = ['sala', 'studio', 'escritorio', 'cozinha', 'corredor'].map(t => R.findIndex((r, i) => r.t === t && fora[i].some(w => w.b - w.a > 1))).find(i => i >= 0) ?? -1;
    if (en >= 0) { const w = fora[en].filter(w => w.tipo === 'fora').sort((a, b) => (b.b - b.a) - (a.b - a.a))[0]; if (w && w.b - w.a > .7) { w.vao = [(w.b - w.a) / 2, Math.min(.9, (w.b - w.a) * .8)]; w.entrada = true; } }
    return L;
  }
  function auto(im) { // a divisão automática vira ponto de partida do editor
    const { W, D, R } = comodos(im), v = im.varanda ? 1.4 : 0, a = n => Math.round(n * 20) / 20;
    const S = R.map((r, i) => { const x = a(r.x + W / 2 + v), z = a(r.z + D / 2); return { id: 'r' + i, t: r.t, n: r.n, x, z, w: a(a(r.x + r.w + W / 2 + v) - x), d: a(a(r.z + r.d + D / 2) - z), ab: !!r.soc }; });
    if (v) { const s = S.find(r => r.ab); if (s) S.push({ id: 'rv', t: 'varanda', n: 'Varanda', x: 0, z: s.z, w: v, d: Math.min(s.d, 4), ab: false }); }
    return S;
  }
  function desenhaPlanta(g, P, R) {
    const PS = { banho: '#d5e6f0', cozinha: '#ece6dc', servico: '#e3e8ea', varanda: '#c9a67d' };
    R.forEach((r, i) => {
      const cx = r.x + r.w / 2, cz = r.z + r.d / 2; box(g, r.w, .03, r.d, cx, 0, cz, PS[r.t] || '#dfc09a');
      if (!PS[r.t]) for (let k = r.z + .3; k < r.z + r.d; k += .3) box(g, r.w, .004, .015, cx, .03, k, '#c9a67d');
      const enc = lado => R.reduce((s, b) => { const ox = Math.min(r.x + r.w, b.x + b.w) - Math.max(r.x, b.x); return b !== r && ox > 0 && Math.abs(lado < 0 ? b.z + b.d - r.z : b.z - r.z - r.d) < .13 ? s + ox : s; }, 0);
      r.fora = enc(1) < enc(-1) ? 1 : -1;
      if (r.t === 'varanda') { planta(g, r.x + .35, r.z + .35); if (Math.max(r.w, r.d) > 2) planta(g, r.x + r.w - .35, r.z + r.d - .35); if (Math.min(r.w, r.d) > 1) box(g, .55, .4, .55, cx, 0, cz, '#f4f4ee'); }
      else if (r.t === 'servico') { if (r.w > .8 && r.d > .8) { const z = r.fora > 0 ? r.z + r.d - .42 : r.z + .42; box(g, .6, .85, .6, r.x + .45, 0, z, '#ffffff'); if (r.w > 1.5) box(g, .55, .8, .5, r.x + 1.15, 0, z, '#dbe2e8'); } }
      else if (r.t === 'outro') { if (r.w > 1 && r.d > 1) box(g, r.w - .3, 1.2, .35, cx, 0, r.fora > 0 ? r.z + r.d - .28 : r.z + .28, '#c9a27a'); }
      else if (r.t !== 'corredor' && r.w > (r.t === 'banho' || r.t === 'cozinha' ? 1 : 1.9) && r.d > (r.t === 'banho' || r.t === 'cozinha' ? 1.2 : 1.9)) mobilia(g, r.t === 'banho' || r.t === 'cozinha' ? { ...r, p: 1 } : { ...r, p: 1.25 }, i);
      const e = document.createElement('span'); e.className = 'comodo'; e.textContent = r.n; P.rotulo(cx, 1, cz, e);
    });
    paredes(R).forEach(w => {
      const [x1, z1, x2, z2] = w.hz ? [w.a, w.c, w.b, w.c] : [w.c, w.a, w.c, w.b];
      if (w.tipo === 'vidro') { const l = w.b - w.a, m = (w.a + w.b) / 2; box(g, w.hz ? l : .05, .85, w.hz ? .05 : l, w.hz ? m : w.c, 0, w.hz ? w.c : m, '#8cc4ef', .45); box(g, w.hz ? l : .08, .06, w.hz ? .08 : l, w.hz ? m : w.c, .85, w.hz ? w.c : m, '#51606f'); }
      else parede(g, x1, z1, x2, z2, w.vao ? [w.vao] : [], w.tipo === 'fora' && w.jan);
    });
  }
  function maquete(el, im) {
    let L;
    if (im.planta?.R?.length) { // planta do corretor, centralizada
      const Q = im.planta.R, x0 = Math.min(...Q.map(r => r.x)), z0 = Math.min(...Q.map(r => r.z)), W = Math.max(...Q.map(r => r.x + r.w)) - x0, D = Math.max(...Q.map(r => r.z + r.d)) - z0;
      L = { W, D, propria: true, R: Q.map(r => ({ ...r, x: r.x - x0 - W / 2, z: r.z - z0 - D / 2 })) };
    } else L = comodos(im);
    const { W, D, R } = L, vagas = Math.min(4, +im.vagas || 0), var_ = !!im.varanda && !L.propria, extra = vagas ? 3.4 : 0;
    const T = Math.max(W + extra + (var_ ? 1.5 : 0), D * 1.25) + 1.5;
    const P = palco(el, { dist: T * 1.55, alvo: [extra / 2 - (var_ ? .6 : 0), .2, 0], teta: .5, fi: .72, sombra: T * .95, girar: 'Maquete 3D do imóvel' });
    if (!P) return null; const g = new THREE.Group(); P.S.add(g);
    box(g, W + extra + (var_ ? 1.6 : 0) + 1.4, .25, D + 1.6, extra / 2 - (var_ ? .8 : 0), -.35, 0, im.tipo === 'Casa' ? '#a9d3ac' : '#dcebf7'); box(g, W + .2, .1, D + .2, 0, -.1, 0, '#c4ced8');
    if (L.propria) desenhaPlanta(g, P, R); else {
    const s = R.filter(r => r.soc), zs = s[0].z, ds = s[0].d;
    R.forEach((r, i) => {
      r.fora = r.faixa === 0 ? -1 : r.faixa === L.nf - 1 ? 1 : -1;
      const piso = { banho: '#d5e6f0', cozinha: '#ece6dc' }[r.t] || '#dfc09a';
      box(g, r.w, .03, r.d, r.x + r.w / 2, 0, r.z + r.d / 2, piso);
      if (r.t !== 'banho' && r.t !== 'cozinha') for (let k = r.z + .3; k < r.z + r.d; k += .3) box(g, r.w, .004, .015, r.x + r.w / 2, .03, k, '#c9a67d');
      mobilia(g, r, i);
      if (r.faixa === 0) parede(g, r.x, r.z, r.x + r.w, r.z, [], true);
      if (r.faixa === L.nf - 1) parede(g, r.x, r.z + r.d, r.x + r.w, r.z + r.d, [], true);
      const viz = R[i + 1]; if (viz && viz.faixa === r.faixa && !r.soc) parede(g, r.x + r.w, r.z, r.x + r.w, r.z + r.d, []);
      const e = document.createElement('span'); e.className = 'comodo'; e.textContent = r.n; P.rotulo(r.x + r.w / 2, 1, r.z + r.d / 2, e);
    });
    // paredes entre a área social e os quartos, com uma porta para cada cômodo
    for (let f = 0; f < L.nf; f++) if (f !== L.social) {
      const rs = R.filter(r => r.faixa === f), z = f < L.social ? zs : zs + ds;
      parede(g, -W / 2, z, W / 2, z, rs.map(r => [r.x + W / 2 + r.w / 2 + (r.w > 2.4 ? r.w * .2 : 0), Math.min(.8, r.w * .6)]));
    }
    for (const x of [-W / 2, W / 2]) { // laterais
      const faixaSocial = z0 => Math.abs(z0 - zs) < .01;
      [...new Set(R.map(r => r.z))].forEach(z0 => { const d = R.find(r => r.z === z0).d, porta = faixaSocial(z0) && (x > 0 || var_); parede(g, x, z0, x, z0 + d, porta ? [x > 0 ? [d * .8, .9] : [d / 2, Math.min(2.2, d * .7)]] : [], !faixaSocial(z0)); });
    }
    if (var_) {
      const x = -W / 2 - .75, z = zs + ds / 2, dz = Math.min(ds, 4); box(g, 1.4, .1, dz, x, -.1, z, '#c9a67d'); box(g, .05, .85, dz, x - .68, 0, z, '#8cc4ef', .45); box(g, .08, .06, dz, x - .68, .85, z, '#51606f');
      planta(g, x - .3, z - dz / 2 + .4); planta(g, x - .3, z + dz / 2 - .4); box(g, .55, .4, .55, x, 0, z, '#f4f4ee');
      const e = document.createElement('span'); e.className = 'comodo'; e.textContent = 'Varanda'; P.rotulo(x, 1, z, e);
    }
    }
    for (let i = 0; i < vagas; i++) { const z = -D / 2 + 1.3 + i * 2.15; box(g, 4.4 * .72, .03, 1.95, W / 2 + 2.1, -.1, z, '#9aa6b2'); carro(g, W / 2 + 2.1, z, ['#f0653f', '#2f6fd0', '#ffffff', '#51606f'][i], Math.PI / 2).scale.setScalar(.72); }
    if (im.tipo === 'Casa') { arvore(g, -W / 2 - 1.1 - (var_ ? 1.1 : 0), -D / 2 - .1, 1); if (vagas < 2) arvore(g, W / 2 + 1.4, D / 2, .9); }
    // sol simplificado: nasce a leste, passa por cima, se põe a oeste
    let leste = { Nascente: [-1, 0], Poente: [1, 0], Norte: [0, -1], Sul: [0, 1] }[im.frente] || [-1, 0], face = [-1, 0];
    for (let i = L.propria ? ['esquerda', 'cima', 'direita', 'baixo'].indexOf(im.planta.lado) : 0; i > 0; i--) { leste = [-leste[1], leste[0]]; face = [-face[1], face[0]]; }
    P.hora = h => {
      const a = (h - 5.5) / 12 * Math.PI, c = Math.cos(a), y = Math.max(.12, Math.sin(a)), q = T * 1.6;
      P.sol.position.set(leste[0] * c * q, y * q, leste[1] * c * q + q * .22);
      const baixo = 1 - y; P.sol.color.set('#fff6e6').lerp(new THREE.Color('#ff9a5c'), baixo * .85); P.sol.intensity = 1.2 + y * 1.6; P.ceu.intensity = 1.1 + y * .7; P.pede();
      const frente = (leste[0] * face[0] + leste[1] * face[1]) * c; return frente > .3 ? 'frente' : frente < -.3 ? 'fundos' : 'alto';
    };
    return P;
  }
  return { bairro, maquete, auto, vizinhos, paredes };
})();

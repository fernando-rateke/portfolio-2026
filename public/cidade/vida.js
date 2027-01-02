/* Quem vive na cidade, e o que acontece enquanto a câmera anda.

   Na descida (da capa à cafeteria): uma janela pregada com tábuas solta uma revoada de corvos, que passa pela câmera.
   No beco (da cafeteria aos certificados): os corvos da ponte coberta fogem; a boneca (boneca.js) rasteja pelo telhado,
   percebe a câmera, salta para o meio do beco, fica em pé, agarra na parede e cruza por cima; depois a sombra dela aparece
   atrás do papel de uma janela acesa; e, na escadaria, ela está em pé na cumeeira do armazém.
   No poço (poco.js): ela cai atrás da câmera e vem andando (M.vida.perseguir).
   Os lírios vermelhos do pé das paredes brotam quando se chega perto.

   Os modelos vêm de blender/cidade/vida.py; o relevo dos telhados, de vida.json.
   Quem diz a hora é caminho.js: M.vida.noCaminho(nome, posição) a cada quadro; M.vida.olhar puxa o olhar da câmera. */
(() => {
  const M = (window.MUNDO = window.MUNDO || {});
  M.builders = M.builders || [];
  M.builders.push(async (M) => {
    const { T, scene, camera, V3, h: chao } = M;
    const [gl, D] = await Promise.all([M.load("vida"), fetch("/cidade/modelos/vida.json" + M.VERSAO).then((r) => r.json()).catch(() => null)]);
    if (!gl || !D) return;
    const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches, limita = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), s01 = (a, b, x) => { const t = limita((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    let sem = 5; const r = () => (sem = (sem * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * r();
    const G = Object.fromEntries(Object.entries(M.pecas(gl)).map(([k, v]) => [k, v[0].g]));

    /* ---------- o material das coisas pequenas (corvos, penas, telhas, lírios): céu em cima, sombra embaixo e a neblina ---------- */
    const uT = M.anim.U.uT, uOlho = { value: camera.position };
    const simples = (vert, brilho) => new T.ShaderMaterial({ side: T.DoubleSide, fog: true, vertexColors: true, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uT, uOlho, uLuzK: { value: 1 } },
      vertexShader: `uniform float uT; uniform vec3 uOlho; varying vec3 vC, vN, vV; ${vert[0]}
        #include <common>
        #include <fog_pars_vertex>
        void main(){ vec3 p = position, n = normal; vC = color; float esc = 1.; ${vert[1]} vec4 w = instanceMatrix * vec4(p * esc, 1.); vN = mat3(instanceMatrix) * n; vV = cameraPosition - w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
        }`,
      fragmentShader: `uniform float uLuzK; varying vec3 vC, vN, vV;
        #include <common>
        #include <fog_pars_fragment>
        void main(){ vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.), v = normalize(vV); float ceu = .5 + .5 * n.y; vec3 c = vC * (.25 + .75 * ceu) * 1.1 * uLuzK;
          float f = pow(1. - abs(dot(n, v)), 4.); c += vec3(.55, .6, .62) * (.04 + f * .35) * smoothstep(-.2, .8, reflect(-v, n).y) * ${brilho.toFixed(2)};
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
          #include <fog_fragment>
        }` });
    const ESC0 = new T.Matrix4().makeScale(0, 0, 0), mt = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), um = V3(1, 1, 1);
    const bando = (g, mat, n) => { const m = new T.InstancedMesh(g, mat, n); m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < n; i++) m.setMatrixAt(i, ESC0); m.visible = false; scene.add(m); return m; };

    /* ---------- os corvos ---------- */
    const NV = 56, gVoo = G.corvo_voo; const asa = new T.InstancedBufferAttribute(new Float32Array(NV * 2), 2); asa.setUsage(T.DynamicDrawUsage); gVoo.setAttribute("asa", asa);
    const voando = bando(gVoo, simples([`attribute vec2 asa;`, `float d = abs(uv.x), s = sign(uv.x); if (d > .03) { // a asa gira no ombro e, da metade para fora, dobra atrasada
        float a = asa.x * 1.05 + .12, b = a + asa.y * .8; float k = min(d, .2) - .03, l = max(d - .2, 0.); vec2 o = vec2(.03 + k * cos(a) + l * cos(b), k * sin(a) + l * sin(b)); float y0 = p.y; p.x = s * o.x; p.y = y0 + o.y; float g = d > .2 ? b : a; n = vec3(-s * sin(g) * n.y, cos(g) * n.y, n.z); }`], 0.5), NV);
    const pousados = bando(G.corvo_pouso, simples(["", ""], 0.5), D.pousos.length), penas = bando(G.pena, simples(["", ""], 0.3), 26);
    const voos = []; // { t, dur, p(u, out), fase, f, tam }
    const pa = V3(), pb = V3(), pc = V3(), dirv = V3(), cima = V3(0, 1, 0);
    const P = D.pousos.map(([x, y, z, g], i) => ({ p: V3(x, y - 0.01, z), g, foi: false, yaw: g === 1 ? (x < 0 ? -1.2 : 1.2) + rr(-0.6, 0.6) : rr(-0.8, 0.8) + (g === 2 ? 0.4 : 3.1), f: r() * 9, i }));
    const solta = (v) => { if (voos.length < NV) voos.push(v); };
    // levantar voo de onde está pousado: impulso para cima e para longe da câmera
    const fugir = (c, atraso) => { if (c.foi) return; c.foi = true; const a = c.p.clone().add(V3(0, 0.12, 0)), lado = Math.sign(c.p.x - camera.position.x) || 1, b = a.clone().add(V3(lado * rr(0.2, 1.4), rr(1.2, 2.2), rr(-1.5, 0.8))), d = b.clone().add(V3(lado * rr(5, 13), rr(7, 13), rr(-16, -4)));
      solta({ t: -atraso, dur: rr(2.6, 3.6), a, b, c: null, d, fase: r() * 6, f: rr(5.5, 7), tam: 1.15, pouso: c }); };
    /* a revoada: saem apertados pela janela, abrem em leque e passam em volta da câmera (o ponto do meio persegue a câmera) */
    const JAN = V3(-2.82, 4.28, -6.9), JN = V3(0.43, 0, 0.9), JL = V3(0.9, 0, -0.43);
    function revoada() { for (let i = 0; i < 46; i++) { const g = i / 46, ang = rr(0, 6.28), raio = rr(1.1, 5.2); const perto = i % 3 !== 2;
        solta({ t: -(0.05 + g * 2.5 + rr(0, 0.12)), dur: rr(2.5, 3.5), a: JAN.clone().addScaledVector(JL, rr(-0.5, 0.5)).addScaledVector(cima, rr(-0.28, 0.24)).addScaledVector(JN, -0.1), b: JAN.clone().addScaledVector(JN, rr(3, 5)).addScaledVector(JL, rr(-2.4, 2.4)).addScaledVector(cima, rr(0.2, 2.2)),
          c: perto ? V3(Math.cos(ang) * raio, Math.sin(ang) * raio * 0.6 + 0.5, 0) : null, d: perto ? V3(rr(-7, 9), rr(5, 12), rr(14, 26)) : JAN.clone().add(V3(rr(-26, 20), rr(9, 17), rr(-16, 12))), rel: perto, fase: r() * 6, f: rr(5.5, 7.5), tam: rr(1.05, 1.3) }); }
      for (let i = 0; i < 26; i++) Object.assign(plumas[i], { t: -rr(0.1, 1.6), p: JAN.clone().addScaledVector(JL, rr(-0.6, 0.6)).addScaledVector(JN, rr(0.1, 1)).addScaledVector(cima, rr(-0.3, 0.3)), v: V3(JN.x * rr(1, 4.5) + rr(-0.8, 0.8), rr(0.2, 2), JN.z * rr(1, 4.5)), g: rr(0, 6), w: rr(1.5, 4) });
      penas.visible = true; som.asas(46, 4, 0.5); som.baque(0.5, 0.25); [0.25, 0.7, 1.25, 1.5, 2.2].forEach((t) => som.corvo(t, rr(0.5, 1))); tabuas(); }
    const plumas = Array.from({ length: 26 }, () => ({ t: 99 }));
    const bez = (o, a, b, c, d, u) => { const v = 1 - u; return o.set(0, 0, 0).addScaledVector(a, v * v * v).addScaledVector(b, 3 * v * v * u).addScaledVector(c, 3 * v * u * u).addScaledVector(d, u * u * u); };
    const lugar = (c, u, o) => { if (c.rel) { pb.copy(camera.position).add(c.c); pc.copy(camera.position).add(c.d); return bez(o, c.a, c.b, pb, pc, u); } pb.copy(c.b).lerp(c.d, 0.45).y += 0.6; return bez(o, c.a, c.b, pb, c.d, u); };
    function corvos(t, dt) {
      let n = 0;
      for (let i = voos.length - 1; i >= 0; i--) { const c = voos[i]; c.t += dt; if (c.t > c.dur) voos.splice(i, 1); }
      for (const c of voos) { if (c.t < 0) continue; const u = c.t / c.dur; lugar(c, u, pa); lugar(c, Math.min(1, u + 0.02), dirv); dirv.sub(pa); const giro = Math.atan2(-dirv.x, -dirv.z), inc = Math.atan2(dirv.y, Math.hypot(dirv.x, dirv.z));
        const plana = s01(0.55, 0.9, Math.sin(c.fase * 3 + c.t * 1.3)) * s01(0.5, 1, c.t), w = c.t * c.f * 6.28 + c.fase;
        e.set(inc * 0.75 + 0.1, giro, Math.sin(c.fase + c.t * 2.1) * 0.35, "YXZ"); mt.compose(pa, q.setFromEuler(e), pc.setScalar(c.tam * s01(-0.02, 0.1, c.t))); voando.setMatrixAt(n, mt); asa.setXY(n, Math.sin(w) * (1 - plana * 0.85) + plana * 0.18, Math.sin(w - 1.1) * (1 - plana * 0.9) - 0.15); n++; }
      voando.count = n; voando.visible = n > 0; if (n) { voando.instanceMatrix.needsUpdate = true; asa.needsUpdate = true; }
      // os que estão parados olham em volta aos pulinhos
      const perto = camera.position.y < 14 && !M.dentro; pousados.visible = perto; if (perto) { for (const c of P) { if (c.foi) { pousados.setMatrixAt(c.i, ESC0); continue; } const k = Math.floor(t * 0.9 + c.f), a = Math.sin(k * 7.3 + c.f) * 0.5; e.set(Math.sin(k * 3.1 + c.f) * 0.12, c.yaw + a, 0, "YXZ"); mt.compose(c.p, q.setFromEuler(e), pc.setScalar(1.15)); pousados.setMatrixAt(c.i, mt); } pousados.instanceMatrix.needsUpdate = true; }
      if (penas.visible) { let vivas = 0; plumas.forEach((f, i) => { f.t += dt; if (f.t < 0 || f.t > 7) { penas.setMatrixAt(i, ESC0); if (f.t < 0) vivas++; return; } vivas++; f.v.x *= 1 - dt * 1.4; f.v.z *= 1 - dt * 1.4; f.v.y += (-0.7 - f.v.y) * dt * 1.6; f.p.addScaledVector(f.v, dt); f.p.x += Math.sin(f.t * f.w + f.g) * dt * 0.5;
          e.set(Math.sin(f.t * f.w) * 0.9, f.g + f.t, Math.cos(f.t * f.w * 0.8) * 0.9); mt.compose(f.p, q.setFromEuler(e), um); penas.setMatrixAt(i, mt); }); penas.instanceMatrix.needsUpdate = true; if (!vivas) penas.visible = false; }
    }

    /* ---------- pedaços que caem: as tábuas da janela e as telhas que a boneca solta ---------- */
    const caixa = new T.BoxGeometry(1, 1, 1); caixa.setAttribute("color", new T.BufferAttribute(new Float32Array(72).fill(1), 3)); const NC = 16, cacos = bando(caixa, simples(["", "vC = instanceColor;"], 0.3), NC), lascas = Array.from({ length: NC }, () => ({ vivo: false }));
    for (let i = 0; i < NC; i++) cacos.setColorAt(i, new T.Color(0.03, 0.03, 0.035)); let vez = 0;
    function caco(p, v, tam, cor, atraso = 0) { const i = vez++ % NC; lascas[i] = { vivo: true, t: -atraso, p: p.clone(), v, tam, a: V3(rr(-1, 1), rr(-1, 1), rr(-1, 1)), w: V3(rr(-9, 9), rr(-4, 4), rr(-9, 9)), q: 0 }; cacos.setColorAt(i, cor); cacos.instanceColor.needsUpdate = true; }
    const MADEIRA = new T.Color(0.09, 0.07, 0.055), TELHA = new T.Color(0.05, 0.053, 0.06);
    const tabuas = () => { for (let i = 0; i < 5; i++) caco(JAN.clone().addScaledVector(JL, rr(-0.3, 0.3)).addScaledVector(cima, -0.25 + i * 0.12), V3(JN.x * rr(1.5, 3.5), rr(0.8, 2.2), JN.z * rr(1.5, 3.5)), V3(rr(0.4, 0.9), 0.1, 0.022), MADEIRA, i * 0.05); };
    const telhas = (p, n, v) => { for (let i = 0; i < n; i++) caco(p.clone().add(V3(rr(-0.4, 0.4), 0.05, rr(-0.4, 0.4))), V3(v.x * rr(0.5, 1.3) + rr(-0.5, 0.5), rr(0.3, 1.6), v.z * rr(0.5, 1.3) + rr(-0.4, 0.4)), V3(rr(0.16, 0.27), 0.022, rr(0.14, 0.24)), TELHA, i * 0.06); som.telha(n); };
    function cair(dt) { let vivos = 0; for (let i = 0; i < NC; i++) { const c = lascas[i]; if (!c.vivo) continue; c.t += dt; if (c.t < 0) { cacos.setMatrixAt(i, ESC0); vivos++; continue; }
        c.v.y -= 9.8 * dt; c.p.addScaledVector(c.v, dt); c.a.addScaledVector(c.w, dt); const y = chao(c.p.x, c.p.z) + 0.03; if (c.p.y < y && c.v.y < 0) { c.p.y = y; if (!c.q) som.telha(1, 0.7); if (c.q++ > 1) { c.v.set(0, 0, 0); c.w.set(0, 0, 0); c.a.x = c.a.z = 0; } else { c.v.y *= -0.3; c.v.x *= 0.5; c.v.z *= 0.5; c.w.multiplyScalar(0.5); } }
        if (c.t > 9) { c.vivo = false; cacos.setMatrixAt(i, ESC0); continue; } vivos++; e.set(c.a.x, c.a.y, c.a.z); mt.compose(c.p, q.setFromEuler(e), c.tam); cacos.setMatrixAt(i, mt); }
      cacos.visible = vivos > 0; if (vivos) cacos.instanceMatrix.needsUpdate = true; }

    /* ---------- os lírios que brotam quando se chega perto (crescem no shader; a câmera é quem manda) ---------- */
    { const n = D.lirios.length, m = bando(G.lirio, simples(["", `vec3 b = instanceMatrix[3].xyz; float perto = distance(b.xz, uOlho.xz), g = 1. - smoothstep(4.5, 9., perto + fract(b.x * 7.3 + b.z * 3.1) * 1.6); esc = g; float a = smoothstep(.5, 1., g); // primeiro a haste, depois a flor abre
        p.xz *= mix(.25, 1., a) ; p.x += sin(uT * 1.3 + b.z * 2.) * .04 * p.y; p.z += cos(uT * 1.1 + b.x * 3.) * .03 * p.y;`], 0.15), n);
      m.material.uniforms.uLuzK.value = 0.6; D.lirios.forEach(([x, y, z, t, a], i) => { mt.compose(V3(x, y - 0.02, z), q.setFromAxisAngle(cima, a), V3(t, t, t)); m.setMatrixAt(i, mt); }); m.instanceMatrix.setUsage(T.StaticDrawUsage); m.instanceMatrix.needsUpdate = true;
      M.ticks.push(() => { m.visible = !M.dentro && camera.position.y < 9; }); }

    /* ---------- a boneca ---------- */
    const R = D.telhado, H = Uint8Array.from(atob(R.h), (c) => c.charCodeAt(0)); const relevo = (x, z) => { const i = Math.round((x - R.x) / R.p), k = Math.round((z - R.z) / R.p); return i < 0 || k < 0 || i >= R.nx || k >= R.nz ? -9 : H[k * R.nx + i] / 25; }; // os telhados por onde ela anda
    const corpo = await M.criaBoneca({ relevo, passo: (emPe, manca) => (emPe ? som.pisada(manca) : som.passo()) }); if (!corpo) return;
    const { boneca, C, pes, firma, montar, passos, noAr, pisa, altura } = corpo, v1 = V3(), v2 = V3();

    /* ---------- a cena dela no beco. Cada linha: o que faz, quanto dura, aonde chega ---------- */
    const CENA = [ // (olhar: quanto ela puxa o olhar da câmera)
      { o: "anda", dur: 1.7, de: [4.2, -41.2], ate: [1.5, -40.9], olhar: 0.4 },
      { o: "para", dur: 0.9, olhar: 0.62 },
      { o: "salta", dur: 0.72, ate: [-0.55, 3.92, -36.6], alto: 1.5, f: [-0.45, 0, 0.9], tremor: 0.5, telhas: 5, olhar: 0.7 },
      { o: "para", dur: 0.4, torto: 1, olhar: 0.75 },
      { o: "salta", dur: 0.68, ate: [0.3, 0.44, -34.6], alto: 0.7, f: [-0.3, 0, 0.95], sup: "chao", tremor: 1, telhas: 3, olhar: 0.85 }, // cai no meio do beco e fica em pé
      { o: "para", dur: 1.9, torto: 1, pe: 1, olhar: 0.85 },
      { o: "salta", dur: 0.5, ate: [-0.92, 2.8, -33.25], alto: 0.5, f: [-0.2, 0.8, 0.5], n: [0.93, 0, 0.36], sup: "parede", tremor: 0.8, olhar: 0.85 }, // agarra na parede, ao lado da câmera
      { o: "para", dur: 0.55, torto: 1, olhar: 0.85 },
      { o: "salta", dur: 0.9, ate: [1.75, 5.8, -34.5], alto: 0.95, f: [0.8, 0, -0.5], tremor: 0.9, telhas: 5, olhar: 0.75 }, // cruza por cima, para o telhado do outro lado
      { o: "para", dur: 0.35, olhar: 0.3 },
      { o: "salta", dur: 0.8, ate: [4.4, 5.2, -37], alto: 1.1, f: [0.6, 0, -0.8], olhar: 0.1 },
      { o: "some" }];
    let cena = null; const de = V3(), ate = V3(), fDe = V3(), fAte = V3(), nDe = V3(), nAte = V3();
    const poses = (dt) => { passoT += dt; if (passoT > 1 / 24) { passoT = 0; montar(); } }; // (24 poses por segundo: um tranco de boneco de cordas)
    // ficar em pé (ou voltar a ficar de quatro): sobe aos solavancos, como se cada osso lembrasse do lugar na sua vez
    const erguer = (ate, dt, base, v = 1.5) => { const antes = C.pe; if (C.pe < ate) C.pe = Math.min(ate, C.pe + dt * v * (0.35 + 1.3 * (Math.sin(vez24 * 0.9) > -0.2))); else C.pe = Math.max(ate, C.pe - dt * 5); if (base != null) C.p.y = base + altura(C.pe); if (Math.floor(antes * 5) !== Math.floor(C.pe * 5)) som.osso(); };
    let passoT = 0, vez24 = 0;
    function comeca(i) { const a = CENA[i]; cena.i = i; cena.t = 0; if (a.o === "anda") { C.sup = "telhado"; C.n.set(0, 1, 0); C.pe = C.ar = C.curva = C.ginga = 0; C.p.set(a.de[0], relevo(...a.de) + altura(0), a.de[1]); C.f.set(a.ate[0] - a.de[0], 0, a.ate[1] - a.de[1]).normalize(); firma(); boneca.visible = true; }
      if (a.o === "para") cena.base = C.p.y - altura(C.pe);
      if (a.o === "salta") { de.copy(C.p); ate.set(...a.ate); fDe.copy(C.f); fAte.set(...a.f).normalize(); nDe.copy(C.n); nAte.set(...(a.n || [0, 1, 0])).normalize(); som.impulso(); }
      if (a.o === "some") { boneca.visible = false; cena = null; } }
    function atuar(dt) { if (!cena) return; const a = CENA[cena.i]; cena.t += dt; const u = limita(cena.t / a.dur);
      if (a.o === "anda") { // avança aos trancos: corre, trava, corre
        const k = limita(u + Math.sin(u * 18.8) * 0.035); C.p.x = a.de[0] + (a.ate[0] - a.de[0]) * k; C.p.z = a.de[1] + (a.ate[1] - a.de[1]) * k; C.p.y += (relevo(C.p.x, C.p.z) + altura(0) - C.p.y) * Math.min(1, dt * 9); passos(dt, 8.5); }
      if (a.o === "para") { const k = Math.floor(cena.t * 7); C.torto = (a.torto || 0.35) * Math.sin(k * 2.4) * 0.6; C.tique = k; if (a.pe) { erguer(cena.t < a.dur - 0.28 ? a.pe : 0, dt, cena.base, 1.7); v1.copy(camera.position).sub(C.p).setY(0).normalize(); C.f.lerp(v1, Math.min(1, dt * 5)).normalize(); } passos(dt, 7); }
      if (a.o === "salta") { const pre = 0.16; if (u < pre) { const s = Math.sin((u / pre) * 1.57); C.p.copy(de).addScaledVector(nDe, -0.16 * s); C.torto *= 0.7; }
        else { const k = (u - pre) / (1 - pre); C.p.copy(de).lerp(ate, k); C.p.y += 4 * a.alto * k * (1 - k); C.ar = Math.sin(k * Math.PI); C.n.copy(nDe).lerp(nAte, s01(0.35, 0.95, k)).normalize(); v1.copy(ate).sub(de).setY((ate.y - de.y) * 0.5 + a.alto * 2 * (1 - 2 * k)).normalize(); C.f.copy(fDe).lerp(v1, s01(0, 0.25, k)).lerp(fAte, s01(0.65, 1, k)); C.f.addScaledVector(C.n, -C.f.dot(C.n)).normalize(); C.pe = 0; noAr(k); }
        if (u >= 1) { C.ar = 0; C.sup = a.sup || "telhado"; C.n.copy(nAte); C.f.copy(fAte).addScaledVector(nAte, -fAte.dot(nAte)).normalize(); C.p.copy(ate); pes.forEach((p, i) => { p.de.copy(p.at); pisa(i, p.para); p.k = 0.6; }); vida.tremor = Math.max(vida.tremor, a.tremor || 0); som.baque(0.9); if (a.telhas) telhas(v1.copy(C.p).addScaledVector(C.n, -0.4), a.telhas, v2.copy(C.n).setY(0).addScaledVector(fAte, 0.8).multiplyScalar(1.4)); } }
      if (cena.t >= a.dur) comeca(cena.i + 1);
      if (cena) poses(dt);
    }
    // em pé na cumeeira do armazém, contra o céu, com as pernas de cima abertas; quando se chega à escadaria, tomba para trás
    let cume = 0, cumeT = 0; function noCume(dt) { if (!cume) return; cumeT += dt; if (cume === 1) { C.sup = "cume"; C.n.set(0, 1, 0); C.f.set(0, 0, 1); C.pe = 1; C.ar = C.curva = C.ginga = 0; C.p.set(0.05, 11.12 + altura(1), -74.2); pes.forEach((p, i) => { pisa(i, p.at); p.k = 1; p.at.y = 11.12; }); boneca.visible = true; cume = 2; cumeT = 0; }
      const k = Math.floor(cumeT * 2.3); C.tique = k; C.torto = 0.55 * Math.sin(k * 2.9); if (cume === 3) { const u = limita(cumeT / 0.9); C.curva = u * u * 1.5; C.p.z = -74.2 - u * u * 2.4; C.p.y = 11.12 + altura(1) - u * u * 2.6; if (u >= 1) { cume = 0; C.curva = 0; boneca.visible = false; return; } }
      poses(dt); }

    /* ---------- atrás da câmera (poco.js manda): cai do alto, levanta, vem andando e, no fim, espia a borda do poço ---------- */
    const Pg = { fase: null, t: 0, v: 0, base: 0 }; const fasePg = (f) => { Pg.fase = f; Pg.t = 0; };
    const perseguir = { C, cai(x, z) { cena = null; cume = 0; sT = -1; C.sup = "chao"; C.n.set(0, 1, 0); C.pe = C.ginga = C.curva = C.torto = 0; Pg.base = chao(x, z); C.p.set(x, Pg.base + 6, z); C.f.set(camera.position.x - x, 0, camera.position.z - z).normalize(); pes.forEach((p, i) => { pisa(i, p.at); p.at.y = C.p.y; }); fasePg("cai"); boneca.visible = true; },
      anda(v) { Pg.v = v; if (Pg.fase !== "anda") fasePg("anda"); }, espia(p, y) { C.sup = "borda"; C.pe = 0; C.ginga = C.ar = 0; C.p.set(p.x + 0.1, y + 0.46, p.z + 1.12); C.f.set(-0.05, -0.34, -1).normalize(); C.n.set(0, 1, 0).addScaledVector(C.f, 0.28).normalize(); pes[0].at.set(p.x - 0.5, y + 0.02, p.z + 0.86); pes[1].at.set(p.x + 0.55, y + 0.02, p.z + 0.82); pes[2].at.set(p.x - 0.35, y - 0.55, p.z + 1.95); pes[3].at.set(p.x + 0.5, y - 0.55, p.z + 1.9); fasePg("espia"); }, some() { fasePg(null); boneca.visible = false; } };
    function persegue(dt) { if (!Pg.fase) return; Pg.t += dt; const t = Pg.t;
      if (Pg.fase === "cai") { const u = limita(t / 0.42); C.ar = 1 - u; C.p.y = Pg.base + altura(0) + 5.6 * (1 - u * u); noAr(0.5 + u * 0.5); if (u >= 1) { C.ar = 0; C.p.y = Pg.base + altura(0) - 0.1; firma(); vida.tremor = 1.5; som.baque(1.6); som.baque(0.8, 0.07); som.osso(); P.forEach((c) => c.g === 1 && fugir(c, r() * 0.4)); som.asas(6, 1, 0.3); telhas(v1.copy(C.p).setY(Pg.base + 0.1), 3, v2.set(0, 0, 0.4)); fasePg("chao"); } }
      if (Pg.fase === "chao") { C.p.y += (Pg.base + altura(0) - C.p.y) * Math.min(1, dt * 4); const k = Math.floor(t * 6); C.tique = k; C.torto = 0.5 * Math.sin(k * 2.4); if (t > 0.75) fasePg("ergue"); }
      if (Pg.fase === "ergue") { const k = Math.floor(t * 8); C.tique = k; C.torto = 0.6 * Math.sin(k * 2.4) * (1 - C.pe * 0.5); erguer(1, dt, Pg.base, 0.95); passos(dt, 7); }
      if (Pg.fase === "anda") { const k = Math.floor(t * 4.5); C.tique = k * 0.37; C.torto = 0.34 * Math.sin(k * 1.9); erguer(1, dt, null); v1.copy(camera.position).sub(C.p).setY(0); const d = v1.length(); v1.normalize(); C.f.lerp(v1, Math.min(1, dt * 3)).normalize(); // anda aos arrancos: avança, trava, avança
        const v = Pg.v * (0.45 + 1.1 * Math.max(0, Math.sin(t * 5.2))) * (d > 1.15 ? 1 : 0); C.p.addScaledVector(C.f, v * dt); Pg.base = chao(C.p.x, C.p.z); C.p.y = Pg.base + altura(C.pe) - 0.035 * (1 - Math.abs(Math.sin(t * 5.2))); passos(dt, 9.5); }
      if (Pg.fase === "espia") { const k = Math.floor(t * 3); C.torto = 0.75 * Math.sin(k * 2.1); C.curva = -0.12 + 0.05 * Math.sin(k * 1.3); }
      poses(dt); }

    /* ---------- a sombra atrás do papel da janela acesa ---------- */
    const sombra = (() => { const t = M.canvasTex(256, 256, (c) => { c.clearRect(0, 0, 256, 256); c.filter = "blur(3px)"; c.fillStyle = "#000";
          c.beginPath(); c.moveTo(70, 256); c.bezierCurveTo(66, 214, 78, 206, 92, 192); c.quadraticCurveTo(99, 180, 92, 160); c.bezierCurveTo(90, 142, 96, 134, 118, 132); c.bezierCurveTo(140, 130, 148, 142, 142, 162); c.quadraticCurveTo(134, 180, 142, 192); c.bezierCurveTo(158, 208, 164, 220, 158, 256); c.fill(); // o quadril, a cintura e o peito
          const P = (r0, r1, a, b) => { for (let i = 0; i <= 24; i++) { const t = i / 24; c.beginPath(); c.arc(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, r0 + (r1 - r0) * t, 0, 6.3); c.fill(); } }; // as pernas de cima: coxa, joelho e a ponta cortada
          P(19, 11, [103, 142], [66, 54]); P(11.5, 9, [66, 54], [34, 118]); P(19, 11, [133, 142], [166, 38]); P(11.5, 9, [166, 38], [214, 96]); });
      const m = new T.Mesh(new T.PlaneGeometry(1.18, 1.3), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uS: { value: t }, uX: { value: -1.4 }, uK: { value: 0 } }, vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        fragmentShader: `uniform sampler2D uS; uniform float uX, uK; varying vec2 vU; void main(){ vec2 u = vec2((vU.x - uX) * .95, vU.y * .98); float a = u.x < 0. || u.x > 1. ? 0. : texture2D(uS, u).a; float s = (vU.x - .5) * 1.18, y = 1.005 + vU.y * 1.3; if (s < -.52 || s > .54 || (s > -.025 && s < .05) || y < (s < 0. ? 1.25 : 1.03)) discard; /* só no papel, não na madeira */ gl_FragColor = vec4(.03, .012, .004, a * .86 * uK); }` })); m.renderOrder = 2; m.visible = false; scene.add(m); return m; })();
    sombra.position.set(-0.115, 1.655, -38.31).add(V3(0.92, 0, 0.4).multiplyScalar(0.03)); sombra.rotation.y = Math.atan2(0.92, 0.4);
    let sT = -1; function sombras(dt) { if (sT < 0) return; sT += dt; const U = sombra.material.uniforms; sombra.visible = true; U.uK.value = s01(0, 0.5, sT) * (1 - s01(5.2, 5.6, sT)); const k = s01(0.1, 1.7, sT) * 0.95; U.uX.value = -0.9 + k + Math.sin(sT * 9) * 0.006 * (1 - s01(1.5, 1.8, sT)); if (sT > 5.7) { sT = -1; sombra.visible = false; } }

    /* ---------- os sons: todos feitos na hora pelo navegador, e só quando a música está ligada ---------- */
    const som = (() => { let ruido = null, saida = null; const ac = () => { if (!M.musicaTocando || !M.musicaTocando()) return null; try { const a = M.audioCtx || (M.audioCtx = new (window.AudioContext || window.webkitAudioContext)()); if (a.state === "suspended") a.resume();
          if (!saida) { saida = a.createDynamicsCompressor(); const g = a.createGain(); g.gain.value = 0.5; saida.connect(g); g.connect(a.destination); ruido = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return a; } catch (x) { return null; } };
      const sopro = (a, t, dur, f, Q, vol, tipo = "bandpass", lado = 0) => { const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = ruido; fl.type = tipo; fl.frequency.value = f; fl.Q.value = Q; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(fl); fl.connect(g); let fim = g; if (a.createStereoPanner) { fim = a.createStereoPanner(); fim.pan.value = lado; g.connect(fim); } fim.connect(saida); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.02); };
      return {
        asas(n, dur, vol) { const a = ac(); if (!a) return; const t = a.currentTime; for (let i = 0; i < n * 3; i++) { const u = Math.random(); sopro(a, t + u * dur, 0.07 + Math.random() * 0.05, 500 + Math.random() * 900, 0.8, vol * (0.1 + 0.25 * Math.sin(u * Math.PI)), "bandpass", Math.random() * 1.6 - 0.8); } },
        baque(k = 1, at = 0) { const a = ac(); if (!a) return; const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16); g.gain.setValueAtTime(0.9 * k, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32); o.connect(g); g.connect(saida); o.start(t); o.stop(t + 0.35); sopro(a, t, 0.09, 900, 0.7, 0.5 * k); sopro(a, t + 0.03, 0.2, 260, 0.9, 0.45 * k); },
        telha(n, k = 1) { const a = ac(); if (!a) return; for (let i = 0; i < n * 2; i++) { const t = a.currentTime + i * 0.055 + Math.random() * 0.05; sopro(a, t, 0.05, 1900 + Math.random() * 2200, 9, 0.5 * k); } },
        passo() { const a = ac(); if (!a) return; sopro(a, a.currentTime, 0.035, 1300 + Math.random() * 700, 6, 0.28); sopro(a, a.currentTime + 0.012, 0.05, 320, 1.5, 0.2); },
        pisada(manca) { const a = ac(); if (!a) return; const t = a.currentTime, k = manca ? 0.6 : 0.35; sopro(a, t, 0.08, 210, 1, 0.9 * k); sopro(a, t + 0.01, 0.05, 900, 1.2, 0.4 * k); if (manca) sopro(a, t - 0 + 0.09, 0.28, 620, 2.2, 0.16); }, // o pé, e o toco que arrasta
        osso() { const a = ac(); if (!a) return; const t = a.currentTime; for (let i = 0; i < 4; i++) sopro(a, t + i * 0.028 + Math.random() * 0.02, 0.014, 1500 + Math.random() * 2400, 11, 0.5); },
        peito(k = 1) { const a = ac(); if (!a) return; for (const [d, v] of [[0, 1], [0.19, 0.7]]) { const t = a.currentTime + d, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(64, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.12); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.75 * v * k, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g); g.connect(saida); o.start(t); o.stop(t + 0.22); } }, // o coração
        queda(dur) { const a = ac(); if (!a) return; const t = a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = ruido; s.loop = true; f.type = "bandpass"; f.Q.value = 0.7; f.frequency.setValueAtTime(180, t); f.frequency.exponentialRampToValueAtTime(900, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.55, t + dur * 0.5); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.6); s.connect(f); f.connect(g); g.connect(saida); s.start(t); s.stop(t + dur + 0.7); }, // o vento no túnel
        impulso() { const a = ac(); if (!a) return; sopro(a, a.currentTime + 0.1, 0.5, 420, 0.6, 0.16); for (let i = 0; i < 5; i++) sopro(a, a.currentTime + i * 0.022, 0.016, 2600 + i * 260, 12, 0.3); },
        corvo(at, k) { const a = ac(); if (!a) return; const t = a.currentTime + at, d = 0.26 + Math.random() * 0.12, o = a.createOscillator(), m = a.createOscillator(), mg = a.createGain(), g = a.createGain(), f0 = 480 + Math.random() * 90; o.type = "sawtooth"; o.frequency.setValueAtTime(f0 * 0.9, t); o.frequency.linearRampToValueAtTime(f0 * 1.12, t + d * 0.3); o.frequency.linearRampToValueAtTime(f0 * 0.78, t + d); m.type = "sawtooth"; m.frequency.value = 68; mg.gain.value = 110; m.connect(mg); mg.connect(o.frequency);
          g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16 * k, t + 0.035); g.gain.setValueAtTime(0.14 * k, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d); for (const [f, v] of [[1250, 1], [2300, 0.5]]) { const b = a.createBiquadFilter(), bg = a.createGain(); b.type = "bandpass"; b.frequency.value = f; b.Q.value = 3.2; bg.gain.value = v; o.connect(b); b.connect(bg); bg.connect(g); } g.connect(saida); o.start(t); m.start(t); o.stop(t + d + 0.02); m.stop(t + d + 0.02); sopro(a, t, d, 1500, 2, 0.05 * k); } }; })();

    /* ---------- a hora de cada coisa ---------- */
    const vida = (M.vida = { olhar: { p: V3(), k: 0 }, tremor: 0, boneca, som, C, perseguir, calmo }); let feito = {};
    const uma = (k, f) => { if (!feito[k]) { feito[k] = true; f(); } };
    // um passeio novo começa: tudo volta ao lugar
    vida.comecar = (nome) => { feito = {}; cena = null; cume = 0; sT = -1; fasePg(null); boneca.visible = sombra.visible = false; C.torto = 0; for (const c of P) if (nome === "beco" ? c.g !== 2 : true) c.foi = false; };
    vida.noCaminho = (nome, p, falta) => {
      if (nome === "descida") { if (falta < 20.5) uma("revoada", revoada); if (falta < 9) uma("beiral", () => P.forEach((c) => c.g === 2 && fugir(c, r() * 0.5))); }
      if (nome === "beco") { if (p.z < -27.2) uma("ponte", () => { P.forEach((c) => c.g === 0 && fugir(c, r() * 0.45)); som.asas(6, 1.2, 0.4); som.corvo(0.2, 0.7); som.corvo(0.65, 0.5); });
        if (p.z < -27.7) uma("boneca", () => { cena = { i: 0, t: 0 }; comeca(0); }); if (p.z < -35.7) uma("sombra", () => { sT = 0; });
        if (p.z < -39.5) uma("emcima", () => { som.baque(0.6); som.telha(2, 0.5); som.passo(); }); if (p.z < -43) uma("cume", () => { cume = 1; }); if (p.z < -55.2) uma("muros", () => { P.forEach((c) => c.g === 1 && fugir(c, r() * 0.5)); som.asas(6, 1.1, 0.35); som.corvo(0.3, 0.6); });
        if (p.z < -61.5) uma("recua", () => { if (cume) { cume = 3; cumeT = 0; } }); } };
    let ant = 0; M.ticks.push((t) => { const dt = Math.max(0, Math.min(0.25, t - ant)) * (M.rotaK || 1); ant = t; corvos(t, dt); cair(dt); vez24 += dt * 24; atuar(dt); noCume(dt); persegue(dt); sombras(dt);
      // o olhar da câmera é puxado para o que acontece, sem nunca perder o caminho
      const o = vida.olhar; let k = 0; if (cena && boneca.visible) { k = CENA[cena.i].olhar || 0; o.p.lerp(v1.copy(C.p).addScaledVector(C.f, C.sup === "parede" ? 0.55 : 0.2), Math.min(1, dt * 6)); } else if (cume === 2) { o.p.lerp(C.p, Math.min(1, dt * 4)); k = 0.16; } else if (sT > 0 && sT < 3.3) { o.p.lerp(sombra.position, Math.min(1, dt * 5)); k = 0.72; } else if (voos.some((c) => c.rel && c.t < 1)) { o.p.lerp(JAN, Math.min(1, dt * 5)); k = 0.5; }
      if (!o.k) o.p.copy(cena || cume ? C.p : sT > 0 ? sombra.position : JAN); o.k += (k - o.k) * Math.min(1, dt * 2.6); if (o.k < 0.002 && !k) o.k = 0; vida.tremor = calmo ? 0 : Math.max(0, vida.tremor - dt * 2.4); });
    vida.teste = { revoada, comeca: (i = 0) => { cena = { i, t: 0 }; comeca(i); }, CENA, montar, C, pes, P, voos, cume: () => { cume = 1; }, sombra: () => { sT = 0; } };
  });
})();

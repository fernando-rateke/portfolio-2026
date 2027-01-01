/* Quem vive na cidade, e o que acontece enquanto a câmera anda.

   Na descida (da capa à cafeteria): uma janela pregada com tábuas solta uma revoada de corvos, que passa pela câmera.
   No beco (da cafeteria aos certificados): os corvos da ponte coberta fogem; uma boneca de porcelana, quebrada, com
   lírios no lugar do rosto, rasteja pelo telhado, percebe a câmera e salta de casa em casa, na frente dela; depois a sombra
   dela aparece atrás do papel de uma janela acesa; e, na escadaria, ela está agachada na cumeeira do armazém.
   Os lírios vermelhos do pé das paredes brotam quando se chega perto.

   Os modelos vêm de blender/cidade/vida.py. Nada aqui é animação gravada: a boneca acha com as mãos e os pés o telhado de
   verdade (vida.json traz o relevo), e dobra joelhos e cotovelos sozinha. Ela se mexe aos trancos de propósito.
   Quem diz a hora é caminho.js: M.vida.noCaminho(nome, posição) a cada quadro; M.vida.olhar puxa o olhar da câmera. */
(() => {
  const M = (window.MUNDO = window.MUNDO || {});
  M.builders = M.builders || [];
  M.builders.push(async (M) => {
    const { T, scene, camera, V3, h: chao } = M;
    const [gl, D, pintura] = await Promise.all([M.load("vida"), fetch("/cidade/modelos/vida.json" + M.VERSAO).then((r) => r.json()).catch(() => null), new Promise((ok) => M.texL.load("/cidade/modelos/boneca.webp" + M.VERSAO, ok, undefined, () => ok(null)))]);
    if (!gl || !D) return;
    const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches, limita = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), s01 = (a, b, x) => { const t = limita((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    let sem = 5; const r = () => (sem = (sem * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * r();
    // as peças, em medidas normais (o arquivo vem compactado)
    const G = {}; gl.updateMatrixWorld(true);
    gl.traverse((o) => { if (!o.isMesh) return; const g = new T.BufferGeometry(); g.setIndex(o.geometry.index);
      for (const k in o.geometry.attributes) { const a = o.geometry.attributes[k], b = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) b[i * a.itemSize + j] = [a.getX, a.getY, a.getZ, a.getW][j].call(a, i); g.setAttribute(k, new T.BufferAttribute(b, a.itemSize)); }
      g.applyMatrix4(o.matrixWorld); G[o.name] = g; });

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
    const matB = M.banhar(new T.MeshStandardMaterial({ map: pintura, color: 0xa39c92, roughness: 0.42, metalness: 0, side: T.DoubleSide, emissive: 0x23262a, emissiveMap: pintura }), true); if (pintura) { pintura.encoding = T.sRGBEncoding; pintura.flipY = false; pintura.anisotropy = 4; }
    const boneca = new T.Group(); boneca.visible = false; scene.add(boneca); const B = {};
    const poe = (nome, g, mat = matB) => { const m = new T.Mesh(g, mat); m.matrixAutoUpdate = false; m.frustumCulled = false; boneca.add(m); return (B[nome] = m); };
    for (const k of ["quadril", "barriga", "peito", "pescoco", "cabeca"]) poe(k, G["b_" + k]);
    const matR = M.banhar(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide })); poe("ramo", G.b_ramo, matR);
    for (const s of ["e", "d"]) for (const k of ["coxa", "canela", "pe", "braco", "antebraco", "mao"]) poe(k + s, G["b_" + k]);
    /* dois ossos entre a junta A e o alvo: o joelho (ou cotovelo) aponta para "polo". Cada osso desce no -y da própria peça. */
    const X = V3(), Y = V3(), Z = V3(), J = V3(), A = V3(), al = V3(), pl = V3(), base = new T.Matrix4();
    const osso = (m, de, para, frente) => { Y.copy(de).sub(para).normalize(); Z.copy(frente).addScaledVector(Y, -frente.dot(Y)).normalize().negate(); X.crossVectors(Y, Z); base.makeBasis(X, Y, Z).setPosition(de); m.matrix.copy(base); m.matrixWorldNeedsUpdate = true; };
    function membro(s, perna, junta, alvo, polo, ponta) { const a = perna ? 0.5 : 0.42, b = perna ? 0.52 : 0.44; al.copy(alvo).sub(junta); let d = al.length(); const mx = (a + b) * 0.995; if (d > mx) { al.multiplyScalar(mx / d); d = mx; } al.normalize(); const fim = A.copy(junta).addScaledVector(al, d);
      const c = limita((a * a + d * d - b * b) / (2 * a * d), -1, 1), sn = Math.sqrt(1 - c * c); pl.copy(polo).addScaledVector(al, -polo.dot(al)).normalize(); J.copy(junta).addScaledVector(al, a * c).addScaledVector(pl, a * sn); const frente = perna ? pl : pl.clone().negate();
      const f = frente.clone(), jo = J.clone(), fi = fim.clone(); osso(B[(perna ? "coxa" : "braco") + s], junta, jo, f); osso(B[(perna ? "canela" : "antebraco") + s], jo, fi, f); const pt = B[(perna ? "pe" : "mao") + s]; Y.copy(ponta.y); Z.copy(ponta.z); X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y); base.makeBasis(X, Y, Z).setPosition(fi); pt.matrix.copy(base); }
    // o relevo dos telhados por onde ela anda
    const R = D.telhado, H = Uint8Array.from(atob(R.h), (c) => c.charCodeAt(0)); const relevo = (x, z) => { const i = Math.round((x - R.x) / R.p), k = Math.round((z - R.z) / R.p); return i < 0 || k < 0 || i >= R.nx || k >= R.nz ? -9 : H[k * R.nx + i] / 25; };
    /* o corpo: centro, para onde é "em cima" (sai da superfície), para onde vai, e quanto está em pé (0 de quatro, 1 agachada) */
    const C = { p: V3(), n: V3(0, 1, 0), f: V3(0, 0, -1), ar: 0, pe: 0, cab: V3(), cabK: 0, torto: 0, sup: "telhado", escala: 1.06 };
    const pes = [0, 1, 2, 3].map(() => ({ de: V3(), at: V3(), para: V3(), k: 1 })); // mão e, mão d, pé e, pé d
    const CASA = [[-0.42, 0.62], [0.42, 0.62], [-0.5, -0.42], [0.5, -0.42]], lat = V3(), esp = V3(), tq = V3();
    const pisa = (i, out, adianta = 0) => { const [l, f] = CASA[i], e1 = C.pe; lat.crossVectors(C.f, C.n).normalize(); out.copy(C.p).addScaledVector(lat, l * (1 - e1 * 0.35)).addScaledVector(C.f, (f + adianta) * (1 - e1) + e1 * (i < 2 ? 0.34 : 0.1)).addScaledVector(C.n, (C.sup === "chao" ? -0.53 : -0.42) - e1 * 0.05);
      if (C.sup === "telhado") { const y = relevo(out.x, out.z); if (Math.abs(y - out.y) < 0.55) out.y = y + 0.03; } else if (C.sup === "chao") out.y = chao(out.x, out.z) + 0.03; return out; };
    const firma = () => pes.forEach((p, i) => { pisa(i, p.at); p.k = 1; });
    const SENT = new T.Matrix4(), mP = new T.Matrix4(), mQ = new T.Matrix4(), v1 = V3(), v2 = V3(), v3 = V3(), eixo = (m, a, b, c, p) => m.makeBasis(a, b, c).setPosition(p);
    function montar(t) {
      // espinha: de quatro ela vai deitada para a frente, de barriga para o telhado; agachada, sobe
      lat.crossVectors(C.f, C.n).normalize(); const k = C.pe * 1.25 + C.ar * 0.25; esp.copy(C.f).multiplyScalar(Math.cos(k)).addScaledVector(C.n, Math.sin(k)).normalize(); const costas = v3.crossVectors(lat, esp).normalize(); // +z da peça = costas
      const bac = v1.copy(C.p).addScaledVector(C.f, -0.2 * (1 - C.pe)).clone(); eixo(mP, lat, esp, costas, bac); boneca.scale.setScalar(1); B.quadril.matrix.copy(mP);
      const rod = (m, y, ax, ay, az, nome) => { mQ.makeRotationFromEuler(e.set(ax, ay, az)); mQ.setPosition(0, y, 0); m.multiply(mQ); B[nome].matrix.copy(m); return m; };
      const tr = C.torto; SENT.copy(mP); rod(SENT, 0.17, -0.12 - C.pe * 0.1, tr * 0.25, tr * 0.12, "barriga"); rod(SENT, 0.11, -0.16, tr * 0.3, tr * 0.16, "peito"); const ombro = SENT.clone(); rod(SENT, 0.36, 0.3 - C.pe * 0.2, 0, tr * 0.2, "pescoco");
      // a cabeça: fica tombada e, quando percebe, vira de uma vez para quem olha
      v1.setFromMatrixPosition(mQ.copy(SENT).multiply(mt.makeTranslation(0, 0.105, 0))); const cb = B.cabeca; mQ.copy(SENT).setPosition(v1); const q0 = new T.Quaternion().setFromRotationMatrix(mQ); q0.multiply(q.setFromEuler(e.set(0.9 * (1 - C.pe), 0, 0.35 + tr * 0.2)));
      if (C.cabK > 0) { Z.copy(v1).sub(C.cab).normalize(); X.crossVectors(cima, Z).normalize(); Y.crossVectors(Z, X); base.makeBasis(X, Y, Z); const q1 = new T.Quaternion().setFromRotationMatrix(base).multiply(q.setFromEuler(e.set(0, 0, 0.55 + tr * 0.5))); q0.slerp(q1, C.cabK); }
      cb.matrix.compose(v1, q0, um); B.ramo.matrix.copy(cb.matrix);
      for (let i = 0; i < 4; i++) { const perna = i > 1, s = i % 2 ? "d" : "e", l = i % 2 ? 1 : -1; const junta = new T.Vector3(perna ? l * 0.085 : l * 0.178, perna ? -0.06 : 0.275, 0).applyMatrix4(perna ? mP : ombro);
        // joelhos e cotovelos para fora e para cima, como uma aranha
        const polo = v2.copy(lat).multiplyScalar(l * (perna ? 0.9 : 0.75)).addScaledVector(C.n, 1 - C.ar * 0.6).addScaledVector(C.f, perna ? 0.5 + C.pe : -0.35).normalize().clone(); const y = v1.copy(C.n).multiplyScalar(perna ? 0.75 : 0.25).addScaledVector(C.f, perna ? -0.35 : -1).addScaledVector(lat, -l * 0.25).normalize().clone(), z = perna ? C.f.clone().negate() : C.n.clone().negate(); if (perna) z.addScaledVector(C.n, 0.2);
        membro(s, perna, junta, pes[i].at, polo, { y, z }); }
      boneca.updateMatrixWorld(true);
    }
    /* o passo: quando a mão ou o pé fica para trás, ele salta para o próximo apoio; nunca dois do mesmo lado de uma vez */
    function passos(dt, rapidez) { const anda = pes.filter((p) => p.k < 1).length; let pior = -1, d0 = 0.2; if (anda < 2) pes.forEach((p, i) => { if (p.k < 1 || pes[i ^ 1].k < 1) return; const d = pisa(i, tq).distanceTo(p.at); if (d > d0) { d0 = d; pior = i; } });
      if (pior >= 0) { const p = pes[pior]; p.k = 0; p.de.copy(p.at); pisa(pior, p.para, 0.2); som.passo(); }
      pes.forEach((p) => { if (p.k >= 1) return; p.k = Math.min(1, p.k + dt * rapidez); p.at.copy(p.de).lerp(p.para, s01(0, 1, p.k)).addScaledVector(C.n, Math.sin(p.k * Math.PI) * 0.16); }); }
    const noAr = (f) => pes.forEach((p, i) => { const l = i % 2 ? 1 : -1, perna = i > 1; lat.crossVectors(C.f, C.n).normalize(); tq.copy(C.p); // esticada no meio do salto, mãos na frente, pernas atrás
      if (perna) tq.addScaledVector(C.f, -0.35 - 0.62 * Math.sin(f * Math.PI)).addScaledVector(lat, l * (0.2 + 0.2 * f)).addScaledVector(C.n, -0.3 + 0.15 * Math.sin(f * Math.PI)); else tq.addScaledVector(C.f, 0.72 + 0.4 * Math.sin(f * Math.PI * 0.8)).addScaledVector(lat, l * (0.25 + 0.3 * f)).addScaledVector(C.n, 0.1 - 0.35 * f); p.at.lerp(tq, 0.45); });

    /* ---------- a cena dela no beco. Cada linha: o que faz, quanto dura, aonde chega ---------- */
    const CENA = [ // (olhar: quanto ela puxa o olhar da câmera)
      { o: "anda", dur: 1.7, de: [4.2, -41.2], ate: [1.5, -40.9], olhar: 0.4 },
      { o: "para", dur: 0.9, olhar: 0.62 },
      { o: "salta", dur: 0.72, ate: [-0.55, 3.92, -36.6], alto: 1.5, f: [-0.45, 0, 0.9], tremor: 0.5, telhas: 5, olhar: 0.7 },
      { o: "para", dur: 0.5, torto: 1, olhar: 0.75 },
      { o: "salta", dur: 0.68, ate: [0.3, 0.56, -34.6], alto: 0.7, f: [-0.3, 0, 0.95], sup: "chao", tremor: 1, telhas: 3, olhar: 0.85 }, // cai no meio do beco
      { o: "para", dur: 1.25, torto: 1, olhar: 0.85 },
      { o: "salta", dur: 0.5, ate: [-0.92, 2.8, -33.25], alto: 0.5, f: [-0.2, 0.8, 0.5], n: [0.93, 0, 0.36], sup: "parede", tremor: 0.8, olhar: 0.85 }, // agarra na parede, ao lado da câmera
      { o: "para", dur: 0.55, torto: 1, olhar: 0.85 },
      { o: "salta", dur: 0.9, ate: [1.75, 5.8, -34.5], alto: 0.95, f: [0.8, 0, -0.5], tremor: 0.9, telhas: 5, olhar: 0.75 }, // cruza por cima, para o telhado do outro lado
      { o: "para", dur: 0.35, olhar: 0.3 },
      { o: "salta", dur: 0.8, ate: [4.4, 5.2, -37], alto: 1.1, f: [0.6, 0, -0.8], olhar: 0.1 },
      { o: "some" }];
    let cena = null; const de = V3(), ate = V3(), fDe = V3(), fAte = V3(), nDe = V3(), nAte = V3();
    function comeca(i) { const a = CENA[i]; cena.i = i; cena.t = 0; if (a.o === "anda") { C.sup = "telhado"; C.n.set(0, 1, 0); C.pe = C.ar = 0; C.p.set(a.de[0], relevo(...a.de) + 0.46, a.de[1]); C.f.set(a.ate[0] - a.de[0], 0, a.ate[1] - a.de[1]).normalize(); firma(); boneca.visible = true; }
      if (a.o === "salta") { de.copy(C.p); ate.set(...a.ate); fDe.copy(C.f); fAte.set(...a.f).normalize(); nDe.copy(C.n); nAte.set(...(a.n || [0, 1, 0])).normalize(); som.impulso(); }
      if (a.o === "some") { boneca.visible = false; cena = null; } }
    let passoT = 0;
    function atuar(dt) { if (!cena) return; const a = CENA[cena.i]; cena.t += dt; const u = limita(cena.t / a.dur);
      if (a.o === "anda") { // avança aos trancos: corre, trava, corre
        const k = limita(u + Math.sin(u * 18.8) * 0.035); C.p.x = a.de[0] + (a.ate[0] - a.de[0]) * k; C.p.z = a.de[1] + (a.ate[1] - a.de[1]) * k; C.p.y += (relevo(C.p.x, C.p.z) + 0.46 - C.p.y) * Math.min(1, dt * 9); passos(dt, 8.5); C.cabK *= 0.8; }
      if (a.o === "para") { C.cab.copy(camera.position); C.cabK = cena.t > 0.22 ? Math.min(1, C.cabK + dt * 11) : C.cabK; const tq2 = Math.floor(cena.t * 7); C.torto = (a.torto || 0.35) * Math.sin(tq2 * 2.4) * 0.6; passos(dt, 7); }
      if (a.o === "salta") { const pre = 0.16; if (u < pre) { const s = Math.sin((u / pre) * 1.57); C.p.copy(de).addScaledVector(nDe, -0.16 * s); C.torto *= 0.7; }
        else { const k = (u - pre) / (1 - pre); C.p.copy(de).lerp(ate, k); C.p.y += 4 * a.alto * k * (1 - k); C.ar = Math.sin(k * Math.PI); C.n.copy(nDe).lerp(nAte, s01(0.35, 0.95, k)).normalize(); v1.copy(ate).sub(de).setY((ate.y - de.y) * 0.5 + a.alto * 2 * (1 - 2 * k)).normalize(); C.f.copy(fDe).lerp(v1, s01(0, 0.25, k)).lerp(fAte, s01(0.65, 1, k)); C.f.addScaledVector(C.n, -C.f.dot(C.n)).normalize(); C.cabK = Math.max(C.cabK * 0.92, s01(0.5, 0.9, k) * 0.7); noAr(k); }
        if (u >= 1) { C.ar = 0; C.sup = a.sup || "telhado"; C.n.copy(nAte); C.f.copy(fAte).addScaledVector(nAte, -fAte.dot(nAte)).normalize(); C.p.copy(ate); pes.forEach((p, i) => { p.de.copy(p.at); pisa(i, p.para); p.k = 0.6; }); vida.tremor = Math.max(vida.tremor, a.tremor || 0); som.baque(0.9); if (a.telhas) telhas(v1.copy(C.p).addScaledVector(C.n, -0.4), a.telhas, v2.copy(C.n).setY(0).addScaledVector(fAte, 0.8).multiplyScalar(1.4)); } }
      if (cena.t >= a.dur) comeca(cena.i + 1);
      if (!cena) return; passoT += dt; if (passoT > 1 / 24) { passoT = 0; montar(); } // (24 poses por segundo: um tranco de boneco de cordas)
    }
    // agachada na cumeeira do armazém, contra o céu: quando se chega à escadaria ela se levanta um pouco, tomba a cabeça e recua
    let cume = 0, cumeT = 0; function noCume(dt) { if (!cume) return; cumeT += dt; if (cume === 1) { C.sup = "cume"; C.p.set(0.05, 11.72, -74.3); C.n.set(0, 1, 0); C.f.set(0, 0, 1); C.pe = 1; C.ar = 0; C.torto = 0.25; C.cabK = 1; firma(); pes[2].at.y = pes[3].at.y = 11.13; pes[0].at.y = pes[1].at.y = 11.1; boneca.visible = true; cume = 2; cumeT = 0; }
      C.cab.copy(camera.position); const k = Math.floor(cumeT * 2.3); C.torto = 0.3 + 0.35 * Math.sin(k * 2.9); if (cume === 3) { const u = limita(cumeT / 0.8); C.p.z = -74.3 - u * u * 3; C.p.y = 11.72 + 0.35 * Math.sin(u * 2.2) - u * u * 2.6; C.torto = 0; noAr(u * 0.5); if (u >= 1) { cume = 0; boneca.visible = false; return; } }
      passoT += dt; if (passoT > 1 / 24) { passoT = 0; montar(); } }

    /* ---------- a sombra atrás do papel da janela acesa ---------- */
    const sombra = (() => { const t = M.canvasTex(256, 256, (c) => { c.clearRect(0, 0, 256, 256); c.filter = "blur(3px)"; c.fillStyle = c.strokeStyle = "#000"; c.lineCap = c.lineJoin = "round"; const L = (w, ...p) => { c.lineWidth = w; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
          c.beginPath(); c.moveTo(92, 256); c.bezierCurveTo(98, 200, 84, 170, 86, 138); c.quadraticCurveTo(112, 118, 142, 134); c.bezierCurveTo(146, 170, 134, 200, 142, 256); c.fill(); L(13, [113, 130], [119, 104]); c.save(); c.translate(128, 82); c.rotate(0.42); c.beginPath(); c.ellipse(0, 0, 19, 26, 0, 0, 6.3); c.fill(); c.restore();
          for (const [x, y, k] of [[146, 58, 1], [160, 76, 0.85], [134, 48, 0.8]]) for (let i = 0; i < 7; i++) { const a = -2.4 + i * 0.42; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * 17 * k, y + Math.sin(a) * 17 * k, x + Math.cos(a) * 21 * k, y + Math.sin(a) * 12 * k); c.stroke(); }
          L(11, [140, 142], [172, 168], [188, 122]); L(8, [188, 122], [190, 104]); for (let i = 0; i < 4; i++) L(3.4, [186 + i * 3, 106], [176 + i * 9, 78 - (i % 3) * 3]); L(11, [90, 144], [72, 186], [78, 226]); });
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
        impulso() { const a = ac(); if (!a) return; sopro(a, a.currentTime + 0.1, 0.5, 420, 0.6, 0.16); for (let i = 0; i < 5; i++) sopro(a, a.currentTime + i * 0.022, 0.016, 2600 + i * 260, 12, 0.3); },
        corvo(at, k) { const a = ac(); if (!a) return; const t = a.currentTime + at, d = 0.26 + Math.random() * 0.12, o = a.createOscillator(), m = a.createOscillator(), mg = a.createGain(), g = a.createGain(), f0 = 480 + Math.random() * 90; o.type = "sawtooth"; o.frequency.setValueAtTime(f0 * 0.9, t); o.frequency.linearRampToValueAtTime(f0 * 1.12, t + d * 0.3); o.frequency.linearRampToValueAtTime(f0 * 0.78, t + d); m.type = "sawtooth"; m.frequency.value = 68; mg.gain.value = 110; m.connect(mg); mg.connect(o.frequency);
          g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16 * k, t + 0.035); g.gain.setValueAtTime(0.14 * k, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d); for (const [f, v] of [[1250, 1], [2300, 0.5]]) { const b = a.createBiquadFilter(), bg = a.createGain(); b.type = "bandpass"; b.frequency.value = f; b.Q.value = 3.2; bg.gain.value = v; o.connect(b); b.connect(bg); bg.connect(g); } g.connect(saida); o.start(t); m.start(t); o.stop(t + d + 0.02); m.stop(t + d + 0.02); sopro(a, t, d, 1500, 2, 0.05 * k); } }; })();

    /* ---------- a hora de cada coisa ---------- */
    const vida = (M.vida = { olhar: { p: V3(), k: 0 }, tremor: 0, boneca, som, C }); let feito = {};
    const uma = (k, f) => { if (!feito[k]) { feito[k] = true; f(); } };
    // um passeio novo começa: tudo volta ao lugar
    vida.comecar = (nome) => { feito = {}; cena = null; cume = 0; sT = -1; boneca.visible = sombra.visible = false; C.cabK = 0; C.torto = 0; for (const c of P) if (nome === "beco" ? c.g !== 2 : true) c.foi = false; };
    vida.noCaminho = (nome, p, falta) => {
      if (nome === "descida") { if (falta < 20.5) uma("revoada", revoada); if (falta < 9) uma("beiral", () => P.forEach((c) => c.g === 2 && fugir(c, r() * 0.5))); }
      if (nome === "beco") { if (p.z < -27.2) uma("ponte", () => { P.forEach((c) => c.g === 0 && fugir(c, r() * 0.45)); som.asas(6, 1.2, 0.4); som.corvo(0.2, 0.7); som.corvo(0.65, 0.5); });
        if (p.z < -27.7) uma("boneca", () => { cena = { i: 0, t: 0 }; comeca(0); }); if (p.z < -35.7) uma("sombra", () => { sT = 0; });
        if (p.z < -39.5) uma("emcima", () => { som.baque(0.6); som.telha(2, 0.5); som.passo(); }); if (p.z < -43) uma("cume", () => { cume = 1; }); if (p.z < -55.2) uma("muros", () => { P.forEach((c) => c.g === 1 && fugir(c, r() * 0.5)); som.asas(6, 1.1, 0.35); som.corvo(0.3, 0.6); });
        if (p.z < -61.5) uma("recua", () => { if (cume) { cume = 3; cumeT = 0; } }); } };
    let ant = 0; M.ticks.push((t) => { const dt = Math.max(0, Math.min(0.25, t - ant)) * (M.rotaK || 1); ant = t; corvos(t, dt); cair(dt); atuar(dt); noCume(dt); sombras(dt);
      // o olhar da câmera é puxado para o que acontece, sem nunca perder o caminho
      const o = vida.olhar; let k = 0; if (cena && boneca.visible) { k = CENA[cena.i].olhar || 0; o.p.lerp(v1.copy(C.p).addScaledVector(C.f, C.sup === "parede" ? 0.55 : 0.2), Math.min(1, dt * 6)); } else if (cume === 2) { o.p.lerp(C.p, Math.min(1, dt * 4)); k = 0.16; } else if (sT > 0 && sT < 3.3) { o.p.lerp(sombra.position, Math.min(1, dt * 5)); k = 0.72; } else if (voos.some((c) => c.rel && c.t < 1)) { o.p.lerp(JAN, Math.min(1, dt * 5)); k = 0.5; }
      if (!o.k) o.p.copy(cena || cume ? C.p : sT > 0 ? sombra.position : JAN); o.k += (k - o.k) * Math.min(1, dt * 2.6); if (o.k < 0.002 && !k) o.k = 0; vida.tremor = calmo ? 0 : Math.max(0, vida.tremor - dt * 2.4); });
    vida.teste = { revoada, comeca: (i = 0) => { cena = { i, t: 0 }; comeca(i); }, CENA, montar, C, pes, P, voos, cume: () => { cume = 1; }, sombra: () => { sT = 0; } };
  });
})();

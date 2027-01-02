/* A boneca: o corpo e os movimentos. Uma pele só (blender/cidade/boneca.py), com um segundo par de pernas no lugar dos braços
   e da cabeça, presa a um esqueleto de onze ossos. Nada é animação gravada: as quatro pontas procuram o chão, o telhado ou a
   parede de verdade, e joelhos e quadris dobram sozinhos. Ela rasteja de quatro (C.pe = 0) ou anda em pé, mancando, com as
   pernas de cima dobradas no ar (C.pe = 1). Quem diz aonde ela vai é vida.js. */
(() => {
  const M = (window.MUNDO = window.MUNDO || {});
  // as peças de um .glb compactado, em medidas normais
  M.pecas = (gl) => { const { T } = M, G = {}; gl.updateMatrixWorld(true);
    gl.traverse((o) => { if (!o.isMesh) return; const g = new T.BufferGeometry(); g.setIndex(o.geometry.index);
      for (const k in o.geometry.attributes) { const a = o.geometry.attributes[k], b = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) b[i * a.itemSize + j] = [a.getX, a.getY, a.getZ, a.getW][j].call(a, i); g.setAttribute(k, new T.BufferAttribute(b, a.itemSize)); }
      g.applyMatrix4(o.matrixWorld); let n = o; while (n && !n.name) n = n.parent; const nome = n.name.replace(/_\d+$/, ""); (G[nome] = G[nome] || []).push({ g, mat: o.material.name }); }); return G; };

  M.criaBoneca = async ({ relevo, passo }) => {
    const { T, scene, V3, h: chao } = M, tex = (n, srgb) => new Promise((ok) => M.texL.load(`/cidade/modelos/boneca-${n}.webp` + M.VERSAO, (t) => { t.flipY = false; t.anisotropy = 4; if (srgb) t.encoding = T.sRGBEncoding; ok(t); }, undefined, () => ok(null)));
    const [gl, cor, rel] = await Promise.all([M.load("boneca"), tex("cor", true), tex("relevo")]); if (!gl) return null;
    const s01 = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, limita = (x, a, b) => Math.max(a, Math.min(b, x));
    const g = Object.values(M.pecas(gl))[0][0].g;

    /* ---------- o esqueleto: onde cada osso nasce com ela em pé, e quanto cada ponto da pele segue cada osso ---------- */
    const OSSOS = [["quadril", 0, 0.94], ["barriga", 0, 1.14], ["peito", 0, 1.3], ["coxae", -0.088, 0.94], ["coxad", 0.088, 0.94], ["canelae", -0.0845, 0.5], ["canelad", 0.0845, 0.5], ["cimae", -0.085, 1.42], ["cimad", 0.085, 1.42], ["pontae", -0.095, 1.85], ["pontad", 0.095, 1.85]];
    const bones = OSSOS.map(() => { const b = new T.Bone(); b.matrixAutoUpdate = false; return b; }), B = Object.fromEntries(OSSOS.map(([n], i) => [n, bones[i]]));
    { const p = g.attributes.position, n = p.count, ix = new Uint16Array(n * 4), pe = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), d = x > 0 ? 1 : 0, lado = s01(0, 0.045, Math.abs(x)), w = [];
        const perna = s01(1.0, 0.84, y) * (lado + (1 - lado) * s01(0.84, 0.68, y)), cima = s01(1.36, 1.55, y) * (lado + (1 - lado) * s01(1.5, 1.64, y)), meio = 1 - perna - cima;
        if (perna > 0) { const k = s01(0.575, 0.43, y); w.push([3 + d, perna * (1 - k)], [5 + d, perna * k]); }
        if (cima > 0) { const k = s01(1.785, 1.925, y); w.push([7 + d, cima * (1 - k)], [9 + d, cima * k]); }
        if (meio > 0) { const a = s01(1.05, 1.2, y), b = s01(1.2, 1.36, y); w.push([0, meio * (1 - a)], [1, meio * a * (1 - b)], [2, meio * a * b]); }
        w.sort((a, b) => b[1] - a[1]); const t = w.slice(0, 4).reduce((s, q) => s + q[1], 0); w.slice(0, 4).forEach(([o, v], k) => { ix[i * 4 + k] = o; pe[i * 4 + k] = v / t; }); }
      g.setAttribute("skinIndex", new T.BufferAttribute(ix, 4)); g.setAttribute("skinWeight", new T.BufferAttribute(pe, 4)); }
    const mat = M.banhar(new T.MeshStandardMaterial({ map: cor, normalMap: rel, color: 0xd9d9d6, roughness: 0.55, metalness: 0 }));
    const boneca = new T.SkinnedMesh(g, mat); boneca.frustumCulled = false; boneca.visible = false; boneca.bind(new T.Skeleton(bones, OSSOS.map(([, x, y]) => new T.Matrix4().makeTranslation(-x, -y, 0))), new T.Matrix4()); scene.add(boneca);

    /* ---------- o corpo: o meio das costas, para onde é "em cima" (sai da superfície) e para onde vai ---------- */
    const C = { p: V3(), n: V3(0, 1, 0), f: V3(0, 0, -1), ar: 0, pe: 0, torto: 0, sup: "telhado", tique: 0, ginga: 0, curva: 0 };
    const pes = [0, 1, 2, 3].map(() => ({ de: V3(), at: V3(), para: V3(), k: 1 })); // pontas de cima (e, d) e pés (e, d)
    const COXA = 0.44, CANELA = 0.5, CIMA = 0.43, PONTA = [0.28, 0.35], MEIO = 0.24;
    const CASA = [[-0.4, 0.6], [0.4, 0.6], [-0.46, -0.5], [0.46, -0.5]], lat = V3(), esp = V3(), tq = V3(), X = V3(), Y = V3(), Z = V3(), v1 = V3(), v2 = V3(), base = new T.Matrix4(), mP = new T.Matrix4(), mQ = new T.Matrix4(), SENT = new T.Matrix4(), e = new T.Euler();
    const altura = (pe) => 0.44 + 0.69 * pe; // do chão ao meio das costas
    const pisa = (i, out, adianta = 0) => { const [l, f] = CASA[i], k = C.pe, perna = i > 1; lat.crossVectors(C.f, C.n).normalize(); out.copy(C.p).addScaledVector(lat, l + ((perna ? Math.sign(l) * 0.1 : l) - l) * k).addScaledVector(C.f, (f + adianta) * (1 - k) + (adianta + (perna ? 0.02 : 0.5)) * k).addScaledVector(C.n, -altura(k));
      if (C.sup === "telhado") { const y = relevo(out.x, out.z); if (Math.abs(y - out.y) < 0.6) out.y = y + 0.01; } else if (C.sup === "chao") out.y = chao(out.x, out.z) + 0.01; return out; };
    const firma = () => pes.forEach((p, i) => { pisa(i, p.at); p.k = 1; });
    // um osso da perna: nasce em "de", corre na direção de "eixo" (o lado de cima dele) e o joelho olha para "frente"
    const osso = (b, de, eixo, frente) => { Y.copy(eixo).normalize(); Z.copy(frente).addScaledVector(Y, -frente.dot(Y)).normalize(); X.crossVectors(Y, Z); base.makeBasis(X, Y, Z).setPosition(de); b.matrixWorld.copy(base); };
    const al = V3(), pl = V3(), J = V3(), F = V3(), ax = V3(), sh = V3();
    function membro(i, junta, alvo, polo) { const perna = i > 1, d01 = i % 2, a = perna ? COXA : CIMA, b = perna ? CANELA : PONTA[d01]; al.copy(alvo).sub(junta); let d = al.length(); al.normalize(); d = limita(d, Math.abs(a - b) + 0.06, (a + b) * 0.995); F.copy(junta).addScaledVector(al, d);
      const c = limita((a * a + d * d - b * b) / (2 * a * d), -1, 1); pl.copy(polo).addScaledVector(al, -polo.dot(al)).normalize(); J.copy(junta).addScaledVector(al, a * c).addScaledVector(pl, a * Math.sqrt(1 - c * c)); const s = d01 ? "d" : "e";
      // em pé, as pernas de baixo olham para a frente (-z da peça); as de cima têm o joelho virado para as costas (+z)
      if (perna) { osso(B["coxa" + s], junta, ax.copy(junta).sub(J), sh.copy(pl).negate()); osso(B["canela" + s], J, ax.copy(J).sub(F), sh); } else { osso(B["cima" + s], junta, ax.copy(J).sub(junta), pl); osso(B["ponta" + s], J, ax.copy(F).sub(J), pl); } }
    const ac = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; }; // um número torto por tranco
    function montar() {
      const k0 = C.pe, tk = C.tique, em = k0 * 1.5 + C.ar * 0.2 + C.curva; lat.crossVectors(C.f, C.n).normalize(); esp.copy(C.f).multiplyScalar(Math.cos(em)).addScaledVector(C.n, Math.sin(em)).normalize(); const costas = tq.crossVectors(lat, esp).normalize();
      mP.makeBasis(lat, esp, costas).setPosition(v1.copy(C.p).addScaledVector(esp, -MEIO)); mQ.makeRotationFromEuler(e.set(0, C.ginga * 0.5, C.ginga * 0.22)); mP.multiply(mQ); B.quadril.matrixWorld.copy(mP);
      const tr = C.torto, roda = (y, a, b, c) => { mQ.makeRotationFromEuler(e.set(a, b, c)); mQ.setPosition(0, y, 0); SENT.multiply(mQ); return SENT; }; SENT.copy(mP);
      B.barriga.matrixWorld.copy(roda(0.2, 0.1 * k0 - 0.14 * (1 - k0), tr * 0.35 - C.ginga * 0.3, tr * 0.2 - C.ginga * 0.2)); B.peito.matrixWorld.copy(roda(0.16, 0.16 * k0 - 0.14 * (1 - k0) + 0.1 * ac(tk) * k0, tr * 0.45 - C.ginga * 0.35, tr * 0.26 - C.ginga * 0.16));
      for (let i = 0; i < 4; i++) { const perna = i > 1, d = i % 2, l = d ? 1 : -1; const junta = new T.Vector3(l * (perna ? 0.088 : 0.085), perna ? 0 : 0.12, 0).applyMatrix4(perna ? mP : SENT), polo = v2.copy(lat).multiplyScalar(l * (perna ? 0.85 : 0.7)).addScaledVector(C.n, perna ? 0.3 : 1).addScaledVector(C.f, perna ? 0.55 : -0.25);
        if (perna) { polo.normalize().lerp(v1.copy(C.f).addScaledVector(lat, l * 0.12), k0).normalize(); membro(i, junta, pes[i].at, polo); continue; }
        // em pé, as de cima ficam no ar: coxas para o alto, abertas, e as pontas dobradas para a frente, tremendo
        const alvo = pes[i].at.clone(); if (k0 > 0) { const t1 = ac(tk * 1.7 + i * 5), t2 = ac(tk * 0.6 + i * 3 + 1); const kd = new T.Vector3(l * (0.2 + 0.13 * t1) + 0.1 * t2, 1, 0.3 - 0.2 * d + 0.16 * t2).normalize().transformDirection(SENT), cd = new T.Vector3(l * (0.1 - 0.16 * t2), -0.5 + 0.35 * t1 + 0.35 * d, -1).normalize().transformDirection(SENT);
          v1.copy(junta).addScaledVector(kd, CIMA).addScaledVector(cd, PONTA[d]); alvo.lerp(v1, k0); polo.normalize().lerp(kd, k0).normalize(); } else polo.normalize();
        membro(i, junta, alvo, polo); }
    }
    /* o passo. De quatro: a ponta que ficou para trás salta para o próximo apoio, nunca duas do mesmo lado. Em pé: um pé de
       cada vez, e o lado direito (o toco enfaixado) manca: passo mais curto, mais baixo e mais pesado. */
    function passos(dt, rapidez) {
      if (C.pe > 0.5) { const [a, b] = [pes[2], pes[3]]; if (a.k >= 1 && b.k >= 1) { let pior = -1, m = 0.17; for (const i of [2, 3]) { const d = pisa(i, tq).sub(pes[i].at); const q = Math.max(d.dot(C.f), d.length() * 0.75); if (q > m) { m = q; pior = i; } }
          if (pior > 0) { const p = pes[pior]; p.k = 0; p.de.copy(p.at); pisa(pior, p.para, pior === 3 ? 0.15 : 0.24); } }
        for (const i of [2, 3]) { const p = pes[i]; if (p.k >= 1) continue; p.k = Math.min(1, p.k + dt * rapidez * (i === 3 ? 0.42 : 0.34)); p.at.copy(p.de).lerp(p.para, s01(0, 1, p.k)).addScaledVector(C.n, Math.sin(p.k * Math.PI) * (i === 3 ? 0.05 : 0.11)); if (p.k >= 1) passo(true, i === 3); }
        const g = (a.k < 1 ? 1 : 0) - (b.k < 1 ? 1.5 : 0); C.ginga += (g - C.ginga) * Math.min(1, dt * 7); pisa(0, pes[0].at); pisa(1, pes[1].at); return; }
      C.ginga *= 1 - Math.min(1, dt * 8);
      const anda = pes.filter((p) => p.k < 1).length; let pior = -1, d0 = 0.2; if (anda < 2) pes.forEach((p, i) => { if (p.k < 1 || pes[i ^ 1].k < 1) return; const d = pisa(i, tq).distanceTo(p.at); if (d > d0) { d0 = d; pior = i; } });
      if (pior >= 0) { const p = pes[pior]; p.k = 0; p.de.copy(p.at); pisa(pior, p.para, 0.2); passo(false); }
      pes.forEach((p) => { if (p.k >= 1) return; p.k = Math.min(1, p.k + dt * rapidez); p.at.copy(p.de).lerp(p.para, s01(0, 1, p.k)).addScaledVector(C.n, Math.sin(p.k * Math.PI) * 0.16); }); }
    // no meio do salto: as de cima na frente, as de baixo esticadas para trás
    const noAr = (f) => pes.forEach((p, i) => { const l = i % 2 ? 1 : -1, perna = i > 1; lat.crossVectors(C.f, C.n).normalize(); tq.copy(C.p);
      if (perna) tq.addScaledVector(C.f, -0.5 - 0.6 * Math.sin(f * Math.PI)).addScaledVector(lat, l * (0.2 + 0.2 * f)).addScaledVector(C.n, -0.35 + 0.15 * Math.sin(f * Math.PI)); else tq.addScaledVector(C.f, 0.66 + 0.3 * Math.sin(f * Math.PI * 0.8)).addScaledVector(lat, l * (0.25 + 0.3 * f)).addScaledVector(C.n, 0.1 - 0.35 * f); p.at.lerp(tq, 0.45); });
    return { boneca, C, pes, pisa, firma, montar, passos, noAr, altura };
  };
})();

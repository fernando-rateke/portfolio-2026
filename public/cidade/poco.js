/* O poço: o fim do Ato 1. No meio do pátio, na frente do armazém trancado, há um poço velho com a tampa quebrada. Quem vai
   olhar dentro dele ouve alguma coisa cair atrás: a câmera se vira, a boneca se levanta e vem andando; a câmera recua, bate
   na mureta e cai de costas. Lá dentro, olhando para cima, a boca do poço vira um disco de céu cada vez menor, com ela
   espiando da borda, e as primeiras coisas do Ato 2 passam caindo. No fundo há luz: ela toma a tela, e o próximo ato
   começa nessa mesma luz (/comum/luz.css). O modelo vem de blender/cidade/poco.py; a boneca, de vida.js. */
(() => {
  const M = (window.MUNDO = window.MUNDO || {});
  M.builders = M.builders || [];
  M.builders.push(async (M) => {
    const { T, scene, camera, V3 } = M, P = M.poco, DESTINO = "/pavilhao/", gl = await M.load("poco"); if (!gl) return;
    const s01 = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const pecas = M.pecas(gl), grupo = new T.Group(); grupo.position.copy(P); scene.add(grupo);
    const breu = new T.MeshBasicMaterial({ color: 0x000000, fog: false }), monta = (nome, pai = grupo) => { const g = new T.Group(); for (const q of pecas[nome] || []) g.add(new T.Mesh(q.g, q.mat === "breu" ? breu : M.material(q.mat))); pai.add(g); return g; };
    const terraco = monta("terraco", scene); const fora = ["mureta", "armacao", "corda", "tampa"].map((n) => monta(n)), tampaEscura = monta("breu"), porta = monta("trancada"); porta.position.set(M.porta.x - P.x, 0.02, M.porta.z - 0.12 - P.z);

    /* ---------- o túnel e o que cai: só existem durante a queda. A luz vem da boca (fria) e do fundo (quente) ---------- */
    const U = { uY: { value: P.y }, uFundo: { value: 0 }, uCam: { value: 0 }, uT: M.anim.U.uT };
    const LUZ = `uniform float uY, uFundo, uCam; vec3 luzPoco(vec3 w, vec3 n){ float d = max(0., uY + .6 - w.y); vec3 c = vec3(.78, .86, .9) * exp(-d * .3) * (.35 + .65 * max(0., n.y * .5 + .5));
      float f = max(0., 1. - (w.y - (uCam - 4.)) / 17.); return c + vec3(1.14, .8, .5) * (uFundo * (.15 + 2.6 * f * f) + .035) * (.35 + .65 * max(0., .5 - n.y * .5)); }`;
    const doPoco = (extra, map) => new T.ShaderMaterial({ side: T.DoubleSide, fog: false, vertexColors: true, uniforms: { ...U, uM: { value: map || null } }, vertexShader: `varying vec3 vW, vN, vC; varying vec2 vU; void main(){ vU = uv * 64.; vC = color * 2.; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform sampler2D uM; ${LUZ} varying vec3 vW, vN, vC; varying vec2 vU;
        #include <common>
        void main(){ vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.), c = vC; ${extra} gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` });
    const pedra = M.tx("mossy_stone_wall", "diff", [64, 64], true), matT = doPoco("c *= texture2D(uM, vU).rgb * 1.5; c *= luzPoco(vW, n);", pedra), lado = "c *= luzPoco(vW, n) * (.45 + 1.1 * pow(.5 + .5 * dot(n, normalize(vec3(.6, -.35, .7))), 1.5));", matC = doPoco("if (max(c.r, c.g) > 1.9) c = vec3(2.4, 1.3, .5); else { " + lado + " }"), matM = doPoco("c *= texture2D(uM, vU).rgb * 2.2; " + lado, M.tx("brown_planks_03", "diff", [64, 64], true));
    const tunel = new T.Group(); tunel.visible = false; grupo.add(tunel); for (const q of pecas.tunel) { const m = new T.Mesh(q.g, matT); m.frustumCulled = false; tunel.add(m); }
    let sem = 7; const r = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    const TIPOS = ["folha", "livro", "folha", "fechado", "cadeira", "folha", "relogio", "livro", "folha", "lampiao", "fechado", "folha"], coisas = Array.from({ length: 30 }, (_, i) => { const t = TIPOS[i % TIPOS.length], g = new T.Group(); for (const q of pecas["c_" + t]) { const m = new T.Mesh(q.g, q.mat === "tabua" ? matM : matC); m.frustumCulled = false; g.add(m); }
      tunel.add(g); const grande = t === "cadeira" || t === "relogio"; return { g, a: r() * 6.28, raio: (grande ? 1.25 : 0.62) + r() * 0.85, y0: -7 - i * 0.75 - r() * 2, v: 1.5 + r() * 2.2, w: V3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(grande ? 1.6 : 3), e: V3(r() * 6, r() * 6, r() * 6) }; });
    M.ticks.push(() => { const perto = !M.dentro && camera.position.z < -36 && (camera.position.y < 14 || camera.position.z < -50); grupo.visible = terraco.visible = perto || (M.noCeu && M.noCeu()); if (M.semChao) terraco.visible = false; });
    // um vapor frio que sobe da boca: é o que chama o olhar para ele
    { const t = M.canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, "rgba(255,255,255,.5)"); g.addColorStop(0.5, "rgba(255,255,255,.16)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
      const v = Array.from({ length: 5 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: t, color: 0xb9c6c4, transparent: true, opacity: 0, depthWrite: false })); s.userData.f = i / 5; grupo.add(s); return s; });
      M.ticks.push((t) => { for (const s of v) { const u = (t * 0.11 + s.userData.f) % 1, a = s.userData.f * 20; s.visible = !tunel.visible; s.position.set(Math.cos(a + t * 0.2) * 0.35, 0.35 + u * 1.5, Math.sin(a + t * 0.17) * 0.35); s.scale.setScalar(1.1 + u * 1.5); s.material.opacity = 0.34 * Math.sin(u * Math.PI); } }); }
    M.luzFonte(V3(P.x + 0.6, P.y + 2.4, P.z + 1.9), "#d8e4e6", 0.55, 7);

    /* ---------- o botão, só no pátio; tocar no próprio poço também vale ---------- */
    const css = document.createElement("style");
    css.textContent = `.atravessar{position:fixed;left:50%;bottom:76px;transform:translateX(-50%) translateY(6px);z-index:6;display:flex;align-items:center;gap:10px;padding:8px 18px 8px 8px;border-radius:999px;
        border:1px solid rgba(246,238,226,.5);background:rgba(20,14,18,.42);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);color:#f6eee2;font:600 15px "Shippori Mincho","Noto Serif JP",Georgia,serif;cursor:pointer;
        opacity:0;pointer-events:none;transition:opacity .4s,transform .4s,background .25s}
      .atravessar i{display:grid;place-items:center;width:28px;height:28px;border-radius:4px;background:#b5301b;color:#fff3e4;font:700 14px/1 "Shippori Mincho",serif;font-style:normal;transform:rotate(-4deg)}
      .atravessar kbd{font:11px monospace;opacity:.6;border:1px solid rgba(246,238,226,.35);border-radius:4px;padding:1px 5px}
      .atravessar:hover,.atravessar:focus-visible{background:rgba(181,48,27,.8);outline:none}
      .atravessar.on{opacity:1;pointer-events:auto;transform:translateX(-50%)}
      @media (max-width:600px){.atravessar{bottom:146px;white-space:nowrap}.atravessar kbd{display:none}}
      body.dentro .atravessar,body.voando .atravessar{display:none}
      body.atravessando .setas,body.atravessando .atravessar,body.atravessando .nav-lugar,body.atravessando .nav-mapa,body.atravessando .cantos,body.atravessando .marcas{opacity:0!important;pointer-events:none!important;transition:opacity .5s}
      .outro-ceu{position:fixed;inset:0;z-index:30;pointer-events:none;opacity:0;transition:opacity .9s ease-in}
      .outro-ceu.on{opacity:1}`;
    document.head.appendChild(css);
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "atravessar"; btn.innerHTML = `<i>井</i>Olhar dentro do poço <kbd>Enter</kbd>`;
    const veu = document.createElement("div"); veu.className = "outro-ceu luz-washi";
    if (!document.querySelector('link[href="/comum/luz.css"]')) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/comum/luz.css"; document.head.appendChild(l); }
    if (!M.Q.has("limpo")) document.body.append(btn, veu);
    const noPatio = () => M.lugares && M.lugares[M.lugarAtual()] && M.lugares[M.lugarAtual()].id === "certificados" && !(M.andando && M.andando());
    let prefetch = false;
    M.ticks.push(() => { const ok = noPatio() && !(M.noCeu && M.noCeu()) && !M.cinema; btn.classList.toggle("on", ok);
      if (ok && !prefetch) { prefetch = true; // o próximo ato já vem baixando
        for (const u of [DESTINO, "/pavilhao/pavilhao.js", "/pavilhao/feira/galpao.glb", "/pavilhao/feira/estande.glb"]) { const l = document.createElement("link"); l.rel = "prefetch"; l.href = u; document.head.appendChild(l); } } });
    if (M.marca) { const c = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 1.1, 12), new T.MeshBasicMaterial({ visible: false })); c.position.set(P.x, P.y + 0.5, P.z); scene.add(c); M.marca(c, "O poço", () => atravessar()); }

    /* ---------- a cena. Tempos em segundos; um toque (ou espaço, Enter) apressa ---------- */
    let indo = false;
    function atravessar() { if (indo || M.cinema) return; indo = true; btn.classList.remove("on"); if (M.fechar) M.fechar(); document.body.classList.add("atravessando");
      const L = M.lento || 1, V = M.vida, A = V && V.perseguir, som = V && V.som, calmo = !A || V.calmo, chao = P.y, ini = camera.position.clone(), e = new T.Euler(0, 0, 0, "YXZ").setFromQuaternion(camera.quaternion, "YXZ"), yaw0 = e.y, pit0 = e.x;
      const PARA = V3(-0.62, chao + 1.62, -66.9), BORDA = V3(P.x + 0.12, chao + 1.58, P.z + 1.62), T_BAQUE = 1.85, T_VIRA = 2.35, T_ANDA = 4.9, T_RECUA = 5.5, T_BORDA = 9.0, T_SOLTO = 9.95, T_LUZ = 13.5, T_FIM = 14.6;
      let s = 0, pressa = 1, bateu = 0, fase = 0, yaw = yaw0, pit = pit0; const feito = {}, uma = (k, f) => { if (!feito[k]) { feito[k] = 1; f(); } }, mira = (p, q) => [Math.atan2(-(q.x - p.x), -(q.z - p.z)), Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z))], dif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), alvo = V3(), p = V3();
      const ir = () => uma("ir", () => setTimeout(() => { location.href = DESTINO + "?de=poco" + (M.lento ? "&lento=" + M.lento : ""); }, 950));
      const apressa = (ev) => { if (ev.type === "keydown" && ![" ", "Enter", "ArrowRight", "ArrowUp"].includes(ev.key)) return; if (s > 0.6) pressa = 2.6; }; addEventListener("pointerdown", apressa); addEventListener("keydown", apressa);
      M.cinema = (t, dt, cam) => { dt = (dt * pressa) / L; M.rotaK = pressa / L; s += dt;
        if (calmo) { const u = s01(0, 2.2, s); cam.position.copy(ini).lerp(PARA, u); alvo.set(P.x, chao + 0.5, P.z); const [a, b] = mira(cam.position, alvo); cam.rotation.set(pit0 + (b - pit0) * u, yaw0 + dif(a, yaw0) * u, 0, "YXZ"); if (u >= 1) { veu.classList.add("on"); ir(); } return; }
        // 1. chega perto, olhando para a boca do poço
        if (s > T_BAQUE) uma("cai", () => A.cai(-0.35, -63.25)); if (s > T_ANDA) A.anda(s > T_BORDA - 0.9 ? 2.6 : 1.1 + 0.12 * (s - T_ANDA)); if (s > T_VIRA + 1) { const b = Math.floor((s - T_VIRA) * (s > T_RECUA ? 1.9 : 1.25)); if (b !== bateu && s < T_SOLTO) { bateu = b; som.peito(0.5 + 0.5 * s01(T_VIRA, T_BORDA, s)); } }
        let rol = 0, [aY, aP] = [yaw0, pit0];
        if (s < T_BAQUE + 0.25) { const u = s01(0, T_BAQUE + 0.5, s); p.copy(ini).lerp(PARA, u); p.y += Math.sin(s * 7.5) * 0.018; alvo.set(P.x, chao + 0.55, P.z); const [a, b] = mira(p, alvo), k = s01(0, 1.3, s); aY = yaw0 + dif(a, yaw0) * k; aP = pit0 + (b - pit0) * k; yaw = aY; pit = aP; }
        else if (s < T_BORDA) { // 2. o susto, a virada, e recuar um passo de cada vez sem tirar os olhos dela
          const q = C_(A); const [a, b] = mira(p, q), k = s < T_VIRA ? 0 : Math.min(1, dt * (s < T_VIRA + 0.9 ? 5.2 : 7)); let d = dif(a, yaw); if (s < T_VIRA + 0.6 && d < 0) d += 6.283; yaw += d * k; pit += (b - pit) * k; aY = yaw; aP = pit;
          if (s > T_RECUA) { const u = (s - T_RECUA) / (T_BORDA - T_RECUA), pa = u * 5 + 0.16 * Math.sin(u * 5 * 6.283 - 1.57) + 0.16, v = Math.min(1, pa / 5.1); p.copy(PARA).lerp(BORDA, v); p.y += Math.abs(Math.sin(pa * Math.PI)) * 0.045 - 0.03 * u; p.x += Math.sin(pa * Math.PI) * 0.05; rol = Math.sin(pa * Math.PI) * 0.018; const n = Math.floor(pa); if (n !== fase) { fase = n; som.pisada(false); } }
          const medo = 0.35 + 0.65 * s01(T_VIRA, T_BORDA, s); aP += Math.sin(s * 4.1) * 0.006 * medo; aY += Math.sin(s * 2.7) * 0.007 * medo; rol += Math.sin(s * 9.3) * 0.0025 * medo; }
        else { // 3. o calcanhar bate na mureta: o corpo passa por cima, de costas, e o mundo vira céu
          uma("bate", () => { V.tremor = 1.3; som.baque(1.1); som.telha(2, 0.5); }); const u = Math.min(1, (s - T_BORDA) / (T_SOLTO - T_BORDA)), g = u * u; aP = pit + (1.5 - pit) * s01(0.04, 1, u); aY = yaw + dif(Math.PI, yaw) * u; rol = Math.sin(u * 3.14) * 0.07;
          const cq = s - T_SOLTO; if (cq <= 0) p.set(BORDA.x + (P.x - 0.08 - BORDA.x) * u, BORDA.y - 0.3 * g - 0.42 * g * g, BORDA.z + (P.z + 0.12 - BORDA.z) * (0.35 * u + 0.65 * g));
          else { uma("espia", () => { M.semChao = true; A.espia(P, chao + 0.62); tunel.visible = true; tampaEscura.visible = false; som.queda(T_LUZ - T_SOLTO); }); const y0 = BORDA.y - 0.72, v0 = 2.4, q = Math.max(0, cq); p.set(P.x - 0.08 + Math.sin(q * 1.3) * 0.16, y0 - v0 * q - 1.15 * q * q, P.z + 0.12 - Math.sin(q * 0.9) * 0.16); aP = 1.5 + Math.sin(q * 1.1) * 0.13; rol = -q * q * 0.045; U.uFundo.value = s01(0.8, 3.5, q);
            for (const c of coisas) { c.g.position.set(Math.cos(c.a + q * 0.12) * c.raio, p.y - chao + c.y0 + q * (4.4 + c.v), Math.sin(c.a + q * 0.12) * c.raio); c.g.rotation.set(c.e.x + c.w.x * q, c.e.y + c.w.y * q, c.e.z + c.w.z * q); c.g.visible = c.g.position.y < -0.9; } } 
          if (s > T_LUZ) veu.classList.add("on"); if (s > T_FIM) ir(); }
        U.uCam.value = p.y; cam.position.copy(p); cam.rotation.set(aP, aY, rol, "YXZ"); if (V.tremor > 0) { const k = V.tremor * V.tremor * 0.022; cam.rotateX(Math.sin(t * 47) * k); cam.rotateZ(Math.sin(t * 39 + 1) * k); } };
      const q_ = V3(), C_ = (A) => q_.copy(A.C.p).setY(Math.min(A.C.p.y, chao + 1.3) + 0.22);
    }
    btn.addEventListener("click", (e) => { e.stopPropagation(); atravessar(); });
    addEventListener("keydown", (e) => { if (e.key === "Enter" && btn.classList.contains("on") && !(M.painelAberto && M.painelAberto())) { e.preventDefault(); e.stopImmediatePropagation(); atravessar(); } });
    addEventListener("pageshow", (e) => { if (e.persisted && indo) location.reload(); }); // voltou pelo navegador: a cidade recomeça, sem a luz por cima
    M.atravessar = atravessar; M.pocoTeste = { U, tunel, coisas };
  });
})();

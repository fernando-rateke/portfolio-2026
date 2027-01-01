/* A porta: o armazém antigo (kura) do pátio é o fim do Ato 1. No vão dele há duas portas de papel washi acesas por trás
   (montanhas em aguada e um sol vermelho, como uma pintura sumi-e que continua de uma folha para a outra). "Atravessar a
   porta" leva a câmera até a frente do armazém; as duas folhas se abrem para dentro, a luz de trás toma a tela e o Pavilhão
   (Ato 2) começa nessa mesma luz, já no portão do galpão. A página do Pavilhão começa a ser baixada assim que se chega
   aos certificados, para a passagem não esperar. */
(() => {
  const M = (window.MUNDO = window.MUNDO || {});
  M.builders = M.builders || [];
  M.builders.push(async (M) => {
    const { T, scene, camera, V3 } = M;
    const P = M.porta, DESTINO = "/pavilhao/", W = 3.7, H = 4.35, YC = P.y + 2.18;

    // as folhas: papel aceso por trás, a pintura corre pelas duas (uOff diz qual metade), moldura de laca e o puxador
    const U = { uT: M.anim ? M.anim.U.uT : { value: 0 }, uL: { value: 0 }, uD: { value: 0 } };
    M.ticks.push(() => { U.uD.value = scene.fog.density; }); // de longe, o papel também some na neblina
    const folhaMat = (off) => new T.ShaderMaterial({ side: T.DoubleSide, fog: false, toneMapped: false,
      uniforms: { uT: U.uT, uL: U.uL, uOff: { value: off }, uD: U.uD },
      vertexShader: `varying vec2 vU; varying float vD; void main(){ vU = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vD = length(mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uT, uL, uOff, uD; varying vec2 vU; varying float vD;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        float fbm(vec2 p){ float s = 0., a = .5; for (int k = 0; k < 5; k++) { s += a * n(p); p *= 2.03; a *= .5; } return s; }
        void main(){ vec2 u = vec2(uOff + vU.x * .5, vU.y); float y = u.y;
          vec3 papel = vec3(.93, .87, .76); float fib = n(u * vec2(90., 9.)) * .5 + n(u * vec2(14., 60.) + 3.) * .3 + n(u * 220.) * .2;
          float luz = 1. - smoothstep(.0, .75, length((u - vec2(.5, .6)) * vec2(1.15, 1.)));
          vec3 c = papel * (.72 + .42 * luz * (1. + .04 * sin(uT * .9))) * (.93 + .1 * fib);
          float m1 = smoothstep(.006, -.006, y - (.3 + .08 * sin(u.x * 5.4 + 1.) + .05 * sin(u.x * 13.7))) * (.55 + .45 * smoothstep(.0, .3, y));
          float m2 = smoothstep(.008, -.008, y - (.18 + .06 * sin(u.x * 7.9 + 4.) + .03 * sin(u.x * 21.)));
          c = mix(c, vec3(.55, .52, .5) * (.75 + .25 * fib), m1 * .45); c = mix(c, vec3(.3, .29, .3) * (.8 + .2 * fib), m2 * .6);
          float nevoa = smoothstep(.12, .3, y) * smoothstep(.42, .3, y) * fbm(vec2(u.x * 3. + uT * .03, y * 9.)); c = mix(c, papel * .95, nevoa * .5);
          float sol = 1. - smoothstep(.068, .074, length((u - vec2(.68, .74)) * vec2(1., 1.18))); c = mix(c, vec3(.78, .2, .12) * (.9 + .1 * fib), sol * .9);
          c *= 1. + uL * .35;
          /* a moldura de laca preta, a travessa de baixo e o puxador redondo, perto da junção das folhas */
          vec2 q = vU; float bx = .028, by = .016;
          float mold = step(q.x, bx) + step(1. - bx, q.x) + step(q.y, by) + step(1. - by, q.y) + step(abs(q.y - .14), .006);
          vec3 laca = vec3(.07, .05, .05) + .05 * n(q * vec2(4., 80.));
          c = mix(c, laca, clamp(mold, 0., 1.));
          float hx = uOff < .25 ? .9 : .1; float d = length((q - vec2(hx, .46)) * vec2(1., 2.1));
          c = mix(c, vec3(.42, .33, .18), (1. - smoothstep(.035, .04, d)) * .95); c = mix(c, vec3(.16, .12, .08), 1. - smoothstep(.02, .025, d));
          float nv = vD * uD; c = mix(vec3(.66, .69, .68), c, exp(-nv * nv));
          gl_FragColor = vec4(c, 1.); }` });
    // as dobradiças ficam nas bordas de fora: cada folha gira para dentro (para longe de quem chega)
    const folhas = [-1, 1].map((s) => { const g = new T.PlaneGeometry(W / 2, H); g.translate(-s * W / 4, 0, 0);
      const f = new T.Mesh(g, folhaMat(s < 0 ? 0 : 0.5)); f.position.set(P.x + s * W / 2, YC, P.z - 0.06); f.userData.s = s; scene.add(f); return f; });
    // a luz do outro lado: só aparece quando as folhas se abrem (um papel claro e muito aceso, sem nada desenhado)
    const luzMat = new T.ShaderMaterial({ transparent: true, depthWrite: true, fog: false, toneMapped: false, uniforms: { uL: U.uL, uT: U.uT },
      vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform float uL, uT; varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){ vec2 p = vU - .5; float r = length(p * vec2(1., .8));
          float raio = .5 + .5 * sin(atan(p.y, p.x) * 18. + uT * .4) * sin(atan(p.y, p.x) * 7. - uT * .25);
          vec3 c = mix(vec3(1., .97, .9), vec3(1., .86, .62), smoothstep(.0, .5, r)) * (1.5 - r * 1.2) + vec3(.08, .05, .0) * raio * (1. - r * 2.);
          c *= .75 + .45 * uL; /* opaca desde a primeira fresta: atrás da porta nunca se vê o fundo */
          float a = 1. - smoothstep(.36, .5, r);
          gl_FragColor = vec4(c, a); }` });
    const luz = new T.Mesh(new T.PlaneGeometry(9, 9), luzMat); luz.position.set(P.x, YC, P.z - 2.15); luz.renderOrder = -1; luz.visible = false; scene.add(luz);
    // um pouco de luz das folhas no chão em volta (morna, de papel aceso)
    M.luzFonte(V3(P.x, P.y + 1.8, P.z + 1.4), "#ffd9a8", 1.2, 9);

    // o botão de atravessar, só quando se está na porta
    const css = document.createElement("style");
    // o botão segue o desenho do botão do mapa (mesma família, sem brilho nem gradiente): o selo 門 e o nome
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
      .outro-ceu{position:fixed;inset:0;z-index:30;pointer-events:none;opacity:0;transition:opacity .7s ease-in}
      .outro-ceu.on{opacity:1}`;
    document.head.appendChild(css);
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "atravessar"; btn.innerHTML = `<i>門</i>Atravessar a porta <kbd>Enter</kbd>`;
    const veu = document.createElement("div"); veu.className = "outro-ceu luz-washi";
    if (!document.querySelector('link[href="/comum/luz.css"]')) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/comum/luz.css"; document.head.appendChild(l); }
    if (!M.Q.has("limpo")) document.body.append(btn, veu);
    // o botão aparece nos certificados: dali a câmera segue direto para a porta
    const naPorta = () => M.lugares && M.lugares[M.lugarAtual()] && M.lugares[M.lugarAtual()].id === "certificados" && !(M.andando && M.andando());
    let prefetch = false;
    M.ticks.push(() => { const ok = naPorta() && !(M.noCeu && M.noCeu()) && !M.cinema; btn.classList.toggle("on", ok);
      if (ok && !prefetch) { prefetch = true; // a página do Pavilhão, o vídeo da chegada e a galeria já vêm baixando
        for (const u of [DESTINO, "/pavilhao/pavilhao.js", "/pavilhao/feira/galpao.glb", "/pavilhao/feira/estande.glb"]) { const l = document.createElement("link"); l.rel = "prefetch"; l.href = u; document.head.appendChild(l); } } });

    /* atravessar: dos certificados, a câmera atravessa o pátio e para na frente do armazém; as folhas se abrem para
       dentro, a luz de trás cresce e, quando a câmera entra no vão, a luz já tomou a tela (atrás dela não se vê nada). */
    let indo = false;
    function atravessar() { if (indo) return; indo = true; btn.classList.remove("on"); if (M.fechar) M.fechar(); document.body.classList.add("atravessando");
      const L = M.lento || 1;
      const frente = V3(P.x, P.y + 1.8, P.z + 3.4), olho = V3(P.x, YC - 0.15, P.z);
      const pts = [camera.position.clone(), V3(-0.9, P.y + 1.64, -66.6), frente];
      const c = new T.CatmullRomCurve3(pts, false, "centripetal"), D1 = 2.4 * L, D2 = 1.3 * L, D3 = 1.3 * L, la = new T.Vector3(), la0 = new T.Vector3(); let ti = null;
      const io = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
      M.cinema = (t, dt, cam) => { if (ti == null) ti = t; const s = t - ti;
        if (s < D1) { const e = io(s / D1); c.getPointAt(e, cam.position); c.getPointAt(Math.min(1, e + 0.06), la0); la0.y += 0.12; la.copy(la0).lerp(olho, Math.max(0, (e - 0.55) / 0.45)); cam.lookAt(la); return; }
        // as folhas se abrem (devagar no começo, como uma porta pesada) e a luz de trás aparece
        const a = Math.min(1, (s - D1) / D2), ea = a * a * (3 - 2 * a); luz.visible = true; U.uL.value = ea;
        for (const f of folhas) f.rotation.y = -f.userData.s * ea * 1.62;
        // a câmera respira um pouco enquanto abre e então entra; a luz toma a tela antes de cruzar o vão
        const b = Math.max(0, (s - D1 - D2 * 0.55) / D3), eb = b * b;
        cam.position.copy(frente).lerp(V3(P.x, YC - 0.1, P.z - 0.8), Math.min(1, eb)); cam.lookAt(olho.x, olho.y, P.z - 3);
        if (b > 0.25) veu.classList.add("on");
        if (b >= 1 && indo !== "foi") { indo = "foi"; setTimeout(() => { location.href = DESTINO + "?de=porta" + (M.lento ? "&lento=" + M.lento : ""); }, 650); } };
    }
    btn.addEventListener("click", (e) => { e.stopPropagation(); atravessar(); });
    addEventListener("keydown", (e) => { if (e.key === "Enter" && btn.classList.contains("on") && !(M.painelAberto && M.painelAberto())) { e.preventDefault(); atravessar(); } });
    M.atravessar = atravessar;

  });
})();

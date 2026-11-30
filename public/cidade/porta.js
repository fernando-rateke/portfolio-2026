/* A porta: o torii do topo da escadaria é o fim do Ato 1. Dentro do vão dele há um papel washi aceso por trás
   (montanhas em aguada e um sol vermelho, como uma pintura sumi-e); chegando lá, "Atravessar a porta" leva a câmera através do torii, o céu do
   outro lado toma a tela e a página do Pavilhão (Ato 2) abre já nesse céu. A página do Pavilhão começa a ser baixada
   assim que se chega à porta, para a passagem não esperar. */
(() => {
  const M = (window.MUNDO = window.MUNDO || {});
  M.builders = M.builders || [];
  M.builders.push(async (M) => {
    const { T, scene, camera, V3 } = M;
    const t0 = M.toriiPorta; if (!t0) return;
    const P = t0.position, DESTINO = "/pavilhao/";

    // o outro céu: gradiente da hora azul, nuvens embaixo, estrelas e pontos de luz azuis e laranja; a borda brilha
    const ceu = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false,
      uniforms: { uT: M.anim ? M.anim.U.uT : { value: 0 }, uA: { value: 1 } },
      vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform float uT, uA; varying vec2 vU;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        float fbm(vec2 p){ float s = 0., a = .5; for (int k = 0; k < 5; k++) { s += a * n(p); p *= 2.03; a *= .5; } return s; }
        void main(){ vec2 u = vU; float y = u.y;
          // o outro lado é um papel washi aceso por trás: fibras, a luz morna no meio, montanhas em aguada e um sol vermelho
          vec3 papel = vec3(.93, .87, .76); float fib = n(u * vec2(90., 9.)) * .5 + n(u * vec2(14., 60.) + 3.) * .3 + n(u * 220.) * .2;
          float luz = 1. - smoothstep(.0, .75, length((u - vec2(.5, .6)) * vec2(1.15, 1.)));
          vec3 c = papel * (.72 + .42 * luz * (1. + .04 * sin(uT * .9))) * (.93 + .1 * fib);
          float m1 = smoothstep(.006, -.006, y - (.3 + .08 * sin(u.x * 5.4 + 1.) + .05 * sin(u.x * 13.7))) * (.55 + .45 * smoothstep(.0, .3, y));
          float m2 = smoothstep(.008, -.008, y - (.18 + .06 * sin(u.x * 7.9 + 4.) + .03 * sin(u.x * 21.)));
          c = mix(c, vec3(.55, .52, .5) * (.75 + .25 * fib), m1 * .45); c = mix(c, vec3(.3, .29, .3) * (.8 + .2 * fib), m2 * .6);
          float nevoa = smoothstep(.12, .3, y) * smoothstep(.42, .3, y) * fbm(vec2(u.x * 3. + uT * .03, y * 9.)); c = mix(c, papel * .95, nevoa * .5);
          float sol = 1. - smoothstep(.068, .074, length((u - vec2(.68, .74)) * vec2(1., 1.18))); c = mix(c, vec3(.78, .2, .12) * (.9 + .1 * fib), sol * .9);
          float e = min(min(u.x, 1. - u.x), min(u.y, 1. - u.y)); float rim = 1. - smoothstep(0., .035, e); c *= 1. - rim * .35;
          gl_FragColor = vec4(c, uA * (0.92 + rim * .08)); }` });
    const vao = new T.Mesh(new T.PlaneGeometry(3.7, 4.35), ceu); vao.position.set(P.x, P.y + 2.18, P.z - 0.06); vao.renderOrder = 2; scene.add(vao);
    // um pouco de luz do outro lado, no chão em volta (morna, de papel aceso)
    if (M.luzFonte) M.luzFonte(V3(P.x, P.y + 1.6, P.z + 0.8), "#ffd9a8", 1.0, 9);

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
      body.dentro .atravessar,body.voando .atravessar{display:none}
      body.atravessando .nav-lugar,body.atravessando .nav-mapa,body.atravessando .cantos,body.atravessando .marcas{opacity:0!important;pointer-events:none!important;transition:opacity .5s}
      .outro-ceu{position:fixed;inset:0;z-index:30;pointer-events:none;opacity:0;transition:opacity 1.1s ease-in;
        background:#0b1030 url(/pavilhao/img/chegada-0.webp) center/cover no-repeat}
      .outro-ceu.on{opacity:1}`;
    document.head.appendChild(css);
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "atravessar"; btn.innerHTML = `<i>門</i>Atravessar a porta <kbd>Enter</kbd>`;
    const veu = document.createElement("div"); veu.className = "outro-ceu";
    if (!M.Q.has("limpo")) document.body.append(btn, veu);
    // o botão aparece nos certificados: dali a câmera segue direto para a porta
    const naPorta = () => M.lugares && M.lugares[M.lugarAtual()] && M.lugares[M.lugarAtual()].id === "certificados" && !(M.andando && M.andando());
    let prefetch = false;
    M.ticks.push(() => { const ok = naPorta() && !(M.noCeu && M.noCeu()) && !M.cinema; btn.classList.toggle("on", ok);
      if (ok && !prefetch) { prefetch = true; // a página do Pavilhão, o vídeo da chegada e a galeria já vêm baixando
        for (const u of [DESTINO, "/pavilhao/img/chegada-0.webp", "/pavilhao/chegada.webm", "/pavilhao/pavilhao.js", "/pavilhao/feira/galpao.glb", "/pavilhao/feira/estande.glb"]) { const l = document.createElement("link"); l.rel = "prefetch"; l.href = u; document.head.appendChild(l); } } });

    /* atravessar: dos certificados, a câmera sobe o resto da escadaria e passa pelo vão. O céu do outro lado toma a tela
       inteira ANTES de a câmera cruzar o torii (atrás dele não há nada para ver) e a página do Pavilhão abre nesse céu. */
    let indo = false;
    function atravessar() { if (indo) return; indo = true; btn.classList.remove("on"); if (M.fechar) M.fechar(); document.body.classList.add("atravessando");
      const y = (z) => (M.yEsc ? M.yEsc(z) : P.y) + 1.6;
      const pts = [camera.position.clone(), V3(0.05, y(-100), -100), V3(0, y(-105.5), -105.5), V3(0, P.y + 1.75, -110.5), V3(P.x, P.y + 2.05, P.z + 0.6), V3(P.x, P.y + 2.1, P.z - 2)];
      const c = new T.CatmullRomCurve3(pts, false, "centripetal"), dur = 3.0 * (M.lento || 1), la = new T.Vector3(); let ti = null;
      M.cinema = (t, dt, cam) => { if (ti == null) ti = t; const u = Math.min(1, (t - ti) / dur), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        c.getPointAt(e, cam.position); c.getPointAt(Math.min(1, e + 0.05), la); la.y += 0.12; cam.lookAt(la);
        // o portal se abre: cresce para além do torii e engole o que está atrás (nada da floresta aparece)
        const k = Math.min(1, Math.max(0, (u - 0.15) / 0.55)), es = k * k * (3 - 2 * k); vao.scale.set(1 + es * 9, 1 + es * 6, 1); vao.position.y = P.y + 2.18 + es * 8;
        // o véu começa a cobrir a tela ao chegar perto e está inteiro antes de cruzar o vão
        if (cam.position.z < P.z + 6.5) veu.classList.add("on"); if (cam.position.z < P.z + 1.8) veu.style.transition = "opacity .25s"; 
        if (u >= 1 && indo !== "foi") { indo = "foi"; setTimeout(() => { location.href = DESTINO + "?de=porta"; }, 500); } };
    }
    btn.addEventListener("click", (e) => { e.stopPropagation(); atravessar(); });
    addEventListener("keydown", (e) => { if (e.key === "Enter" && btn.classList.contains("on") && !(M.painelAberto && M.painelAberto())) { e.preventDefault(); atravessar(); } });
    M.atravessar = atravessar;

  });
})();

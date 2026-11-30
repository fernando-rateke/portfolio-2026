/* Ato 3: o futuro. Uma cidade do futuro, à noite, com chuva, no nível do "Cyber City Orion" (Adrian Red), que o
   Fernando escolheu como referência: uma passarela suspensa num cânion de arranha-céus, névoa azul-petróleo, janelas
   que são pontinhos de luz, faixas de néon verdes e amarelas, colunas de telões nas fachadas, um anel holográfico com
   texto girando, um carro voador pousado num anel roxo, trânsito no ar, luzes vermelhas piscando nos topos, chuva,
   piso de grade molhado (reflexo de verdade) e brilho do néon com granulação e aberração de cor.
   Modelos prontos (Sketchfab, CC BY): "Low Poly Night City Building Skyline" e "Asian Themed Low Poly Night City
   Buildings" (99.Miles), "Cyber Vehicle" (Alt), "Japanese neon sign set" (YD Visual). O resto é feito aqui.
   Três paradas: o futuro (atrás do carro, olhando a praça), os agradecimentos (o letreiro na fachada) e os créditos
   (olhando para o céu). A chegada é direta: a câmera do Pavilhão entra numa TV que já mostra esta cena. */
(() => {
  const T = THREE, Q = new URLSearchParams(location.search);
  const N3 = (window.NEON = {});
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const TX = window.TEXTOS_NEON || { futuro: [], agradecimentos: [] };
  const canvas = document.getElementById("c");
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  let PR = Math.min(devicePixelRatio || 1, 1); // baixa sozinho se o computador não der conta (ver frame())
  renderer.setPixelRatio(PR); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95; renderer.debug.checkShaderErrors = Q.has("debug");
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 16 / 9, 0.1, 1200); camera.rotation.order = "YXZ";
  const U = { uT: { value: 0 } };
  const tex = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; };
  let semente = 5; const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const NEON = ["#ff2f8e", "#36e2ff", "#ff6a2a", "#b04dff", "#ffd24a", "#ff3b3b", "#4dffb8"];
  scene.fog = new T.FogExp2("#1d0f33", 0.011);
  /* ---------- a cor do ar: uma névoa azul-petróleo, como a da referência (o Cyber City Orion); tudo some nela ---------- */
  const NEVOA = new T.Color("#476a7f");
  scene.fog = new T.FogExp2(NEVOA, 0.0062);

  /* ---------- o céu: azul de chuva, mais claro no horizonte (a luz da cidade batendo nas nuvens) ---------- */
  const ceu = new T.Mesh(new T.SphereGeometry(800, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { uT: U.uT },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `uniform float uT; varying vec3 vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0., a = .5; for (int k = 0; k < 5; k++) { s += a * n(p); p *= 2.03; a *= .5; } return s; }
      void main(){ vec3 d = normalize(vD); float e = max(d.y, 0.);
        vec3 c = mix(vec3(.30, .44, .53), vec3(.15, .25, .34), smoothstep(0., .35, e)); c = mix(c, vec3(.05, .09, .14), smoothstep(.3, .95, e));
        vec2 p = d.xz / (d.y + .2) * 1.2 + vec2(uT * .006, uT * .002); float nv = fbm(p);
        c += vec3(.22, .32, .38) * smoothstep(.42, .85, nv) * (1. - smoothstep(.05, .8, e)) * .7;
        c = mix(c, vec3(.28, .42, .5), smoothstep(.02, -.1, d.y));
        gl_FragColor = vec4(c, 1.); }` }));
  ceu.frustumCulled = false; ceu.renderOrder = -10; scene.add(ceu);

  /* ---------- luz: pouca luz geral; quem ilumina são os telões, os anéis e as faixas de néon ---------- */
  scene.add(new T.HemisphereLight("#7fa6c0", "#0c1620", 0.55));
  const luzes = [["#38f0d0", 0, 5, -36, 1.6, 26], ["#8a5cff", 0, 1.2, -2, 1.4, 9], ["#ff4f9a", -9, 8, -14, 1.0, 22], ["#46c8ff", 9, 10, -24, 1.0, 22]];
  for (const [c, x, y, z, i, d] of luzes) { const l = new T.PointLight(c, i, d, 1.6); l.position.set(x, y, z); scene.add(l); }

  /* ---------- carregamento ---------- */
  const loader = new T.GLTFLoader(); if (window.MeshoptDecoder) loader.setMeshoptDecoder(window.MeshoptDecoder);
  const carregar = (u) => new Promise((ok) => loader.load(u, (g) => ok(g.scene), undefined, () => ok(null)));
  const imagem = (u) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = u; });

  /* ---------- o piso da passarela: grade de metal molhada, com reflexo de verdade (esticado na vertical) ---------- */
  const rtR = new T.WebGLRenderTarget(512, 512, { type: T.HalfFloatType });
  const virt = new T.PerspectiveCamera(), texM = new T.Matrix4(); let chao = null;
  const molhado = () => new T.ShaderMaterial({ fog: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { tR: { value: null }, mapa: { value: null }, texM: { value: null }, uT: { value: 0 } }]),
    vertexShader: `uniform mat4 texM; varying vec4 vP; varying vec3 vW; varying vec2 vU;
      #include <fog_pars_vertex>
      void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = texM * w; vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D tR, mapa; uniform float uT; varying vec4 vP; varying vec3 vW; varying vec2 vU;
      #include <fog_pars_fragment>
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float poca = smoothstep(.45, .65, n(vW.xz * .9) * .65 + n(vW.xz * 3.1) * .35);
        vec2 cel = floor(vW.xz * 2.5), f = fract(vW.xz * 2.5) - .5; float fase = fract(uT * .8 + h(cel)); float an = smoothstep(.06, 0., abs(length(f) - fase * .45)) * (1. - fase);
        vec2 uv = vP.xy / vP.w + vec2(an * .006, an * .01);
        vec3 r = vec3(0.); float tot = 0.;
        for (int k = 0; k < 9; k++) { float o = float(k) / 8.; float w = 1. - o * .7; r += texture2D(tR, uv + vec2(0., (o - .15) * mix(.05, .012, poca))).rgb * w; tot += w; } r /= tot;
        vec3 base = texture2D(mapa, vW.xz * .25).rgb;
        vec3 v = normalize(cameraPosition - vW); float fr = mix(.3, .9, pow(1. - max(v.y, 0.), 2.));
        gl_FragColor = vec4(base * (1. - poca * .5) + r * fr * mix(.35, .9, poca), 1.);
        #include <fog_fragment>
      }` });
  const _n = V3(0, 1, 0), _p = new T.Vector3(), _c = new T.Vector3(), _a = new T.Vector3(), _r = new T.Matrix4(), _pl = new T.Plane(), _q = new T.Vector4(), _cp = new T.Vector4();
  function refletir() {
    if (!chao) return;
    _p.set(0, 0.002, 0); _c.setFromMatrixPosition(camera.matrixWorld);
    const vista = _c.clone(); vista.y = 2 * _p.y - _c.y;
    _r.extractRotation(camera.matrixWorld); _a.set(0, 0, -1).applyMatrix4(_r).add(_c);
    const alvo = _a.clone(); alvo.y = 2 * _p.y - _a.y;
    virt.position.copy(vista); virt.up.set(0, 1, 0).applyMatrix4(_r).reflect(_n); virt.lookAt(alvo);
    virt.far = camera.far; virt.updateMatrixWorld(); virt.projectionMatrix.copy(camera.projectionMatrix);
    texM.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); texM.multiply(virt.projectionMatrix); texM.multiply(virt.matrixWorldInverse);
    _pl.setFromNormalAndCoplanarPoint(_n, _p); _pl.applyMatrix4(virt.matrixWorldInverse); _cp.set(_pl.normal.x, _pl.normal.y, _pl.normal.z, _pl.constant);
    const pe = virt.projectionMatrix.elements;
    _q.x = (Math.sign(_cp.x) + pe[8]) / pe[0]; _q.y = (Math.sign(_cp.y) + pe[9]) / pe[5]; _q.z = -1; _q.w = (1 + pe[10]) / pe[14];
    _cp.multiplyScalar(2 / _cp.dot(_q)); pe[2] = _cp.x; pe[6] = _cp.y; pe[10] = _cp.z + 1 - 0.003; pe[14] = _cp.w;
    chao.visible = false; chuva.visible = false;
    renderer.setRenderTarget(rtR); renderer.clear(); renderer.render(scene, virt);
    chao.visible = true; chuva.visible = true;
  }
  const grade = (() => { const t = tex(256, 256, (c, w, h) => { c.fillStyle = "#0b1218"; c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { c.fillStyle = (x + y) % 32 ? "#1c2a33" : "#18242c"; c.fillRect(x + 2, y + 2, 12, 12); }
      c.fillStyle = "#26363f"; for (let x = 0; x < w; x += 64) c.fillRect(x, 0, 3, h); });
    t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; })();

  /* ---------- os arranha-céus feitos aqui: fachadas escuras, janelas que são pontinhos de luz, faixas de néon verdes e
     amarelas na horizontal (como na referência) e uma luz vermelha piscando no topo ---------- */
  const torreMat = new T.ShaderMaterial({ fog: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uT: { value: 0 } }]),
    vertexShader: `attribute vec4 cor; varying vec3 vL; varying vec3 vN; varying vec4 vC; varying vec3 vS;
      #include <fog_pars_vertex>
      void main(){ vL = position; vN = normal; vC = cor; vS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uT; varying vec3 vL; varying vec3 vN; varying vec4 vC; varying vec3 vS;
      #include <fog_pars_fragment>
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){ vec3 c = vec3(.035, .05, .065);
        if (abs(vN.y) < .5) { vec2 f = vec2((abs(vN.x) > .5 ? vL.z * vS.z : vL.x * vS.x), vL.y * vS.y);
          // painéis da fachada
          vec2 pa = fract(f / vec2(3.2, 3.6)); c += vec3(.012, .018, .022) * step(.06, pa.x) * step(.06, pa.y);
          // as janelas: pontinhos de luz
          vec2 cel = floor(f / vec2(1.1, 1.5)), g = fract(f / vec2(1.1, 1.5)); float jan = step(.4, g.x) * step(g.x, .6) * step(.42, g.y) * step(g.y, .58);
          float acesa = step(.86 - vC.w * .1, h(cel + vC.w * 31.)); vec3 cj = mix(vec3(1., .82, .55), vec3(.6, .85, 1.), step(.55, h(cel * 1.3 + 7.)));
          c += jan * acesa * cj * .9;
          // faixas horizontais de néon em alguns prédios (verdes, amarelas, ciano)
          float faixa = step(.96, fract(f.y / 4.8)) * step(.62, vC.w) * step(.08, fract(f.x / 3.2)) * step(fract(f.x / 3.2), .92);
          c += vC.rgb * faixa * 1.1;
          // quinas acesas
          float borda = abs(vN.x) > .5 ? (.5 - abs(vL.z)) * vS.z : (.5 - abs(vL.x)) * vS.x; float q = 1. - smoothstep(.05, .25, borda); c += vC.rgb * q * .8 * step(.7, vC.w); }
        else c = vec3(.03, .04, .05);
        gl_FragColor = vec4(c, 1.);
        #include <fog_fragment>
      }` });
  const CORES_T = ["#3dffb0", "#ffe14a", "#46e8ff", "#3dffb0", "#ff4f9a", "#8a5cff"];
  function torres(lista) {
    const geo = new T.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    const im = new T.InstancedMesh(geo, torreMat, lista.length), M4 = new T.Matrix4(), cor = new Float32Array(lista.length * 4), c = new T.Color();
    lista.forEach(([x, z, w, d, base, alto], k) => { M4.makeScale(w, alto - base, d).setPosition(x, base, z); im.setMatrixAt(k, M4); c.set(CORES_T[k % CORES_T.length]); cor.set([c.r, c.g, c.b, rnd()], k * 4); });
    geo.setAttribute("cor", new T.InstancedBufferAttribute(cor, 4)); im.frustumCulled = false; scene.add(im); return im;
  }
  // luzes vermelhas de aviso no alto dos prédios, piscando devagar (cada uma no seu tempo)
  function luzesDeAviso(pontos) { const geo = new T.SphereGeometry(0.35, 8, 6);
    const m = new T.ShaderMaterial({ fog: false, uniforms: { uT: U.uT }, vertexShader: `attribute float fase; uniform float uT; varying float vA; void main(){ vA = .25 + .75 * step(.55, fract(uT * .5 + fase)); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(vec3(3., .25, .2) * vA, 1.); }` });
    const im = new T.InstancedMesh(geo, m, pontos.length), M4 = new T.Matrix4(), f = new Float32Array(pontos.length);
    pontos.forEach((p, i) => { M4.makeTranslation(p.x, p.y, p.z); im.setMatrixAt(i, M4); f[i] = rnd(); });
    geo.setAttribute("fase", new T.InstancedBufferAttribute(f, 1)); im.frustumCulled = false; scene.add(im); }

  /* ---------- os telões: colunas de cartazes acesos nas fachadas, com os trabalhos do Fernando; trocam de vez em quando,
     com uma falha rápida, como vídeo (um atlas de cartazes só, como o "video atlas" da referência) ---------- */
  let atlas = null; const NCART = 12;
  async function montarAtlas() {
    const [nos, hd] = await Promise.all([imagem("/vale/nos/capa.jpg"), imagem("/vale/grim/hollow-depths.jpg")]);
    const W = 256, H = 384, C = 6, R = 2;
    const t = tex(W * C, H * R, (c) => {
      const cartaz = (k, fn) => { const x = (k % C) * W, y = Math.floor(k / C) * H; c.save(); c.beginPath(); c.rect(x, y, W, H); c.clip(); c.translate(x, y); fn(); c.restore(); };
      const foto = (im) => { if (!im) return; const s = Math.max(W / im.width, H / im.height); c.drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s); };
      const titulo = (txt, sub, cor) => { c.fillStyle = "rgba(0,0,0,.55)"; c.fillRect(0, H - 92, W, 92); c.fillStyle = cor; c.fillRect(0, H - 92, W, 4);
        c.fillStyle = "#fff"; c.font = "800 34px Archivo, sans-serif"; c.textAlign = "left"; c.fillText(txt, 14, H - 50, W - 28); c.fillStyle = cor; c.font = "600 18px Archivo, sans-serif"; c.fillText(sub, 14, H - 22, W - 28); };
      const grad = (a, b) => { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, H); };
      const kata = (txt, cor) => { c.save(); c.translate(W - 40, 20); c.fillStyle = cor; c.font = "800 44px 'Noto Sans JP', sans-serif"; [...txt].forEach((ch, i) => c.fillText(ch, 0, 44 + i * 48)); c.restore(); };
      const circulos = (cor) => { for (let i = 0; i < 7; i++) { c.strokeStyle = cor; c.globalAlpha = 0.25 + i * 0.08; c.lineWidth = 3; c.beginPath(); c.arc(W * 0.42, H * 0.38, 20 + i * 18, 0, 7); c.stroke(); } c.globalAlpha = 1; };
      cartaz(0, () => { foto(nos); titulo("NÓS", "um jogo de Fernando Rateke", "#ff4f9a"); });
      cartaz(1, () => { foto(hd); titulo("HOLLOW DEPTHS", "game design e matemática", "#46e8ff"); });
      cartaz(2, () => { grad("#05202a", "#0a5a6a"); circulos("#46e8ff"); kata("未来", "#46e8ff"); titulo("NEO", "transporte aéreo", "#46e8ff"); });
      cartaz(3, () => { grad("#2a0518", "#7a0f45"); c.fillStyle = "#ff4f9a"; for (let i = 0; i < 9; i++) c.fillRect(20, 30 + i * 26, 60 + i * 18, 10); kata("夜", "#ffd0e6"); titulo("HOLO", "telas que flutuam", "#ff4f9a"); });
      cartaz(4, () => { grad("#1a1500", "#6a5200"); circulos("#ffe14a"); kata("電気", "#ffe14a"); titulo("DATA", "a rede da cidade", "#ffe14a"); });
      cartaz(5, () => { grad("#001a12", "#00664a"); c.fillStyle = "#3dffb0"; c.font = "800 120px Archivo, sans-serif"; c.fillText("R", 40, 200); kata("ラテケ", "#3dffb0"); titulo("RATEKE", "portfólio · 3º ano", "#3dffb0"); });
      cartaz(6, () => { grad("#0a0a24", "#2b2a8a"); c.strokeStyle = "#8a8cff"; c.lineWidth = 4; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(0, 40 + i * 22); c.lineTo(W, 20 + i * 26 + Math.sin(i) * 20); c.stroke(); } titulo("ACOUSTICBUILD", "desenvolvimento web", "#8a8cff"); });
      cartaz(7, () => { grad("#1a0a00", "#7a3200"); circulos("#ff8a3a"); titulo("HACKATHON", "técnico", "#ff8a3a"); });
      cartaz(8, () => { grad("#001018", "#004a6a"); c.fillStyle = "#46e8ff"; c.font = "800 70px 'Noto Sans JP', sans-serif"; c.fillText("雨", 30, 150); titulo("SETOR 27", "bem-vindo", "#46e8ff"); });
      cartaz(9, () => { grad("#160020", "#5a0a7a"); kata("学校", "#e0a0ff"); c.fillStyle = "#e0a0ff"; c.font = "800 52px Archivo, sans-serif"; c.fillText("SESI", 24, 120); c.fillText("SENAI", 24, 176); titulo("FLORIANÓPOLIS", "colégio SESI", "#e0a0ff"); });
      cartaz(10, () => { grad("#00140a", "#005a2a"); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(61,255,176,${0.2 + (i % 5) * 0.15})`; c.fillRect((i * 53) % W, (i * 97) % (H - 100), 30, 6); } titulo("INICIAÇÃO", "científica em matemática", "#3dffb0"); });
      cartaz(11, () => { grad("#200010", "#600030"); c.fillStyle = "#ff4f9a"; c.font = "800 90px Archivo, sans-serif"; c.fillText("◢◤", 40, 200); kata("夜", "#ff4f9a"); titulo("NEON", "o futuro é agora", "#ff4f9a"); });
    });
    t.anisotropy = 8; atlas = t; return t;
  }
  const telaoMat = () => { const m = new T.ShaderMaterial({ fog: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { map: { value: null }, uT: { value: 0 }, uS: { value: rnd() * 100 }, uB: { value: 1 } }]),
    vertexShader: `varying vec2 vU;
      #include <fog_pars_vertex>
      void main(){ vU = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D map; uniform float uT, uS, uB; varying vec2 vU;
      #include <fog_pars_fragment>
      float h(float x){ return fract(sin(x * 91.7) * 43758.5); }
      void main(){ float per = 7. + h(uS) * 6., k = floor((uT + uS) / per), ft = fract((uT + uS) / per);
        float idx = floor(h(k + uS) * 12.); float falha = step(.97, ft) + step(ft, .015);
        vec2 u = clamp(vU + vec2(falha * (h(floor(vU.y * 40.) + uT * 9.) - .5) * .15, 0.), .003, .997);
        float cx = mod(idx, 6.), cy = floor(idx / 6.);
        vec3 c = texture2D(map, vec2((cx + u.x) / 6., .5 + (u.y - cy) / 2.)).rgb;
        c *= (.9 + .1 * sin(vU.y * 500.)) * uB * (1. + falha * .6) * 1.5;
        gl_FragColor = vec4(c, 1.);
        #include <fog_fragment>
      }` });
    m.uniforms.map.value = atlas; m.uniforms.uT = U.uT; return m; };
  // uma coluna de N telões numa fachada; dir = para onde a fachada olha
  function colunaDeTeloes(x, y0, z, n, ry, larg = 4.2) { const g = new T.Group(); g.position.set(x, y0, z); g.rotation.y = ry; scene.add(g);
    const alt = larg * 1.5; for (let i = 0; i < n; i++) { const m = new T.Mesh(new T.PlaneGeometry(larg, alt), telaoMat()); m.position.y = i * (alt + 0.7); g.add(m);
      const fr = new T.Mesh(new T.PlaneGeometry(larg + 0.3, alt + 0.3), new T.MeshBasicMaterial({ color: "#05080b" })); fr.position.set(0, i * (alt + 0.7), -0.02); g.add(fr); }
    return g; }

  /* ---------- letreiros e hologramas: texto com brilho desenhado no canvas, linhas de varredura e falhas ---------- */
  const holoMat = (map, k = 1) => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false, uniforms: { map: { value: map }, uT: U.uT, uA: { value: k }, uS: { value: rnd() * 10 }, uR: { value: 0 } },
    vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform sampler2D map; uniform float uT, uA, uS, uR; varying vec2 vU; float h(float x){ return fract(sin(x * 91.7) * 43758.5); }
      void main(){ float g = step(.988, h(floor(uT * 7. + uS))); vec2 u = vU + vec2(g * (h(floor(vU.y * 30.) + uT) - .5) * .03, 0.); u.x = uR > 0. ? fract(u.x + uT * uR) : u.x;
        vec4 c = texture2D(map, u); float sl = .86 + .14 * sin(vU.y * 300. - uT * 3.); float fl = .94 + .06 * sin(uT * 11. + uS) - g * .35;
        gl_FragColor = vec4(c.rgb * c.a * sl * fl * uA * .95, 1.); }` });
  const claro = (c) => "#" + new T.Color(c).lerp(new T.Color("#ffffff"), 0.55).getHexString();
  function placa(linhas, cor, w, h, larg, k, px) {
    const PX = px || 320, W = Math.round(w * PX), H = Math.round(h * PX);
    const t = tex(W, H, (c) => { c.textAlign = "center"; c.textBaseline = "middle";
      const fonte = (tam, peso) => `${peso || 800} ${tam}px Archivo, "Noto Sans JP", sans-serif`;
      let ls = linhas.map(([txt, tam, peso, cr]) => { let t2 = tam * PX / 200; c.font = fonte(t2, peso); if (larg) c.letterSpacing = larg; const mw = c.measureText(txt).width; if (mw > W * 0.86) t2 *= (W * 0.86) / mw; return [txt, t2, peso, cr]; });
      const alto = ls.reduce((s, l) => s + l[1] * 1.12, 0); if (alto > H * 0.86) ls = ls.map((l) => [l[0], l[1] * (H * 0.86) / alto, l[2], l[3]]);
      const tot = ls.reduce((s, l) => s + l[1] * 1.12, 0); let y = (H - tot) / 2;
      for (const [txt, tam, peso, cr] of ls) { c.font = fonte(tam, peso); if (larg) c.letterSpacing = larg;
        const yy = y + tam * 0.58; for (const [blur, a] of [[tam * 0.22, 0.6], [tam * 0.08, 0.85], [0, 1]]) { c.shadowColor = cr || cor; c.shadowBlur = blur; c.fillStyle = blur ? (cr || cor) : claro(cr || cor); c.globalAlpha = a; c.fillText(txt, W / 2, yy); }
        c.globalAlpha = 1; c.shadowBlur = 0; y += tam * 1.12; } });
    return new T.Mesh(new T.PlaneGeometry(w, h), holoMat(t, k == null ? 1 : k));
  }
  const vertical = (txt, cor, h, k) => { const ch = [...txt]; return placa(ch.map((x) => [x, 150, 800]), cor, 0.9, h, null, k); };
  function moldura(w, h, cor) { const g = new T.Group(); const m = new T.MeshBasicMaterial({ color: cor, fog: false, transparent: true }); m.color.multiplyScalar(1.3); g.userData.m = m;
    for (const [x, y, ww, hh] of [[0, h / 2, w, 0.03], [0, -h / 2, w, 0.03], [w / 2, 0, 0.03, h], [-w / 2, 0, 0.03, h]]) { const b = new T.Mesh(new T.BoxGeometry(ww, hh, 0.02), m); b.position.set(x, y, 0); g.add(b); } return g; }
  function fundoEscuro(m) { const w = m.geometry.parameters.width, h = m.geometry.parameters.height; const b = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: "#04080c", transparent: true, opacity: 0.55, depthWrite: false, fog: false }));
    b.position.copy(m.position); b.rotation.copy(m.rotation); b.translateZ(-0.01); b.renderOrder = 1; m.renderOrder = 2; scene.add(b); m.userData.fundo = b; }
  function por(m, x, y, z, ry = 0) { m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; }

  /* ---------- o anel holográfico: um anel deitado de "pixels" de dados que giram, e uma faixa de texto em volta ---------- */
  const aneis = [];
  function anel(cx, cy, cz, raio, cor, texto, n = 900, px = 0.16) {
    const g = new T.Group(); g.position.set(cx, cy, cz); scene.add(g);
    const geo = new T.PlaneGeometry(px, px); const m = new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(1.6), transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
    const im = new T.InstancedMesh(geo, m, n), M4 = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3();
    for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, r = raio + (rnd() - 0.5) * 0.8, y = (rnd() - 0.5) * 1.6; const lig = rnd() < 0.8; if (!lig) { s.set(0, 0, 0); } else { const w = 1 + Math.floor(rnd() * 3); s.set(w, 1, 1); }
      q.setFromAxisAngle(V3(0, 1, 0), -a + Math.PI / 2); M4.compose(V3(Math.cos(a) * r, y, Math.sin(a) * r), q, s); im.setMatrixAt(i, M4); }
    g.add(im);
    if (texto) { const t = tex(4096, 128, (c, w, h) => { c.fillStyle = cor; c.shadowColor = cor; c.shadowBlur = 18; c.font = "800 84px Archivo, sans-serif"; c.textBaseline = "middle"; let x = 0; while (x < w) { c.fillText(texto, x, h / 2); x += c.measureText(texto).width; } });
      t.wrapS = T.RepeatWrapping; const fx = new T.Mesh(new T.CylinderGeometry(raio - 0.9, raio - 0.9, 1.1, 96, 1, true), new T.MeshBasicMaterial({ map: t, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false, color: new T.Color(1.6, 1.6, 1.6) }));
      fx.position.y = 1.6; g.add(fx); g.userData.faixa = fx; }
    aneis.push({ g, v: 0.08 + rnd() * 0.05 }); return g;
  }

  /* ---------- o trânsito no ar: carrinhos voando em faixas, com farol branco na frente e lanterna vermelha atrás ---------- */
  let transito = null;
  function montarTransito() { const N = 70, geo = new T.BoxGeometry(1.6, 0.5, 3.4);
    const m = new T.ShaderMaterial({ fog: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uT: U.uT }]),
      vertexShader: `attribute vec4 via; uniform float uT; varying vec3 vL;
        #include <fog_pars_vertex>
        void main(){ vL = position; float L = 520.; float z = mod(via.z + uT * via.w, L) - L * .55; vec3 p = position; if (via.w < 0.) p.z = -p.z;
          vec4 mvPosition = viewMatrix * vec4(p + vec3(via.x, via.y, z), 1.); gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `varying vec3 vL;
        #include <fog_pars_fragment>
        void main(){ vec3 c = vec3(.04, .05, .06); if (vL.z < -1.6) c = vec3(3., 2.8, 2.4); if (vL.z > 1.6) c = vec3(3., .2, .15);
          gl_FragColor = vec4(c, 1.);
          #include <fog_fragment>
        }` });
    const via = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) { const faixa = i % 7; const x = [-26, -20, 24, 30, -60, 58, 0][faixa] + (rnd() - 0.5) * 3, y = [14, 28, 18, 34, 40, 22, 52][faixa] + (rnd() - 0.5) * 4; via.set([x, y, rnd() * 520, (faixa % 2 ? 1 : -1) * (14 + rnd() * 10)], i * 4); }
    geo.setAttribute("via", new T.InstancedBufferAttribute(via, 4)); transito = new T.InstancedMesh(geo, m, N); transito.frustumCulled = false; scene.add(transito); }

  /* ---------- o trem suspenso: corre ao longo do cânion, num trilho entre a passarela e os prédios ---------- */
  let trem = null;
  function montarTrem() { const aco = new T.MeshStandardMaterial({ color: "#1c262e", roughness: 0.5, metalness: 0.7 });
    const trilho = new T.Mesh(new T.BoxGeometry(0.7, 0.5, 300), aco); trilho.position.set(13, 6.6, -80); scene.add(trilho);
    for (let z = 40; z > -220; z -= 24) { const p = new T.Mesh(new T.BoxGeometry(0.5, 40, 0.5), aco); p.position.set(13, -13.6, z); scene.add(p); }
    const luz = new T.MeshBasicMaterial({ color: new T.Color("#46e8ff").multiplyScalar(1.8) }); { const f = new T.Mesh(new T.BoxGeometry(0.05, 0.05, 300), luz); f.position.set(12.62, 6.4, -80); scene.add(f); }
    const vagao = new T.ShaderMaterial({ fog: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, {}]),
      vertexShader: `varying vec3 vL; varying vec3 vN;
        #include <fog_pars_vertex>
        void main(){ vL = position; vN = normal; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `varying vec3 vL; varying vec3 vN;
        #include <fog_pars_fragment>
        void main(){ vec3 c = vec3(.08, .1, .12); if (abs(vN.x) > .5) { float jan = step(.15, fract(vL.z * .9)) * step(.25, vL.y + .7) * step(vL.y + .7, .95); c = mix(c, vec3(1., .86, .6) * 1.4, jan); c += vec3(.27, .9, 1.) * step(abs(vL.y + .78), .04) * 1.6; }
          gl_FragColor = vec4(c, 1.);
          #include <fog_fragment>
        }` });
    trem = new T.Group(); for (let i = 0; i < 5; i++) { const v = new T.Mesh(new T.BoxGeometry(1.5, 1.7, 7), vagao); v.position.set(0, 0, i * 7.4); trem.add(v); }
    trem.position.set(13, 7.8, 0); scene.add(trem); }
  /* ---------- drones: luzinhas que passeiam pelo cânion, piscando ---------- */
  let drones = null;
  function montarDrones() { const N = 46, geo = new T.SphereGeometry(0.16, 6, 4);
    const m = new T.ShaderMaterial({ uniforms: { uT: U.uT }, vertexShader: `attribute vec4 dd; uniform float uT; varying float vA; varying float vC;
        void main(){ vec3 c = vec3(dd.x + sin(uT * .13 + dd.w * 6.) * 6., dd.y + sin(uT * .21 + dd.w * 9.) * 3., dd.z + cos(uT * .1 + dd.w * 4.) * 10.);
          vA = .3 + .7 * step(.6, fract(uT * 1.3 + dd.w)); vC = dd.w; gl_Position = projectionMatrix * viewMatrix * vec4(c + position, 1.); }`,
      fragmentShader: `varying float vA; varying float vC; void main(){ vec3 c = vC > .5 ? vec3(3., .3, .25) : vec3(.6, 1.8, 3.); gl_FragColor = vec4(c * vA, 1.); }` });
    const dd = new Float32Array(N * 4); for (let i = 0; i < N; i++) dd.set([(rnd() - 0.5) * 30, 8 + rnd() * 50, 10 - rnd() * 160, rnd()], i * 4);
    geo.setAttribute("dd", new T.InstancedBufferAttribute(dd, 4)); drones = new T.InstancedMesh(geo, m, N); drones.frustumCulled = false; scene.add(drones); }
  /* ---------- holofotes: feixes de luz varrendo o céu a partir dos prédios do fundo ---------- */
  const holofotes = [];
  function montarHolofotes() { const geo = new T.ConeGeometry(9, 180, 24, 1, true); geo.translate(0, -90, 0); geo.rotateX(Math.PI);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
      vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec2 vU; void main(){ float a = (1. - vU.y) * .08 * smoothstep(0., .1, vU.y); gl_FragColor = vec4(vec3(.6, .85, 1.) * a, 1.); }` });
    for (const [x, z, f] of [[-90, -170, 0], [80, -190, 2], [-20, -260, 4]]) { const c = new T.Mesh(geo, m); c.position.set(x, 60, z); scene.add(c); holofotes.push({ c, f }); } }

  /* ---------- a neblina: camadas que passam devagar entre os prédios e escondem o fundo do cânion ---------- */
  const nevoaMat = (cor, forca) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, uniforms: { uT: U.uT, uC: { value: new T.Color(cor) }, uK: { value: forca }, uS: { value: rnd() * 50 } },
    vertexShader: `varying vec2 vU; varying float vD; void main(){ vU = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uT, uK, uS; uniform vec3 uC; varying vec2 vU; varying float vD; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec2 p = vU * vec2(5., 2.) + vec2(uT * .02 + uS, uT * .004); float f = n(p) * .55 + n(p * 2.2 + 7.) * .3 + n(p * 5.1) * .15;
        float borda = smoothstep(0., .2, vU.x) * smoothstep(1., .8, vU.x) * smoothstep(0., .35, vU.y) * smoothstep(1., .5, vU.y);
        gl_FragColor = vec4(uC, f * borda * uK * smoothstep(4., 20., vD)); }` });
  function nevoa(x, y, z, w, h, cor, k, rx = 0) { const m = new T.Mesh(new T.PlaneGeometry(w, h), nevoaMat(cor, k)); m.position.set(x, y, z); m.rotation.x = rx; m.renderOrder = 5; scene.add(m); return m; }

  /* ---------- a chuva: riscos caindo em volta da câmera (ela anda pela passarela, então a chuva vai junto) ---------- */
  let chuva;
  { const N = 5200, pos = new Float32Array(N * 2 * 3), sem = new Float32Array(N * 2 * 4);
    for (let i = 0; i < N; i++) { const x = (rnd() - 0.5) * 40, z = (rnd() - 0.5) * 40, y0 = rnd() * 30, vel = 18 + rnd() * 8, L = 0.5 + rnd() * 0.6;
      for (let k = 0; k < 2; k++) { const j = i * 2 + k; pos.set([x, 0, z], j * 3); sem.set([y0, vel, k * L, 0], j * 4); } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("sem", new T.BufferAttribute(sem, 4));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, uniforms: { uT: U.uT, uC: { value: new T.Vector3() } },
      vertexShader: `attribute vec4 sem; uniform float uT; uniform vec3 uC; varying float vA; void main(){ vec3 p = position + vec3(uC.x, 0., uC.z); float y = mod(sem.x - uT * sem.y, 30.) - 12. + uC.y; p.y = y + sem.z; p.x += sem.z * .1;
        vec4 mv = modelViewMatrix * vec4(p, 1.); vA = (sem.z > 0. ? .12 : 1.) * smoothstep(.4, 2., -mv.z) * (1. - smoothstep(10., 22., -mv.z)); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(vec3(.7, .85, 1.) * vA * .5, 1.); }` });
    chuva = new T.LineSegments(g, m); chuva.frustumCulled = false; scene.add(chuva); chuva.userData.m = m; }

  /* ---------- montar a cidade ---------- */
  // a chegada (atrás do carro) não mostra nada do conteúdo; cada lugar só se revela quando se chega nele
  const CHEGADA = { p: V3(0, 2.1, 9), yaw: 0, pitch: 0.06, fov: 62 };
  const PARADAS = [
    { id: "futuro", nome: "O futuro", kj: "未来", cor: "#46e8ff", p: V3(0, 2.0, -26.5), yaw: 0, pitch: 0.1, fov: 64, texto: "futuro", titulo: "O futuro", marca: V3(0, 2, -36) },
    { id: "agradecimentos", nome: "Agradecimentos", kj: "感謝", cor: "#ff4f9a", p: V3(2.6, 2.2, -18), yaw: Math.PI / 2 - 0.05, pitch: 0.16, fov: 60, texto: "agradecimentos", titulo: "Agradecimentos", marca: V3(-20, 8, -18) },
    { id: "creditos", nome: "Créditos", kj: "終", cor: "#3dffb0", p: V3(0, 46, -10), yaw: 0, pitch: -0.06, fov: 66, marca: V3(0, 46, -60) },
  ];
  const MAPA = { p: V3(0, 175, 28), yaw: 0, pitch: -1.2, fov: 58 };
  let carro = null;
  async function montar() {
    const [sky, asia, car, placasJP] = await Promise.all([carregar("/neon/modelos/skyline.glb"), carregar("/neon/modelos/asia.glb"), carregar("/neon/modelos/carro.glb"), carregar("/neon/modelos/placas-jp.glb"),
      montarAtlas(), document.fonts ? Promise.all(["800 120px Archivo", "500 60px Archivo", "600 40px Archivo", "800 60px 'Noto Sans JP'"].map((f) => document.fonts.load(f).catch(() => 0))) : 0]);

    // a passarela suspensa: piso de grade molhado, vigas por baixo, faixas de néon ciano nas bordas, e a praça redonda no fim
    const deckGeo = new T.PlaneGeometry(8, 74); deckGeo.rotateX(-Math.PI / 2); deckGeo.translate(0, 0, -22);
    const praca = new T.CircleGeometry(10, 48); praca.rotateX(-Math.PI / 2); praca.translate(0, 0, -36);
    const mt = molhado(); mt.uniforms.mapa.value = grade; mt.uniforms.tR.value = rtR.texture; mt.uniforms.texM.value = texM; mt.uniforms.uT = U.uT;
    chao = new T.Group(); chao.add(new T.Mesh(deckGeo, mt), new T.Mesh(praca, mt)); scene.add(chao);
    const aco = new T.MeshStandardMaterial({ color: "#1a242c", roughness: 0.5, metalness: 0.7 });
    for (const x of [-4, 4]) { const viga = new T.Mesh(new T.BoxGeometry(0.4, 1.2, 74), aco); viga.position.set(x, -0.6, -22); scene.add(viga); }
    for (let z = 14; z > -58; z -= 4) { const tr = new T.Mesh(new T.BoxGeometry(8.4, 0.25, 0.25), aco); tr.position.set(0, -1.1, z); scene.add(tr); const d = new T.Mesh(new T.BoxGeometry(0.15, 1.6, 0.15), aco); d.position.set(0, -0.9, z); d.rotation.x = 0.7; scene.add(d); }
    const neonC = new T.MeshBasicMaterial({ color: new T.Color("#46e8ff").multiplyScalar(2.2), fog: true });
    for (const x of [-3.95, 3.95]) { const f = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 46), neonC); f.position.set(x, 0.04, -3); scene.add(f); const cor = new T.Mesh(new T.BoxGeometry(0.05, 0.05, 46), neonC); cor.position.set(x, 1.05, -3); scene.add(cor);
      for (let z = 19; z > -26; z -= 2.5) { const po = new T.Mesh(new T.BoxGeometry(0.06, 1.05, 0.06), aco); po.position.set(x, 0.52, z); scene.add(po); } }
    { const borda = new T.Mesh(new T.TorusGeometry(10, 0.05, 6, 128), neonC); borda.rotation.x = Math.PI / 2; borda.position.set(0, 0.04, -36); scene.add(borda); }
    // setas no chão apontando para a frente (como as da referência)
    { const t = tex(256, 256, (c, w, h) => { c.strokeStyle = "#3dffb0"; c.lineWidth = 18; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(30, 200 - i * 70); c.lineTo(128, 130 - i * 70); c.lineTo(226, 200 - i * 70); c.stroke(); } });
      for (const z of [-12, -20]) { const s = new T.Mesh(new T.PlaneGeometry(3, 3), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: true, color: new T.Color(1.6, 1.6, 1.6) })); s.rotation.x = -Math.PI / 2; s.position.set(0, 0.02, z); scene.add(s); } }

    // o carro voador, pousado num anel roxo logo à frente da câmera (como o da referência)
    { const pad = new T.Mesh(new T.TorusGeometry(3.2, 0.08, 8, 96), new T.MeshBasicMaterial({ color: new T.Color("#8a5cff").multiplyScalar(2.6), fog: true })); pad.rotation.x = Math.PI / 2; pad.position.set(0, 0.06, 2); scene.add(pad);
      const pad2 = new T.Mesh(new T.TorusGeometry(3.6, 0.03, 6, 96), new T.MeshBasicMaterial({ color: new T.Color("#5a7cff").multiplyScalar(2), fog: true })); pad2.rotation.x = Math.PI / 2; pad2.position.set(0, 0.06, 2); scene.add(pad2);
      anel(0, 0.25, 2, 3.4, "#8a5cff", null, 220, 0.05);
      if (car) { car.scale.setScalar(0.85); car.position.set(0, 0.75, 2.4); car.rotation.y = Math.PI; car.traverse((o) => { if (o.isMesh) { o.material.color.multiplyScalar(0.8); o.material.envMapIntensity = 0.6; if (o.material.emissiveMap) o.material.emissiveIntensity = 3; o.material.transparent = false; o.material.depthWrite = true; } }); scene.add(car); carro = car;
        // lanternas traseiras acesas (vermelhas) e a placa, como o carro da referência
        { const bb = new T.Box3().setFromObject(car), tz = bb.max.z + 0.02, ty = bb.min.y + (bb.max.y - bb.min.y) * 0.62, lv = new T.MeshBasicMaterial({ color: new T.Color(2.4, 0.08, 0.06), toneMapped: false });
          const g = new T.Group(); carro.userData.lanternas = g; scene.add(g);
          for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { const b2 = new T.Mesh(new T.BoxGeometry(0.42, 0.045, 0.02), lv); b2.position.set(sx * 0.42, ty - i * 0.09, tz); g.add(b2); }
          const pl = new T.Mesh(new T.PlaneGeometry(0.7, 0.15), new T.MeshBasicMaterial({ map: tex(512, 112, (c, w, h) => { c.fillStyle = "#e8eef4"; c.fillRect(0, 0, w, h); c.fillStyle = "#0a0f14"; c.font = "800 70px Archivo, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("RATEKE · 27", w / 2, h / 2 + 4); }), color: new T.Color(0.75, 0.75, 0.75) }));
          pl.position.set(0, ty - 0.36, tz); g.add(pl); g.userData.y0 = 0.75; }
        const l1 = new T.PointLight("#9ad8ff", 4, 11, 1.6); l1.position.set(0, 3.6, 7); scene.add(l1); const l2 = new T.PointLight("#b06cff", 1.4, 7, 1.8); l2.position.set(0, 0.4, 2); scene.add(l2); } }

    // o anel holográfico grande, sobre a praça, com o texto do futuro girando, e a coluna de luz no meio
    anel(0, 10.5, -36, 8.5, "#3dffb0", "  CIDADE DO FUTURO  ·  未来都市  ·  SETOR 27  ·  ", 1400);
    { const feixe = new T.Mesh(new T.CylinderGeometry(1.4, 2.2, 14, 32, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false, uniforms: { uT: U.uT },
        vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        fragmentShader: `uniform float uT; varying vec2 vU; void main(){ float a = (1. - vU.y) * .5 * (.7 + .3 * sin(vU.y * 60. - uT * 4.)); gl_FragColor = vec4(vec3(.25, 1., .75) * a * .35, 1.); }` }));
      feixe.position.set(0, 7, -36); scene.add(feixe);
      const base = new T.Mesh(new T.CylinderGeometry(2.4, 2.8, 0.5, 32), aco); base.position.set(0, 0.25, -36); scene.add(base);
      const aro = new T.Mesh(new T.TorusGeometry(2.6, 0.05, 6, 64), new T.MeshBasicMaterial({ color: new T.Color("#3dffb0").multiplyScalar(2.4) })); aro.rotation.x = Math.PI / 2; aro.position.set(0, 0.52, -36); scene.add(aro); }

    // o cânion: arranha-céus dos dois lados da passarela, descendo até sumir na névoa lá embaixo
    const lista = [];
    // nenhum prédio entra no outro: cada um só entra se não encostar nos que já estão (com uma folga de 2 m)
    // os prédios prontos ocupam estes terrenos (x, z, largura, profundidade); os feitos aqui não entram neles
    const SKY = [[-150, -200, 0.3, 1.4], [150, -230, -0.4, 1.5], [0, -330, 0, 1.8], [-230, 40, 1.4, 1.4], [230, 0, -1.5, 1.4]];
    const bloqueios = SKY.map(([x, z, ry, sc]) => [x - 23 * sc, z + 17 * sc, 200 * sc, 200 * sc]).concat([[0, -380, 600, 240]]);
    const livre = (x, z, w, d) => !lista.concat(bloqueios).some(([x2, z2, w2, d2]) => Math.abs(x - x2) < (w + w2) / 2 + 2 && Math.abs(z - z2) < (d + d2) / 2 + 2) && !(Math.abs(x) < w / 2 + 12 && z > -60 && z < 30);
    for (const lado of [-1, 1]) { let z = 30; while (z > -170) { const w = 12 + rnd() * 10, d = 12 + rnd() * 8; lista.push([lado * (22 + w / 2 + rnd() * 6), z - d / 2, w, d, -160, (z > -110 ? 38 : 18) + Math.pow(rnd(), 1.2) * 80]); z -= d + 2.5 + rnd() * 5; } }
    const nCanion = lista.length;
    for (let i = 0, t = 0; i < 60 && t < 600; t++) { const lado = t % 2 ? 1 : -1, x = lado * (55 + rnd() * 160), z = 30 - rnd() * 300, w = 14 + rnd() * 20, d = 14 + rnd() * 20; if (livre(x, z, w, d)) { lista.push([x, z, w, d, -160, 20 + rnd() * 140]); i++; } }
    for (let i = 0, t = 0; i < 16 && t < 300; t++) { const x = (rnd() - 0.5) * 90, z = -110 - rnd() * 140, w = 16 + rnd() * 16, d = 16 + rnd() * 16; if (livre(x, z, w, d)) { lista.push([x, z, w, d, -160, 40 + rnd() * 120]); i++; } }
    torres(lista);
    luzesDeAviso(lista.map(([x, z, w, d, b, a]) => V3(x + (rnd() - 0.5) * w * 0.5, a + 0.6, z + (rnd() - 0.5) * d * 0.5)));
    // os prédios prontos (99.Miles): o skyline à noite atrás do cânion, e as torres asiáticas ao longe
    if (sky) { for (const [x, z, ry, s] of SKY) { const c = sky.clone(true); c.scale.setScalar(s); c.position.set(x, -100, z); c.rotation.y = ry; c.traverse((o) => { if (o.isMesh) { o.material.emissiveIntensity = 2.2; o.material.envMapIntensity = 0.3; } }); scene.add(c); } }
    if (asia) { asia.scale.setScalar(0.55); asia.position.set(0, -110, -380); asia.traverse((o) => { if (o.isMesh) { o.material.emissiveIntensity = 2; o.material.envMapIntensity = 0.3; } }); scene.add(asia); }

    // as colunas de telões nas fachadas que dão para a passarela
    const faces = lista.slice(0, nCanion).filter(([x, z]) => z < 20 && z > -110).sort((a, b) => b[1] - a[1]);
    faces.forEach(([x, z, w, d, b, a], k) => { if (k % 4 === 3 || (x < 0 && Math.abs(z + 18) < d / 2 + 4)) return; const lado = x > 0 ? 1 : -1, fx = x - lado * (w / 2 + 0.12);
      const larg = Math.min(3.6 + rnd() * 1.4, d - 2), passo = larg * 1.5 + 0.7, y0 = -6 + (k % 4) * 3, n = Math.min(5 + (k % 3), Math.floor((a - 3 - y0) / passo));
      if (n >= 2) colunaDeTeloes(fx, y0, z + (rnd() - 0.5) * (d - larg - 1) * 0.5, n, lado > 0 ? -Math.PI / 2 : Math.PI / 2, larg); });
    // letreiros verticais em japonês (palavras de verdade) e os letreiros prontos de YD Visual
    const vs = [["未来", "#46e8ff"], ["夢", "#ff4f9a"], ["ゲーム", "#ffe14a"], ["ラテケ", "#3dffb0"], ["感謝", "#8a5cff"], ["学ぶ", "#46e8ff"]];
    faces.filter(([x, z, w, d], k) => k % 4 === 3 && !(x < 0 && Math.abs(z + 18) < d / 2 + 4)).forEach(([x, z, w, d, b, a], k) => { if (k >= vs.length) return; const lado = x > 0 ? 1 : -1, fx = x - lado * (w / 2 + 0.3), [t, c] = vs[k]; const h = [...t].length * 2.6 + 0.8, alt = h * 2.4, y = Math.min(10 + (k % 3) * 6, a - 2 - alt / 2); if (y - alt / 2 < -20) return;
      const m = vertical(t, c, h); m.scale.setScalar(2.4); por(m, fx, y, z - d * 0.3 + (lado > 0 ? 0 : 0), lado > 0 ? -Math.PI / 2 : Math.PI / 2); });
    const tJP = lista.find(([x, z, w, d, b, a]) => x < 0 && z < -45 && z > -110 && d > 14 && a > 30 && !faces.some((f, k) => f[0] === x && f[1] === z && k % 4 !== 3));
    if (placasJP && tJP) { const esc = Math.min(0.006, (tJP[3] - 2) / 3940); placasJP.scale.setScalar(esc); placasJP.position.set(tJP[0] + tJP[2] / 2 + 0.3, Math.min(22, tJP[5] - 4 - 500 * esc), tJP[1]); placasJP.rotation.y = Math.PI / 2; placasJP.traverse((o) => { if (o.isMesh) { o.material.emissiveIntensity = 2.5; } }); scene.add(placasJP); }

    // a neblina entre os prédios e no fundo do cânion (que fica escondido)
    nevoa(0, -30, -60, 400, 400, "#5b8199", 0.75, -Math.PI / 2); nevoa(0, -14, -40, 300, 300, "#6b91a8", 0.45, -Math.PI / 2);
    for (const [z, w, y, k] of [[-70, 120, 30, 0.35], [-120, 200, 40, 0.4], [-190, 320, 50, 0.45], [-280, 500, 60, 0.5]]) nevoa(0, y, z, w, y * 2.4, "#6a8ea3", k);
    montarTransito(); montarTrem(); montarDrones(); montarHolofotes();

    // o futuro: três carros voadores passam pelo cânion, cada um puxando uma faixa holográfica (do texto futuro.md).
    // Só existem quando se está no lugar "O futuro"
    const f = PARADAS[0]; f.placas = []; f.voos = [];
    const faixas = [[["2027", 330, 800], ["transição e preparação", 85, 500]], [["ESTADOS UNIDOS", 220, 800], ["universidade", 85, 500]], [["JOGOS", 330, 800], ["a carreira", 85, 500]]], coresF = ["#46e8ff", "#ff4f9a", "#ffe14a"];
    faixas.forEach((ls, i) => { const g = new T.Group(); scene.add(g); g.visible = false;
      if (car) { const c2 = car.clone(true); c2.position.set(0, 0, 0); c2.rotation.set(0, Math.PI, 0); g.add(c2); }
      const pl = placa(ls, coresF[i], 4.4, 2.6); pl.position.set(0, -2.4, 3.2); g.add(pl); fundoEscuro(pl); g.add(pl.userData.fundo); pl.userData.fundo.position.set(0, -2.4, 3.19);
      const mo = moldura(4.5, 2.7, coresF[i]); mo.position.set(0, -2.4, 3.18); g.add(mo); pl.userData.mo = mo;
      for (const sx of [-1.7, 1.7]) { const cabo = new T.Mesh(new T.BoxGeometry(0.02, 1.4, 0.02), new T.MeshBasicMaterial({ color: coresF[i] })); cabo.position.set(sx, -0.6, 2.4); cabo.rotation.x = 0.5; g.add(cabo); }
      f.placas.push(pl); f.voos.push({ g, x: [-2.2, 2.2, 0][i], y: [5.8, 6.4, 7.2][i], fase: i / 3 }); });
    // os agradecimentos: um letreiro enorme na fachada à esquerda da passarela
    const a = PARADAS[1];
    const muro = lista.find(([x, z]) => x < 0 && z < -6 && z > -40) || [-24, -18, 16, 16];
    const ax = muro[0] + muro[2] / 2 + 0.25;
    const ax2 = Math.max(ax, -21); a.placas = [por(placa([["OBRIGADO", 900, 800], ["a quem veio junto", 220, 500]], "#ff4f9a", 18, 7.6, "16px", 1, 160), ax2, 9.5, -18, Math.PI / 2), por(placa([["família  ·  professores  ·  iniciação científica  ·  amigos  ·  ", 150, 600]], "#46e8ff", 18, 2, null, 1, 160), ax2, 4.6, -18, Math.PI / 2)];
    a.placas.forEach(fundoEscuro);
    a.placas[1].material.uniforms.uR.value = 0.045; // a faixa de baixo corre como um letreiro de rodapé
    { const mo = moldura(18.4, 10.4, "#ff4f9a"); mo.position.set(ax2 - 0.02, 8.4, -18); mo.rotation.y = Math.PI / 2; scene.add(mo); a.placas[0].userData.mo = mo; }
    PARADAS[2].placas = [];
    // nada de cada lugar aparece antes de chegar nele: tudo começa apagado
    for (const P of PARADAS) for (const m of P.placas) { m.material.uniforms.uA.value = 0; if (m.userData.mo) m.userData.mo.userData.m.opacity = 0; if (m.userData.fundo) m.userData.fundo.material.opacity = 0; }
  }

  /* ---------- o brilho do néon (bloom): a cena vai para uma imagem, o que é claro vaza um pouco em volta ---------- */
  let rtCena = null, rtA = null, rtB = null, rtC = null, rtD = null, quad = null, qScene = null, qCam = null, mBright, mBlur, mFinal;
  function montarBrilho() {
    const gl2 = renderer.capabilities.isWebGL2; const op = { type: T.HalfFloatType };
    rtCena = new T.WebGLRenderTarget(4, 4, { ...op, samples: gl2 ? 4 : 0 }); rtA = new T.WebGLRenderTarget(4, 4, op); rtB = new T.WebGLRenderTarget(4, 4, op); rtC = new T.WebGLRenderTarget(4, 4, op); rtD = new T.WebGLRenderTarget(4, 4, op);
    qCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); qScene = new T.Scene(); quad = new T.Mesh(new T.PlaneGeometry(2, 2)); qScene.add(quad);
    const vs = `varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
    mBright = new T.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: vs, toneMapped: false, fragmentShader: `uniform sampler2D t; varying vec2 vU; void main(){ vec3 c = texture2D(t, vU).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.62, 1.8, l), 1.); }` });
    mBlur = new T.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new T.Vector2() } }, vertexShader: vs, toneMapped: false,
      fragmentShader: `uniform sampler2D t; uniform vec2 d; varying vec2 vU; void main(){ vec3 c = texture2D(t, vU).rgb * .227; c += (texture2D(t, vU + d * 1.385).rgb + texture2D(t, vU - d * 1.385).rgb) * .316; c += (texture2D(t, vU + d * 3.231).rgb + texture2D(t, vU - d * 3.231).rgb) * .07; gl_FragColor = vec4(c, 1.); }` });
    mFinal = new T.ShaderMaterial({ uniforms: { t: { value: null }, b1: { value: null }, b2: { value: null }, uT: U.uT }, vertexShader: vs,
      fragmentShader: `uniform sampler2D t, b1, b2; uniform float uT; varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){ vec2 d = (vU - .5) * .0035; // aberração de cor: o vermelho e o azul se separam um pouco nas bordas
          vec3 c = vec3(texture2D(t, vU + d).r, texture2D(t, vU).g, texture2D(t, vU - d).b) + texture2D(b1, vU).rgb * .6 + texture2D(b2, vU).rgb * .85;
          c *= 1. - .35 * smoothstep(.45, .95, length(vU - .5) * 1.25); // vinheta
          c += (h(vU * 900. + fract(uT) * 37.) - .5) * .035; // granulação de filme
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` });
  }
  function tamBrilho(w, h) { if (!rtCena) return; rtCena.setSize(w, h); rtA.setSize(w >> 2, h >> 2); rtB.setSize(w >> 2, h >> 2); rtC.setSize(w >> 3, h >> 3); rtD.setSize(w >> 3, h >> 3); }
  const passe = (mat, alvo) => { quad.material = mat; renderer.setRenderTarget(alvo); renderer.render(qScene, qCam); };
  function desenhar() {
    refletir();
    if (!rtCena) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
    renderer.setRenderTarget(rtCena); renderer.render(scene, camera);
    mBright.uniforms.t.value = rtCena.texture; passe(mBright, rtA);
    mBlur.uniforms.t.value = rtA.texture; mBlur.uniforms.d.value.set(1 / rtA.width, 0); passe(mBlur, rtB); mBlur.uniforms.t.value = rtB.texture; mBlur.uniforms.d.value.set(0, 1 / rtA.height); passe(mBlur, rtA);
    mBlur.uniforms.t.value = rtA.texture; mBlur.uniforms.d.value.set(1 / rtC.width, 0); passe(mBlur, rtD); mBlur.uniforms.t.value = rtD.texture; mBlur.uniforms.d.value.set(0, 1 / rtC.height); passe(mBlur, rtC);
    mFinal.uniforms.t.value = rtCena.texture; mFinal.uniforms.b1.value = rtA.texture; mFinal.uniforms.b2.value = rtC.texture; passe(mFinal, null);
  }

  /* ---------- a câmera: poucos passos pela rua e um olhar para cima; começa e termina devagar ---------- */
  const cam = { p: V3(0, 1.55, 2.3), yaw: 0, pitch: 1.0, fov: 66 };
  let modo = "chegada", aqui = -1, mov = null, mx = 0, my = 0;
  const pose = (k) => { if (k === -2) return { p: MAPA.p.clone(), yaw: MAPA.yaw, pitch: MAPA.pitch, fov: camera.aspect < 0.8 ? MAPA.fov + 18 : MAPA.fov };
    const P = PARADAS[k] || CHEGADA; const av = P.id === "creditos" && credT != null ? (credT < 0 ? 1 : cl((performance.now() - credT) / 1000 / DUR_C)) : 0; return { p: P.p.clone().add(V3(0, 10 * av, -14 * av)), yaw: P.yaw, pitch: P.pitch, fov: camera.aspect < 0.8 ? P.fov + 16 : P.fov }; };
  const aplicar = () => { camera.position.copy(cam.p); camera.rotation.set(cam.pitch, cam.yaw, 0); if (Math.abs(camera.fov - cam.fov) > 0.01) { camera.fov = cam.fov; camera.updateProjectionMatrix(); } };
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; } });
  let chegouEm = 0;
  function ir(k, dur) { if (!(PARADAS[k] || k === -2 || k === -1) || mov || (modo !== "parada" && modo !== "mapa") || (k === aqui && modo === "parada")) return; fecharTexto(); if (aqui === 2 && k !== 2) pararCreditos();
    const de = { p: cam.p.clone(), yaw: cam.yaw, pitch: cam.pitch, fov: cam.fov }, para = pose(k), d = de.p.distanceTo(para.p);
    mov = { de, para, t: null, dur: dur || Math.min(3.4, 1.0 + d * (d > 60 ? 0.016 : 0.07) + Math.abs(para.pitch - de.pitch) * 0.45),
      fim: () => { aqui = k; modo = k === -2 ? "mapa" : "parada"; chegouEm = clock.getElapsedTime(); ui(); if (PARADAS[k] && PARADAS[k].id === "creditos") comecarCreditos(); } };
    modo = "andando"; ui(); }
  // ir a um lugar "pelo mapa" (o índice, o mapa e o celular): sobe ao mapa e desce no lugar, como no Ato 1
  function pelo(k) { if (mov || k === aqui && modo === "parada") return; if (modo === "mapa") return ir(k); if (modo !== "parada") return; abrirMapa(() => setTimeout(() => ir(k), 350)); }
  function abrirMapa(depois) { if (mov || modo !== "parada") return; ir(-2, 2.2); const f = mov.fim; mov.fim = () => { f(); aqui = -2; if (depois) depois(); }; }
  function fecharMapa() { if (modo !== "mapa" || mov) return; const k = ultimo; ir(k >= 0 ? k : -1); }
  let ultimo = -1;
  N3.ir = ir; N3.mapa = () => (modo === "mapa" ? fecharMapa() : abrirMapa());
  function tick(t, dt) {
    if (mov) { if (mov.t == null) mov.t = t; const u = cl((t - mov.t) / mov.dur), e = 0.5 - 0.5 * Math.cos(Math.PI * u);
      cam.p.copy(mov.de.p).lerp(mov.para.p, e); cam.p.y += Math.sin(e * Math.PI) * 0.03; cam.yaw = mov.de.yaw + (mov.para.yaw - mov.de.yaw) * e; cam.pitch = mov.de.pitch + (mov.para.pitch - mov.de.pitch) * e; cam.fov = mov.de.fov + (mov.para.fov - mov.de.fov) * e;
      if (u >= 1) { const f = mov.fim; mov = null; f(); } }
    else if (modo === "parada" || modo === "mapa") { const p = pose(modo === "mapa" ? -2 : aqui), k = 1 - Math.exp(-dt * 2.5); if (modo === "parada") ultimo = aqui;
      cam.p.lerp(p.p, k); cam.yaw += (p.yaw - mx * 0.07 + Math.sin(t * 0.13) * 0.01 - cam.yaw) * k; cam.pitch += (p.pitch - my * 0.05 + Math.sin(t * 0.17) * 0.005 - cam.pitch) * k; cam.fov += (p.fov - cam.fov) * k; }
    aplicar(); U.uT.value = t;
    { const alto = cl((camera.position.y - 30) / 120); scene.fog.density = 0.0062 * (1 - alto * 0.72); }
    // os carros do futuro: passam por cima da câmera e seguem cânion adentro, um a cada 6 s
    for (const v of PARADAS[0].voos || []) { const vis = PARADAS[0].placas[0].material.uniforms.uA.value > 0.02; v.g.visible = vis; if (!vis) continue;
      // vêm de trás da câmera, descem, passam devagar na frente (mais devagar no meio, para dar tempo de ler) e somem na neblina
      const sg = ((t / 18 + v.fase) % 1) * 2 - 1, f = 0.22 * sg + 0.78 * sg * sg * sg, z = -42 - f * (f < 0 ? 64 : 164); v.g.position.set(v.x, v.y + Math.max(0, (z + 30) * 0.14), z); v.g.rotation.z = Math.sin(t * 0.8 + v.fase * 9) * 0.04; }
    if (trem) { trem.position.z = 60 - ((t * 16) % 300); }
    for (const h of holofotes) { h.c.rotation.set(0.35 * Math.sin(t * 0.21 + h.f), 0, 0.4 * Math.cos(t * 0.17 + h.f)); }
    marcasMapa();
    for (const a of aneis) { a.g.rotation.y += a.v * dt; if (a.g.userData.faixa) a.g.userData.faixa.rotation.y -= a.v * 2.2 * dt; }
    if (carro) { const dy = Math.sin(t * 1.3) * 0.06; carro.position.y = 0.75 + dy; carro.rotation.z = Math.sin(t * 0.9) * 0.012; if (carro.userData.lanternas) carro.userData.lanternas.position.y = dy; }
    chuva.userData.m.uniforms.uC.value.copy(camera.position);
    const pisca = t - chegouEm < 1.6 ? (Math.random() < 0.55 ? 1 : 0.08) : 1; // o letreiro acende piscando, como néon velho
    for (const [k, P] of PARADAS.entries()) for (const m of P.placas || []) { const alvo = aqui === k && modo === "parada" ? (P.id === "agradecimentos" ? pisca : 1) : 0; const un = m.material.uniforms.uA; un.value = P.id === "agradecimentos" && alvo > 0 && t - chegouEm < 1.6 ? alvo : un.value + (alvo - un.value) * Math.min(1, dt * 2.2); if (m.userData.mo) m.userData.mo.userData.m.opacity = cl(un.value); if (m.userData.fundo) m.userData.fundo.material.opacity = 0.62 * cl(un.value * 1.4); }
  }

  /* ---------- o índice, o botão de ler e a coluna de texto ---------- */
  const indice = document.getElementById("indice"), lerBtn = document.getElementById("ler"), texto = document.getElementById("texto");
  indice.innerHTML = `<span class="tit">O futuro</span><ol>${PARADAS.map((p, k) => `<li><button type="button" data-k="${k}" style="--cor:${p.cor}"><i>${String(k + 1).padStart(2, "0")}</i>${esc(p.nome)}</button></li>`).join("")}</ol>`;
  indice.querySelectorAll("[data-k]").forEach((el) => el.addEventListener("click", () => pelo(+el.dataset.k)));
  /* ---------- o mapa: a câmera sobe acima do cânion e mostra a cidade; um selo de néon em cada lugar ---------- */
  const mapaBtn = document.getElementById("mapa"), marcas = document.getElementById("marcas");
  marcas.innerHTML = PARADAS.map((P, k) => `<button type="button" class="marca" data-k="${k}" style="--cor:${P.cor}"><i>${esc(P.kj)}</i><span>${esc(P.nome)}</span></button>`).join("");
  marcas.querySelectorAll("[data-k]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); ir(+el.dataset.k); }));
  mapaBtn.addEventListener("click", (e) => { e.stopPropagation(); N3.mapa(); });
  const pm = new T.Vector3();
  function marcasMapa() { const ver = modo === "mapa" && !mov; document.body.classList.toggle("no-mapa", modo === "mapa" || (mov && mov.para.p.y > 100));
    marcas.querySelectorAll("[data-k]").forEach((el) => { const P = PARADAS[+el.dataset.k]; pm.copy(P.marca).project(camera);
      el.style.transform = `translate(${((pm.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-pm.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`; el.classList.toggle("on", ver && pm.z < 1); }); }
  function ui() { indice.querySelectorAll("[data-k]").forEach((el) => el.classList.toggle("on", +el.dataset.k === aqui));
    mapaBtn.querySelector("span").textContent = modo === "mapa" ? "Voltar" : "Mapa";
    const P = PARADAS[aqui]; lerBtn.classList.toggle("on", !!P && !!P.texto && modo === "parada" && !aberto);
    document.body.classList.toggle("chegando", modo === "chegada"); document.body.classList.toggle("creditos", !!P && P.id === "creditos" && modo === "parada"); }
  let aberto = null;
  function abrirTexto() { const P = PARADAS[aqui]; if (!P || !P.texto || modo !== "parada") return; aberto = P.texto;
    const corpo = (TX[P.texto] || []).map(([k, v]) => (k === "h" ? `<h3>${esc(v)}</h3>` : `<p>${esc(v)}</p>`)).join("");
    texto.style.setProperty("--cor", P.cor);
    texto.innerHTML = `<button class="x" type="button" aria-label="Fechar">×</button><div class="cab"><span>${String(aqui + 1).padStart(2, "0")} · ${esc(P.nome)}</span><h2>${esc(P.titulo)}</h2></div><div class="corpo">${corpo}</div>`;
    texto.querySelector(".x").onclick = fecharTexto; texto.classList.add("on"); texto.setAttribute("aria-hidden", "false"); ui(); setTimeout(() => texto.querySelector(".x").focus({ preventScroll: true }), 50); }
  function fecharTexto() { if (!aberto) return; aberto = null; texto.classList.remove("on"); texto.setAttribute("aria-hidden", "true"); ui(); }
  lerBtn.addEventListener("click", abrirTexto);
  addEventListener("keydown", (e) => { if (e.key === "Escape") { if (aberto) fecharTexto(); return; }
    if (aberto) return; const n = PARADAS.length;
    if (e.key === "m" || e.key === "M") { N3.mapa(); return; }
    if (modo !== "parada" && modo !== "mapa") return; const base = modo === "mapa" ? ultimo : aqui;
    if (e.key === "Enter" && PARADAS[aqui] && PARADAS[aqui].texto && modo === "parada") { e.preventDefault(); abrirTexto(); }
    else if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) pelo(Math.min(n - 1, base + 1)); else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key) && base > 0) pelo(base - 1); });
  const rc = new T.Raycaster(), pt = new T.Vector2(); let down = null;
  canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener("pointerup", (e) => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 10 || modo !== "parada") return; pt.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); rc.setFromCamera(pt, camera);
    for (const [k, P] of PARADAS.entries()) if ((P.placas || []).some((m) => rc.intersectObject(m).length)) { if (k === aqui) abrirTexto(); else ir(k); return; } });

  /* ---------- os créditos, como num jogo: olhando para o céu, os nomes sobem; no fim, a logo e o nome ---------- */
  const BLOCOS = [
    { t: "Família", itens: [["Avós", "Mary Land Rateke", "Fernando Rateke"], ["Tias", "Fernanda Rateke", "Caroline Rateke"], ["Tios", "Levi Galvão", "Daphne Binder"], ["Pais", "Meu pai e minha mãe"], ["Irmãs", "Yasmim De Jesus", "Raquel Rateke"]] },
    { t: "Professores", itens: [["Linguagens", "Natali da Silva Rego"], ["Matemática e orientação da Iniciação Científica", "Wagner de Sousa Santos"], ["e todos os professores do", "Colégio SESI de Florianópolis"]] },
    { t: "Equipe do AcousticBuild", itens: [["", "Maria Eduarda Tessari", "Julia Veríssimo", "Sara Rotenski Pereira"]] },
    { t: "Iniciação Científica em Matemática", itens: [["", "Ana Maria Clara Alves Bittencourt", "Naiara Alicia Broering Rech Farrell", "Lucas Ferrari", "Maria Eduarda dos Santos Bernardo", "Larissa Miranda Medeiros", "Vitor Cunha de Souza"]] },
    { t: "Amigos", itens: [["", "Cauã Canova", "Ana Maria Clara Alves Bittencourt", "Luana Lupi Vergara"]] },
    { t: "Arte do jogo Nós", itens: [["", "Luana Lupi Vergara"]] },
    { t: "Modelos, texturas e imagens", itens: [["Ato 1, o Japão", "Poly Haven (CC0)"], ["Ato 2, a feira", "“Warehouse”, de Nicholas-3D (CC BY)", "estandes de fasih.lisan (CC BY)", "logos SESI e SENAI: Wikimedia Commons (CC BY-SA)"], ["Ato 3, a cidade", "prédios de 99.Miles (CC BY)", "“Cyber Vehicle”, de Alt (CC BY)", "letreiros de YD Visual (CC BY)", "inspirado no Cyber City Orion, de Adrian Red"], ["", "Modelos da Sketchfab, sob licença Creative Commons Atribuição 4.0"]] },
  ];
  const cred = document.getElementById("cred");
  cred.innerHTML = `<div class="faixa"></div><div class="rolo"><div class="abre"></div>${BLOCOS.map((b) => `<section><h3>${esc(b.t)}</h3>${b.itens.map(([papel, ...nomes]) => `<div class="it">${papel ? `<small>${esc(papel)}</small>` : ""}${nomes.map((n) => `<span${n.length > 40 ? ' class="mini"' : ""}>${esc(n)}</span>`).join("")}</div>`).join("")}</section>`).join("")}<div style="height:40vh"></div></div>
    <div class="fim" role="status"><div class="marca"><img src="/rateke-icone.svg" alt="">Fernando Rateke Neto</div><small>Portfólio · 3º ano · Colégio SESI</small><a href="/">Voltar ao começo</a></div>
    <button class="pular" type="button">Pular</button>`;
  const rolo = cred.querySelector(".rolo"), fimC = cred.querySelector(".fim");
  let credT = null; const DUR_C = Q.has("rapido") ? 6 : 36;
  function comecarCreditos() { cred.classList.add("on"); cred.classList.remove("acabou"); fimC.classList.remove("on"); cred.querySelector(".faixa").style.opacity = 1; credT = performance.now(); }
  function pararCreditos() { credT = null; cred.classList.remove("on"); fimC.classList.remove("on"); }
  function acabarCreditos() { credT = -1; cred.classList.add("acabou"); fimC.classList.add("on"); rolo.style.transform = `translate(-50%, ${-rolo.offsetHeight}px)`; cred.querySelector(".faixa").style.opacity = 0.4; }
  cred.querySelector(".pular").addEventListener("click", acabarCreditos);
  function rolarCreditos() { if (credT == null || credT < 0) return; const u = (performance.now() - credT) / 1000 / DUR_C; rolo.style.transform = `translate(-50%, ${(-u * (rolo.offsetHeight - innerHeight * 0.3)).toFixed(1)}px)`; if (u >= 1) acabarCreditos(); }

  /* ---------- o controle pelo celular ---------- */
  function estado() { const P = PARADAS[aqui]; const ac = PARADAS.map((p, k) => ({ id: "ir:" + k, t: p.nome, sub: k === aqui ? "você está aqui" : "pelo mapa" }));
    ac.push({ id: "mapa", t: modo === "mapa" ? "Fechar o mapa" : "Abrir o mapa", sub: "ver a cidade de cima" });
    if (P && P.texto && !aberto) ac.unshift({ id: "ler", t: "Ler o texto", sub: P.nome });
    if (P && P.id === "creditos" && credT != null && credT >= 0) ac.unshift({ id: "pular", t: "Pular para o fim", sub: "créditos" });
    return { id: P ? P.id : modo === "mapa" ? "mapa" : "neon", title: P ? P.nome : modo === "mapa" ? "O mapa" : "A cidade do futuro", sub: "Ato 3", g: "O futuro", panel: !!aberto, acoes: modo === "parada" || modo === "mapa" ? ac : [] }; }
  function fazer(id) { if (querSom) somOn(); const [k, a] = id.split(":"); if (k === "ir") pelo(+a); else if (k === "mapa") N3.mapa(); else if (k === "ler") abrirTexto(); else if (k === "pular") acabarCreditos(); }
  N3.fazer = fazer; N3.estado = estado; N3.abrirTexto = abrirTexto;

  /* ---------- a chegada é direta: a câmera do Pavilhão entrou na TV, que mostrava esta mesma cena (entrada.webp, uma
     foto desta cena no enquadramento da primeira parada). A página abre nessa foto e a cena ao vivo assume por baixo. ---------- */
  const entrada = document.getElementById("entrada");
  /* ---------- a música do futuro: começa assim que o navegador deixar (ou no primeiro toque), sobe devagar ---------- */
  const somBtn = document.getElementById("som"); let musica = null, querSom = true, fadeT = 0;
  try { querSom = localStorage.getItem("cidade-som") !== "0"; } catch (e) { /* sem storage */ }
  const marcaSom = () => { const on = !!(musica && !musica.paused); somBtn.setAttribute("aria-pressed", String(on)); somBtn.title = on ? "Desligar a música" : "Ligar a música"; };
  const fade = (v, ms, fim) => { clearInterval(fadeT); const v0 = musica.volume, t0 = performance.now(); fadeT = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); musica.volume = v0 + (v - v0) * k; if (k >= 1) { clearInterval(fadeT); if (fim) fim(); } }, 50); };
  function somOn() { if (!musica) { musica = new Audio("/neon/audio/futuro.mp3"); musica.loop = true; musica.volume = 0; musica.addEventListener("play", marcaSom); musica.addEventListener("pause", marcaSom); }
    if (musica.paused) musica.play().then(() => fade(0.55, 3500)).catch(() => {}); }
  somBtn.addEventListener("click", (e) => { e.stopPropagation(); querSom = !(musica && !musica.paused); try { localStorage.setItem("cidade-som", querSom ? "1" : "0"); } catch (e2) { /* sem storage */ } if (querSom) somOn(); else if (musica) fade(0, 700, () => musica.pause()); });
  const primeiro = () => { removeEventListener("pointerdown", primeiro); removeEventListener("keydown", primeiro); if (querSom) somOn(); };
  addEventListener("pointerdown", primeiro); addEventListener("keydown", primeiro);
  if (querSom && !Q.has("limpo")) somOn();
  N3.musica = () => { querSom = true; somOn(); };
  if (Q.has("limpo")) document.body.classList.add("limpo");
  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    rtR.setSize(Math.round((w * PR) / 2), Math.round((h * PR) / 2)); tamBrilho(Math.round(w * PR), Math.round(h * PR)); }
  addEventListener("resize", resize);
  const clock = new T.Clock(); let pronto = false, last = 0;
  const folga = () => new Promise((r) => setTimeout(r, 0));
  (async () => {
    if (!Q.has("semBrilho")) montarBrilho(); resize();
    await montar();
    // texturas aos poucos e shaders em paralelo, sem travar
    const tx = new Set(); scene.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k in m) { const v = m[k]; if (v && v.isTexture && v.image) tx.add(v); } });
    let n = 0; for (const t of tx) { try { renderer.initTexture(t); } catch (e) { /* segue */ } if (++n % 3 === 0) await folga(); }
    aplicar(); try { renderer.compile(scene, camera); } catch (e) { /* segue */ }
    const gl = renderer.getContext(), ext = gl.getExtension("KHR_parallel_shader_compile");
    if (ext) { const t1 = performance.now(); while (performance.now() - t1 < 15000 && renderer.info.programs.some((p) => !gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR))) await new Promise((r) => setTimeout(r, 40)); }
    desenhar();
    pronto = true; window.neonPronto = true; last = clock.getElapsedTime();
    const k0 = Q.has("parada") ? cl(+Q.get("parada") || 0, 0, PARADAS.length - 1) : -1;
    // já no enquadramento da foto: a foto some devagar e a cidade, viva, fica no lugar
    { const p = pose(k0); cam.p.copy(p.p); cam.yaw = p.yaw; cam.pitch = p.pitch; cam.fov = p.fov; aqui = k0; modo = "parada"; aplicar(); ui(); if (PARADAS[k0] && PARADAS[k0].id === "creditos") comecarCreditos(); }
    requestAnimationFrame(() => requestAnimationFrame(() => entrada && entrada.classList.add("fim")));
    if (window.Ponte) Ponte.iniciar({ estado, fazer, fechar: fecharTexto, rolar: (dy) => { const c = texto.querySelector(".corpo"); if (c) c.scrollBy(0, dy); } });
  })();
  // resolução automática: se a média de dois segundos passar de 30 ms por quadro, desenha com menos pixels
  let soma = 0, nq = 0, ajustes = 0;
  function frame() { const t = clock.getElapsedTime(), dt = Math.min(0.1, t - last); last = t;
    if (pronto) { tick(t, dt); rolarCreditos(); desenhar(); soma += dt; nq++;
      if (soma > 2) { const med = soma / nq; soma = 0; nq = 0; if (med > 0.03 && ajustes < 3 && !Q.has("filme")) { ajustes++; PR = Math.max(0.5, PR * 0.8); renderer.setPixelRatio(PR); resize(); } } }
    requestAnimationFrame(frame); }
  frame();
})();

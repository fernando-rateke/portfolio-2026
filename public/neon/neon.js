/* Ato 3: o futuro. Uma cidade do futuro, à noite, com chuva, no nível do "Cyber City Orion" (Adrian Red), que o
   Fernando escolheu como referência: uma passarela suspensa num cânion de arranha-céus, névoa roxa, janelas que são
   pontinhos de luz, faixas de néon, colunas de telões nas fachadas, um anel holográfico com texto girando, trânsito no
   ar, luzes vermelhas piscando nos topos, chuva, piso de grade molhado (reflexo de verdade) e brilho do néon.
   Modelos prontos (Sketchfab, CC BY): "Low Poly Night City Building Skyline" e "Asian Themed Low Poly Night City
   Buildings" (99.Miles), "Japanese neon sign set" (YD Visual). O resto é feito aqui.
   Três paradas, todas ligadas por um elevador de vidro na fachada de uma torre: o futuro (o terraço no alto da torre,
   com a cidade lá embaixo e letreiros que acendem com as palavras do futuro), os agradecimentos (um quarto aconchegante
   no meio da torre; da janela, um show de drones escreve OBRIGADO) e os créditos, que passam enquanto a câmera anda pelo
   beco da cidade velha até a casa do fim. Sem mapa: de um lugar ao próximo, a câmera vai de elevador. */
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
  const NEVOA = new T.Color("#2b1747"); // noite roxa: o néon da cidade tingindo a neblina
  scene.fog = new T.FogExp2(NEVOA, 0.0058);

  /* ---------- o céu: azul de chuva, mais claro no horizonte (a luz da cidade batendo nas nuvens) ---------- */
  const ceu = new T.Mesh(new T.SphereGeometry(800, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { uT: U.uT },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `uniform float uT; varying vec3 vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0., a = .5; for (int k = 0; k < 5; k++) { s += a * n(p); p *= 2.03; a *= .5; } return s; }
      void main(){ vec3 d = normalize(vD); float e = max(d.y, 0.);
        vec3 c = mix(vec3(.55, .14, .42), vec3(.16, .06, .3), smoothstep(0., .22, e)); c = mix(c, vec3(.03, .02, .09), smoothstep(.2, .85, e));
        c += vec3(.9, .35, .1) * exp(-e * 14.) * .35; // o laranja da cidade colado no horizonte
        vec2 p = d.xz / (d.y + .2) * 1.2 + vec2(uT * .01, uT * .003); float nv = fbm(p);
        c += mix(vec3(.6, .12, .45), vec3(.15, .5, .7), smoothstep(.3, .7, fbm(p * .5 + 9.))) * smoothstep(.42, .85, nv) * (1. - smoothstep(.05, .7, e)) * .55;
        c = mix(c, vec3(.38, .1, .32), smoothstep(.02, -.1, d.y));
        gl_FragColor = vec4(c, 1.); }` }));
  ceu.frustumCulled = false; ceu.renderOrder = -10; scene.add(ceu);

  /* ---------- luz: pouca luz geral; quem ilumina são os telões, os anéis e as faixas de néon ---------- */
  scene.add(new T.HemisphereLight("#a07cff", "#1a0820", 0.5));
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
      void main(){ vec3 c = vec3(.012, .012, .026);
        if (abs(vN.y) < .5) { vec2 f = vec2((abs(vN.x) > .5 ? vL.z * vS.z : vL.x * vS.x), vL.y * vS.y);
          // painéis da fachada
          vec2 pa = fract(f / vec2(3.2, 3.6)); c += vec3(.01, .01, .02) * step(.06, pa.x) * step(.06, pa.y);
          // as janelas: pontinhos de luz âmbar, ciano, magenta e branca; algumas piscam devagar
          float sd = floor(vC.w * 997. + .5);
          vec2 cel = floor(f / vec2(1.1, 1.5)), g = fract(f / vec2(1.1, 1.5)); float jan = step(.36, g.x) * step(g.x, .64) * step(.4, g.y) * step(g.y, .6);
          float k = h(cel + sd), acesa = step(.7 - vC.w * .12, k) * (.75 + .25 * step(.15, fract(uT * .05 + h(cel * 1.7 + sd) * 8.)));
          float q = h(cel * 1.3 + 7. + sd); vec3 cj = q < .4 ? vec3(1., .6, .28) : q < .62 ? vec3(.35, .9, 1.) : q < .8 ? vec3(1., .35, .85) : vec3(1., .95, .9);
          c += jan * acesa * cj * 1.5;
          // faixas horizontais de néon em muitos prédios, com uma luz que corre por elas
          float faixa = step(.955, fract(f.y / 4.8)) * step(.32, vC.w) * step(.06, fract(f.x / 3.2)) * step(fract(f.x / 3.2), .94);
          float corre = .55 + .45 * smoothstep(.6, 1., sin(f.x * .35 - uT * 2.2 + vC.w * 30.));
          c += vC.rgb * faixa * 2.2 * corre;
          // faixas verticais acesas em alguns prédios, como letreiros
          c += vC.rgb * step(.86, vC.w) * step(.97, fract(f.x / 5.5)) * step(4., f.y) * 1.8;
          // quinas acesas
          float borda = abs(vN.x) > .5 ? (.5 - abs(vL.z)) * vS.z : (.5 - abs(vL.x)) * vS.x; float qn = 1. - smoothstep(.05, .25, borda); c += vC.rgb * qn * 1.4 * step(.45, vC.w); }
        else c = vec3(.03, .04, .05);
        gl_FragColor = vec4(c, 1.);
        #include <fog_fragment>
      }` });
  const CORES_T = ["#ff2fb4", "#36e2ff", "#ff7a1a", "#b04dff", "#ff3b6b", "#3dffb0", "#ffd24a"];
  function torres(lista) {
    const geo = new T.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    torreMat.uniforms.uT = U.uT; const im = new T.InstancedMesh(geo, torreMat, lista.length), M4 = new T.Matrix4(), cor = new Float32Array(lista.length * 4), c = new T.Color();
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
  function montarTransito() { const N = 320, geo = new T.BoxGeometry(1.6, 0.5, 3.4);
    const m = new T.ShaderMaterial({ fog: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uT: U.uT }]),
      vertexShader: `attribute vec4 via; uniform float uT; varying vec3 vL;
        #include <fog_pars_vertex>
        void main(){ vL = position; float L = 520.; float z = mod(via.z + uT * via.w, L) - L * .55; vec3 p = position; if (via.w < 0.) p.z = -p.z;
          vec4 mvPosition = viewMatrix * vec4(p + vec3(via.x, via.y, z), 1.); gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `varying vec3 vL;
        #include <fog_pars_fragment>
        void main(){ vec3 c = vec3(.04, .03, .07); if (abs(vL.y) < .06 && abs(vL.x) > .7) c = vec3(.4, .2, .9); if (vL.z < -1.6) c = vec3(3., 2.8, 2.4); if (vL.z > 1.6) c = vec3(3.2, .55, .12);
          gl_FragColor = vec4(c, 1.);
          #include <fog_fragment>
        }` });
    const via = new Float32Array(N * 4);
    const XS = [-15, -11, 16, 12, -6, 6, 0, -9, 9, -16, 17, -3, 3, -6, 7], YS = [14, 28, 18, 34, 40, 22, 46, 17, 12, 21, 14, 26, 30, 38, 44]; // dentro do cânion, sem entrar nos prédios nem passar na frente do quarto
    for (let i = 0; i < N; i++) { const faixa = i % XS.length; const x = XS[faixa] + (rnd() - 0.5) * 3, y = YS[faixa] + (rnd() - 0.5) * 4; via.set([x, y, rnd() * 520, (faixa % 2 ? 1 : -1) * (16 + rnd() * 14)], i * 4); }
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
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, uniforms: { uT: U.uT, uC: { value: new T.Vector3() }, uA0: { value: V3(1e5, 1e5, 1e5) }, uA1: { value: V3(1e5, 1e5, 1e5) }, uB0: { value: V3(1e5, 1e5, 1e5) }, uB1: { value: V3(1e5, 1e5, 1e5) } },
      vertexShader: `attribute vec4 sem; uniform float uT; uniform vec3 uC, uA0, uA1, uB0, uB1; varying float vA; void main(){ vec3 p = position + vec3(uC.x, 0., uC.z); float y = mod(sem.x - uT * sem.y, 30.) - 12. + uC.y; p.y = y + sem.z; p.x += sem.z * .1;
        vec4 mv = modelViewMatrix * vec4(p, 1.); vA = (sem.z > 0. ? .12 : 1.) * smoothstep(.4, 2., -mv.z) * (1. - smoothstep(10., 22., -mv.z)); if (all(greaterThan(p, uA0)) && all(lessThan(p, uA1))) vA = 0.; if (all(greaterThan(p, uB0)) && all(lessThan(p, uB1))) vA = 0.; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(vec3(.7, .85, 1.) * vA * .5, 1.); }` });
    chuva = new T.LineSegments(g, m); chuva.frustumCulled = false; scene.add(chuva); chuva.userData.m = m; }

  /* ---------- a torre: o segundo prédio à esquerda do cânion, mais alto que os vizinhos. No alto, o terraço (o futuro):
     a cidade inteira lá embaixo e letreiros que acendem, um por um, com as palavras do futuro. Pela fachada, um elevador
     de vidro, ligado à passarela por uma ponte. No meio da fachada, o quarto (os agradecimentos): aconchegante, com uma
     janela para o céu, onde um show de drones escreve OBRIGADO. Lá embaixo, uma calçada leva ao beco dos créditos. ---------- */
  const TORRE = { i: -1, e: null };
  let cabine = null, cabY = 0, cabPortas = 0, quartoPorta = 0, showDr = null, showT0 = null; const portasCab = [], portasQ = [];
  function definirTorre(e, i) { const [x, z, w, d] = e, XF = x + w / 2, ZE = z - d / 2 + 1.95, A = e[5], RY = 62;
    Object.assign(TORRE, { i, e, x, z, w, d, XF, ZE, A, RY, CX: XF + 0.95, Rz0: ZE - 1.0, Rz1: ZE + 5.6, janZ: ZE + 3.2 });
    Object.assign(PARADAS[0], { p: V3(XF - 0.9, A + 1.72, ZE - 1.15), yaw: -0.62, pitch: -0.24, fov: 64 }); // no canto do terraço (o elevador fica atrás), olhando o cânion lá embaixo
    Object.assign(PARADAS[1], { p: V3(XF - 2.5, RY + 1.62, ZE + 3.2), yaw: -Math.PI / 2, pitch: 0.2, fov: 62 }); } // no meio do quarto, a janela emoldurando o céu
  // onde o elevador fica parado em cada lugar: na ponte (chegada), no terraço, no quarto e lá embaixo (créditos)
  const nivel = (k) => (k === 0 ? TORRE.A : k === 1 ? TORRE.RY : k === 2 ? BECO.y : 0);
  // a torre é feita em pedaços (para o quarto caber dentro dela); as janelas usam a posição no mundo, então continuam de um pedaço ao outro
  const torreMatW = new T.ShaderMaterial({ fog: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uT: { value: 0 } }]),
    vertexShader: torreMat.vertexShader.replace("vL = position;", "vL = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;").replace("vS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));", "vS = vec3(1.);"),
    fragmentShader: torreMat.fragmentShader });
  function pecasTorre() { const T0 = TORRE, [x, z, w, d, base] = T0.e, x0 = x - w / 2, x1 = T0.XF, z0 = z - d / 2, z1 = z + d / 2, fx = x1 - 6.2, RY = T0.RY, RT = RY + 3.3;
    const P = [[x0, fx, base, T0.A, z0, z1], [fx, x1, base, RY - 0.2, z0, z1], [fx, x1, RT, T0.A, z0, z1], [fx, x1, RY - 0.2, RT, z0, T0.Rz0], [fx, x1, RY - 0.2, RT, T0.Rz1, z1]];
    torreMatW.uniforms.uT = U.uT; const geo = new T.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    const im = new T.InstancedMesh(geo, torreMatW, P.length), M4 = new T.Matrix4(), cor = new Float32Array(P.length * 4), c = new T.Color("#36e2ff");
    P.forEach(([a0, a1, y0, y1, b0, b1], k) => { M4.makeScale(a1 - a0, y1 - y0, b1 - b0).setPosition((a0 + a1) / 2, y0, (b0 + b1) / 2); im.setMatrixAt(k, M4); cor.set([c.r, c.g, c.b, 0.3], k * 4); });
    geo.setAttribute("cor", new T.InstancedBufferAttribute(cor, 4)); im.frustumCulled = false; scene.add(im); }
  const caixaEm = (g) => (w, h, dd, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, dd), m); o.position.set(x, y, z); g.add(o); return o; };

  /* o terraço: piso molhado, mureta com néon, caixa d'água, ar-condicionado, saída da escada, antena, banco, vasos e um
     varal de lâmpadas; à volta, os letreiros do futuro no alto dos prédios, apagados até a câmera chegar */
  function montarTerraco(lista, palUsados) { const T0 = TORRE, [x, z, w, d] = T0.e, A = T0.A, x0 = x - w / 2, x1 = T0.XF, z0 = z - d / 2, z1 = z + d / 2, ZE = T0.ZE;
    const cx = caixaEm(scene), mur = new T.MeshStandardMaterial({ color: "#14151b", roughness: 0.9 }), aco = new T.MeshStandardMaterial({ color: "#2a323c", roughness: 0.45, metalness: 0.7 });
    const neonR = new T.MeshBasicMaterial({ color: new T.Color("#ff4f9a").multiplyScalar(1.15) }), quente = new T.MeshBasicMaterial({ color: new T.Color(2.4, 1.6, 0.8) });
    cx(w - 0.5, 0.06, d - 0.5, new T.MeshStandardMaterial({ color: "#16181e", roughness: 0.28, metalness: 0.45 }), x, A + 0.03, z);
    const segs = [[x, z0 + 0.125, w, 0.25], [x, z1 - 0.125, w, 0.25], [x0 + 0.125, z, 0.25, d - 0.5], [x1 - 0.125, (z0 + 0.25 + ZE - 1.0) / 2, 0.25, ZE - 1.0 - z0 - 0.25], [x1 - 0.125, (ZE + 1.0 + z1 - 0.25) / 2, 0.25, z1 - 0.25 - ZE - 1.0]];
    segs.forEach(([sx, sz, sw, sd], k) => { cx(sw, 1.0, sd, mur, sx, A + 0.5, sz); if (k === 1 || k === 2) cx(sw < 1 ? 0.05 : sw, 0.04, sd < 1 ? 0.05 : sd, neonR, sx, A + 1.02, sz); }); // o fio de néon só nas muretas do fundo (perto da câmera ele ofuscaria)
    // a caixa d'água sobre quatro pés
    { const tq = new T.Mesh(new T.CylinderGeometry(1.25, 1.25, 2.4, 24), aco); tq.position.set(x0 + 2.6, A + 2.2, z1 - 2.6); scene.add(tq);
      for (const [a, b] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) cx(0.12, 1.0, 0.12, aco, x0 + 2.6 + a, A + 0.5, z1 - 2.6 + b); }
    // ar-condicionado
    for (const k of [0, 1]) { cx(1.2, 0.9, 1.0, mur, x0 + 5.2 + k * 1.6, A + 0.45, z1 - 1.3); const v = new T.Mesh(new T.CylinderGeometry(0.38, 0.38, 0.04, 20), aco); v.position.set(x0 + 5.2 + k * 1.6, A + 0.92, z1 - 1.3); scene.add(v); }
    // a saída da escada, com a porta acesa
    cx(2.6, 2.8, 2.4, mur, x0 + 3.0, A + 1.4, z0 + 2.2);
    { const p = new T.Mesh(new T.PlaneGeometry(0.9, 2.0), new T.MeshBasicMaterial({ color: new T.Color(1.6, 1.15, 0.7) })); p.rotation.y = Math.PI / 2; p.position.set(x0 + 4.31, A + 1.0, z0 + 2.2); scene.add(p);
      cx(0.18, 0.1, 0.18, quente, x0 + 4.4, A + 2.25, z0 + 2.2); }
    // a antena (a luz vermelha do alto entra nas luzes de aviso)
    { const m = new T.Mesh(new T.CylinderGeometry(0.06, 0.1, 10, 8), aco); m.position.set(x0 + 1.2, A + 5, z0 + 1.2); scene.add(m); }
    // banco e vasos
    cx(1.6, 0.08, 0.5, new T.MeshStandardMaterial({ color: "#5a3a26", roughness: 0.7 }), x1 - 3.6, A + 0.45, z1 - 3.0); for (const s of [-0.65, 0.65]) cx(0.08, 0.42, 0.42, aco, x1 - 3.6 + s, A + 0.21, z1 - 3.0);
    for (const vz of [z1 - 1.0, z1 - 4.4]) { cx(0.7, 0.6, 0.7, mur, x1 - 1.0, A + 0.3, vz); const f = new T.Mesh(new T.SphereGeometry(0.42, 10, 8), new T.MeshStandardMaterial({ color: "#2f6b3f", roughness: 0.9 })); f.scale.set(1, 1.3, 1); f.position.set(x1 - 1.0, A + 1.05, vz); scene.add(f); }
    // o varal de lâmpadas, atravessando o terraço na frente da câmera
    { const zv = z1 - 3.0, xa = x0 + 1.0, xb = x1 - 0.9, ya = A + 2.9; // atrás de quem olha o cânion
      for (const xp of [xa, xb]) cx(0.08, 2.9, 0.08, aco, xp, A + 1.45, zv);
      const n = 16; for (let i = 0; i <= n; i++) { const u = i / n, xx = xa + (xb - xa) * u, yy = ya - Math.sin(u * Math.PI) * 0.55; const b = new T.Mesh(new T.SphereGeometry(0.07, 8, 6), quente); b.position.set(xx, yy - 0.08, zv); scene.add(b);
        if (i < n) { const u2 = (i + 1) / n, x2 = xa + (xb - xa) * u2, y2 = ya - Math.sin(u2 * Math.PI) * 0.55, fio = new T.Mesh(new T.BoxGeometry(Math.hypot(x2 - xx, y2 - yy), 0.012, 0.012), aco); fio.position.set((xx + x2) / 2, (yy + y2) / 2, zv); fio.rotation.z = Math.atan2(y2 - yy, x2 - xx); scene.add(fio); } } }
    { const l = new T.PointLight("#ffb37a", 0.9, 14, 1.6); l.position.set(x1 - 4, A + 3, z1 - 4); scene.add(l); }

    // os letreiros do futuro: no alto dos prédios que a câmera vê do terraço, da esquerda para a direita, na ordem da fala
    const PAL = [["2027", "preparação", "#46e8ff"], ["ESTADOS UNIDOS", "universidade", "#ff4f9a"], ["INOVAÇÃO", "", "#ffe14a"], ["TECNOLOGIA", "programação", "#3dffb0"], ["JOGOS", "a carreira", "#b06cff"]];
    const C = PARADAS[0].p, yaw = PARADAS[0].yaw, fw = V3(-Math.sin(yaw), 0, -Math.cos(yaw)), rt = V3(Math.cos(yaw), 0, -Math.sin(yaw));
    // os cinco flutuam como hologramas, em arco na frente do terraço, alternando a altura (nenhum encosta no outro nem num prédio)
    const dentro = (x, y, z, r) => lista.some(([bx, bz, bw, bd, bb, ba]) => Math.hypot(Math.max(0, Math.abs(x - bx) - bw / 2), Math.max(0, Math.abs(z - bz) - bd / 2)) < r && y < ba + 4);
    const escolha = [];
    [-0.52, -0.26, 0, 0.26, 0.52].forEach((sx, j) => { for (let k = 0; k < 12; k++) { const dist = 58 + k * 6, pos = C.clone().add(fw.clone().multiplyScalar(dist)).add(rt.clone().multiplyScalar(sx * dist)); pos.y = A - (j % 2 ? 10 : 4.5);
      if (!dentro(pos.x, pos.y, pos.z, 9) || k === 11) { escolha.push({ ar: pos, sx }); break; } } });
    const placas = [];
    escolha.forEach((o, j) => { const [t1, t2, cor] = PAL[j], bw = o.e ? o.e[2] : 20, larg = 13.5, alt = larg * 0.42;
      const bx = o.e ? o.e[0] : o.ar.x, bz = o.e ? o.e[1] : o.ar.z, y = o.e ? o.e[5] + 1.3 + alt / 2 : o.ar.y, ry = Math.atan2(C.x - bx, C.z - bz);
      const m = placa(t2 ? [[t1, 300, 800], [t2, 110, 500]] : [[t1, 300, 800]], cor, larg, alt, "8px", 0, 110); por(m, bx, y, bz, ry); fundoEscuro(m);
      if (o.e) { const viga = new T.Mesh(new T.BoxGeometry(larg, 0.25, 0.25), new T.MeshStandardMaterial({ color: "#1a1d24", metalness: 0.6, roughness: 0.5 })); viga.position.set(bx, o.e[5] + 1.15, bz); viga.rotation.y = ry; scene.add(viga); }
      else { const mo = moldura(larg + 0.2, alt + 0.2, cor); mo.position.set(bx, y, bz); mo.rotation.y = ry; mo.translateZ(-0.02); scene.add(mo); m.userData.mo = mo; }
      placas.push(m); });
    N3.letreirosFuturo = escolha.map((o) => (o.e ? "predio" : "ar"));
    PARADAS[0].placas = placas; }

  /* o elevador de vidro, os trilhos pela fachada, a ponte da passarela até ele e a calçada lá embaixo */
  function montarElevador() { const T0 = TORRE, CX = T0.CX, ZE = T0.ZE, XF = T0.XF, topo = T0.A + 3.4;
    const aco = new T.MeshStandardMaterial({ color: "#1e2630", roughness: 0.45, metalness: 0.75 }), neonE = new T.MeshBasicMaterial({ color: new T.Color("#46e8ff").multiplyScalar(2) });
    const cx = caixaEm(scene), alt = topo - BECO.y;
    for (const s of [-1, 1]) { cx(0.14, alt, 0.14, aco, XF + 0.07, BECO.y + alt / 2, ZE + s * 1.05); cx(0.03, alt, 0.03, neonE, XF + 0.16, BECO.y + alt / 2, ZE + s * 1.05); }
    cx(0.3, 0.3, 2.4, aco, XF + 0.15, topo, ZE);
    cabine = new T.Group(); cabine.position.set(CX, 0, ZE); scene.add(cabine); const cc = caixaEm(cabine);
    cc(1.7, 0.12, 1.9, aco, 0, -0.06, 0); cc(1.7, 0.12, 1.9, aco, 0, 2.66, 0);
    { const l = new T.Mesh(new T.PlaneGeometry(1.2, 1.4), new T.MeshBasicMaterial({ color: new T.Color(2.0, 2.2, 2.5) })); l.rotation.x = Math.PI / 2; l.position.y = 2.59; cabine.add(l); }
    for (const [px, pz] of [[-0.82, -0.92], [-0.82, 0.92], [0.82, -0.92], [0.82, 0.92]]) cc(0.06, 2.6, 0.06, aco, px, 1.3, pz);
    const vid = new T.MeshStandardMaterial({ color: "#a8d8ff", transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0.3, depthWrite: false, side: T.DoubleSide });
    for (const s of [-1, 1]) { const v = new T.Mesh(new T.PlaneGeometry(1.6, 2.54), vid); v.position.set(0, 1.3, s * 0.92); cabine.add(v); }
    // a frente: dois vidros fixos nas pontas e duas portas no meio, que correm por trás deles
    for (const s of [-1, 1]) { const v = new T.Mesh(new T.PlaneGeometry(0.42, 2.54), vid); v.rotation.y = Math.PI / 2; v.position.set(0.84, 1.3, s * 0.71); cabine.add(v);
      const pt = new T.Mesh(new T.PlaneGeometry(0.5, 2.54), vid); pt.rotation.y = Math.PI / 2; pt.position.set(0.8, 1.3, s * 0.25); cabine.add(pt); portasCab.push({ m: pt, s }); }
    for (const y of [0.01, 2.59]) for (const s of [-1, 1]) cc(1.62, 0.03, 0.03, neonE, 0, y, s * 0.9);
    // a ponte: da beira da passarela até a porta do elevador, com corrimão aceso
    { const xa = -4.2, xb = XF + 1.8, L = xa - xb; cx(L, 0.3, 2.2, aco, (xa + xb) / 2, -0.15, ZE);
      for (const s of [-1, 1]) { cx(L, 0.04, 0.04, neonE, (xa + xb) / 2, 0.03, ZE + s * 1.05); cx(L, 0.05, 0.05, neonE, (xa + xb) / 2, 1.05, ZE + s * 1.05);
        for (let px = xa - 0.6; px > xb + 0.3; px -= 2.2) cx(0.06, 1.05, 0.06, aco, px, 0.52, ZE + s * 1.05); } }
    // a calçada lá embaixo, entre o elevador e a entrada do beco
    { const px0 = XF + 1.8, px1 = -10.6, pz0 = -12.9, pz1 = ZE + 1.4;
      cx(px1 - px0, 0.4, pz1 - pz0, new T.MeshStandardMaterial({ color: "#2a2f3a", roughness: 0.35, metalness: 0.45 }), (px0 + px1) / 2, BECO.y - 0.2, (pz0 + pz1) / 2);
      const neonB = new T.MeshBasicMaterial({ color: new T.Color("#3dffb0").multiplyScalar(1.8) });
      cx(px1 - px0, 0.05, 0.05, neonB, (px0 + px1) / 2, BECO.y + 1.0, pz1 - 0.05); cx(0.05, 0.05, pz1 - pz0, neonB, px1 - 0.05, BECO.y + 1.0, (pz0 + pz1) / 2);
      for (let px = px0 + 1.5; px < px1; px += 2.2) cx(0.06, 1.0, 0.06, aco, px, BECO.y + 0.5, pz1 - 0.05);
      for (let pz = pz1 - 1.5; pz > pz0; pz -= 2.2) cx(0.06, 1.0, 0.06, aco, px1 - 0.05, BECO.y + 0.5, pz); } }

  /* o quarto: aconchegante, de madeira e luz morna; escrivaninha com o computador, pôsteres, estante, cama, tapete,
     luminária de papel, varal de luzinhas, uma planta e a janela grande para o céu */
  function montarQuarto() { const T0 = TORRE, XF = T0.XF, ZE = T0.ZE, RY = T0.RY, z0 = T0.Rz0, z1 = T0.Rz1, fx = XF - 6.2, ix0 = fx + 0.2, ix1 = XF - 0.2, iz0 = z0 + 0.2, iz1 = z1 - 0.2, H = 3.1;
    const g = new T.Group(); scene.add(g); const cx = caixaEm(g);
    const parede = new T.MeshStandardMaterial({ color: "#6e5a4c", roughness: 0.95 }), fora = new T.MeshStandardMaterial({ color: "#0b0c14", roughness: 0.6, metalness: 0.3 });
    const mad = tex(512, 512, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = `hsl(26, 36%, ${24 + (i % 3) * 4}%)`; c.fillRect(0, (i * h) / 8, w, h / 8); c.fillStyle = "rgba(0,0,0,.28)"; c.fillRect(0, (i * h) / 8, w, 3);
      for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(60,30,10,${rnd() * 0.16})`; c.fillRect(rnd() * w, (i * h) / 8 + rnd() * (h / 8), 40 + rnd() * 120, 2); } } });
    mad.wrapS = mad.wrapT = T.RepeatWrapping; mad.repeat.set(2, 2); const madeira = new T.MeshStandardMaterial({ map: mad, roughness: 0.7 }), moveis = new T.MeshStandardMaterial({ color: "#6b4a33", roughness: 0.75 });
    cx(XF - fx, 0.2, z1 - z0, madeira, (fx + XF) / 2, RY - 0.1, (z0 + z1) / 2);
    cx(XF - fx, 0.2, z1 - z0, new T.MeshStandardMaterial({ color: "#2b2329", roughness: 0.9 }), (fx + XF) / 2, RY + H + 0.1, (z0 + z1) / 2);
    cx(0.2, H, z1 - z0, parede, fx + 0.1, RY + H / 2, (z0 + z1) / 2);
    cx(ix1 - ix0, H, 0.2, parede, (ix0 + ix1) / 2, RY + H / 2, z0 + 0.1); cx(ix1 - ix0, H, 0.2, parede, (ix0 + ix1) / 2, RY + H / 2, z1 - 0.1);
    // a parede da fachada: por dentro, a cor do quarto; por fora, a da torre. Tem a porta do elevador e a janela
    const mf = [fora, parede, parede, parede, parede, parede], pf = (za, zb, ya, yb) => { const o = new T.Mesh(new T.BoxGeometry(0.2, yb - ya, zb - za), mf); o.position.set(XF - 0.1, (ya + yb) / 2, (za + zb) / 2); g.add(o); };
    pf(z0, ZE - 0.75, RY, RY + H); pf(ZE - 0.75, ZE + 0.75, RY + 2.4, RY + H); pf(ZE + 0.75, ZE + 1.35, RY, RY + H); pf(ZE + 1.35, ZE + 5.05, RY, RY + 0.75); pf(ZE + 1.35, ZE + 5.05, RY + 2.75, RY + H); pf(ZE + 5.05, z1, RY, RY + H);
    // a porta do elevador: duas folhas que correm para dentro da parede
    const metal = new T.MeshStandardMaterial({ color: "#3a4048", roughness: 0.35, metalness: 0.8 });
    for (const s of [-1, 1]) { const f = cx(0.04, 2.4, 0.75, metal, XF - 0.1, RY + 1.2, ZE + s * 0.375); portasQ.push({ m: f, s, z0: ZE + s * 0.375 }); }
    // a janela: moldura escura, vidro quase invisível e o peitoril de madeira
    const aro = new T.MeshStandardMaterial({ color: "#1c1a20", roughness: 0.5, metalness: 0.5 });
    cx(0.14, 0.06, 3.8, aro, XF - 0.2, RY + 2.75, ZE + 3.2); cx(0.14, 0.06, 3.8, aro, XF - 0.2, RY + 0.75, ZE + 3.2); cx(0.14, 2.0, 0.06, aro, XF - 0.2, RY + 1.75, ZE + 1.35); cx(0.14, 2.0, 0.06, aro, XF - 0.2, RY + 1.75, ZE + 5.05);
    { const v = new T.Mesh(new T.PlaneGeometry(3.7, 2.0), new T.MeshBasicMaterial({ color: "#9fc4ff", transparent: true, opacity: 0.04, depthWrite: false, side: T.DoubleSide })); v.rotation.y = Math.PI / 2; v.position.set(XF - 0.1, RY + 1.75, ZE + 3.2); g.add(v); }
    cx(0.34, 0.05, 3.8, moveis, ix1 - 0.17, RY + 0.73, ZE + 3.2);
    // escrivaninha, computador e cadeira (na parede do fundo)
    const dz = ZE + 1.2; cx(0.75, 0.05, 1.7, moveis, ix0 + 0.38, RY + 0.74, dz);
    for (const [a, b] of [[0.06, -0.8], [0.7, -0.8], [0.06, 0.8], [0.7, 0.8]]) cx(0.05, 0.72, 0.05, moveis, ix0 + a, RY + 0.36, dz + b);
    { const tela = tex(512, 300, (c, w, h) => { c.fillStyle = "#0a0f1e"; c.fillRect(0, 0, w, h); const cs = ["#46e8ff", "#ff4f9a", "#ffe14a", "#3dffb0", "#c8d2ff"];
        for (let i = 0; i < 16; i++) { const ind = (i % 5) * 14; c.fillStyle = cs[i % cs.length]; c.globalAlpha = 0.85; c.fillRect(20 + ind, 18 + i * 17, 60 + rnd() * 260, 7); } c.globalAlpha = 1; });
      const m = new T.Mesh(new T.PlaneGeometry(0.9, 0.52), new T.MeshBasicMaterial({ map: tela, color: new T.Color(1.4, 1.4, 1.4) })); m.rotation.y = Math.PI / 2; m.position.set(ix0 + 0.1, RY + 1.18, dz); g.add(m);
      cx(0.04, 0.56, 0.94, metal, ix0 + 0.07, RY + 1.18, dz); cx(0.05, 0.2, 0.05, metal, ix0 + 0.12, RY + 0.86, dz); cx(0.2, 0.02, 0.5, metal, ix0 + 0.5, RY + 0.775, dz); }
    cx(0.14, 0.06, 0.14, new T.MeshBasicMaterial({ color: new T.Color(2.4, 1.7, 0.9) }), ix0 + 0.25, RY + 1.08, dz + 0.7); cx(0.03, 0.3, 0.03, metal, ix0 + 0.25, RY + 0.91, dz + 0.7);
    cx(0.46, 0.06, 0.46, new T.MeshStandardMaterial({ color: "#2a2f3a", roughness: 0.8 }), ix0 + 1.05, RY + 0.48, dz); cx(0.06, 0.55, 0.46, new T.MeshStandardMaterial({ color: "#2a2f3a", roughness: 0.8 }), ix0 + 1.3, RY + 0.78, dz); cx(0.05, 0.45, 0.05, metal, ix0 + 1.05, RY + 0.22, dz);
    // pôsteres acima da escrivaninha
    const poster = (fn) => new T.MeshStandardMaterial({ map: tex(280, 400, fn), roughness: 0.8, emissive: new T.Color("#ffffff"), emissiveIntensity: 0.06 });
    { const p1 = new T.Mesh(new T.PlaneGeometry(0.62, 0.88), poster((c, w, h) => { c.fillStyle = "#14102a"; c.fillRect(0, 0, w, h); c.fillStyle = "#ff4f9a"; c.font = "800 150px 'Noto Sans JP', sans-serif"; c.textAlign = "center"; c.fillText("未来", w / 2, h * 0.55); c.font = "600 30px Archivo, sans-serif"; c.fillStyle = "#46e8ff"; c.fillText("FUTURO", w / 2, h * 0.85); }));
      p1.rotation.y = Math.PI / 2; p1.position.set(ix0 + 0.01, RY + 2.05, dz - 0.5); g.add(p1);
      const p2 = new T.Mesh(new T.PlaneGeometry(0.62, 0.88), poster((c, w, h) => { c.fillStyle = "#0e1a16"; c.fillRect(0, 0, w, h); c.fillStyle = "#3dffb0"; for (let i = 0; i < 9; i++) for (let k = 0; k < 6; k++) if ((i * 7 + k * 3) % 5 < 2) c.fillRect(40 + k * 34, 60 + i * 26, 28, 20); c.font = "800 40px Archivo, sans-serif"; c.textAlign = "center"; c.fillStyle = "#ffe14a"; c.fillText("GAME DEV", w / 2, h * 0.9); }));
      p2.rotation.y = Math.PI / 2; p2.position.set(ix0 + 0.01, RY + 2.05, dz + 0.5); g.add(p2); }
    // a estante com livros
    for (const y of [RY + 1.05, RY + 1.65]) { cx(0.3, 0.04, 1.3, moveis, ix0 + 0.15, y, ZE + 3.05);
      let zz = ZE + 2.45; const cs = ["#8a3b3b", "#2f4f7a", "#c9a24a", "#3b6b4f", "#6b4a7a", "#d8d0c0"]; while (zz < ZE + 3.62) { const bw = 0.05 + rnd() * 0.05, bh = 0.24 + rnd() * 0.14; cx(0.2, bh, bw, new T.MeshStandardMaterial({ color: cs[Math.floor(rnd() * cs.length)], roughness: 0.8 }), ix0 + 0.13, y + 0.02 + bh / 2, zz + bw / 2); zz += bw + 0.01; } }
    // a cama, com a cabeceira na parede do fundo
    { const bz = iz1 - 0.7; cx(2.0, 0.35, 1.4, moveis, ix0 + 1.0, RY + 0.175, bz); cx(1.96, 0.2, 1.36, new T.MeshStandardMaterial({ color: "#e8e2d8", roughness: 0.95 }), ix0 + 1.0, RY + 0.45, bz);
      cx(1.15, 0.07, 1.4, new T.MeshStandardMaterial({ color: "#34497f", roughness: 0.95 }), ix0 + 1.4, RY + 0.58, bz); cx(0.42, 0.12, 0.9, new T.MeshStandardMaterial({ color: "#f4efe6", roughness: 0.95 }), ix0 + 0.3, RY + 0.61, bz); }
    // o tapete
    { const t = tex(256, 160, (c, w, h) => { c.fillStyle = "#7a3b3b"; c.fillRect(0, 0, w, h); c.strokeStyle = "#e8c98a"; c.lineWidth = 6; c.strokeRect(14, 14, w - 28, h - 28); c.strokeStyle = "#2a4a6a"; c.lineWidth = 3; c.strokeRect(30, 30, w - 60, h - 60); });
      const r = new T.Mesh(new T.PlaneGeometry(2.4, 1.6), new T.MeshStandardMaterial({ map: t, roughness: 1 })); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 2; r.position.set((ix0 + ix1) / 2 - 0.3, RY + 0.006, ZE + 2.2); g.add(r); }
    // a luminária de papel no teto e o varal de luzinhas nas paredes
    { const lz = (iz0 + iz1) / 2, lx = (ix0 + ix1) / 2; const lp = new T.Mesh(new T.SphereGeometry(0.3, 16, 12), new T.MeshBasicMaterial({ color: new T.Color(1.7, 1.2, 0.75) })); lp.scale.y = 0.85; lp.position.set(lx, RY + 2.55, lz); g.add(lp); cx(0.01, 0.3, 0.01, metal, lx, RY + 2.95, lz);
      const l = new T.PointLight("#ffb06a", 1.0, 8, 1.6); l.position.set(lx, RY + 2.4, lz); g.add(l);
      const bulbo = new T.MeshBasicMaterial({ color: new T.Color(2.2, 1.5, 0.7) });
      for (let i = 0; i < 14; i++) { const zz = iz0 + 0.3 + ((iz1 - iz0 - 0.6) * i) / 13; const b = new T.Mesh(new T.SphereGeometry(0.035, 6, 5), bulbo); b.position.set(ix0 + 0.06, RY + 2.92 - Math.sin(((i % 4) / 4) * Math.PI) * 0.12, zz); g.add(b); }
      for (let i = 0; i < 10; i++) { const xx = ix0 + 0.4 + ((ix1 - ix0 - 0.8) * i) / 9; const b = new T.Mesh(new T.SphereGeometry(0.035, 6, 5), bulbo); b.position.set(xx, RY + 2.92 - Math.sin(((i % 4) / 4) * Math.PI) * 0.12, iz1 - 0.06); g.add(b); } }
    // a planta perto da janela
    { const vaso = new T.Mesh(new T.CylinderGeometry(0.22, 0.17, 0.42, 16), new T.MeshStandardMaterial({ color: "#b86a4a", roughness: 0.8 })); vaso.position.set(ix1 - 0.4, RY + 0.21, ZE + 5.0); g.add(vaso);
      const fo = new T.MeshStandardMaterial({ color: "#3a7a46", roughness: 0.85 }); for (let i = 0; i < 7; i++) { const f = new T.Mesh(new T.SphereGeometry(0.16, 8, 6), fo); const a = i * 0.9; f.scale.set(1, 1.6, 0.5); f.position.set(ix1 - 0.4 + Math.cos(a) * 0.12, RY + 0.62 + (i % 3) * 0.12, ZE + 5.0 + Math.sin(a) * 0.12); f.rotation.set(Math.cos(a) * 0.5, a, Math.sin(a) * 0.5); g.add(f); } } }

  /* o show de drones: centenas de luzinhas que sobem da cidade e escrevem OBRIGADO no céu, na frente da janela */
  function montarShow() { const T0 = TORRE, cv = document.createElement("canvas"); cv.width = 1000; cv.height = 240; const c = cv.getContext("2d");
    c.fillStyle = "#fff"; let tam = 205; c.font = `800 ${tam}px Archivo, sans-serif`; while (c.measureText("OBRIGADO").width > 930 && tam > 60) { tam -= 5; c.font = `800 ${tam}px Archivo, sans-serif`; } c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("OBRIGADO", 500, 128);
    const px = c.getImageData(0, 0, 1000, 240).data, pts = []; for (let y = 0; y < 240; y += 7) for (let x = 0; x < 1000; x += 7) if (px[(y * 1000 + x) * 4 + 3] > 140) pts.push([x / 1000, y / 240]);
    const N = pts.length, W = 24, H = W * 0.24, XS = 3, YS = T0.RY + 9.5, ZS = T0.janZ, alvo = new Float32Array(N * 3), ini = new Float32Array(N * 3), fs = new Float32Array(N * 2);
    pts.forEach(([u, v], i) => { alvo.set([XS + (rnd() - 0.5) * 0.3, YS + (0.5 - v) * H, ZS + (u - 0.5) * W], i * 3); ini.set([XS - 4 + rnd() * 14, T0.RY - 30 + rnd() * 14, ZS + (rnd() - 0.5) * 40], i * 3); fs.set([rnd(), rnd()], i * 2); });
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(alvo, 3)); g.setAttribute("ini", new T.BufferAttribute(ini, 3)); g.setAttribute("fs", new T.BufferAttribute(fs, 2));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, uniforms: { uT: U.uT, uS: { value: 0 } },
      vertexShader: `attribute vec3 ini; attribute vec2 fs; uniform float uT, uS; varying float vA; varying vec3 vC;
        void main(){ float k = clamp((uS - fs.x * .4) / .6, 0., 1.); k = k * k * (3. - 2. * k);
          vec3 p = mix(ini, position, k); float arco = sin(k * 3.1416); p.x += arco * (fs.y - .5) * 10.; p.y += arco * 3.;
          p += vec3(sin(uT * 1.7 + fs.x * 50.), sin(uT * 1.3 + fs.y * 40.), cos(uT * 1.1 + fs.x * 30.)) * (.04 + (1. - k) * .5);
          vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = (64. + 44. * k) / -mv.z;
          vA = smoothstep(0., .06, uS) * (.35 + .65 * k) * (.8 + .2 * sin(uT * 4. + fs.x * 70.));
          vC = fs.y < .1 ? vec3(1., .3, .62) : fs.y < .18 ? vec3(.3, .9, 1.) : vec3(1., .95, .86); }`,
      fragmentShader: `varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vC * vA * smoothstep(.5, .08, d) * 2.2, 1.); }` });
    showDr = new T.Points(g, m); showDr.frustumCulled = false; showDr.visible = false; scene.add(showDr); }

  /* ---------- as viagens: de um lugar ao próximo, a câmera anda, entra no elevador, sobe ou desce pela fachada e sai.
     Voltar ou pular lugares é um corte rápido (a tela escurece um instante). ---------- */
  const giro = (a, b) => b + Math.atan2(Math.sin(a - b), Math.cos(a - b)); // o ângulo a, levado para perto de b
  function viagem(k) { const T0 = TORRE, XF = T0.XF, ZE = T0.ZE, CX = T0.CX, A = T0.A, RY = T0.RY, PI = Math.PI;
    const K = [{ t: 0, p: cam.p.clone(), yaw: cam.yaw, pitch: cam.pitch, fov: cam.fov }], C = []; let tt = 0;
    const LV = +Q.get("lento") || 1; // ?lento=N só para os testes (o navegador de teste é lento)
    const vai = (dt, p, yaw, pitch = 0, op = {}) => { tt += dt * LV; K.push({ t: tt, p, yaw, pitch, fov: op.fov || 62, cab: !!op.cab }); };
    const sobe = (dt, y0, y1, yaw, pitch) => { C.push({ t0: tt + 0.25 * LV, t1: tt + (dt - 0.2) * LV, y0, y1 }); vai(dt, V3(CX, y1 + 1.65, ZE), yaw, pitch, { cab: true }); };
    const naCab = (y) => V3(CX, y + 1.65, ZE);
    if (k === 0) { // da chegada ao terraço: pela ponte até o elevador, que sobe pela fachada
      vai(1.3, V3(-2.6, 1.75, ZE), giro(PI / 2, cam.yaw), 0); const y0 = K[K.length - 1].yaw;
      vai(2.1, V3(XF + 2.7, 1.72, ZE), y0, 0); vai(0.8, naCab(0), y0, 0, { cab: true }); vai(0.8, naCab(0), y0 + PI, 0.02, { cab: true });
      sobe(4.6, 0, A, y0 + PI, -0.05); vai(0.8, naCab(A), y0 + 2 * PI, 0, { cab: true }); vai(1.0, V3(XF - 1.3, A + 1.72, ZE), y0 + 2 * PI, 0);
      const P = PARADAS[0]; vai(1.5, P.p.clone(), giro(P.yaw, y0 + 2 * PI), P.pitch); }
    else if (k === 1) { // do terraço ao quarto: volta ao elevador, desce, entra no quarto, olha em volta e vai à janela
      vai(1.3, V3(XF - 1.2, A + 1.72, ZE), giro(-PI / 2, cam.yaw), 0); const yA = K[K.length - 1].yaw;
      vai(1.0, naCab(A), yA, 0, { cab: true }); sobe(4.0, A, RY, yA, -0.04); vai(0.8, naCab(RY), yA - PI, 0, { cab: true });
      vai(1.3, V3(XF - 1.35, RY + 1.65, ZE), yA - PI, -0.02); vai(2.2, V3(XF - 2.0, RY + 1.65, ZE + 0.9), yA - PI / 2, 0.02);
      vai(1.4, V3(XF - 2.3, RY + 1.65, ZE + 2.2), yA - PI * 0.15, 0.08); const P = PARADAS[1]; vai(1.3, P.p.clone(), giro(P.yaw, yA), P.pitch); }
    else if (k === 2) { // do quarto ao beco: de volta ao elevador, desce até lá embaixo e vai pela calçada até a entrada do beco
      const y0 = cam.yaw; vai(1.1, V3(XF - 1.3, RY + 1.65, ZE + 0.2), giro(-PI * 0.38, y0), 0); vai(1.0, naCab(RY), giro(-PI / 2, y0), 0, { cab: true });
      sobe(4.8, RY, BECO.y, giro(-PI / 2, y0), -0.06); vai(1.3, V3(-15.2, BECO.y + 1.65, ZE - 0.6), giro(-PI / 2, y0) + 0.2, 0);
      vai(1.3, V3(-13, BECO.y + 1.65, -11.6), giro(0, y0), 0.02); const P = PARADAS[2]; vai(1.5, P.p.clone(), giro(P.yaw, y0), P.pitch); }
    if (PARADAS[aqui] && PARADAS[aqui].id === "creditos") pararCreditos();
    mov = { K, C, t: null, dur: tt, fim: () => chegar(k) }; modo = "andando"; ui(); }

  /* ---------- montar a cidade ---------- */
  // a chegada (na passarela, perto da ponte da torre) não mostra nada do conteúdo; cada lugar só se revela quando se chega nele
  const CHEGADA = { p: V3(0, 2.1, 9), yaw: 0, pitch: 0.06, fov: 62 };
  const PARADAS = [
    // o futuro e os agradecimentos ficam na torre: as posições são definidas quando ela é montada (definirTorre)
    { id: "futuro", nome: "O futuro", kj: "未来", cor: "#46e8ff", p: V3(0, 2.0, -26.5), yaw: 0, pitch: 0.1, fov: 64, texto: "futuro", titulo: "O futuro" },
    { id: "agradecimentos", nome: "Agradecimentos", kj: "感謝", cor: "#ff4f9a", p: V3(2.6, 2.2, -18), yaw: Math.PI / 2 - 0.05, pitch: 0.16, fov: 60, texto: "agradecimentos", titulo: "Agradecimentos" },
    // os créditos andam pelo beco: começam na entrada, os nomes sobem enquanto a câmera caminha entre as casas,
    // e acabam na casa do fim, com a porta correndo e a câmera entrando na sala acesa
    { id: "creditos", nome: "Créditos", kj: "終", cor: "#3dffb0", p: V3(-13, -22.3, -19), yaw: 0, pitch: 0.05, fov: 62, marca: V3(-13, -17, -58), anda: V3(0, -0.05, -74.6) },
  ];
  /* ---------- o beco: lá embaixo, sob a passarela, a cidade velha. Um corredor estreito entre casas de muitas janelas,
     com um riacho de esgoto no meio, letreiros, lanternas, cabos e vapor; no fim, uma casa com a porta acesa. É ela que
     leva ao final do portfólio: nos créditos a porta corre e a câmera entra na luz. Tudo com a própria semente, para não
     mexer no resto da cidade. ---------- */
  const BECO = { x: -13, y: -24, z0: -16, z1: -92, larg: 4 };
  let porta = null, koi = [], drone = null;
  function montarBeco() {
    const lerp = (a, b, t) => a + (b - a) * t;
    let s2 = 77; const r = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
    const { x: BX, y: BY, z0: Z0, z1: Z1, larg: BL } = BECO, xe = BX - BL / 2, xd = BX + BL / 2, comp = Z0 - Z1;
    const g = new T.Group(); g.name = "beco"; scene.add(g);
    // as casas: blocos empilhados dos dois lados, cada um com a sua cor desbotada, o seu tamanho de janela e a sua altura
    const casas = []; const CORES = ["#8fa89a", "#b9a98f", "#a38f96", "#8d97a6", "#a9a37f", "#9c8a7a", "#7f9aa0"];
    for (const lado of [-1, 1]) { let z = Z0 + 3; while (z > Z1 + 1.5) { const d = Math.min(3.6 + r() * 3.4, z - Z1 + 0.5), w = lado < 0 ? 6 : 5.2, x = lado < 0 ? xe - w / 2 : xd + w / 2;
        const topo = lado < 0 ? -9 + r() * 9.5 : -12 + r() * 9.4; casas.push([x, z - d / 2, w, d, BY - 12, Math.min(topo, lado < 0 ? 0.6 : -2.2), lado]); z -= d + (r() < 0.25 ? 0.5 : 0); } }
    // atrás da casa do fim, dos dois lados dela, o quarteirão continua (sem entrar na casa)
    casas.push([BX - 3.4 - 2.3, Z1 - 5.5, 4.6, 13, BY - 12, -5, -2], [BX + 3.4 + 1.9, Z1 - 5.5, 3.8, 13, BY - 12, -7, 2]);
    const facMat = new T.ShaderMaterial({ fog: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uT: { value: 0 }, uR: { value: [] } }]),
      vertexShader: `attribute vec4 cor; attribute vec2 jan; varying vec3 vW; varying vec3 vN; varying vec4 vC; varying vec2 vJ;
        #include <fog_pars_vertex>
        void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; vN = normal; vC = cor; vJ = jan;
          vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform float uT; uniform vec4 uR[10]; varying vec3 vW; varying vec3 vN; varying vec4 vC; varying vec2 vJ;
        #include <fog_pars_fragment>
        vec3 cor(float k){ return k < .5 ? vec3(1., .3, .6) : k < 1.5 ? vec3(.3, .9, 1.) : k < 2.5 ? vec3(1., .75, .35) : vec3(.3, 1., .6); }
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){ float sd = floor(vC.w * 97. + .5); // inteiro: a semente não pode variar de pixel para pixel
          if (vN.y > .5) { gl_FragColor = vec4(vec3(.025, .03, .035), 1.);
            #include <fog_fragment>
            return; }
          float u = (abs(vN.x) > .5 ? vW.z : vW.x) + sd, y = vW.y + 24.;
          float fl = floor(y / 2.7), fy = fract(y / 2.7) * 2.7;
          // a parede: concreto desbotado na cor da casa, com escorridos de sujeira e a laje de cada andar
          vec3 c = vC.rgb * .03; float suj = n(vec2(u * 2.2, y * .12 + sd)) * .6 + n(vec2(u * 7., y * .5)) * .4; float esc = n(vec2(u * 1.3, y * .03 + sd * .37)); c *= (.35 + .9 * suj) * (.5 + .8 * smoothstep(.2, .7, esc));
          c *= 1. - .5 * smoothstep(.15, 0., fy); c += vC.rgb * .012 * smoothstep(2.45, 2.6, fy);
          // poças de luz: as lanternas vermelhas (uma a cada 3 m) e os letreiros pintam as paredes
          float dzl = mod(vW.z + 14., 3.) - 1.5; float dl2 = dzl * dzl + (y - 4.4) * (y - 4.4) + 2.2; c += vec3(.6, .1, .04) * .16 / (1. + dl2 * 1.2);
          for (int i = 0; i < 10; i++) { vec4 q = uR[i]; float dd2 = (vW.z - q.x) * (vW.z - q.x) + (y - 6.5) * (y - 6.5) * .3 + 1.; c += cor(q.y) * q.z * .05 / (1. + dd2 * .5); }
          c += vec3(.02, .012, .012) * smoothstep(5., 0., y);
          float lj = vJ.x, cel = floor(u / lj); vec2 fj = vec2(fract(u / lj), fy);
          if (fl < 1.) {
            // o térreo: porta de enrolar fechada, ou uma loja acesa
            float loja = step(.58, h(vec2(cel, sd)));
            float vao = step(.14, fj.x) * step(fj.x, .86) * step(.95, fy) * step(fy, 2.15);
            vec3 dentro = mix(vec3(1., .66, .36), vec3(.5, .85, 1.), step(.7, h(vec2(cel, sd + 3.)))) * (.08 + .3 * smoothstep(0., 2.1, fy)) * (.6 + .4 * n(vec2(u * 4., fy * 3.)));
            dentro *= 1. - .8 * step(fy, .9) * step(.3, fract(u * 2.3)) * step(fract(u * 2.3), .9); // prateleiras e balcão contra a luz
            // prateleiras com coisas contra a luz, os montantes da vitrine e a faixa acesa do nome da loja
            float prat = step(.5, h(vec2(floor(u * 5.), floor(fy * 3.)) + sd)) * step(fract(fy * 3.), .55) * step(fy, 1.7);
            dentro *= 1. - .7 * prat; dentro *= 1. - .9 * step(.94, fract(fj.x * 3.)) - .8 * step(abs(fy - 1.36), .025);
            dentro = mix(dentro, cor(floor(h(vec2(cel, sd + 5.)) * 4.)) * .8, step(1.8, fy) * step(fy, 2.1));
            vec3 grade = vec3(.035, .038, .04) * (.6 + .4 * smoothstep(.3, .7, fract(fy * 7.))) * (.6 + .5 * suj);
            c = mix(c, loja > .5 ? dentro : grade, vao);
          } else {
            // as janelas: muitas, pequenas, cada uma com a sua luz, cortina e às vezes grade
            float jx = step(.18, fj.x) * step(fj.x, .82), jy = step(.75, fy) * step(fy, 1.95), j = jx * jy;
            float k = h(vec2(cel, fl) + sd), troca = step(.82, h(vec2(fl, cel) + sd + 11.)), acesa = mix(step(.42, k), step(.5, fract(uT / (14. + k * 20.) + k * 7.)), troca);
            vec3 luz = k > .86 ? vec3(.45, .7, 1.) * (.75 + .25 * sin(uT * 9. + cel * 3.) * step(.5, fract(uT * .7 + k * 5.))) : k > .8 ? vec3(1., .45, .7) : mix(vec3(1., .74, .44), vec3(1., .9, .75), h(vec2(fl, cel) + 2.));
            float cort = smoothstep(.6, 1.2, fy - .75 + (fj.x - .5) * (h(vec2(cel, fl + 9.)) - .5) * 1.4) * step(.5, h(vec2(cel + 4., fl)));
            float teto = exp(-pow((fj.x - .5) * 3.5, 2.)) * smoothstep(1.1, 1.95, fy);
            vec3 vid = acesa > .5 ? luz * (.32 + .55 * teto) * (1. - cort * .75) * (.75 + .25 * n(vec2(u * 3., y * 3.))) : vec3(.012, .018, .025) + vec3(.03, .04, .05) * smoothstep(.75, 1.95, fy);
            vid *= 1. - .85 * step(fy, 1.08) * step(.5, h(vec2(cel, fl + 3.))) * step(.25, fract(fj.x * 3.)); // vasos e caixas no parapeito
            float barras = step(.55, vJ.y) * smoothstep(.8, .9, fract(u * 6.));
            vid = mix(vid, vec3(.05), barras * .9);
            float caixilho = step(.48, abs(fj.x - .5)) + step(.56, abs(fy - 1.35));
            c = mix(c, vid, j); c = mix(c, vec3(.07, .07, .075), (1. - j) * step(.14, fj.x) * step(fj.x, .86) * step(.71, fy) * step(fy, 1.99));
            c += vec3(.05, .048, .045) * step(.68, fy) * step(fy, .74) * jx; // o peitoril
          }
          gl_FragColor = vec4(c, 1.);
          #include <fog_fragment>
        }` });
    { const geo = new T.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0); const im = new T.InstancedMesh(geo, facMat, casas.length), M4 = new T.Matrix4(), cor = new Float32Array(casas.length * 4), jan = new Float32Array(casas.length * 2), c = new T.Color();
      casas.forEach(([x, z, w, d, b, a], k) => { M4.makeScale(w, a - b, d).setPosition(x, b, z); im.setMatrixAt(k, M4); c.set(CORES[k % CORES.length]); cor.set([c.r, c.g, c.b, r()], k * 4); jan.set([1.25 + r() * 0.6, r()], k * 2); });
      geo.setAttribute("cor", new T.InstancedBufferAttribute(cor, 4)); geo.setAttribute("jan", new T.InstancedBufferAttribute(jan, 2)); im.frustumCulled = false; g.add(im); }
    // o chão: duas calçadas de pedra molhada e, no meio, o canal do esgoto
    const pedra = new T.MeshStandardMaterial({ color: "#1b1f24", roughness: 0.26, metalness: 0.35 });
    for (const sx of [-1, 1]) { const cal = new T.Mesh(new T.BoxGeometry(BL / 2 - 0.65, 0.4, comp + 8), pedra); cal.position.set(BX + sx * (BL / 4 + 0.325), BY - 0.2, (Z0 + Z1) / 2 - 2); g.add(cal);
      const meio = new T.Mesh(new T.BoxGeometry(0.12, 0.55, comp + 8), new T.MeshStandardMaterial({ color: "#2a2f33", roughness: 0.6 })); meio.position.set(BX + sx * 0.66, BY - 0.3, (Z0 + Z1) / 2 - 2); g.add(meio); }
    // o riacho de esgoto: água turva esverdeada correndo, espuma suja, e o néon dos letreiros refletido e tremendo
    const REF = []; const agua = new T.ShaderMaterial({ fog: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uT: U.uT, uR: { value: [] } }]),
      vertexShader: `varying vec3 vW;
        #include <fog_pars_vertex>
        void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform float uT; uniform vec4 uR[10]; varying vec3 vW;
        #include <fog_pars_fragment>
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        vec3 cor(float k){ return k < .5 ? vec3(1., .3, .6) : k < 1.5 ? vec3(.3, .9, 1.) : k < 2.5 ? vec3(1., .75, .35) : vec3(1., .2, .15); }
        void main(){ vec2 p = vec2(vW.x * 7., vW.z * 2.2 + uT * 1.6); float a = n(p) * .6 + n(p * 2.7 + 4.) * .4;
          vec3 c = mix(vec3(.005, .009, .008), vec3(.014, .026, .02), a);
          float esp = smoothstep(.7, .85, n(vec2(vW.x * 7., vW.z * 2.2 + uT * 1.1) + a)); c = mix(c, vec3(.12, .12, .09), esp * .45);
          float dz = (a - .5) * 1.1; vec3 r = vec3(0.);
          // o reflexo se quebra nas ondinhas: só as cristas pegam a luz
          float crista = smoothstep(.45, .85, n(vec2(vW.x * 16., vW.z * 1.4 - uT * 1.3))) * smoothstep(.3, .8, n(vec2(vW.x * 5. + 3., vW.z * .5 - uT * .6)));
          for (int i = 0; i < 10; i++) { vec4 q = uR[i]; float e = exp(-pow((vW.z + dz - q.x) * .7, 2.)); r += cor(q.y) * e * q.z * .9 * crista; }
          float lant = pow(.5 + .5 * cos((vW.z + dz * .6 + 17.) * 2.0944), 8.) * .7; r += vec3(1., .22, .12) * lant * crista;
          vec3 v = normalize(cameraPosition - vW); float fr = mix(.25, 1., pow(1. - max(v.y, 0.), 3.));
          c += r * fr * (1. - esp * .7) + vec3(.01, .05, .03) * a * .3;
          gl_FragColor = vec4(c, 1.);
          #include <fog_fragment>
        }` });
    { const m = new T.Mesh(new T.PlaneGeometry(1.2, comp + 8), agua); m.rotation.x = -Math.PI / 2; m.position.set(BX, BY - 0.42, (Z0 + Z1) / 2 - 2); g.add(m); }
    // pontinhos de travessia sobre o canal
    for (const z of [-34, -58, -79]) { const pt = new T.Mesh(new T.BoxGeometry(1.5, 0.12, 0.9), pedra); pt.position.set(BX, BY - 0.06, z); g.add(pt); }
    // aparelhos de ar-condicionado, canos e varandinhas presos nas fachadas que dão para o beco
    const metal = new T.MeshStandardMaterial({ color: "#2c3136", roughness: 0.6, metalness: 0.5 });
    const arc = [], canos = [], varandas = [];
    for (const [x, z, w, d, b, a, lado] of casas) { if (Math.abs(lado) > 1) continue; const fx = lado < 0 ? xe : xd, s = -lado; const andares = Math.floor((a - BY) / 2.7);
      for (let f = 1; f < andares; f++) { if (r() < 0.55) arc.push([fx + s * 0.25, BY + f * 2.7 + 0.35 + r() * 0.3, z + (r() - 0.5) * (d - 1.2)]); if (r() < 0.16) varandas.push([fx + s * 0.32, BY + f * 2.7 + 0.1, z, d * 0.6]); }
      if (r() < 0.6) canos.push([fx + s * 0.1, z + (r() - 0.5) * d * 0.8, a]); }
    const inst = (geo, mat, itens, set) => { const im = new T.InstancedMesh(geo, mat, itens.length), M4 = new T.Matrix4(); itens.forEach((it, i) => { set(M4, it); im.setMatrixAt(i, M4); }); im.frustumCulled = false; g.add(im); return im; };
    inst(new T.BoxGeometry(0.5, 0.55, 0.85), metal, arc, (M4, [x, y, z]) => M4.makeTranslation(x, y, z));
    inst(new T.CylinderGeometry(0.06, 0.06, 1, 6), new T.MeshStandardMaterial({ color: "#3a3f44", roughness: 0.5, metalness: 0.6 }), canos, (M4, [x, z, a]) => M4.makeScale(1, a - BY, 1).setPosition(x, (a + BY) / 2, z));
    inst(new T.BoxGeometry(0.6, 0.08, 1), new T.MeshStandardMaterial({ color: "#2b3034", roughness: 0.6, metalness: 0.5 }), varandas, (M4, [x, y, z, l]) => M4.makeScale(1, 1, l).setPosition(x, y, z));
    inst(new T.BoxGeometry(0.03, 0.9, 1), new T.MeshStandardMaterial({ color: "#2b3034", roughness: 0.6, metalness: 0.5 }), varandas, (M4, [x, y, z, l]) => M4.makeScale(1, 1, l).setPosition(x + (x < BX ? 0.28 : -0.28), y + 0.45, z));
    // toldos de lona sobre algumas lojas
    { const cores = ["#3d1016", "#10283a", "#33290e", "#14301f", "#2e1538"]; casas.forEach(([x, z, w, d, b, a, lado], k) => { if (Math.abs(lado) > 1 || r() < 0.45) return; const fx = lado < 0 ? xe : xd, s = -lado;
        const t2 = new T.Mesh(new T.BoxGeometry(1.1, 0.05, d * 0.8), new T.MeshStandardMaterial({ color: cores[k % cores.length], roughness: 0.8 })); t2.position.set(fx + s * 0.5, BY + 2.55, z); t2.rotation.z = s * -0.35; g.add(t2); }); }
    // cabos cruzando o beco, caídos entre um lado e o outro
    { const pts = []; for (let i = 0; i < 46; i++) { const z = Z0 - r() * comp, za = z + (r() - 0.5) * 3, y0 = BY + 6 + r() * 12, y1 = y0 + (r() - 0.5) * 3, cai = 0.4 + r() * 1.2;
        for (let k = 0; k < 10; k++) { const u0 = k / 10, u1 = (k + 1) / 10, f = (u) => [lerp(xe, xd, u), lerp(y0, y1, u) - Math.sin(u * Math.PI) * cai, lerp(z, za, u)]; pts.push(...f(u0), ...f(u1)); } }
      const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3)); g.add(new T.LineSegments(geo, new T.LineBasicMaterial({ color: "#0b0d10", fog: true }))); }
    // lanternas de papel vermelhas penduradas num fio, ao longo do beco
    const lm = new T.ShaderMaterial({ uniforms: { uT: U.uT }, toneMapped: false, vertexShader: `uniform float uT; varying vec3 vL; void main(){ vL = position; vec3 p = position;
        #ifdef USE_INSTANCING
          float ph = instanceMatrix[3].z * .7 + instanceMatrix[3].x; p.x += sin(uT * 1.3 + ph) * .14 * (.5 - p.y); p.z += sin(uT * .9 + ph * 1.7) * .08 * (.5 - p.y); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.);
        #else
          p.x += sin(uT * 1.2) * .06 * (.5 - p.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
        #endif
        }`,
        fragmentShader: `uniform float uT; varying vec3 vL; void main(){ float aro = step(.82, fract(vL.y * 7.)); float m = 1. - smoothstep(.0, .5, abs(vL.y)); vec3 c = vec3(1.7, .22, .1) * (.5 + .6 * m) * (1. - aro * .5); if (abs(vL.y) > .42) c = vec3(.05); gl_FragColor = vec4(c, 1.); }` });
    const ls = []; for (let z = Z0 - 2; z > Z1 + 4; z -= 3) ls.push([BX + (Math.round(z) % 2 ? -0.55 : 0.55), BY + 4.4 + Math.sin(z) * 0.25, z]);
    { inst(new T.SphereGeometry(0.5, 14, 10), lm, ls, (M4, [x, y, z]) => M4.makeScale(0.36, 0.5, 0.36).setPosition(x, y, z));
      const fio = []; for (let k = 0; k < ls.length - 1; k++) fio.push(...ls[k].map((v, i) => (i === 1 ? v + 0.25 : v)), ...ls[k + 1].map((v, i) => (i === 1 ? v + 0.25 : v)));
      const gf = new T.BufferGeometry(); gf.setAttribute("position", new T.Float32BufferAttribute(fio, 3)); g.add(new T.LineSegments(gf, new T.LineBasicMaterial({ color: "#111" }))); }
    // letreiros: verticais saindo da parede (vistos de frente por quem anda pelo beco) e horizontais em cima das lojas
    const VERT = [["ラーメン", "#ffb347", 1], ["占い", "#ff4f9a", 0], ["電脳", "#46e8ff", 1], ["薬局", "#3dffb0", 3], ["修理", "#46e8ff", 1], ["居酒屋", "#ff6a2a", 2], ["カラオケ", "#b04dff", 0], ["質屋", "#ffe14a", 2]];
    VERT.forEach(([t, c, kc], i) => { const lado = i % 2 ? 1 : -1, z = Z0 - 6 - i * (comp - 14) / VERT.length, x = (lado < 0 ? xe : xd) - lado * 0.75, hgt = [...t].length * 0.9 + 0.5;
      const m = vertical(t, c, hgt); m.scale.setScalar(0.9); m.position.set(x, BY + 5.6 + (i % 3) * 1.6, z); g.add(m);
      const fundo = new T.Mesh(new T.BoxGeometry(0.85, hgt * 0.9, 0.1), new T.MeshBasicMaterial({ color: "#05070a" })); fundo.position.copy(m.position); fundo.position.z -= 0.08; g.add(fundo);
      const braco = new T.Mesh(new T.BoxGeometry(0.75, 0.05, 0.05), metal); braco.position.set((lado < 0 ? xe : xd) - lado * 0.37, m.position.y + hgt * 0.4, z); g.add(braco); REF.push([z, kc, 0.7]); });
    // vapor saindo das grades do chão
    { const vm = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uT: U.uT, uS: { value: 0 } },
        vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        fragmentShader: `uniform float uT, uS; varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
          void main(){ vec2 p = vec2(vU.x * 3. + uS, vU.y * 2. - uT * .5); float f = n(p) * .6 + n(p * 2.3) * .4; float a = smoothstep(.35, .8, f) * smoothstep(0., .15, vU.y) * smoothstep(1., .3, vU.y) * smoothstep(0., .3, vU.x) * smoothstep(1., .7, vU.x);
            gl_FragColor = vec4(vec3(.75, .8, .85), a * .32); }` });
      for (const [z, sx] of [[-27, -1], [-49, 1], [-69, -1]]) { const m2 = vm.clone(); m2.uniforms.uT = U.uT; m2.uniforms.uS.value = z; const v = new T.Mesh(new T.PlaneGeometry(1.6, 4.5), m2); v.position.set(BX + sx * 1.3, BY + 2.2, z); g.add(v); } }
    // o portal de entrada do beco, lá em cima: um arco de cano com um letreiro
    { const arco = new T.Mesh(new T.TorusGeometry(BL / 2 + 0.2, 0.08, 6, 24, Math.PI), metal); arco.position.set(BX, BY + 6.5, Z0 - 0.5); g.add(arco);
      const pl = placa([["裏通り", 180, 800]], "#ffb347", 2.6, 0.9); pl.position.set(BX, BY + 8.7, Z0 - 0.5); g.add(pl); }

    // a casa do fim do beco: de madeira escura, com o andar de cima aceso por trás do papel, uma noren com o ensō e a porta
    const zc = Z1 - 0.2, lc = 6.6;
    const fachada = tex(1024, 1024, (c, w, h) => { c.fillStyle = "#1a120d"; c.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 18) { c.fillStyle = x % 36 ? "#22170f" : "#1d140e"; c.fillRect(x, 0, 16, h); }
      // andar de cima: janela de papel acesa, com a treliça
      const jx = 150, jy = 120, jw = 724, jh = 300; const gr = c.createLinearGradient(0, jy, 0, jy + jh); gr.addColorStop(0, "#a8763e"); gr.addColorStop(1, "#7a4f26"); c.fillStyle = gr; c.fillRect(jx, jy, jw, jh);
      c.strokeStyle = "#2a1a10"; c.lineWidth = 7; for (let x = jx; x <= jx + jw; x += jw / 12) { c.beginPath(); c.moveTo(x, jy); c.lineTo(x, jy + jh); c.stroke(); } for (let y = jy; y <= jy + jh; y += jh / 4) { c.beginPath(); c.moveTo(jx, y); c.lineTo(jx + jw, y); c.stroke(); }
      c.lineWidth = 16; c.strokeRect(jx, jy, jw, jh);
      // térreo: treliça de madeira (kōshi) dos lados da porta, com luz morna atrás
      for (const [x0, x1] of [[60, 380], [644, 964]]) { const g2 = c.createLinearGradient(0, 560, 0, 1000); g2.addColorStop(0, "#c98a4a"); g2.addColorStop(1, "#5a3618"); c.fillStyle = g2; c.fillRect(x0, 560, x1 - x0, 440); c.fillStyle = "#1a110b"; for (let x = x0; x < x1; x += 22) c.fillRect(x, 560, 12, 440); c.fillRect(x0, 560, x1 - x0, 14); }
      c.clearRect(392, 520, 240, 504); }); // o vão da porta fica vazado: atrás dele está a sala acesa
    const casa = new T.Mesh(new T.PlaneGeometry(lc, lc), new T.MeshBasicMaterial({ map: fachada, fog: true, transparent: true, alphaTest: 0.5 })); casa.position.set(BX, BY + lc / 2, zc); g.add(casa);
    const corpo = new T.Mesh(new T.BoxGeometry(lc, lc, 6), new T.MeshStandardMaterial({ color: "#140e0a", roughness: 0.8 })); corpo.position.set(BX, BY + lc / 2, zc - 3.02); g.add(corpo);
    // os beirais de telha
    const telha = new T.MeshStandardMaterial({ color: "#20252b", roughness: 0.5, metalness: 0.3 });
    for (const [y, l] of [[BY + 4.25, lc + 0.6], [BY + lc + 0.15, lc + 1]]) { const b = new T.Mesh(new T.BoxGeometry(l, 0.14, 1.3), telha); b.position.set(BX, y, zc + 0.45); b.rotation.x = 0.32; g.add(b); }
    // a noren (cortina curta) sobre a porta, com o ensō pintado
    const noren = tex(512, 256, (c, w, h) => { c.fillStyle = "#1c2a4a"; c.fillRect(0, 0, w, h); c.fillStyle = "#0e1628"; c.fillRect(w / 2 - 3, 40, 6, h);
      c.fillStyle = "#efe6d6"; c.font = "700 150px 'Shippori Mincho', 'Noto Serif JP', serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("家", w / 2, h * 0.56); });
    { const nr = new T.Mesh(new T.PlaneGeometry(2, 1), new T.MeshBasicMaterial({ map: noren, fog: true, side: T.DoubleSide })); nr.position.set(BX, BY + 3.15, zc + 0.12); g.add(nr); }
    // a porta: duas folhas de papel acesas que correm para os lados nos créditos; atrás, a sala cheia de luz morna
    const folha = tex(256, 512, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#ffe7bf"); gr.addColorStop(1, "#ffc27c"); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.strokeStyle = "#2a1a10"; c.lineWidth = 6; for (let x = 0; x <= w; x += w / 3) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += h / 6) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.lineWidth = 18; c.strokeRect(0, 0, w, h); });
    const fm = new T.MeshBasicMaterial({ map: folha, toneMapped: false, color: new T.Color(1.25, 1.25, 1.25) });
    porta = { folhas: [], k: 0, alvo: 0 };
    for (const sx of [-1, 1]) { const f = new T.Mesh(new T.PlaneGeometry(1.17, 2.45), fm); f.position.set(BX + sx * 0.59, BY + 1.24, zc + 0.04); g.add(f); porta.folhas.push({ f, x0: f.position.x, sx }); }
    // a sala: papel e madeira, com a luz morna vindo do fundo (é onde o portfólio termina)
    { const sala = new T.Mesh(new T.BoxGeometry(6.2, 4, 6), new T.ShaderMaterial({ side: T.BackSide, toneMapped: false, vertexShader: `varying vec3 vL; varying vec3 vN; void main(){ vL = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        fragmentShader: `varying vec3 vL; varying vec3 vN; void main(){ float fundo = smoothstep(1., -3., vL.z); vec2 f = abs(vN.z) > .5 ? vL.xy : vL.zy;
          float trelica = step(.93, fract(f.x * 1.6)) + step(.93, fract(f.y * 1.6)); vec3 papel = vec3(1.05, .74, .42) * (.45 + .55 * fundo) * (.75 + .25 * smoothstep(-2., 2., vL.y));
          vec3 c = mix(papel, vec3(.16, .09, .05), min(1., trelica) * .8); if (vN.y > .5) c = vec3(.32, .22, .11) * (.5 + .5 * fundo); if (vN.y < -.5) c = vec3(.12, .08, .05);
          gl_FragColor = vec4(c, 1.); }` }));
      sala.position.set(BX, BY + 2, zc - 3.1); g.add(sala); }
    // as lanternas dos dois lados da porta
    for (const sx of [-1, 1]) { const lt = new T.Mesh(new T.SphereGeometry(0.5, 14, 10), lm); lt.scale.set(0.42, 0.6, 0.42); lt.position.set(BX + sx * 1.7, BY + 2.55, zc + 0.4); g.add(lt); }
    const lp = new T.PointLight("#ffb36a", 3.2, 16, 1.6); lp.position.set(BX, BY + 2.4, zc + 2.2); g.add(lp);
    for (const [c, z, i] of [["#ff4f9a", -34, 1.8], ["#46e8ff", -56, 1.6], ["#ffcf8a", -22, 1.2], ["#ff6a2a", -74, 1.4]]) { const l = new T.PointLight(c, i, 13, 1.6); l.position.set(BX, BY + 3.4, z); g.add(l); }
    REF.push([zc + 1, 2, 1.6]);
    // koi holográficos nadando no ar, por cima do riacho (corpo que ondula e a cauda que bate, tudo no shader)
    { const koiMat = (cor1, cor2) => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, uniforms: { uT: U.uT, uA: { value: rnd() * 6 }, uC1: { value: new T.Color(cor1) }, uC2: { value: new T.Color(cor2) } },
        vertexShader: `uniform float uT, uA; varying vec2 vU; void main(){ vU = uv; vec3 p = position; float u = uv.x; p.z += sin(u * 5. - uT * 4. - uA) * .18 * u; p.y += sin(u * 3. - uT * 2. - uA) * .04; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
        fragmentShader: `uniform float uT, uA; uniform vec3 uC1, uC2; varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          void main(){ float u = vU.x, v = vU.y - .5; float larg = mix(.08, .42, smoothstep(0., .25, u)) * mix(1., .25, smoothstep(.45, .85, u)); float corpo = 1. - smoothstep(larg - .06, larg, abs(v));
            float cauda = smoothstep(.8, .9, u) * (1. - smoothstep(.1 + (u - .8) * 2.4, .14 + (u - .8) * 2.4, abs(v))); float a = max(corpo * step(u, .88), cauda);
            float manchas = step(.55, h(floor(vec2(u * 9., v * 5.) + uA))); vec3 c = mix(uC1, uC2, manchas); float lin = .7 + .3 * sin(vU.y * 90. + uT * 6.);
            gl_FragColor = vec4(c * a * lin * (.55 + .45 * smoothstep(0., .3, u)) * 1.6, 1.); }` });
      koi = [["#ff6a1a", "#ffffff", -30], ["#ff2fb4", "#46e8ff", -48], ["#ffd24a", "#ff3b3b", -63], ["#46e8ff", "#ffffff", -78]].map(([c1, c2, z0], i) => {
        const m = new T.Mesh(new T.PlaneGeometry(1.5, 0.6, 24, 1), koiMat(c1, c2)); m.geometry.translate(0.75, 0, 0); m.scale.setScalar(1.3); const piv = new T.Group(); piv.add(m); g.add(piv); return { piv, z0, f: i * 1.7 }; }); }
    // pétalas de néon caindo devagar no beco (pontinhos rosa e ciano que giram)
    { const N = 420, pos = new Float32Array(N * 3), fs = new Float32Array(N); for (let i = 0; i < N; i++) { pos.set([BX + (r() - 0.5) * BL * 1.6, BY + r() * 12, Z0 - r() * comp], i * 3); fs[i] = r(); }
      const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("fase", new T.BufferAttribute(fs, 1));
      const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, uniforms: { uT: U.uT, uY: { value: BY } },
        vertexShader: `attribute float fase; uniform float uT, uY; varying float vF; void main(){ vF = fase; vec3 p = position; p.y = uY + mod(p.y - uY - uT * (.25 + fase * .35), 12.); p.x += sin(uT * .7 + fase * 40.) * .4; p.z += cos(uT * .5 + fase * 30.) * .3;
          vec4 mv = modelViewMatrix * vec4(p, 1.); gl_PointSize = min(7., (2. + fase * 3.) * 14. / -mv.z); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying float vF; void main(){ vec2 q = gl_PointCoord - .5; float d = length(q * vec2(1., 1.8)); vec3 c = vF < .6 ? vec3(1., .35, .75) : vec3(.35, .9, 1.); gl_FragColor = vec4(c * smoothstep(.5, .1, d) * .8, 1.); }` });
      const pts = new T.Points(geo, m); pts.frustumCulled = false; g.add(pts); }
    // um drone com holofote que passa de vez em quando por cima do beco
    { const dr = new T.Group(); const corpo = new T.Mesh(new T.BoxGeometry(0.7, 0.18, 0.7), new T.MeshStandardMaterial({ color: "#1c2028", metalness: 0.6, roughness: 0.4 })); dr.add(corpo);
      for (const [x, z] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) { const h2 = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.02, 12), new T.MeshBasicMaterial({ color: "#3a4048", transparent: true, opacity: 0.6 })); h2.position.set(x, 0.1, z); dr.add(h2); }
      const luzV = new T.Mesh(new T.SphereGeometry(0.06, 8, 6), new T.MeshBasicMaterial({ color: new T.Color(3, 0.3, 0.2), toneMapped: false })); luzV.position.y = -0.12; dr.add(luzV);
      const cone = new T.Mesh(new T.ConeGeometry(2, 10, 20, 1, true).translate(0, -5, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: {},
        vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, fragmentShader: `varying vec2 vU; void main(){ gl_FragColor = vec4(vec3(.75, .9, 1.) * vU.y * .14, 1.); }` }));
      dr.add(cone); g.add(dr); drone = { g: dr, cone, luz: luzV }; }
    while (REF.length < 10) REF.push([999, 0, 0]);
    agua.uniforms.uR.value = REF.slice(0, 10).map(([z, k, f]) => new T.Vector4(z, k, f, 0)); facMat.uniforms.uR.value = agua.uniforms.uR.value; facMat.uniforms.uT = U.uT;
  }
  async function montar() {
    const [sky, asia, placasJP] = await Promise.all([carregar("/neon/modelos/skyline.glb"), carregar("/neon/modelos/asia.glb"), carregar("/neon/modelos/placas-jp.glb"),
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
    // o corrimão da passarela (com uma abertura à esquerda, onde sai a ponte para o elevador da torre)
    const corrimao = (gz) => { for (const x of [-3.95, 3.95]) { const f = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 46), neonC); f.position.set(x, 0.04, -3); scene.add(f);
        const trechos = x < 0 && gz != null ? [[20, gz + 1.3], [gz - 1.3, -26]] : [[20, -26]];
        for (const [za, zb] of trechos) { const cor = new T.Mesh(new T.BoxGeometry(0.05, 0.05, za - zb), neonC); cor.position.set(x, 1.05, (za + zb) / 2); scene.add(cor); }
        for (let z = 19; z > -26; z -= 2.5) { if (x < 0 && gz != null && Math.abs(z - gz) < 1.4) continue; const po = new T.Mesh(new T.BoxGeometry(0.06, 1.05, 0.06), aco); po.position.set(x, 0.52, z); scene.add(po); } } };
    { const borda = new T.Mesh(new T.TorusGeometry(10, 0.05, 6, 128), neonC); borda.rotation.x = Math.PI / 2; borda.position.set(0, 0.04, -36); scene.add(borda); }
    // setas no chão apontando para a frente (como as da referência)
    { const t = tex(256, 256, (c, w, h) => { c.strokeStyle = "#3dffb0"; c.lineWidth = 18; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(30, 200 - i * 70); c.lineTo(128, 130 - i * 70); c.lineTo(226, 200 - i * 70); c.stroke(); } });
      for (const z of [-12, -20]) { const s = new T.Mesh(new T.PlaneGeometry(3, 3), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: true, color: new T.Color(1.6, 1.6, 1.6) })); s.rotation.x = -Math.PI / 2; s.position.set(0, 0.02, z); scene.add(s); } }

    { const l1 = new T.PointLight("#9ad8ff", 4, 11, 1.6); l1.position.set(0, 3.6, 7); scene.add(l1); }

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
    const bloqueios = SKY.map(([x, z, ry, sc]) => [x - 23 * sc, z + 17 * sc, 200 * sc, 200 * sc]).concat([[0, -380, 600, 240], [BECO.x, (BECO.z0 + BECO.z1) / 2 - 4, 20, BECO.z0 - BECO.z1 + 26]]);
    const livre = (x, z, w, d) => !lista.concat(bloqueios).some(([x2, z2, w2, d2]) => Math.abs(x - x2) < (w + w2) / 2 + 2 && Math.abs(z - z2) < (d + d2) / 2 + 2) && !(Math.abs(x) < w / 2 + 12 && z > -60 && z < 30);
    for (const lado of [-1, 1]) { let z = 30; while (z > -170) { const w = 12 + rnd() * 10, d = 12 + rnd() * 8; lista.push([lado * (22 + w / 2 + rnd() * 6), z - d / 2, w, d, -160, (z > -110 ? 38 : 18) + Math.pow(rnd(), 1.2) * 80]); z -= d + 2.5 + rnd() * 5; } }
    const nCanion = lista.length;
    // a torre: o prédio à esquerda que passa por z = -2 (antes da entrada do beco), agora o mais alto da vizinhança
    { const i = lista.findIndex(([x, z, w, d], k) => k < nCanion && x < 0 && z - d / 2 < -2 && z + d / 2 > -2 && d >= 12); if (i >= 0) { lista[i][5] = 112; definirTorre(lista[i], i); } }
    corrimao(TORRE.e ? TORRE.ZE : null);
    for (let i = 0, t = 0; i < 60 && t < 600; t++) { const lado = t % 2 ? 1 : -1, x = lado * (55 + rnd() * 160), z = 30 - rnd() * 300, w = 14 + rnd() * 20, d = 14 + rnd() * 20; if (livre(x, z, w, d)) { lista.push([x, z, w, d, -160, 20 + rnd() * 140]); i++; } }
    for (let i = 0, t = 0; i < 16 && t < 300; t++) { const x = (rnd() - 0.5) * 90, z = -110 - rnd() * 140, w = 16 + rnd() * 16, d = 16 + rnd() * 16; if (livre(x, z, w, d)) { lista.push([x, z, w, d, -160, 40 + rnd() * 120]); i++; } }
    torres(lista.filter((e) => e !== TORRE.e)); if (TORRE.e) pecasTorre();
    luzesDeAviso(lista.map((e) => { const [x, z, w, d, b, a] = e, r1 = rnd(), r2 = rnd(); return e === TORRE.e ? V3(x - w / 2 + 1.2, a + 10.2, z - d / 2 + 1.2) : V3(x + (r1 - 0.5) * w * 0.5, a + 0.6, z + (r2 - 0.5) * d * 0.5); })); // na torre, no alto da antena
    // os prédios prontos (99.Miles): o skyline à noite atrás do cânion, e as torres asiáticas ao longe
    if (sky) { for (const [x, z, ry, s] of SKY) { const c = sky.clone(true); c.scale.setScalar(s); c.position.set(x, -100, z); c.rotation.y = ry; c.traverse((o) => { if (o.isMesh) { o.material.emissiveIntensity = 2.2; o.material.envMapIntensity = 0.3; } }); scene.add(c); } }
    if (asia) { asia.scale.setScalar(0.55); asia.position.set(0, -110, -380); asia.traverse((o) => { if (o.isMesh) { o.material.emissiveIntensity = 2; o.material.envMapIntensity = 0.3; } }); scene.add(asia); }

    // as colunas de telões nas fachadas que dão para a passarela
    const faces = lista.slice(0, nCanion).filter(([x, z]) => z < 20 && z > -110).sort((a, b) => b[1] - a[1]);
    faces.forEach(([x, z, w, d, b, a], k) => { if (k % 4 === 3 || (TORRE.e && x === TORRE.e[0] && z === TORRE.e[1])) return; const lado = x > 0 ? 1 : -1, fx = x - lado * (w / 2 + 0.12);
      const larg = Math.min(3.6 + rnd() * 1.4, d - 2), passo = larg * 1.5 + 0.7, y0 = -6 + (k % 4) * 3, n = Math.min(5 + (k % 3), Math.floor((a - 3 - y0) / passo));
      if (n >= 2) colunaDeTeloes(fx, y0, z + (rnd() - 0.5) * (d - larg - 1) * 0.5, n, lado > 0 ? -Math.PI / 2 : Math.PI / 2, larg); });
    // letreiros verticais em japonês (palavras de verdade) e os letreiros prontos de YD Visual
    const vs = [["未来", "#46e8ff"], ["夢", "#ff4f9a"], ["ゲーム", "#ffe14a"], ["ラテケ", "#3dffb0"], ["感謝", "#8a5cff"], ["学ぶ", "#46e8ff"]];
    faces.filter(([x, z, w, d], k) => k % 4 === 3 && !(TORRE.e && x === TORRE.e[0] && z === TORRE.e[1])).forEach(([x, z, w, d, b, a], k) => { if (k >= vs.length) return; const lado = x > 0 ? 1 : -1, fx = x - lado * (w / 2 + 0.3), [t, c] = vs[k]; const h = [...t].length * 2.6 + 0.8, alt = h * 2.4, y = Math.min(10 + (k % 3) * 6, a - 2 - alt / 2); if (y - alt / 2 < -20) return;
      const m = vertical(t, c, h); m.scale.setScalar(2.4); por(m, fx, y, z - d * 0.3 + (lado > 0 ? 0 : 0), lado > 0 ? -Math.PI / 2 : Math.PI / 2); });
    const tJP = lista.find(([x, z, w, d, b, a]) => x < 0 && z < -45 && z > -110 && d > 14 && a > 30 && !faces.some((f, k) => f[0] === x && f[1] === z && k % 4 !== 3));
    if (placasJP && tJP) { const esc = Math.min(0.006, (tJP[3] - 2) / 3940); placasJP.scale.setScalar(esc); placasJP.position.set(tJP[0] + tJP[2] / 2 + 0.3, Math.min(22, tJP[5] - 4 - 500 * esc), tJP[1]); placasJP.rotation.y = Math.PI / 2; placasJP.traverse((o) => { if (o.isMesh) { o.material.emissiveIntensity = 2.5; } }); scene.add(placasJP); }

    // a neblina entre os prédios e no fundo do cânion (que fica escondido)
    nevoa(0, -30, -60, 400, 400, "#3a1d5e", 0.8, -Math.PI / 2); nevoa(0, -14, -40, 300, 300, "#6a2a78", 0.4, -Math.PI / 2);
    for (const [z, w, y, k] of [[-70, 120, 30, 0.35], [-120, 200, 40, 0.4], [-190, 320, 50, 0.45], [-280, 500, 60, 0.5]]) nevoa(0, y, z, w, y * 2.4, z < -150 ? "#7a2f6e" : "#4a2a7a", k);
    montarTransito(); montarTrem(); montarDrones(); montarHolofotes();
    // letreiros saindo das fachadas, pendurados no cânion e virados para quem vem pela passarela (como na referência)
    { const LS = [["INOVAÇÃO", "#ffb347", 0], ["未来", "#ff2fb4", 1], ["NEON 27", "#36e2ff", 0], ["夢", "#b04dff", 1], ["ARCADE", "#3dffb0", 0], ["電気", "#ff3b6b", 1], ["CYBER", "#ff2fb4", 0], ["ゲーム", "#36e2ff", 1], ["HOTEL", "#ffd24a", 0], ["ラーメン", "#ff7a1a", 1]];
      const lados = lista.slice(0, nCanion).filter(([x, z]) => z < -2 && z > -125).sort((a, b) => b[1] - a[1]);
      let k = 0; const porLado = { "-1": 0, "1": 0 }; lados.forEach(([x, z, w, d], i) => { const ld = x > 0 ? 1 : -1; if (porLado[ld] >= 6 || (ld > 0 && i % 2)) return; porLado[ld]++; const lado = x > 0 ? 1 : -1, face = x - lado * w / 2; if (TORRE.e && x === TORRE.e[0] && z === TORRE.e[1]) return; // a fachada da torre fica livre para o elevador
        // à direita só verticais (o trem e as faixas de carros passam perto dessa fachada); à esquerda, horizontais grandes
        const vert = lado > 0 ? 1 : 0, op = LS.filter((e) => e[2] === vert); const [t, c] = op[k++ % op.length]; const m = vert ? vertical(t, c, [...t].length * 1.4 + 0.6) : placa([[t, 200, 800]], c, 8.4, 2.5, "8px", 1, 100);
        if (vert) m.scale.setScalar(1.9); const larg = vert ? 1.75 : 8.4, y = vert ? 9 + (k % 3) * 2 : 4.5 + (k % 4) * 1.6;
        por(m, face - lado * (larg / 2 + 0.35), y, z + (k % 2 ? 0.25 : -0.25) * d); fundoEscuro(m); m.userData.fundo.material.opacity = 0.75;
        const braco = new T.Mesh(new T.BoxGeometry(larg + 0.4, 0.08, 0.08), new T.MeshStandardMaterial({ color: "#20242c", metalness: 0.6, roughness: 0.5 })); braco.position.set(face - lado * (larg / 2 + 0.2), y + (vert ? m.geometry.parameters.height * 0.95 + 0.1 : 1.35), m.position.z); scene.add(braco); }); }
    // letreiros de néon no alto dos prédios do cânion, de frente para quem vem pela passarela
    const palUsados = new Set(lista.slice(0, nCanion).filter(([x, z, w, d, b, a]) => z < -30 && z > -175 && a < 95).filter((_, i) => i % 2 === 0).slice(0, 9));
    { const PAL = [["未来", "#ff2fb4"], ["INOVAÇÃO", "#36e2ff"], ["夢", "#ff7a1a"], ["SETOR 27", "#b04dff"], ["ゲーム", "#3dffb0"], ["FUTURO", "#ff3b6b"], ["ラテケ", "#ffd24a"], ["2027", "#36e2ff"], ["電脳", "#ff2fb4"]];
      lista.slice(0, nCanion).filter(([x, z, w, d, b, a]) => z < -30 && z > -175 && a < 95).filter((_, i) => i % 2 === 0).slice(0, PAL.length).forEach(([x, z, w, d, b, a], i) => {
        const [t, c] = PAL[i], larg = Math.min(w * 0.9, 16), alt = larg * 0.28; const m = placa([[t, 190, 800]], c, larg, alt, "8px", 1, 90);
        por(m, x, a + alt / 2 + 0.6, z + d / 2 - 0.5); fundoEscuro(m); m.userData.fundo.material.opacity = 0.7;
        const viga = new T.Mesh(new T.BoxGeometry(larg, 0.25, 0.25), new T.MeshStandardMaterial({ color: "#1a1d24", metalness: 0.6, roughness: 0.5 })); viga.position.set(x, a + 0.35, z + d / 2 - 0.5); scene.add(viga);
      }); }

    montarBeco();
    if (TORRE.e) { montarTerraco(lista, palUsados); montarElevador(); montarQuarto(); montarShow(); }
    for (const P of PARADAS) P.placas = P.placas || [];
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
          vec3 c = vec3(texture2D(t, vU + d).r, texture2D(t, vU).g, texture2D(t, vU - d).b) + texture2D(b1, vU).rgb * .8 + texture2D(b2, vU).rgb * 1.15;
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
  const pose = (k) => { const P = PARADAS[k] || CHEGADA; const av = P.id === "creditos" && credT != null ? (credT < 0 ? 1 : cl((performance.now() - credT) / 1000 / DUR_C)) : 0; return { p: P.p.clone().add((P.anda || V3(0, 0, 0)).clone().multiplyScalar(av)), yaw: P.yaw, pitch: P.pitch, fov: camera.aspect < 0.8 ? P.fov + 16 : P.fov }; };
  const aplicar = () => { camera.position.copy(cam.p); camera.rotation.set(cam.pitch, cam.yaw, 0); if (Math.abs(camera.fov - cam.fov) > 0.01) { camera.fov = cam.fov; camera.updateProjectionMatrix(); } };
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; } });
  let chegouEm = 0, pendente = null, chegouMs = 0; // um pedido feito durante uma viagem espera a câmera parar (o mouse nunca "falha")
  function chegar(k) { aqui = k; modo = "parada"; chegouEm = clock.getElapsedTime(); chegouMs = performance.now(); cabY = nivel(k); const P = PARADAS[k];
    if (P) cam.yaw = giro(cam.yaw, P.yaw); ui(); if (P && P.id === "creditos") comecarCreditos(); if (P && P.id === "agradecimentos") showT0 = clock.getElapsedTime(); }
  // voltar ou pular lugares: a tela escurece um instante e a câmera já está lá
  const veuC = document.getElementById("corte");
  function corte(k) { fecharTexto(); if (PARADAS[aqui] && PARADAS[aqui].id === "creditos") pararCreditos(); modo = "andando"; ui(); if (veuC) veuC.classList.add("on");
    setTimeout(() => { const p = pose(k); cam.p.copy(p.p); cam.yaw = p.yaw; cam.pitch = p.pitch; cam.fov = p.fov; chegar(k); aplicar(); if (veuC) setTimeout(() => veuC.classList.remove("on"), 80); }, 420); }
  function pelo(k) { if (mov || modo !== "parada") { pendente = () => pelo(k); return; } if (k === aqui || !PARADAS[k]) return; fecharTexto(); if (k === aqui + 1 && TORRE.e) viagem(k); else corte(k); }
  function tick(t, dt) {
    if (mov) { if (mov.t == null) mov.t = t; const s = t - mov.t, K = mov.K; let i = 0; while (i < K.length - 2 && s > K[i + 1].t) i++;
      const a = K[i], b = K[i + 1], u = cl((s - a.t) / Math.max(1e-3, b.t - a.t)), e = u * u * (3 - 2 * u);
      cam.p.lerpVectors(a.p, b.p, e); cam.yaw = a.yaw + (b.yaw - a.yaw) * e; cam.pitch = a.pitch + (b.pitch - a.pitch) * e; cam.fov = a.fov + (b.fov - a.fov) * e;
      for (const c of mov.C) if (s >= c.t0) { const v = cl((s - c.t0) / (c.t1 - c.t0)); cabY = c.y0 + (c.y1 - c.y0) * v * v * (3 - 2 * v); }
      if (a.cab && b.cab) cam.p.y = cabY + 1.65; else if (a.p.distanceTo(b.p) > 0.5) cam.p.y += Math.sin(s * 8.5) * 0.012; // um passo de leve
      if (s >= mov.dur) { const f = mov.fim; mov = null; f(); } }
    else if (modo === "parada") { const p = pose(aqui), k = 1 - Math.exp(-dt * 2.5);
      if (PARADAS[aqui] && PARADAS[aqui].id === "creditos" && credT != null && credT >= 0) { p.p.y += Math.sin(t * 4.2) * 0.025; p.p.x += Math.sin(t * 2.1) * 0.03; }
      cam.p.lerp(p.p, k); cam.yaw += (p.yaw - mx * 0.07 + Math.sin(t * 0.13) * 0.01 - cam.yaw) * k; cam.pitch += (p.pitch - my * 0.05 + Math.sin(t * 0.17) * 0.005 - cam.pitch) * k; cam.fov += (p.fov - cam.fov) * k; }
    aplicar(); U.uT.value = t;
    { const alto = cl((camera.position.y - 30) / 120); scene.fog.density = 0.0058 * (1 - alto * 0.72); }
    if (pendente && !mov && modo === "parada" && performance.now() - chegouMs > 600) { const f = pendente; pendente = null; f(); }
    if (trem) { trem.position.z = 60 - ((t * 16) % 300); }
    for (const k of koi) { const a2 = t * 0.45 + k.f, rx = 1.2, rz = 2.2, x = BECO.x + Math.cos(a2) * rx, z = k.z0 + Math.sin(a2) * rz, y = BECO.y + 2.9 + Math.sin(t * 0.8 + k.f * 2) * 0.45;
      k.piv.position.set(x, y, z); k.piv.rotation.y = Math.atan2(Math.cos(a2) * rz, Math.sin(a2) * rx); /* a cabeça vai na frente */ k.piv.rotation.z = Math.cos(t * 0.8 + k.f * 2) * 0.15; }
    if (drone) { const u = (t / 26) % 1; drone.g.position.set(BECO.x + Math.sin(t * 0.3) * 0.3, BECO.y + 12.5 + Math.sin(t * 1.7) * 0.15, -12 - u * 90); drone.g.rotation.y = Math.sin(t * 0.4) * 0.3; drone.cone.rotation.x = 0.25 * Math.sin(t * 0.8); drone.luz.visible = (t * 2) % 1 < 0.5; }
    if (porta) { const P = PARADAS[aqui]; const uc = credT == null ? 0 : credT < 0 ? 1 : (performance.now() - credT) / 1000 / DUR_C; porta.alvo = P && P.id === "creditos" && modo === "parada" && uc > 0.8 ? 1 : 0; porta.k += (porta.alvo - porta.k) * Math.min(1, dt * 1.4);
      for (const f of porta.folhas) f.f.position.x = f.x0 + f.sx * porta.k * 1.15; }
    for (const h of holofotes) { h.c.rotation.set(0.35 * Math.sin(t * 0.21 + h.f), 0, 0.4 * Math.cos(t * 0.17 + h.f)); }
    // a torre: o elevador, as portas (da cabine e do quarto), a chuva que não entra e o show de drones
    if (cabine) { cabine.position.y = cabY; const ab = Math.abs(cabY) < 0.05 || Math.abs(cabY - BECO.y) < 0.05 ? 1 : 0, aq = Math.abs(cabY - TORRE.RY) < 0.05 ? 1 : 0;
      cabPortas += (ab - cabPortas) * Math.min(1, dt * 3); quartoPorta += (aq - quartoPorta) * Math.min(1, dt * 3);
      for (const q of portasCab) q.m.position.z = q.s * (0.25 + cabPortas * 0.46); for (const q of portasQ) q.m.position.z = q.z0 + q.s * quartoPorta * (q.s < 0 ? 0.75 : 0.6);
      const um = chuva.userData.m.uniforms; um.uB0.value.set(TORRE.XF + 0.1, cabY, TORRE.ZE - 0.95); um.uB1.value.set(TORRE.XF + 1.85, cabY + 2.75, TORRE.ZE + 0.95);
      um.uA0.value.set(TORRE.XF - 6.2, TORRE.RY - 0.2, TORRE.Rz0); um.uA1.value.set(TORRE.XF + 0.05, TORRE.RY + 3.3, TORRE.Rz1); }
    if (showDr) { const vis = aqui === 1 && showT0 != null; showDr.visible = vis; if (vis) showDr.material.uniforms.uS.value = cl((t - showT0 - 0.6) / 5.5); }
    for (const a of aneis) { a.g.rotation.y += a.v * dt; if (a.g.userData.faixa) a.g.userData.faixa.rotation.y -= a.v * 2.2 * dt; }
    chuva.userData.m.uniforms.uC.value.copy(camera.position);
    // os letreiros do futuro acendem um por um (piscando, como néon velho), no ritmo da fala; os outros acendem ao chegar
    const ACENDE = [1.0, 4.0, 7.5, 11.0, 16.5];
    for (const [k, P] of PARADAS.entries()) for (const [j, m] of (P.placas || []).entries()) { const un = m.material.uniforms.uA; let alvo = aqui === k && modo === "parada" ? 1 : 0;
      if (P.id === "futuro" && alvo) { const dj = t - chegouEm - ACENDE[j % ACENDE.length]; if (dj < 0) alvo = 0; else if (dj < 0.9) { un.value = Math.random() < 0.55 ? 1 : 0.08; alvo = -1; } }
      if (alvo >= 0) un.value += (alvo - un.value) * Math.min(1, dt * 2.2);
      if (m.userData.mo) m.userData.mo.userData.m.opacity = cl(un.value); if (m.userData.fundo) m.userData.fundo.material.opacity = 0.62 * cl(un.value * 1.4); }
  }

  /* ---------- o índice, o botão de ler e a coluna de texto ---------- */
  const indice = document.getElementById("indice"), lerBtn = document.getElementById("ler"), texto = document.getElementById("texto");
  indice.innerHTML = `<span class="tit">O futuro</span><ol>${PARADAS.map((p, k) => `<li><button type="button" data-k="${k}" style="--cor:${p.cor}"><i>${String(k + 1).padStart(2, "0")}</i>${esc(p.nome)}</button></li>`).join("")}</ol>`;
  indice.querySelectorAll("[data-k]").forEach((el) => el.addEventListener("click", () => pelo(+el.dataset.k)));
  function ui() { indice.querySelectorAll("[data-k]").forEach((el) => el.classList.toggle("on", +el.dataset.k === aqui));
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
    if (modo !== "parada") return; const base = aqui;
    if (e.key === "Enter" && PARADAS[aqui] && PARADAS[aqui].texto && modo === "parada") { e.preventDefault(); abrirTexto(); }
    else if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) pelo(Math.min(n - 1, base + 1)); else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key) && base > 0) pelo(base - 1); });
  const rc = new T.Raycaster(), pt = new T.Vector2(); let down = null;
  canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener("pointerup", (e) => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 10 || modo !== "parada") return; pt.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); rc.setFromCamera(pt, camera);
    for (const [k, P] of PARADAS.entries()) if ((P.placas || []).some((m) => m.material.uniforms.uA.value > 0.3 && rc.intersectObject(m).length)) { if (k === aqui) abrirTexto(); else pelo(k); return; } });

  /* ---------- os créditos, como num jogo: olhando para o céu, os nomes sobem; no fim, a logo e o nome ---------- */
  const BLOCOS = [
    { t: "Família", itens: [["Avós", "Mary Land Rateke", "Fernando Rateke"], ["Tias", "Fernanda Rateke", "Caroline Rateke"], ["Tios", "Levi Galvão", "Daphne Binder"], ["Pais", "Rodrigo Cesar Rateke", "Greize de Jesus"], ["Irmãs", "Yasmim De Jesus", "Raquel Rateke"]] },
    { t: "Professores", itens: [["Linguagens", "Natali da Silva Rego"], ["Matemática e orientação da Iniciação Científica", "Wagner de Sousa Santos"], ["Programação no curso técnico e padrinho da turma", "Samuel Santini Fernandes"], ["e todos os professores do", "Colégio SESI de Florianópolis"]] },
    { t: "Equipe do AcousticBuild", itens: [["", "Maria Eduarda Tessari", "Julia Veríssimo", "Sara Rotenski Pereira"]] },
    { t: "Iniciação Científica em Matemática", itens: [["", "Ana Maria Clara Alves Bittencourt", "Naiara Alicia Broering Rech Farrell", "Lucas Ferrari", "Maria Eduarda dos Santos Bernardo", "Larissa Miranda Medeiros", "Vitor Cunha de Souza"]] },
    { t: "Amigos", itens: [["", "Cauã Canova", "Ana Maria Clara Alves Bittencourt", "Moana Astromecas Santiago", "Luana Lupi Vergara", "Ana Clara de Melo Dalma"]] },
    { t: "Modelos, texturas e imagens", itens: [["Ato 1, o Japão", "Poly Haven (CC0)"], ["Ato 2, a feira", "“Warehouse”, de Nicholas-3D (CC BY)", "estandes de fasih.lisan (CC BY)", "logos SESI e SENAI: Wikimedia Commons (CC BY-SA)", "experimentos: JaysonStauffer, KimTsyhanovskyi, topfrank2013, glowbox3d, Smoggybeard, eugen_vahrushin, TiSzma, SfDragonDojo, maxdragon, Proframe_Studios, ChubbyPanda (CC BY)"], ["Ato 3, a cidade", "prédios de 99.Miles (CC BY)", "letreiros de YD Visual (CC BY)", "inspirado no Cyber City Orion, de Adrian Red"], ["", "Modelos da Sketchfab, sob licença Creative Commons Atribuição 4.0"]] },
  ];
  const cred = document.getElementById("cred");
  cred.innerHTML = `<div class="faixa"></div><div class="rolo"><div class="abre"></div>${BLOCOS.map((b) => `<section><h3>${esc(b.t)}</h3>${b.itens.map(([papel, ...nomes]) => `<div class="it">${papel ? `<small>${esc(papel)}</small>` : ""}${nomes.map((n) => `<span${n.length > 40 ? ' class="mini"' : ""}>${esc(n)}</span>`).join("")}</div>`).join("")}</section>`).join("")}<div style="height:40vh"></div></div>
    <div class="fim" role="status"><div class="marca"><img src="/rateke-icone.svg" alt="">Fernando Rateke Neto</div><small>Portfólio · 3º ano · Colégio SESI</small><a href="/">Voltar ao começo</a></div>
    <button class="pular" type="button">Pular</button>`;
  const rolo = cred.querySelector(".rolo"), fimC = cred.querySelector(".fim");
  let credT = null; const DUR_C = Q.has("rapido") ? 8 : 48; // o tempo de andar o beco inteiro, devagar
  function comecarCreditos() { cred.classList.add("on"); cred.classList.remove("acabou"); fimC.classList.remove("on"); cred.querySelector(".faixa").style.opacity = 1; credT = performance.now(); }
  function pararCreditos() { credT = null; cred.classList.remove("on"); fimC.classList.remove("on"); }
  function acabarCreditos() { credT = -1; cred.classList.add("acabou"); fimC.classList.add("on"); rolo.style.transform = `translate(-50%, ${-rolo.offsetHeight}px)`; cred.querySelector(".faixa").style.opacity = 0.4; }
  cred.querySelector(".pular").addEventListener("click", acabarCreditos);
  function rolarCreditos() { if (credT == null || credT < 0) return; const u = (performance.now() - credT) / 1000 / DUR_C; rolo.style.transform = `translate(-50%, ${(-u * (rolo.offsetHeight - innerHeight * 0.3)).toFixed(1)}px)`; if (u >= 1) acabarCreditos(); }

  /* ---------- o controle pelo celular ---------- */
  // as ações têm tipo: "seguir" (o próximo lugar, um só), "abrir" (o texto daqui), "extra" (pular os créditos)
  function estado() { const P = PARADAS[aqui], ac = [];
    if (modo === "parada" && PARADAS[aqui + 1]) ac.push({ id: "ir:" + (aqui + 1), t: "Seguir: " + PARADAS[aqui + 1].nome, sub: "próximo lugar", tipo: "seguir" });
    if (P && P.texto && !aberto) ac.push({ id: "ler", t: "Ler o texto", sub: P.nome, tipo: "abrir" });
    if (P && P.id === "creditos" && credT != null && credT >= 0) ac.push({ id: "pular", t: "Pular para o fim", sub: "créditos", tipo: "extra" });
    return { place: aqui, id: P ? P.id : "neon", title: P ? P.nome : "A cidade do futuro", sub: aqui >= 0 ? (aqui + 1) + " de " + PARADAS.length : "", g: "Ato 3 · o futuro", back: aqui > 0, panel: !!aberto,
      music: !!(musica && !musica.paused), acoes: modo === "parada" ? ac : [] }; }
  function fazer(id) { if (querSom) somOn(); const [k, a] = id.split(":"); if (k === "ir") pelo(+a); else if (k === "ler") abrirTexto(); else if (k === "pular") acabarCreditos(); }
  N3.cena = () => scene; N3.torre = TORRE; N3.pelo = (k) => pelo(k); N3.dbg = () => ({ z: cam.p.z, credT, agora: performance.now(), modo, aqui }); N3.credito = (u) => { if (credT != null && credT >= 0) credT = performance.now() - u * DUR_C * 1000; }; // os três primeiros são para os testes
  N3.fazer = fazer; N3.estado = estado; N3.abrirTexto = abrirTexto;

  /* ---------- a chegada: o Pavilhão termina com o desenho da cidade aceso em néon (/comum/risco.js); a página abre nesse
     mesmo desenho, que pulsa enquanto a cidade carrega e some devagar com a cena ao vivo por baixo. ---------- */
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
    // o desenho some devagar e a cidade, viva, fica no lugar
    { const p = pose(k0); cam.p.copy(p.p); cam.yaw = p.yaw; cam.pitch = p.pitch; cam.fov = p.fov; aqui = k0; modo = "parada"; cabY = nivel(k0); chegouEm = clock.getElapsedTime(); if (PARADAS[k0] && PARADAS[k0].id === "agradecimentos") showT0 = chegouEm; aplicar(); ui(); if (PARADAS[k0] && PARADAS[k0].id === "creditos") comecarCreditos(); }
    requestAnimationFrame(() => requestAnimationFrame(() => entrada && entrada.classList.add("fim")));
    if (window.Ponte) Ponte.iniciar({ estado, fazer, fechar: fecharTexto, rolar: (dy) => { const c = texto.querySelector(".corpo"); if (c) c.scrollBy(0, dy); },
      lugares: () => PARADAS.map((P, k) => ({ i: k, id: "ir:" + k, t: P.nome, g: "Ato 3 · o futuro", sub: P.kj })),
      irLugar: (i) => pelo(i), voltar: () => { if (aberto) fecharTexto(); else if (aqui > 0) pelo(aqui - 1); },
      musica: () => somBtn.click(), creditos: () => pelo(PARADAS.findIndex((P) => P.id === "creditos")),
      inicio: () => { location.href = "/"; }, ocupado: () => !!mov || modo !== "parada" });
  })();
  // resolução automática: se a média de dois segundos passar de 30 ms por quadro, desenha com menos pixels
  let soma = 0, nq = 0, ajustes = 0;
  function frame() { const t = clock.getElapsedTime(), dt = Math.min(0.1, t - last); last = t;
    if (pronto) { tick(t, dt); rolarCreditos(); desenhar(); soma += dt; nq++;
      if (soma > 2) { const med = soma / nq; soma = 0; nq = 0; if (med > 0.03 && ajustes < 3 && !Q.has("filme")) { ajustes++; PR = Math.max(0.5, PR * 0.8); renderer.setPixelRatio(PR); resize(); } } }
    requestAnimationFrame(frame); }
  frame();
})();

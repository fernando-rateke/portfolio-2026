/* Ato 2: o Pavilhão SESI SENAI, uma feira de ciências. Um galpão de exposição ("Warehouse", de Nicholas-3D, CC BY)
   com um estande por matéria ("EXHIBITION STAND_221001", de fasih.lisan, CC BY, recolorido nas cores do SESI SENAI) e,
   no fundo, o estande maior da Iniciação Científica ("3d exhibition stand 014", de fasih.lisan, CC BY). Banners com os
   logos (SESI e SENAI 2024, Wikimedia Commons, CC BY-SA), tapete azul no corredor. Sem pessoas.
   A chegada é um vídeo (chegada.webm/mp4, gravado desta cena com ?filme): do céu da porta até a frente do pavilhão, pela
   porta, até o primeiro estande; a cena ao vivo assume no mesmo enquadramento.
   Paradas: os cinco estandes (Linguagens, Matemática, Ciências Humanas, Ciências da Natureza, Técnico, alternando os
   lados) e a Iniciação Científica. Da Iniciação, "Entrar na tela" leva ao Ato 3 (a cidade neon). */
(() => {
  const T = THREE, Q = new URLSearchParams(location.search);
  const M2 = (window.PAVILHAO = {});
  const FILME = Q.has("filme");
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  const canvas = document.getElementById("c");
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: FILME });
  renderer.setPixelRatio(FILME ? 1 : Math.min(devicePixelRatio || 1, 1)); renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92; renderer.debug.checkShaderErrors = Q.has("debug");
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 16 / 9, 0.05, 1500); camera.rotation.order = "YXZ";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tex = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
  const suave = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  let semente = 9; const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const U = { uT: { value: 0 }, uDia: { value: 1 } };

  /* ---------- as cores da marca (tiradas dos próprios logos de 2024) ---------- */
  const AZUL = "#0e4194", VERDE = "#68b42d", LARANJA = "#e8490f", CINZA = "#575656";
  const CORES = [LARANJA, AZUL, VERDE, AZUL, LARANJA];

  /* ---------- a planta da feira (o galpão tem 16 m por 46 m; o portão fica em z = 0) ---------- */
  const HX = 8, HL = 46.2, OLHO = 1.6;
  const ESTANDES = [{ lado: -1, z: -8 }, { lado: 1, z: -14 }, { lado: -1, z: -20 }, { lado: 1, z: -26 }, { lado: -1, z: -32 }];
  const IC_Z = -41.4, EST_S = 0.88, EST_X = 5.45; // o teto é curvo: 5 m no meio, 3 m nas laterais; os estandes ficam abaixo dele

  /* ---------- o céu lá fora: começa no céu da porta (noite e horizonte dourado) e vira um fim de tarde ---------- */
  const ceu = new T.Mesh(new T.SphereGeometry(900, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { uT: U.uT, uDia: U.uDia },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `uniform float uT, uDia; varying vec3 vD; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){ vec3 d = normalize(vD); float k = clamp(d.y / .75, 0., 1.);
        vec3 n = mix(vec3(1., .86, .63), vec3(.79, .64, .43), smoothstep(0., .08, k)); n = mix(n, vec3(.165, .184, .416), smoothstep(.08, .36, k)); n = mix(n, vec3(.043, .063, .188), smoothstep(.36, .72, k)); n = mix(n, vec3(.02, .03, .086), smoothstep(.72, 1., k));
        vec3 m = mix(vec3(1., .78, .55), vec3(.95, .62, .5), smoothstep(0., .07, k)); m = mix(m, vec3(.42, .45, .72), smoothstep(.07, .4, k)); m = mix(m, vec3(.12, .16, .38), smoothstep(.4, 1., k));
        vec3 c = mix(n, m, uDia);
        vec2 g = vec2(atan(d.z, d.x) * 180., asin(clamp(d.y, -1., 1.)) * 180.); c += step(.9965, h(floor(g))) * smoothstep(.05, .35, d.y) * (1. - uDia * .7) * vec3(.9);
        c = mix(c, vec3(.32, .26, .3), smoothstep(0., -.05, d.y));
        gl_FragColor = vec4(c, 1.); }` }));
  ceu.renderOrder = -10; ceu.frustumCulled = false; scene.add(ceu);
  scene.fog = new T.Fog("#0a0e18", 30, 140);

  /* ---------- luz: um pavilhão de feira à noite: galpão escuro, os estandes acesos por refletores, faixas de luz
     azul e laranja nos arcos do teto (nada de salão todo branco) ---------- */
  const hemi = new T.HemisphereLight("#9fb4e0", "#141824", 0.42); scene.add(hemi);
  { const env = new T.Scene(); env.background = new T.Color("#1a1f2c"); const cx = (cor, x, y, z, w, h, d) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: cor })); m.position.set(x, y, z); env.add(m); };
    for (let z = -20; z <= 20; z += 8) cx("#ffffff", 0, 6, z, 12, 0.3, 1); cx("#0e1118", 0, -4, 0, 40, 0.2, 40); cx("#3a6cff", -12, 2, 0, 0.3, 4, 30); cx("#ff7a2a", 12, 2, 0, 0.3, 4, 30);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.02).texture; }

  /* ---------- carregamento ---------- */
  const veu = document.getElementById("veu"), barra = veu.querySelector(".linha i");
  T.DefaultLoadingManager.onProgress = (u, a, b) => { barra.style.width = ((a / Math.max(b, 1)) * 100).toFixed(0) + "%"; };
  const loader = new T.GLTFLoader(); if (window.MeshoptDecoder) loader.setMeshoptDecoder(window.MeshoptDecoder);
  const carregar = (u) => new Promise((ok) => loader.load(u, (g) => ok(g.scene), undefined, () => ok(null)));
  const imagem = (u) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = u; });
  // troca o vermelho de uma textura por outra cor, mantendo o claro e o escuro (os estandes vêm vermelhos)
  function recolorir(t, cor) { if (!t || !t.image) return t; const im = t.image, c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d"); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), a = d.data, k = new T.Color(cor);
    for (let i = 0; i < a.length; i += 4) { const r = a[i], gg = a[i + 1], b = a[i + 2]; const ver = r - Math.max(gg, b); if (ver > 40) { const f = Math.min(1, ver / 120), l = r / 255; a[i] = a[i] * (1 - f) + k.r * 255 * l * f * 1.1; a[i + 1] = gg * (1 - f) + k.g * 255 * l * f * 1.1; a[i + 2] = b * (1 - f) + k.b * 255 * l * f * 1.1; } }
    g.putImageData(d, 0, 0); const nt = new T.CanvasTexture(c); nt.encoding = T.sRGBEncoding; nt.flipY = t.flipY; nt.wrapS = t.wrapS; nt.wrapT = t.wrapT; nt.repeat.copy(t.repeat); nt.offset.copy(t.offset); nt.anisotropy = 8; return nt; }

  /* ---------- os textos da Iniciação Científica: as palavras do Fernando (do texto de agradecimentos) ---------- */
  function textosIC() { const ag = (window.TEXTOS_NEON && window.TEXTOS_NEON.agradecimentos) || []; const out = { ic: [], wagner: "", equipe: [] };
    let dentro = false; for (const [k, v] of ag) { if (k === "h") { dentro = /Inicia/.test(v); continue; } if (/^Ao professor Wagner/.test(v)) out.wagner = v; if (dentro) (/^(Um agradecimento|Também gostaria)/.test(v) ? out.equipe : out.ic).push(v); }
    return out; }

  /* ---------- peças desenhadas no canvas: faixas, placas, cartazes ---------- */
  let LOGO = { sesi: null, senai: null };
  const logoEm = (c, im, x, y, h) => { if (!im) return 0; const w = (im.width / im.height) * h; c.drawImage(im, x, y, w, h); return w; };
  function faixaTopo(nome, num, cor) { return tex(2400, 132, (c, w, h) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h); c.fillStyle = cor; c.fillRect(0, h - 12, w, 12);
      logoEm(c, LOGO.sesi, 30, 14, h - 36); const ws = LOGO.senai ? (LOGO.senai.width / LOGO.senai.height) * (h - 36) : 0; logoEm(c, LOGO.senai, w - 30 - ws, 14, h - 36);
      c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = cor; c.font = "800 70px Archivo, sans-serif"; c.fillText(nome.toUpperCase(), w / 2, h / 2 - 4);
      const larg = c.measureText(nome.toUpperCase()).width; c.fillStyle = CINZA; c.font = "600 34px Archivo, sans-serif"; c.textAlign = "right"; c.fillText(num, w / 2 - larg / 2 - 30, h / 2 - 2); }); }
  function balcao(nome, sigla, cor) { return tex(600, 220, (c, w, h) => { c.fillStyle = cor; c.fillRect(0, 0, w, h); c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle";
      c.font = "800 64px Archivo, sans-serif"; c.fillText(sigla, w / 2, h * 0.42); c.font = "600 28px Archivo, sans-serif"; c.fillText(nome, w / 2, h * 0.75); }); }
  function placaSuspensa(nome, num, cor) { return tex(1024, 300, (c, w, h) => { c.fillStyle = cor; c.fillRect(0, 0, w, h); c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle";
      c.font = "600 40px Archivo, sans-serif"; c.fillText(num, w / 2, 70); c.font = "800 104px Archivo, sans-serif"; let fs = 104; while (c.measureText(nome).width > w - 60 && fs > 40) { fs -= 6; c.font = `800 ${fs}px Archivo, sans-serif`; } c.fillText(nome, w / 2, 180); }); }
  function quebrar(c, t, max) { const ps = String(t).split(/\s+/), out = []; let l = ""; for (const p of ps) { const x = l ? l + " " + p : p; if (c.measureText(x).width > max && l) { out.push(l); l = p; } else l = x; } if (l) out.push(l); return out; }
  // o cartaz de uma atividade: a imagem à esquerda (ou uma forma na cor da matéria) e o título à direita
  // o quadro de uma atividade: a imagem inteira (sem cortar) sobre um fundo feito dela mesma, borrado; o título embaixo
  function cartaz(mat, at, j, cor, img) { return tex(1200, 950, (c, w, h) => { c.fillStyle = "#0d1426"; c.fillRect(0, 0, w, h);
      const ih = Math.round(h * 0.64);
      if (img) { const sf = Math.max(w / img.width, ih / img.height); c.save(); c.beginPath(); c.rect(0, 0, w, ih); c.clip(); c.filter = "blur(30px) brightness(.45)"; c.drawImage(img, (w - img.width * sf) / 2, (ih - img.height * sf) / 2, img.width * sf, img.height * sf); c.filter = "none";
          const s2 = Math.min((w - 60) / img.width, (ih - 50) / img.height); c.drawImage(img, (w - img.width * s2) / 2, (ih - img.height * s2) / 2, img.width * s2, img.height * s2); c.restore(); }
      else { const g = c.createLinearGradient(0, 0, w, ih); g.addColorStop(0, cor); g.addColorStop(1, "#0d1426"); c.fillStyle = g; c.fillRect(0, 0, w, ih);
        c.strokeStyle = "rgba(255,255,255,.14)"; c.lineWidth = 2; for (let x = 40; x < w; x += 60) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, ih); c.stroke(); } for (let y = 40; y < ih; y += 60) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
        c.fillStyle = "#ffffff"; c.font = "800 210px Archivo, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(mat.sigla || "", w / 2, ih * 0.44); c.font = "600 40px Archivo, sans-serif"; c.fillText(mat.nome || "", w / 2, ih * 0.78); c.textAlign = "left"; }
      c.fillStyle = "#ffffff"; c.fillRect(0, ih, w, h - ih); c.fillStyle = cor; c.fillRect(0, ih, w, 12);
      c.textBaseline = "alphabetic"; c.fillStyle = cor; c.font = "700 30px Archivo, sans-serif"; c.fillText(`${(mat.nome || "").toUpperCase()} · ATIVIDADE ${j + 1}`, 50, ih + 66);
      let fs = 66; c.font = `800 ${fs}px Archivo, sans-serif`; let ls = quebrar(c, at.titulo || "", w - 100); while (ls.length > 2 && fs > 36) { fs -= 4; c.font = `800 ${fs}px Archivo, sans-serif`; ls = quebrar(c, at.titulo || "", w - 100); }
      c.fillStyle = "#16203f"; ls.slice(0, 2).forEach((l, k) => c.fillText(l, 50, ih + 66 + 18 + fs + k * fs * 1.05));
      c.fillStyle = CINZA; c.font = "600 28px Archivo, sans-serif"; c.fillText("Toque para abrir  →", 50, h - 34); }); }
  function banner(txt) { return tex(1800, 330, (c, w, h) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h); c.fillStyle = AZUL; c.fillRect(0, 0, w, 16); c.fillStyle = VERDE; c.fillRect(0, h - 16, w * 0.5, 16); c.fillStyle = LARANJA; c.fillRect(w * 0.5, h - 16, w * 0.5, 16);
      const hl = 120, ws = logoEm(c, LOGO.sesi, 60, (h - hl) / 2, hl); const wn = LOGO.senai ? (LOGO.senai.width / LOGO.senai.height) * hl : 0; logoEm(c, LOGO.senai, w - 60 - wn, (h - hl) / 2, hl);
      const livre = w - 120 - ws - wn - 80; let fs = 76; c.font = `800 ${fs}px Archivo, sans-serif`; while (c.measureText(txt).width > livre && fs > 30) { fs -= 4; c.font = `800 ${fs}px Archivo, sans-serif`; }
      c.fillStyle = AZUL; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, (60 + ws + w - 60 - wn) / 2, h / 2 + 4); }); }

  const corte = new T.Plane(V3(0, -1, 0), 4.62); // acima do teto, o teto some (a câmera desce para dentro do pavilhão)
  /* ---------- montar a feira ---------- */
  const alvos = [], paradas = [], telas = [];
  let telaIC = null, dados = { materias: [] }, IC = textosIC();
  async function montar() {
    const [galpao, est, icm, d, sesi, senai] = await Promise.all([carregar("/pavilhao/feira/galpao.glb"), carregar("/pavilhao/feira/estande.glb"), carregar("/pavilhao/feira/ic.glb"),
      fetch("/pavilhao/atividades.json").then((r) => r.json()).catch(() => ({ materias: [] })), imagem("/pavilhao/img/sesi.png"), imagem("/pavilhao/img/senai.png"),
      document.fonts ? Promise.all(["800 80px Archivo", "700 40px Archivo", "500 30px Archivo"].map((f) => document.fonts.load(f).catch(() => 0))) : 0]);
    dados = d || dados; LOGO = { sesi, senai }; IC = textosIC();
    // o galpão: estrutura clara, piso de feira, luzes acesas
    if (galpao) { galpao.position.set(-HX, 0, 0); galpao.traverse((o) => { if (!o.isMesh) return; const n = o.material.name;
        if (n === "Metal") { o.material = new T.MeshStandardMaterial({ color: "#3a404c", roughness: 0.6, metalness: 0.45, map: o.material.map || null, envMapIntensity: 0.6, clippingPlanes: [corte] }); }
        if (n === "Emissive") { o.visible = false; }
        if (n === "WetConcrete") { o.material = new T.MeshStandardMaterial({ color: "#191c24", roughness: 0.28, metalness: 0.1, envMapIntensity: 1.1 }); } });
      scene.add(galpao); }
    // o tapete do corredor (azul, com as bordas verde e laranja da marca) e o chão lá fora
    const tapete = new T.Mesh(new T.PlaneGeometry(3.4, HL - 4), new T.MeshStandardMaterial({ map: tex(128, 2048, (c, w, h) => { c.fillStyle = "#123a7e"; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; c.fillRect(Math.random() * w, Math.random() * h, 1, 2); } c.fillStyle = VERDE; c.fillRect(0, 0, 5, h); c.fillStyle = LARANJA; c.fillRect(w - 5, 0, 5, h); }), color: "#c8d0e0", roughness: 1 }));
    tapete.rotation.x = -Math.PI / 2; tapete.position.set(0, 0.006, -HL / 2 + 1); scene.add(tapete);
    const praca = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshStandardMaterial({ color: "#07090f", roughness: 0.9, envMapIntensity: 0.1 })); praca.rotation.x = -Math.PI / 2; praca.position.set(0, -0.02, 150); scene.add(praca);
    // faixas de luz nos arcos do teto (seguem a curva do galpão) e fitas de LED nas bordas do corredor
    { const perfil = [[0, 3], [1, 3.79], [2, 4.11], [3, 4.38], [4, 4.6], [5, 4.78], [6, 4.9], [7, 4.98], [8, 5], [9, 4.98], [10, 4.9], [11, 4.78], [12, 4.6], [13, 4.38], [14, 4.11], [15, 3.79], [16, 3]];
      const arco = new T.CatmullRomCurve3(perfil.map(([x, y]) => V3(x - HX, y - 0.14, 0))), geo = new T.TubeGeometry(arco, 64, 0.035, 6, false);
      const mA = new T.MeshBasicMaterial({ color: new T.Color("#5f8cff").multiplyScalar(1.6), fog: false }), mL = new T.MeshBasicMaterial({ color: new T.Color("#ff8a3a").multiplyScalar(1.6), fog: false });
      // cada arco com o seu material: uma onda de luz corre pelo teto, da entrada até a Iniciação, sem parar
      for (let z = -1.5, i = 0; z > -45; z -= 4.5, i++) { const m = (i % 3 === 1 ? mL : mA).clone(), base = m.color.clone(); const a = new T.Mesh(geo, m); a.position.z = z; scene.add(a);
        animar.push((t) => { const w = Math.pow(0.5 + 0.5 * Math.sin(t * 1.8 - i * 0.75), 4); m.color.copy(base).multiplyScalar(0.5 + 1.1 * w); }); }
      const led = new T.MeshBasicMaterial({ color: new T.Color("#7fb0ff").multiplyScalar(1.4) });
      for (const x of [-1.75, 1.75]) { const f = new T.Mesh(new T.BoxGeometry(0.04, 0.012, HL - 4), led); f.position.set(x, 0.012, -HL / 2 + 1); scene.add(f); } }
    // refletores: cada estande aceso de cima, como numa feira
    const refletor = (x, z, alvoX, cor = "#fff1dc", i = 2.4) => { const l = new T.SpotLight(cor, i, 16, 0.62, 0.55, 1.2); l.position.set(x, 4.6, z); l.target.position.set(alvoX, 1.2, z); scene.add(l, l.target); };
    for (const E of ESTANDES) refletor(E.lado * 1.2, E.z, E.lado * 6.5);
    refletor(0, IC_Z + 4, 0, "#eaf2ff", 3.2); scene.children.at(-2).target.position.set(-0.5, 1.4, IC_Z);
    // os cinco estandes
    const mats = (dados.materias || []).slice(0, 5);
    for (const [k, mat] of mats.entries()) await estande(est, mat, k);
    // a Iniciação Científica
    await estandeIC(icm);
    // banners suspensos sobre o corredor, bandeiras e o totem da entrada
    { const lm = new T.MeshBasicMaterial({ color: new T.Color(2.2, 2.2, 2.1) }); for (let z = -3; z > -40; z -= 3.5) { const l = new T.Mesh(new T.BoxGeometry(1.1, 0.06, 0.5), lm); l.position.set(0, 4.5, z); scene.add(l); } }
    for (const z of [-4, -17, -30]) for (const s of [1, -1]) { const b = new T.Mesh(new T.PlaneGeometry(5, 0.92), new T.MeshBasicMaterial({ map: banner("Pavilhão SESI SENAI"), toneMapped: true, side: T.FrontSide })); b.position.set(0, 3.55, z - s * 0.01); b.rotation.y = s > 0 ? 0 : Math.PI; scene.add(b); }
    for (const [x, z, cor] of [[-2.6, -1.6, AZUL], [2.6, -1.6, VERDE], [-3.4, -38.2, LARANJA], [3.4, -38.2, AZUL]]) { const g = new T.Group(); const pau = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 3.1, 8), new T.MeshStandardMaterial({ color: "#9aa0a8", metalness: 0.7, roughness: 0.4 })); pau.position.y = 1.55; g.add(pau);
      const pano = new T.Mesh(new T.PlaneGeometry(0.75, 2.4), new T.MeshStandardMaterial({ map: tex(240, 768, (c, w, h) => { c.fillStyle = cor; c.fillRect(0, 0, w, h); c.fillStyle = "#ffffff"; c.fillRect(16, 30, w - 32, 140); logoEm(c, x < 0 ? LOGO.sesi : LOGO.senai, 24, 64, 60); c.save(); c.translate(w / 2, h * 0.62); c.rotate(-Math.PI / 2); c.fillStyle = "#ffffff"; c.font = "800 70px Archivo, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(x < 0 ? "SESI" : "SENAI", 0, 0); c.restore(); }), side: T.DoubleSide, roughness: 0.9 }));
      pano.position.set(0.39, 1.85, 0); g.add(pano); g.position.set(x, 0, z); g.rotation.y = x < 0 ? -0.5 : Math.PI + 0.5; scene.add(g); }
    // a fachada: o nome do pavilhão em cima do portão, os logos e luzes
    { const f = new T.Mesh(new T.PlaneGeometry(11, 2.0), new T.MeshBasicMaterial({ map: banner("Pavilhão SESI SENAI"), toneMapped: false, color: new T.Color(1.15, 1.15, 1.15) })); f.position.set(0, 4.05, 0.08); scene.add(f);
      for (const x of [-6.6, 6.6]) { const p = new T.PointLight("#ffe2c0", 1.4, 14, 2); p.position.set(x, 3.5, 2.5); scene.add(p); } }
    await exposicoes();
    // poeira subindo devagar na luz dos refletores (pontinhos, tudo no shader)
    { const N = 700, pos = new Float32Array(N * 3), fase = new Float32Array(N); for (let i = 0; i < N; i++) { pos.set([(rnd() - 0.5) * 15, rnd() * 4.4, -rnd() * 44], i * 3); fase[i] = rnd(); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("fase", new T.BufferAttribute(fase, 1));
      const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: U.uT },
        vertexShader: `attribute float fase; uniform float uT; varying float vA; void main(){ vec3 p = position; p.y = mod(p.y + uT * (.05 + fase * .08), 4.4); p.x += sin(uT * .3 + fase * 30.) * .3; p.z += cos(uT * .25 + fase * 20.) * .3;
          vec4 mv = modelViewMatrix * vec4(p, 1.); vA = (.35 + .65 * fase) * smoothstep(0., .6, p.y) * smoothstep(4.4, 3.6, p.y); gl_PointSize = min(5., (1. + fase * 1.6) * 18. / -mv.z); vA *= smoothstep(1., 3., -mv.z); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .86, .62) * vA * smoothstep(.5, 0., d) * .45, 1.); }` });
      const pts = new T.Points(g, m); pts.frustumCulled = false; scene.add(pts); }
    // feixes de luz varrendo o pavilhão a partir do teto, como numa abertura de feira
    { const geo = new T.ConeGeometry(0.9, 4.4, 20, 1, true); geo.translate(0, -2.2, 0);
      const fm = (cor) => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uC: { value: new T.Color(cor) } },
        vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        fragmentShader: `uniform vec3 uC; varying vec2 vU; void main(){ float a = vU.y * .16 * smoothstep(0., .25, vU.y); gl_FragColor = vec4(uC * a, 1.); }` });
      [[-1.2, -6, "#7fb0ff"], [1.2, -15, "#ffb36a"], [-1.2, -24, "#9fe06a"], [1.2, -33, "#7fb0ff"], [0, -39, "#ffffff"]].forEach(([x, z, cor], i) => {
        const c = new T.Mesh(geo, fm(cor)); c.position.set(x, 4.55, z); scene.add(c); animar.push((t) => { c.rotation.set(0.38 * Math.sin(t * 0.45 + i * 1.3), 0, 0.42 * Math.cos(t * 0.37 + i * 2.1)); }); }); }
  }
  /* ---------- a feira de verdade: entre os estandes, mesas e pedestais com experimentos (modelos prontos do Sketchfab,
     CC BY, ver CREDITOS.txt): braço robótico, bobina de Tesla soltando faíscas, telescópio, turbina eólica girando,
     bancada de laboratório com microscópio, vidraria e impressora 3D, globo, sistema solar e o DNA suspenso
     sobre o corredor. Cada um com a sua luz e uma plaquinha. ---------- */
  const animar = [];
  const carregarG = (u) => new Promise((ok) => loader.load(u, (g) => ok(g), undefined, () => ok(null)));
  // põe o modelo com a altura pedida, apoiado em y0 e centrado em x, z
  function assentar(o, alto, x, y0, z, ry = 0) { const b = new T.Box3().setFromObject(o), s = alto / Math.max(1e-6, b.max.y - b.min.y); o.scale.multiplyScalar(s);
    o.rotation.y = ry; o.updateMatrixWorld(true); const b2 = new T.Box3().setFromObject(o), c = b2.getCenter(V3(0, 0, 0)); o.position.x += x - c.x; o.position.z += z - c.z; o.position.y += y0 - b2.min.y; scene.add(o); return o; }
  const grafite = new T.MeshStandardMaterial({ color: "#232833", roughness: 0.45, metalness: 0.35 });
  function pedestal(x, z, w, h, d, cor) { const p = new T.Mesh(new T.BoxGeometry(w, h, d), grafite); p.position.set(x, h / 2, z); scene.add(p);
    const fita = new T.Mesh(new T.BoxGeometry(w + 0.01, 0.03, d + 0.01), new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(1.7) })); fita.position.set(x, h - 0.04, z); scene.add(fita); return h; }
  function plaquinha(x, z, ry, titulo, sub, cor) { const t = tex(640, 260, (c, w, h) => { c.fillStyle = "#0d1322"; c.fillRect(0, 0, w, h); c.fillStyle = cor; c.fillRect(0, 0, 14, h);
      c.fillStyle = "#ffffff"; c.font = "800 62px Archivo, sans-serif"; c.textBaseline = "alphabetic"; c.fillText(titulo, 46, 112, w - 80); c.fillStyle = "rgba(255,255,255,.72)"; c.font = "500 34px Archivo, sans-serif"; c.fillText(sub, 46, 178, w - 80); });
    const g = new T.Group(); const haste = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 1.0, 8), grafite); haste.position.y = 0.5; g.add(haste);
    const pl = new T.Mesh(new T.PlaneGeometry(0.56, 0.23), new T.MeshBasicMaterial({ map: t })); pl.position.y = 1.08; pl.rotation.x = -0.35; g.add(pl); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); }
  function foco(x, z, alvo, cor = "#fff1dc", i = 2.2, ang = 0.5) { const l = new T.SpotLight(cor, i, 12, ang, 0.6, 1.3); l.position.set(x, 4.3, z); l.target.position.copy(alvo); scene.add(l, l.target); }
  async function exposicoes() {
    const nomes = ["robo", "tesla", "telescopio", "turbina", "microscopio", "vidraria", "impressora", "globo", "orrery", "dna", "planta"];
    const G = Object.fromEntries(await Promise.all(nomes.map(async (n) => [n, await carregarG(`/pavilhao/feira/obj/${n}.glb`)])));
    const cena = (n) => (G[n] ? G[n].scene : null);
    const virado = (lado) => (lado < 0 ? Math.PI / 2 : -Math.PI / 2); // de frente para o corredor
    // braço robótico (Técnico / SENAI): à esquerda, no vão entre Linguagens e Ciências Humanas, mexendo devagar
    if (cena("robo")) { const h = pedestal(-5.4, -14, 1.3, 0.7, 1.3, LARANJA); const r = assentar(cena("robo"), 1.55, -5.4, h, -14, virado(-1)); const ry0 = r.rotation.y;
      animar.push((t) => { r.rotation.y = ry0 + Math.sin(t * 0.6) * 0.6; }); plaquinha(-3.95, -12.9, Math.PI / 2 - 0.3, "Robótica industrial", "braço de 6 eixos · SENAI", LARANJA); foco(-3.6, -14, V3(-5.4, 1.4, -14), "#ffe9cf", 2.4); }
    // bobina de Tesla numa gaiola, à esquerda entre Ciências Humanas e o Técnico, com faíscas
    if (cena("tesla")) { const t2 = assentar(cena("tesla"), 2.3, -5.6, 0.02, -26); const topo = new T.Box3().setFromObject(t2).max.y;
      const gaiola = new T.Mesh(new T.CylinderGeometry(1.05, 1.05, 2.7, 24, 6, true), new T.MeshStandardMaterial({ color: "#9aa3ad", wireframe: true, metalness: 0.8, roughness: 0.3 })); gaiola.position.set(-5.6, 1.35, -26); scene.add(gaiola);
      const nf = 6, pts = new Float32Array(nf * 7 * 2 * 3), geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pts, 3));
      const raio = new T.LineSegments(geo, new T.LineBasicMaterial({ color: new T.Color(1.6, 1.3, 3.2), toneMapped: false, transparent: true })); scene.add(raio);
      const brilho = new T.PointLight("#9a7bff", 0, 6, 2); brilho.position.set(-5.6, topo, -26); scene.add(brilho); let prox = 0;
      animar.push((t) => { if (t < prox) return; prox = t + 0.06 + Math.random() * 0.12; const on = Math.random() < 0.7; raio.visible = on; brilho.intensity = on ? 1.5 + Math.random() * 1.5 : 0; if (!on) return; let k = 0;
        for (let f = 0; f < nf; f++) { let x = -5.6, y = topo - 0.1, z = -26; const a = Math.random() * Math.PI * 2, el = (Math.random() - 0.3) * 1.2, L = 0.85 + Math.random() * 0.2;
          for (let s = 0; s < 7; s++) { const u = (s + 1) / 7; const nx = -5.6 + Math.cos(a) * L * u + (Math.random() - 0.5) * 0.12, ny = topo - 0.1 + el * u * 0.6 + (Math.random() - 0.5) * 0.12, nz = -26 + Math.sin(a) * L * u + (Math.random() - 0.5) * 0.12;
            pts.set([x, y, z, nx, ny, nz], k); k += 6; x = nx; y = ny; z = nz; } }
        geo.attributes.position.needsUpdate = true; });
      plaquinha(-4.0, -24.9, Math.PI / 2 - 0.3, "Bobina de Tesla", "alta tensão e ressonância", AZUL); foco(-3.6, -26, V3(-5.6, 1.2, -26), "#cfd8ff", 1.6); }
    // telescópio, à direita entre Matemática e Ciências da Natureza, apontado para o teto
    if (cena("telescopio")) { pedestal(5.7, -20, 1.4, 0.12, 1.4, AZUL); assentar(cena("telescopio"), 1.85, 5.7, 0.12, -20, virado(1) + 0.6);
      plaquinha(4.1, -18.9, -Math.PI / 2 + 0.3, "Telescópio refletor", "astronomia · Ciências da Natureza", VERDE); foco(3.6, -20, V3(5.7, 1.0, -20), "#fff1dc", 2.0); }
    // a turbina eólica na entrada, à direita, girando com uma plaquinha de energia
    if (G.turbina) { const tb = assentar(G.turbina.scene, 3.1, 5.6, 0.02, -5.2, virado(1)); if (G.turbina.animations.length) { const mx2 = new T.AnimationMixer(tb); for (const c of G.turbina.animations) mx2.clipAction(c).play(); animar.push((t, dt) => mx2.update(dt)); }
      plaquinha(4.0, -4.2, -Math.PI / 2 + 0.3, "Energia eólica", "do vento para a tomada", VERDE); foco(3.7, -5.2, V3(5.6, 1.6, -5.2), "#fff1dc", 1.8, 0.6); }
    // a bancada de laboratório à direita, entre o Técnico e a Iniciação: microscópio, vidraria e impressora 3D
    { const bx = 5.8, bz = -34.2; const tampo = new T.Mesh(new T.BoxGeometry(1.1, 0.06, 3.0), new T.MeshStandardMaterial({ color: "#e9ecef", roughness: 0.35 })); tampo.position.set(bx, 0.92, bz); scene.add(tampo);
      const base = new T.Mesh(new T.BoxGeometry(1.0, 0.89, 2.9), grafite); base.position.set(bx, 0.445, bz); scene.add(base);
      const fita = new T.Mesh(new T.BoxGeometry(0.01, 0.03, 2.9), new T.MeshBasicMaterial({ color: new T.Color(VERDE).multiplyScalar(1.7) })); fita.position.set(bx - 0.51, 0.86, bz); scene.add(fita);
      if (cena("microscopio")) assentar(cena("microscopio"), 0.42, bx, 0.95, bz - 0.9, virado(1));
      if (cena("vidraria")) { const vd = assentar(cena("vidraria"), 0.26, bx, 0.95, bz + 0.05, virado(1)); vd.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; o.material.emissive = new T.Color(VERDE); o.material.emissiveIntensity = 0.45; } }); }
      if (cena("impressora")) assentar(cena("impressora"), 0.5, bx, 0.95, bz + 0.95, virado(1));
      plaquinha(4.55, -32.4, -Math.PI / 2 + 0.3, "Laboratório", "microscopia, química e impressão 3D", VERDE); foco(4.0, bz, V3(bx, 0.95, bz), "#fff6e8", 2.0, 0.6); }
    // o globo na entrada, à esquerda, girando devagar (Ciências Humanas)
    if (cena("globo")) { const h = pedestal(-5.4, -2.4, 0.9, 0.85, 0.9, VERDE); const gl = assentar(cena("globo"), 0.75, -5.4, h, -2.4, 0); const ry = gl.rotation.y; animar.push((t) => { gl.rotation.y = ry + t * 0.2; });
      plaquinha(-4.2, -3.4, Math.PI / 2 - 0.3, "Globo terrestre", "geografia · Ciências Humanas", VERDE); foco(-3.7, -2.4, V3(-5.4, 1.1, -2.4), "#fff1dc", 1.4, 0.55); }
    // o sistema solar girando ao lado da Iniciação Científica
    if (cena("orrery")) { const h = pedestal(4.6, -41.4, 1.0, 0.95, 1.0, AZUL); const o = assentar(cena("orrery"), 0.75, 4.6, h, -41.4); const ry = o.rotation.y; animar.push((t) => { o.rotation.y = ry + t * 0.15; });
      plaquinha(3.6, -39.9, -Math.PI / 2 + 0.5, "Sistema solar", "modelo mecânico (planetário)", AZUL); foco(3.4, -41.4, V3(4.6, 1.2, -41.4), "#fff1dc", 1.6); }
    // o DNA suspenso sobre o corredor, girando devagar
    if (cena("dna")) { const d = cena("dna"); const b = new T.Box3().setFromObject(d), L = b.max.z - b.min.z, s = 5.4 / L; d.scale.multiplyScalar(s); d.updateMatrixWorld(true);
      const piv = new T.Group(); const c = new T.Box3().setFromObject(d).getCenter(V3(0, 0, 0)); d.position.sub(c); piv.add(d); piv.position.set(0, 4.05, -9.1); scene.add(piv);
      d.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive = new T.Color("#5f8cff"); o.material.emissiveIntensity = 0.35; } });
      animar.push((t) => { piv.rotation.z = t * 0.25; }); }
    // plantas nos cantos dos estandes, para a feira não ficar só de cenário
    if (cena("planta")) { const base = cena("planta"); for (const [x, z] of [[-6.7, -0.9], [4.1, -9.6], [-4.1, -15.6], [4.1, -21.6], [-4.1, -27.6], [4.1, -30.6], [-2.3, -38.6], [2.3, -38.6]]) assentar(base.clone(true), 1.05, x, 0, z, rnd() * 6); }
  }
  async function estande(modelo, mat, k) {
    if (!modelo) return; const E = ESTANDES[k], cor = CORES[k], g = modelo.clone(true);
    g.traverse((o) => { if (!o.isMesh) return; const n = o.material.name;
      if (/Text00|web_panel|panel_poster|rack_shelves/.test(n)) { o.visible = false; return; }
      if (/white_contruction|Floor_red|backwall_image|MH_lamp|led_strip/.test(n)) { const m = o.material.clone(); if (/white_contruction/.test(n)) m.color = new T.Color(cor).lerp(new T.Color("#141a28"), 0.42); if (m.map) m.map = recolorir(m.map, cor); if (m.emissiveMap) m.emissiveMap = recolorir(m.emissiveMap, cor); if (/Floor_red/.test(n)) { m.map = null; m.emissiveMap = null; m.color = new T.Color(cor).multiplyScalar(0.55); m.roughness = 0.95; } o.material = m; }
      if (n === "material") o.userData.tela = true; });
    const x = E.lado * EST_X; g.scale.setScalar(EST_S); g.position.set(x, 0, E.z); g.rotation.y = -E.lado * Math.PI / 2; scene.add(g);
    const st = { mat, k, E, cor, quadros: [], grupo: g }; paradas[k] = st; mat.cor = cor;
    const em = (obj, lx, ly, lz) => { obj.position.set(lx, ly, lz); g.add(obj); return obj; };
    // a faixa de cima com os logos e o nome, o balcão e a placa suspensa
    em(new T.Mesh(new T.PlaneGeometry(9.4, 0.52), new T.MeshBasicMaterial({ map: faixaTopo(mat.nome || "", String(k + 1).padStart(2, "0"), cor), toneMapped: false })), 0, 3.42, -1.405);
    em(new T.Mesh(new T.PlaneGeometry(1.5, 0.55), new T.MeshBasicMaterial({ map: balcao(mat.nome || "", mat.sigla || "", cor) })), 0, 0.62, 1.645);
    // os dois cartazes das atividades, na parede do fundo
    const acts = (mat.atividades || []).slice(0, 2);
    for (const [j, at] of acts.entries()) { const img = at.imagem ? await imagem(at.imagem) : null;
      const p = new T.Mesh(new T.PlaneGeometry(2.48, 1.96), new T.MeshBasicMaterial({ map: cartaz(mat, at, j, cor, img) })); em(p, j ? 3.38 : -3.38, 2.02, -1.08); // na frente dos spots e cobrindo o painel inteiro
      const a = { obj: p, mat, at, k, j, nome: at.titulo, img }; alvos.push(a); st.quadros[j] = a; }
    // a tela do meio: o painel da matéria (sigla, nome e as duas atividades), como a tela de um estande de feira
    let telaM = null; g.traverse((o) => { if (o.userData.tela) telaM = o; });
    if (telaM) telaM.visible = false; // a TV do modelo mapeia só um pedaço da imagem: entra uma tela nossa no lugar
    em(new T.Mesh(new T.PlaneGeometry(1.24, 0.72), new T.MeshBasicMaterial({ toneMapped: false, map: tex(1024, 595, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#0b1230"); gr.addColorStop(1, "#16224d"); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.fillStyle = cor; c.fillRect(0, h - 14, w, 14); c.textBaseline = "alphabetic"; c.fillStyle = cor; c.font = "700 34px Archivo, sans-serif"; c.fillText(String(k + 1).padStart(2, "0") + " · " + (mat.sigla || ""), 60, 90);
      c.fillStyle = "#ffffff"; c.font = "800 92px Archivo, sans-serif"; c.fillText(mat.nome || "", 60, 200, w - 120);
      c.font = "500 34px Archivo, sans-serif"; c.fillStyle = "rgba(255,255,255,.82)"; (mat.atividades || []).slice(0, 2).forEach((a, i2) => c.fillText((i2 + 1) + "  " + (a.titulo || ""), 60, 300 + i2 * 60, w - 120)); }) })), 0, 2.21, -1.27);
  }
  const cartazTV = (img, mat, j, cor) => tex(640, 420, (c, w, h) => { c.fillStyle = "#0b1230"; c.fillRect(0, 0, w, h);
    if (img) { const s = Math.max(w / img.width, h / img.height); c.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s); }
    else { c.fillStyle = cor; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "800 120px Archivo, sans-serif"; c.fillText(mat.sigla || "", w / 2, h * 0.42); c.font = "600 44px Archivo, sans-serif"; c.fillText("atividade " + (j + 1), w / 2, h * 0.72); } });
  async function estandeIC(modelo) {
    const st = { mat: { id: "iniciacao", nome: "Iniciação Científica", sigla: "IC", cor: AZUL }, k: 5, ic: true, quadros: [] }; paradas[5] = st;
    if (modelo) { modelo.scale.setScalar(0.0100); modelo.position.set(-0.6, 0, IC_Z); scene.add(modelo);
      modelo.traverse((o) => { if (!o.isMesh) return; const n = o.material.name; if (/illuminate_logo|cropping_logo|croopping_logo|Object002|poster_mtl/.test(n)) o.visible = false; if (/Object174/.test(n)) telaIC = o; }); }
    const g = new T.Group(); g.position.set(0, 0, IC_Z); scene.add(g);
    // o título grande, por cima do estande
    const tit = new T.Mesh(new T.PlaneGeometry(5.2, 1.1), new T.MeshBasicMaterial({ map: tex(2328, 491, (c, w, h) => { c.fillStyle = AZUL; c.fillRect(0, 0, w, h); c.fillStyle = VERDE; c.fillRect(0, h - 22, w, 22);
        c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "800 120px Archivo, sans-serif"; c.font = "800 150px Archivo, sans-serif"; c.fillText("INICIAÇÃO CIENTÍFICA", w / 2, h * 0.42, w - 60); c.font = "600 50px Archivo, sans-serif"; c.fillText("em Matemática · Colégio SESI de Florianópolis", w / 2, h * 0.8); }), toneMapped: false }));
    tit.position.set(-0.9, 3.45, 1.2); g.add(tit);
    // o painel grande com as palavras do Fernando sobre o que a Iniciação significou
    const frase = (IC.ic[0] || "").split(/(?<=\.)\s+/).slice(0, 2).join(" ");
    const painelIC = new T.Mesh(new T.PlaneGeometry(4.3, 2.5), new T.MeshBasicMaterial({ map: tex(1720, 1000, (c, w, h) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h); c.fillStyle = AZUL; c.fillRect(0, 0, 18, h);
        logoEm(c, LOGO.sesi, 70, 50, 90); c.fillStyle = VERDE; c.font = "700 40px Archivo, sans-serif"; c.textBaseline = "alphabetic"; c.fillText("O QUE A INICIAÇÃO CIENTÍFICA SIGNIFICOU PARA MIM", 70, 210);
        c.fillStyle = "#16203f"; c.font = "500 60px Archivo, sans-serif"; quebrar(c, frase, w - 140).slice(0, 8).forEach((l, i) => c.fillText(l, 70, 300 + i * 78));
        c.fillStyle = AZUL; c.font = "700 38px Archivo, sans-serif"; c.fillText("Toque para ler tudo  →", 70, h - 50); }) }));
    painelIC.scale.setScalar(0.8); painelIC.position.set(-1.28, 1.52, -1.04); g.add(painelIC);
    // o logo do SENAI na torre, em cima da TV (cobre o logo de exemplo do modelo)
    { const lg = new T.Mesh(new T.PlaneGeometry(1.5, 0.42), new T.MeshBasicMaterial({ map: tex(600, 168, (c, w, h) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h); logoEm(c, LOGO.senai, 20, 14, h - 28); }) })); lg.scale.setScalar(0.8); lg.position.set(1.6, 2.4, 0.11); g.add(lg); }
    const a = { obj: painelIC, mat: st.mat, at: { titulo: "Iniciação Científica em Matemática" }, k: 5, j: 0, nome: "Iniciação Científica", ic: true }; alvos.push(a); st.quadros[0] = a;
    // a tela da TV já mostra o futuro: a foto do primeiro enquadramento do Ato 3 (é por ela que se entra)
    if (telaIC) { const foto = await imagem("/neon/img/entrada.webp"); const bb = new T.Box3().setFromObject(telaIC), sz = bb.getSize(new T.Vector3()), asp = Math.max(sz.x, sz.z) / Math.max(sz.y, 0.01);
      telaIC.material = new T.MeshBasicMaterial({ map: tex(1024, Math.round(1024 / asp), (c, w, h) => { c.fillStyle = "#0b1218"; c.fillRect(0, 0, w, h);
        if (foto) { const k = Math.max(w / foto.width, h / foto.height); c.drawImage(foto, (w - foto.width * k) / 2, (h - foto.height * k) / 2, foto.width * k, foto.height * k); } }), toneMapped: false }); }
  }


  /* ---------- a câmera: no corredor; de um estande ao outro, gira e anda poucos metros ---------- */
  function pose(k) { const hf = 2 * Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
    if (k === 5) { const d = cl(12.5 / (2 * Math.tan(hf / 2)), 7.4, 16); return { p: V3(-0.4, OLHO, IC_Z + 1.5 + d), yaw: 0, pitch: 0.07 }; }
    const E = ESTANDES[k], fundo = E.lado * (EST_X + 1.47 * EST_S), d = cl(10 / (2 * Math.tan(hf / 2)), 6.2, 13); return { p: V3(fundo - E.lado * d, OLHO, E.z), yaw: -E.lado * Math.PI / 2, pitch: 0.03 }; }
  let modo = "chegada", aqui = -1, mov = null, mx = 0, my = 0;
  const cam = { p: V3(), yaw: 0, pitch: 0 };
  const aplicar = (c) => { camera.position.copy(c.p); camera.rotation.set(c.pitch, c.yaw, 0); };
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; } });
  function irSala(k) { if (!paradas[k] || mov || modo !== "sala" || k === aqui) return; fechar(); const de = { p: cam.p.clone(), yaw: cam.yaw, pitch: cam.pitch }, para = pose(k);
    // o giro passa por "olhando o corredor" (giro 0), como quem anda pela feira
    let dy = para.yaw - de.yaw; if (Math.abs(dy) > Math.PI * 0.75) dy = para.yaw - de.yaw;
    const meio = de.p.clone().lerp(para.p, 0.5); meio.x *= 0.3;
    mov = { de, para, dy, curva: new T.QuadraticBezierCurve3(de.p, meio, para.p), t: null, dur: 1.0 + Math.min(0.8, de.p.distanceTo(para.p) * 0.09) + Math.abs(dy) * 0.22, fim: () => { aqui = k; ui(); } }; modo = "andando"; ui(); }
  M2.irSala = irSala;
  M2.olhar = (x, y, z, yaw, pitch) => { modo = "teste"; cam.p.set(x, y, z); cam.yaw = yaw; cam.pitch = pitch; aplicar(cam); ui(); }; // para os testes
  function tick(t, dt) {
    if (mov) { if (mov.t == null) mov.t = t; const u = Math.min(1, (t - mov.t) / mov.dur), e = 0.5 - 0.5 * Math.cos(Math.PI * u);
      mov.curva.getPoint(e, cam.p); cam.yaw = mov.de.yaw + mov.dy * e; cam.pitch = mov.de.pitch + (mov.para.pitch - mov.de.pitch) * e;
      if (u >= 1) { const f = mov.fim; mov = null; modo = "sala"; f(); } aplicar(cam); }
    else if (modo === "sala" && aqui >= 0) { const p = pose(aqui), k = 1 - Math.exp(-dt * 3); cam.p.lerp(p.p, k); cam.yaw += (p.yaw - mx * 0.06 - cam.yaw) * k; cam.pitch += (p.pitch - my * 0.04 - cam.pitch) * k; aplicar(cam); }
    U.uT.value = t;
    for (const f of animar) f(t, dt);
    rotulos();
  }

  /* ---------- a chegada (é o que o vídeo mostra): do céu da porta até a frente do pavilhão e pela porta ---------- */
  // do céu da porta, a câmera mergulha numa camada de nuvens (que só existe no vídeo), sai embaixo dela em cima do
  // pavilhão com o teto aberto, desce para o corredor e vira para Linguagens. Nunca se vê o pavilhão por fora.
  const DUR = 5.6;
  const QUADROS = [ // tempo, posição, giro, inclinação, dia
    [0.0, V3(0, 70, 30), 0, 0.46, 0],
    [1.1, V3(0, 60, 8), 0, -0.55, 0.08],
    [2.3, V3(0, 34, -10), 0, -1.35, 0.15],
    [3.4, V3(0.2, 11, -12), 0.05, -1.3, 0.2],
    [4.4, V3(0.4, 2.6, -9.5), 0.55, -0.35, 0.2],
    [5.6, null, null, null, 0.2],
  ];
  let curvaChegada = null; const suaveLeve = (u) => u * u * (3 - 2 * u) * 0.5 + u * 0.5;
  function chegada(t) { const fim = pose(0); const qs = QUADROS.map((q) => (q[1] ? q : [q[0], fim.p, fim.yaw, fim.pitch, q[4]]));
    if (!curvaChegada) curvaChegada = new T.CatmullRomCurve3(qs.map((q) => q[1].clone()), false, "centripetal");
    let i = 0; while (i < qs.length - 2 && t > qs[i + 1][0]) i++; const a = qs[i], b = qs[i + 1], u = cl((t - a[0]) / (b[0] - a[0])), e = suave(u);
    curvaChegada.getPoint(cl((i + suaveLeve(u)) / (qs.length - 1)), cam.p); cam.yaw = a[2] + (b[2] - a[2]) * e; cam.pitch = a[3] + (b[3] - a[3]) * e; U.uDia.value = a[4] + (b[4] - a[4]) * e; aplicar(cam); }
  M2.DUR = DUR;
  // a camada de nuvens da chegada: só existe na gravação do vídeo (a página não carrega nada disso)
  function nuvensDoVideo() { const t = tex(256, 256, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(0.5, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    for (let i = 0; i < 260; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 70, y = 22 + rnd() * 24, sc = 10 + rnd() * 22, k = cl((y - 22) / 24);
      const sp = new T.Sprite(new T.SpriteMaterial({ map: t, color: new T.Color().setRGB(0.42 + k * 0.5, 0.42 + k * 0.38, 0.6 + k * 0.25), transparent: true, opacity: 0.55 + rnd() * 0.35, depthWrite: false, fog: false }));
      sp.position.set(Math.cos(a) * r, y, -12 + Math.sin(a) * r); sp.scale.set(sc, sc * 0.6, 1); scene.add(sp); }
    for (let i = 0; i < 220; i++) { const lado = i % 2 ? 1 : -1, x = lado * (11 + rnd() * 50), z = 10 - rnd() * 70, y = rnd() * 18, sc = 8 + rnd() * 16;
      const sp = new T.Sprite(new T.SpriteMaterial({ map: t, color: new T.Color().setRGB(0.3, 0.32, 0.46), transparent: true, opacity: 0.6 + rnd() * 0.3, depthWrite: false, fog: false })); sp.position.set(x, y, z); sp.scale.set(sc, sc * 0.6, 1); scene.add(sp); } }
  // passar pelo portão fechado: bem perto dele, um plano de corte tira a parede da frente
  renderer.localClippingEnabled = true; // só o galpão é cortado (as nuvens do vídeo não)
  function cortar() { corte.constant = camera.position.y > 4.7 ? 4.62 : 1e6; }

  /* ---------- os botões "Abrir", o índice e o painel ---------- */
  const camada = document.getElementById("rotulos"), pv = new T.Vector3();
  const rots = []; function criarRotulos() { for (const a of alvos) { const b = document.createElement("button"); b.type = "button"; b.className = "rot"; b.textContent = a.ic ? "Ler" : "Abrir"; b.setAttribute("aria-label", "Abrir: " + a.nome); b.addEventListener("click", () => abrir(a)); camada.appendChild(b); rots.push({ a, b }); } }
  function rotulos() { for (const r of rots) { const h = r.a.obj.geometry.parameters.height; r.a.obj.localToWorld(pv.set(0, -h / 2 - 0.08, 0)); pv.project(camera);
      const ver = modo === "sala" && aqui === r.a.k && !mov && pv.z < 1 && Math.abs(pv.x) < 1 && Math.abs(pv.y) < 1 && !aberto;
      r.b.style.transform = `translate(${((pv.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-pv.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%, 0)`; r.b.classList.toggle("on", ver); } }
  const planta = document.getElementById("planta"), nomeSala = document.getElementById("sala"), telaBtn = document.getElementById("tela");
  function desenharPlanta() {
    planta.innerHTML = `<span class="tit">Pavilhão SESI SENAI</span><ol>${paradas.map((s, k) => `<li><button type="button" data-k="${k}" style="--cor:${esc(s.mat.cor || AZUL)}"><i>${String(k + 1).padStart(2, "0")}</i>${esc(s.mat.nome)}</button></li>`).join("")}</ol>`;
    planta.querySelectorAll("[data-k]").forEach((el) => el.addEventListener("click", () => irSala(+el.dataset.k)));
  }
  function ui() { const s = paradas[aqui];
    nomeSala.textContent = s ? `${s.mat.nome}, ${aqui + 1} de ${paradas.length}` : "";
    planta.querySelectorAll("[data-k]").forEach((el) => el.classList.toggle("on", +el.dataset.k === aqui));
    telaBtn.classList.toggle("on", !!s && !!s.ic && modo === "sala");
    if (s && (s.ic || aqui >= 4) && !ui.pre) { ui.pre = true; for (const u of ["/neon/", "/neon/neon.js", "/neon/modelos/skyline.glb", "/neon/modelos/carro.glb"]) { const l = document.createElement("link"); l.rel = "prefetch"; l.href = u; document.head.appendChild(l); } }
    document.body.classList.toggle("chegando", modo === "chegada" || modo === "saindo"); }
  const painel = document.getElementById("painel"); let aberto = null;
  function abrir(a) { if (modo !== "sala") return; aberto = a; const at = a.at, cor = a.mat.cor || AZUL, vazio = `<p class="breve">Em breve.</p>`;
    painel.style.setProperty("--cor", cor);
    if (a.ic) { const ps = (v) => v.map((x) => `<p>${esc(x)}</p>`).join("");
      painel.querySelector(".vidro").innerHTML = `<button class="x" type="button" aria-label="Fechar">×</button>
        <div class="cab"><span>06 · Pavilhão SESI SENAI</span><h2>Iniciação Científica em Matemática</h2><p class="sub">Colégio SESI de Florianópolis</p></div>
        <div class="corpo"><h4>O que a Iniciação significou para mim</h4>${ps(IC.ic) || vazio}<h4>O que aprendi com o professor Wagner</h4>${IC.wagner ? `<p>${esc(IC.wagner)}</p>` : vazio}<h4>A equipe</h4>${ps(IC.equipe) || vazio}</div>`; }
    else { // todas as atividades no mesmo formato, o do enunciado: contexto, aprendizagens, competências e importância
      const txt = (v) => (v ? `<p>${esc(v)}</p>` : vazio);
      const comp = (at.competencias || []).map(([c, d]) => `<li><b>${esc(c)}</b>${esc(d)}</li>`).join("");
      const links = (at.links || []).map(([n, u]) => `<a href="${esc(/^(https?:\/\/|\/)/.test(u) ? u : "#")}" target="_blank" rel="noopener">${esc(n)}</a>`).join("");
      painel.querySelector(".vidro").innerHTML = `<button class="x" type="button" aria-label="Fechar">×</button>
        <div class="cab"><span>${String(a.k + 1).padStart(2, "0")} · ${esc(a.mat.nome)} · atividade ${a.j + 1} de 2</span><h2>${esc(at.titulo)}</h2>${at.subtitulo ? `<p class="sub">${esc(at.subtitulo)}</p>` : ""}</div>
        <div class="corpo">${at.imagem ? `<img src="${esc(at.imagem)}" alt="">` : ""}
        <section class="sec"><h4><i>1</i>Contexto em que foi realizada</h4>${txt(at.contexto)}</section>
        <section class="sec"><h4><i>2</i>Aprendizagens desenvolvidas</h4>${txt(at.aprendizagens)}</section>
        <section class="sec"><h4><i>3</i>Competências e habilidades mobilizadas</h4>${comp ? `<ul class="comp">${comp}</ul>` : `<p class="breve">Códigos a confirmar.</p>`}</section>
        <section class="sec"><h4><i>4</i>Importância na minha formação</h4>${txt(at.importancia)}</section>
        ${links ? `<div class="links">${links}</div>` : ""}${at.creditos ? `<p class="cred">${esc(at.creditos)}</p>` : ""}</div>`; }
    painel.querySelector(".x").onclick = fechar; painel.classList.add("on"); painel.setAttribute("aria-hidden", "false"); setTimeout(() => painel.querySelector(".x").focus({ preventScroll: true }), 50); }
  function fechar() { if (!aberto) return; aberto = null; painel.classList.remove("on"); painel.setAttribute("aria-hidden", "true"); }
  painel.addEventListener("click", (e) => { if (e.target === painel) fechar(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") return fechar(); if (aberto || modo !== "sala") return; const n = paradas.length;
    if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) irSala(Math.min(n - 1, aqui + 1)); else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) irSala(Math.max(0, aqui - 1)); });
  const rc = new T.Raycaster(), pt = new T.Vector2(); let down = null;
  const acertar = (e) => { pt.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); rc.setFromCamera(pt, camera); let melhor = null, dm = 1e9;
    for (const a of alvos) { const h = rc.intersectObject(a.obj, true)[0]; if (h && h.distance < dm) { dm = h.distance; melhor = a; } } return melhor; };
  canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && modo === "sala") canvas.style.cursor = acertar(e) ? "pointer" : ""; });
  canvas.addEventListener("pointerup", (e) => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 10 || modo !== "sala") return; const a = acertar(e); if (a) { if (a.k !== aqui) irSala(a.k); else abrir(a); } });

  /* ---------- da Iniciação para o futuro: a câmera entra na TV, que já mostra o Ato 3; a imagem da TV toma a tela
     inteira e o Ato 3 abre nessa mesma imagem (sem corte) ---------- */
  const pix = document.getElementById("pixels"); let saida = null;
  function atravessar() { if (modo !== "sala" || !paradas[aqui] || !paradas[aqui].ic) return; fechar(); modo = "saindo"; ui(); for (const r of rots) r.b.classList.remove("on");
    const alvo = V3(); if (telaIC) { telaIC.updateMatrixWorld(true); new T.Box3().setFromObject(telaIC).getCenter(alvo); } else alvo.set(1.6, 1.8, IC_Z);
    const de = cam.p.clone(), y0 = cam.yaw, p0 = cam.pitch, para = alvo.clone().add(V3(0, 0, 0.5)); let acc = 0;
    const l = document.createElement("link"); l.rel = "prefetch"; l.href = "/neon/neon.js"; document.head.appendChild(l);
    saida = (t, dt) => { acc += Math.min(dt, 0.05); const u = Math.min(1, acc / 2.2), e = suave(u);
      cam.p.copy(de).lerp(para, e); const dx = alvo.x - cam.p.x, dz = alvo.z - cam.p.z; const yw = Math.atan2(-dx, -dz); cam.yaw = y0 + (yw - y0) * Math.min(1, e * 1.6); cam.pitch = p0 + (Math.atan2(alvo.y - cam.p.y, Math.hypot(dx, dz)) - p0) * Math.min(1, e * 1.6); aplicar(cam);
      if (u > 0.8) pix.classList.add("on"); if (u >= 1) { setTimeout(() => { location.href = "/neon/?de=pavilhao"; }, 380); return true; } }; }
  telaBtn.addEventListener("click", atravessar);

  /* ---------- o controle pelo celular ---------- */
  function estado() { const s = paradas[aqui]; const ac = paradas.map((x, k) => ({ id: "sala:" + k, t: x.mat.nome, sub: k === aqui ? "você está aqui" : "" }));
    if (s) [...s.quadros].reverse().forEach((a) => a && ac.unshift({ id: "abrir:" + a.k + ":" + a.j, t: a.ic ? "Ler: Iniciação Científica" : a.nome, sub: a.ic ? "o que significou" : "abrir a atividade" }));
    if (s && s.ic) ac.push({ id: "tela", t: "Entrar na tela", sub: "vai para o futuro" });
    return { place: aqui, id: s ? s.mat.id : "pavilhao", title: s ? s.mat.nome : "Pavilhão SESI SENAI", sub: "Pavilhão", g: "Pavilhão SESI SENAI", back: aqui > 0, panel: !!aberto, acoes: modo === "sala" ? ac : [] }; }
  function fazer(id) { const [k, a, b] = id.split(":"); if (k === "sala") irSala(+a); else if (k === "abrir") { const al = alvos.find((x) => x.k === +a && x.j === +b); if (al) abrir(al); } else if (k === "tela") atravessar(); }
  M2.fazer = fazer; M2.estado = estado;

  /* ---------- tamanho da tela ---------- */
  function resize() { const w = FILME ? 1920 : innerWidth, h = FILME ? 1080 : innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = camera.aspect < 0.8 ? 66 : 50; camera.updateProjectionMatrix(); curvaChegada = null; }
  addEventListener("resize", resize);

  /* ---------- começar ---------- */
  const folga = () => new Promise((r) => setTimeout(r, 0));
  async function prepararGPU() { const tx = new Set(); scene.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k in m) { const v = m[k]; if (v && v.isTexture && v.image) tx.add(v); } });
    let n = 0; for (const t of tx) { try { renderer.initTexture(t); } catch (e) { /* segue */ } if (++n % 2 === 0) await folga(); }
    try { renderer.compile(scene, camera); } catch (e) { /* segue */ }
    const gl = renderer.getContext(), ext = gl.getExtension("KHR_parallel_shader_compile");
    if (ext) { const t1 = performance.now(); while (performance.now() - t1 < 20000 && renderer.info.programs.some((p) => !gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR))) await new Promise((r) => setTimeout(r, 40)); } }
  const desenhar = () => { cortar(); renderer.render(scene, camera); };
  const filme = document.getElementById("filme");
  const clock = new T.Clock(); let pronto = false, last = 0;
  function comecarSala(k) { modo = "sala"; aqui = k; const p = pose(k); cam.p.copy(p.p); cam.yaw = p.yaw; cam.pitch = p.pitch; aplicar(cam); ui();
    if (window.Ponte) Ponte.iniciar({ estado, fazer, fechar, rolar: (dy) => { const c = painel.querySelector(".corpo"); if (c) c.scrollBy(0, dy); },
      lugares: () => paradas.filter(Boolean).map((x, k) => ({ i: k, id: "sala:" + k, t: x.mat.nome, g: "Ato 2 · Pavilhão SESI SENAI", sub: x.ic ? "o que significou" : "estande" })),
      irLugar: (i) => irSala(i), voltar: () => { if (aberto) fechar(); else if (aqui > 0) irSala(aqui - 1); },
      inicio: () => { location.href = "/"; }, ocupado: () => !!mov || modo !== "sala" }); }
  (async () => {
    resize();
    let videoAcabou = !filme || FILME || Q.has("sala");
    if (filme && !videoAcabou) {
      const fimVideo = () => { videoAcabou = true; };
      filme.addEventListener("ended", fimVideo); filme.addEventListener("error", fimVideo); const ult = filme.querySelector("source:last-of-type"); if (ult) ult.addEventListener("error", fimVideo);
      const tocar = () => filme.play().then(() => { filme.classList.add("on"); setTimeout(() => veu.classList.add("fim"), 60); }).catch(fimVideo);
      if (filme.readyState >= 3) tocar(); else filme.addEventListener("canplay", tocar, { once: true });
      setTimeout(() => { if (!filme.classList.contains("on")) fimVideo(); }, 6000);
    }
    await montar(); criarRotulos(); desenharPlanta(); resize();
    chegada(FILME ? 0 : DUR); await prepararGPU(); desenhar();
    if (FILME) { nuvensDoVideo(); document.body.classList.add("filme"); veu.style.display = "none"; M2.quadro = (t) => { U.uT.value = t; chegada(t); desenhar(); }; window.pavilhaoPronto = true; return; }
    while (!videoAcabou) await new Promise((r) => setTimeout(r, 50));
    comecarSala(Q.has("sala") ? cl(+Q.get("sala") || 0, 0, paradas.length - 1) : 0);
    pronto = true; window.pavilhaoPronto = true; last = clock.getElapsedTime();
    veu.classList.add("fim"); if (filme) { filme.classList.remove("on"); filme.classList.add("sai"); setTimeout(() => filme.remove(), 1200); }
  })();
  function frame() { const t = clock.getElapsedTime(), dt = Math.min(0.1, t - last); last = t;
    if (pronto) { if (saida) { U.uT.value = t; if (saida(t, dt)) saida = null; } else tick(t, dt); desenhar(); } requestAnimationFrame(frame); }
  if (!FILME) frame();
})();

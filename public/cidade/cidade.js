/* A cidade do Ato 1: um beco apertado de uma cidadezinha japonesa do interior, num dia de chuva e neblina. Tudo o que se vê
   foi modelado no Blender (blender/cidade) e chega num arquivo só; aqui ficam o desenho na tela, a luz e as peças que os
   outros arquivos usam. */
(() => {
  const T = window.THREE;
  const canvas = document.getElementById("c");
  const Q = new URLSearchParams(location.search);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const PR_MAX = Math.min(devicePixelRatio || 1, 1); let pr = PR_MAX; renderer.setPixelRatio(pr);
  // sem conferir erro de shader: conferir obriga o navegador a esperar cada compilação terminar (?debug liga de novo)
  renderer.debug.checkShaderErrors = Q.has("debug");
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  // sem sombras ao vivo: a penumbra da rua e a da cafeteria já vêm calculadas do Blender (mundo.js, cafeteria.js)
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(48, 1, 0.1, 600);
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  const loader = new T.GLTFLoader(), texL = new T.TextureLoader();
  if (window.MeshoptDecoder) loader.setMeshoptDecoder(window.MeshoptDecoder);
  // o navegador guarda os modelos por um dia: ao trocar qualquer arquivo de modelos/, aumente este número
  const VERSAO = "?v=4";
  const load = (f) => new Promise((ok) => loader.load("/cidade/modelos/" + f + ".glb" + VERSAO, (g) => ok(g.scene), undefined, () => ok(null)));
  let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const M = (window.MUNDO = window.MUNDO || {}); M.ceu = M.ceu || {}; M.tema = "entardecer"; // (o nome ficou; é um dia nublado)

  /* ---------------- céu e luz ---------------- */
  const ceuPronto = new Promise((ok) => texL.load("/cidade/tex/ceu-nublado.jpg", (t) => { // céu encoberto (Poly Haven, CC0)
    t.mapping = T.EquirectangularReflectionMapping; t.encoding = T.sRGBEncoding;
    const pm = new T.PMREMGenerator(renderer); M.ceu.entardecer = { fundo: t, env: pm.fromEquirectangular(t).texture }; scene.environment = M.ceu.entardecer.env; ok();
  }, undefined, ok));
  // a neblina: o céu tem a mesma cor dela, então a cidade some no ar sem linha de horizonte
  const NEBLINA = "#8b938f"; scene.fog = new T.FogExp2(NEBLINA, 0.05); M.fogDens = 0.05;
  { const g = new T.SphereGeometry(450, 24, 16), c = new Float32Array(g.attributes.position.count * 3); // o céu: um tom mais claro no alto
    for (let i = 0; i < c.length / 3; i++) { const y = g.attributes.position.getY(i) / 450, k = y < -0.05 ? 0.5 : 1 + 0.3 * Math.max(0, y); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k; }
    g.setAttribute("color", new T.BufferAttribute(c, 3)); const ceu = new T.Mesh(g, new T.MeshBasicMaterial({ color: NEBLINA, vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }));
    ceu.renderOrder = -10; ceu.frustumCulled = false; ceu.onBeforeRender = (r, s, cam) => { ceu.matrixWorld.setPosition(cam.position); ceu.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, ceu.matrixWorld); }; scene.add(ceu); }
  const sun = new T.DirectionalLight("#cdd5d2", 0.1); sun.position.set(8, 30, 12); scene.add(sun);
  const hemi = new T.HemisphereLight("#c6d0d0", "#45494a", 1.35); scene.add(hemi);

  /* ---------------- materiais com textura de verdade ---------------- */
  const texCache = new Map();
  const tx = (name, f, rep, srgb) => { const key = name + f + rep; if (texCache.has(key)) return texCache.get(key); const t = texL.load(`/cidade/tex/${name}_${f}.webp`); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = f === "diff" ? 4 : f === "nor" ? 2 : 1; if (srgb) t.encoding = T.sRGBEncoding; texCache.set(key, t); return t; };
  function pbr(name, rep, extra) {
    const arm = tx(name, "arm", rep);
    return new T.MeshStandardMaterial(Object.assign({ map: tx(name, "diff", rep, true), normalMap: tx(name, "nor", rep), roughnessMap: arm, metalnessMap: arm, metalness: 1, roughness: 1 }, extra || {}));
  }
  function canvasTex(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; }
  const JP = "'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif JP', serif", JPS = "'Hiragino Sans', 'Noto Sans JP', sans-serif";

  /* ---------------- o resto do mundo (outros arquivos) usa estas peças ---------------- */
  const ticks = [], uT = { value: 0 };
  Object.assign(M, { VERSAO, hemi, T, scene, renderer, camera, sun, V3, rnd, load, pbr, tx, canvasTex, texL, Q, ticks, JP, JPS, lojas: [], anim: { U: { uT } } });

  /* ---------------- câmera ---------------- */
  camera.position.set(0.6, 1.65, 26); camera.lookAt(-0.4, 3.2, -10); // até o passeio assumir
  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 0.8 ? 70 : 54; camera.updateProjectionMatrix(); }
  addEventListener("resize", resize); resize();

  /* ---------------- carregar e montar ---------------- */
  (async () => {
    if (document.readyState === "loading") await new Promise((r) => addEventListener("DOMContentLoaded", r, { once: true })); // os outros arquivos se inscrevem em M.builders antes
    for (const b of M.builders || []) { try { await b(M); } catch (e) { console.error("mundo:", e); } }
    await ceuPronto;
    await prepararGPU(scene, camera);
    window.cidadePronta = true;
  })();

  /* Antes de mostrar a cidade, tudo vai para a placa de vídeo sem travar a página: as texturas sobem poucas de cada vez
     (com uma pausa entre elas) e os shaders são pedidos todos juntos e compilados pelo driver em paralelo
     (KHR_parallel_shader_compile); a página só espera, sem bloquear, até o último ficar pronto. Também serve às lojas. */
  const folga = () => new Promise((r) => setTimeout(r, 0));
  async function prepararGPU(cena, cam) {
    const tex = new Set(), pega = (v) => { if (v && v.isTexture && v.image) tex.add(v); };
    cena.traverse((o) => { for (const m of [].concat(o.material || [])) { for (const k in m) pega(m[k]); if (m.uniforms) for (const k in m.uniforms) pega(m.uniforms[k].value); } });
    pega(cena.background); pega(cena.environment);
    let n = 0; for (const t of tex) { try { renderer.initTexture(t); } catch (e) { /* segue */ } if (++n % 3 === 0) await folga(); }
    // o compile pula o que está invisível: tudo aparece por um instante, menos as luzes (mudariam a conta de luzes)
    const esc = []; cena.traverse((o) => { if (!o.visible && !o.isLight) { esc.push(o); o.visible = true; } });
    try { renderer.compile(cena, cam); } catch (e) { /* segue */ } for (const o of esc) o.visible = false;
    const gl = renderer.getContext(), ext = gl.getExtension("KHR_parallel_shader_compile");
    if (ext) { const t0 = performance.now(); const falta = () => renderer.info.programs.some((p) => !gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR));
      while (performance.now() - t0 < 30000 && falta()) await new Promise((r) => setTimeout(r, 40)); }
    await folga();
  }
  M.prepararGPU = prepararGPU;

  /* qualidade automática: se os quadros demoram, primeiro as coisas de longe ficam mais simples (M.folgaLOD, usado em
     alcance.js) e só depois se desenham menos pixels; se sobra folga, volta na ordem contrária (até a nativa, no máximo 1x). Muda devagar e só de vez em quando, para não ficar piscando. */
  let media = 1 / 60, ultimoAjuste = 0; M.folgaLOD = 1;
  function resolucao(t, dt) {
    if (dt <= 0 || dt > 0.5) return; media += (dt - media) * 0.05; if (t - ultimoAjuste < 2.5) return;
    if (media > 1 / 45 && M.folgaLOD < 2) { M.folgaLOD += 0.5; ultimoAjuste = t; return; }
    if (media < 1 / 57 && pr >= PR_MAX - 0.01 && M.folgaLOD > 1) { M.folgaLOD -= 0.5; ultimoAjuste = t + 6; return; }
    let novo = pr; if (media > 1 / 38) novo = Math.max(0.55, pr - 0.1); else if (media < 1 / 55) novo = Math.min(PR_MAX, pr + 0.05);
    if (Math.abs(novo - pr) > 0.01) { pr = novo; renderer.setPixelRatio(pr); resize(); ultimoAjuste = t; }
  }
  // bandos de pássaros cruzando o céu, batendo as asas (cada um anda e bate as asas no shader, sem custo)
  const clock = new T.Clock(); let tPrev = 0;
  function frame() {
    const t = clock.getElapsedTime(); if (window.cidadePronta && !Q.has("pausa")) resolucao(t, t - tPrev); tPrev = t; uT.value = t;
    if (M.camTick) M.camTick(t);
    for (const f of ticks) f(t);
    if (window.cidadePronta) { const cam = M.dentro ? M.dentro.camera : camera; if (M.antesDeDesenhar) M.antesDeDesenhar(cam); renderer.render(scene, cam); }
    requestAnimationFrame(frame);
  }
  frame();
})();

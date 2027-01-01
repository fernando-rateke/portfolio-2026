/* A cafeteria por dentro: um kissaten antigo, escuro e pesado, modelado no Blender (blender/cafeteria) e posto no lugar
   dele, atrás da fachada. Da rua se vê a sala pela vitrine; entrar é andar: a porta corre, a cortina abre e a câmera passa.

   A luz veio pronta do Blender: num mapa (o que é grande) e na cor dos vértices (o que é miúdo). O site só soma os reflexos,
   tirados de uma foto de 360 graus da própria sala, então não há nenhuma luz para calcular aqui.
   Medidas da sala: as de blender/cafeteria/sala.py (x ao longo do beco, y para dentro, z para cima). */
(() => {
  const M = (window.MUNDO = window.MUNDO || {});
  M.builders = M.builders || [];
  M.builders.push(async (M) => {
    const { T, scene, camera, V3, renderer, tx } = M;
    const B = "/cidade/modelos/cafeteria";
    const loader = new T.GLTFLoader(); if (window.MeshoptDecoder) loader.setMeshoptDecoder(window.MeshoptDecoder);
    const imagem = (u) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = u; });
    const [glb, P, foto, mapa] = await Promise.all([new Promise((ok, erro) => loader.load(B + ".glb" + M.VERSAO, (g) => ok(g.scene), undefined, erro)), fetch(B + ".json" + M.VERSAO).then((r) => r.json()), imagem(B + "-reflexo.webp" + M.VERSAO),
      new Promise((ok, erro) => M.texL.load(B + "-luz.webp" + M.VERSAO, ok, undefined, erro))]);
    mapa.flipY = false; mapa.generateMipmaps = false; mapa.minFilter = T.LinearFilter; mapa.needsUpdate = true;

    /* ---------- o lugar: a mesma matriz da fachada ---------- */
    const sala = M.sala, paraMundo = (x, y, z) => V3(x, y, z).applyMatrix4(sala.m), paraSala = (p) => p.clone().applyMatrix4(sala.inv);
    const DE_GLTF = new T.Matrix4().set(1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1); // o .glb tem y para cima
    const grupo = new T.Group(); grupo.matrixAutoUpdate = false; grupo.matrix.copy(sala.m).multiply(DE_GLTF); grupo.add(glb); scene.add(grupo); grupo.updateMatrixWorld(true);

    /* ---------- o que a sala reflete ---------- */
    const reflexo = (() => { const w = foto.width, h = foto.height, c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(foto, 0, 0);
      const d = g.getImageData(0, 0, w, h).data, o = new Uint16Array(w * h * 4), cod = new Uint16Array(256); for (let i = 0; i < 256; i++) cod[i] = T.DataUtils.toHalfFloat((i / 255) ** 2 * 16); const um = T.DataUtils.toHalfFloat(1);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = ((h - 1 - y) * w + x) * 4, b = (y * w + x) * 4; o[a] = cod[d[b]]; o[a + 1] = cod[d[b + 1]]; o[a + 2] = cod[d[b + 2]]; o[a + 3] = um; }
      const t = new T.DataTexture(o, w, h, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.mapping = T.EquirectangularReflectionMapping; t.needsUpdate = true;
      const pm = new T.PMREMGenerator(renderer), r = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose(); return r; })();

    /* ---------- os materiais ---------- */
    const inv = grupo.matrix.clone().invert(), [x0, x1, y0, y1, z0, z1] = P.sala;
    const U = { uInvSala: { value: inv }, uGira: { value: new T.Matrix3().setFromMatrix4(inv) }, uCx0: { value: V3(x0, z0, -y1) }, uCx1: { value: V3(x1, z1, -y0) }, uOlho: { value: V3(2.55, 1.65, -3.3) }, uNev: { value: 1 }, uMapaLuz: { value: mapa }, uGanho: { value: 2.9 } };
    const NEVOA = "#ifdef USE_FOG\n float nevF = (1. - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth)) * uNev; gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, nevF);\n#endif";
    // o reflexo encontra a parede de verdade (a foto de 360 graus é esticada na caixa da sala), e não o infinito
    const REFL = T.ShaderChunk.envmap_physical_pars_fragment.replace("reflectVec = inverseTransformDirection( reflectVec, viewMatrix );", "reflectVec = naCaixa( inverseTransformDirection( reflectVec, viewMatrix ) );");
    const banho = (m, tipo) => { m.envMap = reflexo; m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform mat4 uInvSala; varying vec3 vSP;").replace("#include <project_vertex>", "#include <project_vertex>\nvSP = (uInvSala * modelMatrix * vec4(transformed, 1.)).xyz;");
        const luz = tipo === "mapa" ? "vec3 luzA = texture2D(uMapaLuz, vUv2).rgb; luzA *= luzA * 4. * uGanho;" : tipo === "vidro" ? "vec3 luzA = vec3(1.);" : "vec3 luzA = vColor.rgb * vColor.rgb * 4. * uGanho;";
        let f = sh.fragmentShader.replace("#include <common>", `#include <common>
            uniform mat3 uGira; uniform vec3 uCx0, uCx1, uOlho; uniform float uNev, uGanho; uniform sampler2D uMapaLuz; varying vec3 vSP;
            vec3 naCaixa(vec3 r) { vec3 d = normalize(uGira * r), a = (uCx0 - vSP) / d, b = (uCx1 - vSP) / d, m = max(a, b); return vSP + d * max(0., min(m.x, min(m.y, m.z))) - uOlho; }`)
          .replace("#include <envmap_physical_pars_fragment>", REFL).replace("#include <color_fragment>", "").replace("#include <fog_fragment>", NEVOA)
          .replace("#include <lights_fragment_begin>", `GeometricContext geometry; geometry.position = -vViewPosition; geometry.normal = normal; geometry.viewDir = normalize(vViewPosition);
            ${luz} vec3 iblIrradiance = vec3(0.), clearcoatRadiance = vec3(0.), radiance = vec3(0.);`)
          .replace("#include <lights_fragment_maps>", "radiance += getIBLRadiance(geometry.viewDir, geometry.normal, material.roughness);")
          .replace("#include <lights_fragment_end>", `RE_IndirectSpecular(radiance, iblIrradiance, clearcoatRadiance, geometry, material, reflectedLight);
            reflectedLight.indirectSpecular *= ${tipo === "vidro" ? "1.6" : "mix(4.8, 2.6, metalnessFactor) * clamp(sqrt(dot(luzA, vec3(.3, .5, .2))) * 2. + mix(.13, .4, metalnessFactor), 0., 1.)"}; reflectedLight.indirectDiffuse += luzA * material.diffuseColor;`);
        sh.fragmentShader = f; };
      m.customProgramCacheKey = () => "sala-" + tipo; return m; };
    const NM = { madeira: ["dark_wood", "#b4bbc5", 0.42], ebano: ["dark_wood", "#878f9b", 0.36], tampo: ["dark_wood", "#cbcbcd", 0.2], piso: ["herringbone_parquet", "#c4b6ac", 0.3], parede: ["clay_plaster", "#bbe3f9", 0.95], forro: ["dark_wood", "#9da1a9", 0.6], veludo: ["velour_velvet", "#9d5d68", 1] };
    const figura = (n) => { const t = M.texL.load(`/cidade/tex/${n}_diff.webp`); t.encoding = T.sRGBEncoding; t.flipY = false; t.anisotropy = 8; return t; };
    const brilho = (m) => { m.onBeforeCompile = (sh) => { sh.uniforms.uNev = U.uNev; sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uNev;").replace("#include <color_fragment>", "diffuseColor.rgb = vColor.rgb * vColor.rgb * 16.;").replace("#include <fog_fragment>", NEVOA); }; m.customProgramCacheKey = () => "sala-brilho"; return m; };
    const vidroM = banho(new T.MeshStandardMaterial({ color: "#000000", roughness: 0.06, metalness: 0, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }), "vidro");
    const feitos = {};
    const material = (o) => { const n = o.material.name, t = o.material.userData.tinta, chave = n + (o.geometry.attributes.uv2 ? "-m" : "-v"); if (feitos[chave]) return feitos[chave]; let m; const mp = !!o.geometry.attributes.uv2;
      if (n === "vidro" || /glass/.test(n)) m = vidroM;
      else if (n === "luz" || n === "papel") m = brilho(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
      else if (t) m = banho(new T.MeshStandardMaterial({ map: o.material.map, normalMap: o.material.normalMap, roughnessMap: o.material.roughnessMap, color: new T.Color(...t), roughness: 1, metalness: /Cash/.test(n) ? 0.6 : 0, vertexColors: true }), "vert");
      else { const c = { side: T.DoubleSide, metalness: 0, vertexColors: !mp };
        if (mp) c.lightMap = mapa; // só para o three.js ligar a segunda coordenada de textura
        if (NM[n]) { const [tex, cor, rg] = NM[n], rep = [32, 32]; Object.assign(c, { map: tx(tex, "diff", rep, true), normalMap: tx(tex, "nor", rep), normalScale: new T.Vector2(0.7, 0.7), roughness: rg, color: new T.Color().setStyle(cor).convertSRGBToLinear() }); }
        else if (n === "quadro") Object.assign(c, { map: figura("quadros"), roughness: 0.6 }); else if (n === "placas") Object.assign(c, { map: figura("placas"), roughness: 0.55 });
        else if (n === "latao") Object.assign(c, { color: new T.Color(0.62, 0.4, 0.17), metalness: 1, roughness: 0.28 }); else if (n === "ferro") Object.assign(c, { color: new T.Color(0.02, 0.02, 0.022), roughness: 0.4 });
        else Object.assign(c, { color: new T.Color(1, 1, 1), roughness: 0.35 }); // o miúdo: a cor já veio junto com a luz
        m = banho(new T.MeshStandardMaterial(c), mp ? "mapa" : "vert"); }
      m.name = n; return (feitos[chave] = m); };
    glb.traverse((o) => { if (o.isMesh) { o.material = material(o); o.castShadow = o.receiveShadow = false; if (o.material === vidroM) o.renderOrder = 3; } });
    const peca = (n) => glb.getObjectByName(n);
    // a cortina e a porta ficam na rua: recebem a luz do beco, como o resto da fachada
    { const fora = (c) => M.banhar(new T.MeshStandardMaterial(Object.assign({ side: T.DoubleSide, metalness: 0 }, c))), panoM = fora({ color: new T.Color(0.022, 0.045, 0.13), roughness: 0.95 }), mad = fora({ map: tx("dark_wood", "diff", [32, 32], true), color: new T.Color(0.26, 0.31, 0.36), roughness: 0.6 });
      for (let k = 0; k < 4; k++) peca("noren_" + k).traverse((o) => { if (o.isMesh) o.material = panoM; }); for (const n of ["porta_a", "porta_b"]) peca(n).traverse((o) => { if (o.isMesh && /madeira|ebano/.test(o.material.name)) o.material = mad; }); }

    /* ---------- o currículo na bandeja do balcão ---------- */
    const noGrupo = (o, x, y, z) => { o.position.set(x, z, -y); grupo.add(o); return o; }; // posição em medidas da sala
    const folhaTex = M.canvasTex(420, 594, (c, w, h) => { c.fillStyle = "#efe6d4"; c.fillRect(0, 0, w, h); c.fillStyle = "#2a2220"; c.font = `700 46px ${M.JP}`; c.fillText("履歴書", 34, 78);
      c.font = `600 24px ${M.JP}`; c.fillText("Currículo", 36, 116); c.fillStyle = "#b5301b"; c.fillRect(36, 132, 90, 3); c.fillStyle = "rgba(60,45,35,.28)"; for (let y = 176; y < h - 40; y += 26) c.fillRect(36, y, (y * 37) % 5 === 0 ? 220 : w - 72, 5); });
    const folha = noGrupo(new T.Mesh(new T.PlaneGeometry(0.297, 0.42).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: folhaTex, color: "#c9a780", fog: false })), ...P.folha); folha.rotation.y = Math.PI / 2 + 0.1;

    /* ---------- o halo das lâmpadas, o vapor do café e a poeira no ar ---------- */
    const pontos = (ps, tam, cor, op) => { const t = M.canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(0.25, "rgba(255,255,255,.2)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(ps.flatMap(([x, y, z]) => [x, z, -y]), 3));
      const p = new T.Points(g, new T.PointsMaterial({ map: t, size: tam, color: cor, opacity: op, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); p.renderOrder = 5; grupo.add(p); return p; };
    pontos(P.lampadas, 0.95, "#ff9a4a", 0.42);
    { const g = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0), on = [...P.xicaras.map((p) => [...p, 0.17]), ...P.sifoes.map((p) => [...p, 0.24])]; g.setAttribute("onde", new T.InstancedBufferAttribute(new Float32Array(on.flatMap(([x, y, z, t]) => [x, z, -y, t])), 4));
      const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: M.anim.U.uT }, vertexShader: `attribute vec4 onde; varying vec2 vU; varying float vS; void main(){ vU = uv; vS = onde.x * 7. + onde.z * 3.; vec4 mv = modelViewMatrix * vec4(onde.xyz, 1.); mv.xy += position.xy * vec2(onde.w * .55, onde.w); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform float uT; varying vec2 vU; varying float vS; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
          void main(){ float y = vU.y, x = vU.x - .5 + (n(vec2(y * 2.5 - uT * .5, vS)) - .5) * .7 * y; float a = smoothstep(.05 + .28 * y, 0., abs(x)) * smoothstep(0., .1, y) * (1. - smoothstep(.35, 1., y)) * (.35 + .65 * n(vec2(vU.x * 5. + vS, y * 4. - uT * .8))); gl_FragColor = vec4(1., .82, .64, a * .2); }` });
      const im = new T.InstancedMesh(g, m, on.length), id = new T.Matrix4(); on.forEach((_, i) => im.setMatrixAt(i, id)); im.frustumCulled = false; im.renderOrder = 6; grupo.add(im); }
    { const N = 150, a = new Float32Array(N * 3); for (let i = 0; i < N; i++) a.set([x0 + M.rnd() * (x1 - x0), z0 + 0.5 + M.rnd() * 1.9, -(y0 + M.rnd() * (y1 - y0))], i * 3); const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(a, 3));
      const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: M.anim.U.uT }, vertexShader: `uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x * 31. + p.z * 17.; p += vec3(sin(uT * .11 + s), sin(uT * .17 + s * 2.) * .6, cos(uT * .09 + s * 1.7)) * .22; vec4 mv = modelViewMatrix * vec4(p, 1.); vA = (.5 + .5 * sin(uT * .5 + s * 5.)) * smoothstep(.3, 1., -mv.z); gl_PointSize = clamp(7. / -mv.z, 1., 4.); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(1., .74, .46, vA * .3 * smoothstep(.5, .1, d)); }` });
      const p = new T.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; grupo.add(p); M.poeira = p; }

    /* ---------- a porta que corre e a cortina que abre ---------- */
    const [DX0, DX1] = P.porta, folhas = ["porta_a", "porta_a_v"].map(peca).filter(Boolean), cortina = [0, 1, 2, 3].map((k) => peca("noren_" + k)).filter(Boolean), EIXO = V3(0, 2.175, 0.115);
    const bases = new Map([...folhas, ...cortina].map((o) => [o, o.position.clone()]));
    const porta = (a) => { for (const o of folhas) o.position.copy(bases.get(o)).add(tmp.set(a * (DX1 - DX0) * 0.47, 0, 0)); };
    const pano = (a) => cortina.forEach((o, k) => { const an = a * (k === 1 || k === 0 ? 1.25 : 0.35) + Math.sin(M.anim.U.uT.value * 0.9 + k * 1.3) * 0.02; o.rotation.x = an; o.position.copy(bases.get(o)).sub(EIXO).applyAxisAngle(eixoX, an).add(EIXO); });
    const tmp = V3(), eixoX = V3(1, 0, 0);

    /* ---------- o que se abre aqui dentro ---------- */
    const ver = (x, y, z) => paraMundo(x, y, z), cad = peca("pronto_caderno"), dentroDe = { d: null };
    const alvos = [
      { obj: folha, nome: "Currículo", acao: () => { foco([1.95, 1.62, 1.78], P.folha); M.abrirCurriculo && M.abrirCurriculo(); }, topo: ver(P.folha[0], P.folha[1], P.folha[2] + 0.2), ver: ver(...P.folha) },
      { obj: cad, nome: "Sobre mim", acao: () => { foco([3.05, 2.2, 1.66], P.caderno); M.abrirAtividade("perfil", 0); }, topo: ver(P.caderno[0], P.caderno[1], P.caderno[2] + 0.24), ver: ver(P.caderno[0], P.caderno[1], P.caderno[2] + 0.03) }];
    const foco = (p, o) => { if (dentroDe.d) dentroDe.d.perto = [ver(...p), ver(...o)]; };
    const VISTA = [ver(2.86, 0.95, 1.8), ver(2.28, 6.2, 0.98)];

    /* ---------- a tela: o botão de sair e a cor da imagem, que dentro volta a ser quente ---------- */
    const css = document.createElement("style");
    css.textContent = `.sair{position:fixed;z-index:7;top:max(16px,env(safe-area-inset-top));left:16px;padding:9px 16px;border-radius:999px;border:1px solid rgba(246,238,226,.5);background:rgba(20,14,18,.55);color:#f6eee2;font:14px "Noto Serif JP",Georgia,serif;cursor:pointer;display:none;backdrop-filter:blur(4px)}
      body.dentro .sair{display:block}body.entrando .sair{display:none}body.dentro .apr,body.dentro .cam-ui,body.dentro .nav-lugar,body.dentro .nav-mapa,body.dentro .setas{display:none}
      #c{transition:filter 1.6s}body.dentro #c{filter:saturate(.84) contrast(1.02)}`;
    document.head.appendChild(css);
    const sair = document.createElement("button"); sair.className = "sair"; sair.type = "button"; sair.textContent = "‹ Sair da cafeteria"; document.body.appendChild(sair);

    /* ---------- entrar e sair, andando ---------- */
    const cam = new T.PerspectiveCamera(58, 1, 0.06, 600), rc = new T.Raycaster(), ptr = new T.Vector2();
    const fovDentro = () => (innerWidth / innerHeight < 0.8 ? 76 : 58);
    const pick = (x, y) => { ptr.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); rc.setFromCamera(ptr, cam); let melhor = null, dm = 1e9;
      for (const a of alvos) { const h = a.obj && rc.intersectObject(a.obj, true)[0]; if (h && h.distance < dm) { dm = h.distance; melhor = a; } } return melhor ? { nome: melhor.nome, acao: melhor.acao } : null; };
    let ox = 0, oy = 0, sx = 0, sy = 0, arr = null, andar = null;
    addEventListener("pointermove", (e) => { if (!M.dentro) return; if (e.pointerType === "mouse") { ox = (e.clientX / innerWidth - 0.5) * 1.5; oy = (e.clientY / innerHeight - 0.5) * 0.6; }
      else if (arr) { ox = Math.max(-1.2, Math.min(1.2, ox - ((e.clientX - arr[0]) / innerWidth) * 2)); oy = Math.max(-0.4, Math.min(0.4, oy - (e.clientY - arr[1]) / innerHeight)); arr = [e.clientX, e.clientY]; } });
    addEventListener("pointerdown", (e) => { if (M.dentro && e.pointerType !== "mouse") arr = [e.clientX, e.clientY]; }); addEventListener("pointerup", () => { arr = null; });
    const s01 = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const olhoRua = V3(), miraRua = V3(), olho = V3(), mira = V3(), eixoY = V3(0, 1, 0), dir = V3(); let fovRua = 54;
    function rota() { // da rua até a sala: chega de frente para a porta, passa pela folha aberta e para no corredor
      olhoRua.copy(camera.position); camera.getWorldDirection(dir); miraRua.copy(olhoRua).addScaledVector(dir, 6); fovRua = camera.fov; const xp = DX0 + (DX1 - DX0) * 0.27;
      return new T.CatmullRomCurve3([olhoRua.clone(), ver(xp - 0.35, -1.55, 1.68), ver(xp, -0.35, 1.66), ver(xp - 0.06, 0.4, 1.67), VISTA[0].clone()], false, "centripetal"); }
    function noCaminho(c, t) { // t: 0 na rua, 1 na sala
      c.getPointAt(t, olho); const q = s01(0.02, 0.5, t), fim = s01(0.5, 1, t); mira.copy(miraRua).lerp(ver(DX0 + 0.5, 2.2, 1.5), q).lerp(VISTA[1], fim);
      porta(s01(0.2, 0.52, t)); pano(s01(0.44, 0.62, t) * (1 - s01(0.8, 1, t))); U.uNev.value = 1 - s01(0.55, 0.9, t); cam.fov = fovRua + (fovDentro() - fovRua) * s01(0.4, 1, t); cam.updateProjectionMatrix(); }
    M.ticks.push((t) => {
      // a sala só é desenhada de perto: do alto e do fim do beco ninguém vê o que há atrás da vitrine
      grupo.visible = !!M.dentro || camera.position.distanceTo(sala.centro) < 20; if (!M.dentro) { if (grupo.visible) pano(0); return; }
      const d = M.dentro;
      if (andar) { const dt = Math.min(0.05, t - (andar.ant ?? t)); andar.ant = t; andar.k = Math.min(1, andar.k + dt / andar.dur); const e = s01(0, 1, andar.k); noCaminho(andar.c, andar.volta ? 1 - e : e);
        cam.position.copy(olho); cam.position.y += Math.sin(e * 22) * 0.012 * Math.sin(Math.PI * e); cam.lookAt(mira); if (andar.k >= 1) { const f = andar.fim; andar = null; f(); } return; }
      const [a, b] = d.perto || VISTA; olho.lerp(a, 0.05); mira.lerp(b, 0.05); sx += (ox - sx) * 0.07; sy += (oy - sy) * 0.07; pano(0);
      cam.position.copy(olho); cam.position.y += Math.sin(t * 0.6) * 0.006; dir.copy(mira).sub(olho).applyAxisAngle(eixoY, -sx * 0.9); dir.y -= sy * dir.length() * 0.6; cam.lookAt(dir.add(olho)); });
    const ajusta = () => { cam.aspect = innerWidth / innerHeight; if (!andar) cam.fov = fovDentro(); cam.updateProjectionMatrix(); }; addEventListener("resize", ajusta); ajusta();
    /* o sininho da porta: três parciais de sino, com batidas leves, tocado pelo próprio navegador */
    function sino() { try { const ac = M.audioCtx || (M.audioCtx = new (window.AudioContext || window.webkitAudioContext)()); if (ac.state === "suspended") ac.resume();
      const t0 = ac.currentTime, out = ac.createGain(); out.gain.value = 0.22; out.connect(ac.destination);
      [0, 0.16, 0.34].forEach((dt, k) => [[2093, 1], [2637, 0.55], [3520, 0.3], [5274, 0.12]].forEach(([f, a]) => { const o = ac.createOscillator(), gg = ac.createGain(); o.type = "sine"; o.frequency.value = f * (1 + k * 0.004);
        gg.gain.setValueAtTime(0, t0 + dt); gg.gain.linearRampToValueAtTime(a * (1 - k * 0.25), t0 + dt + 0.005); gg.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 1.6 - k * 0.2); o.connect(gg); gg.connect(out); o.start(t0 + dt); o.stop(t0 + dt + 1.7); })); } catch (e) { /* sem som */ } }
    function entrar(id) { if (id !== "perfil" || M.dentro || andar) return Promise.resolve(); M.fechar && M.fechar(); ox = oy = sx = sy = 0; grupo.visible = true;
      dentroDe.d = M.dentro = { scene, camera: cam, obst: grupo, alvos, pick: (x, y) => (andar ? null : pick(x, y)), cfg: { titulo: "A cafeteria" }, sub: M.secao && M.secao("perfil"), id, perto: null }; document.body.classList.add("dentro", "entrando"); const dica = document.querySelector(".dica3d"); if (dica) dica.style.opacity = 0; setTimeout(sino, 1100);
      return new Promise((ok) => { andar = { c: rota(), k: 0, dur: 4.6 / (M.pressa || 1), volta: false, fim: () => { olho.copy(VISTA[0]); mira.copy(VISTA[1]); porta(0); document.body.classList.remove("entrando"); M.marcasSala && M.marcasSala(alvos); ok(); } }; }); }
    function sairDaSala() { if (!M.dentro || andar) return Promise.resolve(); M.fechar && M.fechar(); M.marcasSala && M.marcasSala([]); M.dentro.perto = null; document.body.classList.add("entrando"); const de = olho.clone(), para = mira.clone();
      return new Promise((ok) => { const c = rota(); c.points[4].copy(de); c.updateArcLengths(); VISTA[2] = para; andar = { c, k: 0, dur: 2.8 / (M.pressa || 1), volta: true, fim: () => { M.dentro = dentroDe.d = null; porta(0); pano(0); U.uNev.value = 1; document.body.classList.remove("dentro", "entrando"); ok(); } }; }); }
    M.entrar = entrar; M.sair = sairDaSala; M.temSala = (id) => id === "perfil"; M.aoFecharPainel = () => { if (M.dentro) M.dentro.perto = null; };
    // com o celular de controle, a lista do que se pode abrir aqui dentro e o botão de sair
    M.acoesDentro = () => (!M.dentro || andar ? [] : [...alvos.map((a, i) => ({ id: "alvo:" + i, t: a.nome, tipo: "abrir" })), { id: "sair", t: "Sair da cafeteria", sub: "volta para a rua", tipo: "seguir" }]);
    M.fazerDentro = (id) => { if (!M.dentro) return; if (id === "sair") return sairDaSala(); const a = alvos[+id.split(":")[1]]; if (a) a.acao(); };
    sair.addEventListener("click", sairDaSala);
    addEventListener("keydown", (e) => { if (M.dentro && e.key === "Escape" && !(M.painelAberto && M.painelAberto())) sairDaSala(); });
  });
})();

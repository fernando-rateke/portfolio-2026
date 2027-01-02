/* A cidade do Blender (modelos/cidade.glb, feita por blender/cidade/gerar.py): põe as texturas nos materiais, a luz assada e
   diz aos outros arquivos onde ficam o beco, a cafeteria, o pátio dos certificados, o armazém e o poço.

   A luz assada (luz.bin, feita por blender/cidade/luz.py) é uma grade de pontos: quanto céu cada ponto enxerga e quanta luz
   quente chega das janelas e lâmpadas. É ela que escurece debaixo dos beirais e acende o chão na frente da cafeteria. */
(() => {
  const M = (window.MUNDO = window.MUNDO || {});
  M.builders = M.builders || [];
  M.builders.push(async (M) => {
    const { T, scene, V3, load, tx } = M;
    const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

    /* ---------- o desenho do beco (o mesmo de gerar.py; lá, y = -z) ---------- */
    const becoX = (z) => { const y = -z, k = suave(-30, -14, y) * (1 - suave(40, 57, y)); return k * (2.7 * Math.sin((y + 12) * 0.145) + 0.9 * Math.sin((y + 3) * 0.31)); };
    const ESC0 = -58.6, ESC1 = -62.8, Y_PATIO = 2.24;
    M.becoX = becoX; M.h = (x, z) => clamp((ESC0 - z) / (ESC0 - ESC1), 0, 1) * Y_PATIO;
    M.L = { ESC0, ESC1, Y_PATIO, KOSATSU: { x: 4.1, y: Y_PATIO, z: -69.6 } };
    M.porta = V3(0, Y_PATIO, -74); // o vão do armazém (trancado)
    M.poco = V3(-0.3, Y_PATIO, -70.9); // o poço: a passagem para o Ato 2

    /* ---------- a luz assada ---------- */
    const [trechos, info, bin] = await Promise.all([fetch("/cidade/modelos/cidade.json" + M.VERSAO).then((r) => r.json()), fetch("/cidade/modelos/luz.json" + M.VERSAO).then((r) => r.json()), fetch("/cidade/modelos/luz.bin" + M.VERSAO).then((r) => r.arrayBuffer())]);
    M.trechos = trechos; // o que cada trecho do passeio enxerga (alcance.js)
    const vol = new T.Data3DTexture(new Uint8Array(bin), info.n[0], info.n[1], info.n[2]);
    vol.format = T.RGFormat; vol.type = T.UnsignedByteType; vol.minFilter = vol.magFilter = T.LinearFilter; vol.unpackAlignment = 1; vol.needsUpdate = true;
    const U = { uLuz: { value: vol }, uLMin: { value: V3(...info.min) }, uLN: { value: V3(...info.n) }, uQuente: { value: new T.Color(1.0, 0.5, 0.2) } };
    /* A claridade do céu nublado muda só com a inclinação da superfície: uma parábola medida na foto do céu (erro de 0,2%)
       faz a conta que o three.js faria consultando o mapa do céu várias vezes por pixel. Só o que brilha ainda consulta. */
    const CEU = "vec3 ceuLiso(float y){ return vec3(.242, .2496, .2205) + y * (vec3(.1412, .1458, .1316) + y * vec3(.0405, .0436, .0404)); }";
    const banhar = (m, brilha) => { m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP; varying vec3 vWN;")
          .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = mat3(modelMatrix) * objectNormal;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nprecision mediump sampler3D; uniform sampler3D uLuz; uniform vec3 uLMin, uLN, uQuente; varying vec3 vWP; varying vec3 vWN; " + CEU)
          .replace("#include <lights_fragment_maps>", `vec3 cima = viewMatrix[1].xyz; iblIrradiance += PI * ceuLiso(dot(geometry.normal, cima)); // (segunda coluna: o eixo vertical visto da câmera)
            ${brilha ? "radiance += getIBLRadiance(geometry.viewDir, geometry.normal, material.roughness);" : "radiance += ceuLiso(dot(normalize(mix(reflect(-geometry.viewDir, geometry.normal), geometry.normal, material.roughness * material.roughness)), cima));"}`)
          .replace("#include <aomap_fragment>", `#include <aomap_fragment>
            { vec3 g = (vWP + normalize(vWN) * (gl_FrontFacing ? .3 : -.3) - uLMin) / ${info.passo.toFixed(2)};
              vec3 b = min(g, uLN - 1. - g); float d = smoothstep(-1., 3., min(b.x, b.z)) * (1. - smoothstep(uLN.y - 4., uLN.y - 1., g.y));
              vec2 l = texture(uLuz, (g + .5) / uLN).rg; float ceu = mix(.8, l.r * l.r, d), q = l.g * l.g * 4. * d;
              reflectedLight.indirectDiffuse *= .11 + 1.1 * ceu; reflectedLight.indirectSpecular *= ceu * ceu;
              reflectedLight.indirectDiffuse += uQuente * q * 2.2 * diffuseColor.rgb; }`); };
      m.customProgramCacheKey = () => "banho" + !!brilha; return m; };
    M.banhar = banhar;

    /* ---------- os materiais: o nome vem do Blender, a textura é do site (Poly Haven, CC0) ---------- */
    const TEX = { ripa: ["dark_planks"], ripa2: ["weathered_plank_siding", 1.5], tabua: ["brown_planks_03"], tabua2: ["weathered_planks", 1.5], viga: ["wood_planks_grey", 1.35], queimada: ["japanese_wooden_wall", 3.2],
      zinco: ["rusty_corrugated_iron"], zinco2: ["rusty_metal_sheet"], zinco3: ["corrugated_iron_02"], reboco: ["worn_mossy_plasterwall"], reboco2: ["rough_plaster_broken"],
      pedra: ["mossy_stone_wall", 1.4], pedra2: ["japanese_stone_wall"], chao: ["stone_pathway", 1, 0.45], terra: ["aerial_grass_rock"] };
    const LISO = { telha: 0.5, vidro: 0.25, fio: 0.6, agua: 0.05, flor: 0.6, folha: 0.7, ferro: 0.5, pano: 0.95, papel: 0.95 };
    const feitos = {};
    const material = (nome) => { if (feitos[nome]) return feitos[nome]; let m;
      if (nome === "luz") { m = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }); m.color.setRGB(2 * 1.25, 2 * 0.68, 2 * 0.28); } // a cor dos vértices vem pela metade
      else if (nome === "vitrine") m = new T.MeshStandardMaterial({ color: "#000000", roughness: 0.08, metalness: 0, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }); // só o reflexo do céu
      else if (nome === "letra") m = new T.MeshStandardMaterial({ color: "#e2cfa4", emissive: "#6a5230", emissiveIntensity: 0.6, roughness: 0.6 });
      else if (TEX[nome]) { const [t, k = 1, br = 1] = TEX[nome], rep = [64, 64]; // (as coordenadas vêm divididas por 64, para caber em 16 bits)
        m = new T.MeshStandardMaterial({ map: tx(t, "diff", rep, true), normalMap: tx(t, "nor", rep), roughnessMap: tx(t, "arm", rep), roughness: br, metalness: 0, vertexColors: true, side: T.DoubleSide }); m.color.setRGB(2 * k * 0.94, 2 * k, 2 * k * 1.05); } // um tom mais frio, de dia de chuva
      else { m = new T.MeshStandardMaterial({ roughness: LISO[nome] == null ? 0.8 : LISO[nome], metalness: 0, vertexColors: true, side: T.DoubleSide }); m.color.setScalar(2); }
      if (nome === "pedra") { m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 2; } // na escada, duas muretas ficam no mesmo plano: a de trás cede sempre
      m.name = nome; if (nome !== "luz") banhar(m, m.roughness <= 0.5); return (feitos[nome] = m); };
    M.material = material;
    const cidade = await load("cidade"); if (!cidade) throw new Error("a cidade não carregou");
    cidade.traverse((o) => { if (o.isMesh) { o.material = material(o.material.name); o.castShadow = o.receiveShadow = false; } });
    scene.add(cidade); cidade.updateMatrixWorld(true); cidade.traverse((o) => { o.matrixAutoUpdate = false; }); M.cidade = cidade;

    /* ---------- o halo das lâmpadas na neblina ---------- */
    { const t = M.canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,214,150,.75)"); g.addColorStop(0.2, "rgba(255,190,120,.28)"); g.addColorStop(1, "rgba(255,170,100,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(info.lampadas.flat(), 3));
      const p = new T.Points(g, new T.PointsMaterial({ map: t, size: 1.5, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: true })); p.renderOrder = 5; scene.add(p); }

    /* ---------- a sala da cafeteria: a matriz da fachada e a caixa onde não chove nem entra neblina ---------- */
    { const c = info.cafeteria, m = new T.Matrix4().fromArray(c.m); M.sala = { m, inv: m.clone().invert(), centro: V3(c.W / 2, 3.2, 1.5).applyMatrix4(m), W: c.W };
      M.SECO = { u: { uSeco: { value: M.sala.inv } }, glsl: `uniform mat4 uSeco; float seco(vec3 p){ vec3 q = (uSeco * vec4(p, 1.)).xyz; vec3 a = step(vec3(-.05, -.02, -1.), q) * step(q, vec3(${(c.W + 0.05).toFixed(2)}, 6.6, 9.)); return 1. - a.x * a.y * a.z; }` }; }

    /* ---------- a cafeteria: a fachada inteira abre a porta ---------- */
    { const c = info.cafeteria, a = V3(...c.a), b = V3(...c.b), porta = V3(...c.porta), larg = a.distanceTo(b);
      const alvo = new T.Mesh(new T.BoxGeometry(larg, 3.1, 0.5), new T.MeshBasicMaterial({ visible: false })); alvo.position.copy(a).add(b).multiplyScalar(0.5).setY(1.6); alvo.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x); scene.add(alvo);
      M.lojas.push({ id: "perfil", kanji: "喫茶", cor: "#2a3a5a", alvos: [alvo], porta, side: -1, meio: alvo.position.clone() }); }
  });
})();

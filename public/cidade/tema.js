/* A luz da cidade: um dia nublado e chuvoso (antes era o entardecer). (Havia também uma noite, trocada por um botão no canto; o portfólio agora tem um
   estilo só, então o botão saiu e a cidade abre sempre no entardecer. Os valores da noite ficam aqui, sem uso.) */
(() => {
  const M = (window.MUNDO = window.MUNDO || {});
  M.builders = M.builders || [];
  M.builders.push(async (M) => {
    const { T, scene, renderer, sun, hemi } = M;
    const TEMAS = {
      // o nome ficou "entardecer", mas agora é um dia nublado e chuvoso: céu cinza, neblina densa verde-acinzentada, luz difusa
      entardecer: { exp: 0.7, fog: "#7f8780", dens: 0.024, sol: ["#cdd5d2", 0.45], hemi: ["#9aa49f", "#2c302a", 0.62], dir: [-26, 30, -40],
        bb: ["#a7b1a8", "#606a63"], flor: ["#bdb3b4", "#686e6a"], luz: 1.5, emis: 1.2, janela: [0.12, 1.3], estrelas: "#fff4e8" },
      noite: { exp: 0.95, fog: "#141a30", dens: 0.0078, sol: ["#a8bcff", 0.55], hemi: ["#30406e", "#120c16", 0.5], dir: [-10.4, 16.9, -40.4],
        bb: ["#7a88b8", "#28304e"], flor: ["#c8b8e8", "#4a4a78"], luz: 2.2, emis: 1.9, janela: [0.22, 1.7], estrelas: "#ffffff" },
    };
    // materiais com luz própria (o valor de dia fica guardado para voltar)
    const emissivos = [], janelasApagadas = [];
    scene.traverse((o) => { if (!o.isMesh && !o.isPoints) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || m.emissiveIntensity == null || emissivos.includes(m) || janelasApagadas.includes(m)) continue;
      if (m.userData.janela === "apagada") { janelasApagadas.push(m); continue; }
      if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0 && m.emissiveIntensity > 0) { m.userData.ei = m.emissiveIntensity; emissivos.push(m); } } });
    const noiteEmis = new T.Color("#ffc890");
    // o céu da noite é baixado só na primeira vez que alguém escolhe a noite
    function ceuNoite() {
      if (M.ceu.noite) return Promise.resolve(M.ceu.noite);
      return new Promise((ok) => new T.TextureLoader().load("/cidade/tex/ceu-noite.jpg", (t) => { t.mapping = T.EquirectangularReflectionMapping; t.encoding = T.sRGBEncoding;
        const pm = new T.PMREMGenerator(renderer); M.ceu.noite = { fundo: t, env: pm.fromEquirectangular(t).texture }; ok(M.ceu.noite); }, undefined, () => ok(null)));
    }
    async function aplicar(nome) {
      const c = TEMAS[nome]; M.tema = nome; document.body.dataset.tema = nome;
      const ceu = nome === "noite" ? await ceuNoite() : M.ceu.entardecer;
      if (ceu) { scene.background = ceu.fundo; scene.environment = ceu.env; }
      renderer.toneMappingExposure = c.exp; scene.fog.color.set(c.fog); scene.fog.density = c.dens; M.fogDens = c.dens;
      sun.color.set(c.sol[0]); sun.intensity = c.sol[1]; if (M.sunOff) M.sunOff.set(...c.dir).setLength(45);
      if (hemi) { hemi.color.set(c.hemi[0]); hemi.groundColor.set(c.hemi[1]); hemi.intensity = c.hemi[2]; }
      if (M.bbU) { M.bbU.uSun.value.set(c.bb[0]); M.bbU.uSky.value.set(c.bb[1]); }
      if (M.florU) { M.florU.uSun.value.set(c.flor[0]); M.florU.uSky.value.set(c.flor[1]); }
      M.luzK = c.luz;
      for (const m of emissivos) m.emissiveIntensity = m.userData.ei * c.emis;
      // à noite as janelas apagadas ganham um brilho fraco (gente em casa) e as acesas brilham forte
      for (const m of janelasApagadas) { m.emissive = c.janela[0] ? noiteEmis : new T.Color(0); m.emissiveIntensity = c.janela[0]; }
      for (const m of emissivos) if (m.userData.janela === "acesa") m.emissiveIntensity = m.userData.ei * (nome === "noite" ? c.janela[1] : 1);
      if (M.estrelas) M.estrelas.material.uniforms.uCol.value.set(c.estrelas).multiplyScalar(nome === "noite" ? 1.6 : 1);
      if (M.toroLuz) M.toroLuz.userData.k = nome === "noite" ? 1.6 : 1;
      if (M.aoTema) M.aoTema();
    }
    M.aplicarTema = aplicar;

    // um estilo só: o entardecer (o botão de trocar para a noite saiu; a escolha antiga guardada no navegador é ignorada)
    await aplicar("entardecer");
  });
})();

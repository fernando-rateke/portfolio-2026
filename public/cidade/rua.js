/* A rua: a jornada do 1º e do 2º ano exposta ao longo da rua da cidade, em quatro painéis de madeira (como os quadros
   de avisos dos vilarejos), cada um com um telhadinho, uma lanterna e as fotos daquele capítulo coladas em papel washi.
   A câmera anda de um painel ao outro (caminho.js, M.RUA); tocar no painel abre as fotos com o texto. */
(() => {
  const M = (window.MUNDO = window.MUNDO || {});
  M.builders = M.builders || [];
  M.builders.push(async (M) => {
    const { T, scene, V3 } = M; if (!M.RUA || !M.JORNADA) return;
    const fotos = M.JORNADA.acts, url = (u) => (/^https?:|^\//.test(u) ? u : "/vale/" + u);
    const imagem = (u) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = u; });
    const madeira = new T.MeshStandardMaterial({ color: "#3a2416", roughness: 0.75 }), telha = new T.MeshStandardMaterial({ color: "#2a2e34", roughness: 0.55, metalness: 0.25 });
    const LW = 2.4, LH = 1.66, Y = 1.98;
    for (const r of M.RUA) {
      const g = new T.Group(); g.position.set(r.x, M.h ? Math.max(0, M.h(r.x, r.z)) : 0, r.z);
      const cam = V3(-r.x * 0.35, 0, r.z + 4.7); g.rotation.y = Math.atan2(cam.x - r.x, cam.z - r.z); scene.add(g);
      const box = (w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
      for (const sx of [-1, 1]) box(0.12, Y + LH / 2 + 0.55, 0.12, madeira, sx * (LW / 2 + 0.1), (Y + LH / 2 + 0.55) / 2, 0);
      box(LW + 0.34, 0.08, 0.1, madeira, 0, Y + LH / 2 + 0.06, 0); box(LW + 0.34, 0.08, 0.1, madeira, 0, Y - LH / 2 - 0.06, 0); box(LW + 0.1, LH + 0.1, 0.05, madeira, 0, Y, -0.04);
      for (const s of [-1, 1]) { const tl = box(LW + 0.9, 0.05, 0.5, telha, 0, Y + LH / 2 + 0.5, s * 0.2); tl.rotation.x = s * 0.55; }
      box(LW + 1.0, 0.07, 0.07, madeira, 0, Y + LH / 2 + 0.62, 0);
      // a lanterna pendurada no canto do telhadinho, acesa
      const lt = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 0.34, 14), new T.MeshStandardMaterial({ color: "#c8281e", emissive: new T.Color("#ff9a5a"), emissiveIntensity: 1.4, roughness: 0.8 }));
      lt.position.set(LW / 2 + 0.32, Y + LH / 2 + 0.05, 0.12); g.add(lt);
      // o papel com as fotos: desenhado num canvas e atualizado quando as fotos chegam
      const tex = M.canvasTex(1600, 1106, () => {}), cv = tex.image, c = cv.getContext("2d");
      const desenha = (ims) => { const W = cv.width, H = cv.height;
        c.fillStyle = "#efe5d0"; c.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(120,96,60,${Math.random() * 0.07})`; c.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
        c.fillStyle = "#b5301b"; c.fillRect(0, 0, W, 150); c.fillStyle = "#8a2014"; c.fillRect(0, 146, W, 6);
        c.fillStyle = "#fff3e4"; c.font = `800 92px ${M.JP}`; c.textBaseline = "middle"; c.fillText(r.kj, 50, 80);
        c.font = `700 64px ${M.JPS}`; c.fillText(r.nome, 190, 70); c.font = `400 30px ${M.JPS}`; c.globalAlpha = 0.8; c.fillText(r.jp + "  ·  1º e 2º ano", 192, 122); c.globalAlpha = 1;
        const lista = r.fotos.map((i, k) => ({ f: fotos[i], im: ims[k] })), n = lista.length, x0 = 40, y0 = 190, aw = W - 80, ah = H - y0 - 40;
        const caixas = n <= 2 ? lista.map((_, k) => [x0 + k * (aw / n), y0, aw / n - 24, ah]) : [[x0, y0, aw * 0.52, ah], ...lista.slice(1).map((_, k) => [x0 + aw * 0.54 + (k % 2) * (aw * 0.23), y0 + Math.floor(k / 2) * (ah / 2), aw * 0.22, ah / 2 - 16])];
        lista.forEach(({ f, im }, k) => { const [x, y, w, h] = caixas[k], rot = ((k * 37) % 5 - 2) * 0.008;
          c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(rot); c.shadowColor = "rgba(0,0,0,.3)"; c.shadowBlur = 18; c.shadowOffsetY = 6; c.fillStyle = "#fbf8f1"; c.fillRect(-w / 2, -h / 2, w, h); c.shadowColor = "transparent";
          const pad = 12, cap = k === 0 || n <= 2 ? 64 : 46, iw = w - pad * 2, ih = h - pad * 2 - cap;
          if (im) { const s2 = Math.max(iw / im.width, ih / im.height), sw = iw / s2, sh = ih / s2; c.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, -w / 2 + pad, -h / 2 + pad, iw, ih); }
          else { c.fillStyle = "#d8ccb4"; c.fillRect(-w / 2 + pad, -h / 2 + pad, iw, ih); }
          c.fillStyle = "#2a1c14"; c.font = `600 ${k === 0 || n <= 2 ? 30 : 22}px ${M.JPS}`; c.textBaseline = "middle"; let tt = f.t; while (c.measureText(tt).width > iw && tt.length > 4) tt = tt.slice(0, -2) + "…"; c.fillText(tt, -w / 2 + pad, h / 2 - cap / 2);
          c.restore(); });
        // um carimbo no canto: tocar abre as fotos
        c.fillStyle = "#b5301b"; c.beginPath(); c.arc(W - 90, 78, 46, 0, 7); c.fill(); c.fillStyle = "#fff3e4"; c.font = `800 46px ${M.JP}`; c.textAlign = "center"; c.fillText("写", W - 90, 80); c.textAlign = "left";
        tex.needsUpdate = true; };
      desenha([]); Promise.all(r.fotos.map((i) => imagem(url(fotos[i].img)))).then(desenha);
      const quadro = new T.Mesh(new T.PlaneGeometry(LW, LH), new T.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new T.Color("#fff0dc"), emissiveIntensity: 0.32, roughness: 0.9 }));
      quadro.position.set(0, Y, 0.0); quadro.receiveShadow = true; g.add(quadro);
      g.updateMatrixWorld(true); const w = new T.Vector3(); quadro.getWorldPosition(w);
      const abrir = () => M.abrirAtividade && M.abrirAtividade("jornada", r.fotos[0]);
      if (M.marca) M.marca(quadro, r.nome, abrir);
      if (M.marcador) M.marcador(r.nome, w.clone().add(V3(0, LH / 2 + 0.95, 0)), abrir, 12, r.kj);
      if (M.luzFonte) { const lp = new T.Vector3(); lt.getWorldPosition(lp); M.luzFonte(lp.add(V3(0, 0.1, 0)), "#ffb070", 1.6, 7); }
    }
  });
})();

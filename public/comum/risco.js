/* O risco da cidade do futuro: a passagem do Pavilhão (Ato 2) para a cidade neon (Ato 3).
   Na TV da Iniciação Científica, uma planta técnica (papel azul, quadriculado, traço branco) desenha uma cidade linha a
   linha, como a caneta de um plotter; quando o desenho termina, as linhas acendem em néon e o fundo vira noite. A
   cidade neon abre nesse desenho aceso, que pulsa enquanto ela carrega e depois some na cena de verdade.
   O desenho é sempre o mesmo (semente fixa), nas duas páginas.
   Uso: Risco.desenhar(ctx, w, h, prog 0..1, neon 0..1, t segundos) */
(() => {
  if (window.Risco) return;
  let s = 20261201; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const CORES = ["#ff2bd6", "#22e6ff", "#ffd23a", "#8b6cff", "#ff5a3c"];
  const segs = [], janelas = []; // segmentos [x1, y1, x2, y2, cor, peso], em 0..1 (y para baixo)
  const L = (x1, y1, x2, y2, c, p = 1) => segs.push([x1, y1, x2, y2, c, p]);
  const CHAO = 0.84;
  L(0.02, CHAO, 0.98, CHAO, 1, 1.4);
  // a cota da esquerda (a medida da torre mais alta), como numa planta
  // os prédios: lado a lado, sem se cruzar; alguns com recuos no alto e antena
  const predios = []; let x = 0.05;
  while (x < 0.93) { const w = 0.035 + rnd() * 0.05; if (x + w > 0.95) break; const h = 0.14 + Math.pow(rnd(), 1.4) * 0.5; predios.push({ x, w, h, c: Math.floor(rnd() * CORES.length) }); x += w + 0.006 + rnd() * 0.012; }
  // a torre do meio, a mais alta
  { const m = predios[Math.floor(predios.length / 2)]; m.h = 0.66; m.torre = true; }
  for (const p of predios) { const topo = CHAO - p.h, c = p.c;
    let y0 = topo, x0 = p.x, x1 = p.x + p.w;
    if (p.torre || rnd() < 0.45) { const r = p.w * (0.16 + rnd() * 0.12), d = p.h * (0.18 + rnd() * 0.12);
      L(x0, CHAO, x0, topo + d, c); L(x0, topo + d, x0 + r, topo + d, c); L(x0 + r, topo + d, x0 + r, topo, c); L(x0 + r, topo, x1 - r, topo, c); L(x1 - r, topo, x1 - r, topo + d, c); L(x1 - r, topo + d, x1, topo + d, c); L(x1, topo + d, x1, CHAO, c);
      x0 += r; x1 -= r; y0 = topo + d; }
    else { L(x0, CHAO, x0, topo, c); L(x0, topo, x1, topo, c); L(x1, topo, x1, CHAO, c); }
    if (p.torre || rnd() < 0.4) { const ax = (p.x + p.x + p.w) / 2, ah = 0.03 + rnd() * 0.05 + (p.torre ? 0.06 : 0); L(ax, topo, ax, topo - ah, c, 0.8); if (p.torre) L(ax - 0.012, topo - ah * 0.55, ax + 0.012, topo - ah * 0.55, c, 0.8); }
    // os andares e as colunas das janelas
    const fl = 0.022 + rnd() * 0.01, cols = Math.max(2, Math.round(p.w / 0.016));
    for (let y = CHAO - fl; y > topo + fl * 0.6; y -= fl) { const dentro = y > y0; const a = dentro ? p.x : x0, b = dentro ? p.x + p.w : x1;
      L(a + 0.004, y, b - 0.004, y, c, 0.45);
      for (let k = 0; k < cols; k++) if (rnd() < 0.33) janelas.push([a + ((k + 0.2) / cols) * (b - a), y - fl * 0.82, ((0.6) / cols) * (b - a), fl * 0.62, c, rnd()]); }
    for (let k = 1; k < cols; k++) { const xx = p.x + (k / cols) * p.w; if (xx > x0 && xx < x1) L(xx, CHAO - 0.004, xx, y0 + 0.004, c, 0.3); } }
  // o trilho suspenso que atravessa a cidade, com os pilares
  { const yT = CHAO - 0.12; L(0.02, yT, 0.98, yT, 1, 1.1); L(0.02, yT + 0.012, 0.98, yT + 0.012, 1, 0.6); for (let xx = 0.08; xx < 0.95; xx += 0.11) L(xx, yT + 0.012, xx, CHAO, 1, 0.6); }
  // a cota: a medida da torre, com as setas
  { const m = predios.find((p) => p.torre), yt = CHAO - m.h; L(0.025, CHAO, 0.025, yt, 4, 0.6); L(0.018, yt, 0.032, yt, 4, 0.6); L(0.018, CHAO, 0.032, CHAO, 4, 0.6); L(0.025, yt, 0.02, yt + 0.012, 4, 0.6); L(0.025, yt, 0.03, yt + 0.012, 4, 0.6); L(0.032, yt, m.x, yt, 4, 0.25); }
  // o comprimento acumulado, para a caneta andar a velocidade constante
  const acum = []; let tot = 0; for (const g of segs) { tot += Math.hypot(g[2] - g[0], g[3] - g[1]) + 0.004; acum.push(tot); }
  const mix = (a, b, k) => a + (b - a) * k;
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const RGB = CORES.map(hex), BRANCO = [232, 241, 255];
  const cor = (i, neon, a) => { const c = RGB[i]; return `rgba(${mix(BRANCO[0], c[0], neon) | 0},${mix(BRANCO[1], c[1], neon) | 0},${mix(BRANCO[2], c[2], neon) | 0},${a})`; };

  window.Risco = {
    desenhar(c, w, h, prog, neon, t = 0) {
      const u = Math.min(w, h) / 540;
      // o papel: azul de planta, virando noite
      const bg = [mix(14, 6, neon), mix(58, 4, neon), mix(118, 16, neon)];
      c.fillStyle = `rgb(${bg[0] | 0},${bg[1] | 0},${bg[2] | 0})`; c.fillRect(0, 0, w, h);
      const v = c.createRadialGradient(w / 2, h * 0.55, 0, w / 2, h * 0.55, Math.max(w, h) * 0.75); v.addColorStop(0, "rgba(255,255,255,0)"); v.addColorStop(1, `rgba(0,0,0,${0.35 + neon * 0.3})`); c.fillStyle = v; c.fillRect(0, 0, w, h);
      // o quadriculado, que some quando acende
      if (neon < 1) { c.lineWidth = Math.max(1, u * 0.6); c.strokeStyle = `rgba(200,225,255,${0.1 * (1 - neon)})`; c.beginPath(); const p = w / 48; for (let x = 0; x <= w; x += p) { c.moveTo(x, 0); c.lineTo(x, h); } for (let y = h % p; y <= h; y += p) { c.moveTo(0, y); c.lineTo(w, y); } c.stroke();
        c.strokeStyle = `rgba(200,225,255,${0.06 * (1 - neon)})`; c.beginPath(); for (let x = 0; x <= w; x += p / 4) { c.moveTo(x, 0); c.lineTo(x, h); } c.stroke(); }
      // as janelas acesas (só no néon)
      if (neon > 0.3) { const k = (neon - 0.3) / 0.7; for (const [x, y, ww, hh, ci, r] of janelas) { const pis = 0.65 + 0.35 * Math.sin(t * (1.5 + r * 3) + r * 40); c.fillStyle = cor(ci, 1, 0.38 * k * pis); c.fillRect(x * w, y * h, ww * w, hh * h); } }
      // os traços até onde a caneta chegou; no néon, um halo largo e fraco por baixo do traço
      const ate = prog * tot; let px = null, py = null;
      for (const halo of neon > 0 ? [true, false] : [false]) {
        for (let i = 0; i < segs.length; i++) { const [x1, y1, x2, y2, ci, pe] = segs[i], ini = i ? acum[i - 1] : 0; if (ini >= ate) break;
          const f = Math.min(1, (ate - ini) / (acum[i] - ini)), xe = mix(x1, x2, f), ye = mix(y1, y2, f);
          const pul = neon > 0 ? 0.85 + 0.15 * Math.sin(t * 2.2 + ci * 1.7 + i * 0.002) : 1;
          c.strokeStyle = halo ? cor(ci, neon, 0.16 * neon * pul) : cor(ci, neon, (0.82 + 0.18 * neon) * pul);
          c.lineWidth = (halo ? 7 : 1.15 + neon * 0.9) * pe * u; c.lineCap = "round";
          c.beginPath(); c.moveTo(x1 * w, y1 * h); c.lineTo(xe * w, ye * h); c.stroke(); px = xe; py = ye; } }
      // a ponta da caneta
      if (prog < 1 && px != null) { c.fillStyle = "rgba(255,255,255,.95)"; c.beginPath(); c.arc(px * w, py * h, 2.6 * u, 0, 7); c.fill(); c.fillStyle = "rgba(160,210,255,.25)"; c.beginPath(); c.arc(px * w, py * h, 9 * u, 0, 7); c.fill(); }
    },
    // a mesma cena num canvas que ocupa a tela, animado enquanto `ativo()` for verdadeiro
    tela(cv, { prog = () => 1, neon = () => 1, ativo = () => true } = {}) {
      const c = cv.getContext("2d"), t0 = performance.now();
      const loop = () => { if (!ativo()) return; const dpr = Math.min(devicePixelRatio || 1, 1.5), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
        if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
        this.desenhar(c, W, H, prog(), neon(), (performance.now() - t0) / 1000); requestAnimationFrame(loop); };
      loop();
    },
  };
})();

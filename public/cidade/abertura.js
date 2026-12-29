/* A abertura do portfólio: enquanto a cidade carrega, um ensō (o círculo zen pintado de uma vez só) é pintado num papel
   washi por um pincel de cerdas de verdade: cada cerda carrega a sua tinta, vai secando e falha (pincel seco), a tinta
   empoça no começo, escorre pelas fibras do papel (borrão) e respinga no fim do traço. Um galho de cerejeira cresce
   no canto e floresce conforme carrega. Logo no começo aparecem duas portas: a versão rápida (/resumo), que abre na hora,
   e "Explorar a cidade"; quando a cidade fica pronta, o selo vermelho carimba e a pessoa escolhe entrar com música ou em silêncio. Ao escolher, o papel se desfaz em tinta a partir do centro do círculo e revela a capa (a
   cidade vista de cima). Tudo em canvas 2D, desenhado aos poucos (cada quadro só pinta o pedaço novo), leve.
   ?s=... ou ?limpo (testes e links diretos) pulam a escolha. */
(() => {
  const Q = new URLSearchParams(location.search), direto = Q.has("s") || Q.has("limpo") || Q.has("semcapa");
  const ab = document.getElementById("abertura"); if (!ab) return;
  const cv = ab.querySelector("canvas"), g = cv.getContext("2d"), esc = ab.querySelector(".escolha");
  const DPR = Math.min(devicePixelRatio || 1, 1.5);
  let W = 0, H = 0, cx = 0, cy = 0, R = 0;
  let semente = 7; const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const off = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  let papel, tinta, borrao, borraoBlur, galho, pts = [], cerdas = [], gotas = [], flores = [], petalas = [];

  /* ---------- o papel: fibras de kozo, grão, manchas suaves e a luz morna no meio ---------- */
  function fazPapel() {
    papel = off(W, H); const p = papel.getContext("2d"); semente = 11;
    const gr = p.createRadialGradient(cx, cy, R * 0.2, cx, cy, Math.max(W, H) * 0.75); gr.addColorStop(0, "#f6efe0"); gr.addColorStop(0.6, "#ece2cd"); gr.addColorStop(1, "#d9cbb0"); p.fillStyle = gr; p.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { const x = rnd() * W, y = rnd() * H, r = (60 + rnd() * 220) * DPR; const m = p.createRadialGradient(x, y, 0, x, y, r); m.addColorStop(0, `rgba(${rnd() < 0.5 ? "190,170,130" : "255,250,240"},${0.05 + rnd() * 0.06})`); m.addColorStop(1, "rgba(0,0,0,0)"); p.fillStyle = m; p.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < (W * H) / 260; i++) { p.fillStyle = `rgba(110,88,60,${rnd() * 0.07})`; p.fillRect(rnd() * W, rnd() * H, DPR * (0.6 + rnd()), DPR * (0.6 + rnd())); }
    p.lineCap = "round";
    for (let i = 0; i < 900; i++) { const x = rnd() * W, y = rnd() * H, a = rnd() * 6.283, l = (8 + rnd() * 46) * DPR, c = 0.5 + rnd() * 0.8;
      p.strokeStyle = rnd() < 0.7 ? `rgba(150,124,86,${0.05 + rnd() * 0.09})` : `rgba(255,252,244,${0.25 + rnd() * 0.3})`; p.lineWidth = DPR * (0.4 + rnd() * 0.7);
      p.beginPath(); p.moveTo(x, y); p.bezierCurveTo(x + Math.cos(a + c) * l * 0.3, y + Math.sin(a + c) * l * 0.3, x + Math.cos(a - c) * l * 0.7, y + Math.sin(a - c) * l * 0.7, x + Math.cos(a) * l, y + Math.sin(a) * l); p.stroke(); }
    const v = p.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.78); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(70,48,24,.32)"); p.fillStyle = v; p.fillRect(0, 0, W, H);
  }

  /* ---------- o caminho do pincel: um círculo que não fecha, com pressão que muda e uma leve espiral para dentro ---------- */
  function fazCaminho() {
    pts = []; const n = 420, a0 = -2.35, volta = Math.PI * 2 * 0.93;
    for (let i = 0; i <= n; i++) { const u = i / n, a = a0 + u * volta;
      const r = R * (1 + 0.035 * Math.sin(u * 9.1 + 1) + 0.02 * Math.sin(u * 23) - 0.05 * u * u);
      // pressão: entra pesado, afina, volta a encher na metade e sai num chicote que afina até o fio
      const p = (0.95 - 0.35 * Math.sin(Math.min(1, u * 3) * Math.PI * 0.5) + 0.25 * Math.sin(u * Math.PI * 1.6)) * (u > 0.82 ? Math.pow(1 - (u - 0.82) / 0.18, 1.4) : 1);
      pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, p: Math.max(0.02, p) }); }
    for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; pts[i].nx = -dy / l; pts[i].ny = dx / l; pts[i].tx = dx / l; pts[i].ty = dy / l; }
    cerdas = []; semente = 23; const NC = 90;
    for (let k = 0; k < NC; k++) { const o = (k / (NC - 1)) * 2 - 1; cerdas.push({ o: o + (rnd() - 0.5) * 0.04, tinta: 0.85 + rnd() * 0.35, gasto: 0.55 + rnd() * 0.9 + Math.abs(o) * 0.9, w: 0.7 + rnd() * 0.8, deriva: 0, x: null, y: null }); }
  }
  const LARG = () => R * 0.2;

  /* ---------- o galho de cerejeira: cresce do canto e as flores abrem conforme a cidade carrega ---------- */
  function fazGalho() {
    galho = { ramos: [], prontos: 0 }; semente = 41; flores = [];
    const raiz = { x: W * 1.02, y: H * 0.08 }; const ramo = (x, y, a, l, larg, nivel) => { const pts2 = []; let px = x, py = y, aa = a;
      for (let i = 0; i <= 14; i++) { pts2.push([px, py]); aa += (rnd() - 0.5) * 0.35; px += Math.cos(aa) * l / 14; py += Math.sin(aa) * l / 14; }
      galho.ramos.push({ pts: pts2, larg, nivel });
      if (nivel < 3) for (let k = 0; k < 2 + (nivel === 0 ? 2 : 0); k++) { const j = 4 + Math.floor(rnd() * 9), [bx, by] = pts2[j]; ramo(bx, by, aa + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.6), l * (0.45 + rnd() * 0.2), larg * 0.55, nivel + 1); }
      for (let k = 0; k < (nivel > 0 ? 4 : 2); k++) { const [fx, fy] = pts2[3 + Math.floor(rnd() * 11)]; flores.push({ x: fx + (rnd() - 0.5) * 10 * DPR, y: fy + (rnd() - 0.5) * 10 * DPR, r: (5 + rnd() * 6) * DPR, rot: rnd() * 6.28, quando: 0.15 + rnd() * 0.85, botao: rnd() < 0.25 }); } };
    ramo(raiz.x, raiz.y, Math.PI * 0.86, Math.min(W, H) * 0.62, 13 * DPR, 0);
    galho.ramos.sort((a, b) => a.nivel - b.nivel);
  }
  function desenhaGalho(c, k) {
    c.lineCap = "round"; c.lineJoin = "round";
    galho.ramos.forEach((r, i) => { const vez = Math.min(1, Math.max(0, k * 1.6 - r.nivel * 0.25)); if (vez <= 0) return; const n = Math.max(2, Math.floor(r.pts.length * vez));
      for (let j = 1; j < n; j++) { const u = j / r.pts.length; c.strokeStyle = `rgba(42,28,22,${0.82 - r.nivel * 0.1})`; c.lineWidth = Math.max(0.6, r.larg * (1 - u * 0.75));
        c.beginPath(); c.moveTo(r.pts[j - 1][0], r.pts[j - 1][1]); c.lineTo(r.pts[j][0], r.pts[j][1]); c.stroke(); } });
    for (const f of flores) { const a = Math.min(1, Math.max(0, (k - f.quando) * 6)); if (a <= 0) continue; const r = f.r * (0.4 + 0.6 * a);
      c.save(); c.translate(f.x, f.y); c.rotate(f.rot);
      if (f.botao) { c.fillStyle = `rgba(214,96,120,${a})`; c.beginPath(); c.ellipse(0, 0, r * 0.45, r * 0.7, 0, 0, 6.29); c.fill(); }
      else { for (let p = 0; p < 5; p++) { c.rotate(1.2566); c.fillStyle = `rgba(${246 - p * 2},${190 - p * 4},${202 - p * 3},${0.92 * a})`; c.beginPath(); c.ellipse(0, -r * 0.55, r * 0.42, r * 0.55, 0, 0, 6.29); c.fill(); }
        c.fillStyle = `rgba(200,70,90,${a})`; c.beginPath(); c.arc(0, 0, r * 0.22, 0, 6.29); c.fill();
        c.strokeStyle = `rgba(150,40,60,${0.7 * a})`; c.lineWidth = DPR * 0.6; for (let p = 0; p < 6; p++) { const aa = p * 1.05; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(aa) * r * 0.5, Math.sin(aa) * r * 0.5); c.stroke(); } }
      c.restore(); }
  }

  /* ---------- o pincel: pinta só o trecho novo do caminho, cerda por cerda ---------- */
  let feito = 0; // índice do último ponto pintado
  function pinta(ate) {
    const t = tinta.getContext("2d"), b = borrao.getContext("2d"); t.lineCap = "round"; b.lineCap = "round";
    for (let i = Math.max(1, feito); i <= ate; i++) { const P = pts[i], A = pts[i - 1], u = i / (pts.length - 1), larg = LARG() * P.p;
      for (const c of cerdas) { c.tinta -= 0.00125 * c.gasto * (0.6 + P.p); c.deriva += (rnd() - 0.5) * 0.06; c.deriva *= 0.92;
        const off2 = (c.o + c.deriva * 0.25) * larg * 0.5, x = P.x + P.nx * off2, y = P.y + P.ny * off2;
        if (c.x == null) { c.x = x; c.y = y; }
        const seca = c.tinta < 0.12 + rnd() * 0.22 || (Math.abs(c.o) > 0.8 && rnd() < 0.06 + u * u * 0.5) || (u > 0.86 && rnd() < (u - 0.86) * 3.5) || rnd() < 0.015 + Math.max(0, 0.55 - c.tinta) * 0.12; // falhas finas do pincel ao longo do traço
        if (!seca) { const al = Math.min(1, 0.45 + c.tinta * 0.8) * (0.8 + 0.2 * rnd());
          t.strokeStyle = `rgba(${14 + c.o * 4},${12},${16},${al})`; t.lineWidth = Math.max(0.6 * DPR, (larg / cerdas.length) * 3.4 * c.w);
          t.beginPath(); t.moveTo(c.x, c.y); t.lineTo(x, y); t.stroke();
          if (Math.abs(c.o) > 0.7 && c.tinta > 0.5) { b.strokeStyle = `rgba(20,16,22,${0.05 * c.tinta})`; b.lineWidth = larg * 0.18; b.beginPath(); b.moveTo(c.x, c.y); b.lineTo(x, y); b.stroke(); } }
        c.x = x; c.y = y; }
      // o corpo do traço também escorre um pouco pelo papel (o borrão, que depois é desfocado)
      b.strokeStyle = `rgba(24,18,24,${0.07 * P.p})`; b.lineWidth = larg * 1.15; b.beginPath(); b.moveTo(A.x, A.y); b.lineTo(P.x, P.y); b.stroke();
      // respingos: quando o pincel acelera no fim e no chicote final
      if ((u > 0.8 && rnd() < 0.18) || rnd() < 0.006) for (let k = 0; k < 2; k++) { const d = (8 + rnd() * 40) * DPR, s = (rnd() - 0.4) * 0.9;
        gotas.push({ x: P.x + P.tx * d + P.nx * d * s, y: P.y + P.ty * d + P.ny * d * s, r: (0.8 + rnd() * rnd() * 4.5) * DPR, t: 0 }); }
      // a poça de tinta do começo (o pincel encosta e espera um instante)
      if (i === 1) for (let k = 0; k < 26; k++) { const a = rnd() * 6.28, d = rnd() * LARG() * 0.55; t.fillStyle = `rgba(12,10,14,${0.25 + rnd() * 0.4})`; t.beginPath(); t.arc(P.x + Math.cos(a) * d, P.y + Math.sin(a) * d, LARG() * (0.12 + rnd() * 0.25), 0, 6.29); t.fill(); }
    }
    for (const d of gotas) if (!d.feita) { d.feita = true; t.fillStyle = "rgba(14,12,16,.9)"; t.beginPath(); t.arc(d.x, d.y, d.r, 0, 6.29); t.fill(); b.fillStyle = "rgba(20,16,22,.12)"; b.beginPath(); b.arc(d.x, d.y, d.r * 2.6, 0, 6.29); b.fill(); }
    feito = ate + 1;
  }

  /* ---------- o selo vermelho (ラテケ), com as bordas gastas de pedra entalhada ---------- */
  const selo = (() => { const s = 120, c = off(s, s), x = c.getContext("2d"); semente = 77;
    x.fillStyle = "#b3261b"; x.beginPath(); x.moveTo(6, 8); for (let i = 0; i <= 24; i++) { const u = i / 24; x.lineTo(6 + u * 108 + (rnd() - 0.5) * 3, 6 + (rnd() - 0.5) * 3); } for (let i = 0; i <= 24; i++) x.lineTo(114 + (rnd() - 0.5) * 3, 6 + (i / 24) * 108); for (let i = 0; i <= 24; i++) x.lineTo(114 - (i / 24) * 108, 114 + (rnd() - 0.5) * 3); for (let i = 0; i <= 24; i++) x.lineTo(6 + (rnd() - 0.5) * 3, 114 - (i / 24) * 108); x.fill();
    x.globalCompositeOperation = "destination-out"; x.fillStyle = "#000"; x.font = "700 40px 'Shippori Mincho', 'Noto Serif JP', serif"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText("ラ", 82, 36); x.fillText("テ", 82, 84); x.font = "700 52px 'Shippori Mincho', 'Noto Serif JP', serif"; x.fillText("ケ", 36, 60); x.lineWidth = 3; x.strokeRect(14, 14, 92, 92);
    for (let i = 0; i < 260; i++) { x.globalAlpha = rnd() * 0.6; x.fillRect(rnd() * s, rnd() * s, 1 + rnd() * 2.5, 1 + rnd() * 2.5); } x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; return c; })();

  function tamanho() { W = Math.round(innerWidth * DPR); H = Math.round(innerHeight * DPR); cv.width = W; cv.height = H; cx = W * 0.5; cy = H * 0.44; R = Math.min(W, H) * 0.24;
    fazPapel(); fazCaminho(); fazGalho(); tinta = off(W, H); borrao = off(W, H); borraoBlur = off(W, H); feito = 0; gotas = []; }
  tamanho(); addEventListener("resize", () => { if (fase !== "revelando") { tamanho(); } });

  /* ---------- o ritmo: o traço anda com o carregamento de verdade, mas nunca rápido nem parado demais ---------- */
  let prog = 0, alvo = 0, fase = "pintando", tSelo = 0, tRev = 0, last = performance.now(), quadro = 0, carga = 0;
  const liga = () => { if (!window.THREE || !THREE.DefaultLoadingManager) return setTimeout(liga, 50); const L = THREE.DefaultLoadingManager, o = L.onProgress;
    L.onProgress = (u, a, b) => { carga = Math.max(carga, a / Math.max(b, 1)); if (o) o(u, a, b); }; };
  liga();
  const pronto = () => !!window.cidadePronta;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; quadro++;
    alvo = pronto() ? 1 : Math.min(0.94, 0.1 + carga * 0.84);
    prog += Math.max(0, Math.min(alvo - prog, dt * (pronto() ? 0.75 : 0.32)));
    if (prog > 0) pinta(Math.min(pts.length - 1, Math.floor(prog * (pts.length - 1))));
    if (quadro % 5 === 0) { const bb = borraoBlur.getContext("2d"); bb.clearRect(0, 0, W, H); bb.filter = `blur(${6 * DPR}px)`; bb.drawImage(borrao, 0, 0); bb.filter = "none"; }
    if (fase === "pintando" && prog >= 0.999 && pronto()) { fase = "selo"; tSelo = now; }
    if (fase === "selo" && now - tSelo > 700 && !feitaEscolha) { if (direto) { feitaEscolha = true; escolher(null); } else if (esc.classList.contains("quer3d")) mostraMusica(); }
    // composição: papel, galho, borrão, tinta (que seca: fica um pouco mais quente com o tempo), selo, pétalas
    const k = fase === "revelando" ? Math.min(1, (now - tRev) / 1700) : 0, e = k * k * (3 - 2 * k);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    g.save(); const z = 1 + e * 0.18; g.translate(cx, cy); g.scale(z, z); g.translate(-cx, -cy);
    g.drawImage(papel, 0, 0);
    desenhaGalho(g, Math.min(1, 0.05 + prog));
    g.globalAlpha = 0.9; g.drawImage(borraoBlur, 0, 0); g.globalAlpha = 1;
    g.drawImage(tinta, 0, 0);
    if (fase !== "pintando") { const s = Math.min(1, (now - tSelo) / 380), esc2 = 1 + (1 - s) * 0.45, tam = R * 0.34; g.save(); g.globalAlpha = Math.min(1, s * 1.4) * 0.92;
      g.translate(cx + R * 1.18, cy + R * 0.86); g.rotate(-0.06); g.scale(esc2, esc2); g.drawImage(selo, -tam / 2, -tam / 2, tam, tam); g.restore(); }
    // pétalas que caem devagar do galho
    if (prog > 0.3 && petalas.length < 14 && Math.random() < dt * 1.2) { const f = flores[Math.floor(Math.random() * flores.length)]; if (f) petalas.push({ x: f.x, y: f.y, vx: -(10 + Math.random() * 25) * DPR, vy: (14 + Math.random() * 18) * DPR, r: (3 + Math.random() * 3) * DPR, a: Math.random() * 6, va: (Math.random() - 0.5) * 3 }); }
    for (const p of petalas) { p.x += (p.vx + Math.sin(now / 600 + p.a) * 12 * DPR) * dt; p.y += p.vy * dt; p.a += p.va * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, 0.55 + 0.45 * Math.sin(p.a * 2)); g.fillStyle = "rgba(240,176,190,.9)"; g.beginPath(); g.ellipse(0, 0, p.r, p.r * 0.6, 0, 0, 6.29); g.fill(); g.restore(); }
    petalas = petalas.filter((p) => p.y < H + 20);
    g.restore();
    // a revelação: o papel se desfaz em tinta a partir do centro do círculo, com a borda irregular e escurecida
    if (fase === "revelando") { const rr = R * 0.6 + e * Math.hypot(W, H) * 0.9, N = 90, borda = (a) => 1 + 0.08 * Math.sin(a * 7 + 1.3) + 0.05 * Math.sin(a * 13 + now / 400) + 0.03 * Math.sin(a * 29);
      g.save(); g.filter = `blur(${10 * DPR}px)`; g.fillStyle = `rgba(16,12,18,${0.55 * (1 - e * 0.6)})`; g.beginPath(); for (let i = 0; i <= N; i++) { const a = (i / N) * 6.283, r = rr * borda(a) * 1.06; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.fill(); g.restore();
      g.save(); g.globalCompositeOperation = "destination-out"; g.filter = `blur(${3 * DPR}px)`; g.beginPath(); for (let i = 0; i <= N; i++) { const a = (i / N) * 6.283, r = rr * borda(a); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.fill(); g.restore();
      if (k >= 1) { ab.remove(); document.body.classList.remove("abrindo"); return; } }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // nada que se toca aqui chega ao resto da página (a música só começa pela escolha)
  for (const ev of ["pointerdown", "mousedown", "touchstart", "keydown"]) ab.addEventListener(ev, (e) => e.stopPropagation());
  function escolher(som) {
    if (fase === "revelando") return; esc.classList.remove("on"); fase = "revelando"; tRev = performance.now();
    ab.style.background = "transparent"; // o buraco no papel mostra a cidade, não o fundo da página
    if (som !== null) { try { localStorage.setItem("cidade-som", som ? "1" : "0"); } catch (e) { /* sem storage */ } const M = window.MUNDO || {}; if (M.somEscolha) M.somEscolha(som); }
  }
  esc.querySelectorAll("[data-som]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); escolher(b.dataset.som === "1"); }));
  // as duas portas aparecem logo, enquanto o ensō é pintado: a versão rápida é um link comum; a cidade espera ficar pronta
  let feitaEscolha = false;
  function mostraMusica() { feitaEscolha = true; esc.classList.add("pede-som"); esc.querySelector("[data-som]").focus({ preventScroll: true }); }
  if (!/^pt/i.test(navigator.language || "pt")) esc.querySelectorAll("[data-en]").forEach((el) => { const sp = el.querySelector("span") || el; sp.textContent = el.dataset.en; });
  esc.querySelector("[data-porta='3d']").addEventListener("click", (e) => { e.stopPropagation(); esc.classList.add("quer3d"); if (fase === "selo" && performance.now() - tSelo > 700) mostraMusica(); });
  if (!direto) setTimeout(() => esc.classList.add("on"), 900);
  window.ABERTURA = { pronta: () => fase === "revelando" || !document.body.contains(ab) };
})();

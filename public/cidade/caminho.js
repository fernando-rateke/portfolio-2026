/* O passeio. A câmera fica num lugar de cada vez e o visitante olha em volta (arrastando a tela, ou com as setas).
   Para ir a outro lugar, abre-se o mapa: a câmera sobe num voo contínuo até o céu, a cidade vira uma maquete viva lá
   embaixo, cada lugar tem um carimbo vermelho (hanko) flutuando em cima, e tocar num carimbo faz a câmera mergulhar
   até ele, como um pássaro pousando. Cada lugar visitado ganha o seu selo no caderno (goshuinchō), guardado no navegador. */

(() => {
  const M = (window.MUNDO = window.MUNDO || {});
  M.builders = M.builders || [];
  M.builders.push(async (M) => {
    const { T, camera, sun, scene, L, V3, becoX } = M, chao = M.h;
    // um ponto do beco, à altura dos olhos, no meio do caminho (o beco faz curvas: becoX)
    const no = (z, dx = 0, a = 1.62) => V3(becoX(z) + dx, chao(0, z) + a, z);
    const trecho = (z0, z1) => { const n = Math.max(1, Math.round(Math.abs(z1 - z0) / 3.5)); return Array.from({ length: n + 1 }, (_, i) => no(z0 + (z1 - z0) * i / n)); };
    /* o roteiro do Ato 1 (são 8 minutos de apresentação): a capa, e só duas paradas, a cafeteria e os certificados, no pátio
       do fim do beco. Dos certificados, o poço é direto, sem mapa. Cada parada tem a sua "rota":
       por onde a câmera chega depois de descer. */
    const cafe = M.lojas.find((l) => l.id === "perfil"), cM = cafe.meio, P = M.porta, K = L.KOSATSU;
    const N = [
      { p: V3(-1.9, 1.62, -12), o: V3(-3.1, 2.2, -18), id: "cafeteria", g: "A cidade", nome: "A cafeteria", jp: "喫茶店", entrar: "perfil", rua: true },
      { p: V3(-0.9, L.Y_PATIO + 1.62, -64.6), o: innerWidth < innerHeight ? V3(K.x - 0.6, L.Y_PATIO + 1.6, K.z) : V3(1.75, L.Y_PATIO + 1.35, -70), id: "certificados", g: "O pátio", nome: "Os certificados", jp: "証", rota: trecho(-46, -62.9) },
      { p: V3(-0.6, L.Y_PATIO + 1.62, -67), o: V3(M.poco.x, L.Y_PATIO + 0.9, M.poco.z), id: "poco", g: "O pátio", nome: "O poço", jp: "井戸", atravessar: true },
    ];
    const lugares = N.map((n, i) => i);
    // o kanji do carimbo de cada lugar e onde ele flutua no mapa visto do céu
    const HANKO = { cafeteria: ["喫", V3(cM.x, 8, cM.z)], certificados: ["証", V3(K.x, L.Y_PATIO + 5, K.z)], poco: ["井", V3(M.poco.x - 1.5, L.Y_PATIO + 6, M.poco.z)] };
    M.lugares = lugares.map((i, k) => ({ i: k, id: N[i].id, g: N[i].g, nome: N[i].nome, jp: N[i].jp, kj: (HANKO[N[i].id] || ["印"])[0] }));
    let aqui = 0;
    { const q = M.Q.get("s"); if (q != null) aqui = Math.max(0, Math.min(lugares.length - 1, parseInt(q, 10) || 0)); }
    const noLugar = (k) => N[lugares[k]];
    // o selo de cada lugar visitado fica guardado neste navegador
    let selos = []; try { selos = JSON.parse(localStorage.getItem("cidade-selos") || "[]"); } catch (e) { selos = []; }
    const carimbar = (id) => { if (selos.includes(id)) return false; selos.push(id); try { localStorage.setItem("cidade-selos", JSON.stringify(selos)); } catch (e) { /* sem storage */ } return true; };

    /* ---------- a câmera: no lugar, voando, ou lá em cima no céu ---------- */
    /* o céu: uma vista de drone, inclinada, que corre ao longo da cidade (arrastar ou rolar anda pelo mapa, da rua ao
       lago); começa onde as três paradas aparecem juntas */
    const OFF = V3(-20, 27, 30), CEU = { p: V3(), o: V3() }; let zF = 0, zFA = 0;
    const Z0 = 0, Z1 = -62; // o mapa só anda pelo que existe: da rua até a porta
    const ajustaCeu = () => { const a = innerWidth / innerHeight; OFF.set(a < 0.8 ? 6 : 27, a < 0.8 ? 64 : 36, a < 0.8 ? 34 : 34); };
    const poseCeu = (z, out = CEU) => { out.o.set(-6, 3, z); out.p.copy(out.o).add(OFF); return out; };
    addEventListener("resize", ajustaCeu); ajustaCeu(); M.CEU = CEU;
    const andarCeu = (dz) => { zF = Math.max(Z1, Math.min(Z0, zF + dz)); }; M.andarCeu = andarCeu;
    addEventListener("wheel", (e) => { if (modo === "ceu" && !M.dentro) andarCeu(-e.deltaY * 0.12); }, { passive: true });
    // sem ?s na URL, começa na capa (a câmera no alto, a cidade de fim de tarde e o nome)
    let modo = M.Q.has("s") || M.Q.has("semcapa") ? "lugar" : "capa", voo = null, rota = null, yaw = 0, pitch = 0, yawA = 0, pitchA = 0, mx = 0, my = 0, fogK = 1;
    const olho = new T.Vector3(), mira = new T.Vector3(), tmp = new T.Vector3(), dir = new T.Vector3(), up = V3(0, 1, 0);
    { const n = noLugar(aqui); olho.copy(n.p); mira.copy(n.o); }
    M.olhar = (dx, dy) => { yaw = Math.max(-2.6, Math.min(2.6, yaw - dx * 1.4)); pitch = Math.max(-0.55, Math.min(0.5, pitch - dy)); };
    addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; } });
    // arrastar a tela olha em volta (o clique continua funcionando: só conta como arrasto depois de alguns pixels)
    { const cv = M.renderer.domElement; let arr = null;
      cv.addEventListener("pointerdown", (e) => { if (!M.dentro) arr = [e.clientX, e.clientY]; });
      addEventListener("pointermove", (e) => { if (!arr || M.dentro) return; const dx = e.clientX - arr[0], dy = e.clientY - arr[1]; arr = [e.clientX, e.clientY];
        if (modo === "lugar") M.olhar(dx / innerWidth * 1.6, dy / innerHeight * 1.1); else if (modo === "ceu") andarCeu(dy * 0.35); });
      addEventListener("pointerup", () => { arr = null; }); addEventListener("pointercancel", () => { arr = null; }); }
    const bez = (a, b, c, d, u, out) => { const v = 1 - u; return out.set(0, 0, 0).addScaledVector(a, v * v * v).addScaledVector(b, 3 * v * v * u).addScaledVector(c, 3 * v * u * u).addScaledVector(d, u * u * u); };
    const suave = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
    // de onde a câmera chega a um lugar: reto de cima, pelo vão entre os telhados (o beco é apertado demais para vir de lado)
    const chegada = (p, alto = 24) => p.clone().add(V3(0, alto, 1.5));
    function voar(paraP, paraO, b, c, dur, fim) { voo = { a: camera.position.clone(), b, c, d: paraP.clone(), oa: mira0().clone(), ob: paraO.clone(), t0: null, dur, fim, ceu: true }; }
    const mira0 = () => tmp.copy(camera.position).add(camera.getWorldDirection(dir).multiplyScalar(30));
    function subir(depois) { if (modo === "ceu" || voo || M.dentro) return; fecharTudo();
      zF = zFA = innerWidth < innerHeight * 0.8 ? -50 : -54; poseCeu(zF);
      const a = camera.position.clone(); voar(CEU.p, CEU.o, a.clone().add(V3(0, 20, 0)), CEU.p.clone().add(V3(4, -4, 6)), 1.7, () => { modo = "ceu"; ui(); if (depois) depois(); });
      modo = "subindo"; ui(); }
    function pousar(k, auto, depois) { k = Math.max(0, Math.min(lugares.length - 1, k)); if (M.dentro) return; fecharTudo(); const n = noLugar(k);
      // o poço não é parada: dos certificados, vai direto; de outro lugar, chega aos certificados e segue
      if (n.atravessar && M.atravessar) { if (modo === "lugar" && N[aqui].id === "certificados") M.atravessar(); else pousar(1, false, () => M.atravessar()); return; }
      const alto0 = modo === "ceu" || modo === "capa", de = camera.position.clone(), alto = alto0 ? 0 : 26;
      if (k === aqui && modo === "lugar") { if (auto && n.entrar && M.entrar) M.entrar(n.entrar); return; }
      const fim = () => { modo = "lugar"; aqui = k; yaw = pitch = yawA = pitchA = 0; chegou(k); if (auto && n.entrar && M.entrar) setTimeout(() => M.entrar(n.entrar), 350); if (depois) setTimeout(depois, 250); };
      // com rota: desce até o começo dela (olhando para frente) e segue a pé até a parada
      const alvoP = n.rota ? n.rota[0] : n.p, alvoO = n.rota ? n.rota[2] : n.o;
      const b = alto0 ? de.clone().lerp(alvoP, 0.5).setY(de.y * 1.05) : de.clone().add(V3(0, alto, 0));
      const dur = alto0 ? 2.0 : Math.min(3.0, 1.3 + de.distanceTo(alvoP) / 90);
      const c = chegada(alvoP);
      voar(alvoP, alvoO, b, c, dur, n.rota ? () => seguir([...n.rota, n.p], n.o, fim) : fim);
      modo = "descendo"; aqui = k; ui(); }
    // seguir uma rota a pé: a câmera anda pela curva olhando um pouco à frente e, no fim, vira para o que se vai ver
    /* op (opcional): nome do passeio (vida.js põe as coisas para acontecer nele), vel(ponto, quanto falta) em metros por segundo, e
       mira(e): para onde se olha em cada altura do caminho. Sem vel, a duração sai do comprimento. */
    function seguir(pts, olharFim, fim, op = {}) { const c = new T.CatmullRomCurve3(pts.map((p) => p.clone()), false, "centripetal"); const L0 = c.getLength();
      rota = { c, o: olharFim.clone(), t0: null, dur: Math.max(2.0, Math.min(8, L0 / 8)), fim, op, L: L0, t: 0, pressa: false }; modo = "descendo";
      if (op.vel) { const n = 240, tab = [0], p = V3(); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; c.getPointAt(f, p); tab.push(tab[i] + L0 / n / (op.vel(p, L0 * (1 - f)) * Math.min(1, 0.22 + f * 14, 0.16 + (1 - f) * 12))); } rota.tab = tab; rota.dur = tab[n]; }
      if (M.vida) M.vida.comecar(op.nome || ""); }
    // quanto do caminho já foi andado depois de t segundos
    const andado = (r) => { if (!r.tab) { const u = Math.min(1, r.t / r.dur); return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; } let a = 0, b = r.tab.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (r.tab[m] <= r.t) a = m; else b = m; } return Math.min(1, (a + Math.min(1, (r.t - r.tab[a]) / (r.tab[b] - r.tab[a]))) / (r.tab.length - 1)); };
    // quem tem pressa toca na tela (ou aperta espaço, Enter ou a seta) e o passeio acelera
    const aviso = document.createElement("div"); aviso.className = "apressar"; aviso.textContent = "Toque para apressar"; aviso.setAttribute("aria-hidden", "true"); if (!M.Q.has("limpo")) document.body.appendChild(aviso);
    { const s = document.createElement("style"); s.textContent = `.apressar{position:fixed;right:22px;bottom:30px;z-index:6;font:600 13px/1 "Shippori Mincho",Georgia,serif;letter-spacing:.14em;color:#f6eee2;text-shadow:0 1px 8px #000,0 0 2px #000;opacity:0;transition:opacity .8s;pointer-events:none}.apressar.on{opacity:.75}@media (max-width:600px){.apressar{bottom:84px;right:16px}}`; document.head.appendChild(s); }
    M.apressar = () => { if (rota) rota.pressa = true; }; M.rotaK = 1;
    { let pt = null; const botao = (e) => e.target.closest && e.target.closest("button, a, input, [role=button]"); addEventListener("pointerdown", (e) => { pt = botao(e) ? null : [e.clientX, e.clientY]; }, true); addEventListener("pointerup", (e) => { if (pt && rota && rota.t > 0.6 && Math.hypot(e.clientX - pt[0], e.clientY - pt[1]) < 8) M.apressar(); pt = null; }, true);
      addEventListener("keydown", (e) => { if (rota && rota.t > 0.6 && !e.repeat && [" ", "Enter", "ArrowRight", "PageDown"].includes(e.key)) { M.apressar(); e.preventDefault(); } }); }
    /* da capa à cafeteria: plana por cima dos telhados, passa pela casa dos corvos e desce pelo vão do beco. Os pontos foram
       escolhidos por cálculo para ficar a quase um metro de tudo (e dos fios de luz); se mudarem, mude também em blender/cidade/visivel.py e rode de novo. */
    const DESCIDA = [[12.5, 25, 17], [6.2, 14.73, 9.17], [5.23, 10.62, 4.65], [4.23, 5.62, -1.96], [2.78, 3.58, -4.77], [0.1, 1.91, -8.42]].map((p) => V3(...p));
    const OLHAR = new T.CatmullRomCurve3([[-6, 3, -10], [-5, 3.5, -12], [-3.4, 4.3, -10], [-1.4, 3.6, -11], [-1.9, 2.3, -15], [-3.1, 2.2, -18]].map((p) => V3(...p)), false, "centripetal");
    function descer() { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return pousar(0, false); const n = noLugar(0); fecharTudo(); aqui = 0; seguir([camera.position.clone(), ...DESCIDA, n.p], n.o, () => { modo = "lugar"; yaw = pitch = yawA = pitchA = 0; chegou(0); },
        { nome: "descida", vel: (p, falta) => (falta > 34 ? 9 : falta > 23 ? 5 : falta > 11 ? 2.3 : 3.2), mira: (e, o) => OLHAR.getPoint(e, o) }); ui(); }
    // o ritmo do beco: passo normal, quase parado enquanto a boneca salta, devagar diante da janela da sombra
    const PASSO = [[-24, 4.2], [-27.4, 1.3], [-28, 0.6], [-31.5, 0.6], [-34, 2.4], [-36.4, 1.1], [-39, 1.1], [-41.5, 4.2], [-43.5, 5.4], [-56, 5.4], [-60, 3.4]];
    const ritmo = (p) => { for (let i = 1; i < PASSO.length; i++) if (p.z > PASSO[i][0]) { const [a, va] = PASSO[i - 1], [b, vb] = PASSO[i], k = Math.max(0, Math.min(1, (p.z - a) / (b - a))); return va + (vb - va) * k; } return 3.2; };
    M.seguirRota = seguir;
    /* ir a um lugar "pelo mapa" (o controle pelo celular e os botões): a câmera sobe até o céu, mostra a cidade e desce
       no lugar; de dentro da cafeteria, sai antes. auto: ao chegar, entra (na cafeteria) */
    async function pelo(k, auto) { if (voo || rota) return; if (M.dentro && M.sair) { await M.sair(); await new Promise((r) => setTimeout(r, 450)); }
      const n = noLugar(k); if (n.atravessar && modo === "lugar" && N[aqui].id === "certificados") return pousar(k);
      if (modo === "lugar" && Math.abs(k - aqui) === 1 && !n.atravessar) return andarAte(k, auto);
      if (modo === "lugar") { subir(() => setTimeout(() => pousar(k, auto), 250)); } else pousar(k, auto); }
    // a pé, de um lugar ao vizinho: a câmera anda pelo beco (e sobe a escada do pátio)
    function andarAte(k, auto) { const de = noLugar(aqui), n = noLugar(k), a = camera.position.clone(), pts = [a];
      const s = Math.sign(n.p.z - a.z); pts.push(...trecho(a.z + s * 3, n.p.z - s * 2), n.p); // pelo meio do beco, curva por curva
      fecharTudo();
      seguir(pts, n.o, () => { modo = "lugar"; aqui = k; yaw = pitch = yawA = pitchA = 0; chegou(k); if (auto && n.entrar && M.entrar) setTimeout(() => M.entrar(n.entrar), 350); }, n.id === "certificados" ? { nome: "beco", vel: ritmo } : {});
      aqui = k; ui(); }
    M.ir = (id, auto = true) => { const k = N.findIndex((n) => n.id === id); if (k >= 0) pelo(k, auto); };
    const fecharTudo = () => { if (M.painelAberto && M.painelAberto()) M.fechar(); };
    M.irPara = pousar; M.pular = (k) => { voo = rota = null; if (M.vida) M.vida.comecar(""); modo = "lugar"; aqui = Math.max(0, Math.min(lugares.length - 1, k)); yaw = pitch = yawA = pitchA = 0; chegou(aqui, true); };
    M.mapa = () => (modo === "capa" ? comecar() : modo === "ceu" || modo === "subindo" ? pousar(aqui) : subir());
    M.noCeu = () => modo !== "lugar"; M.andando = () => !!(voo || rota);
    M.lugarAtual = () => aqui;
    // seguir em frente: da capa para a cafeteria, da cafeteria para os certificados, dos certificados para o poço
    M.proximo = () => { if (modo === "capa") return comecar(); if (modo !== "lugar") return; pelo(Math.min(lugares.length - 1, aqui + 1), false); };
    M.anterior = () => { if (modo === "lugar" && aqui > 0) pelo(aqui - 1, false); };

    /* ---------- a interface: o nome do lugar, o botão do mapa e, no céu, os carimbos ---------- */
    const css = document.createElement("style");
    css.textContent = `
      .nav-lugar{position:fixed;left:22px;bottom:22px;z-index:5;display:flex;align-items:center;gap:12px;color:#f6eee2;font:600 17px/1.2 "Shippori Mincho","Noto Serif JP",Georgia,serif;text-shadow:0 1px 10px rgba(0,0,0,.6);pointer-events:none;transition:opacity .5s}
      .nav-lugar small{display:block;font-size:12px;letter-spacing:.32em;opacity:.75;margin-top:4px;font-weight:400}
      .nav-lugar .selo{width:42px;height:42px;display:grid;place-items:center;border-radius:5px;background:#b5301b;color:#fff3e4;font-size:16px;line-height:1.05;writing-mode:vertical-rl;transform:rotate(-5deg);box-shadow:inset 0 0 0 2px rgba(255,236,214,.35),0 3px 10px rgba(0,0,0,.35)}
      .nav-lugar.novo .selo{animation:carimbo .9s cubic-bezier(.2,1.4,.4,1)}
      @keyframes carimbo{0%{transform:scale(2.6) rotate(-18deg);opacity:0}55%{transform:scale(.92) rotate(-4deg);opacity:1}100%{transform:scale(1) rotate(-5deg)}}
      .nav-lugar .novo-txt{font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#ffd7a8;opacity:0;transition:opacity .4s}.nav-lugar.novo .novo-txt{opacity:1}
      .nav-mapa{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:6;display:flex;align-items:center;gap:10px;padding:10px 20px 10px 14px;border-radius:999px;border:1px solid rgba(246,238,226,.5);
        background:rgba(20,14,18,.42);color:#f6eee2;font:600 15px "Shippori Mincho","Noto Serif JP",Georgia,serif;cursor:pointer;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);transition:background .25s,transform .25s}
      .nav-mapa:hover,.nav-mapa:focus-visible{background:rgba(181,48,27,.8);outline:none}
      .nav-mapa svg{width:26px;height:26px}.nav-mapa kbd{font:11px monospace;opacity:.6;border:1px solid rgba(246,238,226,.35);border-radius:4px;padding:1px 5px}
      body.no-ceu .nav-lugar{opacity:0}body.voando .marcas,body.no-ceu .marcas{opacity:0;transition:opacity .4s}
      .ceu-ui{position:fixed;inset:0;z-index:5;pointer-events:none;opacity:0;transition:opacity .6s}body.no-ceu .ceu-ui{opacity:1}
      .ceu-tit{position:absolute;left:14px;top:max(12px,2vh);padding:12px 18px 14px;border-radius:10px;background:linear-gradient(135deg,rgba(14,8,12,.62),rgba(14,8,12,.25));backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);z-index:2;text-align:left;color:#f6eee2;font:800 24px/1.2 "Shippori Mincho",Georgia,serif;text-shadow:0 2px 14px rgba(0,0,0,.7)}
      .ceu-tit small{display:block;margin-top:6px;font:400 13px "Shippori Mincho",Georgia,serif;letter-spacing:.16em;opacity:.85}
      .hanko{position:absolute;left:0;top:0;pointer-events:auto;border:0;background:none;padding:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;transform:translate(-50%,-100%);color:#f6eee2}
      .hanko i{display:grid;place-items:center;min-width:44px;height:44px;padding:0 5px;box-sizing:border-box;border-radius:6px;font:800 19px/1 "Shippori Mincho",serif;font-style:normal;color:#b5301b;background:rgba(250,240,222,.92);
        box-shadow:inset 0 0 0 2.5px #b5301b,0 6px 16px rgba(0,0,0,.45);transform:rotate(var(--r,-4deg));transition:transform .25s,background .25s,color .25s;animation:flutua 3.2s ease-in-out infinite;animation-delay:var(--d,0s)}
      .hanko.ok i{background:#b5301b;color:#fff3e4;box-shadow:inset 0 0 0 2.5px rgba(255,236,214,.4),0 6px 16px rgba(0,0,0,.45)}
      .hanko span{font:600 13.5px "Shippori Mincho",Georgia,serif;white-space:nowrap;padding:3px 10px;border-radius:999px;background:rgba(20,14,18,.62);opacity:.0;transform:translateY(-4px);transition:opacity .25s,transform .25s}
      .hanko:hover i,.hanko:focus-visible i,.hanko.on i{transform:rotate(0deg) scale(1.22)}.hanko:hover span,.hanko:focus-visible span,.hanko.on span{opacity:1;transform:none}.hanko:focus-visible{outline:none}
      @keyframes flutua{50%{translate:0 -5px}}
      @media (prefers-reduced-motion:reduce){.hanko i{animation:none}}
      @media (max-width:600px){.ceu-tit{top:66px;left:10px;right:10px;font-size:19px;padding:10px 14px}.ceu-tit .como{display:none}.nav-lugar{left:14px;bottom:84px;font-size:15px}.nav-mapa{bottom:16px}.hanko i{min-width:38px;height:38px;font-size:16px}.hanko span{opacity:1;font-size:12px}}`;
    document.head.appendChild(css);
    const limpo = M.Q.has("limpo");
    const navL = document.createElement("div"); navL.className = "nav-lugar"; navL.innerHTML = `<div class="selo"></div><div><b class="nm"></b><small class="jp"></small><span class="novo-txt">novo selo no caderno</span></div>`;
    const btn = document.createElement("button"); btn.className = "nav-mapa"; btn.type = "button";
    const AVE = `<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M3 15c4-1 7 0 9 2 1-4 4-8 9-9l-2 4c3 0 6 1 9 4-4 0-7 1-9 3-2 3-5 5-9 5 1-2 1-4 0-5-2 0-5-1-7-4z"/></svg>`;
    const ceuUI = document.createElement("div"); ceuUI.className = "ceu-ui"; ceuUI.innerHTML = `<div class="ceu-tit">Para onde?<small></small><small class="como">arraste ou role para andar pelo mapa · toque num carimbo para ir</small></div>`;
    if (!limpo) document.body.append(navL, btn, ceuUI);
    const hk = M.lugares.map((l, k) => { const b = document.createElement("button"); b.type = "button"; b.className = "hanko"; b.style.setProperty("--r", `${((k * 37) % 9) - 5}deg`); b.style.setProperty("--d", `${(k * 0.37) % 3}s`);
      b.innerHTML = `<i>${l.kj}</i><span>${l.nome}</span>`; b.addEventListener("click", (e) => { e.stopPropagation(); if (modo === "ceu") pousar(k); });
      b.addEventListener("pointerenter", () => { hover = k; }); b.addEventListener("pointerleave", () => { if (hover === k) hover = -1; }); b.addEventListener("focus", () => { hover = k; });
      ceuUI.appendChild(b); return { b, p: (HANKO[l.id] || [0, noLugar(k).o])[1] }; });
    let hover = -1;
    function ui() {
      const n = noLugar(aqui), kj = (HANKO[n.id] || ["印"])[0];
      navL.querySelector(".nm").textContent = n.nome; navL.querySelector(".jp").textContent = n.jp; navL.querySelector(".selo").textContent = kj;
      const cima = modo === "ceu" || modo === "subindo";
      btn.innerHTML = cima ? `${AVE}<span>Voltar para ${n.nome.replace(/^(A|O|As|Os) /, (m) => m.toLowerCase())}</span><kbd>M</kbd>` : `${AVE}<span>Mapa</span><kbd>M</kbd>`;
      btn.setAttribute("aria-label", cima ? "Voltar para o lugar" : "Abrir o mapa visto do céu");
      document.body.classList.toggle("no-ceu", modo === "ceu"); document.body.classList.toggle("voando", modo !== "lugar");
      for (const [k, h] of hk.entries()) h.b.classList.toggle("ok", selos.includes(M.lugares[k].id));
      ceuUI.querySelector("small:not(.como)").textContent = `御朱印 · ${M.lugares.filter((l) => selos.includes(l.id)).length} de ${M.lugares.length} selos no caderno`;
    }
    function chegou(k, quieto) { const novo = carimbar(noLugar(k).id); ui(); if (novo && !quieto) { navL.classList.remove("novo"); void navL.offsetWidth; navL.classList.add("novo"); setTimeout(() => navL.classList.remove("novo"), 2600); } }
    btn.addEventListener("click", (e) => { e.stopPropagation(); M.mapa(); });
    addEventListener("keydown", (e) => { if (M.dentro || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) || (M.painelAberto && M.painelAberto())) return;
      const k = e.key.toLowerCase();
      if (k === "m") { M.mapa(); e.preventDefault(); }
      else if (k === "escape" && modo === "ceu") { pousar(aqui); e.preventDefault(); }
      else if (modo === "ceu" && (k === "arrowup" || k === "w" || k === "arrowright")) { andarCeu(-30); e.preventDefault(); }
      else if (modo === "ceu" && (k === "arrowdown" || k === "s" || k === "arrowleft")) { andarCeu(30); e.preventDefault(); }
      else if (modo === "lugar" && (k === "arrowright" || k === "pagedown" || k === " ")) { M.proximo(); e.preventDefault(); }
      else if (modo === "lugar" && (k === "arrowleft" || k === "pageup")) { M.anterior(); e.preventDefault(); }
      else if (modo === "lugar" && k === "a") { M.olhar(-0.12, 0); e.preventDefault(); }
      else if (modo === "lugar" && k === "d") { M.olhar(0.12, 0); e.preventDefault(); }
      else if (modo === "lugar" && (k === "arrowup" || k === "w")) { M.olhar(0, -0.08); e.preventDefault(); }
      else if (modo === "lugar" && (k === "arrowdown" || k === "s")) { M.olhar(0, 0.08); e.preventDefault(); } });
    // pinça para fora (dois dedos se aproximando) abre o mapa
    { let d0 = 0; addEventListener("touchstart", (e) => { if (e.touches.length === 2) d0 = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); }, { passive: true });
      addEventListener("touchmove", (e) => { if (e.touches.length !== 2 || !d0 || M.dentro) return; const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (d < d0 * 0.7) { d0 = 0; if (modo === "lugar") subir(); } }, { passive: true }); }

    // uma coluna de luz em cima do lugar apontado no mapa
    const pilar = new T.Mesh(new T.CylinderGeometry(2.2, 2.2, 120, 24, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
      uniforms: { uT: M.anim ? M.anim.U.uT : { value: 0 } }, vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform float uT; varying vec2 vU; void main(){ float a = pow(1. - vU.y, 2.2) * (0.55 + 0.15 * sin(uT * 3.)); gl_FragColor = vec4(vec3(1., .78, .5) * a, a); }` }));
    pilar.visible = false; pilar.frustumCulled = false; scene.add(pilar);
    const pv = new T.Vector3();
    function carimbos() {
      const ver = modo === "ceu" || (voo && modo === "subindo" && camera.position.y > 22);
      for (const [k, h] of hk.entries()) { pv.copy(h.p).project(camera); const fora = pv.z > 1 || Math.abs(pv.x) > 1.1 || Math.abs(pv.y) > 1.1;
        h.b.style.transform = `translate(${((pv.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-pv.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`; h.b.style.visibility = ver && !fora ? "visible" : "hidden"; h.b.classList.toggle("on", hover === k); }
      pilar.visible = modo === "ceu" && hover >= 0; if (pilar.visible) { const p = hk[hover].p; pilar.position.set(p.x, p.y - 10 + 60, p.z); }
    }

    /* luzes: em vez de dezenas de luzes ligadas ao mesmo tempo, um punhado delas segue a câmera e ocupa o lugar
       das fontes mais próximas (lanternas, máquinas, postes). O número de luzes nunca muda, então nada recompila. */
    const fontes = { p: [], s: [] };
    scene.updateMatrixWorld(true);
    scene.traverse((o) => { if (o === sun || !(o.isPointLight || o.isSpotLight)) return; const w = new T.Vector3(); o.getWorldPosition(w);
      const f = { w, c: o.color.clone(), i: o.intensity, d: o.distance, dec: o.decay, src: o };
      if (o.isSpotLight) { f.tg = new T.Vector3(); o.target.getWorldPosition(f.tg); f.ang = o.angle; f.pen = o.penumbra; fontes.s.push(f); } else fontes.p.push(f); });
    for (const f of [...fontes.p, ...fontes.s]) { f.src.parent && f.src.parent.remove(f.src); if (f.src.target && f.src.target.parent) f.src.target.parent.remove(f.src.target); }
    M.luzFonte = (w, c, i, d) => fontes.p.push({ w, c: new T.Color(c), i, d, dec: 2 });
    const poolP = Array.from({ length: 2 }, () => { // as duas que existem: a do quadro dos certificados e a do poço (cada luz a mais pesa em todo pixel)
      const l = new T.PointLight("#fff", 0, 5, 2); scene.add(l); return l; });
    const poolS = Array.from({ length: Math.min(1, fontes.s.length) }, () => { const l = new T.SpotLight("#fff", 0, 14, 0.9, 0.6, 1.5); scene.add(l, l.target); return l; });
    const fv = new T.Vector3();
    function luzes(pos) {
      camera.getWorldDirection(fv);
      const nota = (f) => { const d = f.w.distanceTo(pos); const frente = f.w.clone().sub(pos).dot(fv) > -4 ? 0 : 25; return d + frente; };
      const ps = fontes.p.map((f) => [nota(f), f]).sort((a, b) => a[0] - b[0]);
      poolP.forEach((l, k) => { const e = ps[k]; if (!e || e[0] > 70) { l.intensity = 0; return; } const f = e[1]; l.position.copy(f.w); l.color.copy(f.c); l.distance = f.d; l.decay = f.dec; l.intensity = (f.live ? f.live() : f.i) * (M.luzK || 1) * Math.min(1, (70 - e[0]) / 20); });
      const ss = fontes.s.map((f) => [nota(f), f]).sort((a, b) => a[0] - b[0]);
      poolS.forEach((l, k) => { const e = ss[k]; if (!e || e[0] > 60) { l.intensity = 0; return; } const f = e[1]; l.position.copy(f.w); l.target.position.copy(f.tg); l.color.copy(f.c); l.distance = f.d; l.angle = f.ang; l.penumbra = f.pen; l.intensity = f.i * (M.luzK || 1) * Math.min(1, (60 - e[0]) / 15); });
    }

    let prevT = 0;
    M.camTick = (t) => {
      const passou = Math.max(0, Math.min(0.25, t - prevT)), dt = Math.min(0.05, passou); prevT = t; if (!rota) M.rotaK = 1; aviso.classList.toggle("on", !!(rota && rota.op.nome && !rota.pressa && rota.t > 1.5 && rota.t < rota.dur - 1.5));
      // uma câmera de fora (os créditos do fim, ou um teste com M.camFix = [olho, alvo]) toma o lugar do passeio
      if (M.cinema || M.camFix) { if (M.cinema) M.cinema(t, passou, camera); else { camera.position.set(...M.camFix[0]); camera.lookAt(...M.camFix[1]); }
        luzes(camera.position); return; }
      if (voo) {
        if (voo.t0 == null) voo.t0 = t;
        const u = Math.min(1, (t - voo.t0) / voo.dur), e = suave(u);
        bez(voo.a, voo.b, voo.c, voo.d, e, olho); mira.copy(voo.oa).lerp(voo.ob, suave(Math.min(1, u * 1.25)));
        camera.position.copy(olho); camera.lookAt(mira);
        if (u >= 1) { const f = voo.fim; voo = null; f(); }
      } else if (rota) {
        M.rotaK += ((rota.pressa ? 3.5 : 1) - M.rotaK) * Math.min(1, dt * 5); rota.t += passou * M.rotaK;
        const u = Math.min(1, rota.t / rota.dur), e = u >= 1 ? 1 : andado(rota), V = M.vida;
        rota.c.getPointAt(e, olho);
        if (rota.op.mira) rota.op.mira(e, mira); else { rota.c.getPointAt(Math.min(1, e + 0.06), tmp); tmp.y += 0.05; mira.copy(tmp).lerp(rota.o, Math.max(0, ((rota.tab ? e : u) - 0.7) / 0.3) ** 2); }
        camera.position.copy(olho);
        if (V) { V.noCaminho(rota.op.nome, olho, rota.L * (1 - e)); const k = Math.min(0.94, V.olhar.k * (camera.aspect < 1 ? 1.5 : 1)) * Math.min(1, (1 - e) * 8); // o que acontece em volta puxa o olhar, sem tirar a câmera do caminho
          if (k > 0) { mira.sub(olho).normalize().multiplyScalar(1 - k).addScaledVector(tmp.copy(V.olhar.p).sub(olho).normalize(), k).add(olho); } }
        camera.lookAt(mira);
        if (V && V.tremor > 0) { const s = V.tremor * V.tremor * 0.022; camera.rotateX(Math.sin(t * 47) * s); camera.rotateZ(Math.sin(t * 39 + 1) * s); }
        if (u >= 1) { const f = rota.fim; rota = null; f(); }
      } else if (modo === "capa") {
        // a capa: a cidade vista de cima, a câmera girando devagar em volta da rua
        const ang = Math.sin(t * 0.045) * 0.22; tmp.copy(CAPA.p).sub(CAPA.o).applyAxisAngle(up, ang); olho.copy(CAPA.o).add(tmp).add(V3(0, Math.sin(t * 0.09) * 1.5, 0)); mira.copy(CAPA.o);
        camera.position.copy(olho); tmp.copy(mira).sub(olho).applyAxisAngle(up, -mx * 0.08); tmp.y -= my * 0.05 * tmp.length(); camera.lookAt(tmp.add(olho));
      } else if (modo === "ceu") {
        zFA += (zF - zFA) * Math.min(1, dt * 3.5); poseCeu(zFA);
        olho.copy(CEU.p).add(V3(Math.sin(t * 0.07) * 3, Math.sin(t * 0.11) * 1.5, Math.cos(t * 0.05) * 2)); mira.copy(CEU.o);
        camera.position.copy(olho); tmp.copy(mira).sub(olho).applyAxisAngle(up, -mx * 0.12); tmp.y -= my * 0.08 * tmp.length(); camera.lookAt(tmp.add(olho));
      } else {
        // no lugar: a posição dele, um balanço quase imperceptível, e o olhar em volta (arrasto + mouse)
        const n = noLugar(aqui); olho.copy(n.p); olho.x += Math.sin(t * 0.13) * 0.05; olho.y += Math.sin(t * 0.21) * 0.025;
        
        yawA += (yaw - yawA) * Math.min(1, dt * 6); pitchA += (pitch - pitchA) * Math.min(1, dt * 6);
        camera.position.copy(olho); tmp.copy(n.o).sub(olho); const L0 = tmp.length();
        tmp.applyAxisAngle(up, yawA - mx * 0.35); tmp.y += (pitchA - my * 0.18) * L0; camera.lookAt(tmp.add(olho)); mira.copy(tmp);
      }
      // lá de cima a névoa afina, para a cidade aparecer
      const alto = camera.position.y; const k = modo === "lugar" ? 1 : Math.max(modo === "capa" ? 0.34 : 0.24, Math.min(1, 1 - (alto - 5) / 30)); fogK += (k - fogK) * Math.min(1, dt * 4);
      if (M.fogDens && scene.fog) scene.fog.density = M.fogDens * fogK;
      luzes(camera.position); carimbos();
    };
    const setas = document.createElement("div"); setas.className = "setas";
    setas.innerHTML = `<button type="button" class="ant" aria-label="Voltar pela rua">‹</button><button type="button" class="prox" aria-label="Seguir pela rua"><span>Seguir</span>›</button>`;
    if (!limpo) document.body.appendChild(setas);
    setas.querySelector(".prox").addEventListener("click", (e) => { e.stopPropagation(); M.proximo(); });
    setas.querySelector(".ant").addEventListener("click", (e) => { e.stopPropagation(); M.anterior(); });
    const cs3 = document.createElement("style");
    cs3.textContent = `.setas{position:fixed;right:22px;bottom:22px;z-index:6;display:flex;gap:8px;transition:opacity .4s}
      .setas button{height:46px;min-width:46px;padding:0 14px;display:flex;align-items:center;gap:10px;border-radius:999px;border:1px solid rgba(246,238,226,.5);background:rgba(20,14,18,.42);color:#f6eee2;font:600 22px/1 "Shippori Mincho",Georgia,serif;cursor:pointer;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);transition:background .25s,transform .25s}
      .setas button span{font-size:14px;letter-spacing:.2em;text-transform:uppercase}.setas button:hover,.setas button:focus-visible{background:rgba(181,48,27,.85);outline:none;transform:translateY(-2px)}
      .setas button:disabled{opacity:.3;pointer-events:none}
      body.capa-on .setas,body.voando .setas{opacity:0;pointer-events:none}
      @media (max-width:600px){.setas{bottom:76px;right:12px}.setas button span{display:none}}`;
    document.head.appendChild(cs3);
    { const loop = () => { setas.querySelector(".ant").disabled = aqui <= 0; requestAnimationFrame(loop); }; requestAnimationFrame(loop); }

    /* ---------- a capa ---------- */
    const CAPA = poseCeu(-10, { p: V3(), o: V3() }); addEventListener("resize", () => poseCeu(-10, CAPA)); // a capa é a cidade vista de cima, como o mapa
    const cs2 = document.createElement("style");
    cs2.textContent = `.capa{position:fixed;inset:0;z-index:8;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;padding:0 max(28px,6vw) max(70px,11vh);
        background:linear-gradient(to top,rgba(14,8,14,.72),rgba(14,8,14,.2) 45%,transparent 70%);color:#fff4e6;opacity:0;pointer-events:none;transition:opacity 1s}
      body.capa-on .capa{opacity:1;pointer-events:auto}
      body.capa-on .nav-lugar,body.capa-on .nav-mapa,body.capa-on .marcas,body.capa-on .cantos .apr{opacity:0!important;pointer-events:none!important}
      .capa .sl{display:flex;align-items:center;gap:14px;margin-bottom:16px}.capa .sl i{font:800 15px/1.05 "Shippori Mincho",serif;font-style:normal;writing-mode:vertical-rl;padding:7px 6px;border-radius:5px;background:#b5301b;color:#fff3e4;transform:rotate(-5deg)}
      .capa .sl span{font:500 13px "Shippori Mincho",serif;letter-spacing:.32em;text-transform:uppercase;opacity:.85}
      .capa .frase{margin:18px 0 0;max-width:520px;font:500 clamp(15px,1.4vw,18px)/1.55 "Shippori Mincho",Georgia,serif;opacity:.9;text-shadow:0 2px 16px rgba(0,0,0,.6)}
      .capa h1{margin:0;font:800 clamp(38px,6.4vw,84px)/1.02 "Shippori Mincho","Noto Serif JP",Georgia,serif;letter-spacing:-.005em;text-shadow:0 6px 40px rgba(0,0,0,.45)}
      /* o botão: um selo vermelho (始, "começo") e a palavra com uma linha que se estende ao passar o mouse */
      .capa button{margin-top:34px;display:flex;align-items:center;gap:16px;padding:0;border:0;background:none;color:#fff4e6;cursor:pointer;font:600 15px "Shippori Mincho",Georgia,serif;letter-spacing:.42em;text-transform:uppercase}
      .capa button i{display:grid;place-items:center;width:50px;height:50px;border-radius:6px;background:#b5301b;color:#fff3e4;font:800 22px/1 "Shippori Mincho",serif;font-style:normal;letter-spacing:0;
        transform:rotate(-4deg);box-shadow:inset 0 0 0 2px rgba(255,236,214,.35),0 8px 24px rgba(0,0,0,.35);transition:transform .35s cubic-bezier(.2,1.4,.4,1)}
      .capa button span{position:relative;padding:6px 0}.capa button span::after{content:"";position:absolute;left:0;bottom:0;height:1px;width:34px;background:rgba(255,244,230,.7);transition:width .45s cubic-bezier(.2,.8,.2,1)}
      .capa button:hover i,.capa button:focus-visible i{transform:rotate(0) scale(1.08)}.capa button:hover span::after,.capa button:focus-visible span::after{width:100%}
      .capa button:focus-visible{outline:none}`;
    document.head.appendChild(cs2);
    const capa = document.createElement("div"); capa.className = "capa";
    capa.innerHTML = `<div class="sl"><i>ラテケ</i><span>Portfólio · Florianópolis</span></div><h1>Fernando<br>Rateke Neto</h1>
      <p class="frase">Técnico em Desenvolvimento de Sistemas, desenvolvedor de software e web designer. Esta cidade conta quem eu sou e o que eu faço.</p>
      <button type="button" aria-label="Entrar na cidade"><i>入</i><span>Entrar na cidade</span></button>`;
    if (!limpo) document.body.appendChild(capa);
    function comecar() { if (modo !== "capa") return; document.body.classList.remove("capa-on"); descer(); }
    capa.querySelector("button").addEventListener("click", (e) => { e.stopPropagation(); comecar(); });
    addEventListener("keydown", (e) => { if (modo === "capa" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); comecar(); } });
    M.comecar = comecar; M.naCapa = () => modo === "capa";
    if (modo === "capa") { document.body.classList.add("capa-on"); camera.position.copy(CAPA.p); camera.lookAt(CAPA.o); }

    /* ---------- o que o controle pelo celular pode pedir agora (sem cursor: botões com nome) ---------- */
    M.acoes = () => {
      if (modo === "capa") return [{ id: "comecar", t: "Entrar na cidade", sub: "desce para o beco", tipo: "seguir" }];
      if (M.dentro && M.acoesDentro) return M.acoesDentro();
      const n = noLugar(aqui), prox = noLugar(Math.min(lugares.length - 1, aqui + 1)), a = [];
      if (modo === "lugar" && aqui < lugares.length - 1) a.push({ id: "seguir", t: prox.atravessar ? "Olhar dentro do poço" : "Seguir: " + prox.nome, sub: prox.atravessar ? "no meio do pátio" : "próximo lugar", tipo: "seguir" });
      if (modo === "lugar" && aqui > 0) a.push({ id: "voltar", t: "Voltar: " + noLugar(aqui - 1).nome, tipo: "voltar" });
      if (n.id === "cafeteria") a.push({ id: "entrar:perfil", t: "Entrar na cafeteria", sub: "quem sou", tipo: "abrir" });
      if (n.id === "certificados") a.push({ id: "certs", t: "Abrir os certificados", sub: "feiras, Iniciação Científica e cursos", tipo: "abrir" });
      a.push({ id: "mapa", t: modo === "lugar" ? "Mapa" : "Fechar o mapa", tipo: "extra" });
      return a; };
    M.fazer = (id) => { if (id === "comecar") return comecar(); if (id === "mapa") return M.mapa(); if (id === "seguir") return M.proximo(); if (id === "voltar") return M.anterior();
      if (id === "entrar:perfil") return M.entrar && M.entrar("perfil"); if (id === "certs") return M.abrir && M.abrir("certificados"); if (id.startsWith("ir:")) { if (modo === "capa") document.body.classList.remove("capa-on"); return M.ir(id.slice(3)); }
      if (M.fazerDentro) M.fazerDentro(id); };
    ui(); if (modo !== "capa") chegou(aqui, true);
  });
})();

/* O passeio. A câmera fica num lugar de cada vez e o visitante olha em volta (arrastando a tela, ou com as setas).
   Para ir a outro lugar, abre-se o mapa: a câmera sobe num voo contínuo até o céu, a cidade vira uma maquete viva lá
   embaixo, cada lugar tem um carimbo vermelho (hanko) flutuando em cima, e tocar num carimbo faz a câmera mergulhar
   até ele, como um pássaro pousando. Cada lugar visitado ganha o seu selo no caderno (goshuinchō), guardado no navegador. */

(() => {
  const M = (window.MUNDO = window.MUNDO || {});
  M.builders = M.builders || [];
  M.builders.push(async (M) => {
    const { T, camera, sun, scene, h, L, V3 } = M;
    const tx = M.trilhaX, yEsc = M.yEsc;
    const chao = (x, z) => (z <= L.Z_ESC0 + 1 && z >= L.Z_ESC1 - 1 && Math.abs(x) < 2 ? yEsc(z) : h(x, z));
    const at = (x, z, a = 1.65) => V3(x, chao(x, z) + a, z);
    /* o roteiro do Ato 1 (são 8 minutos de apresentação): a capa, e só duas paradas, a cafeteria e os certificados.
       O grande torii não é parada: a câmera passa por ele a caminho dos certificados. Dos certificados, a porta (o torii
       do topo) é atravessada direto, sem mapa. Cada parada tem a sua "rota": por onde a câmera chega depois de descer. */
    const cafe = (M.lojas || []).find((l) => l.id === "perfil");
    const cP = cafe ? cafe.porta : V3(-6, 1.6, -20), cS = cafe ? cafe.side : -1;
    const RUA = (M.RUA = [
      { id: "comeco", nome: "O começo", jp: "はじまり", kj: "旅", z: 2, x: 1.5, fotos: [0, 1] },
      { id: "iniciacao", nome: "A Iniciação Científica", jp: "研究", kj: "研", z: -12, x: -1.5, fotos: [2, 3] },
      { id: "febrace", nome: "Rumo à FEBRACE", jp: "旅立ち", kj: "飛", z: -26, x: 1.5, fotos: [4, 5, 6, 7, 8] },
      { id: "feiras", nome: "As feiras", jp: "受賞", kj: "賞", z: -40, x: -1.5, fotos: [9, 10, 11, 12, 13] },
    ]);
    const N = [
      { p: V3(-cS * 1.5, 1.66, cP.z + 4.2), o: V3(cP.x, 2.1, cP.z - 0.4), id: "cafeteria", g: "A cidade", nome: "A cafeteria", jp: "喫茶店", entrar: "perfil", rua: true },
      // a jornada (1º e 2º ano) exposta ao longo da rua, em quatro painéis: anda-se de um ao outro como quem passa slides
      ...RUA.map((r) => ({ p: V3(-r.x * 0.35, 1.64, r.z + 4.7), o: V3(r.x, 1.95, r.z), id: r.id, g: "A rua", nome: r.nome, jp: r.jp, rua: true })),
      { p: at(0.2, -94.5, 1.6), o: V3(4.6, yEsc(-104) + 2.0, -104), id: "certificados", g: "A escadaria", nome: "Os certificados", jp: "証",
        rota: [V3(0, 1.75, -52), V3(0, 1.78, -58), V3(0, 1.8, -64.5), at(0, -72, 1.65), at(0, -80, 1.62), at(0.1, -88, 1.6)] },
      { p: at(0, -108.6, 1.6), o: V3(0, L.Y_TOPO + 2.7, -122), id: "porta", g: "A escadaria", nome: "A porta", jp: "門", atravessar: true },
    ];
    const lugares = N.map((n, i) => i);
    // o kanji do carimbo de cada lugar e onde ele flutua no mapa visto do céu
    const HANKO = { cafeteria: ["喫", V3(cP.x, 9, cP.z)], ...Object.fromEntries(RUA.map((r) => [r.id, [r.kj, V3(r.x, 9, r.z)]])), certificados: ["証", V3(L.KOSATSU.x, yEsc(L.KOSATSU.z) + 8, L.KOSATSU.z)], porta: ["門", V3(0, L.Y_TOPO + 9, -114.5)] };
    M.lugares = lugares.map((i, k) => ({ i: k, id: N[i].id, g: N[i].g, nome: N[i].nome, jp: N[i].jp, kj: (HANKO[N[i].id] || ["印"])[0] }));
    let aqui = 0;
    { const q = M.Q.get("s"); if (q != null) aqui = Math.max(0, Math.min(lugares.length - 1, parseInt(q, 10) || 0)); }
    const noLugar = (k) => N[lugares[k]];
    // o selo de cada lugar visitado fica guardado neste navegador
    let selos = []; try { selos = JSON.parse(localStorage.getItem("cidade-selos") || "[]"); } catch (e) { selos = []; }
    const carimbar = (id) => { if (selos.includes(id)) return false; selos.push(id); try { localStorage.setItem("cidade-selos", JSON.stringify(selos)); } catch (e) { /* sem storage */ } return true; };

    /* ---------- a câmera: no lugar, voando, ou lá em cima no céu ---------- */
    /* o céu: uma vista de drone, inclinada, que corre ao longo da cidade (arrastar ou rolar anda pelo mapa, da rua ao
       lago); começa em cima do lugar onde se está */
    const OFF = V3(-52, 68, 82), CEU = { p: V3(), o: V3() }; let zF = 0, zFA = 0;
    const Z0 = 18, Z1 = -100; // o mapa só anda pelo que existe: da rua até a porta
    const ajustaCeu = () => { const a = innerWidth / innerHeight; OFF.set(a < 0.8 ? -8 : -52, a < 0.8 ? 92 : 68, a < 0.8 ? 64 : 82); };
    const poseCeu = (z, out = CEU) => { out.o.set(0, Math.max(0, h(0, z)) + 4, z); out.p.copy(out.o).add(OFF); return out; };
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
    // de onde a câmera chega a um lugar: de cima e de trás dele (do lado contrário para onde se olha)
    const chegada = (n, alto = 34) => { const tr = n.p.clone().sub(n.o).setY(0).normalize().multiplyScalar(26); return n.p.clone().add(tr).add(V3(0, alto, 0)); };
    function voar(paraP, paraO, b, c, dur, fim) { voo = { a: camera.position.clone(), b, c, d: paraP.clone(), oa: mira0().clone(), ob: paraO.clone(), t0: null, dur, fim, ceu: true }; }
    const mira0 = () => tmp.copy(camera.position).add(camera.getWorldDirection(dir).multiplyScalar(30));
    function subir(depois) { if (modo === "ceu" || voo || M.dentro) return; fecharTudo();
      zF = zFA = Math.max(Z1, Math.min(Z0, noLugar(aqui).p.z - 45)); poseCeu(zF);
      const a = camera.position.clone(); voar(CEU.p, CEU.o, a.clone().add(V3(0, 30, 0)), CEU.p.clone().add(V3(10, -30, 20)), 1.7, () => { modo = "ceu"; ui(); if (depois) depois(); });
      modo = "subindo"; ui(); }
    function pousar(k, auto, depois) { k = Math.max(0, Math.min(lugares.length - 1, k)); if (M.dentro) return; fecharTudo(); const n = noLugar(k);
      // a porta não é parada: dos certificados, atravessa direto; de outro lugar, chega aos certificados e segue
      if (n.atravessar && M.atravessar) { if (modo === "lugar" && N[aqui].id === "certificados") M.atravessar(); else pousar(1, false, () => M.atravessar()); return; }
      const alto0 = modo === "ceu" || modo === "capa", de = camera.position.clone(), alto = alto0 ? 0 : 38;
      if (k === aqui && modo === "lugar") { if (auto && n.entrar && M.entrar) M.entrar(n.entrar); return; }
      const fim = () => { modo = "lugar"; aqui = k; yaw = pitch = yawA = pitchA = 0; chegou(k); if (auto && n.entrar && M.entrar) setTimeout(() => M.entrar(n.entrar), 350); if (depois) setTimeout(depois, 250); };
      // com rota: desce até o começo dela (olhando para frente) e segue a pé até a parada
      const alvoP = n.rota ? n.rota[0] : n.p, alvoO = n.rota ? n.rota[2] : n.o;
      const b = alto0 ? de.clone().lerp(alvoP, 0.35).setY(de.y * 0.9) : de.clone().add(V3(0, alto, 0));
      const dur = alto0 ? 2.0 : Math.min(3.0, 1.3 + de.distanceTo(alvoP) / 90);
      const c = n.rota ? alvoP.clone().add(V3(0, 24, 22)) : chegada(n);
      voar(alvoP, alvoO, b, c, dur, n.rota ? () => seguir([...n.rota, n.p], n.o, fim) : fim);
      modo = "descendo"; aqui = k; ui(); }
    // seguir uma rota a pé: a câmera anda pela curva olhando um pouco à frente e, no fim, vira para o que se vai ver
    function seguir(pts, olharFim, fim) { const c = new T.CatmullRomCurve3(pts.map((p) => p.clone()), false, "centripetal"); const L0 = c.getLength();
      rota = { c, o: olharFim.clone(), t0: null, dur: Math.max(2.0, Math.min(3.6, L0 / 10)), fim }; modo = "descendo"; }
    M.seguirRota = seguir;
    /* ir a um lugar "pelo mapa" (o controle pelo celular e os botões): a câmera sobe até o céu, mostra a cidade e desce
       no lugar; de dentro da cafeteria, sai antes. auto: ao chegar, entra (na cafeteria) */
    async function pelo(k, auto) { if (voo || rota) return; if (M.dentro && M.sair) { await M.sair(); await new Promise((r) => setTimeout(r, 450)); }
      const n = noLugar(k); if (n.atravessar && modo === "lugar" && N[aqui].id === "certificados") return pousar(k);
      if (modo === "lugar" && Math.abs(k - aqui) === 1 && !n.atravessar) return andarAte(k, auto);
      if (modo === "lugar") { subir(() => setTimeout(() => pousar(k, auto), 250)); } else pousar(k, auto); }
    // a pé, de um lugar ao vizinho: a câmera anda pela rua (e pela escadaria), e uma rajada de pétalas passa pela tela
    function andarAte(k, auto) { const de = noLugar(aqui), n = noLugar(k), a = camera.position.clone(), pts = [a];
      const alvo0 = n.rota && k > aqui ? n.rota[0] : n.p;
      for (let i = 1; i < 6; i++) { const u = i / 6, x = a.x + (alvo0.x - a.x) * u, z = a.z + (alvo0.z - a.z) * u; pts.push(V3(x, chao(x, z) + 1.65, z)); }
      if (n.rota && k > aqui) pts.push(...n.rota.slice(1)); pts.push(n.p);
      fecharTudo(); M.rajada && M.rajada(k > aqui ? 1 : -1);
      seguir(pts, n.o, () => { modo = "lugar"; aqui = k; yaw = pitch = yawA = pitchA = 0; chegou(k); if (auto && n.entrar && M.entrar) setTimeout(() => M.entrar(n.entrar), 350); });
      aqui = k; ui(); }
    M.ir = (id, auto = true) => { const k = N.findIndex((n) => n.id === id); if (k >= 0) pelo(k, auto); };
    const fecharTudo = () => { if (M.painelAberto && M.painelAberto()) M.fechar(); };
    M.irPara = pousar; M.pular = (k) => { voo = null; modo = "lugar"; aqui = Math.max(0, Math.min(lugares.length - 1, k)); yaw = pitch = yawA = pitchA = 0; chegou(aqui, true); };
    M.mapa = () => (modo === "capa" ? comecar() : modo === "ceu" || modo === "subindo" ? pousar(aqui) : subir());
    M.noCeu = () => modo !== "lugar"; M.andando = () => !!(voo || rota);
    M.lugarAtual = () => aqui;
    // seguir em frente: da capa para a cafeteria, da cafeteria para os certificados, dos certificados pela porta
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
      .hanko.fim i{background:#1e120c;color:#f2e8d2;box-shadow:inset 0 0 0 2.5px #c8a868,0 6px 16px rgba(0,0,0,.45)}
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
    // o carimbo do fim: os créditos, depois do lago
    const fimB = document.createElement("button"); fimB.type = "button"; fimB.className = "hanko fim"; fimB.innerHTML = `<i>終</i><span>O fim · créditos</span>`; ceuUI.appendChild(fimB);
    fimB.addEventListener("click", (e) => { e.stopPropagation(); if (modo === "ceu" && M.creditos) { pousar(lugares.length - 1); setTimeout(() => M.creditos(), 2700); } });
    const fimP = V3(0, L.Y_AGUA + 14, -338);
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
      const ver = modo === "ceu" || (voo && modo === "subindo" && camera.position.y > 90);
      for (const [k, h] of hk.entries()) { pv.copy(h.p).project(camera); const fora = pv.z > 1 || Math.abs(pv.x) > 1.1 || Math.abs(pv.y) > 1.1;
        h.b.style.transform = `translate(${((pv.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-pv.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`; h.b.style.visibility = ver && !fora ? "visible" : "hidden"; h.b.classList.toggle("on", hover === k); }
      pv.copy(fimP).project(camera); fimB.style.transform = `translate(${((pv.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-pv.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`; fimB.style.visibility = ver && M.creditos ? "visible" : "hidden";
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
    const poolP = Array.from({ length: 3 }, () => { const l = new T.PointLight("#fff", 0, 5, 2); scene.add(l); return l; });
    const poolS = Array.from({ length: 1 }, () => { const l = new T.SpotLight("#fff", 0, 14, 0.9, 0.6, 1.5); scene.add(l, l.target); return l; });
    const fv = new T.Vector3();
    function luzes(pos) {
      camera.getWorldDirection(fv);
      const nota = (f) => { const d = f.w.distanceTo(pos); const frente = f.w.clone().sub(pos).dot(fv) > -4 ? 0 : 25; return d + frente; };
      const ps = fontes.p.map((f) => [nota(f), f]).sort((a, b) => a[0] - b[0]);
      poolP.forEach((l, k) => { const e = ps[k]; if (!e || e[0] > 70) { l.intensity = 0; return; } const f = e[1]; l.position.copy(f.w); l.color.copy(f.c); l.distance = f.d; l.decay = f.dec; l.intensity = (f.live ? f.live() : f.i) * (M.luzK || 1) * Math.min(1, (70 - e[0]) / 20); });
      const ss = fontes.s.map((f) => [nota(f), f]).sort((a, b) => a[0] - b[0]);
      poolS.forEach((l, k) => { const e = ss[k]; if (!e || e[0] > 60) { l.intensity = 0; return; } const f = e[1]; l.position.copy(f.w); l.target.position.copy(f.tg); l.color.copy(f.c); l.distance = f.d; l.angle = f.ang; l.penumbra = f.pen; l.intensity = f.i * (M.luzK || 1) * Math.min(1, (60 - e[0]) / 15); });
    }

    scene.add(sun.target);
    const sunOff = (M.sunOff = sun.position.clone().setLength(45)); // perto: a sombra só precisa cobrir os arredores da câmera; à noite, a lua
    /* a sombra do sol cobre um quadrado em volta da câmera. Em vez de refazer o mapa de sombra a cada quadro, o centro
       anda em degraus de 5 m (e quando o tema muda a direção do sol): parado ou olhando em volta, a sombra não custa nada */
    const sc0 = new T.Vector3(1e9, 0, 0), sDir = new T.Vector3();
    function sombra(p) { const x = Math.round(p.x / 5) * 5, z = Math.round(p.z / 5) * 5, y = Math.round(p.y / 5) * 5;
      if (x === sc0.x && y === sc0.y && z === sc0.z && sDir.equals(sunOff)) return; sc0.set(x, y, z); sDir.copy(sunOff);
      sun.target.position.copy(sc0); sun.position.copy(sc0).add(sunOff); sun.target.updateMatrixWorld(); M.renderer.shadowMap.needsUpdate = true; }
    M.refazSombra = () => { sc0.x = 1e9; };

    let prevT = 0;
    M.camTick = (t) => {
      const dt = Math.min(0.05, t - prevT); prevT = t;
      // uma câmera de fora (os créditos do fim, ou um teste com M.camFix = [olho, alvo]) toma o lugar do passeio
      if (M.cinema || M.camFix) { if (M.cinema) M.cinema(t, dt, camera); else { camera.position.set(...M.camFix[0]); camera.lookAt(...M.camFix[1]); }
        M.semCorte = false; sombra(camera.position); luzes(camera.position); return; }
      if (voo) {
        if (voo.t0 == null) voo.t0 = t;
        const u = Math.min(1, (t - voo.t0) / voo.dur), e = suave(u);
        bez(voo.a, voo.b, voo.c, voo.d, e, olho); mira.copy(voo.oa).lerp(voo.ob, suave(Math.min(1, u * 1.25)));
        camera.position.copy(olho); camera.lookAt(mira);
        if (u >= 1) { const f = voo.fim; voo = null; f(); }
      } else if (rota) {
        if (rota.t0 == null) rota.t0 = t;
        const u = Math.min(1, (t - rota.t0) / rota.dur), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        rota.c.getPointAt(e, olho); rota.c.getPointAt(Math.min(1, e + 0.06), tmp); tmp.y += 0.05;
        mira.copy(tmp).lerp(rota.o, Math.max(0, (u - 0.7) / 0.3) ** 2); camera.position.copy(olho); camera.lookAt(mira);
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
        const g = chao(olho.x, olho.z) + 1.3; if (olho.y < g) olho.y = g;
        yawA += (yaw - yawA) * Math.min(1, dt * 6); pitchA += (pitch - pitchA) * Math.min(1, dt * 6);
        camera.position.copy(olho); tmp.copy(n.o).sub(olho); const L0 = tmp.length();
        tmp.applyAxisAngle(up, yawA - mx * 0.35); tmp.y += (pitchA - my * 0.18) * L0; camera.lookAt(tmp.add(olho)); mira.copy(tmp);
      }
      // lá de cima a cidade inteira aparece: nada é cortado pela distância e a névoa quase some
      const alto = camera.position.y; M.semCorte = modo !== "lugar" && alto > 40;
      const fCeu = M.fogKCeu != null ? M.fogKCeu : 0.45, k = modo === "lugar" ? 1 : Math.max(fCeu, Math.min(1, 1 - (alto - 25) / 70)); fogK += (k - fogK) * Math.min(1, dt * 4);
      if (M.fogDens && scene.fog) scene.fog.density = M.fogDens * fogK;
      sombra(camera.position); luzes(camera.position); carimbos();
    };
    /* ---------- a passagem entre os lugares da rua: uma rajada de pétalas de cerejeira atravessa a tela no sentido em
       que se anda, com as que estão mais perto maiores e desfocadas; dura o tempo da caminhada ---------- */
    const raj = document.createElement("canvas"); raj.className = "rajada"; raj.setAttribute("aria-hidden", "true"); if (!limpo) document.body.appendChild(raj);
    const rc = raj.getContext("2d"); let pet = [], rajAte = 0;
    const rajTam = () => { const d = Math.min(devicePixelRatio || 1, 1.5); raj.width = innerWidth * d; raj.height = innerHeight * d; }; rajTam(); addEventListener("resize", rajTam);
    M.rajada = (sent = 1) => { const W = raj.width, H = raj.height; rajAte = performance.now() + 2600;
      for (let i = 0; i < 90; i++) { const z = Math.random(); pet.push({ x: sent > 0 ? -Math.random() * W * 0.9 : W + Math.random() * W * 0.9, y: Math.random() * H * 1.1 - H * 0.05, z, vx: sent * (W * (0.35 + z * 0.55)), vy: H * (0.03 + Math.random() * 0.08), a: Math.random() * 6.3, va: (Math.random() - 0.5) * 6, ph: Math.random() * 6.3, cor: Math.random() < 0.8 ? [245, 182, 196] : [255, 236, 240] }); } };
    function desenhaRajada(dt) { if (!pet.length) { if (raj.style.opacity !== "0") raj.style.opacity = "0"; return; } raj.style.opacity = "1"; const W = raj.width, H = raj.height; rc.clearRect(0, 0, W, H);
      for (const p of pet) { p.x += p.vx * dt; p.y += (p.vy + Math.sin(p.ph + p.x / W * 9) * H * 0.06) * dt; p.a += p.va * dt; const r = (4 + p.z * 16) * (W / 1400);
        rc.save(); rc.translate(p.x, p.y); rc.rotate(p.a); rc.scale(1, 0.45 + 0.55 * Math.abs(Math.sin(p.a * 1.7))); rc.globalAlpha = 0.55 + p.z * 0.4;
        if (p.z > 0.82) rc.filter = "blur(2px)"; rc.fillStyle = `rgb(${p.cor})`; rc.beginPath(); rc.moveTo(0, -r); rc.bezierCurveTo(r * 0.9, -r * 0.6, r * 0.7, r * 0.8, 0, r); rc.bezierCurveTo(-r * 0.7, r * 0.8, -r * 0.9, -r * 0.6, 0, -r); rc.fill();
        rc.fillStyle = "rgba(220,110,140,.35)"; rc.beginPath(); rc.arc(0, -r * 0.55, r * 0.18, 0, 6.29); rc.fill(); rc.restore(); }
      pet = pet.filter((p) => p.x > -W && p.x < W * 2 && p.y < H * 1.2 && (performance.now() < rajAte || (p.vx > 0 ? p.x < W * 1.1 : p.x > -W * 0.1))); }
    const setas = document.createElement("div"); setas.className = "setas";
    setas.innerHTML = `<button type="button" class="ant" aria-label="Voltar pela rua">‹</button><button type="button" class="prox" aria-label="Seguir pela rua"><span>Seguir</span>›</button>`;
    if (!limpo) document.body.appendChild(setas);
    setas.querySelector(".prox").addEventListener("click", (e) => { e.stopPropagation(); M.proximo(); });
    setas.querySelector(".ant").addEventListener("click", (e) => { e.stopPropagation(); M.anterior(); });
    const cs3 = document.createElement("style");
    cs3.textContent = `.rajada{position:fixed;inset:0;width:100%;height:100%;z-index:7;pointer-events:none;opacity:0;transition:opacity .3s}
      .setas{position:fixed;right:22px;bottom:22px;z-index:6;display:flex;gap:8px;transition:opacity .4s}
      .setas button{height:46px;min-width:46px;padding:0 14px;display:flex;align-items:center;gap:10px;border-radius:999px;border:1px solid rgba(246,238,226,.5);background:rgba(20,14,18,.42);color:#f6eee2;font:600 22px/1 "Shippori Mincho",Georgia,serif;cursor:pointer;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);transition:background .25s,transform .25s}
      .setas button span{font-size:14px;letter-spacing:.2em;text-transform:uppercase}.setas button:hover,.setas button:focus-visible{background:rgba(181,48,27,.85);outline:none;transform:translateY(-2px)}
      .setas button:disabled{opacity:.3;pointer-events:none}
      body.capa-on .setas,body.voando .setas{opacity:0;pointer-events:none}
      @media (max-width:600px){.setas{bottom:76px;right:12px}.setas button span{display:none}}`;
    document.head.appendChild(cs3);
    { let tr = performance.now(); const loop = (now) => { desenhaRajada(Math.min(0.05, (now - tr) / 1000)); tr = now; setas.querySelector(".ant").disabled = aqui <= 0; requestAnimationFrame(loop); }; requestAnimationFrame(loop); }

    /* ---------- a capa ---------- */
    const CAPA = poseCeu(-6, { p: V3(), o: V3() }); addEventListener("resize", () => poseCeu(-6, CAPA)); // a capa é a cidade vista de cima, como o mapa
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
    capa.innerHTML = `<div class="sl"><i>ラテケ</i><span>Portfólio · 3º ano · Colégio SESI de Florianópolis</span></div><h1>Fernando<br>Rateke Neto</h1>
      <p class="frase">Uma cidade, um pavilhão e o futuro: três lugares para contar quem eu sou, o que construí e para onde vou.</p>
      <button type="button" aria-label="Entrar na cidade"><i>入</i><span>Entrar na cidade</span></button>`;
    if (!limpo) document.body.appendChild(capa);
    function comecar() { if (modo !== "capa") return; document.body.classList.remove("capa-on"); pousar(0, false); }
    capa.querySelector("button").addEventListener("click", (e) => { e.stopPropagation(); comecar(); });
    addEventListener("keydown", (e) => { if (modo === "capa" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); comecar(); } });
    M.comecar = comecar; M.naCapa = () => modo === "capa";
    if (modo === "capa") { document.body.classList.add("capa-on"); camera.position.copy(CAPA.p); camera.lookAt(CAPA.o); }

    /* ---------- o que o controle pelo celular pode pedir agora (sem cursor: botões com nome) ---------- */
    M.acoes = () => {
      if (modo === "capa") return [{ id: "comecar", t: "Começar" }];
      if (M.dentro && M.acoesDentro) return M.acoesDentro();
      const n = noLugar(aqui), prox = noLugar(Math.min(lugares.length - 1, aqui + 1)), a = [];
      if (modo === "lugar" && aqui < lugares.length - 1) a.push({ id: "seguir", t: prox.atravessar ? "Atravessar a porta" : "Seguir: " + prox.nome, sub: prox.atravessar ? "vai para o Pavilhão" : "anda pela rua" });
      if (modo === "lugar" && aqui > 0) a.push({ id: "voltar", t: "Voltar: " + noLugar(aqui - 1).nome });
      if (n.id === "cafeteria") a.push({ id: "entrar:perfil", t: "Entrar na cafeteria", sub: "quem sou" });
      const r = RUA.find((x) => x.id === n.id); if (r) a.push({ id: "fotos:" + r.fotos[0], t: "Ver as fotos", sub: n.nome });
      if (n.id === "certificados") a.push({ id: "certs", t: "Abrir os certificados" });
      a.push({ id: "mapa", t: modo === "lugar" ? "Abrir o mapa" : "Fechar o mapa" });
      return a; };
    M.fazer = (id) => { if (id === "comecar") return comecar(); if (id === "mapa") return M.mapa(); if (id === "seguir") return M.proximo(); if (id === "voltar") return M.anterior();
      if (id === "entrar:perfil") return M.entrar && M.entrar("perfil"); if (id.startsWith("fotos:")) return M.abrirAtividade && M.abrirAtividade("jornada", +id.slice(6)); if (id === "certs") return M.abrirAtividade && M.abrirAtividade("certificados", 0); if (id.startsWith("ir:")) { if (modo === "capa") document.body.classList.remove("capa-on"); return M.ir(id.slice(3)); }
      if (M.fazerDentro) M.fazerDentro(id); };
    ui(); if (modo !== "capa") chegou(aqui, true);
  });
})();

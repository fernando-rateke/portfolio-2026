/* A música tema e o modo apresentação.
   Música: começa pela escolha da abertura (ou no primeiro toque), em loop, tocando como veio; só o volume sobe devagar.
   O botão no canto liga e desliga, e a escolha fica guardada.
   Apresentação (tecla P, o botão "Apresentar" no canto ou o da tela de carregamento): o computador mostra um QR; o
   primeiro celular que abrir /controle vira o controle. Já funciona na tela de carregamento (o celular escolhe como
   entrar), antes de a cidade terminar de carregar. A conversa (com confirmação de cada toque e reconexão sozinha) fica
   em /comum/ponte.js e canal.js; cada ação diz o seu tipo (seguir, abrir, extra) para o celular separar os botões. */
(() => {
  const M = (window.MUNDO = window.MUNDO || {});
  const Q = new URLSearchParams(location.search), limpo = Q.has("limpo");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const css = document.createElement("style");
  css.textContent = `
    .cantos{position:fixed;z-index:6;top:max(16px,env(safe-area-inset-top));right:16px;display:flex;gap:8px;align-items:center}
    .som{width:40px;height:40px;border-radius:50%;border:1px solid rgba(246,238,226,.45);background:rgba(20,14,18,.28);color:#f6eee2;cursor:pointer;display:grid;place-items:center;backdrop-filter:blur(4px)}
    .som svg{width:20px;height:20px}.som .x{display:inline}.som .w1,.som .w2{display:none}
    .som[aria-pressed="true"] .x{display:none}.som[aria-pressed="true"] .w1,.som[aria-pressed="true"] .w2{display:inline}
    .apr{position:fixed;z-index:6;top:max(16px,env(safe-area-inset-top));left:16px;padding:9px 14px;border-radius:999px;border:1px solid rgba(246,238,226,.35);background:rgba(20,14,18,.28);color:#f6eee2;font:13px "Noto Serif JP",Georgia,serif;cursor:pointer;opacity:.7;backdrop-filter:blur(4px)}
    .apr:hover{opacity:1}@media (pointer:coarse){.apr{display:none}}
    body.apresentando .apr{opacity:0;pointer-events:none}
    .veu{position:fixed;inset:0;z-index:50;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 40%,rgba(30,18,24,.94),rgba(6,3,5,.98));color:#f2e8dc;font-family:"Noto Serif JP",Georgia,serif;opacity:0;pointer-events:none;transition:opacity .5s}
    .veu.on{opacity:1;pointer-events:auto}.veu-in{text-align:center;display:grid;gap:12px;justify-items:center;padding:24px}
    .veu small{font-size:12px;letter-spacing:.3em;color:#e8a070}.veu b{font-size:clamp(22px,3vw,34px);font-weight:500}
    .veu .qr{background:#f3ead6;padding:14px;border-radius:12px;line-height:0}.veu .qr img{width:min(260px,56vw);height:auto;image-rendering:pixelated}
    .veu .qr .alt{line-height:1.4;color:#2a211a;padding:18px 10px;max-width:260px;word-break:break-all;font-size:14px}
    .veu .code{margin:0;font-size:14px;opacity:.8}.veu .code span{letter-spacing:.3em;opacity:1}.veu .note{margin:0;max-width:380px;opacity:.75;font-size:14px}
    .veu button{padding:9px 16px;border-radius:999px;border:1px solid rgba(242,232,220,.4);background:none;color:inherit;font:inherit;cursor:pointer}
    .lightbox{position:fixed;inset:0;z-index:26;background:rgba(4,3,2,.92);display:grid;place-items:center;opacity:0;pointer-events:none;transition:opacity .4s}
    .lightbox.on{opacity:1;pointer-events:auto}.lightbox img{max-width:92vw;max-height:88vh;border-radius:8px}
    .ctl{position:fixed;z-index:6;top:calc(max(16px,env(safe-area-inset-top)) + 50px);right:16px;display:flex;gap:8px;align-items:center;padding:7px 12px;border-radius:999px;background:rgba(20,14,18,.4);color:#f6eee2;font:12px Georgia,serif}
    .ctl[hidden]{display:none}.ctl i{width:8px;height:8px;border-radius:50%;background:#5bd18a;box-shadow:0 0 8px #5bd18a}`;
  document.head.appendChild(css);
  const html = (s) => { const d = document.createElement("div"); d.innerHTML = s.trim(); const el = d.firstChild; document.body.appendChild(el); return el; };
  const loadScript = (src) => new Promise((res, rej) => { const el = document.createElement("script"); el.src = src; el.onload = res; el.onerror = rej; document.head.appendChild(el); });

  /* ---------- modo apresentação (existe desde o carregamento) ---------- */
  const aprBtn = html(`<button class="apr" type="button" title="Controlar pelo celular (tecla P)">Apresentar</button>`); if (limpo) aprBtn.style.display = "none";
  const veu = html(`<div class="veu" role="dialog" aria-hidden="true" aria-labelledby="veuT"><div class="veu-in"><small>MODO APRESENTAÇÃO</small><b id="veuT">Escaneie com o celular</b><div class="qr"></div><p class="code">código <span>------</span></p><p class="note">O primeiro celular que entrar vira o controle. Os outros não conseguem mexer em nada.</p><button type="button">Fechar</button></div></div>`);
  const light = html(`<div class="lightbox" aria-hidden="true"><img alt=""></div>`), chip = html(`<div class="ctl" aria-live="polite" hidden><i></i><span>Controle conectado</span></div>`);
  light.addEventListener("click", () => light.classList.remove("on"));
  const qrBox = veu.querySelector(".qr"), codeEl = veu.querySelector(".code span");
  let code = null, ponte = null;
  const painel = () => document.querySelector(".pp.on .bd, .emk.on .bd");
  const imagemAberta = () => { const p = painel(); return p && p.querySelector("img"); };
  function zoom(on) { const img = imagemAberta(); if (on && img) { light.querySelector("img").src = img.src; light.classList.add("on"); } else light.classList.remove("on"); }
  // a abertura: enquanto ela está na tela, o celular só escolhe como entrar (quando a cidade fica pronta)
  const abertura = () => document.getElementById("abertura");
  const escolhaPronta = () => { const ab = abertura(); return !!(ab && ab.querySelector(".escolha.on")); };
  const naAbertura = () => !!abertura() || !window.cidadePronta || !M.lugares;
  // o que o celular pode pedir: os mesmos botões da página, com nome e tipo
  const opcoes = {
    estado: () => {
      if (naAbertura()) { const ok = escolhaPronta();
        return { place: -1, id: "abertura", title: ok ? "Como entrar" : "Carregando a cidade", sub: "", g: "Ato 1 · a cidade", back: false, panel: false, music: false,
          acoes: ok ? [{ id: "som:1", t: "Entrar com música", sub: "a música toca durante o portfólio", tipo: "seguir" }, { id: "som:0", t: "Entrar em silêncio", sub: "dá para ligar depois", tipo: "abrir" }] : [] }; }
      const k = M.lugarAtual(), lugar = M.lugares[k] || {}, sec = M.painelAberto(); const ac = (M.acoes ? M.acoes() : []).slice();
      if (sec && imagemAberta()) ac.unshift({ id: "ampliar", t: light.classList.contains("on") ? "Fechar a imagem" : "Ampliar a imagem", tipo: "abrir" });
      // dentro de uma lista do pergaminho (os certificados): cada item, ou anterior / próximo / ver todos
      const v = sec && M.painelVista && M.painelVista();
      if (v && v.n > 1) { if (v.i < 0) v.itens.forEach((t, i) => ac.push({ id: "pv:" + i, t, sub: "abrir", tipo: "item" }));
        else { if (v.i > 0) ac.push({ id: "pv:" + (v.i - 1), t: "‹ Anterior", sub: v.itens[v.i - 1], tipo: "anterior" }); if (v.i < v.n - 1) ac.push({ id: "pv:" + (v.i + 1), t: "Próximo ›", sub: v.itens[v.i + 1], tipo: "proximo" });
          ac.push({ id: "pv:-1", t: "Ver todos", sub: (v.i + 1) + " de " + v.n, tipo: "lista" }); } }
      const naCapa = M.naCapa && M.naCapa();
      return { place: naCapa ? -1 : k, id: sec || (naCapa ? "capa" : lugar.id), title: naCapa ? "A capa" : M.dentro ? (M.dentro.cfg && M.dentro.cfg.titulo) || lugar.nome : lugar.nome, sub: naCapa ? "" : lugar.jp, g: "Ato 1 · " + (lugar.g || "a cidade"),
        back: !naCapa && (k > 0 || !!M.dentro || !!sec), panel: !!sec, fecharT: sec === "certificados" ? "Sair dos certificados" : sec ? "Fechar o texto" : "", painelT: v ? (v.i < 0 ? v.nome + " · escolha um" : v.itens[v.i]) : "", music: !!(M.musicaTocando && M.musicaTocando()), acoes: ac }; },
    lugares: () => (M.lugares || []).map((p) => ({ i: p.i, id: p.id, t: p.nome, g: "Ato 1 · " + p.g, sub: p.jp })),
    irLugar: (i) => { if (!naAbertura()) M.irPara(i); },
    fazer: (id) => { if (id.startsWith("som:")) { const b = abertura() && abertura().querySelector(`[data-som="${id.slice(4)}"]`); if (b && escolhaPronta()) b.click(); return; }
      if (naAbertura()) return; if (id.startsWith("pv:")) return M.painelIr && M.painelIr(+id.slice(3)); if (id === "ampliar") return zoom(!light.classList.contains("on")); if (M.fazer) M.fazer(id); },
    fechar: () => { if (light.classList.contains("on")) return light.classList.remove("on"); if (M.fechar) M.fechar(); },
    rolar: (dy) => { const pn = painel(); if (!pn) return; if (pn.closest(".emk")) pn.scrollBy(dy * 1.4, 0); else pn.scrollBy(0, dy); },
    voltar: () => { if (naAbertura()) return; if (light.classList.contains("on")) light.classList.remove("on"); else if (M.painelAberto()) M.fechar(); else if (M.dentro) M.sair(); else M.anterior(); },
    musica: () => { if (M.toggleMusic) M.toggleMusic(); },
    mapa: () => { if (naAbertura()) return; if (M.dentro) M.sair(); else if (M.mapa) M.mapa(); },
    creditos: () => { if (M.creditos) M.creditos(); },
    inicio: () => { if (!naAbertura()) M.irPara(0); },
    ocupado: () => (naAbertura() ? !escolhaPronta() && !!abertura() : !!(M.andando && M.andando())),
    aoParear: () => { close(); document.body.classList.add("apresentando"); chip.hidden = false; },
    aoSoltar: () => { document.body.classList.remove("apresentando"); chip.hidden = true; },
  };
  setInterval(() => { if (ponte && ponte.telefone()) chip.querySelector("span").textContent = ponte.conectado() ? "Controle conectado" : "Controle sem sinal"; }, 1000);
  async function ligarPonte() { if (ponte) return; if (!window.Ponte) await loadScript("/comum/ponte.js"); ponte = await window.Ponte.iniciar({ code, ...opcoes }); }
  async function open() {
    if (!code) code = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
    codeEl.textContent = code; veu.classList.add("on"); veu.setAttribute("aria-hidden", "false");
    const url = location.origin + "/controle#" + code;
    try { if (!window.qrcode) await loadScript("/cidade/vendor/qrcode.min.js"); const q = window.qrcode(0, "M"); q.addData(url); q.make(); qrBox.innerHTML = q.createImgTag(6, 0, "QR code do controle"); }
    catch (e) { qrBox.innerHTML = `<div class="alt">Sem QR agora. No celular, abra<br><b>${esc(location.host)}/controle</b><br>e digite o código abaixo.</div>`; }
    await ligarPonte();
  }
  const close = () => { veu.classList.remove("on"); veu.setAttribute("aria-hidden", "true"); };
  M.apresentar = open; window.APRESENTAR = open; if (window.QUER_APRESENTAR) open();
  // voltando de outra página da apresentação com o celular já pareado: reconecta sozinho
  { let par = null; try { par = JSON.parse(sessionStorage.getItem("controle-par") || "null"); } catch (e) { par = null; }
    if (par && par.code && par.phone) { code = par.code; ligarPonte(); } }
  aprBtn.addEventListener("click", open); veu.querySelector("button").addEventListener("click", close);
  veu.addEventListener("pointerdown", (e) => e.stopPropagation());
  addEventListener("keydown", (e) => { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key.toLowerCase() === "p") { if (veu.classList.contains("on")) close(); else open(); } else if (e.key === "Escape" && veu.classList.contains("on")) close(); });

  /* ---------- música (depois que a cidade monta) ---------- */
  M.builders = M.builders || [];
  M.builders.push(async (M) => {
    const cantos = (M.cantos = document.createElement("div")); cantos.className = "cantos"; if (!limpo) document.body.appendChild(cantos);
    const somBtn = html(`<button class="som" type="button" aria-pressed="false" title="Ligar a música" aria-label="Música"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor"/><path class="w1" d="M15.5 9a4 4 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path class="w2" d="M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path class="x" d="M15.5 9.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>`);
    if (limpo) somBtn.style.display = "none";
    let music = null, musicWant = true, fadeT = 0;
    try { musicWant = localStorage.getItem("cidade-som") !== "0"; } catch (e) { /* sem storage */ }
    const setSomBtn = () => { const on = !!(music && !music.paused); somBtn.setAttribute("aria-pressed", String(on)); somBtn.title = on ? "Desligar a música" : "Ligar a música"; };
    const fadeTo = (v, ms, then) => { clearInterval(fadeT); const v0 = music.volume, t0 = performance.now(); fadeT = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); music.volume = v0 + (v - v0) * k; if (k >= 1) { clearInterval(fadeT); if (then) then(); } }, 50); };
    function musicOn() {
      if (!music) { music = new Audio("/cidade/audio/tema.mp3"); music.loop = true; music.volume = 0; music.addEventListener("play", setSomBtn); music.addEventListener("pause", setSomBtn); }
      if (music.paused) music.play().then(() => fadeTo(0.5, 3000)).catch(() => {});
    }
    M.musica = () => { musicWant = true; musicOn(); };
    // a escolha da abertura (entrar com música ou em silêncio)
    M.somEscolha = (on) => { musicWant = !!on; if (on) musicOn(); else musicOff(); };
    const musicOff = () => { if (music && !music.paused) fadeTo(0, 700, () => music.pause()); };
    function toggleMusic() { musicWant = !(music && !music.paused); try { localStorage.setItem("cidade-som", musicWant ? "1" : "0"); } catch (e) { /* sem storage */ } if (musicWant) musicOn(); else musicOff(); }
    somBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleMusic(); });
    const primeiro = () => { removeEventListener("pointerdown", primeiro); removeEventListener("keydown", primeiro); if (musicWant) musicOn(); };
    addEventListener("pointerdown", primeiro); addEventListener("keydown", primeiro);

    cantos.append(somBtn);
    M.toggleMusic = toggleMusic; M.musicaTocando = () => !!(music && !music.paused);
  });
})();

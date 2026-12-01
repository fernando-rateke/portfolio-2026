/* A ponte com o controle pelo celular, do lado do computador, nos três atos (a cidade usa com o código novo do QR;
   o Pavilhão e a cidade neon reconectam com o par guardado nesta aba, em sessionStorage "controle-par").
   A página diz o que dá para fazer agora (botões com nome) e o celular manda as ações. Sem cursor: o mouse continua
   funcionando normalmente o tempo todo, o celular só aperta os mesmos botões que a página já tem.
   Para não perder nenhum toque:
   - toda ação do celular vem numerada; a página responde "ok" e ignora repetidas (o celular reenvia se não ouvir o ok);
   - se a câmera estiver no meio de um voo, a ação espera ela parar e então acontece (em vez de ser ignorada);
   - o celular manda sinal a cada 2 s e a página responde; se ficar quieto demais, o canal é religado.
   Uso: Ponte.iniciar({ code?, estado, lugares, irLugar, fazer, fechar, rolar, voltar, musica, mapa, creditos, inicio,
   ocupado, aoParear, aoSoltar }) */
(() => {
  if (window.Ponte) return;
  const ler = () => { try { return JSON.parse(sessionStorage.getItem("controle-par") || "null"); } catch (e) { return null; } };
  const guardar = (p) => { try { if (p) sessionStorage.setItem("controle-par", JSON.stringify(p)); else sessionStorage.removeItem("controle-par"); } catch (e) { /* sem storage */ } };
  const loadScript = (src) => new Promise((res, rej) => { const el = document.createElement("script"); el.src = src; el.onload = res; el.onerror = rej; document.head.appendChild(el); });
  window.Ponte = {
    pareado: () => { const p = ler(); return !!(p && p.code && p.phone); },
    par: ler,
    async iniciar(o) {
      const par = ler() || {}, code = o.code || par.code; if (!code) return null;
      let phone = par.code === code ? par.phone || null : null;
      if (!window.Canal) await loadScript("/comum/canal.js");
      let ultimo = "", ultAcoes = [], visto = performance.now(), fila = null, filaT = 0, ouviuAqui = false; const feitos = [];
      let canal = null; const send = (m) => { m.code = code; if (canal) canal.send(m); };
      const lugares = () => { try { return (o.lugares && o.lugares()) || []; } catch (e) { return []; } };
      const ocupado = () => { try { return !!(o.ocupado && o.ocupado()); } catch (e) { return false; } };
      // um aviso pequeno na tela do computador só quando o celular some (some sozinho quando volta)
      const chip = document.createElement("div"); chip.setAttribute("aria-live", "polite");
      chip.style.cssText = "position:fixed;z-index:40;left:50%;top:14px;transform:translateX(-50%);padding:6px 14px;border-radius:999px;background:rgba(10,14,30,.6);color:#e8eeff;font:12px system-ui,sans-serif;letter-spacing:.06em;backdrop-filter:blur(6px);pointer-events:none;opacity:0;transition:opacity .6s";
      document.body.appendChild(chip);
      const aviso = (txt, ms) => { chip.textContent = txt; chip.style.opacity = "1"; clearTimeout(aviso.t); if (ms) aviso.t = setTimeout(() => (chip.style.opacity = "0"), ms); };

      canal = await Canal.abrir(code, onMsg, (s) => { if ((s === "on" || s === "voltou") && phone) { send({ t: "paired", phone }); ultimo = ""; estado(); } });

      function aceitar(p) { const novo = p !== phone; phone = p; guardar({ code, phone }); visto = performance.now(); send({ t: "paired", phone }); ultimo = ""; estado();
        if (novo) aviso("Controle conectado", 3000); else if (chip.style.opacity === "1") aviso("Controle conectado", 1500); if (o.aoParear) o.aoParear(phone); }
      function onMsg(m) {
        if (!m || m.code !== code || !m.t) return;
        if (m.t === "hello") { if (!m.phone) return; if (!phone || m.phone === phone || performance.now() - visto > 20000) aceitar(m.phone); else send({ t: "busy", phone: m.phone }); return; }
        if (!phone || m.phone !== phone) return;
        ouviuAqui = true;
        const estava = performance.now() - visto > 9000; visto = performance.now(); if (estava) aviso("Controle conectado", 1500);
        if (m.t === "ping") { send({ t: "pong", phone }); return; }
        if (m.n != null) { send({ t: "ok", n: m.n, phone }); if (feitos.includes(m.n)) return; feitos.push(m.n); if (feitos.length > 120) feitos.shift(); }
        if (m.t === "bye") { phone = null; guardar(null); fila = null; if (o.aoSoltar) o.aoSoltar(); return; }
        // rolar e fechar acontecem na hora; o resto espera a câmera parar (no meio de um voo a página ignoraria o pedido)
        if (m.t !== "scroll" && m.t !== "close" && ocupado()) { fila = m; filaT = performance.now(); ultimo = ""; estado(); return; }
        rodar(m);
      }
      function rodar(m) {
        try { switch (m.t) {
          case "acao": if (m.id === "fechar") { if (o.fechar) o.fechar(); } else if (o.fazer) o.fazer(String(m.id || "")); break;
          case "close": if (o.fechar) o.fechar(); break;
          case "scroll": if (o.rolar) o.rolar(m.dy || 0); break;
          case "back": if (o.voltar) o.voltar(); break;
          case "go": { const l = lugares()[m.i]; if (l) { if (o.irLugar) o.irLugar(m.i, l); else if (o.fazer) o.fazer(l.id); } break; }
          case "music": if (o.musica) o.musica(); break;
          case "mapa": if (o.mapa) o.mapa(); break;
          case "creditos": if (o.creditos) o.creditos(); break;
          case "home": if (o.inicio) o.inicio(); break;
        } } catch (e) { /* um pedido com erro não trava o controle */ }
        ultimo = ""; setTimeout(estado, 80);
      }
      setInterval(() => { if (!fila) return; if (!ocupado()) { const m = fila; fila = null; rodar(m); } else if (performance.now() - filaT > 30000) { fila = null; ultimo = ""; } }, 120);

      function estado() {
        if (!phone) return; let e = {}; try { e = (o.estado && o.estado()) || {}; } catch (err) { e = {}; }
        const ocup = ocupado(); let ac = e.acoes || []; if (ac.length) ultAcoes = ac; else if (ocup) ac = ultAcoes; // no meio de um voo, os botões continuam lá
        const pl = lugares();
        const st = { t: "state", phone, place: e.place == null ? -1 : e.place, id: e.id || "", title: e.title || "", sub: e.sub || "", g: e.g || "", panel: !!e.panel, fecharT: e.fecharT || "", painelT: e.painelT || "", busy: ocup || !!fila, music: !!e.music,
          cap: { back: !!(e.back || e.panel), places: pl.length > 0, music: !!o.musica, mapa: !!o.mapa, cred: !!o.creditos, home: !!o.inicio },
          places: pl, acoes: (e.panel && !ac.some((a) => a.id === "fechar") ? [{ id: "fechar", t: "Fechar" }] : []).concat(ac) };
        const js = JSON.stringify(st); if (js === ultimo) return; ultimo = js; send(st);
      }
      setInterval(estado, 300); setInterval(() => { ultimo = ""; estado(); }, 4000);
      // o celular manda sinal a cada 2 s; se ficar calado, o canal pode ter caído sem avisar: religa e avisa na tela
      // o aviso só aparece se o celular falou nesta página e sumiu há pouco (12 s a 90 s); sem celular em uso, nada na tela
      setInterval(() => { if (!phone) return; const q = performance.now() - visto; if (q > 9000) canal.religar(); if (ouviuAqui && q > 12000 && q < 90000) aviso("Controle sem sinal, reconectando"); else if (chip.style.opacity === "1" && q >= 90000) chip.style.opacity = "0"; }, 3000);
      if (phone) { send({ t: "paired", phone }); estado(); if (o.aoParear) o.aoParear(phone); }
      return { send, telefone: () => phone, conectado: () => !!phone && performance.now() - visto < 9000, soltar() { phone = null; guardar(null); fila = null; } };
    },
  };
})();

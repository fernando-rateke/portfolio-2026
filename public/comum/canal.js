/* O canal entre o computador e o celular, usado pelos três atos e pela página /controle.
   Passa por um canal em tempo real do Supabase (só a chave pública, que vem de /api/config; nada é gravado) e, junto,
   por BroadcastChannel (para testar no mesmo navegador). Para não perder nada no meio de uma apresentação:
   - se o canal cair, dá erro ou estoura o tempo, ele se reconecta sozinho (esperando um pouco mais a cada tentativa);
   - ao voltar para a aba (celular que apagou a tela, por exemplo) ou quando a internet volta, reconecta na hora;
   - quem usa pode pedir para religar (por exemplo, se ficou tempo demais sem ouvir o outro lado).
   Uso: const c = await Canal.abrir(codigo, (msg) => {...}, (estado) => {...}); c.send(msg); c.religar(); */
(() => {
  if (window.Canal) return;
  const SUPA = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js";
  const loadScript = (src) => new Promise((res, rej) => { const el = document.createElement("script"); el.src = src; el.onload = res; el.onerror = rej; document.head.appendChild(el); });
  let cfgP = null;
  const config = () => cfgP || (cfgP = fetch("/api/config", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  window.Canal = {
    async abrir(code, aoReceber, aoEstado) {
      let sb = null, ch = null, bc = null, vivo = false, tentativa = 0, timer = null;
      const avisar = (s) => { try { aoEstado && aoEstado(s); } catch (e) { /* nada */ } };
      const receber = (m) => { try { aoReceber(m); } catch (e) { /* uma mensagem ruim não derruba o canal */ } };
      const cfg = await config();
      if (cfg && cfg.ok) { try { if (!window.supabase) await loadScript(SUPA); sb = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: false }, realtime: { params: { eventsPerSecond: 40 } } }); } catch (e) { sb = null; } }
      if ("BroadcastChannel" in window) { try { bc = new BroadcastChannel("controle-" + code); bc.onmessage = (e) => receber(e.data); } catch (e) { bc = null; } }
      function ligar() {
        if (!sb) return; clearTimeout(timer);
        if (ch) { const velho = ch; ch = null; try { sb.removeChannel(velho); } catch (e) { /* já caiu */ } }
        vivo = false; const c = sb.channel("controle-" + code, { config: { broadcast: { self: false } } }); ch = c;
        c.on("broadcast", { event: "m" }, ({ payload }) => receber(payload)).subscribe((s) => {
          if (c !== ch) return;
          if (s === "SUBSCRIBED") { vivo = true; tentativa = 0; avisar("on"); }
          else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT" || s === "CLOSED") { vivo = false; avisar("off"); tentativa++; clearTimeout(timer); timer = setTimeout(ligar, Math.min(6000, 500 * tentativa)); }
        });
      }
      ligar();
      if (!sb && bc) setTimeout(() => avisar("on"), 0);
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { if (sb) ligar(); avisar("voltou"); } });
      addEventListener("online", () => { if (sb) ligar(); });
      return {
        // mesmo fora do canal (reconectando), o Supabase manda a mensagem por HTTP; o BroadcastChannel vai junto
        send(m) { try { if (ch) ch.send({ type: "broadcast", event: "m", payload: m }); } catch (e) { /* reconectando */ } try { if (bc) bc.postMessage(m); } catch (e) { /* nada */ } },
        religar: ligar,
        vivo: () => vivo || (!sb && !!bc),
        ok: !!(sb || bc),
      };
    },
  };
})();

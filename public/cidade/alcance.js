/* O que a câmera desenha a cada instante. Quatro economias, todas sem o visitante notar:
   1. fora do quadro (frustum culling): o que não está na direção do olhar não é desenhado;
   2. atrás de um muro (occlusion culling): o que cada trecho do passeio enxerga já veio calculado do Blender
      (blender/cidade/visivel.py), então aqui é só consultar uma lista;
   3. dentro da neblina: o que ela já apagou por completo também não é desenhado;
   4. longe (LOD): cada pedaço tem quatro níveis de detalhe, e entra o mais leve cuja diferença não passa de um pixel e pouco.
   Num computador fraco, a tolerância do item 4 aumenta sozinha (M.folgaLOD, mexida por cidade.js).
   Para conferir: ?tudo desenha a cidade inteira no nível máximo; M.alcance.conta diz quanto está na tela. */
(() => {
  const M = (window.MUNDO = window.MUNDO || {});
  M.builders = M.builders || [];
  M.builders.push(async (M) => {
    const { T, camera, renderer, scene, becoX, h } = M, R = M.trechos, tudo = M.Q.has("tudo");
    const pecas = []; M.cidade.updateMatrixWorld(true);
    M.cidade.traverse((o) => { if (!o.isMesh) return; const u = o.userData.l ? o.userData : o.parent.userData; if (!u.l) return; const g = o.geometry; g.computeBoundingBox();
      o.frustumCulled = false; pecas.push({ o, g, b: g.boundingBox.clone().applyMatrix4(o.matrixWorld), l: u.l, v: u.v.match(/../g).map((x) => parseInt(x, 16)), n: -1, chao: /^(chao|terra)$/.test(o.material.name) }); });
    const fr = new T.Frustum(), mt = new T.Matrix4(), tam = new T.Vector2(), A = (M.alcance = { conta: [0, 0], trecho: -1, pecas, ligado: !tudo });
    // em que trecho do passeio a câmera está (-1: em nenhum conhecido, e aí nada é escondido por muro)
    const trecho = (p) => { if (M.dentro) return R.dentro; const y = p.y - h(0, p.z);
      if (y < 2.35) { const k = Math.floor((R.z0 - p.z) / R.passo); return k >= 0 && k < R.n && Math.abs(p.x - becoX(p.z)) < 1.3 && y > 1.2 ? k : -1; }
      if (p.y >= 20) return R.ceu; const a = R.ares[[p.x, p.y, p.z].map((v) => Math.floor(v / R.ar)).join()]; return a === undefined ? -1 : a; };
    M.antesDeDesenhar = (cam) => {
      cam.updateMatrixWorld(); mt.multiplyMatrices(cam.projectionMatrix, mt.copy(cam.matrixWorld).invert()); fr.setFromProjectionMatrix(mt);
      const p = cam.position, k = A.ligado ? trecho(p) : -1, by = k >> 3, bi = 1 << (k & 7), d = scene.fog.density, fim = 2.5 / d; // exp(-2,5²): a neblina já cobriu 99,8%
      renderer.getDrawingBufferSize(tam); const px = tam.y / (2 * Math.tan((cam.fov * Math.PI) / 360)), folga = 1.15 * (M.folgaLOD || 1); let n = 0, tri = 0;
      for (const q of pecas) { const o = q.o; let ver = !(M.semChao && q.chao) && fr.intersectsBox(q.b) && (k < 0 || (q.v[by] & bi) !== 0), dist = 0;
        if (ver) { dist = Math.max(0.3, q.b.distanceToPoint(p)); ver = !A.ligado || dist < fim; }
        if (ver !== o.visible) o.visible = ver; if (!ver) continue;
        let l = 0; if (A.ligado) { for (let i = 3; i > 0; i--) if ((R.erro[i] * px) / dist < folga * (q.n >= i ? 1.2 : 1)) { l = i; break; } }
        if (l !== q.n) { q.n = l; q.g.setDrawRange(q.l[l * 2], q.l[l * 2 + 1]); } n++; tri += q.l[l * 2 + 1] / 3; }
      A.conta[0] = n; A.conta[1] = tri; A.trecho = k; };
    // do mais perto para o mais longe: o que está atrás é descartado antes de gastar a conta da luz
    renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id);
  });
})();

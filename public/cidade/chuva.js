/* A chuva da cidade: riscos finos caindo em volta da câmera (ela vai junto quando a câmera anda), com um leve vento.
   Tudo anda na placa de vídeo: cada risco sabe a altura em que nasceu e a velocidade, e o shader faz o resto.
   Dentro da cafeteria não chove (M.SECO, de mundo.js). */
(() => {
  const M = (window.MUNDO = window.MUNDO || {});
  M.builders = M.builders || [];
  M.builders.push(async (M) => {
    const { T, scene, camera } = M;
    const uT = M.anim ? M.anim.U.uT : { value: 0 };
    let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const N = 6000, pos = new Float32Array(N * 2 * 3), sem = new Float32Array(N * 2 * 4);
    for (let i = 0; i < N; i++) { const x = (r() - 0.5) * 44, z = (r() - 0.5) * 44, y0 = r() * 28, vel = 14 + r() * 6, L = 0.45 + r() * 0.5;
      for (let k = 0; k < 2; k++) { const j = i * 2 + k; pos.set([x, 0, z], j * 3); sem.set([y0, vel, k * L, r()], j * 4); } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("sem", new T.BufferAttribute(sem, 4));
    const uC = { value: new T.Vector3() };
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uT, uC, ...M.SECO.u },
      vertexShader: `attribute vec4 sem; uniform float uT; uniform vec3 uC; varying float vA; ${M.SECO.glsl}
        void main(){ vec3 p = position;
          // cada risco fica sempre dentro de um quadrado de 44 m em volta da câmera (quando sai de um lado, volta pelo outro)
          p.x = uC.x + mod(position.x - uC.x + 22., 44.) - 22.; p.z = uC.z + mod(position.z - uC.z + 22., 44.) - 22.;
          float y = mod(sem.x - uT * sem.y, 28.) - 10. + uC.y; p.y = y + sem.z; p.x += sem.z * .12; p.z += sem.z * .05;
          vec4 mv = viewMatrix * vec4(p, 1.); float d = -mv.z;
          vA = (sem.z > 0. ? .15 : 1.) * smoothstep(.5, 2.5, d) * (1. - smoothstep(12., 22., d)) * (.6 + .4 * sem.w) * seco(p);
          gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(vec3(.86, .9, .9), vA * .6); }` });
    const chuva = new T.LineSegments(g, m); chuva.frustumCulled = false; chuva.renderOrder = 6; scene.add(chuva);
    M.chuva = chuva;
    (M.ticks = M.ticks || []).push(() => { uC.value.copy((M.dentro ? M.dentro.camera : camera).position); });
  });
})();

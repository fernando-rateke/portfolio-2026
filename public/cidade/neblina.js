/* A neblina que anda: além da névoa que apaga a distância (cidade.js), véus baixos e moles atravessam o beco devagar.
   São poucas placas viradas para a câmera; perto dela somem, para ninguém "bater" numa. */
(() => {
  const M = (window.MUNDO = window.MUNDO || {});
  M.builders = M.builders || [];
  M.builders.push(async (M) => {
    const { T, scene, becoX, h } = M, N = 34;
    let s = 21; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const g = new T.PlaneGeometry(1, 1), onde = new Float32Array(N * 4), sem = new Float32Array(N);
    for (let i = 0; i < N; i++) { const z = 26 - (i / N) * 102, t = 5 + r() * 5; onde.set([becoX(z) + (r() - 0.5) * 2.5, h(0, z) + 0.5 + r() * 1.5, z, t], i * 4); sem[i] = r() * 50; }
    g.setAttribute("onde", new T.InstancedBufferAttribute(onde, 4)); g.setAttribute("sem", new T.InstancedBufferAttribute(sem, 1));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { ...M.SECO.u, uT: M.anim.U.uT, uC: { value: scene.fog.color } },
      vertexShader: `attribute vec4 onde; attribute float sem; uniform float uT; varying vec2 vU; varying float vD, vS; varying vec3 vP;
        void main(){ vU = uv; vS = sem; vec3 c = onde.xyz + vec3(sin(uT * .05 + sem) * 1.6, sin(uT * .08 + sem * 2.) * .25, cos(uT * .04 + sem * 1.3) * 2.5);
          vec4 mv = viewMatrix * vec4(c, 1.); mv.xy += position.xy * vec2(onde.w, onde.w * .42); vD = -mv.z; vP = (inverse(viewMatrix) * mv).xyz; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uT; uniform vec3 uC; varying vec2 vU; varying float vD, vS; varying vec3 vP; ${M.SECO.glsl}
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){ vec2 p = vU * vec2(4., 2.) + vec2(uT * .05 + vS, vS * 3.); float f = n(p) * .6 + n(p * 2.3 + 7.) * .4, b = 1. - smoothstep(.12, .5, length(vU - .5));
          gl_FragColor = vec4(uC, smoothstep(.25, .8, f) * b * .6 * smoothstep(3., 9., vD) * seco(vP)); 
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` });
    const im = new T.InstancedMesh(g, m, N), id = new T.Matrix4(); for (let i = 0; i < N; i++) im.setMatrixAt(i, id);
    im.frustumCulled = false; im.renderOrder = 4; scene.add(im); M.neblina = im;
  });
})();

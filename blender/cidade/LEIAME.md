# A cidade do Ato 1 (Blender)

Cidadezinha japonesa do interior, anos 60: beco apertado e torto, casas assimétricas remendadas, neblina.
Inspirada na arquitetura de Silent Hill f e na cidade real que serviu de base para ele, Kanayama (Gero, Gifu).
Nada foi copiado do jogo: a geometria toda nasce de `gerar.py`.

- `baixar-texturas.sh PASTA`: baixa as texturas (Poly Haven, CC0).
- `gerar.py`: monta a cidade e salva o `.blend` (e o `.glb`). A semente (`--semente`) muda as casas.
- `luz.py`: assa a luz (quanto céu e quanta luz quente chega em cada ponto) em `luz.bin` e `luz.json`.
- `visivel.py`: calcula o que cada trecho do passeio enxerga, para o site não desenhar o que está atrás de um muro.
- `comprimir.mjs`: joga fora o que ninguém vê, corta a cidade em pedaços, faz as versões leves para longe (LOD) e comprime.
- `render.py`: fotos das vistas `chegada`, `beco`, `cafeteria`, `passagem` e `alto`.

Coordenadas do site: X = x, Y = -z, Z = altura. O beco vai de z = 34 a z = -58 e sobe uma escada até o pátio dos
certificados (z = -63 a -74), onde fica o armazém cuja porta leva ao Pavilhão.

Para refazer os arquivos do site, depois de mexer em `gerar.py`:

```bash
bash baixar-texturas.sh tx
python gerar.py --tex tx --saida cidade.blend --glb cidade.glb
python luz.py cidade.blend ../../public/cidade/modelos/luz
python visivel.py cidade.glb cafeteria.glb cidade-luzes.json visivel
node comprimir.mjs cidade.glb visivel ../../public/cidade/modelos/cidade.glb ../../public/cidade/modelos/cidade.json
```

O `cafeteria.glb` é o que sai de `blender/cafeteria/assar.py`. No site, quem usa tudo isso é `public/cidade/alcance.js`.

**Importante:** a visibilidade vale para os caminhos que a câmera faz hoje. Se um caminho mudar (em `caminho.js`, `cafeteria.js`
ou `porta.js`), ajuste os trilhos em `visivel.py` e rode de novo; senão pode faltar um pedaço de parede. Abrir o site com `?tudo`
desenha tudo sem esconder nada, para comparar.

`visivel.py` precisa de `numpy` e `embreex`. `comprimir.mjs` usa os pacotes `@gltf-transform/core`, `@gltf-transform/extensions`, `@gltf-transform/functions` e
`meshoptimizer`. Se o desenho do beco mudar (`cx`, em `gerar.py`), mude também `becoX`, em `public/cidade/mundo.js`.

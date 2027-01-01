# A cafeteria do Ato 1 por dentro (Blender)

Um kissaten antigo: madeira escura, balcão comprido, cabines de veludo, luz baixa. Fica no lugar de verdade, atrás da
fachada feita por `blender/cidade/gerar.py`, e usa as mesmas medidas dela.

- `baixar.sh PASTA`: baixa as texturas e as três peças prontas (Poly Haven, CC0).
- `figuras.py PASTA FONTE`: desenha os quadros e as tabuinhas do cardápio.
- `sala.py`: monta a sala e salva o `.blend`.
- `ver.py`: fotos das vistas `entrada`, `balcao`, `cabine`, `volta` e `rua`.
- `assar.py`: assa a luz. O que é grande recebe num mapa; o que é miúdo, na cor dos vértices.
- `reflexo.py`: a sala em 360 graus, que o balcão, o piso e os metais refletem.
- `imagens.py`: transforma o mapa de luz e o reflexo em `.webp`.
- `comprimir.mjs`: deixa o `.glb` leve para o site.

Para refazer os arquivos do site:

```bash
bash baixar.sh fontes
python figuras.py fontes/texturas ipag.ttf
python sala.py --tex fontes/texturas --modelos fontes/modelos --saida sala.blend
python assar.py sala.blend cafeteria 2048 96
python reflexo.py sala.blend reflexo 64
python imagens.py cafeteria-bruto.npy reflexo.npy ../../public/cidade/modelos
node comprimir.mjs cafeteria.glb ../../public/cidade/modelos/cafeteria.glb
cp cafeteria.json ../../public/cidade/modelos/cafeteria.json
```

No site, quem usa tudo isso é `public/cidade/cafeteria.js`. Se a posição das paredes ou da porta mudar, rode também
`blender/cidade/visivel.py`.

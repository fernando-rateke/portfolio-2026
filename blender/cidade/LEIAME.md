# A cidade do Ato 1 (Blender)

Cidadezinha japonesa do interior, anos 60: beco apertado e torto, casas assimétricas remendadas, neblina.
Inspirada na arquitetura de Silent Hill f e na cidade real que serviu de base para ele, Kanayama (Gero, Gifu).
Nada foi copiado do jogo: a geometria toda nasce de `gerar.py`.

- `baixar-texturas.sh PASTA`: baixa as texturas (Poly Haven, CC0).
- `gerar.py`: monta a cidade e salva o `.blend` (e o `.glb`). A semente (`--semente`) muda as casas.
- `render.py`: fotos das vistas `chegada`, `beco`, `cafeteria`, `passagem` e `alto`.

Coordenadas do site: X = x, Y = -z, Z = altura. O beco vai de z = 34 a z = -58 e termina na praça do grande torii.

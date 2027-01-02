// Comprime os corvos, a boneca e o poço para o site. Uso: node comprimir-vida.mjs vida.glb SAIDA.glb   (com "uv" no fim: guarda as
// coordenadas de textura de tudo, com 16 bits; é o caso do poço, que usa as texturas da cidade)
// Só a boneca usa imagem; o corvo voando guarda na coordenada u a distância ao ombro; o resto usa só a cor dos vértices.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';import {MeshoptEncoder} from 'meshoptimizer';import {weld,prune,quantize,reorder} from '@gltf-transform/functions';
await MeshoptEncoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});const d=await io.read(process.argv[2]);let t=0;const UV=process.argv[4]==='uv';
for(const n of d.getRoot().listNodes()){const m=n.getMesh();if(!m)continue;for(const p of m.listPrimitives()){const nome=n.getName(),bon=p.getMaterial().getName()==='boneca';for(const s of p.listSemantics())if(s==='TANGENT'||s==='TEXCOORD_1'||(s==='COLOR_0'&&bon)||(s==='TEXCOORD_0'&&!bon&&!UV&&nome!=='corvo_voo'))p.setAttribute(s,null);
 const c=p.getAttribute('COLOR_0');if(c&&c.getElementSize()===4){const a=c.getArray(),o=new a.constructor(a.length/4*3);for(let i=0,j=0;i<a.length;i+=4){o[j++]=a[i];o[j++]=a[i+1];o[j++]=a[i+2];}c.setType('VEC3').setArray(o);}}}
await d.transform(weld(),prune({keepAttributes:true}),reorder({encoder:MeshoptEncoder,target:'size'}),quantize({quantizePosition:14,quantizeTexcoord:UV?16:14,quantizeColor:12,quantizeNormal:10}));
d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER});for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())t+=p.getIndices().getCount()/3;
await io.write(process.argv[3],d);console.log('tri',t);

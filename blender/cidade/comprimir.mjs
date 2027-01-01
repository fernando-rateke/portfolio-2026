// Comprime a cidade para o site. Uso: node comprimir.mjs ENTRADA.glb SAIDA.glb
// Tira o que o site não usa, divide as coordenadas de textura por 64 (cabem em 16 bits) e empacota com meshopt.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptEncoder} from 'meshoptimizer';import {weld,dedup,prune,quantize,reorder} from '@gltf-transform/functions';import {EXTMeshoptCompression} from '@gltf-transform/extensions';
await MeshoptEncoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const d=await io.read(process.argv[2]);const semUV=new Set(['telha','vidro','luz','fio','agua','flor','folha','ferro','pano','letra','papel']),semN=new Set(['luz','fio']);
let cmax=0,t=0;
for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){const n=p.getMaterial().getName();if(semUV.has(n))p.setAttribute('TEXCOORD_0',null);if(semN.has(n))p.setAttribute('NORMAL',null);
 const uv=p.getAttribute('TEXCOORD_0');if(uv){const a=uv.getArray();let mu=[1e9,1e9];for(let i=0;i<a.length;i++)mu[i%2]=Math.min(mu[i%2],a[i]);mu=mu.map(Math.floor);const o=new Float32Array(a.length);for(let i=0;i<a.length;i++)o[i]=(a[i]-mu[i%2])/64;uv.setArray(o);for(const v of o)cmax=Math.max(cmax,v);}
 const c=p.getAttribute('COLOR_0');if(!c)console.log('sem cor',n);else if(c.getElementSize()===4){const a=c.getArray(),o=new a.constructor(a.length/4*3);for(let i=0,j=0;i<a.length;i+=4){o[j++]=a[i];o[j++]=a[i+1];o[j++]=a[i+2];}c.setType('VEC3').setArray(o);}
}
await d.transform(weld(),prune({keepAttributes:true}),reorder({encoder:MeshoptEncoder,target:'size'}),quantize({quantizePosition:15,quantizeTexcoord:16,quantizeColor:12,quantizeNormal:8,quantizationVolume:'scene'}));
d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER});
for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())t+=p.getIndices().getCount()/3;
await io.write(process.argv[3],d);console.log('tri',t,'malhas',d.getRoot().listMeshes().length,'uv max/64',cmax,d.getRoot().listMaterials().map(m=>m.getName()).join(' '));

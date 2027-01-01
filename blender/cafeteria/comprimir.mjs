// Comprime a cafeteria para o site. Uso: node comprimir.mjs ENTRADA.glb SAIDA.glb
// As coordenadas de textura das madeiras vão divididas por 32 (cabem em 16 bits; o site multiplica de volta).
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';import {MeshoptEncoder} from 'meshoptimizer';import {weld,prune,quantize,reorder} from '@gltf-transform/functions';
await MeshoptEncoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const d=await io.read(process.argv[2]);const TEX=new Set(['madeira','ebano','tampo','piso','parede','forro','veludo']),IMG=new Set(['quadro','placas']),SEMN=new Set(['luz','papel']);let t=0;
for(const m of d.getRoot().listMeshes()){const pr=(d.getRoot().listNodes().find(n=>n.getMesh()===m)||m).getName().startsWith('pronto');for(const p of m.listPrimitives()){const n=p.getMaterial().getName();
 for(const s of p.listSemantics())if(s==='TANGENT'||s==='TEXCOORD_2')p.setAttribute(s,null);
 if(!pr&&!TEX.has(n)&&!IMG.has(n))p.setAttribute('TEXCOORD_0',null);if(SEMN.has(n))p.setAttribute('NORMAL',null);if(!p.getAttribute('TEXCOORD_0')||m.getName()!=='mapa')p.setAttribute('TEXCOORD_1',null);
 const uv=p.getAttribute('TEXCOORD_0');if(uv&&TEX.has(n)){const a=uv.getArray(),mu=[1e9,1e9];for(let i=0;i<a.length;i++)mu[i%2]=Math.min(mu[i%2],a[i]);const o=new Float32Array(a.length);for(let i=0;i<a.length;i++)o[i]=(a[i]-Math.floor(mu[i%2]))/32;uv.setArray(o);}
 const c=p.getAttribute('COLOR_0');if(c&&c.getElementSize()===4){const a=c.getArray(),o=new a.constructor(a.length/4*3);for(let i=0,j=0;i<a.length;i+=4){o[j++]=a[i];o[j++]=a[i+1];o[j++]=a[i+2];}c.setType('VEC3').setArray(o);}}}
await d.transform(weld(),prune({keepAttributes:true,keepExtras:true}),reorder({encoder:MeshoptEncoder,target:'size'}),quantize({quantizePosition:14,quantizeTexcoord:16,quantizeColor:10,quantizeNormal:10,quantizationVolume:'scene'}));
d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER});
for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())t+=p.getIndices().getCount()/3;
await io.write(process.argv[3],d);console.log('tri',t,d.getRoot().listNodes().map(n=>n.getName()).join(' '),'|',d.getRoot().listMaterials().map(m=>m.getName()+JSON.stringify(m.getExtras())).join(' '),'| tex',d.getRoot().listTextures().map(x=>x.getName()+' '+x.getSize()+' '+(x.getImage().length>>10)+'k').join(', '));

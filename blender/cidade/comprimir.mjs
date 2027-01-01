// Prepara a cidade para o site. Uso: node comprimir.mjs cidade.glb VISIVEL(de visivel.py, sem extensão) SAIDA.glb SAIDA.json
// 1. joga fora os triângulos que a câmera nunca vê;  2. corta a cidade em pedaços pequenos, cada um com a lista dos trechos do
// passeio que o enxergam (occlusion culling);  3. faz três versões mais leves de cada pedaço (LOD);  4. empacota com meshopt.
// Os quatro níveis usam os mesmos vértices: no arquivo só há mais índices, um nível depois do outro.
import {readFileSync,writeFileSync} from 'node:fs';import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';import {MeshoptEncoder,MeshoptSimplifier as MS} from 'meshoptimizer';import {prune,quantize,weld} from '@gltf-transform/functions';
await MeshoptEncoder.ready;await MS.ready;const [,,ENT,VIS,SAI,SAIJ]=process.argv;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const d=await io.read(ENT),root=d.getRoot(),buf=root.listBuffers()[0],info=JSON.parse(readFileSync(VIS+'.json')),bits=readFileSync(VIS+'.bin'),semUV=new Set(['telha','vidro','vitrine','luz','fio','agua','flor','folha','ferro','pano','letra','papel']),semN=new Set(['luz','fio']);
const FINO=new Set(['folha','flor']); // coisas fininhas: afinar mais faria elas sumirem de longe
const ERRO=[0,.014,.045,.12];  // quanto cada nível pode se afastar da peça original, em metros
const MINIMO=700,LEVE=new Set(['telha','zinco','zinco2','zinco3']); // estes ganham vértices próprios de longe: as ondas viram um plano com a inclinação média
const suave=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},becoX=(z)=>{const y=-z;return suave(-30,-14,y)*(1-suave(40,57,y))*(2.7*Math.sin((y+12)*.145)+.9*Math.sin((y+3)*.31))};
const ondeFica=(x,z)=>{const k=x-becoX(z),longe=Math.abs(x)>17||z>16||z<-88;return longe?`L${Math.floor(x/50)}_${Math.floor(z/50)}`:`${k<-5.5?'a':k<-.0?'b':k<5.5?'c':'d'}${Math.floor(z/8)}`};
const pecas=new Map();let antes=0,fora=0;
for(const no of root.listNodes()){const me=no.getMesh();if(!me)continue;const wm=no.getWorldMatrix(),nm=me.getName();
 me.listPrimitives().forEach((p,pi)=>{const mat=p.getMaterial(),n=mat.getName(),I=p.getIndices().getArray(),P0=p.getAttribute('POSITION').getArray(),nv=P0.length/3,P=new Float32Array(P0.length);
  for(let i=0;i<nv;i++)for(let k=0;k<3;k++)P[i*3+k]=wm[k]*P0[i*3]+wm[4+k]*P0[i*3+1]+wm[8+k]*P0[i*3+2]+wm[12+k];
  const at={POSITION:[3,P]};if(!semN.has(n)){const N0=p.getAttribute('NORMAL').getArray(),N=new Float32Array(N0.length);for(let i=0;i<nv;i++)for(let k=0;k<3;k++)N[i*3+k]=wm[k]*N0[i*3]+wm[4+k]*N0[i*3+1]+wm[8+k]*N0[i*3+2];at.NORMAL=[3,N];}
  const uv=p.getAttribute('TEXCOORD_0');if(uv&&!semUV.has(n))at.TEXCOORD_0=[2,uv.getArray()];
  const c=p.getAttribute('COLOR_0');if(c){const e=c.getElementSize(),a=c.getArray(),esc=c.getNormalized()?(a instanceof Uint16Array?65535:255):1,o=new Float32Array(nv*3);for(let i=0;i<nv;i++)for(let k=0;k<3;k++)o[i*3+k]=a[i*e+k]/esc;at.COLOR_0=[3,o];}
  // vértices no mesmo lugar contam como um só, para achar as peças soltas (cada tábua, cada telha)
  const mapa=new Map(),un=new Uint32Array(nv);for(let i=0;i<nv;i++){const k=Math.round(P[i*3]*2e3)+','+Math.round(P[i*3+1]*2e3)+','+Math.round(P[i*3+2]*2e3);const j=mapa.get(k);if(j===undefined){mapa.set(k,i);un[i]=i}else un[i]=j}
  const pai=new Uint32Array(nv).map((_,i)=>i),raiz=(x)=>{while(pai[x]!==x)x=pai[x]=pai[pai[x]];return x};for(let t=0;t<I.length;t+=3){const a=raiz(un[I[t]]);for(const k of[1,2])pai[raiz(un[I[t+k]])]=a}
  const cx=new Map();for(let i=0;i<nv;i++){const r=raiz(un[i]);let b=cx.get(r);if(!b)cx.set(r,b=[1e9,1e9,-1e9,-1e9]);b[0]=Math.min(b[0],P[i*3]);b[1]=Math.min(b[1],P[i*3+2]);b[2]=Math.max(b[2],P[i*3]);b[3]=Math.max(b[3],P[i*3+2])}
  const ini=info.malhas[nm+'/'+pi];if(ini===undefined)throw new Error('sem visibilidade: '+nm);
  for(let t=0;t<I.length/3;t++){antes++;const b=(ini+t)*16;let ve=n==='fio';for(let k=0;k<16;k++)if(bits[b+k]&(k===15?127:255)){ve=true;break}
   if(!ve&&bits[b+15]){const[a,q,r]=[0,1,2].map(k=>I[t*3+k]*3),u=[0,1,2].map(k=>P[q+k]-P[a+k]),v=[0,1,2].map(k=>P[r+k]-P[a+k]);ve=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2>.6} // ninguém viu, mas é grande: fica, por garantia
   if(!ve){fora++;continue}
   const a=I[t*3],q=I[t*3+1],r=I[t*3+2],bb=cx.get(raiz(un[a])),solta=Math.max(bb[2]-bb[0],bb[3]-bb[1])<6;
   const x=solta?(bb[0]+bb[2])/2:(P[a*3]+P[q*3]+P[r*3])/3,z=solta?(bb[1]+bb[3])/2:(P[a*3+2]+P[q*3+2]+P[r*3+2])/3,ch=n+'|'+ondeFica(x,z);
   let g=pecas.get(ch);if(!g)pecas.set(ch,g={mat,n,at:{},m:new Uint8Array(16),I:[],nv:0,mapas:new Map()});for(let k=0;k<16;k++)g.m[k]|=bits[b+k];
   let mp=g.mapas.get(p);if(!mp)g.mapas.set(p,mp={at,m:new Map()});for(const v of[a,q,r]){let j=mp.m.get(v);if(j===undefined)mp.m.set(v,j=g.nv++);g.I.push(j)}}
 })}
// pedaço pequeno demais não compensa (cada um é uma ordem a mais para a placa): junta com o vizinho do mesmo lado do beco
{const filas=new Map();for(const[ch,g]of pecas){const[n,o]=ch.split('|');let f=o[0]==='L'?n+'|L'+o.slice(1).split('_')[0]:n+'|'+(o[0]<'c'?'e':'d'),z=o[0]==='L'?+o.split('_')[1]:+o.slice(1);if(!filas.has(f))filas.set(f,[]);filas.get(f).push([z,ch,g])}
 const junta=(a,b)=>{const base=a.nv;for(const v of b.I)a.I.push(v+base);for(const[p,{at,m}]of b.mapas){const k={p};const nm=new Map();for(const[v,j]of m)nm.set(v,j+base);a.mapas.set(k,{at,m:nm})}a.nv+=b.nv;for(let k=0;k<16;k++)a.m[k]|=b.m[k]};
 for(const f of filas.values()){f.sort((a,b)=>a[0]-b[0]);let atual=null;for(const[z,ch,g]of f){if(atual&&(atual.g.I.length<MINIMO*3||g.I.length<MINIMO*3)&&z-atual.z0<=3||ch.includes('|L')&&atual&&atual.g.I.length+g.I.length<9000){junta(atual.g,g);pecas.delete(ch)}else atual={g,z0:z}}}}
for(const no of root.listNodes())no.dispose();for(const m of root.listMeshes()){for(const p of m.listPrimitives())p.dispose();m.dispose()}for(const a of root.listAccessors())a.dispose();
const cena=root.listScenes()[0],soma=[0,0,0,0],lista=[],porMat={};let umax=0;
for(const [ch,g] of [...pecas].sort((a,b)=>a[0]<b[0]?-1:1)){const nomes=Object.keys([...g.mapas.values()][0].at),dados={};
 for(const s of nomes){const e=[...g.mapas.values()][0].at[s][0],o=new Float32Array(g.nv*e);for(const {at,m} of g.mapas.values())for(const [v,j] of m)for(let k=0;k<e;k++)o[j*e+k]=at[s][1][v*e+k];dados[s]=[e,o]}
 if(dados.TEXCOORD_0){const a=dados.TEXCOORD_0[1],mu=[1e9,1e9];for(let i=0;i<a.length;i++)mu[i%2]=Math.min(mu[i%2],a[i]);for(let i=0;i<a.length;i++){a[i]=(a[i]-Math.floor(mu[i%2])+1)/64;umax=Math.max(umax,a[i])}}
 // junta vértices iguais e põe na ordem boa para a placa
 const uni=new Map(),rm=new Uint32Array(g.nv);let n=0;const chv=(i)=>{let k='';for(const s of nomes){const[e,a]=dados[s];for(let q=0;q<e;q++)k+=Math.round(a[i*e+q]*(s==='POSITION'?4e3:s==='TEXCOORD_0'?6e4:s==='NORMAL'?100:500))+','}return k};
 const prim=[];for(let i=0;i<g.nv;i++){const k=chv(i);let j=uni.get(k);if(j===undefined){uni.set(k,j=n++);prim.push(i)}rm[i]=j}
 let I=new Uint32Array(g.I.length);let w=0;for(let t=0;t<g.I.length;t+=3){const a=rm[g.I[t]],b=rm[g.I[t+1]],c=rm[g.I[t+2]];if(a!==b&&b!==c&&a!==c){I[w++]=a;I[w++]=b;I[w++]=c}}I=I.slice(0,w);if(!w)continue;
 const[ordem,uso]=MeshoptEncoder.reorderMesh(I,true,false),fim={};for(const s of nomes){const[e,a]=dados[s],o=new Float32Array(uso*e);for(let i=0;i<n;i++){const j=ordem[i];if(j!==0xffffffff&&j<uso)for(let k=0;k<e;k++)o[j*e+k]=a[prim[i]*e+k]}fim[s]=[e,o]}
 // os níveis: a cor e a normal pesam no erro, para a peça simplificada não mudar de aparência
 const novos=[];let total=uso;const pos=fim.POSITION[1],nc=(fim.NORMAL?3:0)+(fim.COLOR_0?3:0),A=new Float32Array(uso*Math.max(nc,1)),pesos=[];if(fim.NORMAL)pesos.push(.02,.02,.02);if(fim.COLOR_0)pesos.push(.06,.06,.06);
 for(let i=0;i<uso;i++){let q=0;for(const s of['NORMAL','COLOR_0'])if(fim[s])for(let k=0;k<3;k++)A[i*nc+q++]=fim[s][1][i*3+k]}
 const niveis=[I];let ant=I;for(let l=1;l<4;l++){let r=ant;if(LEVE.has(g.n)){const ns=nomes.filter(s=>s!=='POSITION'),na=ns.reduce((a,s)=>a+fim[s][0],0),ps=ns.flatMap(s=>Array(fim[s][0]).fill(s==='NORMAL'?.012:s==='COLOR_0'?.05:15)),B=new Float32Array(uso*na),Q=pos.slice(),J=I.slice();
   for(let i=0;i<uso;i++){let q=0;for(const s of ns)for(let k=0;k<fim[s][0];k++)B[i*na+q++]=fim[s][1][i*fim[s][0]+k]}
   const[ct]=MS.simplifyWithUpdate(J,Q,3,B,na,ps,null,0,ERRO[l],l>1?['ErrorAbsolute','Prune','Permissive']:['ErrorAbsolute','Prune']);
   if(ct<ant.length*.8){const mp=new Map();r=new Uint32Array(ct);for(let t=0;t<ct;t++){let j=mp.get(J[t]);if(j===undefined)mp.set(J[t],j=mp.size);r[t]=j+total}const o={POSITION:new Float32Array(mp.size*3)};for(const s of ns)o[s]=new Float32Array(mp.size*fim[s][0]);
    for(const[v,j]of mp){for(let k=0;k<3;k++)o.POSITION[j*3+k]=Q[v*3+k];let q=0;for(const s of ns){const e=fim[s][0];for(let k=0;k<e;k++)o[s][j*e+k]=B[v*na+q++];if(s==='NORMAL'){const a=o[s],m=Math.hypot(a[j*3],a[j*3+1],a[j*3+2])||1;for(let k=0;k<3;k++)a[j*3+k]/=m}if(s==='COLOR_0')for(let k=0;k<3;k++)o[s][j*3+k]=Math.max(0,Math.min(1,o[s][j*3+k]))}}novos.push(o);total+=mp.size}}
  else if(!(l>1&&FINO.has(g.n))&&g.n!=='vitrine'&&g.n!=='letra'&&g.n!=='luz'&&g.n!=='fio'&&nc){[r]=MS.simplifyWithAttributes(I,pos,3,A,nc,pesos,null,0,ERRO[l],FINO.has(g.n)?['ErrorAbsolute']:l>1?['ErrorAbsolute','Prune','Permissive']:['ErrorAbsolute','Prune']);if(r.length>ant.length*.92)r=ant;}niveis.push(r);ant=r}
 for(const s of nomes){const[e,a]=fim[s],o=new Float32Array(total*e);o.set(a);let k=uso*e;for(const q of novos){o.set(q[s],k);k+=q[s].length}fim[s]=[e,o]}
 const L=[],junto=[];let off=0;const ja=new Map();niveis.forEach((r,l)=>{soma[l]+=r.length/3;(porMat[g.n]=porMat[g.n]||[0,0,0,0,0])[l]+=r.length/3;if(!l)porMat[g.n][4]++;let o=ja.get(r);if(!o){o=[off,r.length];ja.set(r,o);junto.push(r);off+=r.length}L.push(...o)});
 const todos=new (total<65535?Uint16Array:Uint32Array)(off);let k=0;for(const r of junto){todos.set(r,k);k+=r.length}
 const p=d.createPrimitive().setMaterial(g.mat).setIndices(d.createAccessor().setType('SCALAR').setArray(todos).setBuffer(buf));for(const s of nomes)p.setAttribute(s,d.createAccessor().setType(fim[s][0]===2?'VEC2':'VEC3').setArray(fim[s][1]).setBuffer(buf));
 cena.addChild(d.createNode(ch).setMesh(d.createMesh(ch).addPrimitive(p).setExtras({l:L,v:Buffer.from(g.m).toString('hex')})));lista.push(I.length/3);}
await d.transform(prune({keepAttributes:true,keepExtras:true}),quantize({quantizePosition:15,quantizeTexcoord:16,quantizeColor:12,quantizeNormal:8,quantizationVolume:'scene'}));
d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER});
await io.write(SAI,d);const ar={};info.trechos.forEach((t,i)=>{if(t[0]==='a')ar[t.slice(1)]=i});
writeFileSync(SAIJ,JSON.stringify({z0:info.z0,passo:info.passo,n:info.n,dentro:info.trechos.indexOf('dentro'),ceu:info.trechos.indexOf('ceu'),ar:info.ar,ares:ar,erro:ERRO}));
console.log('triangulos',antes,'nunca vistos',fora,'niveis',soma.map(Math.round).join(' > '),'pedacos',lista.length,'uv max',umax.toFixed(3));console.log(Object.entries(porMat).sort((a,b)=>b[1][0]-a[1][0]).map(([k,v])=>k+' '+v.slice(0,4).join('>')+' em '+v[4]).join('\n'));

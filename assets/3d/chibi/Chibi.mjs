import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Give each actor its own skeleton. Keep one copy of each clip for its mixer.
// CARDRAW: ver (e.g. '?v=20261220a') is added to every file so a replaced model isn't served from cache.
// hair, face, top, bottom, shoes: the ones worn first (null: none). Any other hair_NN, face_NN, top_NN, bottom_NN or shoes_NN
// is fetched by need() when it is wanted.
const PART=/^(hair|face|outfit|top|bottom|shoes)_\d\d$/;
export async function loadChibi(folder='./', loader=new GLTFLoader(), ver='', {hair:worn='hair_00',face:wornFace='face_00',top:wornTop='outfit_00',bottom:wornBottom=null,shoes:wornShoes='shoes_00'}={}){
 if(!folder.endsWith('/'))folder+='/';
 const load=name=>loader.loadAsync(folder+name+'.glb'+ver);
 const wearing=[worn,wornTop,wornBottom,wornShoes].filter(Boolean);
 const wornP=Promise.all(wearing.map(k=>load(k).catch(e=>{console.warn('part',k,e);return null})));
 const faceP=load(wornFace).catch(e=>{if(wornFace==='face_00')throw e;console.warn('face',wornFace,e);return load('face_00')});
 const [base,library,facePart,heart]=await Promise.all([load('Chibi_Base'),load('Chibi_Anims'),faceP,load('prop_heart')]);
 const actor=base.scene, body=actor.getObjectByName('base_body'), under=actor.getObjectByName('base_under');
 const skeleton=body.skeleton, meshes={base_body:body,base_under:under};
 function attach(part,slot){
  if(typeof slot!=='string')slot=undefined;
  const list=[];part.scene.traverse(o=>{if(o.isSkinnedMesh)list.push(o)});
  if(!list.length||(slot&&list.length!==1))throw Error('Expected a skinned part');
  for(const o of list){
   const key=slot||o.name;
   if(key!=='prop_heart'&&!PART.test(key))throw Error('Unknown slot '+key);
   if(o.skeleton.bones.length!==skeleton.bones.length||o.skeleton.bones.some((b,i)=>b.name!==skeleton.bones[i].name||!o.skeleton.boneInverses[i].equals(skeleton.boneInverses[i])))throw Error('Incompatible skin '+o.name);
   const previous=meshes[key];
   if(previous){o.visible=previous.visible;actor.remove(previous)}
   actor.add(o);o.bind(skeleton,o.bindMatrix.clone());o.frustumCulled=false;meshes[key]=o;
  }
 }
 attach(facePart);attach(heart);
 (await wornP).forEach((part,i)=>{if(part)attach(part,wearing[i])});
 const wanted=new Map();
 function need(key){
  if(meshes[key])return Promise.resolve(meshes[key]);
  if(!wanted.has(key))wanted.set(key,load(key).then(part=>{
   attach(part,key);const o=meshes[key];o.visible=false;const like=key.startsWith('face_')?Object.keys(meshes).find(k=>k.startsWith('face_')&&k!==key):'base_body';o.castShadow=meshes[like].castShadow;o.receiveShadow=meshes[like].receiveShadow;return o;
  }).catch(e=>{wanted.delete(key);throw e}));
  return wanted.get(key);
 }
 under.bind(skeleton,under.bindMatrix.clone());body.frustumCulled=under.frustumCulled=false;
 const mixer=new THREE.AnimationMixer(actor);
 const clips=Object.fromEntries(library.animations.map(c=>[c.name,c]));
 const idx=body.geometry.index,geo=body.geometry,cache=new Map();
 // the underwear is a vest and shorts in one mesh: each shows only where nothing is worn over it. Its pieces, by what hangs together
 const underAll=under.geometry.index,underCuts=new Map(),isVest=(()=>{
  const pos=under.geometry.attributes.position,root=new Map(),at=[],find=k=>{while(root.get(k)!==k)k=root.get(k);return k};
  for(let i=0;i<pos.count;i++){const k=[pos.getX(i),pos.getY(i),pos.getZ(i)].map(v=>v.toFixed(4)).join();at.push(k);if(!root.has(k))root.set(k,k)}
  for(let i=0;i<underAll.count;i+=3){const a=find(at[underAll.getX(i)]);for(const n of[1,2])root.set(find(at[underAll.getX(i+n)]),a)}
  const high=new Map();for(let i=0;i<pos.count;i++){const r=find(at[i]);high.set(r,Math.max(high.get(r)??0,pos.getY(i)))}
  return v=>high.get(find(at[v]))>.4;
 })();
 function underOnly(vest,shorts,low){                     // low: only the lower part of the shorts, out of sight at the skirt's waist
  const id=Number(vest)+2*Number(shorts)+4*Number(low),y=under.geometry.attributes.position,legs=i=>!low||[0,1,2].some(n=>y.getY(underAll.getX(i+n))<.2);
  if(!underCuts.has(id)){
   const keep=[];for(let i=0;i<underAll.count;i+=3)if(isVest(underAll.getX(i))?vest:shorts&&legs(i))keep.push(underAll.getX(i),underAll.getX(i+1),underAll.getX(i+2));
   underCuts.set(id,new THREE.Uint16BufferAttribute(keep,1));
  }
  under.visible=vest||shorts;if(under.visible)under.geometry.setIndex(underCuts.get(id));
 }
 const FAMILY={hair:/^hair_/,face:/^face_/,top:/^(outfit|top)_/,bottom:/^bottom_/,shoes:/^shoes_/},on={};
 // a part still on its way: the one worn before stays on until it lands
 function wear(kind,key){
  if(key&&!meshes[key])return on[kind]||null;
  for(const k in meshes)if(FAMILY[kind].test(k))meshes[k].visible=k===key;
  return on[kind]=key||null;
 }
 // clothes made one by one, worn together: a bottom goes in under the top's hem, trousers go into the tall boots, stockings end in
 // the shoes, and the long jacket is a little shorter over the skirt. Each piece keeps its own shape and is bent from that
 const soft=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
 function shape(key,id,bend,hide,o=meshes[key]){
  if(!o)return;const d=o.userData,g=o.geometry,a=g.attributes.position;
  if((d.fit||'')===id)return;d.fit=id;
  if(!d.made){d.made=[];for(let i=0;i<a.count;i++)d.made.push([a.getX(i),a.getY(i),a.getZ(i)]);d.index=g.index}
  d.made.forEach((p,i)=>{const[x,y,z]=bend?bend(...p):p;a.setXYZ(i,x,y,z)});a.needsUpdate=true;
  if(!hide){g.setIndex(d.index);return}
  const keep=[];for(let i=0;i<d.index.count;i+=3){const t=[0,1,2].map(n=>d.index.getX(i+n));if(!t.every(v=>hide(d.made[v])))keep.push(...t)}
  g.setIndex(new THREE.Uint32BufferAttribute(keep,1));
 }
 function fit(top,bottom,shoes){
  if(top==='outfit_00'){
   const up=bottom==='bottom_04';shape(top,up?'short':'',up?(x,y,z)=>[x,y<.26?.26-(.26-y)*.62:y,z]:null);
  }
  if(!bottom)return;
  const boots=shoes==='shoes_03'&&/^bottom_0[123]$/.test(bottom),   // sheer stockings fit as they are, over the leg they show
   feet=!!shoes&&bottom==='bottom_05',cord=bottom==='bottom_01'&&!!(top||boots);   // its drawstring would hang out below the hem
  shape(bottom,[top?'in':'',boots?'boots':'',feet?'feet':''].join('')||'',top||boots?(x,y,z)=>{
   if(top){const e=Math.hypot(x/.158,z/.128);if(e>1){const k=1+(1/e-1)*soft((y-.165)/.035);x*=k;z*=k}}
   if(boots&&y<.17){const c=Math.sign(x)*.0735,e=Math.hypot((x-c)/.05,z/.052);if(e>1){const k=1+(1/e-1)*(1-soft((y-.14)/.03));x=c+(x-c)*k;z*=k}}
   return[x,y,z]
  }:null,feet||boots||cord?p=>feet&&p[1]<.071||boots&&p[1]<.115||cord&&p[1]<.21&&p[2]>.1&&Math.abs(p[0])<.035:null);
 }
 function equip({hair=worn,face=wornFace,top=wornTop,bottom=wornBottom,shoes=wornShoes,prop=true}={}){
  wear('hair',hair);if(meshes[face])wear('face',face);
  const t=wear('top',top),b=wear('bottom',bottom),s=wear('shoes',shoes),outfit=t==='outfit_00';
  fit(t,b,s);
  meshes.prop_heart.visible=prop;
  const long=/^bottom_0[123]$/.test(b||'');                 // trousers: no leg under them to show through
  const slim=b==='bottom_04';                              // drawn in a little, so the shorts stay inside the skirt as the legs move
  shape('',slim?'slim':'',slim?(x,y,z)=>{const e=Math.hypot(x/.132,z/.098);return y<.27&&e>1?[x/e,y,z/e]:[x,y,z]}:null,null,under);
  underOnly(!t,b==='bottom_04'||!b&&!outfit,b==='bottom_04');              // a skirt keeps the shorts under it
  const mask=Number(outfit)+2*Number(!!s)+4*Number(long);
  if(!cache.has(mask)){
   const visible=[];
   for(let i=0;i<idx.count;i+=3){
    let hide=true;
    for(let j=i;j<i+3;j++){
     const v=idx.getX(j),pos=geo.attributes.position,x=Math.abs(pos.getX(v)),y=pos.getY(v),z=pos.getZ(v);
     if(!(s&&y<.071||long&&y>.085&&y<.28&&x<.16||outfit&&y>.196&&y<.515&&x<.216&&z<.145&&z>-.145)){hide=false;break}
    }
    if(!hide)visible.push(idx.getX(i),idx.getX(i+1),idx.getX(i+2));
   }
   cache.set(mask,new THREE.Uint16BufferAttribute(visible,1))
  }
  geo.setIndex(cache.get(mask));
 }
 const stride={};
 for(const clip of library.animations){
  if(!clip.name.endsWith('_Forward'))continue;
  const v=clip.tracks.find(t=>t.name==='Root.position').values;
  stride[clip.name]=v[v.length-1]-v[2];
 }
 let action=null;
 // Keep a repeating Forward clip continuous without altering the skeleton keys.
 mixer.addEventListener('loop',e=>{
  const d=stride[e.action.getClip().name];
  if(d&&e.action===action)actor.translateZ(d*actor.scale.z*e.loopDelta);
 });
 function play(name,fade=.15,loop=/^(Walk_|Run_|Idle|Dance_)/.test(name)){
  if(!clips[name])throw Error('Unknown clip '+name);
  const next=mixer.clipAction(clips[name]);next.reset().setLoop(loop?THREE.LoopRepeat:THREE.LoopOnce,loop?Infinity:1);
  next.clampWhenFinished=!loop;
  if(action&&action!==next){if(fade>0)action.fadeOut(fade);else action.stop()}
  next.setEffectiveWeight(1).setEffectiveTimeScale(1).play();if(action&&action!==next&&fade>0)next.fadeIn(fade);
  action=next;return action;
 }
 equip();play('Idle');mixer.update(0);
 return {actor,mixer,skeleton,clips,meshes,equip,attach,need,play,file:name=>folder+name+ver};
}

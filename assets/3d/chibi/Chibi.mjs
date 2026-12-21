import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Give each actor its own skeleton. Keep one copy of each clip for its mixer.
// CARDRAW: ver (e.g. '?v=20261220a') is added to every file so a replaced model isn't served from cache.
// hair: the hair worn first (null: none). Any other hair_NN is fetched by need() when it is wanted.
export async function loadChibi(folder='./', loader=new GLTFLoader(), ver='', {hair:worn='hair_00'}={}){
 if(!folder.endsWith('/'))folder+='/';
 const load=name=>loader.loadAsync(folder+name+'.glb'+ver);
 const wornP=worn?load(worn).catch(e=>{console.warn('hair',worn,e);return null}):null;
 const [base,library,...parts]=await Promise.all(['Chibi_Base','Chibi_Anims','face_00','outfit_00','shoes_00','prop_heart'].map(load));
 const actor=base.scene, body=actor.getObjectByName('base_body'), under=actor.getObjectByName('base_under');
 const skeleton=body.skeleton, meshes={base_body:body,base_under:under};
 const slots=['face_00','outfit_00','shoes_00','prop_heart'];
 let initialFace;
 function attach(part,slot){
  if(typeof slot!=='string')slot=undefined;
  const list=[];part.scene.traverse(o=>{if(o.isSkinnedMesh)list.push(o)});
  if(!list.length||(slot&&list.length!==1))throw Error('Expected a skinned part');
  for(const o of list){
   const key=slot||o.name;
   if(!slots.includes(key)&&!/^hair_\d\d$/.test(key))throw Error('Unknown slot '+key);
   if(o.skeleton.bones.length!==skeleton.bones.length||o.skeleton.bones.some((b,i)=>b.name!==skeleton.bones[i].name||!o.skeleton.boneInverses[i].equals(skeleton.boneInverses[i])))throw Error('Incompatible skin '+o.name);
   const previous=meshes[key];
   if(previous){o.visible=previous.visible;actor.remove(previous)}
   if(key==='face_00')initialFace=o.material.map;
   actor.add(o);o.bind(skeleton,o.bindMatrix.clone());o.frustumCulled=false;meshes[key]=o;
  }
 }
 parts.forEach(part=>attach(part));
 const wornPart=await wornP;if(wornPart)attach(wornPart,worn);
 const wanted=new Map();
 function need(key){
  if(meshes[key])return Promise.resolve(meshes[key]);
  if(!wanted.has(key))wanted.set(key,load(key).then(part=>{
   attach(part,key);const o=meshes[key];o.visible=false;o.castShadow=meshes.face_00.castShadow;o.receiveShadow=meshes.face_00.receiveShadow;return o;
  }).catch(e=>{wanted.delete(key);throw e}));
  return wanted.get(key);
 }
 under.bind(skeleton,under.bindMatrix.clone());body.frustumCulled=under.frustumCulled=false;
 const mixer=new THREE.AnimationMixer(actor);
 const clips=Object.fromEntries(library.animations.map(c=>[c.name,c]));
 const idx=body.geometry.index,geo=body.geometry,cache=new Map();
 function equip({hair=worn,face=true,outfit=true,shoes=true,prop=true}={}){
  // a hair still on its way: the one worn before stays on until it lands
  if(!hair||meshes[hair])for(const k in meshes)if(k.startsWith('hair_'))meshes[k].visible=k===hair;
  meshes.face_00.visible=face;meshes.outfit_00.visible=outfit;meshes.shoes_00.visible=shoes;meshes.prop_heart.visible=prop;
  under.visible=!outfit;
  const mask=Number(outfit)+2*Number(shoes);
  if(!cache.has(mask)){
   const visible=[];
   for(let i=0;i<idx.count;i+=3){
    let hide=true;
    for(let j=i;j<i+3;j++){
     const v=idx.getX(j),pos=geo.attributes.position,x=Math.abs(pos.getX(v)),y=pos.getY(v),z=pos.getZ(v);
     if(!(shoes&&y<.071||outfit&&y>.196&&y<.515&&x<.216&&z<.145&&z>-.145)){hide=false;break}
    }
    if(!hide)visible.push(idx.getX(i),idx.getX(i+1),idx.getX(i+2));
   }
   cache.set(mask,new THREE.Uint16BufferAttribute(visible,1))
  }
  geo.setIndex(cache.get(mask));
 }

 async function setFace(url=null){
  const material=meshes.face_00.material, old=material.map;
  const tex=url?await new THREE.TextureLoader().loadAsync(url):initialFace;
  tex.flipY=false;tex.colorSpace=THREE.SRGBColorSpace;tex.needsUpdate=true;
  material.map=tex;material.needsUpdate=true;
  if(old&&old!==initialFace&&old!==tex)old.dispose();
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
 return {actor,mixer,skeleton,clips,meshes,equip,attach,need,play,setFace};
}

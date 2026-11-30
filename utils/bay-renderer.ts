import {drawConfiguredShipCPU} from './bay-cpu-renderer';
import {BayShipModules} from './bay-ship-modules';

import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import manifest from '../assets/models/docking-bay-manifest.json';
import {bayLaunchPose,bayDockPose,bayCameraFov} from './bay-flight';
import {cockpitBayPose,drawCockpitWindow} from './cockpit-bay';
import {loadBayCargo} from './bay-cargo-prop';
import {drawBayThresholdShieldShimmer} from './shield-effects';

const textures=new Map<string,THREE.Texture>();
const armorMaps=new Map<number,THREE.Texture>();
let approvedKit:THREE.Group;
let approvedArmorKit:THREE.Group|undefined;
let orbitKit:THREE.Group,orbitArmorKit:THREE.Group|undefined,orbitHull:THREE.Group|null=null,orbitOutfitting:BayShipModules|null=null;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34.12,16/9,.1,600);
camera.up.set(0,0,1);scene.background=new THREE.Color('#050b18');
let renderer:THREE.WebGLRenderer|null=null,loading:Promise<void>|null=null,ready=false,error='';
let loadFailed=false,loadAttempts=0;
let bayCargo:THREE.Group|null=null,bayCargoError='';
let softwareLayer:HTMLCanvasElement|null=null;
// Retain the approved historical plate for provenance; configured software
// rendering now projects the actual room and hull together, avoiding misalignment.
const retainedPlate=new URL('../assets/models/docking-bay-fallback.mp4',import.meta.url).href;
let lastCpuFrame=-1,cpuFaces=0;
const roots=new Map<string,THREE.Group>(),materials=new Map<string,THREE.Material>();
const podGroups:THREE.Group[]=[],driveMaterials:THREE.MeshBasicMaterial[]=[];
let outfitting:BayShipModules|null=null;
let lastConfig='',lastTime=-1,lastWidth=0,lastHeight=0;
function material(name:string){
  if(materials.has(name))return materials.get(name)!;
  const m=(manifest.palette as any)[name]??{color:[.3,.4,.5],unlit:false};
  const color=new THREE.Color(...m.color);
  const map=m.texture?(textures.get(m.texture)??null):null;
  const value=m.unlit?new THREE.MeshBasicMaterial({color,map}):new THREE.MeshToonMaterial({color,map});
  if(m.proceduralNebula){
    const sky=new THREE.ShaderMaterial({vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader:`varying vec2 vUv;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 p=vUv*5.2;float n=noise(p)*.55+noise(p*2.0)*.27+noise(p*4.0)*.13;vec3 c=mix(vec3(.002,.004,.012),vec3(.045,.070,.095),smoothstep(.25,.72,n));gl_FragColor=vec4(c,1.0);
      #include <colorspace_fragment>
      }`});materials.set(name,sky);return sky;
  }
  if(name==='Drive glow')driveMaterials.push(value as THREE.MeshBasicMaterial);
  value.name=name;materials.set(name,value);return value;
}
const sourceName=(o:THREE.Object3D)=>o.userData.source_name??o.name;
// Glazing stays individually identifiable when static geometry is merged, so
// the armor allocator can preserve the same openings in bay and orbit views.
const moving=(o:THREE.Object3D)=>!o.userData.outline_for&&(/^(SHIP |Retracting clamp |Split blast door |Drive expansion root |Forward observation window )/.test(sourceName(o))||sourceName(o)==='Bridge cap');
function groupFor(owner:THREE.Object3D|null){
  if(!owner)return scene;
  const name=sourceName(owner);if(roots.has(name))return roots.get(name)!;
  const group=new THREE.Group();group.name=name;roots.set(name,group);
  let parent=owner.parent;while(parent&&!moving(parent))parent=parent.parent;
  const target=parent?groupFor(parent):scene;
  const matrix=parent?parent.matrixWorld.clone().invert().multiply(owner.matrixWorld):owner.matrixWorld;
  matrix.decompose(group.position,group.quaternion,group.scale);target.add(group);return group;
}
export function initOrbitModelFromScenes(bayScene:THREE.Group,kitScene:THREE.Group,armorKitScene?:THREE.Group,maps:Map<number,THREE.Texture>=armorMaps){
  let physical:THREE.Object3D|null=null;
  bayScene.traverse(o=>{if(sourceName(o).startsWith('SHIP '))physical=o;});
  if(!physical)return false;
  orbitHull=(physical as THREE.Group).clone(true);orbitHull.position.set(0,0,0);
  const retired:THREE.Object3D[]=[];
  orbitHull.traverse((o:any)=>{
    const name=sourceName(o);
    if(o.userData.outline_for||/^(Installed cargo pod|Pod reinforcement band|Drive expansion root )/.test(name)){retired.push(o);return;}
    if(o.isMesh)o.material=material(o.userData.source_material??'Hull • warm chalk');
  });
  retired.forEach(o=>o.removeFromParent());
  orbitKit=kitScene.clone(true);
  orbitArmorKit=armorKitScene?armorKitScene.clone(true):undefined;
  orbitOutfitting=new BayShipModules(orbitHull,orbitKit,maps,orbitArmorKit);
  return true;
}
function loadModel(model:THREE.Group){
  model.updateMatrixWorld(true);
  // Retain individual hull meshes for the orbit camera. The bay's merged ink
  // bucket contains reverse-wound silhouette shells meant for its own view.
  // Those shells obscure the hull from orbital angles; ordinary panel seams,
  // pressure-hull geometry and the approved equipment remain intact here.
  if(!orbitHull)initOrbitModelFromScenes(model,orbitKit,orbitArmorKit,armorMaps);
  const buckets=new Map<string,{target:THREE.Object3D,material:THREE.Material,geometries:THREE.BufferGeometry[]}>();
  // UUID strings can collide in seeded/disposable sessions. Group by actual
  // object identity so separate windows, doors and ship roots cannot collapse.
  const targetIdentities=new WeakMap<THREE.Object3D,number>();let nextTargetIdentity=0;
  const podTemplate=new THREE.Group();
  model.traverse((o:any)=>{
    if(!o.isMesh)return;
    // Inverse-wound silhouette shells need a depth buffer. Keep authored panel
    // seams, but omit those shells in the software painter to avoid black fans.
    if(!renderer&&o.userData.outline_for)return;
    const name=sourceName(o),parentName=o.userData.outline_for??name;
    // A finite sky quad exposes its edges when the camera leaves the hangar.
    // Use the existing full-view space painting without changing model bytes.
    if(o.userData.source_material==='Illustrated distant nebula'&&scene.background instanceof THREE.Texture)return;
    const pod=/^(Installed cargo pod|Pod reinforcement band) /.test(parentName);
    if(pod)return; // Retired prototype pods are replaced by the approved 5.2 capsule meshes.
    let owner=moving(o)?o:o.parent;while(owner&&!moving(owner))owner=owner.parent;
    const target=pod?podTemplate:groupFor(owner);
    const matrix=owner?owner.matrixWorld.clone().invert().multiply(o.matrixWorld):o.matrixWorld.clone();
    const g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone());
    for(const key of Object.keys(g.attributes))if(key!=='position'&&key!=='normal'&&key!=='uv')g.deleteAttribute(key);
    if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
    if(!g.attributes.normal)g.computeVertexNormals();g.applyMatrix4(matrix);
    const matName=o.userData.source_material??'Hull • warm chalk';
    let targetIdentity=targetIdentities.get(target);if(targetIdentity===undefined){targetIdentity=nextTargetIdentity++;targetIdentities.set(target,targetIdentity);}
    const key=(pod?'pod':targetIdentity)+'|'+matName;
    if(!buckets.has(key))buckets.set(key,{target,material:material(matName),geometries:[]});
    buckets.get(key)!.geometries.push(g);
  });
  for(const {target,material:mat,geometries} of buckets.values()){
    const merged=mergeGeometries(geometries,false);if(!merged)throw new Error('Cannot merge approved bay geometry');
    const mesh=new THREE.Mesh(merged,mat);mesh.castShadow=mat.type!=='MeshBasicMaterial';mesh.receiveShadow=mesh.castShadow;target.add(mesh);
    geometries.forEach(g=>g.dispose());
  }
  const ship=[...roots.values()].find(g=>g.name.startsWith('SHIP '))!;
  outfitting=new BayShipModules(ship,approvedKit,armorMaps,approvedArmorKit);
  // The new forward arrival view exposes faces that the exterior tracking
  // camera never saw. Dress those actual surfaces, keeping doors on their roots.
  const wallMap=textures.get('hangar-painted-atlas.png')??null;
  const panelMat=new THREE.MeshStandardMaterial({color:'#8c9ea4',map:wallMap,roughness:.75,metalness:.25,side:THREE.DoubleSide});
  const frameMat=new THREE.MeshStandardMaterial({color:'#283d4c',roughness:.65,metalness:.45});
  const guideMat=new THREE.MeshBasicMaterial({color:'#68dff2'});
  const panel=(parent:THREE.Object3D,x:number,y:number,z:number,w:number,h:number)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),panelMat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);parent.add(m);return m;};
  for(const [name,group] of roots)if(name.startsWith('Split blast door ')){
    for(const z of [-10,-3,4,11])panel(group,0,1.25,z,24,5.4);
    for(const x of [-12.4,12.4]){const strip=new THREE.Mesh(new THREE.BoxGeometry(.16,.3,25),guideMat);strip.position.set(x,1.4,0);group.add(strip);}
  }
  for(const side of [-1,1]){
    panel(scene,side*63,77.5,18,65,90);
    for(const x of [35,61,88]){const buttress=new THREE.Mesh(new THREE.BoxGeometry(2.2,4,91),frameMat);buttress.position.set(side*x,77,18);scene.add(buttress);}
  }
  panel(scene,0,77.5,55,65,35);panel(scene,0,77.5,-18,65,26);
  for(const x of [-28,0,28])panel(scene,x,-68,17,26,30);
  const signCanvas=document.createElement('canvas');signCanvas.width=1024;signCanvas.height=256;const sign=signCanvas.getContext('2d')!;
  sign.fillStyle='#071725';sign.fillRect(0,0,1024,256);sign.strokeStyle='#65b4c9';sign.lineWidth=8;sign.strokeRect(8,8,1008,240);sign.fillStyle='#a0ecf2';sign.textAlign='center';sign.font='bold 72px sans-serif';sign.fillText('STARPORT ARTH',512,110);sign.font='32px sans-serif';sign.fillStyle='#eac68c';sign.fillText('BERTH 01  /  FOLLOW GUIDANCE LIGHTS',512,189);
  const signTex=new THREE.CanvasTexture(signCanvas);signTex.colorSpace=THREE.SRGBColorSpace;
  const signPlane=new THREE.Mesh(new THREE.PlaneGeometry(29,7.25),new THREE.MeshBasicMaterial({map:signTex,side:THREE.DoubleSide}));signPlane.position.set(0,77.8,33);signPlane.up.set(0,0,1);signPlane.lookAt(0,1000,33);scene.add(signPlane);
  // Lighting is derived from the approved Blender fixture manifest.
  scene.add(new THREE.AmbientLight(0x9bb9db,.65));
  for(const fixture of manifest.lights){
    if(fixture.name.startsWith('Amber wall spill')){
      const light=new THREE.PointLight(new THREE.Color(...fixture.color),fixture.energy/40,30,2);light.position.set(...fixture.position);scene.add(light);continue;
    }
    const light=new THREE.DirectionalLight(new THREE.Color(...fixture.color),fixture.energy/60000);
    light.position.set(...fixture.position);light.target.position.set(...fixture.target);scene.add(light,light.target);
    if(fixture.name==='Ceiling soft key'){
      light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.camera.left=-42;light.shadow.camera.right=42;
      light.shadow.camera.top=85;light.shadow.camera.bottom=-80;light.shadow.camera.far=200;light.shadow.normalBias=.12;light.shadow.bias=-.0002;
    }
  }
  ready=true;
}
async function loadBay(){
    const gltf=new GLTFLoader();
    approvedKit=(await gltf.loadAsync(new URL('../assets/models/ship-outfitting-kit.glb',import.meta.url).href)).scene;
    orbitKit=approvedKit.clone(true);
    try{
      approvedArmorKit=(await gltf.loadAsync(new URL('../assets/models/ship-armor-kit.glb',import.meta.url).href)).scene;
      orbitArmorKit=approvedArmorKit.clone(true);
    }catch{
      approvedArmorKit=undefined;orbitArmorKit=undefined;
    }
    const armorLoader=new THREE.TextureLoader();
    const urls=[
      new URL('../assets/models/ship-armor-1.png',import.meta.url).href,
      new URL('../assets/models/ship-armor-2.png',import.meta.url).href,
      new URL('../assets/models/ship-armor-3.png',import.meta.url).href,
      new URL('../assets/models/ship-armor-4.png',import.meta.url).href,
      new URL('../assets/models/ship-armor-5.png',import.meta.url).href,
    ];
    await Promise.all(urls.map(async(url,i)=>{const map=await armorLoader.loadAsync(url);map.colorSpace=THREE.SRGBColorSpace;armorMaps.set(i+1,map);}));
      const loader=new THREE.TextureLoader();
      await Promise.all([
        ['hangar-painted-atlas.png',new URL('../assets/models/hangar-painted-atlas.png',import.meta.url).href],
        ['hangar-painted-deck.png',new URL('../assets/models/hangar-painted-deck.png',import.meta.url).href],
      ].map(async([name,url])=>{const texture=await loader.loadAsync(url);texture.colorSpace=THREE.SRGBColorSpace;texture.flipY=false;texture.anisotropy=4;textures.set(name,texture);}));
      const paintedSpace=await loader.loadAsync(new URL('../assets/images/space_bg_a.png',import.meta.url).href);
      paintedSpace.colorSpace=THREE.SRGBColorSpace;scene.background=paintedSpace;
    error='';
    try{
      renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
      renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
      loadModel((await new GLTFLoader().loadAsync(new URL('../assets/models/docking-bay.glb',import.meta.url).href)).scene);
    }catch(e){
      error=String(e);renderer?.dispose();renderer=null;
      if(!roots.size)loadModel((await new GLTFLoader().loadAsync(new URL('../assets/models/docking-bay.glb',import.meta.url).href)).scene);
      ready=true;
    }
    // A decorative prop failure must never block launching or docking.
    if(!bayCargo){try{bayCargo=await loadBayCargo();scene.add(bayCargo);bayCargoError='';lastTime=-1;lastCpuFrame=-1;}catch(e){bayCargoError=String(e);}}
}
/** Preloading is optional until a bay shot begins. A single failed request must
 * not cache a rejected promise forever or escape an eager void preload call.
 * Retry the same approved assets three times; later player-initiated shots can
 * retry an exhausted preload. A failed shot keeps the existing skip controls. */
export function prepareBay(retryFailed=false){
  if(loading&&!(retryFailed&&loadFailed))return loading;
  loadFailed=false;
  loading=(async()=>{
    for(let attempt=0;attempt<3;attempt++){
      loadAttempts=attempt+1;
      try{await loadBay();return;}
      catch(failure){
        error=failure instanceof Error?failure.message:'A hangar image could not be loaded';
        renderer?.dispose();renderer=null;ready=false;
        if(attempt<2)await new Promise(resolve=>setTimeout(resolve,500*(attempt+1)));
      }
    }
    loadFailed=true;
  })();
  return loading;
}
export const bayReady=()=>ready;
export function drawBayDeparture(ctx:CanvasRenderingContext2D,width:number,height:number,progress:number,ship:{engineClass:number,cargoPodsCount:number,armorClass?:number,shieldClass?:number,missileClass?:number,laserClass?:number},quality='High',arrival=false){
  const basePose=cockpitBayPose(progress,arrival);void prepareBay();
  const pose=ready?basePose:{...basePose,stage:loadFailed?'Hangar graphics unavailable · Enter/Space to skip; retry next docking':'Loading hangar graphics · Please wait or Enter/Space to skip'};
  ctx.fillStyle='#050b18';ctx.fillRect(0,0,width,height);
  if(ready&&roots.size){
    const key=JSON.stringify([ship,arrival]);
    if(key!==lastConfig){
      const count=Math.max(0,Math.min(16,Math.floor(ship.cargoPodsCount)));

      outfitting?.update(ship);
      const color=new THREE.Color(['#00f0ff','#38bdf8','#06b6d4','#d946ef','#facc15'][Math.max(0,Math.min(4,ship.engineClass-1))]);
      driveMaterials.forEach(mat=>mat.color.copy(color));lastConfig=key;lastTime=-1;lastCpuFrame=-1;
    }
    const pixelRatio=quality==='Low'?.65:quality==='Medium'?.85:1;
    const w=Math.max(1,Math.round(width*pixelRatio)),h=Math.max(1,Math.round(height*pixelRatio));
    if(w!==lastWidth||h!==lastHeight){renderer?.setSize(w,h,false);lastWidth=w;lastHeight=h;lastTime=-1;}
    if(pose.seconds!==lastTime){
      for(const [name,group] of roots){
        if(name.startsWith('SHIP ')){group.position.set(0,pose.distance,6);group.visible=false;}
        else if(name.startsWith('Retracting clamp ')){
          const [side,y]=name.substring(17).split(' ').map(Number),initial=y===-12?6:11.5;
          group.position.x=side*(initial+(21.5-initial)*pose.clampOpen);
        }else if(name.startsWith('Split blast door '))group.position.x=Number(name.substring(17))*(14+30*pose.doorOpen);
        else if(name.startsWith('Drive expansion root ')){group.visible=ship.engineClass>0&&pose.mainThrust>0;group.scale.setScalar(Math.max(.001,pose.mainThrust));}
      }
      camera.aspect=width/height;
      camera.fov=camera.aspect<1?80:64;
      camera.position.set(...pose.camera);camera.lookAt(...pose.target);camera.updateProjectionMatrix();
      if(renderer){renderer.shadowMap.enabled=quality!=='Low';renderer.render(scene,camera);}
      else if(Math.round(pose.seconds*30)!==lastCpuFrame||key!==lastConfig){
        softwareLayer??=document.createElement('canvas');const cw=Math.min(640,Math.round(width)),ch=Math.max(1,Math.round(cw*height/width));
        if(softwareLayer.width!==cw||softwareLayer.height!==ch){softwareLayer.width=cw;softwareLayer.height=ch;}
        const context=softwareLayer.getContext('2d')!;context.clearRect(0,0,cw,ch);
        cpuFaces=drawConfiguredShipCPU(context,scene,camera,0,0,cw,ch);lastCpuFrame=Math.round(pose.seconds*30);
      }
      lastTime=pose.seconds;
    }
    if(renderer)ctx.drawImage(renderer.domElement,0,0,width,height);
    else {
      ctx.fillStyle='#050b18';ctx.fillRect(0,0,width,height);
      const space=scene.background instanceof THREE.Texture?scene.background.image:null;
      if(space)ctx.drawImage(space,0,0,width,height);
      if(softwareLayer)ctx.drawImage(softwareLayer,0,0,width,height);
    }
  }
  if((ship.shieldClass??0)>0)drawBayThresholdShieldShimmer(ctx,width,height,ship.shieldClass??0,pose.doorOpen,pose.distance,pose.seconds);
  drawCockpitWindow(ctx,width,height,arrival,pose.doorOpen,ship.armorClass??0);
  ctx.canvas.dataset.cinematicSource='cockpit-'+(arrival?'dock':'launch');
  const invalidTransforms=[...roots.values()].filter(o=>![...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()].every(Number.isFinite)).length;
  ctx.canvas.dataset.bay=JSON.stringify({ready,arrival,mode:renderer?'3d':'cpu-3d-fallback',retainedPlate,cpuFaces,error,loadFailed,loadAttempts,invalidTransforms,stagingCrates:bayCargo?1:0,bayCargoError,seconds:pose.seconds,altitude:pose.worldAltitude,camera:pose.camera,target:pose.target,fov:camera.fov,paintedSpace:scene.background instanceof THREE.Texture,distance:pose.distance,doors:pose.doorOpen,clamps:pose.clampOpen,thrust:pose.mainThrust,armorClass:ship.armorClass??0,shieldClass:ship.shieldClass??0,cargoPods:outfitting?.diagnostics().cargoPods??0,outfitting:outfitting?.diagnostics(),textures:textures.size,raster:[lastWidth,lastHeight],calls:renderer?.info.render.calls,triangles:renderer?.info.render.triangles});
  return pose;
}

/** Share the approved physical hull/fittings with orbital presentation. Geometry
 * and materials are reused; scene transforms/visibility are independent. */
export function configuredOrbitModel(config:{engineClass:number;cargoPodsCount:number;armorClass:number;laserClass:number;missileClass:number}){
 void prepareBay().catch(()=>{});
 if(!orbitHull||!orbitOutfitting)return null;
 orbitOutfitting.update(config);
 const model=orbitHull.clone(true);model.userData.armorCoverage=orbitOutfitting.diagnostics();return model;
}

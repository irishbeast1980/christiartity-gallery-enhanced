// js/main.js — ChristiARTity Enhanced Gallery entry point & unified desktop/mobile navigation
(function(){
try{
if(location.protocol==='file:'){document.getElementById('loading').textContent='Please use Start-Enhanced.bat to launch the gallery.';return;}
if(typeof THREE==='undefined'){document.getElementById('loading').textContent='Three.js failed to load. Please use the Basic version.';return;}
var c=document.createElement('canvas'),gl=c.getContext('webgl2')||c.getContext('webgl');
if(!gl){document.getElementById('loading').textContent='WebGL not available. Please use the Basic version.';return;}

CG.ui.init();
var vp=document.getElementById('viewport');
var renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.08;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
CG.maxAnisotropy=renderer.capabilities.getMaxAnisotropy();
if(CG.textures&&CG.textures.setMaxAnisotropy)CG.textures.setMaxAnisotropy(CG.maxAnisotropy);
renderer.setSize(innerWidth,innerHeight);
vp.appendChild(renderer.domElement);

var scene=new THREE.Scene();
var camera=new THREE.PerspectiveCamera(innerWidth<innerHeight?74:68,innerWidth/innerHeight,0.1,220);

var world=CG.buildWorld(scene,GALLERY_DATA);
if(CG.applyEnvironment)CG.applyEnvironment(renderer,scene);
CG.finishWorld(world,scene,GALLERY_DATA);
// Best Sellers chapel: showcase copies of the Top 16 (same clean image, price and Etsy link; originals stay in their chapels)
var hangPaintingsList=GALLERY_DATA.paintings;
if(GALLERY_DATA.bestSellerChapel&&Array.isArray(GALLERY_DATA.bestSellerChapel.items)){
  hangPaintingsList=GALLERY_DATA.paintings.slice();
  GALLERY_DATA.bestSellerChapel.items.forEach(function(b){
    var src=GALLERY_DATA.paintings.find(function(p){return p.slug===b.slug;});
    if(!src){console.warn('Best Sellers: missing painting '+b.slug);return;}
    var copy={};
    for(var k in src)copy[k]=src[k];
    copy.section='best-sellers';
    copy.originalSection=src.section;
    copy.bestSellerRank=b.rank;
    copy.plaqueText='#'+b.rank+'  '+src.title;
    hangPaintingsList.push(copy);
  });
}
var meshes=CG.hangPaintings(scene,hangPaintingsList,world.slots);
if(CG.artLoader)CG.artLoader.start(camera,renderer);
var doorMeshes=world.doors.map(function(d){return d.mesh;});
var floorMeshes=world.floors||[];
var fx=CG.fx?CG.fx.init(renderer,scene,camera):null;

// Subtle golden floor target ring (fades smoothly when tapping/clicking the floor to move)
var ringGeo=new THREE.RingGeometry(0.22,0.36,32);
var ringMat=new THREE.MeshBasicMaterial({color:0xf0cf78,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false,toneMapped:false});
var targetRing=new THREE.Mesh(ringGeo,ringMat);
targetRing.rotation.x=-Math.PI/2;
targetRing.position.y=0.03;
targetRing.raycast=function(){};
scene.add(targetRing);
var ringFade=0;
function showFloorMarker(fxPos,fzPos){
  targetRing.position.set(fxPos,0.03,fzPos);
  targetRing.scale.set(1,1,1);
  ringFade=1.0;
}

function allMeshes(){
  var bs=world.bestSellerMeshes||[];
  if(!bs.length)return meshes;
  var set=new Set(meshes);
  for(var i=0;i<bs.length;i++)set.add(bs[i]);
  return Array.from(set);
}

var controls=CG.createControls(camera,renderer.domElement,world.bounds,{onTap:onTap,onDoubleTap:onDoubleTap});
CG._debug={controls:controls,world:world,camera:camera,scene:scene,openPopup:CG.ui.openPopup,closePopup:CG.ui.closePopup,renderer:renderer};
controls.setPose(world.spawn.x,world.spawn.z,world.spawn.yaw,0);
controls.setEnabled(false);

if(CG.zoom)CG.zoom.init(camera,renderer.domElement);

var helpEl=document.getElementById('help');
document.getElementById('start-btn').addEventListener('click',function(){
  helpEl.style.display='none';
  world.entranceDoor.open();
  setTimeout(function(){controls.setEnabled(true);},450);
});

// Chapel jump drawer (clean mobile & desktop quick navigation)
var chapelBtn=document.getElementById('chapel-menu-btn');
var chapelDrawer=document.getElementById('chapel-drawer');
var chapelClose=document.getElementById('chapel-drawer-close');
var chapelList=document.getElementById('chapel-list');

function setChapelDrawer(open){
  if(!chapelDrawer||!chapelBtn)return;
  chapelDrawer.hidden=!open;
  chapelBtn.setAttribute('aria-expanded',String(open));
}

if(chapelList&&chapelBtn&&chapelDrawer){
  var naveBtn=document.createElement('button');
  naveBtn.type='button';
  naveBtn.className='chapel-item';
  naveBtn.textContent='Main Nave (Entrance)';
  naveBtn.addEventListener('click',function(){
    setChapelDrawer(false);
    if(CG.ui.isOpen())CG.ui.closePopup();
    if(CG.artLoader&&CG.artLoader.prioritizeSection)CG.artLoader.prioritizeSection('nave');
    controls.walkTo({x:0,z:-4,yaw:0,pitch:0});
  });
  var menuDoors=world.doors.slice().sort(function(a,b){return (b.prestige?1:0)-(a.prestige?1:0);});
  menuDoors.forEach(function(d){
    var item=document.createElement('button');
    item.type='button';
    item.className='chapel-item'+(d.prestige?' chapel-item-prestige':'');
    item.textContent=d.menuLabel||d.title||d.section;
    if(d.prestige)item.setAttribute('data-section',d.section);
    item.addEventListener('click',function(){
      setChapelDrawer(false);
      if(CG.ui.isOpen())CG.ui.closePopup();
      if(helpEl&&helpEl.style.display!=='none'){
        helpEl.style.display='none';
        controls.setEnabled(true);
      }
      if(CG.artLoader&&CG.artLoader.prioritizeSection)CG.artLoader.prioritizeSection(d.section);
      controls.walkTo(d.inside);
    });
    chapelList.appendChild(item);
    if(d.prestige)chapelList.appendChild(naveBtn);
  });
  if(naveBtn.parentNode!==chapelList)chapelList.appendChild(naveBtn);

  chapelBtn.addEventListener('click',function(){
    setChapelDrawer(chapelDrawer.hidden);
  });
  if(chapelClose)chapelClose.addEventListener('click',function(){setChapelDrawer(false);});
}

var raycaster=new THREE.Raycaster();
var pointer=new THREE.Vector2();
function castRay(x,y,objs){
  pointer.x=(x/innerWidth)*2-1;pointer.y=-(y/innerHeight)*2+1;
  raycaster.setFromCamera(pointer,camera);
  var filtered=objs.filter(function(o){return o&&!o.isPoints&&o.type!=='Points';});
  return raycaster.intersectObjects(filtered,false);
}

function findNearestPaintingHit(hits){
  for(var i=0;i<hits.length;i++){
    if(hits[i].object&&hits[i].object.userData&&hits[i].object.userData.painting)return hits[i];
  }
  return null;
}

function snapPaintingNearRay(x,y,snapRadius){
  pointer.x=(x/innerWidth)*2-1;pointer.y=-(y/innerHeight)*2+1;
  raycaster.setFromCamera(pointer,camera);
  var ray=raycaster.ray;
  var list=allMeshes();
  var best=null,bestDist=snapRadius||2.0;
  var wp=new THREE.Vector3();
  for(var i=0;i<list.length;i++){
    var m=list[i];
    if(!m||!m.userData||!m.userData.view)continue;
    m.getWorldPosition(wp);
    var toObj=wp.clone().sub(ray.origin);
    var proj=toObj.dot(ray.direction);
    if(proj<0.4||proj>65)continue;
    var perp=ray.distanceToPoint(wp);
    if(perp<bestDist){bestDist=perp;best=m;}
  }
  return best;
}

function walkToDoorHit(x,y){
  var dh=castRay(x,y,doorMeshes);
  if(dh.length&&dh[0].distance<65){
    var dm=dh[0].object;
    var door=world.doors.find(function(d){return d.mesh===dm;});
    if(door){
      var cp=controls.getPosition();
      var isBack=door.inside.z<-48;
      var onInside=door.axis==='z-positive'?cp.z>door.z:(isBack?cp.z<-48:Math.abs(cp.x)>9);
      var target=onInside?door.outside:door.inside;
      if(CG.artLoader&&CG.artLoader.prioritizeSection)CG.artLoader.prioritizeSection(onInside?'nave':door.section);
      showFloorMarker(target.x,target.z);
      controls.walkTo(target);
      return true;
    }
  }
  return false;
}

function walkToFloorHit(x,y){
  if(!floorMeshes.length)return false;
  var fh=castRay(x,y,floorMeshes);
  if(fh.length&&fh[0].distance<65){
    var pt=fh[0].point;
    var dest=controls.clampWalkable(pt.x,pt.z);
    showFloorMarker(dest.x,dest.z);
    controls.walkTo({x:dest.x,z:dest.z});
    return true;
  }
  return false;
}

function onTap(x,y){
  setChapelDrawer(false);
  // 1. Single tap/click on any painting -> open View & Buy modal
  var hits=castRay(x,y,allMeshes());
  var hit=findNearestPaintingHit(hits);
  if(hit&&hit.distance<65){
    CG.ui.openPopup(hit.object.userData.painting);
    return;
  }
  // 2. Single tap/click on an archway/plaque -> glide smoothly into (or out of) that chapel
  if(walkToDoorHit(x,y))return;
  // 3. Single tap/click on floor -> glide smoothly to the tapped spot
  walkToFloorHit(x,y);
}

function onDoubleTap(x,y){
  setChapelDrawer(false);
  if(CG.ui.isOpen())CG.ui.closePopup();
  // 1. Double-tap on (or near) any painting -> glide up facing it squarely
  var hits=castRay(x,y,allMeshes());
  var hit=findNearestPaintingHit(hits);
  var targetMesh=hit&&hit.distance<65?hit.object:snapPaintingNearRay(x,y,2.2);
  if(targetMesh&&targetMesh.userData&&targetMesh.userData.view){
    controls.walkTo(targetMesh.userData.view);
    return;
  }
  // 2. Double-tap an archway doorway -> glide into/out of that chapel
  if(walkToDoorHit(x,y))return;
  // 3. Fallback: double-tap on floor -> glide there
  walkToFloorHit(x,y);
}

document.getElementById('return-shop').addEventListener('click',function(){
  setChapelDrawer(false);
  if(CG.ui.isOpen())CG.ui.closePopup();
  controls.walkTo({x:0,z:-4,yaw:0,pitch:0});
});

CG.ui.onPopupChange=function(open){
  controls.setEnabled(!open&&helpEl.style.display==='none');
  if(open&&CG.zoom)CG.zoom.reset();
};

var quality='high';
document.getElementById('quality-toggle').addEventListener('click',function(){
  var btn=this;
  if(quality==='high'){
    quality='medium';renderer.setPixelRatio(1);
    world.setQuality('medium');if(fx)fx.setEnabled(false);
    btn.textContent='Quality: Med';
  }else{
    quality='high';renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    world.setQuality('high');if(fx)fx.setEnabled(true);
    btn.textContent='Quality: High';
  }
});

renderer.domElement.addEventListener('mousemove',function(e){
  var pHits=castRay(e.clientX,e.clientY,allMeshes().concat(doorMeshes));
  if(pHits.length&&pHits[0].distance<65){renderer.domElement.style.cursor='pointer';return;}
  var fHits=castRay(e.clientX,e.clientY,floorMeshes);
  renderer.domElement.style.cursor=(fHits.length&&fHits[0].distance<65)?'pointer':'grab';
});

window.addEventListener('resize',function(){
  camera.aspect=innerWidth/innerHeight;
  camera.fov=innerWidth<innerHeight?74:68;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});

window._galleryDebug={
  getPose:function(){return controls.getPosition();},
  setPose:function(x,z,yaw,pitch){controls.setPose(x,z,yaw,pitch);},
  walkTo:function(t){controls.walkTo(t);},
  isWalking:function(){return controls.isWalking();},
  world:world,
  camera:camera,
  zoom:CG.zoom,
  allMeshes:allMeshes
};

var lastTime=0;
var prevLabel='';
function animate(time){
  requestAnimationFrame(animate);
  if(document.hidden){lastTime=time;return;}
  var dt=Math.min((time-lastTime)/1000,0.1);lastTime=time;
  var t=time*0.001;
  controls.update(dt);
  world.update(t,camera);
  if(ringFade>0){
    ringFade=Math.max(0,ringFade-dt*1.35);
    ringMat.opacity=ringFade*0.78;
    var sc=1+(1-ringFade)*0.85;
    targetRing.scale.set(sc,sc,1);
  }
  var cp=controls.getPosition();
  var label='Nave';
  if(Math.abs(cp.x)>9.2||cp.z<-48.2||cp.z>6.3){
    var best=null,bestD=Infinity;
    world.doors.forEach(function(d){
      var dx=cp.x-d.inside.x,dz=cp.z-d.inside.z,dist=dx*dx+dz*dz;
      if(dist<bestD){bestD=dist;best=d;}
    });
    if(best)label=best.title||best.section;
  }else if(cp.z>0)label='Entrance';
  if(label!==prevLabel){
    if(label!=='Nave'&&label!=='Entrance'&&CG.zoom)CG.zoom.reset();
    prevLabel=label;
  }
  CG.ui.setSection(label);
  if(CG.zoom)CG.zoom.update(dt);
  if(fx)fx.render();else renderer.render(scene,camera);
}

CG.ui.hideLoading();
requestAnimationFrame(animate);
}catch(e){
  var el=document.getElementById('loading');
  if(el)el.textContent='Error: '+e.message;
  console.error(e);
}
})();

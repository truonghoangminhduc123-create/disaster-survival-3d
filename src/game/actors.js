import { pc } from '../engine.js?v=20261224d';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const BOT_SKINS=['jeb_','Notch','Dream','Technoblade','CaptainSparklez','DanTDM','Stampy','PopularMMOs','Aphmau','PrestonPlayz','ItsFunneh'];
const skinCache=new Map();

function cropTexture(app,image,sx,sy,sw,sh){
 const canvas=document.createElement('canvas');canvas.width=sw;canvas.height=sh;
 const ctx=canvas.getContext('2d',{alpha:true});ctx.imageSmoothingEnabled=false;
 ctx.drawImage(image,sx,sy,sw,sh,0,0,sw,sh);
 const texture=new pc.Texture(app.graphicsDevice,{width:sw,height:sh,format:pc.PIXELFORMAT_R8_G8_B8_A8, mipmaps:false});
 texture.setSource(canvas);texture.minFilter=pc.FILTER_NEAREST;texture.magFilter=pc.FILTER_NEAREST;return texture;
}
function skinImage(username){
 const key=String(username||'Steve').trim().toLowerCase();
 if(skinCache.has(key))return skinCache.get(key);
 const promise=new Promise(resolve=>{
  const img=new Image();img.crossOrigin='anonymous';img.onload=()=>resolve(img);img.onerror=()=>resolve(null);
  img.src='https://mc-heads.net/skin/'+encodeURIComponent(key);
 });
 skinCache.set(key,promise);return promise;
}
export class ActorFactory{
 constructor(app,world){this.app=app;this.world=world;this.matCache=new Map();this.textureIds=new WeakMap();this.nextTextureId=1;this.skinTextureCache=new Map();}
 material(hex,texture=null){
  let textureKey='plain';if(texture){if(!this.textureIds.has(texture))this.textureIds.set(texture,this.nextTextureId++);textureKey='skin-'+this.textureIds.get(texture);}const key=hex+':'+textureKey;if(this.matCache.has(key))return this.matCache.get(key);
  const m=new pc.StandardMaterial();m.diffuse=new pc.Color(((hex>>16)&255)/255,((hex>>8)&255)/255,(hex&255)/255);
  if(texture){m.diffuseMap=texture;m.diffuseMapTiling.set(1,1);m.diffuseMapOffset.set(0,0);m.diffuseMap.minFilter=pc.FILTER_NEAREST;m.diffuseMap.magFilter=pc.FILTER_NEAREST;}
  m.metalness=0;m.gloss=.12;m.useLighting=true;m.update();this.matCache.set(key,m);return m;
 }
 part(parent,name,pos,scale,color,texture=null){
  const e=new pc.Entity(name);e.addComponent('render',{type:'box',material:this.material(color,texture),castShadows:true,receiveShadows:true});
  e.setLocalPosition(...pos);e.setLocalScale(...scale);parent.addChild(e);return e;
 }
 create(name,isPlayer=false,index=0){
  const root=new pc.Entity(name);this.app.root.addChild(root);
  const username=isPlayer?(localStorage.getItem('nds_mc_username')||'Steve'):BOT_SKINS[index%BOT_SKINS.length];
  const fallback=isPlayer?0x65d8e5:[0x55c6d5,0xe6a35c,0x9e8be8,0x7fc58d,0xe47778,0x82a9db,0xd2c16d,0x69b8a7,0xc38eae,0x9aa8b7,0xe28b59][index%11];
  const head=this.part(root,'Minecraft head',[0,2.05,0],[.72,.72,.72],0xe2bd9e);
  const torso=this.part(root,'Minecraft torso',[0,1.30,0],[.52,.76,.30],fallback);
  const makeLimb=(label,pos,scale,color)=>{
   const pivot=new pc.Entity(label+' pivot');root.addChild(pivot);pivot.setLocalPosition(...pos);
   const mesh=this.part(pivot,label,[0,-.39,0],scale,color);return {pivot,mesh};
  };
  const armL=makeLimb('Minecraft left arm',[-.48,1.67,0],[.24,.78,.36],fallback);
  const armR=makeLimb('Minecraft right arm',[.48,1.67,0],[.24,.78,.36],fallback);
  const legL=makeLimb('Minecraft left leg',[-.19,.87,0],[.24,.78,.36],0x34495e);
  const legR=makeLimb('Minecraft right leg',[.19,.87,0],[.24,.78,.36],0x34495e);
  const actor={name,username,root,isPlayer,x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,hp:100,alive:true,kills:0,fireCooldown:0,think:Math.random(),target:null,hitFlash:0,walk:0,path:[],pathIndex:0,limbs:[armL.pivot,armR.pivot,legL.pivot,legR.pivot],skinParts:{head,torso,armL:armL.mesh,armR:armR.mesh,legL:legL.mesh,legR:legR.mesh},skinTextures:[]};
  skinImage(username).then(image=>{
   if(!image||!root.enabled)return;
   const regions={
    head:[8,8,8,8],torso:[20,20,8,12],arm:[44,20,4,12],leg:[4,20,4,12]
   };
   let tex=this.skinTextureCache.get(username.toLowerCase());if(!tex){tex={};for(const [part,r] of Object.entries(regions))tex[part]=cropTexture(this.app,image,...r);tex.hat=cropTexture(this.app,image,40,8,8,8);this.skinTextureCache.set(username.toLowerCase(),tex);}for(const t of Object.values(tex))actor.skinTextures.push(t);
   const apply=(entity,part)=>{const m=this.material(0xffffff,tex[part]);entity.render.meshInstances.forEach(mi=>{mi.material=m;});};
   apply(head,'head');apply(torso,'torso');apply(armL,'arm');apply(armR,'arm');apply(legL,'leg');apply(legR,'leg');
   // Skin overlays are deliberately kept as independent block layers.
   const hat=this.part(root,'Minecraft hat',[0,2.05,0],[.76,.76,.76],0xffffff,tex.hat);
   actor.skinParts.hat=hat;
  }).catch(()=>{});
  return actor;
 }
}
export function updateActorMotion(actor,dt,world){
 if(!actor.alive)return;
 const oldY=actor.y,nextX=actor.x+actor.vx*dt,nextZ=actor.z+actor.vz*dt;actor.grounded=false;
 const blocked=world.isBlocked(nextX,nextZ,.38,actor.y);
 if(!blocked){actor.x=nextX;actor.z=nextZ;}else{
  const xb=world.isBlocked(nextX,actor.z,.38,actor.y),zb=world.isBlocked(actor.x,nextZ,.38,actor.y);
  if(!xb)actor.x=nextX;else actor.vx*=-.18;if(!zb)actor.z=nextZ;else actor.vz*=-.18;
 }
 actor.y+=actor.vy*dt;actor.vy-=24*dt;
 const floor=world.floorHeightAt?.(actor.x,actor.z,oldY,actor.y);
 if(floor!==null&&floor!==undefined&&actor.y<=floor+.025&&oldY>=floor-.55){actor.y=floor;actor.vy=0;actor.grounded=true;}else if(actor.y<0){actor.y=0;actor.vy=0;actor.grounded=true;}
 actor.vx*=Math.pow(.001,dt);actor.vz*=Math.pow(.001,dt);
 actor.root.setPosition(actor.x,actor.y,actor.z);actor.root.setEulerAngles(0,actor.yaw*180/Math.PI,0);
 actor.walk+=Math.hypot(actor.vx,actor.vz)*dt*5;
 const swing=Math.sin(actor.walk)*.42;
 if(actor.limbs?.length===4){
  actor.limbs[0].setLocalEulerAngles(swing*42,0,0);actor.limbs[1].setLocalEulerAngles(-swing*42,0,0);
  actor.limbs[2].setLocalEulerAngles(-swing*48,0,0);actor.limbs[3].setLocalEulerAngles(swing*48,0,0);
 }
}
